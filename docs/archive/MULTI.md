> **Archived 2026-12-17.** The `multi/` fork was removed (owner decision; it was a V1.3.1 copy, never tested on real printers). Multi-print is kept as an idea in `docs/ROADMAP.md` and `docs/UPGRADE-PLAN.md` §7. The code is in git history before commit removing `multi/`.

# FOTITAS MULTI 0.2 (fork of V1.3.1)

File: `multi/index.html` (served at `/FOTITAS-APP/multi/`). Same app as the main one, plus the **🖨 Multi-print (up to 5)** tab. The main app (`/index.html`) is untouched.

## What it does
- 5 independent Bluetooth slots. Each has a driver choice (Auto, or one of the registry drivers below), Connect/Disconnect, a "use" tick and a status line. Every Connect is its own tap (the browser asks each time). These slots are separate from the top-bar connect button.
- One job is split and sent to all ready printers at the same time (`Promise.all`, one driver per slot, no shared globals):
  - **Tall image → bands:** the finished image is cut into one band per printer (printer 1 gets the top). Stack the strips.
  - **Poster strips → one per printer:** uses the Poster tab strips (choose 2+ strips). More strips than printers = round-robin queue.
  - **Same image on every printer.**
- Preview thumbnails and a plan line show which piece goes where. Test pattern ×all, Stop all (also wired to the top-bar Stop buttons), Disconnect all.

## Drivers (registry in `multiScript`, all UNVERIFIED on hardware)
| id | Printers | Notes |
|---|---|---|
| `m02x` | Phomemo M02/M02S/M02X/T02 | unchanged bytes from the main app |
| `m110` | Phomemo M110/M120/M220 | `1B 4E 0D`, `1B 4E 04`, `1F 11 0A`, GS v 0, footer `1F F0 05 00 1F F0 03 00`; head width assumed 384 |
| `mxw01` | MXW01 / Fun Print | `22 21` framing, rows on AE03, same sequence as the main app |
| `gb0x` | GB01/02/03, GT01, YT01, MX05-MX10 | `51 78`; A4, A6, AF, BD, BE, A2 rows (LSB first), A6; honours the AE flow-control notify |
| `niimbot` | D11/D110/D101, B1/B21/B18 | `55 55 … AA AA`; start sequence from public libraries, from memory |
| `escpos` | GOOJPRT, Munbyn, Rongta, Xprinter, HPRT… | ESC @, GS v 0, ESC d; UUID pairs 18F0/2AF1, 49535343…, FFE0/FFE1, FFF0/FFF2 |
| `fichero`, `makeid` | D11s, L1 | recognised, will NOT print (protocol not available) |

Auto-detect scores each driver (name + services) and takes the best; override per slot in the dropdown (changing it re-detects without reconnecting). Safety: intensity cap slider (default 70%, applied to every driver), shared heat estimator with cool-down pauses, **Dry run** (logs the first writes and a total, sends nothing, fakes printer replies).

## Code map
`<script id="multiScript">` at the end of the body: `S[]` slots, driver registry `DRV/ORDER` (`reg`), `detect`, `bind`, `connectSlot`, `discoverSlot`, `out/sendChunks` (the only radio writes, dry-run aware), `waitKey/fire`, `streamBands`, `pieces()`, `plan()`, `run()`, `window.__multi`. Reuses main helpers: `m02xHeader/Block/Footer`, `packRows`, `pkt`, `wr`, `monoDots`, `heatBudget/heatHalf`, `testPattern`, `last`, `posterStrips`.

## Status
- Simulation tested (jsdom with 3 fake printers: 2 M02X + 1 Cat): parallel timing overlaps, each M02X received exactly its band (pixels compared), Cat received its band rows, Stop and Disconnect work. `tests/t11.js` (2 M02X + 1 MXW01) and `tests/t12.js` (GB0x with flow control, Niimbot, ESC/POS, stub, unknown device, dry run, override). Our CRC-8 reproduces three checksums quoted in public notes (lattice start 0xA1, lattice end 0x11, quality 0x32 → 0x9E), which only checks the CRC and those payload bytes, not the printer.
- **Never tested with real printers.** Unknown: how many simultaneous BLE connections iOS/Bluefy really allows, speed when 5 share one radio, and the Cat/MXW01 command sequence (unverified, same as the main app).
- Heat model is per slot but simple; no status polling for Cat in multi mode.
