# 河流方向性水流像素动画 · 第 25 轮 loop

## 本轮范围

回看第 19 轮林地夜间萤光、第 24 轮昼间蝴蝶，以及近期居民落地阴影提交。本轮只增强现有河面动态层，不重复改动林地氛围、居民阴影、地图布局或水岸/桥梁数据。

## 调整

- 在水域格点索引阶段稀疏选取水流标记，加入方向一致的短像素流线。
- 流线沿格内连续时间移动，呈现河水方向感；水面原有波光和岸边泡沫保留，河道底图不被整块覆盖。
- 尊重 `prefers-reduced-motion`：减少动态时流线固定在格内初始位置。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`npm test`（156/156）、`git diff --check`：通过。
- 未启动常驻服务，未修改 `data/`，未 push；未做浏览器截图或实机视觉验收。

## 提交

待提交。

Co-Authored-By: Claude Code <noreply@anthropic.com>
