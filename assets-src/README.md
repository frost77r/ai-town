# Sculta 地点与居民资产说明

本目录包含阶段 3a 的 12 个地点建筑，以及阶段 3b 的 12 位居民和一组城镇道具源脚本。源脚本仅用于离线建模；网站运行时只读取 `public/models/*.glb`，不会加载本目录，也不包含 Sculta 引擎/WASM/运行时代码。

## 工具、来源与授权

- 生成工具：`sculta-3d@0.4.7`，通过本地 `npx -y` 临时调用；Sculta 项目来源为 `wrong-nebula/sculta`，工具许可证为 GPL-3.0。
- 资产内容：几何、材质和脚本为本仓库为 AI 小镇制作的原创低多边形资产；没有外部贴图或远程资源。
- GPL 工具只参与离线生成，不随本仓库分发，不把工具实现复制到仓库。若分发或改造导出资产，应继续核对 Sculta 项目对导出物的权利和分发要求。

## 重新生成与检查

从仓库根目录执行（需要 Node 22 与网络/本地 npm 缓存来解析指定 npm 包）：

```sh
mkdir -p public/models /tmp/ai-town-model-check
for f in assets-src/*.sculta; do
  slug=${f##*/}
  slug=${slug%.sculta}
  npx -y sculta-3d@0.4.7 eval --scene \
    --out "public/models/$slug.glb" \
    --render "/tmp/ai-town-model-check/$slug.png" --view iso --size 512 "$f" || exit 1
done
```

命令使用 `--scene`，因此会导出脚本中的全部命名部件，而不是最后一个部件。预览放在 `/tmp`，不提交到仓库。检查导出日志为 `OK`，每个网格为非空且 `WT=ok`，预览 PNG 存在。确认 GLB 非空且小于 200 KB：

```sh
find public/models -name '*.glb' -size +199k -print
find public/models -name '*.glb' -size 0 -print
```

上述命令均应无输出。源脚本按 Sculta 坐标约定建模为 Z 轴向上、地面接近 `Z=0`；GLB 导出时转换为 glTF 常用的 Y 轴向上，实测落地高度在 `Y=0` 附近。地点入口朝向源坐标 `-Y`（居民不适用入口约定）。Three.js 集成时以 GLB 的 Y-up 坐标为准，不要重复旋转轴向。

## 居民与城镇道具（阶段 3b）

