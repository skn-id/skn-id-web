# SKN ID · Preview

[India localisation audit, verification and outstanding approvals](docs/INDIA-AUDIT.md)

[Final product audit and handover](FINAL-AUDIT.md) · [Questionnaire and catalogue inventory](docs/evidence/inventory.md)

Start with the [technical handover](HANDOVER.md) and [local API guide](docs/API.md). Fictional data only. The browser demo and local API use separate stores.

[Public pages and indexing safeguards](docs/BATCH-2.md)

Use `npm run build` for the complete **local** demo. Use `npm run build:public` for the separate information-only output in `dist-public/`. Neither enables indexing. Leave `SKN_PUBLIC_ORIGIN` unset until an HTTPS origin is approved. Never publish the local demo or run a Vite server as a production service.

## Local setup

Use Node 24.12+ in the Node 24 line and npm 11. Run from the directory containing `package-lock.json`. No environment file, credentials, global test packages or running API are required for the browser preview.

```sh
npm ci
npm run check
npm run build
npm test
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

For development use `npm run dev -- --host 127.0.0.1`. Use the URL it prints. Storage is separate for each origin. Never enter real medical information. Retailer and research links open external sites.

For browser checks, install Google Chrome and leave the built preview running. In a second terminal at the same root run the following.

```sh
npm run test:browser
npm run test:discovery
npm run test:a11y
```

The lockfile includes Playwright and axe-core. To avoid a port collision, set a different preview port and export the same number as `SKN_TEST_PORT` in the test terminal. The suites create disposable browser profiles. Screenshots go in private `skn-captures-*` directories under the OS temporary directory. Handle them as private materials.

Review the [repository and asset notes](docs/REPOSITORY.md) before sharing. Historical screenshots and raw logs are intentionally excluded. Use the [release checklist](docs/RELEASE.md) before considering live services.

## Preview walkthrough

Open [the local landing page](http://127.0.0.1:4173/#welcome) and choose Get started. Complete the ten questions before creating an account. Temporary answers live only in this tab. Refreshing, leaving or 30 minutes of inactivity can clear them. Discard draft removes them immediately after confirmation.

Save & Exit and Get my SKN ID open an account prompt. Use fictional details and an @example.com email. Confirm the purpose before continuing. An existing draft or submission triggers an explicit choice. See the [questionnaire-first integration guide](docs/QUESTIONNAIRE-FIRST.md) for limitations and handover tests.

Open [the separate reviewer workspace](http://127.0.0.1:4173/reviewer) in another tab of the same browser profile. Select Open workspace. The reviewer entrance is separate from consumer navigation. The demonstration role is a UI gate only. It provides no actual authentication or access control. The local demo serves /reviewer separately. The public-only output excludes that route.

- Open an existing submission or choose Explore example cases to add Isha and Dev. To inspect those user reports, sign in with isha.demo@example.com or dev.demo@example.com.
- Check the questionnaire, flags, optional notes and active previews. Choose an alternative, change its schedule, add instructions or select Remove step. The preview reflects those edits. Submitting approves the selected set. An information request instead sends a question and waits for resubmission.
- The report and inbox update in the consumer tab. Changes to the tracker require the user’s explicit action. The reviewer must reopen a case if the submission or preferences changed while editing.
- Only fictional data is appropriate. Consented photos are temporary browser object URLs shared between tabs via BroadcastChannel. They clear on reload, sign-out or a review response. No photo analysis takes place. The latest decision is local to the current submission. This prototype has no clinical audit trail or synchronisation across devices.

## Consumer app

- Choose Sign in, then **Explore a finished report** to see the fictional report and 30 days of sample history. If signed in, use Profile → Sign out to return to account selection.
- Alternatively create an @example.com account. Signed-in questionnaire answers save locally. Save & Exit returns to Home. Submitted questionnaires can be revisited through Profile → Questionnaire history.
- Open SKN ID → View review → Preview review options to test review transitions. The app also simulates review in progress after an hour when opened or running. Requests for information pause this timer until resubmission. No clinician is contacted.
- Change filters in SKN ID or Profile. The sheet previews matches. Done commits, Close cancels. Only original review items appear in the reviewed selection. Alternatives are marked separately. Filters use partial sample labels.
- Add products from SKN ID or Routine. Use the arrows to reorder, the circle to mark completion and the three dots to change assignments or remove. The current plan carries forward with completion cleared. Use View all days to inspect past steps and check-ins. Personal notes can be edited separately for each date.
- Notification settings control local notices, including reminders for incomplete steps when the app is open. There is no push or email service.

## Questionnaire and report
The ten questions are followed by optional notes, consent-gated photo previews and an editable summary. For testing, use an adult fictional profile. Under-18 and undisclosed ages cannot attach photos. Production eligibility checks and verified guardian consent are outside this demo. Consented questionnaire previews can be seen in a reviewer tab until sign-out, refresh or review response. Nothing is sent for analysis.

Try dry skin, occasional irritation and a flexible budget. Add the morning routine, simulate a completed review, then add the evening routine. The confirmation sheet offers to move the serum and replace existing products. Alternate evenings are counted from the first scheduled date. Rest evenings do not count toward progress. Try frequent irritation or a prescription instead to see a serum removal. The report uses direct product links in `domain/sources.ts`. Stock, listings and formulations can change.

## Choosing products

Select View review on the foil SKN ID card to see feedback and the morning and evening routine. Expand a step for instructions. Swipe or use the category chevrons to compare alternatives. The heart saves a bookmark. Add to routine assigns a product. Use Add AM routine or Add PM routine to update the tracker. Matching categories require explicit replacement confirmation. Preference filters can temporarily hide a choice.

Nykaa ratings are product-level snapshots, sometimes aggregated across sizes. Each entry in `domain/sources.ts` links to its source and stores the rating total separately from the written review count. No rating appears for an unsourced product. The four new pack shots are generated illustrations. Product attributes and prices are sample data and require confirmation before production.

## Demo data

Use fictional details and synthetic images only. This passwordless prototype stores data in local storage for this browser and origin. Anyone with access to this browser can open these accounts. Questionnaire image previews are memory-only. Check-ins, thumbnails and daily notes remain on this device across months until cleared or deleted with the account. The independent API has a separate 30-day limit. Delete account removes a local account. Deleting the built-in demo restores its sample data. Clear site data to reset everything.

The portrait is synthetic. The doctor, notes, reviews and recommendations are fictional. Compatibility checks use partial sample labels and keyword matches. They cannot establish safety, interpret medical history or verify a diagnosis. Confirmed allergy matches are excluded separately from preferences. Product packaging, prices and attributes are illustrative. No AI, medical, payment, analytics or production authentication services are connected.

## Mock ranking and review

The fixture policy in `domain/engine.ts` handles holds first, then excludes restricted ingredients and categories before matching preferences and ranking products by reported goals. Missing information, unrecognised reactions and health context are flagged for review. The rules illustrate a workflow and have no clinical validation. Tone is recorded for context only. Selected catalogue items, generated packaging and ingredient lists are illustrative. Retailer ratings and prices are snapshots linked from `domain/sources.ts`. Formulations and availability may change.

## Layout and tests

- `src/main.tsx` and `src/state.tsx` handle navigation and shared state.
- `src/onboarding` contains authentication, questions and the draft experience.
- `src/data` contains models, local storage, tracking, review logic and sample products.
- `src/components` and `src/pages` hold controls and primary screens.
- `src/styles.css`, `src/refine.css` and `src/onboarding/flow.css` define shared tokens and responsive styles.
- `public` contains generated imagery. Fonts are bundled locally.

Run the [local checks](#local-setup) from an isolated checkout.

Run `node tests/recommendations.mjs` for the local questionnaire, planning and compatibility rules.


Run `node tests/matrix.mjs` for all 74 single choices, 2,430 option pairs across distinct core questions, 16 preference subsets and targeted cases. The tests use valid baseline answers for the remaining questions. They verify output invariants, not medical efficacy. Run `node tests/phase4.cjs` with the preview running on port 4173 to exercise the connected two-tab review flow, including an information request, photos, edits, notifications and tracker preservation. The existing project has no lint script.

## Independent opinion walkthrough

On a completed SKN ID, select **View review** and scroll past the feedback and routine to **Request a second opinion**. Enter optional questions, confirm sharing, review the price and simulate payment. Open [/reviewer](http://127.0.0.1:4173/reviewer) separately. Select the assigned name under Simulated reviewer. Request information or submit a personalised note to complete the case.

Return to **View review** to open **Opinion history**. Use **Report an issue** within an opinion for a free correction. Select a review, expand its product instructions and compare with any other completed review. Previous submissions remain under Profile → Questionnaire history. Corrections go back to that reviewer for free. The initial review is free. The second opinion and every subsequent opinion require explicit simulated payment confirmation. The configured example is ₹499 and about 24 hours. No payment is collected and no timer generates a completed review.

Run `node tests/identity.cjs` for the overview and detailed review in both themes. Run `node tests/opinions.cjs` with Chrome, Playwright and the preview running. See [API details](docs/API.md#independent-opinions-and-free-corrections).

## Report and price snapshots

Run `node tests/market.cjs` with the preview and Playwright. Select several attributes to require every selected attribute. All clears attribute chips and keeps the budget and exclusions. The same preference record drives Profile, the full filter panel and recommendations. Product attributes remain illustrative. Completion counts valid required questions including required follow-ups within their parent question. Notes, photos and final submission consent do not affect the percentage.

[Retailer data](domain/sources.ts) was checked on 28 December 2026. Snapshots can change with time, location and delivery address. No live retailer credentials or location lookup are used. The UI takes the lowest in-stock single-pack INR price for an exact catalogue ID and size. Comparisons exclude shipping and basket-dependent discounts. Rows with unavailable prices stay outside the minimum. An item with no price is discoverable with a flexible budget and excluded under a specific budget. Purchase links and customer review sources are independent.

- [PharmEasy](https://pharmeasy.in/health-care/products/cetaphil-gentle-skin-cleanser-dry-to-normal-sensitive-skin-250-ml-4662319) shows the 250 ml cleanser with a conditional basket discount. The lower price is explained separately. The [Nykaa default](https://www.nykaa.com/cetaphil-cleansing-lotion/p/22032) was 118 ml and excluded.
- [Tira](https://www.tirabeauty.com/product/clinique-moisture-surge-100h-auto-replenishing-hydrator-50ml-qqcejawi8gk) supplied the 50 ml Clinique price. The smaller 15 ml listing is excluded.
- [Nykaa](https://www.nykaa.com/simple-kind-to-skin-refreshing-facial-wash-150-ml/p/390982) and [Simple India](https://www.simpleskincare.in/products/simple-kind-to-skin-refreshing-facial-wash-150ml) are the comparison example for a single 150 ml pack.
- The 50 g Sepicalm product was unavailable at [Tira](https://www.tirabeauty.com/product/minimalist-3-sepicalm-moisturizer-with-oats-extract---50g-g2e799cdw0xd) and [Blinkit](https://blinkit.com/prn/minimalist-sepicalm-3percent-moisturizer/prid/500358). No purchase price is inferred.
- [Beauty Barn](https://beautybarn.in/product/relief-sun-rice-probiotics-spf50-pa-50ml) listed the exact size with no readable item price. The [Minimalist shipping policy](https://beminimalist.co/pages/shipping-policy) documents the cash-on-delivery surcharge. Unknown shipping is left to checkout.

Before any price refresh, verify the variant, pack count, stock, promotional terms and delivery policy. Record the check date and exact page for each updated listing. Update the fixture migration and tests together. Do not advance the check date of unexamined listings.

### Connected login on the main interface

Copy the Supabase URL and publishable key settings from the example into
`.env.local`. Set `VITE_LOGIN_ORIGIN=http://localhost:3000` and allow
`http://localhost:3000/` in the project's Auth redirects. Enable email
and Google in Supabase. Use the Supabase provider callback in Google.
Run `npm run build` and `npm run preview -- --host localhost --port 3000 --strictPort`.
Without those settings the fictional demo stays available. The public
information-only build does not include the login application.

Auth and display names use Supabase. The main demo's questionnaire and
routine still use browser storage. Use fictional answers. For unsigned
answers keep the questionnaire tab open while authenticating and confirm
the account there. No draft is placed in the callback URL.
Run `node tests/main-login.mjs` against the connected local preview with
Chrome installed. Provider and database responses are mocked in this test.
