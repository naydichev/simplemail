# simplemail

An unofficial Firefox extension for [SimpleLogin](https://simplelogin.io). It gives you a
reverse alias for any contact in two clicks, so you can email anyone from an alias.

> **Disclaimer:** simplemail is an independent project. It is not affiliated with, endorsed by,
> or sponsored by Proton AG or SimpleLogin.

```
click mailto: link ──► popup, prefilled ──► Enter ──► mail client opens
  (or toolbar icon)      contact + domain               To: "bob at acme.com" <reply+…@your-alias>
                                                        subject/body kept from the link
```

## What it does

1. You give it a contact, e.g. `bob@acme.com`.
2. It finds or creates the alias `acme.com@<your alias domain>` on your default mailbox.
3. It creates the contact on that alias and copies `"bob@acme.com" <reverse alias>` to the clipboard.
4. Optionally, it opens your mail client with the reverse alias in the To field.

A left-click on a `mailto:` link opens the popup with the link's recipient filled in. The
link's `subject=` and `body=` carry over to the mail client. Ctrl/Cmd/Shift/Alt-click opens
the link normally.

## Setup

1. Install the extension from [addons.mozilla.org](https://addons.mozilla.org/firefox/addon/simplemail/). The setup page opens.
2. Create an API key at [SimpleLogin → API Keys](https://app.simplelogin.io/dashboard/api_key).
3. Paste the key and click **Save**.
4. Pick your default alias domain and how contacts show in your mail client.

## Privacy

See [PRIVACY.md](PRIVACY.md). In short: the extension talks only to `app.simplelogin.io`,
with your own API key. It collects nothing and has no analytics.

## Development

No build step and no dependencies.

- Run: open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → `manifest.json`.
- Test: `node test.js` and `npx web-ext lint`. CI runs both on every PR.
- Package: `npx web-ext build` writes the zip to `web-ext-artifacts/`.
- Release: bump `version` in `manifest.json`, merge, then push a matching tag
  (`git tag v0.3 && git push origin v0.3`). The `release` workflow submits it to AMO and creates a GitHub release.
