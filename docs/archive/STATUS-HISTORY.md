# FOTITAS status history (moved out of docs/STATUS.md on 2026-12-17)

Dated session logs, unedited. The current status is `docs/STATUS.md`.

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
