# FOTITAS illustration library

Last researched: 2026-11-30. Implementation branch: `feat/thermal-asset-library`.

## Goal

A locally bundled, offline-first library of monochrome, low-detail art for thermal printers. Target categories:

- **Kawaii:** cute animals, faces, hearts, stars and friendly characters.
- **Funny / weird:** monsters, aliens, odd expressions, visual jokes.
- **Useful:** everyday objects, tools, household items, travel and symbols.
- **Nature:** plants, flowers, insects, weather and landscapes.
- **Food:** snacks, fruit, drinks and meals.
- **Gestures / emotions:** hands, faces, moods and social signals.
- **Creative / original:** space, magic, camping, abstract and FOTITAS-original doodles.

## Sources and rights

| Source | License | Commercial use | Visual fit | Distribution notes |
|---|---|---:|---|---|
| [Open Doodles](https://www.opendoodles.com/) | CC0 1.0 | Yes | Loose, playful hand-drawn people and scenes | Official site exposes individual SVG/PNG downloads. Keep CC0 source note. |
| [Open Peeps](https://www.openpeeps.com/) | CC0 1.0 | Yes | Modular hand-drawn people, expressions, clothing and poses | Download via the official Download Library link. It redirects to Gumroad; complete its free download flow manually and place the archive in `assets/incoming/`. |
| [Tabler Icons](https://github.com/tabler/tabler-icons) | MIT | Yes | Excellent clean outline symbols; large everyday-object vocabulary | Package is vendored by the helper script. Preserve MIT license and copyright notice. |
| [Lucide](https://github.com/lucide-icons/lucide) | ISC | Yes | Consistent minimalist outline icons | Package is vendored by the helper script. Preserve ISC notice. |
| [Bootstrap Icons](https://icons.getbootstrap.com/) | MIT | Yes | Broad utility symbols | Included as a separate supplemental source. Many icons are filled silhouettes rather than outlines; do not mix them into the outline-first collection without review. Preserve MIT license. |

**Important:** “free for commercial use” is not the same as “public domain.” Open Doodles and Open Peeps are CC0; Tabler and Bootstrap are MIT; Lucide is ISC. Retain the upstream license/copyright files with any redistributed third-party assets. Do not remove or rewrite upstream notices.

## Download / build

Run from the repository root:

```bash
bash scripts/download-asset-library.sh
```

The script downloads current npm package releases for Tabler, Lucide and Bootstrap, preserves their license files, and downloads the individual Open Doodles SVGs linked from the official gallery. It then creates a local asset index. It does not silently alter third-party art.

**Open Peeps manual step:** visit [openpeeps.com](https://www.openpeeps.com/), use **Download Library**, complete the free download, and put the downloaded archive in `assets/incoming/`. Then rerun the script. The official download endpoint is a dynamic Gumroad flow and is not reliably automatable without completing that flow.

## Thermal selection policy

The full source libraries are reference pools, not a promise that every icon is suitable for thermal printing. The app should expose a curated subset:

1. Prefer transparent-background SVG with black strokes and no colour dependence.
2. Exclude filled-only icons from the outline collection; keep them in a separate supplemental folder.
3. Rasterise to the printer's actual width (384 px for the current 48 mm pipeline) and preserve aspect ratio.
4. At small print sizes, increase stroke width and remove tiny details / narrow gaps.
5. Inspect representative samples at physical print size on each supported printer.
6. Keep source filename, creator, source URL, SPDX license, package version and any conversion notes in the generated manifest.

## Existing original starter set

The original 100-doodle CC0 pack is delivered separately in the conversation ZIP. It is FOTITAS starter art, not third-party material. Keep it in its own `original-cc0/` folder when importing it into the app repository.

## Source verification

- Open Doodles official page and commercial-use statement: https://www.opendoodles.com/ (gallery says free for commercial and personal use, no credit required).
- Open Doodles CC0 explanation: https://www.opendoodles.com/about
- Open Peeps official page: https://www.openpeeps.com/ (commercial/personal CC0; download link is dynamic).
- Tabler official repository: https://github.com/tabler/tabler-icons (MIT; outline SVG folder).
- Lucide official repository: https://github.com/lucide-icons/lucide (ISC; 2,000+ SVG icons).
- Bootstrap official usage/download page: https://icons.getbootstrap.com/usage/ (release ZIP includes SVGs, license and README); repository: https://github.com/twbs/icons (MIT).

## Status / limitations

**2026-12-08:** the Tabler Icons outline set (v3.56.0, MIT, 3,839 icons, brand logos excluded) is vendored as `assets/tabler-thermal.json` with its licence in `assets/third-party/tabler/LICENSE`, and used by the BETA Art Library mod. The other sources are still only reachable through the downloader script.


The source libraries and licenses have been researched. This repository change adds a reproducible downloader and source/rights documentation. The execution environment used for this session cannot fetch external binary archives, so the full upstream third-party collections have **not** been downloaded or committed by this change. Run the script in an internet-connected checkout to vendor them. Do not describe the full third-party library as bundled until that step completes.
---

# Appendix: earlier research notes (from branch research/thermal-art-asset-library, archived 2026-12-08)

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
