# SKN ID launch-readiness review

Review date: 31 December 2026. This is a local, release-intent design and engineering check, not clinical validation or authorization to deploy.

## Resolved in this audit

- **Visual system:** inline bold text inherits its surrounding typeface, size, spacing and line height. The landing-page free dermatologist review emphasis is no longer a fixed label font. The FAQ heading reads “Still have questions?”.
- **Responsive marketing:** the four-step section uses a quiet grey background in light mode, charcoal in dark mode, a readable numbered list with full-width mobile explanations, and the unchanged dark closing section. Footer mobile links have at least 44px touch targets.
- **Account entry:** consistent horizontal gutters, centered form composition on mobile, editorial image on desktop, wordmark and theme control, and Google multicolour G plus email. Sign-in and signup are distinct even during same-document navigation. Local fixture controls/safety information are visually separated from the product form. The existing Google OAuth and email-code wiring remain; unsigned drafts still require same-tab email verification.
- **Connected customer/staff:** shared neutral skn id colours and typography, both themes, responsive questionnaire, report, tracker, reviewer and admin views; no old beige/green identity theme. Staff headings reflect verified role, the case editor has a desktop two-column hierarchy, and normal customers do not see a staff shortcut.
- **States:** review loading, filtered-empty and no-reviewer messages; assignment controls limited to valid workflow states; error retry, retained unsaved reviewer note and explicit stale-revision acknowledgement; original recommendations collapsed after a completed review; empty routine/saved-product messages; accessible progress names. Unsaved local notes stay in account-session memory across navigation and warn before leaving the browser. Clinical engine/release identifiers are not displayed to customers.
- **Safety:** development account UI fails closed on non-loopback hosts and during account/session refresh; no stale private screen remains visible after failed verification. Expired questionnaire restarts are hidden once a valid account is established. Server-enforced roles, revision checks, RLS, existing consent version, fixture gates, noindex, and payment simulation remain intact. No migration or live service was changed.

## Verification results

- All three local builds passed: consumer TypeScript/Vite, public-only site, connected identity.
- All 17 browser regression suites passed. Account smoke, questionnaire-first phase six, account routing, navigation/auth, discovery and public refinements also passed.
- API, recommendation and money/skin-preference combination matrix passed. All four local PostgreSQL fixtures (report handler, profile isolation, questionnaire policies, report/reviewer/tracker workflows) passed.
- Expanded Axe check across seven widths (320, 375, 390, 430, 768, 1024, 1440) and both themes reported no violations in the tested states. The 36 connected-state captures and 16 sign-in/signup captures reported no automated violations; the final landing check also reported no overflow or automated violations at all 14 width/theme combinations.
- Final three cold throttled mobile lab loads measured LCP 2.288 s, 2.248 s and 2.248 s (median 2.248 s), CLS 0.039. These are loopback lab measurements, not hosted or field metrics.
- npm production-dependency advisory check reported zero known vulnerabilities at the time checked; this is not a security certification.

To repeat, run the three builds, browser/API suites, account-entry and public regression tests, local PostgreSQL fixture tests and expanded Axe accessibility check. Use invented data only. The new `test:navigation-auth` test asserts matching inline typography, consistent signup/sign-in gutters, tab-scroll reset, in-memory note retention, both auth entries and FAQ consolidation. The connected account smoke test also covers failed authentication, normal-customer staff denial, admin roster/filter empty states, reviewer request failures, draft preservation and stale revisions, consent, history, tracker and mock Google PKCE.

Optional `SKN_AUDIT_CAPTURE_DIR` on the account smoke test captures connected sign-in, questionnaire, preliminary and reviewed reports, admin empty states, reviewer case and error, and tracker at 390 and 1440 px in both themes, and logs Axe findings/horizontal overflow. Images are fictional fixture renders, not production records.

## What remains before a real customer launch

- Connect the polished consumer-facing experience to the approved connected account/recommendation/review/tracker APIs; the complete consumer fixture UI and connected account app are still separate code paths. Verify feature parity with real data and test the end-to-end workflow in an approved, isolated staging project.
- Configure and verify actual Google OAuth, email OTP/link templates, correct origins and redirect recovery, verified user/session isolation and production host/CORS. A deliberate deployment-gate review is required; the development-only account is restricted to loopback and public indexing is disabled.
- Establish verified dermatologist identities, role provisioning/offboarding, clinician MFA/access policy and independent review of clinical recommendations. Confirm real consent, sensitive-data minimization, lawful storage, retention, deletion/export, revocation and incident handling. Existing fixture consent is not approval for real health data.
- Validate live catalogue, ingredient/allergen accuracy, price/availability and retailer disclosures. Confirm actual clinician-review operations, payments/refunds and legal/clinical/privacy policies before enabling services or collecting money.
- Run real iOS/Android device, network, accessibility/manual keyboard and assistive technology checks against the approved staging deployment; check production performance, observability, backups and rollback. A static marketing screenshot stays visually the same when hosted; real connected data will populate the product interfaces only after integration and verification.

**Do not** deploy the fixture app, enable indexing, remove the development warning, submit actual patient information, or activate clinical reviews/charges just because the visual and local regression checks pass.
