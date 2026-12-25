## 第 117 轮 睡眠动作阴影平滑收束（2026-12-25）

- 居民阴影不再直接读取 `def.action === 'sleep'` 进行尺寸跳变，改为复用居民动画中已平滑过渡的 `sleepBlend`。
- 睡眠动作从站立/移动切换时，身体下沉、呼吸和地面阴影现在使用同一条过渡曲线；离开睡眠时也不会因服务端动作字段提前变化而突然放大阴影。
- 保留移动速度与步态对阴影的影响，避免静止居民仅因旧的 `move` 标签继续显示移动阴影。仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
