# Printers and families: the table

Updated 2026-12-23. **This is the list to look at first.** What each byte means: `PRINTER-PROTOCOLS.md`. What really printed: `STATUS.md`.

How to read "Proof":
- **Printed by us** = the owner saw it print from FOTITAS.
- **Printed by others** = another open project shows a real print with these commands. A good sign, not our proof.
- **Read only** = commands read from code or a manual. Nobody we can name printed with them.
- **Unknown** = we do not know its language.

"In app" = in `main`.

## 1. Families

| Family | Printers | How it talks | Channel | Driver | Where | Proof |
|---|---|---|---|---|---|---|
| Phomemo M02 / M02X | M02, M02X, T02 | ESC/POS picture blocks | BLE FF00 | `m02x` | in app | **Printed by us** (M02X) |
| Cat MXW01 / V5X | MXW01, JEPEErbz C9 | `22 21` packets, picture on AE03 | BLE AE30 | `cat` | in app | **Printed by us** (C9) |
| Cat `51 78`, TiMini recipes | SC03h "P7", GB03, X6h… | `51 78` packets | BLE AE30 | `tiny` | in app | **Printed by us** (SC03h) |
| Cat `51 78`, older guess | GB01, GB02, GT01, YT01, LY10 | `51 78` packets | BLE AE30 | `gb0x` | in app | Read only |
| PeriPage | A6, A6+, P21, A9, A40, P10 | `10 FF` commands around ESC/POS picture blocks | BLE FF00 | `peripage` | in app | **Printed by us** (one unit, model unknown) |
| Phomemo labels | M110, M120, M220, M221 | ESC/POS block + speed, darkness, paper type | BLE FF00 | `m110` | in app | **Printed by us** (M110; long prints and darkness still open. M221: whole picture, position being tuned) |
| Niimbot | about 70 models | `55 55` packets, 7 job types | BLE E7810A71 | `niimbot` | in app | **Printed by us** (B1; roll distortion open) |
| Phomemo 300 dpi | P2, P2S, M02 Pro, M02S, M03, M04S, M200 | ESC/POS blocks, other start bytes | BLE FF00 | `phomemo` | in app | Printed by others (P2S, M02 Pro) |
| Phomemo small labels | D30, D35, Q30 | ESC/POS block, turned 90° | BLE FF00 | `dq` | in app | Read only |
| LuckPrinter | LuckJingle, Lidl, Crafts & Co, A4 rolls | `10 FF F1` start and stop | BLE FF00 | `luck`, `luck2` | in app | Others report it works |
| Paperang | P1, P2, P3, F1 | `02 … 03` packets, CRC-32 with a key | Classic; BLE on some | `paperang`, `paperang2` | in app | Printed by others (Classic) |
| Receipt printers | GOOJPRT, Xprinter, RPP02… | standard ESC/POS | BLE, several channels | `escpos`, `escpos2` | in app | Read only |
| Label language TSPL | Rongta RP4xx, D1; Phomemo PM241; iDPRT | text commands (`SIZE`, `GAP`, `BITMAP`) | BLE, several channels | `tspl`, `label2` | in app | Read only |
| Label language ZPL / CPCL | Zebra; Rongta RP42x, RPP30 | text commands | BLE | `label2` | in app | Printed by others (RPP30) |
| **Rongta R22 / R22A** | R22, R22A; R22B probably | **own language**: `A3 1E 1C` packets, handshake, compressed picture | BLE FF00, credits on FF03 | `rongta` | in app | **Printed by us** (R22A, V1.9.2, Chrome on a Mac) |
| **Nelko** | P21, P22 | TSPL text, 96-dot head, 0 = black | **BLE FF00** and Classic | `label2` | in app | Printed by others (P21) |
| Marklife L11 | P12, P15 (and P7, P11) | `10 FF` commands, plain picture | BLE FF00, credits on FF03 | `marklife2` | in app | Printed by others (P12, P15) |
| Marklife YXQ | S2, P50, S8, X2, D210… | `1F` commands, zip-compressed picture, **a different order per model** | BLE FF00 | `marklife2` | in app; S2 has its own order | Printed by others (S2 only) |
| Marklife JBIG | D100, D200, X4, L100, X8, U210 | JBIG-compressed picture | BLE / Classic | none | not possible yet | Nobody has a working encoder |
| **Phomemo M832 (A4)** | M832, M832D | same words as the M02 family, 300 dpi, whole page in one block | "M832" over Classic; FF02 over BLE is a hint in one project | `m832` | V1.10.1 | Printed by others |
| Phomemo tape | P12, A30 | six start commands + block | BLE FF00 | `phtape` | in app | Read only |
| Funny Print | LX-D, BH-01 | check answer, numbered packets | BLE FFE6 | `funny2` | in app | Read only |
| Others | Fichero D11s, PD-A4, MakeID, LetraTag, Supvan, Detonger, Polono PM290C, Instax, P-touch | one language each | mostly BLE; P-touch Classic | see `PRINTER-PROTOCOLS.md` §13 | in app | Mixed |
| **YHK** | `YHK-xxxx`, anko JLR-79430 | ESC/POS picture blocks + `1D 49 F0` darkness, **needs flow control** | BLE ISSC 49535343 (advertises AF30), Classic | `yhk` | V1.10.1 | Printed by others (BLE and USB) |
| **TSPL labels and rolls** | Clabel CT221D (CT221B, CT320 by name only), Beeprt BY-480BT / BY-482BT / BY-426 | TSPL text, 0 = black | BLE ISSC 49535343, 18F0, FFF0 | `tspl2` (new); `tspl` | V1.10.1 | **Printed by us with the older `tspl`** (both, V1.10.0, owner log 2026-12-30; too much blank paper, Beeprt 48 mm wide only). `tspl2`: not printed yet |
| Poooli | L1, L2, L3 | own language, **not** proven to be Paperang | Classic in the one write-up found | none | wait | Unknown to us (page could not be opened) |

