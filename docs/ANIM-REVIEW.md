# Canvas 像素动画阶段 3 审查

日期：2026-12-23
审查范围：`public/app.js`、`public/style.css`、`public/index.html`，并核对 API 与测试行为。

## 结论

动画版通过本轮审查。修正了画布动画循环的暂停/减少动态效果处理、复用现有画布并同步居民按钮位置；另修复移动端居民头像按钮偏离画布人物的问题。未修改服务端/API、依赖清单或 `data/`。

## 检查项

- **动画与帧循环：** 使用单一 `requestAnimationFrame` 循环；暂停、页面隐藏或启用减少动态效果时停止继续排帧，恢复后按需继续。居民移动插值沿地点图路线运行，移动结束后到达目标地点。
- **性能与轮询：** 画布尺寸只在初始化、ResizeObserver/窗口尺寸变化时更新；状态接口仍按 2.5 秒轮询，未发现轮询新增或额外并发动画循环。场景绘制保持固定画布分辨率。
- **触摸与定位：** 交互由原生按钮承担，地图居民位置与画布人物共用规范坐标；修正窄屏 CSS 覆盖位移造成的错位。
- **XSS：** 用户/模拟数据插入 HTML 文本前转义；气泡内容使用 `textContent`，居民 ID 经 `CSS.escape` 后用于选择器。
- **外部资源与图标：** 页面仅引用本地 CSS/JS；地图、头像和界面图标为 Canvas、内嵌 SVG 或 CSS 绘制，无外部图片、字体、CDN 或 emoji 图标。
- **HTTP API 兼容：** `/api/state`、`/api/pause`、`/api/resume`、`/api/speed`、`/api/tick` 的请求路径、方法及状态字段未改变；前端继续使用既有字段。
- **数据与依赖约束：** 没有引入 npm 依赖，没有触碰或提交 `data/`，未写入密钥/token/服务器地址。

## 验证

- `PATH=/opt/node22/bin:$PATH npm test`：11 项通过，0 失败。
- `PATH=/opt/node22/bin:$PATH node --check public/app.js`：通过。
- `git diff --check`：通过。
- 自动化测试涵盖静态资源可达、emoji 检查、状态 API 结构、控制/模拟相关行为；本轮未执行真实浏览器截图或设备级触摸测试。

## 本轮变更

- `public/app.js`：动画帧循环在暂停/减少动态效果/隐藏页面时不持续排帧；加载时优先复用已有 Canvas；用实际绘制坐标同步可点击居民按钮。
- `public/style.css`：修复移动断点把居民按钮垂直偏移、导致与画布人物位置不一致的问题。

不包含服务端或 HTTP API 变更。

## 第 5 轮 Three.js 渲染优化（2026-12-24）

- 依据 `hardwareConcurrency` / `deviceMemory` 为低功耗设备降低像素比、关闭抗锯齿、缩小阴影贴图并减少天气粒子；桌面保持 1.5× 像素比和高质量阴影。
- 3D 点击射线只检测建筑和居民根节点，不再遍历地面、道路、树木、河流及天气粒子，减少无效相交测试，同时保留模型内部网格的可选目标冒泡。
- 资源和交互语义不变：GLB 失败仍使用兼容模型，HTML 位置/居民按钮仍是最终详情入口。

**验证：**`node --check public/three-scene.js`、`git diff --check`、`npm test`（16 项通过）。

## 第 6 轮 Three.js 覆盖层更新优化（2026-12-24）

- 投影居民/地点标签时，仅在可见状态或投影坐标实际改变后才写 DOM 属性，避免每个动画帧重复写入相同的 `hidden` 与 CSS 自定义属性。
- 保持相机投影、标签位置、可见边界和 HTML 原生按钮交互不变；没有引入新循环或改变模拟状态更新。

**验证：**`node --check public/three-scene.js`、`git diff --check`、`npm test`（16 项通过）。

## 第 7 轮 Three.js 响应式画布尺寸同步（2026-12-24）

- 除窗口 `resize` 外，观察地图容器尺寸变化，覆盖侧栏/布局变化等不会触发窗口事件的场景；尺寸未变化时跳过投影矩阵、画布缓冲区和静态帧更新。
- 忽略零尺寸布局，避免隐藏/尚未布局的地图将相机宽高比设为无效值；恢复可见且获得有效尺寸后再同步。
- 使用 1.48 地图基准宽高比计算垂直视野，并将超宽/窄屏变化限制在 38°–62°，保留初始桌面视野且减少窄屏裁切。