- **地图定位约定（Three.js）**：`public/three-scene.js` 的 `locationLayout` 复用 `server.js` 的 12 个地点 ID；建筑、道路端点和居民状态位置必须统一经过 `scenePoint(id)` 映射。居民 `location`/`workplace`/`home` 是地点 ID，不得直接当作世界坐标。导出的 GLB 入口朝向 Three.js 局部 `+Z`；场景按地点道路邻接方向旋转建筑立面，让入口面向道路/活动锚点，改动时应检查码头、广场等非传统建筑的朝向是否仍合理。场景河道沿 Z 轴，按像素地图河岸的折点布置西岸，东岸延伸至城镇外缘；桥面横跨 X 轴，在 `river` 地点的 Z 坐标处覆盖两岸，桥头板应接上河边地点的道路。河边 `river` 地点是西岸活动点：与其相连的三维道路端点也必须采用西岸锚点，避免路线网格穿过水面；桥是唯一跨河道路。普通道路板从端点向内缩进 1.35 个场景单位，避免穿过建筑中心，同时为入口前庭保留过渡空间；调整建筑缩放或道路宽度时应复核所有地点的边缘连接。河岸石、护栏与码头入口应留出可通行连接，避免树篱、路灯或其他道具遮挡地点模型与道路。三维道路边集合需与 `public/app.js` 的像素地图 `edges` 同步，否则居民的地图路线会出现无道路可走的捷径；绿化与道具只表达环境，不新增状态地点或改变模拟逻辑。河边码头地点锚点必须落在西岸陆地，不能按相邻地点平均方向把居民推入水面；码头模型自身可跨岸延伸。
- 居民 GLB 以 `resident-<id>.glb` 命名，ID 对应 `server.js` 的 12 位居民。每个模型至少包含独立命名的 `body`、`head`、`hair`、`left_arm`、`right_arm`、`left_leg`、`right_leg`，可分别驱动；脚和职业小道具也独立命名。人物身高约 3.3 个建模单位，地面位于 Z=0 附近。
- `town-props.glb` 是可复用道具组，包含树、路灯、长椅和桥的命名分件；地图放置时按节点名称复用/拆分。
- 居民模型静态无骨骼动画，Three.js 阶段用独立分件变换实现动作；衣色和职业小道具用于辨识。
- 阶段 3b 实际逐个导出并生成 `/tmp/ai-town-3b-previews/*.png` 预览；日志、节点名、GLB 容器头、体积和预览均实际检查。预览仅保留在 `/tmp`，不提交。
- `school-campus.sculta` 是学校院落候选：保留紧凑建筑占地和 `-Y` 入口，补充可辨认的塔钟、入口门柱、前院铺地与操场线；不得把静态围栏/铺地视为碰撞或导航边界。候选 GLB 位于 `public/models/variants/school-campus.glb`，不是运行时 `locationAssets` 的正式替换。
- 候选导出使用本地固定 `sculta-3d@0.4.7` 缓存并开启 `--strict --scene`；Sculta scene 规则会排除顶层变量名前缀 `_` 的模型，因此可用 `_` 命名组合表达式，同时保留需要导出的零件为普通变量名。导出后检查 GLB 节点名，不仅检查零件数。

- **当前地图接入审计（2026-12-24，第 1 轮 loop）**：恢复场景层的街侧一致性：居民加载与每帧目标位置都使用同一 `activityAnchors` 和稳定 `residentSlots`，不再把居民放在建筑中心；地点模型入口也在正式加载与兼容模型路径统一朝向街侧锚点。三维道路从同一街侧锚点出发，按现有 `edges` 为每个邻接方向生成独立前庭短接，道路主体向内缩进 1.35 个场景单位，避免穿过建筑占地。未改地点 ID、道路拓扑、像素地图、居民行为或 GLB 资产；`river` 仍固定西岸锚点。此调整只表达地图渲染/活动点位一致性，前庭与道路不是碰撞或导航证明。
- 本轮验证：`npm test` 56/56 通过；`node --check public/three-scene.js` 与 `git diff --check` 通过。未启动服务、未修改 `data/`，未进行独立 GLTF viewer、浏览器实摆、碰撞/导航或移动端性能测试。

