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
| F2 | **MXW01** (cat, Fun Print app, likely our C9) | `22 21 cmd 00 lenLo lenHi payload crc8 FF`. Same service `AE30`. Commands on `AE01`, replies on `AE02`, **image rows on `AE03`**. Cmds: `A1` status, `A2` intensity, `A9` print request `[rowsLo rowsHi 30 mode]` (mode 0 = 1 bpp, 2 = 4 bpp), `AD` flush, `AA` print-complete notify. Sequence: status, intensity, print request (wait ack), rows to AE03, flush, wait `AA`. Rows: 48 B (1 bpp) or 192 B (4 bpp, 16 grays); jobs under 90 rows are padded; one central connection only; sleeps after ~5 min. | BLE | app (unverified) |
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

## 3. Model list by category

### 3.1 Mini / cat / pocket (384 px class), the "like ours" group
| Model(s) | Family | Bucket |
|---|---|---|
| Cat GB01, GB02, GB03, GT01, YT01, MX05, MX06, MX08, MX10, X6, X6h, "Cat printer" generics | F1 | A |
| **MXW01** (JEPEErbz C9 likely) | F2 | A |
| Phomemo M02, M02S, **M02X**, M02 Pro, T02, M04S, T04 | F3 | A (new FW) / B (old) |
| Fichero D11s, AiYin D11 | F5 | A |
| Peripage A6, A6+, A40, A40+ | F15 | B |
| Paperang P1, P2, T1, Miaomiaoji | F16 | B (mostly) |
| Xiaomi / generic "Mini photo printer" | varies | B/A mixed |

### 3.2 Label printers
| Model(s) | Family | Bucket |
|---|---|---|
| Niimbot D11, D110, D101, B1, B18, B21, B3S | F4 | A (+B) |
| Phomemo D30, M110, M120, M220, P12 | F3 | A |
| MakeID L1, Marklife P11/P15 | F6 / F7 | A |
| Dymo LetraTag LT-200B | F13 | A |
| Brother PT-P710BT, PT-P910BT, PT-E310BT, PT-E560BT, QL-820NWB | F12 | A (BLE on a few), mostly B/C/D |
| Brother QL-800/810W/1100/1110NWB | F12 | C/D |
| Dymo LabelWriter 550/5XL | Dymo LW | C/D |
| Zebra ZD421/ZD621, ZQ620/ZQ630 | F11 | A (BLE) or C |

### 3.3 Instant-film and ZINK photo printers
| Model(s) | Family | Bucket |
|---|---|---|
| Instax Mini Link / Link 2 / LiPlay, Square Link, Wide Link | F14 | A |
| HP Sprocket (all), Canon Ivy / Zoemini, Polaroid Zip / Hi-Print, Kodak Mini / Step | F17 | A/B mixed |

### 3.4 Classic bigger: receipt and POS
| Model(s) | Family | Bucket |
|---|---|---|
| Epson TM-m30II/III, TM-m50, TM-P20II, TM-P60II, TM-P80II, TM-T20/T88 (LAN/USB) | F9 | A (BLE models), C/D others |
| Star SM-L200/L300, SM-S220i/S230i, SM-T300/T400, mC-Print2/3, TSP100/650 | F10 | A (SM-L), else B/C |
| Zebra ZQ110-ZQ630, QLn, ZD | F11 | A / C |
| Citizen CMP-20/30, CT-S310; Bixolon SPP-R200/R310, SRP-350 | ESC/POS or Bixolon BXL | mostly B/C (not verified) |
| Generic 58/80 mm BLE: GOOJPRT PT-210/MTP-II, Munbyn, Rongta RPP, Xprinter, HPRT, Netum, PSF588 | F8 | A |

### 3.5 Full-size office printers
HP / Canon / Epson / Brother inkjet and laser: **not reachable by Web Bluetooth** (F18). Options: print through the iOS share sheet / AirPrint from a saved PNG, or an ESP32/server bridge to IPP. Not planned as a driver.

## 4. How the app should pick a driver

1. User taps Connect. We call `requestDevice` with `acceptAllDevices: true` plus an `optionalServices` list that contains every service UUID from the table above (needed up front or Web Bluetooth blocks discovery).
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
