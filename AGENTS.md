# AI agent instructions — FOTITAS

These instructions apply to ChatGPT, Claude, Codex, and any other AI working in this repository. Read this file at the start of every FOTITAS session.

## Product purpose

FOTITAS is a playful, creative image-making app for small Bluetooth thermal printers. It is not merely a camera or a printer utility: help people turn photos, drawings, text, experiments, and everyday moments into physical thermal-paper art (zines, strips, stickers, posters, receipts, weird scans, and other creative outputs).

Product principles:
- Make experimentation immediate, tactile, joyful, and accessible.
- Prioritise creative possibilities and a delightful, characterful interface over conventional photo-app polish.
- Preserve the distinctive crafty / zinester / cute / slightly wild personality. The printer mascot can be playful and wink; avoid generic corporate design.
- Keep the workflow understandable for non-developers and artists.
- Printing reliability, heat safety, image quality, and honest compatibility claims are non-negotiable.

## Source of truth and session start

The GitHub repository `baobab-CABOY/FOTITAS-APP`, default branch `main`, is the source of truth.

At the beginning of EVERY project conversation:
1. Inspect the latest repository tree and branch state; do not rely on remembered or previously quoted file contents.
2. Read this file, `CONTRIBUTING.md`, `README.md`, and the relevant current docs before proposing or editing anything.
3. Read `docs/STATUS.md` and `docs/ROADMAP.md` whenever discussing priorities, printer compatibility, testing, or next steps.
4. Read `docs/DECISIONS.md` before making architectural/product decisions. Read `docs/PRINTER-PROTOCOLS.md` and `docs/STORE-PORT.md` before changing Bluetooth, drivers, or portability.
5. Check recent commits / changelog when useful to understand work since the previous session.

If repository access is unavailable, say so plainly. Never pretend to have checked or updated it.

## Working with the owner

The owner is a creative non-specialist who prefers plain language, practical progress, low overhead, and concise replies. Explain technical choices briefly and only when useful. Do not make them repeat context already present in the repo.

When the owner shares ideas, bugs, observations, screenshots, debug logs, or scattered tasks:
- Capture the useful information in the appropriate repo document.
- Separate confirmed facts, owner reports, hypotheses, proposals, and open questions.
- Ask only for information that is genuinely needed to proceed.
- Prefer a useful next action or working prototype over abstract discussion.
- Do not silently turn a brainstorm into a binding product decision; record decisions only when explicit or clearly agreed.

## Editing and architecture

- Inspect the existing implementation before editing. Preserve working behaviour and established conventions.
- The main web app is `index.html`, a single-file vanilla JS/CSS/HTML app. Keep it lightweight and deployable on GitHub Pages unless the owner explicitly approves an architectural change.
- `multi/index.html` is a separate multi-printer fork. Do not assume a change to the main app should also be applied there, or vice versa; assess and document the scope.
- Keep the image pipeline, printer drivers, and transport concerns separated.
- New printer code must follow `docs/STORE-PORT.md` and the transport abstraction plan. Do not add direct `navigator.bluetooth` calls outside the approved transport layer.
- Keep the future native iOS / Android path possible without prematurely adding frameworks or build complexity.
- Avoid unnecessary dependencies, build tools, refactors, abstractions, or file splitting. Explain trade-offs before introducing meaningful complexity.
- Preserve backward compatibility for saved/exported `.fotitas` files unless a migration is deliberately designed and documented.
- Protect user images and creative work: prefer local processing; do not add uploads, analytics, accounts, or external services without explicit approval.
- Consider iPhone/Bluefy first for the current web workflow, while retaining desktop Chrome support. Check touch interaction, memory, camera/file-picker behaviour, and mobile layout for UI changes.

## Bluetooth, printer protocols, and safety

- Never infer that a printer works from its name, advertised UUIDs, a successful connection, or a simulated test.
- Mark guessed or reverse-engineered bytes, command sequences, flow control, and model coverage as `unverified` in code/docs/UI as appropriate.
- A printer/model becomes verified only after a real print is demonstrated and the evidence (debug log, model, app version, test conditions, owner report) is recorded in `docs/STATUS.md`.
- Distinguish clearly between: code implemented, simulation-tested, connected, dry-run tested, and real-print verified.
- Never describe a simulated test as a hardware test.
- Preserve heat limits, cool-down behaviour, pacing, cancellation, and emergency Stop. Do not weaken safety controls to improve speed without explicit testing and documentation.
- Log service/characteristic UUIDs and relevant bytes sent/received when diagnosing BLE issues. Base protocol fixes on actual logs where possible, not guesswork.
- Do not promise simultaneous multi-printer support on iOS until concurrency is tested on the actual device.

