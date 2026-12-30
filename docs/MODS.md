# Mods: the contract every mod follows (V1.10.0, 2026-12-25)

For anyone, person or AI, who adds or changes a **built-in** mod. Files people make themselves: `MOD-PROTOCOL.md`. Shared functions with examples: `MOD-KIT.md`. What was checked, mod by mod: `MODS-REVIEW.md`.

## 1. What a mod is

One folder, `src/mods/<id>/`:

| File | Holds |
|---|---|
| `mod.js` | One call to `defineMod({...})`, or a shared registration helper that calls it: who the mod is, its card, how it switches off. Loads first, runs nothing |
| other files | Its code. Loads later, in the order of `index.html` |

The **host** (`src/core/mods/`) does what is the same for all, and never names a mod:

| File | Job |
|---|---|
| `host.js` | List, ON test, OFF, Reset, help, the picture from before |
| `panel.js` | The tabs inside an open mod, closing a mod with nothing done |
| `controls.js` | One slider, menu, tick box or text field, always made the same way |
| `hd.js` | The HD version |

The picture tools (zoom, move, ⬚ crop, turn, mirror, ◐) are not part of a mod: `src/core/framing.js`, `src/app/stage.js`. Undo is not either: `src/app/undo.js`.

The 11 BETA generators (Calendar, Bingo, Badge…) share one builder, `src/mods/generators/kit.js`: `defineGen({id, icon, name, desc, controls, render})`.

## 2. `defineMod`: every field

| Field | Needed | Meaning |
|---|---|---|
| `id` | yes | Folder name. Small letters, numbers, dashes. Never changes |
| `card` | yes | Id of its card, `tab<Name>Card`. Never changes: saved settings and kits use it |
| `icon`, `name`, `desc` | yes | Tile and Mod Store |
| `family` | yes | `make` · `transform` · `shape` · `experience` · `root` · `diy` (`look` and `store` are ours) |
| `panel` | yes | The card's HTML. Our own text only, never something a person typed |
| `on` | if it changes the picture | `() => true/false`: is it changing the picture now? |
| `off` | no | Undo what only this mod knows. The host then puts the photo back. Return `'done'` if the mod did everything |
| `idle` | no | `() => true` when nothing was done yet. Opened, looked, closed = OFF |
| `reset` | if it keeps work | Forget all work (Reset button, app start) |
| `ownPicture` | no | `false` = OFF does not touch the picture (Frame, Strip, Paper) |
| `tabs` | should | Which control goes in which tab, §3 |
| `root`, `stay`, `home` | no | Where the controls are, ids that stay out of the tabs, another place on the page than `#tabGrid` |
| `help` | should | `() => ({t, what, pic, ideas})` for the ? |
| `sizes` | yes | `['sd']` or `['sd', 'hd']`. Be honest |
| `hdLive` | with `'hd'`, live effects only | §4 |
| `beta` | no | Shows BETA |

## 3. Tabs: the same order in every mod

`Start · Photos · Pages · Text · Paint · Edit · Style · Subject · Background · Adjust · Finish · More`. Use only the ones you need, never another name (`tests/t35.js`).

```js
tabs: {Photos: 'btnXyzAdd xyzList', Style: 'xyzMode ~chips', Adjust: '=Picture_A xyzSize ^xyzTurn'}
```
`name` = that control with its label · `^name` = the whole row it sits in · `~class` = first element with that class · `=Some_text` = a small title. A control you forget lands in **More** and the test fails.

## 4. SD and HD

SD is today's picture, exactly. HD is the same mod with the same settings, made again from the whole photo (`ROADMAP.md` §4).
- Give the picture its recipe when you make it: `hdRecipe(canvas, side => biggerCanvas, input)`. The recipe keeps its **own** photo and settings. Never read the screen, `src` or `genPhoto()` inside it: by then the person may have another photo or mod.
- `hdLive(photo, side)` in `mod.js` for an effect that redraws all the time (Sketch).
- Nothing longer than `side`: phones cannot hold bigger pictures.
- A recipe is not saved. A picture loaded from the Roll after a restart is exported at the size it has.
- Sizes in the code are for the SD width; multiply them by (HD width ÷ SD width), or HD looks finer than SD.
- **Easiest way:** `xyz = hdFn(xyz)` around a function that draws on canvases, or `hdDraw(() => …)`: the drawing steps are remembered and drawn again bigger (`src/core/hd-canvas.js`). Work on single dots (`getImageData`) needs `hdPixels(canvas, [inputs], (out, datas, w, h, k) => …)`, k = how much bigger.
- Now: every picture mod. `live: true` = made while printing or recording, no HD. `sizes: []` = makes no picture of its own (tests, settings).
- The switch is `hdOn()` (`src/app/hd-switch.js`), the premium rule `premium.can('hd')` (`src/core/premium.js`). A mod never asks for either.

### TRANSFORM mods stack
In the order they were switched on (`src/core/mods/stack.js`). Ask `STK.input('id')` for the picture to work on; null = the photo. Opening a mod must work on whatever is on the stage: never go back to the photo. A new shared-engine transform adds its ID and effect to `src/core/transform-engine.js`; the stack derives its `RUN`, `KEY` and `MODKEY` entries from `FOTITAS_TRANSFORM_IDS`. Other transform implementations still need explicit stack entries. `RUN` must give the same picture for the same input. OFF is a pause: `off()` of the mod is not called.

