# 林地探索区夜间萤光 · 第 19 轮 loop

## 本轮范围

先回看上一轮：64×48 扩容地图已有分区、三处河桥、互通道路网及西北林地探索口袋，并新增了林地小径连接。延续地图自然氛围，不重复改动建筑外观、道路、栅栏或居民锚点；为已有西北林地增添克制的夜间细节。

## 调整

- 在西北林地清空地带加入五个低亮度萤光点，使用连续正弦脉冲与小幅漂移，夜色渐深时自然显现，日出后随昼夜色调淡出。
- 萤光仅绘制于环境层、居民之前；遵守 `prefers-reduced-motion`，不改地图、状态 API、行为逻辑或资产。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`npm test`、`git diff --check`：通过。
- 未启动常驻服务，未修改 `data/`，未 push；未做浏览器实机截图或视觉验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
