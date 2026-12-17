// node test.js — checks mailto parsing/building and name formats in common.js
const assert = require('assert');
const vm = require('vm');
const ctx = {};
vm.runInNewContext(require('fs').readFileSync(__dirname + '/common.js', 'utf8') + ';this.p=parseMailto;this.b=buildMailto;this.f=formatTo', ctx);

const eq = (href, want) => assert.deepStrictEqual({ ...ctx.p(href) }, want, href);
eq('mailto:bob@acme.com', { to: 'bob@acme.com', subject: '', body: '' });
eq('MAILTO:bob@acme.com?Subject=Hi%20there&body=1+1%0Aa=b', { to: 'bob@acme.com', subject: 'Hi there', body: '1+1\na=b' });
eq('mailto:a@x.com,b@y.com?cc=c@z.com', { to: 'a@x.com', subject: '', body: '' });
eq('mailto:?to=bob%40acme.com&subject=%E2%9C%93', { to: 'bob@acme.com', subject: '✓', body: '' });
eq('mailto:bob@acme.com?subject=100%&body=what?', { to: 'bob@acme.com', subject: '100%', body: 'what?' });

assert.strictEqual(ctx.b('"b@a.com" <r@x>', { subject: 'Hi & bye', body: '1+1\n' }),
  'mailto:%22b%40a.com%22%20%3Cr%40x%3E?subject=Hi%20%26%20bye&body=1%2B1%0A');
assert.strictEqual(ctx.b('r@x'), 'mailto:r%40x');
assert.strictEqual(ctx.f('bob@example.com', 'r@x'), '"bob@example.com" <r@x>');
assert.strictEqual(ctx.f('bob@example.com', 'r@x', 'at'), '"bob at example.com" <r@x>');
assert.strictEqual(ctx.f('bob@example.com', 'r@x', 'none'), 'r@x');
console.log('ok');
