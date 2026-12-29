const { origin: previewOrigin } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const { products } = await import("../domain/mock.ts"),
    { rankedListings, priceLabel } = await import("../domain/sources.ts");
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4000);
    await p.goto(previewOrigin + "/#create");
    await p.locator(".demo").click();
    let total = 0;
    for (const product of products) {
      await p.evaluate((id) => (location.hash = "product/" + id), product.id);
      await p
        .getByRole("heading", { level: 1, name: product.name, exact: true })
        .waitFor();
      assert(
        (await p.locator(".detail").innerText()).includes(priceLabel(product)),
      );
      await p
        .getByRole("button", { name: "Where to buy", exact: true })
        .first()
        .click();
      await p.locator(".retailer").first().waitFor();
      const links = await p
        .locator(".retailer")
        .evaluateAll((els) => els.map((e) => [e.href, e.target, e.rel]));
      assert.deepEqual(
        links,
        rankedListings(product).map((r) => [
          new URL(r.url).href,
          "_blank",
          "noopener noreferrer",
        ]),
      );
      total += links.length;
      await p.keyboard.press("Escape");
    }
    console.log("Retailer links checked", products.length, total);
  } finally {
    await b.close();
  }
})();
