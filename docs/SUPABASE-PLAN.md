# SKN ID backend integration

Baseline from main, commit ae0bca0. Compare eilene/launch-audit before merging. The ZIP contains only changed and new files to overlay on this baseline. Keep real data out of the preview.

## First milestone

The hosted skn-id-dev project has migration 20261229090033. Do not replay it. For a fresh project apply supabase/migrations/20261229090033_profiles.sql once. The current website opens an isolated account page. No questionnaire or skincare records are imported.

1. From the project root use Node 24.12+ in the 24 line and npm 11. Run npm ci. Set VITE_ACCOUNT_ORIGIN=http://localhost:3000/ in .env.local to link the landing page. Leave this unset for the original demo tests.
2. In identity/.env.local set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY from the development project. Never include server or OAuth secrets. Allow http://localhost:3000/ as the development redirect.
3. Run npm run identity:dev in one terminal and npm run dev in a second. Open the site and choose Sign in. Follow the latest email link in the same browser and device. If using code templates, select the code option instead. Sessions are tab-scoped. The profile opens in the tab handling the link.
4. Google sign-in is configured for skn-id-dev using SKN ID Web Dev in skn-id-519209 (testing mode). On a new checkout set VITE_GOOGLE_ENABLED=true in identity/.env.local and restart. Keep the client secret in Supabase only. Use a verified SMTP sender before external testing.
5. Build with npm run build and npm run identity:build. Use separate trusted origins for the two bundles. The application is development-only.

Live checks passed for one email confirmation through the SDK, profile insert/read, local sign-out and two temporary database identities under authenticated role policies. Browser tests covered the connected entry page and simulated link, OTP, profile, logout and Google redirect flows. Live Google sign-in passed twice on localhost with the business account. The saved SKN ID display name persisted after logout and reauthentication. The final session was signed out. Returning email delivery, a second physical device, cancelled consent and identity linking remain unverified.

## Questionnaire milestone

The development project also has migration 20261229102211. On a new database apply all migrations in version order. The account page uses the shared ten-question definitions in domain/questions.ts. The demo remains independent. Use only fictional adult data. The connected flow excludes photos and practitioner review. Fictional previews are generated separately.

After signing in, choose Start questionnaire after reviewing the test consent. Next, Back and Save and exit persist changes. Typing alone does not save. A draft can be resumed or discarded. Submission creates a read-only history entry and allows a new draft. Reload before editing from another tab. Conflicting writes require an explicit reload. The database stores version 2 rules as a snapshot. Future option or question changes need a coordinated migration and compatibility tests.

The browser check used a real Google session to read the live questionnaire list. Browser writes were exercised against a simulated API. Hosted SQL checks used disposable database identities in a rolled-back transaction. Run node tests/questionnaire-db.mjs with the same PGlite setup as profile-isolation.mjs. Run node tests/account-smoke.mjs for browser checks. Before real use add withdrawal, retention, export, server-side eligibility and clinical safeguards, plus integrated cross-device tests. Review the disabled leaked-password protection setting before offering passwords.

## Product and report milestone

The development project has migration 20261229102605 and the preview-report Edge Function. Do not reapply migrations on skn-id-dev. Version preview-1 contains 12 sample products and 20 retailer snapshots from the repository. Prices, product attributes and compatibility are illustrative. No automatic price updates, clinical review or purchases occur.

Submit a fictional adult questionnaire or open one from history. The account page requests a report using only the submission UUID. The server verifies the user, reads the submission and product rows through row-level security, checks the catalogue against the deployed rules and generates a preliminary result. A narrowly scoped insert in the function uses the server credential. A composite foreign key ties the report to the owner and a completed record. When a request is repeated, the same report is returned. The application cannot write reports directly. A hold suppresses all routine steps. If the service fails, the answers remain saved and Retry report can be used.

To deploy elsewhere, use esbuild to bundle supabase/functions/preview-report/index.js with --bundle --format=esm --platform=neutral --minify. Deploy that bundle as index.js with JWT verification enabled. The allowed browser origin is http://localhost:3000. Configure trusted origins for staging. Never put any server key in Vite. Catalogue changes require a new release, matching product rules and a new migration. Keep earlier reports unchanged.

Run node tests/preview-reports.mjs with PGlite, node tests/report-handler.mjs and node tests/account-smoke.mjs. The hosted catalogue matched the source JSON. The hosted function rejected anonymous access. The handler and UI tests use fixtures. Verify a complete authenticated hosted write and subsequent read before a pilot.

## Integration order

