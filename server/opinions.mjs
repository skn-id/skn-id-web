import { publicClinician } from "../domain/clinicians.ts";
import { randomUUID } from "node:crypto";
import { quote } from "../domain/opinions.ts";
import { ensure, fields, string, text } from "./validate.mjs";

export function independent({
  db,
  req,
  method,
  body,
  now,
  engine,
  firstName,
  effectivePreferences,
  consentVersion,
  report,
  change,
}) {
  const { get, all, run, seal, open } = db;
  ensure(
    req.status === "reviewed" &&
      !get("SELECT 1 FROM opinions WHERE request=?", req.id),
    409,
    "original_review_required",
  );
  const entries = all(
    `SELECT r.id,r.reviewer,r.status,r.created,r.version,d.public_profile,
 coalesce(o.ordinal,1) AS number,coalesce(o.fee_inr,0) AS fee,p.created AS reviewed
 FROM requests r JOIN dermatologists d ON d.id=r.reviewer
 LEFT JOIN opinions o ON o.request=r.id
 LEFT JOIN reports p ON p.request=r.id AND p.stage='reviewed'
 WHERE r.owner=? AND (r.id=? OR o.original=?) ORDER BY number`,
    req.owner,
    req.id,
    req.id,
  );
  const number = entries.length + 1,
    offer = quote(number);
  const pending = entries.some((e) => e.status !== "reviewed");
  if (method === "GET") {
    db.audit(req.owner, "opinions_read", req.id);
    return {
      entries: entries.map(({ public_profile, ...item }) => ({
        ...item,
        profile: publicClinician(public_profile),
      })),
      next: pending ? null : { number, ...offer },
    };
  }
  ensure(!pending, 409, "opinion_pending");
  fields(body, [
    "number",
    "consent",
    "reason",
    "questions",
    "priceINR",
    "simulatePayment",
  ]);
  ensure(body.consent === true, 403, "sharing_consent_required");
  ensure(
    body.number === number && body.priceINR === offer.priceINR,
    409,
    "quote_changed",
  );
  ensure(
    body.simulatePayment === true,
    422,
    "simulation_confirmation_required",
  );
  ensure(string(body.reason ?? "", 1000) && string(body.questions ?? "", 1000));
  const reviewer = get(
    `SELECT id FROM dermatologists WHERE credential_state IN('verified','demo') AND id<>? AND id NOT IN (SELECT reviewer FROM opinions WHERE original=?) ORDER BY id LIMIT 1`,
    req.reviewer,
    req.id,
  )?.id;
  ensure(reviewer, 409, "no_independent_reviewer");
  const q = open(
    "questionnaire:" + req.questionnaire,
    get("SELECT data FROM questionnaires WHERE id=?", req.questionnaire).data,
  );
  const preferences = effectivePreferences(req.owner, q);
  const result = engine.generate({ questionnaire: q, preferences, firstName });
  ensure(result.stage === "preliminary", 500, "invalid_engine");
  const id = randomUUID(),
    snapshot = randomUUID(),
    next = { id, version: 1, owner: req.owner };
  run(
    "INSERT INTO questionnaires VALUES(?,?,?,?,?)",
    snapshot,
    req.owner,
    seal("questionnaire:" + snapshot, q),
    now,
    consentVersion,
  );
  run(
    "INSERT INTO requests VALUES(?,?,?,?,'assigned',1,?)",
    id,
    req.owner,
    snapshot,
    reviewer,
    now,
  );
  run(
    "INSERT INTO opinions VALUES(?,?,?,?,?,?,?)",
    id,
    req.id,
    number,
    reviewer,
    now,
    offer.priceINR,
    seal("opinion:" + id, {
      reason: body.reason ?? "",
      questions: body.questions ?? "",
      offer,
    }),
  );
  report(next, "preliminary", { ...result, preferences });
  change(next, "opinion_assigned", { number, reviewer });
  return { id, version: 1, number, reviewer, status: "assigned", ...offer };
}

export function clarify({ db, req, body, now, reply, change }) {
  const { get, run, seal } = db;
  fields(body, ["version", "message"]);
  ensure(text(body.message, 1000));
  ensure(
    req.status === "reviewed" && req.version === body.version,
    409,
    "stale_case",
  );
  const pending = get(
    "SELECT id FROM clarifications WHERE request=? AND answered IS NULL",
    req.id,
  );
  ensure(!!pending === reply, 409, "clarification_state");
  const key = pending?.id ?? randomUUID();
  if (reply)
    run(
      "UPDATE clarifications SET reply=?,answered=? WHERE id=?",
      seal("reply:" + key, body.message),
      now,
      key,
    );
  else
    run(
      "INSERT INTO clarifications VALUES(?,?,?,?,NULL,NULL)",
      key,
      req.id,
      seal("question:" + key, body.message),
      now,
    );
  const next = { ...req, version: req.version + 1 };
  run("UPDATE requests SET version=? WHERE id=?", next.version, req.id);
  change(next, reply ? "clarification_answered" : "clarification_requested", {
    id: key,
  });
  return { version: next.version };
}
