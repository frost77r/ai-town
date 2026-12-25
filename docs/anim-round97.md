
## 第 97 轮 Three.js 到达锚点收尾与 Canvas 活动缓存优化（2026-12-25）

- Three.js 居民进入最后微小收敛距离时直接校准到地点锚点，不再先将速度归零却保留一帧未贴合的位置；居民模型、地面影子与语义浮层在到达尾帧保持同一锚点，正常刹车曲线和朝向过渡不变。
- Canvas 居民逐帧绘制活动姿态时不再为缺失的活动缓存创建临时空对象；活动混合、身份相位、步态、暂停与减少动态效果行为保持不变，减少动画循环中的短命分配。
- 仅修改 `public/three-scene.js`、`public/app.js` 与本记录，未改服务端或模拟/API，未启动常驻服务。

**验证：**待运行 `node --check public/app.js`、`node --check public/three-scene.js`、`npm test`、`git diff --check`；未做真实浏览器/设备截图验证。
