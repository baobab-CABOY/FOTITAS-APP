## V1.7.3 BETA — Face Blend + Art Library as BETA mods (2026-12-08, Claude)
- 🎭 Face Blend (rebuilt from `feat/face-blend`, features only, branch not merged): two faces → one with the vendored MediaPipe Face Landmarker (`vendor/mediapipe/`). BETA, off until added in the Mod Store; the model (~19 MB) downloads only when the mod is opened. Roll items keep faces A and B.
- 🖼 Art Library (rebuilt from `feat/thermal-asset-library`): 3,839 Tabler Icons outline drawings (MIT, `assets/tabler-thermal.json`, licence in `assets/third-party/tabler/`), 28 categories, search, line thickness, size; a tap puts the drawing on the stage, or into the Zine Maker page when it is open. BETA, off until added; the 1.2 MB file loads only when the mod is opened (needs the online app, not a file opened from disk). Brand logos are excluded. Downloader script and rights doc kept (`scripts/download-asset-library.sh`, `docs/ASSET-LIBRARY.md`).
- Tests: `tests/t13_faceblend.py` (13/13 in headless Chromium, now adds the BETA mod first), t14 / t19 for 23 tabs. Full `npm test` passes.

## V1.7.3 BETA — Dec 7 list finished + Dec 8 owner notes (2026-12-08, Claude)
- Beta Lab split into its own mods. Regular: 🔖 Sticker Sheet (grid of columns × rows, spacing, shapes, cut line, repeat-to-fill, exact sticker size in mm on the thermal roll and on an A4 PDF, collage layouts fused in; old "Collage grid" removed), 🧾 Receipts (qty – text – price lines, presets that add a line or +1, a till that keeps receipts and prints the total, always live), 🌊 Time Smear (+ long exposure, time slices, time ripple), 🔤 ASCII (7 character sets incl. your words, cell size 1–24, brightness, contrast, bold; the slider under the picture sets the cell size), ✏️ Sketch (pencil, ink, charcoal, hatching, comic, contours; thickness works for every style; clean-up; live), 🌸 Haiku (your three lines + name + date/place, 🎲 random classic, 8 layouts, picture on/off; season removed), 🪞 Funny Mirror (new: big head, tiny head, tall, wide, twins, kaleido, wobbly). BETA (Mod Store → 🧪 Beta Lab, off until added, big BETA label): 🫠 Morph (one picture between A and B, A / Morph / B / Onion views, 7 methods, move / size / turn B to align faces), 🖍 Doodle (draw on the main picture: ink, pencil, marker, spray, white, eraser; ruler, mirror, 4-way symmetry, grid snap; smoothing; undo / redo). QR & text tags and Time-lapse strip removed with their code.
- Mod Store: Photomaton no longer listed (always on); MAKE / TRANSFORM / CREATIVE / BETA LAB.
- Zine Maker: example asks before replacing your work; Read / flip and Double pages removed; Move page sits under the page viewer; ⇔ Align next to ▼ Back; 🖼 Photo removed; 🏷 Icon library window (filter + sets) adds an icon as a named layer; up to 8 pictures a page; 8 thumbnails in one row on wide screens; Save to Roll while Zine Maker is open keeps the whole zine (folding sheet).
- Camera Roll: tags (automatic from the mod + your own 🏷), filter chips, ☁ Send per picture, ☁✓ / 📱 sync badge, "☁ Show my cloud pictures here", "ONLY stored on this device" warning with (?) explanation, 📖 To zine when Zine Maker is open. Tags and cloud path are kept in .fotitas files.
- Pixel Art: on / off switch next to the title (no text), From photo / New blank / ● Live at the top, first opening starts from the photo, closing the mod switches it off (size / zoom go away), default 192 px in colour, live camera in pixels.
- Sticker: text + size + rows on one line above the icons; "Put the sticker on my photo" is a compact box with ↔ ↕ and size.
- Kid mode: the FOTITAS account password now unlocks it (owner report: stuck with the bapou password); cute card; 5 kid frames (funny faces, little monsters, clouds, crown & stars, bubbles WOW, also in the Frame list); a sweating printer pushes the photo out while it prints.
- Stereoscopic: AUTO button removed; Eye shape (landscape by default, square, portrait, as shot) so the card is always horizontal; ↻ and ⇄ turn / mirror the two eye pictures inside the card instead of breaking the 3D.
- Decoupage (was Collage): 4 ways to cut (subject, people & faces, simple sticker outline, geometric shape), EDGE tools with Erase first, Paint in, ↶ Undo, live update while painting; "Draw around" removed.
- Closing a maker mod (Sticker, Optical, Sticker Sheet, Receipts…) brings back the photo it started from.
- Server: `v173_community.sql` now also creates the 10-posts-a-day trigger.
- Tests: t10 (new mod cards), t14 (21 tabs), t19 (21 tabs, reader removed) updated; full `npm test` passes. Headless Chrome checks at 390 px: no page errors.

