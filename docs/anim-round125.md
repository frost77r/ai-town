## 第 125 轮 三维相机阻尼按可见帧间隔推进（2026-12-25）

- 三维渲染在长可见帧间隔时仍将角色物理移动步长限制为 50ms；相机控制阻尼改用实际可见帧间隔（最多 250ms），避免掉帧后相机惯性/缩放缓动被额外放慢，同时约束极端卡顿时的单帧跳变。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
