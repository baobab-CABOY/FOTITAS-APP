# FOTITAS: App Reference (V1.1)

Single-file web app (`FOTITAS-V1.1.html`, vanilla JS, inline CSS, no libraries). Runs in Bluefy on iPhone (primary) and Chrome on macOS (debug). Project: Tiniburn.

## 1. Status
- Current build: **V1.2.1** (V1.1 confirmed working on the phone by the user; V1.2 changes simulation-tested only) (`/mnt/user-data/outputs/FOTITAS-V1.1.html`, ~214 KB). V1 kept as `FOTITAS-V1.html`.
- Tested only in jsdom with a fake canvas, a fake printer characteristic and fake cameras. Syntax checked with `node --check`.
- **Never tested on real hardware:** BLE connect and printing, getUserMedia camera, real heat behaviour, Weird Scanner live-print pacing, Web Share and download in Bluefy, large `.fotitas` exports on iPhone memory.
- Hosting: GitHub Pages (HTTPS). The file-input camera fallback always exists.

## 2. Hardware and protocols
| Printer | Service | Characteristics | Framing | Status |
|---|---|---|---|---|
| Phomemo **M02X** (driver `phomemoDriver`) | `ff00` | write `ff02` (writeWithoutResponse), 160 B chunks, ~20 ms sleep | M02X raster | Worked in earlier builds, per the user |
| Cat / **MXW01** (JEPEErbz C9, P/N JP24) | `ae30` | cmds `ae01`, notify `ae02`, bulk `ae03` | `0x22 0x21` + CRC8 | **Unverified**; GB01 `0x51 0x78` kept as fallback |

- Width 384 px (48 bytes per row). Burn = 1 = black. Bit order and command sequence must be verified from the debug log.
- Rows per cm ≈ 80 (`cm = rows / 80`).
- Printer model (`printerModel`): M02X / MXW01 / GB0x ? / M110 ? / Niimbot ? / ESC/POS ? / Cat TiMini ? (`?` = unverified). Auto-set after connect by `detectModel()` (services + name); changing it by hand keeps the connection.
- Connect (`connect()`): `BT.request` with `pickerFilters()` (from `PRINTERS`) unless the ALL chip (`bleAll`) is on, then `acceptAllDevices`. `optionalServices` = `SERVICES`.
- TiMini catalogue (V1.7.7): `vendor/timini/catalog.js` sets `window.TIMINI_CATALOG` {source, models, names, prefixes, ambiguous}; `timiniMatch(name)` → `{key, m}`; `timiniReady(r)` = tiny family, default recipe, 384 px. `tinyJob/tinyHead/tinyRow/tinyTail` build the bytes; `REG.tiny` sends them per heat band. If the file fails to load, everything else works and `tiny` is never picked.
- New drivers live in `REG` (`m110`, `gb0x`, `niimbot`, `escpos`, `tiny`), with `regDry()` dry run (`bleDry`), `regInten()` 70% cap, `regBands()` heat banding. `curDriver()` / `modelReady()` choose and check the driver everywhere (print, stream sink, optical).

## 3. Pipeline
capture → `src` → crop/rotate/mirror → resize to 384 → adjust (brightness, contrast, gamma, threshold, invert) → dither (Dot: Floyd-Steinberg / Atkinson; Normal: threshold) → `last = {mono, w, h}` → driver `printBitmap`.

Key globals and functions:
- `src = {el, w, h, mod?, pano?, layers?, keepView?, opticLong?}`; `mod` ∈ `stereo para dexp zine optic booth weird scan fresco` (drives tab dots and roll labels).
- `rot`, `mirror`, `sidewaysBanner` (internal only now; the Banner button is removed, the Fresco still uses it for sideways review).
- `cropRect()`, `clampCrop()`, `applyZoom()`, `lockY()`, `zoomChanged()`, `fitView` (contain fit).
- `computeGrayForSize`, `srcBoxFor`, `composeFresco(box,k)`, `renderBitmapToView(imgObj, tagNote, disp, ov)` (stores `lastArgs`), `draw()`, `schedule()`.
- Poster: `buildPosterStrips`, `posterGap`, `activeStripIdx`, `selectedStrips`.
- Heat: `heatAdd`, `heatTick`, `heatWait(target, jobId)`, `monoDots`, `heatSafe` checkbox, `heatBudget`.
- Print session: `sessionOpen/sessionClose`, `makeSink`, `streamAbort`, `printerReady`, `m02xWrite`, `masterStop`, `panicStop`.
- Tab dots: `updTabDots()` (called at the end of `renderBitmapToView` and in scan start/stop).
- Look: `LOOKS`, `LOOK_NAMES`, `currentLookKey`, `lookCustom`, `applyLook(key)`, `refreshLookBadge()`, `setLookUI()`.
- Roll: `historyQueue`, `snapshotState()`, `collectForm()/applyForm()` (skip set `FORM_SKIP`), `saveToHistory(img, auto)`, `loadRollItem(it)`, `renderHistory()`, `exportRoll()`, `importRollFile(f)`, `serializeItem/deserializeItem`.
- Fresco: `panoFrames`, `frescoLayout(frames,horiz,ovPct)`, `updFrescoStatus()`, `addPanoCanvas(cv)`, `moveFrame`, `removeFrame`, `stitchPanorama(andScroll, quiet)`, `stitchSoon`, `frameStats`, `FR_BUDGET = 48e6`.
- Styling: `setTheme(t, quiet)` with localStorage key `fotitasTheme`.

## 4. UI map

**Top bar:** printer model select · Bluetooth-icon connect button (`btnConnect`) · ALL chip (`bleAll` checkbox; off = picker shows known printers only) · heat chip · battery chip · red Stop (`btnPanic`). No title text (removed in V1.1.1).

**Empty stage:** animated kawaii printer GIF (`#emptyArt` > `#emptyPaper` > `#emptyImg`, base64 GIF inside `index.html`, 16:9 paper-shaped sheet) whenever nothing is loaded, live or scanning.

**Capture and Source:**
1. Live (`btnLive`, orange) | 🤳 Selfie
2. Scan (`btnScan`) | Booth (`btnBooth`), with option rows `scanSecs` (1–30 s) and `scanDir` (`v` / `h` / `r` = random pixels and clusters), `boothCount`, `boothDelay`
3. Camera | Library
4. Rotate | Flip

**V1.4.0:** Help: `HELP` map (card id → title, text, SVG, ideas), `.qhelp`, `helpOn` (localStorage `fotitaHelp`), `#btnHelpToggle`, `#helpOverlay`. Community: `#commPage`, `COMM` (`store` = `COMM_LOCAL`, IndexedDB `fotita-community` stores `posts`/`mine`), `IDEAS`, `ideaOnePager()`, `commRender()`, `commPost()` (gift = `serializeItem(snapshotState())`). Collage: `cutoutCanvas(el, {tol, thick, color, bg, expr, n, outW})`, `#tabCollageCard`, `src.mod = 'collage'`. Selfomaton: `#tabSelfoCard` (`soMode soCam soCount soGap soCool soScan soTitle`), kiosk `#kiosk`, `SO`, `soStart/soGo/soStop/soUnlock`, `src.mod = 'selfomaton'`. Icon `STK_ICONS.peace`.

**V1.3.7:** Profiles: `ACCT`, IndexedDB `fotita` (stores `profiles` key `name`, `roll` key `[name,t]` index `byName`), `acctHash()` PBKDF2, `acctSettings()`/`acctSaveSettings()`, `acctSyncRoll()` (diff of `historyQueue` vs saved), `renderHistory` wrapped to trigger sync, localStorage `fotitaUser` (stay signed in) / `fotitaGuest`. UI: `#btnAccount`, `#acctOverlay`.

**V1.3.6:** themes `gameboy` (DMG rework), `papyrus`, `kawaii`, `fiesta`, `pinkparadise`, `techbro`, `retro80` (+ the 4 `collage*`, `zine`, `terminal`, `vapor`, `blueprint`). Each is a block of CSS vars + a few `html[data-theme="…"]` rules.

