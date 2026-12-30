# Batch 1 · Prototype stability and privacy

This change is for the fictional browser preview only. It does not enable production authentication, protect medical records, connect a backend or change any shared schema or recommendation rule. Keep all service flags closed. See [release gates](RELEASE.md).

## What changed

- **C2.** An active consumer tab drops the account view when another tab signs out, changes the shared account, deletes its record or clears storage. The keyed view unmounts, closing its sheets and releasing temporary preview URLs. The stale tab returns to sign-in without clearing the replacement account. A tab-local marker prevents a reload from silently adopting the replacement. Focus, visibility and page restoration trigger a check. Private consumer titles omit personal and review text.
- **H2.** Inbox loading checks the list and each entry on first render and cross-tab updates. Unreadable data stays in place. Readable entries remain available. Repair requires confirmation and replaces only the affected inbox with readable entries. If the entire record is unreadable, confirmation replaces it with an empty list. Cancel leaves the original intact. An unsuccessful repair offers another attempt. The reviewer can save a decision against a damaged inbox and sees that delivery failed. Reviewers should check the saved decision before retrying a notification.
- **M5.** Retry screens contain rendering failures. The reviewer queue distinguishes loading, empty and failed reads. Product details support image retry. Opening the notification sheet no longer consumes the remaining lifetime of a hidden action, and its header button stays accessible on the product list.

## What still needs Prince

| Area | Server responsibility | Acceptance gate |
|---|---|---|
| Identity and sessions | Replace email selection and reviewer role controls with verified identity, protected sessions, server-side expiry, rotation and revocation. Define whether signing out affects one session or all devices. | Exercise sign-out, account replacement, suspended tabs, Back, network reconnect and expired sessions against staging. The old session can neither read nor mutate private state. |
| Access and caching | Verify owner, role, assignment, consent and case revision on every protected resource including photo URLs. Return private no-store responses. Exclude private details from logs, metadata and analytics. | Anonymous and wrong-owner calls and former assignees receive no private payload. Restoring a cached page requires fresh authorisation. |
| Persistence and deletion | Keep health records and photos out of persistent browser storage. Use protected media, bounded retention, server-side deletion and verified restore procedures. Reconcile pending writes against a session and record version. | A stale tab, queued retry or restored backup cannot recreate a deleted account. Demonstrate withdrawal and erasure, including media. |
| Notification delivery | Validate versioned payloads, use stable event IDs, enforce ownership and track delivery separately from decisions. Agree retry and conflict responses before connecting the two clients. | Concurrent decisions and acknowledgements do not lose notifications. Repeated delivery cannot duplicate a review. Unreadable items do not prevent access to valid records. |

The browser still shares an origin and uses local storage. A new tab can resume the active preview, and entering a known example email can reopen saved data. The reviewer workspace runs independently. Stored records, browser tab previews, queued writes and device-level access are outside the guarantees of a UI reset. The browser cannot guarantee cancellation of an in-flight write or simultaneous updates across devices. Deleted or unreadable text cannot be reconstructed. New inbox changes remain temporary until repair and missed notifications are not replayed. The error boundary catches React rendering failures, not every event handler or storage failure.

## Reproduction and regression

Follow [local setup](../README.md#local-setup) with Chrome and the built loopback preview. Run `node tests/stability.cjs` or `npm run test:browser`. Set SKN_TEST_PORT in the test terminal if necessary. The tests create disposable browser contexts. Never inject invalid data into a user's profile.

| Fixture | Original observation at ae0bca0 | Expected behaviour |
|---|---|---|
| Finished report in A, Profile sign-out in B | The report stayed visible and A could open Routine. | A shows sign-in. No review, routine or modal remains visible. Reload and Back cannot reopen the prior view. |
| Empty object stored in place of the alerts list | Home crashed while filtering unread counts. Body text length was zero. | Home opens without a page error. The inbox offers repair. Unrelated saved data remains intact. |
| Action feedback after saving a product | The View saved action could cover Notifications at 390px. | Notifications opens by pointer. After an eight-second simulated wait, closing the sheet restores the usable View saved action. |

A synthetic page transition tests the restoration handler. Physical-device suspension, real back-forward cache eviction, VoiceOver, TalkBack and live server session revocation still require independent testing. No production readiness or clinical assurance follows from these tests.
