# FOTITAS income roadmap and projections

> **ARCHIVED 2026-12-23. Not a plan any more.** The only order of work is `docs/ROADMAP.md`. Kept for market research. Prices and income are guesses.

**Research snapshot:** 2026-11-29  
**Status:** planning model; not a forecast. All amounts USD unless stated otherwise.

## Executive recommendation

Build FOTITAS as the **creative software layer for pocket thermal printers**: "Make art with the little printer you already own."

The product is not just a printer utility. Its differentiator is creative output (photo treatments, collage, strips, zines, text, drawing, experimental effects) plus a trustworthy multi-brand printing layer.

The initial niche is artists, photographers, zine-makers, journalers, scrapbookers, crafters, educators and curious owners of pocket photo printers. Label-printer owners are an adjacent market, not automatically part of the first creative audience.

**Recommended business model:** free core + one-time Pro unlock + optional creative packs. Avoid a subscription until there is recurring value (regular packs, sync, shared templates or community).

## 1. The problem and why someone would pay

Manufacturer apps are usually designed to operate a particular printer, not to be a playful creative studio. Owners face fragmented apps, uneven image preparation and limited creative controls. FOTITAS can offer:
- a creative environment that transforms photos, drawings and text into physical thermal art;
- one interface across multiple printer families;
- expressive tools and reliable print preparation;
- eventually, multi-printer workflows, creative packs and workshop/education tools.

The paid product must sell creative capability and reliability. "Connects to a printer" alone is not enough when bundled apps are free.

## 2. Market size: what we know and what we estimate

There is no public audited global census of mini Bluetooth thermal printers by exact model, and no reliable public figure for third-party app usage.

Useful signals:
- Grand View Research estimates the global portable-printer market at US$1.5B in 2025; thermal technology represented 61.6% of revenue. This is broad context, not FOTITAS's addressable market: it includes commercial and larger devices.
- Ecominsights estimates Phomemo Amazon US brand sales at about 34,000 units/month in Oct 2026 and Niimbot at about 57,000 units/month. These are third-party brand-wide estimates including consumables and multiple products, not printer-only shipments.
- The same estimator lists Niimbot B1 at ~5,300/month and D110 at ~4,400/month, and Phomemo M110 at ~1,000/month. These are specific Amazon US listing estimates.
- AliExpress listing counters show demand for D110, B1, cat printers and PeriPage listings, but are cumulative, may duplicate variants and cannot be treated as monthly/global sales.

Working planning model (explicit assumptions):
| Market layer | Range | Basis |
|---|---:|---|
| Mini thermal Bluetooth printers in circulation, all types | 30–80M | Order-of-magnitude range; assumed 2–4 year life and broad shipment context |
| Photo/pocket creative-class printers in circulation | 10–25M | Estimated subset, not a measured installed base |
| Owners who may seek third-party creative software | 200k–1.25M | 2–5% of photo-class installed base |
| Potential paying niche over time | 10k–190k | 5–15% of the curious group |

These ranges are hypotheses to plan against, not sourced unit counts. The earlier repository estimate of 16–20M annual mini-printer shipments and 50–60M in circulation was too confident relative to available public evidence; do not reuse it as a fact.

## 3. Who to target first

1. **Artists and photographers:** lo-fi image-making, physical experiments, portable creative tools.
2. **Zine-makers and journalers:** strips, receipts, collage, stickers and memory keeping.
3. **Crafters and scrapbookers:** templates, labels, themed effects and repeatable workflows.
4. **Existing pocket-printer owners:** want more control or a better creative experience than the bundled app.
5. **Teachers/workshops:** inexpensive creative activities and instant artefacts.
6. **Label-maker owners:** adjacent opportunity after label workflows and model coverage are verified.

## 4. Pricing by platform

Prices below are hypotheses to test, not final decisions.

