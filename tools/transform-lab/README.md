# FOTITAS Transform Lab

A tiny local browser bench for the 20 experimental TRANSFORM mods.

## Run it

From the repository root:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000/tools/transform-lab/](http://localhost:8000/tools/transform-lab/).

Upload any local image. Choose a transformation, adjust Strength / Scale / Variation, then save the PNG. The browser processes the image locally; the photo is not uploaded.

## Reuse in FOTITAS

- Shared algorithms and API: `src/core/transform-engine.js`
- Built-in registrations: `src/mods/<id>/mod.js`
- TRANSFORM stack integration: `src/core/mods/stack.js`
- The app and this bench both call `FOTITAS_TRANSFORMS.apply(id, image, settings)`.
- The app calls `FOTITAS_TRANSFORMS.make(id, image)` to attach an HD recipe.

The engine has no third-party dependencies and knows nothing about printers, accounts or the FOTITAS screen. Keep those boundaries when reusing it in another app.

## Current limits

This is an experimental first implementation, not a print-quality sign-off. Effects are deterministic for the same image and settings. The 20 algorithms are canvas-based; their speed and visual quality still need review on real iPhones and on thermal paper. Riso's red/black plate simulation is a preview, not a claim about any printer's colour capability.