## 2. To do, in order

The 18 V2 drivers are live since V1.9.3 (owner, 2026-12-23). None of them has printed for us yet.

| # | What | Why | How sure |
|---|---|---|---|
| 1 | **Done in V1.9.3:** Nelko `P21` / `P22` get their own driver | The app read "P21" as "P2…" (Phomemo) | Seen in simulation; no owner print |
| 2 | **Done:** Rongta R22A prints (V1.9.2, 2026-12-23). Idea: read the paper size from the roll's own tag (`PRINTER-PROTOCOLS.md` §14) | After each print the R22A sent `0A32001E060001`; `32` and `1E` are 50 and 30, the roll in it | One roll seen, a guess until a second size |
| 3 | **Done in the next version:** an unknown printer is asked about before M02X commands are sent (`src/app/unknown.js`) | Any unknown FF00 printer got the M02X driver, with a warning only in the log | Seen in simulation. Owner decided 2026-12-23: ask first |
| 4 | **S2 done in V1.9.3:** captured order, tested. Still open: P50 group, its own order | S2 capture: `1F 70 01 d`, `10 FF F1 02`, picture, `1D 0C`, `10 FF F1 45`. PR 35 sent one mixed order to S2, P50, P80 and D-models | S2 high; P50 and others only read |
| 5 | **Done in V1.9.3:** Marklife D100, D200 no longer get the zip picture. A plain `D100` still goes to a cat driver there | PR 35 sent them the zip picture. One project lists D100 as JBIG, another puts D100 and D200 together on a separate closed library. The plain name `D100` goes to a cat driver | Medium: nobody printed on one |
| 6 | **Built in V1.10.1:** Phomemo M832 | `1F 11` paper, `1F 11 02` darkness, `1F 11 35 00`, one `GS v 0`, feed `1B 64`. Never use these bytes on an M02X | High for Classic; BLE unknown |
| 7 | Names missing: ET-Z0535, Jammuk_S2, M50 (like S2); LP25, BARABOGOP12 (like P12) | Same hardware under another name | Listed by one project, untested |
| 8 | Label sizes missing (§4) | From the owner's spreadsheet | Sizes only, no risk to a printer |
| 9 | **Built in V1.10.1:** YHK, own driver with flow control | `PRINTER-PROTOCOLS.md` §15 | High for one model printed by its author; no print by us |
| 10 | **Built in V1.10.1:** Clabel CT221D and Beeprt BY-480BT, driver `tspl2` | Owner logs 2026-12-30, `PRINTER-PROTOCOLS.md` §16 | Language sure (printed with `tspl`); pulling the paper back and the wide page are not printed yet |
| 11 | **Built in V1.10.1:** names `DOLEWA` (like LX-D), `M100` (like M110) | Same hardware families under another name | Listed by other projects, untested here |

R22 facts to build from (typedrat/rongta has **no licence**: facts only, write our own code): packet `A3 1E 1C 00 len type class sub len data crc`; ask `01/01` and `01/06`; answer with 16 characters of MD5(serial + fixed text); darkness `05/04` = `03 08 0–15`; picture `05/0B`, `05/0E`, `05/0D`, `05/0C`, Huffman-compressed, 1 = black, 384 dots. Finished = "printing" then "idle", never the first "idle".

## 3. The owner's research files, checked (2026-12-23)

Four guides and one spreadsheet, compared with the source code of the 12 projects listed at the end. **Six of the repositories they name could not be opened** (missing or private): `JJJJs/catprinter`, `polskafan/phomemo_m110`, `javier-sedano/nelko-p21`, `imcrazytwkr/paperang-python`, `ddddxxx/Paperang`, `kjy00302/niimbot-printer`.

### Wrong: do not use

| The files say | What the source shows |
|---|---|
| Rongta R22 / R22A speaks TSPL, or ESC/POS | Own language with a handshake (typedrat/rongta) |
| Paperang darkness = `04`, key = `0B` | Darkness = `19` hex, key = `18` hex (python-paperang and miaomiaoji-tool agree) |
| PeriPage picture = `10 FF FE 01` + sizes; feed = `10 FF FE 45` | `10 FF FE 01` only starts the job; the picture is `GS v 0`; feed is `1B 4A n`. Our driver, which printed, does this |
| Niimbot tag `1A` gives width and height | It gives bar code, serial number, labels total and used, and type. No size |
| Niimbot "Connect" = `40`; `BEF8D6C9` is the service | Connect = `C1`, `40` = printer info; the service is `E7810A71`, `BEF8D6C9` is the channel inside it |
| Niimbot B1 uses the 4-byte page size | The 6-byte one; with 4 bytes the first B1 print is blank or repeats |
| Niimbot D110M V4 uses 7 and 6 bytes | It uses 9 and 13 |
| TSPL: 1 = black | 0 = black (one of the files says so itself) |
| Phomemo M02X = M02 | Similar, not equal: `1B 4E 04` jams an M02X and some `1F 11` values are reported to brick it (`PRINTER-PROTOCOLS.md` §11) |
| PeriPage A40 = 1664 dots | 1728 (A40+ 1848) |
| All Marklife P models and D200 are one language | Three languages, see §1 |
| Poooli = Paperang copy | No source found for it |
| MX05–MX10 = GB01 language | Disputed: TiMini puts MX05–MX13 with the MXW01 family. Our app decides on the AE03 channel, keep that |
| Build it in Swift, six drivers | The plan is one web engine inside Capacitor, so the drivers are not rewritten |

