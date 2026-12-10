const maxFrame = 1_000_000;
const maxLength = 100_000;

function frameNumber(value, label) {
  if (!/^[0-9]+$/.test(String(value))) throw new Error(label + " must be a whole number.");
  const frame = Number(value);
  if (!Number.isSafeInteger(frame) || frame < 1 || frame > maxFrame) {
    throw new Error(label + " must be between 1 and 1,000,000.");
  }
  return frame;
}

export function sequenceSpec(pattern, first, last) {
  if (typeof pattern !== "string" || /[/\\\u0000-\u001f]/.test(pattern)) {
    throw new Error("Use a filename pattern without a directory.");
  }
  const match = /^([^#]*)(#{1,8})([^#]*)$/.exec(pattern);
  if (!match) throw new Error("Use one group of 1 to 8 # characters, such as gate_####.png.");
  const start = frameNumber(first, "Start");
  const end = frameNumber(last, "End");
  if (end < start) throw new Error("End must be at least Start.");
  if (end - start + 1 > maxLength) throw new Error("Check at most 100,000 frames at once.");
  const [, prefix, hashes, suffix] = match;
  return {
    pattern, start, end,
    frameOf(name) {
      if (!name.startsWith(prefix) || !name.endsWith(suffix)) return null;
      const digits = name.slice(prefix.length, name.length - suffix.length);
      if (!/^\d+$/.test(digits)) return null;
      const n = Number(digits);
      if (n < start || n > end || String(n).padStart(hashes.length, "0") !== digits) return null;
      return n;
    },
  };
}

function append(ranges, frame) {
  const previous = ranges[ranges.length - 1];
  if (previous && previous[1] + 1 === frame) previous[1] = frame;
  else ranges.push([frame, frame]);
}

export function rangeText(ranges, separator = "–", joiner = ", ") {
  return ranges.map(([a, b]) => a === b ? String(a) : a + separator + b).join(joiner);
}

export function inspectSequence(spec, files) {
  const sizes = new Map();
  for (const { name, size } of files) {
    const frame = spec.frameOf(name);
    if (frame === null) continue;
    if (!Number.isSafeInteger(size) || size < 0) throw new Error("Invalid file size for frame " + frame);
    if (sizes.has(frame)) throw new Error("Read one directory at a time. Duplicate frame " + frame);
    sizes.set(frame, size);
  }
  const counts = { expected: spec.end - spec.start + 1, present: 0, missing: 0, empty: 0 };
  const missing = [], empty = [], repair = [];
  for (let frame = spec.start; frame <= spec.end; frame++) {
    const size = sizes.get(frame);
    if (size > 0) {
      counts.present++;
      continue;
    }
    const absent = size === undefined;
    counts[absent ? "missing" : "empty"]++;
    append(absent ? missing : empty, frame);
    append(repair, frame);
  }
  return {
    schemaVersion: 1,
    pattern: spec.pattern, start: spec.start, end: spec.end,
    status: repair.length ? "needs_repair" : "complete",
    counts, missing, empty, repair, blenderFrames: rangeText(repair, "..", ","),
  };
}
