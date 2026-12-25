## 第 243 轮 到站位置采样统一（2026-12-25）

- 回顾第 242 轮：到站位置、落点抬升及步态淡化已经共享 `smoothStep`，但点击命中/镜头跟随的 `visualPointFor` 与绘制深度排序仍各自计算同一段到站曲线，后续调整时存在采样分叉风险。
- 提取 `arrivalSample` 作为到站状态的单一采样入口，统一位置、settling 进度和缓动权重；居民点击命中、跟随目标、深度排序及最终绘制复用同一帧样本，避免到站最后几帧出现镜头/命中点与精灵位置微小错位。
- 不改变路线、恒速巡航、速度档位、到站时长、步态距离采样或驻点分配；仅修改 `public/pixel-scene.js` 与本轮动画记录，未改 `server.js`，未启动常驻服务。

**验证：**`npm test`、`node --check public/pixel-scene.js`、`node --check public/pixel-map.js`、`node --check public/app.js`、`git diff --check`。

**实机待验：**部署版仍需确认 1x/4x 到站时居民、镜头跟随和点击命中保持同点，静置观察连续行走、跨区沿路可见及拥挤驻点无叠人卡墙。

_（第 243 轮，2026-12-25）_