### Right, and already done
Cat `51 78` packets, checksum and pause / resume · M110 start and end bytes · 255-row blocks on M02 · Niimbot packets and rows · TSPL text · finding channels after connecting · small pieces with pauses · dithering · a test card · "do not trust channel numbers".

### New and kept
Nelko over BLE with its status and tag bytes · Marklife's three languages and the 95-byte limit of the S2 (bigger pieces are accepted and lost) · M832 · the label sizes below · R22, found while checking, not in the files.

## 4. Label sizes the app does not have yet (mm, width × height)

- Narrow: 6×22, 15×26, round 15
- Small: 25×10, 25×30, 25×40, 30×60, 57×32
- Wide: 60×90, 70×40, 70×50, 70×70, 75×25, 75×100, 75×125, 100×75, round 70
- Special: cable 15×65, lab vial 25×12 and 35×15, A4 210×297, Letter 216×279

Spreadsheet errors: its calculator shows 0 padding for a 50 mm label, but 50 mm = 400 dots and the head has 384, so 1 mm is cut on each side. "48 mm = 567 dots" at 300 dpi is arithmetic; these heads have 576 dots.

## 5. Every model in the app

Written by a script from the app itself. After a printer change: `cd tests && npm ci`, then `node scripts/printer-table.cjs`. Which driver a Bluetooth name gets: `node scripts/printer-table.cjs --detect NAME`. Run the script again after every printer change.

<!-- generated:start (node scripts/printer-table.cjs) -->
289 model rows, 35 drivers.

### `aiyin2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| PD-A4 / Jadens / Gloryang (A4, 1632 dots) | 1632 | 203 | `PD-A4` `JADENS` |
| Fichero / AiYin D11s (12 mm labels) | 96 | 203 | `FICHERO` `D11s_` `AiYin` |

### `cat`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| MXW01 / V5X (Fun Print, WalkPrint) | 384 | 203 | `MXW01` `MXW13` `MXW18` `MXW-W5` `V5X` `C17` `STICKERMATE` `INSTANTPRINTPLUS` +88 |

