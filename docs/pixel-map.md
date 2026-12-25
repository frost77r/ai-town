## 当前地图基线（2026-12-25）

当前主地图为 **96×72 格**（每格 16px，1536×1152px），是原 64×48 格的 2.25 倍面积。它保留服务端的 12 个地点 ID、12 栋建筑、门外土路接驳和 12 个 anchors，并将可探索空间分成中央村绿地、社区农田、蜿蜒河谷、河东果园、东境林野和南境林间湖。当前静态目录包含 41 条路径、3 座主河木桥、3 块菜畦和 32 个交互点；东境与南境的野外点位复用 `river` / `park` 地点归属，不新增服务端地点或居民剧本。

`PixelMap.validate()` 是地图侧契约自检，当前应返回 `{ok:true, errors:[]}`。交互点、资源再生、工具/天气/季节限制、居民决策和存档仍由 `server.js` 负责；地图数据只提供可达的目标格、接驳格、推荐路径和沙盒能力提示。

---

## 第 3 轮 loop 记录（2026-12-25）

- 先复核上一轮东侧探索提交、文档与 `server.js` 地点表；保留 12 个服务端地点 ID、建筑门口、主路网和既有交互语义，不重复做已经完成的扩容与东境林野。
- 将 96×72 地图的南侧外围补成可探索的第二野外分区：新增南境林间湖、芦苇湖木桥、林间清地、林木与野花，并以 `south-wilds-trail` / `reed-lake-crossing` / `south-clearing-loop` 接入东侧环路。
- 增加芦苇湖钓点、南林木材点、南林野花三个交互点；它们只提供地图侧能力提示，复用 `river` / `park` 地点归属，不添加 server.js 地点或写死居民剧本。
- 更新 `spawnZones`、`districts`、`regions`、河边/公园能力目录和开放探索区目录，使相机、迷你地图、AI 候选点查询都能识别扩展区域。
- 仅修改 `public/pixel-map.js` 与本说明；不改 `server.js`、场景 renderer、居民行为/API、存档或素材。

验证：地图加载后为 96×72 格、12 个地点/建筑、41 条路径、3 座主河木桥、32 个交互点；`PixelMap.validate()` 返回 `{ok:true, errors:[]}`，并运行 `npm test`。新增点位仍由服务端规则裁定库存、工具、天气、季节和存档状态；不启动常驻服务、不 push。

---

## 第 2 轮 loop 记录（2026-12-25）

- 检查上一轮扩容提交、地图说明与 `server.js` 地点表；确认最近提交新增了 96×72 空白外围，但东侧仍缺少可走的探索路网与交互点。本轮沿用 12 个原始地点 ID/建筑/锚点，不重做扩容和标签工作。
- 将东侧扩展区补成林野探索支路：从北侧河桥接出小径，新增池塘木桥、草甸清地、林木与矿石，以及池塘钓点、两处采矿点、野地采集点；归属复用 `river` / `park`，不增加服务端地点。
- 仅修改 `public/pixel-map.js` 与本说明；不改 `server.js`、场景 renderer、居民行为/API、存档或素材。
- 验证地图尺寸/12 个地点/路径与交互点契约、语法检查和 `npm test`；结束时提交，不 push、不启动常驻服务。

新增交互点沿用地图侧 `actions`、`access`、`path` 数据格式；地图契约校验通过（12 个地点、12 栋建筑、38 条路线、29 个交互点），`npm test` 156 项通过。钓鱼/采矿/采集仍由既有服务端规则裁定，不直接改资源状态。

---

## 第 14 轮 loop 记录（2026-12-25）

- 先看最近提交与地图说明，确认上一轮已完成标签可读性/防重叠的 map-side contract；本轮不重复标签配置，也不改地图尺寸或位置。
- 在 `PixelMap.validate()` 中加入标签渲染提示自检，防止建筑地点名退回屋顶下方/过小/无底衬、居民标签混入目标文本，以及聚集标签缺少有界纵向错位参数。
- 仅修改 `public/pixel-map.js` 与本说明；不改场景 renderer、服务端/API、居民状态和地图布局。
- 验证合法标签契约通过，故意破坏字号/碰撞配置时能报告错误，并运行 `npm test`；结束时提交，不 push、不启动常驻服务。

地图校验现在把标签提示作为可读性契约的一部分：地点名必须定位在屋顶上方、字体不少于 12px 且带 RGBA 底衬；居民标签仅展示名字且字号不少于 11px；目标/进度标签必须仅对选中居民显示；碰撞策略为带正整数步长和最大步数的纵向堆叠，标签间距至少 3px。校验不绘制标签、不改建筑/居民位置，也不声称代替 `public/pixel-scene.js` 完成实际渲染验收。

---

## 第 12 轮 loop 记录（2026-12-25）
- 优化任意 tile 路由的有界 FIFO 缓存淘汰：用队首游标代替每次淘汰执行 `Array.shift()` 搬移所有剩余键，并在队列过半消费后批量压缩。
- 仅修改 `public/pixel-map.js` 与本说明；不改 `server.js`、居民行为/API、存档、地图布局或缓存容量/命中语义。
- 验证语法、缓存超过容量后的 FIFO 淘汰与重复命中，以及 `npm test`；完成后提交，不 push、不启动常驻服务。

Tile 路由缓存仍按首次插入顺序淘汰，容量仍为 2048，命中不刷新淘汰顺序，包含 `null` 的失败结果也计入容量。队首游标只改变队列维护成本；累计消费至少 512 个键且队首达到数组一半时才压缩一次，避免逐次搬移剩余键。缓存键、路线结果和公开查询行为均不变。

---

## 第 11 轮 loop 记录（2026-12-25）

- 先核对最近提交、地图说明与 `server.js` 的 12 个地点 ID；沿用既有 64×48 地图、12 个地点/建筑、交互点和组合路线，不重复改静态地图。
- 优化任意 tile-to-tile A* 路由的 frontier：用确定性二叉最小堆替代每轮 `sort()` 后 `shift()`，保持 `score`、`cost`、坐标键的原有 tie-break 顺序，同时减少重复排序和队首搬移。
- 本轮只修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为/API、存档、地图布局或交互语义。
- 验证：语法检查、地图契约与可达/不可达 tile 路线 smoke check，并运行 `npm test`。

A* 的 frontier 仍使用原来的 `score = cost + Manhattan heuristic`，同分时依次比较 `cost` 与字符串坐标键，因此路线选择保持确定性；二叉堆只改变取最小项的实现，不改变邻居枚举、碰撞规则、桥-only 过河或缓存结果。

---

- 优化地点间路径图 BFS 队列：用递增游标读取队列，替代每次 `shift()` 搬移剩余元素；路线发现次序、最短路结果和 junction 选择保持不变。
- 本轮只修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为/API、存档和地图数据。
- 验证：检查 `PixelMap.validate()`、全部地点间路线完整性与既有测试。

地点路径图仍按 starts 的声明顺序、`pathGraph` 的邻接顺序执行 BFS；区别仅是队首以 `queueIndex` 递增读取，避免 `Array.shift()` 对剩余队列元素反复搬移。已访问距离规则和结果构造未改变，因此 12 个地点的 canonical 路由语义不变。

---

## 第 9 轮 loop 记录（2026-12-25）

- 先核对上一轮提交、地图说明和 `server.js` 地点 ID；保持 64×48 地图及既有 12 个地点、路网和交互布局不变。
- 优化地点组合路线构建：路径逐格数组建立时同步预计算坐标到 step 序号的索引，`routeSlice()` 通过坐标索引直接取两端位置，不再为每条地点间组合路线扫描整条路径数组。
- 本轮只修改 `public/pixel-map.js` 与本说明；不改服务端、居民 API、路线语义或地图布局。
- 验证语法、所有组合路线与索引端点一致性、既有地图契约和 `npm test`，完成后提交，不 push、不启动常驻服务。

`pathStepPositionsById[pathId]` 是路径专属的坐标反向索引，键为 `"x,y"`、值为该格在 `pathStepsById[pathId]` 中出现的 step 序号数组；数组形式保留路径重复经过同一格的兼容性。`routeSlice()` 仍从端点候选中选取索引距离最短的一对并返回同样方向的规范 step 切片，组合路线和查询结果不变。

---

## 第 8 轮 loop 记录（2026-12-25）

- 先看最近提交与地图说明，确认 `server.js` 地点 ID 仍对应 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；保留既有地图和路线数据，不重复已完成的静态地图工作。
- 优化 `routeSegmentsInBounds()`：视口格索引命中后，直接按组合路线段的预计算 `index` 对命中子集排序，避免再扫描完整路线段数组筛选可见项。
- 本轮只修改 `public/pixel-map.js` 与本说明；不改 `server.js`、居民行为/API、存档或其他模块。
- 验证路线段视口结果仍按 canonical traversal 顺序、去重并复用规范记录，检查像素视口等价与边界输入，并运行 `npm test`。

`routeSegmentsInBounds()` 的查询仍以路线专属逐格索引收集视口命中；结果由命中集合按原组合路线段 `index` 排序，因此顺序与完整路线遍历一致，同一段只出现一次。该优化不改变输入规则、返回记录引用或像素视口换算。

---

## 第 7 轮 loop 记录（2026-12-25）

- 先核对最近提交、地图文档与 `server.js` 的 12 个地点 ID；保持既有 64×48 地图、12 个地点/建筑、交互点和路线数据不变。
- 为组合地点路线新增 `mapQueries.routeSegmentsInBounds(from, to, bounds)` 与 `routeSegmentsInPixelBounds(from, to, px, py, width, height, scale)`，让 Canvas 视口可以直接取得指定居民路线的连续直线段，避免逐帧扫描完整路线或重复像素换格。
- 查询使用既有路线专属逐格索引收集命中，再按 canonical segment 顺序返回且每段只出现一次；无效路线、视口、尺寸或缩放返回空数组。
- 本轮仅修改 `public/pixel-map.js` 与本说明；不改 `server.js`、居民决策/API、存档或其他模块。
- 验证：语法检查、路线段视口/像素视口等价与边界 smoke check，以及 `npm test`。

`routeSegmentsInBounds()` 的 bounds 使用地图格坐标半开矩形并向外取整后裁剪到 64×48 地图；`routeSegmentsInPixelBounds()` 按 `mapMeta.tileSize * scale` 换算后复用格查询。输出沿该地点间组合路线的 traversal order，返回原始 route segment record 引用，不修改路线或居民状态。

---

## 第 5 轮 loop 记录（2026-12-25）

- 先检查最近提交、地图说明与 `server.js` 地点表，确认 64×48 地图的 12 个地点 ID 仍一致；沿用现有地图、交互点和路线视口索引，不重复改布局。
- 将全局路径段顺序直接预计算到每条规范段记录的 `order` 字段；`pathSegmentsInBounds()` 现在按该序号排序，避免每次查询执行排序比较时查 Map 并组合路径序号与段序号。
- 本轮仅修改 `public/pixel-map.js` 与本说明；不改 `server.js`、居民 API、地图布局或存档。
- 验证路线段视口结果按全局路径声明/段遍历顺序稳定排列、无重复，并运行 `npm test`。

视口查询仍返回规范段记录引用；新增的 `order` 是从 0 开始、跨路径递增的稳定序号，与路径声明顺序及路径内段索引一致。可见结果按单个数值字段排序，视口命中规则和返回记录内容不变。

