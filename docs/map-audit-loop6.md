# 地图与资产审计 · 第 6 轮 loop

## 范围与发现

回看第 5 轮公园长椅铺地，以及既有街灯、河桥、居民活动锚点和道路前庭。本轮不重复修改这些结构，转向 12 个正式地点建筑资产的近景识别细节。图书馆入口与高窗在斜俯视镜头下仍显得收口不足；广场喷泉池沿和铺装边界缺少细微层次。

## 调整

- `assets-src/library.sculta`：增加黄铜门把手、入口横梁、两扇高窗横梃；保持建筑占地、入口朝向和材质风格。
- `assets-src/square-fountain.sculta`：增加内圈池沿、四角低矮铺地嵌条；池水、喷泉中心和占地不变。
- 使用固定 `sculta-3d@0.4.7 eval --strict --scene --render --view iso --size 512` 重导出对应 GLB。未改地点 ID、道路/河流布局、居民活动点位、行为逻辑或 `data/`。

## 验证与边界

- `library.glb`：18 个部件，39,236 bytes，所有部件 `WT=ok`，小于 200 KB；预览 `/tmp/ai-town-library-round6.png` 已生成并抽查。
- `square-fountain.glb`：11 个部件，62,160 bytes，所有部件 `WT=ok`，小于 200 KB；预览 `/tmp/ai-town-square-round6.png` 已生成并抽查。
- `npm test`、`node --check public/three-scene.js`、`git diff --check` 通过。
- 未启动小镇服务；未修改 `data/`；未进行独立 GLTF viewer、浏览器实摆、碰撞/导航或移动端性能验收。
