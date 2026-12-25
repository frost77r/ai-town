## 第 15 轮 loop：雨天后院集雨细节（2026-12-25）

- 先查看最近提交、`docs/map-audit-loop41.md` 和动画记录；上一轮刚加入住宅后院集雨桶与盆栽，本轮只在既有集雨桶上补充雨天接水/溢滴表现，不重复增加新摆件或其他水面粒子。
- 雨天时让桶沿出现柔和接水高光，并以确定性相位绘制少量桶侧滴水和落地小水点；点位严格限制在已验证的后院草地格内，非雨天不显示，减少动态效果时保持静态。
- 仅修改 `public/pixel-scene.js` 和本轮记录；不改地图、状态/API、存档、居民行为或其他人的接线文件。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未进行浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
