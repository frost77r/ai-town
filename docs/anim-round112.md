## 第 112 轮 Three.js 活动状态兼容与动作过渡（2026-12-25）

- 统一读取居民活动字段，兼容字符串、`{ key, label }` 以及嵌套活动对象；工作、聊天、休息、睡眠动作不再因为状态适配器包装层级不同而丢失。
- 为活动匹配保留前缀形式（如 `working`、`conversation:*`），继续使用已有的帧率无关动作缓入/缓出，避免状态轮询后动作姿态突然跳变。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端、API、相机或环境动画；未启动常驻服务。

**验证：**`git diff --check`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`npm test`（156 项通过）。未做真实浏览器/设备截图验证。
