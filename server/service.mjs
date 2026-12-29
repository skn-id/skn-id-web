import { publicClinician } from "../domain/clinicians.ts";
import { indiaDay } from "../domain/india.ts";
import { independent, clarify } from "./opinions.mjs";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { recommend, reviewedPlan } from "../domain/recommend.ts";
import { preferences } from "../domain/questions.ts";
import { defaults, products } from "../domain/mock.ts";
import { allergyHits } from "../domain/plan.ts";
import {
  ensure,
  fields,
  day,
  feedback,
  prefs,
  product,
  questionnaire,
  string,
  text,
  routine,
} from "./validate.mjs";

const fixture = new URL("../public/skin.webp", import.meta.url);
export function service(db, engine = { generate: recommend }) {
  const { get, all, run, open, seal, audit } = db;
  function effectivePreferences(owner, q) {
    const base = preferences(q);
    const row = get("SELECT data FROM preferences WHERE owner=?", owner);
    if (!row) return base;
    const saved = open("preferences:" + owner, row.data);
    return {
      ...base,
      min: saved.min,
      max: Math.min(base.max, saved.max),
      attributes: saved.attributes,
      avoid: [base.avoid, saved.avoid].filter(Boolean).join(", "),
    };
  }
  const missing = () => ensure(false, 404, "not_found");
  return function route(actor, method, path, body) {
    const { id, role } = actor,
      action = method + " " + path;
    const requireRole = (r) => ensure(role === r, 403, "forbidden");
    const user = () => requireRole("user");
    const consent = () => {
      user();
      const c = get("SELECT * FROM consents WHERE owner=?", id);
      ensure(c, 403, "consent_required");
      return c;
    };
    const own = () =>
      open(
        "account:" + id,
        get("SELECT profile FROM accounts WHERE id=?", id).profile,
      );
    const privateData = (table, fallback = null) => {
      const row = get("SELECT data FROM " + table + " WHERE owner=?", id);
      return row ? open(table + ":" + id, row.data) : fallback;
    };
    const now = Date.now();
    const logged = (kind, resource = id) => audit(id, kind, resource);
    function assigned(req) {
      ensure(
        role === "dermatologist" &&
          req.reviewer === id &&
          get(
            "SELECT id FROM dermatologists WHERE id=? AND credential_state IN('demo','verified')",
            id,
          ),
        404,
        "not_found",
      );
    }
    function readable(req) {
      if (role === "user") ensure(req.owner === id, 404, "not_found");
      else assigned(req);
    }
    function change(req, kind, detail = {}) {
      run(
        "INSERT INTO review_history VALUES(?,?,?,?,?,?)",
        req.id,
        req.version,
        id,
        kind,
        seal("history:" + req.id + ":" + req.version, detail),
        now,
      );
      run(
        "INSERT INTO notifications(id,owner,request,kind,created) VALUES(?,?,?,?,?)",
        randomUUID(),
        req.owner,
        req.id,
        kind,
        now,
      );
      logged(kind, req.id);
    }
    function report(req, stage, data) {
      const key = randomUUID();
      run(
        "INSERT INTO reports VALUES(?,?,?,?,?,?,?)",
        key,
        req.id,
        req.version,
        stage,
        stage === "reviewed" ? id : null,
        seal("report:" + key, data),
        now,
      );
    }
    if (action === "GET /me") return { id, role, ...own() };
    if (action === "POST /logout") {
      run("DELETE FROM sessions WHERE digest=?", actor.digest);
      logged("logout");
      return {};
    }
    if (action === "DELETE /me") {
      user();
      fields(body, ["confirm"]);
      ensure(body.confirm === "DELETE");
      run("DELETE FROM requests WHERE owner=?", id);
      run("DELETE FROM accounts WHERE id=?", id);
      run("UPDATE audit SET actor=NULL WHERE actor=?", id);
      run("UPDATE audit SET object_id=NULL WHERE object_id=?", id);
      audit(null, "account_deleted", null);
      return {};
    }
    if (action === "GET /catalog")
      return all("SELECT * FROM catalog").map((p) => ({
        ...p,
        name:
          p.provenance === "fixture" &&
          p.id === 10 &&
          p.name === "Vitamin B5 10% Moisturizer"
            ? products[10].name
            : p.name,
        price_inr: p.price_paise === null ? p.price_inr : p.price_paise / 100,
        metadata: JSON.parse(p.metadata),
        sources: all(
          "SELECT * FROM sources WHERE product=? ORDER BY availability, price_paise",
          p.id,
        ).map((s) => ({
          ...s,
          price_inr: s.price_paise === null ? s.price_inr : s.price_paise / 100,
        })),
      }));
    if (action === "GET /dermatologists")
      return all(
        "SELECT id,public_profile FROM dermatologists WHERE credential_state IN('demo','verified')",
      ).map((x) => ({ id: x.id, ...publicClinician(x.public_profile) }));
    if (action === "GET /admin/audit") {
      requireRole("admin");
      return all("SELECT * FROM audit ORDER BY seq DESC LIMIT 100");
    }
    if (action === "PUT /consent") {
      user();
      fields(body, ["version", "adult", "processing", "photos"]);
      ensure(
        body.adult === true &&
          body.processing === true &&
          body.version === "demo-v1" &&
          typeof body.photos === "boolean",
        403,
        "consent_required",
      );
      run(
        "INSERT INTO consents VALUES(?,?,?,?) ON CONFLICT(owner) DO UPDATE SET version=excluded.version,granted=excluded.granted,photos=excluded.photos",
        id,
        body.version,
        now,
        Number(body.photos),
      );
      if (!body.photos)
        run(
          "DELETE FROM photos WHERE questionnaire IN(SELECT id FROM questionnaires WHERE owner=?)",
          id,
        );
      logged(body.photos ? "consent_including_photos" : "consent_no_photos");
      return {};
    }
    if (action === "DELETE /consent") {
      user();
      run("DELETE FROM requests WHERE owner=?", id);
      run("DELETE FROM consents WHERE owner=?", id);
      run("DELETE FROM preferences WHERE owner=?", id);
      run("DELETE FROM saved WHERE owner=?", id);
      logged("consent_withdrawn");
      return {};
    }
    if (action === "GET /consent") {
      user();
      return (
        get("SELECT version,granted,photos FROM consents WHERE owner=?", id) ??
        null
      );
    }
    if (action === "GET /draft") {
      consent();
      return privateData("drafts");
    }
    if (action === "PUT /draft") {
      consent();
      const q = questionnaire(body, true);
      run(
        "INSERT INTO drafts VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET data=excluded.data,updated=excluded.updated",
        id,
        seal("drafts:" + id, q),
        now,
      );
      logged("draft_saved");
      return {};
    }
    if (action === "GET /preferences") {
      consent();
      return privateData("preferences", defaults);
    }
    if (action === "PUT /preferences") {
      consent();
      run(
        "INSERT INTO preferences VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET data=excluded.data",
        id,
        seal("preferences:" + id, prefs(body)),
      );
      logged("preferences_saved");
      return {};
    }
    if (action === "GET /saved") {
      consent();
      return all("SELECT product FROM saved WHERE owner=?", id).map(
        (x) => x.product,
      );
    }
    const saved = path.match(/^\/saved\/(\d+)$/);
    if (saved && ["PUT", "DELETE"].includes(method)) {
      consent();
      const pid = Number(saved[1]);
      ensure(product(pid));
      run(
        method === "PUT"
          ? "INSERT OR IGNORE INTO saved VALUES(?,?)"
          : "DELETE FROM saved WHERE owner=? AND product=?",
        id,
        pid,
      );
      logged("saved_changed");
      return {};
    }
    const daily = path.match(/^\/(routines|checkins)(?:\/([\d-]+))?$/);
    if (daily) {
      consent();
      const table = daily[1] === "routines" ? "routine_days" : "checkins",
        date = daily[2];
      if (method === "GET" && !date)
        return all(
          "SELECT day,data FROM " + table + " WHERE owner=? ORDER BY day DESC",
          id,
        ).map((x) => ({
          day: x.day,
          value: open(table + ":" + id + ":" + x.day, x.data),
        }));
      ensure(
        day(date) &&
          date <= indiaDay(now) &&
          date > indiaDay(now - 30 * 86400000),
      );
      if (method === "DELETE") {
        run("DELETE FROM " + table + " WHERE owner=? AND day=?", id, date);
        logged("day_deleted");
        return {};
      }
      if (method !== "PUT") missing();
      if (table === "routine_days") {
        routine(body);
        const last = get(
          "SELECT id,data FROM questionnaires WHERE owner=? ORDER BY submitted DESC LIMIT 1",
          id,
        );
        if (last) {
          const q = open("questionnaire:" + last.id, last.data);
          ensure(
            [...body.AM, ...body.PM].every(
              (s) => !allergyHits(q, products[s.id]).length,
            ),
            422,
            "allergy_match",
          );
        }
      } else {
        fields(body, ["feeling", "notes"]);
        ensure(text(body.feeling, 80) && string(body.notes));
      }
      run(
        "INSERT INTO " +
          table +
          " VALUES(?,?,?) ON CONFLICT(owner,day) DO UPDATE SET data=excluded.data",
        id,
        date,
        seal(table + ":" + id + ":" + date, body),
      );
      logged("day_saved");
      return {};
    }
    if (action === "GET /notifications") {
      user();
      return all(
        "SELECT id,request,kind,seen,created FROM notifications WHERE owner=? ORDER BY created DESC",
        id,
      );
    }
    const notification = path.match(/^\/notifications\/([a-f0-9-]+)\/read$/);
    if (notification && method === "POST") {
      user();
      ensure(
        run(
          "UPDATE notifications SET seen=1 WHERE owner=? AND id=?",
          id,
          notification[1],
        ).changes,
        404,
        "not_found",
      );
      return {};
    }
    if (action === "GET /requests") {
      logged("queue_read");
      const cols =
        "SELECT id,status,version,created,reviewer, EXISTS(SELECT 1 FROM clarifications WHERE request=requests.id AND answered IS NULL) AS clarificationPending, COALESCE((SELECT ordinal FROM opinions WHERE request=requests.id),1) AS opinionNumber FROM requests";
      if (role === "admin") return all(cols);
      if (role === "user")
        return all(cols + " WHERE owner=? ORDER BY created DESC", id);
      return all(
        cols +
          " WHERE reviewer=? AND reviewer IN (SELECT id FROM dermatologists WHERE credential_state IN ('verified','demo'))",
        id,
      );
    }
    const match = path.match(
      /^\/requests\/([a-f0-9-]+)(?:\/(assign|information|respond|complete|photos|opinions|clarify|reply))?$/,
    );
    const req = match && get("SELECT * FROM requests WHERE id=?", match[1]);
    if (match && !req) missing();
    const op = match?.[2];
    if (
      action === "POST /requests" ||
      (method === "POST" && op === "respond")
    ) {
      if (req) {
        user();
        readable(req);
      }
      const c = consent();
      fields(body, req ? ["version", "questionnaire"] : ["questionnaire"]);
      if (req) {
        ensure(
          req.status === "information_requested" &&
            body.version === req.version,
          409,
          "stale_case",
        );
      }
      const q = questionnaire(body.questionnaire);
      const key = randomUUID(),
        pref = effectivePreferences(id, q);
      const data = engine.generate({
        questionnaire: q,
        preferences: pref,
        firstName: own().name,
      });
      ensure(data.stage === "preliminary", 500, "invalid_engine");
      run(
        "INSERT INTO questionnaires VALUES(?,?,?,?,?)",
        key,
        id,
        seal("questionnaire:" + key, q),
        now,
        c.version,
      );
      const next = {
        id: req?.id ?? randomUUID(),
        version: (req?.version ?? 0) + 1,
        owner: id,
      };
      if (req)
        run("DELETE FROM photos WHERE questionnaire=?", req.questionnaire);
      if (req)
        run(
          "UPDATE requests SET questionnaire=?,version=?,status='assigned' WHERE id=?",
          key,
          next.version,
          req.id,
        );
      else
        run(
          "INSERT INTO requests VALUES(?,?,?,NULL,'pending',1,?)",
          next.id,
          id,
          key,
          now,
        );
      report(next, "preliminary", { ...data, preferences: pref });
      change(next, req ? "responded" : "submitted", { questionnaire: key });
      run("DELETE FROM drafts WHERE owner=?", id);
      return { id: next.id, version: next.version, report: data };
    }
    if (!req) missing();
    const opinion = get(
      "SELECT ordinal,context,consent_at FROM opinions WHERE request=?",
      req.id,
    );
    if (op === "opinions" && ["GET", "POST"].includes(method)) {
      user();
      readable(req);
      return independent({
        db,
        req,
        method,
        body,
        now,
        engine,
        firstName: own().name,
        effectivePreferences,
        consentVersion: consent().version,
        report,
        change,
      });
    }
    if (method === "POST" && (op === "clarify" || op === "reply")) {
      readable(req);
      if (op === "reply") assigned(req);
      else consent();
      return clarify({ db, req, body, now, reply: op === "reply", change });
    }
    if (opinion && ["assign", "photos"].includes(op)) missing();
    if (op === "assign" && method === "POST") {
      requireRole("admin");
      fields(body, ["version", "reviewer"]);
      ensure(
        req.version === body.version &&
          ["pending", "assigned"].includes(req.status),
        409,
        "stale_case",
      );
      ensure(
        text(body.reviewer, 80) &&
          get(
            "SELECT 1 FROM dermatologists WHERE id=? AND credential_state IN('demo','verified')",
            body.reviewer,
          ),
      );
      run(
        "UPDATE requests SET reviewer=?,version=version+1,status='assigned' WHERE id=?",
        body.reviewer,
        req.id,
      );
      change({ ...req, version: req.version + 1 }, "assigned", {
        reviewer: body.reviewer,
      });
      return { version: req.version + 1 };
    }
    readable(req);
    const query = get(
      "SELECT data FROM questionnaires WHERE id=?",
      req.questionnaire,
    );
    const q = open("questionnaire:" + req.questionnaire, query.data);
    if (op === "photos") {
      const key = req.questionnaire;
      if (method === "DELETE") {
        user();
        run("DELETE FROM photos WHERE questionnaire=?", key);
        logged("photos_removed", req.id);
        return {};
      }
      if (method === "POST") {
        ensure(
          consent().photos && req.status !== "reviewed",
          403,
          "photo_consent_required",
        );
        fields(body, ["fixture"]);
        ensure(body.fixture === "synthetic-demo");
        ensure(
          get("SELECT count(*) AS n FROM photos WHERE questionnaire=?", key).n <
            3,
          409,
          "limit",
        );
        const photo = randomUUID();
        run(
          "INSERT INTO photos VALUES(?,?,?,?)",
          photo,
          key,
          seal("photo:" + photo, readFileSync(fixture).toString("base64")),
          now + 86400000,
        );
        logged("photo_added", req.id);
        return { id: photo };
      }
      if (method === "GET") {
        logged("photos_read", req.id);
        return all(
          "SELECT * FROM photos WHERE questionnaire=? AND expires>?",
          key,
          now,
        ).map((x) => ({
          id: x.id,
          expires: x.expires,
          webp: open("photo:" + x.id, x.data),
        }));
      }
      missing();
    }
    const reports = all(
      "SELECT * FROM reports WHERE request=? ORDER BY version DESC",
      req.id,
    ).map((x) => ({ ...x, data: open("report:" + x.id, x.data) }));
    if (method === "GET" && !op) {
      logged("case_read", req.id);
      return {
        ...req,
        opinion: opinion
          ? {
              number: opinion.ordinal,
              consentAt: opinion.consent_at,
              ...open("opinion:" + req.id, opinion.context),
            }
          : null,
        clarifications: all(
          "SELECT * FROM clarifications WHERE request=? ORDER BY created",
          req.id,
        ).map((c) => ({
          created: c.created,
          answered: c.answered,
          question: open("question:" + c.id, c.question),
          reply: c.reply ? open("reply:" + c.id, c.reply) : null,
        })),
        answers: q,
        reports,
        history: all(
          "SELECT * FROM review_history WHERE request=? ORDER BY version",
          req.id,
        ).map((x) => ({
          ...x,
          detail: open("history:" + req.id + ":" + x.version, x.detail),
        })),
      };
    }
    assigned(req);
    ensure(
      req.status === "assigned" && req.version === body.version,
      409,
      "stale_case",
    );
    const next = { ...req, version: req.version + 1 };
    if (method === "POST" && op === "information") {
      fields(body, ["version", "question"]);
      ensure(text(body.question));
      run(
        "UPDATE requests SET status='information_requested',version=? WHERE id=?",
        next.version,
        req.id,
      );
      change(next, "information_requested", { question: body.question });
      return { version: next.version };
    }
    if (method === "POST" && op === "complete") {
      const original = reports[0].data;
      ensure(
        JSON.stringify(original.preferences) ===
          JSON.stringify(effectivePreferences(req.owner, q)),
        409,
        "preferences_changed",
      );
      feedback(body, original);
      const updated = {
        ...original,
        stage: "reviewed",
        ...reviewedPlan(q, original, body.steps),
        note: body.note,
        guidance: body.guidance,
      };
      report(next, "reviewed", updated);
      run(
        "UPDATE requests SET status='reviewed',version=? WHERE id=?",
        next.version,
        req.id,
      );
      run(
        "DELETE FROM photos WHERE questionnaire IN (SELECT id FROM questionnaires WHERE owner=? AND id=?)",
        req.owner,
        req.questionnaire,
      );
      change(next, opinion ? "opinion_reviewed" : "reviewed", {
        reportVersion: next.version,
      });
      return { version: next.version };
    }
    missing();
  };
}
