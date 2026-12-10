# FOTITAS decisions

One line each: what, why. Newest last. Change a decision by adding a new line, not by editing the old one.

- **2026-11-29 Repo is the source of truth.** Docs live in `docs/`. The Project docs (`claude/FOTITAS-*.md`) are mirrors that Claude refreshes after every doc change.
- **2026-11-29 Web first, stores later.** Web/Bluefy is the test bed. The App Store and Google Play ports come after drivers are verified, and every change stays store-ready (`STORE-PORT.md`).
- **2026-11-29 Transport layer between drivers and Bluetooth.** Lets one set of drivers run on Web Bluetooth, Capacitor BLE and Web Serial. New code must not call `navigator.bluetooth` directly.
- **2026-11-29 One file for the web release.** Simple to host and test on a phone. The store branch may add a build step.
- **2026-11-29 Web Bluetooth is BLE only.** Classic SPP printers are reached through the ESP32 bridge (iPhone) or Web Serial / native Android.
- **2026-11-29 No support claim without a real print.** Bytes stay `unverified` in code and UI until a debug log shows a successful print. `STATUS.md` is the gate.
- **2026-11-29 Launch order:** web, App Store, Android store (owner request). No pricing decision until drivers are verified.
- **2026-11-29 Face Blend vendors MediaPipe in `vendor/` (about 19 MB, no CDN).** Chosen because automatic face detection was requested; an exception to "no libraries". The store build must bundle it. Pending merge of PR #1.
- **2026-11-30 The picker lists known printers only; the ALL chip lists everything.** Owner request. Filters = name prefixes of every implemented driver + printer-specific services (`AE30`, `AF30`, `18F0`, Niimbot). Generic UART UUIDs (`FFE0`, `FFF0`, `49535343`) are not used as filters, so random gadgets stay out. Stubs (Fichero, MakeID) are not in the filter. Supersedes the old "Bluefy always unfiltered" code (reason never recorded).
- **2026-11-30 Main app auto-detects the model after connect; the dropdown is an override and no longer disconnects.**
- **2026-11-30 Off look = no dither filter only.** Tone sliders, invert, frame and caption still apply (owner request).
- **2026-11-30 Mural defaults to SD** (frames ≤ 1280 px, 20 MP) for iPhone memory; HD stays available. Internal ids stay `pano*`/`fresco` so old `.fotitas` files load.
- **2026-11-30 Heat chip shows only our estimate;** printer-reported values stay in the tooltip until their meaning is verified.
- **2026-12-01 Temperature chip shows °C:** the printer's reading when one exists (MXW01, unverified meaning), else an estimate marked `≈`. Colours: blue < 35, green, orange ≥ 50, red ≥ 60 (guesses). Heat-safe pacing still uses the heat-budget %.
- **2026-12-01 Poster gap = skip, not blank.** The image continues behind each 4 mm joint; strips are always printed edge to edge.
- **2026-12-01 Mod Store hides, never deletes.** Hidden modules stay in the file; hiding Poster resets strips to 1 so it can't keep splitting prints invisibly.
- **2026-12-01 Every release is kept under `versions/Vx.y.z/`** with a list page, so a broken build can be bypassed from the phone.
- **2026-12-01 Print button is a red cut-out in every theme** (owner request); the collage theme tilts it further.
- **2026-12-01 Zine Collage comes in four palettes** (paper, yellow, duotone, cyanotype) sharing one rule set; buttons use a calm hand-cut edge, not a zigzag (owner request).
- **2026-12-01 Bluetooth button sits left of Print** (owner request).
- **2026-12-01 Live is calm (teal by default, themed elsewhere) and never Print red; Bluetooth is always Bluetooth blue** (owner request).
- **2026-12-01 Profiles are device-only (IndexedDB), no server.** Owner asked for login + saved settings/Roll. A static GitHub Pages app cannot sync across devices without a backend; adding one (accounts, uploads) needs the owner's explicit approval per AGENTS.md. The password is a lock on this device, not encryption.
- **2026-12-01 Logo reads FOTITA** (cut-out zine letters, peace-sign O). Code ids, `.fotitas` files and the repo name are unchanged.
- **2026-12-01 Name stays FOTITAS** (owner). Supersedes the "Logo reads FOTITA" line.
- **2026-12-01 Community ships as an on-phone preview behind a pluggable store (`COMM.store`).** Real sharing needs a server (accounts, uploads, moderation, App Store user-content rules: report + block + terms). Owner to choose the backend before anything is uploaded.
- **2026-12-01 Collage cut-out uses no AI model** (flood fill from the top/left/right edges). Person segmentation with a model (e.g. MediaPipe, ~MBs) would need the owner's OK, like Face Blend.
- **2026-12-01 Selfomaton requires a signed-in profile;** the profile password is the exit key.
- **2026-12-01 Memory limit: Safe 200 MB / Balanced 400 MB (default) / Off.** Owner asked for a cap on everything loaded, for stability. 400 MB sits near the iPhone Safari/WebKit canvas ceiling seen in reports (~384 MB on recent devices, 224 MB on older), with photos (not all canvases) making up much of it; Safe leaves room for older iPhones. When full the app shrinks or refuses new pictures, never deletes existing ones. Off is allowed with a warning.
- **Earlier:** dithering stays on the phone; the heat cap defaults to 70%; a file-input camera fallback always exists.
- **2026-12-01 Backend: Supabase (free plan to test).** Owner approved ("Go supabase") after comparing: Supabase free has auth + database + 1 GB file storage with no card; Firebase file storage now needs the pay-as-you-go Blaze plan. Supersedes "Profiles are device-only, no server" for email accounts only; name+password profiles stay device-only.
- **2026-12-01 Cloud sign-in = email one-time code**, not a link (a link opens Safari, not Bluefy). No passwords stored by us. Public name is chosen by the user; the email is never shown.
- **2026-12-01 Synced: settings only (newest wins).** The Roll stays on the device for now (photos are large; free storage 1 GB).
- **2026-12-01 Community posts are public to read without an account;** posting, liking, reporting and blocking need email sign-in. 3 reports hide a post until the owner reviews it. 30 posts/day per person. In-app account deletion included (App Store rule).
- **2026-12-01 supabase-js is bundled in `vendor/` (no CDN)** and loaded only when cloud features are used; the printer app keeps working offline.
- **2026-12-01 Sign-in also accepts the pasted email link** (`verifyOtp` with `token_hash`). Supabase locks template edits without custom SMTP, so the default email has a link, not a code. Typing a code stays supported for when SMTP is added.
- **2026-12-01 Accounts are username + password (V1.5.2), owner request.** Email sign-in failed in practice (built-in Supabase mail hit "email rate limit exceeded"; links open Safari). Supabase still needs an email, so each account uses `<username>@users.baobab-caboy.github.io`, never mailed; "Confirm email" must be off. Username is public (shown on posts); an optional recovery email is private (`recovery` table). Password reset is manual until custom SMTP. Supersedes the email-code and pasted-link sign-in lines.
- **2026-12-03 Help placement (owner request, V1.6.0).** The tab ? sits right after the tab name and is switched in the Profile card; the top ? is the "How FOTITAS works" card (steps, ethos, Reset).
- **2026-12-03 Zoom never crops a Mural or the 3D card (owner request, V1.6.0).** Zoom there only looks closer; the 3D card has its own zoom that crops both eyes identically.
- **2026-12-03 Recommended dither for 3D = Stucki.** Error diffusion follows the picture (matching texture in both eyes); Stucki keeps the most detail at 384 dots. Fixed-grid modes (Bayer, halftone, lines) are discouraged for 3D because the grid reads as a flat plane. Reasoning, not yet confirmed by a printed comparison.

