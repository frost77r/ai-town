## 第 21 轮 loop：林地浆果灌木层（2026-12-25）

- 先检查最近提交及地图/动画记录：上一轮增加了林地蕨类，现有林地已覆盖蘑菇、萤火与蝴蝶；本轮补充另一种低矮灌木轮廓，避免重复上述形态或住宅/水面装饰。
- 在西北林地候选草地图格绘制少量浆果灌木，逐格验证地表类型并避开道路、建筑、地点锚点和近邻树木。叶冠采用连续低幅摆动，按季节调整叶色与结果状态，并随夜色压暗；减少动态效果时保持静止。
- 灌木是纯视觉环境细节，不代表可采集状态，也不更改居民行为、地图、状态/API、存档或接线。仅修改 `public/pixel-scene.js` 与本记录。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未进行浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