---- 将全局路径段顺序直接预计算到每条规范段记录的 `order` 字段；`pathSegmentsInBounds()` 现在按该序号排序，避免每次视口查询执行排序比较时查 Map 并组合路径序号与段序号。
- 本轮仅修改 `public/pixel-map.js` 与本说明；不改 `server.js`、居民 API、地图布局或存档。
- 验证路线段视口结果按全局路径声明/段遍历顺序稳定排列、无重复，并运行 `npm test`。

视口查询仍返回规范段记录引用；新增的 `order` 是从 0 开始、跨路径递增的稳定序号，与路径声明顺序及路径内段索引一致。可见结果按单个数值字段排序，视口命中规则和返回记录内容不变。

---

## 第 4 轮 loop 记录（2026-12-25）

- 复核最近地图提交、文档与 `server.js` 的 12 个地点 ID；沿用既有 64×48 地图、建筑、路网、交互点及路线视口查询，不重复扩展静态地图。
- 优化 `pathSegmentsInBounds()` 的稳定排序：建立规范路段记录时预计算全局路径段顺序，视口结果按路径声明顺序、段遍历顺序返回，避免每次查询都重建路径顺序表。
- 本轮仅修改 `public/pixel-map.js` 和本说明；不改 `server.js`、居民 API、地图布局或存档。
- 验证路线段视口顺序/去重、像素视口等价及 `npm test`。

`pathSegmentsInBounds()` 仍按地图内半开格视口查询，返回每个可见连续路段一次，并按预计算的全局路径段序稳定排序；像素入口按 `mapMeta.tileSize * scale` 转格后复用同一查询。无效或完全越界视口返回空数组，记录仍为规范引用。

---

## 第 2 轮 loop 记录（2026-12-25）

- 检查近期提交与地图说明，确认上一轮已完成单格路线段命中；沿用既有 64×48 地图和路线索引，不重复扩展地形或静态点位。
- 新增 `mapQueries.pathSegmentsInBounds(bounds)` / `pathSegmentsInPixelBounds(...)`，让 Canvas 视口直接取得相交的规范连续路线段，避免每帧扫描整条路线或逐格重建段数据。
- 仅修改 `public/pixel-map.js` 与本说明；验证路线视口顺序、去重、边界/非法参数及 `npm test`，之后提交本轮改动。

查询按半开格视口裁剪地图边界；每条段只要至少一个覆盖格进入视口即返回一次，结果按 `paths` 声明顺序及路线段遍历顺序排列，并复用规范段记录引用。像素入口以 `mapMeta.tileSize * scale` 换算格视口；无效尺寸/缩放或完全越界返回空数组。查询只读静态路线索引，不修改地图或居民状态。

---


- 先检查近期 `git log`、地图说明和 `server.js` 地点表；沿用已完成的 64×48 地图布局、12 个地点建筑、交互点及路线缓存，不重复静态地图工作。
- 新增 `mapQueries.pathSegmentsAt(pathId,x,y)` / `pathSegmentsAtPixel(pathId,px,py)`，按单一路径的逐格索引直接查找覆盖当前格的连续方向段，返回方向、起止 step 与前后相邻段记录。
- 补全 `mapContract.indexes` 声明；本轮只改 `public/pixel-map.js` 和本说明，不动 `server.js`、居民状态/API、存档或其他模块。
- 验证覆盖直线中间格、转角格的双段命中、像素换算、无效输入、地图契约以及 `npm test`。

`pathSegmentsAt()` 仅接受非空路径 ID 和地图内整数格坐标；正常格返回覆盖该格的规范段记录数组。同一路径转角格会同时命中前后两个段，供移动阶段自行选择；未知路径、无效/越界坐标返回空数组。像素入口先按 `tileAtPixel()` 的 16px 半开区间规则换算后复用格查询。记录中的 `segment`、`from`、`to`、`previous`、`next` 指向规范路径段/step 记录，不改写地图或居民状态。

---

## 第 4 轮 loop 记录（2026-12-25）

- 复核上一轮提交与 `server.js` 的 12 个地点 ID；沿用既有地图布局、建筑、路网、交互点及路线查询，不重复静态地图工作。
- 新增 `mapQueries.pathStepAtPixel(pathId, px, py)`，从 Canvas 像素位置直接取得指定路径的规范逐格记录。
- 更新 `mapContract.indexes`；本轮只修改 `public/pixel-map.js` 和本说明，不改服务端、居民行为/API、存档或其他模块。
- 验证：语法检查、像素中心/边界/无效输入 smoke check、地图契约与 `npm test`。

`pathStepAtPixel()` 按 `tileAtPixel()` 的 16px 格和半开边界处理；路径经过命中格时返回规范 step 记录（含 index、previous、next 与进出方向），否则返回 `null`。越界/无效像素或未知路径也返回 `null`，不复制路线记录、不修改地图或居民状态。

---

## 第 3 轮 loop 记录（2026-12-25）


- 复核近期地图提交、地图契约文档和 `server.js` 的 12 个地点 ID；保留既有 64×48 地图、建筑、路线、交互点与时间驱动移动，不重做已完成布局。
- 新增 `mapQueries.tileRouteHitAtPixel(from,to,px,py,options)`，将 Canvas 像素命中解析为 tile-to-tile A* 路线、当前格逐步记录和经过该格的连续路线段；无效像素返回 `null`，合法但不可达路线保留 tile 命中并返回空路线字段。
- 更新 `mapContract.indexes`；只修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改服务端、居民行为 API 或存档。
- 验证：语法检查、路线起点/中途/越界命中 smoke check、地图契约与 `npm test`。

`tileRouteHitAtPixel()` 使用同一像素换格规则与确定性 A* 缓存。可达结果包含 `motion` 原对象、当前格 `steps`（含 step 索引与前后步）及覆盖该格的 `segments`；无效/越界坐标返回 `null`，有效格但路线无效或不可达时返回 `{x,y,tile,motion:null,steps:[],segments:[]}`。该接口只读静态地图并复用路线，不修改地图或居民状态。

## 第 7 轮 loop 记录（2026-12-25）

- 先核对最近提交、地图说明及 `server.js` 的 12 个地点 ID；保持既有 64×48 地图、建筑、交互点和路线数据不变。
- 为组合地点路线新增直接像素命中：`mapQueries.routeStepsAtPixel(from,to,px,py)` / `routeSegmentsAtPixel(from,to,px,py)`，让 Canvas 点击或居民的像素位置可直接解析当前路线步/连续路段，无需调用方重复换算 tile 坐标。
- 更新 `mapContract.indexes`；本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改 `server.js`、居民决策/API、存档或其他模块。
- 验证：语法检查、完整路线像素中心/边界/无效输入 smoke check、地图契约与 `npm test`。

两种像素查询先复用 `tileAtPixel()` 的地图像素坐标规则，再调用对应格查询；返回规范索引数组（含 `routeStepsAt` 的步记录或 `routeSegmentsAt` 的段记录），越界/无效像素、无效地点或该路线未经过该格时返回 `[]`。像素点按 16px tile 划分，右/下边界为半开区间；查询不复制或修改路线、地图或居民状态。

- 先复核 `git log`、本说明和 `server.js` 的 12 个地点 ID；沿用已完成的 64×48 地图、12 栋建筑、路网、桥梁、交互点和时间驱动移动，不重复改动静态布局。
- 新增组合地点路线的逐格查询：`mapQueries.routeSteps(from,to)`、`routeStepAt(from,to,index)`、`routeStepsAt(from,to,x,y)`，让场景层恢复跨路段路线的索引、相邻格与转向信息，和既有 `routeSampleAtTime()` 使用相同的 canonical steps。
- 更新 `mapContract.indexes`；本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改 `server.js`、居民决策/API、存档或其他模块。
- 验证：语法检查、组合路线首尾/中途/非法输入 smoke check、地图契约与 `npm test`。

`routeSteps(from,to)` 返回已预计算的地点间完整逐格记录；`routeStepAt()` 按非负整数索引返回 `{routeId,index,step,previous,next,fromDirection,toDirection}`，无效地点、不可达路线或越界返回 `null`。`routeStepsAt()` 返回某条组合路线经过指定地图格的所有 canonical 记录（路线自身无重复格，但接口保留数组形态以适配未来重叠路线）；输入越界或无效时返回空数组。所有结果复用只读路线步对象，不修改地图或居民状态。

## 第 4 轮 loop 记录（2026-12-25）

- 先复核最近提交、地图文档和 `server.js` 的 12 个地点 ID（`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`）；沿用完成的 64×48 像素地图、建筑、路网、交互点和路线采样，不重复改静态布局。
- 新增 `mapQueries.pathStepAt(pathId,index)`，支持按路线 ID 与逐格索引直接恢复唯一行进记录，包含规范 step、相邻格和进出朝向。
- 更新 `mapContract.indexes`；本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改服务端、居民状态/API、存档或其他模块。
- 验证：语法检查、首尾/非法索引 smoke check、地图契约与 `npm test`。

`pathStepAt(pathId,index)` 对已知非空路径 ID 和有效整数序号返回规范 `pathStepIndex` 记录；越界、未知路径或无效参数返回 `null`。记录的 `step`、`previous`、`next` 与路线逐格数组共享对象引用，首尾方向仍按路线边界为 `null`；查询不复制或修改路线及居民状态。

## 第 3 轮 loop 记录（2026-12-25）

- 复核最近提交、地图说明与 `server.js` 的 12 个地点 ID；沿用已完成的 64×48 地图、12 栋建筑、33 条路线、3 座木桥、25 个交互点和视口查询，不重复改静态布局。
- 新增 `mapQueries.pathStepsAt(x,y,pathId?)` / `pathStepsAtPixel(px,py,pathId?)`，把居民所在格解析成路线遍历索引、前后相邻格及进入/离开方向，方便从当前位置恢复移动/转向状态。
- 更新 `mapContract.indexes`；只修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改服务端、行为 API、存档或其他模块。
- 验证：语法检查、格/像素/指定路径点查 smoke check、地图契约和 `npm test`。

`pathStepsAt()` 返回该格所有 `pathStepIndex` 记录，或在传入非空 `pathId` 时只返回该路径的记录；每项含 `index`、`step`、`previous`、`next`、`fromDirection`、`toDirection`，可用于恢复路线步号与转向。输入必须是地图内整数格，否则返回空数组。像素版先通过 16px 格换算复用格查询；返回规范索引记录（结果数组仅在指定 pathId 过滤时新建），不修改路线或居民状态。交叉格默认保留所有路线候选，由调用方根据当前/目标地点选择路径。

## 第 2 轮 loop 记录（2026-12-25）

- 先复核上一轮提交、地图说明和 `server.js` 的 12 个地点 ID；沿用既有 64×48 地图、建筑、路线、交互数据与视口查询，不重复改静态布局。
- 新增 `mapQueries.pathTilesAt(x,y)` / `pathTilesAtPixel(px,py)`，Canvas 点选或居民所在格可直接取得该格路径索引记录，保留路径引用与 `segment` / `step` 元数据。
- 更新 `mapContract.indexes`；仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改服务端、居民行为 API 或其他文件。
- 验证：语法检查、地图契约及格/像素点查询 smoke check 与 `npm test`。

`pathTilesAt(x,y)` 对地图内整数格返回 `pathTileIndex` 的规范记录数组；非整数或越界坐标返回空数组。`pathTilesAtPixel(px,py)` 先按 16px 格换算并复用格查询，边界外/无效像素坐标返回空数组。多条路径共用一格时保留所有路径记录，调用方可用 `pathId`、`segment`、`step` 识别各路径；结果沿用索引数组，不复制或更改地图数据。

