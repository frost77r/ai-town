## 第 291 轮三维居民短路段无停顿衔接（2026-12-26）

- 先检查近期提交与第 290 轮记录：此前已完成道路段内移动、速度自适应预转向与 smoothstep 朝向渐入，本轮只针对短路段在帧边界产生的停顿做衔接。
- 抵达中间 waypoint 时立即推进 routeIndex，不再等到下一帧才消费节点；最终目的地仍按原有减速/站立逻辑收尾，避免误取消到站过渡。
- 保持沿道路段位移、1x/2x/4x 速度、按实际行进距离累计步态及平滑身体转向不变。
- **验证：**`npm test`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js` 与 `git diff --check`。
- **实机待验：**重点观察 4x 下经过相邻短路段，确认路口不再顿一帧，且无切角、滑步或最终到站瞬停。

_（第 291 轮，2026-12-26）_
