# Illustration and sticker asset sources

Research snapshot: 2026-11-30. Goal: printable black-and-white outline art for FOTITAS, with cute, useful, playful and funny subjects. Prefer SVG so the app can rasterise artwork to the printer's native width.

## Best source libraries

| Source | License / commercial use | Fit for FOTITAS | Notes |
|---|---|---|---|
| [Open Doodles](https://www.opendoodles.com/) | CC0; creator explicitly allows copying, editing, remixing and commercial use | **Excellent for playful / funny people** | Hand-drawn doodle character scenes; not all are isolated sticker-like objects. |
| [Open Peeps](https://www.openpeeps.com/) | CC0; official site explicitly says commercial and personal use | **Excellent for character builder / people stickers** | Mix-and-match vector parts, expressions, poses, clothing and accessories. |
| [Tabler Icons](https://github.com/tabler/tabler-icons) | MIT; commercial use and redistribution permitted with license notice | **Excellent for useful everyday symbols** | Thousands of consistent outline SVGs; simple strokes suit thermal output. Choose the outline folder, not filled icons. |
| [Lucide](https://github.com/lucide-icons/lucide) | ISC; commercial use permitted; retain copyright/license notice when redistributing | **Excellent for clean utility icons** | 2,000+ consistent outline SVGs; more functional than cute. |
| [Bootstrap Icons](https://icons.getbootstrap.com/) | MIT; commercial use permitted with license notice | **Good for useful symbols** | Large SVG icon set, but mixed visual styles/filled variants; select outline-like designs manually. |

## Important licensing exclusions / cautions

- **Absurd Design free resources are not suitable for a commercial app bundle under the free terms checked:** the free license restricts use to non-commercial purposes and requires attribution. Do not ship these in a paid app or commercial asset pack unless separately licensed.
- Avoid treating every result on SVGRepo, Freepik, Flaticon, The Noun Project, Pixabay or Wikimedia Commons as one blanket license. Verify the exact asset's license and whether redistribution inside an app is allowed. "Free download" does not automatically mean free commercial redistribution.
- MIT / ISC are permissive open-source licenses, not public-domain/CC0. Keep the relevant license and copyright notices in the distributed app's third-party notices. CC0 is the closest match to "no attribution / no copyright restrictions".
- For a curated app collection, prefer assets with explicit permission to redistribute as part of a software product; check whether standalone resale or redistribution as an asset pack is restricted.

## Thermal-print selection rules

1. Prefer monochrome SVG paths with no gradients, shadows, transparency tricks or tiny enclosed gaps.
2. Render to the printer's actual width (e.g. 384 px on 48 mm-class devices) and inspect at physical print size.
3. Use black strokes on white/transparent background; simplify dense scenes and increase stroke weight for small prints.
4. Store source URL, author, exact license, date checked and local filename in a machine-readable manifest.
5. Keep third-party assets in separate folders from original FOTITAS artwork; never imply a third-party set is original FOTITAS art.

## Included starter pack

A separate downloadable starter ZIP was generated for this session: **100 original outline SVG doodles**, grouped by cute, funny, useful, food, things, gestures, symbols and original themes. The pack includes a CC0 dedication, README and CSV catalog. These are original generated starter assets, not files downloaded from the external libraries above. The ZIP is delivered in the chat and is not committed to this repository.

## Sources checked

- Open Doodles official license/about: https://www.opendoodles.com/about
- Open Peeps official site: https://www.openpeeps.com/
- Tabler Icons repository / license: https://github.com/tabler/tabler-icons
- Lucide repository / license: https://github.com/lucide-icons/lucide
- Bootstrap Icons: https://icons.getbootstrap.com/
- Absurd Design free license (commercial restrictions): https://absurd.design/freelicense

## Next step

Build a second, separately tracked third-party pack by downloading selected source assets from Tabler/Lucide and Open Doodles/Open Peeps, preserving each upstream license file and an attribution manifest. Do not include these in the app bundle until the individual assets have been inspected at thermal size and redistribution terms confirmed.
