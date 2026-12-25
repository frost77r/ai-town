# 桥面落脚木纹 · 第 8 轮 loop（2026-12-25）

## 基线与范围

先核对最近提交和第 7 轮记录：土路脚步尘点已完成，环境动画覆盖河岸、水花、草甸、天气及树冠。本轮不重复这些效果，补足居民跨桥时的地面反馈差异。

## 调整

- 居民在桥面行走时，按距离同步步态相位绘制低对比暖色落脚木纹微光；与土路尘点互斥，不产生持久粒子。
- 基于插值后的居民脚下格检测桥面，跟随当前朝向；减少动态效果设置下关闭，非桥区域不受影响。
- 仅修改 `public/pixel-scene.js` 与本记录，不改地图、状态/API、存档或其他渲染层。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`。
- `npm test`。
- 不启动常驻服务、不修改 `data/`、不 push；未进行浏览器实机逐帧验收。

## 提交

本轮结束时提交代码与记录。

Co-Authored-By: Claude Code <noreply@anthropic.com>
