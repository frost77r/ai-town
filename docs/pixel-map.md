# 2D 像素地图数据

`public/pixel-map.js` 提供 Canvas 主视图使用的 `window.PixelMap` 静态数据，坐标均为格坐标。当前地图为 **64×48 格**，每格 16 像素。此文件不接管居民行为/API；交互点仅描述地图上可供后续沙盒系统使用的位置和动作类型。

## 图层数据

- `tiles` 是 48 行 × 64 列字符网格。图例：`g` 草地、`G` 草甸、`f` 花草、`t` 耕地、`c` 作物、`r` 土路、`w` 河流、`b` 木桥、`F` 栅栏、`T` 树、`l` 路灯、`p` 石铺地、`h` 建筑占地。底层草色有确定性变化，再叠加水系、道路、建筑和装饰。
- `buildings` 包含与 `server.js` 地点 ID 对应的 12 处地标，字段为 `id/name/x/y/w/h/roof/wall/door`。颜色可供 Canvas 绘制屋顶、墙、门；入口外留出通行空间。
- `anchors` 将居民状态地点 ID 映射到路边停留格，ID 与 `server.js` 地点表完全对应：`square`、`cafe`、`library`、`park`、`market`、`bakery`、`clinic`、`school`、`workshop`、`river`、`homes`、`townhall`。
- `paths` 给出南北主街、横向连接、三处跨河路线和资源点支路的路网节点，可供场景层寻路或插值；采石点、两处钓点及河东果园也通过土路支线连入主路/桥网。
- `interactables` 是静态沙盒交互点，每项包含 `id/type/name/x/y/location/actions`。动作是能力标签，不表示实现了物品、经济、季节或服务器端状态变更。

## 地点与入口

| ID | 地点 | 入口锚点（格） | 视觉区分 |
|---|---|---:|---|
| `square` | 广场亭与公告屋 | (12, 16) | 砖红屋顶、暖黄墙；附近有公告栏 |
| `cafe` | 暖炉咖啡馆 | (20, 8) | 紫褐屋顶、浅木墙 |
| `library` | 梧桐图书馆 | (31, 8) | 蓝绿屋顶、米色墙 |
| `park` | 林间公园凉亭 | (7, 15) | 苔绿屋顶、木色墙；邻接社区菜园和花圃 |
| `market` | 露天市场摊棚 | (14, 31) | 红色棚顶、金黄墙；集市柜台可交易 |
| `bakery` | 麦穗面包房 | (31, 22) | 烘焙橙屋顶、奶油墙 |
| `clinic` | 白桦诊所 | (7, 33) | 青绿屋顶、浅色墙 |
| `school` | 橡果小学 | (14, 39) | 金黄屋顶、暖色墙 |
| `workshop` | 木匠工坊 | (31, 32) | 木棕屋顶、木色墙；设有制作/修理点 |
| `river` | 河湾渔具小屋/河边 | (46, 21) | 蓝灰屋顶、河岸木屋；东西两岸各有钓点 |
| `homes` | 山坡住宅 | (46, 35) | 砖红屋顶、住宅围栏与果树 |
| `townhall` | 镇政府 | (20, 40) | 石板蓝屋顶、浅石墙；镇务窗口可交互 |

## 交互点预留

| ID | 类型 | 坐标 | 可用动作标签 |
|---|---|---:|---|
| `town-noticeboard` | 公告栏 | (12, 15) | `read`, `post` |
| `community-garden` | 农田 | (3, 23) | `till`, `plant`, `water`, `harvest` |
| `river-fishing-west` / `river-fishing-east` | 钓点 | (40, 16) / (48, 28) | `fish` |
| `market-counter` | 摊位 | (14, 30) | `trade`, `sell`, `buy` |
| `orchard-tree-a` / `orchard-tree-b` | 树木 | (57, 10) / (59, 15) | `gather`, `chop` |
| `quarry-stone` | 采石点 | (38, 4) | `mine`, `inspect` |
| `workshop-bench` | 制作台 | (31, 30) | `craft`, `repair`, `build` |
| `bakery-counter` | 商店柜台 | (31, 21) | `buy`, `trade` |
| `park-flowerbed` | 花圃 | (9, 16) | `gather`, `plant`, `water` |
| `townhall-board` | 镇务窗口 | (20, 41) | `report`, `request`, `inspect` |

## 坐标与范围

格坐标原点在左上，x 向右、y 向下。建筑 `x/y` 是占地左上角；anchor 是供居民抵达的路边格，不是建筑内部坐标。河道蜿蜒贯穿东部，y≈12、y≈21 和 y≈35 的木桥连通两岸。河岸地点 anchor 位于可行走路面。`interactables` 是地图数据契约，不会自行执行采集、建造或交易，也不应被解释为服务器状态已实现。

当前文件只交付地图与交互点数据；居民动画、日程移动、气泡和 Canvas 场景属于并行脚本职责。无外部图像素材依赖。

## 验证

运行 `npm test` 检查项目测试。地图数据不更改 `server.js`、居民决策或存档结构。
