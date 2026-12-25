## 第 103 轮 Canvas 居民路段索引缓存（2026-12-25）

- Canvas walker 创建时在路段长度缓存之上预计算累计距离偏移，`routePosition()` 改用二分查找定位当前路段；长路线在每个 rAF 中不再从首段线性扫描，仍保持等距路径插值、到达减速、方向缓存、步态相位和改道续接语义。
- 仅修改 `public/app.js` 与本记录，未改服务端或 Three.js，未启动常驻服务。

**验证：**待运行 `node --check public/app.js`、`node --check public/three-scene.js`、`npm test`、`git diff --check`；未做真实浏览器/设备截图验证。