### `cat2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Cat X2 / MXW01 / C17 / MXW-W5… | 384 | 203 | `X2` `MXW01` `C17` `MXW-W5` `PORTABLEPRINTER` `INSTANTPRINTPLUS` `REKA` `HDMDT-00` +3 |
| Cat MX01 / MXPC-100 / URBANWORXKIDSCAMERA / BQ01… | 384 | 200 | `MX01` `MXPC-100` `URBANWORXKIDSCAMERA` `BQ01` `BQ05` `BQ95B` `BQ95C` `BQ95` +29 |
| Cat Professional Printer (A4) | 1632 | 200 | `Professional Printer` |
| Cat Shipping Printer | 864 | 200 | `Shipping Printer` |
| Cat Pocket Printer / Luxorp.PX10 / EMX-040256 / SeznikEcho… | 384 | 200 | `Pocket Printer` `Luxorp.PX10` `EMX-040256` `SeznikEcho` `TCM690464` `UXPORTMIP` `DL_GE225` `ML-MP-01` +28 |
| Cat ewtto ET-Z0504 / IM.04 / X103H / SC05… | 384 | 200 | `ewtto ET-Z0504` `IM.04` `X103H` `SC05` `X102` `X5HP` `X6HP` `P7H` +6 |
| Cat Label Printer | 96 | 200 | `Label Printer` |
| Cat MINIPRINTER / JL-BR22 | 384 | 200 | `MINIPRINTER` `JL-BR22` |
| Cat Mini Printer | 384 | 200 | `Mini Printer` |
| Cat SeznikNeo / RS9000 / XiaoWa / JRX01… | 384 | 200 | `SeznikNeo` `RS9000` `XiaoWa` `JRX01` `QDX01` `wts07` `CP01` `DY49` +6 |
| Cat CMT-0510 / SC03 / SC04 / GV-MA211… | 384 | 200 | `CMT-0510` `SC03` `SC04` `GV-MA211` `IprintIt` `DY01` `LP6` `S101` +2 |
| Cat DL_X2Pro | 576 | 300 | `DL_X2Pro` |
| Cat DL_X7Pro (A4) | 1280 | 300 | `DL_X7Pro` |
| Cat MV-B530 / GL-VS9 / QDID / X9 (A4) | 1632 | 200 | `MV-B530` `GL-VS9` `QDID` `X9` |
| Cat GB03PH / GB03SH / A33 | 384 | 200 | `GB03PH` `GB03SH` `A33` |
| Cat JXM800 (A4) | 1664 | 200 | `JXM800` |
| Cat A41III (A4) | 1664 | 300 | `A41III` |
| Cat GB02SH | 384 | 200 | `GB02SH` |
| Cat ZPA4Z1 (A4) | 1664 | 200 | `ZPA4Z1` |
| Cat JX001 / JX002 / JX003 / JX004… | 384 | 200 | `JX001` `JX002` `JX003` `JX004` `JX005` `JX006` |
| Cat PR07 / XW003 / XW009 / M01… | 384 | 200 | `PR07` `XW003` `XW009` `M01` `P5AI` `AI01` `LY02` |
| Cat ZP801 / XW006 / PR89 / X8-L… (A4) | 1632 | 200 | `ZP801` `XW006` `PR89` `X8-L` `X8-W` |
| Cat A41II / A42II / A200 (A4) | 1664 | 200 | `A41II` `A42II` `A200` |
| Cat GT08 / GW08 / XW005 (A4) | 1728 | 200 | `GT08` `GW08` `XW005` |
| Cat LGM01 / X7HP / PT001 / U1 | 384 | 200 | `LGM01` `X7HP` `PT001` `U1` |
| Cat PR893 / XW007 (A4) | 2448 | 300 | `PR893` `XW007` |
| Cat SC03H / FC02 | 384 | 200 | `SC03H` `FC02` |
| Cat LP100 | 384 | 200 | `LP100` |
| Cat PR02 / XW008 | 384 | 200 | `PR02` `XW008` |
| Cat XW004 / PR35 | 576 | 200 | `XW004` `PR35` |
| Cat A4300 (A4) | 2496 | 300 | `A4300` |
| Cat DL_X2 | 384 | 200 | `DL_X2` |
| Cat DL_X7 | 864 | 200 | `DL_X7` |
| Cat MPA81 / A43 (A4) | 1632 | 200 | `MPA81` `A43` |
| Cat YTB01 | 384 | 200 | `YTB01` |
| Cat ZP802 (A4) | 2496 | 300 | `ZP802` |
| Cat XW001 | 384 | 200 | `XW001` |
| Cat XW002 | 576 | 300 | `XW002` |
| Cat BQ02 / BQ03 / BQ17 | 384 | 200 | `BQ02` `BQ03` `BQ17` |
| Cat 15P3 / YK06 | 96 | 200 | `15P3` `YK06` |
| Cat WL01 / 58P5 / S01 | 384 | 200 | `WL01` `58P5` `S01` |
| Cat FL01 / KF-5 | 384 | 200 | `FL01` `KF-5` |
| Cat GB03 / GB06 / ZHHC | 384 | 200 | `GB03` `GB06` `ZHHC` |
| Cat GT01 / GT03 | 384 | 200 | `GT01` `GT03` |
| Cat GT09 / GT10 (A4) | 1664 | 200 | `GT09` `GT10` |
| Cat BH03 | 384 | 203 | `BH03` |
| Cat WQ02 | 96 | 200 | `WQ02` |
| Cat ai01 | 384 | 200 | picked by hand |
| Cat AN01 | 384 | 200 | `AN01` |
| Cat D100 | 864 | 200 | `D100` |
| Cat GB01 | 384 | 200 | `GB01` |
| Cat GB02 / GB04 | 384 | 200 | `GB02` `GB04` |
| Cat GB05 | 384 | 200 | `GB05` |
| Cat GT02 | 384 | 200 | `GT02` |
| Cat GT04 | 384 | 200 | `GT04` |
| Cat PR88 / X8 (A4) | 1664 | 200 | `PR88` `X8` |
| Cat GW09 (A4) | 1728 | 200 | `GW09` |
| Cat LT01 / M2 | 384 | 200 | `LT01` `M2` |
| Cat LY01 | 384 | 200 | `LY01` |
| Cat LY03 / X5 / X7 | 384 | 200 | `LY03` `X5` `X7` |
| Cat LY05 | 576 | 200 | `LY05` |
| Cat LY10 | 384 | 200 | `LY10` |
| Cat LY11 | 576 | 300 | `LY11` |
| Cat MX03 | 576 | 200 | `MX03` |
| Cat PR30 | 576 | 200 | `PR30` |
| Cat MX07 | 384 | 200 | `MX07` |
| Cat HD1 | 576 | 200 | `HD1` |
| Cat L1 / U2 | 96 | 200 | `L1` `U2` |
| Cat P4 (A4) | 1624 | 200 | `P4` |

### `detonger`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Detonger 48 mm (203 dpi) | 384 | 203 | `DETONG` `DothanTech` `/-[DO][0-9]{4,5}[0-9A-Z]{2,5}[0-9]{2}$/i` |
| Detonger 48 mm (300 dpi) | 560 | 300 | picked by hand |
| Detonger P1 (40 mm) | 320 | 203 | picked by hand |
| Detonger P0 (12 mm) | 96 | 203 | picked by hand |

### `dq`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Phomemo D30 / Q30 / Q31 / Q32 (12 mm labels) | 96 | 203 | `D30` `D30S` `Q30` `Q31` `Q32` `D110` |
| Phomemo D35 / Q30S | 120 | 203 | `D35` `Q30S` |
| Phomemo D50 | 192 | 203 | `D50` |

### `escpos`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Receipt printer 58 mm (ESC/POS) | 384 | 203 | `MTP-` `MPT-` `PT-210` `PT210` `MP210` `RPP02` `Printer001` `GOOJPRT` |
| Receipt printer 80 mm (ESC/POS) | 576 | 203 | `MPT-3` `MTP-3` |
| Rongta RPP02 / RPP300 receipt (ESC/POS) | 384 | 203 | `RPP02` `RPP300` `RPP2` `RPP3` |