**验证：**`node --check public/three-scene.js`、`git diff --check`、`npm test`（16 项通过）。

## 第 8 轮 Three.js 角色回退模型与地图标注（2026-12-24）

- 完善 GLB 加载失败时的居民兼容模型：加入按居民 ID 区分的发色，并为头发、双臂、双腿提供具名分件；现有行走/工作动画可作用于兼容模型，视觉层次也不再只有躯干和头部。
- 为场景中的罗盘与地图说明补充独立的高对比度浮层样式，避开地图实体的命中层，并在窄屏缩小间距与字号；尊重减少动态效果偏好。
- 仅改渲染回退外观及地图辅助 UI，不改变模拟、API 或实体数据。

**验证：**`node --check public/three-scene.js`、`node --check public/app.js`、`git diff --check`、`npm test`（16 项通过）。未启动服务；本轮未做真实浏览器/设备截图验证。

## 第 9 轮 Three.js 居民回退动画枢轴（2026-12-24）

- 修正兼容居民四肢的旋转枢轴：此前腿部/手臂网格直接作为角色根节点子项，绕自身中心转动，摆动表现为肢体扭转而非从髋部/肩部自然摆动。
- 将具名 `left_leg`、`right_leg`、`left_arm`、`right_arm` 改为轻量分组枢轴，网格作为偏移子项；继续沿用既有动画状态和旋转更新，不改状态/API 或 GLB 模型处理。
- 未增加网格数量之外的渲染调用（分组不提交 draw call），无新依赖；仅影响 GLB 失败时的程序化居民回退模型。

**验证：**`PATH=/opt/node22/bin:$PATH npm test`（16 项通过）、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 10 轮 Three.js 兼容建筑光影（2026-12-24）

- 为 GLB 加载失败时的程序化建筑补齐投射/接收阴影属性，使兼容建筑与道路、树木的日夜方向光影保持一致；不增加几何体或绘制调用。
- 仅修改兼容建筑视觉呈现；不改变 API、模拟状态、相机交互或地点点击目标。

## 第 12 轮 Three.js 昼夜建筑窗光（2026-12-24）

- 让程序化兼容建筑的窗户使用共享材质，并按现有日/晨/昏/夜阶段调节自发光：夜间有温暖室内灯光，黄昏渐亮，白天保持低亮度。
- 全部回退建筑复用同一材质，避免为 12 个地点重复创建材质；没有增加网格、绘制调用或新的动画循环。GLB 资产、API、模拟和地点交互不变。


## 第 13 轮 Three.js 居民接地阴影（2026-12-24）

- 为 3D 居民增加单个共享圆形几何的 `InstancedMesh` 接地阴影，阴影随居民的平滑移动同步，避免人物悬浮并增强昼夜光照下的空间层次。
- 阴影使用固定 12 实例、单一透明材质，不参与射线命中，不增加每位居民的独立材质或几何体；缺失模型时实例保持隐藏。
- 仅修改 Three.js 视觉与渲染表现，不改变模拟状态、API、地点/居民点击语义或 Canvas 兼容地图。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（16 项通过）、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 14 轮 Three.js 光影与居民阴影更新优化（2026-12-24）

- 将居民接地阴影从“按状态数组下标重写全部 12 个实例”改为按居民 ID 分配固定实例槽位；只有居民坐标或动作对应的阴影尺度变化时才更新实例矩阵，避免每个动画帧重复提交未变化的 GPU 实例数据。
- 阴影椭圆随状态轻微调整：行走时略放大、休息/工作保持紧凑，仍复用单一几何和材质，不增加 draw call；居民模型异步加载顺序不再影响阴影与居民的对应关系。
- 将兼容建筑窗光与方向光强度细化到模拟时间的分钟区间，在清晨/黄昏阶段平滑过渡，避免阶段边界突然跳变；仍只在游戏时间变化时更新光照参数。
- 未改变模拟决策、API 字段、地点/居民交互、Canvas 兼容地图或 Three.js 资源加载路径。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（16 项通过）、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 16 轮 Canvas 工作待机微动作（2026-12-24）

- 为 Canvas 居民工作时的工具/手部识别像素加入低频、确定性抬手循环，居民 ID 决定相位；仅在工作混合权重稳定且未行走、未睡眠时显示，避免动作与步态/到达收脚冲突。
- 动作复用既有 `animationTime` 与单一 rAF 绘制，不增加计时器、粒子、DOM 写入或 API 状态；减少动态效果和暂停行为沿用现有静态帧策略。

