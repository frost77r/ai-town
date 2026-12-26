## 第 17 轮 loop（2026-12-26）：桥梁定义与规范几何绑定

- 阅读第 16 轮记录和近期提交；从 `server.js` 复核 12 个地点 ID，沿用现有 96×72 地图、地点/建筑/anchors、路网和交互内容，不重复地图扩建或视觉建设。
- 上轮补齐桥梁 ID 顺序和名称检查，但一个 ID 正确的桥仍能把 bounds、岸点或路径改到别处，只要修改后的几何彼此自洽，`validate()` 就可能通过。本轮按规范桥梁目录逐项核对名称、矩形范围、两岸接驳点和路径 ID，避免错误桥梁定义与合法地图其他位置误绑定；原有几何、校验容错与查询行为不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证合法地图契约、桥梁字段损坏注入不抛异常且会拒绝、JavaScript 语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读上一轮地图记录和近期提交；地图仍为 96×72，沿用 12 个服务端地点、建筑、anchors、路径、桥梁和交互点，不重复扩图或地图内容设计。
- 上轮已让损坏桥梁几何返回诊断而不抛异常，但桥梁目录本身仍可出现重复/未知/重排 ID 或空名称而不被拒绝。本轮按规范顺序校验三座桥的完整 ID 列表，并检查重复 ID、名称字段；合法桥梁几何校验与路线行为不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证基础地图、桥梁 ID/名称损坏注入、JavaScript 语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 49 轮记录与最新提交，并从 `server.js` 复核 12 个地点 ID；沿用当前 96×72 地图、12 栋建筑、anchors、路网、河流、桥梁与交互点，不重复地图扩建或装饰建设。
- 上轮已让建筑占地、门和接驳坐标损坏时返回诊断，但桥梁校验仍直接解构 `bounds`、`west`、`east`，损坏的木桥记录可能让 `PixelMap.validate()` 抛异常。现在先安全检查桥梁边界形状与两侧接驳点；无效配置仍报告桥梁级错误，并跳过依赖几何坐标的检查，合法地图行为不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证地图契约、木桥边界/岸点损坏注入不抛异常、JavaScript 语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 47 轮记录与最新提交，并从 `server.js` 确认 12 个地点 ID；沿用现有 96×72 地图、地点、建筑、anchors、路网和交互点，不重复地图建设。
- `PixelMap.validate()` 检查建筑门口时直接解构 `door`/`entry` 并访问接驳坐标；若运行期配置损坏、门或接驳点缺失，校验器自身会抛异常而非返回诊断。本轮先确认门与接驳点均有整数坐标，缺失/无效时追加建筑级错误并跳过依赖坐标的检查；有效地图的校验行为不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证正常地图契约及门/接驳点损坏注入、JS 语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 47 轮 loop（2026-12-26）：损坏交互清单的校验容错

- 阅读第 46 轮记录和近期提交，并从 `server.js` 复核地点 ID；本轮不重复地图建设，继续沿用现有 96×72 地图和地点交互配置。
- 上轮增加了 profile 交互点完整成员校验，但逐项遍历时仍假设 `profile.interactables` 是数组：当配置缺失或被替换为非数组时，后续 `for...of` 会让 `PixelMap.validate()` 抛出异常，而不是报告不合法配置。本轮把待检查清单先安全归一为数组视图，仍单独报告类型/稠密性错误；保留有效数据上的成员、重复项与归属检查。
- 仅修改 `public/pixel-map.js` 和本文档。验证地图脚本语法、合法地图契约、缺失/非数组交互清单能返回校验错误、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 46 轮 loop（2026-12-26）：地点交互清单成员校验

- 阅读第 45 轮记录与近期提交，并从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用现有 96×72 地图、建筑、anchors、路网和交互点，不重复地图建设。
- 地点 profile 的交互点 ID 校验已拒绝稀疏和重复数组，也检查引用有效且属于正确地点，但未保证清单与该地点的规范交互点集合完全一致，额外 ID 可通过当前逐项引用检查。本轮增加成员集合/数量核对，避免漏项或多项；保留 profile 原有独立展示顺序，不改变地图内容和查询行为。
- 仅修改 `public/pixel-map.js` 和本文档。验证额外/缺失成员拒绝、JavaScript 语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 45 轮 loop（2026-12-26）：地点活动与营业时段数组密度校验

- 阅读第 44 轮记录和近期提交，并复核 `server.js` 的 12 个地点 ID；地图继续沿用 96×72 及既有地点、建筑、anchors、路网和交互点，不重复地图内容建设。
- 上轮已为地点交互清单补上稠密数组和字符串 ID 校验；本轮检查同一地点 profile 的 `activities` 与 `hours`，发现它们也只验证数组类型/长度后逐项检查，仍可能接受被删项造成的稀疏数组。补齐两类元数据数组的稠密性约束，避免空洞绕过活动或时间值检查，不改变有效配置、地点顺序或查询行为。
- 仅修改 `public/pixel-map.js` 和本文档。验证地图契约、稀疏数组拒绝行为、JavaScript 语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 42 轮记录和最近提交，并从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用既有 96×72 地图、地点目录、交互点与路网，不重复地图内容建设。
- 上轮已覆盖地点目录与 profile 的键集合及基础字段，但 profile 的 `activities` 允许空数组、重复项或非文本项，`hours` 也只检查有限数值而未校验 0–24 小时范围及起止次序。补充这两类能力清单数据契约检查，避免无效时段/活动元数据悄然进入地点查询；不改地点配置、居民行为或服务端 API。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、`PixelMap.validate()`、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 41 轮记录和近期提交，并从 `server.js` 复核 12 个地点 ID 顺序：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用已扩至 96×72 的地图、建筑、anchors、路网与交互点，不重复地图内容建设。
- 上轮已校验 `locationDirectory` 的地点键、规范 anchor/building 引用及交互点成员，但目录还未确认 `name`、`entry`、路径数组身份，也未校验 `locationAnchorIndex` 的反向桶和 `locationProfiles` 的 12 地点键/基础元数据。本轮补齐这些派生目录契约，防止地点标签、门口接驳、地点路径或能力清单索引错绑、漏项、错序后静默进入 Canvas/AI 查询。
- 只修改 `public/pixel-map.js` 和本文档；验证 JavaScript 语法、地图契约、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


## 第 41 轮 loop（2026-12-26）：地点目录与交互点归属


- 阅读第 40 轮记录与最新提交，并从 `server.js` 复核 12 个地点 ID 顺序；保持已完成的 96×72 地图、建筑、道路、交互点与空间查询实现不变。
- 上轮补齐建筑占地/门/接驳空间索引后，发现 `locationDirectory` 是按地点 ID 提供锚点、建筑和交互点集合的对外目录，但校验仅间接检查锚点/建筑与 profile，未保证目录键集合/顺序、引用对象身份或交互点成员顺序。本轮从规范 anchors、buildings 和 interactables 重建目录预期，校验 12 个目录条目的完整性及逐地点交互点归属和声明顺序，防止目录缺项、错绑或漏挂交互点。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、全量 `npm test`、`git diff --check`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 39 轮记录与最新提交，并从 `server.js` 复核地点 ID 顺序：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用已扩至 96×72 的地图、12 栋建筑/anchors、既有路网及交互点，不重复地图建设。
- 第 38 轮已校验单路径运动索引。本轮继续检查地点对合成路线：`routeMotionByKey`、`routeSegmentByKey`、`routeSegmentIndex` 虽检查未知 ID 和逐条内容，但没有明确保证三个顶层目录与 132 个合法有向地点对一一对应、声明顺序一致。补充数量与顺序检查，保留已有成员/内容校验和查询行为。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、地图契约及全量 `npm test`、`git diff --check`；不启动常驻服务、不 push、不改 `data/`。

---




- 阅读第 37 轮记录与最新提交，并从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。保留已有 96×72 地图及现有路线，不重复地图建设。
- 第 37 轮已验证路径遍历步与反向索引；本轮补足其下游的 `pathDistanceById`、`pathSegmentsById` 和 `pathMotionById` 契约：校验 ID 覆盖/顺序、距离、按步序重建后的方向分段几何及运动对象对规范数组的引用，避免索引缺项或错配仍被平滑移动查询消费。只增强 `PixelMap.validate()`，不改变地图和查询行为。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、地图契约、全量 `npm test` 与 `git diff --check`；不启动常驻服务、不 push、不改 `data/`。

---



- 先查看第 36 轮记录和近期提交，并从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。保留已扩展的 96×72 地图及路径定义，不重复做地图内容。
- 第 36 轮已校验逐路径瓦片目录、坐标桶和按行目录，但居民沿路线移动还依赖 `pathStepsById` 与 `pathStepIndex`；这两个遍历索引缺少完整性检查，索引被漏项、添加额外格点或错序时，地图契约可能仍通过。本轮按节点重建预期的相邻遍历格，检查每条路径的步骤覆盖/顺序，并逐格校验反向索引成员、索引及前后邻接引用；只增强 `PixelMap.validate()`，不改变路径/查询行为。
- 仅修改 `public/pixel-map.js` 和本文档。验证语法、地图契约、全量 `npm test` 与 `git diff --check`；不启动常驻服务、不 push、不改 `data/`。

---



