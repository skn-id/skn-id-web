import { createServer } from "node:http";
import { service } from "./service.mjs";
import { object, ApiError, ensure } from "./validate.mjs";

export function api(db, engine) {
  const handle = service(db, engine);
  const server = createServer(
    { requestTimeout: 10000, headersTimeout: 5000, maxHeaderSize: 8192 },
    async (req, res) => {
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'none'; frame-ancestors 'none'",
      );
      let actor;
      try {
        ensure(
          req.headers.host === "127.0.0.1:" + server.address().port &&
            !req.headers.origin,
          403,
          "local_only",
        );
        ensure(/^\/v1\/[a-z0-9/-]{1,140}$/.test(req.url), 404, "not_found");
        const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(
          req.headers.authorization || "",
        )?.[1];
        ensure(token, 401, "unauthorized");
        let size = 0;
        const chunks = [];
        for await (const chunk of req) {
          size += chunk.length;
          ensure(size <= 65536, 413, "payload_too_large");
          chunks.push(chunk);
        }
        let body = {};
        if (size) {
          ensure(
            req.headers["content-type"]?.split(";")[0] === "application/json",
            415,
            "json_required",
          );
          try {
            body = JSON.parse(Buffer.concat(chunks).toString());
          } catch {
            throw new ApiError(400, "invalid_json");
          }
          ensure(object(body), 400, "invalid_json");
        }
        actor = db.authenticate(token);
        ensure(actor, 401, "unauthorized");
        const result = db.tx(() =>
          handle(actor, req.method, req.url.slice(3), body),
        );
        res.end(JSON.stringify(result));
      } catch (e) {
        const status = e instanceof ApiError ? e.status : 500;
        try {
          db.audit(actor?.id ?? null, "request", null, "denied_" + status);
        } catch {}
        res.writeHead(status).end(
          JSON.stringify({
            error: status === 500 ? "internal_error" : e.message,
          }),
        );
      }
    },
  );
  return server;
}
