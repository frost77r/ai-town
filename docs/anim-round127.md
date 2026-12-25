## 第 127 轮 三维居民地面阴影跟齐姿态可见帧（2026-12-25）

- 居民影子尺寸过渡此前只消费最多 50ms 的物理步长，居民姿态在长可见帧后追赶时，影子会额外滞后一段时间；现改用可见帧间隔并限制到 250ms，与身体活动/步态过渡的时钟保持一致。
- 位置移动仍使用既有物理步长，影子单帧过渡有上限，避免长帧造成过度跳变。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