- 阅读第 35 轮记录及最近提交，并从 `server.js` 复核 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall` 12 个地点 ID；保留现有 96×72 地图及路径定义，不重复已完成的地图建设。
- 路径 ID 与顺序索引已有显式检查，但 Canvas 点查/视口绘制使用的 `pathTilesById`、`pathTileIndex` 和按行索引仍缺少彼此一致性验证。现在按规范路径步序检查逐路径覆盖、路径瓦片键集合与成员顺序、全局插入序号，以及按行索引的成员/顺序；只增强 `PixelMap.validate()`，不改变地图、路径或查询行为。
- 仅修改 `public/pixel-map.js` 和本文档。验证语法、地图契约与全量 `npm test`、`git diff --check`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 34 轮记录与最新提交，并从 `server.js` 复核 12 个地点 ID 顺序仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用现有 96×72 地图和路径定义，不重复地图建设。
- 上轮补齐了 `pathById` 的键集合与声明顺序检查，但同一批路径遍历构建的 `pathOrderById` 仍未被契约校验；若序号错配，依赖它稳定排序的路径查询可能悄然变化。本轮增加路径顺序索引的完整性、声明顺序、每条规范路径序号及额外键校验，不改变路径或查询实现。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、地图契约、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 34 轮 loop（2026-12-26）：路径 ID 索引完整性

- 阅读第 33 轮记录与近期提交，并从 `server.js` 复核 12 个地点 ID 顺序仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用当前 96×72 地图及既有地点/建筑/anchors、路网、交互点和空间索引，不重复地图建设。
- 建筑、交互点、分区、探索区域和活动区的 ID 索引均已有完整性/顺序检查；路径 `pathById` 仍只在按路径遍历时被动命中检查，若索引多出条目或声明顺序漂移，没有专门校验。本轮补齐路径 ID 索引的数量、顺序、规范对象对应与漏项检查，不改变路径定义或查询行为。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、地图契约、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 33 轮 loop（2026-12-26）：建筑 ID 索引完整性

- 阅读第 32 轮记录与最新提交，并从 `server.js` 复核 12 个地点 ID 顺序仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用当前 96×72 地图与既有地点/建筑/anchors、路网、交互点和空间索引，不重复地图建设。
- 交互点 ID 索引已有数量、键成员和声明顺序校验，但建筑索引 `buildingById` 仅用于检查每个规范建筑可被查到；额外键或错误顺序没有单独验证。本轮补齐建筑 ID 索引完整性与声明顺序检查，保持建筑定义和查询行为不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、地图契约、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 32 轮 loop（2026-12-26）：交互点 ID 索引完整性

- 阅读第 31 轮记录与最新提交，并从 `server.js` 复核 12 个地点 ID 顺序仍对应 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用当前 96×72 地图与既有地点、路网、交互点及空间索引，不重复地图内容建设。
- 检查 `interactableById` 后发现交互点定义会验证其位置与接驳关系，但没有独立校验 ID 目录本身；额外 ID、漏项或重排都可能通过当前地图契约。本轮增加重复 ID、规范对象对应、目录完整性及声明顺序检查，保持交互点定义和查询行为不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、地图契约、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 31 轮 loop（2026-12-26）：活动区 ID 索引顺序校验

- 阅读第 30 轮空间 ID 顺序校验记录与最新提交，并从 `server.js` 复核 12 个地点 ID；沿用 96×72 地图、12 个地点/建筑/anchors、路网、交互点与探索区域，不重复地图内容建设。
- 分区与探索区域的 ID 索引已按定义声明顺序校验，但活动区 `activityZoneById` 仍只检查数量及键/对象合法性，重排完整 ID 集合时不会报错。本轮补充逐项检查活动区 ID 键顺序，保持活动区定义、空间索引和查询行为不变。
- 仅修改 `public/pixel-map.js` 和本文档。运行地图契约、JavaScript 语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 30 轮 loop（2026-12-26）：空间 ID 索引顺序校验

- 阅读第 29 轮分区索引校验记录、近期地图提交，并从 `server.js` 复核 12 个地点 ID；沿用当前 96×72 地图、12 个地点/建筑/anchors、路网、探索区域与分区，不重复地图扩建或视觉改造。
- 上轮已校验 `districtById`、`districtsByTile`、`districtsByLandmark`、`regionById` 与 `regionsByTile` 的成员完整性，但 ID 目录只检查了集合和数量，若键顺序漂移仍可能改变依赖声明顺序的稳定查询/调试输出。本轮补充按定义顺序逐项核对分区与探索区域 ID 索引键；不改变地图内容、查询结果或服务端接口。
- 仅修改 `public/pixel-map.js` 和本文档。运行地图契约、JavaScript 语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 29 轮 loop（2026-12-26）：分区索引完整性校验

- 阅读第 28 轮区域索引校验记录与最新提交，并从 `server.js` 复核 12 个地点 ID；沿用现有 96×72 地图、分区和探索区，不重复地图扩建或视觉改造。
- 区域索引校验补齐后，同样检查分区的 `districtById`、`districtsByTile`、`districtsByLandmark`：验证目录无缺失/多余 ID，并按定义重建 tile 与地标成员，校验索引数组的成员、完整性及顺序。保持分区定义与查询行为不变。
- 仅修改 `public/pixel-map.js` 和本文档。运行地图校验、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 28 轮 loop（2026-12-26）：区域空间索引完整性校验

- 阅读第 27 轮记录、近期地图提交和实现，并从 `server.js` 复核地点 ID；沿用已完成的 96×72 地图、12 个地点/建筑/anchors、路网与探索区域，不重复地图扩建或视觉改造。
- 上轮为区域点查和视口查询增加了 `regionsByTile` 与 `regionById`，但 `PixelMap.validate()` 只检查区域定义和交互点引用，若反向索引缺桶、含额外区域、错序或 ID 目录多出条目仍可能校验通过。本轮按区域定义重建期望 tile 成员，逐格校验成员完整性与声明顺序，并检查 ID 索引无遗漏/多余项；查询行为及返回快照不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证索引校验、语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 26 轮记录、近期地图提交和实现，并从 `server.js` 确认 12 个地点 ID 仍对应地图；沿用现有 96×72 地图、12 个建筑/anchors、路网、交互点与区域定义，不重复地图扩建或视觉改造。
- `regionsAt()` 每次点查原先都遍历完整区域目录；`regionsInBounds()` 对每次视口查询也逐个检查所有区域。现在建图时按格建立 `regionsByTile` 与 `regionById`，点查直接读取格桶，视口查询只扫描裁剪后可见格并去重；仍返回按区域定义顺序排列的递归快照，`region(id)` 直接按 ID 查询并返回快照。越界、非法边界、未知 ID、重叠区域和半开视口语义保留。
- 仅修改 `public/pixel-map.js` 和本文档。验证查询与原边界参考全图一致、结果深层隔离、`PixelMap.validate()`、JS 语法、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 查看第 25 轮记录与近期提交，并从 `server.js` 确认地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用 96×72 地图与既有区域/分区，不重复地图建设。
- 审查地图查询出口，发现 `regionsAt`、`regionsInBounds`、`region`、活动区查询以及 `districtsAt`、`districtsInBounds`、`district`、地点/地标分区反查虽返回了独立数组或外壳，但仍共享 bounds、交互 ID 列表等嵌套定义。现在这些出口返回递归快照，调用方可安全标注或临时改写结果，不会污染规范索引和后续查询；匹配顺序、过滤/裁剪规则、未知 ID 的 `null`/空数组语义保持不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证语法、区域/分区结果深层隔离与目录对照、`PixelMap.validate()`、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 25 轮 loop（2026-12-26）：隔离地点目录查询快照

- 阅读第 24 轮记录和近期提交，并从 `server.js` 确认 12 个地点 ID 仍对应 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个建筑/anchors、54 条路径、3 座桥、6 块菜畦和现有交互，不重复扩图或增设地点。
- 检查 `mapQueries.location(id)` 与 `locationAt(x, y)` 发现虽然返回数组已隔离，但地点记录内部仍共享 `building`、`anchor`、`paths`、`entry` 和交互点目录；地图面板若给嵌套对象加临时字段，仍会污染导航和校验。本轮让两个地点查询出口返回递归快照，保留字段、顺序、未知地点/null 和非法坐标/空数组语义，调用方修改任意嵌套层都不会影响后续查询。
- 仅修改 `public/pixel-map.js` 和本文档。验证语法、地点目录/锚点查询深层隔离、`PixelMap.validate()`、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 24 轮 loop（2026-12-26）：隔离地点锚点点查结果

- 阅读第 23 轮记录和最近地图提交，并从 `server.js` 确认地点 ID 仍对应 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个建筑/anchors、54 条路径、3 座桥、6 块菜畦与现有交互，不重复扩图或增设地点。
- 检查 `mapQueries.locationAt(x, y)` 发现它直接暴露 `locationAnchorIndex` 的内部桶；调用方若增删、清空返回数组，会污染后续地点锚点命中。本轮对合法格返回浅拷贝，保留地点目录对象引用与声明顺序；非法/越界坐标返回空数组。将 `locationAt` 补进地图查询契约目录。
- 仅修改 `public/pixel-map.js` 和本文档。验证语法、全图锚点点查与预期地点对照、结果数组隔离、`PixelMap.validate()`、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 23 轮 loop（2026-12-26）：环境对象单格索引化

- 查看第 22 轮记录与近期提交，并从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个建筑/anchors、54 条路径、既有桥梁、菜畦与探索交互，不重复地图建设。
- 检查 Canvas 常用的 `mapQueries.tileInfo(x, y)`：上一轮虽已提供 `crossings` 与 `farmPlots`，但每次查询都会扫描全部木桥和菜畦矩形；视口绘制时会把同一遍扫描重复到每个可见格。本轮在地图初始化阶段建立 `crossingsByTile`、`farmPlotsByTile` 格点桶，`tileInfo()` 改为按坐标读取并复制桶数组，保留桥/菜畦的声明顺序、规范对象引用和无命中空数组语义。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、地图契约、全图环境对象索引与旧矩形筛选一致、结果数组隔离、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 22 轮 loop（2026-12-26）：单格信息补齐环境交互对象

- 查看第 21 轮地图记录与近期提交，并从 `server.js` 复核地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个建筑/anchors、54 条路径及既有探索/交互内容，不重复已完成的扩图和地图建设。
- 继续完善单格 hover/click 可用的数据：`mapQueries.tileInfo(x, y)` 除地形、建筑、路径、地标与交互目标/接驳点外，现在也返回覆盖该格的 `crossings`、`farmPlots`，以及该格的 `water`、`shoreline` 命中对象。数组是新建的筛选结果，不泄漏空间索引；水与岸线未命中为 `null`。渲染器和交互层因此可在一次 tileInfo 查询中识别木桥、农田行、水面与河岸，无需重复扫描全局目录。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、地图契约、全图 tileInfo 与桥/农田/水/岸线目录对照、数组隔离、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 21 轮 loop（2026-12-26）：单格信息包含交互点位

- 阅读上一轮地图记录、近期提交与实现，并从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个建筑/anchors、54 条路径和现有农田、活动区及交互目录，不重复地图建设。
- Canvas 的 `tileInfo(x, y)` 已聚合地形、路径、地标和建筑，但没有直接给出该格的交互目标/居民站位接驳点；单格 hover、点击与交互高亮因此仍需额外查询、合并。现在单格信息同时返回 `interactables`（目标格项）和 `interactionAccess`（可站立接驳格项），都浅拷贝索引桶，保留原顺序/规范交互对象，调用方改数组不会污染后续查询；既有字段和越界 `null` 语义不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、目标/接驳点查询一致性与数组隔离、`PixelMap.validate()`、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 20 轮 loop（2026-12-26）：隔离 tileInfo 的空间索引桶

- 阅读上一轮记录、近期提交与地图实现，从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用 96×72 地图、12 个建筑/anchors、54 条路径和既有交互/活动区，不重复地图建设。
- 检查 Canvas 单格聚合入口 `mapQueries.tileInfo(x, y)` 时发现，它虽然新建 tile 信息外壳，但 `paths` 与 `landmarks` 仍直接引用两个内部空间索引桶。调用方改动这两个数组会污染之后的逐格查询和地图契约校验。本轮让 tileInfo 对这两个桶返回浅拷贝，保留元素对象、声明顺序及字段不变，并保持越界结果仍为 `null`。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、tileInfo 数组隔离及元素/顺序一致、`PixelMap.validate()`、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 19 轮 loop（2026-12-26）：拒绝额外合成路线目录

- 阅读第 18 轮记录、最新提交及地图实现；从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个建筑/anchors、54 条路径和既有交互/活动区，不重复地图内容。
- 检查 `validate()` 的路线段目录校验发现，它按 132 个合法有向地点对逐个检查缺失/内容，却没有遍历顶层 motion、segment 与 segment-tile 索引目录的键；额外伪造路线键可在校验通过后仍被公开查询命中。本轮构建规范路线 ID 集合并核对这三个目录的全部 key，拒绝未知/同地点路线项；既有路线与查询行为不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、`PixelMap.validate()` 与路线查询自检、`git diff --check` 及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 18 轮 loop（2026-12-26）：路线段瓦片反向成员校验线性化


- 阅读第 17 轮记录与最新提交，从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个建筑/anchors、54 条路径和既有交互/活动区，不重复扩建地图内容。
- 继续检查路线段瓦片索引自检：上一轮虽避免重复切片路线段，但仍对每个预期瓦片反复线性扫描其成员桶，且缺失成员判断同样扫描桶；共享路段较密时校验仍可能产生二次方比较。本轮分别为索引桶、期望成员及路线目录建立 `Set`，按成员身份做常数期望查询，保留数组用于严格顺序比较；不更改路线、错误类型/文案覆盖或查询结果。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、`PixelMap.validate()`、路线段点查/路线行为、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 17 轮 loop（2026-12-26）：路线段瓦片校验单次归并

- 阅读上一轮记录与最新提交，复核 `server.js` 的 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。保留现有 96×72 地图、12 个地点/建筑/anchors、54 条路径和交互/活动区，不重复建设地图内容。
- 审查路线段索引完整性校验时发现，每个瓦片桶都对每条路线段重复切片并扫描路径步骤，且再次为每个成员重复扫描；地点对较多时验证成本被放大。本轮在遍历段覆盖格时一次性建立“瓦片→按序预期线段”目录，再用它校验现有桶的完整成员、顺序、额外桶和缺失桶；错误报告保持覆盖相同，避免重复全段扫描。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、`PixelMap.validate()`、路线索引点查、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 16 轮 loop（2026-12-26）：路线段索引拒绝多余瓦片键

- 阅读第 15 轮记录与最近提交；复核 `server.js` 中 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall` 12 个地点 ID。沿用 96×72 地图、12 个地点/建筑/anchors、54 条路径及既有交互/活动区，不重复地图内容。
- 上轮已校验每条路线段覆盖格都能在索引桶找到该段，并校验所有现存桶成员/顺序正确；但整个桶若被放在该路线未覆盖的地图格，仍可能漏报。本轮按规范路线段覆盖格建立期望键集合，检查索引每个键必须属于集合，补齐“多余索引桶”检查；现有查询结果、路线记录和顺序不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、`PixelMap.validate()`、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 查看第 14 轮记录与最新提交，从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个地点/建筑/anchors、54 条路径及现有交互/活动区，不重复已完成的地图内容。
- 上轮修复了公开路线段快照的邻接链泄漏，但 `validate()` 仍没有审查路线段目录及按瓦片索引。本轮补充检查全部地点对的路线段目录数量、规范记录/端点/前后邻接链接，以及每个线段覆盖格的索引存在性和索引项合法性；不改变公开查询或路线数据。
- 仅修改 `public/pixel-map.js` 和本文档。验证地图契约、完整路线段索引与公开快照隔离、JavaScript 语法、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读上一轮记录和近期提交，并复核 `server.js` 的 12 个地点 ID；沿用 96×72 地图、12 个建筑/anchors、54 条路径及现有交互/活动区，不重复已完成的地图扩建与内容设计。
- 追查上一轮路线段递归副本时发现，顶层 `previous`/`next` 已复制，但邻接摘要仍通过对象展开保留自己的原始邻接引用。调用方可沿 `segment.previous.previous` 或 `segment.next.next` 访问并修改规范索引记录，破坏后续路线查询。本轮摘要快照将其邻接字段显式置空，只保留邻接段的坐标/段信息；顶层一跳邻接仍是独立副本，避免递归复制环状链。
- 仅修改 `public/pixel-map.js` 和本文档。验证语法、完整邻接链隔离、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 13 轮 loop（2026-12-26）：路线段查询深层副本隔离

- 阅读第 12 轮记录和近期提交；复核 `server.js` 的 12 个地点 ID 仍与地图 anchors 对应，沿用 96×72 地图、12 个地点/建筑/anchors、54 条路径和现有交互/活动区，不重复地图建设。
- 检查路线段查询时发现 `routeSegments()`、`routeSegmentAt()`、格点/视口路线段查询会把内部记录及其嵌套 `segment.from/to`、端点格点和邻接记录暴露给调用方。上一轮让这些出口返回脱离规范索引的递归一层快照，修改任意返回对象不再污染后续路线查询；记录字段、顺序、缺失值语义保持不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证地图契约、路线段查询突变隔离、JavaScript 语法、`git diff --check` 和全量 `npm test`（156 项通过）；不启动常驻服务、不 push、不改 `data/`。

---

## 第 12 轮 loop（2026-12-26）：路径遍历查询深层副本隔离

