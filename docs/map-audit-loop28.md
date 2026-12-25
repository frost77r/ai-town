# 季节性花草地表细节 · 第 21 轮 loop

## 基线与范围

核对最近提交与第 20 轮地图记录：树冠已经按季节变化，资源徽标、动态农田、地点辨识与地图扩容均已完成近期迭代。本轮不改静态地图、居民行为/API 或建筑，只补齐花草地表在季节切换时仍固定为春季观感的问题。

## 调整

- `drawFlowerMotion()` 按最新 `state.season` 绘制春、夏、秋、冬的花色，缺失或未知季节回退春季。
- 冬季花簇改为短小霜色种头，并降低茎叶饱和度；保留原有稳定相位轻摆与格内绘制边界。
- 季节状态驱动颜色，即使启用减少动态效果也能持续呈现；未改变地形字符、碰撞或服务端状态。

## 验证与边界

- 已通过 `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 与 `npm test`（156/156）。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器截图或实机视觉验收。

## 提交

待提交。

Co-Authored-By: Claude Code <noreply@anthropic.com>
