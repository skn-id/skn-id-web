const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const { mobileIN, indiaHour, indiaDate, indiaDay } = await import(
    "../domain/india.ts"
  );
  const { products, defaults } = await import("../domain/mock.ts");
  const { example } = await import("../domain/reviews.ts");
  const { assess, rankOptions } = await import("../domain/engine.ts");
  const { inr, rankedListings } = await import("../domain/sources.ts");
  assert.equal(indiaDay(Date.parse("2026-12-31T18:29:59Z")), "2026-12-31");
  assert.equal(indiaDate("2026-12-31T18:30:00Z"), "1 January 2027");
  assert.equal(indiaHour(new Date("2026-12-31T18:30:00Z")), 0);
  for (const value of [
    "+91 90000 00000",
    "9000000000",
    "09000000000",
    "91-9000000000",
  ])
    assert.equal(mobileIN(value), "+919000000000");
  for (const value of ["+1 9000000000", "008", "+91 12345 67890", "abcdef"])
    assert.equal(mobileIN(value), null);
  assert.equal(inr(1234567.8), "₹12,34,567.80");
  const hosts = new Set([
    "www.1mg.com",
    "www.nykaa.com",
    "www.tirabeauty.com",
    "pharmeasy.in",
    "beautybarn.in",
    "www.simpleskincare.in",
    "blinkit.com",
    "www.reequil.com",
    "beminimalist.co",
  ]);
  for (const product of products) {
    assert.match(product.size, /^\d+ (ml|g)$/);
    for (const r of rankedListings(product))
      assert(hosts.has(new URL(r.url).hostname));
  }
  const notes = "My skin changes with humidity and air pollution in winter.";
  assert(
    assess({ ...example, answers: { ...example.answers, notes } }).flags.some(
      (x) => x.includes("weather"),
    ),
  );
  for (const tone of ["Monk 1", "Monk 10", "Unsure", "Prefer not to say"]) {
    assert.deepEqual(
      rankOptions(
        { ...example, answers: { ...example.answers, tone } },
        defaults,
      ).ids,
      rankOptions(example, defaults).ids,
    );
  }
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const [width, timezoneId] of [
      [320, "America/Los_Angeles"],
      [390, "Asia/Kolkata"],
      [768, "Asia/Tokyo"],
      [1440, "Europe/London"],
    ]) {
      const p = await b.newPage({
        viewport: { width, height: 900 },
        timezoneId,
        reducedMotion: "reduce",
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(4500);
      await p.clock.setFixedTime(new Date("2026-12-31T18:40:00Z"));
      await p.goto(previewOrigin);
      if ([320, 1440].includes(width))
        await p.locator(".publicBar .icon").click();
      const snap = async (q, t) => {
        const item = p.locator(q).first();
        await item.scrollIntoViewIfNeeded();
        await p.waitForTimeout(140);
        assert(
          await item.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
          q + width,
        );
        await item.screenshot({ path: capture("in-") + t + width + ".png" });
      };
      await snap("#review", "public");
      assert(
        await p.locator("#review img").evaluate((e) => e.naturalWidth > 0),
      );
      await p.locator(".publicBar .link").click();
      await p.locator(".demo").click();
      assert.match(
        await p.locator(".greeting").innerText(),
        /Good morning.*1 January 2027/s,
      );
      await p.locator('nav a[href="#routine"]').click();
      assert.match(await p.locator(".dateRow").innerText(), /1 January 2027/);
      await p.locator('nav a[href="#skin"]').click();
      await p.locator(".identityPerson").click();
      await snap(".account", "doctor");
      assert.match(await p.locator(".account").innerText(), /New Delhi, India/);
      await p.locator(".back").click();
      await p.locator(".idAction").click();
      await p.locator(".guidanceIndia summary").first().click();
      await snap(".guidanceIndia", "sources");
      assert.match(
        await p.locator(".guidanceIndia a").first().innerText(),
        /IADVL/,
      );
      await p.locator(".avatar").click();
      const btn = (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
      await btn("Edit profile");
      await p.fill("[name=mobile]", "+1 9000000000");
      await btn("Save changes");
      await p.locator("dialog [role=alert]").waitFor();
      await p.fill("[name=mobile]", "+91 90000 00000");
      await btn("Save changes");
      await p.reload();
      assert.match(
        await p.locator(".account .identity").innerText(),
        /\+91 90000 00000/,
      );
      await btn("Edit profile");
      await p.fill("[name=mobile]", "");
      await btn("Save changes");
      await p.reload();
      assert.doesNotMatch(
        await p.locator(".account .identity").innerText(),
        /\+91/,
      );
      await p.goto(previewOrigin + "/reviewer");
      await btn("Open workspace");
      await btn("Explore example cases");
      await p.locator(".caseRow").first().click();
      await p.locator(".guidanceIndia summary").click();
      await snap(".guidanceIndia", "portal");
      assert.deepEqual(errors, []);
      console.log("India checks passed", width, timezoneId);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
