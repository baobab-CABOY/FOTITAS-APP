# Architecture review: notes moved out of the plan (2026-12-18, unedited)

Plan of record: `docs/ARCHITECTURE-REVIEW.md`. §12 and §13 are already folded into its §10.

## 0. Five findings everything else follows from

1. **Printer drivers do not go through the transport layer.** `BT` exists (L3469–3480), but the M02X driver writes straight to the browser's Bluetooth object (L8260–8271). So do the hex box (L4060–4061), panic stop (L9274) and the printer wizard (L14164). `BT.write` itself takes a browser object (L3474–3477). `IOS-PATH.md` §1 says "only that object needs a second backend": not true yet.
2. **Heat safety is copied into each driver and tied to the screen.** M02X: L8318–8337. Cat/C9: L8198–8199. The heat model reads its settings from page controls (L3687–3688) and writes its messages into the page (L3797–3799). A new driver can skip the check and nothing notices.
3. **The printer says "TOO HOT" and the app only logs it** (L8275–8279: "Logged only: nothing acts on them"). The check that blocks a command reported to brick an M02X exists only in the manual hex box (L4054–4055).
4. **One shared "current picture" is rewritten from at least 42 places** (`let src`, L4104; a search for `src = {` finds 42 lines, L5225 to L16283). The returning bugs come from here (§9, rows 1–3).
5. **One mod lives in nine places.** Funny Mirror: card L2979, dot L4119, store entry L9394, ON test L9532, OFF L9550 and L9555, help L9786, jump map L10872, picture code L12485, reset L15259. Its picture code also reads a page control (L12487).

## 1. Verdict on `docs/UPGRADE-PLAN.md`

| Phase | Verdict | Reason |
|---|---|---|
| 0 Prepare | **Keep** (done) | CODE-MAP is useful; it should also list names declared twice. |
| 1 Safety net | **Keep, strengthen** | Snapshots must record every write, its size and every pause, not only the joined bytes: chunking and pacing are safety behaviour (L8262–8270). Add frozen data files and a release rail. |
| 2 Easy pieces out | **Keep, fold into Phase 1** | Sizes are real (CODE-MAP: 299 KB translations, 153 KB CSS). Translations become a data script, not a fetched file, so start-up order does not change. |
| 3 Split by job by moving text | **Change** | Three failures below. |
| 4 "Real modules" in one week | **Drop as a phase** | It is the main work. Do it seam by seam, contract first. |
| 5 Data, in parallel | **Change** | Rebuild the database cleanly. It becomes blocking, because Community ships in the first iPhone release. Roll-on-device moves up. |
| 6 iPhone after everything | **Change** | The iPhone spike needs only the print engine (decision D1). |
| §5 Roles | **Keep, tighten** | Review by folder touched; task cards replace most planner sessions. |
| §6 Risks | **Incomplete** | Missing: findings 1–4, shared browser storage between beta and stable, the owner as the only test bench. |

**What would make it fail:**

- **"The text is moved, not rewritten, so behaviour cannot change" is false inside a block.** In one script a function may be used above the line where it is written. Cut that script in two and the first half runs before the second exists. Cutting is only safe at today's block boundaries.
- **Sorting code by job changes its order, and order decides which copy wins.** CODE-MAP lists the same name in several blocks (`heartPath` in main and `dec9b`, `shapePath` in `betaScript` and `dec9b`, `fileToCanvas` in `betaScript` and `blendScript`). Which copy is live after a re-sort is a **guess** until task 1.6 reports it.
- **Files are not modules.** After Phase 3 an agent fixing a driver must still know every shared name. Cost drops; the bugs stay.
- **The timeline.** Five weeks for everything, with "print test after each printer slice" and "max one test session per week" in the same document. My estimate for my Phases 1–2 alone: 6 to 7 weeks at 5 owner-hours a week.

## 4. Plain JS + `@ts-check` or Vite + TypeScript?

These are separate choices. Treating them as one is what made the decision feel big.

| Choice | Answer | Why |
|---|---|---|
| Build tool (Vite) | **Now**, task 2.1 | The iPhone app needs it; file names carry a fingerprint so old and new files never mix; mods can load on demand. |
| Type checking | **Now**, strict in `src/engine` and `src/contracts` | Contracts in one `.d.ts` file; code stays `.js` with `// @ts-check`; CI runs the checker. |
| TypeScript file format | **By signal, folder by folder** | Moved code must stay comparable with the old code line for line, so it stays `.js`. |
| React | **Not planned** | Rewriting 168 KB of screens (`UPGRADE-PLAN` §1) is the likeliest way to stall. No contract depends on a screen library, so the door stays open. |

