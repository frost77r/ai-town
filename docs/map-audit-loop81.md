## 地图与资产审计 · 第 18 轮 loop（2026-12-26）

- 查看第 17 轮全景地标图形和最近交互改动；本轮不重复地点图标、hover、人数或选择状态。
- 将全景小地图上的居民圆点改为紧凑像素人物标记，以头部、衣色与鞋部区分居民，并在选中/悬停/跟随状态保留清晰描边；位置仍取动画插值坐标。
- 仅修改 `public/pixel-scene.js` 与本记录；不改地图布局、状态/API、居民行为或 `data/`。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 通过；`npm test` 156/156 通过。
- 未启动常驻服务、未 push；未进行浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
