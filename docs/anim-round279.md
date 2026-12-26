## 第 279 轮三维帧时钟防护非有限差值（2026-12-26）

- 先检查近期 git log 与第 278 轮记录；像素场景近期主要处理 RAF 生命周期与帧快照，本轮聚焦三维场景时钟边界，不重复相机排帧修复。
- `render()` 原先直接对 `clock.getDelta()` 执行 `Math.max`。若环境异常产生 `NaN`/无穷差值，后续居民更新、环境过渡和 OrbitControls 的差值会传播非有限数，可能污染场景对象并破坏连续绘制。本轮先验证差值有限，再将无效值回退为 0；合法差值原样保留，既有运动上限与可见时间推进逻辑不变。
- **验证：**`npm test`（156 项通过）、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js`、`git diff --check` 均通过。未启动常驻服务。
- **实机待验：**常规居民移动、拖拽缩放相机、天气和昼夜仍保持连续；异常浏览器帧差值下避免场景数值污染。

_（第 279 轮，2026-12-26）_
