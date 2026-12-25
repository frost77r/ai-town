## 第 118 轮采矿落点粉尘细节（2026-12-25）

- 先回看第 117 轮镐头冲击相位校准与第 24 轮林地环境点缀；地图已为 64×48 格，近期建筑立面、屋顶与边界修正均已落地，本轮不重复扩图或改建筑布局。
- 在采矿冲击的既有连续周期中补充贴近落点的微小粉尘和短促侧向闪点；粉尘随同一击打相位扩散、轻微上扬并淡出，仍由时间驱动，不使用逐帧累加或随机跳变。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`npm test`、`git diff --check` 均通过；未启动常驻服务、未修改 `data/`、未 push，未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
