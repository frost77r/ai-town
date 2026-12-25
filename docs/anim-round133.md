## 第 133 轮 像素居民转向倍率切换连续性（2026-12-25）

- 继续上一轮转向与模拟倍率同步：居民正在拐弯时切换 1x/2x/4x，会按新倍率更新剩余转向时长，同时保留当前混合进度，避免可见朝向混合回跳。
- 仅修改 `public/pixel-scene.js` 与本记录；保留路径、恒速步态和相机跟随逻辑，未改服务端，未启动常驻服务。

**验证：**`npm test`（156 项通过）、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`git diff --check`。
