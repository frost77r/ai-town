## 第 116 轮 居民身体转向恒定角速度（2026-12-25）

- 将居民身体朝向从指数插值改为明确的角速度上限：每帧最多转 `8 rad/s`，与路线移动方向的急转限制保持一致。
- 连续急转、低帧率或帧间隔变化时不再因插值比例变化而产生不同转身速度；减速到达时仍会自然跟随平滑移动方向，减小瞬间扭身。
- 保留无障碍/暂停状态的直接对齐，以及行走距离驱动步态相位的逻辑。仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
