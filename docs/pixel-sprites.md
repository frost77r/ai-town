# 2D 像素居民精灵

`public/pixel-sprites.js` 提供纯 Canvas 的居民、活动姿态、活动反馈像素、活动图标、对话泡泡与可选名字牌，不加载外部素材或第三方库。脚本暴露 `window.PixelSprites`；无 `window` 的测试环境也能通过 `globalThis.PixelSprites` 访问。

## 接口

```js
PixelSprites.drawResident(ctx, resident, px, py, dir, frame, scale);
PixelSprites.drawActivity(ctx, activity, px, py, scale, frame); // 可选的头顶活动图标
PixelSprites.drawBubble(ctx, text, px, py);
PixelSprites.drawName(ctx, name, px, py); // 可选
PixelSprites.residentPalette;
```

- `ctx` 是 Canvas 2D context；角色 `px/py` 是脚底中心坐标，`scale` 是逻辑像素放大倍数（默认 1；非有限数或非正数也安全回退为 1）。泡泡宽度按实测文本限制在约 96px，使用圆角白底小尾巴；名字牌为可选绘制。

- `resident` 可传 `mei`、`jun`、`an`、`bo`、`qing`、`lin`、`wei`、`tao`、`yue`、`ke`、`ning`、`mo`，对应中文姓名，或含 `id` / `residentId` / `name` 的对象。对象会按这三个字段依次尝试匹配（字段有多余首尾空格也能识别）；未知值回退为林梅。
- `dir` 为 `down` / `up` / `left` / `right`；`frame=0` 为站立，帧号按 4 帧周期循环（站立、前跨步、居中起伏过渡、反向跨步）。`drawResident` 保留小数帧相位：调用方可以用行进距离映射到 0–4 的步态相位，腿臂摆动与身体起伏会连续插值；像素细节仍按逻辑像素绘制。整数帧号保持原有站立/行走语义。走路帧交替摆腿和摆臂，跨步时双脚有相反的一像素抬落（正面、背面、侧面一致），过渡帧身体轻起伏；朝前时居中过渡相位会短暂合眼，睡眠与冥想在所有帧都会闭眼。四向绘制约 16×20 逻辑像素的大头小身角色，视角俯视略带正面；每人有独立肤色、发色/发型、衣色和装饰细节。侧身细节随朝向镜像，背面及侧面保留个人发束/发丝亮面。居民对象可选传入 `movementBlend`（兼容 `gaitBlend` / `walkBlend`），范围 0–1，用来平滑淡入/淡出步态；省略时为 1。它只衰减腿臂摆幅、脚抬和身体起伏，不改变位置，也不创建内部时钟。方向字段也容忍 `north/east/south/west`、`n/e/s/w`、常见中英文方向别名，以及 `{ dir: 'east' }` / `{ facing: 'east' }` 这类浅层方向对象，最终统一为四向绘制；未知值安全回退为 `down`。
- 可选情绪/状态 cue 读取居民对象的 `mood`、`emotion`、`feeling` 或 `status`（按首个非空字段处理），也兼容这些字段包在 `state` / `behavior` / `currentState` / `statusState` 下、或值本身为 `{ mood/emotion/feeling/sentiment/condition/status/value/label/text }` 记录的适配器形状；支持常见中英文开心、难过、疲惫、生病/受伤、生气和惊讶描述，在发顶或脸侧画小型像素提示；未识别的值不绘制。它仅为传入状态做视觉表达，不覆盖活动姿势或改变状态。
- `activity` / `subActivity` / `currentActivity` / `action` 可映射到钓鱼、种植、浇水、砍柴、采矿、烹饪、阅读、建造/制作、采集、社交、送礼、吃喝、写字、绘画、锻炼、跳舞、冥想、游泳、修理、清洁、动物照料、缝纫、演奏、探索、休息和诊疗等姿态。为适应不同状态适配器，也接受 `activityState`、`currentAction` 和 `task` 作为后备字段；字段既支持直接字符串，也兼容 `{ key/id/type/activity/action/name/label/text }` 形式的活动记录；这些字段若再包一层同类活动对象（例如 `{ activity: { key: 'fishing' } }`）也会有限深度解包，且兼容活动位于 `state` / `behavior` / `currentState` / `statusState` 的状态节点。中英文短活动名、常见英文描述和服务端中文文本均可归类；`garden` / `gardening`、`farm` / `farming`、`forage` / `foraging`、`woodcutting`、`paint` / `draw` / `sketch`、`exercise` / `training` / `workout` / `jogging`、`dance`、`meditate`、`swim`、`heal` / `diagnose` / `clinic` / `checkup` / `nursing`、`socialize` / `chat`、`animal care`、`nap` / `doze` / `snooze`、`dream` / `dreaming` 等常见变体也会归一化；未知活动不擅自推断。活动姿势会绘制对应小道具；一些姿势再叠加随相位变化的水花、火星、蒸汽/动作点，丰富站定工作的循环反馈。睡眠姿势额外显示随相位轻微变化的 Z 提示，与清醒休息区分。全部依赖传入帧号，不计时、不改变状态、不寻路、不替服务端决策。
- 活动帧优先读取居民对象的 `activityFrame`、`actionFrame` 或 `animationFrame`；若活动是结构化记录，也兼容其中的 `activityFrame` / `actionFrame` / `animationFrame` / `frame` / `phase` / `frameIndex`；同样会从 `state` / `behavior` / `currentState` / `statusState` 状态节点读取这些帧字段。缺失时沿用步态帧，并将活动相位规整到 0–4 连续周期。活动姿态的工具、书本、礼物等道具会跟随小数相位轻微摆动，作业类活动的手臂也会按同一活动相位连续伸收；砍柴/采矿工具使用端点缓入缓出的连续抬落弧线，浇水水滴也沿连续相位移动。钓鱼浮标与水面亮点则按连续相位轻轻漂浮/闪动，增强水边动作反馈。舞蹈、锻炼、游泳和演奏再由同一相位驱动轻微连续重心摆动/起伏；阅读、写字、休息、睡眠和冥想等坐姿/静态动作加入低幅度呼吸式身体起伏，腿部仍保持安稳；动作点仍按 4 拍逻辑帧绘制，因此循环反馈兼顾连续姿态与清晰像素节拍。
- `carriedItem` / `heldItem` / `currentItem` / `item` 可传当前物品（字符串或含 `id`、`name`、`type` 的对象）；兼容最多 4 层的 `item` / `heldItem` / `currentItem` 包装，也会从 `state` / `behavior` / `currentState` / `statusState` 状态节点读取同名字段。识别后绘制小型像素道具，包括鱼、农产品、木材、书信、矿石、瓶装物、工具、采集篮、针线和食物及常见变体。物品跟随步态相位做低幅度连续上下摆动，避免居民移动时道具像贴图一样钉在躯干上。未知物品不绘制，也不改变居民状态。
- 活动道具与手持物品统一落在角色自身的右手侧：朝下/右时显示在画面右侧，朝上/左时显示在画面左侧，避免背向或侧向时物品看起来跑到身体另一边。活动仍完全由调用方状态驱动，不创建行为或时钟。
- 脚下绘制两层椭圆接触阴影（不支持 `ellipse` 时使用矩形兜底）。阴影宽度和深度会随连续步态相位做极小幅度呼吸变化：跨步时稍展、收脚时回缩，保持脚底接地且避免静态贴图感。阴影以 `px/py` 脚底中心为锚点，始终贴在鞋底下方，不会因为角色平滑移动而与脚分离。`drawResident` 用 `save/restore` 隔离 Canvas 状态；调用方控制角色移动、朝向、待机与动画帧。`px/py` 支持非整数插值坐标，精灵内部只在逻辑像素图形上保持整数，不会把平滑移动锚点提前取整而造成卡顿。
- `drawActivity` 接受英文 key 和服务端常见中文文本，绘制可选像素道具/活动徽章；第四个参数 `scale` 后可选第五参数 `frame` 传入连续 0–4 活动相位，徽章会轻微平滑浮动并与姿势同步。人物姿态及物品呈现由 `drawResident` 负责。
- `drawBubble` 会把 ASCII 控制字符折成空格，按 Canvas 实测宽度限制约 96px 并截断为 `…`，同时限制最多处理字符数；空文本不绘制。泡泡为圆角浅白底、深色描边和小尾巴，并兼容没有 `roundRect` 的 Canvas。`drawName` 是可选的小型深色标签，同样清理控制字符、按宽度截断并限制字符数。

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
sprites.drawActivity(ctx, resident.activity, 80, 96, 2, workFrame); // 可选叠加
sprites.drawBubble(ctx, '今天河边有鱼！', 80, 52);
if (showNames) sprites.drawName(ctx, '赵涛', 80, 96);
```

页面可在 Canvas 样式中设置 `image-rendering: pixelated`。精灵绘制不清空画布；清屏、相机变换、DPR、平滑插值和按时间推进帧号由调用方管理。建议步态相位按实际行进距离同步，停下使用站立帧；作业动作可独立循环，驱动不应依赖显示帧率。

### 第 16 轮：钓鱼反馈连续化

钓鱼浮标、短水线和水面亮点现在共享活动连续相位，避免仅浮标连续而线末端仍按离散帧跳动。其余像素特效仍保留逻辑帧节拍，维持清晰的像素反馈。

`frame` 可传小数相位（例如 `1.35`、`2.8`），精灵层会按 4 拍周期连续插值手脚摆幅与身体起伏，避免调用方将距离同步的步态取整后出现帧边界跳动。建议使用累计移动距离映射相位，而非每次渲染推进固定帧：

```js
const gaitPhase = (distanceTravelled / pixelsPerStep) % 4;
sprites.drawResident(ctx, resident, x, y, direction, gaitPhase, scale);
```

站立请传 `0`；暂停/到达时应平滑将相位收束至站立相位。活动动画仍读取 `activityFrame` 等独立字段，并按四拍帧序号循环。

### 第 17 轮：活动反馈连续化

作业动作反馈现在也沿用调用方提供的连续活动相位：浇水水滴、砍柴/采矿火星、烹饪蒸汽、阅读亮点、缝纫针线等位置与透明度会平滑缓入缓出，而不是在整数帧边界突然换位。反馈仍使用逻辑像素矩形，不引入计时器、网络请求或状态修改；`drawResident` 的活动姿态、道具和 `drawActivity` 徽章继续共享同一活动帧来源。

### 第 18 轮：补齐安静与互动动作反馈

睡眠、社交/送礼、建造/制作/修理和诊疗现在也有独立的连续相位反馈：睡眠提示平滑升起淡出，互动出现轻微暖色闪点，作业工具伴随短促木屑/金属亮点，诊疗增加柔和脉冲。反馈沿用现有 `activityFrame` / `actionFrame` 连续相位，不设内部计时器、不影响居民状态；没有改变 Canvas 接口或服务端行为。

### 第 19 轮：活动姿态半拍连续化

锻炼、跳舞、冥想、游泳和烹饪的手臂、腿部、重心与小道具现在使用活动相位的连续半波包络，不再依赖 `phase === 1/3` 的离散位置判断。调用方以小数 `activityFrame` 驱动时，动作在四拍循环和跨拍边界都会缓入缓出；仍保持逻辑像素矩形、不创建内部时钟，也不改变居民行为状态。

### 第 21 轮：活动道具连续摆动

建造/制作、阅读和饮水姿态中的工具/书本/杯子高度现在跟随完整小数活动相位，而非整数拍号；工具在一轮动作中平滑往复，到周期边界也连续衔接。离散拍号仍仅用于少量闪光/节拍像素，保留清楚的像素节奏。调用方继续通过 `activityFrame` / `actionFrame` 提供相位，精灵不创建计时器，也不改变活动逻辑。

### 第 22 轮：手持动作跨周期连续化

建造/制作、采集、社交、送礼、吃喝、绘画、修理、清洁、诊疗、动物照料、缝纫与演奏等活动道具现在使用完整小数活动相位的缓入缓出高度；不再在 `3 -> 0` 周期边界把手、礼物或工具突然跳回多个逻辑像素。活动仍由调用方提供 `activityFrame` / `actionFrame` 驱动，离散拍号只保留少量节拍闪光与睡眠提示，精灵不创建计时器、不改变状态。

## 验收要点

- 12 个居民有专属调色板、发型轮廓和衣着标记；不发起网络请求、不依赖外部图片或新增 npm 包。
- 四方向均可绘制，站立帧稳定，走路帧交替摆腿摆臂并有过渡起伏；阴影随角色绘制，Canvas 状态不泄漏。
- 连续小数步态相位不会因调用方取整而在帧边界跳变；移动锚点仍由调用方提供的平滑坐标控制。
- 中英文活动状态可驱动相应姿态及道具；独立活动帧可循环作业反馈，手持物品按识别类别显示。
- 泡泡支持短文本、超长截断、空文本和控制字符；名字牌可选，支持控制字符清理和超长截断。

> 精灵层只表现调用方传入的居民状态，不实现寻路、日程、经济或服务端行为规则。
```