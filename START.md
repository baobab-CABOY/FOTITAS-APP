# START HERE (every AI session, every task)

FOTITAS turns photos, drawings and text into thermal-paper art on cheap Bluetooth mini printers. Web app today (Bluefy on iPhone, Chrome on Mac/Android), iPhone app next, then Android. Free core for life. The owner is a creative non-engineer: plain words, short replies, technical detail only in tables or code blocks.

## Read this, then only what your task needs

1. This file and `AGENTS.md` (rules). Nothing else is a fixed read.
2. Your task: `docs/ARCHITECTURE-REVIEW.md` §10 (backlog) gives each task its files and "done when". Read only the rows you work on, **plus §12 and §13**, which correct §10 (order, task 1.7 details, drivers per family).
3. The table below.

| Your task touches | Read |
|---|---|
| Printers, Bluetooth, heat, Stop | `docs/ARCHITECTURE-REVIEW.md` §2 contracts + §3a, `docs/STATUS.md` printer table, `docs/PRINTER-PROTOCOLS.md` (that driver only) |
| A mod | `docs/MODS.md`, `docs/ARCHITECTURE-REVIEW.md` §3b |
| DIY mod files (`.fotitas`, `"fotitas_mod"`) | `docs/MOD-FORMAT.md` |
| Accounts, cloud, Community, database | `docs/ARCHITECTURE-REVIEW.md` §5 and §12, `docs/supabase/`, `docs/LEGAL.md` |
| A product or architecture decision | `docs/DECISIONS.md` (last 40 lines), `docs/ARCHITECTURE-REVIEW.md` |
| UI text | `docs/I18N.md` (every new string needs FR + ES) |
| Testing with the owner | `docs/TESTING.md` |
| iPhone app | `docs/IOS-PATH.md` |
| Where some code is in `index.html` | `docs/CODE-MAP.md`, then `grep -n NAME index.html \| cut -c1-200` |

Do **not** read: `index.html` whole (1.8 MB), `CHANGELOG.md` whole, `versions/`, `vendor/`, `docs/i18n/`, `docs/archive/`, `assets/`, `fonts/`.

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
grep -n 'function NAME' index.html | cut -c1-200   # find one function, then sed -n 'A,Bp' index.html | cut -c1-200
```

## Status in one line

V1.9.1 BETA. Restructure Phase 1 in progress. Done: 1.1 (CI runs every test; `main` requires green checks), 1.9 (docs diet). **Next: task 1.7** (cut `index.html` at block boundaries, §10 + §12.3 + §13.2), then 1.2. New mods paused until the mod host exists (P3 since §13). Printers verified by the owner: M02X, C9 (MXW01). Everything else is `unverified`.