## 第 22 轮 loop 记录（2026-12-25）

## 第 21 轮 loop 记录（2026-12-25）

- 为 Canvas 视口查询补齐路径层：`mapQueries.pathsInBounds(bounds)` 通过 `pathTileIndex` 收集可见路径，并按 `paths` 声明顺序返回规范路径对象；`viewportInBounds()` 现在同时返回 `paths`，而 `tileInfo()` 也带有该格的 `paths` 引用，方便路面绘制、路径高亮和调试复用同一索引。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改 `server.js`、居民行为 API、存档或其他模块。
- 验证：语法检查、地图契约/路径视口 smoke check 与 `npm test`。

`pathsInBounds({x,y,w,h})` 接受格坐标半开矩形，允许小数并裁剪到地图范围；无效、非正或完全越界视口返回空数组。结果按地图 `paths` 声明顺序去重，每条路径只要有一格展开路径进入视口就会返回；`tileInfo(x,y).paths` 则返回该格所有路径索引记录。`viewportInBounds()` 的返回值现为 `{bounds,tiles,paths,landmarks,decorations,interactables}`，不复制或修改静态地图对象。

## 第 20 轮 loop 记录（2026-12-25）
- 新增 `mapQueries.viewportInBounds(bounds)` 与 `viewportInPixelBounds(...)`，一次返回裁剪后的可见地形、地标、装饰与交互点集合，供 Canvas 每帧统一准备视口内容；地图外/无效视口返回 `null`。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改 `server.js`、居民行为 API、存档或其他文件。
- 验证：语法检查、视口聚合 smoke check、地图契约与 `npm test`。

`viewportInBounds({x,y,w,h})` 使用格坐标半开矩形，先裁剪到地图范围，再将裁剪结果交给已有的地形、地标、装饰和交互点视口查询；返回 `{bounds,tiles,landmarks,decorations,interactables}`，顺序沿用各自规范查询。`viewportInPixelBounds(px,py,width,height,scale)` 以 `mapMeta.tileSize * scale` 换算 Canvas 像素视口后复用同一入口。无效、非正或完全越界的视口返回 `null`；查询只返回静态地图引用，不改变地图或服务端状态。

## 第 19 轮 loop 记录（2026-12-25）、12 个地点/建筑、33 条路线、3 座桥、25 个交互点和开放式沙盒能力，不重复修改静态布局或服务端行为。
- 新增 `mapQueries.tilesInBounds(bounds)` 与 `tilesInPixelBounds(px, py, width, height, scale)`：按半开视口返回确定性行优先的 `tileInfo` 列表，让 Canvas 可一次取得可见地形、图块变体、自动拼接掩码、装饰、建筑和地标，而不扫描整张地图。
- 更新 `mapContract.indexes`；仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改 `server.js`、居民状态 API、存档或其他模块。
- 验证：`node --check public/pixel-map.js`、地图契约/视口查询 smoke check 与 `npm test`。

`tilesInBounds()` 接受 `{x,y,w,h}` 格坐标半开视口，向外取整并裁剪到 `64×48` 地图；无效、非正或完全越界视口返回空数组。返回顺序为从上到下、从左到右，每项沿用 `tileInfo()` 的规范记录引用。像素版以 `mapMeta.tileSize * scale` 将 Canvas 视口换算为格坐标，支持缩放相机且不改变地图或服务器状态。

## 第 15 轮 loop 记录（2026-12-25）
- 扩展 `mapQueries.interactionOptionsInBounds(bounds, options)`：`location/type/action` 单值筛选向后兼容，并新增 `locations/types/actions` 字符串数组筛选；多动作筛选只返回匹配动作及其能力，空数组表示不匹配任何选项。
- 过滤参数不是字符串或字符串数组时稳健回退为空匹配；空字符串按未指定处理。无效 `options` 作为空筛选处理，`mode` 仍仅接受 `target` / `access`，其他值回退 `both`。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务器行为、居民状态或地图布局。
- 验证：`node --check public/pixel-map.js`、多维视口筛选 smoke check 与 `npm test`。

`interactionOptionsInBounds(bounds, options)` 返回 `{item,roles,actions,capabilities}`；`item` 沿用规范对象引用，`roles`、`actions` 与 `capabilities` 是新数组。单数筛选（`location/type/action`）和复数筛选（`locations/types/actions`）均可用；复数值为字符串数组时按“任一匹配”处理。动作筛选会同步裁剪返回的动作标签与能力列表。无效/空数组筛选无匹配结果，未知值也不会命中；查询不修改地图或居民状态。

## 第 16 轮 loop 记录（2026-12-25）
- 新增 `mapQueries.landmarksInBounds(bounds, options)`，按 tile-space 半开视口返回可见地标；建筑/点位按标记格命中，桥与田块按整个 footprint 相交命中，并支持单值/数组 `kind(s)`、`tag(s)` 筛选。
- 新增 `landmarksInPixelBounds(px, py, width, height, scale)`，把地图像素视口换算为格坐标后复用同一查询，供 Canvas 相机裁剪和可见地标提示使用。
- 本轮仅改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改 `server.js`、行为 API、存档或其他模块。
- 验证：`node --check public/pixel-map.js`、地图契约/视口命中 smoke check 与 `npm test`。

本轮 smoke check 使用的地图像素 viewport 应覆盖完整 16×16 地块（地标的 tile 边界是半开区间），例如桥起点 `(39,11)` 的像素矩形为 `{x:39*16,y:11*16,width:16,height:16}`。

## 第 17 轮 loop 记录（2026-12-25）
- 在 landmark 目录旁新增覆盖其完整占地的 `landmarkTileIndex`，并让视口查询从可见格索引收集候选地标，避免每次相机移动都遍历整份地标目录；重叠地标按原目录顺序返回且只返回一次。
- `landmarksInPixelBounds(px, py, width, height, scale, options)` 现在支持透传 `kind(s)` / `tag(s)` 筛选，与 tile-space 查询一致。
- 只修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；没有改布局、服务端/API、居民状态或其他模块。
- 验证：语法检查、地标视口筛选/footprint 边界 smoke check 与 `npm test`。

`landmarkTileIndex` 以 `"x,y"` 为键，索引每个地标 footprint 覆盖的格子；普通地标占其标记格，桥与田块占完整 bounds。`landmarksInBounds(bounds, options)` 对半开 tile 矩形裁剪并基于格索引去重候选，再做精确 footprint 相交判断；返回顺序与 `landmarks` 声明顺序一致。`landmarksInPixelBounds()` 将像素坐标/缩放换算为格视口，并可接收相同的 `kind`、`kinds`、`tag`、`tags` 选项。边界只相切时不算命中，部分进入视口的桥/田块仍会返回。

## 第 18 轮 loop 记录（2026-12-25）

- 沿用已完成的 64×48 地图、12 个地点/建筑、33 条路线、3 座桥与 25 个交互点，本轮不重复扩充静态布局。
- 新增 `decorationTileIndex`、`decorationsInBounds(bounds, options)` 和 `decorationsInPixelBounds(...)`，让 Canvas 相机只取可见树木、花草、路灯、矿点与栅栏；支持 `type` / `types` 筛选，半开视口、地图边界裁剪和无效输入规则与地标查询保持一致。
- 仅修改 `public/pixel-map.js` 和 `docs/pixel-map.md`；不改 `server.js`、居民行为 API、存档或其他文件。
- 验证：语法检查、装饰视口查询 smoke check 与 `npm test`。

`decorationTileIndex` 按 `"x,y"` 索引对应装饰数组；当前每格至多一个装饰，数组结构保留未来叠放能力。视口查询按可见格收集并按 ID 去重，输出顺序与地图扫描顺序一致；像素版会按缩放将视口换算为格坐标。过滤不改变原始装饰对象或全局地图数据。


## 第 14 轮 loop 记录（2026-12-25）
- 新增 `mapQueries.interactionOptionsInBounds(bounds, options)`：复用视口空间索引，并支持地点、类型、动作与 target/access 模式筛选，返回可直接用于视口交互面板的动作/能力目录。
- 仅修改 `public/pixel-map.js` 和 `docs/pixel-map.md`；没有改服务器行为、居民状态或其他模块。
- 验证：地图契约通过，完整视口返回 25 个选项、河边钓鱼筛出 2 个；`npm test` 56/56 通过。

`interactionOptionsInBounds()` 返回的 `item` 沿用地图规范对象引用，`roles` 与 `actions` 为副本；`capabilities` 可按 `options.action` 过滤。无效视口返回空数组，未知地点/类型/动作不会产生匹配项。

## 第 1 轮 loop 记录（2026-12-25）

- 先核对最近提交、地图说明和 `server.js` 地点表，确认 12 个地点 ID 与建筑/锚点既有布局一致，不移动地点、不重复标签可读性整改。
- 将草地背景扩至 **96×72 格**（原面积的 2.25 倍），保留已手绘村镇区域的坐标与接驳路线；新增地图外围草地、零散西侧林木和东侧花草探索空间，供更大地图相机取景。
- 本轮仅修改 `public/pixel-map.js` 与本说明；不改 `server.js`、场景渲染器、居民行为/API、存档、地点建筑或交互语义。
- 验证：`node --check public/pixel-map.js`、加载后检查 96×72 网格/地图契约/12 个锚点和 `npm test`（156 项通过）。

扩容采用 1.5 倍宽、1.5 倍高，地图总面积为旧版 64×48 的 2.25 倍。旧村镇坐标系原样保留，新增的 x=64..95、y=48..71 空间是草地/草甸/花草背景并带少量西缘树木，未新增未接路的建筑或居民目的地；现有 12 个地点锚点、33 条路线、三座桥、25 个交互点和地形可达性契约保持不变。视口索引、像素尺寸与边界查询从 `cols` / `rows` 派生，地图宽高现在分别是 1536×1152 像素。

---




## 第 13 轮 loop 记录（2026-12-25）

- 核对上一轮提交、地图契约和 `server.js` 的 12 个地点 ID；保留既有地图布局、33 条路线、3 座桥、25 个交互点和沙盒目录，不重复扩充静态内容。
- 新增 `mapQueries.interactablesInBounds(bounds, mode)`：按格视口扫描坐标索引，汇总视口内交互点，并区分目标格/接驳格角色；同一点落入多格视口时只返回一次，支持 Canvas 视口裁剪和交互提示预加载。
- 更新 `mapContract.indexes` 与文档。本轮仅修改 `public/pixel-map.js` 和 `docs/pixel-map.md`；不改服务端、居民行为 API、存档或其他模块。
- 验证：`node --check public/pixel-map.js`、地图契约 smoke check 与 `npm test`。

`interactablesInBounds({x,y,w,h}, mode)` 使用格坐标视口，允许小数并向外取整，自动裁剪到地图范围；每项返回 `{item,roles}`，`roles` 为 `target`、`access` 或两者。`mode` 可指定 `target` / `access`，其他值按 `both` 处理；无效、非正尺寸或完全越界的视口返回空数组。`interactionOptionsInBounds(bounds, options)` 在此空间索引查询上增加地点、类型、动作和命中模式筛选，返回 `{item,roles,actions,capabilities}`；能力列表随动作过滤，动作标签数组浅复制，避免界面临时状态写回静态地图。查询只读静态索引，不改变交互点或居民状态。

## 第 23 轮 loop 记录（2026-12-25）

