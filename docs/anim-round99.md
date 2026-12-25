
## 第 99 轮 Canvas 居民动画缓存回收（2026-12-25）

- Canvas 地图收到居民列表更新时，以 `previousLocations` 的居民集合为基准同步回收离开小镇居民的地点历史、行走插值器、活动混合与朝向缓存，避免居民被移除后旧状态继续滞留并在同 ID 复用时污染动画。
- 保留在镇居民的行走重定向、活动姿态过渡和坐标标记更新逻辑不变；仅修改 `public/app.js` 与本记录，未改服务端或 Three.js，未启动常驻服务。

**验证：**`node --check public/app.js`、`node --check public/three-scene.js`、`npm test`（78 项通过）、`git diff --check` 均通过；未做真实浏览器/设备截图验证。
