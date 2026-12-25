## 第 121 轮采矿矿脉目标与冲击回馈（2026-12-25）

- 先核对第 120 轮伐木树冠和第 118 轮采矿粉尘；本轮承接采矿活动本身，不重复修改伐木反馈或扩图。
- 在居民镐击侧补上紧凑矿脉像素轮廓，以稳定活动相位驱动轻微受击回弹，让工具命中目标更清楚；沿用同一击打周期，减少动态效果时回馈静止。
- 保持现有状态/API、地图与居民行为不变，仅调整 Canvas 活动视觉。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
