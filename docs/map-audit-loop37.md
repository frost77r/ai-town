# 雨天路面积水脚步涟漪 · 第 9 轮 loop（2026-12-25）

## 基线与范围

先查看近期提交及第 8 轮记录：干燥土路已有步态同步尘点，桥面已有落脚木纹微光；此前也加入雨天地面积水。本轮让现有雨天积水与居民行走产生局部反馈，不重复增加环境粒子层。

## 调整

- 居民在雨天踩过已标记的路面积水格时，按实际步态落脚相位绘制短暂扩散涟漪与水珠像素。
- 特效绑定当前插值脚下 tile，不保留粒子、不改速度或路线；非雨天、静止与减少动态效果时不触发。
- 仅修改 `public/pixel-scene.js` 与本记录，不改地图、状态/API、存档或居民行为。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`。
- `npm test`。
- 不启动常驻服务、未修改 `data/`、不 push；未做浏览器实机逐帧验收。

## 提交

本轮结束时提交代码与记录。

Co-Authored-By: Claude Code <noreply@anthropic.com>
