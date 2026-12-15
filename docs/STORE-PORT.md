# FOTITAS: store port plan (App Store + Google Play)

Added 2026-11-29. Web/Bluefy stays the test bed. Every change must keep this port possible. Launch order requested by the owner: web app, then App Store, then Android store. **2026-12-14: iOS is the first store app and the next engineering track; step-by-step plan and Apple checklist in `IOS-PATH.md`.** Note: WKWebView (iOS web view) has no Web Bluetooth, so the iOS build must use the native BLE backend of `BT`. Prices only after drivers are verified (`MARKET-AND-TEST-PRINTERS.md`).

## Reach by platform (verify on device)

| Printer link | Web, iPhone (Bluefy) | Web, Chrome Android/desktop | Native iOS | Native Android |
|---|---|---|---|---|
| BLE (cat, Phomemo M02X/M110, Niimbot, BLE ESC/POS) | yes | yes | yes | yes |
| Classic SPP/RFCOMM (Peripage, Paperang, many POS) | no | possible via Web Serial over Bluetooth (printer paired in OS settings first), untested | no, unless MFi | yes (native RFCOMM, not yet checked) |

Basis: Chrome 117+ supports Web Serial over Bluetooth RFCOMM on desktop and Chrome on Android has an intent-to-ship for the same. iOS apps are BLE only for non-MFi accessories. The Capacitor BLE plugin is BLE only. Some "Classic" printers also advertise BLE, so scan each unit with nRF Connect before writing it off.

## Plan
1. **Transport layer.** Drivers talk to `{connect, write, notify, disconnect}` and never to `navigator.bluetooth`. Backends: WebBluetooth (now), Capacitor BLE (stores), Serial (Classic on Chrome/Android). Since V1.3.2 the main app has `BT` and only `BT` touches `navigator.bluetooth`; old M02X/MXW01 code still calls characteristic methods directly in a few places (`m02xWrite`, `panicStop`). MULTI still calls Web Bluetooth directly (8 places).
2. **Core vs UI split.** Pipeline, drivers and transport become modules. The BETA lab stays UI. The web release keeps one inlined file. The store build needs a build step, which relaxes "no build tools" for the store branch only.
3. **Capacitor wrap** (iOS + Android): camera permission, BLE permission strings, file share. Plugin: `@capacitor-community/bluetooth-le`.
4. **Android Classic:** custom plugin, or Web Serial inside the wrapped view. **iOS Classic:** out; use the ESP32 bridge.
5. **Store risks:** Apple may reject a thin web wrapper, so keep real native features (BLE, share, camera). Verify each driver on hardware before charging.

## Accounts and user content (V1.5.0)
- Email-code accounts on Supabase. Apple: in-app account deletion is present (`Delete my cloud account`); user-generated content has report, block and hiding; still needed before submission: terms + privacy policy pages and a way to contact the developer. If Google/Facebook sign-in is ever added, Sign in with Apple must be offered too.
- The same Supabase project and `schema.sql` work from native iOS/Android SDKs; `vendor/` supabase-js would be replaced or kept inside the WebView.
## Approved app framework and migration path (2026-12-01)

The owner approved a gradual migration to a shared React + TypeScript + Vite app packaged for iOS and Android with Capacitor. The current single-file web app remains operational during migration; do not replace it in one rewrite. See `TECHNICAL-ARCHITECTURE.md` for the complete stack and milestone plan.

- Extract shared creative and printer logic only in small, tested slices.
- Keep driver, transport and platform adapter separate. Drivers must not depend directly on Web Bluetooth or Capacitor APIs.
- Use Web Bluetooth for supported web BLE workflows and a Capacitor BLE adapter for native BLE. BLE support does not imply Classic SPP support.
- Classic SPP requires a separately verified native Android transport and/or the planned ESP32 bridge for iOS-compatible connectivity.
- Native releases require meaningful native capabilities and real-device + real-printer verification; a web wrapper alone is insufficient.
- M1 is web-only scaffolding and local persistence. Native packaging and native Bluetooth are explicitly out of scope until later milestones.
