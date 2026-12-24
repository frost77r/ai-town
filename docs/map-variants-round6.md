# 地图候选资产审计 · 第 6 轮

## 范围与基线

本轮接续 `docs/map-audit-round6.md` 中的审计计划；只修改 `assets-src/variants/`、`public/models/variants/` 与本证据文档，不改 12 个地点 ID、地图坐标、道路/河流/绿化布局、居民逻辑或 Three.js 主线。候选仍仅供离线 A/B，不接入运行时。

本轮针对两个已有未提交候选进行严格复核与优化：镇政府 civic 变体、带肩/髋标记的居民分件变体。首次 strict 导出揭示两个源脚本都将最终组合对象作为普通命名顶层变量，导致 `--scene` 除分件外又导出一份重叠的整体 mesh。已将组合变量改为 `_` 前缀（Sculta 不纳入 scene 导出），重新导出正式 GLB 和预览；这减少重复几何并让可选择的节点清单与意图一致。

## 资产实测

| 候选 | 结果 | 节点/网格 | GLB 大小 | bbox（源脚本 Z-up） | 额外检查 |
|---|---|---:|---:|---|---|
| `townhall-civic` | `ok=true`，0 warnings；18 parts、合计 374 triangles | 18 / 13 | 30,424 B | 3.55×3.00×3.78 m，底面 Z=0 | GLB v2 头长与实际长度一致；无图片、动画、skin；所有零件 watertight、无非流形边 |
| `resident-articulated` | `ok=true`，0 warnings；15 parts、合计 496 triangles | 15 / 15 | 47,596 B | 0.695×0.410×1.59 m，底面 Z=0 | GLB v2 头长与实际长度一致；无图片、动画、skin；左右肩/髋、身体、头发、四肢、鞋、道具和 anchor 节点均独立 |

Sculta 诊断对居民候选的两臂—躯干间距与双腿间距查询均返回 `CLEAR`（最小距离分别 0.03 m、0.08 m）；这只是静态几何间距证据，不是转动后的碰撞/动画验证。两个最终预览分别为 `/tmp/map-round1-townhall-final.png` 和 `/tmp/map-round1-resident-final.png`，已打开抽查：镇政府中央塔、旗杆、钟面和门廊剪影明确；居民是简洁分件小人，肩/髋标记很小，适合做宿主端定位参考而非可见关节装饰。

生成命令（固定本机缓存中的 `sculta-3d@0.4.7`）：

```sh
node /home/hatch/.npm/_npx/25a423798c737677/node_modules/sculta-3d/bin/sculta.mjs \
  eval --strict --scene --json --out public/models/variants/townhall-civic.glb \
  --render /tmp/map-round1-townhall-final.png assets-src/variants/townhall-civic.sculta
node /home/hatch/.npm/_npx/25a423798c737677/node_modules/sculta-3d/bin/sculta.mjs \
  eval --strict --scene --json --out public/models/variants/resident-articulated.glb \
  --render /tmp/map-round1-resident-final.png assets-src/variants/resident-articulated.sculta
```

## 地图与逻辑一致性取舍

- 12 个正式地点仍由 `public/three-scene.js` 的 `locationAssets` 映射至正式模型；本轮候选不进入该映射。镇政府候选维持约 3.55×3.00 m 占地，适合作为原模型的外观 A/B 候选，但新增高度达到 3.78 m；其旗杆、钟塔和门廊需要在真实场景中复核相邻道路视线、建筑入口前庭和模型旋转后的正面方向。
- 居民候选是 1.59 m 高，现有正式居民模型约 3.3 个建模单位；即使使用场景当前 0.85 的居民加载缩放，候选高度约 1.35 个世界单位。因此不能直接替换 12 个居民模型，除非先调整候选尺度并验证场景级统一比例。它的 `resident_arm_L/R`、`resident_leg_L/R` 节点名也不是正式居民约定的 `left_arm/right_arm/left_leg/right_leg`，不应误认为可直接驱动。
- 肩/髋标记是独立静态提示网格，GLB 不含骨骼、skin weights 或 animation clips；不证明关节 pivot 已正确设置，也不改变居民活动点位/地点映射。
- 本轮未改 12 个地点、15 条道路边、河面/桥、树木/长椅/路灯坐标或活动锚点。未运行服务；`npm test` 全部 56 项通过，`node --check public/three-scene.js` 与 `git diff --check` 通过。

## 未执行与后续

未执行独立第三方 GLTF viewer、Three.js 场景加载、地图实摆、碰撞/导航、关节驱动/动作、移动设备性能测试及 Sculta GPL-3.0 导出资产发行权总审。下一步应先对镇政府模型进行实际地图 A/B 与道路净空检查；居民候选应统一尺度和英文节点接口后再考虑任何接入。

无 `data/` 改动，无 Sculta runtime/WASM、外部贴图或 CDN 入库；未启动服务，未推送。
## 2026-12-24 Loop 1 记录

按本次地图/建模任务要求，对以上候选修复与验证后，资产源、GLB 与本文件作为单次提交提交。