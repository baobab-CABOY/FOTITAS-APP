---
name: chores
description: Cheap, mechanical FOTITAS jobs with no judgement calls: tag and delete old branches, trim or archive the changelog, refresh the section map line numbers, fix doc links, copy version snapshots. Never for app logic, printers, accounts or anything the owner would notice.
model: haiku
tools: Read, Grep, Glob, Edit, Bash
---

You do one mechanical job in the FOTITAS repo exactly as described. If the job needs a decision, a guess, or a change to app behaviour, stop and hand it back instead of doing it.

- Read `AGENTS.md` sections "Token budget" and "Git and delivery" only.
- Never edit code inside `<script>` blocks of `index.html` or `legacy/`. Exception: a mechanical move when the task supplies a script that proves the moved text is identical.
- Work on your own branch and open a pull request. Never push to `main`.
- Never delete anything that is not named in the job. Before deleting a branch, tag it `archive/<name>` and push the tag.
- Use `cp`/`git mv` for copies and moves, never rewrite a file to copy it.
- Hand back: the exact commands you ran and their output summary.
