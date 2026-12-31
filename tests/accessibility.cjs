const { origin: previewOrigin } = require("./local.cjs");
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ channel: "chrome" }),
    found = new Set();
  async function check(width, theme) {
    const p = await b.newPage({ viewport: { width, height: 844 } });
    p.setDefaultTimeout(8000);
    await p.addInitScript((t) => localStorage.setItem("skn-theme", t), theme);
    await p.goto(previewOrigin);
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });

    async function scan(tag) {
      await p.waitForTimeout(230);
      const issues = await p.evaluate(async () =>
        (
          await axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target[0], n.failureSummary.slice(-140)]),
        ]),
      );
      for (const [id, nodes] of issues) {
        let key = id + nodes[0][0] + width + theme;
        if (!found.has(key)) {
          found.add(key);
          console.log(width, theme, tag, id, nodes.length, ...nodes[0]);
        }
      }
    }
    await scan("landing");
    if (process.env.SKN_FULL_A11Y === "1") {
      for (const route of ["how-it-works", "review-process", "faq", "about", "contact", "brand-partnerships", "dermatologist-partnerships", "privacy", "terms", "medical-disclaimer", "affiliate-disclosure", "payments-and-refunds", "data-requests"]) {
        await p.goto(previewOrigin + "/" + route + "/");
        await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
        if (route === "faq") await p.locator(".questionsBlock summary").first().click();
        await scan(route);
      }
      await p.goto(previewOrigin);
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    }
    await p.locator(".cover .primary").click();
    await p.locator(".qbar").waitFor();
    await scan("guest-question");
    await p.getByRole("button", { name: "Save & Exit" }).click();
    await scan("guest-account");
    await p.getByRole("link", { name: "Back to questionnaire" }).click();
    await p.getByRole("button", { name: "Discard draft" }).click();
    await scan("discard");
    await p.getByRole("button", { name: "Discard answers" }).click();
    await p.locator(".publicBar .link").click();
    await scan("auth");
    await p.locator(".demo").click();
    for (const r of [
      "review",
      "home",
      "skin",
      "routine",
      "profile",
      "products",
      "product/1",
      "doctor",
      "saved",
      "history",
    ]) {
      await p.evaluate((x) => (location.hash = x), r);
      await scan(r);
      if (r === "routine") {
        await p.getByText("View all days").click();
        await scan("month");
        await p.keyboard.press("Escape");
      }
      if (r === "review") {
        await p
          .getByRole("button", { name: "Request a second opinion" })
          .click();
        await scan("opinions");
        await p.keyboard.press("Escape");
      }
    }
    await p.locator(".avatar").click();
    await p.getByRole("button", { name: "Edit skin information" }).click();
    await scan("review");
    await p.locator(".summary button").first().click();
    await scan("question");
    await p.goto(previewOrigin + "/reviewer");
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    await p.locator(".deskBar").waitFor();
    await scan("gate");
    await p.locator(".reviewLogin button").click();
    await p.getByRole("button", { name: "Explore example cases" }).click();
    await scan("queue");
    await p.locator(".caseRow").first().click();
    await scan("case");
    await p.close();
    console.log("Scanned", width, theme);
  }
  if (process.env.SKN_FULL_A11Y === "1") {
    for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
      await Promise.all([check(width, "dark"), check(width, "light")]);
    }
  } else await Promise.all([check(390, "dark"), check(1440, "light")]);
  console.log("done", found.size);
  await b.close();
  if (found.size) process.exitCode = 1;
})().catch((e) => {
  console.log(e);
  process.exit(1);
});
