## 第 11 轮 loop：清理全景居民悬停状态（2026-12-26）

- 复核上一轮全景地图交互，确认点击/拖动和悬停姓名均已完成；修正指针离开 Canvas 后 hover 姓名高亮可能残留的问题，不重复改导航行为。
- 添加 `pointerleave` 清理：仅在当前没有拖拽时撤销全景居民 hover 并重绘；拖动捕获期间保留既有状态，避免离开边界打断拖动体验。组件卸载时同步移除监听器。
- 只改 `public/pixel-scene.js` 与本记录；未改状态/API、地图、决策或 `data/`。
- 验证：`node --check public/pixel-scene.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未 push；没有浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
