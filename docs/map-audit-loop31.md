# 灯下夜蛾 · 第 31 轮 loop

## 基线与范围

核对第 30 轮记录与最近提交：白昼候鸟、月相、水面掠影、河流涟漪/倒影/鱼群、芦苇和季节花草动画均已存在。本轮不重复天空或水面装饰，补充与现有路灯照明相呼应的夜间微生态细节。

## 调整

- 在已有地图灯位周围绘制两只不同相位、不同椭圆轨迹的微型夜蛾，随夜色平滑显现并随昼光隐去。
- 夜蛾只在灯位附近小范围盘旋，不覆盖居民活动特效；尊重减少动态效果设置，灯位为空时安全跳过。
- 仅改 `public/pixel-scene.js` 与本记录；不触及地图、居民行为/API、存档或其他模块。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 通过。
- `npm test` 通过（156/156）。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器截图或设备端逐帧验收。

## 提交

待提交。

Co-Authored-By: Claude Code <noreply@anthropic.com>
