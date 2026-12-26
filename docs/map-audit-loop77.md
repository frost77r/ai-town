## 第 12 轮 loop：指针取消后清理全景悬停（2026-12-26）

- 先复核最近提交与 `map-audit-loop76.md`，确认全景 hover 清理与 viewport clamp 已完成；本轮仅补足指针捕获期间离开 Canvas 后，在释放/取消时悬停状态仍可能残留的问题。
- 抽出统一 hover 清理函数，并在 pointerup、pointercancel/lostpointercapture 与窗口 blur 结束拖拽时调用；正常 pointerleave 仍尊重活动拖拽，不破坏边缘连续导航。
- 验证：`node --check public/pixel-scene.js`、`git diff --check`、`npm test`（156 项全过）。未启动常驻服务、未 push、未做浏览器实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
