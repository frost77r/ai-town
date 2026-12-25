## 第 112 轮像素居民命中与绘制层级一致（2026-12-25）

- 延续上轮最近距离命中修复：当拥挤场景中多个居民命中区域重叠且到点击点的归一化距离完全相同时，按画面前后层级决胜。更靠下（地面 y 更大）的居民优先；同一深度则按与稳定绘制排序相同的居民 ID 顺序选取最前者。
- 保持不同距离时“最近角色优先”、移动中按插值位置命中、镜头跟随/选中行为和建筑/地点命中逻辑不变；仅改变完全同距边界情形。
- 本轮仅修改 `public/pixel-scene.js` 与本记录；未改 `public/index.html`、`public/app.js`、`public/style.css` 或服务端，未触碰 `data/`，未启动常驻服务。

**验证：**待运行 `npm test`、`node --check public/pixel-scene.js` 与 `git diff --check`；未做真实浏览器/设备截图验证。

**边界：**未改变居民动画、行走速度、路线、行为状态或状态 API。

**提交：**待验证后提交本轮改动，不 push。

**Co-Authored-By: Claude Code <noreply@anthropic.com>**
