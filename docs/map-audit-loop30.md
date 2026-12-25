# 月相夜空细节 · 第 30 轮 loop

## 基线与范围

核对最近提交与第 29 轮记录：水面掠影已经完成，本轮不重复水体动画，补足已有昼夜天空在夜间仅有星点、缺少月亮主体的空缺。`/api/state` 已暴露 `day`，按日序在前端表现月相，不触及服务端状态。

## 调整

- 新增 Canvas 阶梯像素月亮，夜色增强时淡入，依据小镇日序呈现新月至满月的渐变月相。
- 月亮位于地图天空角落，绘制面积保持紧凑；不改变居民、建筑、路线及其他场景层。
- 支持现有减少动态效果设置：月相跟随状态日序，夜间明暗遵循现有连续色调。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 通过。
- `npm test` 156/156 通过。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器截图或设备端逐帧检查。

## 提交

待提交。

Co-Authored-By: Claude Code <noreply@anthropic.com>