- 阅读第 11 轮记录、近期提交及地图查询实现；复核 `server.js` 的 12 个地点 ID 仍与地图一致，沿用 96×72 地图、12 个地点/建筑/anchors、54 条路径与现有交互/活动区，不重复扩图。
- 延续上一轮对运动采样结果的检查，发现路径/路线遍历查询仍会暴露规范 `step`、前后格点及查询记录对象；调用方可通过修改返回对象污染后续寻路/绘制查询。本轮让 `routeSteps`、`routeStepAt`、格点/像素路径步骤查询和路径像素步骤查询复制遍历记录及其嵌套格点，同时保留字段、顺序、方向与未命中语义。
- 仅修改 `public/pixel-map.js` 和本文档。验证遍历记录深层副本隔离、地图契约、JavaScript 语法、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 11 轮 loop（2026-12-26）：运动采样结果与路径目录隔离

- 阅读第 10 轮记录、近期提交及地图查询实现；复核 `server.js` 的地点 ID 仍对应 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个地点/建筑/anchors、54 条路径、3 座桥、6 块菜畦、49 个交互点和 9 个活动区，不重复地图建设。
- 检查运动描述副本隔离之后的采样出口，发现路径/路线采样仍暴露内部 `steps` 中的 `current`/`next` 格点对象，路线采样还共享 `pathIds` 数组。调用方可篡改样本，进而污染后续采样或规范路线目录。本轮让采样返回格点对象副本，并复制路线 ID 数组；位置、方向、帧相位、采样顺序与未命中语义不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证采样结果深层隔离、地图契约、JavaScript 语法、`git diff --check` 和全量 `npm test`（156 项通过）；不启动常驻服务、不 push、不改 `data/`。

---

## 第 10 轮 loop（2026-12-26）：路径运动描述副本隔离

- 先读第 9 轮记录、近期提交及地图查询；复核 `server.js` 中 12 个地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 个建筑/anchors、54 条路径、3 座桥、6 块菜畦、49 个交互点和 9 个活动区，不重复地图建设。
- 检查运动目录后发现 `pathMotion()` 与 `routeMotion()` 返回内部描述对象，调用方可改 `steps`、`segments` 或嵌套坐标，进而改变后续查询/动画采样。本轮为两个公开查询返回递归副本，缺失结果仍为 `null`；采样 API、路径/路线定义和顺序保持不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证两种运动描述的深层隔离与采样稳定性、地图契约、JavaScript 语法、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 查看第 8 轮记录、近期提交和地图接口；复核 `server.js` 的地点 ID 为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用现有 96×72 地图及 12 个地点/建筑/anchors、54 条路径、3 座桥、6 块菜畦、49 个交互点和 9 个活动区，不重复地图建设。
- 检查目录型路线查询发现 `routeSteps()`、`routeSegments()` 和 `pathSteps()` 直接暴露内部索引数组；调用方可修改数组结构并影响后续查询。本轮为有效结果返回浅拷贝，保持规范记录引用、顺序和查无结果的空数组语义不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证地点/路线契约、三个目录查询的数组隔离与内容一致、JavaScript 语法、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 8 轮 loop（2026-12-26）：路径与地标点查结果数组隔离

- 阅读第 7 轮记录、近期提交与地图查询实现；从 `server.js` 复核 12 个地点 ID 为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`，继续沿用现有 96×72 地图、12 个建筑/anchors、54 条路径、3 座桥、6 块菜畦、49 个交互点和 9 个活动区，不重复地图建设。
- 审查点查接口时发现 `pathsAt()`、`pathTilesAt()`、`pathStepsAt()`（未指定路径时）和 `landmarksAt()` 直接返回内部空间索引数组；调用者对数组增删/清空会影响后续查询与索引校验。本轮统一返回浅拷贝，规范路径/步骤/地标对象引用、顺序及筛选语义不变，越界结果仍为空数组。
- 仅修改 `public/pixel-map.js` 和本文档。验证全图点查结果数组隔离、地点顺序与 `PixelMap.validate()`、JavaScript 语法、`git diff --check`，以及全量 `npm test`（156 项通过）；不启动常驻服务、不 push、不改 `data/`。

---

## 第 7 轮 loop（2026-12-26）：路线点查结果数组隔离

- 先查看近期提交与地图文档，复核 `server.js` 的 12 个地点 ID；沿用已完成的 96×72 地图、12 个建筑/anchors、54 条路径和交互/活动区，不重复建设地图内容。
- 路线定位的 `routeStepsAt(from, to, x, y)` 与 `routeSegmentsAt(from, to, x, y)` 原先直接返回空间索引桶，调用方可通过增删数组成员污染之后的路线点查及索引相关检查。本轮对有效结果返回浅拷贝，保留 canonical 步骤/线段记录引用和稳定顺序；未命中仍为空数组，非法输入语义不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证语法、路线点查结果数组隔离、地图契约、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 25 轮记录和地图查询实现，并复核 `server.js` 中地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用 96×72 地图、12 个地点/建筑/anchors、54 条路径及现有交互/活动区，不重复地图扩容与视觉建设。
- `districtsAt(x, y)` 之前直接返回 `districtsByTile` 的内部索引桶，调用方增删数组内容会破坏后续点查和地图自检。本轮对有效格点返回浅拷贝，保留分区对象引用和原声明顺序；无分区及越界坐标仍返回空数组。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、点查结果数组隔离、`PixelMap.validate()`、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 25 轮 loop（2026-12-25）：装饰查询结果数组隔离

- 先阅读近期地图记录与实现，复核 `server.js` 的 12 个地点 ID；地图继续沿用已完成的 96×72 格、12 个建筑/anchors、54 条路径及交互/活动区，不重复扩图或改服务端契约。
- `mapQueries.decorationsAt(type)` 之前把 `decorationsByType` 的内部数组直接返回，调用方若增删/清空结果会污染后续同类型装饰查询。现在返回数组浅拷贝；装饰定义引用和顺序保持不变，未知类型仍返回空数组。
- 仅修改 `public/pixel-map.js` 和本文档。通过 JS 语法检查及全量 `npm test`（156 项通过）；不启动常驻服务、不 push、不改 `data/`。

---

## 第 24 轮 loop（2026-12-25）：地标分区查询结果隔离

- 查看上一轮目录结果隔离记录、地图说明和近期提交；复核 `server.js` 中 12 个地点 ID，继续沿用 96×72 地图、12 栋建筑/anchors、54 条路径、49 个交互点和现有活动区，不重复扩图或改服务端契约。
- 检查地图查询出口，发现 `districtsForLandmark()` 与 `districtsForLocation()` 直接返回 `districtsByLandmark` 内部索引桶。调用方若 `push`、`splice` 或清空结果，会污染后续地标/地点分区查询。本轮对有效结果返回浅拷贝；规范分区对象引用、排序及未知 ID 的空数组语义不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、分区结果数组隔离、地点/地标查询一致性、`PixelMap.validate()`、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 23 轮 loop（2026-12-25）：动作交互目录结果隔离

- 查看第 22 轮记录、最近提交与地图实现；从 `server.js` 复核 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall` 12 个地点 ID。沿用已完成的 96×72 地图、12 栋建筑/anchors、54 条路径、3 座桥、6 块菜畦、49 个交互点和 9 个活动区，不重复扩图或改服务端契约。
- 检查 map query 的另一个目录出口：`interactionOptions(action)` 未传地点时直接返回 `interactionCatalog` 内部数组，且目录项包装对象本身也共享；调用方可 `push/splice` 或替换包装项的 `item/capability`，污染后续菜单查询。现在始终返回新数组与新包装对象，内部规范 item/capability 引用及声明顺序保持一致；带地点过滤、未知动作空结果语义不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、动作目录数组及包装对象隔离、地点过滤/动作顺序、`PixelMap.validate()`、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 22 轮 loop（2026-12-25）：地点交互目录返回数组隔离

- 先阅读第 21 轮记录、最新提交与地图契约，核对 `server.js` 的 12 个地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用已完成的 96×72 地图、12 栋建筑/anchors、54 条路径、3 座木桥、6 块菜畦、49 个交互点和 9 个活动区，不重复扩图或改服务端契约。
- `mapQueries.interactablesFor(locationId, action)` 之前直接返回地点/地点动作索引桶，调用方可通过 `push`、`splice` 或清空结果污染后续地点目录查询。本轮统一返回数组浅拷贝；未知地点/动作仍返回空数组，交互项对象引用、声明顺序和动作筛选语义保持不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、地点目录查询结果数组隔离、`PixelMap.validate()`、`git diff --check` 与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 先阅读第 20 轮工作记录、近期提交和地图契约；核对 `server.js` 与地图仍对应 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`，沿用 96×72 地图、12 栋建筑/anchors、54 条路径与 9 个活动区，不重复已完成的扩图和地图装饰。
- `interactablesAt(x, y, mode)` 之前把目标/接驳索引桶的原数组直接返回，调用方可通过 `push`、`splice` 等操作污染后续查询及内部地图目录。现在返回桶浅拷贝，保持规范交互项引用、顺序、target/access 选择规则和无命中空数组语义不变；同步检查第 20 轮的像素活动区查询边界行为与整图契约。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、`PixelMap.validate()`（12 地点、12 建筑、54 路径、3 桥、6 菜畦、49 交互点、9 活动区）、交互查询结果数组隔离、活动区像素越界返回 `null`、`git diff --check` 和全量 `npm test`（156 项通过）；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 19 轮提交、地图文档与当前实现，复核 `server.js` 的 12 个地点 ID 仍与 12 个建筑和 anchors 对应；沿用 96×72 地图、54 条路径与 9 个活动区，不重复扩图或改服务端契约。
- 两个点查询边界存在可变索引泄漏：`interactablesAt()` 直接返回目标/接驳空间桶，调用方改数组会污染后续地图查询；本轮返回桶浅拷贝，保留交互项规范对象与顺序。`activityZonesAtPixel()` 原先经通用像素瓦片查询，再调用 `activityZonesAt()` 重复校验坐标；现在一次解析像素格并直接复制活动区桶，非法像素仍返回 `null`，结果字段和顺序不变。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JavaScript 语法、活动区像素查询与格查询对照、目标/接驳结果数组隔离、`PixelMap.validate()`、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 18 轮提交、地图文档与当前实现，复核 `server.js` 的 12 个地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用 96×72 地图、12 个建筑/anchors、54 条路径和 9 个活动区，不重复扩图或改服务端契约。
- 为 Canvas 交互层补齐活动区的像素坐标入口：新增 `activityZonesAtPixel(px, py)` 与 `activityZonesInPixelBounds(px, py, width, height, scale)`，统一复用 16px tile 与缩放换算；单点命中返回 tile 信息和活动区列表，非法像素返回 `null`，视口查询保持半开范围、越界裁剪和声明顺序。
- `activityZonesAt(x, y)` 继续返回索引桶浅拷贝，新增接口不暴露可变索引；将两个查询写入 `mapContract.indexes`，不改变活动区定义、居民行为、寻路或 `server.js` API。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、`PixelMap.validate()`、像素/格子查询对照、结果隔离、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 17 轮提交、地图文档与近期变更，复核 `server.js` 的 12 个地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用 96×72 地图、12 个建筑/anchors、54 条路径和 9 个活动区，不重复扩图或改服务端契约。
- `activityZonesAt(x, y)` 之前把内部 tile 索引桶原数组直接交给调用方，调用方对结果 `push`、`splice` 或清空会篡改后续点查询，且可能破坏 `validate()` 的索引成员/顺序检查。本轮仅返回桶的浅拷贝，保持活动区对象引用与声明顺序不变，同时隔离数组结构；越界/非法坐标仍返回空数组。
- 仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、`PixelMap.validate()`、点查询数组隔离与活动区顺序、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 17 轮 loop（2026-12-25）：活动区索引桶成员与顺序校验

- 阅读第 16 轮活动区反向索引校验提交、地图文档及近期提交；从 `server.js` 复核地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。地图继续沿用已扩至 96×72 格的布局及 9 个活动区，不重复扩图或改服务端契约。
- 第 16 轮检查了反向索引中每个已存在区域引用的合法性，却未能发现某个地图格的整个索引桶被删掉/清空，也未严格确认桶内成员是否恰好匹配覆盖该格的活动区及其声明顺序。本轮对每个存在的桶按其坐标重建期望成员目录，校验空桶、完整成员和顺序；并对活动区 ID 索引校验 key 集合与目录完全一致。
- 不改地图内容、活动区定义、查询行为或 `server.js`。仅修改 `public/pixel-map.js` 和本文档；验证语法、`PixelMap.validate()`、定向索引异常注入检查、`git diff --check` 与全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 16 轮 loop（2026-12-25）：活动区反向索引完整性校验

- 先查看第 15 轮提交、地图文档和近期记录，复核 `server.js` 中地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；继续沿用 96×72 地图、12 个建筑/anchors、54 条路径和 9 个活动区，不重复扩图或改服务端契约。
- 上轮验证了活动区覆盖范围内的索引存在，但未遍历反向索引检查越界键、重复引用、未知活动区或超出声明范围的多余格子；同时 ID 索引一致性未受检。本轮补齐活动区 ID 索引和 tile 反向索引检查，并让 `validate().checked` 报告索引项数量；已有区域、动作、交互点和空间查询行为不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证活动区全图点查/视口查询、契约自检、JS 语法、`git diff --check` 及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 15 轮 loop（2026-12-25）：活动区数据契约校验

- 阅读上一轮提交和本文件最近的活动区/地图记录；复核 `server.js` 的地点 ID 顺序为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`，沿用已完成的 96×72 地图及 9 个活动区，不重复扩图或改服务端契约。
- 上轮新加的活动区已有空间点查与视口查询，但 `PixelMap.validate()` 尚未覆盖其边界、动作/容量元数据、交互点引用与空间索引。现在增加对应的地图侧契约检查，验证活动区 ID 唯一、边界在地图内、交互点存在且位于活动区范围，并确认区内每个格都进入索引；`validate()` 结果的 checked 统计新增 `activityZones`。
- 不更改活动区配置、交互点/路径/地形或居民系统。验证地图契约、活动区查询与索引、JS 语法、`git diff --check` 及全量 `npm test`；只改 `public/pixel-map.js` 和本文档，不启动常驻服务、不 push、不改 `data/`。

