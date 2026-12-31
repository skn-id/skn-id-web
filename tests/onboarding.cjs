const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  async function run(width) {
    const light = [320, 430, 1024].includes(width);
    const viewport = { width, height: width < 700 ? 844 : 950 };
    let ctx = await b.newContext({ viewport, reducedMotion: "reduce" }),
      p = await ctx.newPage();
    const errors = [];
    function setup() {
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(4000);
    }
    setup();
    const item = (s) => p.locator(s).first(),
      click = (s) => item(s).click(),
      wait = (s) => p.waitForSelector(s),
      btn = (name) =>
        p.getByRole("button", { name, exact: true }).first().click(),
      pick = (name) => p.getByLabel(name, { exact: true }).first().check(),
      next = () => btn("Continue");
    async function snap(tag) {
      await p.waitForTimeout(110);
      assert(
        await p.evaluate(
          () =>
            document.body.scrollWidth <= innerWidth &&
            document.querySelector("main").scrollWidth <= innerWidth + 1,
        ),
        tag + " overflow " + width,
      );
      if (process.env.PREVIEW)
        await p.screenshot({
          path: capture("plan-") + width + "-" + tag + ".jpg",
          quality: 90,
        });
    }
    async function question(n) {
      assert.match(
        await item(".qbar").innerText(),
        new RegExp("Question " + n + " of 10"),
      );
      assert.equal(await p.locator("nav").count(), 0);
    }
    await p.goto(previewOrigin);
    await click(".publicBar .link");
    await click(".swap a");
    if (light) await click(".tools button");
    await p.fill("[name=name]", "Mira");
    await p.fill("[name=email]", "test@invalid.test");
    await btn("Create account");
    await wait("[role=alert]");
    await p.fill("[name=email]", "mira@example.com");
    await btn("Create account");
    await btn("Start questionnaire");
    await question(1);
    await next();
    await wait("[role=alert]");
    await pick("25–34");
    await next();
    await question(2);
    await pick("Other");
    await next();
    await wait("[role=alert]");
    await p.fill("textarea", "Tight after a shower");
    await next();
    await question(3);
    await btn("Back");
    assert.equal(await item("textarea").inputValue(), "Tight after a shower");
    await pick("Dry or tight");
    await next();
    await pick("Acne");
    await pick("None");
    assert.equal(await p.locator(".chosen").count(), 1);
    await pick("Dryness");
    await pick("Other");
    await item("textarea").fill("Dullness");
    await p.locator("textarea").last().fill("Dry cheeks");
    await snap("concerns");
    await next();
    await question(4);
    await pick("Occasional irritation");
    await p.fill("textarea", "Sample reaction");
    await next();
    await question(5);
    await pick("Monk 7");
    await snap("tone");
    assert.equal(await p.locator(".swatch").count(), 10);
    const colors = () =>
      p
        .locator(".swatch")
        .evaluateAll((nodes) =>
          nodes.map((n) => getComputedStyle(n).backgroundColor),
        );
    const before = await colors();
    await click(".tools .icon");
    assert.deepEqual(await colors(), before);
    await click(".tools .icon");
    await next();
    await question(6);
    await pick("Fragrance");
    await pick("Unsure");
    assert.equal(await p.locator(".chosen").count(), 1);
    await pick("Fragrance");
    await pick("Other");
    assert.equal(await item(".question progress").getAttribute("value"), "50");
    await item("textarea").fill("Aloe");
    await p.locator("fieldset input").last().check();
    await snap("allergies");
    await btn("Save & Exit");
    await btn("Keep going");
    await btn("Save & Exit");
    await click("dialog .primary");
    await wait(".draft");
    await p.reload();
    await wait(".draft");
    const storageState = await ctx.storageState();
    await ctx.close();
    ctx = await b.newContext({
      viewport,
      storageState,
      reducedMotion: "reduce",
    });
    p = await ctx.newPage();
    setup();
    await p.goto(previewOrigin);
    await click(".avatar");
    await btn("Sign out");
    await p.fill("[name=email]", "mira@example.com");
    await btn("Sign in");
    await wait(".completion");
    assert.equal(
      await item(".completion progress").getAttribute("value"),
      "60",
    );
    await click('nav a[href="#skin"]');
    await wait("text=My SKN ID");
    assert.equal(await item(".hero h2").textContent(), "Mira’s SKN ID");
    assert.equal(
      await item(".completion progress").getAttribute("value"),
      "60",
    );
    assert(
      await item(".completion progress").evaluate((el) => el.clientHeight >= 4),
    );
    await p.screenshot({ path: capture("draft-") + width + ".png" });
    await btn("Continue questionnaire");
    await question(6);
    assert.equal(await item("textarea").inputValue(), "Aloe");
    assert(await p.locator("fieldset input").last().isChecked());
    await next();
    await question(7);
    await pick("Skin conditions");
    await pick("Prescription treatments");
    assert.equal(await p.locator("textarea").count(), 2);
    await pick("Prefer not to say");
    assert.equal(await p.locator("textarea").count(), 0);
    await pick("Hormonal changes");
    await p.fill("textarea", "Example context");
    await next();
    await question(8);
    await pick("Basic routine");
    await p.fill("textarea", "Retinol and exfoliating scrub");
    await next();
    await question(9);
    await pick("High");
    await next();
    await question(10);
    await pick("Under ₹1,500");
    await next();
    assert.doesNotMatch(await item(".qbar").innerText(), /Question 11/);
    if (width === 320) await btn("Skip");
    else {
      await p.fill("textarea", "Review these fictional notes");
      await next();
    }
    await wait("text=Give us a closer look");
    assert.equal(await item(".question progress").getAttribute("value"), "100");
    if (width === 320) await btn("Skip for now");
    else {
      assert(await item("[type=file]").isDisabled());
      await click(".consent input");
      await item("input[type=file]").setInputFiles("public/skin.webp");
      await wait(".previewPhoto");
      await item(".photoEdit input").setInputFiles("public/0.webp");
      await wait(".previewPhoto");
      await btn("Remove");
      assert.equal(await p.locator(".previewPhoto").count(), 0);
      await item("input[type=file]").setInputFiles([
        "public/skin.webp",
        "public/1.webp",
      ]);
      await snap("photos");
      await next();
      assert.equal(await p.locator(".summary img").count(), 2);
    }
    await wait(".summary");
    await snap("summary");
    assert.equal(await p.locator(".summary button").count(), 12);
    assert.match(await item(".summary").innerText(), /Dullness/);
    assert.match(await item(".summary").innerText(), /Example context/);
    await btn("Get my SKN ID");
    await wait("[role=alert]");
    await btn("Edit Sun exposure");
    await pick("Moderate");
    await btn("Save changes");
    await wait(".summary");
    await click(".consent input");
    await btn("Get my SKN ID");
    await wait(".pending");
    await snap("pending");
    await btn("Preferences");
    assert.equal(
      await p.locator("input[type=number]").last().inputValue(),
      "1499",
    );
    assert.equal(
      await item("dialog input:not([type])").inputValue(),
      "Fragrance",
    );
    await btn("Reset preferences");
    await btn("Done");
    await wait(".optionCard");
    assert(!(await item(".plan").innerText()).includes("Moisture Surge"));
    async function planSnap(tag) {
      if (process.env.PREVIEW) {
        await p.waitForTimeout(2350);
        await item(".overview").evaluate((el) =>
          el.scrollIntoView({ block: "start" }),
        );
        await p.waitForTimeout(300);
      }
      await snap(tag);
    }
    await p.click(".idAction");
    await planSnap("morning");
    await btn("Add AM routine");
    await wait("dialog");
    await btn("Add to AM routine");
    await btn("Add PM routine");
    await btn("Add to PM routine");
    await btn("Preview review options");
    await btn("Complete review");
    await wait(".reviewMessage .identityPerson");
    await snap("reviewed");
    await planSnap("evening");
    assert.match(await item(".plan").innerText(), /Every other evening/);
    await btn("Add PM routine");
    await click("dialog .consent input");
    await p.locator("dialog .consent input").last().check();
    await btn("Add to PM routine");
    await click(".reviewDetail .back");
    await click(".optionCard .pack a");
    await wait(".detail");
    await snap("detail");
    assert.match(await item(".detail").innerText(), /Why we recommend it/);
    await btn("Where to buy");
    assert.match(await item("dialog a").getAttribute("href"), /^https:/);
    await btn("Close");
    await click('nav a[href="#routine"]');
    await wait(".routineItem");
    await snap("routine");
    assert.match(await item(".warnings").innerText(), /exfoliation/);
    assert.match(
      await item(".trackingColumns").innerText(),
      /Every other evening/,
    );
    await btn("AM");
    assert.doesNotMatch(
      await item(".trackingColumns").innerText(),
      /Hyaluronic Acid 2%/,
    );
    await btn("Add a product");
    await btn("Add my own product");
    await p.fill("[name=name]", "Example gel");
    await p.fill("[name=ingredients]", "Aloe");
    await btn("Save routine");
    await wait("dialog [role=alert]");
    await btn("Close");
    await p.clock.install({ time: new Date() });
    await p.reload();
    await wait(".routineItem");
    await btn("PM");
    assert.match(
      await item(".trackingColumns").innerText(),
      /Every other evening/,
    );
    await p.clock.fastForward(86400000);
    await wait("text=Rest evening · Skip this step");
    assert(
      await p
        .locator(".routineItem")
        .filter({ hasText: "Rest evening" })
        .locator(".tick")
        .isDisabled(),
    );
    assert.deepEqual(errors, []);
    console.log("passed", width);
    await ctx.close();
  }
  for (const pair of [
    [390, 1440],
    [320, 768],
    [430, 1024],
  ])
    await Promise.all(pair.map(run));
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
