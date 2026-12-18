# FOTITAS

**AI / contributor instructions:** start with [`AGENTS.md`](AGENTS.md); the standing workflow is summarised in [`CONTRIBUTING.md`](CONTRIBUTING.md). The repo is the source of truth for every project session.

Instant thermal photo camera as a single-file web app. Runs in Bluefy (iPhone) or Chrome, prints over Web Bluetooth.

- App: `index.html` (markup) + `legacy/*.js` + `css/app.css` + `i18n/data.js` (vanilla JS, no build step; split in task 1.7). Live at GitHub Pages (HTTPS, needed for the live camera).
- Docs: `docs/TECHNICAL-ARCHITECTURE.md` (approved web/iOS/Android stack and migration plan), `docs/APP-REFERENCE.md` (current app structure, IDs, behaviours), `docs/BUGS-FIXES-LOG.md` (bugs, fixes, decisions), `CHANGELOG.md`.
- Tests: `tests/t4.js` (jsdom simulation, not hardware). `cd tests && npm i jsdom @napi-rs/canvas && node t4.js ../index.html`

Printers: Phomemo M02X (`ff00`), cat/MXW01 (`ae30`, unverified). Real-printer behaviour is verified by hand from the on-screen debug log.


## Fork: Multi-print
The old `multi/` fork was removed on 2026-12-17; multi-print is a roadmap idea (`docs/archive/MULTI.md`). The restructure plan is `docs/ARCHITECTURE-REVIEW.md`; AI sessions start at `START.md`.

- Docs (all in `docs/`): STATUS (what is verified), ROADMAP, STORE-PORT, DECISIONS, PRINTER-PROTOCOLS, MARKET-AND-TEST-PRINTERS, INCOME-ROADMAP, PLATFORM-STRATEGY, FACE-BLEND, APP-REFERENCE, BUGS-FIXES-LOG, MULTI.
- Working rules: CONTRIBUTING.md.
