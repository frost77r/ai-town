## 第 114 轮 转向时目标平面保护（2026-12-25）

- 居民路线方向受角速度限制时，若新目标突然出现在当前行进方向侧后方，按当前平滑方向投影距离限制单帧位移；避免以旧方向跨越目标点后反复折返，或在急转阶段出现侧向滑过目标的突兀感。
- 保留既有巡航速度、转向角速度与到达缓冲逻辑；仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`（156 项通过）、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。未做真实浏览器/设备截图验证。
