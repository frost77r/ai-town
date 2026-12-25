
## 第 96 轮 Canvas 居民步态位置复用（2026-12-25）

- Canvas 居民每帧绘制时复用本帧已计算的路线位置，步态相位不再为同一居民重复调用路线插值；保持身份相位、距离相位、到达刹车曲线与步态强度同步，减少动画循环中的重复路线遍历。
- 不改变居民位置、速度、朝向、到达过渡、活动动作、暂停/减少动态效果或状态/API；仅修改 `public/app.js` 与本记录，未改服务端或 Three.js 场景，未启动常驻服务。

**验证：**待运行 `node --check public/app.js`、`node --check public/three-scene.js`、`npm test`、`git diff --check`；未做真实浏览器/设备截图验证。