| Channel | Suggested offer | Notes |
|---|---|---|
| Web / PWA | Free core; US$9.99 lifetime Pro; US$3–5 creative packs | Fastest route to validate demand; assume ~7% all-in checkout cost for planning |
| iOS App Store | Free + US$9.99 Pro unlock | Assume 15% commission if eligible for Apple's Small Business Program; US$99/year developer membership |
| Google Play | Free + US$7.99–9.99 Pro unlock | Plan around 15% only as an assumption; current Play fees vary by program and cohort; US$25 one-time registration |
| Creative packs | US$2.99–5.99 | Halftone styles, frames, zine layouts, themed effects, print templates |
| Subscription (later) | US$1.99–2.99/month only if justified | Requires recurring value; do not introduce just to manufacture recurring revenue |
| Affiliate paper/printer links | Variable | Useful ancillary revenue; exclude from base forecast until actual conversion data exists |

Platform constraints:
- Web first is consistent with the current repo decision.
- iOS store launch requires a native BLE transport and a product experience that is more than a repackaged website. Apple guideline 4.2 explicitly requires meaningful app functionality.
- Capacitor community BLE supports BLE on iOS/Android, but not Classic Bluetooth SPP. Peripage/Paperang Classic devices require a separate bridge/native transport.
- Google Play fee structures are changing by program and install cohort. Verify actual eligibility at launch rather than assuming every transaction costs 15%.

## 5. Revenue projections

These are scenario illustrations for unique annual users across platforms (avoid counting the same person once on web and again on mobile). They are not promises or forecasts.

Model:
- Net receipts = unique annual users × paid conversion × average buyer spend × (1 − blended platform/payment fee).
- Average buyer spend includes the Pro unlock and a modest amount of add-on purchases.
- Assumed blended fee: 10% for low-friction web/store mix in planning; real fee depends on channel.
- Figures exclude tax, refunds, marketing, customer support, hardware, development time and overhead.

| Year | Scenario | Unique users | Paid conversion | Avg. spend per buyer | Gross revenue | Net after assumed fees |
|---|---|---:|---:|---:|---:|---:|
| 1 | Low | 3,000 | 2.5% | $10 | $750 | ~$675 |
| 1 | Base | 10,000 | 4% | $10 | $4,000 | ~$3,600 |
| 1 | High | 30,000 | 5% | $10 | $15,000 | ~$13,500 |
| 2 | Low | 15,000 | 3% | $11 | $4,950 | ~$4,455 |
| 2 | Base | 40,000 | 5% | $11 | $22,000 | ~$19,800 |
| 2 | High | 100,000 | 7% | $11 | $77,000 | ~$69,300 |
| 3 | Low | 30,000 | 4% | $12 | $14,400 | ~$12,960 |
| 3 | Base | 100,000 | 6% | $12 | $72,000 | ~$64,800 |
| 3 | High | 250,000 | 8% | $12 | $240,000 | ~$216,000 |

Interpretation:
- **Low:** a small experiment, not a salary.
- **Base:** a meaningful indie side business if support and maintenance stay lean.
- **High:** requires strong organic discovery, creator partnerships, excellent compatibility, repeat use and likely broader distribution.
- These are not three guaranteed annual outcomes. The largest uncertainty is acquisition and willingness to pay, not the arithmetic.

### Channel-specific first-year view

Do not add these platform numbers to the total-user scenario above: the same customer can move between platforms. Use them only to plan channel contribution after platform launch.

| Channel | Main role | First-year planning assumption |
|---|---|---|
| Web | Validate and monetise earliest | 3k–10k unique users; 2.5–4% paid conversion |
| iOS | Reach iPhone owners with native BLE | Launch only after native transport and real-device validation; initial installs depend on App Store discovery |
| Android | Reach broader BLE-capable audience | Launch after web proof; lower price point may be useful |
| Creative packs | Increase average spend | Test 1–2 packs after users demonstrate repeat creative use |

## 6. Roadmap to first revenue

### Stage 1 — Prove reliability (weeks 0–6)
- Verify the owner's M02X and JEPEErbz C9 with exact model, app version and debug logs.
- Buy one representative unit for each remaining high-priority BLE protocol family only where needed.
- Real-print test every model before calling it verified.
- Keep heat limits, pacing, cancellation and Stop behaviour intact.

**Gate:** 3–5 real-print-verified models and a clear public compatibility list.