**V1.3.5:** `btnConnect` is the first button in `.cta-row`, left of `btnPrint`. Themes `collage`, `collage-yellow`, `collage-duo`, `collage-cyan` share `html[data-theme^="collage"]` rules; palette vars `--zp --zc1..3 --zi --zbtn --zl1..3 --zt1/2`.

**V1.3.4:** Bluetooth button `btnConnect` sits in `.cta-row` next to `btnPrint`. Temperature: `headTemp()`, `heatRefresh()` (classes `heat-cool/ok/warm/hot`), `lastTemp`/`lastTempAt`, 30 s MXW01 status poll. Poster: `posterRes` (hd/sd), `posterOverview.gap`, `pickPosterStrip(i)`, click on `#view` picks a strip, `#stripBar` inside `.poster-head`. Mod Store: `MODS`, `modsApply()`, localStorage `fotitasModsOff`, card `#tabModCard`. Theme `collage` (`html[data-theme="collage"]`). Logo: inline `<svg id="emptyImg">`.

**Tabs (V1.3.3 order):** Look & Frame (Poster Strip nested at the bottom, `.sub-tab`) · Mural (`tabPanoCard`, ids still `pano*`, quality `panoRes` sd/hd) · Double Exposure · Zine Maker (sub-tabs Optical (default), Stickers `p3Sticker`, Note, QR) · Endless (`tabWeirdCard`) · Stereoscopic 3D · Parallax · Beta Lab. Photomaton (`tabBoothCard`) sits nested at the bottom of Capture & Source.
Stickers: `STK_ICONS`, `stkIconCanvas()`, `stkFrame()`, `buildStickerCanvas()`, `stkBase` (photo remembered before Zine replaced it). Off look: `offAdjust()` + `composeWithFrame(…, photoCv)`.

**Older tab notes** (each has a `.tab-dot` round green dot, visible only when in use, glowing when the module is active; only Look shows text):
Look (`lookBadge`, shows "Custom" when edited) · Stereo / 3D · Double exposure · Poster · Zine maker (Type, Cipher, Optic) · Endless Weird · Parallax · Fresco.

**Endless Weird controls** (tab renamed from Weird Scanner; ids unchanged): `weirdSweepDir` (v/h), `weirdPrint` (on/off), `weirdReverse` (yes/no), `weirdStep` (1 = continuous, 5–30), `weirdScanSpeed` (20–640 lines/s, default 80), `weirdLineMs` (12–80 ms per line sent, default 25), single toggle `btnStartWeirdScan` ("▶ Start Endless" / "■ Stop & keep image"). Every line is appended to one endless image (stored: newest 24000 rows); up-pass slices are row-reversed.

**Fresco controls:** Snap Frame, Add Files, Clear, frame list (reorder / remove), `panoDir`, `panoLineMs` (line send delay, 0 = default), `panoRestEvery` (0.5–10 cm, default 3) + `panoRest` (Off, 1–15 s, default 2), `panoOverlap`, `panoExp`, status line `panoBadge`. No max-frame, no paper limit (silent cap `FR_MAXROWS=40000`), no Stitch button (auto).

**Camera Roll:** Export (`btnRollExport`), Import (`btnRollImport`, `fRoll`), Clear, items with Load and ✕.

**Advanced & Debug** (`btnToggleConsole`, was "Advanced Console & Debug Log"): version label, 🎨 Styling, **V1.5.0 cloud** (main app only): `CLOUD_CFG` {url, publishable key, lib path `vendor/supabase-2.120.0.js`, also tried at `../../vendor/` for `versions/`}, `CLOUD` {sb, user, email, display}, `cloud()` lazy client (auth storage key `fotitaCloudAuth`), `sbOk()`, `cloudAuth(create)` (V1.5.2 username + password via `signUp`/`signInWithPassword` on `<username>@CLOUD_USER_DOMAIN`; optional `recovery` row; `cloudCreating` reveals `#cloudRecovery`), `cloudStart(user)` links a local profile `cloud:<uuid>` (no password) and syncs `settings` (newest of local `rec.updated` vs `updated_at` wins), `cloudPushSettings()` (hooked into `acctSaveSettings`), `cloudSignOut`, `cloudDeleteAccount` (storage folder + `rpc('delete_me')`). `COMM_CLOUD` = server store (`list/mine/get/like/report/block/remove/post`; images + gift JSON in bucket `community/<uuid>/<post uuid>.png|.jpg|.fotitas.json`); `COMM.store` is `COMM_CLOUD` whenever `cloudOn()`. UI: `#cloudBox` (`cloudUser cloudPass cloudRecovery btnCloudIn btnCloudNew btnCloudForgot cloudMsg`), `#cloudDelRow #btnCloudDel`, `#acctFoot`. Posts carry `authorId`, `giftUrl`. Tables: `profiles settings posts likes reports blocks` (see `docs/supabase/schema.sql`).

**Memory limit** (V1.4.1), diagnostics, debug log, BLE tools.

**Memory limit** (V1.4.1, main app only): 3-way switch `#memModes` (`data-mem` = `safe` 200 MB · `balanced` 400 MB default · `off`), meter `memBar`/`memFill`/`memTxt`, warning `memWarn` (Off only). Saved in `localStorage.fotitaMemLimit`. `memUsed()` = 40 MB app share + w×h×4 of every unique canvas/image held (DOM canvases, `src` + mips, `last` buffers, `panoFrames`, all Roll items, stereo/dexp/para slots, `cutOriginal`). Gates: `loadFile` (shrinks via `memFitImage`, refuses under 800 px), `addPanoCanvas`, `setDexpSide`, Roll import, profile Roll restore, Community gift import (`memAllow`, 12 MB per item estimate). Never deletes anything already loaded.

**Themes:** Zine (default, no attribute), Game Boy, Terminal, Vapor, Blueprint, via `html[data-theme=...]` CSS variables.

## 5. Behaviours worth remembering
- **Weird Scanner:** time-based up/down oscillation; up to 8 slices per animation frame; with print on, it is gated on the queue (<2) so it never builds a backlog; each slice is paced to `h * weirdLineMs`; heat-safe wait if `heatTick() > 100`. With print off, Stop stores the image (`src.mod='weird'`) and you print normally.
- **Fresco:** frames are stored near-native (long side ≤ 4096) inside a 48 MP total budget. A frame is refused with a log message if the memory budget is full or the stitched length would exceed `panoMaxCm`. One frame = plain source. Two or more = layered compose with exposure match and feather. **Zoom and X/Y are view-only:** `cropRect()` returns the full rect when `src.pano`, and `renderBitmapToView` shows a window of the finished print.
- **Roll items** are snapshots: all form values except connection, scan and zoom settings; the view globals; the source image or frames; module inputs. Auto-saves are de-duplicated. Max 30 items.
- **`.fotitas` file:** JSON with `magic: "FOTITAS-ROLL"` and `version: 1`. Sources are PNG when ≤ 1.6 MP, else JPEG 0.9, capped at ~2600 px (frames 3000, mods 1600). Mono-only items are bit-packed base64. Export uses Web Share when possible, else a download.
- **Look badge:** shows "Custom" when mode, br, ct, gm, th or invert differ from the active look.

**Off look:** Look pill "⊘ Off" / Shader `off`. `drawOff()` renders the cropped, rotated colour region (`last.color`, ≤16 MP); Save exports it as is; Print uses a Floyd-Steinberg fallback; frame/caption/strips ignored.

**Desktop webcam:** `DESKTOP` flag (fine pointer, not touch/phone); full-frame `contain` view and mirrored (`facing='user'`) when the camera reports no facingMode.

