const { origin: previewOrigin } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const option = (text) =>
      p.locator(".groups button").filter({ hasText: text }).first().click();
    const close = () => p.keyboard.press("Escape");
    await p.goto(previewOrigin + "/#create");
    await p.locator(".demo").click();
    await p.locator(".avatar").click();
    for (const text of [
      "Data and privacy",
      "Help and support",
      "Terms and Privacy Policy",
    ]) {
      await option(text);
      await p.locator("dialog[open]").waitFor();
      if (text.startsWith("Help"))
        for (const item of await p.locator("dialog summary").all())
          await item.click();
      await close();
    }
    await option("Appearance");
    await p.getByLabel("Light", { exact: true }).check();
    await close();
    await option("Notification preferences");
    const first = p.getByRole("switch").first();
    await first.uncheck();
    await p.reload();
    await option("Notification preferences");
    assert.equal(await first.isChecked(), false);
    assert.equal(await p.locator("html").getAttribute("data-theme"), "light");
    await close();
    await p.goto(previewOrigin + "/reviewer");
    await p.evaluate(() => {
      window.originalStorage = Object.getOwnPropertyDescriptor(
        window,
        "localStorage",
      );
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw Error("Unavailable");
        },
      });
    });
    await p.locator(".reviewLogin button").click();
    await p.locator("[role=alert]").waitFor();
    await p.evaluate(
      () =>
        Object.defineProperty(window, "localStorage", window.originalStorage) &&
        true,
    );
    await p.getByText("Retry", { exact: true }).click();
    await p.locator("[role=alert]").waitFor({ state: "hidden" });
    assert.deepEqual(errors, []);
    console.log(
      "Profile help, privacy, terms, appearance, notification preference persistence and reviewer queue recovery passed",
    );
  } finally {
    await b.close();
  }
})();
