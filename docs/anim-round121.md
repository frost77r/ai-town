## 第 121 轮 三维天气样式过渡补齐长帧时间（2026-12-25）

- 三维雨雪粒子的显隐和雨雪样式混合改为消费完整可见帧间隔，避免偶发长帧后天气淡入/淡出与雨雪形态切换额外变慢。
- 粒子下落仍使用受限物理步长，保持卡顿后位移稳定；暂停、减少动态效果及后台标签页行为不变。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
