# Printers and families: the table

Updated 2026-12-23. **This is the list to look at first.** What each byte means: `PRINTER-PROTOCOLS.md`. What really printed: `STATUS.md`.

How to read "Proof":
- **Printed by us** = the owner saw it print from FOTITAS.
- **Printed by others** = another open project shows a real print with these commands. A good sign, not our proof.
- **Read only** = commands read from code or a manual. Nobody we can name printed with them.
- **Unknown** = we do not know its language.

"In app" = in `main`. "PR 35" = in the open pull requests 35 and 38, not merged on 2026-12-23.

## 1. Families

| Family | Printers | How it talks | Channel | Driver | Where | Proof |
|---|---|---|---|---|---|---|
| Phomemo M02 / M02X | M02, M02X, T02 | ESC/POS picture blocks | BLE FF00 | `m02x` | in app | **Printed by us** (M02X) |
| Cat MXW01 / V5X | MXW01, JEPEErbz C9 | `22 21` packets, picture on AE03 | BLE AE30 | `cat` | in app | **Printed by us** (C9) |
| Cat `51 78`, TiMini recipes | SC03h "P7", GB03, X6h… | `51 78` packets | BLE AE30 | `tiny` | in app | **Printed by us** (SC03h) |
| Cat `51 78`, older guess | GB01, GB02, GT01, YT01, LY10 | `51 78` packets | BLE AE30 | `gb0x` | in app | Read only |
| PeriPage | A6, A6+, P21, A9, A40, P10 | `10 FF` commands around ESC/POS picture blocks | BLE FF00 | `peripage` | in app | **Printed by us** (one unit, model unknown) |
| Phomemo labels | M110, M120, M220, M221 | ESC/POS block + speed, darkness, paper type | BLE FF00 | `m110` | in app | **Printed by us** (M110; long prints and darkness still open) |
| Niimbot | about 70 models | `55 55` packets, 7 job types | BLE E7810A71 | `niimbot` | in app | **Printed by us** (B1; roll distortion open) |
| Phomemo 300 dpi | P2, P2S, M02 Pro, M02S, M03, M04S, M200 | ESC/POS blocks, other start bytes | BLE FF00 | `phomemo` | in app | Printed by others (P2S, M02 Pro) |
| Phomemo small labels | D30, D35, Q30 | ESC/POS block, turned 90° | BLE FF00 | `dq` | in app | Read only |
| LuckPrinter | LuckJingle, Lidl, Crafts & Co, A4 rolls | `10 FF F1` start and stop | BLE FF00 | `luck`, `luck2` | in app, PR 35 | Others report it works |
| Paperang | P1, P2, P3, F1 | `02 … 03` packets, CRC-32 with a key | Classic; BLE on some | `paperang`, `paperang2` | in app, PR 35 | Printed by others (Classic) |
| Receipt printers | GOOJPRT, Xprinter, RPP02… | standard ESC/POS | BLE, several channels | `escpos`, `escpos2` | in app, PR 35 | Read only |
| Label language TSPL | Rongta RP4xx, D1; Phomemo PM241; iDPRT | text commands (`SIZE`, `GAP`, `BITMAP`) | BLE, several channels | `tspl`, `label2` | in app, PR 35 | Read only |
| Label language ZPL / CPCL | Zebra; Rongta RP42x, RPP30 | text commands | BLE | `label2` | PR 35 | Printed by others (RPP30) |
| **Rongta R22 / R22A** | R22, R22A (the owner's, name `R22_61FF`); R22B probably | **own language**: `A3 1E 1C` packets, handshake, compressed picture | BLE FF00 with credits on FF03, and 49535343 (owner's log 2026-12-23). Which one answers is not known yet | `rongta` | in app since V1.9.2 | Printed by others over Classic (R22, 2026-09-18). **Not by us yet** |
| **Nelko** | P21, P22 | TSPL text, 96-dot head, 0 = black | **BLE FF00** and Classic | `label2` | PR 38. In V1.9.2: known, nothing is sent (it got Phomemo P2 commands before) | Printed by others (P21) |
| Marklife L11 | P12, P15 (and P7, P11) | `10 FF` commands, plain picture | BLE FF00, credits on FF03 | `marklife2` | PR 35 | Printed by others (P12, P15) |
| Marklife YXQ | S2, P50, S8, X2, D210… | `1F` commands, zip-compressed picture, **a different order per model** | BLE FF00 | `marklife2` | PR 35, one order for all (§2) | Printed by others (S2 only) |
| Marklife JBIG | D100, D200, X4, L100, X8, U210 | JBIG-compressed picture | BLE / Classic | none | not possible yet | Nobody has a working encoder |
| **Phomemo M832 (A4)** | M832 | same words as the M02 family, 300 dpi, whole page in one block | "M832" over Classic; BLE unknown | none | **to build** | Printed by others |
| Phomemo tape | P12, A30 | six start commands + block | BLE FF00 | `phtape` | PR 35 | Read only |
| Funny Print | LX-D, BH-01 | check answer, numbered packets | BLE FFE6 | `funny2` | PR 35 | Read only |
| Others in PR 35 | Fichero D11s, PD-A4, MakeID, LetraTag, Supvan, Detonger, Polono PM290C, Instax, P-touch | one language each | mostly BLE; P-touch Classic | see `PRINTER-PROTOCOLS.md` §13 on that branch | PR 35 | Mixed |
| Poooli | L1, L2, L3 | own language, **not** proven to be Paperang | Classic in the one write-up found | none | wait | Unknown to us (page could not be opened) |

