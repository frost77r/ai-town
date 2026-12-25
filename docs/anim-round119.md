## 第 119 轮 三维场景首帧时间相位稳定（2026-12-25）

- 三维场景初始化等待地点与居民模型加载后，首帧渲染前主动消费 `THREE.Clock` 的加载耗时。
- 避免资源加载较慢时首个 RAF 把整段等待时间计入 `visualTime`，居民呼吸、活动循环与水面波纹不再在进入场景时突然跳到远处相位。
- 保留运行中的长帧时间相位补偿，以及居民移动、相机阻尼的物理步长上限；仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
