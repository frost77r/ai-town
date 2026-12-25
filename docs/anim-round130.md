## 第 130 轮寒日居民呼气（2026-12-25）

- 查看上一轮流星与已有河面漂叶、居民脚步反馈；本轮补充冷天气下的居民近身环境反馈，不重复天空或水面动画。
- 冬季/降雪时，为户外静止居民绘制稀疏、错相、短暂上升淡出的像素呼气；跳过行走/睡眠居民及建筑内地点，并遵从减少动态效果设置。粒子按墙钟连续计算，不积累状态或因轮询生成跳变。
- 仅修改 `public/pixel-scene.js` 与本轮记录，不改地图、状态/API、存档或居民行为。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 通过；`npm test` 156/156 通过。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
