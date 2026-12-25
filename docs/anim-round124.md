## 第 124 轮居民社交动作节奏（2026-12-25）

- 回看第 123 轮工作台制作反馈与居民动画分支；本轮仅聚焦社交动作，不改地图、居民状态/API、路线或事件内容。
- 为聊天动作补充稳定时间相位驱动的聆听/发言轮替、轻微点头与手势，以及交替出现的像素交谈标记，让站立聊天与工作动作有明确区分。
- 所有动画量由模拟时钟和居民稳定相位推导，不依赖帧计数；尊重 `prefers-reduced-motion`，未知状态与其他动作分支不变。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