- 本轮地图/建模审计（2026-12-24，第 14 轮 loop）：镇政府两侧高窗增加横向窗梃和浅石窗台，入口增加成对浅石门框、门楣与双门把手；保留主体、钟楼/钟面、屋顶旗杆、台阶、地图及居民锚点不变。固定 Sculta `0.4.7 eval --strict --scene` 重导出正式模型，31 个命名部件均 `WT=ok`，预览已生成并抽查，GLB 为 78,700 bytes（小于 200 KB）。详见 `docs/map-audit-loop14.md`。
- 本轮地图/建模审计（2026-12-24，第 15 轮 loop）：河边码头落地亭原只有无识别细节的整块墙体，长栈桥也缺少边梁和远端系船点；补充亭子正面门框/门把手/门槛、两侧分格窗及窗台，栈桥两侧边梁、远端系船柱与柱帽。保持共享河道、码头占地、入口方向、`river` 西岸活动锚点、道路/居民逻辑不变；资产继续不含独立水面。使用固定 Sculta `0.4.7 eval --strict --scene` 重导出，29 个命名部件均 `WT=ok`，预览已生成并抽查，GLB 低于 200 KB。详见 `docs/map-audit-loop15.md`。
- 本轮地图/建模审计（2026-12-24，第 13 轮 loop）：公园凉亭内长椅仍为整块座板且无靠背，与独立公园长椅道具细节语言不一致；将座面拆为三条窄木板，补金属靠背支柱和两道木质靠背横板。保留长椅中心/长度、凉亭主体、园地、树木、花床及地图居民活动点位不变。固定 Sculta `0.4.7 eval --strict --scene` 重导出正式模型并生成临时预览；严格检查通过，GLB 低于 200 KB。详见 `docs/map-audit-loop13.md`。
| `cafe` | 咖啡馆 | 高立面、酒红遮阳棚、户外桌 |
| `library` | 图书馆 | 对称台阶、书脊式立柱、深蓝檐顶 |
| `clinic` | 诊所 | 青绿色檐顶、入口雨棚、红十字 |
| `school` | 学校 | 双层体量、中央钟楼、操场 |
| `town-hall` | 镇政府 | 对称塔楼、尖顶、旗杆和旗帜 |
| `market` | 市场 | 开放摊棚、三根立柱、柜台 |
| `workshop` | 工坊 | 高厂房、炭灰顶、粗烟囱、橙色大门 |
| `residential-area` | 住宅区 | 三栋不同高度、红蓝绿屋顶和院落 |
| `park-pavilion` | 公园凉亭 | 四柱开敞凉亭、草地和树 |
| `square-fountain` | 广场喷泉 | 铺地、圆形水池、中央水柱、边缘环饰 |
| `riverside-pier` | 河边码头 | 河面、木栈桥、系船柱、河边小亭 |

## 版本提交边界

不要在 `data/` 下生成或提交模拟存档；不要把预览 PNG 复制到网站静态目录；不要把 npm 缓存、`node_modules/`、Sculta 二进制或 WASM 纳入提交。

## 版权声明

本目录中的资产脚本和导出资产由本项目生成。Sculta 工具是独立的 GPL-3.0 项目，仅作为离线工具使用；本仓库不重新分发该工具本身。

## 地图资产审计记录（2026-12-24）

- 本轮地图/建模审计（2026-12-24，第 2 轮 loop）：镇政府正式模型补充独立钟面、时针、分针和中心轴，强化斜俯视镜头下的公共地标识别；河道桥面从 5.8 扩至 6.1 个场景单位并同步延长木板，按 `z=2.3` 河岸折点覆盖两岸；四块河岸石重新保持在西岸陆地。未改地点 ID、道路拓扑、居民锚点或行为逻辑。镇政府 GLB 使用固定 `sculta-3d@0.4.7` 重新导出，22 个部件均 `WT=ok`，体积 55,256 bytes，小于 200 KB；预览 `/tmp/ai-town-model-check-round2/town-hall.png` 已生成并检查。
- 本轮验证：`npm test` 56/56 通过；`node --check public/three-scene.js` 与 `git diff --check` 通过。未启动服务、未修改 `data/`，未进行独立 GLTF viewer、浏览器实摆、碰撞/导航或移动端性能测试。
- 场景审计：`public/three-scene.js` 与 `public/app.js` 中道路边集合一致（15 条）；12 个地点 GLB 与 `locationAssets` 映射齐全，全部非空且低于 200 KB。未重导出建筑，不修改 `data/`，不启动服务。
- 上轮对照三维河道折点与桥位复核：在 `z=2.3` 处河岸西缘为 `x≈15.1`、东缘为 `x=21.2`；桥中心 `x=18.15`，桥面宽度调整为 `6.1`，使两端分别抵达两岸，而不是悬空或压入岸线。桥头板仍与桥面相接，且河边活动道路保持在西岸。此调整只修正静态桥梁几何，不改变像素地图边集合或居民路线逻辑。
- 第二轮在上一轮道路前庭缩进、河岸树木避让基础上，修正建筑朝向一致性：建筑入口原先全部保持导出默认方向，未利用各地点的道路邻接关系。加载时根据活动锚点方向旋转 GLB，使局部 `+Z` 正面朝向可达道路；不改变地点 ID、路线图、居民位置或模拟行为。
- 依据 Sculta 源脚本中入口位于 `-Y` 且导出后 Y-up 的约定，Three.js 局部正面为 `+Z`；旋转公式 `atan2(frontX, frontZ)` 将正面映射到水平目标向量。地点没有方向偏移时保持原朝向。非传统建筑（喷泉、凉亭、码头）需在后续视觉抽查中确认整体旋转仍符合其场地语义。
- 变更范围仅为场景呈现与资产约定；未重导出模型、未启动服务、未修改 `data/`。自动化测试及差异检查结果见本轮提交说明。

