# Frame Ledger

[简体中文](README.zh-CN.md) · [Open the inspector](https://yct8964-web.github.io/frame-ledger/) · [Blender test record](examples/verification/README.md)

Before a sequence goes to editorial, check that every expected frame has a non-empty file. Frame Ledger finds holes and zero-byte placeholders, including at either end of the shot. It produces the frame argument Blender can render and a JSON report a video agent can read.

![Frame Ledger inspecting an interrupted render and the repaired sequence](media/demo.gif)

## Try it in a minute

**In a browser.** Open the inspector. The example expects 24 frames. Frames 1010–1012 are missing and frame 1018 is empty. Choose **Open folder**, enter your filename pattern and set the first and last expected frame. The strip updates as you type. Use **Copy** for the Blender list or **Download JSON** for the full report. The page reads names and sizes locally. Only the selected folder's direct children enter the report.

To try an actual folder, unzip the [six-frame Blender sample](https://github.com/yct8964-web/frame-ledger/releases/download/v1.0.0/frame-ledger-gate-sample.zip). Scan `interrupted` with `gate_####.png` and bounds 1001–1006, then scan `recovered` with the same settings.

**In a terminal.** Clone the repository and use Node.js 22 or later. The CLI and web app share one inspection module. The example runs without packages, credentials or footage.

```sh
git clone https://github.com/yct8964-web/frame-ledger.git
cd frame-ledger
node bin/frame-ledger.mjs --demo
```

```text
gate_####.png  [1001–1024]
Present 20 / 24
Missing: 1010–1012
Zero bytes: 1018
Blender -f: 1010..1012,1018
```

## Inspect your render

```sh
node bin/frame-ledger.mjs ./renders --pattern 'shot_####.exr' --start 1001 --end 1120 --json
```

Use exactly one group of 1–8 hashes for the minimum width. Matching is case-sensitive and literal, including prefixes, suffixes and extension. For example, `plate_##_left.exr` accepts `plate_07_left.exr` and `plate_100_left.exr`. Choose an inclusive positive range of up to 100,000 frames within 1–1,000,000. The CLI checks regular files at one directory level. Directories and symlinks are skipped.

| Exit | Meaning | Agent action |
| --- | --- | --- |
| 0 | Every expected file has at least one byte | Continue to image decoding or editorial QA |
| 1 | At least one frame is missing or empty | Read `missing`, `empty` and `blenderFrames` |
| 2 | Input or filesystem error | Read the diagnostic on stderr |

Report version 1 uses inclusive `[first, last]` pairs for `missing`, `empty` and their union `repair`. It checks filenames and byte sizes. Pixel corruption, black frames, colour management and artistic approval require a decode or review pass.

## Recover only the flagged frames

Copy the **Blender frame argument** into the final `-f` position. For the included example the command below writes the repair into a separate directory next to the scene. Match the scene's image output format to the sequence. Adjacent periods denote an inclusive range in Blender's CLI.

```sh
blender -b scene.blend -o '//repair/gate_####' -f 1010..1012,1018
```

Review the repair files and place them in the sequence, then repeat the same scan. The [original procedural Blender scene](examples/gate-study.py) and [six-frame recovery record](examples/verification/README.md) give a reproducible small example.

## Develop and report a case

Run `npm test` for the core and real-filesystem CLI tests. Serve the browser version locally with `python3 -m http.server 8000 --directory site` and open `http://localhost:8000`. For a filename that the inspector misclassifies, share the pattern, expected range, anonymized names, sizes and observed output. [Report a sequence](https://github.com/yct8964-web/frame-ledger/issues/new?template=sequence.yml) · [MIT license](LICENSE)
