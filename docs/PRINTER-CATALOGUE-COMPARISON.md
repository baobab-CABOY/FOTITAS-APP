# OpenTLP vs FOTITAS: printer catalogue comparison and driver reuse matrix

Date: 2026-12-09 (Claude). Phase B and C of the printer research handoff (`PRINTER-PROTOCOLS.md` §10). **Research only: no driver, detection or compatibility status was changed. Nothing here was printed.** "Prediction" below means what the code *would* do according to the catalogue data. It is a static reading, not a test.

## 0. What was compared, exactly

| Source | Revision inspected | Licence (checked in the repo) |
|---|---|---|
| FOTITAS main `index.html` V1.7.6 BETA (`PRINTERS`, `SERVICES`, `PICKER_SVCS`, `detectModel()`, drivers) | `be16db2` | the project |
| FOTITAS `multi/index.html` registry (MULTI 0.2) | `be16db2` | the project |
| OpenTLP hardware records `packages/hardware/devices/**.md` + `families/*.md` (the files `devices.json` / `families.json` are built from) | [opentlp/opentlp `cd3e4da`](https://github.com/opentlp/opentlp/tree/cd3e4da/packages/hardware), 2026-11-27 | data CC0-1.0, code MIT (`LICENSING.md`, `THIRD-PARTY-NOTICES.md`) |
| OpenTLP drivers `packages/core/src/drivers/*` | same commit | MIT; core depends on `@mmote/niimbluelib` 0.0.1-alpha.42, `crc-32`, `pako`, `eventemitter3` |
| [opentlp/table-of-hardware](https://github.com/opentlp/table-of-hardware) (website) | `c48f075`, 2026-09-18 | CC0-1.0 + MIT |
| [Photoboot](https://github.com/marijnvandevoorde/photoboot) | `001d9e2`, 2026-12-07 | MIT |
| [sgrankin/phomemo](https://github.com/sgrankin/phomemo) (M02X, Go) | `a626a07`, 2026-05-03 | MIT |
| [s04/phomemo](https://github.com/s04/phomemo) (M02 Pro, Python) | `80d1d35`, 2026-09-23 | MIT |
| [MultiMote/niimbluelib](https://github.com/MultiMote/niimbluelib) | `1de2510`, 2026-12-06 | MIT |
| [thermal-label/labelife](https://github.com/thermal-label/labelife) | `72bcf85`, 2026-05-05 | MIT |
| [transcriptionstream/phomymo](https://github.com/transcriptionstream/phomymo) | `16297c4`, 2026-12-08 | **unclear**: README says MIT, `package.json` says ISC, no LICENSE file |
| [elyez-dev/MeowPrinter](https://github.com/elyez-dev/MeowPrinter) | `a8598ae`, 2026-04-02 | **GPL-3.0** (the handoff did not know this) |

The published `opentlp.github.io/.../devices.json` URL could not be fetched from this workspace (host blocked by the network proxy). The same records were read from the source repository at the commit above. To redo the comparison: `python3 -I scripts/compare-opentlp.py <opentlp>/packages/hardware index.html`.

**Counts at `cd3e4da`:** 161 device records, 18 protocol families. Record status: **4 verified** (Marklife L13, P12, P15, Orgsta S001), 8 reported, 149 unverified. (The handoff said 3 verified; one was added since.) None of the 4 verified devices uses a family FOTITAS has a driver for. Transports: 157 BLE, 4 serial/USB only.

## 1. Headline findings

1. **Only 28 of 161 upstream devices map cleanly onto an existing FOTITAS driver**, and that is still "family match on paper", not "works". 34 more match a family with a known caveat (width, variant, job sequence). 87 would be handed a **wrong driver** by today's auto-detect. 8 have no FOTITAS driver, 4 are not reachable over BLE at all.
2. **The FF00 fallback is the biggest risk.** `detectModel()` gives `m02x` a score of 1 for *any* device with service FF00 or the shared `E7810A71…` service. FF00 is also used by Marklife (24 records), Phomemo D/Q/P12/M04/M-series (20) and PeriPage A6+. `E7810A71…` is every Niimbot. So a Marklife P15 (picked with ALL) or a Niimbot K3 (shown without ALL, through the Niimbot service filter) would be sent M02X bytes at 384 px. What those printers do with them is unknown; either way FOTITAS logs a confident "Detected" for the wrong printer. The dropdown also defaults to M02X.
3. **FOTITAS's working M02X path is not what the M02X specialists describe**, and it still prints (owner report). FOTITAS sends `1B 40 1B 61 01 1F 11 02 04`, ≤255-row `GS v 0` bands, then `1B 64 04 1F 11 08 1F 11 0E 1F 11 07 1F 11 09`, in 160-byte chunks with a 20 ms gap. sgrankin (hardware-verified M02X, iOS PacketLogger capture) says M02X needs `1F 11 02 02`, accepts the full height in one `GS v 0`, ignores the M02 footer, needs 30–60 ms between packets, and signals completion with `1A 0F 0C`. The M02-only bytes FOTITAS sends are described as *silently ignored*, which is consistent with the owner's working prints. **Do not replace the M02X path.** Two cheap, evidence-backed experiments are listed in §7.
4. **`1A 04 xx` is probably the battery answer to `1F 11 08`** (sgrankin's table; FOTITAS sends `1F 11 08` in its footer). That is the notify STATUS.md lists as unknown. Single source, M02X only: still `unverified`. The temperature *flag* on M02X is `1A 03 A8` (normal) / `A9` (too hot), answering `1F 11 13`.
5. **Two hazards for M02X from the same source:** `1B 4E 04 nn` (M110 density, which FOTITAS's `m110` driver sends) reportedly jams an M02X until power-cycle, and probing `1F 11 nn` above `0x14` reportedly bricked one. FOTITAS's footer stays at `08/0E/07/09` (safe range). The Printer protocol lab lets a user send any hex: it should warn about `1F 11` above `14`.
6. **MXW01: FOTITAS and the OpenTLP driver send the same control bytes** (`22 21`, A2 intensity, A9 `rows 30 mode`, AD flush, ≥90 rows, LSB-first, rows on AE03). The AE03 omission is only in the OpenTLP *device record* (its structured `ble:` block lists AE30/AE01/AE02); the record body text and the OpenTLP driver both use AE03. Upstream adds what FOTITAS lacks: ~110 V5X/MXW01 rebrand names (FOTITAS knows only `MXW01`, `MXW`), the `AF30` service alias some Apple stacks show, and an `FFA0/FFA1/FFA2` variant. FOTITAS does something upstream doesn't: it waits for the `AA` print-complete notice.
7. **OpenTLP's "tiny" (cat GB01) family page mislabels its opcodes** (`a2` "set energy", `bf` "print row", `af` "set device state"). The OpenTLP driver code, the V5G family page, Photoboot and FOTITAS all use `A2` = raw row, `AF` = energy, `A6` = lattice, `BF` = compressed row. FOTITAS `gb0x` matches the code, not the page. Same lesson as AE03: check family pages against driver source.
8. **Cat variants FOTITAS does not handle:** the "prefixed" dialect `12 51 78` (LY10, LY11, LP100, JXM800), 1728-dot heads (GT08, JXM800), and the MX/YT init (Photoboot sends `F2 01 density`, quality `A4 33`, mode `BE 00`, 63-byte chunks / 6 ms for MX; FOTITAS sends the GB values `A4 32`, `BE 01` to MX05–MX11). OpenTLP files MX as "tiny standard" and has a separate V5G family; sources disagree.
9. **Niimbot is riskier than its "family match" suggests.** NiimBlueLib (the reference) has **7 print-task variants** chosen by model and protocol version (`D11_V1`, `B21_V1`, `B21_L2B`, `D110`, `B1`, `D110M_V4`, `H1S`). FOTITAS sends one fixed sequence. Head widths disagree too, and FOTITAS has a bug: `nbWidth()` tests `/^(B1|…)/` before `/^B18/`, so a B18 (OpenTLP: 96 dots) gets 384 and the 192 branch never runs. OpenTLP lists D-series on service `FEE0`; NiimBlueLib connects every model through `E7810A71…` (FEE0 is likely the advertised UUID). Needs a real log.
10. **Catalogue facts that contradict FOTITAS docs.** PeriPage A6+ has a hardware-observed **BLE** path (FF00/FF02/FF01, 576 dots, one 72-byte write per row; source ouor/my-bt-printers), while `PRINTER-PROTOCOLS.md` F15 says "Classic SPP only". Photoboot also drives Paperang P1/P2 over BLE (🧪, not tried). Fichero is three different things depending on the source: a Marklife L13 alias (OpenTLP, *verified*), a LuckPrinter-SDK printer (Photoboot, FOTITAS F5), and FOTITAS's MULTI stub. T02 is "M02 family" for sgrankin/s04/FOTITAS but "M-series" for OpenTLP.
11. **Photoboot is the closest architecture to FOTITAS**: a `BleTransport` interface with a Web Bluetooth backend *and* a Capacitor native backend already in use (`src/printers/transport.ts`, `native.ts`), a `PrinterBase` that owns chunking, write timeouts, pacing and reconnect, per-model width/margin in one `models.ts`, and fake-printer tests (26 + 16 cases). Its own status column says only the Phomemo P2/P2S is ✅; everything else is 🧪.

## 2. Summary of the prediction

Read "family match" as "the right family of bytes would be sent at the right width". It is the best case, before any hardware.

| Verdict | Devices |
|---|---|
| WRONG DRIVER RISK | 87 |
| family match, with caveat | 34 |
| family match, no known caveat | 28 |
| no FOTITAS driver | 8 |
| unreachable | 4 |


## 3. FOTITAS-only models (in FOTITAS, not in OpenTLP)

| FOTITAS entry | Why it is not upstream | Note |
|---|---|---|
| JEPEErbz C9 (`cat` = MXW01 driver; owner reports it prints) | Retail brand, not a BLE name | Its BLE name and the presence of AE03 are still not in a log (STATUS open item) |
| Name prefixes `MXW`, `X6`, `CAT`/`Cat` (cat) | Upstream lists exact names, not loose prefixes | `CAT`/`Cat` and `X6` are wide nets: they also catch V5X/V5C devices that need other bytes |
| Phomemo `Phomemo` and `Mr.in` prefixes | Upstream has `Mr.in`, `Mr.in_M02`, `Mr.in_M02S` as exact names | `Phomemo` catches every Phomemo, including D30/Q30/P12 |
| Niimbot B203 width 384 | Upstream: 400 dots | width mismatch |
| Generic BLE ESC/POS receipt (GOOJPRT, PT-210, MTP-II, Munbyn, Xprinter, HPRT, PSF588, "Printer", "POS", "Thermal") | Out of OpenTLP's scope | [escpos-printer-db](https://github.com/receipt-print-hq/escpos-printer-db) (CC-BY-4.0) is the catalogue for these. The names `Printer`, `POS`, `Thermal` are generic enough to catch cat printers named `…Printer` |
| MULTI stubs `fichero`, `makeid` | Fichero: see finding 10. MakeID L1: absent upstream | Still stubs; nothing new to unblock MakeID |

## 4. Upstream families with no FOTITAS driver

| OpenTLP family | Devices | Transport | What it would take | Worth it for FOTITAS? |
|---|---|---|---|---|
| `marklife` (0x1F, zlib window 10) | 24 (3 verified: L13, P12, P15) | BLE FF00/FF02 | New driver; zlib needs `pako` or `CompressionStream` with raw deflate + custom window; acknowledged queries | Only family with verified upstream records. Mostly 96-dot label makers; P50/L50 are 384-dot. Medium |
| `phomemo-dq` (D30/D35/D50/Q30/Q31/Q32, D110) | 9 | BLE FF00 | Rotated raster, `1B 37` heat, `1F 11` media | Narrow labels (96 dots); low for photos |
| `phomemo-p12` (P12, P12 Pro, A30) | 3 | BLE FF00 | Response-paced setup exchanges | Tape; low |
| `phomemo-m04` (M04S, M04AS) | 2 | BLE FF00 | 300 dpi, selectable widths | Already "planned" in FOTITAS; medium |
| `phomemo-m-series` (M03, M200, M221, M250, M260, T02 per OpenTLP) | 6 | BLE FF00 | `1B 37` heat, `1D 7C` density, `1B 4A` feed | M03 is a 432-dot pocket printer; medium |
| `peripage-raw-gsv0` (A6, A6+, C6, C6+, P21) | 7 (A6+ reported) | BLE (A6+ observed), serial | `10 FF FE 01` enable, `GS v 0`, row-by-row writes | Contradicts our "SPP only" note; **high** if an A6+ really prints over BLE |
| `catprinter-v5c` (YTB01) | 1 | BLE AE30 | `56 88` framing, A7 flow control | Today it would get `gb0x` bytes (wrong). Low volume |
| `funny-lx` (BH-01 / LX-D) | 1 | BLE FFE6 | Authentication challenge (5A 0A/0B) | Low |
| `phomemo` (generic, M04) | 1 | BLE | – | – |
| `nelko-p21`, `tspl` (PM-241), `yk-astra-p1` (Orgsta S001) | 4 | serial / USB only | Native or bridge transport | Not reachable from Bluefy |

Not in OpenTLP but in Photoboot (🧪, not tried there): **Paperang P1/P2 over BLE** (`02 cmd 00 len payload crc32 03`, CRC seed `0x35769521`, ≤500 B of whole rows), **LuckPrinter SDK** printers (LuckJingle D1/L1/S1, Crafts & Co 3128, Fichero pocket, Lidl/SilverCrest Mini Pocket Printer: wake `12 × 00`, `10 FF …` enable, `GS v 0`, firmware-dependent enable/stop).

## 5. Transport check

- All four FOTITAS-family printers (cat, MXW01, Phomemo FF00, Niimbot) are BLE GATT: reachable from Bluefy, Chrome, and a future Capacitor BLE build.
- Every BLE service in the catalogue except `FFE6` (Funny LX) and `FEE0` (OpenTLP's Niimbot D-series value) is already in FOTITAS `SERVICES` (`optionalServices`). `AF30`, `FFE0`, `FFF0`, `18F0` are there too.
- Serial/USB-only upstream devices (Nelko P21, Phomemo PM-241/-BT, Orgsta S001): out of reach for the web app; native Android or the ESP32 bridge.
- Labelife: only 9 of its 95 devices list BLE (others SPP/USB). Its value is the TSPL encoder, not reach.
- Photoboot's transport split (Web Bluetooth + Capacitor) is the same split `STORE-PORT.md` plans; OpenTLP additionally has Web Serial, WebUSB, Capacitor Classic/USB and Node transports.

## 6. Driver reuse matrix

Effort: S = a day or less, M = a few days, L = a week or more. "Port" means re-write the logic into FOTITAS's single file (no new dependency), with attribution. Nothing below has been tested by FOTITAS on hardware.

| Candidate | Exact source | Models / variant | Service · write · notify | Framing / checksum | Raster | Chunk / pacing | Flow control / completion | Upstream hardware evidence | Tests upstream | Licence / deps | Port effort | Regression risk vs FOTITAS |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **OpenTLP MXW01** | [`drivers/catprinter-mxw01/`](https://github.com/opentlp/opentlp/tree/cd3e4da/packages/core/src/drivers/catprinter-mxw01) (`mxw01-protocol.ts`, `mxw01-driver.ts`) | ~110 V5X names; AE30, AF30 and FFA0 variants | AE30 · AE01 ctl / AE03 data · AE02 (FFA0 · FFA1 · FFA2) | `22 21 cmd 00 len16 payload crc8(0x07) FF` | 384, LSB-first, ≥90 rows | 48 B per AE03 write, 10 ms | A9 ack awaited; **no wait for AA** | MXW01 "reported" (jeremy46231 PROTOCOL.md) | spec files for protocol, raster, driver | MIT, no deps | S (names + AF30/FFA0 data only) | Low if only names/aliases are taken; FOTITAS bytes already match |
| **OpenTLP M02** | [`drivers/phomemo-m02/`](https://github.com/opentlp/opentlp/tree/cd3e4da/packages/core/src/drivers/phomemo-m02) | M02, M02S, M02X, M02 Pro (one driver) | FF00 · FF02 · FF03 | `10 FF FE 01` wake, `1B 40`, `1B 37 07 heat 02`, one `GS v 0`, `1B 4A 08` | MSB-first, 384/576 | own chunker | none | all "Untested" | spec files | MIT | – | **High**: different bytes from the owner-working M02X path. Do not use for M02X |
| **sgrankin M02X** | [`PROTOCOL.md`](https://github.com/sgrankin/phomemo/blob/a626a07/PROTOCOL.md), `printer/` (Go) | M02X only | FF00 · FF02 (WwR) · FF01/FF03 | `1F 11 08`, `1F 11 37 64`, `AA AB AC 02`, `1F 11 0B`, then `1B 40 1F 11 02 02` + one full-height `GS v 0` | 384, MSB-first | ≤182 B, 30–60 ms | wait for `1A 0F 0C` before disconnecting | **verified by printing** (one unit, fw 1.0.3) | Go tests (`printer_test.go`) | MIT; protocol facts only (Go) | S for the two experiments in §7 | Medium: change only behind a switch, compare with the working path |
| **s04 M02 Pro** | [`s04/phomemo`](https://github.com/s04/phomemo/tree/80d1d35) | M02 Pro tested; M02S/M02/T02 untested | FF00 | ESC/POS M02 family | 576 | – | print-complete + status + cancel | M02 Pro hardware-tested | Python tests | MIT | M (only if an M02 Pro is bought) | n/a (no FOTITAS M02 Pro path; FOTITAS would send 384 px) |
| **OpenTLP Tiny (cat)** | [`drivers/catprinter-tiny/`](https://github.com/opentlp/opentlp/tree/cd3e4da/packages/core/src/drivers/catprinter-tiny) | GB/GT/LY/MX/YT, standard + `12 51 78` prefixed, BF RLE rows | AE30 · AE01 · AE02 | `51 78` (or `12 51 78`) + crc8 | 384 (+1728), LSB-first | per driver | AE notify pause | GB01, LY10 "reported" | spec files | MIT, no deps | S (prefixed dialect, compressed rows optional) | Low for new names; medium if `gb0x` bytes change |
| **Photoboot cat** | [`src/printers/cat.ts`](https://github.com/marijnvandevoorde/photoboot/blob/001d9e2/src/printers/cat.ts) | GB vs MX variant (F2 density, A4 33, BE 00, 63 B / 6 ms) | AE30 · AE01 · AE02 | `51 78` + crc8 | 384, LSB-first | 200 B default; MX 63 B / 6 ms | AE 10/00 pause, 3 s cap | 🧪 not tried | fake-printer tests | MIT | S | Low: FOTITAS gb0x is unverified anyway; adopt MX init behind detection |
| **Photoboot MXW01** | [`src/printers/mxw01.ts`](https://github.com/marijnvandevoorde/photoboot/blob/001d9e2/src/printers/mxw01.ts) | MXW01, Flying Tiger, StickerMate, C17 | AE30 · AE01 / AE03 · AE02 | same as FOTITAS | 384 | base chunker | waits for `AA` (15 s + 20 ms/row) | 🧪 | yes | MIT | – | None needed: FOTITAS already equivalent |
| **Photoboot Phomemo** | [`src/printers/phomemo.ts`](https://github.com/marijnvandevoorde/photoboot/blob/001d9e2/src/printers/phomemo.ts) | P2/P2S ✅; M02 family, M110 labels 🧪 | tries FF00, AE30, E7810A71 | `1B 40 1F 11 02 density`, 128-row `GS v 0`, label footer `1F F0 05 00 1F F0 03 00` | 576 / 384 | 200 B | `1F 11 08` keep-alive | **P2S printed** | 16 tests | MIT | S (P2/P2S support) | Low: new model; keep M02X path separate |
| **Photoboot base + transport** | [`base.ts`](https://github.com/marijnvandevoorde/photoboot/blob/001d9e2/src/printers/base.ts), [`transport.ts`](https://github.com/marijnvandevoorde/photoboot/blob/001d9e2/src/printers/transport.ts), [`native.ts`](https://github.com/marijnvandevoorde/photoboot/blob/001d9e2/src/printers/native.ts) | all | `Channel {service, write, notify, data, noResponse}` | – | – | chunk queue, write timeout, `pace()` hook | reconnect, restoreDevice | Web + Capacitor in production | yes | MIT | M (as a design to copy, not code) | Medium: touches every driver; do it in the store branch, not in V1.7.x |
| **NiimBlueLib** | [`src/print_tasks/`](https://github.com/MultiMote/niimbluelib/tree/1de2510/src/print_tasks), [`printer_models.ts`](https://github.com/MultiMote/niimbluelib/blob/1de2510/src/printer_models.ts) | ~60 models, 7 print tasks, model id from the printer | E7810A71 · BEF8D6C9 (write + notify) | `55 55 cmd len data xor AA AA` | per model, 203/300 dpi | ack per packet | status polling, RFID media | reference implementation; per-model evidence not tabulated | yes | MIT, TypeScript, alpha versions | M (port the task table) or L (vendor the lib) | Low: FOTITAS niimbot is unverified and single-sequence |
| **OpenTLP Niimbot** | [`drivers/niimbot/`](https://github.com/opentlp/opentlp/tree/cd3e4da/packages/core/src/drivers/niimbot) | wraps NiimBlueLib + media catalogue | as above | via NiimBlueLib | – | – | – | – | spec | MIT + niimbluelib | – | Same as NiimBlueLib, with an extra dependency |
| **OpenTLP M110** | [`drivers/phomemo-m110/`](https://github.com/opentlp/opentlp/tree/cd3e4da/packages/core/src/drivers/phomemo-m110) | M110, M110S, M120, M220 | FF00 · FF02 · FF03 | `1B 4E 0D speed`, `1B 4E 04 density`, `1F 11 media`, `GS v 0`, `1F F0 05 00 1F F0 03 00` | MSB-first | – | – | M110 "reported" | spec | MIT | S (compare) | Low: FOTITAS m110 already sends the same sequence; widths differ (M220 576) |
| **OpenTLP PeriPage** | [`drivers/peripage/`](https://github.com/opentlp/opentlp/tree/cd3e4da/packages/core/src/drivers/peripage) | A6, A6+, C6, C6+, P21 | FF00 · FF02 · FF01 (A6+) | `10 FF FE 01`, density `10 FF 10 00 n`, `GS v 0`, `1B 4A`, `10 FF FE 45` | 384/576 MSB-first | header write, then one write per row | – | A6+ BLE path hardware-observed by a third party | spec | MIT | M | n/a (new family) — but FF00 would currently route it to `m02x` |
| **OpenTLP Marklife** | [`drivers/marklife/`](https://github.com/opentlp/opentlp/tree/cd3e4da/packages/core/src/drivers/marklife) | 24 records, 3 verified | FF00 · FF02 | `1F` + cmd, zlib (window 10) raster | MSB-first | own flow control | acknowledged queries | **verified** (L13, P12, P15) | spec | MIT + `pako` | M | n/a (new family) |
| **Labelife** | [`thermal-label/labelife`](https://github.com/thermal-label/labelife/tree/72bcf85) | 95 OEM label printers | 9 BLE, rest SPP/USB | TSPL-II, vendor ESC/POS | – | – | – | 0 verified / 95 untested | yes | MIT, pnpm monorepo | L | n/a; future label work |
| **Phomymo** | [`transcriptionstream/phomymo`](https://github.com/transcriptionstream/phomymo/tree/16297c4) | Phomemo registry | FF00 etc. | Phomemo | – | – | – | not stated per model | Playwright | **licence unclear** | – | Do not copy code until the licence is settled; facts only |
| **MeowPrinter** | [`elyez-dev/MeowPrinter`](https://github.com/elyez-dev/MeowPrinter/tree/a8598ae) | GB01/02/03 (compressed), MX05/06/08 feed quirk | AE30 | `51 78` | – | – | – | not stated per model | – | **GPL-3.0** | – | No code into FOTITAS (licence). Facts (feed quirk, GB03 compression) may be cited |

## 7. Smallest safe next milestone

**Update 2026-12-09 evening:** the owner asked for all of it. M-A, M-B and the driver ports are in V1.7.7 (CHANGELOG). Kept from the plan: unknown FF00 names still get M02X (owner safety), the MX cat init stays GB (sources disagree), Marklife 0x1F / P12 / Funny LX have no driver yet.

Original proposal:

Nothing here changes the bytes FOTITAS sends to the two printers that work.

**M-A: "Detect honestly" (code, small, no new dependency).**
1. Stop scoring FF00 / `E7810A71…` alone as M02X. If the name is not a known M02-family name, log "FF00 printer, family unknown" and leave the choice to the user, instead of a confident "Detected M02X". Same for `E7810A71…` without a Niimbot name.
2. Add upstream *names* as data, each with its evidence level: the ~110 V5X/MXW01 rebrand names (OpenTLP + Photoboot), Marklife/PeriPage/Phomemo D-Q-P names mapped to "known printer, no FOTITAS driver yet" (so the user sees "not supported yet" instead of the wrong driver).
3. Fix `nbWidth()` order so B18 gets its own width, and record widths from OpenTLP as `catalogued` hints, not facts.
4. Tests: extend `t13` with a Marklife-named FF00 device, a Niimbot K3, a PeriPage A6+ and a V5X rebrand name. Simulation only.

**M-B: M02X evidence, no behaviour change by default.**
1. Decode `1A 04 xx` as "battery? (unverified, per sgrankin)" and `1A 03 A8/A9`, `1A 0F 0C` in the log.
2. Behind an Advanced switch (off by default): wait for `1A 0F 0C` instead of the timed auto-disconnect. Owner prints once each way and pastes the log.
3. Warn in the Printer protocol lab before sending `1F 11` with an opcode above `0x14`.

**Later, only after M-A/M-B and a purchase:** port the Photoboot MX cat init behind detection (needs an MX unit), port NiimBlueLib's print-task table (needs a Niimbot), a PeriPage A6+ BLE driver (needs a unit), and the registry schema + transport interface for the store build (Photoboot's `Channel`/`PrinterBase` shape is the model to follow).

Evidence states for the future registry stay as in the handoff: `catalogued` → `protocol_documented` → `driver_implemented` → `community_print_verified` → `fotitas_connection_verified` → `fotitas_print_verified`, plus `experimental` / `unsupported`.

## 8. Full 161-device table (generated)

Column "FOTITAS picker": would the device appear without the ALL chip. "FOTITAS driver": what `detectModel()` would pick, approximated from the record's name and service. Widths: FOTITAS prints 384 px for everything except Niimbot.

| OpenTLP id | Model | Family | Transport | Dots | Service | Upstream status | FOTITAS picker | FOTITAS driver | Prediction |
|---|---|---|---|---|---|---|---|---|---|
| `generic_ytb01` | Generic YTB01 | catprinter-v5c | ble | 384 | ae30 | reported | yes | gb0x | WRONG DRIVER RISK: would get gb0x |
| `generic_mxw01` | Generic MXW01 | catprinter-v5x | ble | 384 | ae30 | reported | yes | cat | family match |
| `generic_bh01` | Generic BH-01 | funny-lx | ble | 384 | ffe6 | reported | no (needs ALL) | - | no FOTITAS driver |
| `marklife_a50` | Marklife A50 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_d1` | Marklife D1 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_d100` | Marklife D100 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_d200` | Marklife D200 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_d210` | Marklife D210 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_etz0535` | Marklife ET-Z0535 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_etz0537` | Marklife ET-Z0537 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_l13` | Marklife L13 | marklife | ble | 96 | ff00 | verified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `marklife_l50` | Marklife L50 | marklife | ble | 384 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_l80` | Marklife L80 | marklife | ble | 576 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 576 |
| `marklife_lp15` | Marklife LP15 | marklife | ble | 96 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `marklife_lp90` | Marklife LP90 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_lpc74` | Marklife LPC74 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_m1` | Marklife M1 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_p11` | Marklife P11 | marklife | ble | 96 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `marklife_p12` | Marklife P12 | marklife | ble | 96 | ff00 | verified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `marklife_p15` | Marklife P15 | marklife | ble | 96 | ff00 | verified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `marklife_p1s` | Marklife P1S | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_p50` | Marklife P50 | marklife | ble | 384 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_p50s` | Marklife P50S | marklife | ble | 384 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `marklife_p7` | Marklife P7 | marklife | ble | 96 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `marklife_p80` | Marklife P80 | marklife | ble | 576 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 576 |
| `marklife_p80s` | Marklife P80S | marklife | ble | 576 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 576 |
| `marklife_t3` | Marklife T3 | marklife | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `nelko_p21` | Nelko P21 | nelko-p21 | serial | 96 | — | unverified | no (not BLE) | - | unreachable: serial only |
| `niimbot_a20` | NIIMBOT A20 | niimbot | ble | 400 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 400 |
| `niimbot_a203` | NIIMBOT A203 | niimbot | ble | 400 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 400 |
| `niimbot_a63` | NIIMBOT A63 | niimbot | ble | 851 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 851 |
| `niimbot_a8` | NIIMBOT A8 | niimbot | ble | 576 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 576 |
| `niimbot_a8p` | NIIMBOT A8 P | niimbot | ble | 576 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 576 |
| `niimbot_b1` | NIIMBOT B1 | niimbot | ble | 384 | e7810a71… | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b11` | NIIMBOT B11 | niimbot | ble | 384 | e7810a71… | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b16` | NIIMBOT B16 | niimbot | ble | 96 | e7810a71… | unverified | yes | niimbot | family match; width: FOTITAS 384 vs record 96; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b18` | NIIMBOT B18 | niimbot | ble | 96 | e7810a71… | unverified | yes | niimbot | family match; width: FOTITAS 384 vs record 96; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b18s` | NIIMBOT B18S | niimbot | ble | 96 | e7810a71… | unverified | yes | niimbot | family match; width: FOTITAS 384 vs record 96; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b1pro` | NIIMBOT B1 PRO | niimbot | ble | 567 | e7810a71… | unverified | yes | niimbot | family match; width: FOTITAS 384 vs record 567; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b2` | NIIMBOT B2 | niimbot | ble | 384 | e7810a71… | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot |
| `niimbot_b203` | NIIMBOT B203 | niimbot | ble | 400 | e7810a71… | unverified | yes | niimbot | family match; width: FOTITAS 384 vs record 400; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b21` | NIIMBOT B21 | niimbot | ble | 384 | e7810a71… | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b21c2b` | NIIMBOT B21 C2B | niimbot | ble | 384 | e7810a71… | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b21l2b` | NIIMBOT B21 L2B | niimbot | ble | 384 | e7810a71… | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b21pro` | NIIMBOT B21 PRO | niimbot | ble | 591 | e7810a71… | unverified | yes | niimbot | family match; width: FOTITAS 384 vs record 591; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b21s` | NIIMBOT B21S | niimbot | ble | 384 | e7810a71… | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b21sc2b` | NIIMBOT B21S C2B | niimbot | ble | 384 | e7810a71… | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b2pro` | NIIMBOT B2 PRO | niimbot | ble | 567 | e7810a71… | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 567 |
| `niimbot_b3` | NIIMBOT B3 | niimbot | ble | 600 | e7810a71… | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 600 |
| `niimbot_b31` | NIIMBOT B31 | niimbot | ble | 600 | e7810a71… | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 600 |
| `niimbot_b32` | NIIMBOT B32 | niimbot | ble | 851 | e7810a71… | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 851 |
| `niimbot_b32r` | NIIMBOT B32R | niimbot | ble | 851 | e7810a71… | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 851 |
| `niimbot_b3s` | NIIMBOT B3S | niimbot | ble | 576 | e7810a71… | unverified | yes | niimbot | family match; width: FOTITAS 384 vs record 576; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b3sp` | NIIMBOT B3S P | niimbot | ble | 576 | e7810a71… | unverified | yes | niimbot | family match; width: FOTITAS 384 vs record 576; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b4` | NIIMBOT B4 | niimbot | ble | 832 | e7810a71… | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 832 |
| `niimbot_b50` | NIIMBOT B50 | niimbot | ble | 400 | e7810a71… | unverified | yes | niimbot | family match; width: FOTITAS 384 vs record 400; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_b50w` | NIIMBOT B50W | niimbot | ble | 384 | e7810a71… | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_c1` | NIIMBOT C1 | niimbot | ble | 178 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 178 |
| `niimbot_d101` | NIIMBOT D101 | niimbot | ble | 192 | fee0 | unverified | yes | niimbot | family match; width: FOTITAS 96 vs record 192; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_d11` | NIIMBOT D11 | niimbot | ble | 96 | fee0 | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_d110` | NIIMBOT D110 | niimbot | ble | 96 | fee0 | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_d110m` | NIIMBOT D110 M | niimbot | ble | 96 | fee0 | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_d11h` | NIIMBOT D11 H | niimbot | ble | 142 | fee0 | unverified | yes | niimbot | family match; width: FOTITAS 96 vs record 142; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_d11pro` | NIIMBOT D11 PRO | niimbot | ble | 142 | fee0 | unverified | yes | niimbot | family match; width: FOTITAS 96 vs record 142; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_d11s` | NIIMBOT D11S | niimbot | ble | 96 | fee0 | unverified | yes | niimbot | family match; one FOTITAS job sequence vs 7 NiimBlueLib print tasks |
| `niimbot_ep2mh` | NIIMBOT EP2M H | niimbot | ble | 567 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 567 |
| `niimbot_ep3m` | NIIMBOT EP3M | niimbot | ble | 851 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 851 |
| `niimbot_et10` | NIIMBOT ET10 | niimbot | ble | 1600 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 1600 |
| `niimbot_h1` | NIIMBOT H1 | niimbot | ble | 96 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 96 |
| `niimbot_h1s` | NIIMBOT H1S | niimbot | ble | 96 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 96 |
| `niimbot_k2` | NIIMBOT K2 | niimbot | ble | 448 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 448 |
| `niimbot_k3` | NIIMBOT K3 | niimbot | ble | 640 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 640 |
| `niimbot_k3w` | NIIMBOT K3 W | niimbot | ble | 640 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 640 |
| `niimbot_m2` | NIIMBOT M2 | niimbot | ble | 384 | e7810a71… | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot |
| `niimbot_m2h` | NIIMBOT M2 H | niimbot | ble | 567 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 567 |
| `niimbot_m3` | NIIMBOT M3 | niimbot | ble | 851 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 851 |
| `niimbot_mp3k` | NIIMBOT MP3K | niimbot | ble | 640 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 640 |
| `niimbot_mp3kw` | NIIMBOT MP3K W | niimbot | ble | 640 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 640 |
| `niimbot_n1` | NIIMBOT N1 | niimbot | ble | 96 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 96 |
| `niimbot_p1` | NIIMBOT P1 | niimbot | ble | 697 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 697 |
| `niimbot_p18` | NIIMBOT P18 | niimbot | ble | 662 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 662 |
| `niimbot_p1s` | NIIMBOT P1S | niimbot | ble | 662 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 662 |
| `niimbot_s1` | NIIMBOT S1 | niimbot | ble | 384 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot |
| `niimbot_s3` | NIIMBOT S3 | niimbot | ble | 384 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot |
| `niimbot_s6` | NIIMBOT S6 | niimbot | ble | 576 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 576 |
| `niimbot_s6p` | NIIMBOT S6 P | niimbot | ble | 600 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 600 |
| `niimbot_t2s` | NIIMBOT T2S | niimbot | ble | 832 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 832 |
| `niimbot_t6` | NIIMBOT T6 | niimbot | ble | 384 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot |
| `niimbot_t7` | NIIMBOT T7 | niimbot | ble | 384 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot |
| `niimbot_t8` | NIIMBOT T8 | niimbot | ble | 567 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 567 |
| `niimbot_t8s` | NIIMBOT T8S | niimbot | ble | 851 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 851 |
| `niimbot_tp2mh` | NIIMBOT TP2M H | niimbot | ble | 591 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 591 |
| `niimbot_z401` | NIIMBOT Z401 | niimbot | ble | 851 | — | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x, needs niimbot; width: FOTITAS 384 vs record 851 |
| `peripage_a6_203` | PeriPage A6 (203 dpi) | peripage-raw-gsv0 | ble | 384 | — | unverified | no (needs ALL) | - | no FOTITAS driver |
| `peripage_a6_304` | PeriPage A6 (304 dpi) | peripage-raw-gsv0 | ble | 384 | — | unverified | no (needs ALL) | - | no FOTITAS driver |
| `peripage_a6_plus` | PeriPage A6+ | peripage-raw-gsv0 | ble | 576 | ff00 | reported | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 576 |
| `peripage_c6` | PeriPage C6 | peripage-raw-gsv0 | ble | 384 | — | unverified | no (needs ALL) | - | no FOTITAS driver |
| `peripage_c6_plus` | PeriPage C6+ | peripage-raw-gsv0 | ble | 576 | — | unverified | no (needs ALL) | - | no FOTITAS driver |
| `peripage_p21_203` | PeriPage P21 (203 dpi) | peripage-raw-gsv0 | ble | 384 | — | unverified | no (needs ALL) | - | no FOTITAS driver |
| `peripage_p21_304` | PeriPage P21 (304 dpi) | peripage-raw-gsv0 | ble | 384 | — | unverified | no (needs ALL) | - | no FOTITAS driver |
| `phomemo_m04` | Phomemo M04 | phomemo | ble | 384 | — | unverified | no (needs ALL) | - | no FOTITAS driver |
| `phomemo_d110` | Phomemo D110 | phomemo-dq | ble | 96 | ff00 | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `phomemo_d30` | Phomemo D30 | phomemo-dq | ble | 96 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `phomemo_d30s` | Phomemo D30S | phomemo-dq | ble | 96 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `phomemo_d35` | Phomemo D35 | phomemo-dq | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_d50` | Phomemo D50 | phomemo-dq | ble | 192 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 192 |
| `phomemo_q30` | Phomemo Q30 | phomemo-dq | ble | 96 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `phomemo_q30s` | Phomemo Q30S | phomemo-dq | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_q31` | Phomemo Q31 | phomemo-dq | ble | 96 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `phomemo_q32` | Phomemo Q32 | phomemo-dq | ble | 96 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `phomemo_m03` | Phomemo M03 | phomemo-m-series | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_m200` | Phomemo M200 | phomemo-m-series | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_m221` | Phomemo M221 | phomemo-m-series | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_m250` | Phomemo M250 | phomemo-m-series | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_m260` | Phomemo M260 | phomemo-m-series | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_t02` | Phomemo T02 | phomemo-m-series | ble | 384 | ff00 | unverified | yes | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_m02` | Phomemo M02 | phomemo-m02 | ble | 384 | ff00 | unverified | yes | m02x | family match (variant caveat) |
| `phomemo_m02pro` | Phomemo M02 Pro | phomemo-m02 | ble | 576 | ff00 | unverified | yes | m02x | family match (variant caveat); width: FOTITAS 384 vs record 576 |
| `phomemo_m02s` | Phomemo M02S | phomemo-m02 | ble | 384 | ff00 | unverified | yes | m02x | family match (variant caveat) |
| `phomemo_m02x` | Phomemo M02X | phomemo-m02 | ble | 384 | ff00 | unverified | yes | m02x | family match (variant caveat) |
| `phomemo_m04as` | Phomemo M04AS | phomemo-m04 | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_m04s` | Phomemo M04S | phomemo-m04 | ble | ? | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x |
| `phomemo_m110` | Phomemo M110 | phomemo-m110 | ble | ? | ff00 | reported | yes | m110 | family match |
| `phomemo_m110s` | Phomemo M110S | phomemo-m110 | ble | 384 | ff00 | unverified | yes | m110 | family match |
| `phomemo_m120` | Phomemo M120 | phomemo-m110 | ble | ? | ff00 | unverified | yes | m110 | family match |
| `phomemo_m220` | Phomemo M220 | phomemo-m110 | ble | 576 | ff00 | unverified | yes | m110 | family match; width: FOTITAS 384 vs record 576 |
| `phomemo_a30` | Phomemo A30 | phomemo-p12 | ble | 120 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 120 |
| `phomemo_p12` | Phomemo P12 | phomemo-p12 | ble | 96 | ff00 | reported | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `phomemo_p12pro` | Phomemo P12 Pro | phomemo-p12 | ble | 96 | ff00 | unverified | no (needs ALL) | m02x | WRONG DRIVER RISK: would get m02x; width: FOTITAS 384 vs record 96 |
| `generic_gb01` | Generic Cat Printer GB01 | tiny | ble | 384 | ae30 | reported | yes | gb0x | family match |
| `generic_gb02` | Generic Cat Printer GB02 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_gb03` | Generic Cat Printer GB03 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_gb04` | Generic Cat Printer GB04 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_gb05` | Generic Cat Printer GB05 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_gt01` | Generic Cat Printer GT01 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_gt02` | Generic Cat Printer GT02 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_gt04` | Generic Cat Printer GT04 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_gt08` | Generic Cat Printer GT08 | tiny | ble | 1728 | ae30 | unverified | yes | gb0x | family match; width: FOTITAS 384 vs record 1728 |
| `generic_gt09` | Generic Cat Printer GT09 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_jxm800` | Generic Cat Printer JXM800 | tiny | ble | 1728 | ae30 | unverified | yes | gb0x | family match; width: FOTITAS 384 vs record 1728; prefixed 12 51 78 dialect not in FOTITAS |
| `generic_lp100` | Generic Cat Printer LP100 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match; prefixed 12 51 78 dialect not in FOTITAS |
| `generic_ly01` | Generic Cat Printer LY01 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_ly02` | Generic Cat Printer LY02 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_ly03` | Generic Cat Printer LY03 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_ly05` | Generic Cat Printer LY05 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_ly10` | Generic Cat Printer LY10 | tiny | ble | 384 | ae30 | reported | yes | gb0x | family match; prefixed 12 51 78 dialect not in FOTITAS |
| `generic_ly11` | Generic Cat Printer LY11 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match; prefixed 12 51 78 dialect not in FOTITAS |
| `generic_mx05` | Generic Cat Printer MX05 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_mx06` | Generic Cat Printer MX06 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_mx08` | Generic Cat Printer MX08 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_mx09` | Generic Cat Printer MX09 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_mx10` | Generic Cat Printer MX10 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_mx11` | Generic Cat Printer MX11 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_mx12` | Generic Cat Printer MX12 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_mx13` | Generic Cat Printer MX13 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_mxtp` | Generic Cat Printer MXTP | tiny | ble | ? | ae30 | unverified | yes | gb0x | family match |
| `generic_yt01` | Generic Cat Printer YT01 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `generic_yt02` | Generic Cat Printer YT02 | tiny | ble | 384 | ae30 | unverified | yes | gb0x | family match |
| `phomemo_pm241` | Phomemo PM-241 | tspl | usb | 816 | — | unverified | no (not BLE) | - | unreachable: usb only |
| `phomemo_pm241bt` | Phomemo PM-241-BT | tspl | usb/serial | 816 | — | unverified | no (not BLE) | - | unreachable: usb/serial only |
| `orgsta_s001` | Orgsta S001 | yk-astra-p1 | serial | 90 | — | verified | no (not BLE) | - | unreachable: serial only |


Regenerate with `python3 -I scripts/compare-opentlp.py <opentlp>/packages/hardware index.html`. Upstream status values are copied as-is from the records and are **not** FOTITAS evidence.