### `escpos2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Receipt 58 mm V2 (384 dots) | 384 | 203 | `POS-58` `POS58` `M58` `ZJ-58` `GZM58` `MHT-P5` `NETUM` `Netum` +5 |
| Receipt 80 mm V2 (576 dots) | 576 | 203 | `POS-80` `POS80` `M80` `ZJ-80` `MHT-P8` `RPP80` `RPP320` `RP80` +5 |
| Receipt 112 mm V2 (832 dots) | 832 | 203 | `MHT-L1081` `RPP410` `POS-110` |
| Rongta RPP02N / RPP200 / RPP300 V2 | 384 | 203 | `RPP200` `RPP210` |
| Old receipt printer 58 mm (ESC * columns) | 384 | 203 | picked by hand |

### `funny2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Funny Print LX-D / BH-01 | 384 | 203 | `LX-D` `DOLEWA` `BH-01` `LX-D02` `LX-D2` `LX-D3` `LX-D5` |

### `gb0x`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Cat GB01-05 / GT01 / X5-X8 / LY0x | 384 | 203 | `GB01` `GB02` `GB03` `GB04` `GB05` `GT01` `GT02` `GT04` +14 |
| Cat MX05-MX13 / YT01 / PD01 | 384 | 203 | `MX05` `MX06` `MX08` `MX09` `MX10` `MX11` `MX12` `MX13` +6 |
| Cat LY10 / LY11 / LP100 (12 51 78) | 384 | 203 | `LY10` `LY11` `LP100` |

### `instax`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Instax mini / Square / Wide Link | 384 | 203 | `INSTAX` |

### `label2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Rongta RP420 / RP421 / RP425 V2 (ZPL, 4 inch) | 832 | 203 | picked by hand |
| Rongta / Rekdom TSPL V2 (4 inch) | 832 | 203 | `RP422` `RP410` |
| Rongta / Rekdom TSPL V2 (48 mm) | 384 | 203 | picked by hand |
| Rongta RPP30 / RPP320 labels (CPCL, 72 mm) | 576 | 203 | `RPP30` |
| Zebra ZD / ZQ / ZT (ZPL, Bluetooth LE) | 384 | 203 | `ZQ` `ZD4` `ZD6` `ZT2` `ZT4` `ZSB` `Zebra` |
| Zebra ZPL 4 inch | 832 | 203 | picked by hand |
| Polono PM290C / PM290 | 384 | 203 | `PM290C` `PM290` |
| Phomemo D520 / PM-241 (TSPL, 4 inch) | 832 | 203 | `D520` `PM-241` `PM241` |
| Nelko P21 / P22 (TSPL, 12 mm) | 96 | 203 | `Nelko` `P21` `P22` |
| Nelko PL70e / PM220 / PM230 (TSPL) | 384 | 203 | `PL70` `PM220` `PM230` |
| iDPRT / HPRT / Xprinter 4 inch (TSPL) | 832 | 203 | `SP410` `SP420` `SP320` `XP-420` `XP-460` `XP-D463` `N41` `D450` +4 |

### `letratag`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| DYMO LetraTag 200B (12 mm tape) | 32 | 203 | `Letratag` |

### `luck`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| LuckJingle D1 / L1 / S1, Crafts & Co, Lidl pocket printer | 384 | 203 | `LuckP_D1` `LuckP_L1` `LuckP_L3` `LuckP_S1` `LUCKJINGLE` `DP_D1` `DP_S1` `DP-L1` +5 |
| Marklife P50 | 384 | 203 | `P50` `LP50` |

### `luck2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Luck LuckP_A41 (A4) | 1616 | 203 | `LuckP_A41_` |
| Luck LuckP_A42 (A4) | 1616 | 203 | `LuckP_A42_` |
| Luck ITP05 / DP_ITP05 / TPA46 / DP_A4… (A4) | 1648 | 203 | `ITP05_` `DP_ITP05_` `TPA46_` `DP_A4_` `DP-A4_` `DP_8038_` |
| Luck ITP06 / DP_ITP06 / TPA46Pro (A4) | 1648 | 203 | `ITP06_` `DP_ITP06_` `TPA46Pro_` |
| Luck QIRUI_Q1 | 384 | 203 | `QIRUI_Q1_` |
| Luck QIRUI_Q2 | 576 | 300 | `QIRUI_Q2_` |
| Luck D80 / DP_D80 / DP-D80 / E80… (A4) | 1648 | 203 | `D80-` `D80_` `DP_D80_` `DP-D80_` `E80_` `CASA-01_` |
| Luck DP_D80H (A4) | 2496 | 300 | `DP_D80H_` |
| Luck DP_A80H (A4) | 2496 | 300 | `DP_A80H_` |
| Luck PPA2LH | 576 | 300 | `PPA2LH_` |
| Luck APA49H (A4) | 2496 | 300 | `APA49H_` |
| Luck APA46Y (A4) | 1648 | 203 | `APA46Y_` |
| Luck APL86H (A4) | 2496 | 300 | `APL86H_` |
| Luck APA40 / APA42 / APA43 (A4) | 1648 | 203 | `APA40_` `APA42_` `APA43_` |
| Luck E49 / APA49 (A4) | 1648 | 203 | `E49_` `APA49_` |
| Luck PPA2H | 576 | 300 | `PPA2H_` |
| Luck PPA2L | 384 | 203 | `PPA2L_` |
| Luck APA41 (A4) | 1648 | 203 | `APA41_` |
| Luck APL86 (A4) | 1648 | 203 | `APL86_` |
| Luck PPA2 | 384 | 203 | `PPA2_` |
| Luck A40 (A4) | 1648 | 203 | `A40_` |
| Luck U8 (A4) | 1648 | 203 | `U8_` |

