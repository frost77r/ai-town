# 西北林地昼夜蝴蝶点缀 · 第 24 轮 loop

## 本轮范围

先回看第 18 轮林地探索空间和第 19 轮萤光记录，并确认近几轮已完成建筑屋顶、立面细节与占地约束。本轮只延续西北林地的环境层表现，不改地图、建筑、居民锚点或行为/API。

## 调整

- 在西北林地留白处增加三只小型像素蝴蝶，沿连续正弦轨迹缓慢盘旋，翅膀以时间驱动轻微拍动。
- 蝴蝶只在白昼显现、夜色渐深时淡出；尊重 `prefers-reduced-motion`，视觉层绘制在居民之前。
- 与上一轮的夜间萤光形成昼夜互补，不覆盖树木/道路或新增碰撞内容。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`：通过。
- `npm test`：156/156 通过。
- 未启动常驻服务，未修改 `data/`，未 push；未做浏览器截图或实机视觉验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
