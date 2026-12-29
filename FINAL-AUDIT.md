# SKN ID · Final product audit and technical handover

[India localisation audit, verification and outstanding approvals](docs/INDIA-AUDIT.md)

**Decision — suitable for a supervised demonstration with fictional data. Keep real users, medical information and payments out of this build.** The consumer app and reviewer workspace exchange simulated cases in the same browser. The development API passes separate integration tests. No browser journey in this report ran through that API.

This audit covers the public site, React app, shared TypeScript domain, reviewer workspace, contracts, local Node service, SQLite migrations, documentation and automated tests. It compares the original brief, Phase 2 onboarding, Phase 3/4 refinements and UX audit, master questionnaire, recommendation rules, Phase 5 preparation, independent opinions and subsequent report, retailer, calendar and writing changes. It is a functional and UX assessment, not a clinical, legal or security certification.

**Reading the evidence.** Sections 1–3 inventory implemented behaviour from source. Section 4 identifies what was actually exercised. No test result is implied for a branch just because it is listed. The [inventory appendix](docs/evidence/inventory.md) enumerates the questionnaire prompts, choices, products, ratings sources and every retailer URL. The [HTTP reference](docs/API.md) inventories the backend by method, path, payload and role. Raw screenshots and logs stay with the original local audit. See the [handover](HANDOVER.md) for the latest reproducible checks.

### Follow-up verification · pricing and interface corrections

The first dermatologist review is free. Every additional opinion requires the current quoted simulated fee, initially ₹499. Corrections remain free. Pending reports show preliminary recommendations and completed reports offer a direct profile link. Migration 004 preserves recorded fees and applies the new pricing requirement to new requests. It runs on development API startup. Only disposable databases were used for verification.

- 8/8 service and migration tests, paid opinion and portal checks, accessibility and settings, identity and opinions, calendar and screen checks. Older results below refer to the original audit.
- Pending mobile · Pending desktop · Payment preview · Account · Long email · Edit routine · Confirmation

## 1. Screens, routes and interaction states

The client uses hash routes. The reviewer workspace is a separate pathname. A signed-out visitor opening a protected destination sees the public page. A first-time account without a submission sees the questionnaire completion view on report-dependent routes. An unfinished edit can coexist with an older submitted report. Unrecognised signed-in routes and invalid product IDs fall back to Home.

| Location | Screen and states |
|---|---|
| / and #welcome | Public landing, editorial cover, how it works, review and second opinion, discovery, tracking, FAQ disclosures and footer. Signed-in CTA opens the app. Theme switch and section jumps. |
| #create, #signin | First name and fictional email on creation, email on return, cross-links, finished example, required, invalid, duplicate and unknown account states. No real identity check. |
| #intro | Welcome, questionnaire start or defer to Home. |
| #questions | Introduction fallback, ten individual core screens, additional notes, optional photos, editable final summary, consent, Save & Exit dialog, validation and save failure. Submitted fallback displays SKN ID. |
| #home | New and partial profiles, returning user greeting and date, pending, information needed or complete review, AM/PM preview, progress, picks or no matches, check-in. |
| #skin | Incomplete progress or identity card, reviewer link when assigned, status, View review, expanded editable skin profile, precautions or review changes, filters, saved shortcut, category stacks. Light phone and light desktop. |
| #review | Preliminary, pending, under review, information requested, held or completed feedback. Products and changes expanded, AM/PM instructions, safety, add routine and independent review actions. |
| #doctor | Assigned primary reviewer portrait or fallback, biography, specialisation and disclosure of unverified credentials. Other opinion profiles are inline. |
| #products | Product options, category browsing, comparison, preference filters, warnings, empty and reset states. |
| #product/0 through #product/11 | Product detail, image/loading/failure, save, size and price, available ratings, rationale, schedule and use, precautions, ingredients, attribute and review sources, purchase and routine actions. |
| #saved | Saved grid, quick actions, purchase, assignment, remove and undo, empty discovery CTA. The test deliberately simulates an image failure. |
| #routine | Seven-day view, selected date, daily progress, check-in, AM/PM, rest days, empty/single/multiple steps, reorder, add/edit/remove, personal notes and applicable precautions. Month dialog, bounded navigation, past dates, Today. |
| #profile | Identity, personal details, skin information, preferences, saved count, appearance, alerts, privacy, help, terms, sign out, delete or reset. |
| #history | Questionnaire history, expandable submissions and available archived opinion histories, restart or edit. |
| /reviewer | Fictional access gate, role selector, pending, waiting for answers and completed queues, counts, examples, empty/error/retry, case editor, information request, completed case, independent opinion and correction reply. Optional opinion query selects a reviewer. No consumer navigation link. |
| Service only | Administrator assignment, reassignment and audit access. No admin screen. |

