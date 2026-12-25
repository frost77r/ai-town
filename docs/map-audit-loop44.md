## 第 17 轮 loop：住宅后院鸟食台与访鸟（2026-12-25）

- 先查阅最近提交、上一轮地图审计和动画设计；住宅区已有集雨桶、晾衣绳、盆栽及风铃，本轮不再重复水滴或悬挂装饰，补充与后院尺度相符的日间生态细节。
- 在现有 gardenBeds 已确认的后院格内加入小型鸟食台，并以固定相位周期绘制短暂停留的小鸟；仅白天出现，减少动态效果时鸟保持静止。所有元素被限制在后院格范围内，不覆盖道路或建筑，颜色随夜间色调降低。
- 仅修改 `public/pixel-scene.js` 和本轮记录；不改地图、状态/API、存档、居民行为或接线。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未进行浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
