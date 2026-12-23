'use strict';

// AI 小镇 v1：仅依赖 Node.js 内置模块，世界状态由本地规则维护。
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
let DATA_DIR = process.env.TOWN_DATA_DIR ? path.resolve(process.env.TOWN_DATA_DIR) : path.join(ROOT, 'data');
let STATE_FILE = path.join(DATA_DIR, 'state.json');
let LOG_DIR = path.join(DATA_DIR, 'logs');
const PORT_VALUE = Number(process.env.PORT || 4317);
const PORT = Number.isInteger(PORT_VALUE) && PORT_VALUE > 0 && PORT_VALUE <= 65535 ? PORT_VALUE : 4317;
const TICK_VALUE = Number(process.env.TOWN_TICK_MS || 60_000);
const TICK_MS = Number.isFinite(TICK_VALUE) ? Math.max(1000, TICK_VALUE) : 60_000;
const BUDGET_VALUE = Number(process.env.DAILY_TOKEN_BUDGET || 30_000_000);
let DAILY_TOKEN_BUDGET = Number.isFinite(BUDGET_VALUE) ? Math.max(0, BUDGET_VALUE) : 30_000_000;
const UNKNOWN_USAGE_RESERVE = 5_000;
const MAX_DECISION_USAGE = UNKNOWN_USAGE_RESERVE;
const BASE_URL = (process.env.BASE_URL || '').replace(/\/+$/, '');
const MODELS = (process.env.TOWN_MODELS || process.env.TOWN_MODEL || 'gpt-6.1-sol').split(',').map((m) => m.trim()).filter(Boolean);
const MODEL = MODELS[0];
const LOCATIONS = [
  // Keep `icon` for existing API consumers; the redesigned UI uses its own SVGs.
  { id: 'square', name: '广场', x: 2, y: 2, icon: '⛲' }, { id: 'cafe', name: '咖啡馆', x: 5, y: 1, icon: '☕' },
  { id: 'library', name: '图书馆', x: 8, y: 1, icon: '📚' }, { id: 'park', name: '公园', x: 1, y: 5, icon: '🌳' },
  { id: 'market', name: '市场', x: 5, y: 4, icon: '🧺' }, { id: 'bakery', name: '面包房', x: 8, y: 4, icon: '🥐' },
  { id: 'clinic', name: '诊所', x: 1, y: 8, icon: '🏥' }, { id: 'school', name: '学校', x: 4, y: 7, icon: '🏫' },
  { id: 'workshop', name: '工坊', x: 7, y: 7, icon: '🔨' }, { id: 'river', name: '河边', x: 10, y: 6, icon: '🌊' },
  { id: 'homes', name: '住宅区', x: 10, y: 9, icon: '🏘️' }, { id: 'townhall', name: '镇政府', x: 5, y: 10, icon: '🏛️' },
];
const RESIDENTS = [
  { id: 'mei', name: '林梅', age: 29, job: '面包师', home: 'homes', workplace: 'bakery', traits: '热情细致，记得每位客人的口味', catchphrase: '刚出炉的，趁热尝尝！', relations: { jun: '好友', an: '邻居' } },
  { id: 'jun', name: '陈峻', age: 32, job: '木匠', home: 'homes', workplace: 'workshop', traits: '沉稳内向，喜欢用双手解决问题', catchphrase: '木头会告诉你答案。', relations: { mei: '好友', bo: '同行' } },
  { id: 'an', name: '苏安', age: 27, job: '图书管理员', home: 'homes', workplace: 'library', traits: '安静好奇，擅长发现书与人的联系', catchphrase: '这本书像是专门等你的。', relations: { mei: '邻居', lin: '好友' } },
  { id: 'bo', name: '周博', age: 41, job: '医生', home: 'homes', workplace: 'clinic', traits: '耐心可靠，常常把别人的健康放在前面', catchphrase: '先坐下，慢慢说。', relations: { jun: '同行', qing: '老友' } },
  { id: 'qing', name: '唐晴', age: 35, job: '教师', home: 'homes', workplace: 'school', traits: '开朗有原则，喜欢鼓励孩子提问', catchphrase: '好问题比标准答案珍贵。', relations: { bo: '老友', lin: '同事' } },
  { id: 'lin', name: '许琳', age: 31, job: '镇长', home: 'homes', workplace: 'townhall', traits: '务实乐观，努力让每个人的声音被听见', catchphrase: '我们一起想个办法。', relations: { an: '好友', qing: '同事' } },
  { id: 'wei', name: '吴薇', age: 24, job: '市场摊主', home: 'homes', workplace: 'market', traits: '爽朗精明，热爱新鲜食材和小道消息', catchphrase: '今天这批可新鲜啦！', relations: { tao: '好友', mei: '熟客' } },
  { id: 'tao', name: '赵涛', age: 38, job: '渔夫', home: 'homes', workplace: 'river', traits: '随和耐心，相信河流自有节奏', catchphrase: '河水今天心情不错。', relations: { wei: '好友', bo: '邻居' } },
  { id: 'yue', name: '叶悦', age: 19, job: '学生', home: 'homes', workplace: 'school', traits: '想象力旺盛，热衷画画和探索', catchphrase: '等一下，我想到一个点子！', relations: { ke: '好友', an: '读者' } },
  { id: 'ke', name: '何可', age: 20, job: '学生', home: 'homes', workplace: 'school', traits: '机灵直率，喜欢修理旧东西', catchphrase: '让我看看里面怎么回事。', relations: { yue: '好友', jun: '学徒' } },
  { id: 'ning', name: '白宁', age: 46, job: '园丁', home: 'homes', workplace: 'park', traits: '温和坚韧，对季节变化格外敏锐', catchphrase: '种子知道什么时候发芽。', relations: { tao: '老友', mei: '熟客' } },
  { id: 'mo', name: '顾墨', age: 33, job: '咖啡师', home: 'homes', workplace: 'cafe', traits: '幽默敏锐，喜欢观察来往的人', catchphrase: '今天想来点什么新鲜的？', relations: { wei: '熟客', an: '老友' } },
];
const LOCATION_IDS = new Set(LOCATIONS.map((l) => l.id));
const RESIDENT_IDS = new Set(RESIDENTS.map((r) => r.id));
const DEFAULT_STATE = () => ({ version: 1, tick: 0, gameMinutes: 8 * 60, day: 1, paused: false, speed: 1, updatedAt: new Date().toISOString(), residents: Object.fromEntries(RESIDENTS.map((r) => [r.id, { location: r.home, action: 'sleep', thought: '', memory: [], summary: '', relationships: { ...r.relations } }])), events: [], daily: { date: new Date().toISOString().slice(0, 10), tokens: 0, calls: 0, pausedByBudget: false }, reports: [] });
let state;
let ticking = false;
let timer;
let lastError = null;

