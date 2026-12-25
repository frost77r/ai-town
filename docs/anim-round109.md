## 第 109 轮 Three.js 到达收尾注释校准（2026-12-25）

- 校准居民移动收尾处的距离注释：原文称“sub-millimetre”，但实际收敛阈值为 0.006 个场景单位；改为不误导的“小间隙”，代码行为保持不变。
- 本轮基于第 108 轮已完成的阴影与实际运动同步继续检查，避免重复改动；仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**待运行 `node --check public/app.js`、`node --check public/three-scene.js`、`git diff --check`、`npm test`；未做真实浏览器/设备截图验证。
