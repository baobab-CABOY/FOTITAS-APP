# FOTITAS: printer models and protocols (research report)

Date: 2026-11-29. Sources are public reverse-engineering projects and vendor docs (listed at the end).
**Nothing here is hardware-verified by us.** Status column: `app` = already in FOTITAS (still to verify on hardware), `doc` = vendor-documented, `RE` = community reverse-engineered, `none` = no public protocol found.

## 1. The hard constraint: what a browser can reach

Web Bluetooth (Bluefy on iPhone, Chrome on Mac) speaks **BLE GATT only**. It cannot open Classic Bluetooth SPP/RFCOMM, USB (except WebUSB on desktop Chrome), or raw TCP port 9100.
So every printer falls into one of four buckets:

| Bucket | Meaning | Example |
|---|---|---|
| A. BLE, works in Bluefy | GATT service we can write to | Cat/GB0x, MXW01, Phomemo M02X, Niimbot, Instax Link, Zebra BLE, Star SM-L, Brother (BLE models), Dymo LT-200B |
| B. Classic SPP only | Not reachable from the browser | Paperang (all), Phomemo older models, most cheap "58 mm POS" printers on SPP |
| C. Wi-Fi / LAN | Needs a bridge (ESP32 or small server), not the browser | Brother QL via TCP 9100, Epson TM, Zebra ZD, Canon SELPHY |
| D. USB | WebUSB on desktop Chrome only, never iPhone | Brother QL, Dymo LabelWriter |

The ESP32-S3 bridge already planned in the project is the escape hatch for buckets B, C and D.

## 2. Protocol families (what a driver actually has to speak)

| ID | Family | Framing | Transport | Status |
|---|---|---|---|---|
| F1 | **Cat / GB0x / MX0x / YT01** (Yintibao) | `51 78 cmd 00 lenLo lenHi payload crc8 FF`, CRC-8 poly 0x07 over payload only. Service `AE30`, write `AE01`, notify `AE02`. 384 px = 48 bytes/row, LSB = leftmost pixel, 1 = black. Flow control: notify cmd `AE`, `0x10` = buffer full, `0x00` = resume. | BLE | app (unverified on our unit) |
| F2 | **MXW01** (cat, Fun Print app, likely our C9) | `22 21 cmd 00 lenLo lenHi payload crc8 FF`. Same service `AE30`. Commands on `AE01`, replies on `AE02`, **image rows on `AE03`**. Cmds: `A1` status, `A2` intensity, `A9` print request `[rowsLo rowsHi 30 mode]` (mode 0 = 1 bpp, 2 = 4 bpp), `AD` flush, `AA` print-complete notify. Sequence: status, intensity, print request (wait ack), rows to AE03, flush, wait `AA`. Rows: 48 B (1 bpp) or 192 B (4 bpp, 16 grays); jobs under 90 rows are padded; one central connection only; sleeps after ~5 min. `A1` status reply: byte 9 battery %, byte 10 temperature (°C per public notes), byte 12 error flag, byte 13 error code; main app polls it every 30 s when idle (V1.3.4). | BLE | app (unverified) |
| F3 | **Phomemo ESC/POS-like** (M02, M02S, M02X, T02, M04S, M110, M120, M220, D30) | `1B 40` init, `1F 11 xx` media, `1D 76 30 00 wLo wHi hLo hHi` raster, `1F F0` footer. M110 adds `1B 4E 0D` speed / `1B 4E 04` density. Service `FF00`, write `FF02` (some models notify on `FF03`). Widths: 384 px (M02 family, 48 B), 576 px (M04S/T04 class), M110 = label widths. | BLE (new) / SPP (old) | app (M02X primary) |
| F4 | **Niimbot** (D11, D110, B1, B21, B18, ...) | `55 55 cmd len data xor AA AA`. Service `E7810A71-73AE-499D-8C15-FAA9AEF0C3F2`, char `BEF8D6C9-9C21-4C9E-B632-BD58C1009F9F` (notify + write-no-response). Image sent per row with commands `85/83/84`-style row packets, start/end page + start/end print. Web library NiimBlueLib exists. Note: Web Bluetooth needs the service UUID in `optionalServices` up front. | BLE (+SPP on some) | RE, well documented |
| F5 | **Fichero / AiYin D11s** (LuckPrinter SDK) | Own command set; 96-dot head at 203 dpi, 14 mm labels, BLE. | BLE | RE (GitHub `0xMH`, Stickler app) |
| F6 | **MakeID L1** | BLE service `ABF0` with `ABF1/ABF2`; payload encoding not understood. | BLE | partial RE |
| F7 | **Marklife / generic label** (protocol 0x1F and legacy 0x10) | Own framing, JS kit on npm (`marklife-label-printer-web-kit`). | BLE | RE |
| F8 | **Generic BLE ESC/POS receipt** (GOOJPRT, Munbyn, Rongta, Xprinter, HPRT, PSF588, "Thermal Printer"...) | Plain ESC/POS bytes, raster `GS v 0`. Common service/char pairs seen in the wild: `18F0` / `2AF1`; `49535343-FE7D-4AE5-8FA9-9FAFD205E455` / `49535343-8841-43F4-A8D4-ECBE34729BB3`; `E7810A71-...` / `BEF8D6C9-...`; `FF00` / `FF02`. Chunk to the negotiated MTU. | BLE | doc (ESC/POS), UUIDs RE |
| F9 | **Epson ESC/POS (TM-m30II/III, TM-P20II/P80II, TM-m50)** | Standard Epson ESC/POS, `GS v 0` or `GS ( L` graphics. Bluetooth Classic on most; BLE supported on TM-m30II and the TM-P series per the ePOS SDK. Vendor says use the ePOS SDK. | BLE on some, Classic on others | doc |
| F10 | **Star (SM-L200/L300, mC-Print2/3)** | StarPRNT / Star Line Mode (not ESC/POS by default). SM-L200/L300 are BLE for iOS. Raster command in StarPRNT manual. | BLE (SM-L), Classic (others) | doc |
| F11 | **Zebra Link-OS (ZQ110-630, ZD421/621)** | ZPL / CPCL text commands. BLE "Parser Service" `38EB4A80-C570-11E3-9507-0002A5D5C51B` (serial-like pipe). Web Bluetooth demos exist; BLE is slower than SPP. Images via `~DG` / `^GF`. | BLE | doc |
| F12 | **Brother QL / PT / RJ / PJ** | Raster Command Reference (public PDFs): `1B 69 61 01` raster mode, `1B 40` init, raster lines `67 00 nn`. BLE "Parser Service" `A76EB9E0-F3AC-4990-84CF-3A94D2426B2B` on mobile models (e.g. PJ-883, RJ-3230B). QL-820NWB / PT-P910BT: Classic SPP, Wi-Fi, USB. | BLE (few), else C/D | doc |
| F13 | **Dymo LetraTag LT-200B** | BLE only. Service prefix `BE3DD650`, TX `...651`, notify `...652`, short cmd `...653`. 9-byte job header `FF F0 12 34 len32 sum8`, 500-byte body chunks, 32 head rows. | BLE | RE (unverified in places) |
| F14 | **Instax Link (Mini / Square / Wide)** | Sends a **JPEG** (not 1-bit) over BLE in chunks with per-chunk acks. Sizes: Mini 600x800, Square 800x800, Wide 1260x840, about 105 KB max. Web app already exists (instax-link-web) so Web Bluetooth works. | BLE | RE |
| F15 | **PeriPage A6/A6+/P21** (A9, A40, P10 likely) | `10 FF 10 00 d` density, `10 FF FE 01` start, zeros, `GS v 0`, `1B 4A 60` feed, `10 FF FE 45` end. BLE: write FF02, replies FF01, flow control FF03 (`01 n` = n more writes, `02 lo hi` = biggest write). Corrected 2026-12-22: it was listed as Classic only; three open-source projects print over BLE. Some old units may still be Classic only. | BLE + SPP | RE, driver `src/app/peripage.js`, unverified |
| F16 | **Paperang P1/P2/T1** | Packet `02 cmd pkt# lenLo lenHi data crc32 03`, custom CRC32 seed `0x35769521`, 384 px (P2 USB = 576). Mostly SPP; one Web Bluetooth P1 demo exists (Val Town). | SPP (BLE P1 variant claimed) | RE, unclear |
| F17 | **ZINK photo printers (HP Sprocket, Canon Ivy/Zoemini, Polaroid Zip/Hi-Print, Kodak Mini)** | Own protocols. Sprocket 200: BLE and RFCOMM share a command layer with different framing (wiki by olie.xdev). Kodak/Prinics: SPP or Wi-Fi. Colour print, not 1-bit. | mixed | RE, partial |
| F18 | **Generic Windows/CUPS/AirPrint/IPP printers (HP, Canon, Epson inkjets, Brother laser)** | No Bluetooth GATT. Only reachable via the OS print dialog (share sheet) or a bridge. | none | out of scope for the browser |

## 3. Model list

Legend, "FOTITAS": **MULTI 0.2** = driver exists in the multi fork (unverified on hardware); **stub** = recognised, refuses to print because the protocol is not documented anywhere we could read; **bridge** = needs the ESP32 bridge; **planned** = roadmap phase.

### PART A. MINI THERMAL BLUETOOTH PRINTERS (the focus)

**A1. Pocket "cat" photo/sticker printers (384 px, 58 mm paper)**

| Model(s) | Family | Transport | FOTITAS |
|---|---|---|---|
| Cat GB01, GB02, GB03, GT01, YT01, MX05, MX06, MX08, MX10, X6, X6h and generic "cat printer" | F1 (51 78) | BLE | MULTI 0.2 `gb0x` |
| MXW01 / Fun Print units (your JEPEErbz C9 is probably one) | F2 (22 21, rows on AE03) | BLE | MULTI 0.2 `mxw01` (main app too) |
| Phomemo M02, M02S, **M02X**, M02 Pro, T02 | F3 | BLE (new firmware) | MULTI 0.2 `m02x` (main app too) |
| Phomemo M04S, T04 (wider head, 576 px assumed) | F3 | BLE | planned |
| PeriPage A6, A6+, P21, others | F15 | BLE (FF00) | `peripage`, unverified |
| Paperang P1, P2, T1, Miaomiaoji | F16 | Classic SPP (BLE on one P1 variant, unclear) | bridge |
| Generic "mini photo printer" with no documented protocol | unknown | unknown | none |

