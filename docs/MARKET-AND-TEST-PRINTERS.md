# FOTITAS market research, printer landscape and test plan

Research snapshot: 2026-11-29. Estimates are explicitly labelled. This document supersedes the earlier installed-base and revenue assumptions: public data does not support a precise global count of Bluetooth mini-printers or third-party-app users.

## 1. Product definition and niche

FOTITAS is a playful creative image-making studio for small printers. It turns camera photos, drawings, text and experiments into physical thermal-paper art: photo strips, zines, stickers, posters, receipts, collage and unusual visual output.

It is not primarily a label designer or a generic printer utility. The core promise is: **Make art with the little printer you already own.**

Problem solved:
- Manufacturer apps are generally built around basic operation of one brand/device family, not open-ended creative exploration.
- Printer ecosystems are fragmented; users encounter different apps, protocols and image-quality workflows.
- Owners may have a capable little printer but lack expressive tools, precise composition controls and experimental output.
- FOTITAS can combine a creative studio with a growing, evidence-based cross-brand compatibility layer.

First niche: artists, photographers, zine-makers, journalers, scrapbookers, crafters, educators and curious owners of pocket photo printers. Mini label-printer owners are an adjacent expansion market, not automatically part of the initial creative audience.

## 2. What market evidence exists?

No public source located provides audited worldwide shipments or installed units by exact model for Phomemo M02X, PeriPage A6, Paperang, cat printers, Niimbot D11/D110, etc. Amazon does not publish seller unit counts. Third-party estimates and marketplace counters are useful signals but not official manufacturer data.

### Public market context

| Evidence | Figure | Interpretation |
|---|---:|---|
| Global portable printer market, 2025 | US$1.5B | Grand View Research estimate; includes larger and commercial devices, not FOTITAS's addressable market |
| Thermal share of portable-printer revenue, 2025 | 61.6% | Same report; broad thermal segment |
| Phomemo Amazon US brand estimate, Oct 2026 | ~34,000 units/month | Brand-wide estimate includes paper, labels, accessories and multiple printers |
| Niimbot Amazon US brand estimate, Oct 2026 | ~57,000 units/month | Brand-wide estimate includes consumables and multiple printers |
| Niimbot B1 Amazon US estimate, Oct 2026 | ~5,300 units/month | Specific listing/model estimate |
| Niimbot D110 Amazon US estimate, Oct 2026 | ~4,400 units/month | Specific listing/model estimate |
| Phomemo M110 Amazon US estimate, Oct 2026 | ~1,000 units/month | Adjacent label-printer model, not M02X |
| AliExpress best-seller listing counters | D110 listings ~1.4k–13k+ sold; B1 ~8.3k–17k; cat minis ~8.1k; PeriPage A6 ~4.5k | Cumulative listing counters, not monthly sales or unique model totals; duplicate listings likely |

Sources:
- Grand View Research, Portable Printer Market: https://www.grandviewresearch.com/industry-analysis/portable-printer-market-report
- Ecominsights Phomemo brand profile: https://ecominsights.org/brands/phomemo/
- Ecominsights NIIMBOT brand profile: https://ecominsights.org/brands/niimbot/
- Ecominsights methodology (estimates, not Amazon-reported figures): https://ecominsights.org/methodology/
- AliExpress best-seller listing snapshot: https://tefgold.com/en/guides/label-printer-best-sellers

Do not add the Phomemo and Niimbot brand totals and call the result printer shipments: they include supplies and products outside the target segment.

## 3. Installed base and interested users: planning model

The ranges below are strategic assumptions, not externally verified facts. They are intentionally broader than the previous estimate.

