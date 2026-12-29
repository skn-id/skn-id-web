const { origin: previewOrigin } = require("./local.cjs");
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  async function run(width) {
    const p = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(3300);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const item = (s) => p.locator(s).first(),
      click = (s) => item(s).click(),
      wait = (s) => p.waitForSelector(s),
      btn = (name) =>
        p.getByRole("button", { name, exact: true }).first().click(),
      nav = (r) => click('nav a[href="#' + r + '"]');
    const assigned = () => p.locator(".preview .step").count();
    await p.goto(previewOrigin + "/#create");
    assert.equal(await p.locator("nav").count(), 0);
    if (width > 700) await click(".tools button");
    await click(".demo");
    await wait(".hero");
    assert(
      await p.evaluate(() => {
        const nav = document.querySelector("nav").getBoundingClientRect();
        return (
          nav.bottom <= innerHeight &&
          (innerWidth >= 960 ||
            (nav.bottom <= innerHeight - 10 &&
              nav.top >=
                document.querySelector("main").getBoundingClientRect().bottom))
        );
      }),
    );
    assert.equal(await assigned(), 3);
    await click(".save");
    assert.equal(await item(".save").getAttribute("aria-pressed"), "true");
    await btn("View saved");
    await wait(".source");
    await click(".source");
    assert.equal(await p.locator('dialog a[target="_blank"]').count(), 3);
    for (const href of await p
      .locator("dialog a")
      .evaluateAll((nodes) => nodes.map((n) => n.href))) {
      const link = new URL(href);
      assert.equal(link.protocol, "https:");
      assert(
        ["pharmeasy.in", "www.1mg.com", "www.tirabeauty.com"].includes(
          link.hostname,
        ),
      );
      assert(/gentle-skin-cleanser|cetaphil-cleansing-lotion/.test(href));
    }
    await p.context().setOffline(true);
    await wait("dialog [role=alert]");
    assert.equal(await p.locator("dialog a").count(), 0);
    await p.context().setOffline(false);
    await wait("dialog a");
    await p.keyboard.press("Escape");
    assert(await item(".source").evaluate((e) => e === document.activeElement));
    await click(".product a");
    await wait(".detail");
    assert.equal(await item(".save").getAttribute("aria-pressed"), "true");
    await click(".back");
    await wait(".source");
    await p.reload();
    await wait(".source");
    await click(".save");
    await wait(".emptySaved");
    await btn("Undo");
    await wait(".source");
    await nav("skin");
    await wait(".recommendTools");
    assert.equal(await item(".save").getAttribute("aria-pressed"), "true");
    await click(".recommendTools a");
    await wait(".source");
    await click(".save");
    await wait(".emptySaved");
    await nav("home");
    await wait(".hero");
    assert.equal(await item(".save").getAttribute("aria-pressed"), "false");
    assert.equal(await assigned(), 3);
    await nav("routine");
    await wait(".routineItem");
    await click(".tick");
    await nav("home");
    await wait(".hero");
    assert.equal(await item(".tick").getAttribute("aria-pressed"), "false");
    await click(".tick");
    await nav("routine");
    await wait(".routineItem");
    assert.equal(await item(".tick").getAttribute("aria-pressed"), "true");
    await nav("skin");
    await click(".browse");
    await btn("Preferences");
    await item("input[type=number]").fill("6000");
    await wait("dialog [role=alert]");
    assert(await item("dialog button.primary").isDisabled());
    await btn("Reset preferences");
    await item("dialog input:not([type])").fill(
      "Cetaphil, Minimalist, Beauty of Joseon, Clinique, Simple, The Ordinary",
    );
    await btn("Done");
    await wait("text=No matching picks");
    await nav("routine");
    await wait(".routineItem");
    assert.equal(await p.locator(".routineItem").count(), 3);
    await nav("skin");
    await click(".browse");
    await btn("Reset filters");
    await wait(".product");
    await click(".product .quick");
    await btn("Edit routine");
    await btn("Save changes");
    await click(".product .quick");
    await btn("Edit routine");
    await btn("Save changes");
    await nav("routine");
    await wait(".routineItem");
    assert.equal(await p.locator(".routineItem").count(), 3);
    await btn("Add a product");
    await btn("Add my own product");
    await item("[name=name]").fill("Gentle Skin Cleanser");
    await btn("Save routine");
    await wait("dialog [role=alert]");
    await btn("Close");
    await nav("skin");
    await click(".browse");
    await wait(".product");
    await p.evaluate(() => {
      window.originalWrite = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.endsWith("saved")) throw Error("quota");
        window.originalWrite.call(this, k, v);
      };
    });
    await click(".save");
    await wait(".storageAlert");
    await p.evaluate(() => (Storage.prototype.setItem = window.originalWrite));
    await btn("Retry");
    await p.reload();
    await wait(".save[aria-pressed=true]");
    await p.route("**/0.webp", (route) => route.abort());
    await p.reload();
    await wait('.photo [aria-label^="Image unavailable"]');
    await nav("home");
    await wait(".hero");
    await item(".tools button").focus();
    for (let i = 0; i < 27; i++) {
      await p.keyboard.press("Tab");
      const issue = await p.evaluate(() => {
        const e = document.activeElement,
          r = e.getBoundingClientRect(),
          n = document.querySelector("nav").getBoundingClientRect();
        if (!e.closest("main")) return "";
        if (
          !e.matches(":focus-visible") ||
          getComputedStyle(e).outlineStyle === "none" ||
          (innerWidth < 960 && r.top >= n.top) ||
          r.bottom < 0
        )
          return e.outerHTML.slice(0, 100);
        return "";
      });
      assert(!issue, "focus hidden " + issue);
    }
    assert.deepEqual(errors, []);
    console.log(
      "saved, offline, recovery, controls and keyboard passed",
      width,
    );
    await p.close();
  }
  await Promise.all([320, 390, 768, 1440].map(run));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
