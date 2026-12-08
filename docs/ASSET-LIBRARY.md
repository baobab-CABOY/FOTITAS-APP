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

The source libraries and licenses have been researched. This repository change adds a reproducible downloader and source/rights documentation. The execution environment used for this session cannot fetch external binary archives, so the full upstream third-party collections have **not** been downloaded or committed by this change. Run the script in an internet-connected checkout to vendor them. Do not describe the full third-party library as bundled until that step completes.
