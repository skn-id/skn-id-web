import { indiaDay } from "../domain/india.ts";
import { quote } from "../domain/opinions.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFileSync, unlinkSync } from "node:fs";
import { once } from "node:events";
import { api } from "../server/http.mjs";
import { storage } from "../server/store.mjs";
import { client } from "../contracts/api.ts";
import { example } from "../domain/reviews.ts";
import { defaults } from "../domain/mock.ts";
const consent = {
  version: "demo-v1",
  adult: true,
  processing: true,
  photos: false,
};
const q = { answers: { ...example.answers, notes: "Synthetic context 78652" } };
async function setup(t) {
  const path = join(tmpdir(), randomUUID() + ".sqlite");
  const db = storage(path, randomBytes(32));
  const server = api(db);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await once(server, "close");
    db.close();
    unlinkSync(path);
  });
  const call =
    (token) =>
    async (method, path, body, headers = {}) => {
      const response = await fetch(
        "http://127.0.0.1:" + server.address().port + "/v1" + path,
        {
          method,
          headers: {
            authorization: "Bearer " + token,
            "content-type": "application/json",
            ...headers,
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        },
      );
      assert.equal(response.headers.get("cache-control"), "no-store");
      const value = await response.json();
      if (!response.ok)
        throw Object.assign(new Error(value.error), {
          status: response.status,
        });
      return value;
    };
  function create(role) {
    const id = db.provision(role, "Demo " + role);
    const send = call(db.issue(id));
    return { ...client(send), id, send };
  }
  return {
    db,
    call,
    path,
    a: create("user"),
    b: create("user"),
    admin: create("admin"),
    one: create("dermatologist"),
    two: create("dermatologist"),
  };
}
const denied = (promise, status) => assert.rejects(promise, { status });
test("session expiry, origin restrictions, role isolation and logout", async (t) => {
  const { a, call, db, admin, one } = await setup(t);
  await denied(call("invalid")("GET", "/me"), 401);
  await denied(call(db.issue(a.id, -100))("GET", "/me"), 401);
  await denied(
    a.send("GET", "/me", undefined, { origin: "https://example.org" }),
    403,
  );
  await denied(a.send("GET", "/admin/audit"), 403);
  await denied(one.submit(q), 403);
  await denied(admin.saved(0, true), 403);
  await a.logout();
  await denied(a.me(), 401);
  assert((await admin.send("GET", "/admin/audit")).length >= 5);
});
test("explicit consent, adult gating, strict inputs, owner-scoped data and deletion", async (t) => {
  const { a, b, db, path } = await setup(t);
  await denied(a.submit(q), 403);
  await denied(a.consent({ ...consent, adult: false }), 403);
  await a.consent(consent);
  await b.consent(consent);
  await denied(a.submit({ answers: { ...q.answers, age: "Under 18" } }), 403);
  await denied(
    a.submit({ answers: { ...q.answers, allergies: ["None", "Fragrance"] } }),
    422,
  );
  await denied(a.submit({ ...q, role: "admin" }), 422);
  await denied(a.preferences({ ...defaults, max: -1 }), 422);
  await denied(
    a.send("PUT", "/draft", { answers: { notes: "x".repeat(66000) } }),
    413,
  );
  await a.draft(q);
  assert.equal(await b.send("GET", "/draft"), null);
  await a.preferences({ ...defaults, max: 500 });
  const { report, id } = await a.submit(q);
  assert(report.alternatives.every((p) => [4, 6, 8, 9, 10, 11].includes(p.id)));
  assert.equal(report.stage, "preliminary");
  assert(!readFileSync(path).includes(q.answers.notes));
  assert.equal(await a.send("GET", "/draft"), null);
  await a.saved(4, true);
  await a.saved(4, true);
  assert.deepEqual(await a.send("GET", "/saved"), [4]);
  assert.deepEqual(await b.send("GET", "/saved"), []);
  const day = indiaDay(Date.now());
  await a.routine(day, { AM: [{ id: 4, done: true }], PM: [] });
  await denied(
    a.routine(day, {
      AM: [
        { id: 0, done: false },
        { id: 4, done: false },
      ],
      PM: [],
    }),
    422,
  );
  await a.checkIn(day, "Dry", "Private demo note");
  assert.equal((await a.send("GET", "/checkins")).length, 1);
  assert.equal((await b.send("GET", "/checkins")).length, 0);
  await a.deleteAccount();
  await denied(a.me(), 401);
  assert.equal(db.get("SELECT count(*) n FROM requests WHERE id=?", id).n, 0);
  assert.equal(db.get("SELECT count(*) n FROM checkins").n, 0);
  assert.equal(
    db.get("SELECT count(*) n FROM sessions WHERE subject=?", a.id).n,
    0,
  );
});
test("assignment, reassignment, information request, revision, explicit approval, notification and withdrawal", async (t) => {
  const { a, b, admin, one, two } = await setup(t);
  await a.consent(consent);
  const { id } = await a.submit(q);
  assert.deepEqual(await b.list(), []);
  await denied(b.case(id), 404);
  await denied(admin.case(id), 404);
  await denied(one.case(id), 404);
  await denied(a.assign(id, 1, one.id), 403);
  await denied(admin.assign(id, 1, b.id), 422);
  await admin.assign(id, 1, one.id);
  assert.equal((await one.case(id)).answers.answers.notes, q.answers.notes);
  await denied(two.case(id), 404);
  await admin.assign(id, 2, two.id);
  await denied(one.case(id), 404);
  await denied(two.information(id, 2, "stale"), 409);
  await two.information(id, 3, "Example question?");
  await denied(b.respond(id, 4, q), 404);
  const { report } = await a.respond(id, 4, {
    answers: { ...q.answers, notes: "Example response" },
  });
  assert.equal((await two.case(id)).reports.length, 2);
  const data = {
    version: 5,
    note: "Fictional note",
    steps: report.routine.slice(1),
    guidance: "Sample only",
  };
  await denied(one.complete(id, data), 404);
  await denied(a.complete(id, data), 404);
  await denied(
    two.complete(id, { ...data, steps: [{ ...data.steps[0], id: 9999 }] }),
    422,
  );
  data.steps[0].how = "Revised instructions";
  data.steps[0].precaution = "Example precaution";
  await two.complete(id, data);
  await denied(two.complete(id, data), 409);
  const c = await a.case(id);
  assert.equal(c.status, "reviewed");
  const options = c.reports[0].data.alternatives;
  const selected = options.find((x) => x.id === data.steps[0].id);
  assert.equal(selected.how, data.steps[0].how);
  assert(selected.precautions.includes(data.steps[0].precaution));
  assert(!options.some((x) => x.category === report.routine[0].category));
  assert.equal(c.reports[0].approved_by, two.id);
  assert.equal(c.reports[0].data.note, data.note);
  assert.equal(
    c.reports[0].data.alternatives.filter((x) => x.approved).length,
    data.steps.length,
  );
  assert(
    c.reports
      .slice(1)
      .every((r) => r.approved_by === null && r.stage === "preliminary"),
  );
  assert.deepEqual(
    c.history.map((h) => h.action),
    [
      "submitted",
      "assigned",
      "assigned",
      "information_requested",
      "responded",
      "reviewed",
    ],
  );
  const n = (await a.notifications()).find((n) => n.kind === "reviewed");
  assert(n);
  await denied(b.send("POST", "/notifications/" + n.id + "/read"), 404);
  await a.send("POST", "/notifications/" + n.id + "/read");
  await a.withdraw();
  await denied(two.case(id), 404);
  assert.deepEqual(await a.notifications(), []);
});
test("synthetic photo consent, scope, expiry and deletion", async (t) => {
  const { a, b, one, admin, db } = await setup(t);
  await a.consent(consent);
  const { id } = await a.submit(q);
  const url = "/requests/" + id + "/photos";
  const body = { fixture: "synthetic-demo" };
  await denied(a.send("POST", url, body), 403);
  await a.consent({ ...consent, photos: true });
  await denied(a.send("POST", url, { bytes: "not accepted" }), 422);
  await a.send("POST", url, body);
  await denied(one.send("GET", url), 404);
  await denied(b.send("GET", url), 404);
  await admin.assign(id, 1, one.id);
  assert.equal((await one.send("GET", url)).length, 1);
  await a.consent(consent);
  assert.deepEqual(await one.send("GET", url), []);
  await a.consent({ ...consent, photos: true });
  await a.send("POST", url, body);
  db.prune(Date.now() + 86400001);
  assert.equal(db.get("SELECT count(*) n FROM photos").n, 0);
});
test("catalogue provenance, consent audit and encrypted storage binding", async (t) => {
  const { a, db } = await setup(t);
  const cat = await a.catalog();
  assert.equal(cat.length, 12);
  assert.equal(cat.find((p) => p.id === 7).price_inr, 580.5);
  assert.equal(cat.find((p) => p.id === 6).price_inr, null);
  assert.deepEqual(
    cat.find((p) => p.id === 11).sources.map((s) => s.price_inr),
    [359, 379, 399],
  );
  assert(
    cat.every((p) => p.provenance === "fixture" && p.verified_at === null),
  );
  assert(
    cat.every((p) => p.sources.every((s) => s.url.startsWith("https://"))),
  );
  const sealed = db.seal("demo", { name: "Alice" });
  assert.throws(() => db.open("other", sealed));
  assert.deepEqual(db.open("demo", sealed), { name: "Alice" });
});

