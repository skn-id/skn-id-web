import { renderToStaticMarkup } from "react-dom/server";
import { PublicPage } from "./PublicPage";
import { pages, paths, type PublicPath } from "./pages";

export function parseOrigin(value = "") {
  if (!value) return "";
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    !url.hostname.includes(".") ||
    url.port ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    /(^|\.)localhost$|^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) ||
    !/^[a-z0-9.-]+$/.test(url.hostname)
  ) {
    throw new Error(
      "SKN_PUBLIC_ORIGIN must be an HTTPS domain without a path, port, credentials, query or hash",
    );
  }
  return url.origin;
}

// A configured domain is not permission to publish. This gate requires
// a separate, reviewed source change. The local app can never opt in.
const launchApproved = false;
export function sitePolicy(infoOnly: boolean, origin: string) {
  const indexable = launchApproved && infoOnly && !!origin;
  const entries = indexable
    ? paths.map((path) => `  <url><loc>${origin}${path}</loc></url>`).join("\n")
    : "";
  return {
    indexable,
    robots: indexable
      ? `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`
      : "User-agent: *\nDisallow: /\n",
    sitemap: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`,
  };
}

function Metadata({ path, origin }: { path: PublicPath; origin: string }) {
  const { title, description } = pages[path];
  const url = origin ? origin + path : undefined;
  const image = origin ? origin + "/brand/social.png" : undefined;
  const schema = {
    "@context": "https://schema.org",
    "@type": path === "/" ? "WebSite" : "WebPage",
    name: path === "/" ? "skn id" : title,
    description,
    inLanguage: "en-IN",
    url,
    ...(path !== "/" && {
      isPartOf: {
        "@type": "WebSite",
        name: "skn id",
        url: origin ? origin + "/" : undefined,
      },
    }),
  };
  return (
    <>
      <title>{title}</title>
      <meta data-public="" name="description" content={description} />
      <meta data-public="" property="og:title" content={title} />
      <meta data-public="" property="og:description" content={description} />
      <meta data-public="" property="og:site_name" content="skn id" />
      <meta data-public="" property="og:locale" content="en_IN" />
      <meta data-public="" property="og:type" content="website" />
      <meta
        data-public=""
        name="twitter:card"
        content={image ? "summary_large_image" : "summary"}
      />
      <meta data-public="" name="twitter:title" content={title} />
      <meta data-public="" name="twitter:description" content={description} />
      {url && (
        <>
          <link data-public="" rel="canonical" href={url} />
          <meta data-public="" property="og:url" content={url} />
          <meta data-public="" property="og:image" content={image} />
          <meta data-public="" property="og:image:type" content="image/png" />
          <meta data-public="" property="og:image:width" content="1200" />
          <meta data-public="" property="og:image:height" content="630" />
          <meta
            data-public=""
            property="og:image:alt"
            content="skn id logo"
          />
          <meta data-public="" name="twitter:image" content={image} />
          <meta
            data-public=""
            name="twitter:image:alt"
            content="skn id logo"
          />
        </>
      )}
      <script
        data-public=""
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}

export function renderPage(
  template: string,
  path: PublicPath | "/reviewer/",
  infoOnly: boolean,
  origin: string,
  accountOrigin?: string,
) {
  if (
    !template.includes("<title>skn id</title>") ||
    !template.includes('<div id="root"></div>') ||
    !template.includes("noindex, nofollow, noarchive")
  ) {
    throw new Error("Missing required HTML template or indexing safeguards");
  }
  if (path === "/reviewer/")
    return template.replace(
      "<title>skn id</title>",
      "<title>skn id · Reviewer workspace</title>",
    );
  const markup = renderToStaticMarkup(
    <PublicPage path={path} infoOnly={infoOnly} accountOrigin={accountOrigin} />,
  );
  const head = renderToStaticMarkup(<Metadata path={path} origin={origin} />);
  const page = template
    .replace("<title>skn id</title>", () => head)
    .replace(
      '<div id="root"></div>',
      () => '<div id="root">' + markup + "</div>",
    );
  return sitePolicy(infoOnly, origin).indexable
    ? page.replace("noindex, nofollow, noarchive", "index, follow")
    : page;
}
