## 第 261 轮 RAF 绘制时间戳防护（2026-12-26）

- 先检查最近提交与第 257–260 轮记录：连续移动、跨区安全路径、相机跟随及直接重绘的单调视觉时钟已有闭环，本轮不重复调整这些行为。
- 将同一套有限值与单调性保护补到 `requestAnimationFrame` 的 `frame()` 入口：异常或缺失的 RAF 时间戳回退到 `performance.now()`，迟到的旧 RAF 不得把视觉时钟回拨，也不会让 `rawDelta`/居民模拟时间变成 `NaN`。正常 RAF 与直接重绘仍共用同一视觉时间轴。
- **验证：**`npm test`（156 项通过）、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js` 与 `git diff --check` 均通过；未改 `server.js`，未启动常驻服务。
- **实机待验：**部署版持续观察居民连续行走、暂停交互时环境动画，以及窗口/指针重绘后恢复 RAF 时无相位回拨；异常时间戳属于边界防护，后续可在浏览器测试环境补覆盖。

_（第 261 轮，2026-12-26）_
