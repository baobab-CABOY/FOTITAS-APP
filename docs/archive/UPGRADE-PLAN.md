# FOTITAS upgrade plan: smaller, safer, easier to fix

> **Superseded 2026-12-17 by `docs/ARCHITECTURE-REVIEW.md`** (Fable review, owner approved D1–D5, checked by Opus in its §12). The plan of record and the task backlog are there (§10). This file is kept for history; §0 owner decisions still hold except where the review's §11 changes them.

Written 2026-12-17 by Claude (planner), from the repo at `dca218b` (V1.9.1) and the owner's past FOTITAS chats. Status: **proposal, owner to approve.** Nothing in phases 1–6 is built yet.

Goal in one line: **the app stays the same for users, but the code becomes many small, labelled pieces**, so each fix costs fewer tokens, breaks less, and can be checked by any engineer or AI.

## 0. Owner decisions (2026-12-17)

| Question | Decision |
|---|---|
| `multi/` fork | **Removed.** Multi-print stays in the roadmap as an idea (a future mod in the main app). |
| New features during the restructure | **Paused for new mods.** Bug fixes and printer fixes continue. |
| Order | **Tidy first, then the iPhone app** (IOS-PATH I1 reuses the clean printer pieces). |
| Owner time | More than 5 hours a week for print tests and approvals. |
| React + TypeScript (TECHNICAL-ARCHITECTURE) | **Decide later.** The split below keeps that door open and gives TypeScript-style checks without a build step. |
| Biggest pains | Cost (tokens) and "too big to control". |

## 1. Where we are (measured 2026-12-17)

`index.html` grew from ~500 KB (2026-12-07) to **1.85 MB, 16,300 lines, ~810 functions, ~460k tokens** in ten days.

| Part of `index.html` | Size | Notes |
|---|---|---|
| Main script | 648 KB | printers, pipeline, UI, everything before Dec 9 |
| Translations (`i18nData`, JSON) | 306 KB | data, not code: easy to move out |
| Patch block `dec9d` | 206 KB | added on top, named by date |
| HTML markup | 168 KB | all screens and tabs |
| CSS | 157 KB | all themes |
| Patch block `v190` | 106 KB | named by version |
| `betaScript` | 85 KB | BETA mods |
| `dec9Mods`, `v184`, `blendScript`, others | ~180 KB | more stacked patches |