- 核对最近提交、既有地图文档与 `server.js` 的 12 个地点 ID；沿用已完成的地图、路网、交互点及像素视口查询，不重复扩充静态布局。
- 增加 `mapQueries.pathTilesInBounds(bounds)` / `pathTilesInPixelBounds(...)`，Canvas 可直接取得视口内逐格路径记录，保留规范引用及 `segment` / `step` 元数据，并按路径声明与遍历顺序确定性返回。
- 仅修改 `public/pixel-map.js` 和 `docs/pixel-map.md`；不改服务端、居民行为 API、存档或其他模块。
- 验证：语法检查、路径格视口边界/顺序 smoke check、地图契约与 `npm test`。

`pathTilesInBounds({x,y,w,h})` 使用格坐标半开矩形，向外取整并裁剪到地图范围；无效、非正尺寸或完全越界视口返回空数组。结果只包含落在视口内的逐格路径索引记录，同一记录只返回一次，次序遵循 `paths` 声明顺序及各路径的遍历顺序。像素版以 `mapMeta.tileSize * scale` 换算格坐标，并复用同一查询；输入无效或缩放非正时返回空数组。两种查询仅返回静态索引记录，不复制或改写地图数据。

---



- 复核上一轮地图契约与 `server.js` 的 12 个地点 ID；沿用已完成的 64×48 俯视地图、12 栋建筑、33 条路线、3 座木桥、25 个交互点及开放式沙盒规则，不重复扩充静态布局。
- 收紧交互输入查询：`interactionOptionsAt()` 对未知命中模式回退为 `both`，新增 `interactionOptionsAtPixel()`，让 Canvas 点击可一次完成像素坐标换算、模式筛选和动作能力读取。
- 修正 `dayNightAt()` 的日照计算使用归一化后的时钟，跨天/负分钟查询保持与昼夜阶段一致，不改变服务端时间或存档。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、居民决策/状态 API、存档或其他模块。
- 验证：`node --check`、地图契约 smoke check 与 `npm test`。

`interactionOptionsAtPixel(px,py,mode)` 返回 `{x,y,tile,options}`，越界像素返回 `null`；`mode` 支持 `target`、`access`，其他值按 `both` 处理。每个 option 保留 `item`、命中角色、目标/接驳格和朝向，并浅复制 `actions` / `capabilities`，输入层可安全筛选而不污染静态地图。`dayNightAt(minutes)` 会先将时间归一化到 0–1439 分钟，再计算阶段、平滑过渡和 daylight/nightIntensity。

`mapMeta` 是前端地图契约的单一入口：声明地图版本、尺寸（像素与格数）、坐标系、移动方式、碰撞约定和 CC0 素材策略。`locationOrder` 按地图建筑声明顺序列出 12 个地点 ID；它与 `server.js` 的地点表（`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`）保持同序，`tileLegend` 是字符到中文地形名的直接索引；这两个派生字段让渲染器、命中测试和存档校验无需复制常量。地图版本 7 继续保持 96×72 格、16 像素单元和四方向移动契约。

## 地形与建筑

`tiles` 是 48 行、每行 64 格的字符网格：`g` 草地、`G` 草甸、`f` 花草、`t` 耕地、`c` 作物、`r` 土路、`w` 河流、`b` 木桥、`F` 栅栏、`T` 树、`m` 矿石露头、`l` 路灯、`p` 石铺地、`h` 建筑占地。草地由确定性散点与成片草甸形成变化；河流南北贯穿地图，在约 y=12、21、35 处设三座木桥，桥头均连入土路网。地图另有田垄、花丛、树木、围栏、路灯和石铺门廊。`tileVariants[y][x]` 为每格确定性的图块变体序号，用于同一图集族内错开草纹、土路、水面和装饰，不改变碰撞或寻路。`autotileGroups` 把土路/石铺地/木桥归为连续通行面、河水归为水面、栅栏归为围栏；`autotileMasks[y][x]` 是 4 邻接自动拼接掩码，按 N=1、E=2、S=4、W=8 编码，同组邻格对应位为 1，边界或异组为 0。渲染层可据此选择边缘、直线、拐角或交叉图块，水岸/路网视觉连续性不会要求改变 tiles、碰撞或寻路语义；其尺寸、位域及与邻格关系由 `validate()` 检查。

`buildings` 有 12 栋建筑，建筑的屋顶、墙面、门、窗、窗光、招牌和边框色字段可供 Canvas 分别绘制。`roof`、`wall`、`door.color`、`windowColor`、`signColor`、`trim` 让每栋建筑拥有独立的色区；`door` 是建筑边缘门格，`entry:{x,y,access:{x,y},facing}` 复述门格、紧邻的室外可站立接驳格和朝向（`up/down/left/right`），朝向由门格指向接驳格，便于渲染器绘制门槛或让居民到达后朝外。`sign` 是招牌短文本；`anchors` 是居民抵达/停留的路边格，不是室内位置。每栋建筑门口都接可行走土路或石铺地，并有对应的 `*-doorstep` 路径。`buildingTileIndex` 是本轮增加的建筑占地坐标索引，以 `"x,y"` 为键映射到对应建筑对象，方便按鼠标命中坐标查询建筑，不必逐栋检查矩形边界；`buildingDoorIndex` 与 `buildingAccessIndex` 分别按门格和门外站立格坐标直接定位建筑，适合门口命中、朝向渲染和居民到达判定。索引值与 `buildings` / `buildingById` 中对象引用一致；非建筑格或非门口坐标查询结果为 `undefined`。树丛与花簇分布在北侧草甸、公园边缘、村镇空地和东岸果园，装饰点避开主干路、桥面与交互点的站立格；菜园围栏与田垄内不放置装饰树，保证作物操作带连续。重复载入地图会得到相同的地形和装饰布局。

| ID | 地点 | anchor（格） | 建筑辨识 |
|---|---|---:|---|
| `square` | 广场亭与公告屋 | (12, 14) | 砖红屋顶、暖黄墙、公告栏 |
| `cafe` | 暖炉咖啡馆 | (20, 8) | 紫褐屋顶、浅木墙；外摆桌点位 |
| `library` | 梧桐图书馆 | (31, 8) | 蓝绿屋顶、米色墙；图书归还口 |
| `park` | 林间公园凉亭 | (6, 15) | 苔绿屋顶、木色墙 |
| `market` | 露天市场摊棚 | (14, 30) | 红棚顶、金黄墙 |
| `bakery` | 麦穗面包房 | (31, 20) | 烘焙橙屋顶、奶油墙 |
| `clinic` | 白桦诊所 | (6, 33) | 青绿屋顶、浅色墙；诊所接待处 |
| `school` | 橡果小学 | (14, 39) | 金黄屋顶、暖色墙；学校院门 |
| `workshop` | 木匠工坊 | (31, 31) | 木棕屋顶、木色墙 |
| `river` | 河湾渔具小屋/河边 | (48, 21) | 蓝灰屋顶、河岸木屋 |
| `homes` | 山坡住宅 | (48, 35) | 砖红屋顶、住宅围栏与果树 |
| `townhall` | 镇政府 | (20, 40) | 石板蓝屋顶、浅石墙 |

上述 12 个 ID 与 `server.js` 的地点表一致，分别对应 `PixelMap.anchors` 和 `buildings[].id`。

## 路网与交互点

`paths` 描述主路、三条独立跨河路线、建筑门前支路，以及矿点、钓点和果园等连接。`pathById` 是路径 ID → `paths` 原对象的索引，便于交互或导航层从 `interactable.path`、crossing 的 `path` 等引用直接解析路径；未定义的 ID 返回 `undefined`。每个交互点现在也带有 `path`，明确其 `access` 格所在的推荐接驳路径；路径索引不替代实际碰撞校验。`pathNodeIndex` 按路径中显式声明的节点坐标（`"x,y"`）映射到匹配数组，每项含原路径引用、`pathId`、节点序号与坐标；共享交叉口会保留多个路径命中，未声明为节点的中间格不会自动出现。`pathTileIndex` 则把每条路径的节点与水平/垂直线段中间格都展开到坐标键，每个命中含 `path`、`pathId`、`segment`、`step` 和格坐标；同一路径在一个格只保留一次，适合沿显式节点做平滑插值、判断居民当前是否位于某条路径，仍不替代对整段路径格的寻路与碰撞校验。`pathTilesById` 按路径 ID 提供同一批展开记录，便于一次取出一条完整路径的所有格子，无需扫描全局坐标索引；两种索引中的记录引用相同。`pathGraph` 是本轮新增的路径邻接表：每个路径 ID 对应直接相交的路径及其共享坐标 `junctions`，由已展开的路径格交集建立；居民寻路可先在路径图上找路径序列，再沿交点与路径节点移动。`pathStepsById` 是按路径方向排列的逐格记录数组（相邻元素必为四方向相邻格，交汇节点不重复），适合 PixelScene 做恒速插值；`pathDistanceById` 是对应路径的逐格步数。`pathSegmentsById` 将每条逐格路径压缩成连续同向段，每段包含 `from/to`、`direction`、起止 step 索引和格数，渲染器可按段做恒速插值而不在每帧重新扫描节点。`pathStepIndex` 是本轮新增的反向逐格索引：按 `"x,y"` 映射到所有经过该格的 `{pathId,index,step,previous,next,fromDirection,toDirection}`，其中 `index` 可直接回查 `pathStepsById[pathId][index]`，`step`、`previous`、`next` 与逐格数组共享对象引用；路线首尾的缺失邻居和对应方向为 `null`。`fromDirection` 表示从前一格进入当前格的方向，`toDirection` 表示从当前格驶向后一格的方向，适合移动插值层做逐格朝向更新而无需重新比较坐标。交叉口会保留多条路径的命中，适合居民沿路移动时从当前位置恢复路线进度或选择后续路径；它只索引显式路线格，不把格子扩展成新的寻路边。`locationPathIndex` 是地点 ID → anchor 所在路径 ID 数组的直接索引，让导航层可以从 `server.js` 的地点 ID 选择起始路段；它由 `anchors` 与展开路径自动推导，不额外复制路线数据。`locationRouteIndex[from][to]` 是本轮新增的地点间最短路径网络路由，包含 `pathIds` 与对应的 `junctions`；同地点或没有路径图连接时为 `null`。它采用无权 BFS，只描述路径图上的建议序列，不展开居民逐格运动；实际移动仍要按当前坐标选接驳点，并逐格校验 `terrainRules`，跨河只能使用桥。图不隐式连接仅相邻但不共享格子的路线，也不替代 `terrainRules` 碰撞校验。路径节点必须保持水平或垂直，地图加载时的展开不会补出对角线。`crossings` 为每座木桥提供稳定 ID、占地区域、两岸接驳格和对应路径 ID，供渲染器绘制桥面/桥头或移动层判定跨河路线。寻路/插值应避免建筑占地、河水、栅栏、树和矿石格；跨河只能经桥。东岸钓点与果园支路沿 y=28 土路连接，接入住宅门廊路线但不穿过住宅围栏或住宅占地。菜园东侧在 y=21、23、25 处开有操作门格，北/中/南菜畦分别可从 `(5,21)`、`(5,23)`、`(5,25)` 触达。建筑的 `entry.access` 与对应 doorstep 路径起点是门外站立格，建筑门格本身仍属于不可通行的建筑占地；门前道路不会把门格改成可走格。


