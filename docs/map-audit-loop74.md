## 第 9 轮 loop：全景地图居民标记拖动阈值（2026-12-26）

- 查看最近提交和第 7 轮记录，确认全景地图空白区域拖拽导航及居民标记点选已完成；本轮修复两种交互重叠时的手势区分，不增加新的装饰内容。
- 在居民标记按下时暂存起点与居民 ID；指针移动不超过 4 CSS 像素时保持点击语义，超过阈值后转为全景地图拖拽并持续导航。空白地图仍按下即定位并可继续拖拽，主视图拖拽行为不变。
- 仅修改 `public/pixel-scene.js` 和本轮记录；未改服务端状态/API、地图、决策或 `data/`。
- 验证：`node --check public/pixel-scene.js`、`git diff --check` 与 `npm test` 通过。
- 未启动常驻服务、未 push；没有浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
