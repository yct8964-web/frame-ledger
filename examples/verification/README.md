# Six-frame recovery / 六帧补渲验证

Run on 2026-12-11 (Asia/Shanghai) with Blender 5.3.0, Node.js 26.13.0 and the original [Gate study](../gate-study.py). The sequence covered frames 1001 through 1006.

| Stage | Observed |
| --- | --- |
| Before | 1001 and 1005 present, 1002/1004/1006 missing, 1003 zero bytes |
| Command argument emitted by Frame Ledger | `1002..1004,1006` |
| Repair | Blender wrote four PNGs to a separate directory. All four decoded to 960 × 540 pixels. |
| Rescan with the same range | Six present, zero missing, zero empty, exit 0 |

Read the actual reports [before](before.json) and [after](after.json). 中文摘要：首次检查发现 3 个缺帧和 1 个空文件，Blender 按参数渲染 4 张 PNG，各张均解码成功，回填后复扫通过。

## Reproduce in a fresh directory

From the root of a checkout on a POSIX shell with Blender and Node on PATH. The empty placeholder is created in a new example directory.

```sh
blender -b -t 4 -P examples/gate-study.py -- example-render
blender -b example-render/gate.blend -t 4 -f 1001,1005
touch example-render/gate_1003.png
node bin/frame-ledger.mjs example-render --pattern 'gate_####.png' --start 1001 --end 1006 --json
blender -b example-render/gate.blend -t 4 -o '//repair/gate_####' -f 1002..1004,1006
```

The first scan returns exit 1 as expected. Inspect the four fresh PNGs in `example-render/repair`, copy them into `example-render`, then rerun the same scan. It returns 0.
