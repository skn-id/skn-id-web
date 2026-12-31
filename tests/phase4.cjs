const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const base = previewOrigin,
    browser = await chromium.launch({ channel: "chrome" });
  async function run(width, light) {
    const ctx = await browser.newContext({
      reducedMotion: "reduce",
      viewport: { width, height: width > 800 ? 980 : 844 },
    });
    const p = await ctx.newPage(),
      r = await ctx.newPage(),
      errors = [];
    for (const page of [p, r]) {
      page.setDefaultTimeout(4500);
      page.on("pageerror", (e) => errors.push(e.message));
    }
    const click = (page, n) =>
      page.getByRole("button", { name: n, exact: true }).first().click();
    const btn = (n) => click(p, n),
      review = (n) => click(r, n);
    async function snap(page, tag) {
      await page.waitForTimeout(230);
      assert(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.querySelector("main").scrollWidth <= innerWidth + 1,
        ),
        tag + " overflow " + width,
      );
      await page.screenshot({
        path: capture("skn4-") + width + "-" + tag + ".jpg",
        quality: 91,
      });
    }
    await p.goto(base);
    if (light) await p.locator(".publicBar .icon").click();
    await snap(p, "landing");
    await p.locator("#faq summary").first().click();
    await snap(p, "faq");
    await p.locator(".publicBar .link[href='#signin']").click();
    await p.locator(".swap a").click();
    await p.fill("[name=name]", "Nia");
    await p.fill("[name=email]", "nia@example.com");
    await btn("Create account");
    await btn("Start questionnaire");
    for (const text of [
      "25–34",
      "Oily",
      "Acne",
      "No reaction",
      "Monk 8",
      "Fragrance",
      "None",
      "Basic routine",
      "High",
      "Flexible",
    ]) {
      await p.getByLabel(text, { exact: true }).first().check();
      await btn("Continue");
    }
    await p.fill("textarea", "Please check this fictional evening routine.");
    await btn("Continue");
    await p.click(".consent input");
    await p
      .locator("input[type=file]")
      .first()
      .setInputFiles("public/skin.webp");
    await btn("Continue");
    await p.click(".consent input");
    await btn("Get my SKN ID");
    await p.waitForSelector(".pending");
    await p.click(".idAction");
    await btn("Add AM routine");
    await btn("Add to AM routine");
    await r.goto(base + "/reviewer");
    await review("Open workspace");
    await review("Explore example cases");
    await snap(r, "queue");
    await r.locator(".caseRow").filter({ hasText: "Nia" }).click();
    await r.waitForSelector(".casePhotos img");
    assert(
      await r
        .locator(".casePhotos img")
        .evaluate((img) => img.naturalWidth > 0),
    );
    assert.match(
      await r.locator(".caseFile").innerText(),
      /fictional evening routine/,
    );
    await snap(r, "case");
    if (width === 390) {
      await r
        .getByLabel("Question for the user")
        .fill("How often do you cleanse?");
      await review("Request information");
      await p.waitForSelector("text=How often do you cleanse?");
      await btn("Update answers");
      await p.waitForSelector(".summary");
      await p.locator(".summary button").nth(7).click();
      await p.fill("textarea", "Example cleanser every morning");
      await btn("Save changes");
      await p.click(".consent input");
      await btn("Get my SKN ID");
      await p.waitForSelector(".pending");
      await p.click(".idAction");
      await r.locator(".caseRow").filter({ hasText: "Nia" }).click();
      assert.match(
        await r.locator(".caseFile").innerText(),
        /Example cleanser every morning/,
      );
    }
    const step = (name) =>
      r.locator(".decisionStep").filter({ hasText: "Schedule for " + name });
    await step("Cleanser").locator("select").first().selectOption("8");
    await step("Serum").locator("select").last().selectOption("Alternate PM");
    await step("Serum")
      .locator("textarea")
      .fill("Sample instructions for Nia.");
    await step("Serum").locator("input").fill("Fictional precaution for Nia.");
    await step("Moisturiser").locator("select").first().selectOption("-1");
    await r
      .getByLabel("Personalised note")
      .fill("Nia, I moved the serum and simplified your example routine.");
    await r
      .getByLabel("Routine precautions")
      .fill("Check the product labels in this demo.");
    await review("Submit completed review");
    await r.waitForSelector("text=Review submitted.", { state: "visible" });
    await p.waitForSelector(".reviewMessage .identityPerson");
    assert.match(await p.locator(".reviewMessage").innerText(), /Nia, I moved/);
    assert(await p.locator(".reviewMessage details").evaluate((x) => x.open));
    assert.match(await p.locator(".reviewMessage").innerText(), /Replaced/);
    assert.match(await p.locator(".plan").innerText(), /Fictional precaution/);
    await p.click(".reviewDetail .back");
    await p.waitForSelector(".optionsGroup");
    assert.equal(await p.locator(".optionsGroup").count(), 3);
    await p.click(".idAction");
    await p.reload();
    await p.waitForSelector(".reviewMessage .identityPerson");
    await p.click("header button[aria-label=Notifications]");
    await p.waitForSelector("text=Your reviewed SKN ID is ready");
    await btn("Close");
    await p.click('nav a[href="#routine"]');
    await p.waitForSelector(".routineItem");
    assert.equal(await p.locator(".routineItem").count(), 4);
    await p.click('nav a[href="#skin"]');
    await p.locator('.optionCard a[href="#product/1"]').first().click();
    await p.waitForSelector(".detail");
    assert.match(
      await p.locator(".detail").innerText(),
      /Sample instructions for Nia/,
    );
    await p.click(".save");
    await p.click(".back");
    await p.click(".idAction");
    await btn("Add PM routine");
    await p.locator("dialog .consent input").first().check();
    await btn("Add to PM routine");
    await p.click('nav a[href="#routine"]');
    await p.waitForSelector(".routineItem");
    assert.match(
      await p.locator(".trackingColumns").innerText(),
      /Every other evening/,
    );
    await p.locator(".tick").first().click();
    if (width === 390) {
      await p.click(".avatar");
      await btn("Edit skin information");
      await p.locator(".summary button").first().click();
      await p.getByLabel("Under 18", { exact: true }).check();
      await btn("Save changes");
      await p.click(".consent input");
      await btn("Get my SKN ID");
      await p.waitForSelector(".pending");
      assert.match(await p.locator(".plan").innerText(), /Guardian consent/);
      assert.equal(await p.locator(".optionCard").count(), 0);
      assert.equal(await p.locator(".plan .primary").count(), 0);
    }
    assert.deepEqual(errors, []);
    console.log("Phase 4 passed", width);
    await ctx.close();
  }
  await Promise.all([run(390, false), run(1440, true)]);
  await Promise.all([run(320, true), run(1024, false)]);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
