# Mod kit: the functions every mod may use

Look here before writing a helper. All are global functions of the page; none belongs to one mod. Contract: `MODS.md`.

## Pictures

| Function | File | Does |
|---|---|---|
| `genPhoto()` | `generators/kit.js` | The person's photo as they see it (crop, turn), without any mod. `null` if there is none |
| `fitCanvas(el, max)` | `core/shared.js` | Picture, video or canvas → new canvas, at most `max` on the long side, never enlarged |
| `modPicture(el, side)` | `core/mods/hd.js` | Same, with the memory limit of phones |
| `hdRecipe(canvas, make, input)` | `core/shared.js` | Says how to make this picture again in HD (`MODS.md` §4) |
| `mk(w, h)` | `core/lab-kit.js` | Empty canvas |
| `genCv(w, h)` | `generators/kit.js` | White canvas, black pen |
| `genCover(x, img, X, Y, w, h)`, `cover(x, img, X, Y, w, h)` | `generators/kit.js`, `core/lab-kit.js` | Fill a box with a picture, cut what is over |
| `scaleTo(c, maxW)` | `core/lab-kit.js` | Make smaller by width |
| `monoToCanvas({mono, w, h})` | `core/shared.js` | Printer dots → canvas |
| `gridSheet(frames, cols, labels)` | `core/lab-kit.js` | Several pictures on one sheet |
| `pick(many, cb)`, `fileToCanvas(f)` | `core/lab-kit.js` | Ask for photos, get canvases |

## Put it on the stage

```js
src = {el: canvas, w: canvas.width, h: canvas.height, mod: 'xyz'}; draw();   // your picture is the picture now
modOff('tabXyzCard');                                                        // the photo from before comes back
scrollToStage(); log('Done', 'ok'); toast('A short message');
```
`src.keepView = true` keeps the zoom when you only made the same picture again. Zoom, crop and turn need nothing from you.

## Controls

```js
const size = modControl({type: 'range', label: 'Size', min: 1, max: 9, value: 3}, v => xyzApply());
box.append(size.el);   size.get();   size.set(5);
modControl({type: 'select', label: 'Style', options: [['a', 'Soft'], ['b', 'Hard']], value: 'a'}, f);
modControl({type: 'check', label: 'Lines', value: true}, f);     // also 'text' and 'area'
```

| Function | Does |
|---|---|
| `pillBtn(text, cls)` | Round button |
| `armed(button, 'Sure?', fn)` | Second tap needed before something that cannot be undone |
| `addModSwitch(card)` | The ON button on the tile |
| `iconLibOpen(cb)` | Icon library; `cb` gets the choice |
| `thumbs(list, boxId, onDelete)` | Row of small pictures with ✕ |

## Draw

| Function | File | Does |
|---|---|---|
| `shapePath(x, shape, X, Y, w, h)`, `heartPath`, `star5`, `bow`, `daisy` | `core/shapes.js` | Shapes to fill or cut out |
| `coverInto(x, img, X, Y, w, h)` | `core/shapes.js` | Same idea as `cover`, inside a shape |
| `FQR`, `fqrDraw(x, text, X, Y, size)`, `FBAR` | `core/codes.js` | QR and bar codes |
| `genWrap(x, text, X, y, maxW, line)` | `generators/kit.js` | Text on several lines |
| `genFont(px)` | `generators/kit.js` | The app's font at that size |

## Always the same result

`genRnd(seed)`, `rnd(seed)`, `genShuffle(list, random)`: chance from a saved number. Never `Math.random()` for a picture that must be made again.

## Words and limits

`T_('Text')` translates. `LOC()` = `en`, `fr` or `es`. `log(text, 'err')` for the console, `errStr(e)` for an error in plain words.

## Known doubles, to join later

`cover` / `genCover` / `coverInto`, `mk` / `genCv` / `mfCv`, `be_shapePath` / `shapePath`, `rnd` / `genRnd` do nearly the same. They stay apart for now because joining them moves pixels, and SD must stay exactly today's picture.
