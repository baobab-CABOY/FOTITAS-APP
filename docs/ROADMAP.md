# FOTITAS roadmap (the only one)

**In force since 2026-12-23 (owner: "yes to all").** This is the only order of work. Other files may explain *how*; only this one says *what comes next*. Change the order here, nowhere else, and add a line to `DECISIONS.md`.
Sizes marked "goal" are guesses. Task numbers such as 2.4 point to the detailed task cards in `ARCHITECTURE-REVIEW.md` §10.

## 1. Stages

One stage at a time. The next one starts when "Finished when" is true.

| Stage | What happens | Finished when | Owner |
|---|---|---|---|
| **1. iPhone prints** | Today's app in an iPhone shell with our own small Bluetooth plugin (2.13). No tidying | Test card printed from Xcode on M02X and C9, logs saved | One session at the Mac |
| **2. FOTITAS 1.0 in the App Store** | Reliable printing (ready signal, lock, Stop, remembered printer), save / share, Roll as files, offline, practice printer, permission texts EN + FR, store page. **Community is prepared beside it (§2)** | Accepted by Apple. Before that: 5 printer models with print + log, a week without a crash | Print tests, Apple programme (US$99 a year), video, legal name, contact email |
| **3. Community, version 1.1** | Accounts and Community go into the iPhone app as the first big update | The checklist in §2 is green, and the owner says go | Daily moderation, legal review |
| **4. Printers tidy** | Heat guard, one printer table, then one family at a time. Old and V2 twins are compared on paper, the loser is deleted (2.1, 2.4–2.12) | The owner's printers print from the new code; one driver per family | One print per family owned |
| **5. Pictures, mods, SD + HD** | Picture engine, mod host, universal mod file, then mods moved 3–4 at a time, each with SD and HD | "Remove any mod", "SD unchanged" and "HD" tests pass for every mod | A look at each batch |
| **6. Forkable** | A tiny photo editor is built from the same parts, without printing. The old folder is emptied | The photo editor opens a photo, runs mods, saves SD and HD; `legacy/` is deleted | Decide whether it becomes a real app |
| **7. Android, Pro, packs** | Same app on Android; purchases | – | Price, timing |

Android and Pro may move earlier (any time after stage 3) if the owner says so.

**Scope rule (owner, 2026-12-21, confirmed 2026-12-23):** until 1.0 is accepted, nothing new unless it fixes a real bug or Apple needs it. Exceptions so far, all asked for by the owner: V1.9.3 (18 drivers), V1.9.4 (print settings for every printer). New mods stay paused until the mod host exists.

**Next web update (real bugs, 2026-12-23):** Roll and cloud lose, hide and double pictures. Part 1 is live (V1.9.5). The owner's doubles are cleaned up (2026-12-23). The three-block screen is built (V1.9.6). Next: safe saving and one library for Roll, cloud and YOU (owner, 2026-12-23): `LIBRARY-REBUILD.md`. It does not block stage 1.

**Safety fixes from the review of 2026-12-31 (owner: "put them in fotitas roadmap").** Real bugs, so the scope rule allows them. Before more testers are invited; they do not block stage 1. This repo is public: the details stay in the owner's private chat of 2026-12-31 ("security audit"), never here, in an issue or in a pull request text, until the fix is live. An agent that does not have them asks the owner or runs the audit skill again.
1. [ ] **Community and upload rules in the database.** One new file in `docs/supabase/`, tested on a local copy first. *Finished when:* every database finding of the review is refused on the local copy, normal use still works, each has a test, `reviewer` has read it, and the owner said merge before it goes live.
2. [ ] **Pictures shown in Community come only from FOTITAS.** *Finished when:* a test shows that any other address is not loaded, and existing pictures still show.
3. [ ] **Old versions offline.** Tag every version, then remove `versions/` (already decided 2026-12-23), first the ones before V1.8.3. *Finished when:* the old links no longer open an old app, the tags exist, and the link in the app is gone or points to the latest version.
4. [ ] **Files left from the December clean-up.** Owner decides the date after which they are deleted for good. *Finished when:* the date is in `DECISIONS.md` and the files are gone.

