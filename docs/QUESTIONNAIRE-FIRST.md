# Questionnaire-first integration guide

## Main interface with Supabase configured

The full preview accepts Google and email when configured as described in the README. With consent, the original tab stores the current step, answers and intended action in session storage for up to 30 minutes during sign-in. Keep the tab open for email links. If a link opens another tab in the same browser, return to the questionnaire tab. It checks the authenticated user with Supabase and asks you to confirm the account before saving. Google returns to the original tab. Discarding or confirming removes the temporary copy.

Reports and drafts are still fictional and local to the browser, keyed by account ID. They do not sync between devices. The separate identity application and public information build have their own flows.

## Prototype boundary without Supabase settings

Run only with fictional information. The browser preview simulates sign-in and review. Its local account data is available to someone using the same browser. It provides no secure authentication, clinical service or server-side access control. The information-only build remains separate. No live connections, migrations, API changes or changes to recommendation rules are included.

| Entry or transition | Behaviour |
| --- | --- |
| Get my skn id | Opens the first question directly. Sign in also offers Create an account. Conditional fields, required-answer validation, optional notes and review/edit remain available. |
| Unsigned | Hold only the current answers and step in React memory. No guest account writes. Never persist answers, photo data, tokens or consent in URLs. The only independent preference is the existing theme. |
| Save & Exit | Ask for creation or sign-in and permission to attach a draft. On success, save the current step, including partial answers, and open Home. |
| Get my SKN ID | Validate required answers. Ask permission to save and use the fictional responses for the simulated report and review. On success, submit once and open the preliminary report. |
| Failed or cancelled sign-in | Stay in the same tab. Back to questionnaire preserves the draft and step. Consent is required again on the next attempt. |
| Existing account | Check the saved draft and submission history after sign-in. Choose whether to replace a draft or start a new questionnaire. Discarding the incoming answers preserves the previous data. Keep prior submissions and tracker records. Block a stale handoff when the saved draft or active account has changed. |
| Interrupted session | A reload or leaving the document may lose unsigned data. A 30-minute inactivity limit, a visibility check after suspension and clearing on entry into the back/forward cache reduce retention. These are client safeguards, not secure erasure. |
| Photos | Guests have no photo input. Eligible signed-in users can edit skin information, select Photos and explicitly consent to temporary previews. Photos remain optional. No new upload service. |

The entry routing is in src/main.tsx. The shared form lives in src/onboarding/Survey.tsx. The consent prompt, simulated login and account handoff live in Auth.tsx, session.ts and Temporary.tsx in that directory. Null storage keys prevent anonymous account writes. The signed-in path uses the existing draft, submission, history and recommendation functions.

## Phase 6 account entry

Configure `VITE_ACCOUNT_ORIGIN` at build time with the approved HTTPS account origin, or a local loopback origin for testing. Never put a secret in this variable. The public site links directly to Prince’s separate account application. It receives no answers.

| Account URL | Behaviour |
| --- | --- |
| `/#start` | Open the existing survey in memory for a guest, or the signed-in questionnaire list for an established session. |
| `/#signup` | Existing deep link for registration. On the public site choose Sign in, then Create an account. Use Supabase email verification. Show questionnaire consent for a new account or resume an existing draft. |
| `/#signin` | Email sign-in disables account creation. Existing users can resume their draft or view submissions. |

Without this setting, the local demo uses fictional accounts and the separate public build omits account actions. Never publish the full demo. Build the account application separately with `npm run identity:build`.

The guest form stays mounted on the account origin during email verification. Use the code in the same tab. A new tab, redirect or reload cannot carry temporary answers. Confirm that the configured email templates supply the code. The guest handoff hides redirect-based sign-in. An explicit confirmation after authentication is required before saving or submitting. A draft conflict offers replacement or discarding the incoming answers. The client uses the existing revision checks and leaves submitted records intact.

## Release checks with the account application owner

