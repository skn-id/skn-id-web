# Questionnaire-first integration guide

## Prototype boundary

Run only with fictional information. The browser preview simulates sign-in and review. Its local account data is available to someone using the same browser. It provides no secure authentication, clinical service or server-side access control. The information-only build remains separate. No live connections, migrations, API changes or changes to recommendation rules are included.

| Entry or transition | Behaviour |
| --- | --- |
| Get started | Opens the introduction. Start questionnaire enters the existing ten-question flow. Conditional fields, required-answer validation, optional notes and review/edit remain available. |
| Unsigned | Hold only the current answers and step in React memory. No guest account writes. Never persist answers, photo data, tokens or consent in URLs. The only independent preference is the existing theme. |
| Save & Exit | Ask for creation or sign-in and permission to attach a draft. On success, save the current step, including partial answers, and open Home. |
| Get my SKN ID | Validate required answers. Ask permission to save and use the fictional responses for the simulated report and review. On success, submit once and open the preliminary report. |
| Failed or cancelled sign-in | Stay in the same tab. Back to questionnaire preserves the draft and step. Consent is required again on the next attempt. |
| Existing account | Check the saved draft and submission history after sign-in. Choose whether to replace a draft or start a new questionnaire. Discarding the incoming answers preserves the previous data. Keep prior submissions and tracker records. Block a stale handoff when the saved draft or active account has changed. |
| Interrupted session | A reload or leaving the document may lose unsigned data. A 30-minute inactivity limit, a visibility check after suspension and clearing on entry into the back/forward cache reduce retention. These are client safeguards, not secure erasure. |
| Photos | Guests have no photo input. Eligible signed-in users can edit skin information, select Photos and explicitly consent to temporary previews. Photos remain optional. No new upload service. |

The entry routing is in src/main.tsx. The shared form lives in src/onboarding/Survey.tsx. The consent prompt, simulated login and account handoff live in Auth.tsx, session.ts and Temporary.tsx in that directory. Null storage keys prevent anonymous account writes. The signed-in path uses the existing draft, submission, history and recommendation functions.

The merged development build retains the existing optional `VITE_ACCOUNT_ORIGIN` link and reviewer redirect, with an explicit link to the separate questionnaire-first fictional demo. Without that configuration, the local questionnaire-first flow is unchanged. The actual draft-to-Supabase authentication handoff still needs integration and testing; no live connection is implied.

## Decisions for the account application owner

The separate identity application already handles Supabase sign-in, tab-scoped sessions, versioned questionnaire records, authenticated reports and a separate reviewer workspace. Review docs/SUPABASE-PLAN.md, identity/main.js and identity/Questionnaire.jsx on the integration branch before combining changes. These files are outside this preview branch. Keep the existing authentication implementation.

1. **Keep the draft in one document.** A full-page redirect or a magic link opening a new tab loses access to the original in-memory draft. Prefer starting the questionnaire on the trusted account origin before sign-in and offering the existing in-page email code flow. Keep the public landing page free of health state. Agree on the account entry route, redirects and hosting configuration together.
2. **Plan redirect recovery explicitly.** For Google or a new-tab email link, decide how the original tab will complete verified authentication without losing its form. A popup or callback requires a reviewed design with exact allowed origins, source and attempt validation, cancellation and expiry handling. A session in a different tab does not authenticate this one. Never pass answers, session tokens or user identifiers in a return URL, analytics event, referrer or cross-tab message. Do not add temporary anonymous database storage.
3. **Verify ownership and consent.** Use the verified Supabase user ID, never the sample email or demo account. Before the first write, confirm the intended account, consent purpose, version, eligibility and retention policy. Preserve the distinction between saving a draft and submitting for review. Resolve data withdrawal and deletion rules with the privacy owner. Existing fictional-adult consent does not authorise a real service.
4. **Map questionnaire state after sign-in.** Reuse domain/questions.ts. The local draft uses named steps, confirmedAllergies and optional notes. The connected app uses a numeric step and confirmed selections. Agree on supported fields, lengths and resume semantics for review/edit and optional answers. Do not silently omit fields. Keep uploads off until separately approved and protected. No new fields or schema changes are prescribed here.
5. **Protect existing work.** Load the owner's current draft and history. On an explicit replacement, retain owner and revision checks, reject stale writes, and offer a fresh choice. Preserve submitted rows. Validate on the server, including conditional fields. Confirm the strategy for idempotent draft creation and submission when a request times out after committing. A disabled button alone cannot prevent concurrent writes.
6. **Resume only after acknowledgement.** Save returns Home after a confirmed write. Submission opens the authenticated report by its submission ID. If generation fails, retry that existing record. Avoid a second questionnaire or review charge. Keep the existing review and tracker permissions and history.
7. **Release review.** Reconcile src/main.tsx, src/pages/Landing.tsx, the public entry links, package scripts, separate Vite builds and approved Vercel origins. Do not publish the full demo. Verify callback isolation, access controls and logging with the backend owner before any production trial.

## Tests and limits

Run the README setup and built preview. Run `node tests/unsigned.cjs` for the focused checks or `npm run test:browser` for the complete browser set. Use `SKN_FULL_A11Y=1 npm run test:a11y` for the expanded accessibility run. Tests use fresh Chrome contexts and fictional data. Confirm that unsigned answers are absent from web storage and history, that forms issue no write requests and that no photo input appears. Repeat at 320, 375, 390, 430, 768, 1024 and 1440 pixels in both themes.

Before connecting real accounts, repeat on the integrated identity application with both existing and new users. Cover expired codes, interrupted redirects, blocked popups, new-tab links, wrong-account selection, two concurrent tabs, failed or duplicate writes, sign-out, stale revisions and denial of unauthorised reads. Hosted authentication, live database writes, practitioner review and deployment are outside these prototype tests.
