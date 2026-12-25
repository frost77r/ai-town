## 第 126 轮草地环境层次（2026-12-25）

- 先检查最近提交与动画记录：季节草丛、漂移云影、林地季节粒子、露水等已完成；本轮不重复已有植被/建筑外观、昆虫或居民动作。
- 在空旷草地区域增加稀疏的像素草籽穗，使用与草丛不同的连续风相位轻摆，并按季节和天气调整颜色、幅度；地标、道路、建筑附近保持留白。
- 仅修改 `public/pixel-scene.js` 与本轮记录，不改地图、状态/API、存档或居民决策。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`（156 项通过）。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
