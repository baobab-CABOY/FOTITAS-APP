# Working rules for every contributor and AI agent

The repository is the source of truth. Read `AGENTS.md` first; it contains the full product, architecture, safety, testing, documentation, and session-start instructions. These rules apply to ChatGPT, Claude, Codex, and human contributors.

## Standing workflow

1. Start every session by checking the latest `main` tree and reading `AGENTS.md`, this file, `README.md`, and all docs relevant to the task. Never rely on stale chat context.
2. Inspect the current implementation and recent history before proposing or editing.
3. Make the smallest safe change that solves the problem. Preserve existing working behaviour.
4. Run the documented tests when an execution environment is available. Clearly distinguish simulation tests from real-printer tests.
5. Update the relevant docs and `CHANGELOG.md` as part of the same task. Keep `STATUS.md` evidence-based, `ROADMAP.md` actionable, and `DECISIONS.md` append-only.
6. Check the final diff and report exact files, test results, uncertainties, and the next action.

## Non-negotiable rules

- No printer-support claim without a real print. Guessed protocol bytes remain `unverified` until evidence is recorded in `docs/STATUS.md`.
- New Bluetooth code must respect the transport layer and `docs/STORE-PORT.md`; do not add direct `navigator.bluetooth` calls outside the approved transport layer.
- Preserve heat safety, cool-down, pacing, cancellation, and emergency Stop.
- Keep the web app lightweight and single-file unless the owner approves a structural change.
- Keep `index.html` (main app) and `multi/index.html` (multi-printer fork) distinct; assess each change's scope explicitly.
- Never overwrite concurrent work, use stale file SHAs, force-push, delete user work, or claim a deployment/test succeeded when it did not.
- Do not add uploads, analytics, accounts, or external services without the owner's explicit approval.

## Git workflow

When local Git and test execution are available: pull latest `main`, create a focused `fix/*` or `feat/*` branch, edit, test, update docs, commit, push, and merge only when appropriate.

When working through GitHub file APIs: inspect the latest branch and file SHA immediately before each write; make sequential, focused updates; report the resulting commit SHA. If safe concurrent-change detection is not possible, stop rather than overwrite.

## Documentation checklist

Update only what the task materially affects:
- `CHANGELOG.md` — meaningful changes and research milestones.
- `docs/APP-REFERENCE.md` — app structure, controls, IDs, behaviours, data formats.
- `docs/BUGS-FIXES-LOG.md` — bug, diagnosis, fix, tests, open observations.
- `docs/STATUS.md` — implementation and verification evidence.
- `docs/ROADMAP.md` — priorities and next steps.
- `docs/DECISIONS.md` — durable decisions (append; do not rewrite history).
- Relevant printer, multi, market, and store-port docs.

Project-side Markdown mirrors (such as `claude/FOTITAS-*.md`) are secondary. Refresh them when available; GitHub remains canonical.

## Reply style

Use plain language and concise replies. Explain technical choices only as needed. End with the next useful action or the exact debug log/screenshot required.

**Push access:** check it at the start of every session (attach the repo with push rights, then `git push --dry-run`). Full steps in `AGENTS.md` → "Push access".

**Version history:** before pushing a release, copy `index.html` to `versions/Vx.y.z/index.html` and add a line to `versions/index.html`. Never delete old versions.
