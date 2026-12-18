# FOTITAS roadmap

Last updated 2026-12-17 (legal pack). Earlier: 2026-12-14 (iOS-first path added). Earlier: 2026-12-03. Current: **V1.6.0 BETA** main app (V1.6.0 fun theme-coloured logo, Canvas crop, live filter, Reset, HD export, Mural align tools, new Collage edge finder + hand fixes, 3D photo import + zoom; email sign-in with settings on every device + live Community on Supabase; V1.4.1 memory limit switch Safe / Balanced / Off; V1.4.0 Community preview, Collage mod, Selfomaton, help cards; V1.3.7 device-only profiles with saved settings + Roll, 17 themes, temperature chip, new logo, poster tap/SD/gap fix, Mod Store beta; new drivers unverified; every build kept under `versions/`), MULTI 0.2 fork (removed 2026-12-17). Everything below is untested on hardware until marked verified.

Related docs: `STATUS.md` (what is verified), `STORE-PORT.md` (App Store + Google Play plan), `FACE-BLEND.md` (arrives with PR #1), `DECISIONS.md`, `PRINTER-PROTOCOLS.md`, `MARKET-AND-TEST-PRINTERS.md`, `INCOME-ROADMAP.md` (pricing, projections and route to revenue), `TECHNICAL-ARCHITECTURE.md` (approved cross-platform architecture and M1).

## NOW: restructure — plan of record `ARCHITECTURE-REVIEW.md` (approved 2026-12-17)

Order: **P1** safety net + release rail (~2 weeks) → **P2** print engine (~4–5 weeks, iPhone Bluetooth spike at its end) → **P3** data foundation (new database, Montréal) → **P4** recipe + mod host (new mods resume) → **P5** dissolve legacy → **P6** iPhone app → **P7** Android + Pro. Tasks: review §10. The older phase list below is kept for history.

### Earlier version (UPGRADE-PLAN, superseded)

Tidy first, then the iPhone app. New mods are paused; bug and printer fixes continue.
1. **Phase 1 Safety net:** CI runs all tests; print-byte snapshots per driver; docs diet (`START.md`); release tags.
2. **Phase 2 Easy big pieces out:** translations, CSS, data tables → own files (no logic change).
3. **Phase 3 Split by job:** printers → pipeline → community → mods → dissolve the dated patch blocks.
4. **Phase 4 Modules + guards:** ES modules, `@ts-check` contracts, CI rules.
5. **Phase 5 (parallel) Data, safety, privacy:** Supabase migrations + staging, safe HTML, Roll on device, data map.
6. **Phase 6:** iPhone app I1 below, then new mods again.

**Ideas kept for later:** multi-print (up to 5 printers, one image split into bands), rebuilt as a mod on the split printer code (old fork removed 2026-12-17, design in `archive/MULTI.md`).

## iOS first (owner, 2026-12-14) — full plan in `IOS-PATH.md`

The first store app is **iOS**, built and run from **Xcode** on the owner's iPhone, with native Bluetooth (CoreBluetooth via Capacitor plugin). Same approved stack; this changes the order, not the tools. Native moves up from "after demand gates" to the next engineering track, running next to printer verification.

1. **I0 Ground:** `apps/ios-shell/`, CI on GitHub Actions, SQL moved to `supabase/migrations/` + staging.
2. **I1 Hello printer:** today's `index.html` bundled offline in Capacitor; `BT` gets a native BLE backend; M02X + C9 print from the Xcode build.
3. **I2 Native feel:** camera, photo picker, share sheet, background-safe printing, SQLite + files for the Roll.
4. **I3 Accounts + data:** same Supabase; Sign in with Apple; Pro plan (backups); additive migrations + `min_app_version`.
5. **I4 Apple review pack:** checklist in `IOS-PATH.md` §4, TestFlight with real testers and printers, Pro via In-App Purchase.
6. **I5 Everywhere:** web build from the same code, Android (`android/`), Mac (iPad app on Apple silicon); React/TS migration (M1) continues inside it.

## Platform architecture (owner-approved 2026-12-01)

The long-term target is web + iOS + Android on React/TypeScript/Vite and Capacitor, with Supabase for accounts/data/storage, Stripe for web checkout, RevenueCat for mobile purchase state, and Resend for transactional email. The migration is gradual; local-first hybrid storage is mandatory; the core stays free for life with no subscription at launch. See `TECHNICAL-ARCHITECTURE.md` for boundaries, security and data design.

**M1 — Platform foundation** is the first implementation milestone and can proceed as a separate, low-risk track alongside current printer verification. It must not modify the production `index.html` or `multi/index.html`.

- Scaffold a separate Vite + React + TypeScript app.
- Define versioned Profile, Settings, Roll and RollItem models and a storage repository interface.
- Implement IndexedDB persistence for the new web app.
- Prove .fotitas import/export compatibility and failure-safe migration with fixtures.
- Add type-check/build/tests to CI and document local development.
- Keep Supabase, real accounts, uploads, community backend, payments and native packaging out of M1.

**M1 exit gate:** new app builds; local records survive reload; import/export round-trips supported .fotitas data; duplicate and failed imports are safe; existing production app is unchanged. Detailed acceptance criteria are in `TECHNICAL-ARCHITECTURE.md`.

After M1: M2 accounts and optional cloud sync; M3 real community and moderation; M4 lifetime Pro entitlements; M5 native iOS/Android and printer transports; M6 creator/community platform growth. Each stage is gated by security, policy and real-device tests.


## Accounts + Community (V1.5.0, Supabase, owner-approved 2026-12-01)
- DONE (simulation only): email-code sign-in, settings sync, shared Art/Gifts/Gatherings, like, report (3 → hidden), block, delete post, delete account. Setup: `docs/supabase/SETUP.md`.
- NEXT: owner runs `schema.sql` + email template; first real sign-in and post from Bluefy and from a second device.
- THEN: Roll sync across devices (needs storage budget: 1 GB free), privacy page + terms (store requirement), owner moderation page in the app, Sign in with Apple/Google (if added, Apple also requires Sign in with Apple), own SMTP before launch, Pro plan ($25/month) before launch (free projects pause after a week idle).
- Selfomaton will grow: more modes, print counter, guest gallery, QR to send the digital copy.
- Security before launch (added 2026-12-11):
  - DONE 2026-12-11: audit of every admin function. All 8 `admin_*` functions refuse non-admins on their first line (`is_admin()`); no one can add themselves to `admins` (read-own policy only, no insert policy). Advisor warnings for these are expected.
  - OWNER: turn on leaked-password protection (Supabase dashboard → Authentication → password security). Supabase offers it on the Pro plan, so do it together with the $25/month upgrade.
  - Small open items from the audit: the public `community` bucket serves a hidden post's picture to anyone who still has its link (move hidden/removed files or make the bucket private + signed URLs); a user can edit the text of their own warning while marking it seen (low risk).
- **Full pre-launch checklist: `LAUNCH-CHECKLIST.md`** (2026-12-13: privacy policy + officer, contact, French, age decision, moderation, store rules, taxes, trademark).
- Legal traps checklist before launch (owner idea, 2026-12-13, from an Instagram reel by adilet.fndr: https://www.instagram.com/reel/DdyqycEINNe/). The reel's fine amounts and court cases are its claims, **not verified**, and are US/EU rules; FOTITAS is run from Québec, so check the Canadian equivalents too (Law 25 privacy, CASL anti-spam). Lawyer review together with the terms.
  1. Age gate at account creation (COPPA, under 13). Relevant: Kid mode exists and Community takes uploads. Not done.
  2. Fonts self-hosted, not loaded from Google's servers (GDPR, visitor IP). Quick check 2026-12-13: no Google Fonts URL found in `index.html`, `multi/index.html` or `terms.html`; recheck before launch and on the future Vite app.
  3. No session replay / keystroke recording (CIPA). None today; if analytics is ever added: consent + input masking.
  4. Every marketing email (Resend, "we launched", newsletter) has an unsubscribe link and a postal address (CAN-SPAM; CASL in Canada also needs consent). No marketing email sent yet.
  5. Pro / membership checkout: renewal terms right next to the subscribe button (California auto-renewal law). Applies when Stripe / RevenueCat arrive.
  6. Register a DMCA agent with the US Copyright Office (about $6) before Community uploads go public, and add a takedown contact to the terms. Not done.
- **Legal pack (2026-12-17): `docs/LEGAL.md`.** Built from [General-Legal/legal-templates](https://github.com/General-Legal/legal-templates) (CC0; terms-of-use + privacy-policy-gdpr, adapted to Québec). Terms **v2.1** draft (`terms.html`) + new privacy policy **p1** draft (`privacy.html`). Both not in force. Next, in order: (1) owner: company or own name + contact/privacy email; (2) owner OK: 14+ accounts only, "deleted account" on kept posts; (3) PIA for US storage or move Supabase to ca-central-1; (4) French versions; (5) lawyer review with `LEGAL.md` §5 questions; (6) app links + `AGREE_V` v2. Later from the same repo: NDA templates for printer makers/partners. Monthly legal review scheduled (1st of the month, `LEGAL.md` "Regular review").
- Terms of use v2 (started 2026-12-11): full draft at `terms.html` (CC0 sharing, user responsibility, indemnity, liability limits, safety, Québec law). Before it goes in force: operator legal name + contact email, French version (Québec rule for consumer contracts), lawyer review, then switch the app's agreement to v2 (app `AGREE_V` + the posts insert policy that checks `version = 'v1'`). Privacy policy page next.
Related docs: `STATUS.md` (what is verified), `STORE-PORT.md` (App Store + Google Play plan), `FACE-BLEND.md` (arrives with PR #1), `DECISIONS.md`, `PRINTER-PROTOCOLS.md`, `MARKET-AND-TEST-PRINTERS.md`, `INCOME-ROADMAP.md` (market evidence and conservative first-revenue baseline), `PLATFORM-STRATEGY.md` (platform business strategy, expanded financial scenarios, acquisition and 36-month product roadmap).

## V1.9.0 follow-ups (2026-12-15)
- Free cloud: 10 MB for now (owner). `v190_cloud_30mb.sql` ready if it changes.
- Real prints: M110 + B1 on a round label and a 40×30 (new label canvas), Rongta D1 (TSPL), any PeriPage, M221.
- Paper catalogue: import the owner's spreadsheet (68 formats, 23 series) to replace estimates (cable-flag spines, jewelry tags).
- Wide heads: the label canvas is 384 dots (48 mm); 3- and 4-inch label printers need a wider canvas.
- AI printer helper Phase 1 (Edge Function) after the copy/paste doctor proves useful.
- iPhone stickers: done in V1.9.0 (copy → 📲). Native app: share sheet "Save to FOTITAS".
- Clean beta: see "Beta checklist" below.

## Beta checklist (what "main = clean beta" needs)
1. Every owner printer prints from the live link with a log in STATUS (M02X, C9, M110, B1, + the new Rongta / PeriPage).
2. Supabase migrations in the repo match the live project (v190_cloud_30mb is parked, not pending).
3. Full test suite + e2e_mods green on the release commit; versions/ snapshot made.
4. Known-open bugs in BUGS-FIXES-LOG either fixed or listed in the release note.
5. Terms / privacy text name the legal owner (open question).

## Order of work
1. **Prove the core:** real-print verification, first-print onboarding and reliability. 2. **Validate demand:** landing page, 30 interviews, 300 qualified signups and creator experiments. 3. **Monetise Studio:** free core, Pro and a small audited creative library. 4. **Grow repeat use:** packs and membership only when recurring value is proven. 5. **Expand reach:** native iOS/Android after demand and transport/hardware gates. 6. **Build the platform:** curated creators, organisations and manufacturer partnerships. See `PLATFORM-STRATEGY.md` for stage gates and financial assumptions. Engineering details below remain subordinate to these product gates.

## TiMini port (2026-12-12)
Done: catalogue + `tiny` default recipe (V1.7.7). Next, in order of models covered: `luck_normal_a4` + `luck_normal` (22), `v5g` (14), `tiny` variants `line_eight` / `professional`, 576 px tiny models, then the small families. Each: port → golden bytes from TiMini → t20 case → dry run → real print. Ask the owner / helpers for a printer of each family. Partnership email to InAJiffy.eu: owner to approve and send.

## Now: verification (blocks everything else)

1. Phomemo M02X (owner reports it works): run MULTI 0.2 in dry run, then real; paste the debug log.
2. Cat/MXW01 (JEPEErbz C9, owner reports it works): dump services, check for `AE03`, then MULTI 0.2 dry run, then real.
3. Confirm what "doesn't work" on the live Pages site (version label + debug log).
4. V1.7.7 printers (2026-12-09): real prints on the owner's M110 and B1 (logs), M02X with the "wait for done" switch once. Then buy/borrow in this order: a Phomemo P2/M02 Pro (photo, strong upstream evidence), a GB/MX cat, a PeriPage A6+.

## Face Blend tab
Built in V1.4 BETA on branch `feat/face-blend` (PR #1, not merged into main yet). Details in `FACE-BLEND.md`, which arrives with that merge.

## Phase 1: Driver framework (DONE in MULTI 0.2, simulation-tested only)

- `caps` per driver (`maxWidth`, `grayBits`, `color`, `labelMode`, `needsJpeg`).
- One master `optionalServices` list (all UUIDs in `PRINTER-PROTOCOLS.md`).
- Which printers to buy to verify every driver, plus market and earnings estimates: `MARKET-AND-TEST-PRINTERS.md`.
- Auto-detect by services, then by name prefix; manual override dropdown.
- Dry-run mode for every driver (logs bytes, sends nothing).
- Heat safety: intensity cap, cool-down pauses.
- Port the multi-printer fork's slot logic onto the same driver interface.

## Phase 2: Mini-printer coverage (DONE in MULTI 0.2 except the items marked open)

| Driver | Covers | Status |
|---|---|---|
| Phomemo F3 | M02/M02S/M02X/T02 (`m02x`), M110/M120/M220 (`m110`) | DONE, unverified. OPEN: M04S/T04, D30, P12 |
| Cat F1 | GB01/02/03, GT01, YT01, MX05-MX10 (`gb0x`) | DONE, unverified. OPEN: GB03 MiniLZO compression, per-model quality/energy |
| MXW01 F2 | MXW01 / Fun Print (`mxw01`) | DONE, unverified. OPEN: 4 bpp grayscale (needs a gray image path, pipeline is 1-bit) |
| Niimbot F4 | D11, D110, D101, B1, B18, B21 (`niimbot`) | DONE, unverified (command order from memory of public libraries). OPEN: newer firmware variants |
| Fichero F5 | D11s / AiYin D11 | STUB: recognised only. Blocked: protocol doc not readable from here |
| MakeID F6 | L1 | STUB: recognised only |
| Generic ESC/POS F8 | GOOJPRT, Munbyn, Rongta, Xprinter, HPRT, PSF588 (`escpos`) | DONE, unverified (UUID pairs from public notes) |

## Phase 3: Labels and POS over BLE

- Brother BLE Parser Service (PJ/RJ/PT BLE models) and Brother raster builder.
- Zebra BLE Parser Service with ZPL `^GF` graphics.
- Star SM-L200/L300 (StarPRNT raster).
- Epson BLE models (ESC/POS with ePOS notes).
- Dymo LetraTag LT-200B, MakeID L1, Marklife.
- Label mode in the UI: label size presets, rotate, cut/feed options.

## Phase 4: Photo printers

- Instax Link (Mini, Square, Wide): JPEG output path, chunking with acks, model sizes.
- HP Sprocket (BLE) and Polaroid/Canon ZINK: only after Instax works; colour pipeline needed.

## Phase 5: Bridge for what the browser cannot reach

- ESP32-S3 bridge (already planned): Classic BT SPP for Peripage and Paperang, and TCP 9100 for Wi-Fi printers (Epson, Brother QL, Zebra ZD).
- Same driver interface, transport = HTTP/WebSocket to the bridge.
- Optional: IPP/AirPrint hand-off via PNG export and the iOS share sheet for office printers.

## Phase 6: Multi-printer

- Mix drivers in one multi-print job (e.g. 2 Phomemo + 1 Cat + 1 MXW01).
- Per-driver rate limits; BLE concurrency limit test on iOS (unknown, must be measured).

Store port: see `STORE-PORT.md`.

## Rules for every driver

- Mark guessed bytes `unverified` in code and in the UI.
- One test per driver in `tests/` using fake BLE devices (as `t11.js`).
- Log service/characteristic UUIDs and all bytes sent and received.
- Do not claim support in the README until a unit has printed from the debug log.


## V1.7.0 BETA — next feature branch (2026-12-03)

Branch: `feat/8-page-zine-profile-compact-ui`; main remains V1.6.0 until this branch is reviewed and merged.

- **Implemented in branch:** Profile theme selection; compact two-column module mode; eight-page Zine Maker; up to four image layers and eight text layers per page; layer selection and drag; per-image brightness, contrast, saturation, grayscale, invert, sepia, scale and rotation; edited-image PNG export; Dynamo / Stenographer backing; corrected preview zoom; four-by-two page thumbnails; demo zine; individual page PNG, 300 dpi A4-landscape imposition PNG, browser print-to-PDF, fold guide; per-page printer-stage hand-off; in-app reader; Community zine flipbook gifts.
- **Next validation gate:** run `cd tests && npm test`; test on Bluefy/iPhone and desktop; print all eight individual pages; print the A4 master at 100% and verify page order/orientation after folding; test Community upload/download with an actual second account/device.
- **Next product work:** persist zine projects and add import/export; refine font licensing/availability and typography; add a true booklet preview in the Community feed with accessibility controls; validate whether users want a duplex or one-sided production option; review the fold guide with a physical paper prototype.
- Do not mark the zine workflow print-verified until the folded paper matches pages 1–8 and thermal output has been inspected.


## 2026-12-05 · UI follow-up
- Compact module navigation now defaults to two columns (with an expanded module spanning both columns); the Profile preference can still turn compact mode off.
- Zine Maker now shares the common contextual-help behaviour. Next validation: check the help preference and tab layout on Bluefy/iPhone, and confirm the FOTITAS wordmark is legible on the phone.

## 2026-12-05 · V1.7.2 BETA (branch)
- Fixed for real: side-by-side tabs (grid), iPhone logo scatter (tilt vs animation), tagline overflow, Mod Store entry for Zine Maker.
- Before merging to main: owner checks the beta on iPhone/Bluefy (tabs, logo, Zine Maker images), one zine page printed on the M02X.
- Then: save/reopen zine projects; zoom that stays on screen on phones.

## 2026-12-06 · V1.7.3 owner review
- Batches 1–5 done on the branch (see CHANGELOG).
- **Next:** apply `docs/supabase/v173_cloud_admin.sql` (owner confirms), then build ☁ Cloud (top bar next to Community; "Save to my cloud" in Export; send to Roll; 50 MB each, admins unlimited) and the Community **ADMIN** tab (Review · Flag · Accounts; unflag, hide, delete, ban + message at sign-in; first admin "bapou").
- Then: owner tests on iPhone / Bluefy, then merge to main.

## After V1.8.1 (from docs/archive/CRITICAL-REVIEW.md, proposal)
1. Real prints: M110 / B1 / M02X fixes, then the 🔌 wizard on 2–3 unknown printers.
2. Onboarding "What do you want to make?" → opens the right mod.
3. IndexedDB roll. 4. Split the file, native BLE wrapper. 5. Pro unlock + "works with" page.
6. AI printer helper, phase 1 (docs/AI-PRINTER-HELPER.md).

## Next ideas (owner, 2026-12-12)
- **Automated newsletter**: monthly email with the community's best prints, new mods and challenges (needs an email provider + opt-in; owner decision on provider before any work).
- Community mods: report button + admin review tab; more steps in the mod engine (curves, dither choice, frames) when people ask.
- Onboarding with real demo photos / short clips once the owner picks them (now: animated canvas demos).

## Next update: mod reorganization (owner spec, 2026-12-13)
Pipeline: **Source (MAKE) → Transforms (TRANSFORM, stacked) → Layout (SHAPE) → Look/dither (DEVELOP) → Print.**
- **Rules:**
  - MAKE: exactly 1 active; it is the base image. Opening another one replaces it (with Undo).
  - TRANSFORM: 0 to 3, stacked, reorderable by dragging. Always re-rendered from the original (non-destructive, memory-safe).
  - Live = Camera (a MAKE) + transforms. "From scratch" = Blank canvas + transform.
  - SHAPE: 0 or 1, needs an image underneath.
  - DEVELOP: Look, always on, not a mod.
  - EXPERIENCES take over the app and pause the pipeline.
  - ROOT: app, printer and media settings.
- **MAKE:** Camera/Photo (default), Blank canvas (new), Photomaton, Mural, Double Exposure, Face Blend, Time Smear, Endless, Optical, Sticker (useful, cute, QR, barcode), Banner, Useful, Receipts.
- **TRANSFORM:** Sketch, Pixel Art, Funny Mirror, Decoupage, Doodle (beta), Mask & Fawn.
- **SHAPE:** Frame, Sticker Sheet (collage mode may pull from the Roll), Haiku.
- **DEVELOP:** Look.
- **EXPERIENCES:** Zine Maker, Stereoscopic 3D, Selfomaton, Kid mode.
- **ROOT:** First print, Paper & labels (media sizes only; QR/barcode moves to Sticker), Fonts, Strip/Poster (output split), Printer lab, Mod Store.
- **UI:**
  - Mod Store pills: MAKE · TRANSFORM · SHAPE · EXPERIENCES · ROOT · BETA LAB.
  - Chain chips on the stage ([Camera] → [Sketch] → [Pixel Art] → [Frame]); drag to reorder, × to remove.
  - A second MAKE/SHAPE replaces the current one (Undo).
  - A 4th TRANSFORM shows "Max 3 effects. Remove one first."
- **Build order:**
  1. Category tags + pills.
  2. Blank canvas MAKE; move live Funny Mirror / Doodle / Pixel Art onto Camera/Blank + transform.
  3. Stacking engine (one re-render chain, max 3, reorder, memory gates).
  4. Chain chips.
- Also: ~~Impact Label font~~ (done V1.8.4, owner file); ~~keep Community posts after account deletion~~ (done V1.8.4: app + `docs/supabase/v184_keep_posts.sql`, owner must run it).
- **V1.8.4 status:** step 1 done (pipeline categories on every mod + Mod Store pills MAKE · TRANSFORM · SHAPE · EXPERIENCES · ROOT · BETA LAB · DIY). Steps 2–4 are next.

## Owner list 2026-12-14 (after V1.8.3 tests)
**Fix later (printers):**
- **M110 long prints:** find a fix. Blocks of ≤ 1200 rows (V1.8.3) are still unverified on paper for jobs longer than one block. The owner reports that stickers and sizes now work on the M110.
- **B1 on a continuous roll:** the picture looks distorted; labels (gap media) look right. Suspects (unverified): the line width or the rows per block differ between continuous and gap jobs, or the paper-feed compensation. Need: a log plus a photo of the same picture on a roll and on a label.
- **B1 cooling:** done in V1.8.4. Niimbot printers get twice the heat budget before the cool-down starts. Unverified on long jobs.

**To do:**
- **Print copies:** a button next to Print to print the same thing N times, with a pause in between (heat guard still on).
- **Contact:** In a Jiffy, https://inajiffy.eu/ (owner lead; purpose not stated yet, ask the owner).
- **Font dive:** look for better open fonts (OFL / Apache). The owner will pay for the ones they like. Build a preselected good set of 10. Check every licence for app-store use (see LAUNCH-CHECKLIST).
- **World map in Community → Art:** see where pictures were taken, zoom in, see the pictures.
  - Needs: opt-in location per post (rounded to about 1 km, never exact), a map that works offline or from an allowed tile host, and a privacy line in the agreement.
  - Owner decision needed on the privacy rules and the map source before any work.
- **Mods as separate files:** each mod in `mods/<name>.js` with the contract of `docs/MODS.md`. Proposal, needs the owner's OK: the app is one file on purpose until the store port.
- **Pipeline steps 2–4:** Blank canvas MAKE, the stacking engine (max 3 transforms, reorder, re-render from the source), and chain chips on the stage.
- **My skin v2:** share skins in Community, skins for Kid mode, an animated background.
- **Video v2:** record the photobooth and Kid mode, choose the frame rate, print a "flip book" strip from a clip.
- **Short story v2:** a zine layout (8 pages) from a story, and a story from the Roll in one tap.

## Supabase growth (reviewed 2026-12-15)
- Now: 13 MB of database, 12 MB of storage, 3 accounts, 15 of 60 connections. The memory warning (~1.08 GB) is Supabase's own services on the smallest compute, flat at rest.
- Done 2026-12-15: 18 foreign-key indexes (`docs/supabase/v184b_fk_indexes.sql`).
- Before the App Store launch:
  - rewrite the 40 access rules to the `(select auth.uid())` form (performance advisor `auth_rls_initplan`);
  - merge the double rules on posts, profiles, polls, reports and community_mods;
  - turn on leaked-password protection (paid plan).
- Upgrade when any of these happens: the database nears 500 MB, storage nears 1 GB, monthly active users near 50,000, egress nears 5 GB a month, memory stays at the top line, or the project pauses after a week without use (Free plan).

## Paid account (owner 2026-12-15)
- **HD cloud:** pictures kept at full size in the cloud (Free Cloud SD keeps them at 1024 px, WebP/JPEG + settings).
- **More cloud space** than the free 10 MB per person.
- Needs: the Supabase Pro plan, a `tier` on `profiles` (already guarded by `profiles_guard`), and the upload policy reading the tier instead of the fixed 10 MB.
