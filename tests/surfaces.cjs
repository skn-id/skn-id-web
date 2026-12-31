const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = previewOrigin + "/";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
      for (const theme of ["dark", "light"]) {
        const p = await b.newPage({
          viewport: { width, height: 844 },
          reducedMotion: "reduce",
        });
        p.setDefaultTimeout(5000);
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        const first = (s) => p.locator(s).first();
        const check = async (tag) => {
          if (tag !== "landing") await first(".previewNotice").waitFor();
          await p.waitForTimeout(70);
          assert.equal(await first("html").getAttribute("data-theme"), theme);
          assert.deepEqual(
            await p.evaluate(() =>
              [
                ...document.querySelectorAll(
                  "html,main,dialog[open],.caseFile,.priceRow",
                ),
              ]
                .filter((e) => e.scrollWidth > e.clientWidth + 1)
                .map((e) => [
                  e.tagName,
                  e.className,
                  e.scrollWidth,
                  e.clientWidth,
                ]),
            ),
            [],
            tag + width + theme,
          );
          assert(
            await p.locator(".quick, .help, .swap a, .publicPage footer a").evaluateAll(
              (els) => els.every((el) => {
                const r = el.getBoundingClientRect();
                const minimum = el.matches(".quick, .help") ? 44 : 24;
                return !r.width || (r.width >= minimum && r.height >= minimum);
              }),
            ),
            "Control size " + tag + width + theme,
          );
          if ([320, 1440].includes(width))
            await p.screenshot({
              path: capture("surface-") + tag + width + theme + ".png",
            });
        };
        await p.goto(base);
        if (theme === "light") await first(".publicBar .icon").click();
        await check("landing");
        await first('.publicBar a[href="#signin"]').click();
        await check("signin");
        await first(".swap a").click();
        await check("create");
        await first(".demo").click();
        await first(".greeting").waitFor();
        await check("home");
        for (const tag of [
          "skin",
          "review",
          "doctor",
          "products",
          "product/6",
          "saved",
          "profile",
          "history",
          "routine",
        ]) {
          await p.evaluate((t) => (location.hash = t), tag);
          await p.waitForTimeout(70);
          await check(tag.replace("/", ""));
        }
        await first("button.checkin").click();
        await first("input[type=file]").setInputFiles({
          name: "invalid.png",
          mimeType: "image/png",
          buffer: Buffer.from("invalid"),
        });
        await first("dialog [role=alert]").waitFor();
        await p.evaluate(() => {
          const decode = window.createImageBitmap;
          window.createImageBitmap = async (...args) => {
            await new Promise((r) => setTimeout(r, 700));
            return decode(...args);
          };
        });
        await first("input[type=file]").setInputFiles("public/skin.webp");
        await p.getByText("Preparing photo…").waitFor();
        await first(".previewPhoto").waitFor();
        await p.keyboard.press("Escape");
        await p.route("**/6.webp", (r) => r.abort());
        await p.goto(base + "#product/6");
        await p.reload();
        await first(".detail .photo [role=img]").waitFor();
        await p.goto(base + "#product/7");
        await first(".detail .photo img").waitFor();
        for (const id of [6, 7]) {
          await p.evaluate((x) => (location.hash = "product/" + x), id);
          await first(".detail .save").waitFor();
          await p.waitForTimeout(65);
          if (
            (await first(".detail .save").getAttribute("aria-pressed")) ===
            "false"
          )
            await first(".detail .save").click();
        }
        await p.evaluate(() => (location.hash = "saved"));
        await first(".priceRow").waitFor();
        await first(
          '.product:has(a[href="#product/6"])',
        ).scrollIntoViewIfNeeded();
        await check("mixed");
        assert(
          (await p.locator(".priceRow").allInnerTexts()).some((t) =>
            t.includes("Price unavailable"),
          ),
        );
        const rects = await p
          .locator(".product")
          .evaluateAll((items) =>
            items.map((el) => [
              el.getBoundingClientRect().top,
              el.querySelector(".quick").getBoundingClientRect().top,
            ]),
          );
        for (const [top, y] of rects)
          for (const [t, button] of rects)
            if (t === top)
              assert(Math.abs(y - button) < 1.5, "misaligned actions");
        await p.goto(base + "reviewer");
        await check("gate");
        await first(".reviewLogin button").click();
        await check("emptyQueue");
        await p.getByRole("button", { name: "Explore example cases" }).click();
        await check("queue");
        await first(".caseRow").click();
        await check("case");
        assert.deepEqual(errors, []);
        console.log("Surfaces passed", width, theme);
        await p.close();
      }
    }
  } finally {
    await b.close();
  }
})();