**Overlays and shared controls.** The three main destinations are Home, SKN ID and Routine. Mobile uses floating navigation and desktop a rail. Header actions open appearance, inbox and Profile. Native dialogs include Save & Exit, calendar, opinion request, comparison/history, information reply and issue report. The [panel registry](src/components/Panels.tsx) adds product options, Where to buy, preferences, add routine, choose product, custom product, add/edit assignment, check-in, personal details, delete/reset, appearance, notification settings, notifications, review simulation, help, privacy and terms. Nested states include replacement acknowledgement, removal confirmation, disabled actions, offline store links, clipboard fallback, paid simulation consent, read/unread and retry. Inline disclosures include FAQ, review changes, guidance, routine instructions, comparison and history. Toast states include success, undo, View saved and storage failure.

## 2. Feature inventory and requirements comparison

| Requirement group | Implemented scope and gaps |
|---|---|
| Visual system | Archivo and Inter, monochrome surfaces, restrained saved hearts and reflection, green completion and lowest price, warning text and icons, text-led actions, floating mobile navigation. Static foil preserves the fingerprint, with pearl and graphite variants. No motion dependency. |
| Account and progress | Device-specific example accounts, editable personal details, sign out, delete, reset, automatic answer persistence, progress on Home and incomplete SKN ID. Each valid core question contributes 10%. Required child fields count within their parent. Optional notes, photos and submission consent add nothing. |
| Questionnaire | Age, skin feel, concerns, sensitivity, ten Monk swatches plus uncertainty and non-disclosure, allergies, health, existing routine, sun and budget. Multi-select concerns, allergies and health. Exclusive answers, Other text, concern context, reactions, allergy details, conditions, prescriptions, hormonal or pregnancy context and product text. Optional notes and up to three consented photo previews, replace/remove, device camera where supported, back, continue, skip, review and edit. Underage preview restrictions exist. No verified guardian flow. |
| Personalisation | Shared deterministic rules, profile summary, holds, exclusions, budget and preference matching, ranking, relevant categories, one or two benefits, separate attributes, product instructions and contextual warnings. Tone is contextual. Clinical safety and factual completeness remain unverified. |
| Routine and alternatives | AM/PM order and frequency, alternating evenings, whole-period addition, single product assignment, duplicate/category conflict handling and explicit replacement. Category options, compare unit cost, attributes and rationale. The 12-item catalogue cannot ensure three choices for every combination. Unreviewed alternatives stay distinct. |
| Commerce | Saved hearts, independent tracker assignments, rating notch where sourced, rating total and written review count, purchase sheet, price sorting, stock, shipping where known, verification date and external links. Snapshot data only. Some listings have no logo or delivery quote. |
| Daily history | Shared week and month records, due-step progress, check-in feeling, notes, optional thumbnail, past read-only steps and check-ins, editable daily personal notes. Present-day edits preserve earlier steps. Local history can extend beyond 30 days. API parity is outstanding. |
| Review workflow | Preliminary output, estimated turnaround, simulated status transitions, personalised notes, changes, requests for information, revised submission, reviewer changes to product, placement, use and precautions, completion and in-app notifications. A reviewer can inspect consented temporary images while available. |
| Independent opinions | Initial review free. Second and later opinions show a configurable simulated ₹499 offer, approximately 24 hours and inclusions. Optional reason/questions, consent, different reviewer, pending guard, chronology, separate notes and recommendations, difference comparison and clarification prompt. No automatic tracker replacement. Free corrections via Opinion history → Report an issue. |
| Settings and support | Review, product and routine notification preferences, read status, in-app reminders, appearance, saved count, help and privacy information. No live support, push or email. |
| Technical readiness | Typed contracts, shared engine, local service, schema, migrations, validation, consent, scoped access, audit and tests exist. Production authentication, browser integration, real media, live services and operational controls remain open. |