What this means:
- **Cost:** any agent that searches or reads the file pays for a huge context; a small fix routinely costs a big session.
- **Control:** code is grouped by the day it was written (`dec9d`, `v190`), not by what it does. A fix in one place can quietly break another, and nobody (human or AI) can review it as a whole.
- **Tests:** 22 simulation tests exist but GitHub only checks syntax on push. Bugs can come back unnoticed.
- **Data and privacy:** accounts (14+), cloud and community are live for friends. Database changes are SQL files run by hand (V1.9.1's `v191` is written but not applied). About 160 places write HTML straight into the page, which matters once strangers can post text.
- **Docs:** ~700 KB across 30+ files, with overlap (CHANGELOG + archive, STATUS 35 KB, APP-REFERENCE 51 KB). The start-up read alone is ~50 KB.

Only you and friends use the app, so **now is the cheapest moment** to restructure.

## 2. Targets (how we know it worked)

| Goal | Measure | Today | Target |
|---|---|---|---|
| Less tokens | Fixed start-up read | ~50 KB | **≤ 10 KB** (`START.md` + `STATUS` summary) |
| Less tokens | What a typical fix reads | grep through 1.85 MB | **one folder, ≤ 60 KB** |
| Control | Largest code file | 1.85 MB | **≤ 60 KB** (CI warns above) |
| Fewer bugs | Tests run on every push | syntax only | **all jsdom tests + mod e2e + print-byte snapshots** |
| Fewer bugs | Bug fixed without a test | common | **never** (every fix adds a test) |
| Safety | Bytes sent to printers change by accident | undetected | **caught by snapshots** |
| Privacy | Database changes | by hand | **migrations in the repo, tested on staging first** |
| Others can help | New engineer/AI finds the code for "the M110 driver" | search | **`js/printers/drivers/m110.js`** |

## 3. Target shape (no build step, still GitHub Pages)

```
index.html              ~20 KB shell: page skeleton + list of scripts
START.md                one page: what to read for which job
css/                    base.css, themes/*.css
i18n/                   en.json, fr.json, es.json
js/
  core/                 app state, events, storage (Roll, settings), log, memory limit
  printers/
    transport.js        the BT object: the ONLY place that talks Bluetooth
    heat.js             heat model, pacing, cool-down, Stop
    detect.js           model table + auto-detect
    drivers/            m02x.js, mxw01.js, m110.js, niimbot.js, gb0x.js, escpos.js, ...
  pipeline/             source → transforms → shape → develop (dither/look) → print
  mods/                 one file per mod + registry.js (follows docs/MODS.md)
  community/            accounts, cloud, posts, moderation
  ui/                   tabs, help, tour, themes switcher, safe-HTML helper
vendor/                 third-party code, unchanged
supabase/migrations/    numbered SQL, applied by the Supabase CLI
tests/                  + tests/snapshots/ (expected printer bytes)
```

Rules that keep it from crumbling as it grows:
1. **One job per folder.** A printer fix touches `js/printers/`; a mod touches its own file and maybe `registry.js`. Anything wider needs a written reason in the plan.
2. **Contracts, written down.** Driver: `{ name, widthPx, connect(), printBitmap(mono, w, h), disconnect() }`. Mod: `docs/MODS.md`. Transport: `BT`. Each contract gets JSDoc types and `// @ts-check`, so the editor and CI catch wrong use without TypeScript or a build.
3. **Size limits in CI:** warn when a code file passes 60 KB or a function passes ~100 lines.
4. **Every folder has a `README.md`** (one page): what is here, its contract, its tests. This is what AIs read instead of the code.
5. **Safety stays central:** heat, pacing, cancel and Stop live in `heat.js` and `transport.js` only, and every driver goes through them.
6. **Safe HTML only:** user or server text goes through one helper (`ui/safe.js`), never raw `innerHTML`. CI flags new raw uses.
7. **Cache busting:** scripts load as `js/...?v=1.9.x` so Bluefy never mixes old and new files.

## 4. Phases

Each phase ends with a gate. Weeks are estimates at 5+ owner-hours a week.

### Phase 0: prepare (done 2026-12-17)
- `multi/` removed; multi-print kept as a roadmap idea; `docs/MULTI.md` moved to `docs/archive/`.
- This plan; agent files in `.claude/agents/` (builder, reviewer, chores).
- `docs/CODE-MAP.md` (11 KB, made by `scripts/code-map.py`): every script block with its size and function names. Read it instead of `index.html` when planning.

### Phase 1: safety net (week 1, no app change)
1. **CI runs everything on every push and pull request:** jsdom suite, `e2e_mods.py`, syntax check. Red CI = no merge.
2. **Print-byte snapshots:** for each driver, a fixed test image goes through the pipeline into a fake printer, and the exact bytes are saved in `tests/snapshots/`. When code is moved later, the bytes must stay identical. This is what lets us restructure without breaking printing.
3. **Pipeline snapshots:** same idea for the image steps (dither, look) using the existing `tests/golden/`.
4. **Docs diet:** `START.md` (one page), STATUS cut to "now" (history to the archive), CHANGELOG keeps the last 5 versions, AGENTS.md updated (real sizes, agents, no `multi/`).
5. **Release tags:** every release gets a git tag (`v1.9.1`), so any old build can be opened by its link.
- Gate: CI green on `main`; snapshots exist for every driver; start-up read ≤ 10 KB.

### Phase 2: move out the easy big pieces (week 2, no logic change)
1. Translations → `i18n/*.json` (−306 KB).
2. CSS → `css/` (−157 KB).
3. Large data tables (model table, paper catalogue, haiku, ideas) → `data/*.json`.
- `index.html` drops from 1.85 MB to about 1.3 MB with zero code changes.
- Gate: tests + snapshots identical; owner does a 10-minute check on iPhone Bluefy (loads, prints M02X + C9, French works).

### Phase 3: split the code by job (weeks 2–4)
Done as **plain `<script src>` files in the same order first**: the text is moved, not rewritten, so behaviour cannot change. Order:
1. **Printers** (`transport`, `heat`, `detect`, one file per driver). Most important for safety and for the iPhone app.
2. **Pipeline.**
3. **Community + accounts.**
4. **Mods**, one file each (40+), plus `registry.js`.
5. **Dissolve the date-named patch blocks** (`dec9*`, `v184`, `v190`, `betaScript`) into the right folders. Where two versions of the same function exist, the later one wins and a test pins it.
- Each slice: builder agent moves it → tests + byte snapshots must match → reviewer agent for printers, community and data → owner print test on the M02X and C9 (plus M110/B1 when touched).
- Gate: `index.html` ≤ 30 KB; every code file ≤ 60 KB; all snapshots identical; owner print test passed.

### Phase 4: real modules and guards (week 5)
1. Printers and pipeline become ES modules with explicit imports (no hidden globals between them).
2. `// @ts-check` + JSDoc types on the contracts (driver, transport, mod, Roll item, `.fotitas` file).
3. CI checks: file size limit, raw `innerHTML`, no `navigator.bluetooth` outside `transport.js`, no secrets, FR/ES strings present.
- Gate: CI enforces all rules; a new agent can fix a driver reading only `START.md` + `js/printers/README.md` + the driver file.

### Phase 5: data, safety and privacy (in parallel with 3–4)
1. **Database as code:** SQL files → `supabase/migrations/`, applied by the Supabase CLI; a free **staging** project gets every change first; Row Level Security tests run in CI against it. Apply the pending `v191`.
2. **Safe HTML pass:** move the ~160 raw writes to the safe helper, community and profile text first.
3. **Roll saved on the device** (IndexedDB) so work survives a reload (long-open bug).
4. **Privacy check:** a one-page data map (what is stored, where, who can see it, how it is deleted), 14+ age handling, delete-account test end to end, the hidden-post picture link fix, leaked-password protection with the Supabase Pro plan before launch. Links to `docs/LEGAL.md`.
- Gate: live database = migrations in the repo; no raw HTML from users; delete-account test passes on staging.

### Phase 6: back to building
- **iPhone app** (`IOS-PATH.md` I1): Capacitor bundles the split web app; only `js/printers/transport.js` gets a native Bluetooth backend.
- New mods resume, each one a new file using the mod contract.
- React/TypeScript decision, with evidence from phases 3–4 (is plain JS + `@ts-check` enough?).

## 5. How we work (the upgrade to our ways)

**Roles**

| Who | Model | Does |
|---|---|---|
| Owner | you | decides, prints, approves merges |
| Planner | Opus (this kind of chat) | turns a batch of requests into a written plan |
| Builder | Sonnet (`.claude/agents/builder.md`) | does one planned change, smallest diff |
| Reviewer | Opus, fresh (`reviewer.md`) | reviews printer, data, account and security changes before merge |
| Chores | Haiku (`chores.md`) | mechanical jobs: tags, changelog trims, line maps |
| Second opinion | Fable, only occasionally | one critical review of a big architecture plan (like this one) |

**One batch, one branch, one pull request.** CI must be green, the reviewer signs off on risky changes, you merge. `main` is always printable.

**Every bug fix adds a test** that would have caught it.

**Session start:** `START.md` + the README of the folder being worked on. Nothing else unless needed.

**Release ritual:** tests green → version bump → tag → owner test procedure (`docs/TESTING.md`) → mirror STATUS.

## 6. Risks and how we avoid them

| Risk | Guard |
|---|---|
| Printing breaks during the move | byte snapshots must match; owner print test after each printer slice |
| Bluefy serves a mix of old and new files | `?v=` on every script; first log line shows the build |
| Many small files load slower on the phone | measure in Phase 2; if needed, a tiny bundling step later (only then) |
| Two copies of a function hidden in old patch blocks | Phase 3.5 dissolves them with a test for each |
| Owner overload | max one test session per week; each test ≤ 15 min |
| Restructure drags on | phases have gates; if a slice stalls, ship what is done (each slice works on its own) |

## 7. Ideas kept for later
- **Multi-print** (up to 5 printers, one image split into bands): rebuild as a mod on top of `js/printers/` once Phase 3 is done. Old design: `docs/archive/MULTI.md`; never tested on real printers.
