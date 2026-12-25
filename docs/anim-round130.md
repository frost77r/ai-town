## 第 130 轮 像素居民移动速度同步模拟倍率（2026-12-25）

- 像素地图居民的路线时长现在按小镇 1x/2x/4x 速度倍率同步缩放；运行中切换倍率时从当前插值位置续走，避免位置跳变或路线重置。
- 保留连续 RAF 插值、原有刹车曲线与按实际路线距离推进的步态相位；仅修改 `public/pixel-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`（156 项通过）、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`git diff --check`。
