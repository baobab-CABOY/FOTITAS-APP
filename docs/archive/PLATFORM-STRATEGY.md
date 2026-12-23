# FOTITAS platform business strategy

> **ARCHIVED 2026-12-23. Not a plan any more.** The only order of work is `docs/ROADMAP.md`. Kept for ideas. Prices and income are guesses.

**Owner direction confirmed:** platform ambition; founder role = creative founder with a team/AI-assisted execution model.  
**Strategy snapshot:** 2026-11-30  
**Status:** strategic proposal and planning model; not a commitment to build every layer.  
**Currency:** USD unless stated otherwise.

## 1. Executive thesis

Build FOTITAS into the **creative platform for turning digital ideas into physical printed objects**, starting with small Bluetooth thermal printers.

The printer is the output device. The durable product is the creative workflow, content, community and distribution around it.

**Positioning:** *Make art with the little printer you already own.*

FOTITAS should grow through four mutually reinforcing layers:

1. **Studio:** delightful, reliable creative software that works with a growing set of printers.
2. **Library:** original and curated effects, illustrations, frames, templates, zine layouts and creative packs.
3. **Creator ecosystem:** eventually let artists publish and sell their own printable assets and workflows.
4. **Distribution network:** workshops, schools, creative spaces, printer brands and hardware partners.

This is an ambition, not the current product state. The repo currently describes V1.3.3 BETA. Multiple drivers are implemented or simulation-tested but not hardware-verified. Keep the roadmap evidence-led.

## 2. What the repository says today

This strategy is grounded in the state recorded in the repository on 2026-11-30:

- Main app: single-file vanilla HTML/CSS/JS, V1.3.3 BETA, hosted as a lightweight web app; Bluefy is part of the iPhone workflow.
- MULTI 0.2 is a separate fork; do not assume features are merged into the main app.
- Phomemo M02X and JEPEErbz C9 are owner-reported as working, but the current status doc still asks for versioned logs and repeatable real-print verification.
- M110, GB0x, Niimbot and generic ESC/POS drivers exist in code but remain unverified on hardware.
- Face Blend PR #1 is not merged and has only headless desktop testing recorded; iPhone/Bluefy remains untested.
- Asset-library PR #2 proposes a reproducible source/download workflow for Open Doodles, Open Peeps, Tabler, Lucide and Bootstrap Icons. The PR explicitly says the collections have not yet been downloaded and vendored. Treat this as a promising seed, not an existing finished marketplace library.
- Web-first is the recorded decision. Native iOS/Android comes after printer verification and demand proof. Classic Bluetooth SPP needs a separate transport/bridge; BLE alone does not solve it.
- The current income roadmap's Year 1 base case is only a few thousand dollars. It is a useful small-launch baseline, but not a platform-scale model.

No open issues were returned at this review. Open PRs #1 and #2 are relevant dependencies and should be reviewed/merged only after their own checks and owner acceptance.

## 3. Strategic market: start narrow, design for expansion

### Beachhead

Start with owners of pocket thermal photo printers who want more than the bundled manufacturer's app, especially artists, photographers and experimental image-makers; zine-makers, journalers and scrapbookers; crafters and sticker/template users; educators, facilitators and creative workshops.

Do not count all mini label-printer owners as creative-software customers. Label and receipt printers are adjacent segments with different use cases and sometimes different protocols.

### Expansion sequence

| Segment | Why it fits | When |
|---|---|---|
| Pocket thermal photo printers | Closest to current app and creative proposition | Beachhead |
| Thermal label printers | Large adjacent installed base; templates and graphics | After relevant models are verified |
| Receipt/POS printers | Long-form text, zines, event output and installations | After reliable ESC/POS hardware tests |
| Instax/ZINK and other photo printers | Larger creative output market but different protocols and colour pipelines | Later, separate product work |
| Standard printers / external devices | Broadens FOTITAS from thermal-specific to output-agnostic creative studio | Only after the thermal platform is established |

Market-size figures in INCOME-ROADMAP.md remain hypotheses. No public audited census of the target printer models or third-party-app usage has been identified. Do not use broad portable-printer market revenue as FOTITAS TAM.

## 4. Product architecture: four layers, one coherent experience

### Layer A — FOTITAS Studio (core)

The app must be useful before any marketplace or social feature exists.

