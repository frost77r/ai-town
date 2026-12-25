# 地图与资产审计 · 第 13 轮 loop

## 范围与基线

回看第 12 轮诊所正式模型和前几轮单体立面精修，本轮转向公园凉亭正式资产，不再修改诊所、学校、面包房、咖啡馆或居民区。审计 `park-pavilion.sculta` 时发现凉亭内长椅仍是整块厚座板、没有靠背，和此前已精修的公园独立道具长椅风格不一致；同时需避免改动公园占地、树木、花床及居民活动锚点。

## 调整

- 将凉亭座面拆成三条窄木板，降低整块体量感；补两根金属靠背支柱和两道木质靠背横板，使凉亭内部休憩设施与城镇长椅道具细节语言一致。
- 保持长椅原中心位置、总体长度、园地边界、凉亭四柱/屋顶、树木和花床坐标不变；仅修改模型内部家具，不改变地点 ID、道路/河流布局或活动点位。
- 以固定 `sculta-3d@0.4.7 eval --strict --scene --out public/models/park-pavilion.glb --render /tmp/ai-town-park-pavilion-round13.png --view iso --size 512 assets-src/park-pavilion.sculta` 重导出。

## 验证与边界

- 严格场景导出成功，21 个命名部件均 `WT=ok`；预览已生成并抽查。
- `public/models/park-pavilion.glb` 为 71,300 bytes，低于 200 KB；GLB v2 magic、版本及声明长度与实际长度一致，无外部贴图或动画。
- `npm test`：56/56 通过；`node --check public/three-scene.js` 与 `git diff --check` 通过。
- 未启动小镇服务、未修改 `data/`、地图/行为逻辑或居民锚点；未进行独立 GLTF viewer、浏览器实摆、碰撞/导航或移动端性能验收。

本轮只提交凉亭模型源文件、GLB 和审计文档，不推送。