## V1.7.3 BETA — Dec 7 list, batches C1, C2, G: Community, profiles, General (2026-12-07, Claude)
- Community: tabs Art · Museum · Ideas · Favorites · Vote (Gift and Gatherings removed). View small / large / infinite; Museum full-screen slideshow (5 s, order, info). Likes update in place (no jump). Report picker: spam / nudity / hate / other. Posts show mods used + month/year. "⤓ Roll" saves only the final image. Sharing needs the agreement (CC0, collection belongs to FOTITAS, no scraping, 13+); 10 posts a day (server). 14 ideas.
- Admin: most-reported first, Unreport, Delete + warning, Ban = delete account (asked twice; admins cannot be banned); warnings and report counts per account.
- Profiles: public profile page (tap a name): stats, since, city/country, follow, save, pin (max 10), report account, tier frames, filter gallery / newest / most liked. PUBLIC section in 👤 with word filter; saved profiles list; "☆ To my gallery" on own posts.
- Challenges in 👤 (on/off): 103 daily, 12 weekly, 6 monthly; ▶ Start opens the right module.
- Vote: Suggest (6 categories) · Vote (this month, like / report) · Poll (one per month, admins create).
- General: undo / redo (↶ ↷, ⌘Z) for the photo and every Look / Frame / Strip / mod setting; opening a mod closes the last one; ON pill as active indicator; on / off switch on Optical, Double Exposure, Stereo, Collage once open; Filter ON/OFF when not live shows the original photo (prints unchanged); printer auto-disconnect after 10 min idle (Advanced: 2–30 min or never).
- Capture: boxed card, one line ● LIVE · 📸 Booth · 〰 Scanline; Library moved to the top bar; LIVE and Stop turn red while live; colourful 🤳 flip button; Start buttons next to the options; scanline shows the whole live picture until the line fixes it (display only).
- Mod Store: MAKE / TRANSFORM / CREATIVE / BETA LAB tabs with colours on each mod card, (?) explanation per mod, beta separator line.
- Frames: Torn paper, Comic panel, Round badge higher in the list; new Heart shape frame.
- Parallax module and its code removed.
- Server: `docs/supabase/v173_community.sql` written; NOT applied yet (needs owner approval). Until then profiles, follows, votes and polls show "being switched on".
- Tests: t14, t17 (fake server: range/gte), t19 updated. Full suite passes.

## V1.7.3 BETA — round 2, batch E: Pixel Art (2026-12-06, Claude)
- **On / off switch** for the whole module. On: the stage becomes the pixel canvas (the only viewer) and the look goes **Off** so no second filter runs on your pixels. Off: your photo and your look come back.
- **Size** (how much of the screen the canvas takes) and **Zoom** (1–8×, scroll or ✋ Move to look around) under the canvas. The old "Zoom (dot size)" is gone.
- Big **◐ Black & white | 🎨 Colour** switch. 11 colour palettes from the Lospec community favourites: PICO-8, Sweetie 16, Endesga 32, Game Boy, 2-bit grey, Ice cream GB, CGA, Oil 6, Nyx 8, SLSO 8, Pastel. Changing mode or palette re-imports the photo.
- **Brightness** and **Contrast** for the import (helps dark photos with every filter). 3 new import filters + 1: Smooth dither (Floyd–Steinberg), Grainy (noise), Posterize, Outline (edges only), on top of Clean, Dithered and Bold.
- **Pixels across** up to 128, 192 and 384 (every printer dot).
- Every tool has a label under its icon, and the ? explains each: Pencil, Eraser, Fill, Dither, Pick, Move (new), Mirror, Grid, Undo, Redo.

## V1.7.3 BETA — round 2, batch D: Sticker (2026-12-06, Claude)
- Tabs: **🧭 Useful · 🔣 Icons · 🏷 Label · ◼ QR · ★ Favorites**.
- **Useful** = the practical templates: to-do list, lined note, dot grid, month calendar, ticket, "Hello my name is", with frames.
- **Icons** (was Cute) has three sets, 32 each, 4 × 8: **Functional** (the signs that were in Useful), **Cute**, and new **Words** (WOW, YES!, NO, OK, LOL, OMG, YAY!, BOO!, HI!, BYE, THX, XOXO, POW!, BAM!, ZZZ, SHH, LOVE, MINE, NEW, SALE, FREE, DONE, TO DO, URGENT, TOP, SOLD, ART, ZINE, HELLO, PEACE, CUTE, RAD) in burst, badge, speech-bubble and stamp styles. No Make / Frame here: **Rows = 1** gives one big sticker, more rows give a sheet. Mix, text and "on my photo" still work.
- Old favorites still open (sticker / sheet favorites move to Icons).

## V1.7.3 BETA — round 2, batch C: Zine Maker (2026-12-06, Claude)
- **⇔ Centre** (was Auto-align, which moved every layer): 1st tap centres the selected layer left-right, 2nd tap top-bottom; twice = dead centre.
- **Cook** makes a layer named **Cooked** that fills the whole page.
- **Any text** can have **▮ Backing** (box behind it) and **◐ Invert** (white text). Dynamo / Stenographer are now plain typefaces; old zines keep their black boxes.
- One **Size** and one **Rotate** slider for both text (font size) and pictures (scale 20–300 %).
- The example zine disappears as soon as you add a picture, a text box or cook a photo.
- **New example zine:** "Make a zine", an 8-page how-to (find your thing, gather, print small, cut & stick, fold, copy & share), written for FOTITAS and free to use (CC0), illustrated with the app's own sticker drawings.