## 6. Working rules (from project instructions)
- Short replies, a numbered test list, and tell the user which milestone we're on.
- Label guessed protocol details "unverified"; diagnose from the pasted debug log.
- Small changes go out as exact find/replace edits; whole file only when needed.
- Keep the image pipeline separate from the printer drivers.
- Test harness (in `/home/claude/tools`): `t4.js` (V1.1 suite), `node t4.js <html>`.

## 7. Known gaps and ideas
- Verify MXW01 command sequence, bit order and CRC on the real printer.
- Tune `weirdLineMs` and heat limits on hardware.
- Roll lives in memory only. It is lost on reload unless exported (no IndexedDB yet).
- Possible later phase: ESP32-S3 serving the UI over its own Wi-Fi AP (file-input camera only).


## 8. BETA lab (V1.3.1)
Separate script block `betaScript`, exposed as `window.__beta`. Tab `#tabBetaCard`, selector `#betaMod`, one `.bpanel[data-bm]` per module, Stop `#btnBetaStop`. Output: `src={el,w,h,mod:'beta'}`; `current()` returns the original colour photo while the stage still shows a beta output.
Modules: sticker, receipt, strip, smear, qr (QR + tag), collage, doodle, ascii, timelapse, sketch, haiku, morph.
Status: simulation tested (jsdom), QR decoded with OpenCV. Untested on phone: camera modules (strip, smear, time-lapse), doodle touch, file picker (`fileToCanvas`).

**V1.3.1 changes:** `betaFx` (global in the main script) is a live canvas→canvas hook used by ASCII: `draw()` calls `drawFx()` (region at current zoom/crop → effect → threshold → `renderBitmapToView`). Time smear keeps its clip in `SM.frames` (320×240, ≤96 frames) and `smRender()` re-renders any effect. Haiku data is `HK50` (50 entries `{by,s,l}`; the English lines are our own wording of public-domain originals, attributions are the traditional ones). **Photomaton** card `#tabBoothCard` (`dotBooth`) holds `btnScan/scanSecs/scanDir`, `btnBooth/boothCount/boothDelay` (+`strip3`/`strip4`), `stTheme/stRatio/stCap/stDate`, `btnStLib`; themed strips call `__beta.photoStrip`. Global double-click/double-tap reset handler sits at the end of the main script.


## 9. Fork: MULTI 0.2 (up to 5 printers, driver registry)
See `docs/archive/MULTI.md` and `docs/PRINTER-PROTOCOLS.md`, `docs/archive/ROADMAP.md` in the repo: `multi/index.html`, tab `#tabMultiCard`, script `multiScript`, `window.__multi`. Simulation-tested only; never run on real printers.

## 10. V1.6.0 (2026-12-03)
- **Logo:** inline `<svg id="emptyImg">` uses CSS vars (`--accent --accent2 --fg --card --bg --warn`), classes prefixed `lg*` scoped to `#emptyImg`. `#emptyArt` background = `--bg` + dot grid, `#emptyPaper` transparent.
- **Stage tools** `.stage-tools` under the stage: `#btnCanvas`, `#btnLiveFx`, `#btnReset` (tap twice, `resetArm`).
- **Canvas:** globals `canvasMode`, `canvasW`, `canvasH` (share kept, `CANVAS_MIN` 0.15). `cvF()` returns them only when `canvasAllowed()` (src, not view-only, not sideways). `cropRect()` = `vw/z*canvasW × vh/z*canvasH`; `clampCrop()` / `applyZoom()` use separate half-sizes. Canvas mode: `panX` 1000 = full width, `panY` 0 = full height. Reset to 1 on a new source unless `keepView`. Roll `st.cvw/st.cvh`.
- **View-only zoom:** `viewOnlyZoom()` = `src.pano || src.mod==='fresco' || src.stereoCard` (used by `cropRect`, `lockY`, `zoomChanged`, `renderBitmapToView`).
- **Live filter:** `#liveFxCv` inside `#vidWrap`; `liveFx` (localStorage `fotitaLiveFx`), `liveFxStart()` (called from `startCam`), `liveFxTick()` uses `lumToMono()`; hidden in `stopCam()`.
- **Reset:** `appReset()` stops everything, closes all `.tab-toggle[data-target]` bodies, restores default values of every module control (skips `FORM_SKIP`, `#advConsoleBody`, `#acctOverlay`, `#commPage`, `#kiosk`), `applyLook('portrait')`, fires `input` on range sliders (except stereo / double-exposure ones), then clears all pictures and view state.
- **Help:** `.qhelp` right after `.chev` (`.tab-toggle{justify-content:flex-start}`, dot `margin-left:auto`). Switch `#prefHelp` in `#acctOverlay` (in `FORM_SKIP`), still localStorage `fotitaHelp`. Top `#btnHelpToggle` opens `#aboutOverlay` (`#btnAboutClose`, `#btnAboutReset`).
- **Export:** `#btnSave` toggles `#exportMenu` (`#btnExportSD`, `#btnExportHD`). `renderHD()` = `computeGrayForSize` + `ditherGrayToMono(..., dotScale = HW/W)` at up to 3200 px / 24 MP, + `composeWithFrame(mono, HW, hh, HW)` (its 3600-row cap now scales with targetW). `exportCurrentImage(hd)`; file `fotitas-HD-<t>.png`.
- **Mural:** `#panoExp` default 0. Per-frame `f._ax` (along, fraction of base, changes overlap) and `f._cx` (cross). `frescoLayout()` returns `cross` and trims to the shared band. Layers carry `seam` (`#panoSeam`: feather / smooth / hard) and `vig` (`#panoVig`, lens edge fix) used in `composeFresco`. `autoAlignMural()` (`#btnPanoAlign`), `nudgeFrame(i, da, dc)`, `#btnPanoStraight`.
- **Collage:** `cutAutoMask(el, sens, 320)`, `cutChamfer()`, `cutMorph()`. `cutoutCanvas(el, {tol 0–100, thick, shift, smooth, edit, …})` returns `{canvas, found, pieces, mask, w, h}`. Edits `cutEdits = {w, h, paint (0/1 add/2 erase), lasso}` at print size; `cutLast`; UI `#cutEditBox #cutTools #cutBrush #cutEditCv #btnCutEditClear`; `cutEditSync()`. New sliders `#cutShift #cutSmooth`.
- **Stereo:** `normStereo(el,w,h,keepAspect)` (480–1600 px); `setStereoSide(side, el, w, h, {keepAspect, noBuild})`. Import: `#stereoImportType` (auto / sbs / cross / ou), `#btnStereoImport`, `#fStereoSBS`, `importStereoFile()`, `stereoSplit()`, `stereoTrim()`, `mpoSplit()`. Zoom: `#stZoom #stPanX #stPanY` applied as one window to both aligned eyes; constants scale with `fw/480`. Card sets `src.stereoCard`. `#btnStereoDither` sets Stucki.


## V1.7.0 BETA feature branch — Profile, compact modules and 8-page Zine Maker

Feature branch: `feat/8-page-zine-profile-compact-ui`. This work is not yet merged into `main`.

