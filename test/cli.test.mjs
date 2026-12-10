import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../bin/frame-ledger.mjs", import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });
const opts = ["--pattern", "s#.png", "--start", "1", "--end", "3", "--json"];
test("CLI checks actual files, skips subdirectories and returns structured status", t => {
  const dir = mkdtempSync(join(tmpdir(), "frame-ledger-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "s1.png"), "x");
  writeFileSync(join(dir, "s2.png"), "");
  mkdirSync(join(dir, "other"));
  writeFileSync(join(dir, "other", "s3.png"), "x");
  const bad = run(dir, ...opts);
  assert.equal(bad.status, 1);
  assert.deepEqual(JSON.parse(bad.stdout).counts, { expected: 3, present: 1, missing: 1, empty: 1 });
  writeFileSync(join(dir, "s2.png"), "fixed");
  writeFileSync(join(dir, "s3.png"), "fixed");
  assert.equal(run(dir, ...opts).status, 0);
});
test("CLI distinguishes input and I/O errors from repair reports", () => {
  for (const args of [[], ["--unknown"], ["--demo", "."], ["--demo", "--start", "3"], ["does-not-exist", ...opts]]) {
    const p = run(...args);
    assert.equal(p.status, 2);
    assert.equal(p.stdout, "");
    assert.ok(p.stderr.length);
  }
});
test("CLI exposes the sample on stdout and help without a project", () => {
  const p = run("--demo", "--json");
  assert.equal(p.status, 1);
  assert.equal(JSON.parse(p.stdout).schemaVersion, 1);
  assert.equal(run("--help").status, 0);
});
