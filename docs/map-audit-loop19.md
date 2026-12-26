## 地图审计 · 第 19 轮 loop（2026-12-26）

- 回顾第 18 轮 overview 地标 pin、居民像素标记与方向/步态动画；不重复 marker 外观、计数、点击选择与相机交互。
- 为 overview 上悬停的居民标记补充单行身份与当前活动提示：行走中展示目的地点，其余时展示对话、工作、休息、睡眠等活动状态；标签尺寸受地图边界约束。
- 仅修改 `public/pixel-scene.js` 与本轮记录，不改居民行为、状态/API、地图或素材。
- 验证：`npm test` 156/156 通过；`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 通过。
- 未启动常驻服务、未修改 `data/`、未 push；未进行浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
