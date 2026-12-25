## 第 123 轮 三维天气粒子下落跟齐可见时间（2026-12-25）

- 雨雪粒子下落相位改为消费完整可见帧间隔，与淡入淡出、雨雪形态及场景视觉时钟一致；长帧后不再额外落后于天气样式过渡。
- 粒子高度按 12 单位周期回绕，仍限制在天气层范围内；暂停与减少动态效果时继续冻结粒子位置。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
