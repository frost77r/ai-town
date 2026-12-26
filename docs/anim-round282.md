## 第 282 轮三维居民速度档位复用（2026-12-26）

- 先检查最近 git log 与第 280、281 轮说明：三维居民速度现已按 1x/2x/4x 生效，且档位解析已在每帧共享；本轮只消除校验列表在每帧仍被重新分配的问题，不改移动、到达减速或步态算法。
- 将合法居民速度档位提升为模块级冻结常量，`updateResidents` 每帧仅解析一次请求速度并复用该列表校验，所有居民继续共享相同巡航速度；非法值回退 1x 的行为不变。
- **验证：**`npm test`（156 项通过）、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js` 与 `git diff --check` 均通过。未启动常驻服务。
- **实机待验：**移动速度、步态同步与到达制动应与此前一致。

_（第 282 轮，2026-12-26）_