**A2. Pocket label makers (small head, labels instead of 58 mm roll)**

| Model(s) | Family | Transport | FOTITAS |
|---|---|---|---|
| Niimbot D11, D110, D101 (96 px), B1, B21, B203, B3S (384 px), B18 | F4 | BLE (some SPP) | MULTI 0.2 `niimbot` (head width by name, override in UI) |
| Phomemo M110, M120, M220 | F3 | BLE | MULTI 0.2 `m110` |
| Phomemo D30, P12 | F3 variant | BLE | planned |
| Fichero D11s / AiYin D11 (LuckPrinter SDK) | F5 | BLE | **stub** (bytes not readable) |
| MakeID L1 (ABF0/ABF1/ABF2) | F6 | BLE | **stub** (payload encoding not understood) |
| Marklife P11/P15 | F7 | BLE | planned |
| Dymo LetraTag LT-200B | F13 | BLE | planned |

**A3. Cheap generic BLE receipt minis (58 mm, ESC/POS)**

| Model(s) | Family | Transport | FOTITAS |
|---|---|---|---|
| GOOJPRT PT-210 / MTP-II, Munbyn, Rongta RPP, Xprinter, HPRT, Netum, PSF588, "Thermal Printer" | F8 | BLE (many are SPP only) | MULTI 0.2 `escpos` |

### PART B. OTHER CATEGORIES

**B1. Portable receipt / POS printers**

| Model(s) | Family | Transport | FOTITAS |
|---|---|---|---|
| Epson TM-m30II/III, TM-m50, TM-P20II, TM-P60II, TM-P80II | F9 | BLE on some, Classic on others | planned (phase 3) |
| Star SM-L200/L300, SM-S220i/S230i, SM-T300/T400, mC-Print2/3 | F10 | BLE (SM-L), else Classic/LAN | planned |
| Zebra ZQ110-ZQ630, QLn | F11 | BLE parser service or Classic | planned |
| Citizen CMP-20/30, CT-S310; Bixolon SPP-R200/R310 | ESC/POS or vendor | mostly Classic/LAN | not researched |
| Desktop receipt: Epson TM-T20/T88, Star TSP100/650 | F9/F10 | USB/LAN | bridge |

**B2. Label printers (desk and industrial)**

| Model(s) | Family | Transport | FOTITAS |
|---|---|---|---|
| Brother PT-P710BT, PT-P910BT, PT-E310BT, PT-E560BT | F12 | BLE on few, mostly Classic/USB | planned |
| Brother QL-820NWB, QL-800/810W/1100/1110NWB | F12 | Classic/Wi-Fi/USB | bridge |
| Dymo LabelWriter 550/5XL | Dymo LW | USB/LAN | bridge |
| Zebra ZD421/ZD621 | F11 | USB/LAN/BLE | planned / bridge |

**B3. Instant-film and ZINK photo printers (colour, not 1-bit)**

| Model(s) | Family | Transport | FOTITAS |
|---|---|---|---|
| Instax Mini Link / Link 2 / LiPlay, Square Link, Wide Link | F14 (JPEG) | BLE | planned (phase 4) |
| HP Sprocket, Canon Ivy / Zoemini, Polaroid Zip / Hi-Print, Kodak Mini / Step | F17 | BLE/SPP/Wi-Fi mixed | planned, later |

**B4. Full-size office printers (HP, Canon, Epson, Brother inkjet and laser)**
No Bluetooth GATT. Only through the iOS share sheet / AirPrint, or an ESP32/server bridge to IPP. No driver planned.

## 4. How the app should pick a driver

1. User taps Connect. Main app V1.3.2: `requestDevice` with name-prefix + service **filters** for every implemented driver (ALL chip = `acceptAllDevices: true`), plus an `optionalServices` list that contains every service UUID from the table above (needed up front or Web Bluetooth blocks discovery).
2. After connect, read the primary services and match:
   - `AE30` + characteristic `AE03` present -> MXW01 (F2); `AE30` without `AE03` -> Cat (F1)
   - `FF00` -> Phomemo (F3) (split models by name: M02X, M110, D30...)
   - Niimbot UUID -> F4; `ABF0` -> F6; `BE3DD650...` -> F13; `38EB4A80...` -> F11; `A76EB9E0...` -> F12; `18F0`, `49535343...` -> F8 generic ESC/POS
   - INSTAX name prefix -> F14
3. Name-prefix table as a hint and tie-breaker; **always** a manual driver override in the UI.
4. Every driver implements `{ name, widthPx, connect(), printBitmap(mono,w,h), disconnect() }` plus `caps` (`maxWidth`, `grayBits`, `color`, `labelMode`, `needsJpeg`).

## 5. Things we cannot do (and the workaround)

| Problem | Workaround |
|---|---|
| Classic SPP printers (Paperang, old Phomemo, most cheap POS) | ESP32-S3 bridge with Classic BT, or pair in iOS settings and print via a native app (not planned) |
| Wi-Fi / LAN printers (Epson TM, Brother QL, Zebra ZD) | Bridge that forwards raw bytes to TCP 9100; app just sends bytes over HTTP/WebSocket |
| USB printers | WebUSB works on desktop Chrome only; not iPhone |
| Color ZINK / instant film | Driver must send a JPEG/color image, not 1-bit; separate pipeline output |
| Protocol bytes unverified | Every driver ships with a "dry run" that logs bytes without printing, plus a hex-dump to paste back |

## 6. Verification rules (project policy)

- Anything marked RE is a community finding, not a spec. We mark it `unverified` in code and UI until a real unit confirms it from the debug log.
- Never request maximum heat; some cat models appear to do thermal control in the app, with no safeties on the printer (Joepie91 notes). Cap intensity and add cool-down pauses.
- Cat/MXW01 printers accept **one** BLE central at a time. Close the vendor app first.

## 7. Sources

Licence of every repository used: §13.1.

- Cat/GB0x protocol: werwolv.net/blog/cat_printer; parzivail.github.io/ble-thermal-printer; codeberg.org/joepie91/cat-printer-protocol; github.com/faijdherbe/catprinter; github.com/NaitLee/Cat-Printer
- MXW01: github.com/guillorrr/catprinter; github.com/jeremy46231/MXW01-catprinter (PROTOCOL.md, not fetched directly); github.com/matheisenheim/agodeo-web-printer; github.com/mrinalghosh/thermo
- Phomemo: github.com/vivier/phomemo-tools; github.com/sgrankin/phomemo (M02X, PacketLogger from iOS); pyphomemo (FF02, 128-byte chunks)
- Niimbot: printers.niim.blue (connecting, protocol); multimote.github.io/niimbluelib
- Fichero/AiYin: hackaday.com/2026/03/09; github.com/JulianLorenzon/stickler
- PeriPage over BLE: github.com/elkusbry/peripage-tool (capture of the official iPhone app), github.com/aaa4xu/peripage, github.com/Techbrunch/peripage-p21, github.com/ouor/my-bt-printers, github.com/amirb401/periprint. Over Classic (same commands): github.com/eliasweingaertner/peripage-A6-bluetooth and github.com/Dibyakshu/peripage-kotlin-bluetooth-printer (both from the owner), github.com/bitrate16/peripage-python, TiMini-Print pull request 54 (A40). Only protocol facts used, no code copied. Paperang: pypi.org/project/paperang-p2-lib, github.com/tinyprinter/python-paperang
- Dymo LT-200B: thermal-label.github.io/letratag/protocol/letratag-bt
- Instax: github.com/javl/InstaxBLE; github.com/linssenste/instax-link-web; github.com/dgwilson/ESP32-Instax-Bridge
- ZINK: lilting.ch HP Sprocket 200 articles; gist oldmud0 (Kodak/Prinics)
- Brother: support.brother.com command reference pages and FAQ (BLE Parser Service)
- Zebra: Link-OS Bluetooth LE AppNote (Parser Service UUID); developer.zebra.com Web Bluetooth threads
- Star: star-m.jp StarPRNT SDK pages (SM-L200/L300 BLE)
- Epson: ePOS SDK model lists (BLE on TM-P20II etc.), TM-m30II technical reference
- Generic BLE receipt UUIDs: WebBluetoothCG printer demo; b4x.com BLE mini printer threads


## 8. Newly identified family: Polono PM290C / PM290 (2026-12-02)

| Model | Radio evidence | FOTITAS status |
|---|---|---|
| PM290C | FCC test report identifies Bluetooth LE 1M; GATT UUIDs not published in reviewed material | Not implemented; not hardware-tested |
| PM290 | Separate FCC filing from same OEM; RF test material reports BLE and Bluetooth Classic/EDR | Not implemented; do not assume same transport as PM290C |

OEM: Zhongshan Polono Electronic Technology Co., Ltd. Consumer listings include ETIKEZ and generic/private-label branding. The Labelnize support portal lists PM290C, PM290, PM240C and PM240 as separate models.

PM290C is a 54 mm adhesive thermal-paper printer in product listings. Its vendor/app ecosystem is Labelnize. Public sources reviewed do not disclose its GATT service/characteristic UUIDs or print command framing. Do not classify it as Phomemo ESC/POS, Niimbot, MXW01, or generic ESC/POS without packet evidence.

Candidate investigation steps:
1. Capture BLE advertisements and GATT services/characteristics from the physical PM290C.
2. Record manufacturer/app version and exact device label; retail listing names alone are not enough.
3. Capture a Labelnize print session (connection, writes, notifications) and compare with a controlled FOTITAS test.
4. Determine raster width, bit order, row framing, acknowledgements, chunk size and pacing from observed traffic.
5. Real-print verify before changing docs/STATUS.md or claiming support.

