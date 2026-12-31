const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { origin } = require("./local.cjs");
const { mkdtempSync, readFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

const expectedTitles = {
  "/": "skn id | Personalised skincare routines in India",
  "/how-it-works/": "How to plan a skincare routine on a budget | skn id",
  "/review-process/": "Dermatologist reviews and second opinions | skn id",
  "/faq/": "skn id FAQs | Photos, product prices and privacy",
  "/about/": "About skn id | skn id",
  "/contact/": "Contact | skn id",
  "/brand-partnerships/": "Brand partnerships | skn id",
  "/dermatologist-partnerships/": "Dermatologist partnerships | skn id",
  "/privacy/": "Privacy policy | skn id",
  "/terms/": "Terms of use | skn id",
  "/medical-disclaimer/": "Medical disclaimer | skn id",
  "/affiliate-disclosure/": "Affiliate disclosure | skn id",
  "/payments-and-refunds/": "Refund and cancellation policy | skn id",
  "/data-requests/": "Data deletion and privacy requests | skn id",
};

const paths = Object.keys(expectedTitles);

async function inspect(browser, base, domain) {
  const p = await browser.newPage({ javaScriptEnabled: false });
  const titles = new Set(),
    descriptions = new Set();
  for (const path of paths) {
    const res = await p.goto(base + path + "?utm_source=fixture");
    assert.equal(res.status(), 200);
    assert.match(res.headers()["x-robots-tag"], /noindex/);
    assert.match(
      await p.locator("meta[name=robots]").getAttribute("content"),
      /noindex/,
    );
    assert.equal(await p.locator("main h1").count(), 1);
    assert.ok(await p.locator("main h1").isVisible());
    assert.doesNotMatch(await p.locator("main").innerText(), /\b(?:at launch|when we launch|simulated|not yet available|coming soon)\b/i);
    const title = await p.title();
    const description = await p
      .locator("meta[name=description]")
      .getAttribute("content");
    assert.equal(title, expectedTitles[path]);
    assert.doesNotMatch(description, /SKN ID/);
    titles.add(title);
    descriptions.add(description);
    const get = (prop) =>
      p.locator('meta[property="og:' + prop + '"]').getAttribute("content");
    assert.equal(await get("title"), title);
    assert.equal(await get("description"), description);
    assert.equal(await get("site_name"), "skn id");
    const twitter = (name) =>
      p.locator('meta[name="twitter:' + name + '"]').getAttribute("content");
    assert.equal(await twitter("title"), title);
    assert.equal(await twitter("description"), description);
    const schema = JSON.parse(
      await p.locator('script[type="application/ld+json"]').textContent(),
    );
    assert.equal(schema["@type"], path === "/" ? "WebSite" : "WebPage");
    assert.equal(schema.description, description);
    assert.equal(schema.name, path === "/" ? "skn id" : title);
    if (path !== "/") assert.equal(schema.isPartOf.name, "skn id");
    const links = await p
      .locator("a")
      .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    for (const route of paths) {
      if (route === "/faq/") assert.ok(links.includes("/#faq") || links.includes("#faq"));
      else assert.ok(links.includes(route));
    }
    if (domain) {
      assert.ok(links.every((h) => paths.includes(h) || h === "#faq" || h === "/#faq" || h.startsWith("mailto:myskn.id@gmail.com?subject=")));
      assert.equal(schema.url, domain + path);
      assert.equal(await get("url"), schema.url);
      assert.equal(
        await p.locator("link[rel=canonical]").getAttribute("href"),
        schema.url,
      );
      assert.equal(await get("image"), domain + "/brand/social.png");
      assert.equal(await get("image:width"), "1200");
      assert.equal(await get("image:height"), "630");
      assert.equal(await get("image:alt"), "skn id logo");
      assert.equal(await twitter("image:alt"), "skn id logo");
      assert.equal(
        await p.locator('meta[name="twitter:image"]').getAttribute("content"),
        await get("image"),
      );
    } else {
      assert.equal(schema.url, undefined);
      assert.equal(
        await p.locator('link[rel=canonical],meta[property="og:url"]').count(),
        0,
      );
    }
  }
  assert.equal(titles.size, paths.length);
  assert.equal(descriptions.size, paths.length);
  await p.goto(base + "/faq/");
  await p.locator(".questionsBlock summary").first().click();
  assert.match(await p.locator(".questionsBlock details").first().innerText(), /₹\d+/);
  const request = (path) => fetch(base + path, { redirect: "manual" });
  const link = (rel) => p.locator('link[rel="' + rel + '"]').getAttribute("href");
  const favicon = await (await request(await link("icon"))).text();
  assert.match(favicon, /<svg\b/);
  assert.match(favicon, /fill="#FF4500"/i);
  assert.doesNotMatch(favicon, /<rect\b/i, "browser favicon must be transparent");
  const manifest = await (await request(await link("manifest"))).json();
  assert.equal(manifest.name, "skn id");
  assert.equal(manifest.short_name, "skn id");
  assert.equal(manifest.theme_color, "#0a0a0a");
  assert.equal(manifest.background_color, "#0a0a0a");
  assert.deepEqual(manifest.icons.map((icon) => icon.sizes), ["192x192", "512x512"]);
  for (const asset of [
    await link("icon"),
    await link("apple-touch-icon"),
    ...manifest.icons.map((icon) => icon.src),
    "/brand/social.png",
  ]) {
    const res = await request(asset);
    assert.equal(res.status, 200, asset);
    assert.match(res.headers.get("content-type"), /^image\//);
  }
  await p.close();
  for (const url of [
    "/profile/",
    "/questions/",
    "/report/",
    "/missing",
    ...(domain ? ["/reviewer", "/reviewer/", "/meera.webp"] : []),
  ]) {
    assert.equal((await request(url)).status, 404, url);
  }
  for (const url of ["/faq", "/faq/index.html", "/index.html"]) {
    const res = await request(url);
    assert.equal(res.status, 308);
    assert.equal(
      res.headers.get("location"),
      url.startsWith("/faq") ? "/faq/" : "/",
    );
  }
  assert.match(await (await request("/robots.txt")).text(), /Disallow: \/\s*$/);
  const xml = await (await request("/sitemap.xml")).text();
  assert.match(xml, /<urlset /);
  assert.doesNotMatch(xml, /<loc>/);
  console.log(
    "Static pages, metadata, links, redirects, exclusions and indexing gates passed",
    base,
  );
}

async function interactive(browser, base) {
  // A light OS setting should not override the dark first visit.
  const p = await browser.newPage({ colorScheme: "light" });
  async function checkTheme(mode) {
    assert.equal(await p.locator("html").getAttribute("data-theme"), mode);
    assert.equal(
      await p.locator('meta[name="theme-color"]').getAttribute("content"),
      mode === "light" ? "#ffffff" : "#0a0a0a",
    );
  }
  const checkTitle = (title) => p.waitForFunction((expected) => document.title === expected, title);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  for (const path of paths) {
    await p.goto(base + path);
    await p.evaluate(() => document.fonts.ready);
    await checkTheme("dark");
    for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 860 });
      for (const mode of ["light", "dark"]) {
        await p.locator(".siteTheme").click();
        await checkTheme(mode);
        const marks = p.getByRole("img", { name: "skn id", exact: true });
        assert.equal(await marks.count(), 2);
        for (const mark of await marks.all()) {
          const shape = await mark.evaluate(async (el) => {
            const url = getComputedStyle(el).backgroundImage.slice(5, -2);
            const svg = new DOMParser().parseFromString(
              await (await fetch(url)).text(),
              "image/svg+xml",
            );
            return [
              svg.documentElement.getAttribute("viewBox"),
              svg.querySelector("path:last-of-type")?.getAttribute("fill"),
            ];
          });
          assert.deepEqual(shape, [await mark.evaluate(el=>el.closest("footer") ? "0 0 376 76" : "0 0 332 99"), mode === "dark" ? "white" : "#171717"]);
        }
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          path + " " + width,
        );
      }
    }
    for (const img of await p.locator("img:visible").all()) {
      await img.scrollIntoViewIfNeeded();
      await img.evaluate((el) => el.decode());
    }
  }
  await p.locator(".siteTheme").click();
  await p.reload();
  await checkTheme("light");
  await p.goto(base + "/#profile");
  assert.equal(await p.locator(".publicPage").count(), 1);
  assert.deepEqual(await p.evaluate(() => Object.keys(localStorage)), [
    "skn-theme",
  ]);
  assert.deepEqual(errors, []);
  await p.goto(origin + "/");
  await p.locator(".publicBar .link").click();
  await p.locator(".demo").waitFor();
  await checkTitle("Sign in · skn id");
  assert.equal(await p.locator("[data-public]").count(), 0);
  await p.locator(".swap a").click();
  await checkTitle("Create an account · skn id");
  await p.goBack();
  await p.locator(".demo").waitFor();
  await checkTitle("Sign in · skn id");
  await p.goBack();
  await p.locator(".cover").waitFor();
  assert.equal(
    await p.locator('script[type="application/ld+json"]').count(),
    1,
  );
  await checkTitle(expectedTitles["/"]);
  // Navigating as a guest to the questionnaire uses a private generic title.
  await p.locator(".publicBar .primary").click();
  await p.locator(".qbar").waitFor();
  await checkTitle("Skin questionnaire · skn id");
  assert.equal(await p.locator("[data-public]").count(), 0);
  await p.goBack();
  await p.locator(".cover").waitFor();
  await checkTheme("dark");
  await p.getByRole("button", { name: "Switch to light theme" }).click();
  await checkTheme("light");
  await p.goto(origin + "/reviewer");
  await p.locator(".deskBar").waitFor();
  await checkTitle("skn id · Reviewer workspace");
  await checkTheme("light");
  await p.getByRole("button", { name: "Switch to dark theme" }).click();
  await checkTheme("dark");
  await p.reload();
  await p.locator(".deskBar").waitFor();
  await checkTitle("skn id · Reviewer workspace");
  await checkTheme("dark");
  assert.equal(await p.locator("[data-public]").count(), 0);
  await p.close();
  console.log(
    "Seven widths, both themes, images, private metadata removal and restoration passed",
  );
}

(async () => {
  const { build, preview } = await import("vite");
  const outDir = mkdtempSync(join(tmpdir(), "skn-discovery-"));
  const config = {
    mode: "public",
    logLevel: "error",
    build: { outDir, emptyOutDir: false },
  };
  const domain = "https://fixture.invalid";
  process.env.SKN_PUBLIC_ORIGIN = domain + "/private";
  await assert.rejects(
    build({ ...config, logLevel: "silent" }),
    /SKN_PUBLIC_ORIGIN/,
  );
  process.env.SKN_PUBLIC_ORIGIN = domain;
  await build(config);
  assert.doesNotMatch(
    readFileSync(join(outDir, "index.html"), "utf8"),
    /signin|#create|#profile|#intro|#questions|#start/,
  );
  const server = await preview({
    ...config,
    preview: { host: "127.0.0.1", port: 0 },
  });
  try {
    const base = "http://127.0.0.1:" + server.httpServer.address().port;
    const browser = await chromium.launch({ channel: "chrome" });
    try {
      await inspect(browser, origin);
      await inspect(browser, base, domain);
      await interactive(browser, base);
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
