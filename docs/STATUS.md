# FOTITAS status (single place for "what is verified")

Last updated 2026-12-17 (V1.9.1 BETA). Rule: a row changes only after a real print or a pasted debug log, and it names the app version. Everything else stays `unverified`.

## Printers and drivers

Note 2026-12-17: the `multi/` fork was removed; "MULTI 0.2" mentions below are history.

| Driver | Printers | In app | Dry run | Real print | Notes |
|---|---|---|---|---|---|
| `m02x` | Phomemo M02/M02X/T02 (M02S moved to `phomemo` in V1.7.7) | main V1.3.1, MULTI 0.2 | no | **Owner reports M02X works** (version not stated) | MULTI 0.2 driver not yet run on hardware |
| `mxw01` | MXW01 cat, JEPEErbz C9 | main V1.3.1 ("MXW01"), MULTI 0.2 | no | **Owner reports C9 works** (version not stated) | No log yet showing whether `AE03` exists. Bytes still `unverified` |
| `m110` | Phomemo M110/M120/M220 | main V1.3.2, MULTI 0.2 | no | V1.7.6: prints in pieces (owner) | Owner now owns an M110 (see V1.7.7 row) |
| `gb0x` | GB01/02/03, GT01, YT01, MX05-MX10 | main V1.3.2, MULTI 0.2 | no | no | Printer not owned |
| `niimbot` | D11, D110, D101, B1, B18, B21 | main V1.3.2, MULTI 0.2 | no | V1.7.6: B1 prints nothing (owner) | Replaced in main V1.7.7; MULTI still has the old one |
| `escpos` | GOOJPRT, Munbyn, Xprinter (BLE only) | main V1.3.2, MULTI 0.2 | no | no | Printer not owned. Many units are Classic-only |
| `m110` (V1.7.7 rewrite) | M110 / M120 / M220 / M221 | V1.7.7 (test link) | sim | **M110 (BLE name Q199E…): real print V1.7.7 on 58 mm roll, image OK but dark, ~10 cm blank after; long strips failed / endless white** (gap mode on a roll; V1.7.8 Auto paper, not re-tested) | One raster block per label now |
| `niimbot` (V1.7.7 rewrite) | ≈70 Niimbot models, 7 job formats | V1.7.7 (test link) | sim | **B1: real print, V1.7.7, 2026-12-09 (owner log: model id 4096, protocol v3, task B1, status page 1)** on a Niimbot sticker roll, but across two stickers (fixed in V1.7.8, not re-tested). Generic 58 mm paper refused by the printer (error 0x14 RFID) | NiimBlueLib port; replies tested against real captures |
| `phomemo` | P2/P2S, M02 Pro, M02S, M03, M200/M250/M260, M04S | main V1.7.7 | sim | no | P2S printed by Photoboot, M02 Pro by s04 (not by FOTITAS) |
| `dq`, `peripage`, `luck`, `paperang`, `v5c`, gb0x `prefixed` | see PRINTER-CATALOGUE-COMPARISON | main V1.7.7 | sim | no | Ports, nobody we can cite printed most of these models |
| `fichero`, `makeid` | AiYin D11s, MakeID L1 | MULTI 0.2 | n/a | n/a | Stubs, recognised only |
| `tspl` | Rongta D1, RP410/RP420/RP425, Rekdom (TSPL over BLE) | main V1.9.0 | dry capture | no | New V1.9.0. Owner will test a Rongta |
| `tiny` | 47 cat models of the TiMini catalogue (384 px, default recipe), e.g. GB03, X6h | main V1.7.7 | jsdom only | no | Bytes identical to TiMini's own code (t20). No printer run yet; the owner's printers (M02X, C9 = MXW01) are not in this family |

### V1.9.1 (2026-12-17) — software only, nothing printed
- No printer, Bluetooth or heat code changed. Sign-up has an "I am 14 or older" box (owner decision). Checked in headless Chrome (box only on step 3; Create refused without it) and jsdom t17 (new test). Not tried in Bluefy.
- Server: `v191_deleted_author.sql` (kept posts show "deleted account") written, **not applied** to the live project yet.
- Legal drafts: terms v2.1 + privacy p1 (`docs/LEGAL.md`), not in force.