- **Profile styling:** `#btnStyling` and `#stylePanel` now live inside `#acctOverlay`; the Advanced & Debug drawer no longer owns theme selection. Existing `setTheme()` and theme persistence are retained.
- **Compact mode:** Profile checkbox `#prefCompact` toggles `body.compact-mode`; preference key `fotitasCompactMode`. Module cards display two across, expand when opened, and inactive cards are visually muted while one is open.
- **Existing Zine Studio:** the original Optical / Stickers / Note / QR module is renamed **Zine Studio**; its existing IDs and behaviour are retained.
- **New 8-page editor:** `#tabBookletCard` / `#tabBookletBody`. Eight page records are held in memory for the current session. `#z8Pages` selects a page; `#z8Preview` renders it; `#z8Text`, `#z8Font`, `#z8Size`, `#z8TextRot`, `#z8ImgRot`, `#z8Image`, `#z8Zoom` and `#z8Auto` edit the selected page. Pointer dragging moves the text block. Font labels include Typewriter, Dynamo, Handwritten, Stenographer, Wingdings / symbols, Impact, Georgia, Comic hand, Marker and Clean sans; device availability varies and CSS fallback stacks are used.
- **Demo:** `#z8Demo` loads an eight-page example with poems, illustrated scenery, a portrait and night-sky artwork.
- **Print / export:** `#z8PrintPage` puts the selected page on the existing main stage as `src.mod='zine-page'`; the existing Print workflow remains responsible for sending it to the connected printer. `#z8PagePNG` exports one page; `#z8SheetPNG` exports a 3508×2480 px A4-landscape imposition sheet; `#z8PDF` opens the browser print dialog with an A4-landscape sheet (choose Save as PDF). The top row is rotated 180° and the order is `[5,4,3,2] / [6,7,8,1]`. This is a single-sided master sheet, not a duplex booklet.
- **Fold guide:** `#z8Guide` builds a thermal-printable one-page guide and loads it onto the main stage.
- **Reader and Community:** `#z8Read` opens an in-app reader with single/double-page mode. `#z8Share` prepares an eight-page `fotitas-zine` gift and opens the existing Community Art composer. Community posts with this gift render as a book with a faux page edge, swipe navigation and a double-page toggle. Cloud Community fetches the JSON gift file before rendering. Zine gifts are not imported into Roll as ordinary photo gifts.
- **Limitations / follow-up:** the editor state is session-only (not yet saved as a reusable project); page layouts and paper fold instructions need hands-on print/fold validation; typeface names use local system fonts and may fall back; browser PDF output depends on the user's print dialog. No physical printer test or Bluefy test is claimed.


## V1.7.1 BETA — eight-page Zine Maker editor
- The Zine Maker header has a question-mark help affordance explaining the one-sheet / eight-page mini-book workflow.
- Eight page thumbnails display in a four-column × two-row grid with square corners and no decorative rounded image frames.
- The selected page is the live composition canvas. Preview zoom magnifies the canvas wrapper rather than changing canvas width, so it does not alter the artwork's coordinate system.
- Each page supports up to four imported image layers and up to eight text layers. Select a layer from the layer picker, then drag it directly on the page. Image and text position, size, and rotation are stored on their own layer.
- Image layers have independent scale, rotation, brightness, contrast, saturation, and grayscale settings. The same renderer is used by page PNG, folding-sheet PNG, PDF, reader, Community gift, and printer-page exports. Save selected image exports one image layer with its current filters and transforms as a PNG.
- Dynamo and Stenographer text use white lettering on a black backing.
- Image processing stays local in the browser; imported originals and per-layer settings are retained in the current editor session. Persistent project save/reopen remains future work.

- Additional independent image looks: invert and sepia, alongside brightness, contrast, saturation and grayscale. Each filter is included in both the page renderer and the selected-image PNG export.

## V1.7.2 BETA — layout and logo structure
- **`#tabGrid`** wraps the 12 module cards (`tabLookCard` … `tabModCard`). `body.compact-mode #tabGrid` = 2-column CSS grid (`grid-auto-flow:row dense`), `.tab-card.open` spans both columns. Compact rules target `#tabGrid>.tab-card` only, so nested `.sub-tab` cards (Poster, Photomaton) are untouched.
- **Logo letters:** `.lgP > g[transform="rotate(...)"] > g.lgIn`. The outer group holds the tilt (SVG attribute), `.lgIn` holds the `lgPop` animation. Never put a CSS transform/animation on an element that has an SVG `transform` attribute.
- Logo tagline texts use `textLength` + `lengthAdjust="spacingAndGlyphs"`.
- Mod Store `MODS`: `tabZineCard` = Zine Studio (✦), `tabBookletCard` = Zine Maker (📖). Version label `V1.7.2 BETA` in `<title>`, Advanced & Debug, Roll export.

## V1.7.3 BETA
- Stage tools: `btnCanvas` (label "Crop", ids unchanged), `btnLiveFx`, `btnRot`, `btnFlip`, `btnReset`.
- Capture card: `btnLive`, `btnSelfie` (flip icon), `btnLib`; `btnScan`, `btnBooth`; `btnCam` and `btnShot` kept but hidden. `liveShutterSync()` watches `btnShot.hidden` (= live state) and turns `btnPrint` into Take photo (`.live-shot`); a capture-phase click handler calls `shot()`.
- `PER_PICTURE` / `acctForm()` keep caption, frame, stampOpt, stCap out of account settings.
- `renderHD()` returns `{mono}` (full-res dither) or `{color}` (Off look). `isTouchDevice()` gates `navigator.share`.
- Double exposure: `btnCurDexpA/B` → `dexpFromCurrent(slot)` (crop, colour, ≤1600 px).

### V1.7.3 Sticker / Optical
- `#tabZineCard` = Sticker. Tabs `#p3Tabs` buttons `data-tab` (`p3Sticker` with `data-set` useful|cute, `p3Type` Label, `p3Cipher` QR, `p3Fav`). `zineShowTab(tab, set)` switches. Shared `#favBar` / `#btnFavAdd`.
- Icons: `STK_ICONS` (+ `STK_NEW`), sets `STK_SETS.cute` / `.useful` (32 each). `stkSet`, `stkIcon`, `stkMix` + `stkMixSeed` (seeded PRNG via `stkRand`), `stkIconAtFn()`, `stkRenderPicker()`.
- Label: `lblText lblFont lblStyle lblAlign lblDir lblSize lblH lblCols lblRows`, `#lblSugg`; `buildLabelCanvas()` (8 px/mm, auto-fit `lblFit`). Old `zineTitle/zineBody` and `buildZineSlipCanvas` removed.
- Favorites: localStorage `fotitasStickerFavs` (≤60, PNG thumbs), `FAV_IDS` per tab.
- `#tabOpticCard` / `#tabOpticBody` holds `#p3Optic`; opening it or editing it sets `activeZineSubTab = 'p3Optic'`; `dotOptic`.

### V1.7.3 Zine Maker
- `#z8StageHost` (in `.stage-col`) receives `#z8PageWrap` and `.z8-zoom-row` while the card is open (`window.z8Mode(on)`, `body.z8-on`; `body.z8-photo` = photo view, `#z8BackToPage`). `--z8h` = Page size in vh (`z8Zoom` 20–85, default 45).
- Layers carry `z`; `stack(p)`, `topZ(p)`, `moveLayer(±1)` (`z8LayerUp/Down`). Pages: `movePage(±1)` (`z8PageLeft/Right`).
- `#btnCook` → `cookCanvas()` (main scope; `renderHD(1200)` or the printer-size render) → `window.z8Cook(canvas)` adds an image layer (`cooked:true`). Max 4 pictures per page.
- Print capture handler: in page view prints `window.z8PageCanvas()` and restores `src`, crop and rotation.

### V1.7.3 Look & Frame
- `#lfTabs` (`data-lf` lfLook | lfFrame | lfStrip), `lfShow(id)`. Strip: `stripSaved` holds {n, gap, act} while suspended (`stripSuspend` / `stripResume`); `lfStripRestore()` after a Roll item restore. `#tabPosterCard` is no longer a tab card (no toggle); `#lfStripBtn` hides with the Mod Store.
- Look: `LOOKS.lines`, `#asciiOpts` (`asciiSize`, `asciiGap`, `asciiSync()`), ASCII cells centred (`ox`, `oy`).
- Frame: `frameFont` (LBL_FONTS keys), `frameAlign`, `frameSize`; `composeWithFrame` centres text in the text area.