### `m02x`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Phomemo M02X | 384 | 203 | `M02X` `M02D` `M02E` `MR2` `M02A` `KP-Q1` |
| Phomemo M02 / T02 | 384 | 203 | `M02` `M02C` `Mr.in` `T02` `T02E` `Q02E` `C02E` `Memoking` +1 |

### `m110`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Phomemo M110 / M120 (labels) | 384 | 203 | `M110` `M120` `M102` `M002` `Q002` `Q009` `Q011` `Q026` +24 |
| Phomemo M220 / M221 (labels) | 576 | 203 | `M220` `M221` `Q054` `Q155` |
| Phomemo M221 (labels) | 576 | 203 | `M221` `Q218` |
| Phomemo label printer (Q-name) | 384 | 203 | `Q0` `Q1` `Q2` |
| Ponek / Aimotech M100 (labels) | 384 | 203 | `M100` `CY-M100` |

### `m832`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Phomemo M832 / M832D (A4, 2352 dots) | 2352 | 300 | `M832` |

### `makeid`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| MakeID L1-C (16 mm tape) | 96 | 203 | `L1C` `L1-C` |
| MakeID E1 (tape) | 96 | 203 | `MakeID` |

### `marklife2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Marklife P15 / P11 / P7 / L12 (12 mm) | 96 | 203 | `P15` `P11` `P7` `L12` `LP15` `LP90` `PPS1` `BTW` +3 |
| Marklife L13 / Lidl Silvercrest DP-L13 (12 mm) | 96 | 203 | `L13` `DP-L13` `SILVERCREST` `MUNBYN L13` |
| Marklife P12 (12 mm) | 96 | 203 | picked by hand |
| Marklife P50 / P50S / L50 V2 (48 mm) | 384 | 203 | `P50S` `L50` |
| Marklife P80 / P80S / L80 (72 mm) | 576 | 203 | `P80` `P80S` `L80` |
| Marklife D210 / LPC74 (48 mm) | 384 | 203 | `D210` `LPC74` |
| Marklife S2 / Jammuk S2 / ET-Z0535 / M50 (48 mm) | 384 | 203 | `S2` `Jammuk_S2` `ET-Z0535` `M50` |

### `mini2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Mini CorePrint / Teal Printer / Purple Printer / B Pink Printer… | 384 | 203 | `CorePrint` `Teal Printer` `Purple Printer` `B Pink Printer` `Cherry Printer` `Floral Printer` `Check Printer` `Smiley Printer` +2 |
| Mini HP6-C | 93 | 203 | `HP6-C` |
| Mini S001 | 90 | 203 | `S001` |
| Mini eleph tspl p1 | 384 | 203 | picked by hand |
| Mini toprint hprt esc p11 | 88 | 203 | picked by hand |
| Mini toprint hprt esc yhk | 376 | 203 | picked by hand |
| Mini toprint hprt esc zl1 | 384 | 203 | picked by hand |
| Mini toprint tspl p1 | 384 | 203 | picked by hand |
| Eleph label P1 (ESC mode) | 384 | 203 | picked by hand |