### V1.9.0 (2026-12-15) — software only, nothing printed
- **No printer bytes changed** for m02x, mxw01/cat, m110, niimbot, dq, phomemo, peripage, paperang, escpos. Label layout code (`labelFit`) was rewritten: the print buffer keeps the V1.8.2 layout (384 wide, centred, nudges), checked in headless Chrome (50×50 round: 384×400 buffer; cable 12.5×109: 96-dot label, zones mirrored). Needs a real label print (M110 and B1) before calling it fixed.
- **New, unverified:** `tspl` driver (Rongta D1 / RP410 / RP420 / RP425, Rekdom). Dry capture only: `SIZE 40.0 mm,30 mm` / `GAP` / `DENSITY` / `CLS` / `BITMAP 0,0,40,240,0,…` / `PRINT 1,1`. Bit polarity default 0 = black (switch in Printer doctor).
- **Family name matches (unverified):** PeriPage A9 → `peripage` 576 dots, A40 → 384 centred, any PeriPage/PPG → `peripage`; M221 → `m110`; Q0…/Q1… → `m110`; Paperang* → `paperang`; Rongta* → `tspl`; RPP02/RPP300 → `escpos`.
- Supabase: free cloud stays 10 MB (owner decision 2026-12-15); `v190_cloud_30mb.sql` not applied, kept for later. App and server agree on 10 MB.
- Checks run: jsdom suite (t4…t24) after the change list below, `tests/e2e_mods.py` 23/23, t23 FR/ES (4 old strings missing, limit 40), headless Chrome probes (label shapes, shaders sheet, tour, Roll guest cap, My PNG import).

### V1.8.5 Free Cloud SD (2026-12-15)
- Headless Chrome with a fake server: a 3000×2000 photo saves as a 121 KB WebP plus a 7 KB settings file. "→ Roll" restores the picture with its settings. The meter reads "of 10 MB · Free Cloud SD".
- Server migration `fotitas_v185_free_cloud_sd` is applied.
- V1.8.5b, fake server: one cloud picture = look PNG 56 KB + source WebP 123 KB + settings 7 KB (noisy 3000×2000 test photo). The look is shown, and a new Roll picture is uploaded automatically.
- Owner report (V1.8.5): the cloud showed the picture without its effects; re-import kept the look. Fixed in V1.8.5b.
- Not tried: the real server from the app, and Safari / Bluefy (JPEG fallback).
- Supabase review: health has no issues. The memory warning (~1.08 GB) is Supabase's own services on the smallest compute. 18 foreign-key indexes added.

### Supabase, 2026-12-15 (Claude, through the Supabase connector, owner request)
- Applied to the live project FOTITAS as migrations:
  - `fotitas_v181_printer_catalog`: the published printer profiles now live in a new table, `printer_catalog`. The name `printer_profiles` was already the V1.7.3b lab-submissions table, so v181 could not run as written. The app was changed to match.
  - `fotitas_v182_community_mods`: fixed a uuid = text bug in the vote rule first.
  - `fotitas_v183_scrub_passwords`: 1 settings row cleaned; 0 left.
  - `fotitas_v184_keep_posts`.
- Checked:
  - posts → auth.users is `on delete set null`.
  - `delete_me` only deletes the auth user.
  - Likes and reports on a kept post stay with the post.
  - `storage.objects` has no owner key on auth.users, so deleting an account is not blocked.
- Not done: a test of a real account deletion. The simulated deletion was refused as destructive.

### V1.8.4 (2026-12-14)
- **Owner report (V1.8.3 test link, Chrome Mac, M110):** stickers and label sizes now print right. No log pasted, so the row stays "owner reports", not log-verified. Still open: longer M110 prints.
- **Owner report (B1):** cooling starts too early. A picture on the continuous roll looks distorted; labels look right.
- **Changes (unverified on paper):** Niimbot heat budget ×2. No printer protocol bytes changed in V1.8.4.
- **Software only** (headless Chrome 430 px + jsdom, no printer, no phone):
  - Reset / start-up / sign-in leave every mod off.
  - Session save and the Continue pop-up.
  - Tiles stay in place in minimal and compact view.
  - `e2e_mods.py`: 23/23 mods consistent.
  - Tour (15 steps, opens and closes mods).
  - Fonts (Impact Label loads, no scroll jump).
  - Cloud Back, Ideas & challenges (FR).
  - Museum: only the stage turns.
  - Short story strip (3 panels).
  - Video (fake camera): REC → mp4 kept, ▶ in the Roll.
  - My skin kept after a reload.
  - Decoupage AI ran on a drawn picture (no person, so "No person found"; real photos not tried).

### V1.8.3 (2026-12-13)
- **Owner test, V1.8.2, M110 (Chrome Mac):**
  - Logs pasted. Photos:
    - 50×80: white edge on one side, and the alignment frame lost its left and top lines.
    - 50×30: four alignment tests with different nudges never fit fully. The prints were sent as **continuous**, not gap.
  - Optical 15 cm (1200 rows) printed. 17 cm (1360 rows, one block) and 20 cm (2 blocks of 1365) were refused at once with `1a 0b b8`; the printer then fed white or disconnected.
  - Still too dark, and the old "Lighter" did little.
  - M02X Optical 22 cm (1760 rows) printed fine.
