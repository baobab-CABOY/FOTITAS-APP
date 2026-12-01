# FOTITAS

**AI / contributor instructions:** start with [`AGENTS.md`](AGENTS.md); the standing workflow is summarised in [`CONTRIBUTING.md`](CONTRIBUTING.md). The repo is the source of truth for every project session.

Instant thermal photo camera as a single-file web app. Runs in Bluefy (iPhone) or Chrome, prints over Web Bluetooth.

- App: `index.html` (vanilla JS, no build step). Live at GitHub Pages (HTTPS, needed for the live camera).
- Docs: `docs/APP-REFERENCE.md` (architecture, IDs, behaviours), `docs/BUGS-FIXES-LOG.md` (bugs, fixes, decisions), `docs/ASSET-LIBRARY.md` (thermal illustration sources and rights), `CHANGELOG.md`.
- Tests: `tests/t4.js` (jsdom simulation, not hardware). `cd tests && npm i jsdom @napi-rs/canvas && node t4.js ../index.html`

Printers: Phomemo M02X (`ff00`), cat/MXW01 (`ae30`, unverified). Real-printer behaviour is verified by hand from the on-screen debug log.


## Fork: Multi-print
`multi/index.html` is a fork with up to 5 printers printing one split image at once. See `docs/MULTI.md`.

- Docs (all in `docs/`): STATUS (what is verified), ROADMAP, STORE-PORT, DECISIONS, PRINTER-PROTOCOLS, MARKET-AND-TEST-PRINTERS, FACE-BLEND, APP-REFERENCE, BUGS-FIXES-LOG, MULTI.
- Working rules: CONTRIBUTING.md.
