## 第 110 轮 Three.js 空状态渲染循环收束（2026-12-25）

- 收束 Three.js 初始化后、服务状态尚未到达时的渲染调度：没有小镇状态时只绘制当前帧，不再保持空转的 60fps `requestAnimationFrame` 循环。
- 保留暂停、减弱动画与相机阻尼的按需续帧；状态到达或控制器变化时仍会通过既有入口恢复渲染，避免影响相机拖拽与缩放交互。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`node --check public/app.js`、`node --check public/three-scene.js`、`git diff --check`、`npm test`（78 项通过）；未做真实浏览器/设备截图验证。
