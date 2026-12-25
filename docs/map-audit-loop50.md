# 第 50 轮 loop：选中居民背包与金币（2026-12-25）

- 阅读最近提交及 loop 49 记录：林地近期已完成地表与林冠装饰，本轮不再叠加林地物件；上一提交新增选中居民状态读数。
- 扩展 Canvas 选中居民悬浮信息，读取现有状态 API 中的背包物品、数量和金币，展示最多三种物品；兼容数组、对象映射和旧式字符串物品，不修改后端/API 或状态字段。
- 保留原有心情、精力、饱腹条与总背包数量，信息板加高以容纳物品摘要；无金币字段时不虚构余额。
- 修改 `public/pixel-scene.js` 并新增本轮记录，不改地图、接线、居民行为或存档。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`（156/156 通过）。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器截图或设备端视觉验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
