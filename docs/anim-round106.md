## 第 106 轮 Three.js 转向时防止居民越过到达点（2026-12-25）

- 在 Three.js 居民受恒定角速度限制转向时，移动步长新增朝向目标的前向投影上限；急转弯期间不会因旧方向惯性越过目标或在锚点周围绕圈。
- 步态强度改用本帧实际前进速度计算，转向受限导致短暂停步时脚步同步减弱，避免视觉上继续迈大步造成滑步。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**待运行 `node --check public/app.js`、`node --check public/three-scene.js`、`git diff --check`、`npm test`；未做真实浏览器/设备截图验证。