---

## 第 14 轮 loop（2026-12-25）：居民活动区与自由聚集带

- 先阅读第 13 轮地图视觉深度提交，并从 `server.js` 复核地点 ID 顺序仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用 96×72 地图、12 栋建筑/anchors、54 条路径、3 座木桥、6 块菜畦和 49 个交互点，不重复扩图或改服务端地点契约。
- 本轮只在 `public/pixel-map.js` 增加 9 个数据驱动 `activityZones`：社交、商业、集市、农田、河岸、东西两侧采集区、南境湖畔和住宅门廊圈；每个活动区声明边界、可发生的动作、可用交互点、容量和环境氛围，并建立 `activityZonesAt()`、`activityZonesInBounds()`、`activityZone()` 空间查询。
- 活动区是软聚集/AI 决策提示，不是固定剧本或移动硬编码；服务端状态、寻路、地图瓦片、建筑门口和交互点不变。`viewportInBounds()` 同步返回可见活动区的防引用污染副本，供 Canvas 视图呈现不同区域的生活密度与探索层次。
- 已通过 `PixelMap.validate()`（12 地点、12 建筑、54 路径、3 桥、6 农田、49 交互点）、Node 语法检查、活动区全图/点查询、`git diff --check`；随后运行全量 `npm test`。只改地图文件和本文档，不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 12 轮提交、地图基线和 `server.js`，复核服务端地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用 96×72 地图、12 栋建筑/anchors、54 条路径、3 座木桥、6 块菜畦和 49 个交互点，不重复扩图、改地点或增加探索点。
- 仅在地图侧补充 `renderHints.visualDepth`：明确地面/道路/低矮装饰/建筑/居民/树冠/标签的画家排序，并声明稳定的椭圆接地阴影与树冠覆盖提示；不改变碰撞、tiles、路径、建筑门口、居民行为或服务端 API。每个 `decoration` 记录同时携带 `depth.layer`、`depth.sortY` 和可选 `shadow`，供 Canvas 在既有渲染层中平滑叠加空间层次。
- `viewportInBounds()` 继续返回同样的图层集合与顺序，装饰记录新增的深度字段为地图数据副本；`PixelMap.validate()`、脚本语法、`git diff --check` 与全量 `npm test` 均需保持通过。只改 `public/pixel-map.js` 和本文档，不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 11 轮记录、最近提交及现有地图基线；复核 `server.js` 地点 ID 为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。沿用 96×72 地图、12 栋建筑/anchors、54 条路径、3 座主河桥、6 块菜畦及 49 个交互点，不重复扩图或改探索布局。
- 检查 `PixelMap.validate()` 发现建筑目录顺序与服务端顺序已有契约，但 anchors 只检查集合成员和路径可达，没有明确校验 key 数量/顺序。现在增加 anchor ID 完整性与顺序断言，防止额外、遗漏或错序锚点在单点检查中被漏过；地图内容、查询接口及居民行为不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证地图自检、语法、`git diff --check` 与全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 11 轮 loop（2026-12-25）：恢复装饰覆盖后的连续路面

- 阅读第 10 轮与第 9 轮记录、近期提交并检查当前地图；复核 `server.js` 中地点 ID 仍与 12 个 anchors/建筑一致，沿用已完成的 96×72 地图、54 条路径、3 座桥及 49 个交互点，不重复扩图或新增支路。
- 发现后续草地/花朵/路灯绘制会覆盖先前铺设的路面：有些路径格仍因地形可走而通过连通性契约，但视觉上成了草或装饰，形成路网断续。路径声明生成后统一恢复其格子为土路，同时保留桥面与广场石材；现有建筑边界、门口通路和地标没有变化。
- 仅修改 `public/pixel-map.js` 和本文档；验证所有路径遍历格均为土路/桥/广场之一、地图完整契约、脚本语法、`git diff --check` 与全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 10 轮 loop（2026-12-25）：路网连通性覆盖全部步道

- 阅读第 9 轮记录与近期提交，沿用已扩建的 96×72 地图、12 个地点/建筑/anchors、54 条路径、3 座桥及 49 个交互点；从 `server.js` 确认地点 ID 仍为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。
- 第 9 轮逐对验证 12 个地点间路线，但孤立的探索支路不一定属于任何地点间路线。本轮检查所有路径覆盖瓦片的整体四向连通性，并发现东岸钓鱼支路的 11 格与主路网脱节；将其接至河湾小屋东侧步道，再加入契约检查，避免孤立路段漏网。
- 仅修改 `public/pixel-map.js` 和本文档；验证地图契约、全地点成对路线、脚本语法、`git diff --check` 与全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 9 轮 loop（2026-12-25）：地图契约校验全地点路网连通

- 阅读最近地图记录与提交，确认主地图已扩展为 96×72 格，含 12 个服务端地点、12 栋建筑及 anchors、54 条路径、3 座木桥、6 块菜畦和 49 个交互点；从 `server.js` 复核地点 ID 顺序为 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`，不重复扩图或装饰。
- 之前 `validate()` 只确认每个 anchor 各自落在某条路径上，但这不能保证路径图整体连通；断桥或断开的交叉口可能让居民目的地互不可达而契约仍通过。本轮逐对检查 12 个地点的有向合成路线，验证路线存在、端点匹配 anchors、每格可走且相邻连续，确保 132 个地点对都可达。
- 仅修改 `public/pixel-map.js` 和本文档；验证地图契约、132 条路线与步行连续性、JS 语法、`git diff --check` 及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 36 轮 loop（2026-12-25）：单格交互菜单直接读取空间桶

- 查看第 35 轮单格交互动作缓存记录与近期提交，并从 `server.js` 复核 12 个地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`；沿用既有 96×72 地图、12 个建筑/anchors、54 条路径及 49 个交互点。
- `interactionOptionsAt(x, y, mode)` 原本先合并目标/接驳项成为 approaches，再过滤角色，最后 map 复制菜单数据；点击单格时这些数组都属于临时中间结果。现在直接读取目标格和接驳格空间桶，按既有目标优先顺序组装含几何、角色、动作及能力副本的选项；`target`、`access`、`both` 语义、结果字段顺序和调用方副本隔离保持不变，非法格仍返回空数组。
- 仅修改 `public/pixel-map.js` 和本文档。验证单格菜单与旧组合参考在全图各格/三种模式一致、返回副本隔离、地图契约、JS 语法、`git diff --check` 和全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---




- 阅读第 34 轮河道视口优化记录与最近提交，确认地图仍为 96×72、12 个地点/建筑/anchors；从 `server.js` 复核地点 ID 对应关系，不重复扩展既有地图与探索点。
- `actionsAt(x, y, mode)` 先前通过交互点空间索引取得整组项目，再临时创建 `Set` 汇总动作。现于建交互索引时同步缓存目标格与接驳格的去重动作集合，查询时按 `access` 选择接驳格，其余模式仍按既有语义查询目标格并只复制结果数组；首次出现顺序、重复动作去重、未知坐标空数组及结果数组隔离保持不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证两种查询模式与逐项参考一致、结果数组隔离、地图契约、JS 语法、`git diff --check` 与全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---



- 查看上一轮提交与地图基线，复核 `server.js` 的 12 个地点 ID；保持 96×72 地图、12 栋建筑/anchors、54 条路径及 49 个交互点与探索布局不变。
- `locationActions(locationId)` 每次调用都遍历该地点所有交互点及其动作，再分配 `Set` 去重。现在构建交互索引时同步记录每个地点的首现动作集合，查询时只需返回集合副本；首次出现顺序、未知地点返回空数组，以及调用方无法污染缓存的语义保持不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证缓存结果与逐项扫描参考一致、返回数组隔离、地图契约、JS 语法、`git diff --check` 和全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---


