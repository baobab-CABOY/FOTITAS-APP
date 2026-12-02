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

- **2026-12-01 Gradual platform migration.** Keep the current single-file web app operational; introduce React + TypeScript + Vite and Capacitor alongside it, then migrate tested slices. No big-bang rewrite.
- **2026-12-01 Hybrid, local-first storage.** Printing and creative work must work offline; local data remains the working copy. Cloud sync is optional, private by default, and explicit uploads/publication are separate actions.
- **2026-12-01 Free core for life.** No subscription at launch. The initial paid offer may be a one-time lifetime Pro unlock and optional one-time creative packs; validate platform billing and cross-platform purchase rules before promising portability.
- **2026-12-01 Approved target stack.** React + TypeScript + Vite, Capacitor, Supabase, Stripe (web), RevenueCat (mobile purchase state), Resend, GitHub Actions; Cloudflare R2 only if measured storage/egress costs justify it. Canonical detail: TECHNICAL-ARCHITECTURE.md.
