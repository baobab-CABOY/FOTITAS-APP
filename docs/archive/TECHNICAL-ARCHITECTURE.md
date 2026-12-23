# FOTITAS technical architecture

> **ARCHIVED 2026-12-23. Not a plan any more.** The only order of work is `docs/ROADMAP.md`. Replaced by `docs/ARCHITECTURE-REVIEW.md` (contracts) and `ROADMAP.md` §3 (parts). React is not the plan: plain files, React only if a screen needs it.

**Status:** owner-approved target architecture; implementation not started.  
**Decision date:** 2026-12-01  
**Scope:** long-term web, iOS and Android platform, with gradual migration from the existing V1.4.1 app.

This is the canonical technical direction. It describes the intended destination and migration constraints; it does not claim the proposed services or native builds are already implemented.

## 1. Owner-approved decisions

1. **Migration: gradual.** Keep the current single-file web app working. Introduce the new architecture alongside it, move capabilities in small tested slices, and do not discard or rewrite working printer/image-processing code without evidence and an explicit plan.
2. **Storage: hybrid and local-first.** Creative work and printing must remain useful offline. Local data is the working copy; cloud accounts and sync are optional conveniences. Uploads and community publication are explicit user actions.
3. **Business model: free core for life.** The core creative and printing experience remains free. The initial paid offer may be a one-time lifetime Pro unlock and optional one-time creative packs. No subscription at launch. Do not promise that a purchase on one store automatically unlocks every other store until platform billing rules and account-linking behaviour have been verified.

## 2. Target stack

| Layer | Choice | Responsibility |
|---|---|---|
| Shared app UI | React + TypeScript + Vite | New application shell and shared screens; typed interfaces and build pipeline |
| Native packaging | Capacitor | Package the shared web app for iOS and Android; expose native camera, file and printer APIs |
| Backend | Supabase | Authentication, PostgreSQL, object storage, Row Level Security (RLS), Edge Functions and database migrations |
| Web payments | Stripe | One-time web checkout and receipts |
| Mobile entitlements | RevenueCat | Store purchase integration, purchase restoration and entitlement events for iOS/Android |
| Email | Resend | Verification, password recovery and essential transactional messages |
| Source control / automation | GitHub + GitHub Actions | Code review, tests, web builds and Android automation; use Xcode Cloud or a verified macOS runner for iOS signing/builds |
| Optional later storage | Cloudflare R2 | Consider only if measured image-storage/egress costs justify the extra integration |

Capacitor and the chosen BLE plugin do not solve every printer transport. The BLE plugin supports BLE, not Bluetooth Classic SPP. Classic printers require a separately tested native Android adapter, an iOS-compatible bridge such as the planned ESP32 bridge, or another documented transport. Never infer support from a successful scan alone.

### Why this stack

- Capacitor preserves the existing web-first direction and lets the app evolve without rebuilding the creative experience in a separate React Native UI.
- React/TypeScript/Vite provide a maintainable module boundary and tooling for new work. They are introduced gradually, not used as a reason to rewrite index.html wholesale.
- Supabase avoids operating a custom server while providing a relational model, access policies, storage and server-side functions.
- Stripe and RevenueCat separate payment collection from entitlement decisions. Supabase remains the source of truth for application permissions.
- GitHub-hosted docs, migrations and tests give AI agents a reviewable, repeatable workflow.

## 3. Migration strategy

The current index.html remains the stable web release during the transition. multi/index.html remains a separate fork unless a task explicitly scopes it in.

Target monorepo shape (aspirational; create directories only when a milestone needs them):

~~~text
apps/
  web/                 # React + TypeScript + Vite web app
  native/              # Capacitor iOS/Android wrapper and native adapters
  admin/               # only when moderation/support tooling is needed
packages/
  creative-engine/     # image pipeline and creative operations
  printer-drivers/    # model/protocol-specific drivers
  printer-transport/  # Web Bluetooth, Capacitor BLE, serial/bridge adapters
  local-library/      # profiles, settings, Rolls and local persistence
  community/          # community domain and client
  entitlements/       # feature access contract
  shared/             # shared types, validation and utilities
supabase/
  migrations/
  functions/
  tests/
docs/
tests/
~~~

