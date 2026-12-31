# FOTITAS iOS-first path (Xcode, native BLE, App Store)

Started 2026-12-14 (Claude, owner request: "first will be an iOS app, pass all Apple requirements, BLE, built in Xcode so I can test on my phone; future proof, easy to fix, all platforms + online, secure database that can upgrade").
Order of work: `ROADMAP.md` stages 1–3. This file is the Mac setup and the Apple table. Capacitor with today's plain files; no React needed. Stage 1 is built and opens in the simulator (2026-12-31, `apps/ios/README.md`); **no print from it yet**. Every step ends with a test on the owner's iPhone + a real printer.

## 1. The choice in one line

**One codebase, three outputs:** the FOTITAS web code runs in a Capacitor iOS project that you open and run in **Xcode**; Bluetooth goes through Apple's native CoreBluetooth (our own small plugin), not Web Bluetooth. The same code also gives the web site and, later, the Android app.

| Option | Xcode + iPhone test | Native BLE | Web + Android from same code | Work to start | Verdict |
|---|---|---|---|---|---|
| **Capacitor (approved)** | yes (real `.xcodeproj`) | yes (CoreBluetooth plugin) | yes | small: reuse today's app | **Chosen** |
| Pure Swift / SwiftUI | yes | yes | no: rewrite twice more (Android + web) | huge: rewrite everything | Only for a later screen that needs it |
| React Native / Flutter | yes | yes | partly (web weak) | huge: rewrite UI | No |

Why it matters: an iOS web view (WKWebView, also what Bluefy builds on) has **no Web Bluetooth**. So the iOS app must talk to the printer through a native BLE plugin. Our drivers already go through one `BT` object (`index.html`, "Transport layer"), so only that object needs a second backend.

## 2. What you need (owner)

1. A Mac with **Xcode 27** (owner has 27.3). From April 2027 uploads need the iOS 27 SDK. Since 2026-04-28 App Store uploads must be built with Xcode 26 and the iOS 26 SDK (Apple developer news). Check: Xcode → About Xcode.
2. Your iPhone: USB cable, Settings → Privacy & Security → **Developer Mode** on (appears after the first run from Xcode).
3. Apple ID in Xcode (Settings → Accounts). Free = run on your own iPhone (app expires after 7 days, re-run). **Apple Developer Program (99 USD/year)** = TestFlight + App Store; enrol as yourself or as the company (company needs a D-U-N-S number; decide after the corporation question).
4. Node.js LTS on the Mac (for the build).
5. The printers: M02X and C9/MXW01 (verified-by-owner), B1 and M110 for the next drivers.

## 2b. Owner's Mac setup (2026-12-14)

Owner status: Xcode 27.3, free Apple ID (no paid program yet: phone builds expire after 7 days, no TestFlight).

How Claude reaches Xcode: **Claude Code on the Mac** + Apple's Xcode MCP bridge (`xcrun mcpbridge`, Xcode 26.3+). A claude.ai chat cannot drive Xcode directly; it plans, edits the repo and pushes, and Claude Code on the Mac pulls, builds and runs on the iPhone.

1. Xcode → Settings → Components: iOS platform installed. Settings → Accounts: add the Apple ID (Personal Team).
2. Terminal: `xcode-select -p` shows `/Applications/Xcode.app/...` (else `sudo xcode-select -s /Applications/Xcode.app`), then `sudo xcodebuild -license accept`.
3. Node LTS and the GitHub tool `gh`. On the owner's Mac (2026-12-31): Node 26.15.1 and gh 2.108.0 from their official downloads, in `~/.local` (no Homebrew, no admin password).
4. Claude Code: install from https://docs.claude.com (Claude Code → Install), sign in with the same Claude account.
5. Xcode → Settings → Intelligence → turn on "Allow external agents to use Xcode tools"; Terminal: `claude mcp add --transport stdio xcode -- xcrun mcpbridge`, check with `claude mcp list`. Xcode asks to allow the connection at each new session.
6. `git clone https://github.com/baobab-CABOY/FOTITAS-APP.git ~/Developer/FOTITAS-APP`, then run `claude` inside that folder (it reads AGENTS.md).
7. iPhone: cable, trust the Mac, Developer Mode on after the first run; Settings → General → VPN & Device Management → trust the developer app.
Capacitor is installed per project by `npm install`; our Bluetooth plugin lives in the repo. Nothing global.

