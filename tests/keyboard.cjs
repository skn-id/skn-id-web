const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { origin } = require("./local.cjs");

async function check(browser, width, theme) {
  const p = await browser.newPage({
    viewport: { width, height: 820 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  await p.addInitScript((t) => localStorage.setItem("skn-theme", t), theme);
  await p.goto(origin + "/#create");
  await p.locator(".demo").click();
  await p.locator(".greeting").waitFor();
  await p
    .locator(".greeting h1")
    .evaluate((el) => (el.innerText = "Good morning, " + "A".repeat(64)));
  const fits = () =>
    p.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.querySelector("main").scrollWidth <=
          document.querySelector("main").clientWidth + 1,
    );
  assert.ok(await fits(), "Long greeting " + width);
  await p.locator('nav a[href="#skin"]').click();
  const rail = p.locator(".optionRail").first();
  await rail.waitFor();
  assert.ok(await fits());
  assert.ok(
    await p.evaluate(() => {
      const nav = document.querySelector("nav").getBoundingClientRect();
      const main = document.querySelector("main").getBoundingClientRect();
      return (
        nav.bottom <= innerHeight &&
        nav.left >= 0 &&
        nav.right <= innerWidth &&
        (innerWidth >= 960 || nav.top >= main.bottom)
      );
    }),
  );
  const key = (k) => p.keyboard.press(k);
  const focused = async (item) =>
    assert.ok(
      await item.evaluate((el) => el === document.activeElement),
      "Lost focus " + item,
    );
  async function visible() {
    await p.waitForFunction(
      () => {
        const focus = document.activeElement;
        const group = focus.closest(".optionRail,.quickPrefs");
        if (!group) return false;
        const box = (
            focus.closest(".optionCard") || focus
          ).getBoundingClientRect(),
          bounds = group.getBoundingClientRect();
        return box.left >= bounds.left - 1 && box.right <= bounds.right + 1;
      },
      null,
      { timeout: 1800 },
    );
  }
  await p.locator(".quickPrefs button").first().focus();
  for (let i = 1; i < 5; i++) {
    await key("Tab");
    await visible();
  }
  for (const group of await p.locator(".optionRail").all()) {
    await group.focus();
    const items = group.locator("a,button");
    for (const item of await items.all()) {
      await key("Tab");
      await focused(item);
      await visible();
    }
    await key("Shift+Tab");
    await visible();
  }
  const images = rail.locator(".pack a"),
    saves = rail.locator(".save");
  await images.first().focus();
  await key("End");
  await focused(images.last());
  await visible();
  await key("Home");
  await focused(images.first());
  await visible();
  await saves.first().focus();
  await key("ArrowRight");
  await focused(saves.nth(1));
  await visible();
  await key("ArrowLeft");
  await focused(saves.first());
  await visible();
  const quick = rail.locator(".quick").first();
  await quick.focus();
  await key("Enter");
  const sheet = p.getByRole("dialog");
  await sheet.waitFor();
  assert.ok(await sheet.evaluate((el) => el.contains(document.activeElement)));
  await key("Escape");
  await sheet.waitFor({ state: "hidden" });
  await focused(quick);
  assert.deepEqual(errors, []);
  await p.close();
  console.log("Passed", width, theme);
}
async function reviewerRecovery(browser) {
  const p = await browser.newPage();
  p.setDefaultTimeout(4500);
  const chunk = /\/Reviewer-[^/]+\.js$/;
  await p.route(chunk, (r) => r.abort());
  await p.goto(origin + "/reviewer");
  const retry = p.getByRole("button", { name: "Try again" });
  await retry.waitFor();
  await p.unroute(chunk);
  await retry.click();
  await p.locator(".reviewLogin").waitFor();
  for (const name of ["Open workspace", "Explore example cases"]) {
    await p.getByRole("button", { name }).click();
  }
  await p.locator(".caseRow").first().click();
  await p.locator(".caseFile h1:focus").waitFor();
  await p.close();
  console.log("Reviewer download recovery and case focus passed");
}
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    await reviewerRecovery(b);
    for (const width of [320, 375, 390, 768, 1024, 1440])
      for (const theme of ["light", "dark"]) await check(b, width, theme);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
