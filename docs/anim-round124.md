## 第 124 轮 三维暂停恢复剔除停留时间（2026-12-25）

- 三维场景从暂停恢复时先重置 Three.js 时钟增量，避免暂停期间的墙钟时间被当作可见动画帧消费，居民、天气与昼夜过渡不会因暂停时长突进。
- 保持暂停期间相机交互与既有可见性切换处理不变；仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
