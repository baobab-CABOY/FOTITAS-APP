# FOTITAS iOS-first path (Xcode, native BLE, App Store)

Started 2026-12-14 (Claude, owner request: "first will be an iOS app, pass all Apple requirements, BLE, built in Xcode so I can test on my phone; future proof, easy to fix, all platforms + online, secure database that can upgrade").
Fits the approved stack in `TECHNICAL-ARCHITECTURE.md` (React + TS + Vite, Capacitor, Supabase). Nothing here is built yet. Every step ends with a test on the owner's iPhone + a real printer.

> **Roadmap sequencing (2026-12-18):** This document describes the eventual iPhone product path; it is not the immediate next milestone. The only planned early iPhone work is the optional P2.13 native-Bluetooth spike in `docs/ARCHITECTURE-REVIEW.md` (owner approval required), limited to printing from Xcode with the verified printers. The complete iPhone app path below (native experience, local data, accounts/Community and App Store review) belongs to P6, after P2–P5. Do not start I0/I1 as a parallel full-platform project before the roadmap reaches P6.

## 1. The choice in one line

**One codebase, three outputs:** the FOTITAS web code runs in a Capacitor iOS project that you open and run in **Xcode**; Bluetooth goes through Apple's native CoreBluetooth (via a plugin), not Web Bluetooth. The same code also gives the web site and, later, the Android app.

| Option | Xcode + iPhone test | Native BLE | Web + Android from same code | Work to start | Verdict |
|---|---|---|---|---|---|
| **Capacitor (approved)** | yes (real `.xcodeproj`) | yes (CoreBluetooth plugin) | yes | small: reuse today's app | **Chosen** |
| Pure Swift / SwiftUI | yes | yes | no: rewrite twice more (Android + web) | huge: rewrite everything | Only for a later screen that needs it |
| React Native / Flutter | yes | yes | partly (web weak) | huge: rewrite UI | No |

Why it matters: an iOS web view (WKWebView, also what Bluefy builds on) has **no Web Bluetooth**. So the iOS app must talk to the printer through a native BLE plugin. Our drivers already go through one `BT` object (`index.html`, "Transport layer"), so only that object needs a second backend.

## 2. What you need (owner)

1. A Mac with **Xcode 26** or later. Since 2026-04-28 App Store uploads must be built with Xcode 26 and the iOS 26 SDK (Apple developer news). Check: Xcode → About Xcode.
2. Your iPhone: USB cable, Settings → Privacy & Security → **Developer Mode** on (appears after the first run from Xcode).
3. Apple ID in Xcode (Settings → Accounts). Free = run on your own iPhone (app expires after 7 days, re-run). **Apple Developer Program (99 USD/year)** = TestFlight + App Store; enrol as yourself or as the company (company needs a D-U-N-S number; decide after the corporation question).
4. Node.js LTS on the Mac (for the build).
5. The printers: M02X and C9/MXW01 (verified-by-owner), B1 and M110 for the next drivers.

## 2b. Owner's Mac setup (2026-12-14)

Owner status: Xcode 27.3, free Apple ID (no paid program yet: phone builds expire after 7 days, no TestFlight).

How Claude reaches Xcode: **Claude Code on the Mac** + Apple's Xcode MCP bridge (`xcrun mcpbridge`, Xcode 26.3+). A claude.ai chat cannot drive Xcode directly; it plans, edits the repo and pushes, and Claude Code on the Mac pulls, builds and runs on the iPhone.

1. Xcode → Settings → Components: iOS platform installed. Settings → Accounts: add the Apple ID (Personal Team).
2. Terminal: `xcode-select -p` shows `/Applications/Xcode.app/...` (else `sudo xcode-select -s /Applications/Xcode.app`), then `sudo xcodebuild -license accept`.
3. Homebrew (brew.sh), then `brew install node git` (Node LTS for Vite/Capacitor).
4. Claude Code: install from https://docs.claude.com (Claude Code → Install), sign in with the same Claude account.
5. Xcode → Settings → Intelligence → turn on "Allow external agents to use Xcode tools"; Terminal: `claude mcp add --transport stdio xcode -- xcrun mcpbridge`, check with `claude mcp list`. Xcode asks to allow the connection at each new session.
6. `git clone https://github.com/baobab-CABOY/FOTITAS-APP.git ~/Developer/FOTITAS-APP`, then run `claude` inside that folder (it reads AGENTS.md).
7. iPhone: cable, trust the Mac, Developer Mode on after the first run; Settings → General → VPN & Device Management → trust the developer app.
Capacitor and the BLE plugin are installed per project by `npm install` (I1), nothing global.

## 3. Milestones (each one = something you can hold in your hand)

