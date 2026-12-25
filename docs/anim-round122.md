## 第 122 轮翻土回馈收束（2026-12-25）

- 回看第 121 轮采矿目标反馈和第 15 轮地图审计；本轮不改地图布局/路网或服务端状态，聚焦翻土动作的落点可读性。
- 给翻土循环补充随挥击、回收相位连续变化的垄面高光，并让落点碎屑带短距离回落/侧移；全部由现有稳定时间相位驱动，不按帧累加，不引入随机状态。
- 保持交互动作识别、居民位置、动画周期与 `prefers-reduced-motion` 行为不变。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