| Layer | Planning range | Assumption |
|---|---:|---|
| Mini thermal Bluetooth printers in circulation, all types | 30–80M | Order-of-magnitude planning range using an assumed 2–4 year useful life and broad shipment context; includes many label devices |
| Photo/pocket creative-class printers in circulation | 10–25M | Estimated subset: pocket photo, cat-style and other small creative-capable devices |
| Owners who may actively seek third-party creative software | 200k–1.25M | 2–5% of photo-class base; most owners are satisfied with bundled apps |
| Potential paying niche over time | 10k–190k | 5–15% of the curious group; requires validation |

The installed-base model is not a claim that 10–25M photo-class printers have been counted. It is a range for planning. It should be replaced by better manufacturer shipment data or an owner survey if available.

### Audience priority

1. **Core:** artists, photographers, zine-makers, journalers, scrapbookers and crafters who want lo-fi physical output.
2. **Acquisition:** existing pocket-printer owners looking for better image quality, effects or creative freedom.
3. **Expansion:** teachers, workshops, creative facilitators and small businesses.
4. **Adjacent:** label-maker owners who value graphics and custom labels; not all will care about the creative proposition.

## 4. Printer families and model-level evidence

| Family / model | FOTITAS relevance | Public sales visibility | Current repo status |
|---|---|---|---|
| Phomemo M02 / M02S / M02X / T02 | Highest: pocket photo | Brand-wide Amazon estimate; model-specific public sales not reliably isolated | Owner reports M02X works; record exact version/log before marking verified |
| Generic cat / MXW01 / JEPEErbz C9 | High: pocket photo/sticker | Cumulative marketplace listing sales; no reliable model total | Owner reports C9 works; protocol details still need log evidence |
| GB01 / GB02 / GB03 / GT01 / YT01 and variants | High: pocket photo/sticker | Marketplace long tail; no dependable shipment totals | Driver implemented in MULTI, hardware unverified |
| PeriPage A6 / Paperang | High creative relevance | Marketplace demand signals exist; sales totals not established | Classic Bluetooth models may need ESP32/native bridge; not browser BLE |
| Niimbot D11 / D110 / D101 / B1 / B21 | Adjacent: labels and graphics | D110 and B1 have meaningful Amazon estimates | Driver implemented in MULTI, hardware unverified |
| Phomemo M110 / M120 / M220 | Adjacent: labels | M110 ~1k/month Amazon US estimate; model/listing variation | Driver implemented in MULTI, hardware unverified |
| Generic 58mm BLE ESC/POS | Adjacent: receipts, long prints, zines | Fragmented sellers; no useful single unit count | Driver implemented in MULTI, hardware unverified |
| Instax / HP Sprocket / ZINK | Later expansion; different print technology | Larger, distinct market | Not current thermal driver scope |

A sales estimator's brand total is not a model total. Marketplace "sold" badges are cumulative listing counters and may represent duplicate variants. Never extrapolate them into global installed bases without explicit assumptions.

## 5. Test-printer purchase plan

Existing owner-reported units first; purchase only to cover distinct protocol families.

| # | Printer to test | Driver | Indicative budget | Reason |
|---|---|---|---:|---|
| 1 | Owner's Phomemo M02X | m02x | Already owned | Verify main photo-printer path |
| 2 | Owner's JEPEErbz C9 / MXW01 | mxw01 | Already owned | Verify cat/MXW01 family and service details |
| 3 | GB03 or GB01/GT01 cat printer | gb0x | US$10–20 estimate | Distinct cat protocol family |
| 4 | Phomemo M110 | m110 | US$25–40 estimate | Adjacent label family and Phomemo header variation |
| 5 | Niimbot D11 or D110 | niimbot | US$20–30 estimate | Major label family; D11 width and D110 volume signal |
| 6 | GOOJPRT PT-210 / confirmed BLE 58mm unit | escpos | US$20–30 estimate | Generic receipt printer family; confirm BLE, not Classic-only |
| 7 | PM290C (Polono OEM / Labelnize) | new protocol investigation | TBD | BLE confirmed; distinct unknown protocol; 54 mm adhesive media |

