# 2D 像素居民精灵

`public/pixel-sprites.js` 提供纯 Canvas 的居民、活动姿态、活动图标、对话泡泡与可选名字牌，不加载外部素材或第三方库。脚本暴露 `window.PixelSprites`；无 `window` 的测试环境也能通过 `globalThis.PixelSprites` 访问。

## 接口

```js
PixelSprites.drawResident(ctx, resident, px, py, dir, frame, scale);
PixelSprites.drawActivity(ctx, activity, px, py, scale); // 可选的头顶活动图标
PixelSprites.drawBubble(ctx, text, px, py);
PixelSprites.drawName(ctx, name, px, py); // 可选
PixelSprites.residentPalette;
```

- `ctx` 是 Canvas 2D context；角色 `px/py` 是脚底中心坐标，`scale` 是逻辑像素放大倍数（默认 1）。
- `resident` 可传 `mei`、`jun`、`an`、`bo`、`qing`、`lin`、`wei`、`tao`、`yue`、`ke`、`ning`、`mo`，对应中文姓名，或含 `id` / `residentId` / `name` 的对象。对象会按这三个字段依次尝试匹配（字段有多余首尾空格也能识别）；未知值回退为林梅。
- `dir` 为 `down` / `up` / `left` / `right`；`frame=0` 为站立，帧号按 4 帧循环（站立、前跨步、居中起伏过渡、反向跨步）。走路帧交替摆腿和摆臂，四向都绘制约 16×20 逻辑像素的大头小身角色，视角俯视略带正面；每人有独立的肤色、发色/发型、衣色和装饰细节。侧身细节随朝向镜像，背面及侧面仍保留个人发束/发丝亮面。
- 活动姿态只读对象提供的活动状态。动作细节默认沿用 `frame`，可通过对象的 `activityFrame`、`actionFrame` 或 `animationFrame` 独立驱动；提供的值会规整为 0–3 循环帧。这让调用方能在站立作业时循环钓鱼、种植、砍柴等姿态，而不必让步态帧影响劳动动作。没有独立活动帧时与旧行为兼容。
- 对象上的 `activity` / `subActivity` / `currentActivity` / `action` 可映射为活动姿态。例如钓鱼显示鱼竿、照料花草显示园艺动作、制作木器显示工具、阅读显示展开的书、做饭显示锅；喂养/照看动物显示饲料，缝纫/织布显示布料和针线，演奏显示乐器。吃喝、写字、修理、清洁、社交和休息也有对应姿态。中英文短活动名、常见英文描述和服务端中文文本均可归类；未知活动不会擅自推断。部分作业帧有水花、火星或动作反馈，完全由帧号驱动，不计时、不改变状态、不寻路、不替服务端决策。
- `carriedItem` / `heldItem` / `currentItem` / `item` 可提供手持物品（字符串或含 `id`、`name`、`type` 的对象）；已识别物品绘制成独立小型像素道具，包括鱼、农产品、木材、书信、矿石、瓶装物、工具、采集篮、针线和食物及其常见变体。未知物品不绘制，也不改变居民状态。
- 礼物/交换活动会显示递出的礼盒/花束动作；这是传入状态的视觉提示，不会改变好感度或背包。
- 脚下有两层椭圆接触阴影（不支持 `ellipse` 时用矩形兜底）。`drawResident` 使用 `save/restore` 隔离 Canvas 状态；调用方控制角色移动、朝向、待机与动画帧。
- `drawActivity` 接受英文活动 key 和服务端常见中文文本，绘制像素道具/活动徽章；徽章是可选状态提示，人物姿态与物品可视化由 `drawResident` 负责。
- `drawBubble` 会把 ASCII 控制字符折成空格，按 Canvas 实际字体宽度截断到约 96px，超长以 `…` 结尾；字符数也有上限，空文本不绘制。泡泡为圆角浅白底、深色边框和小尾巴，并兼容没有 `roundRect` 的 Canvas。`drawName` 可选，以小型深色标签显示姓名；同样按宽度截断并限制字符数。

## 十二人造型表

| ID / 居民 | 发型 / 发色 | 衣着识别点 |
| --- | --- | --- |
| `mei` 林梅 | 深棕齐肩发、暖棕发丝 | 杏桃上衣、麦黄围裙 |
| `jun` 陈峻 | 黑棕短发 | 雾蓝上衣、棕色马甲线 |
| `an` 苏安 | 深紫中长发 | 灰紫上衣、墨绿书袋 |
| `bo` 周博 | 深棕短发、发顶亮片 | 青绿上衣、米白围巾 |
| `qing` 唐晴 | 棕色侧分发 | 淡黄上衣、浅色领口 |
| `lin` 许琳 | 棕发低束 | 鼠尾草绿上衣、松绿胸针 |
| `wei` 吴薇 | 深色高马尾 | 珊瑚红上衣、橄榄色围裙 |
| `tao` 赵涛 | 深棕短发、渔帽 | 湖蓝上衣、深青帽檐/围巾 |
| `yue` 叶悦 | 桃棕蓬松短发 | 淡紫上衣、桃色画夹袋 |
| `ke` 何可 | 棕色短刺发 | 浅青绿上衣、铜棕工具腰带 |
| `ning` 白宁 | 柔卷棕发、园艺帽 | 淡叶绿上衣、深绿帽饰 |
| `mo` 顾墨 | 深棕微卷发 | 奶咖上衣、深咖围裙 |

> 精灵层只表现调用方传入的居民、方向、帧和活动/物品状态，不改变行为状态或服务端 API，也不写死居民剧本。

## 最小示例

```js
const sprites = window.PixelSprites;
const resident = { id: 'tao', activity: '捕鱼', activityFrame: workFrame, carriedItem: '鱼' };
sprites.drawResident(ctx, resident, 80, 96, 'right', walkFrame, 2);
sprites.drawActivity(ctx, resident.activity, 80, 96, 2); // 可选叠加
sprites.drawBubble(ctx, '今天河边有鱼！', 80, 52);
if (showNames) sprites.drawName(ctx, '赵涛', 80, 96);
```

页面可在 Canvas 样式中设 `image-rendering: pixelated`。精灵绘制不清空画布；清屏、相机变换、DPR、平滑插值和按时间推进帧号由调用方管理。建议移动速度与步态相位按实际行进距离同步，停下时使用站立帧；活动循环可独立持续，不应依赖显示帧率。

## 验收要点

- 12 个居民有专属调色板、发型轮廓和衣着标记；无网络请求、外部图像或新增 npm 依赖。
- 四方向均可绘制，站立帧稳定，走路帧交替摆腿摆臂并含过渡起伏；阴影随角色绘制，Canvas 状态不泄漏。
- 活动对象可用中英文状态驱动姿态；独立活动帧可令作业动作持续循环，手持物品按识别类别显示。
- 泡泡覆盖短文本、超长截断、空文本和控制字符；名字牌可选并能处理控制字符与超长名称。

> 精灵层只表现调用方传入的居民、方向、帧和活动/物品状态，不改变行为状态或服务端 API，也不写死居民剧本。
```
