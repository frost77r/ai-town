## 第 13 轮 loop：窄画布全景地图边界（2026-12-26）

- 复核最近记录与现有全景交互，确认居民点选、拖动、名称悬停及指针取消清理已完成；本轮不改导航或居民行为。
- 全景地图绘制与命中区域统一使用同一组响应式边界。按 Canvas 可用宽高限制地图尺寸，并在窄/矮视口下收缩，避免小地图或其标签超出场景边缘。
- 仅修改 `public/pixel-scene.js` 与本记录；无状态/API、地图布局或 `data/` 变更。
- 验证：`node --check public/pixel-scene.js`、`npm test`（156/156 通过）、`git diff --check`。
- 未启动常驻服务、未 push；没有浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
