# Changelog

## V1.4.1 BETA 2026-11-29
- **Face Blend + Roll:** a saved blend now keeps photos A and B (the mix slider and options were already stored). Loading the Roll item, or importing it from a `.fotitas` file, puts A and B back in the slots, finds the faces again and leaves the blend ready for the slider. Test: `tests/t13_faceblend.py` 13/13 OK (3 new checks). `t4` 48/48 and `t10` still pass.
- Still **not tested in Bluefy / on the iPhone**.

## V1.4 BETA 2026-11-29
- **New 🎭 Face Blend tab** (automatic): add face A and face B (📷 Snap with a 3 s timer, 📸 camera app, 🖼 library, or ＋ stage photo). Points are found automatically by Google MediaPipe Face Landmarker. Both faces are aligned by the eyes, warped to the in-between shape (Delaunay triangles, per-triangle affine warp) and mixed. Live A ← mix → B slider; Blend: whole photo / face only on A's or B's hair and background; Framing; Shape 4:5 / 3:4 / square; Match skin tone; Show mesh; Swap. See `docs/FACE-BLEND.md`.
- MediaPipe is **vendored** in `vendor/mediapipe/` (≈19 MB, no CDN) and loads only when the tab is opened. Provenance and checksums are in `vendor/mediapipe/README.md`. This is the first external library in the main app (approved by the user: "automatic, embedded in the app").
- **CI fix:** `.github/workflows/check.yml` was failing on every push since V1.3, because its regex took everything from the first `<script>` to the last `</script>`. It now checks each inline script block of `index.html` and `multi/index.html` separately.
- Tests: new `tests/t13_faceblend.py` (real headless Chrome + vendored model): 10/10 OK. `tests/t4.js` 48/48 unchanged.
- **Not tested in Bluefy / on the iPhone yet.**

## Docs 2026-11-29 (reorg)
- Repo is the source of truth; new `docs/STATUS.md`, `STORE-PORT.md`, `DECISIONS.md`, `FACE-BLEND.md` (imported from the Project); roadmap slimmed to the plan; `CONTRIBUTING.md` holds the standing rules; `npm test` now runs all test files; git remote URL updated.

## MULTI 0.2 (fork) 2026-11-29
- Driver registry in multi/index.html: m02x, m110, mxw01, gb0x, niimbot, escpos, plus recognised-only stubs fichero and makeid.
- Per-slot auto-detect (services + name score) with manual override; service/characteristic dump in the log.
- Dry-run mode, intensity cap, shared heat cool-down, new settings block (chunk size, Niimbot and ESC/POS head width).
- Tests: tests/t12.js (fake GB0x with flow control, Niimbot, ESC/POS, stub, unknown device, dry run). t11 still passes unchanged.
- ALL new drivers are UNVERIFIED on hardware.

## Docs 2026-11-29
- Added docs/PRINTER-PROTOCOLS.md (printer models, protocol families, browser reachability) and docs/ROADMAP.md (driver roadmap). No app code changed.

## MULTI 0.1 (fork, `multi/index.html`)
- New **🖨 Multi-print (up to 5)** tab: 5 independent Bluetooth printer slots, one split job sent to all at the same time (tall image bands, poster strips, or copies), previews, test pattern, Stop all. See `docs/MULTI.md`. Main app unchanged. Simulation-tested only.

## V1.3.1 BETA
- **Double-click (or double-tap on a slider) any slider, number box or dropdown = back to its default.** Dropdowns reset by double-click on a computer only (iOS opens the picker on the first tap).
- **📸 Photomaton tab** (new, right under Capture): Scan and Booth moved here with their options, plus themed strips: booth modes "🎞 Strip ×3 / ×4 (themed)" with Theme, Shape, Caption, Date, and "Strip from library photos". Strip module removed from the BETA lab. Fixed caption/date overlap in Hearts/Stars strips.
- **BETA · Time smear rebuilt:** record once, then switch effect without re-recording: Strobe (still background + you at 7 moments), Dark trails, Light trails, Photo-finish (time left to right), Melt, Wave melt. Strobe sensitivity slider. Old version only smeared rows by time (weak on a static scene).
- **BETA · ASCII is now live:** no button; it rebuilds when you change an option, zoom, or move the crop (same as the Looks). Switching to another module turns it off. "Your text" / peace-and-love option removed.
- **BETA · HAIKU:** removed Make haiku and the red seal. 50 classic haiku (Bashō, Buson, Issa, Shiki, Chiyo-ni, Ryōkan, Moritake, Sōkan, Kikaku, Ransetsu) with the poet's name. A new one appears when the module opens, an option changes, or you tap New haiku. Season filter: Any / Spring / Summer / Autumn / Winter.

