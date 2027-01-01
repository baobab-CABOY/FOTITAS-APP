## V1.10.0 (2026-12-25, Claude; the owner's update list of 25 December, for a demo)
- 🌸 **A clean start:** a new phone, "Just try it" and a new account begin with Kawaii and 7 mods (Sticker, Banner, Funny Mirror, Sketch, Frame, Paper & labels, Connect). Whoever already uses FOTITAS keeps their look and mods (`src/app/starter.js`).
- 🔢 **TRANSFORM mods stack without hit or miss.** Decoupage starts on any picture, Funny Mirror and Sketch no longer throw away what is under them, a Doodle becomes a step when you close it, Pixel Art follows the picture under it.
- ⏻ **ON / OFF stays while a mod is loaded**, on the tile and in the open mod. OFF pauses it, ON brings back exactly the same.
- 🖼 **SHAPE mods exclude each other** (Frame, Strip, Sticker Sheet, Haiku). Frame is SHAPE, Test prints is ROOT.
- 🎞 **One Roll for the phone and the cloud:** every picture once, 📱 ☁, touch = it comes back as it was saved (sketch, filter off and print-only pictures too). ⋯ = keep, save in the cloud, take out of one or both, download, make public. My cloud opens the same list. The same print saved again makes no second one, on the phone or in the cloud.
- 🪞 Funny Mirror: Swirl has one slider that turns both ways; every mirror has Where (left-right, up-down) and Size of the area.
- 🧾 Auto test: one card per test with its values as chips, about 15 cm for the quick set, no paper pushed out between prints on the M02X.
- 🔍 Look closer: both sliders reach every edge. ✨ Auto sits next to Adjust.
- The word BETA is gone; Doodle and the 11 generators are ordinary mods.
- Tests: `people.py` (real taps in random order), `roll_cloud.py` (two phones, one pretend cloud). **Not proven:** the real cloud server, a real iPhone, paper.

## V2.0 test 2 (2027-01-01, Claude; the owner's voice review; NOT live until the owner says "merge")
- 🎡 **First screen = a wheel** you turn with your thumb: Live, Transform, Make, Experience, Roll, Community. The paper that comes out of it shows what you can do there. No cat: the samples are our own daisies and a coffee cup (CC0).
- 📷 **The camera is its own screen**: only the picture, Photo · Photobooth · Scanline, close, shutter, flip. No steps, no side tools, no black bars. The word "Transform" crosses the screen when the picture arrives there.
- 🔗 **A real chain** (`src/core/mods/stack.js`, `STK.free`): every mod you add is its own link with its own settings, the same mod as often as you like. Sketch, Thermocolor, Pixel Art and Funny Mirror are links like the others. No mod switches the Look off any more: it is always last. "How much" lets the picture underneath shine through. Another photo can go through the same chain. Thermocolor prints one plate per ink, with the later mods on it. The classic screens keep the old rules.
- ✂️ **Crop**: a real box with corners, shapes, turn and mirror, for the photo (before the mods) or the result (after them). A crop is a link too.
- 🎨 **Look**: two pads for two thumbs, named after the settings they move, ▲▼ for the other settings. One box per shader, no second list. Normal / Inverted. Auto without a message.
- ☰ **Menu** with pages: Account, Settings (26 colour sets for the new screens), Tools (every ROOT mod), Advanced and debug. Printer kind by hand and "every Bluetooth device" are on the Print screen.
- 🖨 The print animation draws the paper in one piece (it was cut in slices that showed as lines). The dots sent to the printer are the same as in V1.10 for the same photo.
- HD button gone from the picture (Export still has it). Undo, redo and help are in the head of an open mod.