Priorities:
- fast capture/import and an immediate first print;
- excellent thermal image preparation, dithering and tone controls;
- playful tools already emerging in the repo: Photomaton, Mural, Zine Maker, stickers, collage, Face Blend (once merged and phone-tested), experimental effects;
- reliable print queue, preview, cancellation, Stop, heat pacing and paper-length handling;
- local-first image processing and transparent privacy;
- saved projects and backward-compatible .fotitas files;
- clear printer discovery and a truthful, evidence-based compatibility list.

Do not turn the current single-file app into a complex framework prematurely. Preserve the documented web-first architecture. Introduce modular build tooling only when a specific capability (native packaging, marketplace scale, automated tests) makes it worth the cost.

### Layer B — FOTITAS Library

A curated, searchable library of original FOTITAS illustrations and patterns; frames, textures, halftones and dithering looks; zine, photobooth, sticker-sheet, calendar, ticket and label templates; themed seasonal and artist collections; small workflows/tutorials that show what to make.

Each asset needs a provenance record: creator/source, licence, commercial-use status, attribution requirements, modification rights, source URL, retrieval date and file checksum. Never bundle an asset merely because it is visible on a website. The proposed asset-library PR #2 should be treated as a starter pipeline after its downloads and licences are actually audited.

Start with a free, useful library plus a few paid themed packs. Avoid a huge low-quality content dump.

### Layer C — Creator marketplace (later)

Only build after there is a repeat audience and creators asking to contribute.

Creator offers:
- sell packs, templates, illustrations and effect presets;
- publish free collections to attract users;
- bundle tutorial/workshop material;
- receive transparent sales reporting and payouts.

Platform earns a proposed 20% commission (test 15–25%). Marketplace gross merchandise value (GMV) is not FOTITAS revenue: recognise only the platform commission, before payment costs, refunds and support.

Do not start with open uploads. Begin with an invited/curated creator programme, manual review and a small catalogue. Add self-service publishing only after rights, moderation, payments, refunds and support are operational.

### Layer D — Distribution and B2B

Potential channels:
- schools, libraries, museums, maker spaces and creative workshops;
- event/festival activations and participatory installations;
- printer manufacturers and resellers who want a better creative companion app;
- paper/consumable brands and selected hardware bundles.

Potential offers:
- annual organisation licence;
- workshop packs and facilitator mode;
- branded creative collections;
- co-marketing and referral partnerships;
- white-label or SDK/licensing deals only if they do not fragment the core product.

B2B is a second growth engine, not the first product to build. Start with a few paid pilots before creating an admin portal.

## 5. Monetisation design

Keep basic printing accessible. Monetise depth, content and ongoing value rather than charging merely to connect a printer.

| Offer | Planning price | Role |
|---|---:|---|
| Free Studio | $0 | First print, essential editing and a starter library |
| Studio Pro lifetime / major-version unlock | $19–29 | Advanced creative tools, saved workflows, export and power-user controls |
| Studio Plus membership | $5.99–7.99/month or $49–69/year | Monthly packs, premium library, sync/backup if later justified, member benefits |
| Individual creative packs | $4–15 | Themed assets, templates and artist collections |
| Organisation licence | $199–499/year | Multi-seat/workshop use, facilitator resources and commercial-use clarity |
| Creator marketplace | 15–25% commission | Commission on completed sales, not total creator GMV |
| Partnerships/licensing | Negotiated | Manufacturer, event and education agreements |

These are price tests, not approved final prices. The existing $9.99 lifetime Pro idea should be tested against $19–29, not automatically replaced. Use a founding offer and measure conversion, refunds and support load.

Avoid a membership until there is recurring value users can name: fresh content, sync, collaborative workflows or a genuinely active creator ecosystem. Do not put basic local printing behind a subscription.

## 6. Revised financial model

These are scenario models for a potential platform, not forecasts or valuation claims. They are **gross annual revenue before sales taxes, refunds, payment/store fees, creator payouts, payroll, marketing, support and other operating costs**. Use unique active people for audience metrics; multiple purchases by the same person across streams are intentional revenue stacking, not additional users.

### Year 1 — prove product-market pull

| Stream | Conservative | Base | Upside |
|---|---:|---:|---:|
| Pro unlocks | 250 × $19 = $4,750 | 600 × $19 = $11,400 | 1,500 × $19 = $28,500 |
| Membership | 30 avg × $6 × 4 = $720 | 100 avg × $6 × 4 = $2,400 | 300 avg × $6 × 5 = $9,000 |
| Packs | 250 × $7 = $1,750 | 800 × $8 = $6,400 | 2,000 × $9 = $18,000 |
| Organisation pilots | 3 × $199 = $597 | 10 × $249 = $2,490 | 25 × $299 = $7,475 |
| Marketplace commission | $0 | $0 | $1,000 |
| **Total gross revenue** | **$7,817** | **$22,690** | **$63,975** |