Later decisions take precedence where briefs differ. Routine details moved off the report overview into View review. Review changes stay between the skin profile and recommendations. Filters replace repeated budget text. Independent paid simulations extend the earlier single-opinion limit. Corrections remain free. One calendar replaces the second 30-day grid. The static foil replaces the original brushed finish. The current visual brief preserves the existing desktop rail and mobile navigation.

## 3. Supported end-to-end flows

1. Open the public page, create an example account, start or defer, answer, exit, resume, edit, consent and submit. Read preliminary recommendations and status.
2. Return by signing in or reloading. Open a saved draft or submitted report, update answers and revisit previous submissions. Questionnaire photo previews are temporary.
3. Open the separate reviewer workspace in the same browser profile. Select the assigned reviewer, inspect flags, responses and recommendations, request information or edit a plan and complete it. The consumer sees the update and can choose whether to apply changes.
4. Filter or compare alternatives, open a product, save or undo, inspect offers, add a step or a full AM/PM routine, confirm replacement, reorder, mark complete and check in. Reopen a historical day to read it or save personal notes.
5. Open a completed report, request a second opinion, consent, respond to questions, receive the result and compare opinions. Report an issue without a fee or confirm a later simulated paid opinion. The original stays accessible.
6. Manage settings, read notifications, use help, sign out, return or delete the example account. Browser identity is simulated throughout.

## 4. Verified functionality and audit evidence

Tests used disposable Chrome contexts, example identities, synthetic images and temporary SQLite databases. No public deployment, live payments, clinical contact, real account migration or external checkout was performed. Results refer to the local build. Scripts ran in groups, with isolated reruns where noted.

| Evidence | Observed result |
|---|---|
| Build and syntax | Node 24.24.0, strict TypeScript check, Vite production build and syntax checks for all six server modules passed. No lint script is configured. |
| API and domain | 7/7 API tests passed. Session expiry, origin and role boundaries, consent, owner isolation, deletion, case revisions and assignment, photo fixture lifecycle, catalogue, audit, changed preferences, independent eligibility, duplicate prevention and corrections. Domain assertions covered migration, compatibility, budgets, price sorting, size, stock and fallback. |
| [Combination suite](tests/matrix.mjs) | 74 individual choices, 2,430 pairs across different questions and 16 preference sets exercised with baseline answers. 27 distinct selections observed. Includes holds, underage, allergy, treatment and low-budget cases. This is pairwise coverage, not exhaustive combinations or clinical validation. |
| Onboarding and portal | Questionnaire at all six widths. Conditional text, validation, interrupted answers, Save & Exit, sign-in resume, 50% and 100% progress, skipped sections, consent, photo previews, edits, submission, recommendations and routines. Two-tab landing-to-review workflow at 320, 390, 1024 and 1440. Information request and resubmission branch at 390. |
| Connected, opinions and usability | Connected product, tracker, profile, simulated review, notifications and deletion journeys at 390 and 1440. Opinion and usability suites at 320, 390, 768 and 1440. Initial review and paid opinion simulations, independent assignment, history, correction, unchanged original, saved state, undo, offline recovery, keyboard and focus checks passed. |
| Options and identity | Options and identity passed at all six widths, including both foil variants and review navigation. The subsequent retailer suite in this log timed out at 1440 waiting for the offers panel after 390 passed. |
| Retailer reruns | Three consecutive isolated runs passed at 390, 1440, 320 and 768. Checked chips, combined preference sets, Profile and panel persistence, changes position, expanded feedback, lowest price and unavailable listings. The earlier timeout remains unexplained. |
| Calendar and surfaces | At every width in both themes, exercised week/month navigation across December–February, previous-year dates, today, independent notes across reload, old photo and check-in, reorder, removal and historical integrity. Single and empty steps checked at every width. Surface runs checked public, account, main routes and reviewer views for horizontal overflow, product image error/recovery, delayed photo preparation, invalid file handling and price/action alignment. |
| Profile | Help disclosures, privacy, terms, appearance, notification preference persistence and reviewer queue recovery after simulated storage denial passed at 390. The first test harness failed to restore the browser property. Restoring its original descriptor fixed the test. |
| Links and accessibility | All 12 detail routes matched displayed price labels and 20 ordered link targets with opener protections. The expected URLs come from the same catalogue. Independent retrieval and accessibility limits follow. |

