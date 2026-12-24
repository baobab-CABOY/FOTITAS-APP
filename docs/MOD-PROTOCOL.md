# The protocol for mods: how people make their own (2026-12-24)

For the owner and for whoever builds the next step. The guide people give to their AI is `MOD-FORMAT.md`.

## 1. The idea in five lines

1. A person's mod is **a list of steps, never code**. FOTITAS has the tools; the file says which, in which order, with which settings.
2. So a mod can only change a picture. It cannot read photos, go online, see the account or touch the printer.
3. The file is small text that anybody can read, copy, change and share.
4. It gets the same screen as our own mods: same tabs, same sliders, same ON, same ✕, same undo.
5. More power comes from **adding tools to the menu**, checked by us, not from letting code in.

## 2. Why never code

| Reason | Detail |
|---|---|
| Apple | Rule 2.5.2: an app may not download code that adds or changes features. Rule 4.7 allows small web apps and plug-ins, but then we answer for every one: a list of all of them with links, age limits, a yes for each piece of data, moderation |
| Safety | Code from a stranger next to someone's photos and printer needs a sandbox we would have to defend for ever |
| It keeps working | A list of steps made today runs in 5 years, on Android, or in another app |
| People | "Darker, more grain, title below" is a list of steps. Any AI can write it, and a person can read it |

Source: App Store Review Guidelines, developer.apple.com/app-store/review/guidelines (read 2026-12-24). It is our reading, not Apple's approval.

## 3. Four levels

| Level | Who | What | State |
|---|---|---|---|
| 1. Kit | Everybody, one tap | Saves which of our mods and settings are on | works |
| 2. Effect | Anybody, with an AI or by copying one | Up to 40 steps and 8 controls | works |
| 3. Layout | Same | Places for photos and text, a frame, a repeat. Mural, cards, zine pages | designed, §7 |
| 4. Built-in mod | Developers, by pull request | Code in `src/mods/<id>/`, read and tested by us, comes with an app update | works, `MODS.md` |

A good level 2 or 3 file can become a new step in the menu, with the author's name. That is how the menu grows.

## 4. The file: `openmod/1`

FOTITAS reads two formats. Old files (`"fotitas_mod": 1`) load for ever. New ones have a header that other apps can read too:

```json
{
  "format": "openmod/1",
  "kind": "effect",
  "id": "ana/zine-xerox",
  "version": "1.0.0",
  "basedOn": "leo/copy-shop@1.2.0",
  "name": {"en": "Zine Xerox", "fr": "Zine photocopie"},
  "desc": {"en": "A copy of a copy."},
  "icon": "📠",
  "author": "Ana",
  "license": "CC-BY-4.0",
  "needs": {"photos": 1, "steps": ["contrast", "noise"], "tools": []},
  "output": "color",
  "sizes": ["sd", "hd"],
  "controls": [{"id": "grain", "type": "slider", "label": {"en": "Grain"}, "min": 0, "max": 80, "value": 30}],
  "body": {"steps": [{"op": "contrast", "amount": 40}, {"op": "noise", "amount": "$grain"}]},
  "assets": []
}
```

| Rule | Why |
|---|---|
| `needs` is read first. Something missing → "This mod needs …", nothing runs | Never a wrong picture |
| A step never changes its meaning. New behaviour = new step name | Old mods keep their picture |
| Sizes in pixels mean "for a picture of 1,000 px" | Same picture in SD, HD and other apps |
| Chance has a `seed` | Same picture every time |
| Unknown words in the header are ignored, unknown steps are refused | Room to grow without surprises |
| FOTITAS-only extras go under `"x-fotitas"` | The rest stays universal |

Read today: `kind: effect`, one photo, no `assets`, no `tools`. The rest gets a plain refusal.

## 5. The sandbox

| Limit | Value |
|---|---|
| File | 64 KB of text |
| Steps / slow steps / controls | 40 / 12 / 8 |
| Picture | 1,000 px in SD, 1,000 to 2,000 px in HD (fewer with many or slow steps, so a phone does not freeze) |
| Text from the file | Shown as words, never as HTML; `<` and `>` removed |
| Numbers | Pushed back into the allowed range |
| Steps | Only names from our menu; anything else refuses the file |

There is no `eval`, no web address, no script anywhere in the path. `tests/t35.js` feeds broken and nasty files to the reader.

## 6. How it all works together

```
photo → MAKE → TRANSFORM → SHAPE → crop, turn → look → frame → strips → paper
          one    one now      one     same for all      the picture engine
```
- Every mod, ours or a person's, is the same thing to the host: **picture in, settings, picture out**.
- The host gives it ON / OFF, undo, tabs, SD / HD, translation of names, and the crop tools.
- **Next: the recipe.** One list, `[{mod, version, settings}]`, saved with each Roll picture. It gives three things at once: several mods on top of each other, "make this again on another photo", and a Kit that is itself a file to share.

## 7. The next steps, in order

| # | Step | Result |
|---|---|---|
| 1 | Installed mods get their own tile in their family | A person's mod looks and opens like ours |
| 2 | **Remix** button on every mod file | Copy with a new `id`, `basedOn` filled in, author credited |
| 3 | A small builder on the phone: add a step, move its slider, save | No AI needed |
| 4 | Recipe (§6) | Mods on top of each other |
| 5 | `kind: layout` | Cards, posters, zine pages from people |
| 6 | Test pack: files with the picture they must give | Another app can prove it reads our mods |

New built-in work stays behind the App Store launch (`ROADMAP.md` stage 5).

## 8. Sharing, and what Apple asks for

Sharing exists in Community → 🧩 Mods. Apple's rule 1.2 for things people post, against what mods have now:

| Needed | Mods now |
|---|---|
| Filter for bad content | Word check in the app only. **To do:** on the server |
| Report button, answered quickly | **Missing on mod cards** |
| Block a person | **Missing for mods** |
| A way to contact us | yes |
| Age limit | 14+ for accounts |

Community is not in iPhone 1.0, so this is work for 1.1. Until then mods can be imported from a file.

Also:
- Selling mods: only through Apple's own purchase (3.1.1). Not planned.
- The name "Mod Store" and a shop-like page may be read as a second App Store (3.2.2). Calling it **Mods** is safer. Owner's choice.

## 9. Licences

The author picks one; Remix is offered only when it is allowed.

| Choice in plain words | Value |
|---|---|
| Do what you want | `CC0-1.0` |
| Use and change it, name me | `CC-BY-4.0` |
| Same, and share yours the same way | `CC-BY-SA-4.0` |
| Look, do not copy | `all-rights-reserved` |
