# FOTITAS roadmap (the only one)

**Status: DRAFT 2026-12-23, waiting for the owner's yes to the clean-up list in the pull request.** When this file is merged it is the only order of work. Other files may explain *how*; only this one says *what comes next*.
Sizes marked "goal" are guesses. Task numbers such as 2.4 point to the detailed task cards in `ARCHITECTURE-REVIEW.md` §10.

## 1. Stages

One stage at a time. The next one starts when "Finished when" is true.

| Stage | What happens | Finished when | Owner |
|---|---|---|---|
| **1. iPhone prints** | Today's app in an iPhone shell with our own small Bluetooth plugin (2.13). No tidying | Test card printed from Xcode on M02X and C9, logs saved | One session at the Mac |
| **2. FOTITAS 1.0 in the App Store** | Reliable printing (ready signal, lock, Stop, remembered printer), save / share, Roll as files, offline, practice printer, permission texts EN + FR, store page. **Community is prepared beside it (§2)** | Accepted by Apple. Before that: 5 printer models with print + log, a week without a crash | Print tests, Apple programme (US$99 a year), video, legal name, contact email |
| **3. Community, version 1.1** | Accounts and Community go into the iPhone app as the first big update | The checklist in §2 is green, and the owner says go | Daily moderation, legal review |
| **4. Printers tidy** | Heat guard, one printer table, then one family at a time. Old and V2 twins are compared on paper, the loser is deleted (2.1, 2.4–2.12) | The owner's printers print from the new code; one driver per family | One print per family owned |
| **5. Pictures, mods, HD** | Picture engine, mod host, universal mod file, HD in every mod, then mods moved 3–4 at a time (P3) | "Remove any mod" and "same picture in HD" tests pass for every mod | A look at each batch |
| **6. Forkable** | A tiny photo editor is built from the same parts, without printing. The old folder is emptied (P5) | The photo editor opens a photo, runs mods, saves HD; `legacy/` is deleted | Decide whether it becomes a real app |
| **7. Android, Pro, packs** | Same app on Android; purchases | – | Price, timing |

Android and Pro may move earlier (any time after stage 3) if the owner says so.

**Scope rule (owner, 2026-12-21, confirmed 2026-12-23):** until 1.0 is accepted, nothing new unless it fixes a real bug or Apple needs it. V1.9.3 (PR 38) is the last exception. New mods stay paused until the mod host exists.

**Side jobs, never blocking stage 1:** stable link for friends (1.5, 1.5b) · real Roll / mod / settings exports as test data (1.4, needed before stage 5) · ask before sending M02X commands to an unknown printer (`PRINTERS.md` §2 row 3, needed before 1.0).

**One progress number after 1.0:** the size of `legacy/` (CI refuses growth).

## 2. Community: ready early, switched on after 1.0

Owner, 2026-12-23: important, not shipped in 1.0, pushed quickly after when momentum picks up.

- **The web beta keeps Community on**, so it is used and tested all the time.
- **The iPhone 1.0 build leaves the code out.** It is not a hidden switch: Apple forbids hidden or dormant features. One build setting (`community: true / false`) decides, and 1.1 is a normal update.
- **Prepared during stage 2**, so that 1.1 can be sent soon after 1.0 is accepted.

Checklist for 1.1:
- [ ] New database in Montréal, policy tests green (P4, database part)
- [ ] Posts approved before they show; report, block, contact; someone answers within 24 h
- [ ] Hidden pictures really unreachable; safe text everywhere
- [ ] Delete account and export my data, proven on every table
- [ ] Terms and privacy in force, FR + EN, after the lawyer
- [ ] Password reset without the owner
- [ ] Demo account and review notes for Apple; new privacy label
- [ ] Mod sharing uses the universal file (§5) or converts to it later without loss

"Momentum" is the owner's call. Suggested signal: 1.0 is out for two weeks with no serious printing bug.

## 3. The parts

Four groups. An app is a selection of parts. Arrows go one way: Apps → groups; no group knows an app.

| Group | Part | Job | Now | Goal | Must never |
|---|---|---|---|---|---|
| **Creative core** | Picture engine | Runs the recipe at any size, colour or dots | 66 KB | 50 KB | Know a printer or a screen |
| | Mod host | ON / OFF / Reset / undo / save / controls, the same for all | spread out | 15 KB | Know one mod by name |
| | Mods | 24 folders or files | 430 KB | 350 KB | Know another mod, a printer, the internet |
| | Shared tools | Cut-out, fonts, text, QR, icons, face model | inside mods | 60 KB | Keep state |
| | Camera | Live view, capture, timer | 21 KB | 20 KB | Print |
| | Roll | Pictures, recipes, originals, import / export | 47 KB | 35 KB | Need an account |
| **Print engine** | Drivers | One per printer language | ~130 KB old + V2 | ~150 KB | Send anything themselves |
| | Printer table | One row per model: name, width, speed, heat, proof | in code | 80 KB data | Hold code |
| | Heat guard | Speed, rest, limit, Stop, phone locked | 3 KB | 10 KB | Be skipped |
| | Bluetooth door | Web, iPhone, Android | 8 KB | 25 KB + native | Know a printer |
| **Online** | Accounts and backup | Sign in, export, delete, backup | 47 KB | 40 KB | Be needed to create or print |
| | Community | Posts, votes, sharing mods | ~100 KB | 70 KB | Load before sign-in or browsing |
| | Admin | Moderation | in Community | own page | Ship in the public app |
| **Apps** | FOTITAS web, FOTITAS iPhone, later others | Screens, settings, help, brand, list of parts | 65 KB + page + styles | 200 KB | Contain picture or printer logic |

