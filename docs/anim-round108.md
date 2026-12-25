## 第 108 轮 Three.js 阴影按实际运动收束（2026-12-25）

- 移除服务器动作标签 `move` 对地面阴影的强制放大；阴影尺寸只跟随居民本帧测得的实际速度与平滑步态，修正居民已停下但动作标签暂未更新时阴影仍显得在移动的问题。
- 保留速度/步态的平滑衰减，使到达后的阴影自然回落；仅修改 `public/three-scene.js` 与本记录。

**验证：**待运行 `node --check public/app.js`、`node --check public/three-scene.js`、`git diff --check`、`npm test`；未做真实浏览器截图验证。
