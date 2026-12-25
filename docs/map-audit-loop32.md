# 晨露微光 · 第 32 轮 loop

## 基线与范围

复核第 31 轮记录及既有场景：夜蛾、白昼候鸟、月相、水面与河岸动画、四季花草和昼夜照明均已完成。本轮不重复天空、河流或灯下生态效果，聚焦清晨花甸的短暂露珠反光。

## 调整

- 在现有花草格点上稀疏绘制像素露光，按游戏时钟在黎明前后平滑显隐，并由独立相位产生轻微闪烁。
- 雨、雪、雾天气跳过露光；遵从减少动态效果偏好，且不引入新素材、定时器或状态写入。
- 仅改 `public/pixel-scene.js` 与本记录；不动地图布局、居民行为/API、存档或其他模块。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check`。
- `npm test`。
- 不启动常驻服务、不修改 `data/`、不 push；未进行浏览器或设备逐帧验收。

## 提交

本轮结束时提交代码与记录。

Co-Authored-By: Claude Code <noreply@anthropic.com>
