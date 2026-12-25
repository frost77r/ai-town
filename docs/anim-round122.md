## 第 122 轮 三维姿态过渡消费完整可见帧间隔（2026-12-25）

- 居民活动姿态与步态权重平滑改用完整可见 RAF 间隔；偶发长帧后不会因物理步长上限而额外拖慢姿态切换。
- 居民位移、转向、影子和相机阻尼继续使用受限物理步长，避免卡顿恢复时位置/相机突跳；暂停与减少动态效果路径不变。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
