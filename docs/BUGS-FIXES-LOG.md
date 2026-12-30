# FOTITAS: Bugs, Fixes, Elements and Decisions Log

Newest first. "Verified" means checked in the jsdom simulation only unless it says hardware.

## 2026-12-30 (late) · The Roll page (Claude)
| Report | Cause | Fix |
|---|---|---|
| Long pictures have a terribly low resolution | The page showed a 192 x 152 preview; the stored photo was cut to 1024 px on its **longest** side, so a strip became very narrow | The page draws the printed dots; a stored photo is at least 576 px wide (SD) or whole (HD). Photos stored before stay as small as they were; their prints are complete |
| Found while testing: pictures come back or double after a restart | On a slow start the saved Roll was read before `src/library/` was loaded, so pictures lost their id and their "only here" mark | Reading waits until all scripts are there (`appReady`) |
| The same photo stored again with every print | Each print carried its own photo | Photo = its own entry (`__raw`), prints point to it (`library_meta`) |

Tests: `roll_page.py`, `t33.js`; `cloud_life.py` runs with and without the new table. Not proven: the real server, an iPhone.

## 2026-12-30 (night) · One library, Trash, no doubles (Claude)
Owner's report from the iPhone. Server logs: one browser on that phone ran a version from before V1.9.5 on raw.githack.com (it tried to upload `my9s7zwz__photos.png`, a name the server refuses since V1.9.5, and showed .json and .src files as pictures); another browser on the same phone ran the new build and saved normally.
| Report | Cause | Fix |
|---|---|---|
| "Your free cloud is full" on the admin account | The old version reads any refusal as "full" | Space is asked from the server (`library_space`), per account; an app that is too old says so (`app_info.min_build`, from this version on) |
| Missing pictures, raw photo instead of the edited one, "?" tiles | The old version showed every file of a picture as a picture | Not in this version. New here: a loaded tile is kept, not loaded again at each change |
| App reloads when connecting to Bluetooth | **Likely, not proven:** up to 40 full photos in memory; iPhones reload a page that takes too much | Only small pictures and settings stay in memory; the photo is read from the disk when opened |
| Printing a saved picture saves it again | A new printer, paper or heat gives other dots, so it looked new | Same photo + same edits = same picture (`printed()` in sync.js) |
| Reopened picture prints slightly other dots | The photo on the disk is compressed | The saved dots are used until something is changed |
| The Roll changes order when pictures leave the phone | Sorted by upload time | The time is in the file name (`<id>_<time>__tags`) |
| Ban button did nothing | It stopped with an error (`.adm-msg` does not exist) | Repaired; private and shared pictures and posts go too |
- **Found by the review, fixed before the merge, each with a test:** the saved dots were shown after a crop; a cropped picture was not saved when printed; a story lost its pictures after a restart; Mask took the small picture of the Roll; a picture brought back from a file while in the Trash disappeared again; saving a picture that had just gone to the Trash; one unreadable picture stopped the export. The phone's own copy (full photo, mural) now waits in the Trash too.
- Pictures left as "only on this phone" by older versions are linked to their copy in the account when it is the very same print (nothing is sent). Two sweeps of the phone's Trash never run together.
- **Server (applied live, owner asked):** `docs/supabase/v200_library.sql`, Edge Function `library-clean` (nightly + after a ban or an account deletion). bambi: no space limit. Doubles (same photo, same print) put in the Trash: bambi 25, bapou 7; they can be put back until 2027-01-29.

## 2026-12-30 · Roll, cloud and account: deep test (Claude)
Tests: `tests/cloud_life.py` (15 of its checks fail on the version before). Seen with the pretend cloud in Chrome. On the real server: the access rules, and account deletion leaving private files, tried inside a transaction that was undone.
| Bug | Cause | Fix |
|---|---|---|
| **Deleting an account left its private pictures on the server** (privacy page promises they go) | `delete_me` removes rows, not files; the app only cleaned the public ones | `cloudWipe`: private files first, checked; if that fails the account stays and it says so |
| Signing out on one device signed out all of them | Supabase default scope is "global" | scope "local" |
| Sign-in ended = "Your cloud is full" | A refusal was always read as "full" | The server is asked; the app listens for the end of the sign-in and says "not connected"; comes back by itself (`src/library/account.js`) |
| Cloud pictures disappeared while the list was read, or when there was no answer | The old list was thrown away first | It stays until the new one is complete |
| Pictures of another device only after a restart or opening the Roll | No refresh on coming back | Refresh on return, at most once a minute |
| Broken tiles after about an hour | Picture links expire, were kept | Renewed |
| "Deleted" although nothing was deleted | The server answers "fine" with an empty list | Checked |
| Last cloud picture deleted elsewhere = "does not answer" for ever | An empty list was never trusted | Trusted when the server counts 0 |
| An open tab wrote its old settings over newer ones, 41 times in a day | Sent at every hide, changed or not | Only when changed |
| Space used asked every minute (287 times in a day from one tab) | A timer | Added up from the list that is already here |
| Private pictures listed again in Community → YOU, and an unused My cloud page | Left over | Removed; one button opens the Roll |
- **Found by the review, fixed in the same pull request:** a late sign-in answer brought back an account or mixed two; an upload ending after a switch showed in the next account; auto-save could send pictures during account deletion; a slow sign-out signed out the next person; "full" was inherited by the next account; the sign-in key stayed on the phone after signing out while not connected; a picture without a link was asked for without end; a deleted picture could stay on the phone's disk when it was not on screen; signing out while settings were being sent left the account remembered. The app itself now takes a picture off the phone only when its cloud copy was seen in the last 2 minutes.
- ~~Open: an admin ban also leaves the private files~~ done the same night, see above.

