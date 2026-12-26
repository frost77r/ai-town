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

## 第 17 轮追加：地点 pin 的选择与缩放适配

- 基于上一轮 Canvas overview 地点 hover/click pin，实现地点选择的持久高亮：缩略图中已选地点与 hover 状态拥有清晰的像素边框和不同填色，选中标签在鼠标离开后仍保留，直到选择居民、重置相机或点击其他地点。
- overview 点击地点时先将其设为选中并平滑聚焦，再派发既有 `pixel-location` 事件；地图主体点击建筑/地点也同步选中，居民选择则清除地点选择，避免高亮残留误导。
- 修正缩略图命中范围使用 anchor 自身半径而不是固定 5 CSS px：随 overview 尺寸与设备像素比适配，并以居民 marker 优先、地点 marker 次之，避免高 DPR / 窄画布下 hover 与 click 目标脱节。
- 改进小画布缩略图 hit area 与绘制边界的对应，避免缩略图下方标题区域截获无关拖拽；保留地图自由平移与原有导航行为。

## 第 17 轮追加验证

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 及 `npm test`。
- 未启动常驻服务、未修改 `data/`、未 push；未进行浏览器截图，不声称完成真实视口实机验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
