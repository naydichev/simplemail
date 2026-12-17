const API = 'https://app.simplelogin.io';
const $ = id => document.getElementById(id);

// Call SimpleLogin; throw the API's error message on non-2xx
async function sl(path, key, body) {
  const res = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authentication: key, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `${res.status} ${path}`);
  return json;
}

// Fetch and cache the alias domains usable as <domain><suffix>, e.g. '@example.com'
// ponytail: fixed '@…' suffixes only; random-word ones ('.cat@simplelogin.com') give a new address each time
async function refreshSuffixes(key) {
  const { suffixes } = await sl('/api/v5/alias/options', key);
  const list = suffixes.map(s => s.suffix).filter(s => s.startsWith('@'));
  await browser.storage.local.set({ suffixes: list });
  return list;
}

// Fill a <select> with suffixes, preselecting `selected` (first one if absent)
// Label drops the '@' (the popup shows it between the fields); value keeps it: '@x.com' -> label 'x.com'
function fillSelect(select, suffixes, selected) {
  select.replaceChildren(...suffixes.map(s => new Option(s.slice(1), s, false, s === selected)));
}

// Split a mailto: link into first recipient, subject and body, e.g.
// 'mailto:bob@acme.com?subject=Hi&body=1+1' -> { to: 'bob@acme.com', subject: 'Hi', body: '1+1' }
// '+' stays literal: RFC 6068 mailto is not form encoding, so no URLSearchParams
// ponytail: first recipient only; cc/bcc dropped so real addresses don't leak past the alias
function parseMailto(href) {
  const dec = s => { try { return decodeURIComponent(s); } catch { return s; } };
  const splitOnce = (s, sep) => { const i = s.indexOf(sep); return i < 0 ? [s] : [s.slice(0, i), s.slice(i + 1)]; };

  const [addr, query = ''] = splitOnce(href.replace(/^mailto:/i, ''), '?');
  const p = {};
  for (const kv of query.split('&')) {
    const [k, v = ''] = splitOnce(kv, '=');
    p[dec(k).toLowerCase()] ??= dec(v);
  }

  const to = (dec(addr) || p.to || '').split(',')[0].trim();
  return { to, subject: p.subject || '', body: p.body || '' };
}

// Build mailto:<to>?subject=…&body=…, skipping empty fields
function buildMailto(to, { subject, body } = {}) {
  const q = Object.entries({ subject, body }).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`);
  return 'mailto:' + encodeURIComponent(to) + (q.length ? '?' + q.join('&') : '');
}

// To-field text for a contact, per the nameFormat setting:
// email: "bob@example.com" <reverse>, at: "bob at example.com" <reverse>, none: bare reverse alias
function formatTo(email, reverse, nameFormat = 'email') {
  if (nameFormat === 'none') return reverse;
  const name = nameFormat === 'at' ? email.replace('@', ' at ') : email;
  return `"${name}" <${reverse}>`;
}
