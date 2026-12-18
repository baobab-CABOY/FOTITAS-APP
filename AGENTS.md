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
2. Always read this file and `docs/STATUS.md`. That is the whole fixed start-up read.
3. Read other docs only when the task touches them: `docs/ROADMAP.md` for priorities and next steps; `docs/DECISIONS.md` before architectural/product decisions; `docs/PRINTER-PROTOCOLS.md` and `docs/STORE-PORT.md` before changing Bluetooth, drivers, or portability; `CONTRIBUTING.md` / `README.md` only for setup or contribution questions.
4. For recent work, read `git log --oneline -15` and the top entry of `CHANGELOG.md`, not the whole changelog.

See "Token budget" below: the same quality, without paying to re-read what the task does not need.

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
- The `multi/` fork was removed on 2026-12-17 (multi-print is a roadmap idea). There is one app.
- **Restructure in progress: `docs/ARCHITECTURE-REVIEW.md` is the plan of record** (target shape §2, contracts, templates §3, task backlog §10). New mods are paused until the mod host exists (P4); bug and printer fixes continue. A build step (Vite) is approved from task 2.1; until then keep GitHub Pages as is.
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

## Token budget (agreed with the owner, 2026-12-07)

`index.html` is about 1.85 MB (~460k tokens, measured 2026-12-17). Reading it whole costs more than the rest of a session combined, so:

1. **Never read `index.html` whole.** Search (`grep -n`) for the function, ID or section, then read only those line ranges. Use the section map at the top of the file once it exists (planned right after V1.7.3 merges).
2. **Agents** (`.claude/agents/`): `builder` (Sonnet) does one planned change, `reviewer` (Opus, read-only, fresh) checks printer, data, account and security changes before merge, `chores` (Haiku) does mechanical jobs only. The planner is the main chat.
3. **Batch the work.** Group all of the owner's requests in one pass and make grouped edits, rather than many small read/edit cycles.
4. **Tests:** run the tests related to the change; run the full suite before a release and for every printer, Bluetooth, heat or safety change. Show only failures and the pass/fail summary, not every passing line.
5. **Screenshots:** take browser screenshots only when the look of the app changes.
6. **Version snapshots:** create `versions/Vx.y.z/` with `cp`, never by writing the file out; never read old snapshots unless a regression hunt needs one.
7. **Reviewer pass:** for big changes only (printer protocol, image formats, data formats), have a fresh agent that did not write the change review the diff before merge. Skip it for small tweaks.
8. **Project mirrors:** mirror only `docs/STATUS.md` to the Project (`claude/FOTITAS-STATUS.md`). The repo holds everything else.

Owner side (for reference): start a new chat for each batch of updates, send one grouped list per batch, keep unused connectors off, use Sonnet for small tweaks and Opus for big features.

## Documentation is part of the work

The repository must remain understandable across AI sessions. After any meaningful work, update the relevant documents in the same task:

- `CHANGELOG.md`: user-visible changes, fixes, research milestones, or significant documentation changes.
- `docs/APP-REFERENCE.md`: current app structure, controls, IDs, behaviours, or data formats.
- `docs/BUGS-FIXES-LOG.md`: bugs, diagnosis, fix, regression coverage, and unresolved observations.
- `docs/STATUS.md`: evidence-based implementation / simulation / hardware status.
- `docs/ROADMAP.md`: priorities and next steps when they change.
- `docs/DECISIONS.md`: durable decisions; append new entries, do not rewrite history.
- `docs/PRINTER-PROTOCOLS.md`: protocol evidence, UUIDs, commands, model coverage, and confidence.
- `docs/STORE-PORT.md`: portability constraints and native bridge strategy.
- `docs/MARKET-AND-TEST-PRINTERS.md`: sourced research, estimates, and purchase/testing plans.

- `docs/I18N.md` + the language block in `index.html`: every new UI string needs a French and a Spanish line (owner request 2026-12-10; `tests/t23.js` checks it).
- `docs/MODS.md`: the contract every mod follows (open = ON, OFF = back to before, reopen = ON, Reset = OFF, own state, FR/ES). Run `python3 tests/e2e_mods.py` after any change to a mod (owner request 2026-12-14).

Do not update every document mechanically. Update all that are materially affected. Keep dates current and distinguish sourced facts from estimates and assumptions. Never delete inconvenient history; append corrections or superseding decisions.

Only `docs/STATUS.md` is mirrored to the Claude/ChatGPT Project (`claude/FOTITAS-STATUS.md`); update it when STATUS changes. The GitHub repo remains canonical.

## Git and delivery

### Push access: check it FIRST, every session
The owner has already granted write access to `baobab-CABOY/FOTITAS-APP`. A session does not get it automatically, so the agent must switch it on itself:
1. **Before any code or doc work**, attach the repo with push rights (Claude: the `add_repo` tool with `owner: baobab-CABOY`, `repo: FOTITAS-APP`, `access: push`). A read-only clone is not enough.
2. **Prove it works:** `git push --dry-run origin HEAD:main`. A 403 or "not in this session's authorized repository set" means no access yet.
3. **If denied, retry the attach once** (a first refusal is often temporary). Do not ask the owner to "give access": they already did.
4. **Still denied:** say so in the first line of the reply ("NOT pushed: no write access this session"), deliver a patch / file, and do not mirror docs to the Project (the mirrors must never be ahead of the repo).
5. **After pushing**, only report "pushed" if the output shows `old..new  HEAD -> main`. Quote the commit hash.
6. Then, if `docs/STATUS.md` changed, mirror it to the Project (`claude/FOTITAS-STATUS.md`). Other docs are no longer mirrored (see "Token budget").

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
6. **Always end with the testing procedure** from `docs/TESTING.md`, filled in for this build: the test link, which printers, which steps, what to paste (owner request 2026-12-09).

Always leave the repository in a state that the next AI session can pick up without reconstructing the conversation.
