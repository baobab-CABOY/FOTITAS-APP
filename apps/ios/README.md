# apps/ios: the iPhone app (ROADMAP stage 1, card 2.13)

Today's web app, bundled inside a Capacitor shell, with our own Bluetooth plugin. The web app itself is not changed.

```
cd apps/ios
npm ci            # once
npm run sync      # copy the web app in; again after every change in the web app
open xcode/App/App.xcodeproj
```
In Xcode: scheme **App**, choose the iPhone, Run. First time on a phone: target App → Signing & Capabilities → Team = your Apple ID.

| File | What |
|---|---|
| `scripts/copy-web.mjs` | Copies the web app to `www/` (generated, not in git) and adds the two iPhone-only scripts |
| `web/ios-app.js` | Starting pace 96 B / 20 ms, as in Bluefy |
| `../../src/engine/transport/capacitor.js` | Gives the old code browser-like Bluetooth objects, on top of the plugin |
| `xcode/App/App/FotitasBlePlugin.swift` | CoreBluetooth: scan, connect, write when the iPhone has room, answers, reason of a disconnect |
| `xcode/App/App/PrinterList.swift` | The printer list (EN, FR, ES) |
| `xcode/App/App/*.xcstrings` | Texts of the list and of the permission questions (EN, FR, ES) |

**Tests:** `node tests/engine/capacitor-transport.mjs` (pretend plugin). The simulator has no Bluetooth: printing can only be tested on a real iPhone.

**Known limit:** a write longer than the link allows is refused, never cut. The link size is in the app log after connecting. A few TiMini recipes (`seznikneo`, `fl01`, `a33`, `p7`) use 183 bytes and would fail on a 182-byte link; their bytes were not changed.

**Not here yet (stage 2):** save / share, remembered printer, screen awake while printing, phone locked during a print, Community left out.
Test builds (Debug) use the app id `com.fotitas.app.dev`, so the free Apple ID never claims `com.fotitas.app`, the working name for the store.