`districts`、`farmPlots`、`waterway` 和 `locationDirectory` 是地图目录：`districts` 为北侧草甸、中央村绿地、社区农田、河谷和东岸果园提供显示边界、氛围色调与地标 ID；`districtById` 按稳定 ID 直接定位单个区块，`districtsByTile` 以 `"x,y"` 为键返回覆盖该格的区块数组（区块允许重叠，按声明顺序排列），`districtsByLandmark` 按地标 ID 返回相关区块；`farmPlots` 显式记录三块可种植田垄的边界、作物行、操作门和接驳路径，后续生长状态可覆盖在静态字符图上；`waterway` 提供河流中心线、宽度、两岸标签、逐行西/东岸坐标、桥 ID、河水坐标索引与钓点目录，便于连续水面动画、岸边效果和交互命中；`locationDirectory` 由 `buildings`、`anchors`、`locationPathIndex` 和 `interactables` 派生，按 server.js 地点 ID 直接取得地点名、建筑、门口、路径和交互点。`locationAnchorIndex` 以 `"x,y"` 为键返回 anchor 对应地点目录项数组，使用数组以兼容未来地点共用停留格。它们都是地图元数据，不改变服务器状态。

`terrainRules` 是前端地图层的移动/碰撞词汇：`walkable` 为允许居民经过的字符，`blocked` 为阻挡字符，`bridge` 标明允许跨水的格子，`interactionOnly`（`t` 耕地、`c` 作物）用于避免把农田格当一般通道；`movement` 明确网格移动、禁止对角线和只能经木桥过水。`tileMetadata` 为每个图例字符提供统一的 `surface/walkable/solid/atlas` 语义（河水额外标记 `water`，木桥额外标记 `bridge`），渲染器可据此选择 CC0 图集切片或代码补画，而不必重复维护字符判断。`renderHints` 提供图集步长、分层顺序、像素化开关、补画调色板与水面/树叶/灯光/昼夜过渡周期；`renderHints.motion` 是移动层的连续运动基线：每格移动时间、走路循环帧数、到达/转向缓动、相机跟随缓动和 60fps 参考帧间隔。`speedInvariant: true` 要求实现使用时间差插值而不是按帧累加，居民移动速度、脚步动画和相机表现不应随帧率改变。`renderHints.dayNight` 提供连续昼夜阶段与叠加色；`dayNightAt(minutes)` 会在当前时段最后 8%（由 `transitionFraction` 配置）用 smoothstep 混合下一阶段的叠加色，并返回连续的 `overlay`、阶段进度及 `{next,progress}` 过渡元数据，跨午夜仍按归一化时钟计算。`seasons.themes` 为春夏秋冬提供可替换的地表、树叶、花朵和水面色调，`weather` 提供晴雨雪雾的粒子数量和叠加提示，`camera` 声明缩放范围、缩放步进、跟随插值和拖拽阻尼；这些是连续动画的渲染建议，不影响地图状态。`decorationsByType` 按 `tree`、`fence`、`flower`、`lamp`、`mineral` 返回类型分组；新增的 `decorationTileIndex` 以 `"x,y"` 映射到装饰数组，`decorationsInBounds(bounds, options)` 和 `decorationsInPixelBounds(px,py,width,height,scale,options)` 则按视口读取可见装饰，并支持 `type` / `types` 字符串筛选。边界采用半开格矩形并裁剪到地图范围，像素查询以 `mapMeta.tileSize * scale` 换算；无效、非正尺寸或完全越界输入返回空数组。返回项是规范装饰对象引用，不复制或改变地图状态。`spawnZones` 给测试、场景初始化或后续玩家生成提供带 bounds 与允许地形的候选区域；这些是静态地图元数据，不会覆盖服务端居民决策。

`landmarks` 是供地图、迷你地图和探索层使用的统一地标目录：建筑、木桥、三块菜畦和交互资源分别以 `kind/refId` 引用原始数据，位置、边界、接驳格和动作标签集中到可绘制的条目；`landmarkById` 与 `landmarksByTile` 提供稳定 ID / 坐标反查。它只做静态目录，不复制服务器状态，也不会把居民锁定到固定剧本。

建筑占地在所有道路、门前石铺地和装饰图层完成后再次写回 `h`，因此建筑内部不会因路宽或花草装饰变成可走格；门格也保持 `h`，居民只能站在 `entry.access` 的室外格。门外接驳格由 `entry.access` 和对应 `*-doorstep` 路径共同声明，始终是 `r` 土路。这样地图字符碰撞、建筑元数据和居民到达位置保持同一套边界。

`interactables` 是地图侧的静态能力提示。每项包含 `id/type/name/x/y/location/actions`，另有可站立的 `access:{x,y}`、推荐接驳 `path` 和由 access 指向目标格推导的 `facing`（`up/down/left/right`），供居民到达后面向设施或资源；居民应停在 access 格操作，不进入资源或设施格。`resource` 把点位归入可再生资源/设施类别；`resourceRule` 给出默认的 `renewable/respawnDays/seasonal` 与可选 `growthCycle/weatherAware` 提示；`capabilities` 把每个动作展开为 `{action,label,duration,energy,tool,output,repeatable}`，让 AI/交互层可以在规则内组合采集、生产、社交和休息，而不是依赖地图脚本。`interactionRules` 是动作标签的默认消耗与产出提示，`interactionResourceByType` 是类型到资源类别的默认映射，`resourceRules` 是类型到再生/季节提示的默认映射；三者都只是声明，服务端仍需校验库存、工具耐久、季节、天气、冷却和存档状态。`interactableIndex` 按目标格坐标（`"x,y"`）映射到交互项数组，`interactableAccessIndex` 按站立格坐标映射到交互项数组，`interactableById` 按稳定 ID 映射到单个交互项。`interactablesByLocation`（地点 ID → 该地点点位数组）、`interactablesByAction`（动作标签 → 支持该动作的点位数组）和 `interactablesByType`（交互类型 → 对应点位数组）提供分组索引；`interactablesByLocationAndAction` 按 `"地点ID:动作标签"`（如 `"river:fish"`）组合索引，可直接取得某地点支持某动作的点位。所有索引都指向 `interactables` 中的原对象；数组保留同一格或同一动作的多个匹配点，缺失键表示无匹配项。这些数据不会自行改变服务器状态。12 个地点均至少有一个对应的场景/服务点；建筑门口点位直接落在建筑门格外的接驳土路格上。

| ID | 类型 | 资源格 / 操作格 | 动作标签 |
|---|---|---:|---|
| `town-noticeboard` | 公告栏 | (12, 15) / (12, 14) | `read`, `post` |
| `community-garden` | 农田 | (4, 24) / (5, 24) | `till`, `plant`, `water`, `harvest` |
| `garden-bed-north` | 菜畦 | (4, 21) / (5, 21) | `plant`, `water`, `harvest` |
| `garden-bed-middle` | 菜畦 | (4, 23) / (5, 23) | `plant`, `water`, `harvest` |
| `garden-bed-south` | 菜畦 | (4, 25) / (5, 25) | `plant`, `water`, `harvest` |
| `river-fishing-west` / `river-fishing-east` | 钓点 | (40, 16) / (40, 15); (48, 28) / (49, 28) | `fish` |
| `market-counter` | 摊位 | (14, 30) / (14, 31) | `trade`, `sell`, `buy` |
| `orchard-tree-a` / `orchard-tree-b` / `orchard-tree-c` | 树木 | (56, 10) / (57, 10); (59, 15) / (58, 15); (58, 27) / (57, 27) | `gather`, `chop` |
| `quarry-stone` | 采石点 | (38, 4) / (37, 4) | `mine`, `inspect` |
| `workshop-bench` | 制作台 | (31, 30) / (31, 31) | `craft`, `repair`, `build` |
| `bakery-counter` | 商店柜台 | (31, 21) / (31, 22) | `buy`, `trade` |
| `park-flowerbed` | 花圃 | (9, 16) / (8, 16) | `gather`, `plant`, `water` |
| `townhall-board` | 镇务窗口 | (20, 41) / (20, 40) | `report`, `request`, `inspect` |
| `park-bench` | 休憩长椅 | (8, 17) / (7, 17) | `rest`, `talk`, `observe` |
| `river-lookout` | 河湾观景石 | (41, 17) / (40, 17) | `observe`, `rest`, `talk` |
| `orchard-herbs` | 河东香草丛 | (54, 28) / (53, 28) | `gather`, `plant`, `water` |
| `market-crates` | 集市周转箱 | (18, 31) / (18, 32) | `inspect`, `store`, `trade` |
| `cafe-patio` | 咖啡馆外摆桌 | (21, 8) / (21, 8) | `drink`, `talk`, `rest` |
| `library-bookdrop` | 图书归还口 | (31, 8) / (31, 8) | `return`, `borrow`, `read` |
| `clinic-entry` | 诊所接待处 | (6, 33) / (6, 33) | `check-in`, `talk`, `rest` |
| `school-yard` | 学校院门 | (14, 39) / (14, 39) | `learn`, `teach`, `talk` |
| `home-porch` | 住宅门廊 | (48, 35) / (48, 35) | `rest`, `cook`, `talk` |

## 自由沙盒数据

`PixelMap.sandbox` 提供供后续规则/AI 使用的能力目录，不改变 `server.js` API，也不把居民锁入固定日程：

- `locationProfiles` 将各地点与实际可用的 `interactables` 关联，供居民活动选择；每个地点至少映射一个对应点位（如咖啡馆外摆桌、图书归还口、诊所接待处和学校院门）。这些只是静态能力提示，不会自行改变服务器状态。
- `pathMotionById` 按路径缓存逐格运动描述，包含总距离、规范化步骤和连续方向段；`pathMotion(id)` 返回该描述，`pathSample(id, distance)` 将距离夹在路径首尾并在相邻格之间线性插值，同时给出像素中心、方向和当前/下一步。采样结果包含 `moving`、`walkCycle`（0–1 连续步态相位）与 `walkFrame`（按 `renderHints.motion.walkFrames` 映射的循环帧）；相位由绝对路线距离和 `tileTravelMs / walkCycleMs` 推导，停止/抵达时 `moving` 为 false，步态帧回到站立帧 0，避免居民到点后仍原地踏步。采样还返回 `heading:{x,y,angle}`：它是朝向向量/弧度角；在 `turnFrom` → `turnTo` 的预转弯窗口内用平滑步进函数归一化向量插值，直线和抵达时保持当前方向，渲染层可直接用于连续转身而无需自行处理四方向枚举。`routeSample` 使用相同规则。场景层仍应按时间差推进距离，不要每帧累加固定步长。
- `items`、`tools`、`recipes`、`crops` 声明物品、工具动作、合成配方、作物季节和生长规则。
- `activityMotion` 为每个交互动作提供非状态化的动作表现提示（姿态、循环时长、帧数、朝向与粒子效果）；`interactable.capabilities[].motion` 已绑定对应提示，`mapQueries.activitySample(action, elapsedMs)` 按单调经过时间返回循环相位/帧与表现提示，未知动作会回退到 `default` 并同时返回 `requestedAction`，不修改居民/服务器状态。PixelScene 可用真实时间循环活动动作而不把居民行为写死。服务端 `duration` 仍是游戏时间，不能用渲染帧代替。
- `mapQueries.seasonAtDay(day)`、`dayNightAt(minutes)`、`weatherVisual(weather)` 和 `visualState(day, minutes, weather)` 将服务端的日、游戏分钟和中文天气值解析为连续渲染所需的季节主题、昼夜阶段/进度与粒子叠加；`dayNightAt()` 额外返回归一化的 `daylight` / `nightIntensity`，`weatherVisual()` 保留 `requested` 与标准化后的 `resolved` 天气 ID，便于未知或本地化天气回退时显示正确状态。这些查询是纯函数，`dayNightAt` 会把跨午夜分钟归一化，`seasonAtDay` 按 28 天季节循环返回季内天数，未知天气回退晴天，不改变服务器时间或存档。
- `mapQueries.animationState(elapsedMs, day, minutes, weather)` 将同一组视觉状态与连续动画相位组合起来：水面 shimmer、树叶 sway、路灯 glow 和天气粒子均以真实经过毫秒数循环，返回 `phase` / `intensity` 等渲染提示；调用方应在 `requestAnimationFrame` 中传入真实时间戳或经过毫秒数，不按帧固定递增，以保持 60fps 与低帧率下速度一致。`weatherParticleAt(index, elapsedMs, weather)` 以稳定哈希为每个粒子提供可复现的归一化位置、相位、速度、透明度和大小；相同输入总是同一粒子样本，跨帧连续推进，不需要每帧随机重建粒子，也不会改变天气/服务端状态。它们只提供视觉采样，不生成粒子、不改变地图或服务端状态。
- `economy`、`relationshipRules`、`buildingRules`、`exploration` 声明经济、好感、建造、寻路和探索能力；`seasons`、`events` 提供天气/季节和可选事件模板；`rules` 提供时间、交互距离、资源再生、能量消耗和天气修正等默认值。

