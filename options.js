// Show default-domain, name-format and compose preferences, loading domains from SimpleLogin
async function showPrefs(key) {
  const { defaultSuffix, compose, nameFormat = 'email' } = await browser.storage.local.get(['defaultSuffix', 'compose', 'nameFormat']);
  fillSelect($('suffix'), await refreshSuffixes(key), defaultSuffix);
  $('compose').checked = !!compose;
  $('nameFormat').value = nameFormat;
  $('prefs').hidden = false;
}

// Preferences save on change
$('suffix').onchange = () => browser.storage.local.set({ defaultSuffix: $('suffix').value });
$('nameFormat').onchange = () => browser.storage.local.set({ nameFormat: $('nameFormat').value });
$('compose').onchange = () => browser.storage.local.set({ compose: $('compose').checked });

// Check the key against SimpleLogin before saving it
$('form').onsubmit = async e => {
  e.preventDefault();
  const key = $('key').value.trim();
  try {
    const { email } = await sl('/api/user_info', key);
    await browser.storage.local.set({ key });
    $('out').textContent = `Saved for ${email}.`;
    await showPrefs(key);
  } catch (err) {
    $('out').textContent = `Key rejected: ${err.message}`;
  }
};

// Existing key: show preferences straight away
browser.storage.local.get('key').then(({ key }) => {
  if (!key) return;
  $('out').textContent = 'A key is already saved. Save again to replace it.';
  showPrefs(key).catch(err => $('out').textContent = `Error: ${err.message}`);
});
