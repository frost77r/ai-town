## 第 22 轮 loop：林地倒木地表层（2026-12-25）

- 先检查近期提交与 loop 46 记录：林地已有蕨类、菌簇、浆果灌木、萤火和蝴蝶；本轮改做水平木质轮廓，避免继续堆叠同类叶片或小型植物。
- 在现代地图的少量草地候选格绘制倒木，逐格检查地表并避开道路、地点锚点、建筑和近邻立木。倒木有接地阴影、树皮纹理、年轮与苔藓，颜色随季节/夜色变化，微动在减少动态效果时停止。
- 仅改 `public/pixel-scene.js` 与本记录；不改变地图布局、居民行为、状态/API、存档或接线。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`（156/156 通过）。未启动常驻服务、未修改 `data/`、未 push；未做浏览器截图或设备端视觉检查。

Co-Authored-By: Claude Code <noreply@anthropic.com>
