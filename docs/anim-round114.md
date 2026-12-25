## 第 114 轮天气氛围渲染（2026-12-25）

- 像素场景接入现有状态 API 的晴/雨/雪/雾字段；雨雪粒子与雾层使用 RAF 单调时间连续移动，天气切换以平滑缓动过渡，不改模拟状态或后端规则。
- 粒子绘制在场景与居民之下，保证居民、气泡和交互标记清晰；尊重减少动态效果偏好，并在暂停时遵循场景现有动画暂停策略。
- 仅修改 `public/pixel-scene.js` 与本记录；未修改 API/服务端、`data/`、素材或其他 lane 文件；未启动常驻服务、未 push。

**验证：**`node --check public/pixel-scene.js`、`node --check public/app.js`、`npm test`、`git diff --check`。

**提交：**待提交。

**Co-Authored-By: Claude Code <noreply@anthropic.com>**
