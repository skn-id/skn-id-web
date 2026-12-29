const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [390, 1440, 320, 768]) {
      const ctx = await browser.newContext({
          viewport: { width, height: 850 },
          reducedMotion: "reduce",
        }),
        p = await ctx.newPage(),
        r = await ctx.newPage(),
        base = previewOrigin,
        errors = [];
      for (const page of [p, r]) {
        page.setDefaultTimeout(4000);
        page.on("pageerror", (e) => errors.push(e.message));
      }
      const click = (page, name) =>
        page.getByRole("button", { name, exact: true }).first().click();
      const btn = (name) => click(p, name),
        rev = (name) => click(r, name);
      async function snap(label) {
        await p.waitForTimeout(150);
        await p.screenshot({ path: capture("op") + width + label + ".png" });
        assert(
          await p.evaluate(
            () =>
              document.body.scrollWidth <= innerWidth &&
              [...document.querySelectorAll("dialog[open]")].every(
                (d) => d.scrollWidth <= d.clientWidth + 1,
              ),
          ),
          label,
        );
      }
      await p.goto(base + "/#create");
      if ([320, 1440].includes(width)) await p.locator(".tools .icon").click();
      await p.locator(".demo").click();
      await p.locator('nav a[href="#skin"]').click();
      const fixed = () =>
        p.evaluate(() => [
          localStorage["skn-review"],
          localStorage["skn-tracker"],
          localStorage["skn-choices"],
        ]);
      await p.locator(".idAction").click();
      const { offer } = await import("../domain/opinions.ts");
      await p
        .getByText("₹" + offer.priceINR + " · Simulated payment")
        .waitFor();
      const before = await fixed();
      await snap("start");
      if (width === 390) {
        await btn("Opinion history (1)");
        await btn("Report an issue");
        await p.fill("[name=message]", "Initial error");
        await btn("Send message");
        await r.goto(base + "/reviewer");
        await rev("Open workspace");
        await r.locator(".caseRow").first().click();
        await r
          .getByLabel("Correction or clarification")
          .fill("Initial correction");
        await rev("Send free reply");
        await btn("Opinion history (1)");
        await p.getByText("Initial correction").waitFor();
        await btn("Close");
      }
      await btn("Request a second opinion");
      await snap("second");
      assert.match(await p.locator(".opQuote").innerText(), /No real payment/);
      assert(
        (await p.locator(".opQuote").innerText()).includes(offer.estimate),
      );
      await btn("Simulate ₹" + offer.priceINR + " payment and request");
      assert(await p.locator("dialog[open]").count());
      await p.fill("[name=reason]", "I want a shorter routine");
      await p.fill("[name=questions]", "How often?");
      await p.check("[name=consent]");
      await btn("Simulate ₹" + offer.priceINR + " payment and request");
      await p.getByText("Second opinion · Assigned").waitFor();
      await p.reload();
      await p.getByText("Second opinion · Assigned").waitFor();
      assert.equal(await p.getByText("Request a second opinion").count(), 0);
      await r.goto(base + "/reviewer");
      await rev("Open workspace");
      async function open(name) {
        await r.locator(".identity").selectOption({ label: name });
        await r.locator(".caseRow").first().click();
      }
      await open("Dr Ananya Rao");
      await r.getByText("Questions · How often?").waitFor();
      assert(
        (await r.locator(".caseFile").innerText()).includes(
          "Simulated payment · ₹" + offer.priceINR,
        ),
      );
      await r.getByLabel("Question for the user").fill("Any other concerns?");
      await rev("Request information");
      await btn("Send information");
      await p.fill("[name=message]", "None");
      await btn("Send message");
      await open("Dr Ananya Rao");
      await r.getByText("Any other concerns? · None").waitFor();
      async function complete(note) {
        await r.getByLabel("Personalised note").fill(note);
        await rev("Submit completed review");
        await r.getByText("Review submitted.", { exact: false }).waitFor();
      }
      await complete("Second independent assessment");
      await btn("Opinion history (2)");
      await p
        .getByText("Second independent assessment", { exact: true })
        .first()
        .waitFor();
      await snap("history");
      await p.getByText("Guidance differs.", { exact: true }).waitFor();
      await btn("Report an issue");
      await p.fill("[name=message]", "Please clarify");
      await btn("Send message");
      await open("Dr Ananya Rao");
      await r.getByLabel("Correction or clarification").fill("Free correction");
      await rev("Send free reply");
      await p
        .getByText("Your clarification is ready", { exact: false })
        .count();
      await btn("Opinion history (2)");
      await p.getByText("Free correction").waitFor();
      await btn("Close");
      await btn("Request another opinion");
      await snap("paid");
      await p.check("[name=consent]");
      await p
        .getByRole("button", { name: /Simulate ₹[0-9]+ payment and request/ })
        .click();
      await open("Dr Kabir Shah");
      await complete("Third assessment");
      await btn("Opinion history (3)");
      await p.getByText("Third assessment", { exact: true }).first().waitFor();
      assert.deepEqual(await fixed(), before);
      assert(
        await p.evaluate(() =>
          JSON.parse(localStorage["skn-alerts"]).some(
            (x) => x.title === "Opinion 3 is ready",
          ),
        ),
      );
      await btn("Close");
      await p.goto(base + "/#history");
      await p.locator(".account details summary").first().click();
      await btn("Opinion history (3)");
      await p.getByText("Third assessment", { exact: true }).first().waitFor();
      assert.deepEqual(errors, []);
      console.log("Opinions passed", width);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
})();
