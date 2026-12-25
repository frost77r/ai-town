## 第 113 轮 居民移动方向转向连续化（2026-12-25）

- 居民路线目标改变时，不再瞬间把移动向量切到新目标方向；按帧时间限制移动向量的角速度，与模型朝向平滑转动保持一致，减少服务器状态更新造成的侧向跳步。
- 维持既有巡航速度、到达缓冲区、按实际位移驱动步态等逻辑不变；仅修改 `public/three-scene.js` 与本记录，未改服务端、相机或环境动画，未启动常驻服务。

**验证：**`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`npm test`（156 项通过）、`git diff --check`。未做真实浏览器/设备截图验证。
