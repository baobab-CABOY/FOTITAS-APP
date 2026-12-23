# FOTITAS

**AI / contributor instructions:** start with [`AGENTS.md`](AGENTS.md); the standing workflow is summarised in [`CONTRIBUTING.md`](CONTRIBUTING.md). The repo is the source of truth for every project session.

Thermal photo and craft app for cheap Bluetooth mini printers. Web app today; iPhone app next. Runs in Bluefy (iPhone) or Chrome, prints over Web Bluetooth.

- App: `index.html` (markup) + `legacy/*.js` + `css/app.css` + `i18n/data.js` (vanilla JS, no build step; split in task 1.7). Live at GitHub Pages (HTTPS, needed for the live camera).
- Plan: `docs/ROADMAP.md` (the only one). Contracts and task cards: `docs/ARCHITECTURE-REVIEW.md`. App structure: `docs/APP-REFERENCE.md`. Bugs and fixes: `docs/BUGS-FIXES-LOG.md`. Changes: `CHANGELOG.md`.
- Tests: `cd tests && npm ci && npm test` (simulation, not hardware).

Printers: families in `docs/PRINTERS.md`, what really printed in `docs/STATUS.md`.


The old `multi/` fork was removed on 2026-12-17 (`docs/archive/MULTI.md`). Older plans are in `docs/archive/`.

Working rules: `AGENTS.md`, `CONTRIBUTING.md`.