### `niimbot`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Niimbot A1 |  | 300 | `A1` |
| Niimbot A1 PRO |  | 300 | `A1 PRO` |
| Niimbot A20 | 400 | 203 | `A20` |
| Niimbot A203 | 400 | 203 | `A203` |
| Niimbot A63 | 851 | 300 | `A63` |
| Niimbot A8 | 576 | 203 | `A8` |
| Niimbot A8 P | 576 | 203 | `A8 P` |
| Niimbot B1 | 384 | 203 | `B1` |
| Niimbot B1 PRO | 567 | 300 | `B1 PRO` |
| Niimbot B1 SE |  | 203 | `B1 SE` |
| Niimbot B11 | 384 | 203 | `B11` |
| Niimbot B16 | 96 | 203 | `B16` |
| Niimbot B18 | 96 | 203 | `B18` |
| Niimbot B18S | 96 | 203 | `B18S` |
| Niimbot B2 | 384 | 203 | `B2` |
| Niimbot B2 PRO | 567 | 300 | `B2 PRO` |
| Niimbot B203 | 400 | 203 | `B203` |
| Niimbot B21 | 384 | 203 | `B21` |
| Niimbot B21 PRO | 591 | 300 | `B21 PRO` |
| Niimbot B21 C2B | 384 | 203 | `B21 C2B` |
| Niimbot B21 L2B | 384 | 203 | `B21 L2B` |
| Niimbot B21S | 384 | 203 | `B21S` |
| Niimbot B21S C2B | 384 | 203 | `B21S C2B` |
| Niimbot B3 | 600 | 203 | `B3` |
| Niimbot B31 | 600 | 203 | `B31` |
| Niimbot B32 | 851 | 300 | `B32` |
| Niimbot B32R | 851 | 300 | `B32R` |
| Niimbot B3S | 576 | 203 | `B3S` |
| Niimbot B3S A |  | 203 | `B3S A` |
| Niimbot B3S P | 576 | 203 | `B3S P` |
| Niimbot B4 | 832 | 203 | `B4` |
| Niimbot B4 PRO |  | 300 | `B4 PRO` |
| Niimbot B50 | 400 | 203 | `B50` |
| Niimbot B50W | 384 | 203 | `B50W` |
| Niimbot C1 | 178 | 300 | `C1` |
| Niimbot D101 | 192 | 203 | `D101` |
| Niimbot D11 | 96 | 203 | `D11` |
| Niimbot D11 H | 142 | 300 | `D11 H` |
| Niimbot D11 PRO | 142 | 300 | `D11 PRO` |
| Niimbot D110 | 96 | 203 | `D110` |
| Niimbot D110 M | 96 | 203 | `D110 M` |
| Niimbot D11S | 96 | 203 | `D11S` |
| Niimbot EP1C |  | 300 | `EP1C` |
| Niimbot EP2M H | 567 | 300 | `EP2M H` |
| Niimbot EP3M | 851 | 300 | `EP3M` |
| Niimbot ET10 | 1600 | 203 | `ET10` |
| Niimbot H1 | 96 | 203 | `H1` |
| Niimbot H1S | 96 | 203 | `H1S` |
| Niimbot K2 | 448 | 203 | `K2` |
| Niimbot K3 | 640 | 203 | `K3` |
| Niimbot K3 ITD |  | 203 | `K3 ITD` |
| Niimbot K3 W | 640 | 203 | `K3 W` |
| Niimbot K4 |  | 203 | `K4` |
| Niimbot M2 H | 567 | 300 | `M2 H` |
| Niimbot M3 | 851 | 300 | `M3` |
| Niimbot MP3K | 640 | 203 | `MP3K` |
| Niimbot MP3K W | 640 | 203 | `MP3K W` |
| Niimbot N1 | 96 | 203 | `N1` |
| Niimbot P1 | 697 | 300 | `P1` |
| Niimbot P18 | 662 | 300 | `P18` |
| Niimbot P1S | 662 | 300 | `P1S` |
| Niimbot S1 | 384 | 203 | `S1` |
| Niimbot S3 | 384 | 203 | `S3` |
| Niimbot S6 | 576 | 203 | `S6` |
| Niimbot S6 P | 600 | 203 | `S6 P` |
| Niimbot T2S | 832 | 203 | `T2S` |
| Niimbot T6 | 384 | 203 | `T6` |
| Niimbot T7 | 384 | 203 | `T7` |
| Niimbot T8 | 567 | 300 | `T8` |
| Niimbot T8S | 851 | 300 | `T8S` |
| Niimbot TP2M H | 591 | 300 | `TP2M H` |
| Niimbot Z401 | 851 | 300 | `Z401` |
| Niimbot (other models) | 384 | 203 | `NIIMBOT` `Niimbot` |

### `niimbot2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Niimbot task B1 (B1, B21 C2B, M2, N1, D101, D110 M) | 384 | 203 | picked by hand |
| Niimbot task D110 (D110, B21S, newer D11) | 384 | 203 | picked by hand |
| Niimbot task D110M_V4 (D11 H, B1 Pro, B21 Pro, C1, EP1C) | 384 | 203 | picked by hand |
| Niimbot task D11_V1 (old D11, D11S) | 384 | 203 | picked by hand |
| Niimbot task B21_V1 (B21) | 384 | 203 | picked by hand |
| Niimbot task B21_L2B (B21 L2B) | 384 | 203 | picked by hand |
| Niimbot task H1S (H1S) | 384 | 203 | picked by hand |

### `paperang`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Paperang P1 | 384 | 203 | `Paperang` `MiaoMiaoJi` |
| Paperang P2 / P2S | 576 | 300 | `Paperang_P2` `Paperang P2` |
| Paperang (other models) | 384 | 203 | `Paperang` `PAPERANG` |

### `paperang2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Paperang P1 / P1S V2 | 384 | 203 | `Paperang_P1` |
| Paperang P2 / P2S / P3 V2 (300 dpi) | 576 | 300 | `Paperang_P2` `Paperang_P3` |
| Paperang F1 (A4) | 1728 | 203 | `Paperang_F1` |

### `peripage`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| PeriPage A6+ / C6+ (304 dpi) | 576 | 300 | `PeriPage+` `PeriPage A6+` `PPG A6+` `PeriPage C6+` `PPG C6+` |
| PeriPage A6 / C6 | 384 | 203 | `PeriPage A6` `PeriPage C6` `PPG A6 SD` |
| PeriPage P21 | 384 | 203 | `PPG P21` `PeriPage P21` |
| PeriPage A6 HD (304 dpi) | 384 | 300 | `PPG A6 HD` `PPG A6 UD` `PPG A6 UHD` |
| PeriPage P21 HD (304 dpi) | 384 | 300 | `PPG P21 HD` `PPG P21 UD` `PPG P21 UHD` |
| PeriPage P21+ | 576 | 300 | `PPG P21+` `PeriPage P21+` |
| PeriPage P10 / P10 Pro (12 mm tape) | 96 | 203 | `PPG P10` `PeriPage P10` |
| PeriPage A9 / A9s / A9 Pro (80 mm) | 576 | 203 | `PeriPage A9` `PPG A9` `PeriPage_A9` |
| PeriPage A40 (A4) | 1728 | 203 | `PeriPage A40` `PPG A40` |
| PeriPage (other models) | 384 | 203 | `PeriPage` `PPG` |