- **2026-12-03 Styling belongs in Profile (V1.7.0 branch).** Theme selection is a personal app preference, not a diagnostic tool; Advanced & Debug should stay focused on diagnostics and printer controls.
- **2026-12-03 Compact mode is optional (V1.7.0 branch).** The default remains the existing vertical module list; compact mode shows two module cards across and visually de-emphasises inactive cards while a module is open.
- **2026-12-03 Keep the existing Zine Studio and add a separate 8-page Zine Maker (V1.7.0 branch).** The optical/sticker/note/QR tools remain available; the booklet editor is a distinct publishing workflow.
- **2026-12-03 First booklet export is a single-sided A4-landscape master (V1.7.0 branch).** Use the classic 8-panel imposition order top row 5–4–3–2 rotated 180°, bottom row 6–7–8–1 upright. A physical fold test is required before calling it print-verified.
- **2026-12-03 Community zines use the existing gift attachment path (V1.7.0 branch).** The post cover is page 1; the gift payload contains eight compressed page images and renders as a faux-edge flipbook. Ordinary photo-gift import must not treat a zine payload as a Roll photo.

- **2026-12-05 Compact mode is on by default (V1.7.1/1.7.2 branch, owner: "the idea is to save space by putting them side by side").** Supersedes the 2026-12-03 "Compact mode is optional" default; the Profile switch can still turn it off.
- **2026-12-05 Keep the logo's mixed cut-out typefaces.** The iPhone problem was the tilt/animation transform clash, not the fonts; the V1.7.1 all-Arial change is reverted.

- **2026-12-06 Cloud + Admin design (proposed, V1.7.3 branch).** Cloud = private Supabase bucket `cloud`, one folder per user, 50 MB each (admins unlimited), only the final image is stored. Admins live in table `admins` (only addable by SQL, never from the app); admin actions go through `admin_*` security-definer functions that check `is_admin()`. Bans stop Community posting and carry a message shown at sign-in. Account list shows no emails.

