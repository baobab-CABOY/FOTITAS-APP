# Build your own FOTITAS mod (`.fotitas` mod file)

A mod is a small text file (JSON) that lists image steps from a fixed menu, plus up to 8 controls (sliders, switches, choices) that people can move in the app.
It is **data, not code**: FOTITAS reads the list and runs its own built-in steps. A mod cannot run scripts, load anything from the internet, read other photos, see your account, or talk to the printer. It only turns the current picture into a new picture.

- Install: 🧩 My mods → 📥 Import, or Mod Store → 🧩 My mods → Import, or Community → 🧩 Mods → ⬇ Get.
- Share: pick your mod in 🧩 My mods → 🌍 Share (needs a FOTITAS account). It appears in Community → 🧩 Mods, where people can sort by most downloaded, most voted or newest, download and vote.
- Example: [`docs/mods/zine-xerox.fotitas`](mods/zine-xerox.fotitas) (installed by default).

## Writing one with an AI (copy this whole section to ChatGPT, Claude, etc.)

> You are writing a FOTITAS mod file. Output ONLY a JSON object, nothing else. Rules:
> 1. Top level: `"fotitas_mod": 1`, `"id"` (lowercase letters, numbers, dashes, max 40), `"name"` (max 40), `"icon"` (one emoji), `"author"`, `"desc"` (max 200), `"version"`, `"controls"` (0–8), `"steps"` (1–40).
> 2. Each step is `{"op": "<name>", ...settings}` using ONLY the ops and settings in the table below. Any other key is refused. Numbers outside a range are clamped.
> 3. A setting can be a fixed value, or `"$controlId"` to follow a control, or `{"control": "controlId", "times": 2, "plus": 10}` to scale it.
> 4. Any step can have `"if": "$toggleId"` to run only when that switch is on.
> 5. Controls: `{"id", "label", "type": "slider", "min", "max", "value", "step"}`, `{"id", "label", "type": "toggle", "value": 0|1}`, or `{"id", "label", "type": "choice", "options": [...], "value"}`.
> 6. The result is printed in black and white on a 384-dot thermal printer: strong shapes, contrast and texture print best; subtle colour does not.
> 7. Max file size 64 KB. No URLs, no code, no images inside.

## Steps menu

| op | settings (range, default) |
|---|---|
| `grayscale`, `invert`, `emboss` | none |
| `brightness` | `amount` −100…100 (0) |
| `contrast` | `amount` −100…100 (0) |
| `gamma` | `amount` 0.2…5 (1) |
| `levels` | `black` 0…254 (0), `white` 1…255 (255) |
| `threshold` | `level` 0…255 (128) |
| `posterize` | `levels` 2…16 (4) |
| `blur` | `radius` 0…20 (2) |
| `sharpen` | `amount` 0…300 (100) |
| `noise` | `amount` 0…100 (20), `seed` 1…99999 (7) |
| `pixelate` | `size` 1…64 (8) |
| `edges` | `amount` 0…100 (100): black lines on white |
| `mirror` | `side` left / right / top / bottom (left): copies one half onto the other |
| `flip` | `axis` h / v (h) |
| `rotate` | `deg` 90 / 180 / 270 (90) |
| `crop` | `aspect` square / 4:3 / 3:4 / 16:9 / 9:16 (square) |
| `vignette` | `amount` 0…100 (50) |
| `scanlines` | `gap` 2…20 (4), `thickness` 1…10 (1), `darkness` 0…100 (60) |
| `halftone` | `size` 3…24 (6): newspaper dots |
| `kaleido` | `segments` 2…16 (6) |
| `wave` | `amp` 0…60 (10), `freq` 0.1…20 (3), `axis` x / y (x) |
| `swirl` | `amount` −720…720 (180) |
| `tile` | `n` 1…8 (2) |
| `shift` | `x` −100…100 (0), `y` −100…100 (0): % of the picture, wraps around |
| `border` | `size` 0…100 (10), `color` black / white (black) |
| `mix` | `with` original / flip-h / flip-v (original), `amount` 0…100 (50), `mode` normal / multiply / screen / difference (normal) |
| `text` | `text` (max 60), `size` 8…200 (40), `x` 0…100 (50), `y` 0…100 (90), `color` black / white (white), `font` mono / typewriter / courier / cutive / zmarker / scrawl / bangers / glitch / graffiti / scribble / dynamo / serif / sans (mono), `outline` 0…20 (4) |

Sizes are for a 384-dot-wide picture and scale with the picture. Steps run top to bottom; `mix` with `original` blends with the picture as it was before step 1. Pictures are worked on at up to 1000 px on the long side, and a mod can have at most 12 heavy steps (blur, sharpen, emboss, edges, halftone, kaleido, wave, swirl) so phones stay smooth.

## Safety (why a mod cannot hurt anyone)

- The file is read with `JSON.parse` only; every op and setting is checked against the menu above and anything else refuses the whole file with a plain message.
- Texts are cleaned (no control characters or `<` `>`) and are only ever drawn on the picture or shown with `textContent`.
- No step can fetch, store, read the camera roll, change settings or send printer bytes. Printing still goes through the normal pipeline with its heat limits and Stop.
- Community uploads: 5 a day per account, 64 KB max, admins can hide; votes and downloads are counted on the server (`docs/supabase/v182_community_mods.sql`).

New ops can be added to the engine later (`tools/umod-engine.js`, inlined in `index.html`); old files keep working because `fotitas_mod: 1` never changes meaning.