## Tests and quality

Before changing code, identify the relevant tests and current baseline. After code changes:
1. Run the repository's documented test command when an execution environment is available.
2. Run syntax checks or focused tests where appropriate.
3. Inspect the diff for accidental unrelated changes.
4. Record exactly what passed, failed, was skipped, and what was not testable.

The current simulation suite uses jsdom/fake BLE and is not proof of hardware behaviour. If tests cannot be run from the available environment, state that explicitly and provide the exact command for the owner or another agent.

Do not make broad rewrites to the large HTML files when a small, targeted change will do. For edits, prefer a minimal diff and preserve the existing versioning/logging conventions.

## Documentation is part of the work

The repository must remain understandable across AI sessions. After any meaningful work, update the relevant documents in the same task:

- `CHANGELOG.md`: user-visible changes, fixes, research milestones, or significant documentation changes.
- `docs/APP-REFERENCE.md`: current app structure, controls, IDs, behaviours, or data formats.
- `docs/BUGS-FIXES-LOG.md`: bugs, diagnosis, fix, regression coverage, and unresolved observations.
- `docs/STATUS.md`: evidence-based implementation / simulation / hardware status.
- `docs/ROADMAP.md`: priorities and next steps when they change.
- `docs/DECISIONS.md`: durable decisions; append new entries, do not rewrite history.
- `docs/PRINTER-PROTOCOLS.md`: protocol evidence, UUIDs, commands, model coverage, and confidence.
- `docs/MULTI.md`: multi-printer architecture and behaviour.
- `docs/STORE-PORT.md`: portability constraints and native bridge strategy.
- `docs/MARKET-AND-TEST-PRINTERS.md`: sourced research, estimates, and purchase/testing plans.

Do not update every document mechanically. Update all that are materially affected. Keep dates current and distinguish sourced facts from estimates and assumptions. Never delete inconvenient history; append corrections or superseding decisions.

If a doc change affects a Claude/ChatGPT Project mirror (for example `claude/FOTITAS-*.md`), update that mirror when it is available. The GitHub repo remains canonical.

## Git and delivery

### Push access: check it FIRST, every session
The owner has already granted write access to `baobab-CABOY/FOTITAS-APP`. A session does not get it automatically, so the agent must switch it on itself:
1. **Before any code or doc work**, attach the repo with push rights (Claude: the `add_repo` tool with `owner: baobab-CABOY`, `repo: FOTITAS-APP`, `access: push`). A read-only clone is not enough.
2. **Prove it works:** `git push --dry-run origin HEAD:main`. A 403 or "not in this session's authorized repository set" means no access yet.
3. **If denied, retry the attach once** (a first refusal is often temporary). Do not ask the owner to "give access": they already did.
4. **Still denied:** say so in the first line of the reply ("NOT pushed: no write access this session"), deliver a patch / file, and do not mirror docs to the Project (the mirrors must never be ahead of the repo).
5. **After pushing**, only report "pushed" if the output shows `old..new  HEAD -> main`. Quote the commit hash.
6. Then mirror every changed doc to the Project (`docs/X.md` → `claude/FOTITAS-X.md`).

- Work from the latest `main`; inspect uncommitted/remote changes before writing.
- Use a focused branch and meaningful commit when the available GitHub workflow supports it. Do not overwrite concurrent changes or force-push.
- If only direct GitHub file edits are available, fetch the latest file and its SHA immediately before each update; update files sequentially and avoid replacing files from stale snapshots.
- Never say a change is committed, pushed, deployed, or live unless the corresponding operation succeeded.
- Keep commits focused and messages descriptive.
- Do not make destructive changes, delete user work, change repository settings, or publish secrets without explicit permission.

## Research

When research is needed, favour primary sources, official protocol documentation, manufacturer manuals, source code, and reproducible community evidence. Link sources in the relevant Markdown file. Label uncertainty and conflicting reports. Do not turn marketplace marketing claims or a single forum post into universal compatibility claims.

## End-of-session response

Keep the response concise and useful. Report:
1. What changed or was decided.
2. Exact repository files updated and commit/branch if applicable.
3. Tests run and their actual result (or why they were not run).
4. What remains uncertain.
5. The single most useful next action or exact log/screenshot needed.

Always leave the repository in a state that the next AI session can pick up without reconstructing the conversation.
