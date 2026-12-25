## 第 127 轮喷泉水花细节（2026-12-25）

- 核对最近提交与第 126 轮记录：季节草籽、摆动草丛、漂移云影、天气地面效果和水面动画已覆盖；本轮不重复环境植被、建筑外观或居民动画。
- 为广场喷泉增加三路错相像素水滴弧线与落水小水花，依赖连续模拟时间驱动，像素绘制时才取整；尊重减少动态效果设置。
- 仅修改 `public/pixel-scene.js` 与本轮记录，不改地图、居民状态/API、存档或决策逻辑。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