**Signals to convert a folder to `.ts`** (any one):

1. Two merged bugs in three months that the reviewer tags "types would have caught this".
2. Three or more "ignore this type error" comments in the folder, or type comments above 15 % of a file.
3. A human maintainer is about to join: convert `engine`, `library`, `cloud` first.
4. Brand-new code with many data shapes (the backup ops): write it in `.ts` from day one.

**Switching without a rewrite:** the folder no longer touches `legacy/` and passes the strict check; rename the files, delete type comments the checker no longer needs, fix what it reports. One folder per pull request, transcripts identical. Vite and the tests accept both formats side by side.

**Signal for a screen library:** a human front-end developer joins **and** a screen is being built new. Never as a migration.

## 7. Repo and AI organisation

**Docs: from 30+ files, about 700 KB (`UPGRADE-PLAN` §1), to:**

| Keep | Cap | Replaces |
|---|---|---|
| `START.md` | 4 KB | the start-up reading list |
| `AGENTS.md`, rules only | 5 KB | today's 12.8 KB |
| `docs/ARCHITECTURE.md` (this review once approved; §3 moves to the folder READMEs, §10 to the backlog) | 30 KB | TECHNICAL-ARCHITECTURE, UPGRADE-PLAN, STORE-PORT, IOS-PATH §5 |
| `docs/BACKLOG.md` | 10 KB | ROADMAP "NOW", the phase lists |
| `docs/PRINTERS.md` | 8 KB | the STATUS table; the only source of "works with" |
| `docs/DECISIONS.md` + an "in force" table on top | 3 KB table | the log stays below, not read by default |
| `docs/TESTING.md`, `LEGAL.md`, `IOS-PATH.md` (owner steps) | as is | |
| `src/*/README.md` | 3 KB each | APP-REFERENCE, MODS.md, PRINTER-PROTOCOLS |

**Archive** (`docs/archive/`, never read by default): STATUS history, CHANGELOG beyond 5 versions, CRITICAL-REVIEW, ROADMAP ideas, market and business docs. **Delete:** `docs/i18n/` mirrors once `i18n/` is the source; `versions/` after tagging (**guess:** full copies of the app that every search hits). **Project mirrors:** you call them old, and the Project description still lists the removed `/multi/` link; replace all 13 with one note: "the repo is the truth, read `START.md`".

**`START.md`:** what FOTITAS is (3 lines) · six hard rules (never push to `main`; no transcript change without a print record; heat and Stop; honest claims; FR/ES; no new services) · a table "your task touches X → read Y" · commands (`npm test -- <folder>`, `npm run check`, `scripts/fn.sh <name>` prints one legacy function) · where the backlog is.

**Agent files, exact changes:**

- `builder.md`: delete both `multi/index.html` lines. "Read `AGENTS.md` and the plan" → "Read `START.md`, your task in `docs/BACKLOG.md`, the README of the folder you touch". "No new dependencies, frameworks, build steps" → "Nothing new in `package.json` unless the task says so". Add: "Touch only the files your task lists; need another → stop and hand back." "A transcript changed → stop and hand back." "New code goes in `src/`; `legacy/` may only lose lines."
- `reviewer.md`: trigger becomes "any pull request touching `src/engine/`, `src/contracts/`, `src/library/`, `src/cloud/`, `supabase/` or `tests/transcripts/`". Add as check 0: "A transcript or a contract changed: where is the print record or the ARCHITECTURE update?" Delete "`multi/` drift".
- `chores.md`: delete `multi/`. Add: "Mechanical moves are allowed when the task supplies a script proving the moved text is identical."

**Who does what:** Sonnet builder for every task in §10. Haiku for moves, tags, doc trims. Opus reviewer on the folders above only. Opus planner only when a request has no written "done when". Fable: a review like this one, rarely.

**Rules that keep sessions cheap:**

1. A task card names its files and functions; the builder never searches the whole repo.
2. One task, one pull request, at most 400 changed lines apart from pure moves.
3. CI runs the full suite; agents run their folder's tests.
4. A search-ignore file skips `vendor/`, `docs/archive/`, `dist/`.
5. Translations one key per line (today one line is 299 KB, L15205).
6. Docs per task: tick the backlog; update a folder README only if its contract changed. The changelog is written from pull-request titles at release.

