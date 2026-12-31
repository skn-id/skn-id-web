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
      const skinLink = p.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "skn id", exact: true });
      await skinLink.waitFor();
      assert.deepEqual(await p.getByRole("navigation", { name: "Main" }).getByRole("link").allTextContents(), ["home", "skn id", "routine"]);
      const brand = skinLink.locator(".navBrand");
      assert.equal(await skinLink.getAttribute("href"), "#skin");
      assert.equal(await brand.getAttribute("aria-hidden"), "true");
      await skinLink.click();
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
        if (width < 960) {
          const scroll = await p.evaluate(() => {
            const main = document.querySelector("main");
            return [
              getComputedStyle(document.documentElement).overflowY,
              getComputedStyle(document.body).overflowY,
              getComputedStyle(main).overflowY,
              main.scrollHeight > main.clientHeight,
            ];
          });
          assert.deepEqual(scroll, ["hidden", "hidden", "auto", true]);
        }
        assert.equal(await p.locator(".metalID h1").textContent(), "Ananya’s SKN ID");
        if ((await p.locator("html").getAttribute("data-theme")) !== theme)
          await p.locator(".tools button").first().click();
        await p.locator('html[data-theme="' + theme + '"]').waitFor();
        // The exact standalone brand silhouette inherits the active/inactive
        // navigation colours, preserving the neighbouring icons and link states.
        assert.equal(await skinLink.getAttribute("aria-current"), "page");
        const activeBrand = await brand.evaluate((el) => {
          const style = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          const neighbour = el.closest("nav").querySelector('a[href="#home"] svg').getBoundingClientRect();
          return {
            mask: style.maskImage,
            size: style.maskSize,
            colour: style.backgroundColor,
            linkColour: getComputedStyle(el.parentElement).color,
            width: rect.width,
            height: rect.height,
            neighbourWidth: neighbour.width,
            neighbourHeight: neighbour.height,
          };
        });
        assert.match(activeBrand.mask, /^url\(/);
        assert.equal(activeBrand.colour, activeBrand.linkColour);
        assert.equal(activeBrand.width, activeBrand.neighbourWidth);
        assert.equal(activeBrand.height, activeBrand.neighbourHeight);
        await p.locator('nav a[href="#home"]').click();
        await p.locator('nav a[href="#home"][aria-current="page"]').waitFor();
        assert.equal(await p.locator(".hero h2").textContent(), "Ananya’s SKN ID");
        assert.equal(await skinLink.getAttribute("aria-current"), null);
        const inactiveBrand = await brand.evaluate((el) => ({
          colour: getComputedStyle(el).backgroundColor,
          linkColour: getComputedStyle(el.parentElement).color,
          size: getComputedStyle(el).maskSize,
        }));
        assert.equal(inactiveBrand.colour, inactiveBrand.linkColour);
        assert.notEqual(inactiveBrand.colour, activeBrand.colour);
        assert.notEqual(inactiveBrand.size, activeBrand.size);
        await p.locator('nav a[href="#routine"]').click();
        await p.locator('nav a[href="#routine"][aria-current="page"]').waitFor();
        assert.equal(await p.locator('nav a[href="#routine"]').getAttribute("aria-current"), "page");
        await skinLink.click();
        await p.locator('nav a[href="#skin"][aria-current="page"]').waitFor();
        assert.equal(await skinLink.getAttribute("aria-current"), "page");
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