### `phomemo`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Phomemo M02 Pro | 576 | 300 | `M02 Pro` `M02PRO` `sandymaro` `Mr.in_M02 Pro` `Mr.in_M02PRO` |
| Phomemo M02S | 576 | 300 | `M02S` `Mr.in_M02S` |
| Phomemo P2 / P2S | 552 | 300 | `P2` |
| Phomemo M03 | 432 | 203 | `M03` |
| Phomemo M200 | 608 | 203 | `M200` |
| Phomemo M250 / M260 | 576 | 203 | `M250` `M260` |
| Phomemo M04S / M04AS | 600 | 300 | `M04S` `M04AS` |

### `phomemo2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Phomemo M02 / T02 V2 (careful bytes only) | 384 | 203 | picked by hand |
| Phomemo M02 Pro V2 | 576 | 300 | `M02 Pro` |
| Phomemo M02S V2 | 576 | 300 | `M02S` |
| Phomemo M110 V2 (Print Master bytes) | 384 | 203 | `M110` |
| Phomemo M120 V2 (Print Master bytes) | 384 | 203 | `M120` |

### `phtape`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Phomemo P12 / P12 Pro (tape) | 96 | 203 | `P12` `P12 Pro` `Q037` `Q090` `Q091` `Q094` `Q112` `Q129` +1 |
| Phomemo A30 (tape) | 120 | 203 | `A30` `Q113` `Q534` `Q294` `Q295` `Q574` `Q695` `Q732` +2 |
| Phomemo D30 / Q30 V2 (other header) | 96 | 203 | picked by hand |

### `ptouch`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Brother PT-P300BT (12 mm tape) | 64 | 180 | `PT-P300` |
| Brother PT-P710BT and others (24 mm tape) | 128 | 180 | `PT-P710` `PT-P910` `PT-D` `PT-E` |
| Brother PT-P710BT and others (12 mm tape) | 64 | 180 | picked by hand |

### `rongta`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Rongta R22 / R22A / R22B (48 mm) | 384 | 203 | `R22` `R22A` `R22B` |

### `supvan`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Supvan T50 / A50, Katasymbol T50M Pro (48 mm) | 384 | 203 | `T50` `T0096` `T0117` `T0118` `T0129` `T0147` `T0148` `T0170` +33 |
| Supvan T80 / A80 (72 mm) | 576 | 203 | `T80` |
| Supvan / Katasymbol E10, T10, T11, T12, A10 (12 mm) | 96 | 203 | `T0010` `T0026` `T0035` `T0039` `T0043` `T0065` `T0060` `T0126` +87 |
| Supvan / Katasymbol E11, E12 (12 mm) | 96 | 203 | `T0187` `T0188` `T0189` `T0190` `T0228` `T0229` `T0194` `T0195` +18 |

### `tspl`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Rongta D1 (labels, TSPL) | 384 | 203 | `RT-D1` `Rongta D1` `RONGTA D1` `D1-` |
| Rongta RP410 / RP420 / RP425 (4-inch, TSPL) | 832 | 203 | `RP410` `RP420` `RP421` `RP425` `RP4` |
| Rongta / Rekdom label printer (TSPL) | 384 | 203 | `RONGTA` `Rongta` `REKDOM` `Rekdom` `RT-L` `RTL` |

### `tspl2`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Clabel CT221D / CT221B (2 inch) | 384 | 203 | `CT221` `Clabel 221` `CLABEL` |
| Beeprt BY-480BT / BY-482BT / BY-426 (4 inch) | 864 | 203 | `BY-480` `BY-482` `BY-426` `Beeprt` `PEDOOLO` |
| Clabel CT320B / CT320D (3 inch) | 576 | 203 | `CT320` |
| Other TSPL printer, 2 inch (48 mm) | 384 | 203 | picked by hand |
| Other TSPL printer, 3 inch (72 mm) | 576 | 203 | picked by hand |
| Other TSPL printer, 4 inch (104 mm) | 832 | 203 | picked by hand |

### `v5c`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Cat YTB01 (V5C, 56 88) | 384 | 203 | `YTB01` |

### `yhk`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| YHK mini printer (58 mm) | 384 | 203 | `YHK` |

### Recognised, no driver yet

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Phomemo P12 / A30 (tape) | 96 | 203 | `P12` `P12 Pro` `A30` |
| Cat JXM800 (A4, 1728 dots) | 1728 | 203 | `JXM800` `GG-D2100` |
| Funny Print LX-D / BH-01 | 384 | 203 | `LX-D` `BH-01` |
| Marklife label makers (P11 / P12 / P15 / L13 ...) | 96 | 203 | `P11` `P15` `P1S` `P7` `L13` `L50` `L80` `LP15` +10 |
| Nelko P21 / P22 (12 mm labels) | 96 | 203 | `P21` `P22` `Nelko` |

<!-- generated:end -->

## Sources read (commit)
typedrat/rongta 3aba48d (no licence) · merlinschumacher/nelko-p21-capture 92c0786 · thermal-label/marklife fd5580b · tomLadder/thermoprint 51967b7 · MultiMote/niimbluelib 4334e54 · tinyprinter/python-paperang e164cf5 · ihciah/miaomiaoji-tool 697cccf · bitrate16/peripage-python 692c3cd · vivier/phomemo-tools ea0cfd3 · mitchelloharawild/phomemo-protocol 07923f3 · rbaron/catprinter 20fe5b7 · NaitLee/Cat-Printer dc04283. Facts only: no code copied.
