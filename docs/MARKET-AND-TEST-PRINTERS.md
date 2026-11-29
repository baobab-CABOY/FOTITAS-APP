# FOTITAS: test printers to buy, market size, pricing and earnings

Date: 2026-11-29. Linked from `docs/ROADMAP.md` and `README.md`.
**Read this first:** no public source gives unit sales per mini-printer model, and none gives how many people use third-party apps. Sourced numbers are marked with a link. Everything else is **my estimate**, with the assumption written next to it, so you can change it.

## 1. What to buy (6 printers, about $150)

Chosen so every driver in MULTI 0.2 meets at least one real unit. Prices are from listings I found, or my estimate where marked.

| # | Buy | Tests driver | Price | Why this one |
|---|---|---|---|---|
| 1 | **Phomemo T02** (or M02 Pro) | `m02x` | about $22-24 [(eBay)](https://www.ebay.com/shop/phomemo-mini-printer); M02 Pro about $41 [(SaleHoo)](https://www.salehoo.com/trends/portable-photo-printer) | Phomemo is the best-tracked brand in the pocket-photo class. You already own an M02X, so this checks the family across a second model. |
| 2 | **MXW01 cat printer** (the one you probably have as the C9) | `mxw01` | about $10-20 (my estimate; one dropship listing shows $8.93 [(SaleHoo)](https://www.salehoo.com/trends/portable-photo-printer)) | AliExpress lists "mxw01 printer" among its most searched printer terms [(AliExpress wiki)](https://www.aliexpress.com/s/wiki-ssr/article/dos-printer). |
| 3 | **GB03 (or GB01/GT01) cat printer** | `gb0x` | about $10-20 (my estimate) | The original cat design. It uses a different protocol from the MXW01, so it needs its own unit. |
| 4 | **Phomemo M110** | `m110` | $34.99, about 1K units/month on Amazon US [(ASINsight)](https://www.asinsight.com/report/US/phomemo-printer) | Same brand as #1 but a label printer with a different header. |
| 5 | **Niimbot D11** | `niimbot` | about $24 [(eBay)](https://www.ebay.com/itm/405861847719); over 6,000 units/month claimed [(Accio)](https://www.accio.com/business/niimbot-d11-vs-d110) | Niimbot calls itself the largest portable label-maker brand in China [(MWC listing)](https://www.mwcbarcelona.com/exhibitors/26841-wuhan-jingchen-trade-co-ltd). D11 is a 96 px head, so it also tests the width-fit code. |
| 6 | **GOOJPRT PT-210 or Xprinter 58 mm BLE** | `escpos` | about $20-30 (my estimate) | Stands in for the long tail of generic ESC/POS receipt minis. Confirm it is the BLE version, many are Classic-only. |

Optional later: a Niimbot **B21** (384 px head) and an **X6/X6h** cat printer (very common on AliExpress [(AliExpress wiki)](https://www.aliexpress.com/s/wiki-ssr/article/mini-mini-small-printer)).

**Coverage claim, honestly:** I cannot prove "80%". The six cover the three families I can name as the biggest: Phomemo, cat generics, and Niimbot, plus the ESC/POS tail. My guess is 70-85% of the **Bluetooth-LE-reachable** mini printers. **Peripage and Paperang are not in the 80%**: they are Classic Bluetooth only, which a browser cannot use (see `PRINTER-PROTOCOLS.md`). Skip buying them until the ESP32 bridge exists.

**Not in the buy list:** Fichero/AiYin and MakeID (the drivers are stubs), Instax and ZINK (later phases).

## 2. How many printers are sold and in use

| Figure | Value | Source / basis |
|---|---|---|
| Mini label printers sold, 2025 | **12 million units**, average price $39, market $458M | LP Information via [MarketResearch](https://www.marketresearch.com/LP-Information-Inc-v4134/Global-Mini-Label-Printer-Growth-43292464) |
| All portable printers produced, 2024 | about 17 million units, average $105 | QYResearch via [GII](https://www.giiresearch.com/report/qyr1860016-portable-printers-global-market-share-ranking.html) (includes much larger devices) |
| Portable printer market, 2025 | $1.5B, thermal share 61.6% | [Grand View Research](https://www.grandviewresearch.com/industry-analysis/portable-printer-market-report) |
| Pocket "cat" / photo-sticker minis sold per year | **4-8 million** | **My estimate.** No source found. Reasoned from marketplace volume (Phomemo alone shows tens of thousands of listings' sales per month across brands) and the label figure above. |
| Total mini thermal Bluetooth printers sold per year (label + cat) | **about 16-20 million** | 12M sourced + 4-8M estimated |
| In circulation (3-year life assumed) | **about 50-60 million**, plausible range 30-80 million | 16-20M × 3 years, my estimate |

Treat the circulation figure as order-of-magnitude only.

## 3. How many people could realistically want FOTITAS

FOTITAS is a **photo and creative** app (dithering, strips, posters, BETA lab). It is not a label designer, so I count mainly the photo-class minis (cat + Phomemo photo models), not the Niimbot-style label users.

| Step | Count | Assumption |
|---|---|---|
| Photo-class minis in use | 12-24 million | 4-8M/yr × 3 years |
| Owners who would ever look for a third-party app | 2-5% → **0.25-1.2 million** | Free vendor apps exist and are enough for most owners. Only tinkerers, creators and zine/sticker fans search further. |
| Who actually find FOTITAS in year 1 (no marketing budget) | **about 0.5-4%** of that group → **roughly 2,000-40,000 people** | Organic: Reddit, YouTube, Instagram, Hackaday-type posts |
| Of those, can run it | iPhone needs Bluefy (free App Store app [(App Store)](https://apps.apple.com/app/id1492822055)); Android Chrome works directly | Bluefy is a real friction step: it shrinks iPhone conversion |

Notable: an App Store extension called WebBLE brings Web Bluetooth to Safari on iOS 26 [(App Store)](https://apps.apple.com/lt/app/ioswebble/id6761301368). If that spreads, the web app stops needing Bluefy. I have not tested it.

## 4. Price points and earnings estimates

### Fees (sourced)
- Apple: 15% under $1M annual proceeds (Small Business Program), 30% otherwise; $99/year developer fee [(Paddle)](https://www.paddle.com/blog/app-store-fees).
- Google Play: I recall 15% on the first $1M and a $25 one-time fee; **not verified here**.
- Web: payment processor only. I assume about 7% all-in, including fixed fees on small sales.

### What is realistic to charge
These apps compete with **free** vendor apps and free open-source tools, so willingness to pay is low.

| Channel | Price I would try | Model |
|---|---|---|
| Web app (Bluefy / Chrome) | **$6 one-time**, or free with a "pro unlock" | Payment link; no store, no review |
| iOS App Store | **$4.99 one-time** | Needs a native wrapper (see risks) |
| Google Play | **$3.99 one-time** | Android buyers skew toward cheap AliExpress printers |

### Year-1 scenarios (my model, not forecasts)
Net of fees, before any marketing spend. Formula: visitors or installs × paying share × price × (1 − fee).

| Channel | Low | Mid | High |
|---|---|---|---|
| Web: visitors / paying / net | 2,000 / 1.5% / **$167** | 10,000 / 3% / **$1,674** | 40,000 / 4% / **$8,928** |
| iOS: installs / paying / net | 5,000 / 2% / **$424** | 20,000 / 4% / **$3,393** | 80,000 / 6% / **$20,359** |
| Android: installs / paying / net | 8,000 / 1.5% / **$407** | 30,000 / 3% / **$3,052** | 120,000 / 4.5% / **$18,314** |
| Developer fees | -$124 | -$124 | -$124 |
| **Total** | **about $870** | **about $8,000** | **about $47,000** |

Reading it: the **mid** case is a side income of a few thousand dollars a year, and the **low** case does not cover your time. The high case needs a viral moment or a creator partnership.

### Order to launch (as you asked)
1. **Web app now** (already live on GitHub Pages). Zero store fees, fastest feedback, and the 6 test printers get verified here first.
2. **App Store second.** Only after hardware tests pass and the web app shows real users.
3. **Android third.** Cheapest to ship (a Chrome-based wrapper keeps Web Bluetooth), lowest price per user.

## 5. Risks that change the numbers

- **iOS App Store needs real work.** An in-app web view does not provide Web Bluetooth, which is why Bluefy exists. The store version needs a native Bluetooth bridge behind the same drivers (my understanding; not verified for iOS 26). Apple can also reject apps that are only a web wrapper.
- **Protocols unverified.** Until the six printers print correctly, any paid release would sell something that may not work. Do not charge before verification.
- **Competition from free:** vendor apps, Fun Print, Tiny Print and open-source tools all cost nothing.
- **Vendor changes:** firmware updates can break reverse-engineered protocols (the dev notes already mention variant quirks).
- **Consumables are the real money in this market:** label and paper sales dwarf app income. An affiliate link to paper rolls may earn more than the app itself. I have no data on affiliate rates.

## 6. Next steps

1. Buy printers 1-6; paste the dry-run logs, then real-print results, per printer.
2. Fix drivers from the logs; mark verified ones in `docs/PRINTER-PROTOCOLS.md`.
3. Only then decide on pricing and the store wrappers.
