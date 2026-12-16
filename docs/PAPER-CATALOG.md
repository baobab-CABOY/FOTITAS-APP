# Paper & labels catalogue (V1.9.0, 2026-12-15)

Source of truth: `PAPER_CAT` in `index.html` (script `v190`, section "V1.9.0 B"). This file is generated from it; regenerate after changing the list.

- `w` = across the print head, `h` = along the feed (`roll` = continuous). Dots: 203 dpi = mm × 8, 300 dpi = mm × 11.81, width rounded to a multiple of 8 (one byte).
- FOTITAS still lays every label out on a 384-dot (48 mm) canvas: anything wider prints its central 48 mm on 2-inch heads. 4-inch shipping sizes are in the list for 4-inch printers (TSPL driver scales to the label).
- Shapes: `round` (circle / oval), `flower`, `heart`, `cloud`, `star` mask the print to the die-cut (grown by the safe margin). `flag` (cable flag) and `barbell` (jewelry tag) print zone A, leave the spine blank and print zone B turned 180°. **Spine lengths are estimates** until a real print.
- Sensor: `gap` die-cut, `mark` black mark (clear PET labels let IR through: they need black-mark sensing), `cont` continuous.
- Sizes come from Phomemo / Niimbot / PeriPage / Paperang / Rongta shop listings and the owner's research summary (2026-12-15). The owner's spreadsheet itself is not in the repo yet.
- Alignment: centred heads (M110/M220, Niimbot B, PeriPage, Paperang C1, Rongta TSPL) vs left-aligned (Phomemo D30 family, M02S narrow rolls: `al: 'left'`).

When a label printer connects, FOTITAS offers the classics for that family (`PAPER_CLASSIC`): M110 → 40×30, 50×30, 30×20, ⌀50, 50×80; Niimbot B → 50×30, 40×30, 30×15, ⌀50, 40×60; Niimbot D → 12×40, 14×30, 15×50, cable 12.5×109; D30 → 12×40, 14×40, 15×30, 14×22; plus Roll and Custom… (opens 📏 Paper & labels).

### roll

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| roll58 | 57–58 mm roll | 58 × roll | 464 | 688 | rect | cont | cat printers, M02, PeriPage A6, Paperang P1/P2, M110 continuous |
| roll53 | 53 mm roll | 53 × roll | 424 | 624 | rect | cont | Phomemo M02 Pro |
| roll50 | 50 mm roll | 50 × roll | 400 | 592 | rect | cont | Phomemo M02S / T02, Niimbot continuous |
| roll25 | 25 mm tape roll | 25 × roll | 200 | 296 | rect | cont | M02S / M02 Pro (left-aligned) |
| roll15 | 15 mm tape roll | 15 × roll | 120 | 176 | rect | cont | M02S / M02 Pro, Paperang LP15 (left-aligned) |
| roll80 | 77–80 mm roll | 80 × roll | 640 | 944 | rect | cont | PeriPage A9, Paperang P3, 80 mm printers |
| roll107 | 4" roll | 107 × roll | 856 | 1264 | rect | cont | PeriPage A40, Paperang C1 (110) |
| roll210 | A4 roll / fanfold | 210 × roll | 1680 | 2480 | rect | cont | PeriPage A40, Paperang F1S/F2S, Phomemo M08F/M832 |

### tape

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 12x22 | 12 × 22 mm | 12 × 22 | 96 × 176 | 144 × 260 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 12x30 | 12 × 30 mm | 12 × 30 | 96 × 240 | 144 × 354 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 12x40 | 12 × 40 mm | 12 × 40 | 96 × 320 | 144 × 472 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 12x50 | 12 × 50 mm | 12 × 50 | 96 × 400 | 144 × 591 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 12x75 | 12 × 75 mm | 12 × 75 | 96 × 600 | 144 × 886 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 14x22 | 14 × 22 mm | 14 × 22 | 112 × 176 | 168 × 260 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 14x30 | 14 × 30 mm | 14 × 30 | 112 × 240 | 168 × 354 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 14x40 | 14 × 40 mm | 14 × 40 | 112 × 320 | 168 × 472 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 14x50 | 14 × 50 mm | 14 × 50 | 112 × 400 | 168 × 591 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 15x30 | 15 × 30 mm | 15 × 30 | 120 × 240 | 176 × 354 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 15x40 | 15 × 40 mm | 15 × 40 | 120 × 320 | 176 × 472 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 15x50 | 15 × 50 mm | 15 × 50 | 120 × 400 | 176 × 591 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 15x60 | 15 × 60 mm | 15 × 60 | 120 × 480 | 176 × 709 | rect | gap | Niimbot D11 / D110 / D101 / H1, Phomemo D30 / D35 / Q30 |
| 14x28r | 14 × 28 rounded | 14 × 28 | 112 × 224 | 168 × 331 | rect | gap | Niimbot D11 / D110 / N1 |

