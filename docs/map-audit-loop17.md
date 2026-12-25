# 第 17 轮 loop：居民日光地面阴影（2026-12-25）

## 本轮范围

回看上一轮集市棚布微风动态与夜间灯光投影实现；两者分别覆盖建筑动效与夜间居民阴影，本轮补充日间地面光照方向，不重复建筑造型、天气或河岸效果。

## 调整

- 居民脚下新增低对比度、阶梯像素形日光投影；投影方向随平滑游戏时钟从早到晚连续变化，中午稍强、晨昏渐弱。
- 阴影仅画在角色接地层并位于角色图像下方，保留夜间灯影逻辑；不改变地图、居民位置/行为或状态 API。
- 仅修改 `public/pixel-scene.js` 与本轮审计记录。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`：通过。
- `npm test`：156/156 通过。
- 未启动常驻服务、未修改 `data/`、未 push；未进行浏览器截图，因此不声称已完成真实视口视觉验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