### V1.7.3 Pixel Art / Kid mode
- `#tabPixelCard`: state `PX` {cols, rows, d: Int16Array palette indexes, col, tool, mirror, grid, undo, redo, base}. `PX_PAL` (bw, gameboy, pico8, pastel, cga; index 0 = paper). `pxFromPhoto()` keeps `PX.base` (cropped photo ≤640 px); `pxStage()` renders nearest-neighbour at W/cols dots per pixel → `src.mod = 'pixel'`; `pxSync()` after each stroke. Controls `pxCols pxFilter pxColor pxPal pxZoom`, tools in `#pxTools`.
- `#tabKidCard`: `kidStart()` saves Selfomaton fields (`SO.kidKeep`), sets selfie / camera / 3 s / wait, adds `.kiosk.kid`, calls `soStart()`; `SO.kid`, `SO.kidNoPrint`; `soTick` drives `--kp` (ring) and emoji status; `soStop()` → `kidEnd()` restores.

### V1.7.3 Cloud / Admin (app side)
- Top bar `#btnCloud` → `#cloudPage` (`cloudOpen`, `cloudRender`, `#cloudUse`, `#cloudMeter`, `#cloudList`). Storage bucket `cloud`, path `<uid>/<base36 time>.png`, signed URLs (1 h). `cloudSaveCurrent()` from `#btnExportCloud` (uses `exportCanvas(false)`; checks `cloud_used` first, the storage policy enforces 50 MB).
- `exportCurrentImage(hd)` = `exportCanvas(hd)` + `exportBlob(sc, tag)`.
- `cloudRoles()` after sign-in: `CLOUD.admin` from rpc `is_admin`, `#commAdminTab`; ban row → `#banNotice`.
- Community gallery `admin` → `#adminPanel` (`#adminTabs` review | flag | accounts, `#admSort`), `adminRender()`, `admPostCard()`, `admBanForm()`; RPCs `admin_unflag`, `admin_hide`, `admin_delete_post` (returns file paths to remove), `admin_ban`, `admin_unban`, `admin_accounts`.

### V1.7.3 round 2 layout
- `#lfGrid` (3 columns, above `#tabGrid`): `tabLookCard`/`tabLookBody`, `tabFrameCard`/`tabFrameBody`, `tabStripCard`/`tabStripBody` (holds `#tabPosterCard`). `stripCardSync()` on the Strip toggle. `lfTabs`/`lfShow` removed. `tabPosterCard` no longer in `MODS`.
- `#tabGrid` compact grid: `grid-auto-flow: row` (no dense).
- Capture: `btnScanMenu` / `btnBoothMenu` → `capPanel()` shows `#scanPanel` (`btnScan` = Start) / `#boothPanel` (`btnBooth` = Start). `btnSelfie` hidden; `#btnFlipLive` in the action row, shown by `body.live-on` (set in `liveShutterSync`).
- Frame: `frame` values + simple thick rounded double dots stamp receipt comic circle hearts stars tape torn → `drawFrameDeco()`; `frameThick`, `framePos` (bottom | top).

### V1.7.3 Zine Maker round 2
- Text layers: `back`, `inv` (default from font for old dynamo/steno). Buttons `z8Back`, `z8Inv`. Unified `z8Size` (text size 12–90 or image scale 20–300) and `z8Rot`; removed `z8TextRot`, `z8ImgScale`, `z8ImgRot`.
- `z8Auto` cycles `alignStep` (x = 50, then y = 50) on the selected layer.
- `isDemo` + `clearDemo()` (on add picture / text / cook). `demo()` builds the CC0 how-to zine with `iconLayer(key, x, y, size, rot)` from `stkIconCanvas`.
- Cooked layers: `cooked:true`, cover-fit to 600×848, listed as "Cooked n".

### V1.7.3 Sticker round 2
- `stkMode` 'useful' | 'icons' (tab buttons `data-mode`); `stkKindEff()` (icons: `stkN` 1 → sticker, >1 → sheet), `stkFrameEff()` (icons: none). `#stkSets` (`data-set` useful | cute | words). `STK_WORDS` → keys `w0…w31`, `STK_SETS.words`. Favorites store `mode`.

### V1.7.3 Pixel Art round 2
- `#pxOn` (label `.px-switch`) → `pxPower(on)`: moves `#pxWrap` + `#pxViewRow` into `#pxStageHost` (`body.px-on` hides the normal stage), saves `PX.prevSrc` / `PX.prevLook`, `applyLook('off')`; off restores both.
- `pxSize` (vh, `--pxh`), `pxMag` (1–8×), tool `pan`. `pxModeBW` / `pxModeCol` drive hidden `#pxColor` (`pxSetColour`). `PX_PAL` index 0 = lightest (paper); `pxDarkest()` default ink.
- Import: `pxBr`, `pxCt`; filters clean | dither | fs | noise | poster | outline | bold; `pxCols` up to 384. `pxCanvasOut()` → `src.mod = 'pixel'`.

### V1.7.3 Dec 8: former Beta Lab mods
- Cards in `#tabGrid` with `data-bm`: `tabStickerSheetCard` (sticker), `tabReceiptCard` (receipt), `tabSmearCard` (smear), `tabAsciiCard` (ascii), `tabSketchCard` (sketch), `tabHaikuCard` (haiku), `tabMorphCard` (morph, BETA), `tabDoodleCard` (doodle, BETA); plus `tabMirrorCard` (Funny Mirror, `betaFx` hook). Opening one sets the hidden `#betaMod` and moves `#betaStrip` (`#betaMsg` + `#btnBetaStop`) into it; closing sets `betaMod = none`.
- Live mods use `betaFx` (ASCII `asciiArt2`, Sketch `sketch2`, Mirror `funnyMirror`). Output mods call `send(cv, note, quiet)` → `src.mod = 'beta'`, `src.bm`. `current()` returns the original photo (`B.photo`).
- Mod Store: `MODS[].cat` make | transform | creative | beta, `beta: true` → off on first sight (`fotitasBetaSeen`). `POWER_MODS` switches. Capture-phase listener records `card._prevSrc`; closing a maker mod restores it.
- Receipts: `fotitasRcLines` (lines), `fotitasTill` (kept receipts). Doodle overlay `#dpStage` inside `#paperSheet`; `dpBake()`.
- Roll: `it.tags`, `it.autoTags` (`rollAutoTags`), `it.cloud` (storage path), `cloudUploadCanvas(cv)`, `rollToCloud`, `#rollTags`, `#rollWarn`, `#rollCloudOn`. Zine Maker open → `saveToHistory` stores the folding sheet (`src.mod = 'zine8'`).
- Icon library: `iconLibOpen(cb)` (`#iconLib`), used by `z8AddIcon(key, name)`.
- Kid frames in `drawFrameDeco` (`kidFaces`, `kidMonsters`, `kidClouds`, `kidCrown`, `kidBubbles`); `#kidFrames`, `KID.frame`; `#kPrinting` animation during `doPrint`. `soUnlock` also checks the FOTITAS account password.
- Stereo: `#stEyeShape`; `stereoEyeOp('rot'|'flip')` on `btnRot` / `btnFlip` when `src.stereoCard`.
- Decoupage: `#cutAlgo` auto | people | sticker | geo, `#cutGeo`; `cutAlgoMask()`; `#btnCutEditUndo`.

### V1.7.3 Dec 8: BETA Face Blend + Art Library
- `tabBlendCard` + `<script id="blendScript">` (from feat/face-blend): `window.__blend` {FB, restore, ensureModel, detect, setSlot, render}; `src.mod = 'blend'`; Roll `it.mods = {fbA, fbB}`. MediaPipe from `vendor/mediapipe/`, loaded on first opening.
- `tabArtLibCard`: `AL`, `alLoad()` fetches `assets/tabler-thermal.json` ({v, license, icons: {name: [category, tags, nodes]}}), `alSvg`, `alCanvas`, `alUse` → `src.mod = 'artlib'` or `z8Cook` when the Zine Maker is open.