### I0 — Ground (1 session, no app change)
- Repo layout: add `apps/ios-shell/` (Capacitor), keep `index.html` as the live web app. No change to GitHub Pages.
- CI on GitHub Actions: existing `tests/` + build check on every push.
- Supabase: move SQL files to `supabase/migrations/` (numbered, Supabase CLI) and create a **staging** project/branch. Production is changed only by a reviewed migration.
- Exit: CI green; `supabase/migrations` reproduces the live schema on staging.

### I1 — "Hello printer" on your iPhone from Xcode
- Capacitor project with **today's `index.html` bundled inside the app** (works offline, no remote URL: helps Apple rule 4.2).
- Native BLE backend for `BT` with `@capacitor-community/bluetooth-le`: scan, connect, write, notify. Web Bluetooth stays the backend on the web. The 5 remaining direct `navigator.bluetooth` uses move into `BT` first.
- Info.plist strings: Bluetooth, Camera, Photo library (add + read).
- Exit: you press Run in Xcode, the app opens on your iPhone in airplane mode, connects the M02X and the C9 and prints the FOTITAS logo. Debug log saved.

### I2 — Native feel (what makes it a real app, not a website)
- Native camera + photo picker, native share sheet (save, AirDrop, print to AirPrint), haptics, keep-screen-awake while printing, resume after the app goes to background (finish or stop safely, heat rules kept).
- Local storage on the phone: SQLite for records, app files for images (Roll survives updates; `.fotitas` import/export unchanged).
- Exit: full creative flow on the phone with no network; Roll survives an app update.

### I3 — Accounts, Community, data (secure + able to grow)
- Same Supabase project as the web. Sign-in stays username + password; add **Sign in with Apple** (needed only if Google sign-in is ever added, but good on iOS anyway).
- Security: Row Level Security on every table (already), only the public "anon" key in the app, admin work only in `admin_*` functions / Edge Functions, private `cloud` bucket with signed links, fix the public-bucket hidden-picture leak (archive/ROADMAP).
- Supabase **Pro** plan: daily backups, no pause, leaked-password protection. Point-in-time restore later if data grows.
- Upgrades without breaking old apps: every change is an additive migration first (new column/table), old app versions keep working, removal only after they are gone. A `min_app_version` row lets the server ask very old apps to update.
- Exit: sign in on iPhone + web, post appears on both, delete account removes everything (test on staging, then prod).

### I4 — Apple review pack (TestFlight, then App Store)
- Checklist in section 4 all green; privacy policy + terms + contact (LAUNCH-CHECKLIST A1–A5).
- TestFlight with 5–20 friends + their printers (collect logs for STATUS).
- Pro unlock on iOS through **Apple In-App Purchase** (RevenueCat), not Stripe, for digital features.
- Exit: build accepted by App Review.

### I5 — Then everywhere
- **Web**: same code built by Vite, deployed to GitHub Pages (later own domain).
- **Android**: same Capacitor project adds `android/` (Android Studio). Extra: Classic Bluetooth printers possible there.
- **Mac**: the iOS app can run on Apple-silicon Macs ("Designed for iPad") at no cost.
- The React + TypeScript migration (M1 in archive/ROADMAP) continues inside the same project, one screen at a time; the printer engine moves to `packages/printer-*` with its tests.

## 4. Apple requirements checklist (iOS)

| Rule | What FOTITAS does | Status |
|---|---|---|
| Built with Xcode 26 / iOS 26 SDK | Build on Xcode 26+ | To do (I1) |
| Permission texts (Info.plist) | `NSBluetoothAlwaysUsageDescription`, `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSPhotoLibraryAddUsageDescription`, in EN + FR | To do (I1) |
| Privacy manifest | `PrivacyInfo.xcprivacy` for the app; plugins must ship theirs | To do (I1), check each plugin |
| App Privacy labels | Declare: username, user content (posts), crash data if any; no tracking | To do (I4) |
| 4.2 minimum functionality | Bundled offline app + native BLE, camera, share, files | Plan above |
| 1.2 user content | Report, block, hide (done); posting filter + 24 h review routine | Partly (LAUNCH-CHECKLIST A7) |
| 5.1.1 account deletion in app | Done in web app; keep in native | Done (web) |
| 4.8 Sign in with Apple | Only required if Google/Facebook login added | Plan in I3 |
| 3.1.1 In-App Purchase for digital features | Pro via IAP on iOS (RevenueCat) | I4 |
| Age rating + Declared Age Range (US states) | Answer new questionnaire; Kid mode + Community decision | LAUNCH-CHECKLIST A6 |
| Export compliance | Standard HTTPS only → `ITSAppUsesNonExemptEncryption = NO` | I1 |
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
- Existing: `TECHNICAL-ARCHITECTURE.md`, `STORE-PORT.md`, `LAUNCH-CHECKLIST.md`, `DECISIONS.md` (2026-12-01 stack).
