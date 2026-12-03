# FOTITAS: printer models and protocols (research report)

Date: 2026-11-29. Sources are public reverse-engineering projects and vendor docs (listed at the end).
**Nothing here is hardware-verified by us.** Status column: `app` = already in FOTITAS (still to verify on hardware), `doc` = vendor-documented, `RE` = community reverse-engineered, `none` = no public protocol found.

## 1. The hard constraint: what a browser can reach

Web Bluetooth (Bluefy on iPhone, Chrome on Mac) speaks **BLE GATT only**. It cannot open Classic Bluetooth SPP/RFCOMM, USB (except WebUSB on desktop Chrome), or raw TCP port 9100.
So every printer falls into one of four buckets:

| Bucket | Meaning | Example |
|---|---|---|
| A. BLE, works in Bluefy | GATT service we can write to | Cat/GB0x, MXW01, Phomemo M02X, Niimbot, Instax Link, Zebra BLE, Star SM-L, Brother (BLE models), Dymo LT-200B |
| B. Classic SPP only | Not reachable from the browser | Peripage (all), Paperang (all), Phomemo older models, most cheap "58 mm POS" printers on SPP |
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
| F15 | **Peripage A6/A6+/A40/A40+** | Proprietary, not ESC/POS. **Classic SPP/RFCOMM only.** | SPP | RE, **not reachable** |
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
| Peripage A6, A6+ | F15 | Classic SPP only | bridge |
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
| Classic SPP printers (Peripage, Paperang, old Phomemo, most cheap POS) | ESP32-S3 bridge with Classic BT, or pair in iOS settings and print via a native app (not planned) |
| Wi-Fi / LAN printers (Epson TM, Brother QL, Zebra ZD) | Bridge that forwards raw bytes to TCP 9100; app just sends bytes over HTTP/WebSocket |
| USB printers | WebUSB works on desktop Chrome only; not iPhone |
| Color ZINK / instant film | Driver must send a JPEG/color image, not 1-bit; separate pipeline output |
| Protocol bytes unverified | Every driver ships with a "dry run" that logs bytes without printing, plus a hex-dump to paste back |

## 6. Verification rules (project policy)

- Anything marked RE is a community finding, not a spec. We mark it `unverified` in code and UI until a real unit confirms it from the debug log.
- Never request maximum heat; some cat models appear to do thermal control in the app, with no safeties on the printer (Joepie91 notes). Cap intensity and add cool-down pauses.
- Cat/MXW01 printers accept **one** BLE central at a time. Close the vendor app first.

## 7. Sources

- Cat/GB0x protocol: werwolv.net/blog/cat_printer; parzivail.github.io/ble-thermal-printer; codeberg.org/joepie91/cat-printer-protocol; github.com/faijdherbe/catprinter; github.com/NaitLee/Cat-Printer
- MXW01: github.com/guillorrr/catprinter; github.com/jeremy46231/MXW01-catprinter (PROTOCOL.md, not fetched directly); github.com/matheisenheim/agodeo-web-printer; github.com/mrinalghosh/thermo
- Phomemo: github.com/vivier/phomemo-tools; github.com/sgrankin/phomemo (M02X, PacketLogger from iOS); pyphomemo (FF02, 128-byte chunks)
- Niimbot: printers.niim.blue (connecting, protocol); multimote.github.io/niimbluelib
- Fichero/AiYin: hackaday.com/2026/03/09; github.com/JulianLorenzon/stickler
- Peripage: github.com/bitrate16/ppa6-python; Paperang: pypi.org/project/paperang-p2-lib, github.com/tinyprinter/python-paperang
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