Year 1 is primarily about proving repeat creative use, first-print reliability and willingness to pay. Do not hire a full team against the upside case.

### Year 2 — build repeat usage and distribution

| Stream | Conservative | Base | Upside |
|---|---:|---:|---:|
| Pro unlocks | 800 × $19 = $15,200 | 2,000 × $19 = $38,000 | 5,000 × $22 = $110,000 |
| Membership | 200 avg × $6 × 8 = $9,600 | 700 avg × $6.99 × 8 = $39,144 | 1,800 avg × $7.99 × 9 = $129,438 |
| Packs | 1,000 × $8 = $8,000 | 4,000 × $10 = $40,000 | 10,000 × $12 = $120,000 |
| Organisations | 20 × $249 = $4,980 | 60 × $299 = $17,940 | 180 × $349 = $62,820 |
| Marketplace commission | $1,000 | $10,000 | $40,000 |
| Licensing/partnerships | $0 | $8,000 | $30,000 |
| **Total gross revenue** | **$38,780** | **$153,084** | **$492,258** |

### Year 3 — platform scenarios

| Stream | Conservative | Base | Upside |
|---|---:|---:|---:|
| Pro unlocks | 1,500 × $20 = $30,000 | 4,000 × $20 = $80,000 | 12,000 × $22 = $264,000 |
| Membership | 500 avg × $6 × 12 = $36,000 | 2,500 avg × $7.99 × 12 = $239,700 | 8,000 avg × $7.99 × 12 = $767,040 |
| Packs | 2,000 × $8 = $16,000 | 10,000 × $12 = $120,000 | 30,000 × $15 = $450,000 |
| Organisations | 30 × $249 = $7,470 | 200 × $349 = $69,800 | 700 × $399 = $279,300 |
| Marketplace commission | $4,000 | $80,000 (20% of $400k GMV) | $300,000 (20% of $1.5m GMV) |
| Licensing/partnerships | $0 | 5 × $15k = $75,000 | 20 × $20k = $400,000 |
| **Total gross revenue** | **$93,470** | **$664,500** | **$2,460,340** |

### What must be true for the base case?

- Year 1: several thousand genuinely qualified users, 600 Pro purchases and evidence that users return to create again.
- Year 2: a much larger active audience, 700 average paying members, 60 organisation customers and initial marketplace/licensing revenue.
- Year 3: around 2,500 average paying members, a functioning catalogue and creator programme, 200 organisations and partnerships that produce meaningful revenue.

The Year 3 base case is ambitious. It requires distribution beyond the founder's personal network and a team that can maintain product quality, content operations and customer support.

### Operating model and team economics

Do not confuse gross revenue with founder income or profit. For planning, reserve a variable 8–15% of consumer digital revenue for payment/store fees, refunds and transaction leakage (actual rates depend on platform and eligibility). Marketplace creator payouts are separate: the platform's recognised revenue is its commission, and payment processing may apply to GMV. Organisation and licensing contracts need their own delivery/support cost.

Indicative annual operating-cost envelopes, excluding founder salary and taxes:
- Validation / lean Year 1: $15k–50k (contract design/engineering, devices, testing, legal/accounting basics, modest marketing).
- Growth Year 2: $100k–250k (part-time/full-time engineering, QA/support, content/creator operations and acquisition).
- Platform Year 3: $250k–550k+ depending on team size, support, marketplace operations and growth spend.

These are budgeting envelopes, not quotes. The base Year 1 revenue model does not support a full payroll. Build a contractor bench first and hire only after retention and revenue support it. The Year 3 base model could support a small team if margins and costs are controlled; the upside case requires a larger operating structure.

## 7. Acquisition strategy: content-led, community-native

### Core growth loop

1. FOTITAS helps someone make a surprising physical object.
2. The object is easy to photograph/film and share.
3. The post demonstrates a specific effect, template or printer.
4. Viewers can open a matching FOTITAS recipe or pack.
5. They make their own version and share it.

Make sharing optional and privacy-respecting. Never upload a user's photo or project by default. A share card or recipe link should contain only what the user chooses.

### Channel priorities

