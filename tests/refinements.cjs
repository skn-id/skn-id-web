const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [320, 390, 430, 768, 1024, 1440]) {
      const p = await b.newPage({
        viewport: { width, height: 850 },
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(4500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const btn = (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
      const nav = (path) => p.locator('nav a[href="#' + path + '"]').click();
      const shot = async (selector, tag) => {
        const el = p.locator(selector).first();
        await el.waitFor();
        await p.waitForTimeout(100);
        // The decorative fingerprint intentionally bleeds outside the card.
        assert(
          await el.evaluate((e) =>
            e.matches(".metalID")
              ? [...e.querySelectorAll("a,.pending,.idIntro")].every(
                  (n) =>
                    n.scrollWidth <= n.clientWidth + 1 &&
                    n.getBoundingClientRect().right <=
                      e.getBoundingClientRect().right,
                )
              : e.scrollWidth <= e.clientWidth + 1,
          ),
          selector + width,
        );
        if ([320, 390, 768, 1440].includes(width))
          await el.screenshot({ path: capture("adjust-") + width + tag + ".png" });
      };
      await p.goto(previewOrigin + "/#create");
      await p.locator(".demo").click();
      for (const theme of ["dark", "light"]) {
        if ((await p.locator("html").getAttribute("data-theme")) !== theme)
          await p.locator(".tools button").first().click();
        await nav("skin");
        await p.getByText("View profile", { exact: true }).click();
        await p.locator(".doctorDetail").waitFor();
        await p.locator(".avatar").click();
        await shot(".account .identity", theme + "profile");
        assert(
          await p
            .locator(".account .identity")
            .evaluate((e) => e.clientWidth === e.parentElement.clientWidth),
        );
        await nav("routine");
        await btn("AM");
        for (const [name, scope, period] of [
          [
            "Gentle Skin Cleanser",
            "both your morning and evening routines",
            "AM",
          ],
          ["Relief Sun SPF 50+", "your morning routine", "AM"],
          ["Niacinamide 5%", "your evening routine", "PM"],
        ]) {
          await btn(period);
          await btn("Edit " + name);
          await p.locator(".removeStep").scrollIntoViewIfNeeded();
          if (scope.startsWith("both")) await shot("dialog", theme + "edit");
          assert(
            await p
              .locator(".routineFooter>.primary")
              .evaluate(
                (e) =>
                  e.textContent === "Save changes" &&
                  Math.abs(e.offsetWidth - e.parentElement.clientWidth) < 2,
              ),
          );
          await btn("Remove from routine");
          assert(
            (await p.locator(".confirmation").innerText()).includes(scope),
          );
          if (scope.startsWith("both")) await shot("dialog", theme + "confirm");
          await btn("Cancel");
          await btn("Close");
        }
      }
      await p.locator(".avatar").click();
      await btn("Edit profile");
      await p.fill("input[name=name]", "AlexandriaAlexandriaAlexandria");
      await btn("Save changes");
      await shot(".account .identity", "long");
      await btn("Edit skin information");
      await p.locator(".consent input").check();
      await btn("Get my SKN ID");
      await p.locator(".pending").waitFor();
      for (const theme of ["light", "dark"]) {
        if ((await p.locator("html").getAttribute("data-theme")) !== theme)
          await p.locator(".tools button").first().click();
        assert.equal(
          await p.locator(".metalID img,.metalID .complete").count(),
          0,
        );
        assert.match(await p.locator(".pending").innerText(), /24 hours/);
        await shot(".metalID", theme + "pending");
        await p
          .getByText("View preliminary recommendations", { exact: true })
          .click();
        await p.locator(".reviewMessage").waitFor();
        await p.locator(".reviewDetail .back").click();
      }
      await p.locator(".avatar").click();
      await btn("Sign out");
      await p.goto(previewOrigin + "/#welcome");
      const { offer } = await import("../domain/opinions.ts");
      await p.locator("#faq summary").first().click();
      const freeReview = await p.locator("#faq details").first().innerText();
      assert.match(freeReview, /free dermatologist review/i);
      assert.match(freeReview, /not accepting requests/i);
      assert(!freeReview.includes("₹" + offer.priceINR));
      const reportSection = await p.locator(".publicSplit").first().innerText();
      assert.match(reportSection, /free dermatologist review/i);
      assert(!reportSection.includes("₹" + offer.priceINR));
      await p.goto(previewOrigin + "/review-process/");
      assert((await p.locator("main").innerText()).includes("₹" + offer.priceINR));
      await p.goto(previewOrigin + "/#welcome");
      await p.locator(".publicBar .link").click();
      await p.locator(".swap a").click();
      await p.fill("[name=name]", "Alexandria Longfamilyname");
      const address = "a".repeat(52) + "@example.com";
      await p.fill("[name=email]", address);
      await btn("Create account");
      await p.locator(".entry a").click();
      await p.locator(".avatar").click();
      await shot(".account .identity", "email");
      assert.equal(
        await p.locator(".account .identity p").innerText(),
        address,
      );
      assert.deepEqual(errors, []);
      console.log("Corrections passed", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
