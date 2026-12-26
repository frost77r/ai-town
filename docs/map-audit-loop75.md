## 第 10 轮 loop：全景居民悬停名称提示（2026-12-26）

- 复核最近提交与第 9 轮记录，确认居民标记点击/拖拽区分已经完成；本轮补足全景地图上的轻量居民识别，不重复改导航手势。
- 鼠标悬停居民标记时，在缩略地图内显示带描边的小型姓名签，标签位置限制在地图边界内；移出标记后仍由既有 hover 状态清除。居民位置依旧使用移动插值点，名称来自当前状态数据。
- 仅修改 `public/pixel-scene.js` 与本记录；没有改状态/API、地图布局、其他前端模块或 `data/`。
- 验证：`node --check public/pixel-scene.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未 push；未做浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