Sources: https://fccid.io/2BQIW-PM290C ; https://device.report/m/774ce12bf9a5cfd4b203113a6c2e017255d3007848f9c429da738262607337e9 ; https://labelnize.com/pages/support ; https://fccid.io/2BQIWPM290

## 9. Existing printer software and reusable protocol libraries (2026-12-02)

**Key finding: reuse the ecosystem instead of implementing every print language from scratch.** Existing apps demonstrate broad support for common command sets, and open-source libraries can supply encoders/transports. They do not automatically unlock every proprietary pocket printer: device-specific BLE GATT access, packet framing, acknowledgements and pacing may still need a small adapter/reverse-engineering effort.

### Existing apps (compatibility references, not code dependencies)

- **RawBT (Android):** generic raw-print service for Bluetooth, USB (where supported), Ethernet/Wi-Fi; documents graphics commands such as GS v 0, Epson ESC * 33, Star commands, and explicitly mentions Paperang, Peripage and cat/Panda photo printers. Strong practical test/reference app, but its model/command support does not prove FOTITAS can send the same bytes over BLE or on iOS. https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter
- **PrintHand (Android + iOS):** broad mobile printing app claiming support for thousands of models over Wi-Fi, Bluetooth and USB, using standard protocols and model support lists. Useful for checking whether a printer is already supported by a general-purpose app; not a reusable open protocol implementation. https://m.printhand.com/faq.php?lang=en
- **Labelnize:** PM290C's vendor app ecosystem; currently the documented route for the PM290C. It is a model-family app, not evidence of a public protocol. https://labelnize.com/pages/support

### Reusable code (shortlist)

