## 第 129 轮 像素地图跟随居民镜头同步（2026-12-25）

- 点选居民后，跟随镜头此前只更新阻尼目标，居民移动时镜头会持续落后，导致居民逐渐偏离画布中心；现将镜头平移同步到同一帧的插值位置，保持跟随对象稳定居中。
- 手动拖拽仍会关闭自动跟随，普通缩放/平移不受影响；仅跟随模式跳过额外的二次镜头阻尼。
- 仅修改 `public/pixel-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
