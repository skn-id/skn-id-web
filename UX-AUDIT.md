> Earlier milestone. See the [final audit](FINAL-AUDIT.md) for current behaviour, limitations and test results.

# SKN ID usability review

This expert review covers the local simulation through Phase 3. Severity is a design judgement based on the likely cost of a failure. No participants were recruited, so neither frequency nor improvements in task time have been measured.

## Issues and changes

| Priority | Finding | Change and evidence |
|---|---|---|
| High | Storage errors could interrupt saving without a recovery path. | Kept pending changes in the tab, added a visible warning and Retry, and stopped the questionnaire from claiming a failed save succeeded. Simulated a failed favourites write and verified persistence after retry and reload. |
| High | The sticky questionnaire action obscured part of a review row. The initial mobile accessibility scan flagged its target size. | Placed the actions after the answers. Rechecked keyboard focus and reran the scan. The flagged target passed. |
| High | A mobile navigation layout regression exposed a second logo and pushed the dock down. | Scoped the logo rule to the header. Gave the dock its own safe-area row and checked its top and bottom boundaries against the scroll area and viewport. |
| Medium | Product details always returned to Products. Favourites were difficult to rediscover. | Restored the originating destination. Added a saved shortcut, pressed hearts, View saved, Undo, an empty state and retailer access. Verified cross-screen and reload behaviour. |
| Medium | Routine assignments were invisible on cards. Removal was immediate. | Showed AM and PM membership separately from hearts, added product thumbnails in selection dialogs and required confirmation before removal. Verified duplicate prevention, reordering and daily rollover. |
| Medium | Applied filters were difficult to identify. A bad price range gave little guidance. | Added a visible summary, immediate match counts, budget errors and a category reset that preserves unrelated preferences. Verified empty results leave routine entries intact. |
| Medium | Preliminary, pending and completed reviews could be confused with real medical review. | Distinguished awaiting assignment, active review, requests for information, completed simulation and unreviewed alternatives. Checked simulated transitions and the fictional profile. |
| Medium | Purchase and image failures lacked useful alternatives. | Added offline messaging, product-name copying and image fallbacks. Tested offline recovery, destination URL composition and a missing product image. |
| Low | Inconsistent naming, decorative cues and repeated labels competed with actions. | Standardised SKN ID, drew a custom home, fingerprint and calendar family, removed navigation dots and consolidated the recommendations heading. |

## Heuristic coverage

| Nielsen heuristic | Where it changed the experience |
|---|---|
| Visibility of status | Saved feedback, daily completion, image loading, pending review, unread counts and profile updates. |
| Match with the real world | Consistent brand naming, morning and evening labels and plain-language explanations of ingredients and product choices. |
| User control and freedom | Return to source, Escape, cancel, undo unsaving, repeatable completion toggles and discard questionnaire edits. |
| Consistency and standards | Shared controls, responsive dialogs, custom primary navigation and consistent pressed states. |
| Error prevention | Price bounds, required answers, conditional answer pruning, duplicate checks and confirmation of destructive changes. |
| Recognition over recall | Visible preferences, product thumbnails, saved count, current routine assignments and questionnaire history. |
| Flexibility and efficiency | Direct routine actions, Home shortcuts, resume from the saved question and access to favourites from both SKN ID and Profile. |
| Aesthetic and minimalist design | A dedicated navigation area, less repeated copy, single-purpose accent indicators and grouped profile rows. |
| Error diagnosis and recovery | Recoverable writes, empty-state resets, actionable input messages and offline fallbacks. |
| Help and documentation | Profile FAQs cover saving, editing, resuming, ingredients and simulated review. Privacy and terms remain accessible. |

## Design principles applied

- Fitts and Jakob informed large, labelled controls, familiar hearts and predictable Back behaviour. Hick and Miller informed three destinations and grouping related answers without a fixed item limit.
- Proximity, similarity and common region informed the placement of product actions, grouped profile settings and the separated navigation surface.
- Von Restorff and the aesthetic-usability effect informed the high-contrast primary action, restrained colour and visual inspection in both themes.
- The Doherty threshold informed immediate local feedback. Tesler informed automatic saving, date rollover and duplicate handling. The goal-gradient effect informed question progress and the daily completion indicator. Timing and motivation remain hypotheses for user research.

## Verification and limits

Chrome viewport checks covered 320, 390, 430, 768, 1024 and 1440 pixels in both themes. Regression checks covered first-time and returning users, validation, conditional answers, Save & Exit, sign-in, review edits, preferences, saved items, notifications, notes, photos, history, profile and routine changes. A simulated clock verified day rollover and review timing. Production build and TypeScript passed. No lint script is configured.

The targeted axe-core 4.10.3 scan used WCAG A and AA tags through 2.2 on selected states at 390 dark and 1440 light. It returned no violations on the final scan. Keyboard tests sampled focus visibility and dialog return. The [WCAG 2.2 guidance](https://www.w3.org/TR/WCAG22/) informed the review. This is not certification. Some compact reorder controls are 32–36 px wide on narrow screens. Test with screen readers, actual safe-area devices, browser zoom and people with different motor needs before public release.

No real medical evaluation or remote account service is present. Use fictional data. Pending writes cannot survive closing a tab if browser storage remains unavailable. Retailer links open searches. Live listings, price, stock and retailer availability are unverified.

Suggested participant tasks include recovering an interrupted draft, finding a saved item without prompting, distinguishing preliminary and reviewed products, and undoing a mistaken routine change. Observe errors and time to completion rather than assuming the revised design is easier.
