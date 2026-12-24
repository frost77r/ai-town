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

- **地图定位约定（Three.js）**：`public/three-scene.js` 的 `locationLayout` 复用 `server.js` 的 12 个地点 ID；建筑、道路端点和居民状态位置必须统一经过 `scenePoint(id)` 映射。居民 `location`/`workplace`/`home` 是地点 ID，不得直接当作世界坐标。场景河道沿 Z 轴，按像素地图河岸的折点布置西岸，东岸延伸至城镇外缘；桥面横跨 X 轴，在 `river` 地点的 Z 坐标处覆盖两岸，桥头板应接上河边地点的道路。河边 `river` 地点是西岸活动点：与其相连的三维道路端点也必须采用西岸锚点，避免路线网格穿过水面；桥是唯一跨河道路。普通道路板从端点向内缩进 1.35 个场景单位，避免穿过建筑中心，同时为入口前庭保留过渡空间；调整建筑缩放或道路宽度时应复核所有地点的边缘连接。河岸石、护栏与码头入口应留出可通行连接，避免树篱、路灯或其他道具遮挡地点模型与道路。三维道路边集合需与 `public/app.js` 的像素地图 `edges` 同步，否则居民的地图路线会出现无道路可走的捷径；绿化与道具只表达环境，不新增状态地点或改变模拟逻辑。河边码头地点锚点必须落在西岸陆地，不能按相邻地点平均方向把居民推入水面；码头模型自身可跨岸延伸。
- 居民 GLB 以 `resident-<id>.glb` 命名，ID 对应 `server.js` 的 12 位居民。每个模型至少包含独立命名的 `body`、`head`、`hair`、`left_arm`、`right_arm`、`left_leg`、`right_leg`，可分别驱动；脚和职业小道具也独立命名。人物身高约 3.3 个建模单位，地面位于 Z=0 附近。
- `town-props.glb` 是可复用道具组，包含树、路灯、长椅和桥的命名分件；地图放置时按节点名称复用/拆分。
- 居民模型静态无骨骼动画，Three.js 阶段用独立分件变换实现动作；衣色和职业小道具用于辨识。
- 阶段 3b 实际逐个导出并生成 `/tmp/ai-town-3b-previews/*.png` 预览；日志、节点名、GLB 容器头、体积和预览均实际检查。预览仅保留在 `/tmp`，不提交。

## 地点资产清单

| slug | 地点 | 识别部件 |
|---|---|---|
| `bakery` | 面包房 | 砖红锥屋顶、烟囱、金色招牌 |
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

阶段 3a 原地点资产检查记录保留在 `PLAN.md`；阶段 3b 居民与道具验证记录在该文件追加。

后续 Three.js 阶段应以 GLB 实测加载结果为准，补充 MIME、坐标轴适配和资源缓存策略。
```