## V1.7.3 BETA — round 2, batch B: tabs, Capture, Look / Frame / Strip (2026-12-06, Claude)
- **?** sits right after each module title (the dot moved to the right edge).
- **Tab order never changes:** opening a tab no longer pulls a tab from below into the empty space (grid without back-fill); the space next to it stays blank.
- **Capture:** the flip-camera button is bigger and sits next to **Take photo**, only while Live is on. **〰 Scanline** and **📸 Photobooth** each open their own options with a ▶ Start button (no more shared options tab).
- **🎨 Look · 🖼 Frame · 🧱 Strip** are three independent tabs at the top, side by side (not mods; Strip left the Mod Store). Strip cuts only while its tab is open.
- **Frame:** 13 new frames: thin border, bold border, rounded corners, double line, dotted, postage stamp, receipt (zigzag), comic panel, round badge, hearts, stars, washi tape corners, torn paper. New **Border** thickness (1–30) and **Text goes** below / above. Frame dot lights when a frame or text is on.

## V1.7.3 BETA — round 2, batch A: ☁ Cloud + 🛡 Admin (2026-12-06, Claude)
- **☁ My cloud** (top bar, next to 👥): your saved final images (signed in). Each: **→ Roll** (also puts it on the stage), **↓** download, **🗑** delete (tap twice). Usage bar, 50 MB each; admins have no limit. Private: only you can see your folder.
- **Export → ☁ Save to my cloud** stores the final printer-size image (not the layers).
- **🛡 ADMIN** tab in Community, only for admins (first admin: bapou):
  - **Review:** newest 80 posts from every gallery, hidden ones included.
  - **Flag:** reported or hidden posts with the reasons. ✓ Unflag (clears reports, shows it again), 🙈 Hide / 👁 Show, 🗑 Delete (post + image files), ⛔ Ban (reason for admins + message the person sees when they sign in).
  - **Accounts:** name, joined, last seen, posts (24 h / week / month), storage. Sort: newest, oldest, largest, most active 24 h / week / month. See posts (same actions), Ban / Unban. No emails shown.
- A banned account cannot post to the Community and sees the admin's message when it signs in.

## V1.7.3 BETA — owner review, batch 5: Pixel Art + Kid mode (2026-12-06, Claude)
- **👾 Pixel Art** (new mod). Inspired by what people like in dotpict / Pixaki / Piskel (simple grid, pixel pencil, dither brush, mirror), kept minimal:
  - **From my photo** (crop as on the stage) with a filter: Clean blocks, Dithered (retro, Bayer 4×4) or Bold contrast. Or **New blank**.
  - **Pixels across:** 16 · 24 · 32 · 48 · 64 · 96 (each pixel prints as 24 … 4 dots).
  - **Black & white** by default; **Colour** switch with palettes Retro 16 (PICO-8), Game Boy 4, Pastel 8, CGA 4.
  - Tools: ✏️ pencil (draws continuous lines), ⌫ eraser, 🪣 fill, ▦ dither brush, 💧 pick colour, ⇋ mirror (left = right), # grid, ↶ undo / ↷ redo (40 steps). **Zoom** 4–40 to fix single pixels.
  - Every stroke updates the stage, so Print / Export / Roll work as usual.
- **🧸 Kid mode** (new mod): the Selfomaton made for a toddler. Full screen, one giant round 📸 button, big 3-2-1, the photo prints, then a **wait timer (default 20 s)** shown as a big number with a filling ring. Choose camera, look (Cutest / Bright / Comic dots / Scanlines) and whether to print. Leaving needs the profile password, like the Selfomaton. Your Selfomaton settings come back afterwards.

## V1.7.3 BETA — owner review, batch 4: Look & Frame (2026-12-06, Claude)
- Three tabs side by side: **🎨 Look · 🖼 Frame · 🧱 Strip**.
- **Look:** new **〰 Scanlines** preset next to 💖 Cutest; sliders two per row; Invert next to Shader. **ASCII** is centred (letters were drawn from the left edge and narrower than their cells) and gets **letter size** (5–24) and **spacing** (0–8).
- **Frame:** "Text" label above the text box. Instant Film and Cinema Stub text is centred in its text area (was 12 px from the bottom). New text **font** (10), **align** and **size** (8–40); the text strip grows with the size.
- **Strip** (was Poster Strip): cuts the print only while its tab is open. Switching to Look / Frame or tapping Strip again turns it off and keeps the settings; opening it again brings them back.

## V1.7.3 BETA — owner review, batch 3: Zine Maker (2026-12-06, Claude)
- **Edit on the main stage:** while Zine Maker is open, the page you are working on replaces the photo at the top. **Page size** slider under it (20–85 % of the screen height) trades page size against room for the controls. **🖼 Photo** shows your photo again; "📖 Back to the zine page" returns.
- **🍳 Cook** (next to Print, only while Zine Maker is open): the current photo with its look, dither, frame and caption (up to 1200 px wide) becomes a new picture layer on the page. Use any filter in the app, then cook it into the zine.
- **Print in page view** prints the page you see; the photo underneath stays as it was.
- **Layer order:** ▲ Forward / ▼ Back for the selected picture or text; one stacking order for both. The layer list shows the top layer first.
- **Move pages:** ◀ Move page / Move page ▶ swaps the selected page with its neighbour.
- Scan button renamed Scanline everywhere.

