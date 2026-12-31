# src/engine: the new print engine (Phase 2)

**Owns:** everything between "print this picture" and the bytes a printer receives: transport (the only Bluetooth code),
the heat/safety guard, printer drivers. Contracts: `docs/ARCHITECTURE-REVIEW.md` §2, driver template §3a.

**Today (task 2.3):** the app's Bluetooth goes through `transport/web.js`; guard and drivers are still the old code.

| File | What |
|---|---|
| `transcript.js` | Shared transcript format (`W` write · `N` printer answered · `P` pause) and `compare()`. The old-code recorder (`tests/transcript/record.js`) writes the same format, so old and new can be compared. |
| `transport/web.js` | Web Bluetooth, the only code that writes to a printer. One write at a time; Stop goes first and gives up on a stuck link. `createLegacyBT()` = the old code's `BT` (until 2.12); `createWebTransport()` = the contract. Test: `tests/engine/web-transport.mjs`. |
| `transport/capacitor.js` | iPhone app only (`apps/ios/`): browser-like Bluetooth objects on top of our Swift plugin, so `web.js` and the old code work unchanged. Test: `tests/engine/capacitor-transport.mjs`. |
| `transport/fake.js` | Fake `Transport` / `BleLink` + fake clock. Records everything; refuses two writes at once. |
| `transport/responders.js` | What fake printers answer (MXW01, Niimbot). Shared with the old-code recorder. |

**Tests:** `tests/driver-conformance.mjs` (`runDriver`, `fixtures`), `tests/engine/conformance.mjs` (runs in `npm test`).
Until task 2.4 the conformance helper uses a stand-in for the heat guard that does not model heat.

**Never:** read or write the page; use `navigator.bluetooth` outside `transport/`; let a driver send except through the guard;
call a simulation proof that a printer works.
