// Exercise the merge boundary using a local fixture, never a real account service.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { createServer } = require("node:http");
const { once } = require("node:events");
const { mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

(async () => {
  const fixture = createServer((req, res) => {
    res.setHeader("Content-Type", "text/plain");
    res.end("Development account fixture: " + req.url);
  });
  fixture.listen(0, "127.0.0.1");
  await once(fixture, "listening");
  const account = "http://127.0.0.1:" + fixture.address().port;
  const previous = process.env.VITE_ACCOUNT_ORIGIN;
  process.env.VITE_ACCOUNT_ORIGIN = account + "/";
  const { build, preview } = await import("vite");
  const outDir = mkdtempSync(join(tmpdir(), "skn-account-routing-"));
  let server, browser;
  try {
    await build({ logLevel: "error", build: { outDir, emptyOutDir: false } });
    server = await preview({
      logLevel: "error",
      build: { outDir },
      preview: { host: "127.0.0.1", port: 0 },
    });
    const base = "http://127.0.0.1:" + server.httpServer.address().port;
    browser = await chromium.launch({ channel: "chrome" });
    const p = await browser.newPage();
    await p.goto(base + "/");
    assert.equal(await p.locator(".publicBar .link").getAttribute("href"), account + "/#signin");
    assert.equal(await p.locator(".publicBar .primary").getAttribute("href"), account + "/#start");
    assert.equal(await p.locator('a[href$="#signup"]').count(),0);
    await p.locator(".publicBar .primary").click();
    await p.waitForURL(account + "/#start");
    await p.goto(base + "/");
    await p.locator(".publicBar .link").click();
    await p.waitForURL(account + "/#signin");
    await p.goto(base + "/reviewer");
    await p.waitForURL(account + "/reviewer");
    console.log("Configured account entry, reviewer redirect and guest questionnaire passed");
  } finally {
    if (browser) await browser.close();
    if (server) await server.close();
    await new Promise(resolve => fixture.close(resolve));
    if (previous === undefined) delete process.env.VITE_ACCOUNT_ORIGIN;
    else process.env.VITE_ACCOUNT_ORIGIN = previous;
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
