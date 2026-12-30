# Public pages and indexing safeguards

## Before and after

| Area | Batch 1 | Batch 2 and evidence |
| --- | --- | --- |
| Public content | One client-rendered landing page. The HTML template had an empty root and one generic title. | Four linked HTML documents. Chrome with JavaScript disabled found one visible H1 per page, unique titles and descriptions, readable content and working FAQ disclosures. |
| URLs | Landing sections relied on in-page navigation. Even a missing path returned HTTP 200 HTML. | Static directories with trailing slashes. Tested permanent redirects for /faq, /faq/index.html and /index.html, plus 404 responses for unknown paths. Existing local app fragments and /reviewer remain available. |
| Sharing | No route-specific public description, canonical or social tags in the template. | English (India), Open Graph and card metadata. Absolute self-canonicals, social URLs and image use a validated build origin only. Tested all four with a reserved .invalid fixture, never used in the preview. |
| Machine-readable content | No structured data. | Parsed WebSite on home and WebPage on guides. No rating, doctor identity, medical service, offer or review markup. See [Google site name guidance](https://developers.google.com/search/docs/appearance/site-names). |
| Crawler controls | /robots.txt and /sitemap.xml both returned the homepage as HTML. | Plain text disallow-all and XML with no URLs until approval. HTML robots meta and local X-Robots-Tag exclude indexing. Local server sends no-store. |
| Separation | Landing, dashboard and reviewer shared one browser build. | Separate information-only build excludes app and reviewer code, private paths and non-public photos. In local app tests, sign-in removed public metadata and returning home restored it. No private identifiers in titles. |

## Reproduce locally

Use the README's Node and Chrome setup. Run `npm run check`, `npm test`, `npm run build` and `npm run build:public`. Start the normal loopback preview on port 4173. Run `npm run test:browser`, `npm run test:a11y` and `npm run test:discovery` in a second terminal. The discovery test builds a temporary public fixture and uses separate browser contexts. For manual inspection, use `npm run preview -- --mode public --host 127.0.0.1 --port 4174 --strictPort` after the public build.

The normal build writes dist/ and includes the local fictional app. The separate public build writes dist-public/ with static HTML and a small theme script. Only the theme preference is shared. Vite reports /skin.webp as unresolved during CSS processing because public asset copying is restricted. The plugin explicitly emits it and Chrome decoded it successfully. Neither Vite server is an access boundary.

## Release safeguards

Keep staging access restricted. Serve only the public build on a public host. The local demo is for fictional data only. Private services require server-side authentication and authorisation. Crawler preferences cannot protect records.

Leave SKN_PUBLIC_ORIGIN unset until an HTTPS origin has been approved. An origin alone cannot enable indexing. Enabling indexing requires a separate release review of the source gate in src/site/document.tsx, hosting rules, crawler policy, redirects, social image and generated sitemap. Keep non-production environments excluded.
