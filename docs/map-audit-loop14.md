# 地图与资产审计 · 第 14 轮 loop

## 范围与基线

回看第 13 轮公园凉亭长椅细节及最近一批建筑立面提交。本轮不重复修改凉亭、诊所、学校、面包房或咖啡馆，转向镇政府正式模型。镇政府已有钟面与指针，但两侧高窗只有竖向分格，入口缺少明确门套与把手；公共建筑的入口尺度和窗扇结构在斜俯视下仍不够完整。

## 调整

- 两侧窗增加横向窗梃及浅石窗台，形成清晰的上下窗格和墙面收口。
- 主入口增加成对浅石门框、门楣及双门黄铜色把手，强化台阶至门洞的视觉连续性。
- 保持镇政府主体、钟楼/钟面、台阶、屋顶/旗杆的位置和尺寸不变；不改地点 ID、道路/河流、居民锚点或行为逻辑。
- 使用固定 `sculta-3d@0.4.7 eval --strict --scene --out public/models/town-hall.glb --render /tmp/ai-town-town-hall-round14.png --view iso --size 512 assets-src/town-hall.sculta` 重导出正式模型。

## 验证与边界

- 严格场景导出成功，31 个命名部件均 `WT=ok`；预览已生成并抽查。
- `public/models/town-hall.glb` 为 78,700 bytes，小于 200 KB；GLB v2 magic、版本和声明长度与文件实际长度一致。
- `npm test`：56/56 通过；`node --check public/three-scene.js` 与 `git diff --check` 通过。
- 未启动小镇服务、未修改 `data/`、地图/行为逻辑或居民锚点；未进行独立 GLTF viewer、浏览器实摆、碰撞/导航或移动端性能验收。

本轮只提交镇政府模型源文件、GLB 和审计文档，不推送。
