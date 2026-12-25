## 第 225 轮 深度排序稳定键复用（2026-12-25）

- 先看最近提交及第 224 轮记录：上一轮已让深度排序和绘制共用同一帧的居民位置采样，本轮继续在同一绘制热路径做小步优化，不改移动、步态或相机语义。
- `public/pixel-scene.js` 的深度排序条目现在缓存居民 ID 字符串，仅在复用池条目切换到另一居民时更新；排序比较器不再每次比较都反复 `String(id)`，减轻大地图多人同时行走时的排序分配与转换开销。
- 仅修改 `public/pixel-scene.js` 与本轮记录；未改 `server.js`，未启动常驻服务。

**验证：**`npm test`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js`、`git diff --check`。

**实机待验：**多人跨区行走时观察排序稳定、同深度居民次序一致；部署版 2 分钟静置、低帧率恢复及 1x/4x 仍需实际验收。

_（第 225 轮，2026-12-25）_