- 先核对近期提交与地图现状，并从 `server.js` 确认 12 个地点 ID；地图继续沿用 96×72 格、12 栋建筑/anchors、54 条路径和 49 个交互点，不重复扩充已完成的探索内容。
- `actionsAt()` 和 `locationActions()` 原本用 `flatMap()` 拼出所有动作后再交给 `Set` 去重；现在逐个交互点和动作直接插入 `Set`，结果仍按首次出现顺序去重，减少动作数量等长的中间扁平数组分配。
- 仅修改 `public/pixel-map.js` 和本文档；验证 JS 语法、动作结果与旧实现一致、`PixelMap.validate()`、`git diff --check` 和全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 30 轮交互菜单视口组装记录，复核 `server.js` 的 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall` 12 个地点 ID；沿用既有 96×72 地图、12 栋建筑/anchors、54 条路径和 49 个交互点，不重复扩充地图内容。
- `interactionOptionsInBounds()` 已单遍组装可见交互项，但对每个有 action 筛选的项目，仍先以 `some()` 检查匹配、再 `filter()` 构造动作列表，并另行过滤能力。本轮在一趟动作遍历中同时收集匹配动作，命中后再单遍筛选能力；未指定动作时仍复制完整数组，结果字段、次序、角色副本和空筛选语义不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证有/无筛选及 target/access/both 结果与参考实现一致、JS 语法、`git diff --check` 和全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 30 轮 loop（2026-12-25）：交互菜单视口单次组装

- 阅读第 29 轮地点视口目录优化，复核 `server.js` 仍有 `square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall` 这 12 个地点；沿用当前 96×72 地图、12 栋建筑/anchors、54 条路径和 49 个交互点，不重复扩建地图内容。
- `interactionOptionsInBounds()` 之前对可见交互点连续执行 `filter().map()`，并对每项分别过滤动作和能力。本轮改成一次遍历完成地点/类型/动作筛选与结果组装；无动作过滤时直接复制完整动作数组，保持 target/access/both 的次序、角色副本、动作/能力内容及空筛选语义。
- 仅修改 `public/pixel-map.js` 和本文档；验证地图契约、交互菜单结果与参考组合一致、JS 语法、`git diff --check` 及全量 `npm test`（156 项通过）。不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 28 轮交互视口优化与近期地图基线，核对 `server.js` 中的 12 个地点 ID；沿用 96×72 地图、12 栋建筑/anchors、54 条路径和 49 个交互点，不重复扩建地图内容。
- `locationsInBounds()` 对固定的 12 个建筑先连续执行 `map`、`filter`、`map`，每次视口请求会产生两份中间数组。改为一次遍历地点声明顺序，在相交时直接组装已有地点视口项；返回字段、顺序、坐标副本和半开边界语义不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证地点视口结果与原目录过滤参考一致、边界/副本隔离、JS 语法、`git diff --check` 和全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 28 轮 loop（2026-12-25）：单角色交互视口查询直出

- 阅读第 27 轮交互视口合并优化及近期提交，核对 `server.js` 中的 12 个地点 ID；保持 96×72 地图、12 栋建筑/anchors、54 条路径、49 个交互点和既有探索内容不变。
- `interactablesInBounds()` 在 `target` 或 `access` 单角色模式下原先仍同时遍历目标行与接驳行，并为每个命中点建立 `Map` 聚合记录。本轮让单角色模式只查询对应的按行索引，按行优先/x 次序直接组装 `{item, roles}` 结果；`both` 模式继续使用原有归并，以保留同格目标优先及每点角色去重语义。
- 仅修改 `public/pixel-map.js` 和本文档；验证 JS 语法、交互视口三种模式与逐格参考结果、地图契约、`git diff --check` 及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 27 轮 loop（2026-12-25）：交互视口融合时即时聚合角色

- 查看上一轮提交与地图基线，确认 `server.js` 中的 12 个地点 ID 仍与地图 anchors 一一对应；沿用 96×72 地图、12 个建筑/anchors、54 条路径和 49 个交互点，不重复扩建地图内容。
- `interactablesInBounds()` 已按可见行融合目标/到达索引，但先把每个格子的角色命中写入 `roleHits`，再二次扫描聚合交互点并去重。本轮在稳定的行优先、同格目标优先合并过程中直接聚合到 `Map`，去掉与命中数量等长的中间对象数组和第二遍遍历；`target`、`access`、`both` 模式、角色顺序及同一交互点角色去重语义保持一致。
- 仅修改 `public/pixel-map.js` 和本文档；通过 `node --check public/pixel-map.js`、交互视口结果参考校验、`git diff --check` 和全量 `npm test`（156 项通过）。不启动常驻服务、不 push、不改 `data/`。

---

## 第 26 轮 loop（2026-12-25）：窄交互视口跳过行前缀

- 查看上一轮地图交互视口索引提交与地图基线，核对 `server.js` 的 12 个地点 ID；沿用 96×72 地图、12 个建筑/anchors、54 条路径和 49 个交互点，不重复扩建地图内容。
- 第 25 轮已按行索引目标格与到达格，但每次查询仍从每行 x=0 开始归并；地图东侧的窄镜头会逐项走过西侧前缀。本轮加入行内 x lower-bound，分别定位两类角色的左边界，再只合并命中区间，继续保持行优先、同格目标优先、模式过滤及同一交互点角色去重语义。
- 仅修改 `public/pixel-map.js` 和本文档；检查语法、交互视口结果与全目录参考的顺序/角色一致性、`git diff --check` 与全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 25 轮 loop（2026-12-25）：交互点视口按行索引读取

- 阅读上一轮提交与地图基线，复核 `server.js` 的 12 个地点 ID；沿用 96×72 地图、12 栋建筑/anchors、54 条路径和 49 个交互点，不重复扩建地图内容。
- `interactablesInBounds()` 之前每次视口查询都扫描全部交互点，再按坐标排序。现在为目标格与到达格分别建立按行、按 x 排序的索引，按可见行双路归并，直接产出既有的行优先/目标优先稳定顺序；`target`、`access`、`both` 模式及重复点合并语义保持不变，窄视口不再扫描全量交互目录。
- 仅修改 `public/pixel-map.js` 和本文档；通过 `node --check public/pixel-map.js`、交互视口参考顺序校验、`git diff --check` 及全量 `npm test`（156 项通过）。不启动常驻服务、不 push、不改 `data/`。

---


- 查看最近提交和地图基线，复核 `server.js` 的 12 个地点 ID；沿用 96×72 地图、12 个建筑/anchors、54 条路径和 49 个交互点，不重复扩建地图内容。
- `tilesInBounds()` 已裁剪出合法整数矩形，但每格仍经 `tileInfo()` 再次执行坐标整数/边界验证。本轮提取内部 `tileInfoAt()` 供已裁剪的视口循环直接读取；公开单点查询仍完整验证输入并对非法坐标返回 `null`，视口顺序、地形/装饰/路径/地标引用保持一致。
- 仅修改 `public/pixel-map.js` 和本文档；通过 `node --check public/pixel-map.js`、`git diff --check` 及全量 `npm test`（156 项通过）。不启动常驻服务、不 push、不改 `data/`。

---

## 第 23 轮 loop（2026-12-25）：地形视口结果数组按面积预分配

- 查看第 22 轮地图查询优化与近期提交，复核 `server.js` 的 12 个地点 ID（`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`）；沿用当前 96×72 地图、12 栋建筑/anchors、54 条路径和 49 个交互点，不重复扩建地图内容。
- `tilesInBounds()` 已将视口裁剪为整数格矩形，遍历次数因此在分配前已知。本轮将逐格 `push()` 的增长式数组改为一次性按可见面积分配并顺序填充，保留行优先顺序、规范 tileInfo 对象引用、裁剪及空视口语义，减少 Canvas 每帧地形查询的数组扩容。
- 仅修改 `public/pixel-map.js` 和本文档；验证边界/小数视口、tileInfo 对照、地图契约、JS 语法、`git diff --check` 和全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 22 轮 loop（2026-12-25）：地形视口查询跳过重复边界校验

- 阅读第 21 轮记录与现有地图基线，复核 `server.js` 的 12 个地点 ID；保持 96×72 地图、12 个建筑/anchors、54 条路径、49 个交互点及现有探索布局，不重复扩建地图内容。
- `tilesInBounds()` 已把视口裁剪到地图内，再按行列调用 `tileInfo()`；后者又通过 `tileAt()` 重复做一次整数坐标和地图边界检查，并创建临时 tile 记录。现在 `tileInfo()` 直接复用同一边界谓词并读地形数组，维持非法坐标返回 `null`、合法坐标与所有图层引用不变，避免每个可见地形格额外调用一层查询。
- 仅修改 `public/pixel-map.js` 和本文档。验证非法/边界格、全图与裁剪视口 tileInfo 对照、地图契约、JS 语法、`git diff --check` 和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 21 轮 loop（2026-12-25）：窄单行路径视口减少临时数组分配

- 查看近期提交和地图说明，核对 `server.js` 的 12 个地点 ID；沿用 96×72 地图、12 个地点/建筑/anchors、54 条路径及 49 个交互点，不重复扩建地图内容。
- 上轮已让宽度不超过 8 格的单行路径瓦片视口直接扫描坐标桶，但即使命中 0 或 1 个路径瓦片仍会先分配临时数组，恰好命中 2 个时也会调用通用排序。本轮用两个局部引用追踪前两项，只有第三项出现时才分配结果数组；空/单命中直接返回，双命中比较预计算 `order`，多个命中再排序，规范遍历顺序与返回数组隔离语义不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证单行窄视口、越界裁剪与跨路径命中顺序，检查语法、`git diff --check` 并运行全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 65 轮 loop（2026-12-25）：单行路径瓦片视口直接查询坐标桶

- 查看最近提交与地图基线，核对 `server.js` 的 12 个地点 ID；沿用 96×72 地图、12 个地点/建筑/anchors、54 条路径和 49 个交互点，不重复扩展地图内容。
- `pathTilesInBounds()` 已为单格、单列和整图视口设置快路径，但单行窄视口仍会走稀疏行目录并对路径 x 坐标二分。本轮让单行视口直接扫描这一行覆盖的坐标桶，按预存 `order` 恢复路径声明/遍历次序；空/单命中无需排序，其他矩形视口与副本语义不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证单行/单列/交叉视口及越界、重叠路径结果与逐格参考一致，检查地图契约、语法、`git diff --check` 并运行全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---


- 阅读第 63 轮记录与地图基线，核对 `server.js` 的 12 个地点 ID；沿用 96×72 地图、12 栋建筑/anchors、54 条路径和 49 个交互点，不重复制作地图内容。
- `pathTilesInBounds()` 的一格宽视口此前仍遍历非空路径行目录并逐行二分 x。现在对单列视口直接访问该列每个可见 y 格的规范坐标桶，收集后按既有 `order` 还原路径声明/遍历顺序；零/单命中无需排序，单格与整图快路径、普通矩形查询语义不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证窄列、部分越界及跨路径重叠结果与逐格参考一致，检查语法、`git diff --check` 并运行全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 63 轮 loop（2026-12-25）：单格路径瓦片视口直接查询空间索引

- 阅读第 62 轮记录与地图基线，核对 `server.js` 的 12 个地点 ID；继续沿用 96×72 地图、12 栋建筑/anchors、54 条路径、49 个交互点和现有探索布局，不重复制作地图内容。
- `pathTilesInBounds()` 对 1×1 格视口原本仍会定位非空路径行、做列二分并创建结果数组；像素拾取和点状视口查询可以直接用格坐标访问既有 `pathTileIndex`。现在单格查询返回该格 canonical 路径瓦片记录的浅拷贝，保持遍历顺序与返回数组隔离，同时跳过二分及排序；整图和一般矩形视口继续使用原快路径/稀疏行查询。
- 仅修改 `public/pixel-map.js` 和本文档；验证各格单点查询与逐格参考的对象顺序、副本隔离、地图契约、JS 语法、`git diff --check` 及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

- 阅读上一轮提交和地图文档，确认 `server.js` 的 12 个地点 ID 与地图一致；沿用 96×72 地图、12 栋建筑/anchors、现有路网、交互点与探索布局，不重复制作地图内容。
- `pathTilesInBounds()` 在整图视口下仍逐行搜集并排序路径瓦片。本轮在路径索引建立后按路径声明/遍历次序预平铺规范瓦片目录，整图请求直接返回其浅拷贝，跳过稀疏行扫描和排序；局部视口仍按原索引检索与稳定顺序返回。
- 仅修改 `public/pixel-map.js` 和本文档；验证整图目录与逐格基准一致、数组副本隔离、局部/越界视口结果、JS 语法、`git diff --check` 及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 61 轮 loop（2026-12-25）：全图路径视口直接复用目录

- 阅读上一轮提交和地图文档，确认 `server.js` 的 12 个地点 ID 与地图一致；沿用 96×72 地图、12 栋建筑/anchors、现有路网、交互点与探索布局，不重复制作地图内容。
- `pathsInBounds()` 对整图视口此前仍遍历所有稀疏路径行并处理路径去重；整图必然覆盖 `paths` 中每条规范路径，且目录已按声明顺序排列。本轮添加整图裁剪范围快路径，返回 `paths.slice()`，保留新数组隔离语义并省去行扫描/去重。
- 仅修改 `public/pixel-map.js` 和本文档；验证全图目录顺序与副本隔离、局部/越界视口结果、JS 语法、`git diff --check` 及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 60 轮 loop（2026-12-25）：双路径视口延迟分配去重集合

- 查看最近提交和地图说明，复核 `server.js` 的 12 个地点 ID；地图继续保持 96×72 格及现有地点、建筑、anchors、路径与探索内容。
- `pathsInBounds()` 在窄视口通常只覆盖一到两条路线。此前遇到第二条不同路线便立即分配 `Set`；本轮先用两个路径 ID 局部变量跟踪，只有发现第三条不同路线时才建立集合。0/1/2 路径仍分别直接返回空数组、规范路径引用或按声明顺序排列的两个规范引用，多路径场景保持目录顺序。
- 仅修改 `public/pixel-map.js` 和本文档；通过 JS 语法检查、`git diff --check` 与全量 `npm test`（156 项）。不启动常驻服务、不 push、不改 `data/`。

---

## 第 59 轮 loop（2026-12-25）：双路径段结果按序号比较免排序

- 查看第 58 轮提交和地图说明，复核 `server.js` 的 12 个地点 ID；地图仍为 96×72 格，地点/建筑/anchors、路网、交互点和探索布局不变。
- 上轮已对最多两个可见路径段避免 `Set`，但双段命中仍调用通用 `.sort()`。本轮利用每条规范记录已有的 `order`，以一次比较直接按声明/遍历顺序组装返回数组；三段以上仍按 `order` 排序，重复瓦片去重以及空/单段/全图快路径不变。
- 仅修改 `public/pixel-map.js` 和本文档；通过 JS 语法检查及全量 `npm test`（156 项）。不启动常驻服务、不 push、不改 `data/`。

---

## 第 58 轮 loop（2026-12-25）：双路径段视口免分配去重集合

- 查看第 57 轮提交和地图说明，复核 `server.js` 的 12 个地点 ID；地图仍为 96×72 格，地点/建筑/anchors、路网、交互点和探索布局不变。
- 窄视口通常只覆盖少量不同路径段。此前查询只对 0/1 个命中段免分配，恰好覆盖两个段时仍建立 `Set`；本轮以两个局部变量保存前两个不同段，仅出现第三个不同段时才分配集合。三段以上继续按预计算 `order` 稳定排序，重复瓦片命中仍只返回一次。
- 仅修改 `public/pixel-map.js` 和本文档；验证语法、地图契约、路径段视口与去重顺序及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 57 轮 loop（2026-12-25）：全图路径段视口复用规范目录

- 查看第 56 轮提交和地图说明，确认地图仍为 96×72 格，`server.js` 的 12 个地点 ID、建筑/anchors、路网和探索内容不变；本轮继续聚焦现有路径段视口查询，不重复扩地图内容。
- 当路径段查询裁剪后的视口覆盖整张地图时，所有规范路径段都必然可见，且 `allPathSegmentRecords` 已按路径声明与段遍历顺序构建。本轮对此增加全图快路径，返回该规范目录的浅拷贝，跳过逐行扫描、去重和排序；局部/空视口行为保持不变，返回新数组以隔离目录结构。
- 仅修改 `public/pixel-map.js` 和本文档；验证 JS 语法、地图契约、全图与裁剪外扩视口结果顺序/对象引用及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 56 轮 loop（2026-12-25）：单路径段视口免分配去重集合

- 查看最近提交和地图文档，确认第 55 轮已让路径段视口查询跳过空行；复核 `server.js` 的 12 个地点 ID，沿用 96×72 地图、现有建筑、anchors、交互点与路网，不重复扩建地图内容。
- `pathSegmentsInBounds()` 收集可见路径段时始终创建 `Set`，而居民跟随镜头的窄视口通常只有 0 或 1 个路径段。本轮改为先用一个变量保存首个段，仅当出现第二个不同段时才分配去重集合；空视口直接返回空数组，单段直接返回该 canonical 记录，多段仍按声明/遍历顺序排序。
- 仅修改 `public/pixel-map.js` 和本文档；验证语法、`PixelMap.validate()`、全图逐格路径段视口结果及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 55 轮 loop（2026-12-25）：路径段视口跳过空白行

- 阅读最近提交与路径视口说明，确认第 54 轮已将路径段覆盖瓦片按行排序，并复核 `server.js` 仍为 12 个地点 ID；沿用 96×72 地图、12 个地点/建筑/anchors 和现有路网、交互数据，不重复扩地图内容。
- `pathSegmentsInBounds()` 已在每条地图行内二分到视口左边界，但窄视口仍逐行检查整个 72 行地图。本轮为路径段覆盖瓦片建立非空行目录，先二分 y 找首个可能命中的行，再复用 x 下界快路径，只访问实际有路径段且位于视口中的行列；段去重和声明/遍历稳定顺序保持不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证 JS 语法、地图契约、路径段视口与逐格基准一致性及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 54 轮 loop（2026-12-25）：路径段视口查询按行二分

- 查看上一轮提交及地图基线，确认仍沿用 96×72 地图、12 个地点/建筑/anchors、54 条路径和既有探索交互，不重复扩建地图内容。
- `pathSegmentsInBounds()` 之前对矩形内每个格子逐一查询段索引；窄视口在稀疏野外仍要扫描所有空列。本轮为路径段覆盖格建立按行、按 x 排序的稀疏目录，视口按行二分到左边界后只访问命中记录，最后按既有全局顺序去重返回。点查询与原空间索引保持不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证脚本语法、地图契约、视口查询与逐格参考一致性及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 53 轮 loop（2026-12-25）：路径视口行首查找快路径

- 查看最近提交与地图基线，确认上一轮已完成单路径去重集合延迟分配；沿用现有 96×72 地图、12 个地点/建筑/anchors、54 条路径与探索交互，不重复扩建地图内容。
- 窄视口查找某条非空路径行时，若视口左边界已经位于该行首个路径瓦片之前，首个可见索引必然为 0，无需再执行 x lower-bound 二分。本轮为 `pathsInBounds()` 和 `pathTilesInBounds()` 加入此行首快路径；其他视口仍用原二分查找，裁剪、排序、对象引用和半开边界语义不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证 JS 语法、地图契约、路径视口与逐格参考的一致性及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 52 轮 loop（2026-12-25）：单路径视口延迟分配去重集合

- 查看第 51 轮提交和地图文档，确认地图基线仍为 96×72、12 个地点/建筑/anchors、54 条路径与既有探索交互；核对 `server.js` 的地点 ID 与地图保持对应。本轮不重复扩建地图内容。
- `pathsInBounds()` 常见于跟随居民的窄视口，通常只命中一条路径；此前即使命中唯一路径也会立即分配 `Set`。现在先用一个路径 ID 记录首个命中，仅在扫到第二条不同路径时才建立去重集合；空视口仍返回空数组，单路径仍直接解析 canonical 对象，多路径结果继续按声明顺序返回。
- 仅修改 `public/pixel-map.js` 和本文档；将验证 JS 语法、地图契约、路径视口结果与暴力参考的一致性及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 51 轮 loop（2026-12-25）：路径视口跳过空白行

- 查看上一轮提交、地图基线与 `server.js` 的 12 个地点 ID；沿用现有 96×72 地图、12 个地点/建筑/anchors、54 条路径及探索交互，不重复扩展地图内容。
- 既有路径视口查询已按行内 x 二分，但仍逐个检查视口覆盖的 y 行；全图 72 行中路径仅占 43 行，窄视口仍会扫描不少空行。本轮为路径目录维护按 y 排序的非空行列表，先二分定位首个可见行，再仅访问视口内实际有路径的行，继续复用行内 x 下界查询。
- 路径目录、结果对象引用、声明/遍历顺序、半开边界与越界裁剪语义不变；仅修改 `public/pixel-map.js` 和本文档。验证 JS 语法、`PixelMap.validate()`、逐格基准的所有整数视口查询及全量 `npm test`（156 项通过）；不启动常驻服务、不 push、不改 `data/`。

---


- 查看近期提交、地图基线和 `server.js` 地点 ID；沿用现有 96×72 地图、12 个地点/建筑/anchors、54 条路径与完整探索交互，不重复扩建地图内容。
- `pathsInBounds()` 与 `pathTilesInBounds()` 都对按 x 排序的稀疏路径行做二分查找，各自维护了一份相同的 lower-bound 实现。本轮提取单一 `lowerBoundPathTileX()`，让两种视口查询共享相同边界语义，减少重复逻辑并避免未来两处边界处理漂移；可见记录收集、声明顺序、singleton 快速路径和返回对象引用均不变。
- 仅修改 `public/pixel-map.js` 和本文档；验证 JS 语法、地图契约、视口查询与逐格参考的一致性及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 49 轮 loop（2026-12-25）：单路径视口直接解析目录项

- 查看上一轮提交、地图基线及 `server.js` 地点 ID；沿用现有 96×72 地图、12 个地点/建筑/anchors、54 条路径和完整探索交互，不重复扩建内容。
- Canvas 每帧调用 `pathsInBounds()` 收集视口内唯一路径 ID，并按静态路径目录恢复声明顺序。当窄视口只覆盖一条路径时，现改为通过 `pathById` 直接解析单个 canonical 路径对象，免去对全部路径目录的一次过滤；空结果同样提前返回。多路径命中仍按声明顺序返回。
- 仅修改 `public/pixel-map.js` 和本文档；验证 JS 语法、地图契约、全量/边界视口查询顺序与 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 48 轮 loop（2026-12-25）：路径视口只收集路径 ID

- 查看上一轮路径稀疏行索引提交、地图基线和 `server.js` 地点 ID；沿用现有 96×72 地图及地点、建筑、anchors、交互点与探索布局，不重复扩建内容。
- Canvas 每帧调用 `pathsInBounds()` 只需要视口内的唯一路径目录项，旧实现却先生成并排序所有命中的路径瓦片记录，再用 `Set` 去重。本轮让 `pathsInBounds()` 直接按行二分检索视口命中的路径 ID，最后按紧凑的 `paths` 目录恢复声明顺序；完整瓦片与顺序查询继续由 `pathTilesInBounds()` 提供。
- 仅修改 `public/pixel-map.js` 和本文档；验证查询结果与逐格参考一致、边界/顺序及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 47 轮 loop（2026-12-25）：路径视口索引按行列稀疏检索

- 查看近期路径视口优化、地图基线与 `server.js` 的 12 个地点 ID；沿用既有 96×72 地图、地点/建筑/anchors、地形、路网和交互点。
- 路径瓦片视口查询之前逐格探测矩形内每个坐标，即使窄视口所在区域几乎没有路，也会为每个空格做索引访问。新增按行排序的稀疏路径瓦片索引，每行通过 x 二分跳到视口左缘，只遍历实际命中的路径瓦片；仍按预存全局顺序返回原规范记录，singleton/空结果路径保持原优化。
- 仅修改 `public/pixel-map.js` 与本文档。检查语法、地图契约、全图及 500 组视口与暴力逐格参考的对象引用和顺序，并运行全量 `npm test`（156 项通过）；不启动常驻服务、不 push、不改 `data/`。

---

## 第 46 轮 loop（2026-12-25）：单路径瓦片视口免排序

- 查看最近两轮路径瓦片排序改动、地图基线并核对 `server.js` 的 12 个地点 ID（`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`）；沿用现有 96×72 地图及全部地形、路径与交互数据。
- 路径瓦片视口查询依赖按行列收集结果，再按预存序号恢复规范遍历顺序；当视口只有 0 或 1 条命中记录时，顺序天然成立。本轮对此直接返回，避免无效的排序调用；两条及以上仍按既有 `order` 排序。
- 只修改 `public/pixel-map.js` 与本文档，不改地点、地图内容或服务端 API。验证脚本语法、地图契约、路径视口排序/边界及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 查看上一轮提交、地图说明和 `server.js` 的 12 个地点 ID；沿用 96×72 地图及现有地形/路网/探索内容，不重复增加地图内容。
- `pathTilesInBounds()` 已只把视口命中的记录放进局部数组，然后按预计算顺序排序；排序序号先前还存了一份 `Map<record, ordinal>`，增加内存和构建写入，却没有比路径瓦片本身的稳定顺序提供额外语义。本轮移除这层 Map，只保留单调计数器的构建推进，查询按命中记录在 `pathTilesById` 中的规范遍历序排序。
- 只修改 `public/pixel-map.js` 与本文档；验证语法、地图契约、路径视口结果与暴力参考顺序，以及全量 `npm test`。不启动常驻服务、不 push、不改 `data/`。

---

## 第 44 轮 loop（2026-12-25）：路径视口复用已排序瓦片结果

- 查看上一轮路径瓦片视口查询优化、地图基线与近期提交，并核对 `server.js` 的 12 个地点 ID；沿用现有 96×72 地图与路网，不重复扩展地形、地点或交互内容。
- `pathsInBounds()` 原先独立扫一遍视口路径瓦片索引、收集路径后排序；现在复用 `pathTilesInBounds()` 已按声明/遍历顺序排好的局部结果并按首次命中路径去重，省去第二份网格扫描和显式排序，同时保留 canonical 路径引用及返回顺序。
- 仅修改 `public/pixel-map.js` 与本文档。验证 JS 语法、`PixelMap.validate()`、路径视口结果相对暴力参考的一致性及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 当前地图基线（2026-12-25）

当前主地图为 **96×72 格**（每格 16px，1536×1152px），是原 64×48 格的 2.25 倍面积。地图保留服务端的 12 个地点 ID、12 栋建筑、门外土路接驳和 12 个 anchors，并覆盖中央村绿地、商业街、镇心广场、公共服务与学堂区、社区农田、河谷、河东果园与住宅区、河东共享菜园、东境林野、南境林间湖及西麓林塘。当前静态目录有 **54 条路径**、3 座主河木桥、6 块菜畦和 **49 个交互点**。第 20 轮补齐地点能力清单，让所有交互点都能从所属地点 profile 查到，并将地点 profile 和探索子区引用纳入地图契约检查。

`PixelMap.validate()` 是地图侧契约自检，当前应返回 `{ok:true, errors:[]}`。`mapQueries.regionsAt(x, y)` / `regionsInBounds(bounds)` / `region(id)` 查询重叠的探索区域；`districtsAt(x, y)` / `districtsInBounds(bounds)` / `district(id)` 查询更大尺度的地图分区；`districtsForLocation(locationId)` 与 `locationsWithinTravelDistance(locationId, maxTiles)` 支持地点反查和路网步行距离检索，空间检索按地图声明顺序稳定返回。`viewportInBounds(bounds)` 除 tiles、paths、landmarks、decorations 和 interactables 外，也返回裁剪视口中的 `locations`、`regions`、`districts`、`crossings` 与 `farmPlots`。交互点、资源再生、工具/天气/季节限制、居民决策和存档仍由 `server.js` 负责；地图数据只提供可达目标格、接驳格、推荐路径和沙盒能力提示。

---


- 查看第 42 轮路径视口顺序优化、地图基线与近期提交，并核对 `server.js` 的 12 个地点 ID；沿用 96×72 地图、路径及既有地形/交互数据。
- `pathTilesInBounds()` 从空间格索引收集命中记录时，每个路径瓦片记录只属于一个坐标格，因此同一视口格不会重复遇到该记录；移除多余的 `Set` 去重，仅排序并返回已命中的路径瓦片，保持声明/遍历顺序和 canonical 对象语义。
- 仅修改 `public/pixel-map.js` 与本文档。验证语法、地图契约、各类视口查询对照及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 检查第 41 轮装饰行索引优化、近期提交和地图基线，核对 `server.js` 的 12 个地点 ID；沿用 96×72 地图、54 条路径及既有地形/交互数据。
- `pathsInBounds()` 原先先收集视口命中的路径 ID，再扫描整份路径目录恢复声明顺序。现在在网格查找时同步保留每条路径首个命中瓦片记录，按路径瓦片的预计算声明/遍历序排序，只处理视口内命中的路径；地图或路径定义不变。
- 仅修改 `public/pixel-map.js` 与本文档。通过 JS 语法检查、`PixelMap.validate()`、网格化视口与暴力参考结果顺序对照，以及全量 `npm test`（156 项）；不启动常驻服务、不 push、不改 `data/`。

---

## 第 41 轮 loop（2026-12-25）：装饰视口查询限定到命中行列

- 查看第 40 轮装饰目录过滤优化与 `server.js` 的 12 个地点 ID；保持 96×72 地图、地点/建筑/anchors、路径、交互点和资源数据不变。
- 为装饰目录建立按行索引。`decorationsInBounds()` 现在仅遍历视口覆盖的行，并在每行通过二分定位首个与半开视口相交的装饰，再枚举命中列；窄视口避免全目录过滤，宽视口也不按空白格逐格查询。
- 保持小数边界、部分越界裁剪、类型筛选和行优先声明顺序；仅修改 `public/pixel-map.js` 与本文档。验证地图契约、装饰查询完整性/顺序/边界/类型筛选、JS 语法及全量 `npm test`，不启动常驻服务、不 push、不改 `data/`。

---


- 查看上一轮提交与地图基线，并复核 `server.js` 的 12 个地点 ID；沿用 96×72 地图、12 栋建筑/anchors、现有路径网、河桥、农田和交互点，不重复扩建地图内容。
- 检查 Canvas 每帧使用的路径视口查询：`pathTilesInBounds()` 先从可见格收集路径瓦片，随后又扫描全部路径及其全部瓦片来恢复声明顺序。现在在建索引时给每个路径瓦片记录稳定的全局序号，查询仅对视口命中的唯一记录排序返回，避免视口小但全图路径网较大时重复遍历整张路网。`pathsInBounds()` 同步统一为整数半开边界并只扫描裁剪后的格子。
- 结果仍按路径声明及各路径遍历顺序返回原始规范记录；无效/越界边界、像素换算和视口包语义不变。不更改 tiles、路径内容、地点、服务端 API 或居民行为。
- 仅修改 `public/pixel-map.js` 与本文档；验证语法、路径视口完整性/顺序/边界、地图契约及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 38 轮 loop（2026-12-25）：交互点视口查询改为目录过滤

- 查看上一轮地标视口优化与现有 96×72 地图基线，先核对 `server.js` 的 12 个地点 ID，沿用既有建筑、anchors、路网、河桥、农田、分区和交互目标，不重复扩展地图内容。
- `interactablesInBounds()` 原本按视口每一格访问两个交互索引；地图交互目录是固定的小目录，本轮改为直接检查每个交互点的 target/access 坐标，再按首个命中格的行列排序聚合角色，保持声明对象、target/access 角色和空间顺序语义，同时让大视口查询不再随面积线性扫描。
- 增加 `interactablesInPixelBounds()`，让 Canvas/minimap 可直接用像素视口查询交互点，复用相同的边界裁剪、模式筛选与稳定顺序；将接口加入 `mapContract.indexes`。
- 不改变 tiles、建筑、anchors、路径、服务端状态/决策 API 或交互数据；只修改 `public/pixel-map.js` 与本文档。验证语法、地图契约、交互点 target/access 视口边界/顺序/角色去重、像素换算及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---



- 查看最近提交和地图基线，确认第 36 轮已优化分区视口查询；核对 `server.js` 的 12 个地点 ID，沿用现有 96×72 地图、地点/建筑/anchors、路径、交互目标和分区，不重复扩展地图内容。
- `landmarksInBounds()` 原本遍历视口内每个格子，从地标空间索引收集候选并去重；大视口覆盖大量地标脚印时，重复查找与 Set 去重是多余开销。地标目录规模固定且较小，本轮改为直接遍历目录并按半开边界相交过滤，保留声明顺序、kind/tag 筛选和部分越界裁剪语义。
- 不改变 landmarks、索引、tiles、建筑、路径、交互或服务端行为；只修改 `public/pixel-map.js` 和本文档。验证语法、地标视口边界/顺序/筛选、地图契约及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---



- 查看近期提交与地图基线，确认第 35 轮已统一视口图层整数边界；复核 `server.js` 的 12 个地点 ID，沿用现有 96×72 地图、12 个建筑/anchors、分区、路网与交互目标，不重复制作内容。
- `viewportInBounds()` 每帧会请求 `districtsInBounds()`。该查询原先先逐格遍历视口并收集分区，再做矩形相交过滤；分区是紧凑的静态目录，遍历全部分区并用半开矩形相交即可，避免地图视口面积扩大时产生无意义的每格循环。
- 保持越界裁剪、非法范围返回空数组、目录声明顺序及既有对象引用语义；不改变分区/tiles/地点/后端或居民行为。
- 仅修改 `public/pixel-map.js` 与本文档；通过 JS 语法检查、地图契约和全量 `npm test`（156 项）；不启动常驻服务、不 push、不改 `data/`。

---

## 第 35 轮 loop（2026-12-25）：统一视口图层的整数格边界

- 查看最近提交和地图文档，确认上一轮已让河流水格在视口内裁剪；核对 `server.js` 的 12 个地点 ID，沿用现有 96×72 地图、地点/路径/交互数据，不重复扩地图内容。
- 发现 `viewportInBounds()` 原本保留小数边界，而地形和河流子查询各自向外取整，导致聚合包的 `bounds` 与 tiles/waterway 实际覆盖范围不一致。现在先把请求裁剪并向外对齐到整数格，再用同一半开矩形汇总所有图层，避免 Canvas consumer 以聚合 bounds 裁剪时截掉边缘水格或地形。
- 仅修改 `public/pixel-map.js` 与本文档；验证小数/越界视口的统一边界、河流裁剪/副本隔离、地图契约和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 34 轮 loop（2026-12-25）：河道视口查询按局部水格裁剪

- 先检查上一轮提交、地图基线和 `server.js` 地点 ID；沿用现有 96×72 地图、12 个地点/建筑/anchors、54 条路径、3 座河桥、6 块菜畦及全部交互点，不重复扩展地形或资源。
- 审视第 33 轮 `waterwayInBounds()` 后发现，即便只请求很小的视口，水格仍遍历整张地图的 `tileIndex`；同时视口只覆盖到一侧河岸时，旧结果会把另一岸坐标也一并返回。本轮改为只遍历裁剪矩形，并让岸线记录仅包含落入视口的岸侧坐标，避免无关数据与额外扫描。
- 保持中心线、桥梁/钓点引用筛选和非法/越界约定；每次返回仍复制坐标，不泄露可变地图索引。未改变地图格、路网、服务端或居民行为。
- 仅修改 `public/pixel-map.js` 和本文档；验证地图契约、河流视口裁剪/隔离、语法和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 先检查上一轮提交、地图文档与 `server.js` 的 12 个地点 ID；沿用 96×72 地图、既有河流/桥梁、路径、农田和交互点，不重做地形或资源内容。
- 发现视口包已含桥梁和钓鱼交互点，但缺少统一的河道中心线、裁剪水格、岸线与局部桥/钓点引用，导致消费者仍需逐帧读取完整水系或另做空间过滤。本轮新增 `waterwayInBounds(bounds)`，并在 `viewportInBounds()` 返回 `waterway` 子包。
- 结果按整数格裁剪，复制中心线/岸线/水格坐标，仅带入视口相交桥梁和钓点 ID；非法或完全越界范围返回 `null`，不暴露原始水系可变引用。未改变 tiles、地图布局、服务端或居民行为。
- 仅修改 `public/pixel-map.js` 和本文档；检查语法、裁剪/副本隔离与视口聚合，并运行全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 32 轮 loop（2026-12-25）：视口地图包补齐探索子区目录

- 阅读第 31 轮提交与现有地图契约，确认 96×72 地图、12 个服务端地点、15 个探索子区、54 条路径、3 座木桥、6 块菜畦和 49 个交互点均已存在；本轮不重复制作地形、建筑、桥梁或探索点。
- `viewportInBounds()` 已汇总地点、分区、桥梁、农田、装饰和交互点，但仍遗漏 `regions`，导致 Canvas/minimap 取得视口时无法直接知道当前细粒度草甸、林塘、栈台和泉点等探索子区。本轮加入按半开矩形相交的 `regions` 结果，并复制 bounds、forage 与 interactables 数组，避免视口调用方改写地图定义。
- 同步把 `regionsAt`、`regionsInBounds`、`region` 纳入 `mapContract.indexes`，让地图契约完整描述可用空间查询；不变更 tiles、建筑、anchors、路网、交互数据、server.js 或居民行为。
- 仅修改 `public/pixel-map.js` 和本文档；检查语法、地图契约、视口区域内容/副本隔离及全量 `npm test`，不启动常驻服务、不 push、不改 `data/`。

---



- 阅读上一轮地图文档与近期提交，确认地图已是 96×72，含 12 个服务端地点、54 条路径、3 座木桥和 6 块菜畦；避免重复添加地形、探索点或地点。
- `viewportInBounds()` 已汇总地形、路径、地点、分区、装饰和交互点，但还没有把现成的桥梁与农田几何放入同一视口包。本轮新增 `crossingsInBounds()`、`farmPlotsInBounds()`，并在视口结果中加入 `crossings`、`farmPlots`，供 Canvas/minimap 一次查询桥位、农田田垄/入口与季节元数据。
- 两个查询遵循现有半开范围与部分越界裁剪规则，按地图声明顺序返回；嵌套 bounds、rows、gate、seasons 均复制，调用方不能通过结果修改地图定义。不变更 tiles、建筑、anchors、路网、server.js 或居民行为。
- 仅修改 `public/pixel-map.js` 和本文档；检查语法、地图契约、视口内容/裁剪/副本隔离及全量 `npm test`，不启动常驻服务、不 push、不改 `data/`。

---



- 先查看近期 git log、地图文档与 `server.js` 的 12 个地点 ID；沿用第 29 轮 96×72 地图、12 个建筑/anchors、54 条路径、49 个交互点与 14 个分区。
- 第 29 轮已将地点和分区目录并入视口包，但地点条目仅给建筑边界与 anchor，门口外接格、门朝向和地点标签样式仍需调用方再次查询建筑原始表。扩展 `locationsInBounds()` 每项，返回门口/接驳坐标、朝向和标签样式副本，视口 consumer 可直接画门口指示与可读地点标签。
- 保持字段既有语义与目录顺序；新坐标/样式均为副本，避免调用方改写地图定义。非法/越界处理、地图、地形、服务端与居民行为保持不变。
- 只修改 `public/pixel-map.js` 和本文档；验证语法、地点视口结果/副本隔离及全量 `npm test`，不启动常驻服务、不 push、不改 `data/`。

---



- 先检查近期提交、地图说明和 `server.js` 的地点 ID；沿用第 28 轮视口内地点目录以及现有 96×72 地图、12 个地点、54 条路径、49 个交互点和 14 个分区。
- 发现 `viewportInBounds(bounds)` 已汇总 tiles、paths、landmarks、decorations 与 interactables，却遗漏新支持的 `locationsInBounds` 和分区空间目录，面板仍需对每帧视口做额外查询。本轮将地点建筑目录和分区边界查询合并进视口结果，复用已裁剪的半开矩形，供 minimap/视口 overlay 一次取得完整空间包。
- 只增加 `locations` 与 `districts` 两个结果字段；维持非法/完全越界视口返回 `null`、部分越界裁剪、现有查询排序与契约，不改地图、服务端、居民系统或存档。
- 仅修改 `public/pixel-map.js` 和本文档；验证语法、地图契约、视口结果与边界，以及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---



- 先检查上一轮步行距离交互点查询、近期提交与 `server.js` 地点清单，沿用既有 96×72 地图、12 个地点建筑/anchors、54 条路径、49 个交互点和 14 个分区。
- 地图已有点位/分区视口查询，但缺少直接供 minimap 与探索面板使用的地点建筑视口目录。本轮增加 `mapQueries.locationsInBounds(bounds)`，按地点声明顺序返回与矩形视口相交的地点 ID、名称、建筑格边界和 anchor 副本；允许部分越界矩形裁剪到地图，不接受空/非法范围。
- 返回坐标对象为副本，查询结果不会暴露修改建筑或 anchor 的引用；不改地图布局、服务端 API 或居民系统。
- 只修改 `public/pixel-map.js` 和本文档；验证浏览器全局契约、裁剪/相交/边界顺序/副本隔离及全量 `npm test`，不启动常驻服务、不 push、不改 `data/`。

---

## 第 27 轮 loop（2026-12-25）：按步行距离发现交互点

- 先检查近期提交、地图说明和 `server.js` 的 12 个地点 ID，沿用现有 96×72 地图、12 栋建筑/anchors、54 条路径、49 个交互点与第 26 轮地点步行距离查询。
- 新增 `mapQueries.interactablesWithinTravelDistance(locationId, maxTiles, options)`，从地点 anchor 到交互点 access 格按实际可走地形计算路程，返回稳定排序的地点交互目标及路线；可用 `action`、`location` 筛选，水域、建筑、树木等不可穿越格不会被当作捷径。
- 对未知地点、非法阈值/筛选项安全返回空数组；不改地图布局、server API 或居民系统，只修改 `public/pixel-map.js` 和本文档。
- 验证脚本语法、完整地图契约、过滤/距离/不可达边界和全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 26 轮 loop（2026-12-25）：按步行距离发现地点

- 先读近期提交与地图说明，并核对 `server.js` 的地点 ID；保留现有 96×72 地图、12 栋建筑/anchors、54 条路径、49 个交互点及 14 个分区。
- 地点锚点到路网的最短路线已预计算，但缺少直接按可步行距离筛选附近地点的轻量查询。本轮增加 `mapQueries.locationsWithinTravelDistance(locationId, maxTiles)`，返回 `{id, distance, route}`，按距离、地点声明顺序稳定排列。
- 非法/未知起点、负数或非有限阈值返回空数组；默认阈值为无上限。起点自身不纳入结果，不可达地点不伪造直线距离。
- 不改地图内容、交互或服务端行为；只修改 `public/pixel-map.js` 和本文档。验证脚本语法、地图契约、距离排序/边界/未知地点兜底及全量 `npm test`；不启动服务、不 push、不改 `data/`。

---

## 第 22 轮 loop（2026-12-25）：区域发现查询 API

- 阅读近期提交和地图说明，确认第 21 轮已补齐探索子区的 ID、边界与交互点空间契约；再次核对 `server.js` 的 12 个地点 ID，保持 96×72 地图、建筑、anchors、路径和交互数据不变。
- 给地图查询层增加 `regionsAt(x, y)`、`regionsInBounds(bounds)` 与 `region(id)`：允许宽区域和小型探索点重叠，按数据声明顺序返回匹配结果，非法坐标/范围安全返回空数组或 `null`。
- 将 region 的名称、地形、氛围和采集提示纳入契约验证，避免区域 API 暴露缺少基础发现信息的记录；不增加资源行为、不改 `server.js` 或渲染器。
- 验证语法、12 地点 ID/建筑 anchors、区域查询边界及全量 `npm test`；只修改 `public/pixel-map.js` 和本文档，不启动常驻服务、不 push、不改 `data/`。

---

## 第 23 轮 loop（2026-12-25）：地图分区查询 API

- 先看近期提交、地图说明与 `server.js` 里的 12 个地点 ID；沿用 96×72 地图、12 栋建筑/anchors、54 条路径、49 个交互点及现有 region 查询，不重复已完成的野外点位工作。
- 本轮发现地图已有 14 个 `districts` 与预建 `districtsByTile`，但查询层没有暴露分区查找。新增 `districtsAt(x,y)`、`districtsInBounds(bounds)` 与 `district(id)`，以支持默认地图视口分区识别与地图面板检索；重叠区域按声明顺序返回，非法/越界请求安全返回空数组或 `null`。
- 不改地形、建筑、路线、交互点或服务端；只修改 `public/pixel-map.js` 和本文档。检查语法、地图契约、分区边界查询及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 25 轮 loop（2026-12-25）：地点到分区反查

- 先看最近提交与地图基线，再核对 `server.js` 的 12 个地点 ID；保持现有 96×72 地图、12 栋建筑/anchors、54 条路径、49 个交互点和 14 个分区不变。
- 发现分区 landmark 数据覆盖了 11 个服务端地点，缺少 `park`，且查询只能从任意地标 ID 反查。将公园加入中央村绿地的地点地标清单，新增 `mapQueries.districtsForLocation(locationId)`，沿用现有地标索引与声明顺序，未知/非地点 ID 返回空数组。
- 扩展地图验证，要求全部 server 地点至少关联一个分区；不改地形、建筑、路线、互动和服务端行为。
- 验证脚本语法、完整地图契约、12 个地点查询和未知 ID 兜底，并运行全量 `npm test`（156 项通过）；只改 `public/pixel-map.js` 和本文档，不启动常驻服务、不 push、不改 `data/`。

---

## 第 24 轮 loop（2026-12-25）：地标所属分区反查

- 查看近期提交与地图说明，核对 `server.js` 仍使用既有 12 个地点 ID；沿用 96×72 地图、14 个分区、12 栋建筑和既有地形/互动数据。
- 在已有 `districtsAt`、`districtsInBounds`、`district` 之外，增加 `districtsForLandmark(landmarkId)`，让地图面板能从地点建筑或互动地标反查所有所属分区；保留重叠分区的声明顺序，未知/非法 ID 返回空数组。
- 扩展 `PixelMap.validate()` 校验分区 ID 唯一、边界与元数据完整、landmark 引用有效且索引一致、每个分区格子都出现在空间索引中。
- 不更改地图布局与后端；只修改 `public/pixel-map.js` 和本文档。验证脚本语法、完整地图契约、landmark 反查与全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 当前地图基线（2026-12-25）

当前主地图为 **96×72 格**（每格 16px，1536×1152px），是原 64×48 格的 2.25 倍面积。地图保留服务端的 12 个地点 ID、12 栋建筑、门外土路接驳和 12 个 anchors，并覆盖中央村绿地、商业街、镇心广场、公共服务与学堂区、社区农田、河谷、河东果园与住宅区、河东共享菜园、东境林野、南境林间湖及西麓林塘。当前静态目录有 **54 条路径**、3 座主河木桥、6 块菜畦和 **49 个交互点**。第 20 轮补齐地点能力清单，让所有交互点都能从所属地点 profile 查到，并将地点 profile 和探索子区引用纳入地图契约检查。

`PixelMap.validate()` 是地图侧契约自检，当前应返回 `{ok:true, errors:[]}`。`mapQueries.regionsAt(x, y)` / `regionsInBounds(bounds)` / `region(id)` 查询重叠的探索区域；`districtsAt(x, y)` / `districtsInBounds(bounds)` / `district(id)` 查询更大尺度的地图分区；`districtsForLocation(locationId)` 与 `locationsWithinTravelDistance(locationId, maxTiles)` 支持地点反查和路网步行距离检索，空间检索按地图声明顺序稳定返回。`viewportInBounds(bounds)` 除 tiles、paths、landmarks、decorations、interactables 外，也返回裁剪视口中的 `locations` 地点目录、`regions` 探索子区目录、`districts` 分区目录、`crossings` 桥梁目录和 `farmPlots` 农田目录；地点项包含 `bounds`、`anchor`、`entry`（门、接驳格、朝向）和 `label` 副本，区域项复制 `bounds`、季节采集提示与交互点引用，桥梁与农田项也返回嵌套坐标/季节元数据副本，可供视口绘制与交互 UI 使用而不暴露可变地图定义。交互点、资源再生、工具/天气/季节限制、居民决策和存档仍由 `server.js` 负责；地图数据只提供可达目标格、接驳格、推荐路径和沙盒能力提示。

---

## 第 21 轮 loop（2026-12-25）：探索子区空间契约

- 阅读近期提交与地图文档，沿用第 20 轮已完成的地点交互清单，不增加地点、建筑、交互点或后端行为。
- 检查现有七处野外探索子区后，为 `PixelMap.validate()` 增加 region ID 唯一性、边界有效性、交互引用去重和目标坐标落在子区内的检查；让区域引用在空间上也可验证。
- 保持地图内容与路径数量不变，只改 `public/pixel-map.js` 和本文档；运行语法检查、地图契约、区域边界/目标断言及全量 `npm test`，不启动常驻服务、不 push、不改 `data/`。

---

## 第 20 轮 loop（2026-12-25）：地点交互清单完整性

- 阅读近期提交及地图文档，确认第 19 轮已将七处野外子区关联到交互点；核对 `server.js` 地点 ID 顺序仍为 12 个既有 ID。
- 检查 `locationProfiles` 后发现多处地点能力清单只枚举了部分实际挂在该地点的交互点，导致按地点探索时遗漏已有目标。用地图现有交互表自动补齐每个地点 profile，保留原清单顺序并去重，不添加资源或后端行为。
- 扩展 `PixelMap.validate()`，校验地点 profile 不含重复/错属/无效交互点且覆盖其全部地点交互点，并检查 region 的交互引用有效。
- 只修改 `public/pixel-map.js` 和本文档；验证脚本语法、地图契约与全量 `npm test`，不启动常驻服务、不 push、不改 `data/`。

---

## 第 19 轮 loop（2026-12-25）：探索子区关联交互目标

- 阅读近期提交和地图说明，确认现有 96×72 地图已有七处精细野外子区及对应的交互点；先核对 `server.js` 的 12 个地点 ID，保持地图建筑与 anchors 不变。
- 给野餐草坪、北岭眺望台、花蜜园、西麓营地、蕨石幽谷、芦苇湖栈台、苔石泉的 region 加入 `interactables` 引用，指向既有交互 ID，避免仅有区域元数据而无法发现目标。
- 沿用既有路径、资源规则与地点 profile，不改后端状态/决策 API；只修改 `public/pixel-map.js` 和本文档。
- 运行语法检查、地图契约与区域引用完整性断言及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---


- 阅读近期提交和地图说明，确认现有 96×72 地图已有七处精细野外子区及对应的交互点；先核对 `server.js` 的 12 个地点 ID，保持地图建筑与 anchors �变。
- 给野餐草坪、北岭眺望台、花蜜园、西麓营地、蕨石幽谷、芦苇湖栈台、苔石泉的 region 加入 `interactables` 引用，指向既有交互 ID，避免仅有区域元数据而无法发现目标。
- 沿用既有路径、资源规则与地点 profile，不改后端状态/决策 API；只修改 `public/pixel-map.js` 和本文档。
- 运行语法检查、地图契约与区域引用完整性断言及全量 `npm test`；不启动常驻服务、不 push、不改 `data/`。

---

## 第 18 轮 loop（2026-12-25）：野外探索子区显式化

- 先看近期提交、地图文档和服务端地点 ID；沿用已完成的 96×72 地图、12 个居民地点/建筑/anchors、54 条路径与 49 个交互点。
- 检查 `regions` 目录，发现野餐草甸、北岭眺望台、花蜜园、西麓营地、蕨石幽谷、芦苇湖栈台和苔石泉已有地形、路径及交互点，但仅隐含在较大的区域描述内。
- 为上述七处既有探索点增加有名称、边界、地形、季节采集提示和氛围标签的细粒度 region 记录，供地图查询和沙盒 UI 做区域发现；保留原有大区记录与交互 ID，不改地图格、路线、服务端决策或状态 API。
- 检查 `PixelMap.validate()`、子区边界与目标位置、anchors 对照、JS 语法，并运行全量 `npm test`。仅修改 `public/pixel-map.js` 与本文档；不启动常驻服务、不 push、不改 `data/`。

---

## 第 16 轮 loop（2026-12-25）：东境花蜜园

- 阅读第 15 轮草地纹理提交、地图文档及 `server.js` 的地点 ID；沿用已经完成的北风草甸野餐地、西麓营地、蕨石幽谷、苔石泉和芦苇湖栈台，不重复制作既有水塘、矿点或观景台。
- 在东境林野北侧林缘开出花蜜园清场，加入花丛、树木和石质基座装饰，保持周边林野与既有东境道路的纵深。
- 新增 `east-apiary-spur` 和 `east-apiary` 交互点，沿用现有 `gathering` 类型与 `park` 地点归属，提供 `gather`、`observe` 提示；access 位于短支路上且与目标格相邻。
- 将花蜜园加入东境林野地标和公园能力目录，继续保持 12 个服务端地点/建筑与 anchors 一一对应，不改后端行为、渲染器或居民 API。
- 验证地图契约、脚本语法和全量 `npm test`；只改本文件及 `public/pixel-map.js`，不启动常驻服务、不 push、不改 `data/`。

路径由 53 增至 54，交互点由 48 增至 49；12 个地点/建筑、anchors 和 6 块菜畦不变。

---

## 第 15 轮 loop（2026-12-25）：草地纹理与扩容底图

- 阅读近期提交、地图文档及 `server.js` 的地点 ID；沿用已经扩容至 96×72 的地图，不重复制作南境栈台、苔石泉、野餐点、营地或幽谷。
- 将旧有 64×48 最近邻拉伸式草地底图改为确定性程序生成，按北侧草甸、西麓林地、东境林野与南境林间湖分区控制深草和花草比例，并为每格生成稳定细节变化。
- 保留路径、建筑、桥梁、农田、交互点与服务端接口坐标，确保只改变底层自然地表观感，不改变移动和地图契约。
- 验证 JS 语法、地图契约与 `npm test`；只提交 `public/pixel-map.js` 和本文档，不启动常驻服务、不 push、不改 `data/`。

---

## 第 14 轮 loop（2026-12-25）：芦苇湖木栈台

- 先核对上一轮的南境苔石泉、近期 git log 与 `server.js` 地点列表；继续只改地图文件，不重做已完成的泉点、野餐地、营地和北岭眺望台。
- 在南境林间湖北侧清理一处草甸观景地，加入石质栈台、花丛与树木装饰；从 `south-clearing-loop` 的既有节点向北接入 `south-lake-boardwalk`，不把湖面变成可穿越捷径。
- 新增 `south-lake-boardwalk` 交互点，沿用现有 `scenic` 类型和 `river` 地点归属，提供 `observe`、`rest`、`talk` 提示；与 access 格相邻且 access 位于声明路径上。
- 将栈台纳入南境林间湖地标与交互路径目录，保持 12 个服务端地点/建筑与 anchors 一一对应，不改后端行为。
- 验证地图契约、脚本语法和全量 `npm test`；只提交 `public/pixel-map.js` 与本说明，不启动常驻服务、不 push、不提交 `data/`。

路径由 52 增至 53，交互点由 47 增至 48；12 个地点/建筑、anchors 和 6 块菜畦不变。

---

## 第 13 轮 loop（2026-12-25）：南境苔石泉

- 先查看近期提交、地图文档和服务端地点配置，沿用 96×72 地图、12 个地点/建筑与既有路径，不重复北风草甸野餐点或西麓营地。
- 在南境林间湖既有回环末端增加苔石泉景观：小型水面、石质岸边、林木遮蔽和可站立观察的铺地；继续保留树林/湖岸之间的探索空隙。
- 新增 `south-spring-spur` 与 `south-spring` 交互点，支持 `observe`、`rest`、`gather` 提示；归属现有 `river`，不触碰服务端规则或状态 API。
- 将泉点纳入南境林间湖与独立 `hidden-spring` 分区；access 与路径节点保持相邻、可走且在声明路径上。
- 验证地图契约、脚本语法和全量 `npm test`；只改本文件及 `public/pixel-map.js`，不启动常驻服务、不 push、不改 `data/`。

路径由 50 增至 51，交互点由 45 增至 46；12 个地点/建筑、anchors 和 6 块菜畦不变。

---

## 第 12 轮 loop（2026-12-25）：北风草甸野餐地

在北风草甸设置清场、石质坐席与花丛，并增加连接北侧主路的 `north-meadow-picnic-spur`。新增 `north-meadow-picnic` 交互点，沿用 `park` 地点和 `rest` 类型，开放休息、交谈、观察提示；路径和访问格满足地图契约。路径目录由 49 增至 50，交互点由 44 增至 45。

---

## 第 11 轮 loop（2026-12-25）：西麓林间营地

在西麓林塘西南林地设置营地、草地、树木、石质营火地和连接既有南侧步道的闭合小环路。新增 `west-forest-campsite` 交互点，使用现有 `rest` 类型与 `park` 地点归属；路径目录保持 49 条，交互点由 43 增至 44。

---

### 当前地图契约

- 12 个 server 地点 ID：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。
- 地图数据只提供交互建议与空间接驳；物品库存、工具、天气/季节约束、居民自主决策和存档由服务端负责。
- `PixelMap.validate()` 应返回 `{ok:true, errors:[]}`。地图建设改动限于 `public/pixel-map.js` 和本说明，不改 `server.js`、scene renderer 或居民 API。
- 新交互点必须使用现有 `actions` / `access` / `path` 结构；access 与目标相邻且位于声明路径上。
- 地点标签放屋顶上方并带底衬，居民标签只显示名字、目标条仅选中时显示；居民移动与相机动画需时间插值且帧率无关。

地图脚本中的静态图层、路径索引和交互目录是数据驱动的；新增点不代表新增服务端行为，具体动作仍须由现有规则系统判定。

验证边界：本轮全量 Node 测试通过；契约检查需在浏览器全局 `window` 环境下执行（例如 `global.window = {}` 后加载脚本）。

---

## 历史轮次

- **第 10 轮：北岭眺望台** — 在东境北缘高地环路补充可停留的眺望点，提供观察、休息和交谈选择；复用 `park` 地点，不增加地点、建筑或服务端行为。
- **第 9 轮：北缘高地** — 增加北缘高地草甸与东境北缘回环，扩展地图上缘的步行探索空间；不增加地点或交互点。
- **验收约束** — `npm test` 必须全通过；不启动常驻服务、不 push、不提交 `data/`。地点标签放屋顶上方并带底衬，居民标签只显示名字、目标条仅选中时显示；居民移动与相机动画需时间插值且帧率无关。

地图脚本中的静态图层、路径索引和交互目录是数据驱动的；新增点不代表新增服务端行为，具体动作仍须由现有规则系统判定。

验证边界：本轮全量 Node 测试通过；契约检查需在浏览器全局 `window` 环境下执行（例如 `global.window = {}` 后加载脚本）。
