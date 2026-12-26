## 第 278 轮三维相机回调避免重复排帧（2026-12-26）

- 先查看近期 git log 与第 277 轮记录；像素场景上一轮已统一 RAF 帧状态快照，本轮检查三维场景的相机阻尼与主循环整合，避免重复覆盖已完成的像素场景修复。
- `three-scene.js` 的 `render()` 在回调入口先清空 RAF 句柄，随后 `controls.update()` 可能同步触发 `change` 监听并排入下一帧；原尾部无条件再次排帧，会把前一个句柄覆盖成第二个句柄，造成重复 RAF、额外绘制与相机阻尼抖动。现在仅当监听器没有先排帧时才由主循环补排，保留暂停状态下相机交互的单帧推进。
- **验证：**运行 `npm test`、`node --check public/pixel-scene.js`、`node --check public/three-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js` 与 `git diff --check`。未启动常驻服务。
- **实机待验：**拖拽或缩放三维地图，确认相机阻尼连续且单次交互不会增加重复帧；居民移动、活动循环、昼夜和水面粒子保持连续。

_（第 278 轮，2026-12-26）_
