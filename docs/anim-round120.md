## 第 120 轮伐木目标树冠与冲击摇晃（2026-12-25）

- 回看上一轮伐木冲击回弹实现与第 119 轮记录；不重复改木屑飞散/树干回弹，本轮让伐木目标更清晰可辨。
- 在既有伐木动作旁绘制紧凑像素树冠，并让树冠仅在命中相位轻微摇晃、随后随冲击自然归位；相位由视觉时间和居民稳定偏移确定，减少动态效果时保持静止。
- 仅修改 Canvas 场景与本轮记录，不改变地图、居民行为、状态/API 或 `data/`。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`（156/156）通过；未启动常驻服务，未 push，未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
