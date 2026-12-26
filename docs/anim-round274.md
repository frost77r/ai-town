## 第 274 轮三维场景 RAF 句柄零值安全（2026-12-26）

- 查看最近提交与第 273 轮记录：像素场景 RAF 句柄已使用 `null` 表示未调度，但三维场景仍以 `0` 表示空闲，并依赖真值判断；当浏览器合法返回 RAF ID `0` 时，会被误判为空闲，导致重复调度，也可能漏掉隐藏页/页面离开时的取消。
- 将 `public/three-scene.js` 的 RAF 空闲哨兵统一改为 `null`，并在帧入口、调度、相机交互、暂停/恢复、可见性与 pagehide 路径中显式判断 `raf === null` 或 `raf !== null`。RAF ID `0` 因而能正常占位与取消；动画节奏、移动及相机逻辑不变。
- **验证：**`npm test`（156 项通过）、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js` 与 `git diff --check` 均通过。未启动常驻服务。
- **实机待验：**模拟 `requestAnimationFrame` 返回 `0`，确认三维场景只排一个帧，隐藏/离开页面后会取消，恢复后可正常继续渲染。

_（第 274 轮，2026-12-26）_
