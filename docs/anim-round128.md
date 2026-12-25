## 第 128 轮 统一画布滚轮缩放输入速度（2026-12-25）

- 画布缩放此前直接将 `WheelEvent.deltaY` 当作像素处理；浏览器/触控板以行或页为单位报告时，同一手势可能变成极端快或极端慢的缩放。
- 现将行模式按 16px、页模式按画布高度换算为像素，再沿用原有指数缩放和指针锚定逻辑，令不同输入模式的缩放速度更一致。
- 仅修改 `public/pixel-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
