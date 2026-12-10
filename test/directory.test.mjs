import test from "node:test";
import assert from "node:assert/strict";
import { readDirectorySelection } from "../site/directory.mjs";
import { inspectSequence, sequenceSpec } from "../site/sequence.mjs";

test("selecting an empty directory yields a fresh all-missing report", () => {
  const selection = readDirectorySelection([]);
  assert.equal(selection.name, "");
  const report = inspectSequence(sequenceSpec("gate_####.png", 1001, 1024), selection.files);
  assert.equal(report.counts.missing, 24);
  assert.deepEqual(report.empty, []);
});

test("only direct children enter the scan, even when a subfolder is listed first", () => {
  const top = { name: "s01.png", size: 2, webkitRelativePath: "rushes/s01.png" };
  const nested = { name: "s02.png", size: 2, webkitRelativePath: "rushes/sub/s02.png" };
  assert.deepEqual(readDirectorySelection([nested, top]), { name: "rushes", files: [top] });
  assert.deepEqual(readDirectorySelection([nested]), { name: "rushes", files: [] });
});