- 本轮地图/建模审计（2026-12-24，第 12 轮 loop）：承接学校正式模型入口和窗格精细化，本轮转向诊所正式模型。入口补浅色门框立柱、门楣和低矮石质门槛；左右诊疗窗增加横向分格，保留雨棚、门扇、窗台、十字标识、建筑占地及入口方向。固定 `sculta-3d@0.4.7 eval --strict --scene --out public/models/clinic.glb --render /tmp/ai-town-clinic-round12.png --view iso --size 512 assets-src/clinic.sculta` 重导出，24 个命名部件均 `WT=ok`，预览已生成并抽查，`clinic.glb` 41,408 bytes（小于 200 KB）。`npm test` 56/56、`node --check public/three-scene.js`、`git diff --check` 与 GLB v2 容器检查通过；未改地图/居民逻辑或 `data/`，未启动服务。详见 `docs/map-audit-loop12.md`。

- 本轮场景道具细节优化：公园长椅由整块座板/靠背改为多条木条、独立支脚和扶手，增强近景可读性；街灯补充顶部灯罩和落地底座，保持原放置点不变。道具均为低面数基础几何，不改变地点、道路、居民锚点或行为逻辑。
- 本轮地图细节复核：为各地点街侧活动锚点到内缩道路端点之间补上浅色前庭步道，填补“居民锚点与建筑入口对齐、但地面铺装中断”的视觉空档；步道按活动锚点朝向旋转且不穿过建筑占地。另将第三张公园长椅移回公园绿地，避免孤立在镇中心道路附近；未改动地图拓扑、活动锚点或居民状态逻辑。
- 本轮地图/建模审计（2026-12-24，第 7 轮 loop）：工坊正立面原有单侧窗框、宽体橙色双扇门缺少门套与拉手，屋顶大面积炭灰色平面也缺少板缝层次。本轮先补齐另一侧窗与窗台/横梃，再加入门框立柱、双门拉手、两侧正立面支撑柱及三道屋面纵向压缝条。保持原建筑占地、入口位置和朝向，未更改地图布局、地点/居民锚点或行为逻辑。使用固定 `sculta-3d@0.4.7 eval --strict --scene --render --view iso --size 512` 重导出 `workshop.glb`，28 个命名部件均 `WT=ok`，预览 `/tmp/ai-town-workshop-round7.png` 已生成并抽查；资产预算与回归结果见 `docs/map-audit-loop7.md`。
- 本轮验证：`npm test`、`node --check public/three-scene.js`、`git diff --check`；未启动服务、未修改 `data/`，未进行独立 GLTF viewer、浏览器实摆、碰撞/导航或移动端性能验收。

- 本轮地图连接审计：上一轮前庭步道按每个地点汇总邻居后的单一平均方向绘制，但道路分别朝各邻接地点延伸；多路口地点可能出现步道与真实道路方向不一致。现改为按现有 `edges` 为每个地点—邻居组合绘制独立前庭短接，长度与道路端点内缩量相同，逐条接到对应道路端点。居民活动锚点、建筑朝向、道路拓扑与路径算法均未改变；河边仍从西岸活动锚点接路。未重导出 GLB、未修改 `data/`、未启动服务。
- 本轮验证：运行 `npm test`、`node --check public/three-scene.js` 与 `git diff --check`；未启动服务。

