# FOTITAS status (single place for "what is verified")

Last updated 2026-12-25 (V1.9.9: nothing new printed; unverified on paper: auto test, 300 dpi HD, label margins, Thermocolor). Rule: a row changes only after a real print or a pasted debug log, and it names the app version. Everything else stays `unverified`.
Session notes, software checks and old open items: `docs/archive/STATUS-HISTORY.md` (moved unedited 2026-12-17 and 2026-12-18). This file: printer table + what is open now.


## Printers and drivers

Note 2026-12-17: the `multi/` fork was removed; "MULTI 0.2" mentions below are history.

| Driver | Printers | In app | Dry run | Real print | Notes |
|---|---|---|---|---|---|
| `m02x` | Phomemo M02/M02X/T02 (M02S moved to `phomemo` in V1.7.7) | main V1.3.1, MULTI 0.2 | no | **Owner reports M02X works** (version not stated) | MULTI 0.2 driver not yet run on hardware |
| `mxw01` | MXW01 cat, JEPEErbz C9 | main V1.3.1 ("MXW01"), MULTI 0.2 | no | **Owner reports C9 works** (version not stated) | No log yet showing whether `AE03` exists. Bytes still `unverified` |
| `m110` | Phomemo M110/M120/M220 | main V1.3.2, MULTI 0.2 | no | V1.7.6: prints in pieces (owner) | Owner now owns an M110 (see V1.7.7 row) |
| `gb0x` | GB01/02/03, GT01, YT01, MX05-MX10 | main V1.3.2, MULTI 0.2 | no | no | Printer not owned |
| `niimbot` | D11, D110, D101, B1, B18, B21 | main V1.3.2, MULTI 0.2 | no | V1.7.6: B1 prints nothing (owner) | Replaced in main V1.7.7; MULTI still has the old one |
| `escpos` | GOOJPRT, Munbyn, Xprinter (BLE only) | main V1.3.2, MULTI 0.2 | no | no | Printer not owned. Many units are Classic-only |
| `m110` (V1.7.7 rewrite) | M110 / M120 / M220 / M221 | V1.7.7 (test link) | sim | **M110 (BLE name Q199E…): real print V1.7.7 on 58 mm roll, image OK but dark, ~10 cm blank after; long strips failed / endless white** (gap mode on a roll; V1.7.8 Auto paper, not re-tested) | One raster block per label now |
| `m110` on the M221 | Phomemo M221 (`Q218E35M0690033`) | V1.9.4 (pull request 44); printed with build `17f3557` | sim (`t21`, `t31`) | **yes**: three photos on a 58 mm roll, 576-dot rows, Chrome on a Mac, 2026-12-23 (log + photo; whole picture, about 1 mm too far right) | Build `d184082` (moved 1.25 mm left): printed, touched the left edge; the paper sits about 1 mm differently each time. Version with sliders (52 mm, middle): not printed yet. Labels and iPhone / Bluefy: not tested |
| `niimbot` (V1.7.7 rewrite) | ≈70 Niimbot models, 7 job formats | V1.7.7 (test link) | sim | **B1: real print, V1.7.7, 2026-12-09 (owner log: model id 4096, protocol v3, task B1, status page 1)** on a Niimbot sticker roll, but across two stickers (fixed in V1.7.8, not re-tested). Generic 58 mm paper refused by the printer (error 0x14 RFID) | NiimBlueLib port; replies tested against real captures |
| `phomemo` | P2/P2S, M02 Pro, M02S, M03, M200/M250/M260, M04S | main V1.7.7 | sim | no | P2S printed by Photoboot, M02 Pro by s04 (not by FOTITAS) |
| `peripage` (rewrite 2026-12-22) | PeriPage A6, A6+, C6, P21, P21+, A9, A40, P10, other PPG names | main after V1.9.1 (PR #34) | sim (`t25`) | **Owner reports 2026-12-22, build `91a0fd9`, Bluefy: `PeriPage_59E2_BLE` "prints well"** (no log; exact model not stated). Other PeriPage models: no | Order of commands from a capture of the official iPhone app; FF03 flow control. Open: print head width of A6 HD, A9s, A9 Max; P21+ and P10 formats; A6+ picture height (one source says rows are double height) |
| `dq`, `luck`, `paperang`, `v5c`, gb0x `prefixed` | see PRINTER-CATALOGUE-COMPARISON | main V1.7.7 | sim | no | Ports, nobody we can cite printed most of these models |
| `fichero`, `makeid` | AiYin D11s, MakeID L1 | MULTI 0.2 | n/a | n/a | Stubs, recognised only |
| `tspl` | Rongta D1, RP410/RP420/RP425, Rekdom (TSPL over BLE) | main V1.9.0 | dry capture | no | New V1.9.0. Owner will test a Rongta |
| `rongta` | Rongta R22A (`R22_61FF`) | main V1.9.2 | sim (`t28`) + **owner print** | **yes**: four 50 × 30 gap labels, Chrome on a Mac, 2026-12-23 (log: answered on FF00, protocol 23, firmware V1.00 260119, "printed" after about 4 s) | iPhone / Bluefy print not reported yet. Plain R22 not tested here |
| `tiny` | 47 cat models of the TiMini catalogue (384 px, default recipe), e.g. GB03, X6h | main V1.7.7 | jsdom only | SC03h only (next row) | Bytes identical to TiMini's own code (t20) |
| `tiny` (owner report) | SC03h pocket printer (box says "P7", BLE name `SC03h-C1DB`, TiMini recipe `pocket_printer`) | main V1.9.1 | jsdom only | **Owner reports V1.9.1, 2026-12-20, Chrome on Mac: test cards and a long strip print fast, no slow-down or overheat; log pasted in chat (not in repo). No space after a print.** | PR #30 (merged 2026-12-20): auto-detect now picks `tiny`; feed rows after image honoured, default 100 for SC03h. **Owner print on test build `45db350`: worked well** (feed 40 then; 100 asked). `gb0x` had printed slowly then disconnected at energy 12878 |
| `tspl` on the CT221D and BY-480BT | Clabel CT221D (`CT221D-3LNO`), Beeprt BY-480BT (`BY-480BT_9902-LE`) | V1.10.0 | – | **yes, picked by hand**: owner log 2026-12-30, Chrome on a Mac, 58 mm paper "fine" on the CT221D, "probably the same" on the BY-480BT | Too much blank paper between prints; Beeprt 48 mm wide only; labels went out as ESC/POS after a reconnect (`PRINTER-PROTOCOLS.md` §16) |
| `tspl2` | Clabel CT221D, Beeprt BY-480BT | V1.10.1 | sim | **printed, wrong** (owner photos 2026-12-30): negative on both; Clabel words on a roll, labels off-centre | Found by name on both. `PRINTER-PROTOCOLS.md` §17 |
| `tspl2` with the fixes (V1.10.2) | the same two; CT320, BY-482BT / BY-426 and other TSPL printers by hand | V1.10.2 (test link) | sim (`t36`) | no | Waiting for the owner's print |
| `yhk`, `m832`, names `DOLEWA`, `M100` (V1.10.1) | YHK, Phomemo M832, Xiqi / DOLEWA, Ponek M100 | V1.10.1 (test link) | sim (`t36`) | no | None owned |
| V2 drivers (2026-12-23): `cat2`, `luck2`, `phomemo2`, `phtape`, `marklife2`, `paperang2`, `escpos2`, `aiyin2`, `funny2`, `mini2`, `label2`, `detonger`, `makeid`, `letratag`, `supvan`, `niimbot2`, `instax`, `ptouch` | see PRINTER-PROTOCOLS §13 | main V1.9.3 | sim (`t27`) | no | Beside the older drivers, which are unchanged (30 transcripts identical). Classic Bluetooth button only in Chrome on a computer or Android, never tried on a printer |

## Open now (2026-12-23)
- Owner test of V1.9.5 (Chrome, Mac): signing in and restoring worked; the arrow, the cut live photo and doubled tiles were reported and fixed afterwards, not yet re-tested by the owner. Real server: 2 pictures uploaded, 3 files each, no double.
- **Waiting for an owner print or test:** V1.9.4 M221 (52 mm, slider), "Adjust the print" on one other printer, Rongta label with frame + zoom + crop, R22A from Bluefy, M02X still without the "Unknown printer" question · V1.9.5 Roll and cloud (`ROLL-CLOUD-FIX.md` §8) · V1.9.6 three blocks on a real iPhone (Bluefy).
- SC03h: detect + feed fixed (PR #30). Paper and tuning options planned in the engine: tasks 2.10b / 2.10c.
- Task 1.7 file split (main `1a743bb`, V1.9.1): owner reports "done" after the Bluefy test (page, Français, print on M02X and C9). No log pasted.
- Supabase: signed-out reads of `printer_catalog`, `suggestions`, `community_mods` failed ("permission denied for function is_admin"). Fix `v192_anon_read_fix` **applied 2026-12-18**, checked with rolled-back SQL; not yet tried from the app.
- Android (friend's phone, 2026-12-25): Library opens a picture only after Live was turned on; screens react differently from the iPhone. Not reproduced, not fixed.
- Receipts mod: ticking "Current photo" after opening it prints the receipt inside itself, not the photo (seen 2026-12-25, V1.9.7, Chrome, no printer). Not fixed.
- Free Cloud check runs before each upload, so one account can overshoot 10 MB (seen 10.4 MB).
- M110: long prints (over ~10–15 cm) and darkness; labels after the V1.9.0 `labelFit` rewrite need a real label print (M110 + B1).
- B1: picture on the continuous roll looks distorted (labels fine); cooling starts early.
- R22A from the iPhone (Bluefy). `tspl` (other Rongtas): dry capture only.
- MXW01/C9: no log yet showing whether `AE03` exists; temperature byte unverified.
- Not tried on the phone: most camera mods, Doodle touch, Face Blend, V1.4–V1.6 features (list in the history file).
- Test printers to buy (Canada): Niimbot D110/D11, BLE 58 mm ESC/POS, GB03 (`MARKET-AND-TEST-PRINTERS.md`).
