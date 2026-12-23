# Sculta 地点资产说明

本目录包含阶段 3a 的 12 个地点建筑源脚本。源脚本仅用于离线建模；网站运行时只读取 `public/models/*.glb`，不会加载本目录，也不包含 Sculta 引擎/WASM/运行时代码。

## 工具、来源与授权

- 生成工具：`sculta-3d@0.4.7`，通过本地 `npx -y` 临时调用；Sculta 项目来源为 `wrong-nebula/sculta`，工具许可证为 GPL-3.0。
- 资产内容：本阶段的几何、材质和脚本为本仓库为 AI 小镇制作的原创低多边形地点资产；没有外部贴图或远程资源。
- GPL 工具只参与离线生成，不随本仓库分发，不把工具实现复制到仓库。若分发或改造导出资产，应继续核对 Sculta 项目对导出物的权利和分发要求。

## 重新生成

从仓库根目录执行（需要可用的 Node 22 与网络/本地 npm 缓存来解析指定 npm 包）：

```sh
mkdir -p public/models /tmp/ai-town-model-check
for f in assets-src/*.sculta; do
  slug=${f##*/}
  slug=${slug%.sculta}
  npx -y sculta-3d@0.4.7 eval --scene \
    --out "public/models/$slug.glb" \
    --render "/tmp/ai-town-model-check/$slug.png" "$f" || exit 1
done
```

命令使用 `--scene`，因此会导出脚本中的全部命名部件，而不是最后一个部件。预览放在 `/tmp`，不提交到仓库。

## 检查

逐个检查导出日志必须为 `OK`，部件必须为非空网格并显示 `WT=ok`；预览 PNG 必须存在。确认文件预算：

```sh
find public/models -name '*.glb' -size +199k -print
find public/models -name '*.glb' -size 0 -print
```

上述命令均应无输出。每个 GLB 都是独立静态场景，无外部贴图，约定为 Z 轴向上、地面接近 `Z=0`、入口朝向 `-Y`。原计划中的世界坐标说明使用了通用 Y-up 表述；Sculta 实际导出以其规范的 Z-up 坐标为准，Three.js 集成时应做统一轴向适配。

## 资产清单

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
|

## 版本提交边界

不要在 `data/` 下生成或提交模拟存档；不要把预览 PNG 复制到网站静态目录；不要把 npm 缓存、`node_modules/`、Sculta 二进制或 WASM 纳入提交。

## 审查记录（阶段 3a）

- 计划：已在 `PLAN.md` 定义 12 个造型/配色、尺度、命名和验收标准。
- 开发：12 个 `.sculta` 和 12 个 `.glb` 均已生成。
- 审查：使用 `sculta-3d@0.4.7 eval --scene --render` 逐个导出；全部日志为 `OK`，部件为非空且 `WT=ok`，预览文件全部生成。
- 优化：采用基础几何和纯色材质；最大 GLB 为 `square-fountain.glb`（40,356 bytes），低于 200 KB。
- 验证：导出目录无 0 字节或超过 199 KB 的 GLB；没有修改 `data/`，未启动服务。

后续 Three.js 阶段应以 GLB 实测加载结果为准，补充 MIME、坐标轴适配和资源缓存策略；本文件不替代 Three.js 场景验收。

## 版权声明

本目录中的资产脚本和导出资产由本项目生成。Sculta 工具是独立的 GPL-3.0 项目，仅作为离线工具使用；本仓库不重新分发该工具本身。
