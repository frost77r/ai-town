## 地图审计 · 第 21 轮 loop（2026-12-26）

- 回顾第 18–20 轮 overview 地标、居民像素标记、方向/步态、hover 文案与选择状态同步；本轮不重复这些已完成的交互。
- 为 overview 中已停下的居民增加小型活动徽标，按聊天、工作/采集、休息/睡眠、饮食和探索/阅读等状态使用不同像素符号与颜色；居民移动时不显示徽标，保留行进标记清晰。完整活动文字继续由 hover 标签提供。
- 仅修改 `public/pixel-scene.js` 与本记录；不改地图布局、居民行为、状态/API、素材或 `data/`。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 及 `npm test`（156/156 通过）。
- 未启动常驻服务、未 push；未进行浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