| Flow | Existing implementation | Next backend work and acceptance test |
|---|---|---|
| Identity and sessions | src/onboarding/Auth.tsx and session.ts accept fictional local accounts. server/http.mjs expects local opaque tokens. | Add a separate authenticated app entry and same-origin Node API. Validate Supabase identity server-side, map by UUID, derive roles from protected records, require stronger authentication for staff. Reject expired sessions. Never turn a demo email into an authenticated account. |
| Data layer | server/store.mjs and server/migrations/001–004 use SQLite. contracts/api.ts defines the service interface. | Port queries and transactions to Postgres. Keep sensitive tables outside exposed schemas. Enforce ownership and assignment in the service, preserve encryption and version checks. Test concurrent updates. Do not copy sample accounts. |
| Onboarding | src/state.tsx and src/data/storage.ts persist browser data. | Persist purpose-specific consent, eligibility, draft and immutable questionnaire versions. Resume across devices. Reject stale saves and withdrawn consent. Clear caches on account changes. |
| Report and review | domain/engine.ts, src/data/cases.ts and src/pages/Reviewer.tsx simulate the workflow. | Recompute on the server against a versioned catalogue. Verify reviewer credentials, support admin assignment, questions, revisions, approval and audit history. Reassignment must immediately revoke the old reviewer. Remove sample decisions and timers. |
| Routine and history | Browser tracker, bookmarks and check-ins | Sync saved products, preferences, AM/PM plans, completion and notes. Preserve India calendar dates and require explicit replacement. A new review must never overwrite a completed day. |
| Photos | Temporary browser previews and local API fixtures | Keep disabled until private object storage, consent by purpose, file validation, access checks, short-lived links, expiry and deletion are tested. No public bucket. |
| Inbox and reminders | Browser notices | Store events with read state, retry delivery without duplicates, respect opt-outs and keep sensitive details out of email. |
| Independent opinions | server/opinions.mjs simulates payment | Keep checkout disabled until verified payment webhooks, refund handling, duplicate protection and free correction rules pass. |
| Product listings | domain/sources.ts contains price snapshots | Verify variants, sources, stock and refresh times. Suppress stale price claims. |
| Account and operations | docs/RELEASE.md lists release gates | Implement export, deletion across Auth, records and media, scheduled cleanup, monitored audit logs, restore drills, incident response and separate staging credentials. Complete privacy and clinical review before accepting real health information. |

## References

- https://supabase.com/docs/guides/auth/auth-email-passwordless
- https://supabase.com/docs/guides/auth/social-login/auth-google
- https://supabase.com/docs/guides/database/postgres/row-level-security

## Local verification

Run `node tests/account-smoke.mjs` with Chrome installed for the mocked browser flow. To test the migration against disposable in-memory Postgres, install `npm install --no-save --package-lock=false @electric-sql/pglite@0.6.4` and run `node tests/profile-isolation.mjs`. Neither test contacts a real Supabase project.

## Milestone 4 · Review workspace

The hosted project has migration 20261229111331. Apply all migrations in timestamp order on a new project. With VITE_ACCOUNT_ORIGIN set, the website reviewer route directs to the signed-in workspace. The unconnected demo still uses fictional local reviewers. Use http://localhost:3000/reviewer for the connected workspace. If email verification opens a different tab, use Reviewer workspace on the signed-in profile.

1. From a fictional submission with a saved preview, the owner chooses whether to share the answers, report and conversation. Request review starts a pending case. Withdrawal closes a pending request permanently and revokes access. It does not erase existing history.
2. A separately authorized admin sees case identifiers, timestamps, status and reviewer assignment. Admins can assign and reassign open requests. They cannot open other users' questionnaire contents through the review RPC.
3. The assigned test reviewer can inspect the questionnaire and preview, ask for clarification, or remove products and approve a test routine with a note. Removal affects both time periods. Review holds cannot be overridden. A corrected submission is required if the input must change.
4. Owners reply in their submission history. The original report remains visible below the review. Approval records the decision, note and removal list without changing the original report. Refresh runs on focus and every 30 seconds. The queue shows up to 100 recent cases.

No staff roles are seeded. Sign-in never grants staff access. For a supervised development pilot the project administrator must separately verify each staff identity and record its Auth UUID, kind (admin or reviewer), display label and enabled status in skn_private.review_staff using trusted database administration. Do not expose that schema via the Data API. Keep staff and consumer test identities separate. The private tables deny direct access by design. Only the private role-checking function behind public.skn_review performs actions. There are no public staff enrollment controls.

Tests in tests/preview-reports.mjs cover storage and role transitions. tests/account-smoke.mjs exercises a simulated browser flow. Hosted Postgres testing used four temporary identities in a rolled-back transaction. No persistent staff account was used. Full live multi-account browser testing remains pending. Before real use add staff credential checks, MFA enforcement, audit of sensitive reads, operational handoff and escalation, consent withdrawal and deletion procedures, controlled product substitutions, review of earlier hold rules and review of password security settings. No clinical decisions are supported.

## Milestone 5 · Daily tracker

Apply the daily_tracker migration after the review workflow in a development database before using the tracker. Verify the migration history first. The tracker is available through the signed-in account or /tracker. Confirm a report explicitly to start a plan. Applying a report excludes products removed in completed reviews. An updated decision does not automatically change an existing plan. Checkmarks reset at midnight in India. Alternate-day steps are excluded from the denominator on rest days. Older routines are read-only. Check-ins and private notes can be edited for past days. Only fictional entries are appropriate. The original demo uses separate local storage.

Tests in tests/preview-reports.mjs use PGlite and include the daily tracker. The complete browser smoke test uses synthetic responses. Recheck the tracker UI and hosted integration before treating this as release-ready.
