# simplemail

Firefox-only Manifest V2 extension, published on addons.mozilla.org (AMO). Plain scripts: no
build, no dependencies. `common.js` shares globals with the pages that load it by `<script>`
tag and with `test.js` (loaded through `vm`).

## Guardrails

- Keep `browser_specific_settings.gecko.id` as is: the AMO listing is bound to it.
- Bump `version` in `manifest.json` for every AMO upload; AMO rejects a reused version. The
  `release` workflow fails unless the pushed tag is `v` + that version.
- Keep `PRIVACY.md` true. It promises that only the contact address and alias reach
  SimpleLogin, and that a `mailto:` link's subject/body go only to the mail client. A change
  to what leaves the browser updates `PRIVACY.md` and `data_collection_permissions` with it.
- A new file that is not part of the extension goes into `ignoreFiles` in `web-ext-config.mjs`,
  or it ships in the AMO package.

## Decisions a reader would otherwise undo

- `parseMailto` decodes by hand: RFC 6068 keeps `+` literal, and `URLSearchParams` turns it into a space.
- Only the first `mailto:` recipient is used; `cc`/`bcc` are dropped so real addresses stay behind the alias.
- A clicked link reaches the popup through `storage.session` key `pending`, because a toolbar
  popup takes no URL params. The popup deletes it on read.
- `ponytail:` comments mark deliberate shortcuts and name their upgrade path.

## Verifying

`node test.js` covers mailto parsing/building and name formats. Everything else needs the
real browser: `about:debugging` → Load Temporary Add-on → `manifest.json`. An agent here cannot
drive Firefox, so say which flows the user still has to click through.