### V1.7.4 (Dec 8 evening)
- Kid kiosk: `#kFxWrap/#kFx` preview (kidFxTick: look via lumToMono + drawFrameDeco), `#kTools [data-kt]` look / frame / dots / silly, `KID` state, `#btnKidBt`, `#kidNoPrinter`, `#kLockUser`; `soUnlock` tries the typed username as `<user>@CLOUD_USER_DOMAIN`.
- Face Blend: `#fbStyle`, `#fbPieces`, `#fbFeather` → opts().style / pieces / feather in blendFaces.
- ASCII: `asciiDots()` for cell ≤ 5; `betaFx.viewZoom` makes drawFx magnify the result.
- Zine Maker: `#z8PrevPage/#z8NextPage/#z8PageNo`; Move page buttons in the top toolbar; `.roll-txt` on `#btnSaveRoll` while `body.z8-on`.
- Roll: `rollAsk()`, `rollLoadAsked()`, `workInProgress()`.
- Sticker Library: set `library` (`STK_SETS.library`), keys `tb:<name>` created by `tbEnsure()` from `assets/tabler-thermal.json` (`alLoad`), `#stkLibRow/#stkLibQ/#stkLibCat`.
- Printer protocol lab: `#protoLab`, localStorage `fotitasPrinterProfiles` + `fotitasPrinterProfile`, `REG.custom`, `plHex()` tokens, model option `custom`, table `printer_profiles`.
- Stage side margin: `#stageMargin` → CSS `--stageMargin` (preview only).

### V1.7.5 (Dec 9)
- Tabs: `#tabGrid > .tab-card{display:contents}` (same open system as `#lfGrid`); chev split into `.ti` icon + `.tn` name; `.mod-sw` switch shown by `modSwSync()` when `MOD_ON[id]()` is true and the card is closed; `modOff(id)` turns it off. `fotiAsk(title, text, [[label, fn, cls]])` pop-up; `rollAsk` uses it.
- Funny Mirror: global `preFx` (canvas → canvas) applied in `liveFxTick` and by a `draw` wrapper (src → `{mod:'mirror', base}`); `FM_MODES`, `FM_USES` (which slider is used), `fmKaleido(n)`.
- ASCII look: `#asciiSet` (classic, blocks, binary, dots, hatch, letters, words), `#asciiText`, `#asciiSize` 1–24 (<5 = error diffusion), zoom scales the letters.
- Face Blend: `#fbWhoRow [data-fbwho]` → `FB.who` (A/B for eyes, mouth, ghost); `#fbPiecesRow`, `#fbFeatherRow` shown per style; soft edges via `fe` in blendFaces.
- Sticker: `stkOvr` {kind, frame, text, n} renders the old Useful kinds for the USEFUL mod; `#stkUsePhoto` + `#stkX/#stkY/#stkPSize/#stkRot`; favourites store `photo` (JPEG data URL) and dedupe on `thumb`; `stkKeepBase`. Packs `STK_SETS.kawaii/birthday/school/plants/retro/bubbles/mine`, localStorage `fotitasMyStickers`.
- Kid: `kidTheme()` adds `.kt-<frame>` to `#kiosk`; `.k-busy` while not ready; `#btnKStay.k-play`; `#kidLook` hidden (cutest).
- Pixel: `#pxLiveTools` (`#pxLiveFlip`, `#pxLiveShot`), `PX.gap` tolerates stream restarts; `stopCam` wrapper ends live.
- `<script id="dec9Mods">`: `FQR.make(text, 'M'|'L')` (byte mode, v1–20), `fqrDraw(ctx, text, x, y, size)`, `FBAR.draw(ctx, 'c128'|'ean13'|'upca', text, x, y, w, h, caption)`; mods `tabBannerCard` (src.mod 'banner'), `tabUsefulCard` ('useful'), `tabPaperCard` ('label', 8 dots/mm), `tabFontCard` (IndexedDB `fotitasFonts`, localStorage `fotitasFont`, adds `LBL_FONTS[u_…]`), `tabWizCard`; `window.__dec9`.
- Community: `#chalPanel` (tab `data-g="chal"`) holds `#chalBox`.

### V1.7.6 (Dec 9 afternoon)
- `PRINT_MAX_ROWS` (24000) in renderTile, composeWithFrame and the colour export path. Banner: `buildBanner(true)` → flat strip, `sidewaysBanner = true`, `viewOnlyZoom()` includes `src.mod === 'banner'`.
- `<script id="dec9b">`: `BOOTH9 {frames, mode}`, `boothCompose()`, `photoStrip9(frames, theme, shape, grid)`, `heartPath()` (replaces the old one), `shapePath()`, `grabFx()` (preFx on shots), `capOpen()` / Live capture-phase listener = Start, `--liveScale` + `body.live-size`.
- Scanline: event list per mode (`r`, `m`, `radar`, `ring`, `diag`, `zig`), `slitFillRest()` called by finishSlitScan.
- Frame: `tTop0`, text strip for caption-only and frame none; `MOD_ON.tabFrameCard`, modOff resets frame / stamp / caption.
- Kid: `KID.theme` (world, from `#kidFrames`), `KID.frame`, `KID.kal`, `KID.scan` + `kidFrameNow(final)`; tools `[data-kt=frame|dots|silly|scan|kal|flip]`.
- Fonts: `LBL_FONTS` has 24 keys; `FONT_LIST`, `FONT_ON` (localStorage `fotitasFontsOn`), `fontFam9(key)`; selects `lblFont, frameFont, bnFont, unFont, ppFont, fnGlobal, z8Font, hkFont`; `hkFS()`.
- Mod Store: `MOD_KITS` (localStorage `fotitasModKits`), `KIT_EDIT`, `kitsRender()`.
- `<script id="dec9c">`: `#wizTop` (localStorage `fotitasWizTop`, `fotitasWizSeen`), tour `TOUR`, `BT_SEEN` (wraps `BT.request`), `window.__wn {openWN, buildReport, envInfo}`, `FOTI_HELP_EMAIL`.
- `<script id="dec9d">`: `#commTag`, `#musTag/#musNot/#musFit/#musOrient/#musBg/#musFx/#musBW/#musClock`, `jumpSnap()` / `jumpApply()`, `CH9`, `chal9Render()`, `chReminder()` (`#chalRem`), localStorage `fotitasMyChal`; tables `user_challenges`, `printer_reports`, suggestions `images`, `jump`.

### V1.7.7 (Dec 9 evening) printers
- `PRINTER_MODELS` (index.html, "V1.7.7 printer model table"): id, label, `drv`, `names` (longest prefix wins; space / _ / - interchangeable), head `w`, `dpi`, `v` (variant / Niimbot task), `ev` (evidence), `note`. `modelMatches(name)`, `curModel`, `MODEL_BY_ID`, `EVIDENCE`.
- `detectModel()` = table first, then the old `detectModelScores()`. `fillVariant(keep)` fills Advanced → `printerVariant` and `printerEvidence`.
- New drivers in `REG`: `phomemo`, `dq`, `peripage`, `luck`, `paperang`, `v5c`; rewritten `m110`, `niimbot`; `gb0x` prefixed dialect; `escpos` 80 mm. Helpers `fitHead()`, `regResample()`, `regHeatGate()`, `gsv0()`, Niimbot `nbAsk/nbIdentify/nbImagePackets/nbTask`.
- Advanced controls: `printerVariant`, `labelMedia` (gap / continuous / mark), `m02xWaitDone` (off by default). Top dropdown has the new driver ids.
- `m02xNote(t, v)` logs `1A` notifies; `sendHex` refuses `1F 11` > `14` once.
- Tests: `t20` golden bytes (M02X, MXW01, GB, ESC/POS 58 mm) vs main `be16db2` (`tests/golden/t20.json`); `t21` new drivers.

