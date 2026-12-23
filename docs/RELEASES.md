# Releases: three channels (task 1.5)

| Channel | What it serves | Address | Updates when |
|---|---|---|---|
| **stable** | the latest release tag (`v1.9.1` first) | Cloudflare Pages project `fotitas` (own domain later, task 1.5b) | the owner says "release": the `stable` branch moves to the new tag |
| **beta** | `main` | Cloudflare Pages project `fotitas-beta` | every merge to `main` |
| **preview** | one pull request | its own sub-address of `fotitas-beta`, posted on the pull request | every push to that pull request |
| github (old) | `main` | `baobab-caboy.github.io/FOTITAS-APP` | every merge; friends move off it in 1.5b |

- Each channel is a **different web address**, so its saved data (Roll, settings, logins) never mixes with another channel's.
- The first log line names the channel: `FOTITAS V1.9.1 BETA ready [stable] UA: …` (`src/app/channel.js`, test `tests/channel.mjs`).
- Cloudflare builds straight from GitHub (no build step yet; Vite from task 2.1). No Cloudflare key is stored in the repo or in GitHub.

## Making a release (owner says "release vX.Y.Z")
1. All checks green on `main`, the print tests for that build done.
2. Agent tags the commit (`git tag vX.Y.Z`, push the tag) and moves the `stable` branch to it.
3. Cloudflare rebuilds `fotitas`. Owner opens the stable address, checks the first log line says `[stable]` and the version (5 min).
4. Roll back = move `stable` back to the previous tag.

## Status
2026-12-18: channel line in the app (this PR). Waiting for the owner to connect GitHub to Cloudflare Pages once; then the agent creates both projects.
2026-12-23: V1.9.2 is `main` at `9415ca8`. The tag `v1.9.2` could not be pushed from the chat (refused twice); set it on that commit when the stable channel is created.
2026-12-23: the agent can reach the owner's Cloudflare account (no Pages project in it yet). Creating `fotitas-beta` from GitHub was refused (error 8000011, "Pages Git installation"): the owner still has to install the "Cloudflare Workers and Pages" app on GitHub for this repo. Then the agent creates `fotitas-beta`; `fotitas` (stable) follows when the owner says "release".
2026-12-23 (later): **beta is live: https://fotitas-beta.pages.dev** (V1.9.3, commit `1d911b6`, first log line `ready [beta]`; checked in Chrome on the Mac: 348 of 348 file requests fine about 4 minutes after creation, some 522/523 errors before that). GitHub is linked and the project was created in the Cloudflare dashboard (the API kept answering 8000011). Not tested there yet: Bluefy, printing, sign-in. Next: `fotitas` (stable) when the owner says "release".
