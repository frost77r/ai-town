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
- `dir` 为 `down` / `up` / `left` / `right`；`frame=0` 为站立，帧号按 4 帧循环（站立、前跨步、居中起伏过渡、反向跨步）。两侧走路帧的腿与手臂交替，过渡帧回到居中步态并轻微起伏。调用方可按移动速度推进帧号，停止时重置为 0。四向均绘制约 16×20 逻辑像素的大头小身角色，视角俯视略带正面；正面和背面都包含完整衣身，侧面保持独立轮廓。每人拥有独立的肤色、发色/发型、衣色和装饰细节；左右侧身时头发与服饰标记随朝向镜像，保持人物轮廓与识别点的一致性。背面及侧面发型也有分发、发束、卷曲或发丝亮面等独立轮廓细节，避免转向后十二人头部趋同。
- 若 `resident` 是对象，`activity` / `subActivity` / `currentActivity` / `action` 会只读地映射为活动姿态：例如钓鱼显示鱼竿，照料花草显示园艺动作，制作木器显示工具，安静阅读显示展开的书，烤面包/做饭显示锅；吃东西、喝水、写字、修理、清洁、社交和休息也有对应姿态。姿态叠加在人物上，不改变状态、不寻路、不替服务端决策。
- 对象上的 `carriedItem` / `heldItem` / `currentItem` / `item` 可选择提供当前手持物品（字符串或含 `id`、`name`、`type` 的对象）；已识别的鱼、农产品、木材、书信、矿石和瓶装物会画成小型像素道具。空值或未知物品不绘制，也不改变居民状态。
- 脚下有两层椭圆接触阴影（不支持 `ellipse` 时用像素矩形兜底）。`drawResident` 使用 `save/restore` 隔离 Canvas 状态；调用方控制角色移动、朝向、待机与动画帧。
- `drawActivity` 接收英文活动 key，也接受服务端常见的中文活动文本；绘制简洁像素道具/活动徽章。钓鱼、种植/浇水、砍柴、采矿、烹饪、阅读、建造/制作、采集、社交、进食、饮水、写作、修理、清洁、探索和休息等均有专用图形。徽章是状态提示，人物姿态和物品可视化由 `drawResident` 的活动姿态负责。
- `drawBubble` 会把所有 ASCII 控制字符折成空格，按 Canvas 实际字体宽度截断到约 96px，超长以 `…` 结尾；空文本不绘制。泡泡为圆角浅白底、深色边框和小尾巴；尾巴与气泡底边连接处会遮掉重叠描边，避免出现尖角/菱形接缝。优先使用 `roundRect`，旧版 Canvas 不支持时用二次曲线绘制圆角兜底，因此中英文混排也不会因字符宽度不同而挤出气泡。
- `drawName` 可选，以小型深色标签显示姓名；会清理 ASCII 控制字符并按 Canvas 字体宽度截断超长名称，避免姓名牌无限变宽。

## 十二人造型表

| ID / 居民 | 发型 / 发色 | 衣着识别点 |
| --- | --- | --- |
| `mei` 林梅 | 深棕齐肩发、暖棕发丝 | 杏桃上衣、麦黄围裙 |
| `jun` 陈峻 | 黑棕短发 | 雾蓝上衣、棕色马甲线 |
| `an` 苏安 | 深紫中长发 | 灰紫上衣、墨绿书袋 |
| `bo` 周博 | 深棕短发 | 青绿上衣、米白围巾 |
| `qing` 唐晴 | 棕色侧分发 | 淡黄上衣、浅色领口 |
| `lin` 许琳 | 棕发低束 | 鼠尾草绿上衣、松绿胸针 |
| `wei` 吴薇 | 深色高马尾 | 珊瑚红上衣、橄榄色围裙 |
| `tao` 赵涛 | 深棕短发、渔帽 | 湖蓝上衣、深青帽檐/围巾 |
| `yue` 叶悦 | 桃棕蓬松短发 | 淡紫上衣、桃色画夹袋 |
| `ke` 何可 | 棕色短刺发 | 浅青绿上衣、铜棕工具腰带 |
| `ning` 白宁 | 柔卷棕发、园艺帽 | 淡叶绿上衣、深绿帽饰 |
| `mo` 顾墨 | 深棕微卷发 | 奶咖上衣、深咖围裙 |

> 精灵层只表现调用方传入的居民、方向、帧和活动 key，不改变行为状态或服务端 API，也不写死居民剧本。

## 最小示例

```js
const sprites = window.PixelSprites;
const resident = { id: 'tao', activity: '捕鱼', carriedItem: '鱼' };
sprites.drawResident(ctx, resident, 80, 96, 'right', walkFrame, 2);
sprites.drawActivity(ctx, resident.activity, 80, 96, 2); // 可选叠加
sprites.drawBubble(ctx, '今天河边有鱼！', 80, 52);
if (showNames) sprites.drawName(ctx, '赵涛', 80, 96);
```

页面可在 Canvas 样式中设 `image-rendering: pixelated`。精灵绘制不清空画布；清屏、相机变换、DPR 和缩放由调用方管理。

## 验收要点

- 12 个居民有专属调色板、发型轮廓和衣着标记；无网络请求、外部图像或新增 npm 依赖。
- 四方向都可绘制，站立帧稳定、走路帧包含交替摆腿摆臂与过渡起伏，阴影随角色绘制，绘制状态不泄漏。
- 活动对象可用中文状态驱动钓鱼、园艺、工具、做饭、阅读、社交、进食、饮水、写作、修理等姿态；活动徽章只在已知活动 key 下绘制；支持已识别物品的独立手持道具表现。
- 泡泡覆盖短文本、超长截断、空文本和控制字符；名字牌可选并能处理控制字符与超长名称。
- 场景层负责根据真实居民状态选择活动/帧，精灵模块不寻路、不推断作息、不写服务端状态。
