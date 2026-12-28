<p align="center">
  <img src="assets/icons/icon-192.png" alt="Scrollia icon" width="128">
</p>

# Scrollia Web

A free, multilingual web library and EPUB reader for public-domain classics.

Scrollia is named for the **scroll**, the form that carried the written word for millennia before the printed book.

## Features

- A curated catalog powered by the Scrollia API, with no hardcoded titles or catalog counts
- Work pages with edition and language selection
- An in-browser EPUB reader that fetches only the content being read through HTTP byte ranges
- Continue-reading progress stored locally in the browser
- Offline access to visited pages and opened books
- English, Spanish, French, German, Portuguese, Italian, and Chinese interfaces
- Responsive layouts, dark mode, and self-hosted fonts
- No framework, package install, analytics, ads, or build step

## Local development

Clone the repository and serve its root with any static HTTP server:

```bash
git clone https://github.com/scrollia-org/scrollia-web.git
cd scrollia-web
python3 -m http.server 8080
```

Open <http://localhost:8080>. On `localhost` and `127.0.0.1`, the client expects a compatible Scrollia API at `http://127.0.0.1:8000`; other deployments use the `scrollia-api` meta tag in each HTML page.

The API must support cross-origin requests and EPUB byte ranges, including `Range` request headers and exposed `Content-Range` response headers.

## Content and API

- `GET /site` supplies catalog counts, languages, and the landing-page shelf.
- `GET /books` supplies the searchable catalog.
- `GET /works/{id}` supplies each work page.
- `GET /download/{id}.epub` supplies the reader's EPUB.

Curating content must not require changing the web client. Do not hardcode catalog titles, language counts, or work counts.

## Optional account

Reading, downloading and rating never need an account. `account.html` creates one with a button, without e-mail or password: the API answers with a key, which is the whole identity. `session.js` keeps it in this browser and sends nothing without it. The account page shows the key again, as text and as a QR code that opens the page on another device with the key in the form; it travels after `#`, so no server sees it. `comments.js` shows the public comments of a work.

Positions stay in this browser as always, and with an account they are merged when a page opens and when leaving the reader: the latest reading wins. Signing out removes the key and the positions from the browser.

The API gives every account a random name, which can be rolled again during the first day and is then fixed, and an icon to choose: `assets/icons/avatars.svg` holds the drawings ([Lucide](https://lucide.dev), ISC), with the ids the API accepts.

New accounts wait a day before commenting. To try it at once, run the API with `SCROLLIA_ACCOUNT_WAIT_HOURS=0`.

## Offline support

Every new runtime file (HTML, JavaScript, CSS, translation, font, or image) must also be added to `PRECACHE` in `sw.js`, or it will not be available offline. Files under `tools/` are development-only and are not precached.

The service worker uses a network-first strategy. EPUB chunks are cached by byte range and file version so an opened book remains readable offline.

## Sitemap

`sitemap.xml` lists every work page. In the monorepo it is regenerated from
the API catalog on each production deploy (`./scripts/deploy-prod.sh` →
`python3 sitemap.py`). Against a live API only:

```bash
API=https://api.scrollia.org node tools/sitemap.mjs
```

## Reusable donation page

`support/` is a static, multilingual donation template. Edit only `support/config.js` to set the project name, monogram, contact, purpose, accent, HTTPS payment links and crypto channels. Empty channels stay hidden. Payment-link notes and the purpose accept either plain text or an object keyed by language.

The page provides hosted-payment presets for Ko-fi and Liberapay, configurable impact cards and steps, local SVG icons, native USDC on Base/Polygon, USDT on TRON, local QR codes, full addresses and token contracts, network warnings, clipboard fallbacks and optional memos. Real local cryptocurrency and provider logos come from the CC0-licensed Cryptocurrency Icons and Simple Icons projects; exact commits, license texts and color-only modifications are documented in `support/vendor/ICON-SOURCES.txt`. Stablecoin QR codes contain only the recipient address; the reader must choose the correct asset/network and can verify the contract in an expandable details panel. Cascade is a stated plan, not a donor choice: once donations cover Scrollia's costs, the fixed `cascade.defaultShare` of every donation is reserved and paid to the sources at the configured threshold. Until then the page says so and shows the fund at zero, with the per-source split read-only. Reserving money requires a live balance from the payment ledger instead of `cascade.current`. The page never connects a wallet, requests a private key or sends an address to a third-party QR service. Verify each receiving address, network and token contract before publishing. The QR generator is the pinned MIT-licensed Nayuki 1.8.0 ES6 build; its license and SHA-256 are in `support/vendor/`.

## Head, header and footer

Every page shares one head block (icons, theme, fonts, stylesheets), one header and one footer. Edit `tools/partials/`, never a page's copy, then run:

```bash
node tools/layout.mjs          # rewrite the pages
node tools/layout.mjs --check  # exit 1 if a page is out of date
```

`404.html` (no `app.js`) shares only the head, and `read.html` (reader bar) keeps its own. The same script keeps one `?v=N` for `styles.css`, `tokens.css`, `i18n.js` and `theme-boot.js` on every page, including those two: bump the number in `VERSIONS` when one of those files changes.

## Interface texts

After adding or removing a text in `lang/`, check that every key is used and that no language lacks one:

```bash
node tools/i18n.mjs            # exit 1 on unused, undefined or missing keys
```

## Screenshots

The dependency-free screenshot tool requires Node.js 22 or newer and Firefox:

```bash
node tools/screenshot.mjs http://localhost:8080 /tmp/scrollia-home
```

Set `LANGS="it, en"` to simulate browser language preferences, `FULL=1` for a full-page capture, or `W` and `H` for the viewport size.

## License

The web client is licensed under the [MIT License](LICENSE). Use, modification,
redistribution, and commercial use are permitted, provided that the copyright
and license notices are retained.

```text
Copyright (c) 2026 Oscar A. Virguez
```

The bundled fonts retain their SIL Open Font License; see [FONT-NOTICES.txt](assets/fonts/FONT-NOTICES.txt) and [OFL-1.1.txt](assets/fonts/OFL-1.1.txt). Book texts, edition metadata, and cover artwork are served by the API and are not part of this repository.
