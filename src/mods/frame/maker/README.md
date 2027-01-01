# Frame maker

"Make your own frame" in the Frame mod. `../own.js` is the only file the app loads at the start; everything here (about 6.5 MB) comes the first time a person opens the maker or uses one of their frames.

| File | What it is |
|---|---|
| engine.js | Drawing: `clean` (run it on every file from a person), `layout`, `compose` |
| blocks.js, more.js, living.js, objects.js | The parts, drawn by code, original. more.js = 100 parts of 2026-12-31 |
| frames.js, ideas.js | Ready frames; moods, new ideas, `describe()` (no server) |
| glyphs.js, patterns.js | Fluent Emoji High Contrast (Microsoft, MIT); Hero Patterns (Steve Schoger, MIT) |
| art-frames.js, art-strips.js, art-pieces.js | Engravings of 1880-1910, public domain / CC0 (WelshPixie/vintageart) |
| art-studio.js, rolls.js | FOTITAS studio (5 Leonardo frames), FOTITAS rolls |
| maker.js, maker.css, words.js | The screen (all under `.ffm`), French and Spanish |

- **Never add `art-studio-private.js`**: 14 drawings made with Krea without a commercial licence. They stay on the owner's stand-alone page. `tests/frame_maker.py` checks.
- After any change here: `node scripts/verify-split.mjs --stamp` (writes `FRAME_MAKER_V`), then `python3 tests/frame_maker.py`.
- Ids of parts and frames are permanent: saved frames point at them.
- A person's frames: `fotitas.frames.v1` in localStorage, `{mine: [{id, at, f}]}`; the Frame menu holds `fx:<id>`. They are on the phone only, not in the cloud yet.
- Dots: the photo is dithered again at the size it has inside the frame (`dotsAt` in own.js), so they are never made smaller.