**Retailer retrieval.** Read-only web checks identified product pages for 17 of 20 destinations. [Blinkit Sepicalm](https://blinkit.com/prn/minimalist-sepicalm-3percent-moisturizer/prid/500358) returned raw markup. The retrieval tool could not access [Nykaa Hyaluronic + PGA](https://www.nykaa.com/minimalist-hyaluronic-pga-02percent-face-serum-mini/p/24846624) or [Nykaa Multi-Vitamin SPF](https://www.nykaa.com/minimalist-multi-vitamin-spf-50-pa-sunscreen-for-complete-sun-protection/p/2812174). These are inconclusive, not confirmed broken. Live prices, delivery, stock, redirects by location, review totals and checkout were not validated. See the [per-link record](docs/evidence/inventory.md).

**Responsive evidence.** 320, 390, 430, 768, 1024 and 1440 CSS pixels each passed dark and light surface checks. These are desktop Chrome viewports. Inspection included rendered mobile public, create, routine, calendar, mixed saved products, detail, reviewer and ID views plus the desktop ID. A view height or screenshot can show content continuing behind the fixed navigation. Keyboard/scroll checks sampled reachability. Physical devices, virtual keyboards, Safari, Firefox, assistive technology and every possible text length remain untested.

### Nielsen usability review

Applied the [ten heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) as an expert review. These observations do not substitute for participant research.

| Heuristic | Finding and next check |
|---|---|
| Visibility of system status | Draft percentage, saved state, progress, stock, pending and completion are visible. Test long network delays when the API is connected. |
| Match with the real world | Natural dates, AM/PM and per-product INR support everyday use. Confirm whether users recognise the paired calendar bars without opening the month legend. |
| User control and freedom | Back, Skip, Save & Exit, undo, explicit replacement, Today and independent opinions give control. Unsaved personal notes can be lost on route exit or reload. |
| Consistency and standards | Shared product footer, step component, centred status icon, saved hearts, review terminology and purchase hierarchy. Multiple overlay implementations still need ongoing parity checks. |
| Error prevention | Exclusive answers, conditional requirements, consent, disabled controls and replacement confirmation help. Device-only identity remains unsuitable for sensitive information. |
| Recognition rather than recall | Answer summary, assigned times, history and comparisons reduce memory demands. Secondary reviewers have sparse profiles. |
| Flexibility and efficiency | Quick filters mirror the full preferences panel. Compare, add routine and month selection reduce repetition. Long date ranges still require repeated month navigation. |
| Aesthetic and minimalist design | One signature card, separate profile, changes before products, compact warnings and a single calendar. Narrow layouts still allocate several lines to the disclosure. |
| Error recognition and recovery | Actionable validation, offline fallback, retry and reviewer queue recovery. Data damaged beyond parsing requires support outside this preview. |
| Help and documentation | FAQ, help, product sources and free issue reporting exist. Live support and escalation are outstanding. |

### UX laws

Using the [Laws of UX](https://lawsofux.com/) as design checks, not measured outcomes.

| Principle | Application and remaining risk |
|---|---|
| Fitts | Prominent primary actions and reachable mobile navigation. Verify the smaller day, heart and ordering targets with real touch users. |
| Hick | One question at a time, short preferences row and relevant categories. Long multi-select lists still require scanning. |
| Jakob | Familiar hearts, switches, dialogs, back actions and calendars. Check recognition of the fingerprint destination with new users. |
| Miller | Grouped answers, AM/PM steps and one or two benefits per card limit recall burden. Avoid interpreting seven as a universal maximum. |
| Proximity | Step controls stay with the product. Review changes sit adjacent to the profile. |
| Similarity | Consistent footer actions, photo proportions and step controls across counts and price availability. |
| Common region | The identity, profile, review and product groups have distinct surfaces. A single day selection governs tracking. |
| Tesler | Sorting, valid-question progress, conflict prompts and offer entitlement are handled by the system. Unknown ingredient combinations require informed review. |

### Accessibility against WCAG 2.2 AA

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) informed this scope. The [axe runner](tests/accessibility.cjs) used axe-core 4.10.3 with WCAG A/AA tags in Chrome at 390 and 1440. **Zero automated violations reported on the sampled states.** The runner reports violations only. Incomplete checks, usability and the entire conformance claim require human evaluation. It covered landing, create, Home, report, review, doctor, products, one detail, saved, history, routine, month, opinion request, answer summary, a question, reviewer gate, queue and case. Different themes were sampled, not every dialog in both.

| Criteria grouped by task | Evidence and limits |
|---|---|
| 1.1.1, 1.3.1–5 | Images, accessible names, headings, grouped fields, selected states and date labels inspected. Review reading order, input purpose/autocomplete, orientation and swatch descriptions with a screen reader. |
| 1.4.1, 1.4.3–5, 1.4.10–13 | Text accompanies prices and warnings. Icons and progress supplement colour. Reflow checked to 320. Manually check foil/photographic contrast, marker contrast, forced colours, text spacing and enlarged text. Desktop reflow alone does not validate zoom. |
| 2.1.1–2, 2.1.4, 2.4.1–7, 2.4.11 | Keyboard traversal, Escape, focus return and navigation visibility sampled. Route titles and focused headings present. Check bypass of repeated navigation, complete focus order and obscured focus with sticky controls in other engines. |
| 2.2.1–2, 2.3.1 | No required timed survey or flashing content found. Undo is time limited with hover/focus pause. Validate announcement timing and future session expiry warnings. |
| 2.5.1–4, 2.5.7–8 | Reorder buttons and category controls provide alternatives to dragging. Verify target spacing, pointer cancellation and voice input across the full device matrix. |
| 3.1.1–2, 3.2.1–4, 3.2.6 | English document language, stable navigation, explicit Continue, consistent help placement. Human review of terminology and context changes remains. |
| 3.3.1–4, 3.3.7–8 | Error text, review before submission, reused answers and confirmation tested in selected flows. Real authentication and payment accessibility require new assessment. |
| 4.1.2–3 | Native controls, modal names, pressed states, status and alert regions inspected. Live announcements, tab changes, reading order and recovery need VoiceOver, TalkBack and NVDA checks. |

No time-based media, audio control or motion-only feature was identified. Future media would change the relevant criteria.

## 5. Bugs and usability issues addressed

- The browser tracker pruned older entries on use. Stopped pruning, retained legacy keys and added date-specific notes and historical custom item descriptions. Previously removed records cannot be reconstructed.
- Replaced duplicate calendars with one shared week/month history. Past dates show their own schedule, completion and check-in. A visually stray calendar spacer dot found in inspection was removed. Rest-only periods no longer show 0/0.
- Extracted one reusable routine step. Disabled unavailable reorder actions in place. Separated price, assignment and action space to align unpriced and priced cards. Muted unavailable prices. Reset detail image state when the product changes.
- Retained the fingerprint and integrated edge reflection. Added light pearl and dark graphite finishes, removed the review tick and removed the redundant range above stacks.
- Removed a direct consumer link to the simulated reviewer portal, kept the independent entry, and added a recoverable queue error. Replaced technical account, storage, workspace and status copy with concise user actions. Kept consent, device privacy, simulation and safety disclosures.
- Centralised preview visibility in [src/config.tsx](src/config.tsx). A production build or mode variable alone cannot hide the notice. The five service verification flags are false. Contextual disclosures remain in the preview components.

These are implementation changes. The table in section 4 defines test coverage. Historical custom-description edits, every rest-only combination and every error string were not separately exercised.

## 6. Remaining issues and decisions

| Priority | Finding | Decision or follow-up |
|---|---|---|
| Stop real use | The browser role gate and example email provide no identity assurance. Cases can be read by someone with access to the same browser. | Approve identity, reviewer verification, authorisation boundaries and a server-backed session design before any real pilot. |
| Stop real use | Rules depend on partial ingredient lists, flags and keywords. Unknown interactions, new formulations and medical nuance can be missed. Text differences between opinions cannot reliably identify every clinical conflict. | Require clinical ownership, evidence review, validation and escalation. Keep free corrections distinct from paid opinions. |
| Stop real use | Preview history persists across months. The service enforces a 30-day window and IST days. Separate personal notes, custom products, local photos and browser preferences do not have full service parity. | Agree retention, consent, deletion, timezone, storage capacity, migration and recovery before changing the server. No server retention change was made. |
| High | Local writes and cross-tab events do not provide a transactional multi-device history. Draft thumbnails consume quota. The server and frontend have separate stores. | Define authoritative versions, idempotency, concurrency, retry and conflict handling. Never import fictional records into production. |
| High | Snapshot commerce and limited reviewer identities are illustrative. Three retailer destinations were inconclusive. Only a small set of categories and products exists. | Confirm every SKU, linked size, product image rights, certification, rating source, stock and price freshness. Verify credentials and consent scope separately. |
| Medium | The desktop offers timeout appeared once under concurrent load. Three isolated reruns passed. | Preserve the initial log and reruns. Instrument dialog transition and connectivity on recurrence. Do not claim a root cause. |
| Medium | An unsaved personal note prompts on date change, but leaving the route or reloading can discard edits. Past check-ins are read-only. Historical clinical warnings are not versioned with tracker days. | Use Save note before leaving. Decide whether auto-save, historical editing and warning snapshots are wanted. |
| Medium | Some flows have only sampled keyboard checks. No moderated usability study, physical device testing, full accessibility sign-off, load test, backup restore drill or production incident exercise. | Schedule before launch. Add a lint policy and reproducible browser tool dependencies in CI. |

## 7. Simulated and static data

- Example identities, initial profile, seeded history, two workspace examples, portrait, clinician names and profiles, review feedback, elapsed-time status simulation and independent opinions.
- Deterministic recommendations and illustrative compatibility guidance. No AI request or clinician contact. The ten shade values are implemented in code. No calibration or clinical use was verified.
- Twelve catalogue entries, some illustrative packaging, partial ingredients and attributes, dated rating and price snapshots. External retailer pages are real destinations. An external purchase is outside the simulation.
- In-app notices and reminders while the app runs. No guaranteed delivery. No payment collection. The [offer configuration](domain/opinions.ts) controls the example fee, estimate and inclusions.
- Local development API identities and synthetic photo fixtures. A successful API test does not imply a live browser integration.

## 8. Backend inventory and required integrations

| Layer | Existing services | Required work |
|---|---|---|
| [Transport and sessions](server/http.mjs) | Local Node HTTP, JSON and request limits, bearer sessions, host/origin restrictions, role and owner checks. CLI provisioning and startup in server/start.mjs. | Production identity provider, reviewer MFA, secure browser transport, TLS, abuse controls, session revocation and recovery. Keep the current origin restriction until an approved transport exists. |
| [Domain service](server/service.mjs) | Me/logout/delete, consent and withdrawal, drafts, preferences, saved products, routines, check-ins, notices/read status, directory, catalogue, requests, assignment, information/response, review versions, photo fixtures and admin audit. | Connect browser adapters, profile updates, complete daily history, durable media consent, notification delivery, validation and service failure states. |
| [Independent cases](server/opinions.mjs) | Opinion history, quoted request, different assignee, pending and stale-quote guards, clarification/reply. | Verified reviewer roster, escalation, paid entitlement and reconciliation only after approval. |
| [Data layer](server/store.mjs) | Local SQLite, migrations 001–004, seeded catalogue, protected fields, audit and expiry. [Validation](server/validate.mjs) and [typed client](contracts/api.ts). | Managed keys, durable storage choice, backup/restore, access reviews, audit monitoring, migration and lifecycle policy. No provider chosen. |
| [Recommendation service](domain/recommend.ts) | Shared assessment, ranking, product information, benefits, instructions and holds. | Validated policies, maintained formulations, versioned evidence and reviewer oversight. No paid AI service required for this audit. |

The [API guide](docs/API.md) is the method-level companion to this inventory. The [earlier technical handover](HANDOVER.md) records architectural alternatives.

## 9. Security and privacy

Use isolated profiles and fictional data only. Sharing a browser profile exposes local information even after sign-out. Example addresses are not authentication. Do not upload real faces or health histories. Questionnaire previews are transient and shared with the simulated reviewer when consented. Check-in thumbnails and notes persist. Photos can disappear on reload in the questionnaire. Local deletion is not proof of deletion across other tabs, backups or external services.

Keep server data and keys outside the web root. Never put bearer tokens or secrets in Vite variables. Keep the development API on loopback. Before real collection, obtain privacy and clinical sign-off on purpose, lawful processing, age eligibility, guardianship, explicit image sharing, retention, withdrawal, corrections, deletion, third parties and incidents. External retail links use opener/referrer protections and leave SKN ID. Use the [release gates](docs/RELEASE.md) for engineering follow-up. No compliance attestation is made.

## 10. Technical cofounder instructions

1. Use Node 24.12 or later and a clean development checkout. Run the following in the project root. The preview assumes port 4173.

```sh
npm ci
npm run check
npm run build
npm test
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

2. In a second terminal, use installed Google Chrome. Playwright and axe-core are now locked development dependencies.

```sh
npm run test:browser
npm run test:a11y
```

3. Start with the [public page](http://127.0.0.1:4173/#welcome). Use Explore a finished report or create a fictional account ending in @example.com. Open the [reviewer workspace](http://127.0.0.1:4173/reviewer) separately in the same isolated browser profile. Choose Open workspace. Use the assigned reviewer name for each additional case. Keep the consumer tab open for questionnaire photo previews.
4. Follow [local API setup](docs/API.md) in a private shell with a disposable database. Run API tests separately from the browser. The API rejects direct browser origins by design. No existing user store needs to be cleared.
5. Keep preview on. VITE_SKN_MODE defaults to preview behaviour. Even production mode falls back to preview while any service is unverified. Replace each simulated path and verify it before changing release flags or removing contextual notices. Agree on the priority decisions in section 6 before implementing major changes.

The audit did not deploy, start billing, connect external production services or reset user accounts. Browser tests ran in disposable contexts. Keep earlier captures and handovers as historical references.
