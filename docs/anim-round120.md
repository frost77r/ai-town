## 第 120 轮 三维昼夜过渡补齐长帧时间（2026-12-25）

- 三维渲染循环保留完整 RAF 间隔给昼夜视觉时间平滑器，物理移动、相机阻尼和天气粒子仍使用受限步长。
- 偶发长帧后昼夜过渡不再因 50ms 上限而额外拖慢；视觉过渡仍以指数平滑趋近目标，隐藏标签页恢复时仍由可见性处理丢弃后台间隔。
- 仅修改 `public/three-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`git diff --check`。
