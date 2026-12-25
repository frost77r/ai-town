## 第 117 轮采矿冲击相位校准（2026-12-25）

- 回看第 116 轮采矿冲击与镐子摆动同步改动。本轮校准冲击相位：闪光/碎屑现从镐头正向摆动峰值开始，随后沿挥击收势飞散，避免上一轮标注为“下挥峰值”的相位实际落在摆动反向峰值。
- 相位继续由居民活动连续时间和稳定个体偏移驱动，保留同周期碎屑淡出、减少动态效果策略与其他活动绘制；不触及地图、API 或决策逻辑。
- 验证：`node --check public/pixel-scene.js`、`node --check public/app.js`、`npm test`（156/156）与 `git diff --check` 均通过；未启动常驻服务，未改 `data/`，未 push。
- 未做真实浏览器/设备逐帧实测。

**提交：**待提交。

**Co-Authored-By: Claude Code <noreply@anthropic.com>**