## V1.7.3 BETA — owner review, batch 2: Sticker module (2026-12-06, Claude)
- **Zine Studio → 🏷 Sticker**, five tabs: **🧭 Useful · 🐱 Cute · 🏷 Label · ◼ QR · ★ Favorites**.
- **Useful** (new, 32, 4 × 8): arrows ↑ → ↓ ←, turn back, warning, danger/high voltage, hot, fragile, this side up, do not touch, no entry, exit, recycle, trash, Wi-Fi, charging, low battery, medicine, keep cold, food, water, time, home, mail, phone, key, private (lock), cut here, done ✓, no ✗, info. "Add text" works on all of them.
- **Cute** (was Stickers): 32 (was 15), 4 × 8: added peace (was defined but never shown in the picker), bunny, bear, panda, frog, ghost, mushroom, cactus, strawberry, cherries, ice cream, donut, rice ball, bow, butterfly, planet, rainbow. Music and Speech redrawn (stems / bubble tail).
- **🎲 Mix** is its own button: each tap = a new random mix from the current set (one sticker or a whole sheet). Before, Mix on a single sticker always showed the first icon.
- **Label** (was Note): one line, default "make art, not war". 10 fonts, 7 styles (border, rounded, double, white on black, cut line, tag with hole, text only), align, horizontal / vertical, text size (auto-shrinks to fit), label height 6–60 mm, grid up to 4 across × 12 down. 16 ideas: WARNING, DANGER, PILLS, EXPIRY DATE, I love you !, OPENED ON, LEFTOVERS, PRIVATE, RETURN TO, FRAGILE, HANDMADE WITH ♥, SPICY, FREE HUGS…
- **★ Favorites:** "☆ Add to favorites" in Useful / Cute / Label / QR keeps the setup with a thumbnail (this device, up to 60). Tap to reuse, ✕ to remove.
- **🌀 Optical** is its own module (Mod Store entry, help card, dot).

## V1.7.3 BETA — owner review, batch 1 (2026-12-06, Claude)
- **Stop (■)** also ends the live camera.
- **Live = shutter:** while Live is on, the big Print button turns red and reads **Take photo**; the old TAKE PHOTO button is gone.
- **Roll / Export** are icons: tray with a down arrow (save to Roll), box with an up arrow (export / share).
- **Under the stage:** ⬚ **Crop** (was Canvas) · ◐ Live filter · ↻ rotate · ⇄ mirror · ↺ Reset. Rotate / mirror moved here from Capture.
- **Capture** (was Capture & Source): Live · flip-camera icon · Library on one line; **〰 Scanline** and **📸 Photobooth** buttons below; their settings in "⚙ Scanline & Photobooth options". The 📷 Camera (system camera) button is hidden.
- **Fresh start is blank:** caption, frame, stamp and booth caption are no longer saved in account settings (they stay with each Roll item).
- **HD export fixed:** was blank white (printer dots scaled by a fractional factor → NaN reads). HD now dithers every pixel of the full-size image (up to 3200 px / 24 MP); the Off look exports the full-size colour crop.
- **Computer export:** downloads one file directly (the share sheet is only used on touch devices). Same for Roll export.
- **Double Exposure:** ▣ **Current** button between Snap and File puts the stage picture (as cropped) into slot A or B.

## V1.7.2 BETA — fixes on the Zine Maker branch (2026-12-05, Claude)
- **Tabs side by side (really):** the V1.7.1 compact mode made each tab half-width but they still wrapped one per row on phones (inline-block + page padding). All 12 module tabs now sit in one `#tabGrid` 2-column grid; an open tab spans both columns. The Photomaton sub-tab is no longer shrunk.
- **FOTITAS logo on iPhone:** real cause found. Each letter card's tilt (SVG `transform` attribute) and its pop-in animation (CSS `transform`) were on the same element: Safari re-centred the tilt and scattered the cards (also on any device with Reduce Motion on); Chrome silently dropped the tilt. Tilt and animation are now on separate elements. The V1.7.1 switch to all-Arial letters is reverted, so the cut-out mix of typefaces is back.
- **Logo tagline:** "PRINT · SHARE ·" ran past its paper ribbon (even in Chrome). Ribbon lengthened; tagline and "together ♥" have fixed widths, so wider phone fonts can't overflow.
- **Zine Maker vs Zine Studio:** the new Zine Maker was missing from the Mod Store; the old module was still called "Zine Maker" in the Mod Store and its help card. Now listed as two modules: Zine Studio (✦) and Zine Maker (📖).
- Tests: `t14` tab order includes the new tab, `t17` version check no longer hard-codes V1.5, `t19` +6 checks. Full `npm test` passes. Headless Chrome (390 px phone + desktop) checks: tabs 2 per row, all 12 `?` identical and hidden by the Profile switch, Zine Maker 4-picture cap, per-picture filters, page/sheet/image downloads, no page errors. Not checked in Bluefy / real iPhone, not printed.

## V1.7.1 BETA — Zine Maker editor refinement (2026-12-03)
- Simplified the Zine Maker title and added a contextual question-mark explanation.
- Reworked the editor around one live composition canvas, with four-by-two page thumbnails and square corners.
- Fixed preview zoom by scaling the preview wrapper rather than changing canvas width.
- Added up to four independently movable image layers and multiple text boxes per page.
- Added per-image scale, rotation, brightness, contrast, saturation, grayscale, invert and sepia controls, plus independent edited-image PNG export.
- Page, folding-sheet, PDF, reader, Community and printer-page exports all render image effects.
- Added Dynamo and Stenographer white-on-black backing treatments.
- Editor state remains local and session-based; project persistence and real Bluefy/print validation remain outstanding.

# Changelog


