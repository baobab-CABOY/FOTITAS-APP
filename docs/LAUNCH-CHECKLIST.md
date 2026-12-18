# FOTITAS launch checklist

Started 2026-12-13 (Claude, owner request "what's important to do before launching"). Research notes, **not legal advice**: everything marked (lawyer) goes to the lawyer review planned for the terms. Status column is from a quick repo check on 2026-12-13 (V1.7.7 BETA).

FOTITAS facts that drive this list: run from Québec; public web app now, App Store + Google Play later; accounts (username + password, Supabase); public Community with picture uploads; Kid mode; Pro / membership planned (Stripe web, RevenueCat mobile).

## A. Must do before any public launch (web included)

| # | Item | Why | Status |
|---|------|-----|--------|
| A1 | **Privacy policy page** in plain language, linked in the app and stores | Québec Law 25 requires a clear, accessible privacy policy, and applies to small businesses too (no small-business exemption). Both stores need a privacy policy URL. | Draft p1 `privacy.html` (2026-12-17), see `LEGAL.md`. Not in force. |
| A2 | **Privacy officer** named (can be the owner) with public contact | Law 25: title and contact info must be published. | Not done. |
| A3 | **Published contact for users** (email in app + site) | Apple 1.2 asks for published contact info in UGC apps; Law 25 requests; the app's own messages already say "contact the FOTITAS team" but no address exists (`FOTI_HELP_EMAIL = ''`). | Not done. |
| A4 | **French version** of the app UI, terms and privacy policy | Québec Charter of the French Language (Bill 96): customers must be able to be served in French, and a contract must be offered in French first. (lawyer) | Not done: no French UI. Terms v2 already lists a French version as needed. |
| A5 | **Terms v2 in force** (legal name, contact, lawyer review) | Already planned in archive/ROADMAP. | Draft v2.1 (2026-12-17), see `LEGAL.md`. |
| A6 | **Age / kids decision** | US COPPA (amended rule, compliance since 2026-04-22) covers under-13s; FOTITAS has Kid mode and Community uploads. Decide: Community 13+ with an age question at account creation, Kid mode with no account and no upload. (lawyer) | Not done. |
| A7 | **Community moderation in time** | Apple 1.2: filter, report, block, timely response. Reviewers report being told to act on reports within 24 h. FOTITAS has report (3 → hidden), block, admin ban. Missing: a filter before posting (e.g. word list + owner queue for first posts) and a promise/routine to review reports daily. | Partly done. |
| A8 | **DMCA agent + takedown contact** | See archive/ROADMAP "Legal traps" #6. | Not done. |
| A9 | **Password reset that works without the owner** | Today resets are manual (SQL by the owner, 2026-12-13 Bambi case). Needs custom SMTP so users can reset by email. | Not done (SMTP planned). |
| A10 | **Supabase Pro plan before launch** | Free projects pause after a week idle (archive/ROADMAP); leaked-password protection needs Pro. Also: backups, check the hidden-post files left in the public bucket. | Not done. |

## B. App Store (Apple) before submission

- **Guideline 4.2 risk (biggest):** apps that feel like a repackaged website are rejected. FOTITAS's case is good only if the native build really adds what the web can't: native Bluetooth (CoreBluetooth) printing, camera, offline use. Make the app work offline (airplane mode test) and bundle the files, not a remote URL. See `STORE-PORT.md`.
- **Age rating questionnaire:** Apple now uses 4+, 9+, 13+, 16+, 18+ and requires the new questions (in-app controls, capabilities…). UGC + Kid mode makes this a real choice.
- **US state age laws:** Texas (in force since a June 2026 court ruling), Utah and Louisiana require apps to read the age category from Apple's Declared Age Range API and ask parental consent for significant changes. Plan this into the native build.
- Privacy "nutrition labels" (what data is collected), account deletion in app (done), demo account for the reviewer (Community needs sign-in), Sign in with Apple only if Google/Facebook sign-in is added.
- Build with Xcode 26 / iOS 26 SDK (required since 2026-04-28); `PrivacyInfo.xcprivacy`; permission texts in EN + FR; export-compliance flag. Full table: `IOS-PATH.md` §4.
- Apple Developer Program fee; Small Business Program (lower commission) to apply for.

## C. Google Play before submission

- **12 testers for 14 days:** a new personal developer account must run a closed test with at least 12 testers opted in for 14 days in a row before it can ask for production. An organisation account avoids this but needs a D-U-N-S number. Start recruiting testers early (Montréal events, Selfomaton guests).
- **Account deletion:** in-app (done) **and** a web page where people can ask for deletion without the app. Not done.
- Data safety form, content rating, target API level, Families policy if Kid mode targets children.

## D. Before charging money (Pro / membership)

- Register a business (Québec enterprise register) or decide to sell as a sole proprietor.
- **GST/QST:** registration is required once taxable sales pass $30,000 (four quarters); below that, optional. App stores collect sales tax on in-app sales themselves; Stripe web sales are FOTITAS's job.
- Renewal terms next to the subscribe button, easy cancel (archive/ROADMAP "Legal traps" #5); Québec consumer protection rules for distance contracts. (lawyer)
- Refund policy; receipts.

- [ ] **Impact Label font (V1.8.4):** its licence allows free use and web embedding, but distributing it "for profit … as part of your own product" needs Tension Type's permission. Ask by email before charging, or remove the font from paid builds (fonts/LICENSES.md).

## E. Marketing and brand

- **Trademark search / filing for "FOTITAS"** (Canada, then US) before spending on marketing. Also protects the name under the French-language rules (registered trademarks get an exemption).
- Marketing emails: consent first (Canada CASL), unsubscribe + postal address (archive/ROADMAP "Legal traps" #4).
- Honest printer claims: only "verified" printers advertised as working (AGENTS.md rule); others marked beta / unverified.
- Heat safety and kids: a short safety note (thermal paper, printer heat), already partly in terms v2.

## F. Product readiness (not legal)

- Real-print verification of the advertised printers (archive/ROADMAP "Now").
- First-print onboarding; crash / error reporting **without** session replay (or with consent).
- Accessibility basics: text size, contrast, labels on buttons (helps App Store review and the EU Accessibility Act if sold in the EU).

## Suggested order

1. A3 contact email + A2 privacy officer (an hour).
2. A1 privacy policy + A5 terms, then lawyer review of A1/A4/A5/A6/A8 together.
3. A6 age decision → A7 posting filter.
4. A9 SMTP + A10 Supabase Pro.
5. A4 French UI (biggest job; can start with Community, terms, sign-in screens).
6. Start the 12-tester Play list early, in parallel with the native build.

## Sources

- Apple App Review Guidelines 1.2 and 4.2: https://developer.apple.com/app-store/review/guidelines/
- Apple age rating update: https://developer.apple.com/news/?id=ks775ehf
- Apple, Texas update (June 2026): https://developer.apple.com/news/?id=sg176nne
- Google Play testing requirement: https://support.google.com/googleplay/android-developer/answer/14151465
- Google Play account deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- COPPA amended rule: https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule
- Law 25 (CFIB summary): https://www.cfib-fcei.ca/en/site/qc-law-25
- Charter of the French Language / Bill 96 (CFIB): https://www.cfib-fcei.ca/en/site/qc-law-14-bill-96
- GST/QST registration: https://www.revenuquebec.ca/en/businesses/consumption-taxes/gsthst-and-qst/registering-for-the-gst-and-qst/
- Legal traps reel (unverified claims): see archive/ROADMAP.
