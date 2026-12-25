## 第 16 轮 loop：住宅檐下风铃（2026-12-25）

- 查看 git log、`docs/map-audit-loop42.md`、`docs/map-audit-loop41.md` 与动画设计；前序住宅区已具备晾衣绳、盆栽/集雨桶及雨天溢滴，本轮不重复这些院落物件，补充建筑自身的檐下生活声景视觉。
- 为住宅建筑按 footprint 锚定小型风铃，绘制于屋檐外侧、不跨道路或门口；风天摆幅与节奏增强，常态轻摆，夜间降低亮度，减少动态效果时固定静止。相位确定且使用连续时间驱动，重绘/轮询不会重置。
- 仅修改 `public/pixel-scene.js` 和本记录；不改状态/API、地图、居民行为、接线或存档。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未进行浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
