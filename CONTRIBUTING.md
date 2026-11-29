# Workflow (maintained by Claude)

## Standing rules (apply every time)
1. **The repo is the source of truth.** Docs live in `docs/`. The Project docs `claude/FOTITAS-<NAME>.md` are mirrors; refresh them after every doc change.
2. **Every change updates the paperwork:** `CHANGELOG.md`, the relevant `docs/*.md`, `docs/STATUS.md` if verification changed, `docs/ROADMAP.md` if the plan changed, `docs/DECISIONS.md` if a decision was made.
3. **No support claim without a real print.** Keep bytes `unverified` in code and UI until a pasted debug log shows success; then update `STATUS.md` with the app version.
4. **Stay store-ready.** New Bluetooth code goes through the transport layer, never `navigator.bluetooth` directly (see `docs/STORE-PORT.md`).
5. **The Project description holds context only** (goal, repo, constraints, hardware). No roadmap or status there.
6. Reply short, end with the exact log or screenshot needed next.

## Steps
1. Pull `main`. 2. Branch `fix/...` or `feat/...`. 3. Edit, then run `cd tests && npm test`. 4. Update the docs above. 5. Commit, push, merge to `main` (Pages redeploys). Bump the version in the title and log line of the changed HTML. 6. Mirror changed docs to the Project.
