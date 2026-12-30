const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { origin, capture } = require("./local.cjs");

const button = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => button(p, name).click();
async function demo(p) {
  await p.goto(origin + "/#create");
  await p.locator(".demo").click();
  await p.locator(".greeting").waitFor();
}
async function assertLocked(p) {
  await p.getByText("Your session ended.", { exact: false }).waitFor();
  assert.equal(new URL(p.url()).hash, "#signin");
  assert.equal(
    await p
      .locator("nav, .reviewMessage, .dateRow, dialog, .greeting, .avatar")
      .count(),
    0,
  );
  assert(!/Ananya|Dermatologist review/.test(await p.title()));
}
async function session(ctx, a, b) {
  await demo(a);
  await a.goto(origin + "/#review");
  await a.locator(".reviewMessage").waitFor();
  await b.goto(origin + "/#profile");
  const original = await b.evaluate(() => localStorage.getItem("skn-tracker"));
  await click(b, "Sign out");
  await assertLocked(a);
  await a.goBack();
  await a.goto(origin + "/#routine");
  await a.locator(".cover").waitFor();
  await a.reload();
  await a.locator(".cover").waitFor();
  assert.equal(await a.locator("nav,.dateRow").count(), 0);
  assert.equal(
    await a.evaluate(() => localStorage.getItem("skn-tracker")),
    original,
  );
  await demo(a);
  await click(a, "Notifications");
  await a.locator("dialog").waitFor();
  // The old view must close, without clearing the new account's session.
  await b.goto(origin + "/#create");
  await b.fill("[name=name]", "Riya");
  await b.fill("[name=email]", "riya@example.com");
  await click(b, "Create account");
  await assertLocked(a);
  await b.reload();
  await button(b, "Start questionnaire").waitFor();
  assert.equal(
    await b.evaluate(() => localStorage.getItem("skn-session")),
    "riya@example.com",
  );
  await a.reload();
  await assertLocked(a);
  await a.fill("[name=email]", "riya@example.com");
  await click(a, "Sign in");
  await a.locator(".greeting").waitFor();
  await click(b, "Sign out");
  await assertLocked(a);

  // Simulate a suspended page missing its storage event.
  await demo(a);
  await a.evaluate(() => {
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    );
    localStorage.removeItem("skn-session");
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    );
  });
  await assertLocked(a);
  await demo(a);
  await b.goto(origin + "/#profile");
  await b.reload();
  await click(b, "Delete account");
  await click(b, "Reset example profile");
  await assertLocked(a);
  assert.equal(
    await a.evaluate(() =>
      localStorage.getItem("skn-account-ananya@example.com"),
    ),
    null,
  );
  await demo(a);
  await b.evaluate(() => localStorage.clear());
  await assertLocked(a);
}
async function inbox(ctx, a, b) {
  await demo(a);
  await b.goto(origin + "/#home");
  await b.locator(".greeting").waitFor();
  const key = "skn-alerts";
  const get = () => a.evaluate((k) => localStorage.getItem(k), key);
  const put = (p, source) =>
    p.evaluate(([k, s]) => localStorage.setItem(k, s), [key, source]);
  const other = () =>
    a.evaluate(() =>
      [
        "skn-history",
        "skn-tracker",
        "skn-saved",
        "skn-review",
        "skn-prefs",
      ].map((k) => localStorage.getItem(k)),
    );
  const baseline = await other();
  for (const source of [
    "{}",
    "null",
    "[",
    "false",
    '"text"',
    '[null,{},{"title":3}]',
  ]) {
    await put(a, source);
    await a.reload();
    await a.locator(".greeting").waitFor();
    await click(a, "Notifications");
    await button(a, "Repair notifications").waitFor();
    assert.equal(await a.locator(".notice").count(), 0);
    await click(a, "Close");
    assert.equal(await get(), source);
  }
  const valid = {
    title: "Review ready",
    body: "Open your report.",
    route: "skin",
    read: false,
  };
  const mixed = JSON.stringify([
    null,
    valid,
    { ...valid, title: {} },
    { ...valid, body: null },
    { ...valid, read: "false" },
    { ...valid, route: 2 },
  ]);
  await click(a, "Notifications");
  await put(b, mixed);
  await a.locator(".notice").waitFor();
  assert.equal(await a.locator(".notice").count(), 1);
  await click(a, "Repair notifications");
  await click(a, "Cancel");
  assert.equal(await get(), mixed);
  await click(a, "Repair notifications");
  await a.evaluate(() => {
    window.writeItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === "skn-alerts") throw Error("quota");
      window.writeItem.call(this, k, v);
    };
  });
  await click(a, "Remove unreadable notifications");
  await a.locator("dialog [role=alert]").waitFor();
  assert.equal(await get(), mixed);
  await a.evaluate(() => {
    Storage.prototype.setItem = window.writeItem;
  });
  await click(a, "Remove unreadable notifications");
  await a.locator(".inboxRecovery").waitFor({ state: "detached" });
  await a.getByText("Inbox repaired.").waitFor();
  assert.deepEqual(JSON.parse(await get()), [valid]);
  await click(a, "Mark all as read");
  await a.waitForFunction(() => JSON.parse(localStorage["skn-alerts"])[0].read);
  await a.reload();
  await click(a, "Notifications");
  await a.locator('.notice[aria-label^="Read,"]').waitFor();
  await put(b, "[]");
  await click(a, "Notification settings");
  await click(a, "View notifications");
  await a.getByText(/caught up/).waitFor();
  assert.deepEqual(await other(), baseline);
}
async function reviewer(ctx, a, b) {
  await b.goto(origin + "/reviewer");
  await click(b, "Open workspace");
  await click(b, "Explore example cases");
  await b.locator(".caseRow").filter({ hasText: "Isha" }).click();
  await a.goto(origin + "/#signin");
  await a.fill("[name=email]", "isha.demo@example.com");
  await click(a, "Sign in");
  await a.locator(".greeting").waitFor();
  const key = await a.evaluate(
    () =>
      "skn-" +
      JSON.parse(localStorage["skn-account-isha.demo@example.com"]).id +
      "-alerts",
  );
  await a.evaluate((k) => localStorage.setItem(k, "{"), key);
  await a.reload();
  await b.getByLabel("Question for the user").fill("Any new products?");
  await click(b, "Request information");
  await b.getByText(/couldn’t be delivered/).waitFor();
  await a.goto(origin + "/#review");
  await a.getByText("Any new products?").first().waitFor();
  await click(a, "Notifications");
  await button(a, "Repair notifications").waitFor();
  assert.equal(await a.evaluate((k) => localStorage.getItem(k), key), "{");
}
async function recovery(ctx, p) {
  await demo(p);
  const tracker = await p.evaluate(() => localStorage.getItem("skn-tracker"));
  assert(tracker);
  await p.evaluate(() => localStorage.setItem("skn-tracker", "{}"));
  await p.reload();
  await p.locator(".recovery h1").waitFor();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("skn-tracker")),
    "{}",
  );
  await p.evaluate(
    (value) => localStorage.setItem("skn-tracker", value),
    tracker,
  );
  await click(p, "Try again");
  await p.locator(".greeting").waitFor();
}
async function feedback(ctx, p) {
  await p.clock.install();
  await demo(p);
  await p.goto(origin + "/#products");
  await p.locator(".save[aria-pressed=false]").first().click();
  await button(p, "View saved").waitFor();
  await click(p, "Notifications");
  await p.clock.fastForward(8000);
  await click(p, "Close");
  await click(p, "View saved");
  await p.waitForURL("**/#saved");
}
async function images(ctx, p) {
  await demo(p);
  await p.route("**/0.webp", (r) => r.abort());
  await p.goto(origin + "/#product/0");
  await button(p, "Retry image").waitFor();
  await p.unroute("**/0.webp");
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  await p.route("**/0.webp", async (r) => {
    await gate;
    await r.continue();
  });
  await click(p, "Retry image");
  await p.locator('.detail .photo[aria-busy="true"]').waitFor();
  release();
  await p.locator('.detail .photo[aria-busy="false"] img').waitFor();
  assert.equal(
    await p
      .locator(".detail .photo img")
      .evaluate((img) => img.naturalWidth > 0),
    true,
  );
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const [test, width] of [
      [session, 390],
      [session, 1440],
      [inbox, 320],
      [inbox, 768],
      [reviewer, 390],
      [images, 390],
      [recovery, 390],
      [feedback, 390],
    ]) {
      const ctx = await browser.newContext({
        viewport: { width, height: 844 },
        reducedMotion: "reduce",
      });
      ctx.setDefaultTimeout(5000);
      const errors = [];
      ctx.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
      const a = await ctx.newPage(),
        b = await ctx.newPage();
      if (width === 768 || width === 1440)
        await ctx.addInitScript(() =>
          localStorage.setItem("skn-theme", "light"),
        );
      try {
        await test(ctx, a, b);
        assert.deepEqual(errors, []);
        console.log("Passed", test.name, width);
      } catch (error) {
        if (process.env.PREVIEW)
          await a.screenshot({ path: capture("stability.png") });
        throw error;
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
})();
