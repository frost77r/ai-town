# 地图与资产审计 · 第 12 轮 loop

## 范围与基线

回看第 11 轮学校正式模型入口/教学窗细节及最近的面包房、咖啡馆、住宅区、工坊提交。本轮不重复改这些建筑，也不改道路、河流或居民锚点；转向诊所正式模型。诊所已有雨棚、十字标识、两侧窗扇和门把手，但近景入口缺少门框/门楣和门槛收边，左右诊疗窗只有纵向梃，玻璃分格偏弱。

## 调整

- 入口新增浅色两侧门框、门楣和低矮石质门槛；保留门扇、把手、雨棚、入口位置及建筑占地。
- 两侧窗各加一道细横梃，形成上下分格；窗扇、窗台及医疗十字位置不变。
- 以固定 `sculta-3d@0.4.7 eval --strict --scene --out public/models/clinic.glb --render /tmp/ai-town-clinic-round12.png --view iso --size 512 assets-src/clinic.sculta` 重新导出正式模型及临时预览。

## 验证与边界

- Sculta 严格场景导出成功，24 个命名部件均 `WT=ok`；预览已生成并目视抽查。
- `public/models/clinic.glb` 为 41,408 bytes，低于 200 KB；GLB v2 magic、版本及声明长度与实际长度一致。
- `npm test`：56/56 通过；`node --check public/three-scene.js` 与 `git diff --check` 通过。
- 未启动小镇服务、未修改 `data/`、地图逻辑或行为逻辑；未进行独立 GLTF viewer、浏览器实摆、碰撞/导航或移动端性能验收。

本轮只提交诊所源模型、GLB 和资产审计文档，不推送。
