import { demoProfile } from "../domain/clinicians.ts";
import { indiaDay } from "../domain/india.ts";
import { DatabaseSync } from "node:sqlite";
import {
  randomUUID,
  randomBytes,
  createCipheriv,
  createDecipheriv,
  createHash,
} from "node:crypto";
import { readFileSync } from "node:fs";
import { products } from "../domain/mock.ts";
import { benefitMap } from "../domain/benefits.ts";
import { rankedListings, lowestPrice, ratings } from "../domain/sources.ts";

export function storage(path, key) {
  if (!Buffer.isBuffer(key) || key.length !== 32)
    throw Error("Supply a 32-byte data key");
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA busy_timeout=3000; PRAGMA temp_store=MEMORY;",
  );
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  function tx(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  function seal(context, data) {
    const nonce = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", key, nonce);
    cipher.setAAD(Buffer.from(context));
    const ciphertext = Buffer.concat([
      cipher.update(JSON.stringify(data), "utf8"),
      cipher.final(),
    ]);
    return Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString(
      "base64",
    );
  }
  function open(context, payload) {
    const bytes = Buffer.from(payload, "base64");
    const cipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
    cipher.setAuthTag(bytes.subarray(12, 28));
    cipher.setAAD(Buffer.from(context));
    return JSON.parse(
      Buffer.concat([
        cipher.update(bytes.subarray(28)),
        cipher.final(),
      ]).toString(),
    );
  }
  const version = get("PRAGMA user_version").user_version;
  if (version > 4) throw Error("Unsupported database version");
  if (!version)
    tx(() => {
      db.exec(
        readFileSync(new URL("./migrations/001.sql", import.meta.url), "utf8"),
      );
      for (const p of products) {
        run(
          "INSERT INTO catalog VALUES (?,?,?,?,?,?,?,?,?,?)",
          p.id,
          p.brand,
          p.name,
          p.category,
          null,
          p.size,
          "/" + p.id + (p.id >= 8 ? ".jpg" : ".webp"),
          "fixture",
          null,
          JSON.stringify({
            partialIngredients: p.ingredients,
            benefits: benefitMap[p.id],
            sampleAttributes: p.attributes,
            verifiedAttributes: [],
          }),
        );
      }
    });
  if (version < 2)
    tx(() =>
      db.exec(
        readFileSync(new URL("./migrations/002.sql", import.meta.url), "utf8"),
      ),
    );
  const existing = get("SELECT id,profile FROM accounts LIMIT 1");
  if (existing) open("account:" + existing.id, existing.profile);
  if (version < 3)
    tx(() => {
      db.exec(
        readFileSync(new URL("./migrations/003.sql", import.meta.url), "utf8"),
      );
      const paise = (n) => (n === null ? null : Math.round(n * 100));
      for (const p of products) {
        if (
          !get(
            "SELECT id FROM catalog WHERE id=? AND provenance='fixture' AND name=? AND size=?",
            p.id,
            p.name,
            p.size,
          )
        )
          continue;
        run(
          "UPDATE catalog SET price_inr=NULL,price_paise=? WHERE id=?",
          paise(lowestPrice(p)),
          p.id,
        );
        run("DELETE FROM sources WHERE product=?", p.id);
        for (const s of rankedListings(p)) {
          const rating = ratings[p.id]?.url === s.url ? ratings[p.id] : null;
          run(
            "INSERT INTO sources VALUES(?,?,?,?,?,NULL,?,?,?,?,?,?,?,?,?)",
            p.id,
            s.store,
            s.url,
            s.verified,
            s.available ? "in_stock" : "out_of_stock",
            rating?.average ?? null,
            rating?.count ?? null,
            rating?.reviews ?? null,
            rating?.url ?? null,
            paise(s.price),
            s.size,
            s.quantity,
            s.shipping ?? null,
            s.note ?? null,
          );
        }
        const r = ratings[p.id];
        if (r && !rankedListings(p).some((s) => s.url === r.url))
          run(
            "INSERT INTO sources(product,retailer,url,availability,rating,rating_count,review_count,review_url) VALUES(?,?,?,'ratings_only',?,?,?,?)",
            p.id,
            "Nykaa",
            r.url,
            r.average,
            r.count,
            r.reviews,
            r.url,
          );
      }
    });
  if (version < 4)
    tx(() =>
      db.exec(
        readFileSync(new URL("./migrations/004.sql", import.meta.url), "utf8"),
      ),
    );
  const hash = (token) => createHash("sha256").update(token).digest("hex");
  function provision(role, name) {
    const id = randomUUID();
    run(
      "INSERT INTO accounts VALUES(?,?,?,?)",
      id,
      role,
      seal("account:" + id, { name }),
      Date.now(),
    );
    if (role === "dermatologist")
      run(
        "INSERT INTO dermatologists VALUES(?,?,?)",
        id,
        "demo",
        JSON.stringify({
          name,
          fictional: true,
          ...demoProfile(name),
        }),
      );
    return id;
  }
  function issue(id, ttl = 1800000) {
    const token = randomBytes(32).toString("base64url");
    run(
      "INSERT INTO sessions VALUES(?,?,?)",
      hash(token),
      id,
      Date.now() + Math.min(ttl, 1800000),
    );
    return token;
  }
  function authenticate(token) {
    return get(
      "SELECT id,role,digest FROM accounts JOIN sessions ON accounts.id=sessions.subject WHERE digest=? AND expires>?",
      hash(token),
      Date.now(),
    );
  }
  function audit(actor, action, id, result = "ok") {
    run(
      "INSERT INTO audit(actor,action,object_id,result,at) VALUES(?,?,?,?,?)",
      actor,
      action,
      id,
      result,
      Date.now(),
    );
  }
  function prune(now = Date.now()) {
    const cut = now - 30 * 86400000;
    run("DELETE FROM sessions WHERE expires<=?", now);
    run("DELETE FROM photos WHERE expires<=?", now);
    run("DELETE FROM drafts WHERE updated<?", cut);
    for (const table of ["routine_days", "checkins"])
      run("DELETE FROM " + table + " WHERE day<=?", indiaDay(cut));
    run("DELETE FROM questionnaires WHERE submitted<?", now - 90 * 86400000);
    run("DELETE FROM audit WHERE at<?", now - 180 * 86400000);
  }
  return {
    run,
    get,
    all,
    tx,
    seal,
    open,
    provision,
    issue,
    authenticate,
    audit,
    prune,
    close: () => db.close(),
  };
}
