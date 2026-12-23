# START HERE (every AI session, every task)

FOTITAS turns photos, drawings and text into thermal-paper art on cheap Bluetooth mini printers. Web app today (Bluefy on iPhone, Chrome on Mac/Android), iPhone app next, then Android. Free core for life. The owner is a creative non-engineer: plain words, short replies, technical detail only in tables or code blocks.

## Read this, then only what your task needs

1. This file and `AGENTS.md` (rules). Nothing else is a fixed read.
2. Your task: `docs/ARCHITECTURE-REVIEW.md` §10 (backlog) gives each task its files and "done when". Read only the rows you work on (corrections are already folded in).
3. The table below.

| Your task touches | Read |
|---|---|
| Printers, Bluetooth, heat, Stop | `docs/ARCHITECTURE-REVIEW.md` §2 contracts + §3a, `docs/STATUS.md` (4 KB: printer table + open now), `docs/PRINTER-PROTOCOLS.md` (that driver only) |
| Which printers and families exist, what to build next | `docs/PRINTERS.md` §1–§4 (model list §5 is generated: `node scripts/printer-table.cjs`) |
| A mod | `docs/MODS.md`, `docs/ARCHITECTURE-REVIEW.md` §3b |
| DIY mod files (`.fotitas`, `"fotitas_mod"`) | `docs/MOD-FORMAT.md` |
| Accounts, cloud, Community, database | `docs/ARCHITECTURE-REVIEW.md` §5, `docs/supabase/`, `docs/LEGAL.md` |
| A product or architecture decision | `docs/DECISIONS.md` (last 40 lines), `docs/ARCHITECTURE-REVIEW.md` |
| UI text | `docs/I18N.md` (every new string needs FR + ES) |
| Testing with the owner | `docs/TESTING.md` |
| iPhone app | `docs/IOS-PATH.md` |
| The plan after 2026-12-23 | `docs/DETANGLE-ROADMAP.md` (proposal, one page); details `docs/REVIEW-2026-12-23.md` |
| Where some code is | `docs/CODE-MAP.md`, then `grep -n NAME legacy/*.js \| cut -c1-200` (code is in `legacy/`, CSS in `css/app.css`, translations in `i18n/data.js`, markup in `index.html`) |

Do **not** read whole: `legacy/01-main.js` (632 KB), `legacy/08-dec9d.js`, `i18n/data.js`, `css/app.css`; `CHANGELOG.md` whole, `versions/`, `vendor/`, `docs/i18n/`, `docs/archive/`, `assets/`, `fonts/`.

## Six hard rules

1. **Never push to `main`.** Branch → pull request. Docs/tests/CI only + green CI → the agent merges. App code, printers, database, releases → the owner says merge (`AGENTS.md` Git 3).
2. **Printer bytes, pacing, heat and Stop never change by accident.** If a printer recording (transcript) changes, stop and hand back: it needs an owner print.
3. **Honest claims.** A printer "works" only with a real print + log + version in `docs/STATUS.md`. Simulation is not hardware.
4. **Every new UI string has French and Spanish** (`tests/t23.js` checks).
5. **No new services, uploads, trackers or libraries** without the owner's yes.
6. **Old `.fotitas` files, settings and the Roll keep loading.** A format change needs a migration and a test.

## Commands

```
cd tests && npm test                 # full jsdom suite (before release / printer, heat, data changes)
node tests/t23.js index.html         # translations
python3 tests/e2e_mods.py            # every mod: open / OFF / reopen / Reset
grep -n 'function NAME' legacy/*.js | cut -c1-200   # find one function, then sed -n 'A,Bp' FILE | cut -c1-200
node scripts/verify-split.mjs --stamp               # after editing a file in legacy/, css/ or i18n/ (refreshes its ?v=)
```

## Status in one line

V1.9.3 BETA (2026-12-23; 18 V2 drivers, Rongta R22A proven, paper question for every printer). **Plan 2026-12-21: shortest path to the App Store (`docs/ARCHITECTURE-REVIEW.md` §10, steps A–E).** Restructure Phase 1 in progress. Done: 1.1 (CI runs every test; `main` requires green checks), 1.9 (docs diet). 1.7 (code split into `legacy/`, `css/`, `i18n/`; check `scripts/verify-split.mjs`; merged 2026-12-18; owner reports it tested OK in Bluefy with M02X + C9, no log). 1.2 (printer transcripts: `tests/transcripts/`, M02X, C9, M110, B1 test card; a changed byte fails CI), 1.3 (all 15 drivers, test card + photo), 1.8 (size limits: `node scripts/budget.mjs`), 1.6 (duplicate globals: `node scripts/dup-globals.mjs`), 2.2 (fake printer connection + driver conformance check, `src/engine/`). **Next: 1.4** (needs your Roll / mod / settings exports). New mods paused until the mod host exists (P3 since §13). Printers verified by the owner: M02X, C9 (MXW01). Everything else is `unverified`.
