# START HERE (every AI session, every task)

FOTITAS turns photos, drawings and text into thermal-paper art on cheap Bluetooth mini printers. Web app today (Bluefy on iPhone, Chrome on Mac/Android), iPhone app next, then Android. Free core for life. The owner is a creative non-engineer: plain words, short replies, technical detail only in tables or code blocks.

## Read this, then only what your task needs

1. This file and `AGENTS.md` (rules). Nothing else is a fixed read.
2. What comes next: `docs/ROADMAP.md`, the **only** plan. Your task's card (files, "done when"): `docs/ARCHITECTURE-REVIEW.md` §10, only the rows you work on.
3. The table below.

| Your task touches | Read |
|---|---|
| Printers, Bluetooth, heat, Stop | `docs/ARCHITECTURE-REVIEW.md` §2 contracts + §3a, `docs/STATUS.md` (4 KB: printer table + open now), `docs/PRINTER-PROTOCOLS.md` (that driver only) |
| Which printers and families exist, what to build next | `docs/PRINTERS.md` §1–§4 (model list §5 is generated: `node scripts/printer-table.cjs`) |
| A mod (one folder: `src/mods/<id>/`) | `docs/MODS.md` (contract), `docs/MOD-KIT.md` (functions to reuse), `docs/MODS-REVIEW.md` (what was checked) |
| Mods made by people (`.fotitas`, `openmod/1`) | `docs/MOD-PROTOCOL.md`, `docs/MOD-FORMAT.md` (the guide they give to their AI) |
| Accounts, cloud, Community, database | `docs/ARCHITECTURE-REVIEW.md` §5, `docs/supabase/`, `docs/LEGAL.md` |
| Roll or cloud pictures | `docs/LIBRARY-REBUILD.md` (agreed plan), `docs/ROLL-CLOUD-FIX.md` (part 1) |
| A product or architecture decision | `docs/ROADMAP.md`, `docs/DECISIONS.md` (last 40 lines) |
| UI text | `docs/I18N.md` (every new string needs FR + ES) |
| Testing with the owner | `docs/TESTING.md` |
| iPhone app | `docs/IOS-PATH.md` |
| Marketing, videos, App Store page | `.agents/product-marketing.md` first, then `docs/MARKETING.md` or `docs/STORE-PAGE.md`; skills: `.claude/skills/MARKETING-SKILLS.md` |
| Where some code is | `docs/CODE-MAP.md`, then `grep -rn NAME legacy src \| cut -c1-200` (new code and mods are in `src/`, old code in `legacy/`, CSS in `css/app.css`, translations in `i18n/data.js`, markup in `index.html`) |

Do **not** read whole: `i18n/data.js`, `css/app.css`; `CHANGELOG.md` whole, `versions/`, `vendor/`, `docs/i18n/`, `docs/archive/`, `assets/`, `fonts/`.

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
python3 tests/people.py 12           # transform mods with real taps, random order
python3 tests/roll_page.py           # the Roll page: Raw, Prints, choosing, HD, tags
python3 tests/roll_cloud.py          # the Roll and the cloud, two phones
python3 tests/cloud_life.py          # one account on several devices: refresh, sign-out, delete
python3 tests/new_mods.py            # auto test, test prints, Thermocolor, Auto, margins
python3 tests/stack.py               # TRANSFORM mods on top of each other
python3 tests/hd_mods.py             # SD = HD in every mod (hd_switch.py: the button)
python3 tests/walk_mods.py mask      # touch every control of a mod (no name = all, about 15 minutes)
grep -rn 'function NAME' legacy src | cut -c1-200   # find one function, then sed -n 'A,Bp' FILE | cut -c1-200
node scripts/verify-split.mjs --stamp               # after editing a file in src/, legacy/, css/ or i18n/ (refreshes its ?v=)
```

## Status in one line

V1.12.0 (2026-12-30; the Roll page: Raw and Prints, chosen from every "load a picture" button). Before: V1.11.0 (2026-12-30; Roll = cloud, one library with a Trash, photos off memory). Before: V1.10.0 (2026-12-25; one Roll for phone and cloud, clean Kawaii start, transform mods pause and stack, no more BETA). Before: V1.9.9 (HD in every picture mod with one switch, TRANSFORM mods stack, Printer auto test, Test prints, Thermocolor, Look Auto). Before: V1.9.8 (every mod in its own folder behind one host, `src/core/mods/`, the same tabs in all of them), V1.9.7 (one set of picture tools for every mod, `src/core/framing.js` + `src/app/stage.js`; V1.9.6 three-block screen, `src/app/blocks.js`; on top of V1.9.5 Roll and cloud part 1 and V1.9.4: print settings shared by every printer, M221, question before an unknown printer). **Stage 1 of `docs/ROADMAP.md`: print from a native iPhone app (card 2.13).** Until 1.0 is in the App Store: nothing new unless a real bug or Apple needs it; new mods stay paused, though the host now exists (stage 5, done early for the owner). Cards done: `docs/ROADMAP.md` §8. Side job waiting for the owner: 1.4 (Roll / mod / settings exports). Printed by the owner: M02X, C9, SC03h, PeriPage, B1, M110 (B1 and M110 with open problems), Rongta R22A, M221 (first version); details and proof in `docs/STATUS.md`. Everything else is `unverified`.
