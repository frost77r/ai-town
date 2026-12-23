# AI 小镇

AI 小镇是一个本地运行的持续居民模拟：12 位居民在小镇中工作、休息、移动、交谈并积累记忆。项目包含浏览器界面、12 个地点的俯视像素街道地图、事件流和每日小镇日志。模拟核心由本地规则维护；配置模型 API 后，居民也可由模型辅助决策，调用失败或预算触顶时会回退到本地规则。

## 启动

需要 **Node.js 24 或兼容的现代 Node.js（内置 `fetch`）**。项目仅使用 Node.js 内置模块，无需安装 npm 依赖。

```bash
node server.js
```

在浏览器打开 <http://localhost:4317>。服务默认只绑定到本机 `127.0.0.1`。停止服务可按 `Ctrl+C`。也可通过 `npm test` 运行自动化测试。

## 环境变量

所有变量均为可选；未设置 `TOWN_API_KEY` 时居民使用本地规则，不会发起模型请求。

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `PORT` | `4317` | 本地 HTTP 服务端口（1–65535 的整数）。 |
| `TOWN_TICK_MS` | `60000` | 自动模拟 tick 间隔，单位毫秒；最小为 1000。游戏内每个 tick 推进 30 分钟，速度设置会影响自动 tick 间隔。 |
| `TOWN_DATA_DIR` | 项目目录下的 `data/` | 存档与日志目录。状态存于 `state.json`，日志写入 `logs/`。 |
| `DAILY_TOKEN_BUDGET` | `30000000` | 每日模型 token 预算；达到护栏后改用本地规则。 |
| `BASE_URL` | 未设置 | 模型 Responses API 的基础地址，程序请求其 `/v1/responses` 路径。配置 API key 时必须显式设置可信的 HTTPS 地址；只有 `localhost`、`127.0.0.1`、`::1` 回环地址允许 HTTP。 |
| `TOWN_MODELS` | 未设置 | 逗号分隔的模型列表，居民决策按居民与 tick 轮换使用，如 `auto,deepseek-v4.1-flash-1214`。 |
| `TOWN_MODEL` | `gpt-6.1-sol` | 单模型名称（未设置 `TOWN_MODELS` 时使用）。 |
| `TOWN_API_KEY` | 未设置 | 模型 API bearer token。仅在启用模型决策时使用。 |

例如，在当前 shell 中临时设置凭据和 API 地址（请替换为自己的值，不要把真实密钥写入文件）：

```bash
export ZIRO_API_KEY='你的 API 密钥'
export BASE_URL='https://你的可信模型服务地址'
# 可选：export TOWN_MODELS='auto,deepseek-v4.1-flash-1214'
node server.js
```

不要将密钥写进源码、文档、shell 脚本或提交到版本库。快速测试可将 `TOWN_TICK_MS` 设为较小值；若配置了密钥，这会更频繁地调用模型服务并消耗预算。

## 功能

- 12 位居民各有职业、性格、口头禅和初始关系，拥有短期记忆与逐日累积的长期摘要。
- 12 个地点组成俯视像素街道小镇；道路、河流、桥、建筑、树木和居民均以 Canvas 程序绘制，无外部图片或字体资源。
- 地点名称和居民姓名以可交互标签覆盖在地图上；点击地点或居民可查看详情，包含性格、关系、状态、近期记忆和长期摘要。
- 居民位置随模拟状态更新，地点变化时沿街道路线步行；水面、云朵和步态持续动画。居民发言和相遇对话会短暂显示在地图旁，并进入实时消息流；地图、消息和居民资料每 2.5 秒刷新。
- 页面依据游戏时间切换清晨、白天、黄昏与夜晚主题；夜景使用偏冷地图色调及亮起的窗户。
- 顶部显示游戏时间、居民醒睡状态和 token 用量，并提供暂停/继续、1/2/4 倍速度及手动前进一步控制；暂停、切到后台或系统启用减少动态效果偏好时会相应停止或减少动画。
- 独立展示实时小镇消息与每日小镇日报；窄屏改为单列布局。
- HTTP API 路径和响应字段保持兼容；服务端仍保留地点 `icon` 字段供既有 API 客户端使用，网页地图由 Canvas 独立绘制。

## HTTP API

- `GET /api/state` — 完整状态快照
- `GET /api/residents` — 居民状态
- `GET /api/events` — 事件流
- `GET /api/reports` — 小镇日报
- `POST /api/pause`、`POST /api/resume` — 暂停/继续
- `POST /api/tick` — 手动推进一次 tick
- `POST /api/speed?value=1|2|4` — 调整自动 tick 速度

## 开发

```bash
npm test
node --check server.js
node --check public/app.js
```

详细设计见 [`SPEC.md`](SPEC.md)，12 位居民资料见 [`docs/居民图鉴.md`](docs/居民图鉴.md)，版本变化见 [`CHANGELOG.md`](CHANGELOG.md)。
