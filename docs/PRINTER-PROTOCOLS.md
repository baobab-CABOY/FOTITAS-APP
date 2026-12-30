

## 17. V1.10.1 printed on the CT221D and the BY-480BT (owner logs and photos, 2026-12-30, Chrome on a Mac): what was wrong

| Seen on paper | Cause | V1.10.2 |
|---|---|---|
| Negative on both, black around the picture | **On both printers a 1 in `BITMAP` is black.** The TSPL manual and three other drivers say 0. Proof: our white margin (all ones) came out black | `ink1` on their rows. Other TSPL printers keep the manual's way; a switch per printer turns it round |
| Clabel on a roll: words | The printer was in receipt mode, where it speaks ESC/POS. Its manual names a gap label mode, a continuous label mode and a ticket mode; change = function button held while switching on | On a roll the Clabel gets ESC/POS. A switch goes back to TSPL |
| Clabel labels: picture about 6 mm to one side, cut off there (measured on the photo: 33 to 34 of 40 mm) | The page was as wide as the label (`SIZE 40`); the Clabel does not put such a page in the middle of the label. Its manual says to push the roll against the left side | The page is the whole head (`SIZE 48`), nothing is cut at the label edge, and "Find where my label lies" prints a ruler. **Where the middle really is: not known until that print** |
| Clabel labels: sometimes over two labels | Not proven. Two suspects: `SET TEAR ON`, new in V1.10.1 and sent before every job; or the printer in its continuous label mode, which does not look for gaps | `SET TEAR` is gone from normal jobs; button "Learn the gap" sends `GAPDETECT` |
| Beeprt: another size with the dither off | That picture took a path that stayed 48 mm wide | Same width for every look |

**Did V1.10.1 change the colours?** No: the picture bytes were the same as in the older `tspl` driver (`t36` compares them). What changed: FOTITAS now chose TSPL by itself, where the Clabel got ESC/POS before, and nobody had looked at the polarity on paper. The test only proved "same as before", not "right".
Blank paper on the Beeprt: about 25 to 30 mm between prints on the photo. Whether `BACKFEED` does anything is still not known.
Sources: [CT221D manual](https://m.media-amazon.com/images/I/A1ROiI4cgPL.pdf), [installation guide](https://manualspro.net/182931-clabel-ct221d-label-printer-installation-guide), the owner's photos.