- 本轮河岸道具审计：发现两块河岸石放在 `x≈19`，但河面在对应河段从西岸 `x≈15–17` 延伸至东岸 `x=21.2`，因此石块实际漂在水道内。将其移至西岸陆地（`x=14.85/15.0`），并按对应河道折点复核四块石头均不侵入水面；桥、河边地点锚点、道路拓扑与居民位置不变。未改 GLB、未修改模拟行为或 `data/`，未启动服务。
- 本轮验证：运行 `npm test`、`node --check public/three-scene.js` 和 `git diff --check`；未启动服务。

- 本轮码头模型审计：`riverside-pier.sculta` 原先自带一整块方形水面，放入场景后会与弯曲主河道重叠，形成直边水域；移除资产内重复水面，河面由场景河道统一表达。栈桥补充五道横向木板纹理，增强斜俯视下的木质识别度；保留岸线、木栈桥、系船柱和亭子布局，不改地点锚点、道路或居民逻辑。使用固定 `sculta-3d@0.4.7` 重导出 GLB 并生成临时预览，导出 11 个命名部件且均 `WT=ok`；未启动服务、未改 `data/`。
- 本轮验证：预览 `/tmp/ai-town-riverside-pier-round7.png` 已生成；运行 `npm test`（16/16 通过）、`node --check public/three-scene.js` 和 `git diff --check`。GLB 容器头/长度有效，11 个命名节点与 6 个网格/材质有效，无图片或动画，体积 12,952 bytes（小于 200 KB）。

