## 地图与资产审计 · 第 17 轮 loop（2026-12-26）

- 先核对近期提交和第 16 轮记录：上一轮已补全景地图道路、建筑轮廓/入口与独立地点锚点；本轮不重复修交互边界、hover、拖动或人数统计。
- 为全景小地图的 12 个目的地添加紧凑高对比像素图形标识，按地点类型区分广场、咖啡馆、图书馆、公园、市场、面包房、诊所、学校、工坊、河湾、住宅与镇公所；图标尺寸随 overview 缩略比例自适应，保持建筑轮廓与实时居民标记可见。
- 仅修改 `public/pixel-scene.js` 与本记录；不改地图布局、状态/API、居民行为或 `data/`。
- 验证：`node --check public/pixel-scene.js`、`npm test`（156/156 通过）、`git diff --check`。
- 未启动常驻服务、未 push；未进行浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
