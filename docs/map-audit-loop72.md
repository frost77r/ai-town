## 第 6 轮 loop：全景地图居民点选（2026-12-26）

- 查看最近提交与第 5 轮记录，确认全景地图居民定位已完成；本轮聚焦把缩略图上的居民标记变成可交互入口。
- 在 `public/pixel-scene.js` 增加全景图居民 marker 命中测试、悬停高亮；点击标记选中并跟随居民、平滑放大主视图，同时沿用既有 `pixel-resident` 事件接线。
- 仅修改 `public/pixel-scene.js` 与本轮记录；不改服务端状态/API、地图、居民决策或其他模块。
- 验证：`node --check public/pixel-scene.js`、`git diff --check` 通过；`npm test` 通过（156/156）。未进行浏览器逐帧实机验收。
- 未启动常驻服务、未修改 `data/`、未 push。

Co-Authored-By: Claude Code <noreply@anthropic.com>
