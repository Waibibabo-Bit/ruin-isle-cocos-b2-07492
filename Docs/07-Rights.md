# 07　来源、使用范围与授权

适用对象为本题《遗迹岛探索》交付件。以下列明交付时随本单提供的内容与用途，按本单约定生效。说明不代表任何第三方签名、担保或商标授权。

## 本题自制部分

在交付方依法有权处分的范围内，委托方及其为本题数据处理、开发和评测所授权的服务方，可依本单将本题原创部分复制、存储、清洗、标注、拆分、改写、翻译、加工、编译、运行、测试并纳入数据集，用于 AI 模型训练、微调、验证、对比和评测，包括为这些目的制作、使用与复验衍生样本。该范围包含下列原创表达和实现。本题使用生成式 AI 辅助编码、设计和文档编写，不主张对通用游戏规则、引擎 API、委托方提供的文字或第三方组件享有排他权。

|内容|来源与定位|
|---|---|
|任务细化、判据和评分脚本|本题编写，Docs/、Tests/、Play.cjs、Report.html。任务说明中标明的原文来自委托需求，原有权利归原权利方|
|地形、分区、路线、标志物和碰撞|Island.ts 的海岸与高度函数、种子 7492 的障碍分布，Atoll.ts 的固定种子 2850 场景装饰|
|低多边形模型、角色、遗物及装饰|Chisel.ts 的三角面、柱体、盒体、圆环、晶体工具。Atoll.ts 的组合造型。无导入网格、贴图或购买资产|
|任务、镜头、界面与地图|Voyage.ts、Island.ts 和 Chart.ts 中的本题实现，样式由 build-templates/web-desktop/style.css 提供|
|操作与证据|本题 Web 构建实际运行时的游戏区域截图、按键状态与复核记录。不含外部录屏、他人玩法录像或用户聊天|

未加入音乐、音效、人物照片、商业角色、在线服务素材、第三方游戏数据或外部字体文件。文字通过系统字体栈在运行环境绘制，不分发字体软件。

## 运行时与工具链

下列开源部分按原许可使用，并保留相应声明。引擎、工具或浏览器本身不作为本题原创内容再次授权。Web 输出中的引擎脚本、内建资源、默认引擎标记和加载代码来自正式构建。建议将自制的题面和项目文件作为训练输入，将 Web 构建用于执行与验证。

|组件|范围与来源|许可|
|---|---|---|
|Cocos Engine v3.8.8|Web 下 cocos-js、assets/internal、内建效果、引擎生成的运行框架。[引擎仓库](https://github.com/cocos/cocos-engine/tree/v3.8.8)｜[上游声明](https://github.com/cocos/cocos-engine/blob/v3.8.8/LICENSE.md)|MIT，附 Licenses/Cocos-Engine-MIT.md|
|SystemJS|Creator 随 Web 输出的 src/system.bundle.js 模块加载器。[上游许可](https://github.com/systemjs/systemjs/blob/main/LICENSE)|MIT，附 Licenses/SystemJS-MIT.txt。上游分支版本未由构建单独标明|
|core-js 3.6.5|src/polyfills.bundle.js 内置版本标识。[上游许可](https://github.com/zloirock/core-js/blob/v3.6.5/LICENSE)|MIT，附 Licenses/CoreJS-MIT.txt|
|Babel 生成辅助代码|src/chunks 等编译辅助函数。[上游许可](https://github.com/babel/babel/blob/main/LICENSE)|MIT，附 Licenses/Babel-MIT.txt|
|Cocos Creator 3.8.8|编辑器独立安装，仅用于制作和构建。[版本许可](https://github.com/cocos/cocos-engine/blob/v3.8.8/licenses/EDITOR_license_and_terms_en.txt)|适用编辑器使用协议，未分发编辑器。保留官方生成的引擎标识，不另行许可商标|
|Node.js、TypeScript、Playwright、Edge|构建及评测环境自行提供，均未打包。[Node.js 许可](https://github.com/nodejs/node/blob/v24.24.0/LICENSE) · [TypeScript](https://github.com/microsoft/TypeScript/blob/v4.9.5/LICENSE.txt) · [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) · [Edge](https://www.microsoft.com/edge)|Node.js 核心 MIT 及其各组件声明，TypeScript 与 Playwright 为 Apache-2.0。Edge 遵循其安装许可|

重分发含开源代码的构建时需一并保留相应许可与版权声明。自制部分的用途说明不扩张任何第三方许可。没有将编辑器安装包、第三方插件目录、工具运行时、个人授权文件或身份凭据纳入本包。