### Experimental shared-engine transforms (owner request, 2026-12-29)
The 20-mod Transform Lab batch uses one dependency-free canvas engine (`src/core/transform-engine.js`) so the same algorithms power both the app and `tools/transform-lab/`. Each mod still has its own folder and `mod.js`; it calls `defineTransformMod('<id>')`, which creates the normal `defineMod` entry, controls and help. The shared engine IDs are registered into `KEY`, `MODKEY` and `RUN` by `src/core/mods/stack.js`.

IDs: `riso`, `film-damage`, `stipple`, `glitch`, `pixel-sort`, `datamosh`, `displace`, `linocut`, `posterize`, `mosaic`, `moire`, `topography`, `slice`, `stereogram`, `cellular`, `voronoi`, `flow-field`, `ascii`, `droste`, `noise-lab`.

All have Strength / Scale / Variation controls and deterministic output for the same source and settings. The app reads restored control values when rebuilding a transform. HD recipes rerender from the full source and cap the transform canvas at 1600 px on the long edge for memory and phone performance. The test bench calls `FOTITAS_TRANSFORMS.apply(id, image, settings)`; the app calls `FOTITAS_TRANSFORMS.make(id, image)` so its existing HD recipe is attached to the transformed picture. They remain experimental until real-device and thermal-print review.

### ON / OFF of the other mods
OFF keeps the picture, ON puts it back (`modSet` in `host.js`) until another photo comes. A mod without its own picture gives `again()`. SHAPE mods exclude each other (`modShapes`).

### Several prints from one touch
`printPlan(() => mine ? {wait, feed, jobs: [{name, make, speed?, power?, soft?}]} : null)` (`src/core/print-plan.js`). Never call a printer yourself.

### A picture in colour
`src.inColor = true`: the stage and the export keep the colours. `src.bypass = true`: it is already dots, the Look is skipped.

## 5. The rules

1. **Open = ON** when it can work on the current picture. If it first needs something (two photos, a tap), its first action switches it on.
2. **OFF = the photo from before**, with its own zoom, crop and turn. Settings stay.
3. **Reopen after OFF = ON again.** So does moving any of its controls.
4. **✕ is not OFF.** Closing keeps the mod working. Only a mod with nothing done (`idle`) goes off.
5. **An open mod shows only ✕.** The ON button is on its tile. No zoom or size of its own.
6. **Reset and start = OFF.** Do nothing while `window.fotQuiet` is in the future.
7. **Its own state only**, in one object. Never another mod's, never a printer, never the internet.
8. **Undo works inside it.** Work that is not a field (paint, frames, slots) needs an entry in `MADE` in `src/app/undo.js`.
9. **Every visible word has French and Spanish.** No new library, upload or service without the owner's yes.
10. **Reuse first**: look in `MOD-KIT.md` before writing a helper. Global names must be new (`scripts/dup-globals.mjs`).

## 6. New mod: copy this

```js
/* src/mods/xyz/mod.js */
defineMod({
  id: 'xyz', card: 'tabXyzCard', icon: '✨', name: 'Xyz', desc: 'One short line', family: 'transform', sizes: ['sd', 'hd'],
  on: () => !!(src && src.mod === 'xyz'),
  tabs: {Style: 'xyzPower'},
  panel: String.raw`<div class="card tab-card" id="tabXyzCard">
  <button type="button" class="tab-toggle" data-target="tabXyzBody"><span class="chev">✨ Xyz</span></button>
  <div class="tab-body" id="tabXyzBody" hidden>
    <label class="sl">Power <b id="xyzPowerV">50</b><input id="xyzPower" type="range" min="0" max="100" value="50"></label>
  </div>
</div>`
});
```
```js
/* src/mods/xyz/xyz.js */
'use strict';
function xyzPicture(photo, power){ const c = fitCanvas(photo, 4096); /* draw on c, sizes as parts of c.width */ return c; }
function xyzApply(){
  if(window.fotQuiet && Date.now() < window.fotQuiet) return;            // rule 6
  const photo = genPhoto(), power = +$('xyzPower').value; if(!photo) return;
  const c = hdRecipe(xyzPicture(fitCanvas(photo, 1000), power), side => xyzPicture(modPicture(photo, side), power)); src = {el: c, w: c.width, h: c.height, mod: 'xyz'}; draw(); }
$('xyzPower').addEventListener('input', () => { $('xyzPowerV').textContent = $('xyzPower').value; xyzApply(); });
document.querySelector('#tabXyzCard > .tab-toggle').addEventListener('click', () => setTimeout(() => { if($('tabXyzCard').classList.contains('open') && !modOnMap().tabXyzCard()) xyzApply(); }, 40));
addModSwitch('tabXyzCard');
```
Then two lines in `index.html` (`mod.js` with the other `mod.js` files, the code after `legacy/`), `node scripts/verify-split.mjs --stamp`, the words in `i18n/data.js`.

## 7. Checks

| Command | What | When |
|---|---|---|
| `node tests/t35.js index.html` | Contract, tabs, ON / OFF / Reset, SD = HD, files from people | CI |
| `python3 tests/e2e_mods.py` | Open, OFF, reopen, slider, Reset in Chrome. Mods that need input are in `NEEDS_INPUT` | CI |
| `python3 tests/walk_mods.py [id…]` | Touches **every** control of a mod and lists the ones that do nothing | by hand, after changing a mod or the host |
| `node tests/t23.js`, `t34.js` | Translations, undo | CI |

## 8. Not mods, though they have a card

Paper & labels (print setting), Connect your own printer, Fonts, My skin, DIY and the Mod Store use the same host for now. They move out later (`ROADMAP.md` §3).
