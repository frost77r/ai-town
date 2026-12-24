# 地图候选资产审计 · 第 7 轮

## 范围与基线

接续 `docs/map-variants-round6.md` 的离线候选策略，本轮只打磨学校建筑候选 `school-campus`，没有接入运行时 `locationAssets`，也没有调整 12 个地点、道路/河流拓扑、居民活动点位或模拟逻辑。候选保留紧凑主体占地与 `-Y` 入口，避免把美术变化误作导航或碰撞变化。

## 本轮建模改进

- 为偏置钟楼正立面增加圆形钟面、时针和分针，强化学校标志性轮廓，并使用独立节点便于后续检查/替换。
- 在前院入口两侧增加成对门柱与小型金属门闩细节，保留围栏中央通道；前院仍是静态装饰，不构成导航边界。
- 主体、屋顶、窗梃、黑板、院落铺地及场地线维持既有位置与尺寸，模型入口朝向和占地没有变化。

## 导出实测

使用本机固定 `sculta-3d@0.4.7` 缓存执行 `eval --strict --scene --json --render --view iso --size 512`。导出结果 `ok=true`、0 warnings、26 个命名 parts；逐部件报告均为 `WT=ok`、`NM=0`、`B=0`，无退化面或 NaN 顶点。PNG 预览生成于 `/tmp/ai-town-school-campus-round7.png`（512×512，不提交）。GLB 为 29,424 bytes，低于 200 KB。

GLB 容器头为 glTF 2.0，声明长度与实际字节数相符；JSON 中有 26 个节点、18 个 mesh、17 个材质、0 张图片、0 个动画、0 个 skin。节点名包含 `school_clock_face`、`school_clock_hour`、`school_clock_minute`、`school_gate_post_l`、`school_gate_post_r`、`school_gate_latch`，组合表达式没有额外导出重复整模节点。GLB 为 38,028 bytes，低于 200 KB。
生成命令：

```sh
node /home/hatch/.npm/_npx/25a423798c737677/node_modules/sculta-3d/bin/sculta.mjs \
  eval --strict --scene --json \
  --out public/models/variants/school-campus.glb \
  --render /tmp/ai-town-school-campus-round7.png --view iso --size 512 \
  assets-src/variants/school-campus.sculta
```

## 地图/逻辑一致性边界

学校正式运行时仍加载 `public/models/school.glb`；院落候选没有映射到地图，居民依旧使用现有 `school` 地点 ID 和已有活动锚点。围栏、门柱和铺地是视觉几何，不能作为居民碰撞、可达性或行为地点依据。当前验证是静态导出/几何报告，不代表已在 Three.js 地图实摆、验证镜头遮挡或验证动态可达性。

本轮 `npm test` 56/56 通过，`node --check public/three-scene.js` 与 `git diff --check` 通过。未启动服务、未修改 `data/`、未改行为逻辑核心、未推送。

## 后续

需要地图 A/B 实摆并确认旋转后的钟面/入口可见、门前通道与前庭步道衔接后，才考虑将候选替换为正式学校资产。未进行独立第三方 GLTF viewer 或浏览器场景加载测试。

本轮资产、源脚本和记录按单阶段提交。