**验证：**`npm test`（78 项通过）、`node --check public/app.js`、`git diff --check`。未启动服务，未做真实浏览器截图验证。



- 将居民追踪目标的指数插值改为按帧时间限制的匀速步进，避免角色接近目的地时持续减速；到达阈值内自然停止，不产生位置过冲。
- 朝向使用最短角度差并按时间平滑转向，路径弯折处避免瞬间旋转；步态相位累计实际行走距离，腿部摆动与地面位移同步，抵达时收脚。
- 仅改 Three.js 居民表现，不改 API、模拟位置、相机或天气/场景循环。


## 第 18 轮 Three.js 居民到达与活动待机（2026-12-25）

- 修正暂停与减少动效下的居民同步：暂停时保持当前位置，减少动效开启时直接对齐地点，不再产生隐藏的位移补播；正常播放仍按时间步长恒速行走。
- 为兼容模型与 GLB 居民加入确定性的独立待机相位、轻微身体呼吸和行走起伏；`talk` 轻点头、`rest` 放松低头，走路与抵达之间继续用步态混合平滑收脚。
- 仅改 `public/three-scene.js` 居民显示层，不改变 API、模拟状态、地点目标、相机和天气循环。

## 第 19 轮 Three.js 水面微波动画（2026-12-25）

- 在河道中加入固定数量的共享环形微波实例，按不同确定性相位错开扩散，形成连续而不齐刷刷的水面闪烁；动画仅更新实例矩阵，不新增逐粒子对象或渲染循环。
- 微波使用静态的河水色阶并尊重暂停和减少动态效果设置：暂停时保留最后画面，减少动态效果时保持静态初始布局；河道模型、居民动画、天气粒子、API 与交互语义不变。
- 仅修改 `public/three-scene.js` 的 Three.js 视觉层。

**验证：**`node --check public/three-scene.js`、`git diff --check`、`npm test`（78 项通过）；未启动服务，未做真实浏览器截图验证。

## 第 20 轮 Three.js 视觉时钟连续性（2026-12-25）

- 将居民待机呼吸/点头与河面微波统一到由实际渲染步长推进的视觉时钟；每帧步长上限 50ms，避免标签/对象静止或页面暂停期间的墙钟时间累积导致恢复后动画跳帧。
- 暂停与减少动态效果时冻结视觉时钟，保持现有暂停画面和低动态偏好语义；恢复后从上次相位连续推进。
- 仅调整 `public/three-scene.js` 的视觉动画计时，不改模拟状态、API、交互或循环调度。

## 第 21 轮 Three.js 工作待机动作细化（2026-12-25）

- 为 `work` 活动加入轻幅、双臂反向的周期动作，和既有走路摆臂/待机呼吸叠加；动作相位取自统一 `visualTime` 与居民独立相位，长期播放仍连续且居民之间不齐步。
- 工作动作幅度克制，不影响恒速位移、距离步态相位、转向和到达收脚；暂停/减少动态效果时回归静止姿态。
- 仅改 `public/three-scene.js` 角色表现，不改变状态/API、模拟活动判定、相机或天气效果。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 22 轮 Three.js 天气粒子时钟统一（2026-12-25）

- 将雨雪粒子的下落、雪花漂移和横向摆动从独立墙钟改为复用 `visualTime`，与居民、河面微波使用同一帧步进时钟。
- 页面隐藏、暂停或恢复减少动态效果时，天气不会因后台墙钟累积而突然跳跃；正常播放的速度与原有雨雪节奏保持一致。
- 仅调整 `public/three-scene.js` 的天气视觉计时，不改变天气状态、粒子数量、渲染循环或 API。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 23 轮 Three.js 相机阻尼帧率一致性（2026-12-25）

- 将 OrbitControls 的阻尼系数按实际渲染步长换算，保持 60Hz 下原有的 0.05 手感，同时避免高刷新率拖拽过快收敛、低帧率拖拽明显发黏。
- 相机控制继续复用现有单一渲染循环；阻尼换算步长与视觉时钟、居民移动一致封顶 50ms，不改变缩放边界、拖拽交互、相机重置或投影标签。
- 仅调整 `public/three-scene.js` 的相机视觉更新，不改变模拟状态、API、居民动画和天气/水面效果。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 24 轮 Three.js 高刷新率相机阻尼下限（2026-12-25）