test("submission preserves stricter limits and changed filters require fresh review", async (t) => {
  const { a, admin, one } = await setup(t);
  await a.consent(consent);
  await a.preferences({ ...defaults, avoid: "rose" });
  const { id } = await a.submit({
    answers: { ...q.answers, budget: "Under ₹500" },
  });
  const snapshot = (await a.case(id)).reports[0].data.preferences;
  assert.equal(snapshot.max, 499);
  assert.match(snapshot.avoid, /Fragrance/);
  assert.match(snapshot.avoid, /rose/);
  await admin.assign(id, 1, one.id);
  await a.preferences({ ...defaults, max: 300 });
  await denied(
    one.complete(id, { version: 2, steps: [], note: "Test", guidance: "Test" }),
    409,
  );
  assert.equal((await a.case(id)).status, "assigned");
});

test("independent opinion entitlement, duplicate protection, corrections, paid simulation and isolation", async (t) => {
  const { a, b, admin, one, two, db, call } = await setup(t);
  await a.consent(consent);
  const { id, report } = await a.submit(q);
  const request = {
    number: 2,
    priceINR: quote(2).priceINR,
    simulatePayment: true,
    consent: true,
    reason: "Fictional concern",
    questions: "Which step?",
  };
  await denied(a.requestOpinion(id, request), 409);
  await admin.assign(id, 1, one.id);
  const decision = {
    steps: report.routine,
    note: "Sample only",
    guidance: "Example",
    version: 2,
  };
  await one.complete(id, decision);
  const original = (await a.case(id)).reports;
  await denied(b.opinions(id), 404);
  await denied(a.requestOpinion(id, { ...request, consent: false }), 403);
  assert.equal(quote(1).priceINR, 0);
  assert(request.priceINR > 0);
  assert.equal((await a.opinions(id)).next.priceINR, request.priceINR);
  await denied(a.requestOpinion(id, { ...request, priceINR: 0 }), 409);
  await denied(
    a.requestOpinion(id, { ...request, simulatePayment: undefined }),
    422,
  );
  await denied(
    a.requestOpinion(id, { ...request, simulatePayment: false }),
    422,
  );
  const attempts = await Promise.allSettled([
    a.requestOpinion(id, request),
    a.requestOpinion(id, request),
  ]);
  assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 1);
  const second = attempts.find((x) => x.status === "fulfilled").value;
  assert.equal(second.reviewer, two.id);
  assert.equal((await a.opinions(id)).next, null);
  await denied(one.case(second.id), 404);
  await denied(two.case(id), 404);
  await denied(admin.assign(second.id, 1, one.id), 404);
  await denied(a.requestOpinion(second.id, request), 409);
  const detail = await two.case(second.id);
  assert.equal(detail.opinion.reason, request.reason);
  assert.equal(detail.reports.length, 1);
  assert.equal(detail.reports[0].stage, "preliminary");
  await two.information(second.id, 1, "Follow up?");
  await denied(a.requestOpinion(id, request), 409);
  await a.respond(second.id, 2, q);
  await two.complete(second.id, {
    ...decision,
    version: 3,
    note: "Independent",
  });
  await a.clarify(second.id, 4, "Please explain");
  assert.equal((await two.list())[0].clarificationPending, 1);
  await denied(a.clarify(second.id, 5, "Again"), 409);
  await denied(one.reply(second.id, 5, "Wrong reviewer"), 404);
  await two.reply(second.id, 5, "Example correction");
  assert.equal(
    (await a.case(second.id)).clarifications[0].reply,
    "Example correction",
  );
  const next = (await a.opinions(id)).next;
  assert.equal(next.number, 3);
  assert(next.priceINR > 0);
  const paid = {
    ...request,
    simulatePayment: false,
    number: 3,
    priceINR: next.priceINR,
  };
  await denied(a.requestOpinion(id, { ...paid, priceINR: 0 }), 409);
  await denied(a.requestOpinion(id, paid), 422);
  await denied(a.requestOpinion(id, { ...paid, simulatePayment: true }), 409);
  const thirdId = db.provision("dermatologist", "Third demo");
  const three = client(call(db.issue(thirdId)));
  const third = await a.requestOpinion(id, { ...paid, simulatePayment: true });
  assert.equal(third.reviewer, thirdId);
  await three.complete(third.id, { ...decision, version: 1 });
  const history = await a.opinions(id);
  assert.deepEqual(
    history.entries.map((x) => x.fee),
    [0, request.priceINR, next.priceINR],
  );
  assert.equal(history.next.number, 4);
  assert.deepEqual((await a.case(id)).reports, original);
  assert.equal(
    (await a.notifications()).filter((x) => x.kind === "opinion_reviewed")
      .length,
    2,
  );
  await a.send("DELETE", "/consent");
  assert.equal(db.get("SELECT count(*) n FROM opinions").n, 0);
  assert.equal(db.get("SELECT count(*) n FROM clarifications").n, 0);
});

