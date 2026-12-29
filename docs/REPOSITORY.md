# Private repository review

## Sharing boundary

Keep the project private. The proposed files include the app, typed contracts, shared rules, Node service, four schema migrations, test fixtures, required public images, third-party notices, manifests, lockfile and technical documentation. No release, open-source licence or redistribution rights for the project have been granted by this preparation.

Raw test captures can contain email addresses, medical answers, image previews and local machine details. A historical failure log included a local home path. The original screenshots, logs, preview folders, ZIP and superseded portrait remain outside the proposed file set. Only the written inventory in docs/evidence is included. Regenerate evidence with the [test instructions](../README.md#local-setup). Review and redact each capture before sharing it separately. Never upload a working-tree backup as a repository archive.

## Sensitive information

The initial local review included filenames, sample credentials, environment variables, email and phone patterns, high-entropy strings, absolute paths, credential-bearing URLs and media metadata. No live credentials were identified in the proposal. Example emails and mobile inputs are fictional fixtures. The server generates development tokens at runtime. The root environment example leaves the private key and data directory blank. Use temporary test credentials outside the web root and never place secrets in client-exposed variables.

The review used local pattern checks and manual triage. It cannot guarantee detection of all secrets or prove a person's identity or consent. Repeat the review on the exact staged changes before sharing. Use an approved offline secret scanner and dependency advisory checks before release. If credentials are found, stop sharing and rotate them. Ignore rules cannot protect a file already tracked or force-added.

## Assets and permissions

| Material | Evidence and outstanding action |
|---|---|
| 0–7 WebP and 8–11 JPEG product images | Project records describe illustrative generated packaging. No independent rights chain for every original is on file. Confirm sources, display rights and brand permissions or replace with licensed Indian pack shots before distribution. Avoid endorsement claims. |
| skin.webp, meera.webp and india-portraits.jpg | Preview editorial images. The project identifies the reviewer and group portraits as synthetic. Confirm generation records, provenance and any necessary model releases for all imagery, especially the older skin close-up, before further sharing. No GPS or author fields were identified in included images. |
| grain.svg | Procedural SVG texture with no linked image or script. Keep with the visual system. |
| Retailer links, brand names, rating data and review text | See the [source inventory](evidence/inventory.md). Links and source attribution do not establish a licence to reuse content. Confirm terms, data rights, freshness and trademarks separately. |
| Inter and Archivo, Lucide and React | Exact notices from the locked packages are [bundled](../public/THIRD-PARTY-NOTICES.txt) for the two OFL fonts, Lucide and Feather icon portions, React, React DOM and Scheduler. Retain notices with builds. |
| Tooling | Playwright and axe-core are locked development dependencies. Google Chrome is separately installed. Review the lockfile and upstream notices again when updating or redistributing dependencies. |

Do not assume private visibility clears third-party rights. Resolve uncertain provenance with the project owner before granting external access. Keep any private contracts or releases separately.

## Verification procedure

Use a fresh export of the Git-visible files with no installed packages, environment files, user data or build outputs. Follow the README. The browser fixtures use a disposable Chrome context, and API tests open temporary databases and loopback listeners. A local test run does not exercise a deployed service. The historical audit records earlier runs. The [handover](../HANDOVER.md#verification-record) summarises the current test scope.

Before an approved commit, compare the intended paths with the actual staged names and review the staged diff. Ensure no ignored files are forced into the index. Stop if any reviewed bytes change. Repository creation, access grants, committing and pushing are separate decisions.
