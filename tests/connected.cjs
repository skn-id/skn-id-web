const { origin: previewOrigin } = require("./local.cjs");
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  async function test(width) {
    const p = await b.newPage({ viewport: { width, height: 844 } });
    p.setDefaultTimeout(4000);
    let errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const el = (s) => p.locator(s).first(),
      click = (s) => el(s).click(),
      btn = (name) =>
        p.getByRole("button", { name, exact: true }).first().click(),
      nav = (path) => click('nav a[href="#' + path + '"]'),
      wait = (s) => p.waitForSelector(s),
      close = () => btn("Close");
    await p.goto(previewOrigin + "/#create");
    await click(".demo");
    if (width === 1440) await click(".tools button");
    await nav("skin");
    await click(".idAction");
    await wait(".reviewMessage p+p");
    await click(".identityPerson");
    await wait(".doctorDetail");
    await click(".back");
    await click(".browse");
    await btn("Preferences");
    await click("input[role=switch]");
    await el("input[type=number]").fill("300");
    await p.locator("input[type=number]").last().fill("900");
    await el("dialog input:not([type])").fill("Minimalist");
    await btn("Done");
    await wait(".product");
    assert.equal(await p.locator(".product").count(), 1);
    assert.match(await el(".product").innerText(), /Simple/);
    await p.reload();
    await wait(".product");
    assert.equal(await p.locator(".product").count(), 1);
    await click(".product a");
    await wait(".detail");
    assert.match(await el(".detail").innerText(), /not reviewed/);
    await click(".save");
    await btn("Add to routine");
    await btn("Save routine");
    await wait("dialog [role=alert]");
    await click("dialog .consent input");
    await btn("Save routine");
    await nav("routine");
    await wait(".routineItem");
    assert.equal(await p.locator(".routineItem").count(), 3);
    await btn("Move Refreshing Facial Wash down");
    await btn("Complete Refreshing Facial Wash");
    await p.reload();
    await wait(".routineItem");
    assert.equal(
      await p.locator(".routineItem b").nth(1).innerText(),
      "Refreshing Facial Wash",
    );
    assert.equal(
      await p.locator(".tick").nth(1).getAttribute("aria-pressed"),
      "true",
    );
    await btn("Edit Refreshing Facial Wash");
    await btn("Remove from routine");
    await btn("Remove");
    await btn("Add a product");
    await btn("Add my own product");
    await el("[name=name]").fill("Demo gel");
    await p.locator("dialog .stat input[type=checkbox]").last().check();
    await btn("Save routine");
    await btn("PM");
    await wait("text=Demo gel");
    await click(".checkin");
    await btn("Dry");
    await el("dialog textarea").fill("Fictional day");
    await el("input[type=file]").setInputFiles("public/skin.webp");
    await wait(".previewPhoto");
    await btn("Save check-in");
    await p.reload();
    await wait(".checkin");
    assert.match(await el(".checkin").innerText(), /Dry/);
    await click(".checkin");
    await wait(".previewPhoto");
    assert.equal(await el("dialog textarea").inputValue(), "Fictional day");
    await close();
    await click(".week button");
    await wait(".pastCheck");
    await btn("Today");
    await wait(".checkin");
    await click(".avatar");
    await btn("Edit profile");
    await el("input[name=name]").fill("Mira");
    await btn("Save changes");
    await p.reload();
    await wait(".identity");
    assert.match(await el(".identity").innerText(), /Mira/);
    await btn("Product preferences");
    await btn("Reset preferences");
    await btn("Done");
    await btn("Questionnaire history");
    await click("summary");
    await click(".back");
    await btn("Edit skin information");
    await wait(".summary");
    await click(".consent input");
    await btn("Get my skn id");
    await wait(".pending");
    assert.equal(await el(".metalID h1").textContent(), "Mira’s SKN ID");
    await click(".idAction");
    await btn("Preview review options");
    await btn("Information requested");
    await wait("text=Update answers");
    await btn("Update answers");
    await click(".consent input");
    await btn("Get my skn id");
    await click(".idAction");
    await btn("Preview review options");
    await btn("Under review");
    await btn("Preview review options");
    await btn("Complete review");
    await wait(".reviewMessage .identityPerson");
    await p.reload();
    await wait(".reviewMessage .identityPerson");
    await click("header button[aria-label=Notifications]");
    await btn("Mark all as read");
    await close();
    assert.equal(await p.locator(".tools i").count(), 0);
    await click(".avatar");
    await click(".groups section:nth-child(4) button:nth-child(2)");
    await click("input[role=switch]");
    await close();
    await btn("Delete account");
    await btn("Cancel");
    await btn("Sign out");
    await click(".swap a");
    await el("[name=name]").fill("Mira");
    await el("[name=email]").fill("test@example.com");
    await btn("Create account");
    await click(".entry a");
    await click(".avatar");
    await btn("Edit personal details");
    await el("input[name=email]").fill("new@example.com");
    await btn("Save changes");
    await btn("Delete account");
    await click("dialog .primary");
    await wait("text=Welcome back");
    await el("[name=email]").fill("new@example.com");
    await btn("Sign in");
    await wait("[role=alert]");
    assert.deepEqual(errors, []);
    console.log("Passed connected flows", width);
    await p.close();
  }
  await Promise.all([390, 1440].map(test));
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
