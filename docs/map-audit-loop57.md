# 第 57 轮 loop：采石点矿脉像素细节（2026-12-25）

- 延续上轮桥梁结构收尾，本轮检查扩容地图的采集区域表现；已有采石点由地图 `m` 格定义，但静态图层将其映射为普通草地，视觉上缺少可识别矿脉。
- 仅在显式 `m` 格绘制低矮、分色的矿石堆与微弱连续反光，冬季自动换冷色；不覆盖道路/邻格，不添加独立随机状态或改变采集、寻路和存档逻辑。
- 仅修改 `public/pixel-scene.js` 与本轮记录；未改 index/app/style、地图/API、居民行为或存档。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`（156/156 通过）。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器实机视觉验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
