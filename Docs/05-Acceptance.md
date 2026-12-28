# 05　逐项验收与证据

## 五项要求

|委托验收原文|交付内容|可核验结果|
|---|---|---|
|① 一道完整的开放世界探索·Cocos题，原始需求、起始工程/素材、运行环境、参考成品齐全|Docs/01-Brief.md、Docs/02-Run.md、Docs/03-Task.md、Starter/、Reference/、Web/|单题，两个独立项目标识及场景，均可从干净工程构建|
|② 参考工程在所述环境真实运行，游戏可玩、任务可验收|Evidence/Reference/build.json、Evidence/launch.json、Evidence/Reference/result.json|3.8.8 冷构建退出 36，TypeScript 退出 0，普通页面可走，完整互动 10/10|
|③ 至少一种验收材料（可执行测试或Agent试玩含rubric），本单两种都要|Tests/browser.cjs、Tests/behavior.mjs、Docs/04-Agent.md|两种均提供。按键实测 100/100，补充规则 14/14，试玩路线、分值和失败条件可单独使用|
|④ 每项验收对应原始需求、且有明确达标条件|Docs/01-Brief.md、Tests/expectations.json、Evidence/index.json|A01–A09 与 A05 的第二次尝试逐项关联。起始版同测 10/100，只有 A01 通过|
|⑤ 附工程与素材来源及授权说明|Docs/07-Rights.md、Licenses/、Docs/08-Data.md|列明自制几何、代码、授权用途、引擎和辅助依赖的许可边界|

## 实现项逐条对照

|项目|位置或输入|实际观察|
|---|---|---|
|3.8.8 + TypeScript，Web Desktop|各工程 package.json、web.json、assets/Isle.scene、assets/Voyage.ts|Evidence 下两份 build.json 的 preexistingCache 均为空，均导入成功，分别产生 20 个 Web 文件，类型检查通过|
|起点可冷导入并有真实缺口|Starter/assets/Island.ts、Voyage.ts|普通入口已启动、可在营地行走。固定镜头、范围边界和未实现逻辑令其余 9 项未达标，详见 Starter/result.json|
|原创低多边形地形和标志物|Chisel.ts、Atoll.ts、Island.ts|01-home、02-chart、04-bridge 可见营地、桥与多区域。运行无需外部素材服务|
|场景进入及控件|A01、A09|0/3，按 M 打开地图，开图停止移动，Esc 恢复|
|移动、跟随和边界|A02、A03、A07c|箭头实移，跟随与松键停止，山石挡路、木桥可走，外海回营|
|每枚仅计一次、自由顺序|A04、A06a、A06b|05-tide、07-amber、08-star 及规则报告。三枚分别验证重访，六种顺序和不使用 R 的路线均通关|
|未集齐不得完成|A05、A05b|03-locked 和 2/3 时的轨迹分别提示缺 3、缺 1。规则层另测 1/3|
|集齐后解锁，终点触发|A06|08-star、09-ready、10-lit。远距 E 无效，3/3 返回近处后 E 完成，重复键仍只计一次|
|重生保留状态|A07、A07a、A07b|06-rescue 保留 1/3，集齐后重生仍解锁|
|重置与重玩|A08、A08a、A08b|11-reset 恢复 0/3，记录中随后再次获得琥珀。规则层验证局中和完成后复位并能再次通关|
|真实开发与试玩记录|Docs/06-Iteration.md、Evidence/|有改版依据、缺陷、修复和复测。实机画面均为游戏区域的直接截图|
|来源、授权与脱敏|Docs/07-Rights.md、Docs/08-Data.md、SHA256SUMS.txt|可逐文件复核，工程与评测相互独立|

图名省略的前缀为 Evidence/Reference/，扩展名为 .png。字母细分项如 A07c 查看 Evidence/behavior.json。后续未到达项的诊断关联前序失败，并不表示起始版发生崩溃。五项交付条件需全部满足，游戏分数不能替代资料完整性与授权。
