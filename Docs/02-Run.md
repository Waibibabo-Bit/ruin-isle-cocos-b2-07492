# 02　运行与复现

## 环境基线

|层|实际验证环境|用途|
|---|---|---|
|引擎|Windows x64，Cocos Creator 3.8.8，内置 TypeScript 4.9.5|导入、预览、构建及类型检查|
|成品|Web Desktop，Microsoft Edge 159.0.4402.78，WebGL，系统中文字体|键盘游玩。普通启动检查用 1152×720，自动评分用 1280×760，游戏区域 16∶9|
|脚本|Node.js 24.24.0，可使用 Node.js 24 系列内置 TypeScript 类型擦除|本机服务、规则测试、校验、组织复验|
|浏览器评测|Playwright 1.62.1 的 Chromium 接口，使用已安装的 msedge 渠道|只供评测使用。已验证的运行方式为无头 Edge|

编辑器和测试工具由接受方依各自许可自行提供。工程不带缓存、编辑器、浏览器、系统字体或第三方依赖目录。运行已构建版本不需要 Creator 或 Playwright。若机器已有可用静态服务器，也可只将一个 Web 构建目录作为本机站点根目录。

## 从干净的工程还原

1. 保留原件，复制需要的工程到独立可写目录。每个工程根目录应直接包含 package.json、web.json、assets 与 settings。不要把两份工程的 assets 合并。
2. 用 Creator Dashboard 添加工程根目录，指定 3.8.8。首次打开让资源数据库完成导入，打开 assets/Isle.scene。在场景树里可见 Voyage，运行时生成镜头、地形和角色。请用浏览器预览，静态编辑视图不是玩法画面。
3. 构建面板选 Web Desktop，导入工程内 web.json，启动场景为 Isle，只勾选该场景。发布配置关闭 debug 与源码映射，设计分辨率 1280×720。保持 build-templates/web-desktop/style.css 和工程模块设置。
4. 也可在 Windows PowerShell 中从工程根执行下方命令。先将环境变量 COCOS_CREATOR 指向已有 3.8.8 的 CocosCreator.exe。将执行命令的控制台放在工程根目录。
   
```powershell
$project = (Get-Location).Path
$config = Join-Path $project 'web.json'
$argsBuild = @('--project', ('"{0}"' -f $project), '--build', ('"platform=web-desktop;configPath={0}"' -f $config))
$proc = Start-Process -FilePath $env:COCOS_CREATOR -ArgumentList $argsBuild -Wait -PassThru
$proc.ExitCode
```

Creator 命令行本版本的成功退出码为 **36**。同时确认 build/web-desktop/index.html 已生成并能实际进入场景。只核对退出码会漏掉脚本运行时错误。可从编辑器安装目录定位 resources/resources/3d/engine/node_modules/typescript/lib/tsc.js，在已导入副本中执行 `node <tsc.js文件> -p . --noEmit --pretty false`，预期退出 0。详见 [Creator 3.8 命令行说明](https://docs.cocos.com/creator/3.8/manual/en/editor/publish/publish-in-command-line.html)。

## 从交付根目录复验

在可写的解压副本中执行。浏览器项需要能从 Tests 下解析到 playwright 包。已有同版本工具链可通过 NODE_PATH 提供。否则在允许获取开发依赖的评测环境里使用 `npm install --prefix Tests --ignore-scripts --no-audit --no-fund`，直接复用已安装的 Edge，无需下载浏览器。离线评测机应预先准备这两项。测试程序不会自行安装软件。

```text
node Tests/verify.cjs
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON Tests/behavior.mjs
node Tests/launch.cjs run-entry
node Tests/browser.cjs --build Web/Reference --out run-answer
node Tests/browser.cjs --build Web/Starter --out run-input
node Tests/reproduce.cjs run-pair
```

- 校验与规则预期退出 0。launch.cjs 使用真实 Play.cjs 启动两个页面，关闭观察参数，检查本机服务边界、游戏首屏、实际按键及外部请求。
- browser.cjs 从任意指定 Web Desktop 构建目录启动。以相同条件、相同权重分别评判，输出 PNG、输入轨迹和 result.json。正式成品预期退出 0。起始版只应通过启动项，预期退出 1。环境、启动或页面错误会进入 faults 或标作 BLOCKED，故障退出 2。若评测包未安装，Node 会先报缺失模块。
- reproduce.cjs 依次核验、跑规则、普通启动和两次浏览器评分。summary.json 的 baselineReproduced 为 true 才表示两条基线同时复现。每次指定空目录或省略输出目录。不要把这个配对判据用于给新作答评分。新提交只跑 `node Tests/browser.cjs --build <待测构建目录> --out <新目录>`。
- 诊断时先看 faults 和最早一个 FAIL，再用 trace 区间找按键、位置、提示及截图。多项失败可能来自同一个上游断点。若浏览器禁用 WebGL、中文无法显示或测试工具无法启动，先修复评价环境再计分。避免在负载极高的机器上同时构建和评分。
- 地形采用固定种子，规则按有界时间步推进。输入释放时点、动画相位、字体光栅化、构建缓存和工具链细节可令帧或重新编译的二进制有差异。复现须核对行为与阈值。清单哈希用于核验随包原件。
