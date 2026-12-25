# 水面微型掠影 · 第 29 轮 loop

## 基线与范围

先核对第 28 轮地图记录与最近提交：河岸芦苇、涟漪、鱼群转身、倒影，以及林地萤火虫/蝴蝶等动态细节已经存在。本轮不重复岸边植物或鱼类动画，补充另一种更轻的开放水域微动，让河面在白天也有细小生命感。

## 调整

- 从既有水面标记中确定性筛选最多 12 个掠水小点，使用稳定相位沿极小椭圆轨迹移动，并随昼夜调整对比度。
- 小点与短足像素限制在各自水面图块内，避免越岸遮挡；尊重减少动态效果偏好。
- 仅改 `public/pixel-scene.js` 与本记录，不改地图、行为状态/API、存档或其他文件。

## 验证与边界

- 已通过 `node --check public/pixel-scene.js`、`node --check public/app.js`、`git diff --check` 与 `npm test`（156/156）。
- 未启动常驻服务、未修改 `data/`、未 push；未做浏览器实机逐帧验收。

## 提交

`feat: add subtle water skimmer motion`

Co-Authored-By: Claude Code <noreply@anthropic.com>
