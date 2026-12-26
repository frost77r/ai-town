## 第 284 轮三维居民移除时立即回收阴影槽（2026-12-26）

- 先检查近期提交及第 283 轮：最近优化三维阴影集合扫描；本轮补齐居民删除路径，不重复做帧级集合优化。
- `removeStaleAssets` 删除三维居民模型时，原先仅从世界、交互集合和居民表移除，阴影槽等到后续阴影清理阶段才归还。新增按 ID 立即隐藏并回收阴影槽，避免短暂保留已离场居民的地面阴影，也让新居民能及时复用容量有限的实例槽；常规逐帧清理仍负责其他失效 ID。
- **验证：**`npm test`（156 项通过）、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js` 与 `git diff --check` 均通过。未启动常驻服务。
- **实机待验：**居民移除/新增连续发生时，阴影应立即消失且槽位正常复用。

_（第 284 轮，2026-12-26）_
