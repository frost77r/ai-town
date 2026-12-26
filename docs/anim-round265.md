## 第 265 轮统一视觉时钟接收逻辑（2026-12-26）

- 先看近期提交和第 264 轮：连续移动、速度同步、镜头与异常时钟读取已分别覆盖；本轮收敛直接绘制与 RAF 两条路径重复的视觉时间有限性/单调性判断。
- 新增 `acceptVisualTime()` 作为统一入口：无效时间戳回退到 `performanceNow()`，再钳制到既有 `visualElapsed` 之上；直接重绘与 RAF 共用此逻辑，保证异常输入处理一致且不倒退视觉时钟。
- **验证：**`npm test`（156 项通过）、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js` 与 `git diff --check` 均通过。未改 `server.js`，未启动常驻服务。
- **实机待验：**部署版继续观察居民连续行走、速度档位、到达过渡和相机跟随；异常帧时间戳路径需在浏览器环境补测。

_（第 265 轮，2026-12-26）_
