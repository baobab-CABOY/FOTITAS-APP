# AI agent rules: FOTITAS

For ChatGPT, Claude, Codex and any other AI in this repo. **Read `START.md` first**: it says what to read for your task. This file is the rules. (Slimmed 2026-12-17 from 12.8 KB, rules only; the plan is `docs/ROADMAP.md`. The old text is in git history.)

## Product
A playful, crafty, slightly wild image-making app for cheap Bluetooth thermal printers: zines, strips, stickers, long prints. Keep it joyful and understandable for artists. **Printing reliability, heat safety, image quality and honest "works with" claims are non-negotiable.**

## Owner
A creative non-engineer. Plain language, short replies, answer first, at most one question, technical detail only in tables or code blocks. Do not make them repeat what the repo already says. Record a decision only when they clearly made it; keep facts, owner reports, guesses and proposals apart.

## Source of truth
GitHub `baobab-CABOY/FOTITAS-APP`. Check the latest tree before writing; never trust remembered file contents. Nothing is mirrored to claude.ai Project docs (owner, 2026-12-18): the repo is the only copy; the Project holds one pointer doc.

## Git (changed 2026-12-17: `main` is live for friends)
1. Attach the repo with push rights yourself (`add_repo`, `access: push`); never ask the owner for access. Prove it with `git push --dry-run origin HEAD:refs/heads/<your-branch>`. Refused twice → first line of the reply: "NOT pushed", deliver a patch.
2. **Never push to `main`.** One task = one branch = one pull request.
3. **Who merges (owner, 2026-12-17):** the agent merges its own pull request once all CI checks are green **if** it changes only docs, tests, CI or tooling, and tells the owner in one line. The owner must say "merge" for anything that changes what friends see or what a printer receives: app code (`index.html`, `src/`, `legacy/`), printer transcripts, the database, or a release. Owner time goes to print tests, releases and product decisions only.
4. Report "pushed" only with the push output, and give the commit hash and the PR link.
5. No force-push, no deleting user work, no repo settings, no secrets.

## Where code goes
- **One plan: `docs/ROADMAP.md`.** Never write an order of work, phases or a second roadmap in another file. How to build: `docs/ARCHITECTURE-REVIEW.md` (contracts §2, templates §3, task cards §10).
- New code goes in `src/` behind the contracts. Old code (`index.html`, later `legacy/`) may only **shrink**; bug fixes there stay minimal.
- A mod = one folder `src/mods/<id>/` with `mod.js` (`docs/MODS.md`). Reuse `docs/MOD-KIT.md` first. New mods stay paused. Before the App Store launch only real bugs and what Apple needs.
- Every mod gets SD **and** HD (`ROADMAP.md` §4). SD keeps today's picture exactly.
- No `navigator.bluetooth` outside the transport layer. Drivers send only through the heat/safety guard.
- No new libraries, services, uploads, trackers or accounts without the owner's yes. A build step (Vite) is approved from task 2.1.
- Old `.fotitas` files, settings and the Roll must keep loading; a format change needs a migration and a test.
- User or server text never reaches the page through raw `innerHTML`.
- iPhone/Bluefy first for anything visible; keep desktop Chrome working.

## Printers and safety
- Never say a printer works from its name, its UUIDs, a connection or a simulation. "Works" = real print + log + app version recorded in `docs/STATUS.md`.
- Mark guessed bytes and model coverage `unverified`.
- Keep heat limits, cool-down, pacing, cancel and Stop. If a printer transcript (recorded bytes) changes, stop and hand back: it needs an owner print.
- Base protocol fixes on logs, not guesses. No multi-printer promises on iOS before a real test.

## Tests
Run the tests for what you touched; the full suite (`cd tests && npm test`, `python3 tests/e2e_mods.py`) for printer, Bluetooth, heat, data or mod changes and before a release. Report failures and the pass/fail count only. Say plainly what was not testable. Simulation is never hardware proof. Every bug fix adds a test that would have caught it.

## Cheap sessions
- Never read a big file whole (`i18n/data.js`, `css/app.css`): `grep -rn NAME legacy src | cut -c1-200`, then read at most 80 lines at a time. `docs/CODE-MAP.md` says where things are. After editing a file in `src/`, `legacy/`, `css/` or `i18n/`, run `node scripts/verify-split.mjs --stamp` (CI checks the `?v=`) `node scripts/budget.mjs` (`--update` after a shrink) and `node scripts/dup-globals.mjs` (`--write` after adding a global).
- **Helpers (owner, 2026-12-23): start them without being asked.** The main chat plans. `builder` (Sonnet): a planned change over several files or a long test run. `reviewer` (Opus, fresh, read-only): before the owner is asked to merge printer, heat, contract, library, cloud, database or transcript changes, and before a release. `chores` (Haiku): long mechanical jobs. Small fix, question or docs: do it yourself. One builder at a time. After the App Store launch: a printer researcher (reads logs, drafts drivers); owner prints stay the limit. More: `docs/ROADMAP.md` §9.
- **Skills** in `.claude/skills/` (list: its `README.md`): open one only when the task is a screen, accessibility or iPhone design review.
- A task names its files; do not search the whole repo. Batch the owner's requests. Screenshots only when the look changes.

## Docs per task
Tick the task card and `ROADMAP.md` §8; update only docs the change makes untrue: `docs/STATUS.md` (evidence), `docs/BUGS-FIXES-LOG.md` (bug, cause, fix, test), `docs/DECISIONS.md` (append, never rewrite), `docs/I18N.md` (every new string FR + ES, `tests/t23.js`), `docs/MODS.md` (mod contract), `CHANGELOG.md` (one line). Never delete inconvenient history; append corrections.

## End of every reply that ships something
What changed · files, branch, commit, PR · tests and results · what is uncertain · the one next action · **a numbered "Test next"** filled in from `docs/TESTING.md` (link pinned to the commit, printers, steps, what to paste) **only when a new build needs testing**, once; never repeat it on follow-up replies (merges, docs, questions) (owner, 2026-12-18).
