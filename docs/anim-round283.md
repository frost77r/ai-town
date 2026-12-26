## 第 283 轮三维阴影槽清理帧级复用（2026-12-26）

- 先检查近期提交和第 282 轮记录：最近工作聚焦三维帧级速度配置复用；本轮不重复调整速度、移动路径或步态算法。
- 三维场景此前每帧扫描已分配的阴影槽，并对每个槽用 `state.residents.some(...)` 查找居民，形成居民数增加时的重复线性查找。改为在同一帧更新阴影时复用活动居民 ID 集合，清理阶段直接做集合查询；居民移除后仍会归还槽位并隐藏阴影。
- **验证：**`npm test`（156 项通过）、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js` 与 `git diff --check` 均通过。未启动常驻服务。
- **实机待验：**居民增删场景中阴影槽位持续正确复用，地面阴影与移动保持同步。

_（第 283 轮，2026-12-26）_
