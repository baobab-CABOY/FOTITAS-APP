## Task 1.9 docs diet, part 1 (2026-12-17, Claude)
- 🚪 New `START.md` (2.9 KB): what to read for which task, six hard rules, commands. `AGENTS.md` slimmed from 12.8 KB to 4.6 KB; `main` is now pull-request only (agents never push to it).
- 🤖 Agent files: builder and chores work on branches and touch only the files their task lists; reviewer triggers by folder and stops any merge where a printer transcript changed without a print record. `multi/` mentions removed.
- 🔎 `.ignore`: searches skip `versions/`, `vendor/`, `docs/archive/`, `docs/i18n/`, `assets/`, `fonts/`.
- Not done yet (part 2): archive old docs, cut STATUS to "now", replace `versions/` (25 MB) by git tags.

## Architecture plan approved (2026-12-17, Claude)
- 📐 `docs/ARCHITECTURE-REVIEW.md` merged (PR #10, Fable review): contracts for transport, heat guard, drivers, picture recipe, mods, Roll and backup; two template modules (M02X driver, Funny Mirror mod); a task backlog for P1 safety net + release rail and P2 print engine. Owner approved D1–D5.
- ✅ Opus checked every citation (§12): 4 corrections (account tier already guarded; stable and beta need separate web origins; translations move needs one-line change; Community mods update needs a server guard).
- DECISIONS, ROADMAP, AGENTS updated; `UPGRADE-PLAN.md` marked superseded.

## Upgrade plan + multi/ removed (2026-12-17, Claude)
- 🗺 `docs/UPGRADE-PLAN.md`: restructure plan (proposal) to split `index.html` (1.85 MB) into small files by job, add a CI safety net with print-byte snapshots, database migrations + staging, safe-HTML pass, docs diet. New mods paused meanwhile (owner).
- ✂️ `multi/` fork removed (owner decision): it was a V1.3.1 copy, never printed on real printers. Its multi-only tests `t11`/`t12` removed with it; `docs/MULTI.md` → `docs/archive/MULTI.md`. Multi-print stays a roadmap idea. The old `/multi/` link no longer opens.
- 🔧 CI syntax check was red on every push since the translations moved into a JSON `<script>` block (node read JSON as JS). It now skips JSON blocks. Nobody noticed because nothing blocks on CI yet: Phase 1 of the plan fixes that.
- 🗺 `docs/CODE-MAP.md` + `scripts/code-map.py`: an 11 KB map of `index.html` (blocks, sizes, ~800 function names) so planners and reviewers don't need to open the 1.8 MB file.
- 🤖 `.claude/agents/`: builder (Sonnet), reviewer (Opus, read-only), chores (Haiku). AGENTS.md updated (real file size, agents, one app).

## V1.9.1 BETA — legal decisions (2026-12-17, Claude)
- 🔞 Create account: step 3 has an "I am 14 or older" box; no account without it ("You can still use the whole app on this device without one"). FR + ES. Owner decision.
- 🗑 Kept Community posts of a deleted account will show "deleted account": `docs/supabase/v191_deleted_author.sql` (server, **not applied yet**). Terms v2.1 §19 and privacy p1 §9 say so.
- Monthly legal review scheduled (`docs/LEGAL.md`).

## Legal pack drafts (2026-12-17, Claude)
- 📜 Terms of use **v2.1** draft (`terms.html`): licence + limits, feedback licence (ideas, votes, printer reports), mods/printer profiles count as posts, posts stay after account deletion (matches the server), 30-day change notice (Québec), no forced arbitration, DMCA agent placeholder, US server disclosed. Still not in force; the app keeps agreement v1.
- 🔒 New privacy policy **p1** draft (`privacy.html`): Law 25 / PIPEDA / GDPR, what stays on the device, what an account stores, what is public, no ads/trackers, US storage, rights, children 14+.
- `docs/LEGAL.md`: review of the General-Legal templates and of terms v2, blockers (company, PIA, French, privacy officer), lawyer questions. ROADMAP + LAUNCH-CHECKLIST updated.

## V1.9.0 BETA — owner list of 2026-12-15 (2026-12-15, Claude)
**Top bar**
- 🔵 **Bluetooth button does it all:** tap = connect; tap when connected = disconnect ("Disconnected :)"); tap while printing = emergency stop. The ⏹ Stop at the top is gone (its job moved to this button; Stop in Search stays).
- 🌍 Community icon is the colourful Zine one in every theme. 👤 is now an outline head in the same style. No "?" after printer names.
- 🔍 Search opens a mod with its title at the top.

**Profile**
- No "Save now": it always saves (every change). Help and Daily challenge are the same ON/OFF switch, and both are remembered (on the phone and in the account).
- 👣 Guided tour at the top; "show the tour at the next start" removed; "Your PUBLIC profile".
- Sign-in check: a remembered account counts as signed in only when the cloud answers. If not: ⚠ warning, Roll limited to 10.

**Mods**
- In order MAKE · TRANSFORM · SHAPE · EXPERIENCES · ROOT, with a divider between families; BETA mods sit with their family (orange).
- 🧩 Mod Store full screen with its own search; adding / removing is saved to the account (it came back after a restart); custom kit = tap the mods, the app shows them at once; minimal kit = 2 MAKE + 2 TRANSFORM + 2 EXPERIENCES + ROOT.
- 🧭 First print mod removed (its code too; the test card stays for Printer doctor).
- Frame OFF (and Paper OFF) keep your settings; reopening Frame brings them back.
- 🏷 Sticker starts on Label; opened and closed without touching = no sticker (the photo stays).
- 👾 Pixel Art keeps the photo's crop (B&W / colour no longer reset it, reopening uses your new crop); Undo / Redo / Crop stay on the stage.
- 📚 Short story: "＋ This picture, as you see it" (crop, look, mods); a story saved in the Roll comes back with every picture.
- 📲 iPhone stickers: copy a sticker on the iPhone, tap 📲 (or paste) → 📁 Mine.

**📏 Paper & labels**
- 95 formats in 11 families (rolls, narrow tapes, labels, squares, round & oval, fun shapes, cable flags, jewelry tags, clear black-mark, 4-inch shipping, wristbands): docs/PAPER-CATALOG.md.
- Shapes on the canvas and in the print: circle / oval, flower, heart, cloud, star; cable flags and jewelry tags print two zones (the second turned 180°) around a blank spine.
- 100 % = the whole picture fits the label; zoom in to fill, zoom out to 25 % (white around); drag the picture; Whole / Fill / ± / Centre buttons.
- The safe margin extends the label edge (a frame grows outward instead of being cut); you see it: pink margin, red label line, dashed safe line on shapes.
- The frame follows the label shape. Downscaled frames are re-dithered (no more "extreme" dots with a frame on a label).
- Paper OFF = roll, no question. Connecting a label printer offers its classic sizes + Roll + Custom… (→ Paper & labels). B1 and M110 use the same canvas code.

**🎨 Look**
- 34 new shaders in 3 families: classic dithers (Jarvis, Burkes, Sierra ×3, Shiau-Fan, serpentine, Riemersma Hilbert, Bayer 2×2 / 4×4, blue noise, random, newsprint), screens & engraving (dot matrix, diamonds, squares, plus, triangles, line screen, cross-hatching, stipple, woodcut, op-art waves, circles, spiral, contours) and weird (ink edges, relief, film grain, mezzotint, VHS glitch, pixel sort, Truchet maze, fingerprint rings). 43 in all.
- 8 new looks: Newsprint, Woodcut, Engraving, Stipple, Vortex, Glitch, Topo, Ink.
- ＋ Save this look: your own looks (name, ✕ to delete), kept in the account too.

**📷 Live & 🎬 Video**
- While Live is on, LIVE is also the shutter (📸), ■ stops the camera. The photo is the part of the camera the live view shows, with the same look extras (it was taller and looked different).
- The "15 s video" button under the picture is gone (🎬 Video mod). Video player: smaller, no black box; ↗ Share + 📷 Camera roll; fresh start closes it; videos have their own Roll tag.

**🎞 Roll = ☁ Cloud**
- One Roll: last few pictures, ⤢ All opens it full screen with your cloud and the filters. Signed in: auto-saved to the cloud (no switch), space meter (Free 10 MB, videos counted apart), sizes per picture in the full view; full = no new picture, with a way out. Not signed in: 10 pictures, on this phone only, with a warning. The two old lines are gone (the warning stays in "Just try it").
- ☁ My cloud: tiny = squares, tap = big view with its buttons, ✕ / outside closes; ★ My gallery: your shared pictures, ★ in / out of your public gallery.
- Free cloud stays at **10 MB** (owner, 2026-12-15). `docs/supabase/v190_cloud_30mb.sql` is kept for later, not applied.

**🖨 Printers**
- Family matching: PeriPage (A9, A40, any PeriPage / PPG), Phomemo M221 + Q-names, Paperang, Niimbot family names; a fix to a driver applies to every model on it.
- New TSPL driver (Rongta D1 / RP4xx / Rekdom…): SIZE / GAP or BLINE / DENSITY / BITMAP / PRINT, label cut at true size. Unverified.
- 🩺 Printer doctor + AI (in 🔌 Connect your own printer): Copy for the AI (GATT tree, name matches, drivers, report, log) → paste the AI's json → Apply (driver, variant, TSPL bit polarity or a custom profile, size-limited) → Test print.

**👣 Guided tour** — locks the page and shows each part itself, uses a demo picture (two simple 3D faces), new flow: connect · LIVE · library (its own icon) · the canvas · print · looks · Funny Mirror ON · the ON switch · families · Mod Store · Roll · Community · Profile.

**Tests (software only, no printer):** jsdom suite, `e2e_mods.py` 23/23, headless Chrome probes (labels round / cable flag, 43 shaders contact sheet, tour 13 steps, guest Roll cap, TSPL byte stream dry capture). FR + ES for every new string (t23).

## V1.8.5 BETA — Free Cloud SD + Supabase review (2026-12-15, Claude)
- ☁ **Free Cloud SD:**
  - The cloud keeps a small copy (longest side 1024 px, WebP, or JPEG on Safari) of the source picture, plus a small settings file, so "→ Roll" brings the picture back with its look and settings, ready to re-edit.
  - The Roll on your phone keeps the HD picture.
  - 10 MB per person (was 50 MB). A test 3000×2000 photo goes from about 0.9 MB (old PNG) to 121 KB.
  - HD cloud and more space are planned for a paid account.
  - Fix (owner test): the cloud now SHOWS the printed look (`.png` of the dots), next to the re-editable source (`.src.webp|jpg`) and its settings.
  - **Auto-save:** every new Roll picture goes to the cloud in the background, then older ones, newest first, until the 10 MB are full. Switch in 👤 Profile, on by default.
- Supabase (live project, through the connector):
  - v181 published printer profiles, now in their own table `printer_catalog` (the name clashed with the lab table).
  - v182 Community mods (vote-rule bug fixed).
  - v183 passwords removed from 1 saved setting.
  - v184 posts kept after self-deletion.
  - 18 indexes.
  - v185 Free Cloud SD.

## V1.8.4 BETA — owner list of 2026-12-14 (2026-12-14, Claude)
**Owner test of V1.8.3:** the M110 now prints stickers at the right size.

**Fixes:**
- ↺ **Reset is a real fresh start.** It clears the picture and every mod. Before, it switched Funny Mirror and Optical back on, because it re-fires every slider. Start-up and sign-in also leave every mod off.
- 💾 **Your work is saved** on the phone every 5 seconds. At the next start (after closing the app or a crash): "↩ Continue where you left off?" → Continue / Fresh start.
- **Minimal and compact view:** opening a mod no longer moves the others. The open tile joins its settings like a folder tab (a V1.8.3 rule had broken this).
- **Mods can always come back on:**
  - Pixel Art now turns on at every opening.
  - Mask & Fawn works again after OFF.
  - New check: every mod is tested open → OFF → reopen → slider → Reset (23/23).
- 🔤 Ticking a font no longer scrolls the page to the bottom (Chrome).
- ☁ My cloud: ← Back works. It had the same ID as the sign-in card's Back.
- 👤 A tap outside the profile closes it.
- 🏛 Museum vertical: the screen turns once. Before, each picture spun from horizontal to vertical during its fade.
- 💡 Ideas: cards grow with their text (no more cut words).

**Changes:**
- First run: "Small photos, big impressions." The First print card is no longer on top at start (it stays in the mods).
- 👣 **Guided tour:**
  - Starts after your first SNAP.
  - Bubbles sit next to each part, and it opens Look, Frame, a mod and the Mod Store to show how they work, then closes them.
  - Progress bar.
  - In 👤 Profile: "Guided tour of the app" and "Show the guided tour at the next start".
  - "Show me around" in First print now starts the same tour (the old one failed in Chrome).
- 🧩 **Mod Store:**
  - Install all · Minimal kit · your kits are on top.
  - Custom kits save at every tap, start from what you have, and ask before hiding the other mods.
  - New category pills: MAKE · TRANSFORM · SHAPE · EXPERIENCES · ROOT · BETA LAB · DIY. Every mod has its pipeline category.
- 💡🎯 **Ideas & challenges** share one Community tab, and all 120 challenges are in French and Spanish.
- ✂️ **Decoupage** finds people with the Mask & Fawn AI. For objects and animals, pick "Subject (background colours)".
- 🏷 B1 (Niimbot): the cool-down starts after twice as much printing (owner request; unverified on long jobs).
- 🗑 Deleting your own account keeps your Community posts and their pictures (owner decision). The server needs `docs/supabase/v184_keep_posts.sql`.

**New:**
- 🔤 **Impact Label** and **Impact Label reversed** (the real fonts, owner file; licence in `fonts/`). The Impact Label tape uses the real font. A font you add is switched on and used at once, and your fonts are listed first.
- 📚 **Short story** mod:
  - One picture with one or two lines of text, as many as you like.
  - Print as one strip, or one picture at a time with a wait you choose.
  - Picture shape, text above or below, font, size, gap, frame, numbers.
- 🎬 **Video**, redone:
  - Opening it starts LIVE, and the big button becomes a red ⏺ REC with a 15-second countdown on the stage.
  - Clips are kept in 🎞 My videos and in the Roll (▶ Play), and play on the stage.
  - ⬇ Download or ↗ Share / camera roll.
- ☁ **My cloud:** Tiny / Small / Infinite / Large views (like Art), 🌍 share to Community, ★ put in your public gallery.
- 🎨 **My skin** mod:
  - Start from a theme, then change the colours, add your own background picture and a texture (or your own), and pick corners, shadows, outlines, the app font, the tile style and the icon size.
  - Save up to 6 skins, export / import them.
- 📄 `docs/MODS.md`: the rules every mod follows ("consistent mods") and how they are checked.

## V1.8.3 BETA — owner list of 2026-12-13 (2026-12-13, Claude)
**Printers / paper (software only; nothing printed with this build yet):**
- 🏷 Labels are now dithered at the label's own size, straight from the photo. Before, the finished dots were stretched to the label, which made moiré, odd contrast and darker prints. The preview shows exactly this.
- A label size now always sends **gap** media (or black marks). The owner's 50×30 test was sent as "continuous" and drifted.
- "Lighter for this printer" is now a tone curve before the dots, shown in the preview. Default is 0 % for every printer and old values are reset; at 60 % the ink drops by about 40 % in a test image.
- Safe margin up to 5 mm; left/right and up/down move up to 10 mm. Settings that do nothing on a roll are hidden.
- New alignment test: 5 frames 1 mm apart, so you can read how many mm each side loses.
- Turning Paper & labels off asks first, then goes back to the continuous roll with default settings. Before, it did nothing.
- M110: long prints are sent in blocks of ≤ 1200 rows. In the owner's log, 1200 rows printed but a 1360-row block was refused (1a 0b b8) and the printer dropped. Several blocks in one job are still **unverified**.
**Fixes:**
- No more arrow sticker on start-up. The sticker library loads its drawings in the background and was putting a sticker on the stage; it now only does that while Sticker is open.
- Signing in no longer brings back mod settings (sticker, Funny Mirror, filters). The account keeps only Look, printer and Advanced settings; old saved settings are filtered too.
- The Mod Store can hide mods again. A hidden card stayed visible because of its `display: contents` layout.
- The Video card opens. It had the same ID as the Photomaton card. It is renamed **🎬 Video**.
- People bingo keeps your own prompts. They were shuffled into 50 built-in ones and mostly lost.
**New:**
- 👋 Sign-in, step by step:
  - Language first (guessed from the device).
  - Then 🔑 Sign in, ✨ Create my account (3 steps: username, password, optional recovery email) or 👀 Just try it (pictures are not kept).
  - The "this phone only" profile is gone.
- 👤 Profile has no more long account texts. 🗑 Delete my account asks for your password and the word DELETE (accounts have no real email to send a code to).
- 📸 The first opening has the language buttons and a big SNAP button (same look as Print) that opens the photobooth without options.
- 👣 Guided tour (? page → "Take the guided tour", or Search): 17 steps with a spotlight and a bubble.
- 🦌 **Mask & Fawn**:
  - Finger blur, dodge, burn and pixels, applied everywhere, on the subject only or on the background only.
  - The subject is found by AI (MediaPipe Selfie Segmentation, people only, ≈ 6 MB, first use) or painted. Edge softness, grow/shrink and swap.
  - Backgrounds: white, black, blurred, pixels, dots, or another picture (from the Roll or a photo) behind the subject or inside it.
- 🧩 **DIY mods** (was My mods):
  - ON/OFF button and ON switch.
  - 📖 the AI guide downloads as a .md file from the app (rewritten for AI agents: what to ask, rules, steps, checks, example).
  - A ? help with the 6 steps.
- Optical: zooming makes a long strip wider until it fills the stage, then looks closer. View only, the print is unchanged.
- Look and feel:
  - The ? sits inside each open mod (top left).
  - An open mod keeps its colour with no line under its button.
  - Minimal view: centred icons, and an active mod shows its ON switch in place of the icon.
- 🌍 The Community button is as tall as 👤 and twice as wide, with a new icon.
- Sticker → Label style "Impact Label tape (look-alike)". The real Impact Label font could not be downloaded here.
- French and Spanish for the new strings.
**Merged:** main's V1.7.7 TiMini catalogue + `tiny` driver (other session). A TiMini per-model recipe beats the generic GB0x guess; its test runs as t24.

## V1.8.2 BETA — owner list of 2026-12-12 (2026-12-12, Claude)
**Printers / paper (software only, nothing printed yet):**
- 📏 Paper & labels rebuilt: paper size (roll, 30×20 … 50×80, custom), how the printer finds labels (gaps / black marks / continuous), portrait / landscape (turns the label, not the picture), **safe margin (overshoot, default 1 mm)** like bleed in book printing, **"Lighter for this printer"** (M110 35 %, DQ 30 %, Niimbot 20 %), ←→ ↑↓ nudge and a printed alignment test. The QR / text options are gone. While ON it sets the canvas and the printer media command.
- M110 was still very dark and Advanced → Intensity did nothing: the printer density value was clamped to its minimum, so lowering it never changed the bytes. A software lightener now thins the dots before sending (log line "Lighter for this printer / paper: N %"). **Unverified on paper.**
- Label mode: the side sliders choose which part of the picture shows; new ▯/▭ button next to rotate turns the label.

**Mods and screens:**
- 🔍 Search at the top (also Ctrl/⌘ K): mods, settings, ideas, themes and actions.
- 🧩 **Build your own mod**: `.fotitas` mod files (JSON steps from a fixed menu, up to 8 sliders/switches/choices; data only, cannot run code, go online or touch the printer). 🧩 My mods card, Mod Store → My mods (import), Community → 🧩 Mods (most downloaded / most voted / newest, get, vote, share). Guide for people and AI agents: `docs/MOD-FORMAT.md`; example `docs/mods/zine-xerox.fotitas`; server SQL `docs/supabase/v182_community_mods.sql` (not run yet).
- 🌀 **Photobooth & video**: slit-scan photobooth (time falls / rises / slides / mirror / melt) and ⏺ 15-second videos of LIVE with the live look and mods (mp4 where the browser can, otherwise webm; shared or saved).
- 👋 First opening: animated welcome (dots, time-bending, a print coming out) with "Try the crazy photobooth". Search → "Welcome tour" shows it again.
- Light movement: mods open with a soft drop, pop-ins for panels (off when the phone asks for reduced motion).
- Fonts: real typewriter fonts (Special Elite worn, Courier Prime, Cutive Mono), zine fonts (marker, scrawl, comic, glitch, graffiti, handwriting), Dymo = embossed tape look; boring / look-alike fonts start off; the test page uses your own words.
- Stereo 3D: 👓 View for glasses (the card horizontal, as in the viewer; the print is unchanged), ⛶ full screen, Auto-Align is brightness-proof and finer (1 px, ¼°), 🔧 fine-tune up/down, tilt, depth.
- Museum: ✨ Basic / 🛠 Advanced; quartz and LCD clocks with or without backing; LCD colour (red, green, blue, amber, white).
- Doodle: changing the page size keeps the picture and drawing; grid snap follows the grid, with grid size and shift; stabilizer (streamline); undo/redo moved to the main buttons; the drawing is kept when you leave (no "keep" button).
- Optical: zoom looks closer instead of cropping. Banner: closing it no longer leaves the banner picture. Ideas "Take me there" lands on the mod title.
- 👤 Profile: shorter texts, a ⚙️ Settings section, delete buttons folded under "Account"; Mods layout: roomy / compact / **minimal (4 per line, icons only)**.
- Community button: bigger, colourful; BETA tiles light orange; BETA cards open again (they were wired at start-up only).
- Admin → 📈 Stats: counts from existing Community tables (accounts, posts, likes, suggestions, printer reports, mods, challenges) and posts per day. No new tracking.
- French and Spanish lines for every new string.

## V1.8.1 BETA — owner feedback on V1.8.0, new mods, languages (2026-12-11, Claude)
**Fixes (owner reports):**
- Ideas "Take me there" did nothing in Chrome: mod cards are `display: contents` (no box), so the scroll target is now the card's title button; it also unhides parents and flashes the button.
- 🙋 YOU vanished after a while: re-rendering cleared the panel and destroyed the profile box, which broke the account screen until restart. Fixed.
- Sticker Sheet off left an empty stage: turning any mod off now goes back to the picture shown before the mod (or keeps the current one).
- Doodle: the side slider only magnifies the view while drawing (it used to crop and re-render); Doodle shows its ON switch after "Done", and off goes back to the photo before.
- Challenges: the switch is only the reminder (also in 👤 Profile); each challenge has "▶ Open <mod>" and "🎞 My roll".
- M110 1 mm white edges on 50 mm labels: physical (48 mm head). Use the ←→ nudge to put the white on one side.

**Mods:**
- Optical: a fresh random pattern each time you open it, 🎲 Surprise me, preview = export = print (same rows, same dither; first 60 cm on the stage, 🔍 whole strip viewer), new "Seamless repeat, every tile different", fade between tiles (default 0).
- Museum: bedside quartz (red 7-segment) and LCD clocks, papery paper, 9 backgrounds + your own image, subtle slide (the leaving picture fades), small preview at the top, Hide chips (colour / black & white measured on the picture, framed, zines, pixel art, murals, doodles, receipts, very long), Show only chips with a big ✱ ALL and colours.
- YOU: ✎ open any picture in the app, ☁ save roll pictures to the cloud, 🗑 delete (with confirm), ☆/★ gallery icon everywhere.
- Ideas: 50 new ideas (64 in all) in 8 categories with the mod each one opens, filters by category and by mod.
- Look: 4 new sliders (sharpen, open shadows, save highlights, vignette). Frame: text on the left, right or both sides; no teddy icons. Funny Mirror: tunnels without the white line (toggle), fade between layers, layers count, zoom in, spin, Kaleido 3/5/16/24, Swirl, Fisheye, Ripple, Slices, Melt. Sticker Sheet: spacing works for every layout, the stage shows the real A4 page.

**New:**
- 🔌 Connect your own printer (8 guided steps, tiny safe test prints, ruler, listen, raw bytes behind a confirm, report to the admins; a driver that prints is saved for that user; Admin → 🖨 Printers can publish it for everyone). SQL `docs/supabase/v181_printer_profiles.sql` (not run yet). Roadmap for an AI helper: `docs/AI-PRINTER-HELPER.md`.
- 10 BETA mods: Colouring page, Journal card, Reflection cards, Name badges, People bingo, Calendar, Postcard, Song card, Jigsaw, Memory game. 🧪 Shader Lab: 11 effects that make their own dots (skips the Look).
- 10 themes: Darkroom, Risograph, Herbarium, Y2K Chrome, Brutalist, Cosmos, Thermal Paper, Memphis 86, Abyss, Lava Lamp 70s.
- Français and Español (👤 Profile → 🌐), including the text printed by the new mods. `docs/I18N.md`.
- `docs/CRITICAL-REVIEW.md`.
- Tests: t22 extended, new t23 (languages); t14/t19 updated for the new cards. Full `npm test` passes (jsdom only).

## V1.8.0 BETA — owner tests of V1.7.9 + app feature list (2026-12-10, Claude)
**Printers (all `unverified` until the owner prints again):**
- **M110:** prints over ~10 cm stopped (log: `1a 0b b8` after a block over 64 KB). Now one `GS v 0` block per page up to 65535 bytes (1365 rows ≈ 17 cm), sent at about the print speed (first 300 rows fast, then paced). Density lowered to 1 (still dark at 2), speed 3.
- **M02X:** "All data sent" is no longer called "complete": the note under the picture says the printer is still printing until it sends `1A 0F 0C`. Long prints (Optical) are paced at 70 rows/s, at most 600 rows ahead of the paper (noise at the end of a long strip = buffer overflow, our reading of the log).
- **Paper question on connect** for label printers (M110, D-series, Niimbot without RFID info): roll / label sizes / auto, remembered per printer. B1: ±5 mm nudge sliders for the white strip (the 48 mm head on a 50 mm label is partly physical).
- t20 golden bytes for M02X / C9 / GB / ESC/POS unchanged.

**App:**
- **Optical:** new default "Ever-changing (never repeats)"; the viewer shows the whole strip squeezed; export is the full length (up to 300 cm).
- **Decoupage:** crop / zoom stays when you re-cut; the cut-out works only on the cropped part. People & faces uses the Face Blend face model (head + hair + shoulders), skin tones while it loads.
- **Mural:** ● Live frame, 🎞 From roll (🧩 To mural on roll pictures), ＋ Current photo.
- **Banner:** shown sideways, always printed the long way.
- **Community:** new 🙋 YOU tab (public profile, your shared pictures with ★ gallery, your private cloud, your roll; ☆ Gallery makes a picture public after the agreement and a confirm). ★ Favorites → ♥ LIKED. Most liked this week / month / all time. Views tiny (default), small, infinite, large. Tag filter lists mods only. Cloud files now carry their roll tags in the file name.
- **Museum:** rewritten. Two picture layers, so fade, slide and slow zoom run on every change (only the first one moved). Show-only is tag switches. 6 clocks (old quartz with a ticking second hand, minimal hands, digital, digital + seconds, flip, in words) and 5 backings. Live mini preview of your settings.
- **Ideas:** "Take me there" opens the exact mod for each idea (Kids gathering opened the Zine Maker), scrolls twice and flashes the card. Approved community ideas listed under the built-in ones.
- **Challenges:** tabs 🎯 Yours (day / week / month + the ones you took) · 💡 Suggest (goes to the admins: Admin → 🎯 Challenges, approve posts it to Challenges › Community and 💡 Ideas) · 👥 Community. Challenges show even with "Remind me above the picture" off. The calendar-doodle challenge is replaced by a 3-picture morning story.
- Tests: new t22 (Museum, Community, Challenges, Ideas, cloud tags); full `npm test` passes. No database change.

## V1.7.9 BETA — owner tests of V1.7.8 (2026-12-09 late, Claude)
- **Every log now starts with the build** ("FOTITAS V1.7.9 BETA ready"); it said "V1.1". The B1 log sent for V1.7.8 was from an older cached page (no RFID / label lines), so the B1 label reading is still untested.
- **Printer and label info under the image** (not only in the log): label size and where it comes from, "set your label size", "no Niimbot roll".
- **Label preview shows only the label** (owner: white borders at the sides); the print stays centred on the head.
- **M110 (owner, 58 mm roll):** separate raster blocks print as separate "stickers" even on a roll, so every page is now ONE block in every paper mode; images over 1100 rows (≈14 cm) are split into pages (the M110 answered `1a 0b b8` and fed white paper on 1372+ rows; 1107 rows printed). Darker with speed 5 → back to speed 3, density 5 → 2 (follows Advanced → Intensity).
- **Heat guard defaults (owner decision, after a long M02X print with it off was fine):** heat budget 500 k dots, half-life 20 s, cool pause between prints 0 s (also in all Looks). Saved old defaults (200 / 40 / 1) move to the new ones once. When the guard pauses a print, a red note under the image says so and where to turn it off.
- Tests: t21 (M110 one block + page split, heat defaults, red note); t20 golden M02X / C9 / GB / ESC/POS bytes unchanged; full `npm test` passes.

## V1.7.8 BETA — owner printer tests of V1.7.7 (2026-12-09 night, Claude)
- **Niimbot B1 printed for real (owner, V1.7.7, Niimbot sticker roll).** It printed across two stickers: FOTITAS now reads the loaded label from Niimbot printers that report it (0x59 paper info, as NiimBlueLib) and locks every print to one label; the size cannot be changed while that printer is connected. Printers that do not report it (the B1 may not): Advanced → "Fit every print to one label" (30×20 … 50×80). The stage shows exactly the label; test prints follow it too.
- **B1 on generic 58 mm paper: the printer refuses it** (error 0x14 = label roll not recognised; Niimbot printers only print on Niimbot RFID labels). Not fixable in software; the app now says so in plain words when it connects (RFID check) and on every Niimbot error (NiimBlueLib error names).
- **M110 on 58 mm roll: ~10 cm blank after each print and long strips printing endless white.** It was in "labels with gaps" mode on continuous paper, so it searched for a gap. New "Paper in the printer" = Auto: continuous roll unless a label size is set. On a roll, long prints are sent in 255-row blocks (heat-safe like the M02 family); on labels, one block per label. Speed 5 instead of 3 (upstream default; owner: much darker than other printers).
- **M02X "Cooling" pauses** come from FOTITAS's own heat guard (an estimate, Advanced → Heat-safe), not from the printer and not from the Mural "rest" setting. The log now says which guard is waiting. Default unchanged (safety rule).
- New `docs/TESTING.md`: the testing procedure, given at the end of every build reply (AGENTS.md).
- Tests: t21 extended (RFID / paper info from real Niimbot captures, label lock, M110 roll vs label); t20 golden bytes for M02X / C9 / GB / ESC/POS unchanged; full `npm test` passes.

## V1.7.7 BETA — printers (2026-12-09 evening, Claude)
- **Your M110 and B1 (owner reports, V1.7.6):** M110 printed a bit, left a long gap, printed a bit: V1.7.6 cut every label into 96-row raster blocks and a label printer treats each block as its own label. Now one block per label, as vivier/phomemo-tools, OpenTLP and Photoboot do, plus a "Label paper" choice (gaps / continuous / black mark). Niimbot B1 connected but did nothing: V1.7.6 sent the old Niimbot job format (1-byte print start, 4-byte page size) to every model; the B1 needs the 7 + 6-byte format. The Niimbot driver is now a port of NiimBlueLib: it asks the printer for its model id and protocol version and picks one of the 7 job formats. **Both still need a real print on your units.**
- **More printers recognised and driven** (all `unverified` by FOTITAS): Phomemo P2 / P2S (Photoboot prints with these bytes), M02 Pro (s04/phomemo, tested on an M02 Pro), M02S, M03, M200 / M250 / M260, M04S / M04AS, M220 / M221, D30 / D35 / D50 / Q30 / Q31 / Q32; every Niimbot model NiimBlueLib knows (≈70); PeriPage A6 / A6+ / C6 / P21 over Bluetooth LE; LuckJingle / Crafts & Co / Lidl pocket printers and Marklife P50; Paperang P1 / P2 over BLE; cat LY10 / LY11 / LP100 (12 51 78) and YTB01 (V5C); ~110 more MXW01 / V5X rebrand names; 80 mm receipt printers (image centred at true size).
- **Detection is honest:** a model table (name, driver, head width, variant, evidence) decides first. Owner printers are protected: AE30 + AE03 is always the MXW01 driver, an unknown FF00 name still gets M02X (as before) but the log says it is a guess. A known printer with no driver yet (Marklife label makers, Phomemo P12, Funny LX, A4 cat) is named and Print stays off until a driver is chosen by hand. Advanced: "Exact printer model" (head width / variant) and its evidence line.
- Head widths: the 384 px picture is centre-cropped / padded for same-dpi heads (labels keep their millimetres) and resampled for 300 dpi heads.
- M02X (from sgrankin's notes, logged only): `1A 04 nn` = battery?, `1A 03 A8/A9` temperature, `1A 06` paper, `1A 05` cover, `1A 0F 0C` done. Opt-in Advanced switch: wait for `1A 0F 0C` instead of a timer. Raw hex / protocol lab refuses `1F 11` above `14` once (reported to brick an M02X).
- **M02X and C9 bytes are unchanged**, proven by the new `tests/t20.js` (every byte of a test print compared with main `be16db2`; GB cat and 58 mm receipt locked too). New `tests/t21.js`: detection table, M110 single block, Niimbot replies from real printer captures (B1, B21 Pro, D110), byte checks per new driver, dry run, width fitting. Full `npm test` passes. Simulation only, nothing printed.
- Independent review (fresh agent, against the upstream sources): all ported bytes match; fixed what it found: "no driver" printers are now blocked in every print path (also kiosk / Optic), an M02X that also exposes AE30 + AE03 stays on M02X (as main), a Niimbot P1S is no longer mistaken for a Marklife P1S, PeriPage names follow OpenTLP (P21+ = no driver, HD = 300 dpi), V5C stops after a 10 s pause, M110 / D30 / M04 / PeriPage / Luck drivers refuse to run on an M02-named printer, Stop now ends the done-waits and closes a Niimbot page, unverified `1A 04` battery is only logged.
- MULTI fork not changed.

## 2026-12-09 evening · OpenTLP vs FOTITAS catalogue comparison (Claude, research only)
- New `docs/PRINTER-CATALOGUE-COMPARISON.md`: all 161 OpenTLP records (commit `cd3e4da`) against FOTITAS main's printer list and auto-detect, plus a driver reuse matrix (OpenTLP, Photoboot, sgrankin M02X, s04 M02 Pro, NiimBlueLib, Labelife, Phomymo, MeowPrinter) with source links, licences, effort and regression risk.
- New `scripts/compare-opentlp.py` to redo it (read-only).
- Main findings: today's auto-detect would give 87 upstream devices the wrong driver (FF00 / Niimbot service fall back to M02X); FOTITAS's working M02X bytes differ from the M02X specialists' (keep them); `1A 04` is probably M02X battery; PeriPage A6+ has a reported BLE path; MeowPrinter is GPL-3.0 and Phomymo's licence is unclear (no code from either); OpenTLP now has 4 verified records, not 3.
- `PRINTER-PROTOCOLS.md` §11 corrections, STATUS / BUGS-FIXES-LOG / ROADMAP notes. No app code, driver or compatibility status changed; nothing printed.
## 2026-12-14 · iOS-first path (docs, Claude)
- New `docs/IOS-PATH.md`: how FOTITAS becomes an iOS app built in Xcode with native Bluetooth (Capacitor + CoreBluetooth plugin), milestones I0–I5, Apple requirements checklist, secure/upgradable Supabase plan, rules to stay easy to fix.
- `ROADMAP.md` (iOS first section), `DECISIONS.md`, `STORE-PORT.md`, `LAUNCH-CHECKLIST.md` updated. No app code changed.

## V1.7.7 BETA — TiMini catalogue + cat "tiny" recipe (2026-12-12, Claude)
- New: the app now knows the printer catalogue of TiMini Print Community (Apache-2.0, Daniel Banecki): 144 models, 349 Bluetooth names, 15 protocol families, each tagged with the vendor app it came from (`vendor/timini/catalog.js`, regenerated by `scripts/timini_import.py`).
- New driver **Cat TiMini ?** (`tiny`): cat printers (51 78 framing) printed with TiMini's per-model recipe (speed, energy by darkness, RLE rows, end feeds, chunk size and pacing). Auto-picked after connecting when the name is in the catalogue and the printer has AE30/AE01 without AE03; unknown cat names still get GB0x. Heat banding, Stop, flow-control pause and Dry run kept; darkness never goes above TiMini's default (3 = middle energy), your Delay can only slow it down; names TiMini finds ambiguous and short prefixes (P1, D1, X6…) are never guessed. **Unverified on paper.**
- After any connect the log names the catalogue match (model, family, BLE or Classic, source app) and says when that family is not ported yet.
- Test `t20`: our bytes are identical to TiMini's own output on 8 recipes (gb03 at darkness 1/3/5 + 5 others), name lookup, detection, dry run.
- Docs: Classic Bluetooth on the App Store answered (no for cheap printers, MFi only; yes on Android), TiMini findings, conflicts with our tables (MX05–MX13 and X6 are the MXW01 family in TiMini, not GB0x).

## 2026-12-11 · Security check + terms of use draft (Claude)
- Security: checked every admin database function and the table rules; all admin actions refuse non-admins. Results and the remaining items are in `docs/STATUS.md` and `docs/ROADMAP.md`.
- New `terms.html`: comprehensive draft terms of use (v2) with plain-language summaries: CC0 public-domain sharing, the sharer's full responsibility, community rules, moderation, indemnity, liability limits, printer heat safety, Québec law. Marked draft; not in force and not linked from the app yet.

## V1.7.6 BETA — Dec 9 afternoon owner list (2026-12-09, Claude)
- **Long prints fixed:** banners stopped at ~45 cm (a 3600-row cap with a frame, 8000 without). Now one limit for everything: 24 000 rows ≈ 3 m. The Banner shows sideways on the stage (as you read it) and prints along the paper; its zoom only looks around (no crop). White on black warns about heat.
- General: in Live the ← → slider sets how big the camera view is; the filter button is green when on / grey when off; Crop is orange when on; Reset is an ✕.
- Photobooth (renamed): Style and Shape change the strip after the photos (frames are kept); styles + Polaroid, Comic dots, Kawaii bows, Flowers, Confetti; shapes + Portrait 3:4, Wide 16:9, ♥ Heart, Circle, Arch, Rounded; date / caption / "strip from library" removed; a live filter (Funny Mirror) is in the photos; LIVE becomes ▶ START (no Start button); opening a mod closes the Photobooth / Scanline options.
- Scanline: LIVE becomes ▶ SCAN; times 1 s – 10 min; new Mirror (down then up), Radar, Rings, Diagonal, Zigzag; Random no longer leaves black holes (Safari drew nothing for edge cells; and Capture early fills the rest).
- Look · Frame · Strip have their own coloured background. ASCII: one tap on the preset shows its options (they followed the previous look), sizes 2–4 stay letters (only 1 dithers).
- Frame: rounder standard heart (also in the Photobooth); the text gets its own strip above or below, also with no frame and without the date; Frame and Decoupage have the ON switch (Decoupage cuts out when opened).
- Funny Mirror: small LIVE at the side, Kaleido centred with Centre ← → and ↑ ↓ sliders, Round tunnel, softer Tall / Wide / Tiny head, Diagonal twin is a true diagonal mirror.
- Kid mode: the grown-up picks the world (the kid cannot change it); 6 cute buttons with clear icons: Frame, Magic, Mirror, Scan (live slit-scan), Kaleido, Flip camera; "My frame" removed; bigger preview.
- Fonts: 24 fonts + yours, each with an on/off switch; the same list in Label, Frame caption, Banner, Useful, Paper, Zine Maker and Haiku; the stage shows your test text ("Be bold, italicize!").
- Mods are coloured by kind (Make, Transform, Creative, Beta); the Mod Store looks like the mods, greyed when not installed; 3 custom kits you name and fill.
- First print is a panel at the top (✕ moves it to the mods): connect + test print, guide (paper incl. BPA / BPS-free, printers, good prints, how the app works, Advanced), 👀 guided tour.
- "Cannot see your printer?" note after a Bluetooth try → WE NEED YOU: photos front / back, 📡 Scan, copy or send a report (Bluetooth devices seen, app + device info, last 400 log lines), it also files a Printers suggestion; free for life if we solve it together.
- Community: tag filter on Art and Favorites (pictures are tagged with the look, frame and every mod that is ON); Tiny / Small / Large / Infinite views look different; Museum: screen orientation, whole / 80 % / full bleed / full bleed + crop, show only a tag, hide zines, background, transition, black & white only (default on), clock. Vote: 💡 Ideas category, a line saying what each kind is for, up to 4 pictures, attach my settings → ▶ Try it. Ideas: ▶ Take me there. Challenges: Today · Yours (over time, done or not) · Community (take one), ▶ Start opens the right mod, the switch shows a reminder above the picture.
- Supabase: `fotitas_v176_ideas_challenges_reports` applied (suggestions images + jump + ideas, user_challenges, printer_reports; RLS).
- Tests: t14 tab order updated; full `npm test` + t13_faceblend pass.


## 2026-12-09 · Printer ecosystem research
- Identified OpenTLP as the strongest reusable hardware catalogue: 161 device records, 18 protocol families, CC0-1.0 data export, MIT original code. Only 3 catalogue records were marked verified at research time; most drivers are experimental.
- Added a comparative review of OpenTLP, Photoboot, thermal-label/labelife, thermal-label, MeowPrinter, Phomemo M02X/M02 Pro projects, ESC/POS DB and platform-specific ESC/POS libraries to docs/PRINTER-PROTOCOLS.md §10.
- Key caution: model counts are not verified compatibility. Labelife lists 95 devices with 0 verified; Photoboot marks most of its broad model list as not yet tried.
- Catalogue audit: OpenTLP's devices.json snapshot is generated 2026-11-17; the MXW01 device record omits AE03 even though its V5X family specification identifies AE03 as the raster channel. Cross-check device records against protocol-family pages.
- Flagged conflicting M02-family claims: an independent M02X implementation says M02X is not wire-compatible with older M02/M02 Pro/M02S/T02. Do not replace FOTITAS's owner-reported working M02X path without byte-level comparison.
- Research/documentation only: no printer driver, compatibility status, production app code, or hardware verification changed.

## V1.7.5 BETA — Dec 9 owner list (2026-12-09, Claude)
- UI: Bluetooth is the first button of the top bar; the top bar shows from the start; page zoom off on phones; Reset, Roll load / delete / clear and "already a favorite" are real pop-ups.
- Mods open like Look · Frame · Strip: the bubbles stay where they are and the settings open underneath. Names are two lines max, second line aligned under the first. A mod that is closed but still working shows a green ON switch in place of its name (icon kept): tap it to turn the mod off. Covers Pixel Art, Haiku, Funny Mirror, Sketch, Time smear, Receipts, Sticker sheet, Doodle, Face Blend, Mural, Double exposure, Sticker, Optical, Collage, Endless, 3D, Banner, Useful, Paper. No more blinking ON dot, intro texts or Stop buttons inside mods (the ? has the explanation).
- Capture: no "Capture" title; booth and scanline drawn icons; Frame = a frame icon, Strip = 3 strips.
- Removed: Morph mod (code deleted) and the ASCII mod (its options are now in the ASCII look: letter sets incl. blocks, binary, dots, hatching, letters, "your words"; size 1–24 where 1–4 is fine dithering; zoom makes the letters bigger).
- Face Blend: full mod (no BETA); no intro; Snap uses the front camera; Snap · Camera · Library in one row of matching icons (Stage button gone); Blend + Style side by side, Framing lower; Style list: Smooth mix, Eyes only, Mouth only, Ghost (with a "Taken from B / A" toggle), then the piece styles; Pieces only for piece styles; Soft edges on every piece style.
- Funny Mirror: a colour pre-filter now (the look dithers after it), live on the camera and on photos, LIVE button at the top, sliders only when they do something, + Kaleido 6 / 8 / 12, Tunnel, Diagonal twin.
- Haiku: +100 classics (Bashō, Buson, Issa, Shiki, Chiyo-ni, Kikaku, Ryōkan, Onitsura, Den Sutejo, Ryōta, Sodō, Kyorai, Bonchō; pre-1900 originals, English versions written for FOTITAS), shuffle bag (no repeat until all 150 were used); no text under the title; picture switch; no automatic date or "…" name; ink circle drops the line, name and date when empty; Red seal stamp removed.
- Sticker: Useful moved to the new USEFUL mod; icons only (no rows / text / size); "Add To Photo" switch with ↔ ↕ size ⟳ sliders in 2 rows (the sticker turns around its centre and stays on the photo); favourites refuse duplicates and keep the modded sticker (photo, place, angle). New packs: Kawaii, Birthday, School, Plants, Retro, Bubbles & borders (speech, thought, shout, caption, whisper, borders), 📁 Mine (＋ My PNG import). The QR tab makes a real QR code and a real Code 128.
- Profile overlay scrolls (the page behind stays still); Challenges moved to Community (🎯 tab).
- Double exposure: camera only when you tap to take A or B; turn sliders for A and B; Mix and High / low side by side.
- Camera Roll: pop-ups; no warning when what is on the stage is already in the roll; filter chips always shown and scroll sideways on phones; tag button gone (Load + ☁ only).
- Kid mode: no intro; exit asks only the password (username hidden when known); big pink ▶ PLAY instead of Stay; tools (🌈 world, 🪄 dots, 🤪 mirror) in a row above the button, hidden while a photo is being taken; the photo button is the Print button, wiggling; Look option removed; default wait 10 s; each kid frame changes the whole kiosk (background pattern, colours, title, button).
- Pixel Art: in Live, 🔄 Flip camera and 📸 Take it under the Live button; flipping keeps live running; the main Stop ends live; options apply while sliding; Undo / Redo / Clear buttons removed (the app undo bar stays).
- NEW mods: 📜 Banner (long sideways text, filled / outline / double / shadow / white on black, icons between words or along the edges, border), 🗒 Useful (Quick note, To-do, Shopping, Habit tracker, Weekly plan, Thought of the day + the old lined / dots / calendar / ticket / name tag; heading, emoji, date, font, size, frame), 📏 Paper & labels (roll, 40×30, 50×30, 50×40, 40×60, 50×80, 30×20, 15 mm tape, custom; text, QR, QR + text, Code 128, EAN-13, UPC-A; turn, copies, gap, cut marks; output cut to the label = no blank paper), 🔤 Fonts (one font for Label, Frame caption, Banner, Useful, Paper; import .ttf / .otf / .woff kept in IndexedDB; test page), 🧭 First print (connect → test card → check).
- Supabase: `printer_profiles` applied (RLS on, 3 policies, checked on the server).
- Tests: t10 / t14 / t15 / t18 / t19 updated for the new behaviour; full `npm test` and t13_faceblend pass. QR / barcodes decoded with zxing-cpp (QR up to 400 characters, UTF-8, Code 128, EAN-13, UPC-A).

## V1.7.4 BETA — Dec 8 evening owner list (2026-12-08, Claude)
- Kid mode: 🔵 Connect the printer button and "Allow photos with no printer" in the Kid card; "Print each photo" removed; unlock asks username + password and tries the FOTITAS account directly (works even when the app had no cloud session; says when the internet is missing); new kiosk: the live picture already has the look on, inside the kid frame, 4 safe buttons for kids (🎨 look, 🖼 frame, ✨ dots, 🙃 silly mirror) and the big button at the bottom; the look and dots are restored when Kid mode ends.
- Face Blend: default "Face only · A's hair & background"; 9 blend styles (smooth, half & half, stripes, checkerboard, mosaic, B's eyes, B's mouth, ghost, rings), Pieces and Soft edges sliders; the "＋" is now "⬆ Stage" (use the photo on the stage) and explains itself when there is none.
- ASCII: cell 1–5 is real error-diffusion dithering at that cell size (no more blocky / reversed look); text cells are made crisp black & white; the zoom slider magnifies the ASCII result instead of re-cropping the photo.
- Zine Maker: Save to roll shows as a colourful "Save to roll" button; Move page ◀ ▶ next to Icon library; under the page viewer, ◀ Page n / 8 ▶ changes the page you edit; "Clear selected text" and "Reset image edits" removed.
- Camera Roll: delete and Clear ask first; "☁ Show my cloud pictures here" always visible; Load asks before replacing current work (save it to the roll first, load without saving, cancel) and loads with filter ON; "📖 To zine" asks Edited (default, final print look) or Raw.
- Art Library is no longer a mod: its 3,839 Tabler drawings are the Sticker "📚 Library" set (search + category) and a tab in the Zine Maker icon window.
- UI (phone): top bar starts scrolled out of view (scroll up to see it); heat chip only when warm / hot, battery only "NN%" when known; Bluetooth, Roll, Export, Library and Stop are the same 42 px shape, Print takes the rest; tools under the picture are icons only; info line without the margin text; Advanced & Debug → Stage side margin (preview only, prints have no margin); Capture = big print-like LIVE + 📸 + 〰️ icons; Look · Frame · Strip are three fixed tabs with the options joined underneath (one open at a time); every mod bubble has the same height, name on max two lines, ? at the right edge; hearts / sparkles removed from titles.
- Advanced & Debug → 🛠 Printer protocol lab: your own printer profile (service + write / notify characteristic, width, chunk, pause, blocks or rows, start / block header / row / end bytes in hex with {wb} {rows} {row} {h} tokens, LSB first, invert), saved on the device, ★ use for printing (new "custom" driver, heat-safe banding, Dry run, Stop), export / import file, 📨 send to the FOTITAS team, admin review list. **Unverified: no real print with a custom profile yet.**
- Supabase: Community update applied (fotitas_v173_community + fotitas_v173_community_ban, checked on the server). `printer_profiles` table (docs/supabase/v173b_printer_profiles.sql) NOT applied yet: Supabase asked for a confirmation that got no answer.

## Repo housekeeping — 2026-12-08 (Claude)
- Token budget rules (agreed with the owner 2026-12-07, AGENTS.md "Token budget"): fixed start-up read is AGENTS.md + docs/STATUS.md; never read index.html or multi/index.html whole (grep + line ranges, section map at the top of index.html); decide multi/ scope first; batch work; related tests per change, full suite before releases and for printer / heat / safety changes; screenshots only when the look changes; version snapshots with cp; fresh reviewer for big changes; only docs/STATUS.md is mirrored to the Project.
- Section map added at the top of index.html (grep-able anchors, not line numbers).
- CHANGELOG trimmed to V1.7.x; everything older is in docs/CHANGELOG-ARCHIVE.md.
- Merged into main: V1.7.3 BETA, BETA Face Blend + Art Library, and the docs-only branches (platform architecture, printer market research, asset library research, platform strategy). Snapshot: versions/V1.7.3/index.html.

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

Older entries (V1.6.0 and before): docs/CHANGELOG-ARCHIVE.md
