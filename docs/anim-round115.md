# 采矿动作冲击反馈 · 第 115 轮动画

- 延续上一轮的连续采矿碎屑表现，统一冲击节拍与碎片飞行相位，增加短促的十字像素闪光，并让三枚不同色阶碎屑沿弧线分散、淡出。
- 效果由居民稳定相位驱动并使用连续时间计算，不依赖帧计数；减少动态效果偏好下保持静态工具动作，不绘制额外粒子。
- 仅修改 `public/pixel-scene.js` 与本记录；未改地图、状态 API、服务端、`data/` 或素材，未启动常驻服务、未 push。

**验证：**`node --check public/pixel-scene.js`、`node --check public/app.js`、`npm test`（156/156）、`git diff --check` 均通过。

**提交：**`feat: add mining impact flash and stone arcs`

**Co-Authored-By: Claude Code <noreply@anthropic.com>**
