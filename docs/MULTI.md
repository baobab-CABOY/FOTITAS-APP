# FOTITAS MULTI (fork of V1.3.1)

File: `multi/index.html` (served at `/FOTITAS-APP/multi/`). Same app as the main one, plus the **🖨 Multi-print (up to 5)** tab. The main app (`/index.html`) is untouched.

## What it does
- 5 independent Bluetooth slots. Each has Auto/M02X/Cat model, Connect/Disconnect, a "use" tick and a status line. Every Connect is its own tap (the browser asks each time). These slots are separate from the top-bar connect button.
- One job is split and sent to all ready printers at the same time (`Promise.all`, one driver per slot, no shared globals):
  - **Tall image → bands:** the finished image is cut into one band per printer (printer 1 gets the top). Stack the strips.
  - **Poster strips → one per printer:** uses the Poster tab strips (choose 2+ strips). More strips than printers = round-robin queue.
  - **Same image on every printer.**
- Preview thumbnails and a plan line show which piece goes where. Test pattern ×all, Stop all (also wired to the top-bar Stop buttons), Disconnect all.

## Code map
`<script id="multiScript">` at the end of the body: `S[]` slots, `connectSlot`, `discoverSlot`, `slotNotify/slotWait` (Cat framing), `pieces()`, `plan()`, `printM02X`, `printCat`, `run()`, `window.__multi`. Reuses main helpers: `m02xHeader/Block/Footer`, `packRows`, `pkt`, `wr`, `monoDots`, `heatBudget/heatHalf`, `testPattern`, `last`, `posterStrips`.

## Status
- Simulation tested (jsdom with 3 fake printers: 2 M02X + 1 Cat): parallel timing overlaps, each M02X received exactly its band (pixels compared), Cat received its band rows, Stop and Disconnect work. `tests/t11.js`.
- **Never tested with real printers.** Unknown: how many simultaneous BLE connections iOS/Bluefy really allows, speed when 5 share one radio, and the Cat/MXW01 command sequence (unverified, same as the main app).
- Heat model is per slot but simple; no status polling for Cat in multi mode.