### rect

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 20x10 | 20 × 10 mm | 20 × 10 | 160 × 80 | 240 × 118 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 25x15 | 25 × 15 mm | 25 × 15 | 200 × 120 | 296 × 177 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 30x15 | 30 × 15 mm | 30 × 15 | 240 × 120 | 352 × 177 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 30x20 | 30 × 20 mm | 30 × 20 | 240 × 160 | 352 × 236 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 30x40 | 30 × 40 mm | 30 × 40 | 240 × 320 | 352 × 472 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 30x50 | 30 × 50 mm | 30 × 50 | 240 × 400 | 352 × 591 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 33x15 | 33 × 15 mm | 33 × 15 | 264 × 120 | 392 × 177 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 40x20 | 40 × 20 mm | 40 × 20 | 320 × 160 | 472 × 236 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 40x30 | 40 × 30 mm | 40 × 30 | 320 × 240 | 472 × 354 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 40x50 | 40 × 50 mm | 40 × 50 | 320 × 400 | 472 × 591 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 40x60 | 40 × 60 mm | 40 × 60 | 320 × 480 | 472 × 709 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 40x70 | 40 × 70 mm | 40 × 70 | 320 × 560 | 472 × 827 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 40x80 | 40 × 80 mm | 40 × 80 | 320 × 640 | 472 × 945 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 45x15 | 45 × 15 mm | 45 × 15 | 360 × 120 | 528 × 177 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 45x60 | 45 × 60 mm | 45 × 60 | 360 × 480 | 528 × 709 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 50x15 | 50 × 15 mm | 50 × 15 | 400 × 120 | 592 × 177 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 50x20 | 50 × 20 mm | 50 × 20 | 400 × 160 | 592 × 236 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 50x25 | 50 × 25 mm | 50 × 25 | 400 × 200 | 592 × 295 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 50x30 | 50 × 30 mm | 50 × 30 | 400 × 240 | 592 × 354 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 50x40 | 50 × 40 mm | 50 × 40 | 400 × 320 | 592 × 472 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 50x70 | 50 × 70 mm | 50 × 70 | 400 × 560 | 592 × 827 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 50x80 | 50 × 80 mm | 50 × 80 | 400 × 640 | 592 × 945 | rect | gap | M110 / M120 / M220 / M221, Niimbot B1 / B21 / B3S, PeriPage A6 (gap), Paperang C1 |
| 60x40 | 60 × 40 mm | 60 × 40 | 480 × 320 | 712 × 472 | rect | gap | wide label printers (C1, PM241, RP410, B3S…) |
| 60x80 | 60 × 80 mm | 60 × 80 | 480 × 640 | 712 × 945 | rect | gap | wide label printers (C1, PM241, RP410, B3S…) |
| 70x80 | 70 × 80 mm | 70 × 80 | 560 × 640 | 824 × 945 | rect | gap | wide label printers (C1, PM241, RP410, B3S…) |
| 75x50 | 75 × 50 mm | 75 × 50 | 600 × 400 | 888 × 591 | rect | gap | wide label printers (C1, PM241, RP410, B3S…) |

### square

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 20x20 | 20 × 20 mm | 20 × 20 | 160 × 160 | 240 × 236 | rect | gap | M110 / M220, Niimbot B1 / B21 |
| 25x25 | 25 × 25 mm | 25 × 25 | 200 × 200 | 296 × 295 | rect | gap | M110 / M220, Niimbot B1 / B21 |
| 30x30 | 30 × 30 mm | 30 × 30 | 240 × 240 | 352 × 354 | rect | gap | M110 / M220, Niimbot B1 / B21 |
| 40x40 | 40 × 40 mm | 40 × 40 | 320 × 320 | 472 × 472 | rect | gap | M110 / M220, Niimbot B1 / B21 |
| 50x50 | 50 × 50 mm | 50 × 50 | 400 × 400 | 592 × 591 | rect | gap | M110 / M220, Niimbot B1 / B21 |

