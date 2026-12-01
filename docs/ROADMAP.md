# FOTITAS roadmap

Last updated 2026-11-30. Current: **V1.3.3 BETA** main app (V1.3.2 drivers + filtered picker; V1.3.3 detection fix, tab reorg, Mural SD/HD, Zine stickers; new drivers unverified), **MULTI 0.2** fork (phases 1 and 2 implemented there; nothing verified on hardware). Everything below is untested on hardware until marked verified.

Related docs: `STATUS.md` (what is verified), `STORE-PORT.md` (App Store + Google Play plan), `FACE-BLEND.md` (arrives with PR #1), `DECISIONS.md`, `PRINTER-PROTOCOLS.md`, `MARKET-AND-TEST-PRINTERS.md`, `INCOME-ROADMAP.md` (market evidence and conservative first-revenue baseline), `PLATFORM-STRATEGY.md` (platform business strategy, expanded financial scenarios, acquisition and 36-month product roadmap).

## Order of work
1. **Prove the core:** real-print verification, first-print onboarding and reliability. 2. **Validate demand:** landing page, 30 interviews, 300 qualified signups and creator experiments. 3. **Monetise Studio:** free core, Pro and a small audited creative library. 4. **Grow repeat use:** packs and membership only when recurring value is proven. 5. **Expand reach:** native iOS/Android after demand and transport/hardware gates. 6. **Build the platform:** curated creators, organisations and manufacturer partnerships. See `PLATFORM-STRATEGY.md` for stage gates and financial assumptions. Engineering details below remain subordinate to these product gates.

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
