# Detangling roadmap (one page)

> **ARCHIVED 2026-12-23. Not a plan any more.** The only order of work is `docs/ROADMAP.md`. Its loop and review levels moved to `ROADMAP.md` §9.

**Status: PROPOSAL, 2026-12-23 (Claude, at the owner's request).** Until the owner says yes, the plan of record stays `docs/ARCHITECTURE-REVIEW.md` §10. The agent rule in §4 is already agreed (`docs/DECISIONS.md`, 2026-12-23).

**Why it was confusing:** the repo holds three numberings for the same work: steps A–E and tasks 1.1–2.13 / P3–P7 (`ARCHITECTURE-REVIEW.md` §10), and steps 0–10 (`REVIEW-2026-12-23.md` §5). Here there are six stages. The old numbers stay only as addresses for the details.

## 1. The idea

All the old code sits in `legacy/` (1,210 KB), where any part can change any other. Detangling = move one part at a time into its own small folder in `src/`, prove nothing changed, delete the old copy. The app looks the same to users throughout.

**One progress number:** the size of `legacy/`. CI already refuses to let it grow (`scripts/budget.mjs`).

## 2. Six stages

| Stage | What happens | Finished when | `legacy/` after (guess) | Old numbers |
|---|---|---|---|---|
| **1. iPhone prints** | Today's app in an iPhone shell with native Bluetooth. No detangling | Test card on M02X and C9 from Xcode | 1,210 KB | step C, 2.13; review steps 1–2 |
| **2. iPhone launch** | Only what Apple and reliable printing need | Accepted in the App Store | 1,210 KB | steps D–E; review steps 3–5 |
| **3. Printers out** | Heat guard first, then one driver family at a time | Owner's printers print from the new code; old printer code deleted | ~1,080 KB | 2.1, 2.4–2.12; review step 6 |
| **4. Pictures and mods out** | Picture recipe, mod host, then 3–4 mods at a time, easy ones first | Any one mod can be removed and the app still prints | ~580 KB | P3; review step 7 |
| **5. Roll, accounts, Community out** | Roll on the device, new database, safe screens | Old Rolls load; export and account deletion proven | ~360 KB | P4; review step 9 |
| **6. Empty the old folder** | Camera, help, shared glue | `legacy/` is deleted | 0 | P5 |

Android and Pro (P7; review steps 8 and 10) are product steps, not detangling: after stage 3 at the earliest, and the owner picks the moment.

Sizes: today's total is measured; the rest subtracts the parts measured in `REVIEW-2026-12-23.md` §3.

**Side jobs, not blocking stage 1:** stable link for friends (1.5, 1.5b) before stage 3; real Roll / mod / settings exports (1.4) before stage 4.

## 3. The same small loop for every part

1. **Lead** writes the plan: files, "done when".
2. **Builder** moves one part on one branch.
3. **Scripts** compare old and new (printer bytes, translations, sizes, every mod opens).
4. **Review** by the level in §4.
5. **Owner** prints if a printer is touched, then says merge (app code).
6. Delete the old copy, lock in the smaller size.

## 4. Who reviews what

Rule: a script before a small model, a small model before a big one.

| Level | Who | Checks | From |
|---|---|---|---|
| 1 | Scripts in CI, no AI | Tests, printer bytes, `legacy/` size, raw HTML, Bluetooth writes, translations | now |
| 2 | `checker` (Haiku), not created yet | Only the files in the plan changed? Old copy deleted? FR + ES, docs and a test there? | stage 3 |
| 3 | `mod-reviewer` (Sonnet), not created yet | One mod folder against the mod contract | stage 4 |
| 4 | `reviewer` (Opus) | Printers, heat, Stop, contracts, database, accounts, security, releases | now, always |
| 5 | Owner | Real prints, releases, product decisions | now, always |

**Why detangling comes first:** a small model can review a small folder with written rules. It cannot safely review a 647 KB file where everything touches everything.

**Limits**
- Levels 2 and 3 can block a change or pass it up. They never approve level 4 work.
- **Trial first:** a new small reviewer runs beside Opus on 5 pull requests. It takes over only if it missed nothing serious that Opus found. One serious miss later = trial again.
- A repeated finding becomes a script (level 1), so it costs nothing next time.
- The lead chat starts these reviews. Running them from GitHub without a chat would need a paid key and a new service: a separate owner decision.

**Printer researcher (owner, 2026-12-23):** added after the App Store launch, at stage 3. It reads logs and drafts drivers, marked `unverified`. Real prints by the owner remain the limit, so more agents do not speed that part up.

## 5. What a yes to this page decides

It makes this page the order of work and answers the open questions in `REVIEW-2026-12-23.md` §1:

- **R1:** iPhone 1.0 ships without accounts, cloud and Community.
- **R2:** the iPhone print test comes before the heat guard and the other side jobs.
- **R3:** the 18 V2 drivers stay parked until stage 3.
