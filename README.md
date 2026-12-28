# 遗迹岛探索
**B2 · 07492　|　Cocos Creator 3.8.8　|　开放世界探索 · 中等　|　单题**

从南岸营地出发，穿过木桥、林地与山峰，找回三枚遗物，最后点亮岛心的日轮祭坛。三处地标没有规定先后顺序。所有场景物件由工程内的 TypeScript 在运行时生成。

## 三种入口

|用途|从解压目录开始|
|---|---|
|先看交付物|直接打开 [Report.html](Report.html)，离线查看验收矩阵、实机截图和证据链接。|
|试玩成品|安装有 Node.js 24 的 Windows 桌面双击 `Play.cmd`。也可运行 `node Play.cjs`，把控制台给出的本机地址在 Edge 中打开。结束时关闭该控制台或按 Ctrl+C。|
|查看起点|运行 `node Play.cjs --starter`。起始版只开放营地走查，不能完成任务。用 Creator 分别打开 [Starter](Starter/) 与 [Reference](Reference/)，入口均为 `assets/Isle.scene`。|

先完整解压。Web 构建需要静态 HTTP 服务，请勿把构建内的 index.html 当作单文件游戏打开。启动器每次仅对本机提供所选的 Web 子目录，游戏不依赖外部下载。建议 1280×720 或更大的桌面显示区域，启用 WebGL 和中文系统字体。

**操作**　WASD 或方向键移动，Shift 奔跑，M 看地图，Esc 收图，靠近自动收集，返回祭坛按 E。R 回营地并保留遗物，落水也会获救。按住 T 至少 1.2 秒完全重置。完成后可再次开始。

## 快速复核

```text
node Tests/verify.cjs
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON Tests/behavior.mjs
```

这两项只需 Node.js 24。首次命令核对清单、冷导入输入和截图。第二项直接加载参考版的规则源码，独立跑 14 个预设场景。做浏览器评分需预备 Edge 和 Playwright 1.62.1，见 [复现环境](Docs/02-Run.md)。依赖到位后运行 `node Tests/reproduce.cjs` 或双击 `Test.cmd`。输出写入新的 isle-results 目录，不改旧证据。

|内容|入口|
|---|---|
|题库输入|[出题原文与 A01–A09](Docs/01-Brief.md) · [起始工程](Starter/) · [输入说明](Docs/03-Task.md)|
|参考答案|[完整工程](Reference/) · [Web Desktop](Web/Reference/) · [起始构建](Web/Starter/)|
|评测|[Agent 路线与评分细则](Docs/04-Agent.md) · [机器判据](Tests/expectations.json) · [单题清单](manifest.json)|
|证据|[验收表](Docs/05-Acceptance.md) · [证据索引](Evidence/index.json) · [设计和试玩迭代](Docs/06-Iteration.md)|
|来源|[授权和依赖](Docs/07-Rights.md) · [许可证](Licenses/) · [脱敏范围](Docs/08-Data.md) · [校验表](SHA256SUMS.txt)|

**数据集分区**　给作答 Agent 的输入限于 `Starter/`、`Docs/01-Brief.md`、`Docs/02-Run.md` 和 `Docs/03-Task.md`。将参考答案、两套预编译构建、测试实现、截图与结果保留在评价侧，避免答案泄漏。机器接入见 manifest.json 的 partitions。
