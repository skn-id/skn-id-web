const { chromium } = require("playwright");
const { origin, capture } = require("./local.cjs");
// Run against an idle built loopback preview. Cold cache, 1.6 Mbps down,
// 744 kbps up, 140 ms latency, 4x CPU slowdown. Lab results only.
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (let i = 0; i < 3; i++) {
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
      });
      const c = await p.context().newCDPSession(p);
      await c.send("Network.enable");
      await c.send("Network.setCacheDisabled", { cacheDisabled: true });
      await c.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 140,
        downloadThroughput: 200000,
        uploadThroughput: 93000,
        connectionType: "cellular4g",
      });
      await c.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await p.addInitScript(() => {
        window.stats = { cls: 0 };
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            if (!e.hadRecentInput) stats.cls += e.value;
        }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            stats.lcp = [
              e.startTime,
              e.element?.tagName,
              e.url?.split("/").pop(),
            ];
        }).observe({ type: "largest-contentful-paint", buffered: true });
      });
      await p.goto(origin);
      await p.waitForTimeout(2500);
      console.log(
        JSON.stringify(
          await p.evaluate(() => [
            stats,
            performance
              .getEntriesByType("resource")
              .map((e) => [
                e.name.split("/").pop(),
                e.transferSize,
                Math.round(e.responseEnd),
              ]),
          ]),
        ),
      );
      if (!i)
        await p.screenshot({
          path: capture("mobile-hero.jpg"),
          scale: "css",
          quality: 95,
        });
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