## 8. Vision

**What it is.** The creative camera for the tiny thermal printer you already own. Not a printer utility: a toy for making paper things you hand to someone.

**For whom.** People who bought a 20–40 $ printer and got bored of its app. Zine, journal and sticker makers. Hosts who want a booth strip in every hand (your Montréal events are the test bed: `BUSINESS-ROADMAP` mirror, "Dogfood Event mode").

**Cut or hide.** First screen: Photo → Look → Print, plus a shelf of at most six mods. The rest lives in the Mod Store by family, BETA in the Lab. The shelf is a data file, so you can change your mind after testing without paying for code. Protocol tools sit behind Printer doctor. Community appears after a first successful print. Labels, barcodes and receipts stay but are not featured: that is the vendors' ground (`COMPETITORS` mirror §4, point 4).

**Three things people will love and repeat:**

1. **"It just printed."** A first print inside a minute, and a "works with" list that never lies, each model shown with its real logo print.
2. **Paper worth keeping:** booth strips, long murals, stickers. The object is the advert.
3. **"My printer works because I helped."** The wizard, the challenges and a name on the "works with" page turn users into the people who grow it.

## 9. Ten ways this crumbles in 12 months, and the guard

"Bug log" = `docs/BUGS-FIXES-LOG.md`.

| # | How it breaks | Evidence | Guard |
|---|---|---|---|
| 1 | Mods bring old pictures and settings back | Bug log: "Reset (and start-up) switched Funny Mirror and Optical back on", "Mods / filters back after signing in", "Arrow sticker on every start-up", "closing a maker mod could bring back an older photo"; finding 4 | The recipe is the only truth; the mod host owns ON / OFF / Reset |
| 2 | Two things with one name | Bug log: "duplicate ID `btnCloudBack`", "duplicate ID `tabBoothCard`"; CODE-MAP duplicates | Modules; ids prefixed by mod; CI fails on duplicate ids |
| 3 | One start-up failure kills its neighbours | Bug log: "Font buttons … were dead since stage A" (`wire()` threw), "BETA generator cards would not open" | Each mod mounts on open, inside its own error fence; "every card opens" test |
| 4 | A driver change weakens safety unnoticed | Findings 1–3; bug log: "M110 Optical > 15 cm", "M110 Intensity did nothing" | Guard, per-driver limits, transcripts, conformance test |
| 5 | Claims outrun proof | 2 printers owner-verified, about 90 listed (`CRITICAL-REVIEW` §1) | `evidence` per driver; every "works with" text generated from `PRINTERS.md` |
| 6 | Someone loses their work | Roll not kept on the device (`UPGRADE-PLAN` Phase 5.3); 4 separate databases (L9593, L10330, L13421, L15409) and 48 `localStorage` key names (search count), none versioned; bug log: "Custom kits … erased everything" | Library with a schema number, migrations, frozen V1.9.1 files, per-channel names, automatic export before a migration |
| 7 | The database drifts, or a policy is too wide | §5 | Migrations only; policy tests in CI; clean rebuild |
| 8 | Community outgrows one admin | Hidden picture public by link (`ROADMAP`); filter and limits in the app only | Post status, approve-first while small, server limits, private bucket |
| 9 | The code swells again | 3.5× in ten days; blocks named by date (CODE-MAP) | "Legacy only shrinks"; file budgets in `src/`; mods load on demand |
| 10 | The platform moves under us | Three `display: contents` bugs (bug log); stale cached builds (`TESTING.md` §0); an iPhone can suspend the app in mid-print | WebKit test run; fingerprinted file names; `guard.onSuspend()`; versions pinned, updated once a quarter |

## 11. Owner decisions

**All five approved by the owner on 2026-12-17 ("Yes to all").** They go into `docs/DECISIONS.md` when the docs are rewritten after approval of this review.

