# Frame Ledger 渲染序列检查器

[English](README.md) · [在线体验](https://yct8964-web.github.io/frame-ledger/?lang=zh) · [Blender 实测记录](examples/verification/README.md)

渲染中断后，文件夹里有时会留下占了帧号的零字节文件。给 Frame Ledger 指定文件名格式和完整帧段，它会分别列出缺帧、空文件，以及 Blender 能直接读取的补帧范围。视频 Agent 也可以通过 JSON 和退出码判断能否交付。

![从中断的渲染到补帧完成的真实浏览器操作](media/demo.gif)

## 一分钟上手

**网页。** 打开在线体验，内置示例共 24 帧，1010–1012 缺失，1018 为零字节。点击「选择文件夹」，填入文件名格式和起止帧，结果随输入更新。「复制」取得 Blender 参数，「下载 JSON」保存完整记录。浏览器在本机读取文件名和大小，只处理所选目录的直属文件。

也可以下载[六帧 Blender 样片](https://github.com/yct8964-web/frame-ledger/releases/download/v1.0.0/frame-ledger-gate-sample.zip)并解压。选择 `interrupted` 文件夹，使用 `gate_####.png` 和 1001–1006 帧段。然后选择 `recovered` 目录，比较补渲前后的结果。

**命令行。** 安装 Node.js 22 或更高版本，克隆后即可运行。示例无需安装项目依赖。

```sh
git clone https://github.com/yct8964-web/frame-ledger.git
cd frame-ledger
node bin/frame-ledger.mjs --demo
```

示例输出应包含 `Present 20 / 24` 和 `Blender -f: 1010..1012,1018`，退出码为 1，表示发现待补帧。

## 扫描自己的渲染目录

```sh
node bin/frame-ledger.mjs ./renders --pattern 'shot_####.exr' --start 1001 --end 1120 --json
```

文件名中用一组 1–8 个 `#` 指定最少编号位数。匹配区分大小写，前缀、后缀、扩展名均按字面比较。`plate_##_left.exr` 可匹配 `plate_07_left.exr` 和 `plate_100_left.exr`。帧号范围为 1–1,000,000，单次至多检查 100,000 帧，首尾均计入。命令行跳过子目录和符号链接。

| 退出码 | 含义 | 后续操作 |
| --- | --- | --- |
| 0 | 每一帧都有非空文件 | 可进入解码、画面检查 |
| 1 | 有缺帧或空文件 | 查看 `missing`、`empty` 与 `blenderFrames` |
| 2 | 参数或文件系统错误 | 读取标准错误信息 |

版本 1 的 JSON 用闭区间 `[起始帧, 结束帧]` 表示缺帧、空文件及两者的并集 `repair`。黑帧、非空损坏文件、色彩和画面内容仍需解码或人工检查。

## 用 Blender 补回指定帧

将网页或命令行给出的范围放到命令最后的 `-f` 后面。以下命令把补渲文件输出到场景旁边的独立目录。请先核对场景内设置的图片格式。

```sh
blender -b scene.blend -o '//repair/gate_####' -f 1010..1012,1018
```

复核补出的文件，放回目标序列，再用同一组参数复扫。[原创 Blender 场景生成脚本](examples/gate-study.py)和[六帧实测记录](examples/verification/README.md)可用来复现整个过程。

运行 `npm test` 可复验核心逻辑和命令行。运行 `python3 -m http.server 8000 --directory site` 后访问 `http://localhost:8000` 可在本机使用网页。[提交可复现的序列问题](https://github.com/yct8964-web/frame-ledger/issues/new?template=sequence.yml) · [MIT 许可](LICENSE)