- 第 9 轮诊所立面精细化：诊所右侧窗补充窗梃与窗台，入口增加黄铜色门把手；红十字移至右上方立面，避免与窗洞中心重叠，保持入口雨棚与整体占地不变。使用固定 `sculta-3d@0.4.7` 重导出 `clinic.glb` 并生成 `/tmp/ai-town-clinic-round9.png`；18 个部件均 `WT=ok`，预览已检查，GLB 容器有效且为 36,896 bytes（小于 200 KB）。测试 `npm test` 16/16 通过，`node --check public/three-scene.js`、`git diff --check` 通过。没有改变地图布局、居民锚点、行为逻辑或 `data/`，未启动服务。
- 第 10 轮市场模型精细化：补齐遮阳棚左右外侧支柱，避免宽檐顶边缘显得悬空；两组柜台增加深色前饰板与金色嵌板，并在农产品陈列中增加错色果蔬，强化摊位分区和经营细节。变更仅限 `market.sculta` 与对应 GLB，不改变市场地图占地、入口方向、活动锚点或居民地点映射。使用固定 `sculta-3d@0.4.7 eval --scene --render --view iso --size 512` 重导出，37 个命名部件均 `WT=ok`，已生成并目视检查 `/tmp/ai-town-market-round10.png`；GLB 为 116,680 bytes，低于 200 KB。`npm test` 16/16 通过，`node --check public/three-scene.js` 与 `git diff --check` 通过。未启动服务、未修改 `data/`。
- 第 9 轮咖啡馆模型精细化：为遮阳棚增加两条克制的浅色条纹，补入口门槛与黄铜门把手，并在户外桌添加杯具；仅增加立面/经营识别细节，不改变咖啡馆主体占地、入口朝向、既有桌椅和地图活动点位。使用固定 `sculta-3d@0.4.7 eval --strict --scene --out public/models/cafe.glb --render /tmp/ai-town-cafe-round9.png --view iso --size 512` 重导出，20 个命名部件均 `WT=ok`，预览已生成并抽查，GLB 47,704 bytes（小于 200 KB）。`npm test` 56/56 通过，GLB v2 容器长度与文件一致；未改场景逻辑、`data/`，未启动服务。
- 第 10 轮面包房模型精细化：入口增加门框立柱与门楣，双侧橱窗增加横梃及窗台，并补浅石色门槛，强化入口收口、展示窗分格与街侧地面过渡；保持门洞位置/宽度、建筑占地/朝向、道路和居民活动锚点不变。使用固定 `sculta-3d@0.4.7 eval --strict --scene --out public/models/bakery.glb --render /tmp/ai-town-bakery-round10.png --view iso --size 512` 重导出，20 个命名部件均 `WT=ok`，预览已生成并抽查，GLB 40,636 bytes（小于 200 KB）。`npm test` 56/56 通过，GLB v2 容器长度与文件一致；未改场景逻辑、`data/`，未启动服务。详见 `docs/map-audit-loop10.md`。
- 第 11 轮学校模型精细化：入口补充左右门框、门楣和两级浅石台阶，两侧教学窗增加横向分格与窗台；保持学校主体占地、钟楼、入口方向、道路和居民活动锚点不变。使用固定 `sculta-3d@0.4.7 eval --strict --scene --out public/models/school.glb --render /tmp/ai-town-school-round2/school.png --view iso --size 512` 重导出，25 个命名部件均 `WT=ok`，预览已生成并抽查，GLB 35,540 bytes（小于 200 KB）。`npm test` 56/56 通过，`node --check public/three-scene.js` 与 `git diff --check` 通过；未改场景逻辑、`data/`，未启动服务。详见 `docs/map-audit-loop11.md`。
- 第 6 轮地图/建模审计：图书馆增加黄铜门把手、入口横梁和两扇高窗横梃；广场喷泉增加内圈池沿与四角铺地嵌条，增强斜俯视下的入口尺度和铺装边界。两项均不改变建筑占地、入口朝向、地点 ID、道路/河流布局或居民活动点位。固定 `sculta-3d@0.4.7 eval --strict --scene --render --view iso --size 512` 重导出并生成 `/tmp/ai-town-library-round6.png` 与 `/tmp/ai-town-square-round6.png`；`library.glb` 18 部件、39,236 bytes，`square-fountain.glb` 11 部件、62,160 bytes，均 `WT=ok` 且小于 200 KB。`npm test`、`node --check public/three-scene.js`、`git diff --check` 通过；未启动服务、未修改 `data/`。
- 第 6 轮地图/建模审计：图书馆增加黄铜门把手、入口横梁和两扇高窗横梃；广场喷泉增加内圈池沿与四角铺地嵌条，增强斜俯视下的入口尺度和铺装边界。两项均不改变建筑占地、入口朝向、地点 ID、道路/河流布局或居民活动点位。固定 `sculta-3d@0.4.7 eval --strict --scene --render --view iso --size 512` 重导出并生成 `/tmp/ai-town-library-round6.png` 与 `/tmp/ai-town-square-round6.png`；`library.glb` 18 部件、39,236 bytes，`square-fountain.glb` 11 部件、62,160 bytes，均 `WT=ok` 且小于 200 KB。`npm test`、`node --check public/three-scene.js`、`git diff --check` 通过；未启动服务、未修改 `data/`。
- 采用固定 `sculta-3d@0.4.7 eval --scene --render --view iso --size 512` 逐个重新导出 6 个模型，并生成临时 PNG；六次均显示 `OK`，构件网格 `WT=ok`。预览已逐张抽查；六个 GLB 均非空且小于 200 KB。未启动服务、未修改 `data/`、未改行为逻辑核心。
- 采用固定 `sculta-3d@0.4.7 eval --scene --render --view iso --size 512` 逐个重新导出 6 个模型，并生成 `/tmp/ai-town-model-check-round8/{bakery,cafe,library,school,residential-area,park-pavilion}.png`；六次均显示 `OK`，构件网格 `WT=ok`。预览已逐张抽查；六个 GLB 均非空且小于 200 KB。未启动服务、未修改 `data/`、未改行为逻辑核心。
- 本轮验证：`npm test` 16/16 通过；`node --check public/three-scene.js`、`git diff --check` 通过。`public/three-scene.js` 和 15 条道路边未变更。

后续 Three.js 阶段应以 GLB 实测加载结果为准，补充 MIME、坐标轴适配和资源缓存策略。
```