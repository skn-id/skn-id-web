import { readFileSync } from "node:fs";
import { defineConfig, loadEnv, normalizePath } from "vite";
import { paths } from "./src/site/pages.ts";
import { parseOrigin, renderPage, sitePolicy } from "./src/site/document.tsx";

// Generate from the React content used by the preview. Only exact public
// paths may emit metadata. Never use a request Host or query string as origin.
export default defineConfig(({ mode, command }) => {
  const infoOnly = mode === "public";
  const root = normalizePath(process.cwd()) + "/";
  const env = loadEnv(mode, process.cwd(), ["SKN_PUBLIC_", "VITE_ACCOUNT_ORIGIN"]);
  const account = env.VITE_ACCOUNT_ORIGIN || undefined;
  if (account) {
    const url = new URL(account);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((!local || url.protocol !== "http:") && url.protocol !== "https:")
      throw new Error("Use HTTPS or a loopback account origin");
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash)
      throw new Error("Expected an account origin without credentials, path or query");
  };
  const origin =
    infoOnly && command === "build" ? parseOrigin(env.SKN_PUBLIC_ORIGIN) : "";
  const policy = sitePolicy(infoOnly, origin);
  const routes = infoOnly ? paths : [...paths, "/reviewer/"];
  const files = { "robots.txt": policy.robots, "sitemap.xml": policy.sitemap };
  const headers = {
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "Cache-Control": "no-store",
  };
  const entry = (html) => {
    if (!infoOnly) return html;
    if (!html.includes("/src/main.tsx"))
      throw new Error("Unexpected app entry");
    return html.replace("/src/main.tsx", "/src/site/entry.ts");
  };

  function routing(dev) {
    return (server) => {
      server.middlewares.use(async (req, res, next) => {
        const [pathname] = req.url.split("?");
        if (!["GET", "HEAD"].includes(req.method)) return next();
        for (const [name, value] of Object.entries(headers))
          res.setHeader(name, value);
        if (Object.hasOwn(files, pathname.slice(1))) {
          if (!dev) return next();
          res.setHeader(
            "Content-Type",
            pathname.endsWith(".xml") ? "application/xml" : "text/plain",
          );
          res.end(files[pathname.slice(1)]);
          return;
        }
        const target = routes.find(
          (path) =>
            pathname === path + "index.html" ||
            (path !== "/" && pathname === path.slice(0, -1)),
        );
        if (target && pathname !== "/reviewer") {
          res.writeHead(308, { Location: target });
          res.end();
          return;
        }
        const path = pathname === "/reviewer" ? "/reviewer/" : pathname;
        if (!routes.includes(path)) return next();
        if (!dev) {
          req.url = path + "index.html";
          return next();
        }
        try {
          const html = await server.transformIndexHtml(
            "/index.html",
            readFileSync("index.html", "utf8"),
          );
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(renderPage(html, path, infoOnly, origin, account));
        } catch (error) {
          next(error);
        }
      });
    };
  }

  return {
    appType: "mpa",
    server: { headers },
    preview: { headers },
    publicDir: infoOnly && command === "build" ? false : "public",
    build: { outDir: infoOnly ? "dist-public" : "dist" },
    plugins: [
      {
        name: "skn-public-pages",
        enforce: "post",
        configureServer: routing(true),
        configurePreviewServer: routing(false),
        transformIndexHtml: { order: "pre", handler: entry },
        generateBundle: {
          order: "post",
          handler(_, bundle) {
            const index = bundle["index.html"];
            if (!index || index.type !== "asset")
              throw new Error("Missing HTML template");
            if (infoOnly) {
              for (const item of Object.values(bundle)) {
                if (
                  item.type === "chunk" &&
                  Object.keys(item.modules).some(
                    (id) =>
                      id.startsWith(root) &&
                      id !== root + "index.html" &&
                      !id.startsWith(root + "node_modules/") &&
                      !id.endsWith(".css") &&
                      !/\/src\/site\/(entry|reader)\.ts$/.test(id),
                  )
                )
                  throw new Error(
                    "Unexpected application code in public build",
                  );
              }
            }
            const template = String(index.source);
            const emit = (fileName, source) =>
              this.emitFile({ type: "asset", fileName, source });
            for (const path of routes) {
              const html = renderPage(template, path, infoOnly, origin, account);
              if (path === "/") index.source = html;
              else emit(path.slice(1) + "index.html", html);
            }
            for (const [file, contents] of Object.entries(files))
              emit(file, contents);
            if (infoOnly)
              for (const file of [
                "site.webmanifest",
                "brand/favicon.svg",
                "brand/icon-180.png",
                "brand/icon-192.png",
                "brand/icon-512.png",
                "brand/social.png",
                "skin.webp",
                "skin-mobile.webp",
                "skin-medium.webp",
                "portraits-mobile.webp",
                "portraits.webp",
                ...["id", "profile", "feedback", "products", "offers", "am", "pm",
                  "calendar", "checkin", "notes"].flatMap(name => ["dark", "light"].map(theme => "examples/" + theme + "-" + name + ".webp")),
                "THIRD-PARTY-NOTICES.txt",
              ]) {
                emit(file, readFileSync("public/" + file));
              }
          },
        },
      },
    ],
  };
});