## V1.6.0 BETA (main app) 2026-12-03
- **Logo:** no more white paper. The cut-out letters, tape, peace sign, sparkles and a winking printer use the theme colours, so the logo changes with every theme. Letters pop in; reduced-motion respected.
- **Canvas (stage):** new ⬚ Canvas button under the stage. When ON, the ← → slider sets the width kept and the ↑ ↓ slider the height kept (crop each side, 15–100 %); the picture re-fits as you go. OFF = the sliders move the crop again. Kept in Roll items. Not used for Mural, the 3D card or long sideways prints.
- **Live filter:** ◐ Live filter shows the current look (dither mode, brightness, contrast, gamma, threshold, invert) on the live camera, at printer width (384 px, ~8 fps). Off look = plain video. Remembered on the device.
- **Reset:** ↺ Reset under the stage (tap twice) and in the top ? card. Clears the picture and every module (Mural frames, 3D eyes, double exposure, collage), closes all tabs, puts every module control and the look back to default. Keeps theme, profile, Roll, memory limit, help setting and the printer connection.
- **Help:** the ? of each tab now sits right after the tab name. They are switched on / off in 👤 Profile ("Show the ? help next to each tab"). The top ? now opens **How FOTITAS works**: 5 steps, the ethos, and a Reset button.
- **Export:** ↓ Export opens a choice: 🖨 Printer size (384 px, as before) or ✨ HD (same crop and look rendered at the photo's own resolution, up to 3200 px across / 24 MP; frame and caption scale with it). Printing is unchanged.
- **Mural:** zoom only looks closer, never crops, also with a single photo (bug: one-photo murals were cropped). Exposure match starts at 0 %. Four new tools: ✨ Auto-align (matches each photo to the previous one on edge maps: overlap + up/down shift), hand nudges ↑ ↓ ‹ › under every photo (+ ↺ Straighten), Join style (Soft fade / Extra smooth / Clean cut), Lens edge fix (brightens dark photo corners). Nudges kept in Roll items (`st.fo`).
- **Collage:** new edge finder: light blur, Sobel edges stop the background flood, background colours from the top/left/right edges, holes filled, specks removed, smooth contour. "Find edges" is now 0–100 (default 30) and usable over its whole range. New **Edge in / out** (−24…+24 px) and **Smooth edge**. New **✏️ Fix the edge by hand**: ＋ Paint in, − Erase, ◯ Draw around (your own edge), brush size, ↺ Clear fixes, on a preview where the kept part is bright and the cut line pink.
- **Stereoscopic 3D:** 📥 Import a 3D photo: side-by-side parallel (L | R), cross-eyed (R | L), over/under, or MPO (Auto). Plain borders trimmed, pair fitted to the 3D card, alignment from the source app kept (Auto-Align can redo it). Eyes now kept up to 1600 px (was 480). New 3D zoom + move sliders: both eyes cropped by the same window so depth stays right; the main zoom only looks closer at the card. Dither tip: **Stucki** (button sets it), avoid Bayer / halftone / lines for 3D.
- CI syntax check fixed (it glued two `<script>` blocks together and always failed); now checks every block of `index.html` and `multi/index.html`.
- Tests: new `t18` (30 checks, jsdom), added to `npm test`; new `tests/e2e_v160.py` (real headless Chrome + fake camera, screenshots). Full suite passes. Simulation / desktop Chrome only: not tried in Bluefy, not printed.

## Printer software ecosystem research — 2026-12-02
- Identified existing multi-printer apps (RawBT on Android; PrintHand on iOS/Android) and reusable libraries for browser ESC/POS, BLE ESC/POS/TSPL, and native Android ESC/POS.
- Recommendation: reuse standard command-language encoders; retain FOTITAS's own image pipeline and transport abstraction; write device-family adapters only for proprietary protocols. Documented the iOS Safari Web Bluetooth limitation and Bluefy/native/ESP32 implications.
- Added PM290C evidence and a focused library/app shortlist to docs/PRINTER-PROTOCOLS.md and docs/MARKET-AND-TEST-PRINTERS.md. No code or compatibility claims changed; no hardware tests performed.
## Research update — 2026-12-02
- Added a sourced deep dive on global mini Bluetooth thermal printer families, separating pocket photo/creative printers from narrow label makers.
- Added explicit active-installed-base ranges and confidence levels for Paperang, Phomemo M02/T02, PeriPage A6/A9, generic cat printers and adjacent NIIMBOT/Phomemo label families. These are planning estimates, not audited shipment counts.
- Recorded public evidence anchors and the limitations of brand-wide sales claims, reseller claims and marketplace listing counters in `docs/MARKET-AND-TEST-PRINTERS.md`.


## V1.5.2 BETA (main app) 2026-12-01
- **FOTITAS account = username + password** (replaces email sign-in, which hit Supabase's built-in email rate limit and needed copying links). Create account → username (3–20: letters, numbers, . _ -, shown on your posts) + password (8+) + optional private recovery email. Sign in with the same on any device; settings follow you. Errors in plain words: taken username, wrong username or password.
- **Forgot?** explains the reset: by hand for now (owner checks the recovery email). Automatic reset by email comes with custom SMTP.
- Behind the scenes: the account's Supabase email is `<username>@users.baobab-caboy.github.io` and is never mailed. Requires **Confirm email OFF** in Supabase (owner setting); if it is on, the app says so.
- New private table `recovery` (owner-only access). Tests: `t17` rewritten for accounts (36 checks). Simulation only.

## V1.5.1 BETA (main app) 2026-12-01
- **Sign-in works with the default Supabase email:** the code box also accepts the **link** from the email (press and hold the link → Copy Link → paste). Needed because Supabase only lets you edit email templates (to show a 6-digit code) after setting up your own SMTP. Tapping the link is still discouraged on iPhone (opens Safari, not Bluefy).
- Tests: `t17` +2 (link without token refused with a clear message; pasted magic link signs in via `token_hash`). Simulation only.

## V1.5.0 BETA (main app) 2026-12-01
- **Sign in with email (☁️, on the 👤 card):** type your email → a code arrives → type it. Your settings (look, sliders, theme, Mod Store, printer model) save to your account and load on any phone or computer you sign in on (newest wins). Stays signed in. The Roll stays on each device for now. Name-and-password profiles on one phone still work.
- **Community is live (server: Supabase):** Art, Gifts and Gatherings posts are shared with everyone. Like, report (3 reports hide a post until reviewed), **block** a person (new), delete your own post. Gifts upload the settings file so others can add it to their Roll. Reading needs no account; posting, liking, reporting and blocking need email sign-in. Limit 30 posts a day per person.
- **Delete my cloud account** (tap twice): removes the account, posts, likes, settings and uploaded images (App Store rule).
- Setup: `docs/supabase/schema.sql` (database + security rules; applied to the live project 2026-12-01, with table grants added after a live test found them missing) and `docs/supabase/SETUP.md` (owner steps). Library bundled in `vendor/` (no CDN).
- Tests: new `t17` (simulation with a fake Supabase server: sign-in, wrong code, settings up/down, post, like/unlike, report, block, delete post, signed-out limits, account deletion). The real server and Bluefy are not tested yet.
## Platform architecture decision (2026-12-01)
- Owner approved gradual migration, hybrid/local-first storage and a free core for life (no subscription at launch).
- Defined target stack: React + TypeScript + Vite, Capacitor, Supabase, Stripe web checkout, RevenueCat mobile entitlements, Resend and GitHub Actions.
- Added the canonical technical architecture and M1 platform-foundation acceptance criteria. Documentation only; no app code or runtime behaviour changed.
- See `docs/TECHNICAL-ARCHITECTURE.md`.

## V1.4.1 BETA (main app) 2026-12-01
- **Memory limit (stability):** new 3-way switch in ⚙️ Advanced & Debug (panel renamed from "Advanced Console & Debug Log"). **Safe 200 MB** (highest stability) · **Balanced 400 MB** (default) · **Off** (no cap, red warning: the app can slow down, reload or crash). Saved on the device.
- Counts everything kept in memory: a fixed 40 MB for the app, the photo on screen, every Roll item, Mural frames, 3D / double-exposure photos, Collage original, all canvases and previews (pixels × 4 bytes, an estimate). Live meter with %.
- When full: a big new photo is shrunk to fit (logged), or refused if it would end up under 800 px; Mural frames are shrunk or refused; double-exposure photos, Roll import, saved-Roll restore and Community gifts stop with a clear message. Nothing already loaded is ever deleted.
- Main app only (`multi/` unchanged). Tests: new `t16` (simulation). Not tried in Bluefy yet.

## V1.4.0 BETA (main app) 2026-12-01
- **Name stays FOTITAS:** logo back to 7 cut-out letters (F ☮ T I T A S).
- **Help:** a faded `?` beside every module name opens a card (what it does, a small example drawing, ideas). The `?` in the top bar turns help on / off (saved).
- **Community (👥, new full page):** Art, Gifts, Gatherings, Ideas. Share the current print with its mode + settings; Gifts can be imported into your Roll (only if the poster allowed it); Gatherings take any photo. Like (sorts "Most liked") and Report (hidden for you; 3 reports hide it). **Preview only: posts stay on this phone** until a community server is chosen. Ideas: 5 event ideas (party photomaton, kids gathering, portrait gifts, mandala together, collage day), each with a printable 1-pager.
- **New mod: ✂️ Collage:** finds the subject (background = colours touching the top/left/right edges; no AI model), thick black or white outline, white paper or keep the photo around it, and expressions (hearts, peace, stars, sparkles, music, bolts). Best on plain backgrounds.
- **New feature: 🤳 Selfomaton:** self-service booth. Needs a signed-in profile; tap Ready → full-screen camera + one big PRINT ME button. Modes: selfie, booth ×3 / ×4, scanline, cut-out sticker. Countdown, gap between strip photos, wait between prints, scan time, event name (shown + printed as caption), show result 4 s, keeps the screen awake where supported. Exit = 🔒 + host password.
- Mod Store lists Collage and Selfomaton.
- Tests: `t14` tab order updated; new `tests/e2e_v140.py` (real Chrome + fake camera: help, collage, community share/like/gift import/report/1-pager, Selfomaton selfie + booth ×3, wrong / right exit password). Not tried in Bluefy or on a printer.

## V1.3.7 BETA (main app) 2026-12-01
- **Profiles:** sign in with a name + password (👤 in the top bar; card shown on first visit, "Continue without signing in" always available). Settings (sliders, look, theme, Mod Store, printer model) and the whole Roll save automatically to **this device** (IndexedDB) and come back after reload; "Keep me signed in" skips the password next time. Password checked with salted PBKDF2-SHA-256; data is not encrypted and nothing is uploaded. Sign out, save now, delete profile (tap twice).
- **Logo:** now **FOTITA**, zine cut-out letters (typewriter type, black/white paper blocks, slight tilts) with the peace-sign O. Page title starts with FOTITA.
- **Marketing:** competitor ad reference stored in `marketing/inspiration/` + `docs/MARKETING.md`.
- Tests: `tests/e2e_profile.py` (real Chrome: create, auto-save, reload restore, sign out, wrong password, sign in). Needs Chrome + Playwright; not part of `npm test`.

## V1.3.6 BETA (main app) 2026-12-01
- **New themes:** Papyrus (parchment fibres, Papyrus font), Kawaii (pastel bubbles, dots), Fiesta (papel picado bunting, hot colours), Pink Paradise (sunset gradient, Didot italics), Tech Bro (black, quiet, violet glow), 1980 Computer (black screen, red phosphor, scanlines).
- **Game Boy theme redone as the original DMG:** grey case, ridges along the top bar, diagonal speaker slots on each card, rounded bottom-right corner, magenta A/B buttons, green LCD inputs.
- **Collage Duotone** moved away from the default: riso orange + teal.
- **Live button** calmer: deep teal with a soft blinking red dot (Print stays red).
- **Bluetooth button** in Bluetooth blue (#0082FC).
- 17 themes in Styling (grid now 4 across). Tests: `t15` cycles every new theme. Simulation only.

## V1.3.5 BETA (main app) 2026-12-01
- **3 more Zine Collage palettes:** Collage Yellow (classic xerox yellow), Collage Duotone (riso pink + blue), Cyanotype (Prussian blue, white ink). All four share one set of rules driven by CSS variables (`html[data-theme^="collage"]`).
- **Calmer edges:** buttons no longer use the zigzag cut (owner: too busy). They now look hand-cut: one even outline, slightly uneven corners, tiny tilts. Card edges softened too.
- **Bluetooth button moved to the LEFT of Print.** Print gets more room and margins so its tilt and shadow never overlap neighbours; the left star is dropped, Roll / Export text shrinks to fit.
- Tests: `t15` checks the four palettes and the button order. Simulation only.

## V1.3.4 BETA (main app) 2026-12-01
- **Temperature chip rebuilt:** shows a head temperature in °C, colour coded blue (cool, < 35) · green (fine) · orange (warm, ≥ 50) · red (hot, ≥ 60). On MXW01 it uses the printer's own status reading (byte 10, polled every 30 s while idle; public notes say °C, unverified). With no reading (M02X and others) it shows an estimate marked `≈` from our heat model (22 °C idle → ~65 °C at 100 % budget, a guess). Thresholds are guesses.
- **New logo:** minimal line wordmark, peace sign as the O, "print · share · together". Inline SVG replaces the 97 KB GIF.
- **Poster Strip:** tap a strip on the preview to choose it; strip numbers sit next to the "Poster Strip" title; **HD** (each strip dithered sharp, as before) or **SD** (whole image dithered once, then enlarged and cut: big visible pixels). **Gap fix:** the gap now skips the 4 mm of image under each joint instead of printing white bands.
- **Bluetooth button** moved next to Print (always on screen).
- **Print button** redesigned: tomato-red paper cut-out, taped on, tilted, with a heavy offset shadow.
- **Mod Store (BETA):** new card at the bottom: install / remove modules (hide only, nothing deleted), "Install all", "Minimal kit". Saved on the device.
- **Zine Collage theme:** paper background, torn card edges, jagged buttons, typewriter / marker fonts, label-maker tabs, tape pieces.
- **Version history:** every release now kept at `versions/` (open `…/FOTITAS-APP/versions/`). V1.3.1–V1.3.4 added.
- Tests: `t15.js` (21 checks); `t4`, `t14` updated for the moved Bluetooth button, SVG logo and °C chip. Simulation only.
## Asset-library research 2026-11-30
- Added `docs/ASSET-LIBRARY.md` with commercial-use illustration sources, license cautions, thermal-print selection rules and the 100-SVG CC0 starter pack delivered separately in chat. The starter pack is original generated artwork; third-party source collections are documented but not redistributed in that ZIP.
## Platform strategy 2026-11-30
- Added `docs/PLATFORM-STRATEGY.md`: platform thesis (Studio, Library, Creator ecosystem, B2B/distribution), pricing hypotheses, three-year conservative/base/upside revenue model, acquisition plan, team sequence, metrics and stage-gated 36-month roadmap.
- Strategy reflects the owner's selected ambition (creative platform) and preferred role (creative founder with team/AI-assisted execution).
- Updated `docs/ROADMAP.md` to prioritise hardware proof and demand validation before marketplace, membership or broad native expansion.
- Recorded the strategic direction in `docs/DECISIONS.md`. No application code changed; no hardware or product tests run.


## V1.3.3 BETA (main app) 2026-11-30
- **Bluetooth auto-select fix:** service/characteristic UUIDs are now normalised (iOS can report `AE30` short and upper-case, which made detection miss the MXW01). Detection also uses the legacy MXW01/M02X lookups and the device name as fallbacks, pre-selects the model from the name as soon as you pick, and logs a `Detect:` line with the evidence. Likely cause, unverified until a Bluefy log.
- **Heat chip review:** shows only our estimate (`≈NN%`). The MXW01 status byte that was shown as °C (unverified meaning, stale, never updated on M02X) moved to the tooltip. Endless live print no longer counts heat twice on MXW01/GB0x/M110/Niimbot/ESC/POS; Optical and Endless now count it on M02X.
- **Tabs:** Photomaton moved inside Capture & Source (bottom), Poster Strip inside Look & Frame (bottom). Order: Look & Frame, Mural, Double Exposure, Zine Maker, Endless, Stereoscopic 3D, Parallax, Beta Lab. Renames: Fresco → **Mural**, Endless Weird → **Endless**, Parallax & Stereo Cam → **Parallax**.
- **Off look:** brightness, contrast, gamma, invert, frame and caption now apply (in colour). Strips still ignored.
- **Mural HD / SD:** SD (default) keeps frames ≤ 1280 px and a 20 MP budget; HD keeps ≤ 4096 px / 48 MP. Switching to SD shrinks existing frames. Multi-photo loads free each decoded photo right away and stitch once at the end.
- **Zine Maker:** opens on Optical. New **🐱 Stickers** sub-tab: 15 original drawings (cat eyes + mouth, cat face, heart, star, sparkle, sun, moon, cloud, flower, smiley, paw, bolt, music, crown, speech) + Mix; 12 frames; templates (sticker, sticker sheet, to-do, lined note, dot grid, month calendar, ticket, name tag); "put the sticker on my photo" with X/Y.
- Test `tests/t14.js` (54 checks). Simulation only.

## Repo instructions 2026-11-30
- `AGENTS.md`: new "Push access: check it FIRST" steps (attach with push rights, dry-run push, retry once, say NOT pushed plainly, never mirror docs ahead of the repo). Linked from `CONTRIBUTING.md`.

## V1.3.2 BETA (main app) 2026-11-30
- **More printers in the main app:** the top-bar list now has GB0x cat, Phomemo M110, Niimbot and generic BLE ESC/POS (marked `?`), ported from the MULTI 0.2 registry. M02X and MXW01 keep their own code, unchanged.
- **Picker shows printers only:** Connect lists only devices whose name or advertised service matches a supported printer (50 name prefixes + services `AE30`, `AF30`, `18F0`, Niimbot). The **ALL** chip still lists every device. Bluefy is no longer forced to the unfiltered list.
- **Auto-detect after connect:** the model is picked from the services and the name (e.g. `AE30` + `AE03` → MXW01, `AE30` without `AE03` → GB0x). Changing the model by hand no longer disconnects.
- **Transport layer** `BT` (`request`, `known`, `connect`, `write`, `notify`, `disconnect`): the new code and the old `wr()` go through it.
- **Dry run** checkbox (`bleDry`) for the four new drivers; 70% intensity cap on them; same heat estimator as the M02X path.
- Test `tests/t13.js` (fake BLE: filters, ALL, detection for 8 devices, prints through each driver, flow control, dry run, override). Simulation only. **All four new drivers are unverified on hardware.**

## Market and income research 2026-11-29
- Reworked `docs/MARKET-AND-TEST-PRINTERS.md` to distinguish published market context, third-party marketplace estimates and planning assumptions; removed the previous overconfident annual shipment/installed-base claims.
- Added `docs/INCOME-ROADMAP.md` with product niche, audience, platform pricing hypotheses, three-year low/base/high revenue scenarios, platform constraints, validation metrics and staged route to first revenue.
- Key conclusion: validate the creative pocket-printer niche and first 50 paid web users before investing in native store ports; all market and revenue projections remain hypotheses pending user research.

## Repo instructions 2026-11-29
- Added root `AGENTS.md` as the shared, persistent operating instructions for ChatGPT, Claude, Codex, and human contributors. It defines FOTITAS product principles, mandatory repo-first session workflow, architecture and printer-safety constraints, test evidence rules, documentation upkeep, and delivery expectations.
- Rewrote `CONTRIBUTING.md` as the concise standing workflow and linked both instruction files from `README.md`.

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

## Research update — 2026-12-02
- Identified the PM290C as a separate BLE pocket sticker-printer candidate from OEM Zhongshan Polono Electronic Technology. Recorded FCC radio evidence, Labelnize app family, 54 mm media, unknown GATT/protocol, and a distinction from the BLE + Classic PM290 sibling. No compatibility or sales-volume claim added; hardware remains untested.


## V1.7.0 BETA — feature branch (2026-12-03)

- Moved theme selection from Advanced & Debug into the Profile overlay; preserved existing theme names and persistence.
- Added a Profile compact-mode preference: two module cards across, expanded active module, muted inactive modules.
- Renamed the existing Optical / Stickers / Note / QR tab to **Zine Studio** and added a separate eight-page mini-zine editor.
- Added a demo zine, per-page text and picture editing, draggable text, ten typeface styles with system fallbacks, zoom, auto-align and independent text / image rotation.
- Added individual page PNG export, 3508×2480 A4-landscape folding-sheet PNG, browser print-to-PDF, one-page thermal fold guide and a page-at-a-time route into the existing printer stage.
- Added an in-app page-flip reader and Community zine gifts with faux book edges, swipe navigation and single / double-page reading.
- Added `tests/t19.js` static regression checks and included it in `npm test`.
- **Verification:** GitHub Actions inline-script syntax check passed for the feature branch. The jsdom regression suite, Bluefy/iPhone behaviour, real printer output, fold imposition and PDF print output still require testing. Not merged or deployed.


## V1.7.1 BETA follow-up — 2026-12-05
- Compact two-column module navigation is now enabled by default; users can still turn it off in Profile. Expanded modules use the full row.
- Zine Maker now uses the same shared contextual `?` help as other modules, including the Profile preference that hides all module help.
- Replaced decorative SVG wordmark letter fonts with a consistent Arial/Helvetica system stack to avoid platform-dependent font substitutions on iPhone/Bluefy.
- Added regression assertions for the shared help system, compact default and mobile-safe SVG font stack. Phone rendering still needs owner verification.
