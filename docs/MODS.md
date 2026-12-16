# Mods: the contract every mod follows (V1.8.4, 2026-12-14)

Owner request (2026-12-14): every mod must be **consistent**. It works on its own and does not break other mods. It behaves the same way as the other mods, and it is checked every time someone changes it. Mods are treated as separate units with the same structure, each listed on its own.

This file is for anyone (person or AI) who adds or changes a mod. `docs/MOD-FORMAT.md` is a different thing: the `.fotitas` format for DIY mods.

## 1. What a mod is

A mod is one card in `#tabGrid` (`<div class="card tab-card" id="tab<Name>Card">`) plus its code. Each mod has:

| Part | Where | Required |
|---|---|---|
| Card + settings | HTML, `id="tab<Name>Card"`, body `id="tab<Name>Body"` | yes |
| Store entry | `MODS` list: `{id, icon, name, desc, cat}` | yes |
| Category | `cat`: `make` · `transform` · `shape` · `experience` · `root` · `diy` (+ `beta: true`) | yes |
| ON test | `MOD_ON[id] = () => true/false` (is it changing the picture right now?) | yes, if it changes the picture |
| OFF | handled in `modOff(id)`: back to the picture from before | yes, if it has an ON test |
| Its own state | one object (e.g. `MF`, `SS`, `VID`), never loose globals | yes |
| Reset | `allModsOff()` clears its state | yes |
| Help | `HELP[id]` text for the **?** | should |
| Translations | FR + ES for every visible string (`tests/t23.js`) | yes |

## 2. The rules (what "consistent" means)

1. **Open = ON.** If the mod works on the current picture, opening it switches it on. If it first needs something from you (two photos, a capture, a frame choice, a label size, painting), it shows its tools, and its first action switches it on.
2. **OFF = back to before.** The green switch, or the mod's own Off button, puts back the picture you had before. Nothing from the mod is left on the stage.
3. **Reopen after OFF = ON again.** There is always a way back on. Moving any of its controls while it is open also turns it back on.
4. **Closing ≠ OFF.** Closing the card keeps the mod working and shows the green ON switch.
5. **Reset and start-up = OFF.** `Reset` and every app start leave every mod off. Re-firing sliders (Reset does it to show default values) must not switch a mod on: every apply function returns early while `window.fotQuiet` is in the future.
6. **Its own state only.** A mod never changes another mod's state. It works from the original photo (`lastPlainSrc` / its base), not from the previous mod's result, unless it is a TRANSFORM in a stack (see the pipeline in `docs/ROADMAP.md`).
7. **No surprise scroll, no layout jump.** Opening a mod never moves the other tiles. Rebuilding a list keeps the page where it is (`keepScroll`).
8. **Saves its work.** The session save (every 5 s) keeps the picture, the form values and the open cards. A mod that keeps extra pictures (like Short story or Video) keeps them in its own object or its own IndexedDB store.
9. **Translatable, safe.** Every visible string needs a French and a Spanish line. No uploads, no outside services, no new library without the owner's OK.

## 3. Checks (run them after every change to a mod)

- `python3 tests/e2e_mods.py` (real headless Chrome). For every mod with an ON switch it does: open → ON? · OFF → off? · reopen → ON? · move a slider → still ON? · Reset → off?
  - Mods that need input first only have to pass OFF and Reset. They are listed in `NEEDS_INPUT` in the test.
  - V1.8.4: 23/23 mods pass.
- `node tests/t23.js index.html` checks the translations.
- Full suite before a release: `cd tests && npm test`.
- A new mod adds itself to `MODS`, `MOD_ON` and, if it needs input first, to `NEEDS_INPUT`.

## 4. Template (copy this for a new mod)

```html
<div class="card tab-card" id="tabXyzCard">
  <button type="button" class="tab-toggle" data-target="tabXyzBody"><span class="chev">✨ Xyz</span></button>
  <div class="tab-body" id="tabXyzBody" hidden> … controls … </div>
</div>
```
```js
const XYZ = {on: false, reset(){ this.on = false; }};          // its own state
function xyzApply(quiet){
  if(window.fotQuiet && Date.now() < window.fotQuiet) return;  // rule 5
  const c = /* build a canvas from the photo */;
  src = {el: c, w: c.width, h: c.height, mod: 'xyz', keepView: !!quiet}; draw();
}
MODS.push({id: 'tabXyzCard', icon: '✨', name: 'Xyz', desc: '…', cat: 'transform'});
MOD_ON.tabXyzCard = () => !!(src && src.mod === 'xyz');      // rule 1
addModSwitch('tabXyzCard');
document.querySelector('#tabXyzCard > .tab-toggle').addEventListener('click', () => setTimeout(() => {
  if($('tabXyzCard').classList.contains('open') && !MOD_ON.tabXyzCard()) xyzApply(true);   // rules 1 and 3
}, 40));
// rule 2: generated pictures go back to the photo in modOff() (add 'xyz' to the "made" list there)
// rule 5: add XYZ.reset() to allModsOff()
```

## 5. Proposal: mods as separate files (needs the owner's OK)

The app is one `index.html` on purpose (AGENTS.md). For now each mod is a separate *unit inside* the file: its own card, its own state object, its own `MODS` / `MOD_ON` entries and its own block of code with a header comment.

The next step, when the build is split for the App Store / Google Play port (`docs/STORE-PORT.md`), is one file per mod, `mods/<name>.js`, with this same contract and a manifest (`mods/index.json`). This is written in `docs/ROADMAP.md` and needs a decision before anyone starts it.

## V1.9.0 additions (2026-12-15)
- OFF keeps the mod's settings. Frame: OFF hides frame / stamp / caption and remembers them; reopening Frame brings them back if nothing else was set. Paper & labels: OFF = continuous roll, nudges / margin / darkness / zoom kept.
- Sticker: opened and closed with no change → OFF (the photo stays). Any change → stays ON like every mod.
- Order on screen: MAKE · TRANSFORM · SHAPE · EXPERIENCES · ROOT (dividers, `modOrder()`), BETA mods inside their family.
