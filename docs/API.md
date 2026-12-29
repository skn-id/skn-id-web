# Local API guide

Use Node 24.12+ with npm. The service uses built-in SQLite and native TypeScript stripping. Run from the project root. Keep the demo database and tokens outside every web root. Use a private local shell with tracing disabled.

```sh
npm ci
npm run check
npm run build
npm test
umask 077
export SKN_ENV=development
export SKN_DATA_DIR="$(mktemp -d)"
export SKN_DATA_KEY="$(node -p 'require("node:crypto").randomBytes(32).toString("hex")')"
node server/start.mjs session user
node server/start.mjs session dermatologist
node server/start.mjs session admin
npm run api
```

Each provisioning command prints a subject UUID and writes a private UUID.token file. Append an existing UUID after its matching role to issue a new session. Authentication uses a random 30-minute bearer secret and stores a digest. Protect the files until securely discarded. The above key is temporary. Losing it makes encrypted records unreadable. For repeat local work keep the same directory and key in a protected file outside the project using [.env.example](../.env.example) as a template. Use `node --env-file=/private/path/skn.env server/start.mjs` with the same optional session arguments. Vite must never receive secrets. Run the browser separately from a clean shell.

The runnable client example in [tests/api.mjs](../tests/api.mjs) creates disposable accounts, a fresh database and a server on an ephemeral loopback port. Use [client(send)](../contracts/api.ts) with an injected server-side transport. Read the token from the private file in that process. Set the Authorization header to Bearer followed by the token. Never put it into browser storage, query strings, command history or logs. No public role selection endpoint exists.

## HTTP contract

Base URL `http://127.0.0.1:4174/v1`. SKN_PORT overrides the port. Host must match exactly. Browser Origin headers are rejected. Only local development over loopback is enabled. All routes require a session. Send JSON objects with application/json and at most 64 KiB. Responses are JSON with no-store. Successful writes typically return an empty object or version metadata. Timestamps are epoch milliseconds.

| Method and path | Access and payload |
|---|---|
| GET /me · POST /logout | Current identity or revoke this session |
| DELETE /me | User only, `{"confirm":"DELETE"}` |
| GET /catalog · GET /dermatologists | Authenticated catalogue with sources and public directory |
| GET /admin/audit | Administrator, latest 100 events |
| GET /consent · PUT /consent · DELETE /consent | Owner. PUT requires `{"version":"demo-v1","adult":true,"processing":true,"photos":false}`. DELETE withdraws consent and erases dependent records |
| GET /draft · PUT /draft | Owner with consent. Partial Submission |
| GET /preferences · PUT /preferences | Owner. Integer INR min and max, attributes array and avoid string |
| GET /saved · PUT or DELETE /saved/:product | Owner. Product ID in path |
| GET /routines · PUT or DELETE /routines/:day | Owner. AM and PM arrays of steps with id, done and optional alternateFrom |
| GET /checkins · PUT or DELETE /checkins/:day | Owner. feeling and notes strings. Daily keys use YYYY-MM-DD in Asia/Kolkata (IST) |
| GET /notifications · POST /notifications/:id/read | Owner inbox and read receipt |
| GET /requests | Owner's cases, assigned clinician queue or admin assignment metadata |
| POST /requests | Consented user sends questionnaire. Returns id, version 1 and preliminary report |
| GET /requests/:id | Owner or assigned clinician. Current answers, report versions newest first and event history |
| POST /requests/:id/assign | Administrator sends version and reviewer UUID. Assignment or reassignment |
| POST /requests/:id/information | Assigned clinician sends version and question |
| POST /requests/:id/respond | Owner sends version and full questionnaire after information request. Returns to assigned with new preliminary report |
| POST /requests/:id/complete | Assigned clinician sends version, steps, note and guidance. Creates attributed reviewed version |
| GET, POST or DELETE /requests/:id/photos | Owner or assigned clinician can read. Owner alone can add up to three synthetic fixtures with separate consent using `{"fixture":"synthetic-demo"}` or remove all. No upload endpoint accepts user imagery |

Submission contains answers, optional confirmedAllergies and optional step. Use the exact options and conditional keys in [questions.ts](../domain/questions.ts). Review steps require eligible id, category, when, how and precaution. Use AM, PM or AM/PM. Sunscreen is AM only. Serum allows AM, PM or Alternate PM. Omit a category to remove it. Latest reviewed routine and signed instructions take precedence over preliminary versions. An unapproved alternative never inherits a signature.

Errors return `{"error":"code"}`. Handle 400 malformed JSON, 401 expired or absent authentication, 403 role or consent, 404 missing or inaccessible record, 409 version, preference or state conflict, 413 payload size, 415 media type, 422 validation and 500 unexpected failure. Refetch after conflicts. Request updated information if filters changed. Never blindly retry submission or approval. Add idempotency keys before distributed delivery.

## Independent opinions and free corrections

[Migration 002](../server/migrations/002.sql) automatically upgrades schema version 1 to 2. It adds independent assignments and clarification tickets. The browser prototype is still separate. [Shared offer](../domain/opinions.ts) contains the simulated fee, estimate and inclusions. Change it and rebuild both runtimes together.

- GET /requests/:original/opinions returns owner-only entries in review order, with profile, date, fee, case ID and status. Use GET /requests/:id for each separate report and its clarifications. The next offer is null during an open opinion. A completed original is mandatory.
- POST /requests/:original/opinions accepts the quoted number and priceINR, consent set to true and optional reason and questions up to 1,000 characters each. Only the initial review is free. For every opinion starting at number 2 include simulatePayment set to true and the exact current fee returned in next. Migration 004 preserves prior fees and requires a positive amount on new independent opinions. No card data or money is accepted.
- Assignment, eligibility checks, consent time, encrypted context, fresh preliminary snapshot and inbox update are transactional. Each opinion uses a different provisioned clinician. Provision at least three local dermatologist accounts to test the third review. A pending request, stale quote, nested request or exhausted roster returns 409. Independent requests cannot be reassigned or receive photos. Ordinary information, respond and complete routes still work. The original report remains intact.
- POST /requests/:id/clarify by the owner and POST /requests/:id/reply by that case’s clinician both take version and message. Each action advances the case version. A single unanswered clarification per case is allowed. Use clarificationPending and opinionNumber in the queue. Corrections are appended without altering signed reports, consuming an opinion or requiring payment.
- Before real use, approve the fee schedule, refund and dispute policy, independent reviewer eligibility, consent scope, clinical conflict escalation and retention. Price acknowledgement is a demo flag only. A future billing adapter must verify settlement and handle retries independently.

## Catalogue prices

[Migration 003](../server/migrations/003.sql) adds exact paise storage, size, quantity, shipping and notes. It refreshes the local fixture sources during upgrade. GET /catalog returns price_inr in rupees including fractional amounts, or null for unavailable prices. Each source has its own verified_at date and availability. Ignore ratings_only sources when comparing prices. A source price check does not establish the product's clinical suitability, ingredient claims or certifications.
