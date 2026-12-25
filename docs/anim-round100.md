
## 第 100 轮 Canvas 居民路径采样复用（2026-12-25）

- Canvas 居民的路径位置采样改为复用每个 walker 自带的结果对象，不再在每个 rAF 中为 `walkerPosition()` 创建新的位置对象；绘制、DOM 标记、步态相位和改道续接仍读取同一份采样结果，避免逐帧短命分配与潜在的标记/像素不同步。
- 路径采样结果字段在复用时完整覆盖，终点分支也明确写入段索引与距离；移动插值、到达减速、暂停、减少动态效果语义不变。仅修改 `public/app.js` 与本记录，未改服务端或 Three.js，未启动常驻服务。

**验证：**待运行 `node --check public/app.js`、`node --check public/three-scene.js`、`npm test`、`git diff --check`；未做真实浏览器/设备截图验证。
