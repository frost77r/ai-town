# 第 119 轮浇水动作连续性（2026-12-25）

- 先检查上一轮钓鱼活动动画与当前地图审计记录：钓鱼已有由场景视觉时钟驱动的完整抛竿/浮漂/水纹循环；本轮不重复该动作，也不改地图、建筑或行为/API。
- 将浇水活动从静态水壶与水滴标记改为连续的倾壶节奏，水滴下落、落点扩散水纹均由居民稳定相位与场景时间计算；减少动态效果时保留静态壶姿并关闭动态滴水/水纹。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`npm test`（156/156 通过）、`git diff --check` 均通过。未启动常驻服务，未改 `data/`，未 push；未做真实浏览器逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