- **Changes (unverified on paper):**
  - Gap media whenever a label is set.
  - Label-size dithering.
  - Tone-curve Lighter.
  - M110 blocks ≤ 1200 rows.
  - 0–4 mm alignment frames.
- **Next:**
  - 50×30 and 50×80 alignment tests.
  - Lighter 0 / 30 / 60 on the same photo.
  - Optical 20 cm on the M110.
- **Software only** (jsdom suite + headless Chrome, no printer): sign-in flow, tour, Mask & Fawn (AI mask ran in headless Chrome on a drawn test picture, not on a real photo), Mod Store hide, Video card, startup with no sticker.

### V1.8.2 (2026-12-12)
- Owner report (M110, V1.8.1 tests): still very dark by default; Advanced → Intensity did nothing; 50×80 white strip on the left; 40×30 white bar on top; 30×50 slightly skewed with white around. Asked for a "safe margin".
- Changes: software lightener (35 % default for M110), safe margin 1 mm overshoot, label orientation, centred label bitmap (384 wide, ink W+2·bleed), alignment test print. **All unverified on paper**: next step is the alignment test on 40×30, 50×80, 30×50 with the debug log.
- Software only (jsdom suite + headless Chrome, no printer, no phone): search, My mods engine (all 33 ops run, bad files refused), photobooth with a fake camera, 15 s recording (mp4 in Chrome), onboarding, 3D view, Museum modes, FR/ES coverage.

### V1.8.1 (2026-12-11)
- Owner report (M110, V1.8.0): small white gap on the side of 50 × 80 mm labels: physical (48 mm head on a 50 mm label); nudge available. Other printers not re-tested yet (away).
- New: 🔌 Connect your own printer. Driver profiles it saves are evidence "your own test" / "community", **never** owner-verified; a model is verified only with a real-print log in this file.
- Software only (jsdom + headless Chrome, no printer, no phone): Ideas scroll, YOU, mod-off, Doodle zoom, Optical preview = export (0 differing pixels), Museum, 11 generators, 11 shaders, themes, FR/ES. Not tried in Bluefy.

### V1.8.0 printer state (2026-12-10, owner tests of V1.7.9, logs + 2 photos)
- **B1 (V1.7.9):** labels print and stay on the printer; slight misalignment / white strip on 50x30 mm (photo and test card). V1.8.0 adds ±5 mm nudge. RFID / paper-size reading still **unverified** (the V1.7.8 log was from a cached page).
- **M110 (V1.7.9):** under 10 cm OK; over 10 cm stopped at ~10 cm (`1a 0b b8`), still dark. V1.8.0: 64 KB pages, paced sending, density 1 — **unverified**.
- **M02X (V1.7.9):** log said complete before the paper finished; long Optical ends in noise. V1.8.0: "still printing" note until `1A 0F 0C`, paced stream — **unverified**.