| Channel | Execution | Leading metric |
|---|---|---|
| Short-form video | Repeatable 10–30 second demos: source image → effect → printer output | Qualified visits per video, not views alone |
| Creator seeding | Give selected zine, journaling, craft, photography and maker creators early access and a printer/pack where budget allows | Creator activation and referred first prints |
| Search / SEO | Useful pages by printer model, setup, paper, print quality, creative tutorials and comparisons | Organic visits that reach first successful print |
| Community participation | Share experiments and answer questions in relevant maker, journaling, zine and printer communities without spam | Qualified referrals and interviews |
| Referral loop | Shareable recipes, optional attribution and printable challenges | Invites that become activated printers |
| App stores | Native iOS/Android listings after native BLE and device testing | Store-page conversion and first-print success |
| Partnerships | Workshops, festivals, libraries, schools, printer resellers and manufacturers | Paid pilots and repeat contracts |
| Email | Opt-in creative inspiration, new packs, challenges and product updates | Repeat creation and pack purchases |

Do not treat follower counts or raw app installs as product-market fit. Measure successful first prints and repeat creation.

### First 90-day acquisition experiments

- Publish a landing page with the proposition, real output examples, supported-model status and a waitlist that asks which printer people own.
- Produce 20 short demonstration videos across 4 themes: photo transformation, zine/journal, stickers/templates, weird/experimental output.
- Recruit 15–20 small creators for interviews or an early-access cohort; prioritise genuine fit over follower size.
- Conduct 30 user interviews and collect permissioned examples of what people make.
- Run two small creative challenges and one in-person workshop pilot if practical.
- Test three landing-page messages: “make art with your pocket printer”, “a creative studio for thermal printers”, and “turn photos into zines, stickers and experiments”.
- Spend only a small capped test budget (e.g. $500–1,500 total) after the first organic signal. Do not scale paid ads until activation and repeat use are measurable.

### Acquisition economics

Track channel-specific cost per qualified signup, cost per first successful print, paid conversion and 90-day revenue. Set a provisional ceiling of 6-month gross-profit payback for paid acquisition. If first-print activation or 30-day retention is weak, fix the product before buying more traffic.

## 8. Product roadmap and decision gates

### Phase 0 — evidence and foundation (0–8 weeks)

- Resolve/verify the current PRs: Face Blend needs Bluefy/iPhone testing; asset-library PR needs actual downloads, licence audit and manifest verification.
- Complete repeatable real-print tests for the owner-reported M02X and C9; capture model, app version, logs and conditions in STATUS.md.
- Select one representative printer from each priority protocol family; test only after the owner approves purchase/budget.
- Make first-print onboarding, printer model identification, errors and help understandable to a non-technical artist.
- Add minimal privacy-friendly event measurement only with explicit owner approval; otherwise use opt-in feedback and manual cohort tracking.
- Publish a truthful compatibility page and a landing page.

**Gate:** reliable first print on 3–5 named models, 30 interviews, 300 qualified signups, and clear evidence of repeat-use jobs-to-be-done.

### Phase 1 — paid Studio (months 2–6)

- Improve creative workflows already present: Mural, Zine Maker, stickers, Photomaton, collage and selected experimental tools.
- Introduce saved project/recipe workflows without breaking .fotitas compatibility.
- Release a useful free tier and test $19–29 Pro against the earlier $9.99 hypothesis.
- Add a small, legally audited starter library and 3–5 high-quality paid packs.
- Build help pages for the models that have real-print evidence.
- Continue web-first. Do not port every driver or tab to native before demand supports it.

**Gate:** 100+ paying customers, 25%+ of activated users return within 30 days (initial target to test), and support burden is manageable.

### Phase 2 — repeat value and native reach (months 6–12)

- Introduce membership only if users repeatedly request fresh packs, sync or ongoing content.
- Port the proven core to native iOS with a genuine BLE transport; test on physical iPhones and printers.
- Follow with Android native BLE and model/firmware verification.
- Build opt-in sharing of recipes and outputs, not a general social network.
- Recruit 10–20 invited creators for co-designed packs and revenue-share pilots.
- Pilot 5–10 paid workshops or organisation licences.

**Gate:** meaningful 90-day retention, paid conversion, support and unit economics; native releases improve activation rather than just adding maintenance.

### Phase 3 — creator ecosystem (months 12–24)

- Curated creator catalogue with manual review and clear commercial rights.
- Creator analytics, sales reports, payout process, refunds and support workflow.
- Searchable asset/recipe library and creator attribution.
- Organisation licence with facilitator resources and workshop mode.
- Partnership pilots with printer makers/resellers.
- Expand label and receipt support where real-print evidence justifies it.

**Gate:** repeat creator sales, enough catalogue quality, and positive contribution margin after creator payouts/support.

