# FOTITAS roadmap

Last updated 2026-11-29. Current: **V1.4 BETA** main app (adds 🎭 Face Blend, see `FACE-BLEND.md`), **MULTI 0.2** fork (phases 1 and 2 implemented there; nothing verified on hardware). Everything below is untested on hardware until marked verified.

## Now: verification (blocks everything else)

1. Phomemo M02X: print test, confirm bit order and heat on the real unit. Paste the debug log back.
2. Cat/MXW01 (JEPEErbz C9): connect, dump services, check for characteristic `AE03`. Then run the MXW01 sequence in dry-run mode, then real.
3. Confirm what "doesn't work" on the live Pages site (version label + debug log).

## Main app: Face Blend (DONE in V1.4, desktop-Chrome tested only)
- Automatic: MediaPipe Face Landmarker vendored in `vendor/mediapipe/`, plus Delaunay triangle warp and cross-dissolve. Details in `docs/FACE-BLEND.md`.
- OPEN: test in Bluefy on the iPhone (download, WASM, speed); Poisson seamless edge for the face-only modes; store A/B and the slider in Roll items; verify the model checksum against Google's own download.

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

## Rules for every driver

- Mark guessed bytes `unverified` in code and in the UI.
- One test per driver in `tests/` using fake BLE devices (as `t11.js`).
- Log service/characteristic UUIDs and all bytes sent and received.
- Do not claim support in the README until a unit has printed from the debug log.

## Store port plan (App Store + Google Play), added 2026-11-29
Web/Bluefy stays the test bed. Keep every step store-ready.

**Reach by platform** (sources in the 2026-11-29 chat; verify on device)
| Printer link | Web, iPhone (Bluefy) | Web, Chrome Android/desktop | Native iOS | Native Android |
|---|---|---|---|---|
| BLE (cat, Phomemo M02X/M110, Niimbot, BLE ESC/POS) | yes | yes | yes | yes |
| Classic SPP/RFCOMM (Peripage, Paperang, many POS) | no | possible via Web Serial over Bluetooth (needs OS pairing first), untested | no, unless MFi | yes (native RFCOMM, not yet checked) |

**Plan**
1. Transport layer: drivers talk to `{connect, write, notify, disconnect}`, never to `navigator.bluetooth`. Backends: WebBluetooth (now), Capacitor BLE (stores), Serial (Classic on Chrome/Android). Today Web Bluetooth is called directly in the file (8 places in multi).
2. Core vs UI split: pipeline + drivers + transport become modules; the 12-module BETA lab stays UI. Web release keeps one inlined file; the store build needs a build step (relaxes the "no build tools" rule for the store branch only).
3. Wrap with Capacitor (iOS + Android): camera permission, BLE permission strings, file share. Plugin `@capacitor-community/bluetooth-le` is BLE only.
4. Android Classic: custom plugin or Web Serial in the wrapped view. iOS Classic: out; use the ESP32 bridge.
5. Store risks: Apple may reject a thin web wrapper; keep real native features (BLE, share, camera). Verify each driver on hardware before charging.
