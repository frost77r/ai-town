## 地图与资产审计 · 第 20 轮 loop（2026-12-26）

- 回顾第 18–19 轮全景地图地标 pin、居民标记与 hover 提示，不重复外观、计数和悬停文案。
- 修正 overview 选择状态的互斥：点击居民时清除此前选中的地点；点击空白地图平移目标时同时清除此前选中的居民。避免镜头导航后仍显示过期的选择高亮/标签。
- 仅修改 `public/pixel-scene.js` 与本轮记录；未改地图、行为系统、API、素材或 `data/`。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` ��过；`npm test` 156/156 通过。
- 未启动常驻服务、未 push；未进行浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
