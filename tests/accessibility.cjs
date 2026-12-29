const { origin: previewOrigin } = require("./local.cjs");
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ channel: "chrome" }),
    found = new Set();
  async function check(width) {
    const p = await b.newPage({ viewport: { width, height: 844 } });
    p.setDefaultTimeout(3500);
    await p.goto(previewOrigin);
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    if (width > 700) await p.locator(".publicBar .icon").click();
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
        let key = id + nodes[0][0] + width;
        if (!found.has(key)) {
          found.add(key);
          console.log(width, tag, id, nodes.length, ...nodes[0]);
        }
      }
    }
    await scan("landing");
    await p.locator(".cover .primary").click();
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
    if (width < 700) await p.locator(".deskBar .icon").click();
    await scan("gate");
    await p.locator(".reviewLogin button").click();
    await p.getByRole("button", { name: "Explore example cases" }).click();
    await scan("queue");
    await p.locator(".caseRow").first().click();
    await scan("case");
  }
  await Promise.all([check(390), check(1440)]);
  console.log("done", found.size);
  await b.close();
  if (found.size) process.exitCode = 1;
})().catch((e) => {
  console.log(e);
  process.exit(1);
});