- **2026-12-08 Beta Lab becomes separate mods (owner, Dec 7 + Dec 8).** Each experiment is its own card in the Mod Store. Finished ones are regular mods; unfinished ones (Morph, Doodle, later Face Blend and the asset library) carry a big BETA label, live in the Mod Store's 🧪 Beta Lab tab and are off until the person adds them. Photomaton is core and not listed. QR / text tags and Time-lapse strip are dropped.
- **2026-12-08 Kid mode unlocks with the FOTITAS account password too** (owner report: the account password did not unlock).
- **2026-12-08 Art Library source:** Tabler Icons (MIT) outline set is vendored as one lazily loaded JSON; brand logos excluded. Lucide / Open Doodles / Open Peeps stay optional via the downloader script.

- **2026-12-01 Gradual platform migration.** Keep the current single-file web app operational; introduce React + TypeScript + Vite and Capacitor alongside it, then migrate tested slices. No big-bang rewrite.
- **2026-12-01 Hybrid, local-first storage.** Printing and creative work must work offline; local data remains the working copy. Cloud sync is optional, private by default, and explicit uploads/publication are separate actions.
- **2026-12-01 Free core for life.** No subscription at launch. The initial paid offer may be a one-time lifetime Pro unlock and optional one-time creative packs; validate platform billing and cross-platform purchase rules before promising portability.
- **2026-12-01 Approved target stack.** React + TypeScript + Vite, Capacitor, Supabase, Stripe (web), RevenueCat (mobile purchase state), Resend, GitHub Actions; Cloudflare R2 only if measured storage/egress costs justify it. Canonical detail: TECHNICAL-ARCHITECTURE.md.
- **2026-11-30 Platform ambition and team-assisted founder role.** Owner selected a serious creative platform direction (not just a small indie utility) and prefers to lead creative/product direction while AI and a team/contractors handle much of execution. This is a strategic ambition, not approval to build every platform layer now; use the evidence gates in `PLATFORM-STRATEGY.md`.
- **2026-12-07 Token budget rules (owner).** Recorded in AGENTS.md "Token budget": tiered start-up reads (AGENTS.md + STATUS only), never read index.html / multi/index.html whole (section map + grep), multi/ scope decided per change, batched work, targeted tests (full suite before release and for printer / heat / safety), screenshots only for visual changes, cp version snapshots, fresh reviewer for big changes, STATUS-only Project mirror. 2026-12-08: section map in index.html, CHANGELOG trimmed (archive in docs/CHANGELOG-ARCHIVE.md).
- **2026-12-08 Art Library folded into Stickers (owner).** Not a mod any more; the Tabler drawings are the Sticker "Library" set and an icon-window tab.
- **2026-12-08 Printer protocol lab (owner).** People can write their own printer profile (generic template driver) and send it for review; accepted ones can become built-in drivers and open protocol notes. Custom profiles stay labelled unverified and use the same heat-safe banding, Dry run and Stop as built-in drivers.
- **2026-12-09 Mods stay on when closed (owner).** Closing a mod's tab never turns it off; a green ON switch replaces the name and is the only off button. No intro text or Stop button inside mods.
- **2026-12-09 ASCII and Morph are not mods any more (owner).** ASCII options live in the ASCII look; Morph was removed.
- **2026-12-09 Real codes only.** QR and barcodes must scan: the decorative QR / barcode in the Sticker QR tab were replaced by real encoders (checked with a decoder in tests).
- **2026-12-09 One print length limit.** 24 000 rows (≈ 3 m) for every print, with or without a frame.
- **2026-12-09 Kid mode world is the grown-up's.** The kid changes filters and takes photos only.
- **2026-12-09 Printer help = report + direct contact.** Unknown printers: the app collects what we can see (picked devices, environment, log) and stores it in `printer_reports`; helpers whose printer we get working get FOTITAS free for life (owner promise).
- **2026-12-09 Printer support policy (owner: "have all those printers accessible ... without me checking them").** FOTITAS offers every printer for which a credible open-source protocol exists, labelled with its evidence (owner-tested / printed by another app / reported / new / no driver). Untested drivers stay labelled unverified in the log and STATUS until a real print; a known printer with no driver gets no bytes. Owner-working paths (M02X, C9 / MXW01) are locked byte-for-byte by `tests/t20.js`; any change to them needs a real print first. Same-dpi heads get the 384 px picture centre-cropped or padded (true millimetres), 300 dpi heads get it resampled.
- **2026-12-09 Heat guard defaults (owner).** Heat budget 500 k dots, cool-down half-life 20 s, cool pause between prints 0 s; Heat-safe stays on by default and shows a red note when it pauses. Evidence: owner long M02X print with the guard off, no problem; printer throttles itself when hot. Supersedes the 200 k / 40 s / 1 s guesses.