## Software checks (simulation, jsdom + fake BLE)
- `t22` (V1.8.0, 2026-12-10, jsdom): Museum transitions on every change / clocks / tag switches / preview, Community YOU / LIKED / week-month sort / tiny default / mods-only tags, Challenges tabs + Suggest to admins, Ideas exact mod, cloud file tags. Not tried in Bluefy.
- `t4`, `t10`: pass on `index.html` and `multi/index.html` (2026-11-29).
- `t11`, `t12`: pass on `multi/index.html` (registry, slots, GB0x flow control, Niimbot, ESC/POS, dry run, width fit).
- `t13`: pass on `index.html` V1.3.2 (2026-11-30): filtered picker, ALL chip, auto-detect for M02X, MXW01, GB0x, M110, Niimbot, ESC/POS, unknown and unnamed devices; a test print through each new driver; GB0x flow control; dry run; manual override.
- `t14`: pass on `index.html` V1.3.3 (2026-11-30): tab order and nesting, Off look with frame/caption/contrast, 8 sticker kinds, 16 icons, 12 frames, sticker on photo, Mural SD/HD sizes, heat chip text, detection with short upper-case UUIDs.
- `t15`: pass on `index.html` V1.3.4 (2026-12-01): SVG logo, Bluetooth next to Print, temperature chip colours and sources, poster gap skips (no white), SD enlarged pixels, tap-to-pick strip, Mod Store hide/show/persist, Zine Collage theme.
- `t15` (V1.3.5): also the four collage palettes and Bluetooth left of Print.
- `e2e_profile.py` (V1.3.7, real headless Chrome, 2026-12-01): create profile, settings + Roll auto-saved, restored after reload, sign out, wrong password refused, sign in again. Not yet tried in Bluefy (IndexedDB + crypto.subtle should exist there; unverified).
- `e2e_v140.py` (V1.4.0, real headless Chrome + fake camera, 2026-12-01): help cards, Collage cut-out (34% kept on a test figure touching the bottom edge), community share / like / gift import / report / 1-pager, Selfomaton selfie + booth ×3, exit password. No printer, not Bluefy. Since V1.5.0 its Community steps would hit the real server (`COMM_CLOUD`); needs updating before rerun.
- `t16` (V1.4.1, 2026-12-01): memory limit switch (Balanced default, Safe 200 MB, Off warning + saved), Roll and Mural counted, big photo shrunk, refused when full, Mural frame refused when full. Simulation only; real iPhone memory use not measured.
- `t17` (V1.5.2: rewritten for username + password, 36/36; V1.5.0 first version, 2026-12-01, jsdom + fake Supabase + fake IndexedDB): 30/30. Email code sign-in, wrong code refused, settings uploaded / changes synced / newer account settings loaded on sign-in, post (image + gift file), feed, like/unlike, report, block, delete post, signed-out limits, account deletion. **Not tested against the real Supabase project** (this workspace cannot reach it) **nor in Bluefy.** The database part is now applied to the real project (2026-12-01) and checked there with a rolled-back SQL test as fake signed-in users: settings upsert ✓, others' settings invisible ✓, fake like counts / posting as someone else / editing counters / deleting others' posts / anonymous posting all refused ✓, like trigger ✓, 3 reports hide ✓ (author still sees it, anonymous doesn't) ✓, `delete_me` removes user + posts + settings ✓. Found and fixed: the new project gave the app roles no table access (added grants). Security advisor: only the intended `delete_me` warning left. Not yet checked: real email sign-in, storage upload from the app, Bluefy.
- `t18` (V1.6.0, 2026-12-03, jsdom): 30/30. Logo colours, ? placement + About + profile switch, Canvas width/height, HD export (+ frame), export menu, live filter pixels, Mural exposure 0 / one-photo view-only zoom / auto-align (overlap found within 2 px) / nudge band / join style + lens fix, Collage at 4 sensitivities + edge in/out + hand fixes, 3D side-by-side split + border trim, MPO split, 1600 px eyes, 3D zoom, Stucki tip, Reset. Full `npm test` passes.
- `e2e_v160.py` (V1.6.0, real headless Chrome 390×800 + fake camera): no page errors; logo in 4 themes, ? 14 px after the name, live filter shown, Canvas 384×588, HD 627×960, Collage editor, Reset. **Not Bluefy, no printer.**
- Simulation proves the code runs and the CRC matches known values. It does not prove any printer accepts the bytes.

## Face Blend (V1.4 BETA, branch `feat/face-blend`, PR #1)
Tested in headless desktop Chrome only (10/10 checks). Not tested in Bluefy on the iPhone: the 19 MB model download, WASM and speed are unverified. Not merged into main yet.

## Not tested on the phone yet
Camera modules, Doodle touch, file picker, Photomaton, ASCII live, Time smear and the rest of the checklist in `BUGS-FIXES-LOG.md`. iOS limit on concurrent BLE connections is unknown.

## Open
- V1.6.0 in Bluefy: live filter speed (phone warmth), HD export of a 12 MP photo (memory), Collage finger editing, i3DSteroid side-by-side + MPO import, Mural auto-align on real handheld photos, a Stucki 3D card printed and viewed.
- V1.5.2 accounts: **owner reports it works (2026-12-02, Bluefy).** Server shows: 1 account with profile + recovery email, settings synced (last 06:54 UTC), 1 Art post with gift file (2 files in storage), 1 like. Still to try: a second account (report/block between people), account deletion, Roll sync (not built). from Bluefy, change a setting, sign in on the Mac and check it arrives; post to Art, like it from the second device, report/block with a second account.
- V1.4.1 memory limit in Bluefy: does Balanced (400 MB) stop the crashes and does Safe feel too tight? The numbers are estimates (decoded pixels), not measured on the iPhone.
- V1.4.0 in Bluefy: Selfomaton camera + print, Collage on real photos, Community posts saving (IndexedDB). Community is on-phone only until a server is chosen.
- V1.3.7 profiles in Bluefy: does the Roll survive closing Bluefy and a day later? iOS may clear site storage after long non-use; keep exporting the Roll.
- V1.3.4 temperature: MXW01 status byte 10 as °C is from public notes, unverified. Compare the chip with the printer after a long print. M02X sends no known temperature (the `1a 04 xx` notify meaning is unverified).
- V1.3.3: owner reported (V1.3.2, Bluefy) that the filter works but picking an MXW01 did not auto-select it. Fix shipped (UUID normalisation + fallbacks); confirm with the `Detect:` log line.
- V1.3.2 filtered picker not yet tried in Bluefy: does the M02X and the C9 appear without ALL? If the C9 is missing, its advertised name is not in the list (paste the name from the log with ALL on).
- What exactly "doesn't work" on the live Pages site (needs version label + debug log).
- Run MULTI 0.2 with Dry run on the M02X and C9, paste the log, then print for real.
- Test printers still to buy (Canada): Phomemo M110, Niimbot D110/D11, BLE 58 mm ESC/POS, GB03. See `MARKET-AND-TEST-PRINTERS.md`.


## V1.7.0 BETA feature branch — 2026-12-03

Branch: `feat/8-page-zine-profile-compact-ui` (not merged to main).

- Implemented: Profile theme selector; Profile compact-mode preference; existing Zine Studio rename; new eight-page editor with demo content, page text, image import, drag-to-position, ten font presets/fallbacks, zoom, auto-align, text/image rotation, individual PNG, A4-landscape 300 dpi imposition PNG, browser print-to-PDF, printable fold guide, page-at-a-time printer-stage hand-off, local flipbook reader and Community zine gift rendering.
- Community cloud posts store the eight compressed page images in the existing JSON gift object / gift file. This has not yet been tested against the live Supabase service or its storage limits.
- GitHub Actions `check` workflow: inline JavaScript syntax check passed on application commit `991aefa3bbca788c7ee371c4de795ea553853818` and subsequent branch commits, including `e1db4cef377677b3046a39d5b5e2cec9e94b3872` (2026-12-03). Draft PR #7 is open. The workflow checks syntax only; it does not execute `npm test`.
- Added `tests/t19.js` and wired it into `tests/package.json`; **not executed in this session**.
- Not tested: Bluefy/iPhone touch interactions, memory use with eight large images, actual thermal page output, A4 imposition/fold correctness, PDF print dialog, real Community cloud upload / retrieval, landscape phone reading.
- Editor pages are currently session-only; save/reopen projects and robust multi-page archive export remain open.


## Zine Maker V1.7.1 BETA (feature branch only; not hardware-verified)
- Implemented in PR #7 branch: contextual question-mark help; four-by-two square-corner page navigator; wrapper-based preview zoom; up to four imported image layers and eight text layers per page; draggable selected layers; per-image scale, rotation, brightness, contrast, saturation and grayscale; independent filtered image PNG export; Dynamo and Stenographer white-on-black backing; common filtered page renderer for page, sheet, PDF, reader, Community and printer-stage outputs.
- Regression assertions were added to tests/t19.js. They have **not yet been run** in this session. GitHub Actions syntax/CI status must be checked after the branch updates.
- Not verified: iPhone / Bluefy touch dragging and zoom; memory behaviour with four large photos per page; visual filter parity across every export; physical thermal page output; A4 folding alignment.
- Zine draft persistence is still session-only; page/image layer settings are retained while the current editor remains open.

- Latest GitHub Actions syntax check: **passed** on commit 66457e1349e2d3d7c7780dd95989b9abc6f37572 (run 47156179613). This validates inline JavaScript syntax only; it does not execute the jsdom suite or browser interactions.
- The jsdom suite including the expanded t19 assertions remains **not run** in this session. The current environment could inspect and update GitHub directly but did not provide a local repository checkout / npm test runtime.


## 2026-12-05 · V1.7.1 BETA follow-up (feature branch)
- Updated `index.html`: compact two-column module navigation is now the default unless the user has explicitly saved compact mode off; expanded cards take the full row. Zine Maker help now uses the shared `HELP` / `.qhelp` implementation and respects the global help visibility preference. Decorative SVG logo letters use Arial / Helvetica system fonts rather than platform-specific font names.
- Updated `tests/t19.js` with source-level regression assertions for these changes. The suite has **not yet been executed** in this session; CI status is pending. No Bluefy/iPhone visual check has been performed, so the logo rendering fix remains awaiting owner confirmation.

## 2026-12-05 · V1.7.2 BETA (feature branch `feat/8-page-zine-profile-compact-ui`, Claude)
- Full `npm test`: **pass** (exit 0; t19 29/29). The two `ERR` lines in t18 (jsdom `scrollTo`, null read) are also present on main V1.6.0: harness noise, not new.
- Headless Chrome (Playwright), 390×844 touch + 1100×900: no page errors; tabs 2 per row; 12 identical `?`, Profile switch hides them; Zine Maker opens, 8 thumbs in 2 rows, 5 pictures → 4 kept and Add disabled, filters stay per picture, drag runs, Page PNG / Folding-sheet PNG / image PNG download. Logo identical with and without reduced motion.
- **Not tested:** Bluefy/Safari on a real iPhone (WebKit could not be installed here), PDF print dialog, Community share upload, thermal print of a zine page, physical fold.
- Known, not fixed: preview zoom above ~150 % on a phone pushes the page past the screen edge (scales from the centre).

## 2026-12-06 · V1.7.3 BETA (feature branch, Claude) — owner review batches 1–5
- Done on `feat/8-page-zine-profile-compact-ui`: batch 1 (live shutter, Stop, icons, Crop, Capture, HD export, desktop export, blank start, Double Exposure Current), 2 (Sticker: Useful / Cute / Label / QR / Favorites; Optical module), 3 (Zine Maker on stage, Cook, layer order, move pages), 4 (Look / Frame / Strip tabs), 5 (Pixel Art, Kid mode).
- Tests: full `npm test` passes (t19 32/32). Headless Chrome 390 px + 1100 px checks per batch (fake camera, no page errors). HD export checked on a 3000×2000 photo. **Not checked:** Bluefy / real iPhone, real printing, Kid mode with a real printer.
- Batch 6 (Cloud + Admin): database script written (`docs/supabase/v173_cloud_admin.sql`, additive). **Not applied**: the Supabase connector asked for confirmation and got no answer. App screens for Cloud / Admin not built yet (they need the tables first).

- 2026-12-06 01:30: **Cloud + Admin database applied** (owner said "apply"): tables `admins` (1 row: bapou), `bans`; private bucket `cloud`; admin functions; policies. Fix migration for a numeric → bigint type error found by the check. Verified with simulated sessions: non-admin refused, admin sees 3 accounts; existing posts untouched (10). Security advisor: only expected warnings (admin functions callable by signed-in users, each checks `is_admin()`; leaked-password protection off, pre-existing). App screens for Cloud / Admin: not built yet.

- 2026-12-06 Cloud + Admin screens built. Checked in headless Chrome against a stand-in (mock) database: save, list, → Roll, delete, admin review / flag / unflag / delete / ban form / accounts sort, no page errors. **Not yet checked against the real Supabase** (the sandbox cannot reach it): owner to test signed in as bapou.

- 2026-12-06 round 2 (batches A–E: Cloud/Admin, tabs/Capture/Look-Frame-Strip, Zine Maker, Sticker, Pixel Art) pushed to the branch. Full `npm test` passes; each batch checked in headless Chrome (390 px phone, fake camera, no page errors). Not checked: real iPhone / Bluefy, real printer, real Supabase sign-in as admin.

## 2026-12-07 · V1.7.3 BETA Dec 7 list (feature branch, Claude)
- Done on the branch, jsdom suite + headless Chrome only (no phone, no print): Community rework, profiles, challenges, Vote, undo/redo, capture line, Mod Store categories, heart frame, idle auto-disconnect, Parallax removed.
- `unverified`: idle auto-disconnect on a real printer; undo/redo inside Zine Maker layers (not covered: Zine Maker keeps its own state).
- Server migration `v173_community.sql` NOT applied (blocked, waiting for owner approval).

## 2026-12-08 · V1.7.3 BETA, Dec 7 list finished (Claude)
- Everything on the Dec 7 list is built: jsdom suite passes, headless Chrome checks at phone size show no page errors. **Not tried on the iPhone and nothing printed.**
- `unverified` on the phone: Doodle drawing on the stage (touch), Pixel Art live camera speed, Sticker Sheet A4 PDF pop-up in Bluefy, Kid mode account-password unlock, sweating-printer animation during a real print, Decoupage "people & faces" on real photos (skin-tone rule, no AI), Funny Mirror speed on 12 MP photos.
- Server: the Community update (`fotitas_v173_community`) is approved by the owner (Dec 8) but NOT applied yet: Supabase asked for a confirmation that got no answer in time. Checked on the server: tables `agreements`, `polls` and function `admin_ban_delete` do not exist yet.

## 2026-12-08 · BETA Face Blend + Art Library (Claude)
- Face Blend: `tests/t13_faceblend.py` 13/13 in headless Chromium (desktop, blend 242 ms). Still `unverified` in Bluefy on the iPhone (19 MB model, WASM speed).
- Art Library: headless Chromium over http: loads, search, puts a drawing on the stage. Not printed yet; line thickness for thermal is a guess (2.4 default).
## Platform architecture status (2026-12-01)

- **Decision:** approved by owner — gradual migration; hybrid/local-first storage; free core for life, no subscription at launch.
- **Target stack:** React + TypeScript + Vite; Capacitor; Supabase; Stripe web checkout; RevenueCat mobile purchase state; Resend; GitHub Actions. See `TECHNICAL-ARCHITECTURE.md`.
- **Implementation:** not started. Current V1.4.1 single-file app remains the production baseline. No backend, cloud uploads, cross-device sync, real accounts or payment processing have been added.
- **M1:** specified and ready to implement on a separate app path. Acceptance requires build/type-check/tests, local persistence across reload, safe .fotitas import/export and no changes to the current production app.
- **Verification:** no M1 code or tests have been run as part of this documentation change. No printer hardware status is changed by this architecture decision.

## 2026-12-08 · main after the merges (Claude)
- main has V1.7.3 BETA + BETA Face Blend / Art Library + the docs branches. Full `npm test` passes on main. Snapshot `versions/V1.7.3/index.html`.
- Branch clean-up NOT done: this session's git proxy refuses pushing tags and deleting branches (HTTP 403). `feat/face-blend` and `feat/thermal-asset-library` hold history that main does not have (their features were rebuilt, not merged); keep them until they can be tagged `archive/…`.
- Supabase Community update still not applied (see above).

## 2026-12-08 evening · V1.7.4 BETA (Claude)
- Supabase: Community tables, policies and RPCs applied and checked (agreements, polls, suggestions, admin_ban_delete, profile_stats exist). `printer_profiles` not applied (confirmation prompt timed out): sending a profile to the team fails until it is.
- New and `unverified` on the phone: Kid mode live preview speed, account-password unlock, Printer protocol lab (no real print with a custom profile), Sticker Library drawings on paper, Face Blend styles.
- Tests: full `npm test` + t13_faceblend pass; headless Chromium 375 px checks (Kid kiosk with fake camera, Sticker Library over http, ASCII, layout) show no page errors.

## 2026-12-09 · V1.7.5 BETA (Claude)
- Supabase `printer_profiles` applied and checked (RLS on, 3 policies). Sending a printer profile from the protocol lab should now work: `unverified` from the phone.
- QR codes and barcodes (Paper & labels, Sticker QR tab) decode in zxing-cpp from the generated images. Not yet scanned from a real thermal print.
- New and `unverified` on the phone / on paper: label sizes on real label printers (gap detection is not implemented: labels are laid out with the chosen gap), 15 mm tape, Banner length, imported fonts in Bluefy, Funny Mirror live speed, Kid themes, emoji sticker packs on paper.
- Tests: full `npm test` + t13_faceblend pass; headless Chromium 375 px checks (mods, kiosk, pixel live with fake camera) show no page errors.

## 2026-12-09 afternoon · V1.7.6 BETA (Claude)
- Banner print stopping midway: cause found in code (frame compose capped prints at 3600 rows). Fixed (3 m limit); a 66 cm banner now gives 384 × 5286 rows in the print pipeline (headless check). **Not yet printed on paper.**
- Supabase migration `fotitas_v176_ideas_challenges_reports` applied. Suggestion pictures upload to the public `community` bucket: not tried from the phone.
- `unverified` on the phone: live view size slider, Photobooth with Funny Mirror, Scanline long times (5 / 10 min) and new modes, kid Scan / Flip, imported fonts in Zine Maker, museum orientation on a TV, printer report "Scan" (Bluefy shows its own picker), clipboard copy in Bluefy.
- Tests: full `npm test` + t13_faceblend pass; headless Chromium 375 px checks show no page errors.

## 2026-12-09 evening · printer catalogue comparison (Claude, research only)
- No row above changed: nothing was printed, no driver code changed.
- `docs/PRINTER-CATALOGUE-COMPARISON.md`: OpenTLP (161 devices) vs FOTITAS. Static prediction: 28 devices map cleanly onto a FOTITAS driver family, 34 with caveats, 87 would get the wrong driver from today's auto-detect (FF00 / Niimbot service scored as M02X), 12 have no driver or no BLE.
- Lead for the open M02X item: `1A 04 nn` is probably the battery answer to `1F 11 08` (sgrankin, one M02X). Still `unverified` here.
- Found by reading the code (not fixed yet): `nbWidth()` gives a B18 384 px instead of 192 (see BUGS-FIXES-LOG).

## 2026-12-09 evening · V1.7.7 BETA printers (Claude, branch feat/printers-v177)
- Real prints: none. Everything new is simulation-tested (jsdom + fake BLE). Owner-working M02X and C9: byte-identical to main (t20).
- Owner reports used: M110 printed in pieces, B1 did nothing (both V1.7.6). Fix reasons in CHANGELOG; both need a real print.
- Tests: full `npm test` passes (t20, t21 added); the 2 `ERR` lines in t18 are the known jsdom noise, also on main.

## 2026-12-09 night · owner tests of V1.7.7 (test link, Mac Chrome) → V1.7.8
- Niimbot B1: printed (see table). Error 2 on the first try, error 0x14 on generic paper.
- M110: printed photos on a 58 mm roll; blank after, long strips failed; one long print disconnected mid-job (GATT disconnected after ~7 s).
- M02X: still prints with V1.7.7 (bytes unchanged by design). Its notifications seen on the owner's unit (fw `1A 07 01 00 03` = 1.0.3): `1A 0F 0C` after every raster block and at the end, `1A 06 88` / `89` when paper was out / back, `1A 04 3C`→`3A` during use (battery? not yet compared with the printer). sgrankin's meanings fit; still logged only.
- "Cooling" pauses on long M02X prints = FOTITAS heat guard estimate (burn 148–222 %), not the printer.

## 2026-12-09 late · owner tests of V1.7.8 (Mac Chrome) → V1.7.9
- B1: the log was from a cached older page (no `0x1A` / `0x59` lines), so RFID / label size is untested. Manual "Fit every print to one label" kept the print on one sticker (owner), with white side borders (preview now crops to the label).
- M110 (Q199E…, 58 mm roll): gap and black-mark modes print continuously then feed a long white strip; continuous mode with 96-row heat bands printed each band as a ~1 cm "sticker" with ~0.5 mm gaps; 887 and 1107-row single blocks printed (mark mode); 1372 rows → notify `1a 0b b8`, then feeding white. V1.7.9: one block per page, ≤1100 rows per page. Speed 5 printed darker than speed 3.
- M02X: owner printed a long job with Heat-safe off without problems ("the printer slows down by itself when hot").
## 2026-12-11 · Security check + terms draft (Claude)
- Supabase security advisor run on project FOTITAS: 13 "signed-in users can call SECURITY DEFINER" + 2 "anonymous can call" (`poll_results`, `profile_stats`: public data, intended) + leaked-password protection off.
- Read the body of every SECURITY DEFINER function: all 8 `admin_*` functions start with `if not public.is_admin() then raise exception`. `delete_me` and `cloud_used` only touch the caller's own rows. Trigger functions cannot be called through the API. **Result: no admin function is open to non-admins.**
- Table policies checked: RLS on every public table; `admins` has a read-own policy only (no way to self-promote); `profiles_guard` stops users changing their own tier; likes / reports / poll votes are one per user (primary keys).
- Open: leaked-password protection (dashboard setting, Pro plan); public `community` bucket keeps hidden posts' files reachable by direct link; users can edit their own warning text when marking it seen (low risk).
- `terms.html` added: draft terms of use v2, marked "not in force". The app still uses agreement v1. Rendered in headless Chrome at phone width; not linked from the app yet.

## 2026-12-12 · V1.7.7 BETA TiMini catalogue + `tiny` driver (Claude)
- Implemented in `index.html` (main only; `multi/` not changed): catalogue lookup `timiniMatch`, driver `REG.tiny`, detection score 4 (beats GB0x) when the catalogue knows the name and the printer has AE01 without AE03.
- Checked: `tests/t20.js` all pass: 8 golden jobs byte-for-byte equal to TiMini Print Community commit 41ee2847 (`PrinterProtocol.build_job`), names, ambiguous/short-prefix names refused, detection, a 450-row heat-banded dry run equal to `tinyJob`, dry run writes 0 bytes. Fresh-agent review done: fixed energy cap (darkness ≤ 3), loose prefix matching, Delay override, verbatim upstream NOTICE. Full `npm test` passes (t18's `ERR … reading '0'` line is the known jsdom noise).
- **Not checked:** any real printer, Bluefy. The catalogue's `use_spp` flag (83 of 131 TiMini profiles) means TiMini prefers Classic Bluetooth for those models; whether each also offers BLE is unknown.
- Conflict to settle on hardware: TiMini maps MX05–MX13 and X6 to the MXW01 family (`v5x`); our GB0x list includes them. Detection already sends AE03 printers to the MXW01 driver.