## V2.0 test (2026-12-31, Claude; the new screens; NOT live until the owner says "merge")
- 🧭 Three steps, always in sight: **Make → Transform → Print** (`src/app/shell/`, `css/shell.css`). The engine, the mods, the Roll and the printer code underneath did not change. `?classic` = the screens of V1.10, `?new` = back.
- 🎬 First minute: three touches and you have made, transformed and "printed" a cat. The print pal explains one thing at a time, right above it, once.
- 📷 Make: "What shall we make today?" Live, Gallery, Roll, or a MAKE mod shown by its picture. First start: double exposure, mural, time smear, short story, people bingo, name badges, face blend + funny mirror, frame, haiku, doodle.
- 🔁 Transform: one place opens with every mod on your own picture; under the picture you slide them into another order (the picture is made again), switch on or off, take away (`STK.step`, `move`, `remove`). Frame, Haiku and Sticker Sheet are TRANSFORM now; Strip is an EXPERIENCE; the SHAPE family is empty.
- 🖼 Frame = the new frame maker (the files of pull request #71): every frame on your picture, "Make my own frame". Old frames in saved pictures still open. Loaded only when opened.
- 🎨 Look: touch pad for light and contrast, and every look on your own picture. ✉️ New mod: Tiny message (rub-down letters).
- 🖨 Print: paper first, "Find my printer", and the moment the picture comes out, following the real job, with Stop, cooling down, and a 6-second clip to share made on the phone.
- ✏️ The logo has no peace sign in the O any more.
- Tests: `tests/shell.py`. **Not proven:** iPhone, Bluefy, a real print.

## V1.9.9 BETA (2026-12-25, Claude; HD everywhere, three new mods; NOT live until the owner says "merge")
- 📐 **HD in every mod that makes a picture**, with one HD button under the picture and one in Export. ON: exports, posters and 300 dpi prints are made from the whole photo. OFF: exactly the picture of before. Listed as Premium (`src/core/premium.js`), free during the BETA. Live, video and endless prints have no HD and say so.
- 🔢 TRANSFORM mods work on top of each other, in the order you switch them on; the number is on the ON button. Frame is always last.
- 🧾 New: **Printer auto test**. 15 tests (speed, intensity, length, alignment, greys, lines, dots, dead dots, evenness, solid black, shapes, text, QR, dithers, photo), numbers you can change, one PRINT for all.
- 🎞 New: **Test prints**. The same picture many times, one or two settings changing; touch the best one and it becomes your Look.
- 🌈 New: **Thermocolor**. Red, green and blue as three black prints; photograph them and the colour comes back, lined up by itself. Also cyan / magenta / yellow (and black), riso and own inks, with grain, shift and offset patterns.
- ✨ Look: **Auto** sets the sliders for this picture and this shader. 🔍 Look closer (button or two fingers) without cropping.
- 📏 Paper & labels: side, top and bottom margins and cool-off on labels too, for every printer.
- 🖼 Frame: text above works in every frame, text on one side leaves no hole elsewhere, the date is in Text, with a date of your own. Decoupage can be switched off. Every family has one colour.
- 🔧 `src/core/print-plan.js`: several prints from one touch, through the normal `doPrint` (heat, cool-off, Stop). M02X darkness and M110 speed can be changed **only** during an auto test; otherwise the bytes are the same (`tests/transcripts`).
- Tests: `hd_mods.py`, `hd_switch.py`, `stack.py`, `new_mods.py`. **Not proven on paper yet:** the auto test, 300 dpi in HD, label margins, Thermocolor with real prints.

## V1.9.8 BETA (2026-12-24, Claude; every mod in its own folder; NOT live until the owner says "merge")
- 🧩 Every open mod has the same tabs in the same order (Start, Photos, Text, Paint, Style, Adjust, Finish…): no more long scroll. Nothing was removed.
- 🦌 Mask & Fawn: you paint on the big picture, also when it is zoomed, turned or mirrored. ◐ shows the dots. A new background without a subject says what to do. Opened and closed with nothing done = off.
- 🐞 Moving a slider of a DIY mod no longer loses the crop of your photo.
- 🖼 A mod switched off gives your photo back with its own zoom, crop and turn. A crop stays when a mod makes its picture again.
- 📐 HD export is really HD in Funny Mirror, Sketch, Pixel Art and DIY mods. For a mod without HD yet, the app says so. A picture taken back from the Roll after a restart is exported at the size it has.
- 📄 DIY mods: a second, universal file format (`openmod/1`). Old files work as before. Grain, dots and waves are the same size in HD.
- 🔧 11 old files became 103 parts; 33 mods live in `src/mods/`, behind one host (`src/core/mods/`). `legacy/` halved (about 1,190 → 590 KB). Printer bytes: identical.
- Tests `t35` (the contract), `walk_mods.py` (touches every control). Docs: `MODS.md` (new), `MOD-KIT.md`, `MOD-PROTOCOL.md`, `MODS-REVIEW.md`.

## V1.9.7 BETA (2026-12-24, Claude; one set of picture tools for every mod; owner: "do this, then merge into a new version that is live"; live)
- 🖼 Zoom, move, ⬚ crop, turn, mirror and ◐ are the same in every mod, Pixel Art included: ⬚ also works on Mural, Banner, Optical, 3D cards and sideways pictures, where it was refused before. In Pixel Art the tools act on your drawing; what you see is what prints. The live camera has a zoom too.
- 🎚 The sliders moved: ↕ left of the picture, zoom right of it, ↔ see-through on its lower edge. Size is now a grip under the picture: drag it; two taps = normal size.
- 🧩 MAKE, TRANSFORM, SHAPE… each keep their own lines; a free place stays empty.
- 🎨 Look stands alone. Frame is a TRANSFORM mod, Strip a SHAPE mod: they stay ON when closed and have the ON button on their tile.
- `src/core/framing.js` (the rules), `src/app/stage.js` (the controls). legacy/ is 6 KB smaller. Printers, saving, cloud: no change.

## V1.9.6 BETA (2026-12-24, Claude; the three-block screen; NOT live until the owner says "merge")
- 🖼 Three blocks: the picture on top, the mods in the middle, the Roll as a thin bar at the bottom. Phone on its side: picture left, the rest right.
- ✕ An open mod stays in the middle with its own scroll until you tap the small ✕ at its top left, the only button there. Closing it leaves the mod ON and brings the list back where it was. The ● ON button is on the mod's tile in the list: tap it to switch the mod off. One mod open at a time, Look, Frame and Strip included.
- 📐 With a mod open the picture gets two thirds of the space, the settings one third. The Size slider changes that and is remembered.
- 🎚 One set of sliders for every mod: Zoom, Size, move ↔ ↕, in a small panel over the picture. Its button (two sliders, next to ⬚) opens and closes it, and is coloured when the picture was zoomed, moved or cropped. ↺ puts it back. Pixel Art, Zine, 3D, Funny Mirror and Paper & labels lost their own zoom and size. The same tools stand under the picture in every mod.
- ↶ Undo and redo always act on the very last action, also inside a mod: masks and paint of Mask & Fawn, pixels, mural frames, double exposure, 3D, decoupage, story and zine pages. A quick tap no longer skips the last change, and a mod no longer puts back what you just undid.
- 🎞 Tap the Roll bar: it opens to about a third of the screen, with all its pictures. Tap a picture: "To main picture", or straight into the open mod (Mural, Double exposure A / B, Stereoscopic L / R, Zine, Short story, Mask & Fawn).
- `src/app/blocks.js`, `src/app/undo.js`, "THREE BLOCKS" and "ONE picture block" in `css/app.css`, tests `tests/t33.js`, `tests/t34.js`. Saving, cloud, printers: no change.

## V1.9.5 BETA (2026-12-23, Claude; Roll and cloud, part 1; owner said yes to going live; pull request 48)
- ☁ Each Roll picture has a fixed id, written on the phone before the upload: a restart or a cut connection no longer makes doubles. Older pictures are linked to the copy they already have when it is the same, byte for byte.
- 🎞 Pictures made while signed out stay, and the app asks whether to add them to the account. An offline phone no longer cuts the Roll to 10. A full cloud no longer stops new pictures: they stay on the phone and say "not in your cloud". A picture that is nowhere else is never dropped.
- 🗑 A picture deleted from the cloud loses its ☁✓ and is not sent again by itself. Community → YOU: delete removes all files of the picture; no more broken tiles from its settings and source files.
- 🐞 Importing your own Roll file no longer pushes out half the Roll. Two accounts on one phone cannot mix while a Roll is loading.
- 🐞 The arrow sticker no longer comes back over your photo. The live photo is the whole camera picture, no longer cut. One picture = one tile in the full Roll.
- `src/library/sync.js`, test `tests/t32.js` (fake cloud). Part 2 (all cloud pictures in the Roll) and the clean-up of doubles come next.

## V1.9.4 BETA (2026-12-23, Claude, owner said "merge"; pull requests 44 and 43)
- 🖨 An M221 whose Bluetooth name starts with `Q218` is recognised as an M221 (576 dots, picture centred) instead of an M110 (384 dots, cut off). `Q2…` names show in the Bluetooth list without ALL. Tests: `t21`, `t26`.
- 📏 M221 on a roll: photos print 52 mm wide on 58 mm paper (was 48). Each printer remembers its roll width.
- 🎚 Paper & labels → Adjust the print, the same on every printer and saved per printer: side margins, move left / right, space before, extra space between prints, cool-off. At the defaults the other printers get exactly the same bytes. `src/app/tune.js`, `tests/t31.js`.
- 🏷 Labels: with a frame, a caption or a crop, zoom and move act on the photo as on a roll (all label printers).
- 🔌 A printer FOTITAS does not know is asked about before the first M02X commands. No = nothing is sent. Yes is remembered for that printer. Known printers: no question, same bytes. `src/app/unknown.js`, `tests/t30.js`.
- Not printed yet in this form: M221 with the new margins, the new settings on any printer.

## One roadmap (2026-12-23, Claude, owner said "yes to all")
- 🗺 `docs/ROADMAP.md` is the only plan: seven stages, Community in 1.1, SD and HD in every mod, forkable parts, universal mod file. Five older plan files archived; plan sections removed from the others; outdated facts corrected. Docs only.

## V1.9.3 BETA (2026-12-23, Claude, owner said "fix this and MERGE 38")
- 🏷 Every printer asks what paper is in it when it connects (was: M110, D30, Niimbot). Each printer remembers its own paper. A label size now also shapes the picture on roll printers; the commands they receive are the same. `src/app/paper.js`, `tests/t29.js`.
- 🐞 "Custom…" in Paper closed its size fields at once when they held 40 × 30.
- 🖨 The 18 V2 drivers are in (below), none printed by us yet. Rongta R22A: works, owner print.

## Printers V2 (2026-12-23, Claude, owner request; released in V1.9.3)
- Fixed after review: Nelko P21 / P22 get their own driver, Marklife S2 uses its captured order, D100 / D200 no longer get a format they cannot read, stray `.whl` removed.
- 🖨 18 new drivers beside the older ones (`src/printers/`): cat V2 and A4, Luck V2 and A4, Phomemo V2, Phomemo P12 / A30, Marklife, Paperang V2, receipts V2, PD-A4, Fichero, Funny Print, Rongta TSPL / ZPL / CPCL V2, Zebra, Polono, Detonger, MakeID, LetraTag, Supvan, Niimbot V2, Instax, P-touch. Older drivers, their bytes and the names they answer to are unchanged. A V2 driver picked by hand is remembered for that printer. All unverified.
- 🔌 "Connect a Classic Bluetooth printer" in Advanced, only in browsers that can (Chrome on a computer or Android).
- ⚖️ Licence report for every repository used: `docs/PRINTER-PROTOCOLS.md` §13.1; notices in `src/printers/NOTICE.md`. Test: `tests/t27.js`, 18 new transcripts.

## Task 2.3 one Bluetooth layer (2026-12-21, Claude)
- 🔌 Every write to a printer goes through `src/engine/transport/web.js`, one at a time. Emergency Stop goes before waiting writes and gives up after 0.4 s per command on a stuck link, then disconnects. Bytes unchanged (30 transcripts). Test: `tests/engine/web-transport.mjs`. Simulation only until the owner prints; app code: needs the owner's merge.
## Agent rule and detangling roadmap (2026-12-23, Claude)
- 🤖 `AGENTS.md`: when to start builder, reviewer and chores without being asked; printer researcher after launch. `chores` pointed at two sections that no longer exist (fixed); `reviewer` now covers `src/printers/`. `docs/DETANGLE-ROADMAP.md`: six stages, proposal. No app code changed.

## V1.9.2 BETA (2026-12-23, Claude, owner said "merge, 1.9.2")
- 🖨 Rongta R22 / R22A: own driver (`src/printers/rongta.js`), found by name, tries both Bluetooth channels. Unverified until it prints. Test: `tests/t28.js`.
- 🐞 Nelko P21 / P22 were taken for a Phomemo P2: now "known, no driver", nothing is sent.
- Also in this version, merged earlier: PeriPage driver, printers found without ALL, one Bluetooth layer, space after an SC03h print.
- Not in this version: the 18 V2 drivers (PR 35 / 38), owner decides.

## Task 2.3 one Bluetooth layer (2026-12-21, Claude)
- 🔌 Every write to a printer goes through `src/engine/transport/web.js`, one at a time. Emergency Stop goes before waiting writes and gives up after 0.4 s per command on a stuck link, then disconnects. Bytes unchanged (30 transcripts). Test: `tests/engine/web-transport.mjs`. Simulation only until the owner prints; app code: needs the owner's merge.

## Task 1.5 part 1: channel in the first log line (2026-12-18, Claude)
- 🚦 `src/app/channel.js` names the release channel (stable, beta, preview, github, local) from the web address; the first log line shows it: `FOTITAS V1.9.1 BETA ready [beta]`. Plan: `docs/RELEASES.md`. Test: `tests/channel.mjs`. App code: needs the owner's merge.

## Task 2.2 fake transport and driver conformance (2026-12-18, Claude)
- 🧪 First `src/engine/` pieces, not wired into the app: shared transcript format, fake Bluetooth link with a fake clock, fake printer answers, `tests/driver-conformance.mjs` (dots declared, nothing after Stop, no forbidden command). The old-code recorder uses the same pieces: write bytes identical in all 30 transcripts, printer answers now listed. No app code changed.

## Task 1.6 duplicate globals (2026-12-18, Claude)
- 🔎 `node scripts/dup-globals.mjs` in CI: fails when a `function`/`var` lands on the shared page scope from two `legacy/` files (the later one silently wins). Report: `docs/generated/GLOBALS.md`. Found one: `heartPath` in `01-main.js` is dead code. No app code changed.

## Task 1.8 size limits (2026-12-18, Claude)
- 📏 `node scripts/budget.mjs` in CI: `legacy/` bytes may only go down, raw innerHTML (163) and Bluetooth writes (10) may not grow, no raw HTML in `src/`, no repeated id. Limits in `scripts/budget.json`; `--update` locks in a shrink. No app code changed.

## Task 1.3 transcripts for every driver (2026-12-18, Claude)
- 🧾 The recorder now covers all 15 drivers (M02X, C9, M110, B1, GB0x, TiMini, V5C, ESC/POS, P2, D30, PeriPage, LuckJingle, Paperang, TSPL, printer profile ★), each with the test card and a fixed dithered photo: 30 files. It loads the TiMini catalogue as the page does and fails if a job logs a print error. Simulation only, no app code changed.

## Task 1.2 printer transcripts (2026-12-18, Claude)
- 🧾 `tests/transcript/record.js` prints the test card to fake M02X, C9 (MXW01), M110 and B1 printers and compares every byte sent with `tests/transcripts/*.txt`. Runs in `npm test` and CI (`npm run test:transcripts` alone). A difference = stop, owner print needed; re-record only with `TRANSCRIPTS=write` after that print. Simulation only, no app code changed.

## Task 1.9 docs diet, part 3 (2026-12-18, Claude, owner request)
- 📉 `docs/STATUS.md` 19 KB → 4 KB: printer table + "Open now". Session notes and old open items moved unedited to `docs/archive/STATUS-HISTORY.md`.
- 📉 `docs/ARCHITECTURE-REVIEW.md` 46 KB → 29 KB: §12/§13 corrections folded into §10 (P3 mods → P4 database, drivers per family, new 1.5b); reasoning sections moved unedited to `docs/archive/ARCHITECTURE-REVIEW-NOTES.md`.
- 🗄 `docs/ROADMAP.md` (superseded by the review) → `docs/archive/`; links fixed.
- Project docs on claude.ai are no longer mirrors: the repo is the only copy (owner, 2026-12-18).

## Task 1.7 code split (2026-12-18, Claude; PR #17 merged by the owner)
- ✂️ `index.html` 1.8 MB → 167 KB of markup. Code cut at its old block boundaries into `legacy/01-main.js` … `legacy/11-v190.js` (same order, same ids), CSS into `css/app.css`, translations into `i18n/data.js` (one key per line). Each file is loaded with `?v=<hash>` so Bluefy never mixes old and new files.
- ✅ `scripts/verify-split.mjs`: all 13 blocks identical to V1.9.1 except the one translation line (§12.3) and font paths (`../fonts/`, the CSS now lives in `css/`); CI checks the `?v=` stamps. jsdom tests read the page through `tests/inline.js`.
- Nothing changes for users; no printer byte changed.

## Task 1.1 CI runs every test (2026-12-17, Claude)
- ✅ GitHub CI now runs, on every push and pull request: the syntax check, all 14 jsdom tests, and the mod check in real Chrome. First green run: 14/14 test files, 23/23 mods, no page errors.
- 🐛 Found: t4, t10, t13, t14, t15, t16 printed `FAIL` but always exited 0, so a broken check could never turn CI red. New `tests/run-all.js` fails on any `FAIL` line or bad exit; `npm test` uses it.
- CI uses Node 24 (the current jsdom needs it; Node 20 crashed every test at start-up).
- Not in CI: `e2e_v140.py` (it talks to the real server since V1.5.0) and the other old one-off browser checks.

## Task 1.9 docs diet, part 2 (2026-12-17, Claude)
- 📉 `docs/STATUS.md` 35 KB → 18 KB: dated session logs before V1.8 moved unedited to `docs/archive/STATUS-HISTORY.md`. Printer table, owner test evidence and open items stay.
- 📉 `CHANGELOG.md` 72 KB → 10 KB: V1.8.5 and older moved unedited to `docs/CHANGELOG-ARCHIVE.md`.
- 🗄 `UPGRADE-PLAN.md` (superseded) and `CRITICAL-REVIEW.md` moved to `docs/archive/`; links fixed.
- `versions/` kept for now: friends use it to open an older build when the latest breaks. It goes once the stable/beta release rail (task 1.5) gives a one-click rollback.

## Task 1.9 docs diet, part 1 (2026-12-17, Claude)
- 🚪 New `START.md` (2.9 KB): what to read for which task, six hard rules, commands. `AGENTS.md` slimmed from 12.8 KB to 4.6 KB; `main` is now pull-request only (agents never push to it).
- 🤖 Agent files: builder and chores work on branches and touch only the files their task lists; reviewer triggers by folder and stops any merge where a printer transcript changed without a print record. `multi/` mentions removed.
- 🔎 `.ignore`: searches skip `versions/`, `vendor/`, `docs/archive/`, `docs/i18n/`, `assets/`, `fonts/`.
- Not done yet (part 2): archive old docs, cut STATUS to "now", replace `versions/` (25 MB) by git tags.

## Architecture plan approved (2026-12-17, Claude)
- 📐 `docs/ARCHITECTURE-REVIEW.md` merged (PR #10, Fable review): contracts for transport, heat guard, drivers, picture recipe, mods, Roll and backup; two template modules (M02X driver, Funny Mirror mod); a task backlog for P1 safety net + release rail and P2 print engine. Owner approved D1–D5.
- ✅ Opus checked every citation (§12): 4 corrections (account tier already guarded; stable and beta need separate web origins; translations move needs one-line change; Community mods update needs a server guard).
- DECISIONS, ROADMAP, AGENTS updated; `UPGRADE-PLAN.md` marked superseded.

## Upgrade plan + multi/ removed (2026-12-17, Claude)
- 🗺 `docs/UPGRADE-PLAN.md`: restructure plan (proposal) to split `index.html` (1.85 MB) into small files by job, add a CI safety net with print-byte snapshots, database migrations + staging, safe-HTML pass, docs diet. New mods paused meanwhile (owner).
- ✂️ `multi/` fork removed (owner decision): it was a V1.3.1 copy, never printed on real printers. Its multi-only tests `t11`/`t12` removed with it; `docs/MULTI.md` → `docs/archive/MULTI.md`. Multi-print stays a roadmap idea. The old `/multi/` link no longer opens.
- 🔧 CI syntax check was red on every push since the translations moved into a JSON `<script>` block (node read JSON as JS). It now skips JSON blocks. Nobody noticed because nothing blocks on CI yet: Phase 1 of the plan fixes that.
- 🗺 `docs/CODE-MAP.md` + `scripts/code-map.py`: an 11 KB map of `index.html` (blocks, sizes, ~800 function names) so planners and reviewers don't need to open the 1.8 MB file.
- 🤖 `.claude/agents/`: builder (Sonnet), reviewer (Opus, read-only), chores (Haiku). AGENTS.md updated (real file size, agents, one app).

## V1.9.1 BETA — legal decisions (2026-12-17, Claude)
- 🔞 Create account: step 3 has an "I am 14 or older" box; no account without it ("You can still use the whole app on this device without one"). FR + ES. Owner decision.
- 🗑 Kept Community posts of a deleted account will show "deleted account": `docs/supabase/v191_deleted_author.sql` (server, **not applied yet**). Terms v2.1 §19 and privacy p1 §9 say so.
- Monthly legal review scheduled (`docs/LEGAL.md`).

## Legal pack drafts (2026-12-17, Claude)
- 📜 Terms of use **v2.1** draft (`terms.html`): licence + limits, feedback licence (ideas, votes, printer reports), mods/printer profiles count as posts, posts stay after account deletion (matches the server), 30-day change notice (Québec), no forced arbitration, DMCA agent placeholder, US server disclosed. Still not in force; the app keeps agreement v1.
- 🔒 New privacy policy **p1** draft (`privacy.html`): Law 25 / PIPEDA / GDPR, what stays on the device, what an account stores, what is public, no ads/trackers, US storage, rights, children 14+.
- `docs/LEGAL.md`: review of the General-Legal templates and of terms v2, blockers (company, PIA, French, privacy officer), lawyer questions. ROADMAP + LAUNCH-CHECKLIST updated.

## V1.9.0 BETA — owner list of 2026-12-15 (2026-12-15, Claude)
**Top bar**
- 🔵 **Bluetooth button does it all:** tap = connect; tap when connected = disconnect ("Disconnected :)"); tap while printing = emergency stop. The ⏹ Stop at the top is gone (its job moved to this button; Stop in Search stays).
- 🌍 Community icon is the colourful Zine one in every theme. 👤 is now an outline head in the same style. No "?" after printer names.
- 🔍 Search opens a mod with its title at the top.

**Profile**
- No "Save now": it always saves (every change). Help and Daily challenge are the same ON/OFF switch, and both are remembered (on the phone and in the account).
- 👣 Guided tour at the top; "show the tour at the next start" removed; "Your PUBLIC profile".
- Sign-in check: a remembered account counts as signed in only when the cloud answers. If not: ⚠ warning, Roll limited to 10.

**Mods**
- In order MAKE · TRANSFORM · SHAPE · EXPERIENCES · ROOT, with a divider between families; BETA mods sit with their family (orange).
- 🧩 Mod Store full screen with its own search; adding / removing is saved to the account (it came back after a restart); custom kit = tap the mods, the app shows them at once; minimal kit = 2 MAKE + 2 TRANSFORM + 2 EXPERIENCES + ROOT.
- 🧭 First print mod removed (its code too; the test card stays for Printer doctor).
- Frame OFF (and Paper OFF) keep your settings; reopening Frame brings them back.
- 🏷 Sticker starts on Label; opened and closed without touching = no sticker (the photo stays).
- 👾 Pixel Art keeps the photo's crop (B&W / colour no longer reset it, reopening uses your new crop); Undo / Redo / Crop stay on the stage.
- 📚 Short story: "＋ This picture, as you see it" (crop, look, mods); a story saved in the Roll comes back with every picture.
- 📲 iPhone stickers: copy a sticker on the iPhone, tap 📲 (or paste) → 📁 Mine.

**📏 Paper & labels**
- 95 formats in 11 families (rolls, narrow tapes, labels, squares, round & oval, fun shapes, cable flags, jewelry tags, clear black-mark, 4-inch shipping, wristbands): docs/PAPER-CATALOG.md.
- Shapes on the canvas and in the print: circle / oval, flower, heart, cloud, star; cable flags and jewelry tags print two zones (the second turned 180°) around a blank spine.
- 100 % = the whole picture fits the label; zoom in to fill, zoom out to 25 % (white around); drag the picture; Whole / Fill / ± / Centre buttons.
- The safe margin extends the label edge (a frame grows outward instead of being cut); you see it: pink margin, red label line, dashed safe line on shapes.
- The frame follows the label shape. Downscaled frames are re-dithered (no more "extreme" dots with a frame on a label).
- Paper OFF = roll, no question. Connecting a label printer offers its classic sizes + Roll + Custom… (→ Paper & labels). B1 and M110 use the same canvas code.

**🎨 Look**
- 34 new shaders in 3 families: classic dithers (Jarvis, Burkes, Sierra ×3, Shiau-Fan, serpentine, Riemersma Hilbert, Bayer 2×2 / 4×4, blue noise, random, newsprint), screens & engraving (dot matrix, diamonds, squares, plus, triangles, line screen, cross-hatching, stipple, woodcut, op-art waves, circles, spiral, contours) and weird (ink edges, relief, film grain, mezzotint, VHS glitch, pixel sort, Truchet maze, fingerprint rings). 43 in all.
- 8 new looks: Newsprint, Woodcut, Engraving, Stipple, Vortex, Glitch, Topo, Ink.
- ＋ Save this look: your own looks (name, ✕ to delete), kept in the account too.

**📷 Live & 🎬 Video**
- While Live is on, LIVE is also the shutter (📸), ■ stops the camera. The photo is the part of the camera the live view shows, with the same look extras (it was taller and looked different).
- The "15 s video" button under the picture is gone (🎬 Video mod). Video player: smaller, no black box; ↗ Share + 📷 Camera roll; fresh start closes it; videos have their own Roll tag.

**🎞 Roll = ☁ Cloud**
- One Roll: last few pictures, ⤢ All opens it full screen with your cloud and the filters. Signed in: auto-saved to the cloud (no switch), space meter (Free 10 MB, videos counted apart), sizes per picture in the full view; full = no new picture, with a way out. Not signed in: 10 pictures, on this phone only, with a warning. The two old lines are gone (the warning stays in "Just try it").
- ☁ My cloud: tiny = squares, tap = big view with its buttons, ✕ / outside closes; ★ My gallery: your shared pictures, ★ in / out of your public gallery.
- Free cloud stays at **10 MB** (owner, 2026-12-15). `docs/supabase/v190_cloud_30mb.sql` is kept for later, not applied.

**🖨 Printers**
- Family matching: PeriPage (A9, A40, any PeriPage / PPG), Phomemo M221 + Q-names, Paperang, Niimbot family names; a fix to a driver applies to every model on it.
- New TSPL driver (Rongta D1 / RP4xx / Rekdom…): SIZE / GAP or BLINE / DENSITY / BITMAP / PRINT, label cut at true size. Unverified.
- 🩺 Printer doctor + AI (in 🔌 Connect your own printer): Copy for the AI (GATT tree, name matches, drivers, report, log) → paste the AI's json → Apply (driver, variant, TSPL bit polarity or a custom profile, size-limited) → Test print.

**👣 Guided tour** — locks the page and shows each part itself, uses a demo picture (two simple 3D faces), new flow: connect · LIVE · library (its own icon) · the canvas · print · looks · Funny Mirror ON · the ON switch · families · Mod Store · Roll · Community · Profile.

**Tests (software only, no printer):** jsdom suite, `e2e_mods.py` 23/23, headless Chrome probes (labels round / cable flag, 43 shaders contact sheet, tour 13 steps, guest Roll cap, TSPL byte stream dry capture). FR + ES for every new string (t23).

Older entries: `docs/CHANGELOG-ARCHIVE.md`.

## PeriPage driver (2026-12-22, Claude)
- 🖨 New PeriPage driver for A6, A6+, C6, P21, P21+, A9, A40 and P10 (`src/app/peripage.js`), unverified until a real print. Fixes a new print being cancelled when started right after Stop.
- 📡 The Bluetooth list finds more printers without ALL; on iPhone, closing it and tapping Connect again shows every device.
