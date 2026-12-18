# FOTITAS status (single place for "what is verified")

Last updated 2026-12-18 (Supabase check). Rule: a row changes only after a real print or a pasted debug log, and it names the app version. Everything else stays `unverified`.
History before V1.8 (dated session logs) moved to `docs/archive/STATUS-HISTORY.md` on 2026-12-17 (task 1.9). Nothing was edited.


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

### Supabase check, 2026-12-18 (Claude, owner request "check all Supabase")
- Project FOTITAS: ACTIVE_HEALTHY, us-east-1, Postgres 17, database 15 MB, storage 39 MB (cloud 36 MB, community 2.4 MB), 3 accounts, 9 posts, no edge functions. Health checks: no issues.
- **Applied:** `fotitas_v191_deleted_author` (owner said yes). Checked: `delete_me` now renames kept posts to "deleted account"; signed-in users can call it, signed-out cannot. 0 posts affected so far.
- Every table has RLS. Every `admin_*` function checks `is_admin()`. Every table and RPC the app calls (index.html + legacy/ after the task 1.7 split) exists on the server. 17 migrations, matching `docs/supabase/` (v190 30 MB deliberately not applied).
- **Bug found (live, confirmed):** signed-out reads of `printer_catalog`, `suggestions` and `community_mods` fail with "permission denied for function is_admin" (API logs: repeated HTTP 401 on `/rest/v1/printer_catalog` today). Signed-in users are not affected. Fix `docs/supabase/v192_anon_read_fix.sql` **applied 2026-12-18 as `fotitas_v192_anon_read_fix`** (owner: "Apply"). Checked with rolled-back SQL: signed out reads 0 / 1 / 0 / 9 rows (catalog / ideas / mods / posts) with no error; a signed-in non-admin sees the same. Not yet tried from the app.
- Cloud space: the free account is at 10.4 MB of 10 MB (the check runs before each upload, so one file can overshoot). The admin account holds 26 MB (admins have no limit); 649 of its 660 files were added on 16 and 18 Dec (auto-upload of Roll pictures).
- Advisor warnings, unchanged and expected: SECURITY DEFINER functions callable (all guarded); `community_mod_download` callable signed-out (it only adds 1 to a download count, so the count can be inflated); leaked-password protection off (Pro plan). Performance: 40 policies re-read `auth.uid()` per row and 16 unused indexes, harmless at this size.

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

- Task 1.7 file split (main `1a743bb`, V1.9.1): owner reports "done" after the Bluefy test (page, Français, print on M02X and C9), 2026-12-18. No log pasted.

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
