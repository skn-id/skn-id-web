import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { storage } from "./store.mjs";
import { api } from "./http.mjs";
process.umask(0o077);
const { SKN_ENV, SKN_DATA_KEY, SKN_DATA_DIR, SKN_PORT } = process.env;
if (SKN_ENV !== "development" || process.env.NODE_ENV === "production")
  throw Error("Only isolated development mode is enabled");
if (!SKN_DATA_DIR || !/^[0-9a-fA-F]{64}$/.test(SKN_DATA_KEY || ""))
  throw Error(
    "Configure a private data directory and a random 32-byte hexadecimal data key",
  );
const root = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
mkdirSync(resolve(SKN_DATA_DIR), { recursive: true, mode: 0o700 });
const dir = realpathSync(SKN_DATA_DIR);
if (dir === root || dir.startsWith(root + "/"))
  throw Error("Keep API data outside the Vite root");
const db = storage(join(dir, "demo.sqlite"), Buffer.from(SKN_DATA_KEY, "hex"));
db.tx(() => db.prune());
if (process.argv[2] === "session") {
  const role = process.argv[3];
  if (!["user", "dermatologist", "admin"].includes(role))
    throw Error("Specify a demo role");
  const id = db.tx(() => {
    const subject = process.argv[4] || db.provision(role, "Demo " + role);
    if (!db.get("SELECT id FROM accounts WHERE id=? AND role=?", subject, role))
      throw Error("Unknown local identity");
    writeFileSync(join(dir, subject + ".token"), db.issue(subject), {
      mode: 0o600,
    });
    db.audit(subject, "local_session", subject);
    return subject;
  });
  console.log("Local subject", id, "· session saved in private data directory");
  db.close();
} else {
  const port = Number(SKN_PORT || 4174);
  if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw Error("Invalid port");
  const server = api(db);
  server.listen(port, "127.0.0.1", () =>
    console.log("Local fictional API on 127.0.0.1", port),
  );
  const sweep = setInterval(() => db.tx(() => db.prune()), 3600000);
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => {
      clearInterval(sweep);
      server.close(() => db.close());
    });
}