| # | Decision | Owner answer | Trade-off |
|---|---|---|---|
| D1 | Run the iPhone spike (2.13) right after the print engine, not after the whole tidy | **Yes (approved)** | One or two sessions early; Bluetooth surprises surface while the contract is cheap to change |
| D2 | When the printer itself reports "too hot", always pause, even with Heat-safe off | **Yes (approved)** | A long print may pause where today it does not; one M02X print test |
| D3 | Community is "approve first" while small; deleting an account removes that person's posts unless they choose to keep them | **Yes (approved)** | You approve each post for now; reverses "posts stay" (2026-12-14, 12-17) |
| D4 | New database in the Canada (Montréal) region, and buy the web address now | **Yes (approved)** | About 15 $ a year; changing address later strands every picture saved in a browser |
| D5 | Roll items never change (editing makes a copy); new mods stay paused until the mod host exists (during P4) | **Yes (approved)** | The mod pause runs about two months longer than the current plan implies |

## 12. Check by Claude Opus before merge (2026-12-17)

Every citation below was re-read in `index.html` at `a0dc7af` and in `docs/supabase/*.sql`. Line numbers in this review are right to within 2 lines.

**Confirmed:** findings 1–3 (`m02xWrite` L8262, hex box L4054–4061, `panicStop` L9268–9275, wizard L14164, "Logged only" L8275), finding 4 (42 lines with `src = {`), §9 row 6 (48 `localStorage` key names, 4 databases: `fotita`, `fotita-community`, `fotitasFonts`, `fotitasVideos`), `versions/` (30 full copies, 25 MB), `cmods update own` (no guard on `votes` / `hidden` on update: **real gap**).

**Corrections, applied to the plan:**

1. **§5 tier: not a gap.** The `profiles_guard` trigger (schema.sql L122–130) already resets `tier` unless the caller is an admin. Keep a policy test for it in P3; no fix needed.
2. **§10 task 1.5 + §2 "per-channel names": stable and beta must be different web origins.** On one origin (`baobab-caboy.github.io`) they share all 48 `localStorage` keys and the 4 databases, and the legacy code cannot be renamed per channel until P3. A beta test could rewrite the owner's and friends' real Roll and settings. Fix: **stable on the new domain (D4)**, beta and previews on `github.io` / preview hosts. Moving stable to the domain strands today's on-device data once: before the switch, the owner exports the Roll (`.fotitas`) and re-imports it (3 test accounts, D5 rebuild anyway). Task 1.5 now includes the domain and that export step.
3. **§10 task 1.7 translations:** `I18N` reads `#i18nData` with `JSON.parse(...textContent)` (L15212). Moving it to `i18n/data.js` changes that one line; `verify-split.mjs` must allow exactly this change and nothing else.
4. **`cmods update own` (gap above):** add a guard trigger (only `title`, `description`, `json` editable by the author; `votes`, `downloads`, `reports`, `hidden` server-only) in P3 task 1, or earlier as a one-line fix if Community mods get real users before P3.

## 13. Changes approved by the owner (2026-12-17, evening)

1. **Order: mods before the database.** New order: P1 safety net → P2 print engine → **P3 recipe and mods** → **P4 data foundation** → P5 dissolve legacy → P6 iPhone → P7 Android and Pro. (The iPhone release needs both, so nothing waits longer.) Where this document says "P4" for the mod host, read P3, and the reverse.
2. **Task 1.7 (cut the file at block boundaries) is next**, before 1.2. Its own check (`verify-split.mjs`: script text identical to before) does not need the printer transcripts. Honest size: the main block alone is 632 KB of ~1.5 MB of code (CODE-MAP), so 1.7 makes most work cheaper but not work in the main block.
3. **One driver per protocol family, not per model.** A driver holds the bytes of a family (e.g. `m110` for M110 / M120 / M220 / M221). Everything that differs between models (head width, dpi, max block rows, darkness, paper modes, quirks) lives in one model table (`data/printers.json`) that the driver reads. A fix in the driver reaches every model of the family; a model-specific value is one row. Evidence the split is needed: the printer list gives the M220 576 dots (L3516) while the `m110` driver is fixed at 384 (L8603) (**guess** that this is why the M220 misbehaved; check with a log). Task 2.9 adds a conformance test per model row, not only per driver.
4. **"Old code may only shrink" gets a tolerance:** a pull request may add up to 30 lines to old code for an urgent fix; the ratchet blocks larger growth.
5. **Stable link move** (from §12 correction 2) becomes its own task in P1, after 1.5: buy the domain (D4), one-time export / import of each friend's Roll and settings, with a note in the app. Owner work: about 30 minutes plus telling friends.
6. **Calendar time is set by print tests, not AI work.** AI work for P1 is a few days. P2 needs about 6–8 owner print sessions; at two short sessions a week it takes about 3–4 weeks, at one a week about 6–7.