function ensureDirs() { fs.mkdirSync(LOG_DIR, { recursive: true }); }
function loadState() {
  ensureDirs();
  try {
    const saved = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    if (saved.version !== 1 || !saved.residents || !saved.daily) throw new Error('存档版本或结构不兼容');
    for (const r of RESIDENTS) if (!saved.residents[r.id]) saved.residents[r.id] = DEFAULT_STATE().residents[r.id];
    saved.events ||= []; saved.reports ||= [];
    return saved;
  } catch (err) {
    if (err.code !== 'ENOENT') { console.error(`读取存档失败，使用新存档：${err.message}`); }
    return DEFAULT_STATE();
  }
}
function saveState() {
  ensureDirs(); state.updatedAt = new Date().toISOString();
  const tmp = `${STATE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, STATE_FILE);
}
function gameClock() { const mins = ((state.gameMinutes % 1440) + 1440) % 1440; return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`; }
function dateLabel() { return `第${state.day}天 ${gameClock()}`; }
function addEvent(type, text, people = [], location = null, extra = {}) {
  const ev = { id: crypto.randomUUID(), tick: state.tick, day: state.day, time: gameClock(), type, text: String(text).slice(0, 600), people, location, at: new Date().toISOString(), ...extra };
  state.events.unshift(ev); state.events = state.events.slice(0, 300);
  const logPath = path.join(LOG_DIR, `${new Date().toISOString().slice(0, 10)}.md`);
  fs.appendFileSync(logPath, `- [${dateLabel()}] ${type}: ${ev.text}\n`, { mode: 0o600 });
  return ev;
}
function getResident(id) { return RESIDENTS.find((r) => r.id === id); }
function awake(mins = state.gameMinutes) { return mins >= 6 * 60 && mins < 22 * 60; }
function fallbackDecision(def, own) {
  const mins = state.gameMinutes % 1440;
  if (!awake()) return { action: 'sleep', target_location: def.home, say: '', thought: '夜深了，回家休息。' };
  if (mins < 9 * 60 && def.workplace) return { action: 'move', target_location: def.workplace, say: '', thought: '准备开始今天的工作。' };
  const here = LOCATIONS.find((l) => l.id === own.location);
  const other = RESIDENTS.filter((r) => r.id !== def.id && state.residents[r.id].location === own.location && awake()).sort((a, b) => a.id.localeCompare(b.id))[0];
  if (other && own.memory.length % 3 === 0) return { action: 'talk', target_location: own.location, say: `${other.name}，${def.catchphrase}`, thought: `很高兴在${here?.name || '这里'}遇见熟人。`, target_resident: other.id };
  if (def.workplace && own.location !== def.workplace && mins >= 9 * 60 && mins < 17 * 60) return { action: 'move', target_location: def.workplace, say: '', thought: '该去工作了。' };
  return { action: mins >= 17 * 60 ? 'rest' : 'work', target_location: own.location, say: '', thought: '按自己的节奏过好今天。' };
}
async function requestDecision(def, own, fetchImpl = global.fetch) {
  const key = process.env.TOWN_API_KEY || process.env.ZIRO_API_KEY;
  if (!key) return { decision: fallbackDecision(def, own), usage: 0, modelError: '未设置 TOWN_API_KEY，使用本地规则' };
  let endpoint;
  try {
    endpoint = new URL(`${BASE_URL}/v1/responses`);
    const localHttp = endpoint.protocol === 'http:' && ['localhost', '127.0.0.1', '::1'].includes(endpoint.hostname);
    if (endpoint.protocol !== 'https:' && !localHttp) throw new Error('模型 API 必须使用 HTTPS（仅允许回环地址使用 HTTP）');
  } catch (err) {
    return { decision: fallbackDecision(def, own), usage: 0, modelError: err.message || '模型 API 地址无效' };
  }
  const nearby = RESIDENTS.filter((r) => r.id !== def.id && state.residents[r.id].location === own.location).map((r) => ({ id: r.id, name: r.name, job: r.job, relation: own.relationships[r.id] || '熟人' }));
  const model = MODELS[(RESIDENTS.findIndex((r) => r.id === def.id) + (state?.tick || 0)) % MODELS.length] || MODEL;
  const body = {
    model, store: false, max_output_tokens: 300,
    instructions: '你是 AI 小镇居民的行动决策器。仅根据提供的角色与可见事实作答，输出一个 JSON 对象，不要 Markdown。action 必须为 move/talk/work/rest/sleep/wake；target_location 必须是允许地点 ID；say 是简短中文台词；thought 是不超过40字的内心想法。夜间必须 sleep，白天不得凭空移动或捏造事件。',
    input: JSON.stringify({ resident: { ...def, current: own, clock: gameClock(), day: state.day }, nearby, recent_memory: own.memory.slice(-10), long_term_summary: own.summary, allowed_locations: LOCATIONS.map((l) => ({ id: l.id, name: l.name })) }),
    text: { format: { type: 'json_object' } },
  };
  try {
    const response = await fetchImpl(`${BASE_URL}/v1/responses`, { method: 'POST', headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(25_000) });
    if (!response.ok) throw new Error(`模型 HTTP ${response.status}`);
    const data = await response.json();
    const raw = data.output_text || data.output?.flatMap((x) => x.content || []).find((x) => x.type === 'output_text')?.text;
    const parsed = JSON.parse(raw || '{}');
    const validActions = new Set(['move', 'talk', 'work', 'rest', 'sleep', 'wake']);
    if (!validActions.has(parsed.action) || !LOCATION_IDS.has(parsed.target_location)) throw new Error('模型输出含无效行动或地点');
    if (!awake() && parsed.action !== 'sleep') parsed.action = 'sleep';
    parsed.say = typeof parsed.say === 'string' ? parsed.say.slice(0, 240) : '';
    parsed.thought = typeof parsed.thought === 'string' ? parsed.thought.slice(0, 160) : '';
    parsed.target_resident = RESIDENT_IDS.has(parsed.target_resident) ? parsed.target_resident : null;
    const usage = data.usage?.total_tokens === undefined ? UNKNOWN_USAGE_RESERVE : Number(data.usage.total_tokens);
    if (!Number.isFinite(usage) || usage < 0) throw new Error('模型返回了无效 token usage');
    return { decision: parsed, usage, modelError: null };
  } catch (err) {
    return { decision: fallbackDecision(def, own), usage: 0, modelError: err.message };
  }
}
function addMemory(id, item) {
  const own = state.residents[id]; own.memory.push({ day: state.day, time: gameClock(), tick: state.tick, ...item });
  if (own.memory.length > 40) own.memory = own.memory.slice(-40);
}
function refreshBudgetDay() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.daily.date !== today) { state.daily = { date: today, tokens: 0, calls: 0, pausedByBudget: false }; state.paused = false; addEvent('system', '新的一天开始，预算护栏已重置。'); }
}
function generateDailyReport(previousDay) { return `小镇迎来了第${previousDay + 1}天。昨天共发生 ${state.events.filter((e) => e.day === previousDay).length} 件可记录的小事，${RESIDENTS.length} 位居民在新的一天继续各自的生活。`; }
function updateDailyLog(text) { addEvent('daily', text, []); const file = path.join(LOG_DIR, `${new Date().toISOString().slice(0, 10)}.md`); fs.appendFileSync(file, `\n## 小镇日报 · 第${state.day}天 ${gameClock()}\n\n${text}\n`); }
async function runTick(fetchImpl = global.fetch) {
  if (ticking) return;
  refreshBudgetDay();
  if (state.paused) return;
  ticking = true;
  try {
    const previousDay = state.day; state.tick += 1; state.gameMinutes += 30;
    if (state.gameMinutes >= 1440) { state.gameMinutes -= 1440; state.day += 1; }
    if (!awake()) {
      for (const def of RESIDENTS) {
        const own = state.residents[def.id];
        const before = own.location;
        if (before !== def.home) {
          own.location = def.home;
          addEvent('move', `${def.name}回到${LOCATIONS.find((l) => l.id === def.home)?.name}休息。`, [def.id], def.home);
        }
        if (own.action !== 'sleep' || before !== def.home) {
          own.action = 'sleep'; own.thought = '夜深了，回家休息。';
          addMemory(def.id, { type: 'thought', text: own.thought, source: 'routine' });
        }
      }
    } else {
      for (const def of RESIDENTS) {
        const own = state.residents[def.id];
        if (own.action === 'sleep') {
          own.action = 'wake'; own.thought = '天亮了，新的一天开始了。';
          addMemory(def.id, { type: 'thought', text: own.thought, source: 'routine' });
        }
      }
    }
    // 所有居民并发决策；预算耗尽后改由内置规则继续生活。
      const requests = RESIDENTS.filter((def) => awake() || state.residents[def.id].action !== 'sleep').slice(0, 12);
      const results = [];
    // 单条居民决策顺序完成，使每次请求前的预算判断看到最新用量；usage 缺失时保守按输出上限计费。
    const batch = [];
    let reservedTokens = state.daily.tokens;
    for (const def of requests) {
      const own = state.residents[def.id];
      if (reservedTokens + MAX_DECISION_USAGE > DAILY_TOKEN_BUDGET) {
        batch.push({ def, own, decision: fallbackDecision(def, own), usage: 0, budget: true });
        continue;
      }
      const result = { def, own, ...(await requestDecision(def, own, fetchImpl)) };
      reservedTokens += Math.max(0, Number(result.usage) || 0);
      batch.push(result);
    }
    results.push(...batch);
    const budgetNoted = state.daily.pausedByBudget;
    for (const result of results) {
      if (result.skipped) continue;
      const { def, own } = result; const d = result.decision;
      state.daily.calls += result.modelError?.includes('未设置') ? 0 : (result.budget ? 0 : 1);
      state.daily.tokens += result.usage || 0;
      if (result.budget && !budgetNoted) { state.daily.pausedByBudget = true; addEvent('budget', `今日模型预算已达 ${DAILY_TOKEN_BUDGET.toLocaleString()} tokens；居民切换为本地规则继续生活。`); }
      if (result.modelError && !result.modelError.includes('未设置')) lastError = result.modelError;
      const target = LOCATION_IDS.has(d.target_location) ? d.target_location : own.location;
      const before = own.location;
      if (d.action === 'move') own.location = target;
      else if (d.action === 'sleep') own.location = def.home;
      else if (d.action === 'wake') own.location = def.home;
      own.action = d.action; own.thought = d.thought;
      addMemory(def.id, { type: 'thought', text: d.thought || `${def.name}继续生活。`, source: 'self' });
      if (before !== own.location) addEvent('move', `${def.name}从${LOCATIONS.find((l) => l.id === before)?.name}前往${LOCATIONS.find((l) => l.id === own.location)?.name}。`, [def.id], own.location);
      if (d.say) { addMemory(def.id, { type: 'speech', text: d.say, source: def.id }); addEvent('speech', `${def.name}：「${d.say}」`, [def.id], own.location); }
    }
    // 同地点自然相遇；对话由实际在场居民的台词构成，互相写入短期记忆。
    for (const place of LOCATIONS) {
      const present = RESIDENTS.filter((r) => state.residents[r.id].location === place.id && awake()).sort((a, b) => a.id.localeCompare(b.id));
      if (present.length < 2) continue;
      const speakers = present.filter((r) => results.find((x) => x.def.id === r.id)?.decision?.say);
      if (!speakers.length) continue;
      const speaker = speakers[0]; const listener = present.find((r) => r.id !== speaker.id);
      if (!listener) continue;
      const line = state.residents[speaker.id].memory.at(-1)?.text || '';
      addMemory(listener.id, { type: 'conversation', text: `${speaker.name}说：「${line}」`, source: speaker.id });
      if (line) addEvent('conversation', `${speaker.name}对${listener.name}说：「${line}」`, [speaker.id, listener.id], place.id);
    }
    if (state.day > previousDay) {
      const report = generateDailyReport(previousDay);
      state.reports.unshift({ day: previousDay, text: report, at: new Date().toISOString() }); state.reports = state.reports.slice(0, 30);
      for (const def of RESIDENTS) { const own = state.residents[def.id]; if (own.memory.length) own.summary = `${own.summary ? `${own.summary} ` : ''}第${previousDay}天：${own.memory.slice(-10).map((m) => m.text).join('；').slice(0, 500)}`.slice(-1200); }
      updateDailyLog(report);
    }
    saveState();
  } catch (err) { lastError = err.message; console.error('Tick失败:', err); }
  finally { ticking = false; }
}
function snapshot() {
  return { version: state.version, tick: state.tick, gameTime: dateLabel(), day: state.day, paused: state.paused, speed: state.speed, budget: { used: state.daily.tokens, limit: DAILY_TOKEN_BUDGET, calls: state.daily.calls, pausedByBudget: state.daily.pausedByBudget }, residents: RESIDENTS.map((r) => ({ ...r, ...state.residents[r.id], currentLocation: LOCATIONS.find((l) => l.id === state.residents[r.id].location)?.name || '未知' })), locations: LOCATIONS, events: state.events.slice(0, 100), reports: state.reports, error: lastError, tickMs: TICK_MS, models: MODELS };
}
function sendJson(res, status, value) { const text = JSON.stringify(value); res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(text), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(text); }
function safeStaticPath(urlPath) { let decoded; try { decoded = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; } const rel = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, ''); const file = path.resolve(ROOT, 'public', rel); return file.startsWith(path.resolve(ROOT, 'public') + path.sep) ? file : null; }
function createServer(options = {}) {
  DATA_DIR = options.dataDir ? path.resolve(options.dataDir) : (process.env.TOWN_DATA_DIR ? path.resolve(process.env.TOWN_DATA_DIR) : path.join(ROOT, 'data'));
  STATE_FILE = path.join(DATA_DIR, 'state.json'); LOG_DIR = path.join(DATA_DIR, 'logs');
  DAILY_TOKEN_BUDGET = options.budget === undefined ? (Number.isFinite(BUDGET_VALUE) ? Math.max(0, BUDGET_VALUE) : 30_000_000) : Math.max(0, Number(options.budget) || 0);
  const fetchImpl = options.fetch || global.fetch;
  state = loadState();
  return http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && (url.pathname === '/api/state' || url.pathname === '/api/residents' || url.pathname === '/api/events' || url.pathname === '/api/reports')) {
    const all = snapshot(); return sendJson(res, 200, url.pathname === '/api/state' ? all : url.pathname === '/api/residents' ? all.residents : url.pathname === '/api/events' ? all.events : all.reports);
  }
  if (req.method === 'POST' && ['/api/pause', '/api/resume', '/api/tick', '/api/speed'].includes(url.pathname)) {
    if (url.pathname === '/api/pause') state.paused = true;
    if (url.pathname === '/api/resume') { state.paused = false; state.daily.pausedByBudget = state.daily.tokens >= DAILY_TOKEN_BUDGET; }
    if (url.pathname === '/api/speed') { const n = Number(url.searchParams.get('value')); if (![1, 2, 4].includes(n)) return sendJson(res, 400, { error: '速度仅支持 1、2、4 倍' }); state.speed = n; }
    if (url.pathname === '/api/tick') { if (ticking) return sendJson(res, 409, { error: 'tick 正在执行' }); await runTick(fetchImpl); }
    saveState(); return sendJson(res, 200, snapshot());
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: 'Method not allowed' });
  const file = safeStaticPath(url.pathname); if (!file) return sendJson(res, 400, { error: 'Invalid path' });
  fs.readFile(file, (err, body) => { if (err) return sendJson(res, err.code === 'ENOENT' ? 404 : 500, { error: 'Not found' }); const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.css') ? 'text/css; charset=utf-8' : file.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'application/octet-stream'; res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' }); if (req.method === 'HEAD') return res.end(); res.end(body); });
});
}
if (require.main === module) {
  const server = createServer();
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`AI 小镇已启动：http://localhost:${PORT}`);
    saveState();
    const runScheduledTick = async () => {
      await runTick();
      if (server.listening) setTimeout(runScheduledTick, Math.max(1000, TICK_MS / state.speed));
    };
    setTimeout(runScheduledTick, Math.max(1000, TICK_MS / state.speed));
  });
  function shutdown() {
    if (timer) clearTimeout(timer);
    if (!ticking) saveState();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
module.exports = { RESIDENTS, LOCATIONS, fallbackDecision, createServer, requestDecision, generateDailyReport, _getState() { return state; } };
