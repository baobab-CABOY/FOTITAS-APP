# FOTITAS legal pack: terms, privacy, review

Started 2026-12-17 (Claude, owner request: "add General-Legal/legal-templates to the roadmap, build the contracts for using the app, criticise, make the best one to protect me and the company").

**Not legal advice.** Claude is not a lawyer. Everything here is a drafting and research aid for the lawyer review planned in `ROADMAP.md` (stages 2 and 3) and `LAUNCH-CHECKLIST.md` (A1, A4, A5, A6, A8).

## Files

| File | What | State |
|---|---|---|
| `terms.html` | Terms of use **v2.1** | Draft, not in force (app still shows agreement `v1`, `AGREE_V = 'v1'`) |
| `privacy.html` | Privacy policy **p1** (new) | Draft, not in force, not linked from the app yet |
| this file | Review + open items | — |

Source used: [General-Legal/legal-templates](https://github.com/General-Legal/legal-templates) (CC0 1.0, attorney-drafted, US-oriented). Templates read: `terms-of-use`, `privacy-policy-gdpr`. Others in that repo that FOTITAS may need later: `mutual-nda` / `one-way-nda` (printer makers, partners), `advisor-agreement`, `dpa-global` (only if FOTITAS ever processes data for business customers), `cookie-notice` (not needed while there are no cookies or trackers).

## 1. Critique of the General Legal templates for FOTITAS

Good base, wrong country. What was **taken**:
- Licence to use + restrictions (no resale, no competing product, no getting around limits) → terms §3 "Using the app".
- Feedback licence → terms §3 "Ideas and feedback". FOTITAS collects suggestions, ideas, challenges, polls, printer reports and community mods; v2 had no licence for them. **Biggest gap closed.**
- "No settling a claim without our consent" in the indemnity → §15.
- Interactions between users are theirs → §10.
- Electronic notices, assignment, force majeure-style wording → §23.
- Privacy policy structure (collect / use / share / retain / rights / children / transfer / contact) and the EU legal-basis paragraph → `privacy.html`.

What was **rejected**, and why:
- **Forced arbitration + class-action waiver + jury waiver (template §11).** The Québec *Consumer Protection Act* (s. 11.1) makes a clause forcing a consumer into arbitration or blocking a class action unenforceable. It would protect nothing in Québec, and makes the terms look hostile. Replaced by: contact us first, Montréal courts incl. Small Claims, consumer's home courts where the law says so.
- **California governing law, US state notices, Cal. Civ. Code 1542 release, US export clause.** Not our law. A broad "release" of all claims against a Québec consumer is not valid (Civil Code art. 1474: no excluding liability for bodily/moral injury or intentional/gross fault).
- **18+ only.** Too strict for a crafty app with Kid mode; replaced by the 14+ rule below.
- **Tracking / cookie / ad / "sale" sections of the privacy template.** FOTITAS has none of these; claiming them would be false. The policy says so plainly instead.
- **"Changes apply when you keep using the site".** Québec CPA s. 11.2 requires written notice at least 30 days before, with the new and old clause, the date, and the right to refuse and cancel. §20 now says that.

## 2. Critique of our own terms v2 (fixed in v2.1)

1. **Contradiction with the live server.** v2 §19 said deleting an account deletes your posts. Since 2026-12-14 (DECISIONS, `v184_keep_posts` applied) posts **stay**, still showing the author's username. v2.1 §19 and privacy §9 now say so. Open: see 3.3.
2. **No feedback / suggestions licence** (see above).
3. **Community mods and printer profiles were not "posts"**, so CC0 and the user's promises did not clearly cover shared code. §6 now covers mods, printer profiles, ideas, challenges, polls.
4. **No licence limits on the app itself.** The repo is public with **no LICENSE file**, which means "all rights reserved" by default; §3 now states that seeing the code is not a licence. (Owner choice later: keep it that way, or pick a licence.)
5. **Age rule let under-14s get an account with a parent.** That triggers Québec Law 25 parental consent and US COPPA (under 13) obligations we cannot verify. v2.1: no account under 14, at all; younger children use the app on device only. **Needs the owner's OK** (it is a product rule).
6. **Changes clause** did not meet Québec CPA s. 11.2 (see above).
7. **No DMCA agent**: US safe harbour needs a registered agent. Placeholder added in §10; registration (~US$6) still archive/ROADMAP "Legal traps" #6.
8. **Server location not disclosed.** Supabase project FOTITAS is in **AWS us-east-1 (USA)** (checked 2026-12-17 via Supabase connector). Now disclosed in §13 and privacy §8.

## 3. Things no contract can fix (most important for "protect me")

1. **Run FOTITAS through a company, not as yourself.** Terms limit liability towards users; they do not stop a claim (or a regulator's fine) reaching the person who runs the service. A corporation (Québec or federal) puts the company, not your own savings, in front. Then put the company's legal name in `[OPERATOR LEGAL NAME]`, sign store accounts as the company, and get liability insurance (cyber + general) before paid launch. (lawyer + accountant)
2. **Data in the USA needs a privacy impact assessment** before personal info of Québec residents goes outside Québec (Law 25, private-sector act s. 17). Two ways out: write the PIA (a few pages; template from the CAI), or move the database to `ca-central-1` (your ART-INSIGHTS project already lives there). Moving before launch is cheaper than later.
3. **Kept posts still show the username** after account deletion. Under Law 25 / GDPR a username is personal information and the person asked to leave. Suggest: on deletion, replace `author` with "deleted account" (one SQL line in `delete_me`). Owner decision.
4. **French first.** Charter of the French Language: a contract of adhesion must be offered in French before English. Neither page can come into force in English only.
5. **Privacy officer + contact email** (Law 25; Apple UGC rule). One hour of work, blocks everything else.
6. **Public hidden-post images** (`community` bucket serves a hidden picture to anyone with its link, archive/ROADMAP security list). A takedown that leaves the file online weakens §9/§10.
7. **Password reset by SQL** (LAUNCH A9): an identity check is needed, or someone can take over an account by asking.

## 4. Before these come into force (checklist)

- [ ] Owner: company or own name? → legal name, city, mailing address, contact + privacy email.
- [x] Owner OK on: 14+ accounts only; "deleted account" on kept posts (2026-12-17). App age box done V1.9.1; server `v191_deleted_author.sql` applied 2026-12-18.
- [ ] PIA for US storage, or move Supabase to Canada.
- [~] French versions: `terms-fr.html` and `privacy-fr.html` drafted 2027-01-01 (owner: "yes to the french version now"), working translations of terms v2.1 / privacy p1. Still to do: lawyer review of the French text; show French first when the app links the pages (item below); keep both languages in step on every change.
- [ ] Lawyer review (send this file + both pages; questions below).
- [ ] DMCA agent registered.
- [ ] App: link terms + privacy from sign-up, Community, Profile and the store listings; `AGREE_V` → `v2` and the posts insert policy that checks `version = 'v1'`; ask everyone to accept v2 (30-day notice rule does not apply to a first acceptance, lawyer to confirm).
- [ ] Store: App Privacy "nutrition label" matches privacy §3–§5; Play Data safety form.
- [ ] Paid features: add a sales section (price, renewal, cancel, refunds; Québec distance-contract rules) when Pro arrives.

## 5. Questions for the lawyer

1. Is the CC0 dedication + moral-rights waiver (§6) valid for Québec consumers, and does the fallback licence hold?
2. Is the indemnity (§15) worth keeping against consumers, or only against business users?
3. CA$50 cap (§17): fine with §18 savings, or should it be dropped for consumers?
4. 14+ accounts: enough for COPPA (no under-13 accounts) and Law 25 (no parental consent needed at 14+)?
5. Kept posts after deletion (now shown as "deleted account") vs. the right to de-indexing / erasure (Law 25 s. 28.1, GDPR art. 17).
6. Does a first acceptance of v2 by existing v1 users need the 30-day notice?
7. PIA content for Supabase US, or recommend moving to Canada?
8. French first (Charter art. 55): is a link "Version française" plus French shown first in the app enough, and which version should prevail if they differ (§22)? Please also review the French text itself.

## Regular review (monthly scheduled task, owner request 2026-12-17)

A scheduled task "FOTITAS monthly legal review" runs on the 1st of each month at 19:43 Montréal time (first run 2027-01-01). Each run:
- lists every region where FOTITAS is available or planned (web worldwide, stores, Québec base, US server),
- checks the app against the documents (new data, features, kids, payments),
- researches law changes per region with primary sources,
- writes `docs/legal-reviews/YYYY-MM.md` (ranked findings + proposed wording) and adds a line to the Review log below,
- puts proposed edits to `terms.html` / `privacy.html` on a branch `legal/review-YYYY-MM`. **Nothing reaches main without the owner's approval in chat.**

## Review log
- 2026-12-17: first review (this file), terms v2.1 + privacy p1 drafts.
- 2026-12-17: owner approved 14+ accounts and "deleted account"; V1.9.1 age box, privacy §9 updated.
- 2027-01-01: monthly check; owner said yes to French versions now → `terms-fr.html`, `privacy-fr.html`, terms §22 rewritten (which version prevails is a lawyer question).