## 2. To do, in order

Rows 4, 5 and 7 are about the 18 V2 drivers. They are not in V1.9.2: the owner decides whether they go live (`docs/REVIEW-2026-12-23.md` R3). **PR 38 = PR 35 + R22 + rows 1, 4 and 5**, so merge PR 38, not PR 35.

| # | What | Why | How sure |
|---|---|---|---|
| 1 | **Done in V1.9.2:** Nelko `P21` / `P22` are no longer taken for a Phomemo P2. Their driver is in PR 38 | The app read "P21" as "P2…" and would have sent Phomemo commands | Seen in a simulated connection |
| 2 | Rongta R22: **driver in V1.9.2, needs the owner's print** | M02X, TSPL, Luck and PeriPage commands were sent to it before; the log shows no answer | Same bytes as the reference for 11 pictures, the handshake and the commands. Over Bluetooth LE it is a guess until it prints |
| 3 | An unknown printer is asked about before M02X commands are sent | Today any unknown FF00 printer gets the M02X driver, with a warning only in the log | Seen in simulation. Changes a rule kept on purpose in V1.7.7: owner decides |
| 4 | **S2 done in PR 38:** captured order, tested. Still open: P50 group, its own order | S2 capture: `1F 70 01 d`, `10 FF F1 02`, picture, `1D 0C`, `10 FF F1 45`. PR 35 sends one mixed order to S2, P50, P80 and D-models | S2 high; P50 and others only read |
| 5 | **Done in PR 38:** Marklife D100, D200 no longer get the zip picture. A plain `D100` still goes to a cat driver there | PR 35 sends them the zip picture. One project lists D100 as JBIG, another puts D100 and D200 together on a separate closed library. The plain name `D100` goes to a cat driver | Medium: nobody printed on one |
| 6 | Phomemo M832 | `1F 11` paper, `1F 11 02` darkness, `1F 11 35 00`, one `GS v 0`, feed `1B 64`. Never use these bytes on an M02X | High for Classic; BLE unknown |
| 7 | Names missing: ET-Z0535, Jammuk_S2, M50 (like S2); LP25, BARABOGOP12 (like P12) | Same hardware under another name | Listed by one project, untested |
| 8 | Label sizes missing (§4) | From the owner's spreadsheet | Sizes only, no risk to a printer |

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
121 model rows, 14 drivers.

### `cat`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| MXW01 / V5X (Fun Print, WalkPrint) | 384 | 203 | `MXW01` `MXW13` `MXW18` `MXW-W5` `V5X` `C17` `STICKERMATE` `INSTANTPRINTPLUS` +88 |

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

### `gb0x`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Cat GB01-05 / GT01 / X5-X8 / LY0x | 384 | 203 | `GB01` `GB02` `GB03` `GB04` `GB05` `GT01` `GT02` `GT04` +14 |
| Cat MX05-MX13 / YT01 / PD01 | 384 | 203 | `MX05` `MX06` `MX08` `MX09` `MX10` `MX11` `MX12` `MX13` +6 |
| Cat LY10 / LY11 / LP100 (12 51 78) | 384 | 203 | `LY10` `LY11` `LP100` |

### `luck`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| LuckJingle D1 / L1 / S1, Crafts & Co, Lidl pocket printer | 384 | 203 | `LuckP_D1` `LuckP_L1` `LuckP_L3` `LuckP_S1` `LUCKJINGLE` `DP_D1` `DP_S1` `DP-L1` +5 |
| Marklife P50 | 384 | 203 | `P50` `LP50` |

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
| Phomemo M221 (labels) | 576 | 203 | `M221` |
| Phomemo label printer (Q-name) | 384 | 203 | `Q0` `Q1` `Q2` |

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

### `paperang`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Paperang P1 | 384 | 203 | `Paperang` `MiaoMiaoJi` |
| Paperang P2 / P2S | 576 | 300 | `Paperang_P2` `Paperang P2` |
| Paperang (other models) | 384 | 203 | `Paperang` `PAPERANG` |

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

### `rongta`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Rongta R22 / R22A / R22B (48 mm) | 384 | 203 | `R22` `R22A` `R22B` |

### `tspl`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Rongta D1 (labels, TSPL) | 384 | 203 | `RT-D1` `Rongta D1` `RONGTA D1` `D1-` |
| Rongta RP410 / RP420 / RP425 (4-inch, TSPL) | 832 | 203 | `RP410` `RP420` `RP421` `RP425` `RP4` |
| Rongta / Rekdom label printer (TSPL) | 384 | 203 | `RONGTA` `Rongta` `REKDOM` `Rekdom` `RT-L` `RTL` |

### `v5c`

| Model | Dots | dpi | Bluetooth names (first 8) |
|---|---|---|---|
| Cat YTB01 (V5C, 56 88) | 384 | 203 | `YTB01` |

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