Review docs/SUPABASE-PLAN.md, identity/main.js, identity/guest.js and identity/Questionnaire.jsx together. Browser fixtures exercise the existing Supabase client without contacting a live project. Confirm all of the following against an approved isolated test environment.

1. **Keep the draft in one document.** A full-page redirect or a magic link opening a new tab loses access to the original in-memory draft. Prefer starting the questionnaire on the trusted account origin before sign-in and offering the existing in-page email code flow. Keep the public landing page free of health state. Agree on the account entry route, redirects and hosting configuration together.
2. **Plan redirect recovery explicitly.** For Google or a new-tab email link, decide how the original tab will complete verified authentication without losing its form. A popup or callback requires a reviewed design with exact allowed origins, source and attempt validation, cancellation and expiry handling. A session in a different tab does not authenticate this one. Never pass answers, session tokens or user identifiers in a return URL, analytics event, referrer or cross-tab message. Do not add temporary anonymous database storage.
3. **Verify ownership and consent.** Use the verified Supabase user ID, never the sample email or demo account. Before the first write, confirm the intended account, consent purpose, version, eligibility and retention policy. Preserve the distinction between saving a draft and submitting for review. Resolve data withdrawal and deletion rules with the privacy owner. Existing fictional-adult consent does not authorise a real service.
4. **Map questionnaire state after sign-in.** Reuse domain/questions.ts. The local draft uses named steps, confirmedAllergies and optional notes. The connected app uses a numeric step and confirmed selections. Agree on supported fields, lengths and resume semantics for review/edit and optional answers. Do not silently omit fields. Keep uploads off until separately approved and protected. No new fields or schema changes are prescribed here.
5. **Protect existing work.** Load the owner's current draft and history. On an explicit replacement, retain owner and revision checks, reject stale writes, and offer a fresh choice. Preserve submitted rows. Validate on the server, including conditional fields. Confirm the strategy for idempotent draft creation and submission when a request times out after committing. A disabled button alone cannot prevent concurrent writes.
6. **Resume only after acknowledgement.** Save returns Home after a confirmed write. Submission opens the authenticated report by its submission ID. If generation fails, retry that existing record. Avoid a second questionnaire or review charge. Keep the existing review and tracker permissions and history.
7. **Release review.** Reconcile src/main.tsx, src/site/PublicPage.tsx, the public entry links, package scripts, separate Vite builds and approved Vercel origins. Do not publish the full demo. Verify callback isolation, access controls and logging with the backend owner before any production trial.

## Tests and limits

Run the README setup and built preview. Run `npm run test:phase6` and `npm run test:account-routing` with Chrome. Set `SKN_TEST_PORT` to the local preview port if different from 4173. Run `node tests/unsigned.cjs` for the focused checks or `npm run test:browser` for the complete browser set. Use `SKN_FULL_A11Y=1 npm run test:a11y` for the expanded accessibility run. Tests use fresh Chrome contexts and fictional data. Confirm that unsigned answers are absent from web storage and history, that forms issue no write requests and that no photo input appears. Repeat at 320, 375, 390, 430, 768, 1024 and 1440 pixels in both themes.

Before connecting real accounts, repeat on the integrated identity application with both existing and new users. Cover expired codes, interrupted redirects, blocked popups, new-tab links, wrong-account selection, two concurrent tabs, failed or duplicate writes, sign-out, stale revisions and denial of unauthorised reads. Hosted authentication, live database writes, practitioner review and deployment are outside these prototype tests.

## Release-intent interface wording

Interface copy describes the intended finished service. It is not approval for production use: the local-only warning and non-public/demo gates remain, and fictional fixture reviews, consent version, payment simulation, data contracts and clinical safeguards remain unchanged. The public site must not be deployed or indexed until real service availability, reviewer credentials, catalogue accuracy, consent, privacy terms, account isolation and payments have been verified. Illustrative patient and clinician images are not real clinical reviews.