Prices are rough shopping budgets, not live Canadian delivered quotes. The six-family coverage is a test strategy, not a proven percentage of all printers. Peripage and Paperang should wait until a Classic-Bluetooth bridge/native transport is available.

## 6. Strategic implications

- Do not sell compatibility as universal. Publish a verified model list based on successful real prints.
- The initial paying audience is a small fraction of the total printer base. Reach artists and creative communities rather than broad printer buyers alone.
- Free manufacturer apps set a low willingness-to-pay ceiling. The paid value must be visibly creative, not merely "connect and print".
- The best near-term business test is a free web app with a paid Pro unlock, not a costly native port before demand is demonstrated.
- The main research gap is exact photo-printer installed base and the proportion of owners dissatisfied with bundled apps. Validate through owner interviews, landing-page model polls and conversion data.

## 7. Platform and policy constraints

- Web: fastest validation route; Bluefy on iPhone currently adds setup friction; Android Chrome supports Web Bluetooth where available.
- iOS: a store release needs a genuine native BLE transport and a distinctive app experience. Apple guideline 4.2 says apps should elevate beyond a repackaged website. Apple Small Business Program commission is 15% for eligible developers; membership is US$99/year.
- Android: native BLE transport can use a Capacitor BLE plugin. Google Play registration is US$25 one-time. Service fees vary by program and install cohort; do not hardcode a universal 15% without checking eligibility at release.
- Classic Bluetooth SPP is not BLE. A BLE plugin alone will not make Peripage/Paperang Classic devices work.

Sources:
- Apple review guidelines: https://developer.apple.com/app-store/review/guidelines/
- Apple Small Business Program: https://developer.apple.com/app-store/small-business-program/
- Apple membership: https://developer.apple.com/programs/
- Google Play service fees: https://support.google.com/googleplay/android-developer/answer/11131145
- Google Play registration: https://support.google.com/googleplay/android-developer/answer/6112435
- Capacitor BLE plugin: https://github.com/capacitor-community/bluetooth-le


## 9. Newly identified OEM family: PM290C / PM290 (2026-12-02)

The PM290C is a relevant generic 54 mm adhesive-paper pocket printer and should be added to the candidate compatibility/test list. It is not currently in FOTITAS's verified printer list, and no model-level shipment or installed-base estimate was found.

### What is evidenced

- FCC ID 2BQIW-PM290C identifies Zhongshan Polono Electronic Technology Co., Ltd. as the original equipment grantee/manufacturer, with an application dated 2025-09-16. This is stronger identity evidence than the consumer-facing ETIKEZ / marketplace branding.
- FCC test material identifies PM290C Bluetooth LE (LE 1M), 40 channels across 2402–2480 MHz. This confirms BLE radio support; it does not disclose GATT service/characteristic UUIDs or printer command protocol.
- Product documentation and the Labelnize support site identify the PM290C as a Labelnize-app printer. Pair/connect from inside the app, not the phone's system Bluetooth settings.
- Advertised media is approximately 54 mm wide adhesive thermal paper. Listings commonly bundle 3 rolls of around 3.2–3.5 m.
- Monochrome direct thermal output; iOS and Android app support.
- Retailer/manual specifications conflict on resolution (203 dpi vs 600 dpi claims). Treat resolution as unverified until measured or confirmed from an authoritative technical datasheet.
- FCC filings identify a sibling PM290 from the same manufacturer. Its radio test material reports both BLE and Bluetooth Classic/EDR. Do not assume PM290 and PM290C share the same transport or firmware.
- Labelnize's official support pages separately list PM290C, PM290, PM240C and PM240. These may form a wider OEM family worth sampling, but common protocol compatibility is not established.

### FOTITAS assessment

