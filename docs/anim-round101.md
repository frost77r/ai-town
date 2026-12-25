
## 第 101 轮 Canvas 居民路段长度缓存（2026-12-25）

- Canvas walker 创建时预计算各路段长度，`routePosition()` 采样复用该数组，避免每个 rAF 为同一路线重复执行 `Math.hypot`；路径插值、到达减速、DOM 标记、步态相位和改道续接语义不变。
- 仅修改 `public/app.js` 与本记录，未改服务端或 Three.js，未启动常驻服务。

**验证：**`node --check public/app.js`、`node --check public/three-scene.js`、`npm test`（78 项通过）、`git diff --check` 均通过；未做真实浏览器/设备截图验证。
