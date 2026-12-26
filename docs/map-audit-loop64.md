## 第 64 轮 loop：果园枝头小鸟（2026-12-26）

- 回看第 63 轮草甸飞絮与近期河面水禽、林地蝴蝶；本轮把生态细节转到东岸果园，不重复增加水面或草甸粒子。
- 在现代地图三处果树冠层内加入稀疏、错相的小鸟停枝/轻跳像素动画；仅白天显示，受天气能见度及减少动态效果设置控制，位置由地图坐标和固定相位决定，不依赖状态轮询随机生成。
- 只修改 `public/pixel-scene.js` 与本记录；不改地图/地点、居民决策或状态 API、存档及其它前端。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。未启动常驻服务、未修改 `data/`、未 push；未进行浏览器逐帧实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
