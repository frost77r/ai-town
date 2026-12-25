## 第 128 轮河岸蜻蜓（2026-12-25）

- 核对近期像素场景记录：水面波纹、鱼影、岸边芦苇与喷泉水花已覆盖；本轮补充不同生态层次，不重复水面/喷泉效果。
- 在春夏季稀疏河岸格加入微型蜻蜓像素剪影，以确定性岸边锚点、椭圆悬停轨迹和错相翅膀闪动表现；不覆盖居民、道路或桥面，并遵从减少动态效果设置。
- 仅修改 `public/pixel-scene.js` 与本轮记录，不改地图、状态/API、存档或居民行为。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