| Project | What it gives FOTITAS | Limitation / fit |
|---|---|---|
| [escpos-web-print](https://github.com/hamzaabamboo/escpos-web-print) | Small browser-side ESC/POS raster encoder + paced Web Bluetooth/Web Serial/WebUSB output; canvas to 1-bit raster | Best lightweight web prototype for standard ESC/POS; does not solve proprietary BLE protocols; verify maintenance/licence before adoption |
| [ble-pos-printer](https://github.com/Ashurali/pos-printer) | Browser BLE manager with ESC/POS + TSPL modes, device profiles, auto-detect wizard and chunked writes | Interesting transport/profile reference; verify package maturity, licence and real-device coverage before depending on it |
| [DantSu/ESCPOS-ThermalPrinter-Android](https://github.com/DantSu/ESCPOS-ThermalPrinter-Android) | Established Android ESC/POS library for Bluetooth, TCP and USB; MIT; tested printer list | Native Android only; good future Android adapter, not a cross-platform core |
| [Mini Print Studio](https://github.com/shubhambelbase/mini-print-studio) | Existing local-first web + Python backend for iPrint SC03h family; includes a reverse-engineered proprietary BLE protocol and ESC/POS/TSPL components | Valuable example of a printer-family adapter and protocol documentation; desktop/local backend architecture, not directly an iOS Bluefy solution |
| [bt-printer-js](https://github.com/bbarreto/bt-printer-js) | Browser-oriented BLE ESC/POS package with image/text/barcode/QR building and status features | Standard ESC/POS scope; assess source, licence and tested device coverage before adoption |

### Platform constraint

Web Bluetooth is BLE GATT only and has limited browser availability. Native Safari on iOS does not support Web Bluetooth; FOTITAS's current iPhone route relies on Bluefy. Android native code can additionally access Bluetooth Classic SPP; the planned ESP32 bridge remains the most portable way to reach Classic-only printers from iPhone/web. A future native iOS/Android app can provide platform-specific transports behind the same driver interface.

### Recommended FOTITAS architecture

1. **Keep one internal print-image pipeline:** render and dither the creative output once into a canonical monochrome bitmap (or richer canonical raster when needed).
2. **Reuse encoders by command language:** ESC/POS first; evaluate TSPL, ZPL/CPCL and StarPRNT only when product scope/hardware justifies them. Do not treat these languages as interchangeable.
3. **Keep transports separate:** Web BLE, native BLE, Android Classic SPP, USB/LAN and ESP32 bridge each implement the transport contract; drivers do not call platform APIs directly.
4. **Add thin device-family adapters only where needed:** proprietary Phomemo, Niimbot, MXW01, Cat/GB0x, Paperang, Peripage and PM290C protocols remain their own families unless packet captures prove compatibility.
5. **Maintain evidence-based device profiles:** model aliases, transport, service/characteristic UUIDs, print language, raster width, bit order, chunk size, pacing, flow control, status support and verification state. Auto-detection must allow manual override.

**Priority:** prototype escpos-web-print against a known BLE ESC/POS unit, compare with FOTITAS's current ESC/POS driver, then decide whether to reuse its encoder/transport or only its test ideas. In parallel, test RawBT/PrintHand as end-user compatibility references. Do not add dependencies to the single-file web app until a measured benefit is clear. No library/app in this shortlist has been tested with FOTITAS hardware in this research pass.

Sources: https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter ; https://m.printhand.com/faq.php?lang=en ; https://github.com/hamzaabamboo/escpos-web-print ; https://github.com/Ashurali/pos-printer ; https://github.com/DantSu/ESCPOS-ThermalPrinter-Android ; https://github.com/shubhambelbase/mini-print-studio ; https://github.com/bbarreto/bt-printer-js ; https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API ; https://caniuse.com/web-bluetooth


## 10. Deep dive: reusable printer databases and driver ecosystems (2026-12-09)

### Executive finding

The strongest reusable hardware catalogue found is **OpenTLP Table of Hardware**. Its public export is CC0-1.0 and its original driver code is MIT. It is a structured, source-linked catalogue, not a universal guarantee of working printers: at research time it listed 161 devices and 18 protocol families, but only 3 devices were marked verified. Many OpenTLP drivers are explicitly experimental. Use it as a high-value source of model aliases, protocol metadata and leads; do not copy its support labels into FOTITAS as verified.

- Main repository (MIT code): https://github.com/opentlp/opentlp
- Hardware catalogue source: https://github.com/opentlp/table-of-hardware
- Searchable catalogue: https://opentlp.github.io/table-of-hardware/
- Machine-readable device export (CC0): https://opentlp.github.io/table-of-hardware/devices.json
- Machine-readable protocol-family export (CC0): https://opentlp.github.io/table-of-hardware/families.json
- Hardware package / source records: https://github.com/opentlp/opentlp/tree/main/packages/hardware
- Core driver package: https://github.com/opentlp/opentlp/tree/main/packages/core/src/drivers

The catalogue schema records model IDs, brand/model, aliases and rebrands, protocol family, transport, print width, DPI, media, BLE UUIDs/name patterns, source evidence and per-project support level. It is the closest match found to a reusable printer registry. Its data website explicitly says IDs are permanent, JSON is the integration contract, and data is CC0.

### Best codebases to inspect or reuse

| Project | Useful material | Licence / evidence / fit |
|---|---|---|
| [OpenTLP](https://github.com/opentlp/opentlp) | Broad TypeScript driver ecosystem: Cat/Tiny, Cat V5X/V5G/V5C, Phomemo M02/M-series/DQ/M110/P12, Niimbot, Marklife, PeriPage raw GS v 0, Nelko, Funny LX, Orgsta; transport abstraction and hardware catalogue | MIT code; separate CC0 catalogue. 161 catalogue entries / 18 protocol families / 3 verified at research time. Many drivers experimental. Best overall source to study and selectively port. |
| [Photoboot](https://github.com/marijnvandevoorde/photoboot) | Browser TypeScript Web Bluetooth printer drivers, model registry, automatic detection, BLE chunking/reconnect logic, fake-printer tests; particularly close to FOTITAS's current browser/Bluefy setup | MIT. Maintainer says real-hardware development/testing is on Phomemo P2S; most other listed printer models are marked as protocol-derived but not yet tried. Strong code reference, not a verified 20-model matrix. |
| [thermal-label/labelife](https://github.com/thermal-label/labelife) | TypeScript TSPL-II and vendor-extended ESC/POS drivers; around 95 Aimo/Quyin OEM label-printer models across Phomemo, Munbyn, Wagtail, 123inkt and rebrands; Web Bluetooth, Web Serial, WebUSB and Node transports | MIT. Its published coverage table marks all 95 devices untested at research time. Valuable protocol/architecture source for the OEM label-printer family, not proof of compatibility. |
| [thermal-label](https://github.com/thermal-label) | Modular TypeScript contracts/transports and 83-device Brother, DYMO and Marklife registry, including protocol references and a browser verification harness | MIT. Useful for future label-printer expansion and a good model for evidence collection; less focused on photo-pocket printers. |
| [MeowPrinter](https://github.com/elyez-dev/MeowPrinter) | Python BLE driver, web UI, Android packaging and model-specific workarounds for GB/GT/YT/MX cat printers | Useful Cat-printer protocol reference; narrower scope than OpenTLP. Inspect exact model claims and tests before porting. |
| [Phomemo M02X Go driver](https://github.com/sgrankin/phomemo) | Exact M02X protocol, GATT writes, packet construction, print completion/status; README says M02X is verified and differs from older M02/M02 Pro/M02S/T02 family | MIT. Real-hardware M02X evidence; Go/macOS/Linux implementation, so use as a protocol reference rather than a browser driver. |
| [Phomemo M02 Pro Python driver](https://github.com/s04/phomemo) | M02 Pro BLE protocol, raster, status, cancel and completion handling | MIT. M02 Pro is hardware-tested; M02S/M02/T02 are listed as untested. Do not confuse with the distinct M02X protocol. |
| [Phomymo](https://github.com/transcriptionstream/phomymo) | Browser Web Bluetooth/WebUSB implementation and a built-in Phomemo model registry; useful code for Phomemo models and label editing | The README says iOS is not supported; Chromium only. Phomemo-only, not a general database. |
| [Cat Printer project index](https://github.com/JJJollyjim/catprinter) | Central index of cat-printer reverse-engineering projects, protocol write-ups and platform implementations | Research map rather than a driver/database. Helpful for finding independent corroboration. |
| [ESC/POS Printer DB](https://github.com/receipt-print-hq/escpos-printer-db) | Structured capabilities database for conventional ESC/POS receipt printers | CC-BY-4.0; ESC/POS only. Does not cover proprietary pocket-photo printer families such as Cat, Phomemo M02X, Paperang or PeriPage. |
| [DantSu Android ESC/POS](https://github.com/DantSu/ESCPOS-ThermalPrinter-Android) | Mature Android ESC/POS implementation for Bluetooth Classic, TCP and USB | MIT; Android-specific. Useful for a future native Android ESC/POS adapter, not the current Bluefy path. |
| [KevinGong Swift Printer](https://github.com/KevinGong2013/Printer) | Swift ESC/POS encoder and BLE/TCP printer framework | MIT; useful for a future native iOS ESC/POS implementation. Standard ESC/POS only. |

### Important model/protocol conflict: Phomemo M02 vs M02X

Do not automatically group every M02-named printer into one driver. The independent [sgrankin/phomemo](https://github.com/sgrankin/phomemo) project explicitly says M02X uses a vendor-specific protocol that is similar to, but incompatible with, the older M02 / M02 Pro / M02S / T02 family. OpenTLP's current M02 driver/catalogue groups M02, M02S, M02X and M02 Pro under one experimental family, while [s04/phomemo](https://github.com/s04/phomemo) has hardware-tested M02 Pro but not M02X. FOTITAS already has an owner-reported working M02X path; preserve its known implementation and compare exact command bytes before any upstream driver replacement.

**Additional catalogue consistency check:** the published OpenTLP devices.json snapshot is dated 2026-11-17. Its MXW01 device record lists AE30 / AE01 / AE02 but omits AE03, while the corresponding catprinter-v5x family record describes AE03 as the separate bulk-raster data channel. FOTITAS's existing MXW01 documentation also expects AE03. This is a concrete example of why each profile must be cross-checked against its family specification and source evidence rather than treated as a plug-and-play truth table.

### What this means for FOTITAS

1. **Use OpenTLP's CC0 JSON as an upstream catalogue feed**, pinned to a reviewed revision or copied into a generated local snapshot. Do not depend on a live remote fetch during printer connection.
2. **Keep FOTITAS's own evidence status.** Store these states distinctly: listed, protocol-derived, community-reported, FOTITAS-connected, FOTITAS-dry-run, and FOTITAS-real-print-verified. Upstream support is a lead, never automatic proof.
3. **Compare and selectively port drivers**, prioritising Photoboot for browser Web Bluetooth and OpenTLP for broader protocol coverage / modular driver contracts. Avoid replacing the current working FOTITAS M02X or MXW01 paths without byte-level comparison and regression tests.
4. **Reuse generic encoders only for genuinely standard command sets** such as ESC/POS or TSPL. Proprietary BLE services, packet framing, acknowledgements, pacing, flow control, raster geometry and firmware variants still require the correct family adapter.
5. **Keep transport separate from protocol.** The same driver should consume a FOTITAS transport interface, with Web Bluetooth now and Capacitor/native BLE later. Classic SPP remains unavailable to iPhone browsers and needs a native Android path or bridge.
6. **No source code should be copied until its exact licence and dependency notices are reviewed.** OpenTLP's hardware data is CC0 and original code MIT; third-party dependencies and referenced research retain their own licences. Labelife, Photoboot and the named driver projects declare MIT, while the ESC/POS database is CC-BY-4.0.

### Evidence and trust rule

A large model list is not the same as a trusted compatibility list. The public OpenTLP catalogue currently reports only 3 verified records; Labelife reports 95 models but 0 verified; Photoboot explicitly labels most of its broad model list as not yet tested. The correct FOTITAS strategy is to ingest model/protocol knowledge but show a printer as automatically supported only when the exact model/firmware/protocol combination has credible real-print evidence. For all other entries, expose a clearly labelled experimental path and request a printer report.

### Sources reviewed

- https://opentlp.github.io/table-of-hardware/
- https://github.com/opentlp/opentlp
- https://github.com/opentlp/table-of-hardware
- https://github.com/marijnvandevoorde/photoboot
- https://github.com/thermal-label/labelife
- https://github.com/thermal-label
- https://github.com/elyez-dev/MeowPrinter
- https://github.com/sgrankin/phomemo
- https://github.com/s04/phomemo
- https://github.com/transcriptionstream/phomymo
- https://github.com/JJJollyjim/catprinter
- https://github.com/receipt-print-hq/escpos-printer-db
- https://github.com/DantSu/ESCPOS-ThermalPrinter-Android
- https://github.com/KevinGong2013/Printer


## 11. Catalogue comparison results and corrections (2026-12-09, Claude)

Full report: [`PRINTER-CATALOGUE-COMPARISON.md`](PRINTER-CATALOGUE-COMPARISON.md) (OpenTLP `cd3e4da`, 161 devices, 18 families, **4** verified records, none in a family FOTITAS drives). Reproduce with `scripts/compare-opentlp.py`. Nothing below was printed; nothing in §2–§3 is rewritten, these notes supersede where they conflict.

- **F15 PeriPage correction:** "Classic SPP only" is not true for every unit. PeriPage A6+ has a third-party hardware-observed **BLE** path: service FF00, write FF02, notify FF01, 576 dots, `10 FF FE 01` enable, `GS v 0` header written alone then one 72-byte write per row (OpenTLP `peripage_a6_plus`, source ouor/my-bt-printers). `unverified` by FOTITAS.
- **F16 Paperang:** Photoboot drives P1/P2 over BLE (`02 cmd 00 len16 payload crc32 03`, CRC seed `0x35769521`); marked 🧪 (not tried) there.
- **F3 M02X (sgrankin, hardware-verified, one unit fw 1.0.3):** `1F 11 02 02` (not `02 04`), full-height `GS v 0` allowed, M02 footer ignored, 30–60 ms between ≤182-byte WriteWithoutResponse packets, `1A 0F 0C` = print complete (stay connected until it arrives). Notify `1A 04 nn` = answer to `1F 11 08`, probably battery; `1A 03 A8/A9` = temperature normal / too hot; `1A 06 89/88` paper; `1A 05 98/99` cover. **Hazards:** `1B 4E 04 nn` jams the M02X; `1F 11 nn` above `0x14` reportedly bricked one. FOTITAS's working path uses the M02 bytes and still prints (owner): keep it, test the differences only behind a switch.
- **F1 cat:** OpenTLP's "tiny" family page lists wrong opcode names; its driver code (and Photoboot, and FOTITAS) use `A2` raw row, `AF` energy, `A6` lattice, `BF` compressed row. Variants FOTITAS lacks: `12 51 78` prefixed dialect (LY10/LY11/LP100/JXM800), 1728-dot heads (GT08/JXM800), MX/YT init (`F2 01 density`, `A4 33`, `BE 00`, 63 B / 6 ms per Photoboot). V5C (`56 88`, YTB01) is a different protocol that FOTITAS would currently send `gb0x` bytes to.
- **F2 MXW01:** OpenTLP's device record omits AE03 in its structured fields, but its driver uses AE03 with the same control bytes as FOTITAS. Upstream adds ~110 rebrand names, an `AF30` service alias and an `FFA0/FFA1/FFA2` variant.
- **F4 Niimbot:** NiimBlueLib uses 7 print-task variants by model / protocol version; FOTITAS uses one. OpenTLP lists D-series on `FEE0`; NiimBlueLib connects all models via `E7810A71…`. Head widths disagree (see the report).
- **Fichero:** OpenTLP files "Fichero" as an alias of the verified Marklife L13; Photoboot puts the Fichero pocket printer in its LuckPrinter-SDK family. Same name, possibly different devices: decide from a log, not a name.

## 12. V1.7.7 drivers (2026-12-09 evening)

What each new driver sends, and from where. All `unverified` by FOTITAS. Byte-level checks in `tests/t21.js`; owner paths locked in `tests/t20.js`.

| Driver / variant | Models | Sequence | Source |
|---|---|---|---|
| `m110` | M110/M120 (384), M220/M221 (576) | `1B 4E 0D 03`, `1B 4E 04 d`, `1F 11 0A/0B/26`, **one** `GS v 0`, `1F F0 05 00 1F F0 03 00` | OpenTLP phomemo-m110, vivier |
| `niimbot` B1 | B1, D110 M, B21 C2B, M2 H, N1, D101 | `21 d`, `23 t`, `01 [00 01 00 00 00 00 00]`, `03`, `13 [rows cols 0001]`, rows `85/84/83`, `E3`, poll `A3`, `F3` | NiimBlueLib B1PrintTask |
| `niimbot` D110 / D11_V1 | D110, B21S, D11 (v1: `13` = rows only) | `21`, `23`, `01 [01]`, `20`, `03`, `13`, `15 [00 01]`, rows, `E3`, poll / page index, `F3` | D110PrintTask, OldD11PrintTask |
| `niimbot` D110M_V4 | D11 H, B21 Pro, B1 Pro, C1, protocol ≥ 4 | `23`, `21`, `01` 9 bytes, `A3` (one way), `13` 13 bytes, rows, `E3`, poll, `F3`, `DC` | D110MV4PrintTask |
| `niimbot` B21_V1 / B21_L2B / H1S | B21, B21 L2B, H1S | as NiimBlueLib (total counts + check lines every 200 rows for B21) | B21V1 / B21L2B / H1S tasks |
| `phomemo` s04 | M02 Pro, M02S (576 @ 300) | `1B 40 1F 11 02 04 1B 61 01`, ≤255-row `GS v 0`, `1B 64 03`, wait `1A 0F 0C` | s04/phomemo m02.py |
| `phomemo` p2 | P2, P2S (552 @ 300) | `1B 40 1F 11 02 d`, 128-row `GS v 0`, `1B 4A 50` | Photoboot phomemo.ts |
| `phomemo` mseries / m04 | M03, M200, M250/M260 / M04S, M04AS | ESC @, ESC 7, GS \| / `1F 11 02 37 0B 35`, one `GS v 0`, feed | OpenTLP |
| `dq` | D30, D35, D50, Q30-Q32 | `1B 37 07 h 02`, `1F 11 0A/0B`, `1B 40` + `GS v 0`, `1B 64 00` | OpenTLP phomemo-dq |
| `peripage` | A6, A6+, C6, C6+, P21 | `10 FF FE 01`, 12×`00`, `10 FF 10 00 d`, `1D 0C`, header alone, one write per row, `1B 4A 48`, `10 FF FE 45` | OpenTLP peripage |
| `luck` | LuckJingle, Lidl, Crafts & Co, Marklife P50 | 12×`00`, enable (`10 FF F1 03` / `F1 02`), `10 FF 10 00 d`, `GS v 0`, stop `10 FF F1 45`, `1B 4A 50` | Photoboot luck.ts |
| `paperang` | P1, P2 | `02 cmd 00 len payload crc32(0x35769521) 03`: heat 25, rows 0, feed 26 | Photoboot paperang.ts |
| `v5c` | YTB01 | `56 88` + crc8: AA, A2, A3, A4 rows, A6, A1; A7 pause | OpenTLP catprinter-v5c |
| `gb0x` prefixed | LY10, LY11, LP100 | GB bytes with `12` before each packet | OpenTLP catprinter-tiny, Photoboot |

## V1.8.2 notes (2026-12-12, software only)
- M110 density `1B 4E 04 n`: the app's intensity → n mapping clamped to 1, so it never went lighter. V1.8.2 keeps the bytes and thins dots in software (`darkComp`, M110 35 %). Whether a real lower `n` lightens the M110 is **unverified**.
- Labels: bitmap is always 384 dots wide; the label image is centred at W + 2 × safe margin (default 1 mm ≈ 8 dots) and H + margin rows. Media byte from Paper & labels (`1F 11 0A` gaps, `0B` continuous, `26` black marks) — **unverified** beyond the earlier gap-label prints.
## 11. TiMini Print Community: catalogue imported, `tiny` family ported (2026-12-12)

Source: https://github.com/Dejniel/TiMini-Print (Apache-2.0, (c) 2026 Daniel Banecki), commit 41ee2847 (2026-12-02). The free "Community" desktop app is open source; the paid Android app (timiniprint.com, InAJiffy.eu) adds more printers and custom drivers and is closed.

**Why it lists "hundreds" of printers:** the open catalogue is 144 models / 131 profiles / **15 protocol families**, reached through 349 Bluetooth names plus 265 prefix rules. Every model records the vendor Android app it was taken from (`origin_ids`, e.g. `com.frogtosea.tinyPrint`), i.e. the names and settings were read out of the official apps. Many brands are the same OEM hardware.

| Family (TiMini) | Models | FOTITAS |
|---|---|---|
| `tiny` (51 78, cat) | 79 | **ported** for the default recipe at 384 px (47 models); variants `line_eight`, `professional` not yet |
| `luck_normal_a4` + `luck_normal` (Luck Jingle / Fichero / DP_…) | 22 | not yet |
| `v5g` | 14 | not yet |
| `phomemo_esc` | 7 | own `m02x` / `m110` drivers |
| `v5x` (MXW01 family) | 5 | own `cat` driver |
| `tiny_prefixed`, `niimbot`, `toprint_hprt_esc`, `yk_astra_p1`, `instaprint_core`, `funny_lx`, `v5c`, `eleph_tspl`, `toprint_tspl` | 1–4 each | not yet (`niimbot`: own driver) |

`tiny` default job (from `_builders.py`): `A4 30+blackening` · `AF energy` (low for darkness 1–2, middle 3, high 4–5; omitted if 0) · `BE 00` · `BD speed` · per row `BF` RLE (run = colour<<7 | count ≤127) if it fits in width/8 bytes, else `A2` raw (LSB first unless `a4xii`) · `BD speed` after every 200 rows · `BD 00` · `A1 30 00` (`48 00` at 300 dpi) × post-print feeds · `BD 00` · `A3 00`. Flow control notify `5178AE0101001070FF` pause / `…0000FF` resume. Stream sent in `chunk_size` pieces with `delay_ms` (e.g. GB03 83 B / 6 ms).

Differences from our older `gb0x` guess: no `A6` lattice start/end, darkness via `A4`, image mode `BE 00` (we sent 01), speed 10 (we sent 0x23), RLE rows, `A1`/`A3` ending. Not proven better until printed.

Conflicts with our tables: TiMini puts MX05–MX13 and X6 in `v5x` (MXW01 family, rows on AE03), not GB0x. `use_spp` = TiMini *prefers* Classic for that profile and falls back to BLE when the unit offers it, so it is not "Classic only".

Detection in FOTITAS uses names only: TiMini's MAC-prefix and manufacturer-data rules are not exported (the browser does not give them reliably). 25 trigger names are ambiguous in TiMini itself and are left out.

## 12. Can a store app reach Classic Bluetooth? (2026-12-12)
- **iPhone / iPad (App Store):** no for cheap printers. iOS apps use Core Bluetooth (BLE only). Classic SPP needs the External Accessory framework, which only talks to MFi-certified accessories (Epson TM, Star, Zebra models carry MFi; cat printers, Peripage, Paperang do not). Route: the ESP32 bridge.
- **Android (Google Play):** yes. Native apps open RFCOMM/SPP sockets to paired printers (TiMini's Android app does this). Needs a native plugin in the Capacitor build.
- **Desktop Chrome:** Web Serial over Bluetooth RFCOMM (printer paired in the OS first), untested.
- "Print to anything" therefore = BLE everywhere + native Classic on Android + MFi SDKs (Epson ePOS, StarPRNT) on iOS + a bridge for Wi-Fi/USB/Classic on iPhone.

## V1.8.3 notes (2026-12-13, owner log, M110 serial Q199E4CU2480580)
- `1a 0b b8` arrives about 0.15 s after the start of a GS v 0 block of 1360 rows (65 280 B) or 1365 rows: the M110 refuses it. 1200 rows (57 600 B) printed. The app now sends ≤ 1200 rows per block. **Unverified:** whether several blocks in one job print without a gap.
- Label prints in V1.8.2 were sent with media `0x0B` (continuous) even with a 50×30 label chosen. From V1.8.3 a label size always sends `0x0A` (gap) or `0x26` (marks).
- The density byte was 1 (lowest) in every job and prints were still dark. Lighter prints now come from the image (tone curve), not the printer.

## V1.9.0 (2026-12-15): TSPL over BLE and family fallbacks (all UNVERIFIED)
- `tspl` driver for Rongta / Rekdom label printers (D1, RP410, RP420, RP425): text commands `SIZE w mm,h mm` · `GAP 2 mm,0 mm` (gap) / `BLINE 2 mm,0 mm` (black mark, clear labels) / `GAP 0 mm,0 mm` (continuous) · `DIRECTION 1,0` · `REFERENCE 0,0` · `DENSITY 1–15` (from intensity, capped) · `SPEED 2` · `CLS` · `BITMAP 0,0,<bytes per row>,<rows>,0,<raw MSB-first>` · `PRINT 1,1`. Bit polarity: 0 = black by default (most TSC/TSPL firmware); Printer doctor can swap it. Writes are tried on FF00/FF02, ISSC 49535343…, 18F0/2AF1, FFE0/FFE1, FFF0/FFF2, E7810A71… (generic BLE-serial pairs). Labels laid out at 203 dpi are cut to the label width (not scaled).
- Source of the command set: TSPL-II programming manual (TSC), confirmed as the label language of Rongta label printers by the labelife project (see table above). No Rongta capture yet.
- Family fallbacks (shortest name prefixes, used only when no exact model matches): `PeriPage*`/`PPG*` → peripage; `PeriPage A9` → 576 dots; `M221`, `Q0…`, `Q1…` → m110; `Paperang*` → paperang; `NIIMBOT*` → niimbot (model id read from the printer); `RONGTA*`, `REKDOM*`, `RT-D1`, `RP4…` → tspl; `RPP02`/`RPP300` → escpos.
- Label canvas: `labelFit` rewritten (shapes, zoom, margin). Byte layout unchanged: 384-wide buffer, label centred (left for `LEFT_ALIGNED` heads and `al: 'left'` media), nudges as before.

## 13. V2 drivers and licence report (2026-12-23, all UNVERIFIED)

Owner rule: a V2 driver stands beside the older one, never instead of it. Printers the older tables know keep their driver; only unknown names, or names marked "no driver", go to a V2 driver by themselves. A V2 driver picked by hand is remembered for that printer.

Code: `src/printers/` (`core.js` shared sender, `deflate.js` compressors, `timini.js`, `pocket.js`, `labels.js`), `src/engine/transport/serial.js` + `src/app/classic.js` (Classic Bluetooth). Tests: `tests/t27.js` (194 jobs equal to TiMini's own bytes, fake printers for the rest), transcripts `*2`, `phtape`, `detonger`.

| Driver | Printers | Channel | How a job looks |
|---|---|---|---|
| `cat2` | cat printers V5G, V5X, V5C, A4, ESC * | AE30 (AE03 for V5X pictures) | `51 78` / `56 88` / `22 21` packets, per-model values from the TiMini catalogue |
| `luck2` | Luck, Lujiang, Qirui, A4 rolls | FF00 | `10 FF 10 00 n`, `10 FF F1 03`, `GS v 0` or `1F 10` + zlib, `1D 0C` / `1B 4A n`, `10 FF F1 45` |
| `phomemo2` | M02 / T02, M02 Pro, M02S, M110, M120 | FF00 | Phomemo ESC; the M02 / T02 row leaves out `1F 11 37`, `0B`, `35`; refused on an M02X |
| `phtape` | P12, A30, D30 with the `1F 11 24` header | FF00 | six start commands, `GS v 0`, `1B 64 0D` twice |
| `marklife2` | P7–P15, L12, L13, Lidl DP-L13, P50, L50, P80, D100… | FF00, credits on FF03 | `10 FF` way, or `1F C0` way with zlib (1 KB window) |
| `paperang2` | P1, P2, P3, F1 | FF00, ISSC | `02 cmd n len data crc 03`; tries the three known keys |
| `escpos2` | receipt printers 58 / 80 / 112 mm | all serial-type channels | `GS v 0` blocks or ESC * columns |
| `aiyin2` | PD-A4 (Jadens), Fichero D11s | FF00 | `10 FF FE 01` … `10 FF FE 45` |
| `funny2` | Funny Print LX-D, BH-01 | FFE6 | check answer from the printer's address, numbered packets, repeats |
| `mini2` | Instaprint CTP500, ToPrint / HPRT, Eleph P1, Orgstra S001, XEasyLabel HP6 | all serial-type channels | per TiMini recipe |
| `label2` | Rongta TSPL, ZPL (RP420 / 421 / 425), CPCL (RPP30), Zebra BLE, Polono PM290C, Phomemo D520, Nelko, iDPRT | FF00, serial types, Zebra 38EB4A80 | published label languages |
| `detonger` | Detonger / DothanTech | FF00 | `1F cmd len data checksum`, repeated rows |
| `makeid` | MakeID L1-C, E1 | ABF0 | `66 len cmd … checksum`, LZO blocks, one answer per block |
| `letratag` | DYMO LetraTag 200B | BE3DD650 | numbered pieces (number 27 is skipped) |
| `supvan` | T50, T80, E10, T10, E11, E12 | E0FF, A002, FF00, FEE7 | `7E 5A` frames, status loop, LZMA |
| `niimbot2` | Niimbot | E781 | same driver, the person picks the print task |
| `instax` | Instax mini / Square / Wide Link | 70954782 | JPEG in numbered packets; every print uses film |
| `ptouch` | Brother P-touch | Classic only | Brother raster commands |

Not integrated: **Munbyn RW403B** (the only description, an issue in Niko11111/SpoolmanScale, could not be read), Supvan E16 / T16 / A16, HP Sprocket and other ZINK printers, Star and Epson printers that need their maker's kit, printers that only speak Classic Bluetooth on an iPhone.
Not compared with the original programs byte for byte (only with fake printers we wrote): Supvan, LetraTag, Detonger, MakeID, ZPL, Instax. TiMini families are compared.

### 13.1 Licence report: every repository looked at

"Ported" = our code follows theirs, so their notice ships in `src/printers/NOTICE.md` (MIT) or `vendor/timini/` (Apache-2.0). "Facts only" = we took protocol facts (numbers, order of commands), no code. A repository without a licence gives no right to copy its code; GPL and AGPL code cannot go into a closed store app. Not legal advice. "None found" = no licence file and no licence statement in the README on 2026-12-23.

| Repository | Commit | Licence | Used as | For |
|---|---|---|---|---|
| [Dejniel/TiMini-Print](https://github.com/Dejniel/TiMini-Print) | `361af97` | Apache-2.0 | ported | `cat2`, `luck2`, `phomemo2`, `mini2`, `funny2`; printer names; golden bytes |
| [GopherTLI/open-e1-printer](https://github.com/GopherTLI/open-e1-printer) | `15a94e1` | MIT | ported | `makeid` E1 |
| [javl/InstaxBLE](https://github.com/javl/InstaxBLE) | `804dca8` | MIT | ported | `instax` |
| [khromov/supvan-katasymbol-printer-web-ui](https://github.com/khromov/supvan-katasymbol-printer-web-ui) | `fd7b53e` | MIT | ported | `supvan`. Its `lzma.js` comes from Supvan's own app: NOT used, our own LZMA writer instead |
| [MultiMote/niimbluelib](https://github.com/MultiMote/niimbluelib) | `4334e54` | MIT | ported | `niimbot2` reuses the earlier port in `legacy/`; task table compared |
| [opentlp/opentlp](https://github.com/opentlp/opentlp) | `cd3e4da` | MIT | ported | `marklife2`, `phtape` P12 / A30 |
| [pkoevesdi/makeid-l1c-driver](https://github.com/pkoevesdi/makeid-l1c-driver) | `60f5d99` | MIT | ported | `makeid` L1-C |
| [thermal-label/letratag](https://github.com/thermal-label/letratag) | `a8fb41e` | MIT | ported | `letratag` |
| [tinyprinter/python-paperang](https://github.com/tinyprinter/python-paperang) | `e164cf5` | MIT | ported | `paperang2` frames |
| [tony-cloud/flutter_lpapi_printer](https://github.com/tony-cloud/flutter_lpapi_printer) | `a1ff841` | MIT | ported | `detonger` |
| [wagenheimer/RongtaBleSdk](https://github.com/wagenheimer/RongtaBleSdk) | `863bfb7` | MIT | ported | `label2` CPCL (RPP30), channel ids |
| [0xMH/fichero-printer](https://github.com/0xMH/fichero-printer) | `f945a87` | MIT (README; no licence file) | facts only | `aiyin2` Fichero D11s order of commands |
| [aaa4xu/peripage](https://github.com/aaa4xu/peripage) | `e7f7bec` | none found | facts only | PeriPage driver |
| [angmengong20-ui/mo_printcoffeelabel](https://github.com/angmengong20-ui/mo_printcoffeelabel) | `4c879c6` | none found | facts only | Detonger P1 darkness and pace |
| [ApOgEE/rpp02n-ble-pwa](https://github.com/ApOgEE/rpp02n-ble-pwa) | `cd86a1b` | none (README says do not reuse) | facts only | Rongta RPP02N write size |
| [bitrate16/peripage-python](https://github.com/bitrate16/peripage-python) | `692c3cd` | GPL-3.0 | facts only | PeriPage driver |
| [blankspeaker/Rongta-Label-BLE](https://github.com/blankspeaker/Rongta-Label-BLE) | `c03bd98` | GPL-3.0-or-later | facts only | Rongta channel FF00 / FF02, which model speaks which language |
| [Dibyakshu/peripage-kotlin-bluetooth-printer](https://github.com/Dibyakshu/peripage-kotlin-bluetooth-printer) | `cb43b59` | MIT | facts only | PeriPage driver |
| [eigger/hass-marklife](https://github.com/eigger/hass-marklife) | `7bf342c` | MIT (includes thermoprint, MIT) | facts only | Marklife write size and credits |
| [eliasweingaertner/peripage-A6-bluetooth](https://github.com/eliasweingaertner/peripage-A6-bluetooth) | `188df13` | MIT | facts only | PeriPage driver |
| [elkusbry/peripage-tool](https://github.com/elkusbry/peripage-tool) | `4fceecb` | MIT | facts only | PeriPage driver (pull request 34) |
| [fjanicki/ptouch](https://github.com/fjanicki/ptouch) | `bc2a7c6` | MIT or Apache-2.0 | facts only | P-touch model list |
| [fpetru104/PeripageP10Pro-webprinter-app](https://github.com/fpetru104/PeripageP10Pro-webprinter-app) | `134da9c` | MIT | facts only | PeriPage P10 |
| [gostbear02-trainwreck/LocalPrintService](https://github.com/gostbear02-trainwreck/LocalPrintService) | `6ce81c9` | none found | facts only | `aiyin2` PD-A4 order of commands and timing |
| [Ircama/PT-P300BT](https://github.com/Ircama/PT-P300BT) | `96d3cf4` | none found | facts only | PT-P300BT is Classic Bluetooth, 64 usable dots |
| [jeremy46231/MXW01-catprinter](https://github.com/jeremy46231/MXW01-catprinter) | `0744587` | MIT | facts only | MXW01 |
| [Kunkles/brother-ptouch-printer-use](https://github.com/Kunkles/brother-ptouch-printer-use) | `a7d67ed` | CC BY 4.0 | facts only | Brother P-touch behaviour |
| [linssenste/instax-link-web](https://github.com/linssenste/instax-link-web) | `cc4d7d0` | MIT (README; no licence file) | facts only | Instax packet sizes and film sizes |
| [marijnvandevoorde/photoboot](https://github.com/marijnvandevoorde/photoboot) | `3c9cc4d` | MIT | facts only | older Phomemo and Luck drivers |
| [merlinschumacher/nelko-p21-print](https://github.com/merlinschumacher/nelko-p21-print) | `92c0786` | AGPL-3.0 | facts only | Nelko P21: TSPL, 96 dots, 0 = black |
| [mgurzixo/lidlprint](https://github.com/mgurzixo/lidlprint) | `b148e04` | MIT | facts only | Lidl DP-L13 |
| [mohanken/label-printer](https://github.com/mohanken/label-printer) | `28f9392` | none found | facts only | Rongta RP425 speaks ZPL |
| [NaitLee/Cat-Printer](https://github.com/NaitLee/Cat-Printer) | `dc04283` | GPL-3.0 | facts only | cat printers |
| [NielsLeenheer/ReceiptPrinterEncoder](https://github.com/NielsLeenheer/ReceiptPrinterEncoder) | `129dd3a` | MIT | facts only | receipt picture commands |
| [NielsLeenheer/WebBluetoothReceiptPrinter](https://github.com/NielsLeenheer/WebBluetoothReceiptPrinter) | `5285c90` | MIT | facts only | receipt printer channel ids |
| [phili-b/thermal-printer-paperangp2](https://github.com/phili-b/thermal-printer-paperangp2) | `66cf338` | none found | facts only | Paperang P2 uses FF00 |
| [pokibon3/paperang](https://github.com/pokibon3/paperang) | `ed99d21` | none found | facts only | Paperang keys after the official app was used |
| [ryancnelson/PM290C-labelprinter](https://github.com/ryancnelson/PM290C-labelprinter) | `18f49b0` | none found | facts only | `label2` Polono PM290C conversation |
| [s04/phomemo](https://github.com/s04/phomemo) | `80d1d35` | MIT | facts only | older M02 Pro driver |
| [sgrankin/phomemo](https://github.com/sgrankin/phomemo) | `a626a07` | MIT | facts only | M02X; the warning about dangerous commands |
| [Techbrunch/peripage-p21](https://github.com/Techbrunch/peripage-p21) | `d45a9ef` | none found | facts only | PeriPage driver |
| [transcriptionstream/phomymo](https://github.com/transcriptionstream/phomymo) | `16297c4` | MIT in the README, ISC in package.json, no licence file | facts only | Phomemo model list (D520, PM-241) |
| [tsuzu/phomemo-p12pro](https://github.com/tsuzu/phomemo-p12pro) | `da29c38` | none found | facts only | small-window zlib header |
| [vivier/phomemo-tools](https://github.com/vivier/phomemo-tools) | `ea0cfd3` | GPL-3.0 | facts only | M110 commands |
| [xtawa/paperang_research](https://github.com/xtawa/paperang_research) | `dcb159b` | none found | facts only | Paperang keys |
| [amirb401/periprint](https://github.com/amirb401/periprint) | `3cc4f9b` | none found (fonts: OFL) | looked at, nothing taken | PeriPage |
| [cabrasky/label-printer-core](https://github.com/cabrasky/label-printer-core) | `c2d8db1` | MIT | looked at, nothing taken | printer profiles as data |
| [ChiaraCannolee/thermal-pocket-printer-basic](https://github.com/ChiaraCannolee/thermal-pocket-printer-basic) | `0439bad` | MIT | looked at, nothing taken | pocket printers |
| [ChrisB85/catlabel](https://github.com/ChrisB85/catlabel) | `8a081a8` | Apache-2.0 | looked at, nothing taken | cat labels |
| [cicloid/printable](https://github.com/cicloid/printable) | `f2cb6d2` | MIT | looked at, nothing taken | background |
| [efcroasdell/supvan-cups](https://github.com/efcroasdell/supvan-cups) | `1d9d534` | MIT | looked at, nothing taken | Supvan background (fork) |
| [faijdherbe/catprinter](https://github.com/faijdherbe/catprinter) | `996a0dc` | none found | looked at, nothing taken | cat printers |
| [gulp79/peripage-Web-editor](https://github.com/gulp79/peripage-Web-editor) | `8f10ef9` | none found | looked at, nothing taken | PeriPage |
| [heeen/supvan-cups](https://github.com/heeen/supvan-cups) | `22969ec` | MIT | looked at, nothing taken | Supvan background |
| [iscarelli/niimbot-web-bluetooth](https://github.com/iscarelli/niimbot-web-bluetooth) | `aa8d33b` | MIT | looked at, nothing taken | Niimbot |
| [KevinGong2013/Printer](https://github.com/KevinGong2013/Printer) | `b53cf50` | Apache-2.0 | looked at, nothing taken | ESC/POS on iOS |
| [MadeByDoru/bearprint](https://github.com/MadeByDoru/bearprint) | `ee01692` | MIT | looked at, nothing taken | background |
| [MarvinQuevedo/s1print](https://github.com/MarvinQuevedo/s1print) | `2b2ee04` | MIT | looked at, nothing taken | S1 printers |
| [MozgAI/sticker-mac](https://github.com/MozgAI/sticker-mac) | `43f5c22` | MIT | looked at, nothing taken | M110 family |
| [mzramna/phomemo-t02-linux](https://github.com/mzramna/phomemo-t02-linux) | `7a7870f` | MIT | looked at, nothing taken | T02 |
| [nik2208/fotoflash](https://github.com/nik2208/fotoflash) | `3088d4b` | MIT | looked at, nothing taken | photo printing |
| [nik2208/raw-bt-print-bridge](https://github.com/nik2208/raw-bt-print-bridge) | `1b72e04` | none found | looked at, nothing taken | background |
| [ouor/my-bt-printers](https://github.com/ouor/my-bt-printers) | `9c65351` | none found | looked at, nothing taken | MX10, PeriPage |
| [paradon/lxprint](https://github.com/paradon/lxprint) | `8816fc0` | none found | looked at, nothing taken | Funny Print LX |
| [rbaron/catprinter](https://github.com/rbaron/catprinter) | `20fe5b7` | MIT | looked at, nothing taken | cat printers |
| [Seji64/crafts-co-pocket-printer](https://github.com/Seji64/crafts-co-pocket-printer) | `e3d8017` | none found | looked at, nothing taken | Luck family |
| [Softovick/printwire-rs](https://github.com/Softovick/printwire-rs) | `75bd5b9` | MIT | looked at, nothing taken | background |
| [SuperQuentin/p1-label-tool](https://github.com/SuperQuentin/p1-label-tool) | `6ea217b` | none found | looked at, nothing taken | ToPrint P1 background |
| [theacodes/phomemo_m02s](https://github.com/theacodes/phomemo_m02s) | `dbe985f` | MIT | looked at, nothing taken | M02S |
| [thermal-label/labelife](https://github.com/thermal-label/labelife) | `72bcf85` | MIT | looked at, nothing taken | Phomemo background |
| [thermal-label/marklife](https://github.com/thermal-label/marklife) | `fd5580b` | MIT | looked at, nothing taken | Marklife background |
| [thirteen37/niim](https://github.com/thirteen37/niim) | `9eab4ce` | none found | looked at, nothing taken | Niimbot |
| [tomLadder/thermoprint](https://github.com/tomLadder/thermoprint) | `51967b7` | MIT (README badge; no licence file) | looked at, nothing taken | Marklife background |
| [Trahomich/mxprint](https://github.com/Trahomich/mxprint) | `21e567b` | MIT | looked at, nothing taken | MX printers |
| [veli-ozturk/mxw01-sticker-printer](https://github.com/veli-ozturk/mxw01-sticker-printer) | `1122c05` | MIT | looked at, nothing taken | MXW01 |
| [wcpos/monorepo](https://github.com/wcpos/monorepo) | `a39e589` | MIT | looked at, nothing taken | receipt printers |

Also: ljprint and cydysm/P1Label (both GPL-3.0, seen in search results, not downloaded), an21p/nelko-pm230 (download failed, not used).
What to do with this: keep the two notice files in every build, and show them in the app's About / licences page before the store release (`docs/LAUNCH-CHECKLIST.md`).

## 14. Rongta R22 / R22A (R22A printed for the owner over Bluetooth LE, 2026-12-23)

Driver `rongta`, `src/printers/rongta.js`. Facts from typedrat/rongta (commit 3aba48d, **no licence**: facts only, no code); it was compared there with Rongta's own library and printed on a real R22 over Classic Bluetooth. Not TSPL, not ESC/POS.

- Packet: `A3 1E 1C 00`, length + 5 (LE), type `11`, class, sub, length (LE), data, CRC-32 (LE, register start `0x896ACADE`, from the type byte on). Answers: type `21` = yes, `22` = refused, `10` = notice.
- Start: `01/01` (tag 3 = biggest packet, 2050) and `01/06` (serial). Then `01/02` with 16 characters of MD5(serial + fixed text), `01/17`, `01/03`, `01/04` (tag 4 = 384 dots), `01/0E`. Once per connection.
- Print: `01/13` status, `01/1E` = `01`, `05/29` = `00`, `05/04` = `03 08 n` (darkness 0–15), then `05/0B`, tree `05/0E`, rows `05/0D`, `05/0C`. Huffman, 1 = black, most significant bit first. The picture goes out without pauses between packets: with pauses a real R22 printed 1 mm.
- Status bits: 0 cover, 1 no paper, 2 jam, 3 too hot, 4 head, 5 and 6 voltage, 7 printing, 11 label size not learned. Finished = "printing" seen, then not printing.
- Owner's R22A (`R22_61FF`, Bluefy, V1.9.1): services FF00 (FF01, FF02, FF03) and 49535343. FF03 says `01 01` (one write at a time) and `02 F4 00` (244 bytes). The driver asks on FF00, then on 49535343.
- Owner's print log (V1.9.2): FF00 answered at once; credits on FF03 up to `01 31` (49 writes). After each print a notice `07/01` came with the text `0A32001E060001`. Guess: the tag in the roll, `32` = 50 mm, `1E` = 30 mm (a 50 × 30 roll was in it). Needs a second roll size.
- Not known: length of one picture on a continuous roll, whether the printer needs its own gap setting (double-click the power button to learn a new label size, from the owner's notes), what a Stop in mid-picture does on paper.


## 15. MiniPrint's protocol list against ours (2026-12-30)

MiniPrint (App Store id 6758412942, Google Play `com.mini.priner.cat.printer.bluetooth.printer`). List read from the owner's screenshot of its "Printer settings". Owner report: "quite janky and didn't work with my printers". What its code does behind each name is not public, so the matches below come from the brand names.

| MiniPrint | Ours | State |
|---|---|---|
| CAT | `tiny`, `gb0x`, `cat2` | have; printed by us (SC03h) |
| V5X | `cat`, `cat2` | have; printed by us (C9) |
| Xiqi | `funny2` | have, unverified. Xiqi / DOLEWA make the LX-D printers of the Funny Print app. A `DOLEWA` name on FFE6 already gets `funny2` in simulation, but has no model row |
| Paperang | `paperang`, `paperang2` | have, unverified |
| PeriPage | `peripage` | have; printed by us (one unit) |
| **YHK** | `yhk` since V1.10.1 (was: missing) | unverified, see below |
| ESC/POS | `escpos`, `escpos2` | have, unverified |
| PrintMaster | `m110`, `dq`, `phtape` | have; M110 printed by us. Print Master is the app for Phomemo label printers |
| Quyin | `m02x`, `phomemo`, `m110`, `tspl` / `label2` | mostly have. Quyin (Zhuhai Quin) is the maker of Phomemo. Its LZO-compressed TSPL label printers (D450BT…) are not built |

Widths: 300, 384, 576, 864, 1600, 1664, 2400. We have 384, 576, 864, 1600, 1632, 1664, 1728, 2448, 2496 and others. No 300 row; the 2400 class is the M832 (2352 dots, V1.10.1). A width is a setting, not a language.
Ours and not on its list: Niimbot, Rongta R22A, Luck, Marklife, TSPL / ZPL / CPCL, Detonger, MakeID, LetraTag, Supvan, Instax, P-touch.

### YHK: facts to build from
- Name `YHK-xxxx`; advertises AF30, prints through ISSC `49535343-fe7d…`, write `…8841…`, notify `…1e4d…`, up to 182 bytes per write. Classic on some units (abhigkar: port 2).
- Job: `1B 40` · `1D 49 F0 n` darkness (10 to 30, 20 = normal) · `1D 76 30 00 30 00 hL hH` + 48 bytes a row, 1 = black · `0A` × 4.
- About 47 rows a second. **No "wait" signal:** 38 KB in one go lost picture data and jammed the printer until restart; 11 KB was safe. The author sends 100-row bands, asks `1E 47 03` after each, and keeps at most two waiting.
- Status `1D 67 53` → `err:` + byte: 0 fine, 2 no paper, 4 battery, 10 hex too hot (only 0 was seen).
- **Never send `1B 23 23 55 50 50 47`:** believed to start a firmware update.
- In FOTITAS today (simulation): `YHK-3A5F` on ISSC gets `escpos`. TiMini's current list puts YHK with the CTP-500 / CorePrint clones; our `instaprint_core` recipe sends the same commands, at darkness 12 / 15 / 18 and without the confirmed bands.

### Clabel CT221D: what is known
203 dpi, 48 mm (384 dots), 50 mm/s, labels with gaps, "Clabel trade" app. The maker's page for the CT230B names TSPL and ESC/POS; for the CT221D the language is **not found**. In FOTITAS today (simulation): ISSC → `escpos`; FF00 → the "Unknown printer" question. **Answered by the owner's log the same day: TSPL, §16.**

### Sources

| Repository or page | Commit | Licence | For |
|---|---|---|---|
| [Gnzlt/ThermalPrinter](https://github.com/Gnzlt/ThermalPrinter) `PROTOCOL.md` | `299e898` | MIT | YHK over BLE and USB, printed by its author on an anko JLR-79430 |
| [abhigkar/YHK-Cat-Thermal-Printer](https://github.com/abhigkar/YHK-Cat-Thermal-Printer) | `64caf7a` | none found: facts only | YHK over Classic |
| [Dejniel/TiMini-Print](https://github.com/Dejniel/TiMini-Print) README | read 2026-12-30 | Apache-2.0 | YHK listed as a CTP-500 clone |
| [ValdikSS/printer-driver-funnyprint](https://github.com/ValdikSS/printer-driver-funnyprint) | `4ef5775` | GPL-2.0: facts only | Xiqi / DOLEWA = LX-D2, D3, D5 |
| [mckennajp/label_maker](https://github.com/mckennajp/label_maker) | `3eacb6f` | none found: facts only | M100 = Quyin, M110 class |
| [thermal-label/labelife](https://github.com/thermal-label/labelife) | `72bcf85` | MIT | Quyin / Aimo family, LZO; its models are untested |
| [hktonylee/d450bt-driver](https://github.com/hktonylee/d450bt-driver) | search result only | not checked | Quyin D450BT, TSPL with LZO |
| [creuzerm/ThermalBannerPrinter](https://github.com/creuzerm/ThermalBannerPrinter) | `97e548a` | MIT | M832: `docs/protocols/1f11-gsv0.md` |
| [Clabel CT230B](https://manuals.plus/clabel/ct230b-label-printer-manual), [CT221D manual](https://m.media-amazon.com/images/I/A1ROiI4cgPL.pdf) | search result only | – | Clabel facts above |

## 16. TSPL on the Clabel CT221D and the Beeprt BY-480BT (owner logs, 2026-12-30, V1.10.0, Chrome on a Mac)

**What the logs show**

| | Clabel CT221D (`CT221D-3LNO`) | Beeprt BY-480BT (`BY-480BT_9902-LE`) |
|---|---|---|
| Channels | ISSC `49535343-fe7d…` (write `…8841…`), `18F0` / `2AF1` | FEE7, FFF0, ISSC, 180A: the same layout as the BY-482BT in Jordan-Dev-Stuff/Label-Printer |
| Old name detection | `escpos`, a guess | `escpos`, a guess |
| ESC/POS | sent three times on 40 × 30 labels | "none": nothing came out |
| TSPL (`tspl`) | "ok" | printed |
| Owner's words | 58 mm paper fine, "too much blank paper in between prints"; labels "wouldn't stay aligned", "printing and stopping" | the same blank paper, "at the start"; "couldn't print wider or smaller than 58mm paper" |

**Causes**
1. *Labels in chunks, not aligned:* the log has the label jobs at 06:47 going out as ESC/POS (384 × 240 rows), not TSPL. ESC/POS prints while the data arrives and does not look for the gap. The hand-picked `tspl` was forgotten at the reconnect, because only V2 drivers were remembered. Proven in simulation (`t36`).
2. *48 mm only:* the page was always 384 dots; the paper settings only reached the M221. The BY-482BT's own driver file says head 108 mm (863 dots), paper 3 to 110 mm, up to 1000 mm long, gap 3 mm.
3. *Blank paper:* most likely the way from the print head to the tear bar. TSPL printers push a finished print out to the bar (`SET TEAR ON`); on a roll these two seem to start the next print from there. **A guess from the TSPL manual and the owner's description, not measured.**

**The `tspl2` driver:** `SIZE` (roll or label, real width) · `GAP` 2 or 3 mm on labels, 0 on a roll · `DIRECTION 1,0` · `REFERENCE 0,0` · `SET TEAR ON` · `DENSITY` as before · `SPEED 2` · `CLS` · `BITMAP` (bands of 512 rows) · on a roll `BACKFEED n` (dots; 10 mm to start with, slider 0 to 20 mm; never in a stopped job) · `PRINT 1,1`. Stop = `CLS`, nothing is printed. On a 40 × 30 label the picture and the order are the same as the older driver that printed (`t36`); only `SET TEAR ON` is new.
**Careful:** pulling back further than the distance from the head to the tear bar can make the printer lose the paper. TSC's manual warns about jams. Models never seen start at 0.
Not known: the real head-to-bar distance; whether `BACKFEED` is obeyed; the longest picture a CT221D takes; the order of the pieces of a picture longer than 30 cm. Endless strips are sent piece by piece and still get the blank paper.

| Source | Commit | Licence | Used for |
|---|---|---|---|
| [Jordan-Dev-Stuff/Label-Printer](https://github.com/Jordan-Dev-Stuff/Label-Printer) `docs/protocol.md` | `51ae021` | MIT | BY-482BT: channels, head, order, seen on a real one. Facts only |
| [RunTheWall/tspl-cups-driver](https://github.com/RunTheWall/tspl-cups-driver) | `1afbd69` | MIT | Looked at: other TSPL printers stop short of the tear bar on a roll |
| [hktonylee/d450bt-driver](https://github.com/hktonylee/d450bt-driver) | `7f0b2f6` | GPL-2.0: facts only | `SET TEAR ON` is sent by a maker's driver |
| [TSC TSPL / TSPL2 manual](https://shop.mediaform.de/media/wysiwyg/downloads/armilla/TSC_TSPL_TSPL2_Programming.pdf) | – | published manual | `BACKFEED`, `SET TEAR`, `GAP` |

## 17. V1.10.1 printed on the CT221D and the BY-480BT (owner logs and photos, 2026-12-30, Chrome on a Mac): what was wrong

| Seen on paper | Cause | V1.10.2 |
|---|---|---|
| Negative on both, black around the picture | **On both printers a 1 in `BITMAP` is black.** The TSPL manual and three other drivers say 0. Proof: our white margin (all ones) came out black | `ink1` on their rows (also CT221B, CT320, BY-482BT and BY-426: a guess, same makers; the BY-482BT notes of another project say the opposite). Other TSPL printers keep the manual's way; a switch per printer turns it round |
| Clabel on a roll: words | The printer was in receipt mode, where it speaks ESC/POS. Its manual names a gap label mode, a continuous label mode and a ticket mode; change = function button held while switching on | On a roll the Clabel gets ESC/POS. A switch goes back to TSPL |
| Clabel labels: picture about 6 mm to one side, cut off there (measured on the photo: 33 to 34 of 40 mm) | The page was as wide as the label (`SIZE 40`); the Clabel does not put such a page in the middle of the label. Its manual says to push the roll against the left side | The page is the whole head (`SIZE 48`), nothing is cut at the label edge, and "Find where my label lies" prints a ruler. **Where the middle really is: not known until that print** |
| Clabel labels: sometimes over two labels | Not proven. Two suspects: `SET TEAR ON`, new in V1.10.1 and sent before every job; or the printer in its continuous label mode, which does not look for gaps | `SET TEAR` is gone from normal jobs; button "Learn the gap" sends `GAPDETECT` |
| Beeprt: another size with the dither off | That picture took a path that stayed 48 mm wide | Same width for every look |

**Did V1.10.1 change the colours?** No: the picture bytes were the same as in the older `tspl` driver (`t36` compares them). What changed: FOTITAS now chose TSPL by itself, where the Clabel got ESC/POS before, and nobody had looked at the polarity on paper. The test only proved "same as before", not "right".
Blank paper on the Beeprt: about 25 to 30 mm between prints on the photo. Whether `BACKFEED` does anything is still not known.
Sources: [CT221D manual](https://m.media-amazon.com/images/I/A1ROiI4cgPL.pdf), [installation guide](https://manualspro.net/182931-clabel-ct221d-label-printer-installation-guide), the owner's photos.