- 为相机阻尼换算使用的渲染步长加入 1/240 秒下限，避免极高刷新率或浏览器报告近零帧间隔时阻尼系数趋近零，造成拖拽惯性无法有效衰减、暂停态渲染循环长时间不收敛。
- 仍保留 50ms 上限与 60Hz 下原有阻尼手感；不改变自动旋转参数、缩放/拖拽边界或其它动画时钟。
- 仅修改 `public/three-scene.js` 相机视觉更新。

**验证：**`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 25 轮 Three.js 水面微波亮度连续性（2026-12-25）

- 水面错相微波在扩散周期中同步更新实例颜色：波纹从低亮度平滑过渡到高光再回落，避免所有环形微波长期保持同一色阶而显得平铺。
- 亮度相位继续复用 `visualTime`，与既有尺寸扩散保持一致；暂停、减少动态效果、河道模型、居民/天气动画和交互语义不变。
- 仅修改 `public/three-scene.js` 水面视觉层，不增加对象或渲染循环。

**验证：**`node --check public/three-scene.js`、`node --check public/app.js`、`npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 26 轮 Three.js 活动姿态过渡（2026-12-25）

- 为居民 `work`、`talk`、`rest` 姿态增加独立的时间平滑权重；活动状态切换时，手臂基准姿态、工作循环、点头和低头动作渐入/渐出，避免轮询更新造成动作瞬切。
- 工作动作仍复用统一 `visualTime` 与居民独立相位，行走摆腿、恒速位移、转向和到达收脚不受影响；暂停与减少动态效果继续保持静止姿态和直接同步语义。
- 仅改 `public/three-scene.js` 居民显示层，不改变模拟状态、API、地点目标、相机、天气或水面动画。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 27 轮 Three.js 居民到达后转向收敛（2026-12-25）

- 居民移动途中持续记录当前路线朝向，并在抵达后继续以帧率无关阻尼收敛到该朝向；避免角色在路径末端因停止移动而中断转身，尤其改善目的地靠近时的急转观感。
- 转向仍采用最短角度差，平移速度、距离步态相位、到达收脚与活动动作过渡不变；暂停/减少动态效果仍直接同步。
- 仅修改 `public/three-scene.js` 居民视觉更新，不改变状态/API、相机、天气或水面动画。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器截图验证。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 29 轮 Canvas 距离驱动步态相位（2026-12-25）

- Canvas 居民腿部摆动相位改为由本次路线已行走距离驱动，而非墙钟时间推进；恒速移动时步频与速度一致，路径拐点及帧率变化不会造成原地滑步或步频跳变。
- 保留既有出发/抵达步态渐入渐出、恒速路径插值、暂停/减少动态效果行为和按钮位置同步；无新增循环或状态/API 变化。
- 仅修改 `public/app.js` 的 Canvas 居民绘制表现。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 32 轮 Three.js 后台恢复时间连续性（2026-12-24）

- 页面切回前台时主动消费 `THREE.Clock` 的后台间隔，避免时钟将隐藏时长计入下一帧；视觉时钟继续只按单帧封顶后的 delta 推进，居民、水波和天气恢复时不突跳。
- 只影响页面可见性恢复路径；不改变暂停/减少动态效果、相机阻尼、动画速度或渲染调度。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器截图验证。



- 状态轮询在暂停期间仍会触发地图重绘；如果居民地点字段变化，旧逻辑会建立移动 walker，但帧循环因暂停而冻结，居民标记可能停在路线中间，且之后的恢复行为依赖下次状态重绘。
- 现在只有未暂停时才创建新路线；暂停状态遇到地点变化时清除旧 walker，并将标记直接同步到当前地点，避免暂停画面保留过期路线位置。正常播放的路线插值、减少动态效果、隐藏页面和 Three.js 接管逻辑不变。
- 仅改 `public/app.js` 地图居民动画状态处理，不改变服务端/API 或模拟状态。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器截图验证。


## 第 29 轮 Canvas 昼夜过渡连续性（2026-12-25）

- 将兼容 Canvas 地图的昼夜遮罩从离散夜间开关改为按游戏分钟的平滑 dawn/dusk 权重，清晨与黄昏不再在阶段边界突然变暗或变亮。
- 草地、纹理点、河水与河岸色调共享同一昼夜混合值；夜间建筑灯光与整体遮罩也按权重渐入/渐出，保持原有静止暂停、减少动态效果和单一 rAF 语义。
- 仅修改 `public/app.js` 的 Canvas 视觉绘制，不改变 API、模拟状态、居民移动、Three.js 场景或交互行为。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 30 轮 Three.js 清晨天空连续过渡（2026-12-25）