这些只是地图侧的数据约定；库存、资源变化、作物推进、奖励和存档仍由服务器规则/API 决定。居民可在既有行为系统中自由选择地点与活动。

`resourceRules` 与每个交互点的 `resourceRule` 是再生提示：树木、矿点和采集点默认隔日恢复，钓点受天气/季节影响，菜畦带 `growthCycle: crop`；它们不表示当前库存，也不会让居民执行固定剧本。

## 查询与契约自描述

`mapContract` 是可供其他前端模块读取的轻量契约摘要：包含尺寸、12 个地点 ID、地形符号、桥-only 过河、建筑门格保持实体等保证，以及常用索引名称。它不复制地图状态，适合场景初始化时做兼容检查。

`pathSampleAtTime(id, elapsedMs, startDistance)` 和 `routeSampleAtTime(from, to, elapsedMs, startDistance)` 是本轮新增的时间驱动移动查询：它们把真实毫秒差按 `renderHints.motion.tileTravelMs` 转为恒速格距离，返回 `speedTilesPerSecond`、`durationMs`、`remainingMs`，并复用转角平滑、距离同步步态与抵达站立帧。场景层可在每次 `requestAnimationFrame` 传入同一动作的真实时间戳，不按帧固定累加，因此 60fps 与低帧率下速度一致；`travelDurationMs(from,to)` 可预估地点路线总时长。

`sampleMotion` 系列同时返回 `arriving`、`arrivalProgress` 和平滑后的 `arrivalBlend`。它们只描述到达前 `arrivalEaseMs` 时间窗，不改变 `x/y` 的线性恒速插值或总路线时长：PixelScene 可用 `arrivalBlend` 将摆腿/身体轻微收束到 idle，再在 `moving:false` 时使用站立帧 0，避免到点抖动或突然刹停。到达窗口由距离和 `tileTravelMs` 推导，60fps 与低帧率下语义一致。

`tileAt(x,y)` 越界返回 `null`；`inBounds(x,y)` 判断格坐标，`tileAtPixel(px,py)` 将像素坐标反查为 `{x,y,tile}`，`tileCenter(x,y)` 返回格中心像素；`tileInfo(x,y)` 一次返回格子的字符、变体、自动拼接组/掩码、图块元数据、装饰、建筑和地标引用；`buildingAt(x,y)`、`pathsAt(x,y)`、`landmarksAt(x,y)` 分别做建筑占地、路径覆盖和地标反查，`locationAt(x,y)` 反查该格的地点 anchor；`isWalkable(x,y,allowInteraction)` 按 `terrainRules` 判断可走格（可选将耕地/作物作为交互格）；`location(id)`、`route(from,to)`、`pathSteps(id)`、`pathMotion(id)` 返回地点目录、建议路线、逐格路径或连续运动描述；`pathSample(id,distance)` 按路径距离（格）向边界夹取并在相邻步之间线性插值，返回位置、像素中心、进出方向、转弯标记、剩余距离和归一化进度；采样还提供 `turnFrom`、`turnTo`、`turnBlend`：进入转角前短窗口内从当前行进朝向过渡到下一段朝向，转角处 blend 为 1，直线路段字段为空/为 0。转角窗口按 `turnEaseMs / tileTravelMs` 换算且最多半格，不依赖帧率；采样同时返回 `heading:{x,y,angle}`，为转向前窗口内归一化方向向量与弧度角，直线路段保持当前方向，便于角色连续转身；渲染器可直接使用而无需再次将四方向枚举转成向量，移动位置仍保持恒速。`routeMotion(from,to)` 将 `locationRouteIndex` 的多段路线（含桥）预先拼成一条连续逐格运动缓存，`routeSample(from,to,distance)` 使用与单路径相同的采样契约；两种采样都不会按帧重建路线，距离可由 `deltaMs / renderHints.motion.tileTravelMs` 推进，抵达后再由场景层应用 `arrivalEaseMs`；`waterAt(x,y)` 与 `shorelineAt(x,y)` 直接反查河水/西东岸坐标；`interactionApproachesAt(x,y)` 是本轮新增的统一点位命中查询：返回该坐标作为交互目标或居民站立接驳格时的所有匹配项，每项含原始 `item` 引用、`role`（`target` / `access`）、目标格、站立格与朝向。坐标同时命中目标和接驳格时会保留两种角色记录，适合鼠标/触屏命中时区分设施本身与居民可站的位置；不修改交互数据或服务器状态。

 反查操作站立格或资源格；`interactablesFor(locationId, action?)` 按地点和可选动作筛选点位；`actionsAt(x,y,mode)` 返回某格去重后的可用动作；`locationActions(locationId)` 汇总地点动作；`isInteractable(x,y,action?,mode)` 判断某格是否有交互点或动作；`decorationsAt(type)` 按 `tree`、`fence`、`flower`、`lamp`、`mineral` 取装饰；`interactionOptions(action,locationId?)` 返回可用的交互点/能力对，`activityWindowsAt(hour)` 返回当前小时的开放节奏提示。查询结果沿用原对象引用，未知 ID 返回 `null` 或空数组，Canvas/输入层无需重复边界判断.

`validate()` 还会比较这 12 个 ID 与服务端地点表的固定顺序，并检查网格/变体网格尺寸、每格变体范围、图例与图块元数据符号一致、anchor/建筑 ID 精确对齐、建筑完整占地与门外接驳、门口朝向指向室外、显式路线正交且逐格相邻可走、三座桥的完整桥面及其路径覆盖两岸、河流中心线逐行覆盖且与水面/两岸索引一致、菜畦操作门、交互点 access 相邻可走且位于所声明路径以及地点引用有效。它不会在加载时自动运行或修改地图；结果形如 `{ok,errors,checked}`，开发期或自动化 smoke test 可用 `errors` 定位地图契约回归，运行时不应把该检查当作服务器存档/状态校验。

- 新增统一的 `sampleMotion` 采样契约：单路径与地点间组合路线均返回恒速插值所需的 `distanceRemaining`、`progress`、进出方向、转弯标记和到达标记；重复采样不重建路线，场景层可用时间差推进距离并在抵达时单独应用缓动。
- 修正重合路径步的方向推导：相同坐标不再被误判为向下，路线终点保持上一段朝向，避免居民停下时出现错误转向。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、行为 API、居民/存档状态或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，`npm test` 通过。

## 第 17 轮 loop 记录（2026-12-25）

- 先核对最近提交与 `server.js` 的 12 个地点 ID，沿用既有 64×48 俯视像素地图、12 栋建筑、33 条路线、3 座桥、25 个交互点和开放式沙盒规则，不重复改动布局或服务端行为。
- 新增 `routeMotionByKey` 的地点间连续运动缓存：把 `locationRouteIndex` 的多段路线（含桥）展开为去重的逐格轨迹和方向段，并提供 `routeMotion(from,to)` / `routeSample(from,to,distance)`，让 PixelScene 可直接按地点 ID 恒速插值，不在每帧拼接路段。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、行为 API、居民/存档状态或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，12 个地点的 132 条有向地点路线均有连续运动缓存；`cafe → homes` 采样覆盖起点/桥/终点；`npm test` 通过。

## 第 19 轮 loop 记录（2026-12-25）

- 先核对近期提交、文档和 `server.js` 的 12 个地点 ID；保留上一轮地图、建筑、路网、交互点、连续路线缓存与沙盒动作提示，不重复布局工作。
- 为路径/地点路线采样结果增加距离驱动的 `walkCycle` / `walkFrame`，让角色脚步帧能按恒速路线进度同步；新增 `mapQueries.activitySample(action, elapsedMs)`，按经过时间采样循环活动姿态/特效提示。
- 仅修改 `public/pixel-map.js` 和 `docs/pixel-map.md`，不改服务端行为或其他模块。
- 验证：PixelMap smoke check 与 `npm test` 通过。

## 第 20 轮 loop 记录（2026-12-25）

- 先核对最近提交、地图文档与 `server.js` 的 12 个地点 ID；保留已经完成的地图布局、33 条路径、跨河桥与沙盒交互能力，不重复做静态地图扩充。
- 收紧移动采样的停止语义：`sampleMotion` 显式返回 `moving`，且路线终点步态相位/帧回归站立帧，避免抵达地点后渲染层仍循环摆腿；活动姿态仍由独立的 `activitySample` 驱动。
- 仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`，不改服务端行为或其他模块。
- 验证：`PixelMap.validate()` 返回 `ok: true`，地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；组合路线到达采样为站立帧，中途采样仍推进步态；`npm test` 56/56 通过。

## 第 21 轮 loop 记录（2026-12-25）

- 核对上一轮提交与 `server.js` 的 12 个地点 ID，保留现有 64×48 地图、地点/建筑、交互点、连续路线采样和沙盒能力，不重复扩充静态地图。
- 为路径/地点路线采样增加距离驱动的转角过渡元数据 `turnFrom`、`turnTo`、`turnBlend`，渲染层可在进弯前预混角色朝向；过渡窗口由地图运动时长计算，不依赖帧率，路线位置仍恒速插值。
- 仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不动服务端、行为 API 或其他文件。
- 验证：`npm test` 通过；另检查地图契约、直线/转弯/抵达采样及帧率无关的步态字段。

## 验证

本轮复核地图数据与上一轮的服务器地点契约：`PixelMap.validate()` 检查 64×48 地形/变体网格、图例、12 个地点/建筑 ID、建筑完整占地与朝外门口、33 条路线逐格相邻可走且正交、3 座完整木桥及两岸接驳、3 块菜畦操作门、25 个交互点 access 可走相邻且位于声明路径、河流中心线逐行覆盖且与水面/两岸索引一致；本轮 smoke check 返回 `{ok:true, errors:[], checked:{locations:12, buildings:12, paths:33, crossings:3, farmPlots:3, interactables:25}}`。本轮 `npm test` 通过（56 项）。

## 第 22 轮 loop 记录（2026-12-25）

- 复核最近提交、地图文档与 `server.js` 的 12 个地点 ID；保留既有 64×48 地图、12 个地点/建筑、33 条路径、3 座桥、25 个交互点和开放式沙盒目录，不重复扩充静态布局。
- 将 `heading` 的转角朝向向量改为平滑步进（smoothstep）插值：路线位置与速度仍保持线性恒速，只有面向在预转弯窗口内连续缓入/缓出，减少角色在拐角处的机械突变。
- 仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端行为、居民状态 API 或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`；转角采样的朝向角连续变化，`npm test` 通过。


