## 第 131 轮 像素居民转向跟随模拟倍率（2026-12-25）

- 居民路线已按 1x/2x/4x 缩放行进时间，但拐点朝向融合仍固定使用 110ms，快进时会显得转身拖沓、慢速时则相对过急。本轮让新发生的朝向过渡时长随当前速度倍率反向缩放，保持转向与步行节奏一致。
- 保留路线插值、距离驱动步态和已有跟随行为；只改 `public/pixel-scene.js` 与本记录，未改服务端，未启动常驻服务。

**验证：**`npm test`（156 项通过）、`node --check public/app.js`、`node --check public/three-scene.js`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`git diff --check`。