**In the next update (owner, 2026-12-26):**
1. **Bug, Android: a picture from the library does not open at first.** Seen by the owner on a friend's Android phone, 2026-12-25: she had to turn Live on, only then could she open a picture. Cause not found; phone model and browser not noted. *Finished when:* on a fresh start in Chrome on Android, Library opens a picture without touching Live, with a test if it can be reproduced.
2. **Pinch on the picture to zoom and crop it**, drag to move it. The sliders stay and follow the fingers. Today two fingers only "look closer" (`src/app/stage.js`): bigger on the screen, print unchanged, while the guided tour already says "Pinch or use the side sliders to zoom and move". *Finished when:* pinch and sliders give the same crop, what is on the screen is what prints, Undo goes back, drawing mods (Doodle, Pixel Art, Mask & Fawn) still draw with one finger, and it works in Bluefy and in Chrome on Android. Look closer keeps its 🔍 button.
3. **Android screens react differently from the iPhone** (same evening; the app itself worked, without Bluefy). Details to be collected by the beta testers, then listed here one by one.

**Printers to add, found by comparing with MiniPrint (owner, 2026-12-30: "add them to the roadmap").** Stage 4, not before 1.0. Of the 9 languages MiniPrint lists, one has no proper driver here: YHK. Facts and sources: `PRINTER-PROTOCOLS.md` §15.
1. **YHK** (`YHK-xxxx`, sold as anko and others): own small driver with flow control. Today the app takes it for a receipt printer. *Finished when:* a photo and a long strip print whole on a real one (not owned).
2. **Clabel CT221D** (`CT221D-…`, not on MiniPrint's list; it took the printer for ESC/POS): recognise the name, find the language (TSPL first, a guess). *Finished when:* a connection log shows its channel, then one label prints.
3. **Names only:** `DOLEWA` → `funny2` (Xiqi), `M100` → `m110` (Print Master / Quyin). Both `unverified`.
4. **Phomemo M832** (2400-dot class, 300 dpi): already in `PRINTERS.md` §2 row 6, new source added.

**Side jobs, never blocking stage 1:** stable link for friends (1.5, 1.5b) · real Roll / mod / settings exports as test data (1.4, needed before stage 5).

**One progress number after 1.0:** the size of `legacy/` (CI refuses growth).

## 2. Community: ready early, switched on after 1.0

Owner, 2026-12-23: important, not shipped in 1.0, pushed quickly after when momentum picks up.

- **The web beta keeps Community on**, so it is used and tested all the time.
- **The iPhone 1.0 build leaves the code out.** It is not a hidden switch: Apple forbids hidden or dormant features. One build setting (`community: true / false`) decides, and 1.1 is a normal update.
- **Prepared during stage 2**, so that 1.1 can be sent soon after 1.0 is accepted.

Checklist for 1.1:
- [ ] New database in Montréal, policy tests green (`ARCHITECTURE-REVIEW.md` §5)
- [ ] Posts approved before they show; report, block, contact; someone answers within 24 h
- [ ] Hidden pictures really unreachable; safe text everywhere
- [ ] Delete account and export my data, proven on every table
- [ ] Terms and privacy in force, FR + EN, after the lawyer
- [ ] Password reset without the owner
- [ ] Demo account and review notes for Apple; new privacy label
- [ ] Mod sharing uses the universal file (§5) or converts to it later without loss
- [ ] Growth fixes marked "1.1" in §7b (thumbnails, feed, limits on the server)

"Momentum" is the owner's call. Suggested signal: 1.0 is out for two weeks with no serious printing bug.

## 2b. Works for real people: reliability checks

Owner, 2026-12-31: add what matters. A demo that works once is not a product. These are checks on what exists, not new features; a check that fails is a real bug and falls under the scope rule. FOTITAS works mostly on the phone, so live chat machinery (open connections, "online" dots) is not needed.

**Before 1.0 (stage 2)**
- [ ] **Double actions.** Print, Save or Delete tapped twice, or a second action during the first: one result, never two prints, two pictures or a stuck button.
- [ ] **Printer data arrives whole and in order.** Printer switched off, out of paper, out of range or phone locked in the middle of a print: the app says so, stops cleanly, and the next print is right.
- [ ] **Bad days.** No internet, very slow internet, phone storage full, app closed while saving: no picture is lost, and the message is clear.
- [ ] **Updates keep old work.** Pictures, `.fotitas` files and settings from older versions open after an update (needs the exports of card 1.4).
- [ ] **We learn about crashes.** Read Apple's own crash reports (TestFlight and App Store), which need no new service. They may miss errors inside the web page part; anything more is still undecided (§7b).

**Before accounts and cloud are in the iPhone app (1.1, stage 3)**
- [ ] **Private stays private.** Automatic tests with two accounts and a visitor: nobody can open, change or delete someone else's pictures, settings or recovery email. Run on every database change.
- [ ] **Two devices agree.** Save, change and delete on two devices, also offline and at the same time: a deleted picture never comes back, a new one never disappears, no doubles.
- [ ] **A backup that was really restored.** Database **and** picture files (a database backup does not contain the pictures), restored once into an empty project, with the steps written down.
- [ ] **Security review done**, and every fix that came out of it is live with its own test.

**While growing**
- [ ] **From the first 1,000 accounts, once a month:** storage used and its cost, slowest screens, printer models that fail most. 100,000 people with a full 10 MB each is about 1 TB.
- [ ] **Before 100,000 users:** a paid review by an experienced engineer. Nothing is built for 1 million before that.

## 3. The parts

Four groups. An app is a selection of parts. Arrows go one way: Apps → groups; no group knows an app.

| Group | Part | Job | Now | Goal | Must never |
|---|---|---|---|---|---|
| **Creative core** | Picture engine | Runs the recipe in SD or HD, colour or dots | 66 KB | 50 KB | Know a printer or a screen |
| | Mod host | ON / OFF / Reset / undo / save / controls, the same for all | 13 KB (`src/core/mods/`) + undo | 15 KB | Know one mod by name |
| | Mods | 24 folders or files | 430 KB | 350 KB | Know another mod, a printer, the internet |
| | Shared tools | Cut-out, fonts, text, QR, icons, face model | inside mods | 60 KB | Keep state |
| | Camera | Live view, capture, timer | 21 KB | 20 KB | Print |
| | Roll | Pictures, recipes, originals, import / export | 47 KB | 35 KB | Need an account |
| **Print engine** | Drivers | One per printer language. Old and V2 twins stay until a print picks the winner; unprinted ones are labelled unverified | ~130 KB old + ~80 KB V2 | ~150 KB | Send anything themselves |
| | Printer table | One row per model: name, width, speed, heat, proof | in code | 80 KB data | Hold code |
| | Heat guard | Speed, rest, limit, Stop, phone locked | 3 KB | 10 KB | Be skipped |
| | Bluetooth door | Web, iPhone, Android | 8 KB | 25 KB + native | Know a printer |
| **Online** | Accounts and backup | Sign in, export, delete, backup | 47 KB | 40 KB | Be needed to create or print |
| | Community | Posts, votes, sharing mods | ~100 KB | 70 KB | Load before sign-in or browsing |
| | Admin | Moderation | in Community | own page | Ship in the public app |
| **Apps** | FOTITAS web, FOTITAS iPhone, later others | Screens, settings, help, brand, list of parts | 65 KB + page + styles | 200 KB | Contain picture or printer logic |

Not sorted yet: 237 KB of shared glue. Goal: 0. Translations live with their part.

Folders: `src/core/`, `src/print/`, `src/online/`, `apps/<name>/`. Today's `src/engine/` and `src/printers/` move into `src/print/` in stage 4.
Plain files; React only if a screen really needs it. Each part's `README.md` says what it owns.
Checks in CI: core imports nothing from print, online or apps; print imports nothing from core except the dot picture; every folder has one entry file.

Not mods, so they move out: Paper & labels (print setting), Connect your own printer (printer screen), DIY (the host's file reader), Fonts (shared tool), My skin (app setting).

## 4. SD and HD: every mod has both

Owner, 2026-12-23: every mod has an SD **and** an HD version. HD is added beside SD; it never replaces it.

**State (V1.9.9):** real HD in every mod that makes a picture, one switch (HD button under the picture, Export), listed as Premium and free in the BETA. No HD where the picture is made while it prints or records (endless, video). 300 dpi HD prints: not proven on paper.
**Before V1.9.8:** HD export exists (up to 3,200 px across), but only the look is redone in HD. Most mods first shrink the photo (caps between 640 and 1,600 px are in the code), and live effects have no HD at all.

| | SD | HD |
|---|---|---|
| Picture | Small, as today | The whole original |
| Look | **Exactly today's look**, big dots and pixels included | Same mod and settings, fine detail |
| Speed and memory | Light, live | Slower, shows progress |
| Default for | Screen, printing, live camera | Never by itself: the person picks it |
| Use | Everyday prints, the lo-fi look | Export, big posters, 300 dpi printers, other apps |

**One switch, SD / HD, in the app, the same place for every mod.** The recipe remembers it, so a picture can be made again in either. Changing the switch never changes the settings or the original.

What it asks of every mod (fixed in the contract **before** the first mod moves):
1. One mod, one list of settings, two sizes. Never two copies of a mod.
2. The host says `sd` or `hd` and gives the size. A mod never limits the size by itself.
3. Settings are parts of the picture (percent of width), never pixels, so both sizes match.
4. Randomness uses a saved seed.
5. Colour is kept until the last step. Turning into dots is a separate, optional step.
6. AI cut-outs may be computed small, but in HD they are applied at full size.
7. A mod that cannot do HD yet (Video, for example) says so with `sizes: ["sd"]`; the switch is grey there and the app says why.
8. **Tests:** SD = the same picture as before the move. HD = full size, and shrunk it shows the same composition as SD.

Memory: iPhones limit picture size. HD is worked in strips where the mod allows it, otherwise at the largest safe size, and the app says which. If HD fails, SD still works. The limit is measured on the owner's iPhone in stage 5.
The old Funny Mirror example limits itself to 640 px: right for SD, wrong for HD.

## 5. Mods: one universal file

**State (V1.9.8, 2026-12-24):** host and 33 mod folders exist; `openmod/1` files with `kind: effect` load. Next steps and the reasons: `MOD-PROTOCOL.md`.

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
  "sizes": ["sd", "hd"],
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

**Database of mods**, in this order: a public `mods/library/` folder checked by us → sharing in Community (from 1.1) → a public list any app can read. Each mod keeps author, licence, version, preview, `basedOn` and a check result.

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

## 7b. Growing to 100,000, then 1 million users

Owner, 2026-12-23: yes. The approved stack stays (Capacitor, Supabase, Cloudflare): creating and printing happen on the phone, so only accounts and Community load the servers. Nothing here comes before 1.0.

| Fix | What | When |
|---|---|---|
| **Pictures** | Small thumbnails in the feed; picture addresses built in one place, so storage can move | 1.1 |
| | Move Community pictures to Cloudflare R2 | Picture traffic costs over about US$50 a month |
| **Feed** | Load the next page from the last post seen, not by counting rows (`range()` today); cache the public feed | 1.1, with the Montréal database |
| **Limits** | Word filter on the server; daily post limit that delete-and-repost cannot get around | 1.1 |
| **Moderation** | Automatic screening before the owner's approval, plus helpers | More posts than the owner can approve in a day; at the latest about 50,000 active users a month |

Also: paid Supabase plan with backups at 1.1 · load test at about 50,000 active users a month · bigger database and a part-time developer on the way to 1 million.
Rough server cost, **an estimate, not a promise**: about US$100 a month at 100,000 active users, US$700–800 at 1 million if 20% sign in, US$3,500 or more if everybody does. Email, moderation, AI help and store fees not included.
**Not decided:** crash reports (Sentry or similar). It is a new service and needs the owner's yes.

## 8. Task cards → stages

The cards in `ARCHITECTURE-REVIEW.md` §10 keep their numbers. This is where each one belongs now.

| Stage | Cards |
|---|---|
| Done | 1.1, 1.2, 1.3, 1.6, 1.7, 1.8, 1.9, 2.2, 2.3 |
| Side jobs | 1.4, 1.5, 1.5b |
| 1 | 2.13 (moved to first) |
| 4 | 2.1, 2.4–2.12, 2.10b, 2.10c |
| 5 | was "P3 Recipe and mods" |
| 3 and 6 | was "P4 Data foundation" (database and accounts in 3, Library in 2 and 6) |
| 6 | was "P5 Dissolve legacy" |
| 2 and 7 | was "P6 iPhone", "P7 Android, Pro" |

## 9. The loop, and who reviews

For every part: plan (files, "done when") → builder moves one part on one branch → scripts compare old and new → review → owner prints if a printer is touched, then says merge → old copy deleted.

| Level | Who | Checks | From |
|---|---|---|---|
| 1 | Scripts in CI | Tests, printer bytes, `legacy/` size, raw HTML, Bluetooth writes, translations | now |
| 2 | `checker` (Haiku), not created yet | Only the planned files changed? Old copy deleted? FR + ES, docs, a test? | stage 4 |
| 3 | `mod-reviewer` (Sonnet), not created yet | One mod folder against the mod contract | stage 5 |
| 4 | `reviewer` (Opus) | Printers, heat, Stop, contracts, database, accounts, security, releases | now, always |
| 5 | Owner | Real prints, releases, product decisions | now, always |

Levels 2 and 3 are proposed, not decided. Each would first run beside Opus on 5 pull requests, and can block or pass up, never approve level 4 work. The printer researcher (owner, 2026-12-23) starts at stage 4.

## 10. Reference files (how, not when)

`ARCHITECTURE-REVIEW.md` contracts and task cards · `PRINTERS.md` families · `STATUS.md` proof · `MODS.md`, `MOD-FORMAT.md` · `IOS-PATH.md` Mac setup and Apple table · `LAUNCH-CHECKLIST.md` legal and store · `DECISIONS.md`
