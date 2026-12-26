## 地图与资产审计 · 第 16 轮 loop（2026-12-26）

- 回看近况：上一轮已修复全景小地图在窄/矮 Canvas 的越界；居民点击/拖动/悬停和视口指示也已覆盖。本轮不重复边界与输入处理，补足全景地图的导航辨识度。
- 全景小地图现在明确绘制道路网络、建筑轮廓与入口，并以小型暖色标记展示地点锚点；不覆盖实时居民点，居民仍按插值位置显示并保持现有悬停、点选与跳转行为。
- 仅修改 `public/pixel-scene.js` 与本记录；不改状态/API、主地图、地点布局、居民行为或 `data/`。
- 验证：`node --check public/pixel-scene.js`、`npm test`、`git diff --check`。
- 未启动常驻服务、未 push；未进行浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
