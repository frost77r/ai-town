## 第 118 轮 三维动画时间相位抗卡顿（2026-12-25）

- 将 Three.js 渲染循环拆分为“物理步长”和“视觉时钟”：居民位移、相机阻尼等仍将单帧步长限制在 50ms，避免长帧后瞬移或越过到达目标。
- `visualTime` 改为累计完整的 RAF 间隔，让水面波纹、居民呼吸/活动循环与天气漂移在偶发长帧后回到正确时间相位，不会因为一次卡顿而永久慢半拍。
- 保留暂停、后台标签页与减少动态效果路径；仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
