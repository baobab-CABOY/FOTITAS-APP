# FOTITAS: store port plan (App Store + Google Play)

What each platform can reach, and store risks. **Order of work: `ROADMAP.md`. Apple table: `IOS-PATH.md`.** (Trimmed 2026-12-23; the old plan is in git history.)

## Reach by platform (verify on device)

| Printer link | Web, iPhone (Bluefy) | Web, Chrome Android/desktop | Native iOS | Native Android |
|---|---|---|---|---|
| BLE (cat, Phomemo M02X/M110, Niimbot, PeriPage over BLE, Rongta R22A, BLE ESC/POS) | yes | yes | yes | yes |
| Classic SPP/RFCOMM (most Paperang, some PeriPage units, many POS) | no | possible: button in Advanced since V1.9.3 (Web Serial), never tried on a printer | no, unless MFi | yes (native RFCOMM, not yet checked) |

Basis: Chrome 117+ supports Web Serial over Bluetooth RFCOMM on desktop and Chrome on Android has an intent-to-ship for the same. iOS apps are BLE only for non-MFi accessories. The Capacitor BLE plugin is BLE only. Some "Classic" printers also advertise BLE, so scan each unit with nRF Connect before writing it off.

## Store risks
- Apple may reject a thin web wrapper: keep real native features (Bluetooth, share, camera, offline).
- iOS Classic Bluetooth: out (needs the maker in Apple's programme) or an ESP32 bridge later. Android Classic: own plugin.
- Printer brands: only as plain compatibility facts in the app and on the website, never on the store page.

## Accounts and user content (version 1.1)
- Username + password accounts on Supabase, 14+. Apple: in-app account deletion is present (`Delete my cloud account`); user-generated content has report, block and hiding; still needed before submission: terms + privacy policy pages and a way to contact the developer. If Google/Facebook sign-in is ever added, Sign in with Apple must be offered too.
- The same Supabase project and `schema.sql` work from native iOS/Android SDKs; `vendor/` supabase-js would be replaced or kept inside the WebView.
## Rules that stay
- Drivers never call Web Bluetooth or Capacitor directly; the transport is the only door.
- BLE support does not mean Classic support.
- A native release needs real-device and real-printer proof.
