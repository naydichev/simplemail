// Return alias <domain><suffix>, creating it on the default mailbox if missing
async function ensureAlias(key, domain, suffix) {
  const email = domain + suffix;
  const { aliases } = await sl('/api/v2/aliases?page_id=0', key, { query: email });
  const found = aliases.find(a => a.email === email);
  if (found) return found;

  // Signed suffixes expire, so fetch a fresh one at creation time
  const opts = await sl(`/api/v5/alias/options?hostname=${encodeURIComponent(domain)}`, key);
  const signed = opts.suffixes.find(s => s.suffix === suffix);
  if (!signed) throw new Error(`${suffix} is not one of your alias suffixes`);

  const { mailboxes } = await sl('/api/v2/mailboxes', key);
  const mailbox = mailboxes.find(m => m.default) || mailboxes[0];
  return sl(`/api/v3/alias/custom/new?hostname=${encodeURIComponent(domain)}`, key, {
    alias_prefix: domain,
    signed_suffix: signed.signed_suffix,
    mailbox_ids: [mailbox.id],
  });
}

// Alias prefix follows the contact's domain: poop@fart.biz -> fart.biz
// A typed domain sticks; clearing it goes back to following the email
let manualDomain = false;
const emailDomain = () => $('email').value.split('@')[1]?.trim().toLowerCase() || '';
$('domain').oninput = () => manualDomain = !!$('domain').value;
$('email').oninput = () => {
  if (!manualDomain) $('domain').value = emailDomain();
};

// Opened for a clicked mailto: link -> prefill the contact; Enter submits
// Consumed on read, so a later toolbar click opens an empty form
let mailto;
browser.storage.session.get('pending').then(({ pending }) => {
  if (!pending) return;
  browser.storage.session.remove('pending');
  mailto = { ...parseMailto(pending.href), tab: pending.tab };
  $('email').value = mailto.to;
  $('email').oninput();
});

// Setup: no key -> open the setup page; else show cached domains
(async () => {
  const { key, suffixes = [], defaultSuffix } = await browser.storage.local.get(['key', 'suffixes', 'defaultSuffix']);
  if (!key) {
    browser.runtime.openOptionsPage();
    return window.close();
  }
  fillSelect($('suffix'), suffixes, defaultSuffix);

  // Refresh the cached domains on every open, keeping the current pick
  refreshSuffixes(key).then(list => fillSelect($('suffix'), list, $('suffix').value || defaultSuffix)).catch(err => {
    // Nothing cached either -> the form can't submit, so say why
    if ($('suffix').options.length) return;
    $('out').className = 'error';
    $('out').textContent = `Could not load your alias domains: ${err.message}`;
  });
})();

// Submit: ensure alias -> create contact -> copy "contact" <reverse alias> -> optionally compose
$('form').onsubmit = async e => {
  e.preventDefault();
  $('out').className = '';
  $('out').innerHTML = 'Working<span class="dots"><i>.</i><i>.</i><i>.</i></span>';
  $('form').querySelector('button').disabled = true;
  try {
    const { key, compose, nameFormat } = await browser.storage.local.get(['key', 'compose', 'nameFormat']);
    const email = $('email').value.trim();

    // Empty domain field -> fall back to the email's domain
    const domain = $('domain').value.trim().toLowerCase() || emailDomain();
    $('domain').value = domain;
    const alias = await ensureAlias(key, domain, $('suffix').value);
    const contact = await sl(`/api/aliases/${alias.id}/contacts`, key, { contact: email });

    // Mail clients show the name part, e.g. "bob at acme.com" <reply+xyz@example.com> renders as bob at acme.com
    const to = formatTo(email, contact.reverse_alias_address, nameFormat);
    await navigator.clipboard.writeText(to);

    // Result rows built as text nodes: email is user input, so no innerHTML
    const row = (label, value) => {
      const div = document.createElement('div');
      div.append(Object.assign(document.createElement('span'), { textContent: label }), value);
      return div;
    };
    $('out').innerHTML = '<div class="ok">✓ Copied. Paste into the To field.</div>';
    $('out').append(
      row('To', email + (contact.existed ? ' (existing contact)' : '')),
      row('From', alias.email),
      row('Via', contact.reverse_alias_address),
    );

    // Point the current tab at mailto:, Firefox hands it to the mail app and keeps the page; tabs.create left a blank tab
    // Opened from a mailto: link: compose in the clicked link's tab, keeping its subject/body, then close
    if (mailto) {
      await browser.tabs.update(mailto.tab, { url: buildMailto(to, mailto) });
      return window.close();
    }
    if (compose) browser.tabs.update({ url: buildMailto(to) });
  } catch (err) {
    $('out').className = 'error';
    $('out').textContent = `Error: ${err.message}`;
  }
  $('form').querySelector('button').disabled = false;
};
