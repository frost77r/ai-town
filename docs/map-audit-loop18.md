# 地点全景居民人数提示 · 第 18 轮 loop（2026-12-26）

## 本轮范围

先复核上一轮已完成的全景地点选择高亮、缩放适配和居民优先命中。本轮不重复改交互或地图布局；让地图全景中悬停/选中地点时也能直接读出当前居民人数，强化小镇状态的可见性。

## 调整

- 地点 pin 悬停或选中标签现在显示地点名与该地点当前居民数量，例如“咖啡馆 · 2位”。
- 人数从场景最新状态中的 `residents[].location` 即时计算，不缓存额外模拟数据、不改变 API 或居民行为。
- 仅修改 `public/pixel-scene.js` 与本轮记录；空地点显示 0 位，长名称截短以保留人数可见。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 与 `npm test`：通过。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器截图，因此不声称完成真实视口视觉验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
