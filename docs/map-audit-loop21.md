# 地图区标牌锚点引导线 · 第 21 轮 loop

## 本轮范围

回看第 20 轮区域标牌避让固定控件的改动。本轮继续处理标牌布局的可读性边界：概览视角下为了避开 HUD 和其他标牌，屏幕空间标牌可能离开地图上的实际分区锚点，导致区域归属不够直观。

## 调整

- 标牌被布局避让移动到离锚点较远的位置时，绘制一条低对比度虚线连接回地图锚点，并用小色点标出锚点。
- 标牌与 HUD 的避让、缩放/平移坐标及标牌位置选择规则不变；近距离标签不添加多余连线。

## 验证与边界

- `node --check public/pixel-scene.js`、`node --check public/app.js`、`npm test`（156/156）、`git diff --check`：通过。
- 未启动常驻服务，未修改 `data/`，未 push；未做浏览器实机截图或视觉验收。

## 提交

待提交。

Co-Authored-By: Claude Code <noreply@anthropic.com>