- 先核对 `server.js` 的地点表顺序为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用既有 64×48 俯视像素地图、12 栋地点建筑、33 条连通路径、三座木桥与 25 个交互点，没有重排既有布局或覆盖上一轮的契约收口。
- 增强静态完整性检查：变体网格必须与地形网格等尺寸，且每个变体整数落在该地形的变体数量内；图例符号必须与地形元数据一一对应；门口朝向需与门到室外接驳格方向一致。
- 不改 `server.js`、行为 API、居民/存档状态或其他文件；本轮仅改 `public/pixel-map.js` 和 `docs/pixel-map.md`。
- 验证：地图 smoke check 通过，地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 56/56 通过。

## 第 9 轮 loop 记录（2026-12-25）

- 先核对 `server.js` 的地点表与上一轮契约收口，保留既有 64×48 地图、12 个地点、33 条路线、三座桥和 25 个交互点。
- 增强 `waterway`：由既有弯曲中心线推导逐行西/东岸坐标，并提供河水与岸线坐标索引以及 `waterAt` / `shorelineAt` 查询，供 Canvas 水面动画、岸边效果、钓鱼命中和迷你地图使用。
- 增强 `validate()`：检查河流中心线逐行覆盖、中心线周围水面与西东岸索引一致，避免渲染/交互层拿到脱离实际 tiles 的河流元数据。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、居民/存档状态或其他文件。

## 第 10 轮 loop 记录（2026-12-25）

- 先核对 `git log` 与 `server.js` 地点表，沿用上一轮已收口的 64×48 地图、12 个地点/建筑、33 条路线、3 座桥和 25 个交互点，没有重复改动地图布局或服务端行为。
- 将 `mapMeta.version` 提升到 6，并补充 `renderHints.motion`、`dayNight`、`seasons`、`weather` 和 `camera` 数据契约：为 PixelScene 提供恒定每格移动时长、走路帧同步、到达/转向与相机缓动、连续昼夜/天气/四季视觉参数。
- 只修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、居民/存档状态或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 56/56 通过。



## 第 11 轮 loop 记录（2026-12-25）

- 先核对最近提交、既有地图文档与 `server.js` 地点 ID 顺序；保留上一轮完成的 64×48 地图、12 个地点/建筑、33 条路径、3 座桥与 25 个交互点，不重复改布局和既有机制目录。
- 新增 `autotileGroups` 与 `autotileMasks`：对土路/石铺地/桥、河水和栅栏计算 N/E/S/W 四邻接连接掩码，供图集渲染选择连续边缘/拐角变体。
- 将掩码网格尺寸、0–15 范围、邻格一致性和非自动拼接格为零纳入 `validate()`；更新接口说明。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、行为 API、存档或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；自动拼接掩码为 48×64 且逐邻格校验通过；`npm test` 56/56 通过。

## 第 12 轮 loop 记录（2026-12-25）

- 先核对最近提交与 `server.js` 的 12 个地点 ID；保留既有 64×48 俯视像素地图、12 栋建筑、33 条路径、3 座木桥、25 个交互点和完整沙盒规则目录，不重复改动布局或服务端行为。
- 扩展 `mapQueries` 的地图侧交互查询：按地点/动作筛选点位、汇总地点动作、读取格子动作并判断指定动作是否可用，继续返回静态对象引用，不引入剧本或状态。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、存档或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 56/56 通过。

## 第 13 轮 loop 记录（2026-12-25）

- 先核对最近提交、地图契约和 `server.js` 的 12 个地点 ID；保持既有 64×48 地图、12 栋建筑、33 条路径、3 座木桥、25 个交互点与沙盒目录，不重复改动布局或服务器行为。
- 增强地图查询层：新增 `tileInfo` 聚合单格的字符、变体、自动拼接、图块元数据、装饰、建筑和地标引用，并新增 `buildingAt`、`pathsAt`、`landmarksAt` 反查，方便 Canvas/鼠标输入层共享同一套坐标语义。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、存档或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，地图统计保持地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 56/56 通过。

## 第 14 轮 loop 记录（2026-12-25）

- 先核对 `git log`、地图文档和 `server.js` 的 12 个地点 ID；保留既有 64×48 地图、12 栋建筑、33 条路线、3 座木桥、25 个交互点与完整沙盒目录，不重复改动布局或服务端行为。
- 将地图版本提升到 7，并补充地图侧开放式沙盒索引：`interactionCatalog` 按动作汇总点位与能力，`interactionOptions()` 和 `activityWindowsAt()` 为 AI/输入层提供可选项查询；新增数据仅为静态提示，不写死居民路线或剧本。
- `sandbox` 版本提升到 2，补充 `activityWindows` 与 `discoveryRules`，明确季节采集、天气钓鱼、桥-only 过河和服务端校验边界；`mapContract` 增加开放式选择保证与索引声明。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、存档或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，地图统计保持地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 56/56 通过。

## 第 15 轮 loop 记录（2026-12-25）

- 先核对 `git log`、`server.js` 的 12 个地点 ID 与上一轮地图契约，保留既有 64×48 俯视像素地图、12 栋建筑、33 条路线、3 座桥、25 个交互点和开放式沙盒规则，不重复改动布局或服务端行为。
- 新增地图候选索引：`landmarksByKind`、`walkableTiles` / `walkableIndex`、`interactionTiles` / `interactionIndex`；新增 `landmarksOfKind`、`walkableAt`、`interactionTileAt`、`neighbors`、`spawnCandidates`、`nearestInteractables` 查询，方便 Canvas 选中、出生点筛选、邻格探测和 AI 在规则内选择最近可达交互点。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、居民/存档状态或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，统计保持地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 56/56 通过。

- 新增坐标转换与地点反查查询：`inBounds`、`tileAtPixel`、`tileCenter` 和 `locationAt`，让 Canvas 命中、建筑/地点高亮与居民出生定位共享 16px 格坐标，不复制地图边界或 anchor 表。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、行为 API、居民/存档状态或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，统计保持地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 56/56 通过。

## 第 16 轮 loop 记录（2026-12-25）

- 先核对最近提交、`server.js` 的 12 个地点 ID 与上一轮地图契约，继续沿用既有 64×48 俯视像素地图、12 栋建筑、33 条路线、3 座桥、25 个交互点和开放式沙盒规则。
- 增强地图查询层的坐标转换与地点反查：`inBounds`、`tileAtPixel`、`tileCenter`、`location`、`locationAt`，方便 Canvas 命中测试、地点高亮、建筑入口定位与居民出生点选择。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、居民/存档状态或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 通过。

## 第 16 轮 loop 记录（2026-12-25）

- 增强地图查询层的坐标转换与地点反查：`inBounds`、`tileAtPixel`、`tileCenter`、`location`、`locationAt`，方便 Canvas 命中测试、地点高亮、建筑入口定位与居民出生点选择。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、居民/存档状态或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 通过。

## 第 9 轮 loop 记录（2026-12-25）

- 先核对近期提交、地图文档和 `server.js` 的地点表；沿用现有 64×48 地图、12 个地点/建筑、33 条路径、3 座木桥和 25 个交互点，不重复改布局与地点契约。
- 新增 `pathMotionById`、`pathMotion(id)` 与 `pathSample(id,distance)`，为平滑移动层提供路径总距离、缓存步骤/方向段、夹取后的连续格坐标和像素中心坐标，渲染器可使用时间差实现恒速插值。
- 本轮只改 `public/pixel-map.js` 与 `docs/pixel-map.md`；未改 `server.js`、居民/存档状态或其他文件。
- 验证：地图 smoke check 返回 `ok: true`，地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；路径采样检查覆盖路径首尾、方向和夹取；`npm test` 56/56 通过。

## 第 18 轮 loop 记录（2026-12-25）

- 先核对 `git log`、`server.js` 的 12 个地点 ID 与上一轮的连续路线缓存，沿用既有 64×48 地图、12 个地点/建筑、33 条路径、3 座桥、25 个交互点和开放式沙盒目录。
- 新增 `activityMotion` 及 `interactable.capabilities[].motion`：为采集、钓鱼、种植、制作、交谈、休息等动作声明真实时间循环的姿态、帧数、朝向和补充效果，供 Canvas 层做流畅活动动画；不改变服务端行为、游戏时间或居民选择。
- `validate()` 现在校验交互动作表现提示的循环时长和帧数，避免渲染层拿到不可播放的动作元数据。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、行为 API、居民/存档状态或其他文件。
- 验证：`PixelMap.validate()` 返回 `ok: true`，地点 12 / 建筑 12 / 路径 33 / 桥 3 / 田块 3 / 交互点 25；`npm test` 通过。

## 第 23 轮 loop 记录（2026-12-25）

- 复核最近提交、地图文档与 `server.js` 的 12 个地点 ID，沿用既有 64×48 地图、12 个地点/建筑、33 条路径、3 座桥、25 个交互点与开放式沙盒数据，不重复改动静态布局。
- 扩展纯查询层：`activitySample()` 对未知动作显式返回 `default` 与 `requestedAction`；新增 `seasonAtDay()`、`dayNightAt()`、`weatherVisual()`、`visualState()`，把服务端日历、游戏分钟和中文天气转换成渲染器可直接使用的季节/昼夜/天气元数据，保持状态 API 不变。
- 更新地图文档，说明活动兜底与连续视觉状态查询；本轮仅修改 `public/pixel-map.js` 和 `docs/pixel-map.md`。
- 验证：`PixelMap.validate()` 返回 `ok: true`，`npm test` 56/56 通过；检查春/夏/秋/冬边界、跨午夜时钟、未知天气和未知动作兜底。

## 第 25 轮 loop 记录（2026-12-25）

- 先核对最近提交、地图文档与 `server.js` 地点 ID；沿用既有地图、路线、建筑和交互能力，不重复扩充静态布局。
- 新增 `mapQueries.weatherParticleAt(index, elapsedMs, weather)`，为天气粒子提供确定性、随时间连续变化的归一化坐标/相位/速度/透明度/尺寸，避免 Canvas 每帧随机重置粒子造成跳动；无粒子天气或无效输入返回 `null`。
- 仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不动服务端、居民行为 API 或其他文件。
- 验证：`node --check public/pixel-map.js` 通过，地图 smoke check 返回 `ok: true`，晴/雨/雪/雾粒子查询及边界符合约定，`npm test` 56/56 通过。

## 第 7 轮 loop 记录（2026-12-25）

- 先复核近期 `git log`、本说明与 `server.js` 的 12 个地点 ID；保留既有 64×48 地图、12 栋建筑、33 条路线、3 座桥、25 个交互点和开放式沙盒目录，不重复扩充静态布局。
- 修复地图查询契约遗漏：`mapQueries.waterAt(x,y)` 现在直接从河流水面索引返回水格坐标，和文档、`mapContract` 已声明的 `waterAt` 能力一致；未知/非水格返回 `null`，不改变地形或服务端状态。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、居民/存档状态或其他模块。
- 验证：`node --check public/pixel-map.js`、地图契约 smoke check 与 `npm test` 通过；检查水面中心点可查询、岸边点不误报、越界点返回 `null`。