test("pricing migration keeps past fees, context and dependent records", async (t) => {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(
    "PRAGMA foreign_keys=ON;CREATE TABLE requests(id TEXT PRIMARY KEY);CREATE TABLE dermatologists(id TEXT PRIMARY KEY);INSERT INTO requests VALUES('first'),('second'),('third'),('fourth');INSERT INTO dermatologists VALUES('a'),('b'),('c');",
  );
  const sql = (n) =>
    readFileSync(
      new URL("../server/migrations/" + n + ".sql", import.meta.url),
      "utf8",
    );
  db.exec(sql("002"));
  db.exec(
    "INSERT INTO opinions VALUES ('second','first',2,'a',1,0,'old-context'),('third','first',3,'b',2,449,'other-context'); INSERT INTO clarifications VALUES('message','second','question',1,'reply',2);PRAGMA user_version=3;",
  );
  const history = () =>
    db.prepare("SELECT * FROM opinions ORDER BY ordinal").all();
  const before = history();
  db.exec("BEGIN;" + sql("004") + "COMMIT;");
  assert.deepEqual(history(), before);
  assert.equal(
    db.prepare("SELECT reply FROM clarifications").get().reply,
    "reply",
  );
  assert.throws(
    () =>
      db.exec(
        "INSERT INTO opinions VALUES('fourth','first',4,'c',3,0,'context')",
      ),
    /positive fee/,
  );
  db.exec(
    "INSERT INTO opinions VALUES('fourth','first',4,'c',3,499,'context')",
  );
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  db.exec("DELETE FROM requests WHERE id='first'");
  assert.deepEqual(history(), []);
  assert.equal(
    db.prepare("SELECT count(*) AS count FROM requests").get().count,
    0,
  );
});

test("Indian calendar days, retention and fictional directory", async (t) => {
  const when = Date.parse("2026-12-31T18:30:00Z");
  t.mock.method(Date, "now", () => when);
  const { db, a } = await setup(t);
  await a.consent(consent);
  assert.equal(indiaDay(when), "2027-01-01");
  await a.checkIn("2027-01-01", "Dry", "Fictional");
  await a.checkIn("2026-12-03", "Dry", "Fictional");
  await denied(a.checkIn("2026-12-02", "Dry", "Fictional"), 422);
  await denied(a.checkIn("2027-01-02", "Dry", "Fictional"), 422);
  const directory = await a.send("GET", "/dermatologists");
  assert.equal(directory.length, 2);
  for (const d of directory) {
    assert.equal(d.fictional, true);
    assert.equal(d.location, "India");
    assert.equal(d.registration.registrationNumber, null);
    assert.equal(d.qualifications.specialist, null);
  }
  db.prune(when + 86400000);
  assert.deepEqual(
    db.all("select day from checkins").map((x) => x.day),
    ["2027-01-01"],
  );
});
