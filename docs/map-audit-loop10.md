# 地图与资产审计 · 第 10 轮 loop

## 范围与基线

承接第 9 轮咖啡馆入口和经营细节，本轮转向面包房正式模型；不重复修改咖啡馆、住宅区、工坊或地图布局。先运行基线 `npm test`，56/56 通过。面包房已有双侧窗和门把手，但入口仍缺少明确门框收口，橱窗缺少横向分格，窗下与门槛区域的地面过渡较弱。

## 调整

- 入口两侧新增浅金色门框立柱与横向门楣，区分门扇和招牌，保持门洞位置与宽度不变。
- 两扇橱窗增加横梃与低矮窗台，强化烘焙展示窗的分格和立面层次，不遮挡既有竖梃。
- 入口增加浅石色门槛，视觉连接建筑正立面与街侧前庭；不改变场景道路、入口朝向或居民活动锚点。
- 使用固定 `sculta-3d@0.4.7 eval --strict --scene --out public/models/bakery.glb --render /tmp/ai-town-bakery-round10.png --view iso --size 512` 重新导出正式模型并生成临时预览。

## 验证与边界

- `sculta-3d@0.4.7 eval --strict --scene` 成功，20 个命名部件均 `WT=ok`；临时预览 `/tmp/ai-town-bakery-round10.png` 已生成并抽查。
- `public/models/bakery.glb` 为 40,636 bytes，小于 200 KB；GLB v2 容器头、版本和声明长度与实际文件长度一致。
- `npm test`：56/56 通过；`node --check public/three-scene.js` 与 `git diff --check` 通过。
- 未启动小镇服务、未修改 `data/` 或行为逻辑。未进行独立 GLTF viewer、浏览器实摆、碰撞/导航或移动端性能验收；资产导出不代表这些运行时质量已验证。

本轮只提交面包房源模型、GLB 和资产审计文档，不推送。
