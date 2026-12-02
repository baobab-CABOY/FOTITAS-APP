# FOTITAS roadmap

Last updated 2026-12-01. Current: **V1.4.1 BETA** main app (memory limit switch Safe / Balanced / Off; V1.4.0 Community preview, Collage mod, Selfomaton, help cards; V1.3.7 device-only profiles with saved settings + Roll, 17 themes, temperature chip, new logo, poster tap/SD/gap fix, Mod Store beta; new drivers unverified; every build kept under `versions/`), **MULTI 0.2** fork (phases 1 and 2 implemented there; nothing verified on hardware). Everything below is untested on hardware until marked verified.

Related docs: `STATUS.md` (what is verified), `STORE-PORT.md` (App Store + Google Play plan), `FACE-BLEND.md` (arrives with PR #1), `DECISIONS.md`, `PRINTER-PROTOCOLS.md`, `MARKET-AND-TEST-PRINTERS.md`, `INCOME-ROADMAP.md` (pricing, projections and route to revenue), `TECHNICAL-ARCHITECTURE.md` (approved cross-platform architecture and M1).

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


## Community (new, V1.4.0 preview)
- OPEN (owner decision): pick a backend for real sharing (e.g. Supabase or Firebase: accounts, image storage, likes, reports, moderation queue), privacy page + terms, block user. Store rules require report + block for user content.
- Selfomaton will grow: more modes, print counter, guest gallery, QR to send the digital copy.

## Order of work
1. Verify (below). 2. Buy and verify one printer per remaining driver. 3. Transport layer, then port the registry into the main app (**started in V1.3.2**: `BT` object + four drivers + filtered picker; MULTI slots still use the unfiltered picker; Fichero/MakeID stubs not ported). 4. More drivers (phases 3-4). 5. ESP32 bridge (phase 5). 6. Store port (`STORE-PORT.md`).

## Now: verification (blocks everything else)

1. Phomemo M02X (owner reports it works): run MULTI 0.2 in dry run, then real; paste the debug log.
2. Cat/MXW01 (JEPEErbz C9, owner reports it works): dump services, check for `AE03`, then MULTI 0.2 dry run, then real.
3. Confirm what "doesn't work" on the live Pages site (version label + debug log).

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
