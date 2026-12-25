## 第 12 轮 loop：河面随季漂浮物（2026-12-25）

- 复核上一轮 `docs/map-audit-loop39.md` 与近期场景提交：已有河岸萤火倒影、河面涟漪/鱼影、岸边蜻蜓及水流光点；本轮不重复这些效果，补充季节性水面细节。
- 在稳定选取的少量河流水格上绘制随水流缓慢移动的落叶/花瓣像素，按季节切换颜色；物件位置和相位由地图坐标确定，尊重减少动态效果设置，并限制在所属水格，避免覆盖桥面和岸线。
- 仅改 `public/pixel-scene.js` 与本审计记录；不改接线、地图、状态/API、存档或居民行为。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未进行浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
