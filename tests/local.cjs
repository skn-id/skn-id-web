// Confine browser tests to the local preview. Keep captures out of the web root.
const { mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

const port = process.env.SKN_TEST_PORT || "4173";
if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535)
  throw new Error("SKN_TEST_PORT must be a valid local port");

let directory;
exports.origin = "http://127.0.0.1:" + port;
exports.capture = (prefix) => {
  directory ??= mkdtempSync(join(tmpdir(), "skn-captures-"));
  return join(directory, prefix);
};
