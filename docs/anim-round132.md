## 第 132 轮 跟随居民视口边缘指示（2026-12-25）

- 大地图缩放或手动平移后，持续显示已选居民相对视口方向的边缘箭头；箭头按居民当前插值位置更新，居民回到视口内时自动隐藏。
- 保留像素场景内的跟随选择和相机逻辑，只修改 `public/pixel-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`（156 项通过）、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`git diff --check`。
