const { origin: previewOrigin, capture } = require("./local.cjs");
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = previewOrigin + "/";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [320, 390, 430, 768, 1024, 1440]) {
      const p = await b.newPage({
        viewport: { width, height: 860 },
        reducedMotion: "reduce",
        timezoneId: "Asia/Kolkata",
      });
      p.setDefaultTimeout(4000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const btn = (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
      const el = (s) => p.locator(s).first();
      const snap = async (tag) => {
        await p.waitForTimeout(85);
        assert.deepEqual(
          await p.evaluate(() =>
            [
              ...document.querySelectorAll(
                "main,dialog[open],.routineItem,.product,.priceRow",
              ),
            ]
              .filter((e) => e.scrollWidth > e.clientWidth + 1)
              .map((e) => e.className),
          ),
          [],
          width + tag,
        );
        if ([320, 390, 1440].includes(width))
          await p.screenshot({ path: capture("skn-") + width + tag + ".png" });
      };
      await p.clock.setFixedTime(new Date("2026-12-28T07:00:00Z"));
      await p.goto(base + "#create");
      await el(".demo").click();
      await el('nav a[href="#routine"]').click();
      await el(".checkin").click();
      await btn("Dry");
      await el("dialog textarea").fill("December entry");
      await el("input[type=file]").setInputFiles("public/skin.webp");
      await el(".previewPhoto").waitFor();
      await btn("Save check-in");
      const note = el("#note");
      await note.fill("December note");
      await btn("Save note");
      const list = () => p.locator(".routineItem b").allTextContents();
      const original = await list();
      assert(original.length > 1);
      await p.clock.setFixedTime(new Date("2027-02-02T07:00:00Z"));
      await p.reload();
      await el(".routineItem").waitFor();
      assert.equal(await note.inputValue(), "");
      await note.fill("February");
      await btn("Save note");
      await el(".order button:last-of-type").click();
      assert.notDeepEqual(await list(), original);
      for (const theme of ["dark", "light"]) {
        if ((await el("html").getAttribute("data-theme")) !== theme)
          await el(".tools button").click();
        await snap(theme);
        assert.equal(await p.locator(".week button").count(), 7);
        await btn("View all days");
        assert(await el('[aria-label="Next month"]').isDisabled());
        await btn("Previous month");
        await btn("Previous month");
        assert.match(await el("dialog h2").innerText(), /December 2026/);
        await snap(theme + "month");
        await el('dialog button[aria-label*="28 December"]').click();
        assert.deepEqual(await list(), original);
        assert.match(await el(".pastCheck").innerText(), /December entry/);
        assert(await el(".pastCheck img").isVisible());
        assert.equal(
          await note.inputValue(),
          theme === "dark" ? "December note" : "December edited",
        );
        assert(await el(".routineItem .tick").isDisabled());
        await snap(theme + "past");
        if (theme === "dark") {
          await note.fill("December edited");
          await btn("Save note");
          await p.reload();
          await note.waitFor();
        } else await btn("Today");
        assert.equal(await note.inputValue(), "February");
        await el(".week button").click();
        assert.equal(await el(".pastCheck").innerText(), "No check-in");
        await btn("View all days");
        await btn("Next month");
        await p.locator("dialog").getByText("Today", { exact: true }).click();
        await el('nav a[href="#home"]').click();
        await el(".priceRow").scrollIntoViewIfNeeded();
        await snap(theme + "home");
        await el('nav a[href="#routine"]').click();
        await el(".routineItem").waitFor();
      }
      while ((await list()).length) {
        const names = await list();
        if (names.length === 1) {
          assert.equal(await p.locator(".order button:disabled").count(), 2);
          await snap("one");
        }
        await btn("Edit " + names[0]);
        await btn("Remove from routine");
        await btn("Remove");
        assert.equal((await list()).length, names.length - 1);
      }
      await snap("empty");
      await btn("View all days");
      await btn("Previous month");
      await btn("Previous month");
      await el('dialog button[aria-label*="28 December"]').click();
      assert.deepEqual(await list(), original);
      assert.deepEqual(errors, []);
      console.log("History passed", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
