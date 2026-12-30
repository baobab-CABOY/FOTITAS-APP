

## 2026-12-30 · V1.10.2: owner prints of V1.10.1 (Claude)
- **Negative prints, black border** (CT221D, BY-480BT): 1 is black on these two. Fix: `ink1`, `src/printers/tspl.js`. Test: `t36`, white picture with a black border.
- **Words on a roll** (CT221D): TSPL sent to a printer in receipt mode. Fix: ESC/POS on a roll. Test: `t36` reads the stream as ESC/POS and refuses anything else.
- **Off-centre and cut labels** (CT221D): page = label width. Fix: page = head, ruler print, moving is no longer cut. Test: `t36`.
- **Labels over the gap** (CT221D): `SET TEAR ON` removed from normal jobs, "Learn the gap". **Cause not proven.**
- **Dither off changed the size** (BY-480BT, also the M221), and skipped the label size on every label printer. Fix: `src/app/tune.js`. Test: `t36`.
- **Label position, safe margin and turn were shared by all printers.** Now per printer, a new one starts at 0: `src/app/setups.js`. Test: `t36`.