## 2026-12-25 · Android: Library does not open a picture until Live was on (OPEN)
- **Symptom (owner, a friend's Android phone):** opening a picture from the library did nothing useful; after turning Live on, it worked. Reported 2026-12-26.
- **Cause:** not found. Phone, Android version, browser and app version not noted. The button only opens a hidden file field (`fLib`, `legacy/01f-wiring.js`), so look first at what `loadFile` and the stage need before Live has ever run.
- **Fix, test:** none yet.

## 2026-12-23 · Arrow sticker again, cropped live photo, doubled tiles (Claude)
- **Arrow:** the default sticker is an up arrow. The sticker controls passed their event as the "force" argument, so any background event drew it over the photo; and a restored session that held a sticker was rebuilt with the default one when the icon library finished loading. Fix: no force from events, nothing rebuilt while Sticker and Optical are closed. Seen in Chrome before and after.
- **Live photo cut:** the photo was cut to the shape of the live box (1174 × 342 on a wide window: 1280 × 373 of 960). Fix: whole camera picture, and the live view shows all of it.
- **Two tiles for one picture in the full Roll:** the cloud list showed the photo and settings files as pictures. Fix: only the print is listed.
- **Test:** `tests/t31.js` §5.

## 2026-12-23 · Phomemo M221 (`Q218E35M0690033`) prints cut off (Claude)
- **Symptom:** owner's Printer Doctor log: `phomemo`, `m110`, `phomemo2` = "part"; ruler readable to 36 mm.
- **Cause:** no table row for `Q218`, so the family row `Q2` made it a 384-dot M110. The M221 head is 576 dots (72 mm) with the paper centred under it, and the printer does not centre a narrower picture (vivier/phomemo-tools PR 58, ruler test on an M221 over USB). The first attempt in the log says "384 × 559 rows".
- **Fix:** `Q218` → `ph_m221` (576 dots, picture centred by `fitHead`); `Q2` names now show in the Bluetooth list without ALL. Command bytes unchanged; rows are 72 bytes instead of 48 for this printer.
- **Test:** `tests/t21.js` (name, 72-byte rows, centred ink, doctor answer), `tests/t26.js` (list). Simulation only: **needs the owner's print**.
- **Owner print 2026-12-23, build `17f3557`, Chrome on a Mac:** recognised by itself, three photos printed whole at 576 dots; picture a little too far right, and only 48 mm wide on a 56 mm paper.
- **Second try, build `d184082` (54 mm wide, moved 1.25 mm left): owner print 2026-12-23, wrong.** The picture touched the left edge (about 0 mm left, 2.7 mm right). Undoing the shift gives about 0.2 mm off the middle; the first print, without a shift, was 1.1 mm off. So the paper itself had moved about 1.3 mm between the prints (cover opened in between): a fixed correction cannot work.
- **Third fix (`src/app/tune.js`, not printed yet):** no shift; photo 52 mm wide in the middle of the head (1 mm margins), and sliders per printer for margins and position. Test: `tests/t31.js`.
- **Uncertain:** `Q218` = M221 rests on one printer.

## 2026-12-23 · Labels: zoom and crop behave differently from a roll (Claude)
- **Report:** owner: framing, cropping and labels act weird on the Rongta only.
- **Found:** same picture engine on every printer (M110, Rongta, M02X, PeriPage gave the same dots in simulation at each step, apart from a frame-size difference of up to 2 % that also varies on one printer). What differs is label mode, whatever the printer: with a frame, zoom enlarged the finished picture, frame included; after a crop, the zoom inside the crop was lost and a second zoom stayed on top.
- **Fix:** with a frame, a caption or a crop, zoom and move act on the photo, as on a roll (`labelPan` in `legacy/01-main.js`, `src/app/tune.js`). Without them, nothing changed: 100 % = whole picture. Test: `t31` on Rongta and M110. **Whether this is all the owner saw is not confirmed.**

## 2026-12-23 · Roll and cloud lose, hide and double pictures: part 1 fixed in V1.9.5, part 2 open (Claude)
- **Symptom (owner):** the Roll is empty after signing in on the beta; cloud pictures show up or not, "quite random".
- **Cause:** nine bugs, table in `docs/ROLL-CLOUD-FIX.md` §2. Main one: the upload is not remembered on the phone, so each restart uploads the Roll again. The empty Roll on a new address is by design today (signing in brings settings only).
- **Fix (part 1, V1.9.5, live since 2026-12-23):** bugs 1, 2, 3, 6, 8, 9 of the table; also: offline phone cut the Roll to 10, importing one's own Roll file dropped half of it. `src/library/sync.js`, `tests/t32.js` (fake cloud, not the real server).
- **Open (part 2):** bugs 4, 5, 7 (complete list, broken tiles in ⤢ All, memory message).

## 2026-12-23 · V1.9.3: no paper question on the Rongta (Claude)
- **Symptom (owner):** the R22A did not ask for its paper on connecting, the Phomemo does.
- **Cause:** `attachDevice` asked for `m110`, `dq` and Niimbot only. Behind it: roll printers ignored a chosen label size, and the size was shared by all printers.
- **Fix:** `src/app/paper.js`. Test: `t29` (18 kinds of printer).
- **Found by the test:** "Custom…" hid its fields when they held a size from the list.
- **Found by the reviewer, fixed before release:** connecting could bring back an older label size than the last one chosen; Stop in the first bytes did not stop a compressed picture (Luck A4, Marklife P50 / S2 …) and a broken connection sent it twice (`core.js`: a picture never starts after Stop and is never repeated); LetraTag ignored Stop; Classic Bluetooth gives no name, so it now asks that the printer is not an M02 / M02X.
- **CI:** `transcript/record` ran into its 5 minute limit once (slow machine, 22 files): limit now 10 minutes.

## 2026-12-23 · V1.9.2: Rongta R22A silent, Nelko P21 read as Phomemo P2 (Claude)
- **R22A (owner log):** connects, but got M02X, TSPL, Luck and PeriPage commands, none of which it speaks. Own driver `src/printers/rongta.js`. Test: `tests/t28.js`. No print yet.
- **Nelko P21 / P22:** the name rule "P2" (Phomemo P2) also matched them. `src/printers/known.js` names them; nothing is sent. Test: `t28`. Seen in simulation, no such printer here.
- **Found by the test while building:** on the second Bluetooth channel, answers were read as flow control and writes waited for credits that only FF00 gives.

## 2026-12-22 · PeriPage driver rewrite + Stop then Print (Claude)
- **PeriPage:** the old port (never printed) ignored the printer's flow control (FF03), so long pictures could lose their end; Stop left a half-sent picture, which can freeze the printer; A6+ units whose name has no "+" got the A6 width; `PERIPAGE_…` names were missing from the picker. New driver `src/app/peripage.js`. Test: `tests/t25.js` (strict fake printer). Owner print OK 2026-12-22 (`PeriPage_59E2_BLE`, Bluefy, no log).
- **Every printer: Stop, then Print quickly:** the end of the stopped job closed the new job's session, so the new print was cancelled. Fix in `doPrint`: a job only closes its own session. Test: `t25` "Stop closes the job".

## 2026-12-22 · Printer missing from the list in Bluefy (Claude)
- **Symptom (owner):** `PeriPage_59E2_BLE` only showed with ALL on, although the name filter "PeriPage" was sent.
- **Likely cause (not proven):** Bluefy compares only advertised service ids. PeriPage advertises `FEE7`, which was not in our list. Web reports agree that name filters leave the Bluefy list empty.
- **Fix:** `src/app/picker.js`: `FEE7` and `FF00` everywhere, serial-type ids on iPhone, all driver model names and TiMini names, and on iPhone a second Connect within a minute shows every device. Test: `tests/t26.js`. **Needs a check in Bluefy.**

## V1.8.4 (owner list 2026-12-14; fixes checked in headless Chrome + jsdom only, nothing printed)
- **Reset (and start-up) switched Funny Mirror and Optical back on.**
  - Cause: Reset fires `input` on every slider so the labels show the defaults. The Funny Mirror slider handler calls `fmApply()` 120 ms later (mirror ON), and the Optical panel's capture handler sets `activeZineSubTab = 'p3Optic'` (Optical ON). Reset never cleared `preFx` or `activeZineSubTab`.
  - Fix: `allModsOff()`, called by Reset (twice, also after the delayed re-renders), by sign-in and cloud settings, and at start-up. A `window.fotQuiet` window makes the apply functions (mirror, beta `send`, Mask & Fawn, Short story) ignore re-fired sliders.
- **Minimal and compact view: opening a mod moved every other mod.** Cause: a V1.8.3 rule (`#tabGrid > .tab-card.open > .tab-toggle{grid-column:1/-1}`) made the open tile take a whole row. Fix: the tile stays in its cell and grows down into its settings like a folder tab (same colour, no line between). Checked: no tile changes place in its row.
- **Mods that could not come back on after OFF.**
  - Pixel Art switched on only the first time it was opened.
  - Mask & Fawn: the sliders did nothing after OFF.
  - Fix: opening turns Pixel Art on every time. Mask & Fawn re-applies when it is reopened or when a control changes.
  - New check `tests/e2e_mods.py`: 23/23 mods pass.
- **Ticking a font scrolled the page to the bottom (Chrome).** Cause: rebuilding the Sticker font list (`lblFont`) made Chrome scroll. The hidden checkbox also had no positioned parent. Fix: `keepScroll()` around the font list rebuilds, and `.cute-sw{position:relative}`.
- **☁ My cloud ← Back did nothing.** Cause: duplicate ID `btnCloudBack`; the sign-in card's button got the handler. Fix: `btnCloudPageBack`.
- **Guided tour "failed in Chrome".** The First print card's "Show me around" started an old tour whose bubble had no position on screen. Fix: one tour (`tourStart`), started after the first SNAP, from the profile, ?, Search and First print.
- **Museum vertical: every picture turned from horizontal to vertical during its transition.** Cause: an old per-picture `rotate(±90deg)` rule animated with each fade, on top of the whole-stage rotation. Fix: only the stage turns, once.
- **Ideas: text cut and boxes too narrow.** Cause: the Ideas list kept the Art feed's "tiny" 5-column class. Fix: its own grid (cards ≥ 260 px, text wraps), and filters on top.
- **Reviewer pass (fresh agent, data formats) — fixed before push:**
  - Session: the change check missed a new photo of the same size; it now tracks the picture and the whole form. Another profile's session is never offered, and sign-out / delete clear it. Only Look / Frame / Strip reopen on restore.
  - Videos: a full storage quota now falls back to share / download (the IndexedDB abort was not handled).
  - Skin import: whitelist only (hex colours, known options, clamped numbers, data: images). Before, a value could load a remote image.
  - Account deletion: if the posts query fails, nothing is deleted (it used to fail open). Orphan posts get no profile / block target.
  - SQL: the foreign key is now found by column, plus a check for an old storage-owner key.
  - Short story waits for the head instead of skipping a picture.
- **Custom kits "did not save and erased everything".** Causes: the edit bar was at the bottom, out of view; a new kit started empty; tapping a kit applied it at once and hid every other mod. Fix: kits are on top, saved at every tap, and a new kit starts from the installed mods. Applying a kit asks first.

## V1.8.3 (owner list 2026-12-13; fixes simulation / headless-Chrome tested only)
- **Arrow sticker on every start-up.** Cause: the Tabler library thumbnails call `updateZineLivePreview()` when they load, and that replaced the stage with a sticker. Fix: it runs only while Sticker or Optical is open, or the stage already shows a sticker.
- **Mods / filters back after signing in.** Cause: the account stored every form field, mod controls included. Fix: `acctForm` keeps fields outside mod cards, plus Look.
- **Mod Store could not hide mods.** Cause: `.tab-card{display:contents}` beats the `[hidden]` default. Fix: `.tab-card[hidden]{display:none!important}`.
- **Photobooth/Video card would not open.** Cause: duplicate ID `tabBoothCard` (Photomaton). Fix: `tabVideoCard`.
- **Labels: odd contrast, dark, never on the paper.** Causes:
  - Dots were re-sampled after dithering.
  - The media type stayed "continuous" with a label size.
  - The lightener thinned dots after dithering.
  - Fix: see CHANGELOG. Unverified on paper.
- **M110 Optical > 15 cm.** Cause: blocks of 1365 rows (64 KB). The M110 refused 1360 rows with `1a 0b b8`. Fix: ≤ 1200 rows per block.
- **Paper & labels switch did nothing.** Fix: `modOff('tabPaperCard')` asks first, then resets to the roll.
- **People bingo dropped your prompts.** Fix: your prompts come first.
- **Reviewer pass (fresh agent, 2026-12-13), all fixed:**
  - **Passwords could be stored with settings.** `collectForm` read every input, so a typed password could reach the synced settings and Roll items. Password fields and the sign-in boxes are now never collected. Clean-up SQL: `docs/supabase/v183_scrub_passwords.sql`.
  - **Mask & Fawn rebuilt its base on every stroke**, losing the earlier strokes and the AI mask.
  - **Mask & Fawn made too many canvases** for an iPhone. Scratch canvases are now reused.
  - **Stale sign-in step after creating an account.**
  - **Shader Lab pictures were dithered twice on labels.**
  - **Global font and poster settings were dropped from the account.**
  - **Mask & Fawn timer could turn it back on after Off.**
  - **t21 expectations** updated for the 1200-row blocks and gap media.
- Regression coverage: t14 (tab order: Video, DIY mods), t21 (label path), t22/t21 version; Playwright checks for tour, sign-in, Mask & Fawn, Mod Store hide.

## V1.8.2 (owner list 2026-12-12; fixes simulation / headless-Chrome tested only)
- **BETA generator cards would not open.** Cause: tab listeners were bound once at start-up, before `defineGen` added its cards. Fix: `wireTabToggle()` / `decorateTabToggle()` called for each new card. Checked in Chrome (Journal, Shader open).
- **M110 Intensity did nothing.** Cause: density byte = round(intensity/82) clamped to ≥1, so every lower value sent the same byte. Fix: software dot thinning `darkComp()` per driver (`fotitasLighter`). Unverified on paper.
- **Font buttons (import, test page) and the Useful/Banner wiring after Paper were dead since stage A.** Cause: `wire()` threw on the removed `ppPreset` element and stopped. Fix: null-safe. Found by `t18` ("no errors in log").
- **Banner picture stayed after closing; Doodle lost the image on page-size change; grid snap ignored the grid; Optical zoom cropped; Ideas landed at the bottom of the mod.** Fixed (see CHANGELOG).
- **Reviewer pass (fresh agent, 2026-12-12) found and we fixed:** a mod could name `toString` / `constructor` as a step and crash the stage (now own-key checks + every step must return a picture); labels on 96-dot heads (D30/D110) would shrink (label width now capped at the head); labels printed 1 mm longer than the label (now the overshoot is cut at both ends, never longer); the test card was thinned and label-fitted (now printed as is); heavy mods could freeze a phone (1000 px, 12 heavy steps max); `blur` used `ctx.filter` (missing on iPhone) → hand box blur; `mix` stretched after rotate/crop; a community mod could replace yours with the same id (renamed now); re-sharing a mod failed (upsert + update policy; server checks the listing matches the file; no votes on hidden mods).
- Regression coverage: t14 (tab order + My mods), t19 (27 tabs), t21 (label 384 × H+bleed, M110 rows), t22/t21 version, t23 (FR/ES). Photobooth / video / search / mods checked with Playwright scripts (not in the suite).

## V1.7.9 (owner tests of V1.7.8; fixes simulation-tested only)
| Item | Change | Notes |
|---|---|---|
| Log did not say which build made it (cached page) | First log line = build | |
| M110 roll: 1 cm "stickers" with gaps | One GS v 0 per page in all modes | Banding was the cause |
| M110 long images feed white | Pages of ≤ 1100 rows | Limit from owner logs (1107 ok, 1372 not); `1a 0b b8` meaning unknown |
| M110 too dark | speed 3, density 2 | |
| B1 white side borders | Preview crops to the label | Paper result not re-tested |
| Cooling pauses on long prints | Owner defaults + red note | DECISIONS 2026-12-09 |

## V1.7.8 (owner tests of V1.7.7; fixes simulation-tested only)
| Item | Change | Notes |
|---|---|---|
| B1 printed across two stickers (owner) | Label lock: printer-reported size (Niimbot 0x59) or Advanced "Fit every print to one label" | B1 may not report the size: then pick it by hand |
| B1 on generic 58 mm paper: nothing (owner) | Not fixable: printer refuses non-Niimbot rolls (error 0x14). Clear messages | |
| M110 ~10 cm blank, long strips endless white (owner, 58 mm roll) | Paper Auto = continuous unless a label size is set; banded on rolls; speed 5 | Cause: gap mode on continuous paper |
| M02X long prints pause ("Cooling") (owner) | Log names the FOTITAS heat guard; default unchanged | Question to owner about using the printer's own heat flag instead |

## V1.7.7 printers (simulation only, nothing printed)
| Item | Change | Notes |
|---|---|---|
| M110 prints a bit, long gap, a bit (owner, V1.7.6) | One GS v 0 for the whole label instead of 96-row bands; Label paper choice | Cause from code + upstream comparison, not from a log. `t21` checks one block |
| Niimbot B1 connects, prints nothing (owner, V1.7.6) | NiimBlueLib port: model id + protocol version → 7-byte print start, 6-byte page size, whole packets, pixel counts, status poll | `t21` replays real B1 / B21 Pro / D110 captures |
| FF00 / Niimbot service guessed as M02X | Model table first; unknown names still M02X (owner safety) with a "guess" log; known printers without a driver block Print | |
| `nbWidth()` B18 bug | Obsolete: Niimbot width now comes from the model table / printer id | |
| Protocol lab could send `1F 11` > `14` | Refused once with a warning | |

## 2026-12-09 printer catalogue comparison (found by code reading, NOT fixed, no hardware)
| Item | Change | Notes |
|---|---|---|
| Any FF00 or `E7810A71…` printer is auto-detected as M02X (score 1) when its name is unknown | None yet | Affects Marklife, Phomemo D/Q/P12/M04/M-series, PeriPage A6+, unnamed Niimbot. Proposal M-A in `PRINTER-CATALOGUE-COMPARISON.md` §7 |
| `nbWidth()`: `/^(B1\|…)/` is tested before `/^B18/`, so B18 gets 384 px; the 192 branch never runs | None yet | OpenTLP lists B18 at 96 dots; widths need a real log anyway |
| `m110` driver sends `1B 4E 04 nn`, reported to jam an M02X | None (only reached if the user picks M110 for an M02X) | sgrankin PROTOCOL.md |
| Printer protocol lab can send `1F 11 nn` above `0x14`, reported to brick an M02X | None yet | Add a warning (M-B) |

## V1.7.5 (simulation + headless Chromium only)
| Item | Change | Notes |
|---|---|---|
| Funny Mirror not live, photos looked oddly B/W (owner) | Mirror is a colour pre-filter (preFx) before the look, live in the camera preview | Was a 1-bit betaFx thresholded at 128 |
| Profile could not scroll, page behind moved (owner) | Overlay scrolls, body locked while open | |
| Pixel Art live: flip / stop / take / options (owner) | Flip keeps live, Stop ends it, 📸 Take it, options apply while sliding | Flip used to stop live (stream gap) |
| Sticker on photo placed oddly (owner) | Sticker turns around its centre and always stays on the photo | |
| Haiku framed photo printed a date / "…" with empty fields (owner) | Nothing printed when the fields are empty | |
| QR tab made a decorative, unscannable QR / barcode | Real QR and Code 128 | Decoded with zxing-cpp |
| Reset text did not fit its box (owner) | Pop-up | |

## V1.4.1 (simulation-tested only)
| Item | Change | Notes |
|---|---|---|
| Too many / too big photos could crash the app (owner, preventive) | Memory limit switch Safe 200 MB / Balanced 400 MB / Off in Advanced & Debug; new photos shrunk or refused when full | Estimate = pixels × 4; `t16`. Needs a Bluefy check with a full Roll + HD Mural |

## V1.3.4 (simulation-tested only)
| Item | Change | Notes |
|---|---|---|
| Poster gap printed white bands (owner) | Gap blanked 32 columns at each joint. Now the poster is laid out N×384 + (N−1)×32 dots wide and each strip takes its own 384 columns, skipping the 32 under the joint | `t15` checks strip 2 has ink in its first 32 columns |
| Temperature number looked random (owner) | Rebuilt: °C with source (printer vs `≈` estimate) and colour | MXW01 byte meaning still unverified |
| Strip picker hard to reach | Numbers moved next to the title; tap on the preview selects | |

## V1.3.3 (simulation-tested only)
| Item | Change | Notes |
|---|---|---|
| Picking an MXW01 didn't auto-select it (owner, Bluefy, V1.3.2) | `gatt` map was keyed by the raw UUID string; iOS can report 16-bit UUIDs short/upper-case, so `getC('ae30','ae03')` missed. Keys now go through `fullU()`; fallback to `catChars`/`m02xChar` and the name | Probable cause, not confirmed by a log |
| Heat chip looked random | Showed an unverified MXW01 status byte as °C next to our estimate; Endless counted heat twice on non-M02X; Optical on M02X counted none | Chip = estimate only; byte in tooltip; heat counted once per path |
| Off look dropped frame/caption/contrast | `drawOff()` skipped them | `offAdjust()` + colour branch of `composeWithFrame()` |
| Many Mural photos made iPhone buggy | Frames kept up to 4096 px / 48 MP | SD mode (1280 px / 20 MP) default |

## V1.3.2 (simulation-tested only)
| Item | Change | Notes |
|---|---|---|
| Picker showed every device in Bluefy | `connect()` forced `acceptAllDevices` whenever the UA said Bluefy, so the name filter never ran on the phone. Now filtered unless ALL is ticked | Unknown whether Bluefy handles 50+ filters; check on the phone |
| Model change disconnected | The `printerModel` change handler called `disconnect()`. Now it re-binds the driver and keeps the link | |
| Status / Probe buttons enabled for any `AE30` printer | They send MXW01 `22 21` packets; now only enabled when the model is MXW01 | |

## V1.2.1 (simulation-tested only)
| Item | Change | Notes |
|---|---|---|
| Fresco tab layout bug | My V1.2 HTML edit left an extra `</div>`; the Overlap/Exposure sliders fell outside `#tabPanoBody` (seen in the user's screenshot). Removed it | Test: `tabPanoBody.contains(panoOverlap)` |
| Tab dot | `.tab-dot` = 14 px round, `opacity:0` when off, green glow when `.on` | Toggle look removed (looked clickable) |
| Endless reverse | `weirdReverse` select (yes default); in `FORM_SKIP` | |
| Off look | `LOOKS.off`, Shader option `off`, `drawOff()` + `drawRegionColor()`; `last.color` holds the colour canvas; `renderBitmapToView` draws it (smooth, not pixelated); `exportCurrentImage` saves `last.color`; `ditherGrayToMono` maps `off` to `fs` for any other caller | Vertical fresco drawn upright (rot 3 → 0 temporarily). Roll restores via form (`mode=off`) + source |
| Fresco cool-off | `panoRestEvery` (cm) + `panoRest` (s); `frescoPace().rows`; bands shrink to the interval | M02X only. Cat/MXW01 still no rests (unverified) |

## V1.2 (simulation-tested only, not yet on the phone)
| Item | Change | Notes |
|---|---|---|
| Live view on computer cropped | `#vidWrap` was `aspect-ratio:4/3` + `object-fit:cover`. Desktop now sets the aspect ratio from `videoWidth/videoHeight` and `object-fit:contain`; `html.desktop` raises max-height to 64vh | `DESKTOP` = fine pointer, no coarse pointer, not iPhone/iPad/Android |
| Live view inverted on computer | Webcam reports no `facingMode`, so `facing` stayed `environment` (no mirror). Desktop with no facingMode now sets `facing='user'` | Capture and scans mirror with the preview (existing `facing==='user'` logic) |
| Polaroid | Thick black outline (6 px) + thin photo outline in `composeWithFrame` | Postage Stamp frame removed (option, pads, drawing). Old roll items with `frame=stamp` fall back to no frame |
| Endless Weird | Rewritten: `endlessAppend` (1024-row segment canvases), `grabWeirdSlice(...up)` reverses rows in the slice on the up pass, tail canvas scrolls on screen, sender merges queued slices (≤12 rows per push), gate = queued rows ≥ max(2·step, 12) | Step 1 added; per-RAF cap 8 → 24 slices. Stored image cap 24000 rows. Roll export no longer shrinks long thin images (`encodeEl` area rule) |
| Tab indicator | `.tab-dot` is a 34×18 toggle switch; `.on` = green with glow | Per-tab colours no longer used (`--dotc` ignored) |
| Fresco | `panoMaxCm` removed; `FR_MAXROWS = 40000` silent cap; added `panoLineMs` (per-row pacing, M02X bands and cat data loop) and `panoRest` (rest every 800 rows, M02X only) | Both ids in `FORM_SKIP` (printer settings, not roll content). Cat/MXW01 rest breaks not implemented (pausing mid-job unverified) |
| Tests | 38 checks incl. endless length grows with time (1.5 s → ~950 rows, 3 s → ~1900 rows at 640 lines/s), polaroid outline row black, rest breaks counted (3200 rows → 3 rests) | Simulation only |

## V1.1.1 (user-tested: "it works")
- Top bar logo removed (user: "horrible as is"). Empty-stage artwork added: `#emptyArt` / `#emptyImg`, toggled by `updEmptyArt()` (300 ms poll: `!src && !last && vidWrap.hidden && slitCv.hidden && !slitActive`).
- Tests updated (`tests/t4.js`): logo absent, art shown at start, hidden with an image, back when cleared. 33 checks pass (simulation).

## V1.1 changes (all simulation-tested, none hardware-tested)
| Area | Change | Notes |
|---|---|---|
| Top bar | Removed the "zinester print lab" text bar; added the FOTITAS logo; model-only select; Bluetooth-icon-only connect; ALL chip; single Stop | `btnDisc` and its JS refs removed; `connLabel` removed |
| Capture | Scan and Booth side by side; Live orange | Scan option rows added |
| Scan | New random mode (`scanDir='r'`): shuffled cell grid, single cells plus ~35% clusters of 2–4, fills any unfilled cells at the end | Tested at 1 s |
| Banner | Button, handler and all `btnBanner` refs removed | `sidewaysBanner` kept internally for Fresco |
| Weird Scanner | Rewritten: up/down oscillation, gradual build, print on/off, line delay, scan speed, one Start/Stop toggle | Live-print pacing **unverified on hardware** |
| Fresco | Removed max-frame and Stitch button; added paper limit and memory budget; auto restitch on add / remove / reorder; view-only zoom | |
| Roll | Full snapshots; Export / Import `.fotitas`; per-item delete | |
| Tabs | Right-side text removed except Look ("Custom"); status dots on the rest | Hidden legacy spans kept so old JS writes don't throw |
| Styling | 5 themes, persisted | Only the Zine and Game Boy attributes were checked in tests; look at the others on the phone |

## Bugs found and fixed
| # | Bug | Cause | Fix | Version |
|---|---|---|---|---|
| 1 | After clearing a vertical Fresco, the next image stayed rotated | Clear handler left `rot=3` | Clear handler now sets `rot = 0` | V1 |
| 2 | Weird Scanner printed unevenly, stalled, "buggy" vs build 21 | Slices were sent without pacing; no backlog control | Sender paces each slice to `h * weirdLineMs`; the scanner only advances when the queue is below 2; heat-safe wait added | V1.1 (hardware check pending) |
| 3 | Fresco X/Y and zoom altered the print | `cropRect()` cropped the source | Full rect when `src.pano`; zoom only crops the displayed preview | V1.1 |
| 4 | Roll "Load" lost settings and modules | Old roll stored only the 1-bit bitmap | Snapshot of form, globals, source or frames, module images | V1.1 |
| 5 | Tab headers showed stale text (e.g. "live view") | Per-tab text badges | Replaced with `.tab-dot` driven by `src.mod` and state | V1.1 |
| 6 | (Test harness only) `scrollIntoView is not a function` in jsdom | jsdom lacks it | Stubbed in `t4.js`. Not an app bug | n/a |
| 7 | (Test only) the paper-limit test did not trigger | 50 cm was above the 35 cm stitch | Test now uses a 20 cm limit; refusal verified (6 → 6 frames) | n/a |

## Test results (V1.1 suite `t4.js`, all pass)
Top bar and order · capture order · no `btnBanner` · scan modes `v h r` · random and vertical scan end with `src.mod='scan'` · weird scanner prints (writes counted), stops and keeps the image · print-off writes 0 · fresco add 6 frames, reorder, paper limit refusal · view zoom leaves `last` unchanged · roll save / load for fresco and photo · export → import round trip restores fresco and photo · themes switch · M02X dry-run print adds heat.

## V1.3.1 (simulation-tested only)
- Hearts/Stars photo strip: caption and date overlapped; date moved down, bottom margin 84 px.
- Time smear judged weak (rows by time on a mostly static scene, one fixed output, re-record to try anything). Rebuilt around a stored clip with 6 effects.
- ASCII needed a button and ignored zoom: now a live render hook.
- Haiku generator replaced by the 50 classic haiku.

## V1.3 BETA fixes (found in testing)
- QR: column zig-zag skipped the wrong column after the timing pattern (left holes in the matrix). Fixed (`col === 6 → 5`).
- QR: alignment patterns on the timing row/column (v7+) were skipped because timing cells counted as taken. Now only finder corners are skipped.

## Open observations (not yet bugs)
- Endless Weird up-pass "reverse" is read as: rows inside each slice are flipped on the up pass (with step 1 the up pass is the scene mirrored vertically). If you meant something else (e.g. the whole up-pass strip reversed), tell me.
- Fresco rest/line-delay timing is unverified on hardware.
- Imported fresco rebuilt to 384×2458 vs 384×2432 for the in-memory one. Likely caption or stamp rows or the re-encoded frames; check on the phone, and compare exact heights in the next test pass.
- Roll is memory-only (lost on page reload unless exported).
- The `.fotitas` file can get large (~280 KB for 2 items in test; real photos will be several MB each). Watch iPhone memory with 30 items.
- In the weird-scanner dry run, `info` shows "printing" correctly, but real pacing depends on the printer's ~40 rows/s (estimated from earlier logs, **not measured**).

## Decisions
- Keep GB01 (`0x51 0x78`) as a fallback until the MXW01 name and characteristics are confirmed in the debug log.
- Fresco memory budget 48 MP total, 4096 px long side; paper length = `long/short × 384 / 80` cm.
- Banner removed from the UI only; the internal sideways flag stays because the vertical Fresco needs it.
- Themes use CSS variables only; the default Zine look has no `data-theme` attribute.

## Next things to verify on the phone (priority order)
1. Connect M02X, print a normal photo (regression check).
2. Weird Scanner live print: continuity and pacing; tune `weirdLineMs`.
3. Fresco 3+ frames: limit, zoom, print.
4. Roll Load exactness, then Export, reload, Import.
5. MXW01 connect: paste the debug log (device name, services, characteristics).

## BETA lab: to verify on the phone
1. Strip booth, Time smear, Time-lapse: camera start, countdown, Stop.
2. Doodle: finger drawing, undo, page scroll not hijacked.
3. Add photos (file picker) in Sticker, Collage, Morph B.
4. Scan a printed QR with a phone camera.
5. Double-tap a slider (resets), double-click a dropdown on a computer.
6. Photomaton tab: Scan, Booth, Strip ×3, Strip ×4, Strip from library.
7. ASCII live while pinching/zooming with the zoom slider.
8. Time smear: record 5 s, try the 6 effects without recording again.

## 2026-12-03 · V1.6.0
- **Mural zoom cropped a one-photo mural.** Cause: a single frame is a plain source (`mod: 'fresco'`, no `pano` flag), so `cropRect()` cropped. Fix: `viewOnlyZoom()` also covers `mod === 'fresco'` and the 3D card. Test: `t18` "single-frame Mural: zoom only looks closer".
- **Top ? "not working" (owner).** It only switched the tab ? on/off, with no visible feedback. Now it opens "How FOTITAS works" (+ Reset); the switch moved to the Profile card.
- **Collage "Find edges" too aggressive (owner: only the lowest setting barely usable).** Cause: the flood went from pixel to pixel with a step tolerance of ~0.7 × the slider value, so it crept through soft edges into the subject. Fix: new finder (blur, Sobel edge stop, tighter step, morphology). Test: `t18` finds 25 % ± 1 on a synthetic subject at 0, 30, 60 and 100. Real photos not tried yet.
- **CI syntax check always failed** (greedy regex across two `<script>` blocks). Fixed in `.github/workflows/check.yml`.
- **`tests/e2e_v140.py` stops at the Community step** (Page.fill timeout), also on the V1.5.2 build before these changes: Community now talks to the real server since V1.5.0. Help part updated for V1.6.0; Community part still to rewrite.
- Not yet checked on the phone: live filter speed/heat in Bluefy, HD export memory on iPhone (24 MP cap), Collage hand fixes with a finger (page must not scroll), MPO import from i3DSteroid, Canvas sliders feel.


## V1.7.1 BETA — Zine Maker editor refinement (2026-12-03)
| Owner observation / request | Change | Verification / remaining |
|---|---|---|
| Title redundantly said “8 pages”; explanation was missing | Header now reads “Zine Maker” with an adjacent question-mark help control and expandable explanation | DOM regression check added; touch check pending |
| Image editor felt separate from the page | A single composition canvas is the page editor; layer selection and manipulation happen on that page | Browser/device interaction check pending |
| Zoom behaved strangely | Zoom scales the preview wrapper, not the canvas width; drag deltas use transformed preview bounds | Regression check added; Bluefy touch validation pending |
| Pictures could not be moved like text | Image and text layers are selectable and draggable on the same canvas | Regression check added; pointer/touch validation pending |
| Eight page previews needed a cleaner layout | Four columns × two rows; square corners and no rounded image frames | DOM/CSS regression check added |
| One page needed richer composition and per-image editing | Up to four image layers and eight text layers per page; independent brightness, contrast, saturation, grayscale, scale and rotation per image; edited single-image PNG export | Regression check added; export visual comparison pending |
| Font treatments requested | Dynamo and Stenographer now render white text on a black backing | Rendering check pending |
| Exports must match the edited page | Page, sheet, PDF, reader, Community and printer-page outputs use the same page renderer with image filters applied | Export consistency and physical print checks pending |

- Follow-up: added invert and sepia to the per-image filter set; both are rendered into page exports and the standalone edited-image PNG. The filter controls are disabled unless an image layer is selected.


## 2026-12-05 · V1.7.1 BETA follow-up
| Owner observation | Diagnosis | Change | Verification / remaining |
|---|---|---|---|
| Module tabs stacked vertically despite compact navigation being available | Compact mode was opt-in and defaulted off for users without a saved preference | Compact two-column mode now defaults on; explicit saved `0` still disables it; an expanded module spans the full row | Static regression assertion added; check layout at desktop and narrow phone widths |
| Zine Maker `?` looked and behaved differently and did not hide with other help controls | It was a bespoke button that toggled an inline hint, outside the shared `HELP` / `.qhelp` system | Added Zine Maker to shared contextual help and removed its custom toggle / hint | Static regression assertion added; confirm tap and Profile “Show the ? help” preference on iPhone |
| FOTITAS decorative letters rendered differently on Chrome and phone | SVG letterforms depended on platform-specific fonts (Impact, Marker Felt, American Typewriter, Georgia) | Standardised SVG letters on Arial / Helvetica system fonts | Static source assertion added; visual confirmation on Bluefy/iPhone still required |

## 2026-12-05 · V1.7.2 BETA (Claude, feature branch) — corrections to the V1.7.1 follow-up
| Owner observation | Real diagnosis | Change | Verification / remaining |
|---|---|---|---|
| Tabs still one per row (owner screenshot, after V1.7.1) | V1.7.1 used `display:inline-block; width:calc(50% - 5px); margin-right:5px` on `.tab-card`. Two cards + margins + the inline whitespace gap are wider than the body content box (body has 12 px side padding), so every card wrapped. It also shrank `.sub-tab` cards (Photomaton) | Module tabs wrapped in `#tabGrid`; compact mode = CSS grid, 2 columns, `.open` spans both; rules scoped to `#tabGrid>.tab-card` | Headless Chrome 390 px + 1100 px: 6 rows of 2. `t19` |
| FOTITAS letters "messed up on the phone" | Not the fonts. `.lgP>g` had both the tilt (SVG `transform` attribute, `rotate(a cx cy)`) and the pop-in CSS animation with `transform-box:fill-box; transform-origin:center`. WebKit applies the attribute rotation around the fill-box centre → cards scatter; the same happens on any browser with Reduce Motion (animation off). Chrome's `fill-mode:both` end state `transform:none` dropped the tilt instead | Inner `<g class="lgIn">` carries the animation; the outer `<g>` keeps the tilt. Original typefaces restored (V1.7.1 Arial change reverted) | Headless Chrome with and without reduced motion: identical, tilted, in place. Needs an iPhone look |
| Tagline overlapped its ribbon | 15 chars at 3 px letter-spacing ≈ 130 px on a 74 px ribbon; American Typewriter on iOS is wider still | Ribbon 118 px; `textLength` + `lengthAdjust="spacingAndGlyphs"` on both tagline texts | Visual check in Chrome with a forced wide font |
| (found) New Zine Maker missing from Mod Store; old module also named Zine Maker in Mod Store + help | `MODS` / `HELP` not updated in V1.7.0 | Added `tabBookletCard` to `MODS`; old one named Zine Studio in `MODS` and `HELP` | `t19` |
| Zine Maker `?` | V1.7.1 fix (shared `.qhelp`) was correct | none | Chrome: same size/opacity on all 12 tabs, opens the Zine Maker card without toggling the tab, hidden when Profile help is off |

## 2026-12-06 · V1.7.3 BETA batch 1 (Claude)
| Owner report | Diagnosis | Fix | Check |
|---|---|---|---|
| HD export blank white / nothing / not bigger | `renderHD` called `ditherGrayToMono(..., dotScale = HW/384)`, e.g. 7.81: the block average read `g[fractional]` = undefined → NaN → all 0. Off look and live effects silently fell back to printer size | dotScale rounded; HD dithers at full resolution (dotScale 1) per owner; Off = full-size colour crop; clear log message for live effects | Headless Chrome, 3000×2000 photo: fs 16 % ink, atk 9 %, halftone 16 %, Off colour 3000×2000 |
| Computer export gives two pictures + "copy" | `navigator.share` with files also exists on desktop Chrome (share sheet) | Share only when `(pointer:coarse)`; computers download | Desktop: 1 download |
| Old text + frame back on every start | `acctSettings()` saved the whole form (caption, frame) and login re-applied it | `PER_PICTURE` fields stripped on save and on load (`acctForm`) | `acctSettings().form` has no caption / frame |
| Stop didn't stop Live | `masterStop` ignored the camera | calls `stopCam()` when the live view is up | Fake camera: stream off |

## 2026-12-08 · V1.7.3 fresh review before merge (Claude)
- Kid mode did not unlock with the FOTITAS account password (owner report). Fix: `soUnlock` also signs in with the account password. Not yet tried on the phone.
- Review: idle auto-disconnect could cut Kid mode / Selfomaton / Zine page prints (only the Print button refreshed the timer). Fix: every `doPrint`, scan session and running booth refreshes it.
- Review: closing a maker mod could bring back an older photo (`_prevSrc` never cleared). Fix: cleared on close; a mod opened over another mod's result inherits that mod's photo.
- Review (SQL, not applied yet): `posts` needed `grant update (in_gallery)` for "To my gallery"; banned names now also refused by the database; poll votes limited to the poll's answers.
- Review: undo/redo no longer touches Selfomaton, Kid mode or Mod Store settings; Pixel Art live stops the camera when the mod closes and cannot start twice.
- Open from the review: 3D ↻ turns both eye pictures (meant for photos taken sideways); deleting a post and posting again gets around the daily limit; votes on hidden suggestions are still counted.
- 2026-12-08 review of the BETA mods: Fresh start brought the Face Blend picture back (`fbT` slider fired a re-blend). Fix: reset clears faces A/B and keeps `fbT` quiet; undo no longer touches the Face Blend slider; a Face Blend Roll item no longer downloads the face model while the mod is off. Open: a device profile saved before this release turns the BETA mods on when restored (its old "off" list has no BETA entries).
- 2026-12-08 evening review: choosing ★ (custom printer profile) crashed the model-change handler and auto-detect replaced it after connecting: fixed (handler accepts 'custom', auto-detect skips it). ASCII cell 5 made a 385-dot picture that no driver could print: fixed (always 384). Zine Maker on phones squeezed Print to 13 px: fixed (Export / Library hide while the Zine Maker is open on phones, Print keeps ≥ 96 px). Kid unlock now only accepts the host account signed in on the device (a different typed account no longer replaces the session). Hex templates accept "0x1B 0x40".
- **2026-12-10 V1.8.0.** Museum: only the first picture animated (the single `<img>` kept its end state, so later changes had nothing to transition from) → two layers, each new picture commits its start state before moving. Ideas: "Take me there" guessed the mod from the steps text (Kids gathering → Zine Maker) → explicit mod per idea. Challenges list hidden when the reminder switch was off → the switch is the reminder only. Cloud tag reader refused `_` in tag names (found by t22). M110 > 64 KB block refused (`1a 0b b8`) → page split. M02X "complete" logged at end of sending → note waits for `1A 0F 0C`.
- **2026-12-11 V1.8.1.** "Take me there" no-op in Chrome: `.tab-card` is `display: contents`, `scrollIntoView` on it does nothing → scroll to `.tab-toggle`. YOU disappearing: `youRender` cleared `#youPanel` while `#pubBox` was inside it → box destroyed, `pubLoad` threw → move the box out before clearing. Sticker Sheet off → empty stage: `lastPlainSrc` was null when the photo came through Mirror/Live → `modBase` remembers the picture shown before each mod. Doodle side slider cropped/re-rendered under the overlay → view-only scale while doodling. Self-inflicted during the session: an Optical edit duplicated ~2,000 lines (slice indices in the wrong order); caught by the browser load check (`LOOK_NAMES already declared`), removed, verified by diff. Cloud tag parser refused `_`.
- **2026-12-15 V1.9.0 (owner list).**
  - Mod Store add / remove "does not work": the change was only in localStorage; the account settings (saved at sign-in) put the old list back at the next start. Fix: every change (and every mod store change) saves the account settings.
  - Daily challenge switch came back ON: the account copy of the profile form re-applied it. Fix: the switch is no longer in the form; its value travels as `chal` in the settings.
  - Search opened a mod at its bottom: smooth scrolling (html `scroll-behavior:smooth`) was cancelled by the mod's own scroll. Fix: instant scroll, repeated until 3.8 s unless you touch the screen.
  - Login said "signed in" with an expired cloud session (remembered local profile `cloud:<id>`). Fix: after 9 s without the cloud → ⚠ "Not connected", Roll cap 10, Sign in again.
  - Live photo taller / different from the preview: the preview is `object-fit: cover` (cut), the photo was the whole frame; the live filter skipped the look extras. Fix: the photo is cut like the preview; live uses the same extras.
  - Frame + label = harsher dots: the framed picture was nearest-sampled down to the label. Fix: box filter + dither when shrinking.
  - Pixel Art B&W / colour reset the crop: the photo was re-grabbed with the crop of the moment. Fix: the crop is remembered when Pixel Art turns on.
  - Video stayed after Fresh start: Reset did not close the player. Fixed.
  - Sticker picture came back after other mods: opening Sticker turns it ON; closing it left it ON. Fix: closed without any change = OFF.
  - Short story from the Roll: only the strip was saved. Fix: the pictures and their texts travel with the Roll item (also in .fotitas files).
  - Reviewer pass (fresh agent, 2026-12-15) on the label / printer code, fixed before push: a family entry 'Mr.in_' out-matched M02 names (removed); automatic left placement for D30-family heads shrank D35/D50 prints (removed, layout stays centred as V1.8.2); alignment test went through zoom / shape / zones (now neutral); heart / cloud / star masks were turned 90° in landscape (fixed); label mode lost the crop zoom (restored on leaving); Bluetooth tap between jobs of a booth / story / scan disconnected instead of stopping (now Stop up to 5 s after a print and while any print flow runs); TSPL on 4-inch heads upscaled the 48 mm layout (now centred at true size).
  - Known and kept (owner asked for it): label zoom 100 % = whole picture. With white around the picture the sharp "dither from the photo" path is skipped, so the dots come from the finished picture (box filter + dither). Fill the label = the sharp path again.
  - Pre-existing, not from V1.9.0: tests/e2e_profile.py times out filling #acctName (same on V1.8.5b).

## 2026-12-18 · Supabase: signed-out reads blocked by is_admin() (Claude)
- **Symptom:** API logs show repeated HTTP 401 on `GET /rest/v1/printer_catalog`.
- **Cause:** policies `pp read approved` (printer_catalog), `suggestions read` and `cmods read` apply to every role and call `is_admin()`, which `anon` may not execute. Reproduced with `set local role anon` (rolled back): all three fail with `42501 permission denied for function is_admin`; `posts` reads fine.
- **Fix:** `docs/supabase/v192_anon_read_fix.sql` splits each into a signed-out policy without `is_admin()` and a signed-in policy with the old rule (same visible rows). **Applied 2026-12-18** (`fotitas_v192_anon_read_fix`, owner OK); signed-out and signed-in selects checked, no error.
- **Test after applying:** the same `set local role anon` selects return counts; Community ideas and mods load while signed out.

