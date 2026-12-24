# 2D 像素居民精灵

`public/pixel-sprites.js` 提供无外部素材的 Canvas 小人、对话泡泡与可选名字牌，作为 2D 像素场景的居民绘制层。脚本加载后暴露 `window.PixelSprites`，不依赖地图、服务端或第三方库；在无 `window` 的测试环境中也可通过 `globalThis.PixelSprites` 访问。

## 接口

```js
PixelSprites.drawResident(ctx, resident, px, py, dir, frame, scale);
PixelSprites.drawBubble(ctx, text, px, py);
PixelSprites.drawName(ctx, name, px, py); // 可选
PixelSprites.residentPalette;
```

- `ctx` 是 Canvas 2D context；`px/py` 是角色脚底中心的绘制坐标，`scale` 是逻辑像素的整数放大倍数（默认 1）。
- `resident` 可传居民 ID（`mei`、`jun`、`an`、`bo`、`qing`、`lin`、`wei`、`tao`、`yue`、`ke`、`ning`、`mo`）、对应中文姓名，或包含 `id` / `residentId` / `name` 的对象。未知值回退到林梅配色。
- `dir` 支持 `down`、`up`、`left`、`right`；无效方向回退为 `down`。`frame` 是走路帧序号，奇偶帧交替摆腿/手臂与鞋；传 `0` 使用站立姿势。角色约 16×20 逻辑像素，采用俯视略带正面的大头小身比例，包含发型、脸、衣裤、鞋、轮廓和居民专属配色细节。
- 角色脚下绘制两层半透明椭圆阴影（Canvas 不支持 `ellipse` 时使用像素矩形兜底）。函数使用 `save/restore` 隔离绘图状态，适合由场景层逐帧调用；方向与帧应由场景层的移动/待机状态决定。
- `drawBubble` 清理换行与空白，最多显示 14 个 Unicode 字符，超长内容以 `…` 截断；空文本不绘制。泡泡是圆角浅白底、深色边框和小尾巴。
- `drawName` 可由场景按需调用，以小型深色底标签显示姓名，不强制显示。

## 十二人造型表

| ID / 居民 | 头发 / 头饰 | 主要衣色 | 辨识细节 |
| --- | --- | --- | --- |
| `mei` 林梅 | 深棕齐肩发 | 杏桃 | 麦黄围裙点 |
| `jun` 陈峻 | 黑棕短发 | 雾蓝 | 木棕围裙点 |
| `an` 苏安 | 深紫中长发 | 灰紫 | 墨绿书袋点 |
| `bo` 周博 | 深棕短发 | 青绿 | 米白识别点 |
| `qing` 唐晴 | 棕色侧分发 | 淡黄 | 藍灰随身点 |
| `lin` 许琳 | 棕发低束 | 鼠尾草绿 | 松绿胸针/束发点 |
| `wei` 吴薇 | 深色高马尾 | 珊瑚红 | 橄榄围裙点 |
| `tao` 赵涛 | 深棕短发 | 湖蓝 | 深青渔帽 |
| `yue` 叶悦 | 蓬松短发 | 淡紫 | 桃色画夹点 |
| `ke` 何可 | 棕色短刺发 | 浅青绿 | 铜棕工具袋点 |
| `ning` 白宁 | 柔卷棕发 | 淡叶绿 | 深绿园艺帽点 |
| `mo` 顾墨 | 深棕微卷发 | 奶咖 | 深咖围裙点 |

> 精灵接口只绘制给定居民、方向与帧，不改变行为状态或服务端 API。钓鱼、种地、砍柴、做饭、阅读等活动姿势/物品由场景层依据现有居民状态决定叠加；本模块不写死活动剧本。

## 最小示例

```js
const sprites = window.PixelSprites;
sprites.drawResident(ctx, { id: 'mei' }, 80, 96, 'down', walkFrame, 2);
sprites.drawBubble(ctx, '刚出炉的，趁热尝尝！', 80, 52);
if (showNames) sprites.drawName(ctx, '林梅', 80, 96);
```

加载脚本前，页面可设置 `canvas` 的 `image-rendering: pixelated`；绘制逻辑不清空画布，清屏、相机变换、DPR 和缩放策略由调用方管理。

## 验收要点

- 12 个固定 ID 均有独立调色板；无素材请求、网络依赖或新增 npm 依赖。
- 四方向均可绘制；连续交替帧可见腿/鞋摆动和手臂摆动，静止帧稳定；调用不污染外层 Canvas 状态。
- 对话泡泡支持短文本、长文本截断、空文本和换行输入；名字牌为可选。
- 场景负责调用绘制层，精灵代码不推断作息、不寻路，也不写服务端状态。
