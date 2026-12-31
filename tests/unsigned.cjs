const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { origin, capture } = require("./local.cjs");
const widths = [320, 375, 390, 430, 768, 1024, 1440];
const answers = [
  "25–34",
  "Oily",
  "Acne",
  "No reaction",
  "Monk 8",
  "Fragrance",
  "None",
  "Basic routine",
  "High",
  "Flexible",
];
async function run(browser, width, theme) {
  const p = await browser.newPage({
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(5000);
  const errors = [],
    requests = [];
  const secret = "fictional-temp-marker";
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (
      r.method() !== "GET" ||
      r.url().includes(secret) ||
      !r.url().startsWith(origin + "/")
    )
      requests.push(r.method());
  });
  await p.addInitScript((t) => localStorage.setItem("skn-theme", t), theme);
  const first = (s) => p.locator(s).first();
  const button = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const pick = (name) => p.getByLabel(name, { exact: true }).first().check();
  const link = (name) =>
    p.getByRole("link", { name, exact: true }).first().click();
  const enter = async (email, create = false) => {
    await p
      .getByRole("button", {
        name: create ? "Create account" : "Sign in",
        exact: true,
      })
      .waitFor();
    if (create) await p.fill("[name=name]", "Mira");
    await p.fill("[name=email]", email);
    await p.locator("form.entry input[type=checkbox]").check();
    await button(create ? "Create account" : "Sign in");
  };
  async function check(tag) {
    assert.equal(await p.locator("html").getAttribute("data-theme"), theme);
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          document.querySelector("main").scrollWidth <= innerWidth + 1,
      ),
      tag,
    );
    if ([320, 390, 1440].includes(width))
      await p.screenshot({
        path: capture("unsigned-" + tag + "-" + theme + width + ".jpg"),
      });
  }
  const start = async () => {
    await p.goto(origin);
    await first(".cover .primary").click();
    await button("Start questionnaire");
    await first(".qbar").waitFor();
  };
  const logout = async () => {
    await first(".avatar").click();
    await button("Sign out");
    await first("[name=email]").waitFor();
  };
  const storage = () =>
    p.evaluate(() =>
      JSON.stringify([
        localStorage,
        sessionStorage,
        history.state,
        location.href,
      ]),
    );
  await start();
  await button("Continue");
  await first("[role=alert]").waitFor();
  await pick(answers[0]);
  await button("Continue");
  await pick("Other");
  await button("Continue");
  await first("[role=alert]").waitFor();
  await p.fill("textarea", secret);
  await check("conditional");
  assert.deepEqual(await p.evaluate(() => Object.keys(localStorage)), [
    "skn-theme",
  ]);
  await button("Save & Exit");
  await first("form.entry").waitFor();
  await check("save");
  await link("Sign in");
  await enter("unknown@example.com");
  await first("[role=alert]").waitFor();
  await link("Back to questionnaire");
  assert.equal(await first("textarea").inputValue(), secret);
  await button("Discard draft");
  await button("Keep going");
  assert(!(await storage()).includes(secret));
  await button("Save & Exit");
  await p.fill("[name=name]", "Mira");
  await p.fill("[name=email]", "draft@example.com");
  await button("Create account");
  assert.equal(
    await p.evaluate(() => localStorage.getItem("skn-session")),
    null,
  );
  await enter("draft@example.com", true);
  await first(".completion").waitFor();
  await p.reload();
  await button("Continue questionnaire");
  assert.equal(await first("textarea").inputValue(), secret);
  await button("Save & Exit");
  await first("dialog .primary").click();
  await logout();
  await start();
  for (const [i, answer] of answers.entries()) {
    assert.match(
      await first(".qbar").innerText(),
      new RegExp("Question " + (i + 1) + " of 10"),
    );
    await pick(answer);
    await button("Continue");
  }
  await p.fill("textarea", secret + "-report");
  await button("Continue");
  await first(".summary").waitFor();
  assert.equal(await p.locator("input[type=file]").count(), 0);
  assert.equal(await first("progress").getAttribute("value"), "100");
  await first(".summary button").click();
  await button("Save changes");
  await button("Get my skn id");
  await first("form.entry").waitFor();
  await check("report");
  assert(!(await storage()).includes(secret + "-report"));
  await enter("draft@example.com", true);
  await first("[role=alert]").waitFor();
  await link("Sign in");
  await enter("draft@example.com");
  await p.getByText("You already have a draft", { exact: true }).waitFor();
  await check("conflict");
  assert(!(await storage()).includes(secret + "-report"));
  await button("Replace saved draft");
  await first(".pending").waitFor();
  await check("complete");
  await p.reload();
  await first(".pending").waitFor();
  const records = () =>
    p.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.endsWith("-history"))
        .flatMap((k) => JSON.parse(localStorage[k])),
    );
  const saved = await records();
  assert.equal(saved.length, 1);
  assert.equal(saved[0].answers.notes, secret + "-report");
  await logout();
  await start();
  await pick(answers[0]);
  await button("Save & Exit");
  await link("Sign in");
  await enter("draft@example.com");
  await button("Discard new answers");
  await first(".metalID").waitFor();
  assert.deepEqual(await records(), saved);
  await logout();
  await start();
  await pick(answers[0]);
  await button("Discard draft");
  await button("Discard answers");
  await first(".cover").waitFor();
  await start();
  assert.equal(await p.locator(".chosen").count(), 0);
  await pick(answers[0]);
  await p.reload();
  await button("Start questionnaire");
  assert.equal(await p.locator(".chosen").count(), 0);
  // Fresh account goes straight to a single preliminary report, even with a double submit.
  for (const answer of answers) {
    await pick(answer);
    await button("Continue");
  }
  await button("Skip");
  await button("Get my skn id");
  await p.fill("[name=name]", "New");
  await p.fill("[name=email]", "fresh@example.com");
  await first("[name=associate]").check();
  await p.locator("form.entry").evaluate((form) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await first(".pending").waitFor();
  await p.reload();
  await first(".pending").waitFor();
  assert.equal((await records()).length, 2);
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  await p.close();
  console.log("Passed", width, theme);
}
async function timeout(browser) {
  const p = await browser.newPage();
  p.setDefaultTimeout(5000);
  await p.clock.install();
  await p.goto(origin + "/#intro");
  await p.getByText("Start questionnaire", { exact: true }).click();
  await p.getByLabel("25–34", { exact: true }).check();
  await p.getByRole("button", { name: "Save & Exit" }).click();
  await p.locator("form.entry").waitFor();
  await p.clock.fastForward(31 * 60 * 1000);
  await p.getByText("Start questionnaire", { exact: true }).click();
  await p.locator(".qbar").waitFor();
  assert.equal(await p.locator(".chosen").count(), 0);
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  await p.getByLabel("25–34", { exact: true }).check();
  await p.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  );
  await p.getByText("Start questionnaire", { exact: true }).waitFor();
  await p.close();
  console.log("Idle expiry passed");
}
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    await timeout(b);
    for (const width of widths)
      await Promise.all(["light", "dark"].map((theme) => run(b, width, theme)));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
