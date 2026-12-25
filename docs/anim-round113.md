## 第 113 轮四季氛围连续呈现（2026-12-25）

- 像素场景现读取现有 `/api/state` 的 `season` 字段，为春、夏、秋、冬分别叠加轻量色彩洗染与季节粒子；季节变更使用时间插值淡入淡出，不干扰居民路径、地面碰撞或模拟状态。
- 春季加入稀疏花瓣感漂浮点、夏季暖色空气点、秋季缓慢飘叶、冬季细雪；动效使用 RAF 单调时间，暂停时维持原有场景动画暂停策略，系统减少动态效果偏好时停用粒子并即时更新色彩。
- 仅修改 `public/pixel-scene.js` 与本记录；未修改 API/服务端、`data/`、其他 lane 文件或静态素材；未启动常驻服务，未 push。

**验证：**`npm test`（156/156 通过）、`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 均通过；未做浏览器截图或真实设备目测。

**提交：**`b7ce3ae feat: add seasonal pixel-scene atmosphere`

**Co-Authored-By: Claude Code <noreply@anthropic.com>**