| Attribute | Current assessment |
|---|---|
| Market category | Pocket sticker / label / monochrome creative printer |
| OEM | Zhongshan Polono Electronic Technology Co., Ltd. |
| Retail names | ETIKEZ PM290C and generic marketplace/private-label listings; verify label on physical unit |
| Media | Approx. 54 mm adhesive thermal roll |
| Transport | BLE confirmed for PM290C |
| GATT UUIDs | Not found in public material reviewed |
| Command protocol | Unknown; do not assume ESC/POS, Phomemo, or cat-printer protocol |
| FOTITAS driver | None identified |
| Hardware status | Not owned/tested; unverified |
| Market size | No reliable sales/installed-base estimate found |

**Recommendation:** add one PM290C to the future hardware test pool if a low-cost unit is available. It is a useful test because BLE makes it potentially accessible from Bluefy and browser Web Bluetooth, while its protocol appears to be a distinct unknown. First capture its advertised services and characteristics, then compare a controlled print trace from Labelnize if practical. Do not add a driver based on model name alone.

### Sources

- FCC filing and exhibits: https://fccid.io/2BQIW-PM290C
- FCC PM290C BLE test report: https://device.report/m/774ce12bf9a5cfd4b203113a6c2e017255d3007848f9c429da738262607337e9
- Manufacturer app/support portal: https://labelnize.com/pages/support
- Labelnize model troubleshooting: https://labelnize.com/pages/support-troublesshooting
- Example Canadian listing and app instructions: https://www.bestbuy.ca/en-ca/product/sticker-printer-pm290c-portable-mini-printer-inkless-bluetooth-sticker-maker-with-3-rolls-paper-impresora-portatil-for-notes-journal-diy-gift-pink/19722135
- PM290 sibling FCC filing: https://fccid.io/2BQIWPM290

## 10. Existing printer apps and reusable software (2026-12-02)

A potentially large shortcut: FOTITAS does not need to write every printer command set from scratch. Existing apps cover many standard printers, while open-source projects provide reusable encoders and transport examples. The remaining hard part is often device-specific Bluetooth access and proprietary packet framing—not image dithering or the common print language.

- **RawBT (Android):** generic raw-print service over Bluetooth, USB and Wi-Fi/Ethernet; supports common raster commands (GS v 0, Epson ESC * and Star commands) and lists Paperang, Peripage and cat/Panda photo printers. Good real-world compatibility reference; not a cross-platform SDK. https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter
- **PrintHand (iOS + Android):** broad mobile print app claiming thousands of supported models over standard protocols and Bluetooth/Wi-Fi/USB. Check its supported-device list for candidate models; its implementation is not an open library. https://m.printhand.com/faq.php?lang=en
- **Reusable libraries:** escpos-web-print (browser ESC/POS raster + BLE/Serial/USB), ble-pos-printer (browser BLE ESC/POS + TSPL + profiles), DantSu's MIT Android ESC/POS library, and bt-printer-js (browser BLE ESC/POS). Mini Print Studio is a useful example of documenting and implementing a proprietary BLE family alongside ESC/POS/TSPL. Links and limitations are in docs/PRINTER-PROTOCOLS.md §9.

**Strategic implication:** reuse standard encoders; keep FOTITAS's creative bitmap pipeline; implement transport adapters and proprietary device profiles only where required. RawBT/PrintHand support is not proof of FOTITAS compatibility. PM290C remains unknown until its GATT services and print traffic are captured and a real print succeeds.

**iPhone caveat:** native iOS Safari does not provide Web Bluetooth. Current browser printing depends on Bluefy; native iOS/Android ports need platform BLE APIs, while Classic SPP on iPhone still points toward the ESP32 bridge. Do not assume a generic web BLE library alone solves the cross-platform requirement.

Sources: https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter ; https://m.printhand.com/faq.php?lang=en ; https://github.com/hamzaabamboo/escpos-web-print ; https://github.com/Ashurali/pos-printer ; https://github.com/DantSu/ESCPOS-ThermalPrinter-Android ; https://github.com/shubhambelbase/mini-print-studio ; https://github.com/bbarreto/bt-printer-js ; https://caniuse.com/web-bluetooth
