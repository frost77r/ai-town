## 第 7 轮 loop：全景地图拖拽导航（2026-12-26）

- 查看近期提交和第 6 轮记录，确认全景地图已支持实时居民定位与居民标记点选；本轮补齐缩略图空白地图区域的拖拽跳转，不重复扩展环境装饰。
- 统一缩略图边界计算；在全景地图上按下空白处即可平滑定位，按住拖动可连续导航。点击居民标记仍触发详情与跟随，避免把地图拖拽误判成居民点击；主视图拖拽惯性保持原样。
- 只改 `public/pixel-scene.js` 和本轮记录；未改服务端状态/API、地图、决策、`data/` 或其它前端模块。
- 验证：`node --check public/pixel-scene.js`、`git diff --check` 通过；全量 `npm test` 通过（156/156）。
- 未启动常驻服务、未 push；没有浏览器逐帧实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
