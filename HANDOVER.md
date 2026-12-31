# SKN ID · Technical cofounder handover

**Release decision — fictional development only.** The browser prototype and the local API can be exercised independently. Neither is cleared for personal health data or clinical use. No paid service, real identity provider, AI service or deployment has been enabled.

- [Browser walkthrough and tests](README.md) · [Repository, exclusions and asset review](docs/REPOSITORY.md)
- [Setup and HTTP reference](docs/API.md) · [Contracts](contracts/api.ts) · [Migrations 001–004](server/migrations)
- [Security, India review and release plan](docs/RELEASE.md)

## Questionnaire-first handover

[Flow, consent boundaries and integration acceptance tests](docs/QUESTIONNAIRE-FIRST.md). Only the local preview implements this flow. Keep real account services separate until the integration is reviewed.

## First session

1. Run the [clean setup](README.md#local-setup). Use a fresh browser profile. Choose Sign in and Explore a finished report at `/#welcome` and compare the saved routine before and after a simulated review.
2. Open `/reviewer` in the same browser profile and origin. Exercise an information request, resubmission, decision and an independent opinion. Verify that the user decides when to replace their routine.
3. Run the [development API](docs/API.md) separately. Generate a disposable key and database outside the project. Never share session files or export browser data to seed the API.
4. Read the [functional audit](FINAL-AUDIT.md), [India review](docs/INDIA-AUDIT.md) and [release gates](docs/RELEASE.md). Assign engineering, clinical, security and rights owners before moving beyond fictional accounts.

## Simulation boundaries

- The sign-in, reviewer gate, clinician profiles, reviews and inbox are simulated. Connect verified identities, practitioner registration, server-side consent, assignment, record versioning, delivery and revocation before using real cases.
- Recommendations use deterministic sample rules. No AI service is connected. Require clinical validation, maintained interaction data and escalation pathways. Review production scope before adding any model.
- [Opinion configuration](domain/opinions.ts) sets the first review to free, every additional opinion to ₹499 by default and the indicative turnaround to about 24 hours. Corrections remain free. Payments are simulated. Real billing needs authenticated quotes, settlement, idempotency, cancellation, refunds and reconciliation.
- Catalogue content, price comparisons and customer rating snapshots need licensed feeds, freshness checks and variant matching. Purchases happen off-site. Notifications require a consent-aware delivery service. Media, backups, observability, erasure and incident handling need production infrastructure.

## What runs today

The React 19 and Vite app uses hash routes and a separate reviewer entry at /reviewer. The graphite identity card opens a dedicated review at #review. The report keeps the profile, critical warnings and product alternatives visible. Review details include AM and PM routines, opinion history and the request flow. Accessible category controls, shared favourites, comparison, external buying links and explicit tracker replacement are preserved. The reviewed example uses a fictional clinician. No elapsed time can approve a report.

The Node 24 API implements authenticated development sessions, authorisation, validation, consent, encrypted records and a review workflow. A typed client exercises the API in integration tests. The API rejects browser origins. The browser remains a separate demo so a simulated login can never select a server identity. **There is no production browser-to-server session or synchronisation.**

## Code and data audit

| Area | Current behaviour and impact | Required change |
|---|---|---|
| src/onboarding/session.ts, src/state.tsx, src/data/storage.ts | Fictional email login, draft answers, profile, preferences, saved items, history, tracker, check-ins and notices in browser storage. Anyone with origin access can read or change demo state. | Ship a separate real entry point using authenticated server repositories. Retain only harmless UI preferences locally. Never import demo records. Clear in-memory caches on logout or account change. |
| src/data/cases.ts, src/pages/Reviewer.tsx | Demo reviewer gate, sample cases, explicit simulated status changes and same-origin tab events. Local decisions lack a durable audit trail. | Remove demo routes, timers and simulation controls from real builds. Use server assignment, versions and authenticated inbox refresh. Add admin assignment UI, credential verification and escalation flows. |
| Photo and history views | Temporary questionnaire previews use object URLs and tab messaging. Check-in thumbnails can persist locally. Reload can lose previews. Sample history is generated. | Disable real image inputs until consent, private media handling, deletion and access monitoring are validated. Separate photo permission by purpose. |
| domain/questions.ts, engine.ts, plan.ts, benefits.ts, reviews.ts | Pure TS shared by both runtimes. Fixed question options, budget bands, keyword checks, category order and ID-specific exceptions. Partial labels and free text can miss risks. | Version clinically approved rules, synonym lists and questionnaire schema. Validate every exclusion, escalation and reviewed override. Check changes to treatments and previous products before reuse. |
| domain/mock.ts, sources.ts, server/store.mjs | Twelve fixture products, generated images, sample INR values, partial ingredient lists, retailer snapshots and static URLs. The database is seeded once. Ranking still reads bundled fixtures. | Replace numeric array-index assumptions with stable product and formulation IDs. Use one verified catalogue repository for both ranking and display. Block stale or missing evidence. |
| src/components, src/pages, src/report.css | Responsive demo, local settings, routines and comparison. External links leave the app. Browser reminders depend on an open session. | Add loading, retry, offline, expired session, consent revocation and concurrent edit states. Implement server support for custom products, reminders, historical exports and delivery preferences. |
| server/*.mjs and contracts/api.ts | Synchronous SQLite, native HTTP, development identities, encrypted fields, transactional inbox and audit. No TLS, high availability, external delivery, real uploads or recovery service. JS handlers are outside the TS check. | Add typed handler validation against the contract, dependency and security CI, a production identity boundary, observability and tested recovery. |

## Data and decision flow

Accounts own sessions, consent, preferences, bookmarks, drafts, daily routines and check-ins. Dermatologist profiles extend accounts. Submission creates a questionnaire snapshot and a pending request. An administrator assigns a clinician. The assigned clinician may request clarification. The owner's response adds a new preliminary version. Explicit completion writes the approving actor, selected products, revised instructions, decision history and inbox event in one transaction. Reassignment revokes prior case access. Earlier reports keep their original stage. The tracker changes only on user action.

[RecommendationEngine](domain/recommend.ts) accepts the questionnaire including health, reactions and current products, first name and effective preferences. The local API intersects budget limits and combines exclusions. The engine returns a preliminary summary, approach, flags, holds, ordered steps, alternatives, benefits, timing, precautions and explanations. It runs deterministic fictional rules. The service rejects any generated stage other than preliminary. A changed filter during review requires fresh input through an information request or a new submission. Reviewed schedules and precautions are rebuilt from clinician steps. Only selected IDs carry approval. Future models must use the same boundary, with validated structured output and independent safety checks.

Catalogue rows and source records support brand, category, image, size, INR, benefits, attributes, ingredient text, availability, purchase and review links, counts, ratings and verification dates. Missing verification stays unknown. Before onboarding independent brands, require licensed photography, exact regional labels, evidence per claim, reviewer identity, dated price and stock, and source refresh or expiry. Suppress unsupported claims, ratings and badges. Catalogue popularity must never override eligibility.

## Proposed stack and ownership

Keep the web client, shared TS domain and Node service. Add a same-origin server session layer, standards-based identity, PostgreSQL with scoped queries and row-level policies, private encrypted object storage and a transactional outbox worker. Use the identity and photo interfaces in contracts/api.ts. No vendor has been selected.

1. Engineering should implement one server-backed vertical slice from sign-in through submission, assignment, review and inbox. Exercise the same tests against separate identities and devices. Follow with saved items, tracking, check-ins and settings. Retire demo code from the real bundle.
2. Product and clinical leads should agree on scope, age limits, escalation, practitioner responsibilities, evidence standards, regional catalogue and review turnaround.
3. Security and counsel must approve the threat model, data flows, jurisdiction, consent, retention, incident response and release gates in the [release plan](docs/RELEASE.md). Founders must approve providers, spend, hosting regions and deployment separately.

## Verification record

TypeScript, Vite build, server syntax, nine local API tests, recommendation regressions, 74 single choices, 2,430 cross-question pairs and 16 preference combinations passed. Browser suites covered onboarding and interruption, connected actions, usability, product options and two-tab review, independent opinions, simulated payment and free clarification. Screens ranged from 320 to 1440 px. Light and dark views were inspected. A separate automated accessibility spot check found no violations in the selected rules and screens. No lint command is configured. These checks do not establish clinical safety, cross-browser parity, legal compliance or production security. Test physical devices, assistive technology, restore, concurrency, abuse resistance and accessibility with real users before release.