## 第 27 轮 loop 记录（2026-12-25）

- 先核对最近提交、地图说明与 `server.js` 的 12 个地点 ID；保持既有 64×48 地图、12 个地点/建筑、33 条路径、3 座桥、25 个交互点和开放式沙盒规则，不重复改动静态布局。
- 增加基于真实时间的连续移动采样：`pathSampleAtTime()`、`routeSampleAtTime()` 将毫秒时间差转换为恒速格距离，复用既有 `sampleMotion` 的平滑转向、步态帧和到达停站语义；另提供 `travelDurationMs()` 让场景层能预估路线时长。采样不按帧累加，60fps 与低帧率下速度一致。
- 仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、居民行为 API、存档状态或其他模块。
- 验证：`node --check public/pixel-map.js`、`PixelMap.validate()` 与 `npm test` 通过；检查路径起点/中途/抵达时间采样、路线总时长和无效输入兜底。

## 验证

本轮复核地图数据与 `server.js` 地点契约：`PixelMap.validate()` 返回 `{ok:true, errors:[], checked:{locations:12, buildings:12, paths:33, crossings:3, farmPlots:3, interactables:25}}`。`pathSampleAtTime` / `routeSampleAtTime` 使用 `tileTravelMs` 将真实毫秒转换为距离，抵达时 `moving:false` 且 `walkFrame:0`；`npm test` 通过（56 项）。

## 第 28 轮 loop 记录（2026-12-25）

- 先核对近期提交、地图文档与 `server.js` 的 12 个地点 ID；沿用既有 64×48 俯视像素地图、12 栋建筑、33 条路径、3 座木桥、25 个交互点和开放式沙盒规则，不重复改动静态布局。
- 新增 `mapQueries.tileRouteMotion()` 与 `tileRouteSampleAtTime()`：为非命名地点、动态设施或任意接驳格提供确定性道路优先 A* 兜底路线；仍遵守阻挡地形与桥-only 过河，使用真实毫秒恒速采样。命名地点仍优先使用预计算路线。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、居民行为 API、存档或其他文件。
- 验证：`node --check public/pixel-map.js`、`PixelMap.validate()` 与 `npm test` 通过；额外检查任意接驳格路线、无路由时返回 `null`、动画采样和帧率无关的运动字段。

`tileRouteMotion(from, to, options)` 使用四方向 A* 在 `g/G/f/r/b/l/p` 可行走面上寻找路线，给土路、桥、石铺地和路灯较低代价，草地/花草作为可走但较高代价的 fallback；`w/h/F/T/m` 永远不可通行。`allowInteraction:true` 只允许耕地/作物成为路线端点，不会把交互格当作中途道路。返回对象与命名路线一致，含 `steps`、`segments`、`distance` 和 `cost`；`tileRouteSampleAtTime()` 复用 `tileTravelMs`、平滑朝向、步态帧与到达站立语义。

`tileRouteMotion()` 会按起点、终点和 `allowInteraction` 选项缓存确定性 A* 结果；缓存上限为 2048 项，新键加入时按插入顺序淘汰最早项，键队列与结果表分离，命中/写入不需要扫描全部缓存。避免玩家/指针探索大量格点组合后缓存无限增长。缓存命中不会改变路线选择，无效、不可达或没有桥的跨河端点也会缓存为 `null`；地图是静态数据，若未来支持动态施工，应在地图快照切换时重建 `PixelMap`，不要原地修改缓存对象。

## 第 30 轮 loop 记录（2026-12-25）

- 复核最近提交、地图文档与 `server.js` 的 12 个地点 ID；延续前轮对兜底路径缓存的优化，不重复改动地图布局和既有缓存语义。
- 为任意格点路线缓存增加 2048 项上限，并在新增键时淘汰最早插入项，避免长时间地图探索/指针交互令起终点组合缓存无限增长；成功与负缓存均走相同容量策略。
- 仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、行为 API、存档状态或其他文件。
- 验证：`node --check public/pixel-map.js`、PixelMap 地图契约与 A* 路线检查、`npm test`。


## 第 29 轮 loop 记录（2026-12-25）

- 复核上一轮提交、地图文档与 `server.js` 的 12 个地点 ID；保留既有 64×48 俯视地图、12 栋建筑、33 条路径、3 座桥、25 个交互点和开放式沙盒规则，不重复改动静态布局。
- 为任意格点 A* 兜底路线增加确定性结果缓存，键包含起点、终点与 `allowInteraction` 端点策略；重复的场景查询复用路线对象，减少高频输入/渲染调用的重复寻路成本，不改变路线选择、碰撞或移动采样契约。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、居民行为 API、存档状态或其他模块。
- 验证：`node --check public/pixel-map.js`、`PixelMap.validate()` 与 `npm test` 通过；检查可达/不可达端点的缓存结果、桥-only 过河和时间采样字段。


- 复核最近提交、地图说明与 `server.js` 的 12 个地点 ID；沿用既有地图布局、路网、桥梁、建筑、交互点和天气粒子能力。
- 让 `dayNightAt(minutes)` 在各时段收尾处对下一阶段颜色叠加做平滑过渡，新增可配置的 `transitionFraction` 和返回的过渡进度，避免 Canvas 昼夜色调在时间阶段边界突变。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、居民行为 API 或其他文件。
- 验证：`node --check public/pixel-map.js` 通过；昼夜时段边界/跨午夜采样和 `PixelMap.validate()` 检查通过；`npm test` 56/56 通过。

## 第 31 轮 loop 记录（2026-12-25）

- 先核对上一轮路径缓存提交、地图文档和 `server.js` 的 12 个地点 ID；保留既有 64×48 俯视地图、12 栋建筑、33 条路线、3 座桥、25 个交互点和开放式沙盒规则，不重复改动静态布局。
- 为统一的 `sampleMotion` / `pathSampleAtTime` / `routeSampleAtTime` / `tileRouteSampleAtTime` 增加到达减速过渡元数据 `arriving`、`arrivalProgress`、`arrivalBlend`。位置仍按真实时间恒速线性插值，过渡只供渲染层把摆腿平滑收束到站立，抵达后继续返回 `moving:false` 与 `walkFrame:0`。
- 本轮仅修改 `public/pixel-map.js` 和 `docs/pixel-map.md`；不改 `server.js`、居民行为 API、存档状态或其他模块。
- 验证：`node --check public/pixel-map.js`、地图契约 smoke check 与 `npm test` 通过；检查中途走路帧、到达窗口和最终站立帧。


## 第 8 轮 loop 记录（2026-12-25）

- 先核对上一轮提交、地图文档与 `server.js` 的 12 个地点 ID；保留既有 64×48 俯视地图、12 栋建筑、33 条路径、3 座木桥、25 个交互点和开放式沙盒规则，不重复改动静态布局。
- 新增 `mapQueries.interactableRoute()` 与 `interactableRouteSampleAtTime()`：从交互点 ID/对象解析 `access` 站立格，复用确定性四方向 A*、道路优先代价和桥-only 过河规则；居民/玩家可沿同一碰撞契约前往农田、钓点、摊位、矿点和制作台。
- 新增 `nearestReachableInteractables()`：按真实可达路线筛选交互点，支持地点、动作、类型、最大距离和数量限制，返回路线及恒速移动时长；这只是地图查询，不写死居民活动或改变服务端状态。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改 `server.js`、行为 API、存档状态或其他文件。

`interactableRoute(from, interactableOrId, options)` 接受起点格和交互点 ID/对象，返回可复用的 `tileRouteMotion`；无效或不可达点返回 `null`。`interactableRouteSampleAtTime` 额外返回交互点引用，并保留 `moving`、`walkFrame`、`heading`、`arrivalBlend` 等连续运动字段。`nearestReachableInteractables` 以 A* 的 `cost` 排序，而不是只看曼哈顿距离，因此不会把河对岸或被围栏阻挡的点误报成最近目标。每个结果同时暴露 `access`（居民到达后站立格）、`target`（设施/资源格）、`facing`（从站立格朝向目标格）及路线对象，调用方可以直接驱动到点后的朝向、交互命中与动作表现，不必重新解析交互点坐标。查询只返回可达静态候选，不挑选居民行为，也不写入状态。



## 第 9 轮 loop 记录（2026-12-25）

- 先核对最近提交、上一轮地图说明与 `server.js` 的 12 个地点 ID，保留既有地图布局、路径/桥、建筑、交互点与沙盒规则，不重复扩写已完成的地图内容。
- 增强 `nearestReachableInteractables()` 结果字段，直接提供交互点的站立格 `access`、目标格 `target` 与朝向 `facing`，渲染层和动作层可复用一次可达性查询的结果完成到点站立、朝向和命中定位。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端决策、居民状态 API、存档或其他文件。
- 验证：地图契约 smoke check 校验坐标/方向字段与有效路线对象；`npm test` 通过。

`nearestReachableInteractables(from, options)` 的每个结果带有 `access`（居民到达后站立格）、`target`（设施/资源格）、`facing`（从站立格朝向目标格）及路线对象，不必重新解析交互点坐标。查询只返回可达静态候选，不挑选居民行为，也不写入状态。

验证：`PixelMap.validate()` 返回 `ok: true`，可达交互候选的坐标、朝向与路线一致；`npm test` 通过。


## 第 3 轮 loop 记录（2026-12-25）

- 检查近期提交、地图文档与 `server.js` 地点表；确认十二个地点 ID 与既有建筑/anchor 一致，沿用现有布局和路线索引。
- 收紧 `pathSegmentsInBounds()` 的结果顺序：按路径声明次序、路径内段序返回，避免 Set 插入顺序随视口扫描方向变化；结果继续复用规范 segment record。
- 仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、居民行为/API、存档或其他文件。
- 验证：`node --check public/pixel-map.js` 与 `npm test`（156/156 通过）。

`pathSegmentsInBounds(bounds)` 对半开格视口收集相交的连续路线段，每段至多返回一次；排序稳定遵循 `paths` 与每条路径的遍历次序。`pathSegmentsInPixelBounds(px,py,width,height,scale)` 以 `tile * scale` 换算并复用格视口查询；无效尺寸、缩放或完全越界输入返回空数组。两者只读索引并返回原记录引用，不修改地图状态。

## 第 6 轮 loop 记录（2026-12-25）

- 复核近期提交、地图文档与 `server.js` 地点表；确认 12 个地点 ID 和既有地图布局/路线索引未变。
- 优化 `pathSegmentsInBounds()` 的稳定结果组织：索引构建时同步保存全局规范段记录序列，查询按该序列一次性筛选视口命中项，不再每次查询执行排序比较器。
- 本轮仅修改 `public/pixel-map.js` 与 `docs/pixel-map.md`；不改服务端、居民行为/API、存档或地图布局。
- 验证：检查窄视口、反向视口扫描结果的全局顺序/去重、像素入口一致性及 `npm test`。

`allPathSegmentRecords` 只在地图初始化时按 `paths` 声明顺序和各路径段序建立。视口查询仍先从格索引收集命中记录，再按规范序列线性过滤，因此输出顺序不依赖视口格扫描方向，且每个规范段只返回一次；代价为对全体段进行一次线性 membership 检查，避免临时排序及比较器调用。返回值仍是规范记录引用，命中语义不变。