### round

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 12x12:round | ⌀ 12 mm circle | 12 × 12 | 96 × 96 | 144 × 142 | round | gap | Niimbot D11 / D110, D30 |
| 14x14:round | ⌀ 14 mm circle | 14 × 14 | 112 × 112 | 168 × 165 | round | gap | Niimbot D11 / D110, D30 |
| 20x20:round | ⌀ 20 mm circle | 20 × 20 | 160 × 160 | 240 × 236 | round | gap | M110 / M220, Niimbot B1 / B21, PeriPage A6 |
| 21x21:round | ⌀ 21 mm circle | 21 × 21 | 168 × 168 | 248 × 248 | round | gap | M110 / M220, Niimbot B1 / B21, PeriPage A6 |
| 25x25:round | ⌀ 25 mm circle | 25 × 25 | 200 × 200 | 296 × 295 | round | gap | M110 / M220, Niimbot B1 / B21, PeriPage A6 |
| 30x30:round | ⌀ 30 mm circle | 30 × 30 | 240 × 240 | 352 × 354 | round | gap | M110 / M220, Niimbot B1 / B21, PeriPage A6 |
| 31x31:round | ⌀ 31 mm circle | 31 × 31 | 248 × 248 | 368 × 366 | round | gap | M110 / M220, Niimbot B1 / B21, PeriPage A6 |
| 35x35:round | ⌀ 35 mm circle | 35 × 35 | 280 × 280 | 416 × 413 | round | gap | M110 / M220, Niimbot B1 / B21, PeriPage A6 |
| 40x40:round | ⌀ 40 mm circle | 40 × 40 | 320 × 320 | 472 × 472 | round | gap | M110 / M220, Niimbot B1 / B21, PeriPage A6 |
| 45x45:round | ⌀ 45 mm circle | 45 × 45 | 360 × 360 | 528 × 531 | round | gap | M110 / M220, Niimbot B1 / B21, PeriPage A6 |
| 50x50:round | ⌀ 50 mm circle | 50 × 50 | 400 × 400 | 592 × 591 | round | gap | M110 / M220, Niimbot B1 / B21, PeriPage A6 |
| 60x60:round | ⌀ 60 mm circle | 60 × 60 | 480 × 480 | 712 × 709 | round | gap | wide label printers |
| 75x75:round | ⌀ 75 mm circle | 75 × 75 | 600 × 600 | 888 × 886 | round | gap | wide label printers |
| 40x25:round | 40 × 25 oval | 40 × 25 | 320 × 200 | 472 × 295 | round | gap | M110 / M220, Niimbot B21 |
| 50x30:round | 50 × 30 oval | 50 × 30 | 400 × 240 | 592 × 354 | round | gap | M110 / M220, Niimbot B21 |
| 40x60:round | 40 × 60 oval | 40 × 60 | 320 × 480 | 472 × 709 | round | gap | M110 / M220, Niimbot B21 |
| 30x20:round | 30 × 20 oval | 30 × 20 | 240 × 160 | 352 × 236 | round | gap | M110 / M220, Niimbot B21 |

### fun

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 50x50:flower | Flower 50 × 50 (scalloped) | 50 × 50 | 400 × 400 | 592 × 591 | flower | gap | Phomemo M110 / M220 / M221 flower rolls |
| 40x40:flower | Flower 40 × 40 | 40 × 40 | 320 × 320 | 472 × 472 | flower | gap | M110 / M220 |
| 40x40:heart | Heart 40 × 40 | 40 × 40 | 320 × 320 | 472 × 472 | heart | gap | M110 / M220, Niimbot B21 |
| 50x45:heart | Heart 50 × 45 | 50 × 45 | 400 × 360 | 592 × 531 | heart | gap | M110 / M220 |
| 50x35:cloud | Cloud 50 × 35 | 50 × 35 | 400 × 280 | 592 × 413 | cloud | gap | M110 / M220 |
| 40x40:star | Star 40 × 40 | 40 × 40 | 320 × 320 | 472 × 472 | star | gap | M110 / M220 |

