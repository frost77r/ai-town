## 第 67 轮 loop：果园树干松鼠

- 回看上一轮睡莲与此前果园小鸟、落果效果；本轮把生态细节收敛到现有果园树冠/树干，不重复河面或草甸粒子。
- 在既有三处果树位置加入稀疏松鼠像素动画，固定相位的慢速循环表现短暂下树/停留与回树；仅白天可见，遵从冬季、天气能见度及减少动态效果规则，不依赖状态轮询随机生成。
- 仅修改 `public/pixel-scene.js` 与本记录，不改地图、地点、居民行为、状态 API 或存档。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。未启动常驻服务、未修改 `data/`、未 push；未进行浏览器逐帧实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