## 3. What to build (order: `ROADMAP.md` stages 1–3)

**Stage 1, print from Xcode:** `apps/ios/` with today's app bundled inside (no remote address) · own Swift plugin: scan without a filter, connect, write only when the iPhone is ready, notify, disconnect reason · native twin of `createLegacyBT()` · our own printer list · permission texts.

**Stage 2, a real app:** one "save or share" function (11 places download the web way today) · A4 pages through the iPhone print screen · Roll as files · screen awake while printing · phone locked or in a call: end the print safely, heat rules kept · works in airplane mode · practice printer for the reviewer · built with `community: false`.

**Stage 3, version 1.1:** `community: true` · checklist in `ROADMAP.md` §2 · additive database changes only, so older app versions keep working.

## 4. Apple requirements checklist (iOS)

| Rule | What FOTITAS does | Status |
|---|---|---|
| Built with a current Xcode (iOS 27 SDK from April 2027) | Xcode 27.3 on the owner's Mac | Builds for the simulator (2026-12-31) |
| Permission texts (Info.plist) | `NSBluetoothAlwaysUsageDescription`, `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSPhotoLibraryAddUsageDescription`, in EN + FR (+ ES) | Written (2026-12-31), not yet seen on a phone |
| Privacy manifest | `PrivacyInfo.xcprivacy` for the app; plugins must ship theirs | App file added (2026-12-31): no tracking, nothing collected. Check again before 1.0 |
| App Privacy labels | 1.0: nothing collected, if nothing leaves the phone. 1.1: username, posts | To do (stages 2, 3) |
| 4.2 minimum functionality | Bundled offline app + native BLE, camera, share, files | Plan above |
| 1.2 user content | Report, block, hide (done); posting filter + 24 h review routine | 1.1, not in 1.0. Partly (LAUNCH-CHECKLIST A7) |
| 5.1.1 account deletion in app | 1.1 (no accounts in 1.0) | Done (web) |
| 4.8 Sign in with Apple | Only required if Google/Facebook login added | Not needed: no Google / Facebook sign-in |
| 3.1.1 In-App Purchase for digital features | Pro through Apple purchases | Stage 7 |
| Age rating + Declared Age Range (US states) | Answer new questionnaire; Kid mode + Community decision | LAUNCH-CHECKLIST A6 |
| 2.5 hidden features | Community code is **left out** of 1.0, not switched off inside it | Stage 2 |
| 5.2.1 other brands | No printer brand on the store page or its images; model names inside the app and on the website, "not affiliated" | Stage 2 |
| Hardware needed | Video of a real iPhone pairing and printing | Stage 2, owner films |
| Export compliance | Standard HTTPS only → `ITSAppUsesNonExemptEncryption = NO` | Set (2026-12-31) |
| Privacy policy URL + support URL | Needed in App Store Connect | LAUNCH-CHECKLIST A1, A3 |
| Background Bluetooth | Not requested unless needed (avoids review questions) | Decision: off |

## 5. Rules that keep it easy to fix (future proof)

1. One source of truth: GitHub `main`; the iOS project, migrations and docs live in the repo.
2. Drivers never call a platform API: `BT` (transport) is the only door. New platform = new `BT` backend, drivers untouched.
3. Every driver has a fake-BLE test (exists) + a real-print record in STATUS before it is advertised.
4. Database changes only through numbered migrations, tested on staging, additive first.
5. No secrets in the app or the repo; the app holds only the public key; admin keys stay in Supabase.
6. Pin versions (Capacitor, plugins), update on purpose once per quarter, after the yearly Apple SDK change (each spring) rebuild and resubmit.
7. Version shown in the app and in every debug log, so a bug report always says which build.

## Sources
- Apple, SDK minimum requirements (Xcode 26 / iOS 26 SDK since 2026-04-28): https://developer.apple.com/news/upcoming-requirements/?id=04282026a
- Existing: `STORE-PORT.md`, `LAUNCH-CHECKLIST.md`, `DECISIONS.md` (2026-12-01 stack).