Do not create empty packages just to match this diagram. Extract a module only when it has a clear owner, interface and tests.

Migration sequence:
1. Define typed domain models and storage interfaces around the existing profile/settings/Roll data.
2. Build a small Vite/React shell and prove local persistence without changing the production app.
3. Add import/export compatibility for existing .fotitas files and migrate sample data safely.
4. Extract creative-engine functionality in small slices, retaining regression tests and comparing output.
5. Move printer drivers behind the existing transport contract; preserve current Web Bluetooth behaviour and add native adapters independently.
6. Add optional Supabase accounts and cloud sync only after local data ownership and migration behaviour are tested.
7. Add community and paid entitlements after account security, moderation and policy requirements are ready.
8. Package iOS and Android after native printer transport and real-device workflows pass.

## 4. Runtime and local-first data

### Local storage

- **Web/PWA:** IndexedDB for structured records and locally retained image blobs.
- **iOS/Android:** SQLite through a Capacitor-compatible adapter for structured records; app-private file storage for image binaries.
- Expose a shared repository interface so feature code does not depend directly on IndexedDB or SQLite.
- Keep the local library usable without login or network access.
- Never delete a user's local original merely because a cloud upload failed or a sync conflict occurred.
- Preserve .fotitas import/export compatibility. Add explicit, versioned migrations before changing stored formats.

### Cloud sync

Sync is opt-in and account-scoped. Use a durable outbox/queue, retry with backoff, idempotent operations and visible sync status. Treat image binaries separately from relational metadata.

Initial conflict policy:
- Settings: last-write-wins with server timestamps, with device-local changes queued offline.
- Immutable creative assets / Roll items: create stable IDs and sync as additions; do not silently overwrite binary originals.
- Deletions: use tombstones and explicit user intent; do not interpret a missing local item as a deletion.
- Conflicts that could lose user work must be surfaced or preserved as copies, not silently discarded.

Do not build bidirectional sync until export/import, retries, duplicate prevention, account switching and deletion have tests.

## 5. Backend domain and data model

Supabase is the backend, with PostgreSQL as the canonical shared-data store and object storage for binary assets. Proposed initial entities:

| Entity | Purpose |
|---|---|
| profiles | Auth-linked user profile, unique username, avatar path, bio and privacy settings |
| user_settings | Synced settings explicitly selected by the user |
| rolls | User-owned collections / print history |
| roll_items | Creative item metadata, processing recipe, dimensions and storage references |
| assets | Object-storage metadata, ownership, visibility, checksum and lifecycle |
| posts | Community publications referencing explicitly shared assets |
| likes, comments, follows | Community interactions |
| reports, blocks | User safety and moderation |
| entitlements | Server-maintained feature access and purchase provenance |

Use UUID primary keys, UTC timestamps, schema migrations and explicit ownership fields. Keep large image data out of PostgreSQL rows.

### Storage buckets

- Private user-library bucket: private by default; access through authenticated policies or short-lived signed URLs.
- Public/community media bucket: only for content the user deliberately publishes; publication must be a separate action from backup/sync.
- Temporary processing bucket, if later needed: short retention and automatic cleanup.

Avoid storing unnecessary duplicate image binaries. Store the original only when the user opts into backup; store the printable derivative and recipe only when they add real value.

## 6. Security, privacy and moderation

Security is part of the architecture, not a later polish task.

- Enable and test RLS on every user-owned table. A user must never read or mutate another user's private rows.
- Storage policies must enforce ownership and publication visibility.
- Never ship Supabase service-role keys, Stripe secrets, RevenueCat secret keys or webhook secrets in the client.
- Use Edge Functions for privileged operations, payment webhook verification, entitlement reconciliation, quotas and moderation actions.
- Validate inputs server-side; add rate limits and abuse controls to public interactions.
- Use signed, short-lived URLs for private media.
- Provide account export and deletion, including an understandable explanation of local copies, cloud objects and community posts.
- Include report, block, moderation queue and community terms before enabling public user-generated content.
- Separate development, staging and production projects/credentials. Use least-privilege access for AI agents.
- Back up production data and periodically test restore; a backup that has never been restored is not a verified recovery plan.
- Keep private creative work private by default. Do not add analytics or uploads without a clear purpose, disclosure and user choice.