- 清晨雾色/天空背景此前只使用夜间到晨间的 `dawnBlend`，到 09:00 结束清晨分支后直接切换到日间天空色；现复用已有的 `dawnDayBlend`，在 07:00–09:00 将晨色继续平滑混合到日间颜色。
- 其他光照、居民、天气和相机的昼夜逻辑不变；没有增加逐帧颜色运算、对象或循环。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 31 轮 Three.js 睡眠姿态连续过渡（2026-12-25）

- 为 `sleep` 活动补充独立的平滑混合权重，身体轻微下沉、头部放松低垂、手臂收拢；进入/离开睡眠时逐帧过渡，不再只依赖地图标签表达睡眠状态。
- 睡眠权重同步压低步态、身体起伏和待机摆动，避免睡眠姿态与行走/呼吸动作叠加；继续复用既有 `visualTime` 和活动过渡步长。
- 暂停/减少动态效果语义不变；仅修改 `public/three-scene.js` 居民表现，不改变 API、模拟状态或交互。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器截图验证。

## 第 32 轮 Canvas 居民活动姿态连续性（2026-12-25）

- 兼容 Canvas 地图新增居民活动混合权重，`work`、`talk`、`rest`、`sleep` 的像素姿态、呼吸、道具和睡眠标识随统一视觉时钟平滑渐入/渐出，避免状态轮询时人物瞬切。
- 活动混合沿现有单一 rAF 和 0–50ms 帧步进更新；暂停/减少动态效果时在状态渲染中直接同步目标姿态，避免静止模式留下旧动作；移动步态仍由路线进度控制，睡眠会自然压低步态。
- Three.js 居民同时保留睡眠混合权重到模型用户数据；仅修改 `public/app.js`、`public/three-scene.js` 的视觉层。

## 第 33 轮 Canvas 居民路线恒速

- Canvas 地图路线移动时长由“路线段数 × 固定时长”改为整条路线的像素距离估算，降低路线段长短不一造成的速度变化；保留 1.2 秒最短展示时长，因此极短路线不承诺严格恒速。
- 保留路线线性插值与既有步态过渡逻辑；仅修改 `public/app.js`，不触碰 Three.js、模拟状态或 API。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。


**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。
## 第 38 轮 Canvas 路线轮询连续性

- 修正 Canvas 居民路线被 2.5 秒状态轮询打断的问题：目的地未变化时保留正在播放且目标仍匹配的路线；状态目标再次变化或进入暂停/减少动态效果/隐藏页时，清除过期插值。
- 抽取路线距离与进度定位逻辑，绘制位置、朝向和步态相位共用同一段路线进度，仍按路线距离恒速移动并让步频跟随位移。
- 仅修改 `public/app.js` 与本动画记录，不改变服务端、API、地点图或 Three.js。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。

## 第 39 轮 Canvas 路线目标变更续接

- 居民仍在前往旧目标途中、轮询得到新目的地时，保留当前插值位置作为新路线起点，再接入旧路线最近航点与新目的地的路网路径；避免目标变化让人物瞬间回到上一个服务端地点。
- 新路线重新按实际剩余距离计算时长，恒速与距离驱动步态继续一致；目的地未变的轮询仍复用原路线，暂停/减少动态效果/隐藏页仍按既有逻辑清理路线。
- 仅修改 `public/app.js` 和本动画记录，不改变服务端、API、Three.js、状态模拟或交互。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。

## 第 40 轮 Canvas 环境微动效与覆盖层缓存

- 为 Canvas 树冠加入 1 像素幅度的慢速错相摆动，跟随既有视觉时钟绘制；减少动态效果时视觉时钟冻结，树木保持静态，不新增粒子或动画循环。
- 缓存居民 DOM 覆盖按钮引用，绘制帧不再为每位居民重复执行选择器查询；状态轮询重建覆盖层时同步刷新缓存，人物位置与点击语义不变。
- 仅修改 `public/app.js` 与本动画记录，不改变服务端、API、地点图、Three.js 或模拟状态。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。

## 第 41 轮 Three.js 居民到达减速与步态收脚（2026-12-24）

- Three.js 居民移动改为保留 `2.6` 世界单位/秒巡航速度，并在距目标约 0.34 秒路程内平滑降低期望速度；到达时不再因固定步长突然截断，减少瞬停感。