### Stage 2 — Validate demand (weeks 3–8, in parallel)
- Publish a landing page with a 30-second demo and waitlist.
- Ask visitors which printer model they own.
- Interview 30 owners across artists, journalers, crafters and hobbyists.
- Publish short before/after videos: ordinary vendor-app print versus FOTITAS creative output.
- Ask what they would pay for; do not lead them with a price.

**Gate:** 300 qualified sign-ups, 30 interviews and a ranked list of the three features people most want.

### Stage 3 — First paid web release (months 2–4)
- Keep core printing and a small creative toolkit free.
- Offer a Pro unlock around US$9.99 lifetime.
- Add a clear feature comparison, checkout, support page and privacy explanation.
- Track visits, first print success, repeat use, checkout conversion, refunds and support requests.

**Gate:** first 50 paying users and a measured visitor-to-paid conversion rate around 3% or better.

### Stage 4 — iOS store release (months 4–8)
- Implement native BLE transport behind the existing driver abstraction.
- Remove the Bluefy setup friction.
- Ensure the camera, files, editing, printer discovery and print workflow feel native.
- Test on actual iPhones and real printers; submit only a distinctive, complete app.

**Gate:** hardware matrix passes and web demand justifies store maintenance.

### Stage 5 — Android store release (months 6–10)
- Add native BLE transport and permissions.
- Verify Android model/firmware differences.
- Prepare Play Store listing and support process.

**Gate:** reliable first-print experience across the priority Android devices.

### Stage 6 — Grow average revenue and reach (months 9–18)
- Release optional creative packs.
- Add affiliate links to compatible paper and printers where genuinely useful.
- Partner with zine, art, journaling and maker creators.
- Test workshops, schools and creative facilitation.
- Add Classic Bluetooth bridge support only when the BLE/native roadmap is stable.

## 7. Metrics to track

| Metric | Why it matters |
|---|---|
| Landing-page visitor → waitlist | Demand before building more |
| Waitlist → first successful print | Product activation |
| First print success by model/device | Compatibility and trust |
| 7-day and 30-day repeat use | Is FOTITAS a lasting creative tool? |
| Free → Pro conversion | Willingness to pay |
| Average revenue per paying user | Whether packs add value |
| Refund and support rate | Reliability and business cost |
| Organic referral share | Whether the product is naturally shareable |

## 8. Main risks and decisions

- **Free competition:** bundled apps are free; creative depth must be obvious.
- **Hardware compatibility:** one failed print can destroy trust. Never inflate the verified list.
- **iOS distribution:** native BLE and meaningful app functionality are required; a thin wrapper is not a safe strategy.
- **Classic Bluetooth:** BLE tooling does not solve Classic SPP devices.
- **Audience size:** the curious third-party-app audience is a small fraction of printer owners.
- **Founder economics:** even the base scenario is not a full-time income in Year 1. Keep infrastructure and support costs low.

## 9. Research sources

- Grand View Research, Portable Printer Market: https://www.grandviewresearch.com/industry-analysis/portable-printer-market-report
- Ecominsights Phomemo (Oct 2026 Amazon estimate): https://ecominsights.org/brands/phomemo/
- Ecominsights NIIMBOT (Oct 2026 Amazon estimate): https://ecominsights.org/brands/niimbot/
- Ecominsights methodology: https://ecominsights.org/methodology/
- AliExpress best-seller listing snapshot: https://tefgold.com/en/guides/label-printer-best-sellers
- Apple App Store Small Business Program: https://developer.apple.com/app-store/small-business-program/
- Apple App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- Apple Developer membership: https://developer.apple.com/programs/
- Google Play service fees: https://support.google.com/googleplay/android-developer/answer/11131145
- Google Play developer registration: https://support.google.com/googleplay/android-developer/answer/6112435
- Capacitor BLE plugin: https://github.com/capacitor-community/bluetooth-le

## 10. Next review

Revisit the model after 30 interviews, 300 qualified waitlist sign-ups and the first 50 paid web users. Replace assumptions with observed numbers. Until then, treat the market size and revenue scenarios as hypotheses.
