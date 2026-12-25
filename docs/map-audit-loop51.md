## 第 51 轮 loop：面包房晨间烟气（2026-12-25）

- 阅读最近提交与 loop 50：选中居民详情刚补充背包/金币，西北林地已连续完成多轮生态物件；本轮不继续叠加林地装饰，改为强化商业街建筑生活感。
- 为现有面包房烟囱增加稀疏、连续漂移的像素烟气，随平滑游戏时间在早晨更明显、白天渐淡；雨雪雾与减少动态效果设置下不绘制，烟气从既有烟囱位置升起，不改建筑布局/地图/API。
- 仅修改 `public/pixel-scene.js` 与本记录；不改地图、接线、居民行为或存档。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器截图或逐帧实机视觉验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
