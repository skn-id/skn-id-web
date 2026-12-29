const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [390, 1440, 320, 768, 1024, 430]) {
      const p = await b.newPage({
        viewport: { width, height: width > 800 ? 960 : 844 },
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(3500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(previewOrigin + "/#create");
      await p.locator(".demo").click();
      await p.locator('nav a[href="#skin"]').click();
      async function snap(part) {
        await p.waitForTimeout(150);
        await p.screenshot({ path: capture("id-") + width + "-" + part + ".png" });
        assert(
          await p.evaluate(
            () =>
              document.querySelector("main").scrollWidth <=
              document.querySelector("main").clientWidth + 1,
          ),
          part + width,
        );
      }
      for (const theme of ["dark", "light"]) {
        await p.locator(".metalID").waitFor();
        if ((await p.locator("html").getAttribute("data-theme")) !== theme)
          await p.locator(".tools button").first().click();
        await snap(theme);
        assert.equal(
          await p.locator(".opinions,.overview,.reviewMessage").count(),
          0,
        );
        await p.locator(".identityPerson img").click();
        await p.locator(".doctorDetail").waitFor();
        await p.locator(".back").click();
        await p.locator(".identityPerson strong").click();
        await p.locator(".doctorDetail").waitFor();
        await p.locator(".back").click();
        await p.locator(".idAction").click();
        await p.locator(".reviewMessage").waitFor();
        await snap(theme + "-review");
        assert.equal(await p.locator(".optionsGroup").count(), 0);
        assert.equal(
          await p.getByText("Ask for clarification · Free").count(),
          0,
        );
        await p.locator(".reviewDetail .back").click();
      }
      assert.deepEqual(errors, []);
      console.log("Identity", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
