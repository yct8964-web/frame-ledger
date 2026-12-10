import test from "node:test";
import assert from "node:assert/strict";
import { inspectSequence, rangeText, sequenceSpec } from "../site/sequence.mjs";
import { sample, sampleFiles } from "../site/example.mjs";

const file = (name, size = 3) => ({ name, size });
const single = sequenceSpec("s##.exr", 8, 12);

test("the demo produces distinct evidence and a sorted Blender range", () => {
  const r = inspectSequence(sequenceSpec(sample.pattern, sample.start, sample.end), sampleFiles);
  assert.deepEqual(r.counts, { expected: 24, present: 20, missing: 3, empty: 1 });
  assert.deepEqual(r.missing, [[1010, 1012]]);
  assert.deepEqual(r.empty, [[1018, 1018]]);
  assert.equal(r.blenderFrames, "1010..1012,1018");
});
test("first and last frames are checked against the requested range", () => {
  const r = inspectSequence(single, [file("s09.exr"), file("s10.exr"), file("s11.exr")]);
  assert.deepEqual(r.missing, [[8, 8], [12, 12]]);
});
test("adjacent missing and empty records form one repair interval", () => {
  const r = inspectSequence(single, [file("s09.exr", 0), file("s12.exr")]);
  assert.deepEqual(r.empty, [[9, 9]]);
  assert.equal(r.blenderFrames, "8..11");
});
test("matching honors exact padding, case, literals, and expansion beyond the pad", () => {
  const s = sequenceSpec("a[sh].##_left.EXR", 1, 110);
  assert.equal(s.frameOf("a[sh].01_left.EXR"), 1);
  assert.equal(s.frameOf("a[sh].110_left.EXR"), 110);
  for (const n of ["a[sh].001_left.EXR", "a[sh].1_left.EXR", "a[sh].01_left.exr", "as.01_left.EXR"]) assert.equal(s.frameOf(n), null);
});
test("filename can consist solely of a padded number", () => {
  assert.equal(sequenceSpec("####", 1, 1).frameOf("0001"), 1);
});
test("a complete report is stable under directory enumeration order", () => {
  const files = [8, 9, 10, 11, 12].map(n => file("s" + String(n).padStart(2, "0") + ".exr"));
  const r = inspectSequence(single, files);
  assert.equal(r.status, "complete");
  assert.equal(r.blenderFrames, "");
  assert.deepEqual(inspectSequence(single, files.reverse()), r);
});
test("unrelated files and out-of-range takes do not fill a gap", () => {
  assert.deepEqual(inspectSequence(single, [file("s07.exr"), file("s08.png"), file("s08 copy.exr")]).repair, [[8, 12]]);
});
test("one empty frame at both bounds is represented once", () => {
  const r = inspectSequence(sequenceSpec("#", 1, 1), [file("1", 0)]);
  assert.equal(r.counts.empty, 1);
  assert.equal(r.blenderFrames, "1");
});
test("invalid fields and ranges have actionable input errors", () => {
  for (const p of ["shot.png", "a#b#.png", "../x##", "a\\b##", "#########"]) assert.throws(() => sequenceSpec(p, 1, 5));
  for (const [a,b] of [[0,1],[2,1],[1,100001],[1.2,4],[1,"2e1"],[1,1000001],["",2]]) assert.throws(() => sequenceSpec("#", a, b));
});
test("duplicate entries and invalid metadata are errors", () => {
  assert.throws(() => inspectSequence(single, [file("s08.exr"), file("s08.exr")]), /Duplicate/);
  assert.throws(() => inspectSequence(single, [file("s08.exr", -1)]), /size/);
});
test("a hundred thousand absent frames occupy one interval", () => {
  assert.deepEqual(inspectSequence(sequenceSpec("f#.png", 1, 100000), []).missing, [[1, 100000]]);
  assert.equal(rangeText([[2, 2], [7, 9]]), "2, 7–9");
});
