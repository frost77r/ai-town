# 地图场景打磨 · 第 16 轮 loop

## 本轮范围

回看近期 lane 提交与 `docs/map-audit-loop15.md`、`docs/map-audit-loop2.md`。上一轮补齐河边码头门窗、栈桥边梁和系船柱；当前分支最近两轮则完成现代像素农田土垄与作物层次。本轮不重复修改这些视觉资产，转向像素场景的减少动态效果体验：检查雨雪粒子在系统启用“减少动态效果”时仍持续移动的问题。

## 调整

- 雨雪效果统一读取 `prefers-reduced-motion` 状态；启用时将粒子时间固定为零，避免雨滴持续下落、雪花漂移，同时保留天气氛围的静态提示。
- 未改变地图布局、道路/河道、碰撞与居民移动插值；普通动态模式的天气速度和画法不变。

## 验证与边界

- `npm test`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js` 与 `git diff --check` 均通过。
- 未启动常驻服务，未 push；未进行浏览器截图验收。