## 7. Membership and payment architecture

The initial model is **free core + optional one-time lifetime Pro**, not a subscription.

- The client may display cached entitlement state for offline use, but server-side operations must verify the current entitlement.
- Web checkout uses Stripe. iOS/Android digital feature unlocks use the relevant store purchase mechanisms, with RevenueCat managing purchase state and restoration.
- Verified payment events update a server-owned entitlement record in Supabase. Clients cannot grant themselves Pro by editing local storage or request payloads.
- Keep product identifiers and entitlement names platform-neutral (for example, pro_lifetime), while recording purchase platform, transaction reference and verification state.
- Handle refunds, chargebacks, revocations, restore purchases, account linking and duplicate accounts.
- Do not make cross-platform purchase portability promises until Apple/Google policy and the exact RevenueCat/Stripe flow are reviewed and tested.
- Creative packs may be separate one-time purchases later. No subscription until there is sustained, recurring value and an explicit owner decision.

## 8. Printer and native platform architecture

Keep three concerns separate:

1. **Driver:** knows a printer protocol and transforms print jobs into device commands.
2. **Transport:** connects, writes, receives notifications and disconnects.
3. **Platform adapter:** Web Bluetooth, Capacitor BLE, Android Classic transport or ESP32 bridge.

New driver code must not call navigator.bluetooth directly. Continue following docs/STORE-PORT.md and docs/PRINTER-PROTOCOLS.md. Every claimed printer model needs a real-print record in docs/STATUS.md; simulation and connection are not proof.

Native packaging must add meaningful native value (reliable BLE, camera/file integration and share workflows), not be a thin website wrapper. Test on actual iPhones/Android devices and real printers before store claims or release.

## 9. AI-agent delivery model

Agents should be able to implement and maintain most routine work through documented, testable tasks.

Required workflow:
1. Read AGENTS.md, this architecture and the task's relevant docs.
2. Create a focused branch and issue/PR with acceptance criteria.
3. Implement the smallest complete vertical slice.
4. Add or update tests, migrations and documentation.
5. Run checks and report exact outcomes; never claim hardware verification from simulation.
6. Request human review for production deploys, destructive data migrations, billing/product changes, moderation policy changes, secrets, access-control changes and user-data deletion.
7. Merge/release only through the approved workflow; monitor errors and document rollback.

Agents may use development/staging credentials with least privilege. Production secrets must not be exposed to general-purpose coding agents. Keep migrations, API contracts, data model and operational runbooks in the repository so different agents can work consistently.

## 10. First implementation milestone: M1 — platform foundation

**Goal:** prove that the new app shell and typed local-library boundary can coexist with the current app without losing user data.

Scope:
- Scaffold React + TypeScript + Vite in a new app directory; do not replace or edit the production index.html as part of the scaffold.
- Define versioned types for Profile, Settings, Roll and RollItem, plus validation.
- Define a storage repository interface and implement the web IndexedDB adapter.
- Add import/export compatibility tests using representative existing .fotitas files and profile/Roll fixtures.
- Build a minimal development screen to create, list, edit and delete test records (deletion only in the isolated test dataset).
- Add unit tests for persistence, reload, migration, duplicate imports and export round-trip.
- Add CI for type-check, lint (if configured) and tests.
- Document how to run the new app and how it remains separate from the current release.

Acceptance criteria:
1. Existing GitHub Pages app and multi/index.html remain unchanged and deployable.
2. New Vite app runs locally and builds successfully.
3. Profile, settings, Roll and RollItem records persist after reload.
4. Existing .fotitas fixtures import and export without loss of supported fields.
5. Failed imports do not partially overwrite existing user data.
6. Tests prove duplicate import handling and versioned migration behaviour.
7. No cloud upload, account requirement, payment code or native printer code is introduced in M1.
8. CI runs the same documented checks on every pull request.

Out of scope for M1: Supabase, real authentication, cloud sync, community backend, payment processing, native iOS/Android builds, and broad extraction of the image or printer engines.

**M1 exit gate:** the owner can open the new web app, create a test library, reload it, export it and re-import it, while the current production app remains unaffected.