### V1.8.0 (Dec 10)
- Community tabs: Art · Museum · Ideas · ♥ LIKED · Vote · Challenges · 🙋 YOU · ADMIN. Feed tools: sort (week / month / all time / newest), view (tiny default / small / infinite / large), mods filter.
- YOU (`youRender`): `#pubBox` moves in; shared posts with ★ (`posts.in_gallery`); private cloud (`cloud` bucket) and roll with ☆ Gallery (`youStar`: agreement → `COMM_CLOUD.post` → `setGallery`). Cloud files: `<time>__tag1-tag2.png` (`cloudTagSuffix` / `cloudNameTags`).
- Museum (`musShow`, `musClockDraw`, `musTagsOn` in `fotitasMusTags`, `musPreviewStart` on `#musMini`): `.mus-stage` with crossing `img.mus-pic` layers; fx classes `enter-*` / `leave-*`, slow zoom `kb`. Clock types quartz / hands / digital / digsec / flip / words, backings none / card / dark / paper / frame.
- Challenges (`chal9Render`): tabs today = 🎯 Yours (+ `chMineList`), yours = 💡 Suggest (insert `user_challenges` with `is_public:false, jump.suggest`), community. Admin tab `chal` approves (public `user_challenges` row + `suggestions` 'ideas') or rejects.
- Ideas: `IDEA_ACT` title → action; `chalOpenCard` unhides parents, scrolls at 120 and 600 ms, `.flash-card`.

### V1.8.1 (Dec 11)
- `defineGen(def)` builds a BETA generator card (`tab<Id>GenCard`, `src.mod = 'gen:<id>'`, `GEN[id].run()`); ids coloring, journal, reflect, badge, bingo, calendar, postcard, song, jigsaw, memory, shader. `src.bypass` (Shader Lab) skips br/ct/gm/lookExtras and forces a hard threshold.
- Printer wizard: `#tabPrinterWizCard`, `WZ`, `wzRender`, `wzPrint(drv, ruler)` (through `doPrint`), `addPrinterProfile`, `fotitasMyPrinters`, table `printer_profiles`, Admin tab `printers`.
- Optical: `opticRowsCanvas` (one renderer for preview / export / print, fade), `opticFullCanvas(maxRows)`, `opticDice`, `#opticFade`, `#btnOpticWhole`.
- Museum: `MUS_HIDE` + `fotitasMusHide`, `musSevenSeg`, `MUS.bgImg` (`fotitasMusBgImg`), `#musMini` at the top.
- Mod off: `modBase` (WeakMap src → picture before the mod). Doodle: `dpZoom`, `src.doodled/base`.
- Look: `#lkSharp #lkShadow #lkHigh #lkVig` → `lookExtras()`. Frame: `framePos` left / right / sides. Funny Mirror: `fmTunnel`, `fmSlices`, `#fmZoom #fmSpin #fmFade #fmLayers #fmLine`.
- Languages: `window.__i18n` {tr, setLang, lang}, `#prefLang`, `fotitasLang`; canvas text via `T_()`.


## V1.8.2 additions (2026-12-12)
- Top bar: `#btnSearch` → `#searchOverlay` (`#searchQ`, `#searchRes`; `srchBuild/srchRender/srchOpen`), Ctrl/⌘ K.
- 🧩 My mods `#tabUserModCard`: `#umList`, `#umCtl`, `#btnUmApply/Off/Share/Export/Del`, `#fUserMod`; engine `UMOD.parse/run` (source `tools/umod-engine.js`, inlined); storage `localStorage.fotitasUserMods` (max 30); src.mod `umod:<id>`. Mod Store `#msMyMods`, `#btnMsImport`, `#btnMsCommunity`. Community tab `data-g="cmods"` → `cmodsRender` (tables `community_mods`, `community_mod_votes`, rpc `community_mod_download`). Format: `docs/MOD-FORMAT.md`.
- 🌀 `#tabBoothCard`: photobooth overlay `#pbOv` (`PB`, ring buffer 96 frames 240×320, modes down/up/side/mirror/melt), video `vrStart/vrStop` (15 s, canvas.captureStream + MediaRecorder), `#btnVidRec` under the shutter while LIVE.
- Onboarding `obShow(force)` (`fotitasOnboarded`). Admin `data-a="stats"` → `admStats`.
- Paper & labels: `#lpPaper`, `#lpMedia`, `#lpW/#lpH`, `.lp-orient`, `#lpBleed`, `#lpLight`, `#lpNx/#lpNy`, `#lpTest`; state `LBL` in `fotitasLabel2`; `labelFit()` returns 384 × (H+bleed) with `view` for the preview; `darkComp()` + `lighterFor()` (`fotitasLighter`). `#btnOrient` next to rotate.
- 3D: `#stAdjY/#stAdjR/#stAdjX` fine-tune, `#btnStView`, `#btnStFull` (`stShow`). Museum: `.mus-mode` (`fotitasMusMode`), `#musLcdCol`. Profile: `#prefLayout` (normal/compact/minimal, `fotitasLayout`).
- Fonts: `fonts/*.woff2` (OFL/Apache, `fonts/LICENSES.md`), new keys typewriter, courier, cutive, zmarker, scrawl, bangers, glitch, graffiti, scribble; Dymo uses Saira Extra Condensed; one-time default list `fotitasFonts182`.


## V1.8.3 additions (2026-12-13)
- Sign-in (`#acctOverlay`):
  - `#acctLangStep` (`acctGuessLangs`, `acctLangRender`), `#acctHome` (`#btnGoIn`, `#btnGoNew`, `#btnGoTry`).
  - `#cloudBox` steps (`ACF`, `acctFlow`, `acctStep`, `#btnCloudNext`, `#btnCloudBack`).
  - `#acctLocal` (old phone profile, only when the server is off).
  - `#acctDelZone` (`#btnCloudDel`, `#delPass`, `#delWord`, `#btnDelGo`).
- Tour: `TOUR` list, `tourStart/tourGo/tourPlace`, `#tourOv`, button `#btnTourGo` in `#aboutOverlay`.
- 🦌 `#tabMaskCard`:
  - `MF` state, maps blur/dodge/burn/pix + `MF.mask`.
  - Functions: `mfCompose`, `mfApply`, `mfSegmenter` (`vendor/selfie`), `mfMaskFromSeg`.
  - Controls: `#mfTools`, `#mfSize`, `#mfStr`, `#mfTarget`, `#mfAmt`, `#mfAuto`, `#mfModel`, `#mfFeather`, `#mfGrow`, `#mfCut`, `#mfBg`, `#mfShow`, `#mfOrder`, `#mfRoll`.
  - src.mod `maskfawn`.
- 🎬 `#tabVideoCard` (was the duplicate `tabBoothCard`). 🧩 DIY mods: `#btnUmGuide` (embedded `UMOD_GUIDE` = docs/MOD-FORMAT.md), `#btnUmOnOff`, `addModSwitch(id)`.
- Labels:
  - `labelFit(o, nat)` dithers at label size when `labelNativeOK()`.
  - `labelMedia()` = gap/mark whenever `labelOn()`.
  - `lighterNow()` tone curve in `computeGrayForSize`; `fotitasLighter183` reset.
  - `#lpLabelOnly` wraps the label-only settings.
  - `modOff('tabPaperCard')` asks first, then resets.
- `acctKeep(id)` / `acctForm` filter account settings. `updateZineLivePreview(force)` guard. `.tab-card[hidden]` CSS.

