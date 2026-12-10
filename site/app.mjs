import { readDirectorySelection } from "./directory.mjs";
import { inspectSequence, rangeText, sequenceSpec } from "./sequence.mjs";
import { sample, sampleFiles } from "./example.mjs";

const byId = id => document.getElementById(id);
const controls = ["pattern", "start", "end"];
const labels = {
  en: {
    intro: "Find the gaps in a render before it reaches the edit.", caption: "Gate study / frame 1005",
    source: "Inspect a sequence", pick: "Open folder", example: "Load example", pattern: "Filename pattern",
    start: "First frame", end: "Last frame", privacy: "Only names and sizes are read, inside this browser. Subfolders are skipped.",
    inspection: "Inspection", present: "Present", missing: "Missing", empty: "Zero bytes", argument: "Blender frame argument (-f)",
    copy: "Copy", save: "Download JSON", feedback: "Report a sequence problem", demo: "Example / interrupted render",
    none: "None", ready: "All frames present", repair: n => n + (n === 1 ? " frame to repair" : " frames to repair"),
    copied: "Copied", select: "Select and copy the frame list.", folder: "Folder", emptyFolder: "Selected folder / no files", pickedFiles: "Selected files", invalid: "Check the pattern and frame range.",
  },
  zh: {
    intro: "在序列交给剪辑之前，找出漏掉的帧。", caption: "光门习作 / 第 1005 帧",
    source: "检查序列", pick: "选择文件夹", example: "载入示例", pattern: "文件名格式",
    start: "起始帧", end: "结束帧", privacy: "浏览器只在本机读取文件名和大小，跳过子目录。",
    inspection: "检查结果", present: "已存在", missing: "缺失", empty: "零字节", argument: "Blender 补帧参数 (-f)",
    copy: "复制", save: "下载 JSON", feedback: "报告序列问题", demo: "示例 / 中断的渲染",
    none: "无", ready: "每帧均有非空文件", repair: n => n + " 帧需要补渲",
    copied: "已复制", select: "请选中并复制帧范围。", folder: "目录", emptyFolder: "所选目录 / 没有文件", pickedFiles: "已选文件", invalid: "请检查文件名格式和帧范围。",
  },
};
let lang = new URL(location.href).searchParams.get("lang") === "zh" ? "zh" : "en";
let folder = null, files = sampleFiles, report = null;
function drawStrip(r) {
  const total = r.counts.expected;
  const bins = Math.min(64, total);
  const marks = new Uint8Array(bins);
  function mark(ranges, value) {
    for (const [a, b] of ranges) {
      const lo = Math.floor((a - r.start) * bins / total);
      const hi = Math.floor((b - r.start) * bins / total);
      for (let i = lo; i <= hi; i++) marks[i] = Math.max(marks[i], value);
    }
  }
  mark(r.empty, 1);
  mark(r.missing, 2);
  byId("strip").replaceChildren(...Array.from(marks, value => {
    const cell = document.createElement("i");
    cell.className = ["present", "empty", "missing"][value];
    return cell;
  }));
}
function run() {
  const t = labels[lang];
  let sourceLabel = t.demo;
  if (folder !== null) {
    if (folder) sourceLabel = t.folder + " / " + folder;
    else sourceLabel = files.length ? t.pickedFiles : t.emptyFolder;
  }
  byId("source-name").textContent = sourceLabel;
  byId("copied").textContent = "";
  try {
    const spec = sequenceSpec(...controls.map(id => byId(id).value));
    report = inspectSequence(spec, files);
    byId("error").hidden = true;
    byId("report").hidden = false;
    byId("range").textContent = report.start + "–" + report.end;
    const bad = report.counts.missing + report.counts.empty;
    byId("verdict").textContent = bad ? t.repair(bad) : t.ready;
    drawStrip(report);
    for (const field of ["missing", "empty"]) byId(field).textContent = rangeText(report[field]) || t.none;
    byId("frames").value = report.blenderFrames;
    byId("copy").disabled = !bad;
  } catch (error) {
    report = null;
    byId("range").textContent = "";
    byId("report").hidden = true;
    byId("error").textContent = (lang === "zh" ? t.invalid + " " : "") + error.message;
    byId("error").hidden = false;
  }
}
function translate() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.querySelectorAll("[data-copy]").forEach(el => { el.textContent = labels[lang][el.dataset.copy]; });
  byId("language").textContent = lang === "en" ? "中文" : "English";
  byId("files").setAttribute("aria-label", labels[lang].pick);
  byId("docs").href = "https://github.com/yct8964-web/frame-ledger" + (lang === "zh" ? "/blob/main/README.zh-CN.md" : "");
  run();
}
byId("language").onclick = () => {
  lang = lang === "zh" ? "en" : "zh";
  const url = new URL(location.href);
  if (lang === "zh") url.searchParams.set("lang", "zh"); else url.searchParams.delete("lang");
  history.replaceState(null, "", url);
  translate();
};
byId("files").onchange = event => {
  const selected = readDirectorySelection(event.target.files);
  folder = selected.name;
  files = selected.files;
  run();
};
byId("demo").onclick = () => {
  folder = null;
  files = sampleFiles;
  byId("files").value = "";
  for (const id of controls) byId(id).value = sample[id];
  run();
};
for (const id of controls) byId(id).addEventListener("input", run);
byId("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(report.blenderFrames);
    byId("copied").textContent = labels[lang].copied;
  } catch {
    byId("frames").select();
    byId("copied").textContent = labels[lang].select;
  }
};
byId("save").onclick = () => {
  const blob = new Blob([JSON.stringify(report, null, 2) + "\n"], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "frame-ledger.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
translate();
