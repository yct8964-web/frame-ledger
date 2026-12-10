#!/usr/bin/env node
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { inspectSequence, rangeText, sequenceSpec } from "../site/sequence.mjs";
import { sample, sampleFiles } from "../site/example.mjs";

const help = `Frame Ledger — inspect one image sequence by filename and byte size.

  frame-ledger DIR --pattern 'gate_####.png' --start 1001 --end 1024 [--json]
  frame-ledger --demo [--json]

The range is inclusive. A # group gives the minimum frame-number width.
Only regular files in DIR are checked. Exit 0 = complete, 1 = frames to repair,
2 = invalid input or I/O error. --json prints a versioned report to stdout.`;

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      pattern: { type: "string" }, start: { type: "string" }, end: { type: "string" },
      json: { type: "boolean" }, demo: { type: "boolean" }, help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(help);
  } else {
    const hasSpec = ["pattern", "start", "end"].some(key => values[key] !== undefined);
    if (values.demo ? positionals.length || hasSpec : positionals.length !== 1) throw new Error(help);
    const { pattern, start, end } = values.demo ? sample : values;
    const spec = sequenceSpec(pattern, start, end);
    const files = [];
    if (values.demo) files.push(...sampleFiles);
    else {
      const dir = positionals[0];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isFile() || spec.frameOf(entry.name) === null) continue;
        const info = statSync(join(dir, entry.name), { throwIfNoEntry: false });
        if (info?.isFile()) files.push({ name: entry.name, size: info.size });
      }
    }
    const report = inspectSequence(spec, files);
    if (values.json) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(report.pattern + "  [" + report.start + "–" + report.end + "]");
      console.log("Present " + report.counts.present + " / " + report.counts.expected);
      console.log("Missing: " + (rangeText(report.missing) || "none"));
      console.log("Zero bytes: " + (rangeText(report.empty) || "none"));
      if (report.blenderFrames) console.log("Blender -f: " + report.blenderFrames);
    }
    process.exitCode = report.status === "complete" ? 0 : 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
