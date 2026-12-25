## 第 126 轮 三维转向按可见帧间隔连续推进（2026-12-25）

- 居民身体朝向与移动向量的角速度改按完整可见帧间隔推进（单帧最多 250ms），避免长可见帧后转向动画相对动作/步态时钟落后；位置移动仍保留既有 50ms 物理步长上限。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