### cable

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 12.5x109:flag | Cable 12.5 × 109 | 12.5 × 109 | 104 × 872 | 144 × 1287 | flag (spine 39 mm, est.) | gap | Niimbot D11 / D110 / D101 / H1 |
| 12.5x74:flag | Cable 12.5 × 74 (+35 tail) | 12.5 × 74 | 104 × 592 | 144 × 874 | flag (spine 24 mm, est.) | gap | Niimbot D11 / D110 |
| 14x65:flag | Cable 14 × 65 | 14 × 65 | 112 × 520 | 168 × 768 | flag (spine 21 mm, est.) | gap | Phomemo D30 / Q30 |
| 25x76:flag | Cable T 25 × 76 | 25 × 76 | 200 × 608 | 296 × 898 | flag (spine 26 mm, est.) | gap | Niimbot B21 / B1 / B3S |
| 30x70:flag | Cable 30 × 70 | 30 × 70 | 240 × 560 | 352 × 827 | flag (spine 22 mm, est.) | gap | M110 / M220 |

### jewel

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 30x25:barbell | Jewelry 30 × 25 | 30 × 25 | 240 × 200 | 352 × 295 | barbell (spine 5 mm, est.) | gap | M110 / M220, Niimbot B21 |
| 40x25:barbell | Jewelry 40 × 25 | 40 × 25 | 320 × 200 | 472 × 295 | barbell (spine 6 mm, est.) | gap | M110 / M220 |
| 22x60:barbell | Jewelry barbell 22 × 60 | 22 × 60 | 176 × 480 | 256 × 709 | barbell (spine 20 mm, est.) | gap | Niimbot B21 / B1 |

### clear

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 40x30:mark | Clear 40 × 30 | 40 × 30 | 320 × 240 | 472 × 354 | rect | mark | M110 / M220, Niimbot B1 / B21 (black mark) |
| 50x30:mark | Clear 50 × 30 | 50 × 30 | 400 × 240 | 592 × 354 | rect | mark | M110 / M220, Niimbot B1 / B21 (black mark) |
| 40x60:mark | Clear 40 × 60 | 40 × 60 | 320 × 480 | 472 × 709 | rect | mark | M110 / M220, Niimbot B1 / B21 (black mark) |
| 50x80:mark | Clear 50 × 80 | 50 × 80 | 400 × 640 | 592 × 945 | rect | mark | M110 / M220, Niimbot B1 / B21 (black mark) |
| 50x50:round:mark | Clear ⌀ 50 round | 50 × 50 | 400 × 400 | 592 × 591 | round | mark | M110 / M220, Niimbot B1 |
| 12x40:mark | Clear 12 × 40 | 12 × 40 | 96 × 320 | 144 × 472 | rect | mark | D30 / D11 |

### ship

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 100x150 | 100 × 150 (4×6") | 100 × 150 | 800 × 1200 | 1184 × 1772 | rect | gap | Phomemo PM241, Rongta RP410 / RP420, Paperang C1S (4-inch heads) |
| 100x100 | 100 × 100 | 100 × 100 | 800 × 800 | 1184 × 1181 | rect | gap | Phomemo PM241, Rongta RP410 / RP420, Paperang C1S (4-inch heads) |
| 100x50 | 100 × 50 | 100 × 50 | 800 × 400 | 1184 × 591 | rect | gap | Phomemo PM241, Rongta RP410 / RP420, Paperang C1S (4-inch heads) |
| 102x152 | 102 × 152 | 102 × 152 | 816 × 1216 | 1208 × 1795 | rect | gap | Phomemo PM241, Rongta RP410 / RP420, Paperang C1S (4-inch heads) |

### band

| id | name | w × h mm | dots @203 | dots @300 | shape | sensor | fits |
|---|---|---|---|---|---|---|---|
| 25x254 | Wristband 25 × 254 | 25 × 254 | 200 × 2032 | 296 × 3000 | rect | gap | wristband printers (Rongta RPW210) |

