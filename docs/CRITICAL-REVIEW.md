# FOTITAS: critical review (V1.8.1, 2026-12-11)

A fresh look at the app against the research (COMPETITORS, BUSINESS-ROADMAP, MARKET-AND-TEST-PRINTERS, MARKETING, ROADMAP, STATUS) and the owner's goals: a creative, therapeutic, community photo app for cheap thermal printers, web now, App Store / Google Play later.

## 1. Where we stand
| Goal (from the research) | State | Verdict |
|---|---|---|
| "Works with your printer" (biggest pain in competitor reviews) | 2 printers owner-verified (M02X, C9/MXW01), B1 printed once, M110 partial; ~90 models in the table, mostly "reported" | **Main risk.** Marketing must not claim more than STATUS. The new 🔌 wizard turns every user into a tester. |
| One creative camera for every cheap printer | 40+ mods, more than any vendor app | Strong, but **too much at once**: a new user sees a wall of tiles. |
| Community (share, likes, challenges, museum) | Built, needs real users | Good base; needs reasons to come back weekly (challenges, events). |
| Therapeutic use (owner's art-therapy facilitation) | Was implicit | Now explicit: journal, reflection cards, colouring, therapeutic ideas category. |
| Bilingual EN/FR, then ES (roadmap item 8) | English only | Done in V1.8.1 (FR + ES layer). |
| Store-ready (nothing may block it) | Web Bluetooth only; Bluefy friction on iPhone | Unchanged; native BLE layer is the next big step after verification. |
| Pricing ($5–6 one-time Pro) | Nothing gated | Fine for now: verify first, charge later (roadmap gate). |

## 2. Honest weak spots
1. **Onboarding:** the first screen does not ask "what do you want to make?". People with a new printer want one quick win (a photo or a sticker) in under a minute.
2. **Discoverability:** BETA mods start switched off and live in the store. Good for stability, bad for wow. A "Today's mod" rotation on the home screen would help.
3. **Verification debt:** every new driver adds "reported" printers. The wizard + community profiles must feed STATUS, or we drift.
4. **Single 1 MB file:** fine for the web, risky for teamwork and for the store build. Plan a split (drivers / pipeline / mods / community) before the native port.
5. **Roll lives in memory:** losing work on reload is the most painful bug class for real users (IndexedDB roll is still open in the roadmap).
6. **Community safety at scale:** reports and blocks exist; moderation is one admin. Fine for a beta, not for a launch.

## 3. What makes people pick FOTITAS (attractive)
- **Paper coming out** (the proven video hook): long prints (Optical, Banner, Mural), booth strips, stickers.
- **Gifts and rituals:** calendars, postcards, badges, song cards: things people make for someone else and post about.
- **Calm and care:** journaling, colouring, reflection cards. The journaling/scrapbooking trend + the owner's art-therapy work is a niche vendor apps ignore.
- **Group moments:** people bingo, badges, Selfomaton, murals for events (dogfood at Montreal events).
- **Your printer, fixed:** "my printer was not supported, now it is, and I helped" is a story people share.

## 4. Built in V1.8.1 from this review
- 🔌 Connect your own printer (guided tests, saves for the user, admin publishes for everyone) + AI helper roadmap (`AI-PRINTER-HELPER.md`).
- 10 BETA mods: 🖍 Colouring page, 📔 Journal card, 🔮 Reflection cards, 🪪 Name badges, 🎯 People bingo, 📅 Calendar, 💌 Postcard, 🎵 Song card, 🧩 Jigsaw, 🃏 Memory game.
- 🧪 Shader Lab (BETA): 11 effects that make their own dots, skipping the Look.
- 64 ideas in 8 categories (therapeutic, community, free art, self, roll, gifts, kids, experiments), filterable, each showing its mod.
- 10 new themes; French and Spanish.

## 5. Next, in order (proposal)
1. Real prints: verify M110 / B1 fixes and the wizard on 2–3 unknown printers (owner's friends).
2. Onboarding "What do you want to make?" (photo · sticker · gift · journal · party) → opens the right mod.
3. IndexedDB roll (no more lost work).
4. Split the file, then the native BLE wrapper (store).
5. Then Pro unlock and the "works with" page with real logo-print photos.