## V1.8.4 additions (2026-12-14)
- **Clean start / Reset:** `allModsOff()` (script `#v184`), `window.fotQuiet` (timestamp; apply functions return early before it).
- **Session:** `sessionSave()` every 5 s, when the page is hidden, and on `pagehide`. It writes the IndexedDB `fotita` → `roll` key `['\u0001session', 0]`: a Roll-style item plus `open` (open card IDs). `sessionOffer()` runs after the welcome and sign-in screens: a `fotiAsk` with Continue / Fresh start. `sessionClear()` runs on Reset. Sessions older than 14 days are dropped.
- **Layout:** an open `#tabGrid` tile keeps its grid cell (`grid-column:auto`) and extends 12 px into its `.tab-body` (folder tab).
- **Categories:** `MODS[].cat` ∈ make · transform · shape · experience · root · diy (+ `beta`). Mod Store pills come from `MOD_CATS`. The DIY pill shows only `#msDiyBox`. Kits are on top (`.mod-top`), `kitSaveNow()` saves at every tap.
- **Tour:** `TOUR` entries are `[selector, title, text, cardToOpen?]`. `tourStart()` / `tourGo(i)` / `tourCloseOpened()` (it turns a mod off again if the tour switched it on). It is started after the first SNAP (`fotitasTourAfterSnap`), from 👤 `#btnProfTour`, and by `#prefTourNext` (start once at the next start).
- **First print:** not pinned on top unless `fotitasWizTop === '1'`.
- **Fonts:** `fonts/impact-label.ttf`, `fonts/impact-label-reversed.ttf` (+ licence). Keys `implabel` and `implabelrev`. Your fonts are listed first. A new font is switched on and used everywhere at once. `keepScroll()` wraps font list rebuilds.
- **Community:** the "💡 Ideas & challenges" tab with `#ideasSwitch` (`COMM.ideasSub` = ideas | chal). `#commList.ideas-list` grid. The hidden `data-g="chal"` button still works and maps to the switch.
- **☁ My cloud:** `#btnCloudPageBack`, `#cloudView` (tiny / small / infinite / large, saved in `fotitasCloudView`). Each picture has 🌍 (Community Art share box) and ★ (public gallery via `youStar`).
- **📚 Short story** (`#tabStoryCard`, `SS`, MAKE): `ssAddEl`, `ssPanel(it, i)` (one panel W wide), `ssStrip()`, `ssApply()`.
  - `#ssStrip` prints one strip (`src.mod = 'story'`).
  - `#ssEach` prints each panel with `doPrint(last)` and waits `#ssDelay` seconds. Stop = the same button or ■.
- **🎬 Video** (`#tabVideoCard`, `window.VID`):
  - Opening starts LIVE and `vidMode(true)`. `#btnPrint` becomes ⏺ REC / ⏹ STOP; a capture handler runs before the photo handler.
  - Countdown: `#vidCount` on the stage. Clips go to IndexedDB `fotitasVideos`/`v` (20 max) and into the Roll as an image item with `video: id` and a ▶ Play button.
  - Player: `#vidPlayer` (Download / Share-camera roll / Delete / Close).
- **🎨 My skin** (`#tabSkinCard`, `SKIN`, ROOT):
  - Base theme, CSS vars on `<html>` (`--bg --card --fg --line --accent`), background picture (≤ 1280 px JPEG), a texture (`html.skin-tex body::after`), corners, shadow, outline, app font, tile style, icon size.
  - Generated `<style id="skinStyle">`. Stored in `fotitasSkin` (current) and `fotitasSkins` (6 saved). Export / import `.json` (`magic: FOTITAS-SKIN`, known keys and safe values only).
- **Decoupage:** `#cutAlgo` default `ai` (`cutAIRun()` uses `mfSegmenter()`; the mask is passed as `opt.aiMask` to `cutoutCanvas`).
- **Heat:** `HEAT_MULT = {niimbot: 2}` multiplies `heatBudget()`.
- **Account deletion:** keeps the images of the user's posts (`posts.image_path` / `gift_path`); see `docs/supabase/v184_keep_posts.sql`. V1.9.1: `delete_me` also renames the author of kept posts to `deleted account` (`v191_deleted_author.sql`, not applied yet).
- **Age check (V1.9.1):** sign-up step 3 shows `#cloudAgeRow` / `#cloudAge` ("I am 14 or older"); `cloudAuth(true)` refuses without it. Nothing about age is stored.

## V1.8.5 Free Cloud SD
- `cloudSdBlob(canvas)`: longest side ≤ `CLOUD_SD_PX` (1024), WebP 0.82, or JPEG 0.85 when WebP cannot be made.
- `cloudUploadCanvas(canvas, tags, settings)` uploads `<uid>/<time><tags>.webp|.jpg` and `<same>.json` (`{fotitas_cloud:1, sd:true, form, st, label, hd:[w,h]}`).
- `cloudSaveCurrent()` saves the source picture (`snapshotState().src.el`) plus its settings; a bitmap-only picture saves the export instead.
- `cloudRender()` hides the `.json` files. "→ Roll" calls `loadRollItem` with the settings when they exist, and delete removes both files.
- `CLOUD_LIMIT` is 10 MB; the server policy matches.
- V1.8.5b: a cloud picture is `<stem>.png` (the look, from `cloudMonoCanvas(last)`, shown in My cloud) + `<stem>.src.webp|jpg` (the source, SD) + `<stem>.json`. Older cloud items without them still work.
- Auto-save: `AUTOC` queue, `autoCloudQueue(it, preview)` and `autoCloudRun()`. A wrapper on `saveToHistory` queues new items; every 30 s the older items without `it.cloud` are queued. It stops when the cloud is full and starts again after My cloud is opened. Switch `#prefAutoCloud` (`fotitasAutoCloud`, default on).

## V1.9.0 (2026-12-15): new IDs and behaviours (script `v190`)
- Top bar: `#btnConnect` capture listener = connect / disconnect / `panicStop()` while printing (`window.__btIntent`). `#btnPanic` hidden. `#btnAccount` has `.acct-ico` (svg); `.lost` = cloud not reachable.
- Toast: `fotiToast(msg, kind)` → `#fotiToast`.
- Mods: `.mod-div[data-c]` dividers in `#tabGrid`, CSS `order` per family (`modOrder()`); `.is-beta`. Mod Store: `body.ms-open` (full screen), `#msSearch`, `#btnMsClose`; `MOD_MIN` = minimal kit.
- Paper: `PAPER_CAT`, `PAPER_GROUPS`, `PAPER_CLASSIC`, `paperApply(p)`, `paperById(id)`, `paperCurrent()`; `LBL.shape / rad / spine / zoom / al / rollW`; `#ppGroups`, `#ppTiles`, `#ppNow`, `#ppZoom`, `#lpShape`; `labelFit()` returns `view.guide` drawn by `drawLabelGuide()`. `askPaper()` = classic chips in `#printerNote`.
- Look: `SHADERS` (`window.FOTI_SHADERS`), new `#mode` optgroups, `KERNELS` + jarvis / burkes / sierra / sierra2 / sierralite / shiaufan; looks newsprint, woodcut, engraving, stipple, vortex, glitch, topo, ink; saved looks `localStorage fotitasMyLooks` (+ `settings.myLooks`), `#myLooksRow`.
- Roll: `ROLLV` (`window.ROLLV`), `#rollSpace`, `#btnRollFull` (`rollFull(on)`), `.card.roll-full`, `.hsize`; guest cap 10; `#rollCloudRow` hidden by CSS. My cloud: `#cloudZoom`, `#btnMyGallery` (`myGallery()`).
- Live: `#btnLive.as-shot`, `#btnLiveStop`; `grabFrameCanvas()` cuts to the visible part of `#vidWrap`. `#btnVidRec.gone`.
- Pixel Art: `PX.crop`, `PX.cropBack`; stage Undo / Redo / Crop routed to Pixel Art while it is on.
- Short story: Roll items carry `story` ([{el, t1, t2}]), serialized as `o.story` in .fotitas.
- Printers: `REG.tspl`, `TSPL_PAIRS`, `fotitasTsplInv`; family models `pp_a9`, `pp_a40`, `pp_any`, `ph_m221`, `ph_q_any`, `ph_m_any`, `pa_any`, `nb_any`, `rt_d1`, `rt_rp4`, `rt_any`, `rt_rpp`. Printer doctor: `#pdAi`, `#pdCopy`, `#pdAnswer`, `#pdApply`, `#pdTry`, `#pdInv`; `window.fotiBuildReport()`.
- Tour: `TOUR` (13 steps), `tourDemo()`, `body.tour-lock`.
- Stickers: `#stkIos` (clipboard / paste → `#fStkPng`).
- MULTI (`multi/index.html`): not changed in V1.9.0.