Not sorted yet: 237 KB of shared glue. Goal: 0. Translations live with their part.

Folders: `src/core/`, `src/print/`, `src/online/`, `apps/<name>/`. Today's `src/engine/` and `src/printers/` move into `src/print/` in stage 4.
Checks in CI: core imports nothing from print, online or apps; print imports nothing from core except the dot picture; every folder has one entry file.

Not mods, so they move out: Paper & labels (print setting), Connect your own printer (printer screen), DIY (the host's file reader), Fonts (shared tool), My skin (app setting).

## 4. HD: every mod works on the whole picture

**Today:** HD export exists (up to 3,200 px across), but only the look is redone in HD. Most mods first shrink the photo (caps between 640 and 1,600 px are in the code), and live effects have no HD at all. So a mod's result cannot become a full-size picture.

**Rule: one recipe, three sizes.** The app never edits the picture itself. It stores the original plus the recipe, and runs it at the size needed.

| Size | Used for |
|---|---|
| Preview | The screen, fast |
| Print | The width of the printer |
| HD | Full original, in colour or in dots, for export and other apps |

What it asks of every mod (fixed in the contract **before** the first mod moves, because changing it later means redoing every mod):
1. The host gives the size. A mod never picks or limits its own.
2. Settings are parts of the picture (percent of width), never pixels.
3. Randomness uses a saved seed, so preview and HD match.
4. Colour is kept until the last step. Turning into dots is a separate, optional step.
5. AI cut-outs may be computed small, but are applied at full size.
6. A mod that cannot do full size says so in its file (`hd: "limited"`), and the app tells the person.
7. **Test:** the HD result, shrunk, matches the preview.

Memory: iPhones limit picture size. HD is worked in strips where the mod allows it, otherwise at the largest safe size, and the app says which. The limit is measured on the owner's iPhone in stage 5.
The current contract example (Funny Mirror) still limits itself to 640 px: to be corrected in task P3.

## 5. Mods: one universal file

Goal: a person makes one file, and any app that contains our small player can run it. It is not a Photoshop or Lightroom plug-in; those need their own formats.

```json
{
  "format": "openmod/1",
  "kind": "effect",
  "id": "ana/zine-xerox",
  "version": "1.0.0",
  "basedOn": null,
  "name": { "en": "Zine Xerox", "fr": "Zine Xerox" },
  "icon": "📠",
  "author": "Ana",
  "license": "CC0-1.0",
  "needs": { "photos": 1, "steps": ["contrast", "noise"], "tools": [] },
  "output": "color",
  "hd": "full",
  "controls": [],
  "body": { "steps": [] },
  "assets": []
}
```

`openmod` is a working name. Rules:
- **No printer, no FOTITAS inside.** FOTITAS-only extras go under `"x-fotitas"`; other apps ignore them.
- `kind`: `effect` (steps), `layout` (slots, text, frame), `look` (dots and tone). `printer` and `skin` files keep the same header but belong to FOTITAS.
- **Data only, never code.** Safe to share, and what Apple allows.
- `needs` lets an app say "I cannot run this mod" instead of showing a wrong picture.
- Small pictures may be inside the file. No links.
- Old `fotitas_mod: 1` files keep loading for ever and convert by themselves.
- **Mods with code** stay built in: a folder with `mod.json` (the same header), `mod.js`, `strings.json`, `test.js`.

What makes it universal in practice:
1. A written public description of the format, under an open licence.
2. The **player**: today's DIY engine (about 34 KB with its screen) cut loose from FOTITAS.
3. A **test pack**: sample files with the expected picture. An app passes = it is compatible.

**Database of mods**, in this order: a public `mods/library/` folder checked by us → sharing in Community (1.1) → a public list any app can read. Each mod keeps author, licence, version, preview, `basedOn` and a check result.

## 6. Forking

- **A mod:** "Duplicate" gives a new `id` and fills `basedOn`, so the original author stays credited. The licence says what is allowed.
- **An app:** a folder in `apps/` with one `app.json` (name, colours, parts, mods). Example, photo editor: creative core only, no print, no online.
- Keep apps in **one repo** where possible: one fix then reaches all of them. A separate copy is possible at any time, but its fixes must then be copied by hand.
- **Proof:** CI builds the tiny photo editor from stage 6 on. If printing or Community leaks into the core, that build breaks.

## 7. Business (one line per rule)

- 1.0 is free, and the core is free for life. No subscription at the start.
- Pro is a one-time unlock plus creative packs, in stage 7. Price is open.
- No printer brand names on the store page. The "works with" gallery is on the website.
- Income figures in older files are guesses, not targets.

## 8. Reference files (how, not when)

`ARCHITECTURE-REVIEW.md` contracts and task cards · `PRINTERS.md` families · `STATUS.md` proof · `MODS.md`, `MOD-FORMAT.md` · `IOS-PATH.md` Mac setup and Apple table · `LAUNCH-CHECKLIST.md` legal and store · `DECISIONS.md`