## V1.3 BETA
- **New 🧪 BETA lab tab** (separate `<script id="betaScript">`, nothing in the main app changed except the tab dot and roll label). 12 modules, one selector, each result goes to the main stage as a normal photo (Look / Print / Save / Roll all work on it):
  1 Sticker sheet, 2 Receipt zine, 3 Photo strip booth, 4 Time smear (slit-scan), 5 QR and text tags, 6 Collage grid, 7 Doodle pad, 8 ASCII 2.0, 9 Time-lapse strip, 10 Sketch / edges, 11 HAIKU (photo mood + season pick a 5-7-5 poem from offline word banks, enso ring and red seal), 12 MORPH (grain dissolve A to B, pixel to sharp, whirlpool).
- QR encoder is our own (byte mode, v1-10, ECC L/M/Q). Verified by decoding 105 generated codes with OpenCV: 99 pass, the other 6 fail only on one mask each while the other masks decode (decoder flakiness, not an encoder fault).

## V1.2.1
- **Bug fix:** a stray `</div>` in the V1.2 Fresco tab closed the tab body early, so the Overlap and Exposure sliders showed outside the closed tab.
- **Tabs:** indicator is now just a round green dot, visible only when the module is in use (no switch look).
- **Endless Weird:** new "Reverse on the way up" option (Yes / No).
- **Look:** new **Off** look (after Blueprint, also Shader "Off"): no filter at all. Preview and Save keep original colors and full resolution (crop, rotate and flip still apply; frame, caption and strips are ignored; capped at 16 MP / 8192 px). Print still works with a basic Floyd-Steinberg fallback. Export file is now `fotitas-<time>.png`.
- **Fresco cool-off:** two settings: Rest every 0.5 / 1 / 2 / 3 (default) / 5 / 10 cm, and Rest for Off / 1 / 2 (default) / 3 / 4 / 6 / 8 / 12 / 15 s. Print blocks shrink to the rest interval (min 40 rows).

## V1.2
- **Intro art:** replaced by the new animated GIF (384 px wide, 4 colours, 72 KB), shown on a white paper-shaped sheet (16:9) in the black stage, as it would print.
- **Desktop live view:** the webcam now shows the whole frame (no crop) and behaves like a mirror (move left, image moves left). Desktop only; phones unchanged. The captured photo matches the preview.
- **Frames:** Polaroid has a thick black outline (plus a thin line around the photo). Postage Stamp frame removed.
- **Endless Weird** (was Weird Scanner): every line is appended to one endless image (scan twice as long = twice as long image). Lines per step now has "1 · continuous". Going up, each step is read in reverse. On-screen window scrolls like paper coming out. Stored image keeps the newest 24000 rows (~3 m); live print has no limit.
- **Tabs:** status indicator is now a larger toggle-style switch, green = module in use.
- **Fresco:** removed max paper length (technical cap 40000 rows, silent). Added Line send delay and Overheat guard (rest 4 / 8 / 15 s every 10 cm, default Normal 8 s).

## V1.1.1
- Removed the FOTITAS text logo from the top bar.
- Added the kawaii printer artwork as an animated placeholder (gentle bob) on the main stage. Shown when no image is loaded, no live camera and no scan; hidden as soon as any image appears, back when cleared. Embedded as base64 (single file kept), respects reduced-motion.

## V1.1
Top bar redesign, FOTITAS logo, single Stop; Scan/Booth side by side, random scan mode; Banner removed; Weird Scanner rewrite (up/down, print on/off, line delay, scan speed); Fresco auto-stitch with paper limit and view-only zoom; Roll with full snapshots and `.fotitas` export/import; tab status dots, Look "Custom" badge; 5 styling themes.

## V1
First FOTITAS build (from Zinester build 25): heat model, fresco, poster, roll.
