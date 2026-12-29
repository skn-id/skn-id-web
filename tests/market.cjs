const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [390, 1440, 320, 768]) {
      const p = await browser.newPage({
        viewport: { width, height: 890 },
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(4500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const btn = (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
      const chip = (name) =>
        p.locator(".quickPrefs").getByRole("button", { name, exact: true });
      const active = (name) => chip(name).getAttribute("aria-pressed");
      const cards = () =>
        p
          .locator(".optionCard .choiceInfo")
          .evaluateAll((els) =>
            els.map((el) => +el.hash.split("/")[1]).sort((a, b) => a - b),
          );
      async function snap(name) {
        await p.waitForTimeout(170);
        assert(
          await p.evaluate(() =>
            ["main", "dialog[open]"].every((sel) => {
              const el = document.querySelector(sel);
              return !el || el.scrollWidth <= el.clientWidth + 1;
            }),
          ),
          name + " overflow",
        );
        await p.screenshot({
          path: capture("market-") + width + "-" + name + ".png",
        });
      }
      await p.goto(previewOrigin + "/#create");
      await p.locator(".demo").click();
      if ([320, 1440].includes(width))
        await p.locator(".tools button").first().click();
      await p.locator('nav a[href="#skin"]').click();
      await p.locator(".changes").waitFor();
      assert(
        await p.evaluate(
          () =>
            document
              .querySelector(".profileSummary")
              .nextElementSibling.querySelector(
                ".changes + .sectionTitle + .quickPrefs",
              ) !== null,
        ),
      );
      await p.locator(".idAction").click();
      await p.locator(".reviewMessage").waitFor();
      assert(await p.locator(".reviewMessage details").evaluate((d) => d.open));
      await p.locator(".back").click();
      assert.equal(await active("All"), "true");
      await chip("Vegan").click();
      assert.deepEqual(await cards(), [1, 3, 4, 5, 6]);
      await chip("Naturally derived ingredients").click();
      assert.deepEqual(await cards(), [3, 6]);
      await btn("Preferences");
      assert.equal(await p.locator("dialog [role=switch]:checked").count(), 2);
      await p.getByRole("switch", { name: "Cruelty-free" }).check();
      await btn("Done");
      assert.equal(await active("Cruelty-free"), "true");
      await p.reload();
      assert.equal(await active("Vegan"), "true");
      await p.locator(".avatar").click();
      await btn("Product preferences");
      assert.equal(await p.locator("dialog [role=switch]:checked").count(), 3);
      await btn("Reset preferences");
      await p.getByRole("switch", { name: "Fragrance-free" }).check();
      await btn("Done");
      await p.locator('nav a[href="#skin"]').click();
      assert.equal(await active("Fragrance-free"), "true");
      await chip("All").click();
      assert.equal((await cards()).length, 11);
      await p.locator(".sectionTitle").evaluate((el) => el.scrollIntoView());
      await snap("cards");
      const card = (id) =>
        p.locator('.optionCard:has(a[href="#product/' + id + '"])');
      assert.match(await card(4).innerText(), /From ₹441/);
      await card(4).locator(".quick").click();
      await btn("Where to buy");
      await p.locator(".offers").waitFor();
      assert.deepEqual(await p.locator(".retailer strong").allTextContents(), [
        "Nykaa",
        "Simple India",
      ]);
      assert.equal(await p.locator(".retailer b.lowest").count(), 1);
      assert.match(await p.locator(".retailer").first().innerText(), /₹441/);
      await snap("buy");
      await btn("Close");
      assert.match(await card(6).innerText(), /Price unavailable/);
      await card(6).locator(".quick").click();
      await btn("Where to buy");
      await p.locator(".offers").waitFor();
      assert.equal(await p.locator(".lowest").count(), 0);
      assert.match(await p.locator(".offers").innerText(), /Out of stock/);
      await btn("Close");
      assert.deepEqual(errors, []);
      console.log("Market passed", width);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
