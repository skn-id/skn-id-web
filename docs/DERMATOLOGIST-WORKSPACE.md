# Dermatologist workspace

This branch extends the connected identity application, not the separate local consumer fixture. All records used in its tests are invented. No remote migration, provider credentials, real clinical review, or deployment is authorized.

## Workflow

1. An administrator provisions an enabled reviewer role. The reviewer logs in, submits their full professional name, medical qualifications, specialty, council, registration number, clinic/location, professional contact and languages. All are mandatory.
2. An administrator independently checks the registration and credentials and records the verification source. The reviewer cannot verify themselves. New or edited credentials require approval before cases can be seen or assigned.
3. The verified dermatologist sees only assigned, consented cases. Counts distinguish pending reviews, waiting for patient answers, completed cases and assigned cases older than 24 hours. The clinician's portrait slot (initials if no approved portrait is supplied), verified qualifications and registration appear beside their workspace name. Profile, optional response-template management and sign-out are in a single top-right account menu. The queue auto-refreshes and only offers manual retry on failure. The personalized workspace supports all/pending/waiting/closed views, overdue-first clinical prioritization, search by patient name or case ID, and pagination. Closed decisions remain viewable. An unfinished/unshared questionnaire is not a review case; no clinician can browse another patient's draft.
4. The case displays medical context, allergies/sensitivity, hold flags, preliminary platform assessment (not a diagnosis), original recommendations, all submitted answers and the review activity timeline. A reviewer-only boolean marks cases with an optional patient note; the full note is prominently displayed only inside the authorized case. Account display name is not identity verification.
5. The reviewer can remove, substitute within evaluated candidates, add an eligible category, edit AM/PM schedules, and personalise directions and precautions. Existing historical reports without a candidate snapshot allow only their original products. Holds cannot be overridden through the approval API.
6. The 26 built-in ready-written response drafts cover all questionnaire concerns and common review, clarification and referral contexts. No placeholder edits are required; choose the matching outcome and response, review the individual case/plan, and explicitly send it. The drafts communicate the clinician's selected plan and do not prescribe automatically or assert a diagnosis. The selected template is personalized using the account's first name and known reported concerns/skin context, without inferring a diagnosis or inserting free-text health records. The clinician may edit the response if needed. After sending, a verified next-pending-case shortcut reduces queue navigation. A clinician can create, edit, delete and reuse their private generic templates. Unfilled placeholders cannot be sent.
7. Explicit private server-side draft save supports continued work and version conflict detection. The clinician can request more information, submit a personalised signed-in-app review, or recommend an in-person assessment. No automatic approval or prescription.
8. A final approval stores the exact selected plan and a snapshot of the verified clinician's professional identity, plus time, actor and case revision. An in-app signature is a recorded authenticated decision, not a qualified digital signature. The patient sees the signed review and chooses whether to replace their tracker. A referral is never shown as an approved plan; new checks and reminders tied to that referred report are paused. No history is erased.

## Integrity and access

- Additive local migration: `20261231125300_dermatologist_workspace.sql`.
- `skn_review` protects every review operation, including legacy paths. `skn_derma` validates credentials, assignments, role, case/draft versions, allowed candidates, decision state, note and template inputs server-side. RLS/private tables have no direct authenticated or anonymous access.
- Profile changes revoke verification; the admin can return an application for correction. Template edits and drafts are scoped to their author. Old signed decisions retain their professional identity snapshot. Review actions are timestamped.
- No new service key or role is added. Existing data remain immutable, development host/consent and noindex gates stay enabled.

## Remaining live-service prerequisites

Clinical and legal sign-off on templates, candidate eligibility and safety holds; real professional-register verification and onboarding/credential expiry/offboarding process; verified patient identity/consent, secure professional portrait and optional patient photo upload, complete privacy and retention/delete/export controls, MFA, audit access and incident handling; real notification delivery; current complete product/ingredient data; actual connected consumer UI and staging integration; deploy and rollback approval. Review templates and clinician profile fields are not a certification that the service meets local medical requirements. See [MoHFW Telemedicine Practice Guidelines](https://www.mohfw.gov.in/pdf/Telemedicine.pdf) and [LAUNCH-READINESS.md](LAUNCH-READINESS.md).

## Local verification

`node tests/derma-templates.mjs` verifies all 26 built-in drafts are complete, personalised and safe to display in the intended review workflow.

`node tests/preview-reports.mjs` applies all migrations to a disposable PGlite database and tests profile verification, role/ownership isolation, draft/template ownership and version conflicts, reassignment, clinical candidate/hold enforcement, signed decisions, referral and tracker guards. `node tests/account-smoke.mjs` runs the real connected UI with intercepted fictional API responses and tests its workflow including Google/email fixtures. `SKN_AUDIT_CAPTURE_DIR=... node tests/account-smoke.mjs` captures light/dark mobile/desktop screenshots and checks Axe and horizontal overflow. Those tests are not substitutes for approved staging integration.

### Interactive fictional review preview

Run `node tests/derma-preview.mjs` in the checkout with the existing PGlite test dependency installed. The process binds only to loopback port 4644 by default, seeds an in-memory database with nine invented cases and exercises the same PostgreSQL migrations and identity app. Open `http://127.0.0.1:4644/__preview?role=reviewer` (verified), `?role=onboarding` (new reviewer) or `?role=admin`. Preview edits are disposable and isolated from real services. The fixture shortcut does not exist in the production app.