### Phase 4 — platform expansion (months 24–36)

- Self-service creator publishing only after moderation, IP/takedown and payment operations work.
- API/SDK or white-label partnerships only if demanded by manufacturers and strategically profitable.
- Additional printer technologies (Instax/ZINK/standard printers) as distinct validated workstreams.
- International localisation and distribution.
- Consider a larger team only when recurring gross profit supports it.

## 9. Team design: founder-led creativity, delegated execution

The founder's highest-value work should remain product vision, creative direction, user empathy, community relationships and key partnerships—not repetitive QA, customer support or asset processing.

| Role | Timing | Engagement |
|---|---|---|
| Founder / creative product lead | Now | Own vision, priorities, creative quality and user relationships |
| AI-assisted product/engineering agents | Now | Research, implementation support, docs, test scaffolding, issue triage; human review for code and hardware claims |
| Contract BLE/native engineer | After web demand + hardware evidence | Fixed-scope iOS/Android transport work |
| QA / hardware test helper | Early, part-time | Repeatable model/device matrix and regression evidence |
| Illustrator / creator partners | After library foundation | Commissioned packs and revenue share |
| Growth/content operator | Once repeatable content loop is proven | Repurpose demos, creator outreach, email and analytics |
| Customer support / community | As volume requires | Documentation, triage and creator/organisation care |
| Full-time engineering lead | Only with sustained revenue/funding | Own platform reliability and delivery |

Keep humans responsible for legal/licence review, payment disputes, moderation, hardware safety and final release decisions. AI can accelerate work but cannot certify real printer compatibility.

## 10. Metrics and dashboard

**North-star candidate:** weekly successful creative prints per active creator.

Supporting metrics:
- acquisition: qualified visits, signup conversion, source/channel;
- activation: printer connection success, first successful print, time to first print, success by model and phone;
- engagement: weekly active creators, prints per active creator, 7/30/90-day repeat;
- monetisation: free-to-Pro conversion, paid-member count, churn, average revenue per paying user, pack attach rate;
- marketplace: active creators, published packs, conversion per pack, GMV, take rate, refund/takedown rate;
- B2B: pilots, paid conversion, renewal and support hours per organisation;
- quality: failed print rate, support tickets per 100 active users, crash/error rate, thermal-safety incidents.

Do not add invasive analytics or cloud photo uploads without explicit approval. Prefer aggregate, opt-in, privacy-preserving metrics.

## 11. Risks and guardrails

- **Compatibility sprawl:** keep a small verified matrix; never market simulated drivers as working.
- **Free manufacturer apps:** win on creative output and workflow, not just connectivity.
- **Low repeat use:** validate whether users make things weekly before building membership.
- **Marketplace cold start:** curate a small catalogue and recruit creators manually; no open marketplace at launch.
- **IP/licensing:** record provenance and rights per asset; remove disputed material promptly.
- **Support costs:** document supported models, collect useful diagnostics with consent, and avoid promising universal compatibility.
- **Native app cost:** native BLE is justified by activation/distribution only after web validation.
- **Founder overload:** use stage gates and a small contractor bench; avoid parallel product lines.
- **Privacy:** local-first by default; no accounts, uploads or tracking without explicit approval.
- **Revenue optimism:** scenario tables are hypotheses; replace assumptions with actual cohorts every quarter.

## 12. Immediate next actions

1. Review PR #1 Face Blend and test on Bluefy/iPhone before merge.
2. Review PR #2 asset library; run its downloader in an internet-enabled environment, audit files/licences and update the manifest before calling it a library.
3. Capture real-print logs for M02X and C9 on the current main app; update STATUS.md.
4. Build a simple landing page and demo content plan around the creative promise.
5. Run 30 interviews and 300 qualified signup target before expanding scope.
6. Choose the first 3 paid packs based on observed requests, not guesses.
7. Rebuild the financial model from actual conversion, repeat-use, pricing and acquisition data after the first cohort.

## 13. Related repository documents

- STATUS.md — verified implementation and printer evidence.
- ARCHITECTURE-REVIEW.md §10 — engineering plan (ROADMAP.md archived 2026-12-18).
- INCOME-ROADMAP.md — original market evidence and conservative first-revenue baseline.
- MARKET-AND-TEST-PRINTERS.md — printer landscape and test purchase plan.
- STORE-PORT.md — native platform and Bluetooth constraints.
- DECISIONS.md — durable owner-approved decisions.
- MULTI.md — separate multi-printer fork.
