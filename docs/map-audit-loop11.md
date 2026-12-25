# 地图与资产审计 · 第 11 轮 loop

## 范围与基线

承接第 10 轮面包房入口与橱窗精细化，本轮不重复修改面包房、咖啡馆、住宅区、工坊或道路/河流布局，转向学校正式模型。审计发现学校已有钟楼、橙色入口和两侧高窗，但入口门洞与前院之间缺少明确的门框/台阶收口，窗面也只有单一竖向梃，斜俯视近景下学校入口与教学楼窗格辨识度仍不足。

## 调整

- 为学校入口补充左右门框立柱、顶部门楣和两级浅石台阶；保持原门洞位置、宽度、建筑占地和入口方向不变，台阶仅作为静态视觉过渡，不作为碰撞或导航边界。
- 为两侧教学窗增加横向上部分格和低矮窗台，延续原有金色窗框色，强化对称立面与教学楼尺度。
- 使用固定 `sculta-3d@0.4.7 eval --strict --scene --out public/models/school.glb --render /tmp/ai-town-school-round2/school.png --view iso --size 512` 重导出正式模型。

## 验证与边界

- 导出成功，25 个命名部件均 `WT=ok`；临时预览 `/tmp/ai-town-school-round2/school.png` 已生成并抽查。
- `public/models/school.glb` 为 35,540 bytes，小于 200 KB；导出输出无外部纹理、骨骼或动画。
- `npm test`：56/56 通过；`node --check public/three-scene.js` 与 `git diff --check` 通过。
- 未启动小镇服务、未修改 `data/` 或行为逻辑；未进行独立 GLTF viewer、浏览器实摆、碰撞/导航或移动端性能验收。

本轮只提交学校源模型、GLB 和审计文档，不推送。
