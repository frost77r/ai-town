## 第 119 轮伐木冲击回弹与木屑淡出（2026-12-25）

- 承接第 118 轮采矿冲击粉尘和上一轮伐木循环；本轮聚焦伐木命中反馈，不重复扩图或改行为/API。
- 树干在命中相位加入轻微连续回弹；木屑按各自飞散进度逐步淡出，让命中、碎屑与回弹共享稳定时间相位，不依赖帧数或随机值。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`（156/156）通过；未启动常驻服务、未修改 `data/`、未 push，未做浏览器实机逐帧验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
