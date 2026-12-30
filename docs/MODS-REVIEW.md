# Mods: review plan for V1.9.8 (2026-12-24)

First pass of splitting the mods. **Checked** = by a machine, in Chrome at phone size and in tests: page errors, open / OFF / reopen / Reset, every visible control touched. A machine cannot tell if it looks good, feels right on an iPhone, or prints well. That is the review below.

## 1. How to review one mod (1 minute)

1. Open a photo, tap the mod. Does the picture change, or does it say what it needs?
2. Go through its tabs. Is each control where you expect it?
3. Move two controls. ↶ twice, ↷ once. Do you get exactly the last thing back?
4. ⬚ crop and turn the picture. Still right?
5. ✕, then look at the tile: ● ON. Tap ON: is your photo back as it was?

Write only what is wrong: *mod, step, what you saw*.

## 2. Order

| Round | What | Why first |
|---|---|---|
| 1 | Mask & Fawn, Mural, Double exposure, Stereoscopic 3D, Pixel Art, Zine | Changed the most, most ways to go wrong |
| 2 | Decoupage, Face Blend, Short story, Funny Mirror, Sketch, Sticker, Sticker sheet | Everyday mods |
| 3 | Endless, Time smear, Video, Selfomaton, Kid mode, Doodle | Need the real camera: only an iPhone can tell |
| 4 | Banner, Optical, Receipts, Haiku, Useful, Look, Frame, Strip, Paper, DIY, Fonts, My skin | Smaller changes |
| 5 | The 11 BETA generators | Keep, join or remove? Your choice |

## 3. Mod by mod

| Mod | Works in the checks | Look at this yourself | Known limit |
|---|---|---|---|
| Look | 30 controls | Presets in a side-scrolling line: easy to find? | |
| Frame | 8 controls; HD | Text above, below, on the side | Text place does nothing without text |
| Strip | 24 controls; HD | 3 strips, print, joints | |
| Mural | Tabs, align, direction, joins, crop | Photos of a real room, then ⬚ on the result | SD only |
| Double exposure | 20 controls, undo of A and B | The two picture boxes on your screen height | SD only |
| Sticker | 4 pages, 51 controls | Its own row of tabs differs from the other mods: keep? | Longest page of all |
| Optical | 23 controls | | SD only |
| Zine Maker | Pages, text, 19 typefaces, undo | Fold guide, PDF on iPhone (opens a new window) | On this test machine several typefaces look the same: missing fonts |
| Receipts | 23 controls | Add your own lines | SD only |
| Time smear | Settings | Real camera | Not proven: no camera here |
| Useful, Banner | All controls | | SD only |
| Mask & Fawn | Paint lands right on a turned, mirrored, zoomed picture; undo; ◐ | Paint with a finger; **Find the subject (AI)** | AI not proven here. A background without a subject now says what to do |
| Pixel Art | 21 controls; HD | Paint while zoomed, ⬚, then print | |
| Funny Mirror | 27 controls; HD | Tunnel and kaleidoscope in HD export | |
| Sketch | 5 styles; HD | | "Shade" and "Clean" act only in some styles |
| Doodle | 13 controls | Drawing with a finger, letting go outside the picture | |
| Decoupage | 16 controls, undo | Cut-out of a real person | Not proven: AI cut-out |
| Haiku, Sticker sheet, Short story | All controls | Two or three real photos | SD only |
| Face Blend | Buttons, no errors | **Two real faces** | Not proven: no face in the test photos |
| Stereoscopic 3D | Make, nudge, eyes, viewer | A real pair, seen in the viewer | |
| Endless | Settings | A real walk with the camera, printing at the same time | Not proven |
| Video, photobooth | Opens, says when it needs LIVE | 15 seconds, all 5 time modes | Not proven |
| Selfomaton, Kid mode | Settings, start, leave | Password to leave; print while it runs | Not proven with a printer |
| DIY mods | Import, sliders, HD, two file formats | Make one with your AI and the guide | One photo per mod |
| Paper & labels | All controls | One label printer, one roll printer | Printer bytes unchanged (recordings) |
| Connect your printer, Fonts, My skin, Mod Store | Open, all buttons | My skin: colours after a restart | |
| 11 BETA generators | All controls | Which ones do you want to keep? | SD only |

## 4. What comes after your review

1. Fix what you found, one pull request per round.
2. HD for the next mods, in this order: Decoupage, Double exposure, Mask & Fawn, Mural.
3. People's mods: own tile, then Remix (`MOD-PROTOCOL.md` §7).

## 5. Experimental Transform Lab batch (owner request, 2026-12-29)

| Mod | Implemented | Automated checks | Human review |
|---|---|---|---|
| Riso, Film Damage, Stipple, Glitch, Pixel Sort, Datamosh, Displace, Linocut, Posterize, Mosaic, Moiré, Topography, Slice, Stereogram, Cellular, Voronoi, Flow Field, ASCII, Droste, Noise Lab | Shared deterministic canvas engine; each has its own `src/mods/<id>/mod.js` registration and TRANSFORM stack entry | `tests/transform-engine.js` covers all 20 for repeatability, dimensions, visible output and settings bounds; pending CI run | Not yet reviewed on iPhone, Chrome by eye, or printed. Riso colour separation and all thermal results need owner review |

Test bench: `tools/transform-lab/`. From the repository root run `python3 -m http.server 8000`, then open `http://localhost:8000/tools/transform-lab/`. Upload a photo, choose an effect, adjust Strength / Scale / Variation, and save a PNG. Processing is local; no upload service is used.
