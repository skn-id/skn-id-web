const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  for (const width of [390, 1440, 320, 768, 1024, 430]) {
    const p = await b.newPage({
      viewport: { width, height: width > 800 ? 980 : 844 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(3500);
    const el = (s) => p.locator(s).first(),
      click = (s) => el(s).click(),
      btn = (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
    await p.goto(previewOrigin + "/#create");
    if ([320, 1440, 430].includes(width)) await click(".tools .icon");
    await click(".demo");
    await click('nav a[href="#skin"]');
    await el(".optionCard").waitFor();
    async function snap(sel, tag) {
      await el(sel).evaluate((x) => x.scrollIntoView({ block: "start" }));
      await p.waitForTimeout(225);
      assert(
        await p.evaluate(
          () =>
            document.body.scrollWidth <= innerWidth &&
            document.querySelector("main").scrollWidth <= innerWidth + 1,
        ),
        tag + " overflow " + width,
      );
      await p.screenshot({
        path: capture("options-") + width + "-" + tag + ".png",
      });
    }
    await snap(".metalID", "report");
    assert.equal(await p.locator(".overview").count(), 0);
    await click(".idAction");
    await snap(".plan", "overview");
    await click(".reviewDetail .back");
    await el(".optionsGroup").waitFor();
    assert.equal(await p.locator(".optionsGroup").count(), 4);
    assert.equal(await p.locator(".optionCard").count(), 11);
    assert.equal(await p.locator(".optionCard .ratingNotch").count(), 10);
    await btn("Next Cleansers");
    await p.waitForFunction(
      () => document.querySelector(".optionRail").scrollLeft > 0,
    );
    await el(".optionRail").focus();
    await p.keyboard.press("ArrowLeft");
    await p.waitForFunction(
      () => document.querySelector(".optionRail").scrollLeft === 0,
    );
    assert.equal(await p.getByText("Choose", { exact: true }).count(), 0);
    await snap(".plan .sectionTitle", "cards");
    await click(".optionCard .quick");
    await btn("Where to buy");
    await el("dialog a").waitFor();
    assert.match(await el("dialog").innerText(), /PharmEasy/);
    await btn("Close");
    await click('.optionCard:has(a[href="#product/4"]) .quick');
    await btn("Add to routine");
    await el(".assign").waitFor();
    await btn("Close");
    await btn("Compare");
    await el(".comparison").waitFor();
    await btn("Close comparison");

    await p.reload();
    await click(".idAction");
    await click(".overview summary");
    assert.match(
      await el(".overview details").innerText(),
      /Gentle Skin Cleanser/,
    );
    await click(".reviewDetail .back");
    await el(".optionsGroup").waitFor();
    await click('.optionCard a[href="#product/4"]');
    await el(".customerReviews").waitFor();
    await snap(".detail", "product");
    assert(
      await p.evaluate(() => {
        const box = document
          .querySelector(".purchaseBar")
          .getBoundingClientRect();
        return (
          box.bottom <= innerHeight + 1 &&
          (innerWidth >= 960 ||
            box.bottom <=
              document.querySelector("nav").getBoundingClientRect().top)
        );
      }),
    );

    assert.match(await el(".customerReviews").innerText(), /17,705 reviews/);
    await btn("Add to routine");
    await p.locator("dialog .stat input").last().uncheck();
    await click("dialog .consent input");
    await btn("Save routine");
    await click('nav a[href="#routine"]');
    await el(".routineItem").waitFor();
    assert.equal(await p.locator(".routineItem").count(), 3);
    assert.match(
      await el(".routineItem").innerText(),
      /Refreshing Facial Wash/,
    );
    await btn("PM");
    assert.match(await el(".routineItem").innerText(), /Gentle Skin Cleanser/);
    await click('nav a[href="#home"]');
    await el(".hero").waitFor();
    assert.match(
      await el(".grid .product").innerText(),
      /Refreshing Facial Wash/,
    );
    await click('nav a[href="#skin"]');
    await btn("Preferences");
    await p.locator("input[type=number]").last().fill("500");
    await btn("Done");
    assert(
      await p
        .locator(".cost span")
        .evaluateAll(
          (elements) =>
            elements.length > 0 &&
            elements.every(
              (el) =>
                /^From ₹/.test(el.textContent) &&
                Number(el.textContent.replace(/[^0-9.]/g, "")) <= 500,
            ),
        ),
    );
    await btn("Preferences");
    await click("dialog input[role=switch]");
    await btn("Done");
    assert.equal(await p.locator(".optionCard").count(), 1);
    assert.match(
      await p.locator(".optionCard").innerText(),
      /Refreshing Facial Wash/,
    );
    await btn("Preferences");
    await btn("Reset preferences");
    await btn("Done");
    await click('a[href="#product/6"]');
    await el(".detail").waitFor();
    assert.equal(await p.locator(".customerReviews").count(), 0);
    assert.deepEqual(errors, []);
    console.log("passed options", width);
    await p.close();
  }
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