## 第 42 轮 Canvas 改道保留前方航点

- 修正居民行进路线中再次变更目的地时的续接：从当前插值位置出发，优先接回原路线中最近的前方地点航点，再规划到新目标，避免急转时跳回原起点或过早切穿街区。
- 目的地不变时仍复用路线，路线距离/速度/步态计算、暂停与减少动态效果语义不变；仅修改 Canvas 显示路线规划，不改变服务端/API。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。

## 第 47 轮 居民到达减速曲线与 Canvas 工具朝向（2026-12-24）

- Three.js 居民进入到达缓冲区时改用平滑阶梯减速曲线，速度在巡航与停下之间连续变化，减少旧线性分支在缓冲区边界的速度折点；不改变恒速巡航、转向、步态距离相位或目标位置。
- Canvas 工作工具标记跟随居民当前朝向左右切换，避免人物转身后工具仍悬在固定一侧；动作周期、活动混合、暂停/减少动态效果语义保持不变。
- 仅修改 `public/three-scene.js`、`public/app.js` 与本动画记录，不改变服务端、API 或模拟状态。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。

## 第 48 轮 Three.js 到达微距收敛

- 为到达减速曲线增加 0.025 世界单位的最终收敛阈值：居民进入极近距离后停止保留微小速度尾巴，并在单帧内补齐很短的末端距离，避免指数趋近导致长期贴近目标却不精确落点。
- 阈值外继续使用既有平滑减速与时间插值；移动步态仍由实际位移驱动，暂停/减少动态效果仍直接同步，不改变路线、服务端位置或 API。
- 仅修改 `public/three-scene.js` 的居民到达表现。


## 第 51 轮 Canvas 树木避让坐标缓存（2026-12-24）

- 将动态绘制中每帧重复展开地点表并查找树木避让点，改为在地图状态刷新时预计算地点坐标；树木仍避让相同地点范围，地点布局/数量改变后会随下次地图刷新同步更新。
- 不改变树木摆动、云影、水面、居民路线或 DOM 覆盖层行为；仅修改 Canvas 绘制热路径与本记录。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。


## 第 49 轮 Canvas 覆盖层位置写入去重（2026-12-24）

- 缓存居民覆盖按钮上一次的百分比坐标，仅在 Canvas 人物位置实际改变时写入 `--px` / `--py`，避免高刷新率静止帧反复触发 DOM 样式更新。
- 状态轮询重建居民按钮时同步初始化坐标缓存，移动插值、按钮点击定位、暂停/减少动态效果与 Three.js 场景语义不变；不增加动画循环或定时器。
- 仅修改 `public/app.js` 与本动画记录，不改变服务端、API、地点图或模拟状态。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动真实浏览器/设备截图验证。

## 第 50 轮 Canvas 减少动态效果静态场景（2026-12-24）

- Canvas 减少动态效果模式下，河面亮纹与云层不再沿用冻结前的动画时钟坐标；统一取静态环境相位，避免用户选择减少动态效果后环境元素仍停在任意中间帧。
- 正常播放继续沿用共享 `animationTime`，水面、云影、树冠与居民动作的常规连续动画及暂停语义不变；仅修改 Canvas 视觉绘制，无新增时钟或循环。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。

## 第 51 轮 Canvas 树木避让坐标缓存（2026-12-24）

- 将动态绘制中每帧重复展开地点表并查找树木避让点，改为在地图状态刷新时预计算地点坐标；树木仍避让相同地点范围，地点布局/数量改变后会随下次地图刷新同步更新。
- 不改变树木摆动、云影、水面、居民路线或 DOM 覆盖层行为；仅修改 Canvas 绘制热路径与本记录。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（78 项通过）、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。

## 第 52 轮 Canvas 垂直航段与 Three.js 目标同步（2026-12-24）

- Canvas 路线的朝向不再把垂直航段默认判为向右；优先沿用相邻水平航段的行进方向，避免拐入上下道路时工具/脸部标记突然跳到错误一侧。
- Three.js 居民记录当前目标地点；暂停或减少动态效果期间收到新地点时，立即将模型、速度和步态状态同步到目标，避免 3D 人物继续停留在旧位置。
- 正常播放仍从当前位置按恒速、转向平滑地继续行走；路线位置、距离驱动步态、覆盖按钮同步和 API 行为保持不变。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`、`git diff --check`。未启动服务，未做真实浏览器/设备截图验证。
