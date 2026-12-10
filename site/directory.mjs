// Browsers provide no path or name for an entirely empty directory.
export function readDirectorySelection(fileList) {
  const selected = Array.from(fileList);
  const name = selected[0]?.webkitRelativePath?.split("/")[0] || "";
  const files = selected.filter(file => !file.webkitRelativePath || file.webkitRelativePath.split("/").length === 2);
  return { name, files };
}
