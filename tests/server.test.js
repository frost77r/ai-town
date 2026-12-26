'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const http = require('node:http');

// 固定为无效的本地端点，所有模型请求使用测试注入的 fetch mock。
process.env.ZIRO_API_KEY = 'node-test-placeholder';
process.env.BASE_URL = 'http://127.0.0.1:1';
const town = require('../server.js');

let tempDir;
let server;
let baseUrl;

function responseFor(decision, usage = 50) {
  return { ok: true, json: async () => ({ output_text: typeof decision === 'string' ? decision : JSON.stringify(decision), usage: { total_tokens: usage } }) };
}
async function postTick() {
  const response = await fetch(`${baseUrl}/api/tick`, { method: 'POST' });
  assert.equal(response.status, 200);
  return response.json();
}
async function closeServer() {
  if (!server?.listening) return;
  const closed = once(server, 'close');
  server.close();
  await closed;
}

test.beforeEach(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-test-'));
  server = town.createServer({ dataDir: tempDir, budget: 100, useModelDecisions: true, fetch: async () => responseFor({ action: 'work', target_location: 'homes' }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
test.afterEach(async () => {
  await closeServer();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('静态资源可达且返回正确内容类型', async () => {
  const cases = [
    ['/', 'text/html; charset=utf-8', '<!doctype html>'],
    ['/style.css', 'text/css; charset=utf-8', '.map'],
    ['/app.js', 'text/javascript; charset=utf-8', 'renderMap'],
    ['/three-scene.js', 'text/javascript; charset=utf-8', 'OrbitControls'],
    ['/vendor/three/three.module.js', 'text/javascript; charset=utf-8', 'REVISION'],
    ['/vendor/three/three.core.js', 'text/javascript; charset=utf-8', 'REVISION'],
    ['/vendor/three/addons/loaders/GLTFLoader.js', 'text/javascript; charset=utf-8', 'BufferGeometryUtils'],
    ['/models/cafe.glb', 'model/gltf-binary', 'glTF'],
  ];
  for (const [route, contentType, marker] of cases) {
    const response = await fetch(`${baseUrl}${route}`);
    assert.equal(response.status, 200, route);
    assert.equal(response.headers.get('content-type'), contentType, route);
    const body = route.endsWith('.glb') ? Buffer.from(await response.arrayBuffer()).toString('ascii', 0, 4) : await response.text();
    assert.ok(body.includes(marker), route);
  }
});

test('首页包含 Canvas 像素地图主视图', async () => {
  const response = await fetch(`${baseUrl}/`);
  const html = await response.text();
  assert.match(html, /<canvas\b[^>]*id="town-canvas"/);
  assert.match(html, /aria-label="俯视像素小镇动画地图/);

  const script = await (await fetch(`${baseUrl}/app.js`)).text();
  assert.match(script, /getContext\(['"]2d['"]/);
  assert.match(script, /imageSmoothingEnabled\s*=\s*false/);
});

test('首页没有 emoji 图标且使用内嵌 SVG', async () => {
  const response = await fetch(`${baseUrl}/`);
  const html = await response.text();
  assert.doesNotMatch(html, /\p{Extended_Pictographic}/u);
  assert.match(html, /<svg\b/);
});

test('public 静态文件不含外部 URL 或 emoji 图标', () => {
  const publicDir = path.join(__dirname, '..', 'public');
  const files = fs.readdirSync(publicDir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(publicDir, entry.name));
  assert.ok(files.length > 0);
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(content, /https?:\/\//i, file);
    assert.doesNotMatch(content, /\p{Extended_Pictographic}/u, file);
  }
});

test('HTTP API 保持暂停、继续、速度和手动 tick 兼容', async () => {
  const paused = await (await fetch(`${baseUrl}/api/pause`, { method: 'POST' })).json();
  assert.equal(paused.paused, true);
  const resumed = await (await fetch(`${baseUrl}/api/resume`, { method: 'POST' })).json();
  assert.equal(resumed.paused, false);
  const sped = await (await fetch(`${baseUrl}/api/speed?value=2`, { method: 'POST' })).json();
  assert.equal(sped.speed, 2);
  const before = sped.tick;
  const ticked = await postTick();
  assert.equal(ticked.tick, before + 1);
});

test('/api/state 暴露完整的小镇状态结构', async () => {
  const response = await fetch(`${baseUrl}/api/state`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  const snapshot = await response.json();
  assert.equal(snapshot.residents.length, 12);
  assert.equal(snapshot.locations.length, 12);
  assert.ok(Array.isArray(snapshot.events));
  assert.ok(snapshot.budget && typeof snapshot.gameTime === 'string');
  for (const resident of snapshot.residents) {
    assert.ok(resident.id && resident.name && resident.location);
    assert.ok(resident.currentLocation);
    assert.ok(snapshot.locations.some((location) => location.id === resident.location));
  }
});

test('静态资源路径穿越请求被拒绝', async () => {
  const paths = ['/..%2fserver.js', '/%2e%2e%2fserver.js', '/%252e%252e%252fserver.js'];
  for (const route of paths) {
    const status = await new Promise((resolve, reject) => {
      const request = http.request({ hostname: '127.0.0.1', port: server.address().port, path: route, method: 'GET' }, (response) => {
        response.resume();
        response.on('end', () => resolve(response.statusCode));
      });
      request.on('error', reject);
      request.end();
    });
    assert.ok(status === 400 || status === 404, `${route} returned ${status}`);
  }
});

test('预算护栏达到上限后停止新模型请求，居民继续由本地规则模拟', async () => {
  let calls = 0;
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 10000, useModelDecisions: true, fetch: async () => { calls++; return responseFor({ action: 'work', target_location: 'homes' }, 5000); } });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const snapshot = await postTick();
  assert.equal(calls, 2);
  assert.equal(snapshot.budget.used, 10000);
  assert.equal(snapshot.budget.calls, 2);
  assert.equal(snapshot.budget.pausedByBudget, true);
  assert.ok(snapshot.events.some((event) => event.type === 'budget'));
  assert.equal(snapshot.tick, 1);
});

test('状态原子持久化，并可从存档恢复', async () => {
  const changed = await (await fetch(`${baseUrl}/api/speed?value=4`, { method: 'POST' })).json();
  assert.equal(changed.speed, 4);
  const statePath = path.join(tempDir, 'state.json');
  assert.equal(JSON.parse(fs.readFileSync(statePath, 'utf8')).speed, 4);
  assert.equal(fs.existsSync(`${statePath}.${process.pid}.tmp`), false);

  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100, useModelDecisions: true, fetch: async () => responseFor({ action: 'work', target_location: 'homes' }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await (await fetch(`${baseUrl}/api/state`)).json()).speed, 4);
});

test('无效 JSON 与无效决策都回退到合法的本地决策', async () => {
  const resident = town.RESIDENTS[0];
  const state = town._getState();
  state.gameMinutes = 8 * 60;
  const own = state.residents[resident.id];
  own.location = resident.home;
  for (const output of ['{not-json', { action: 'teleport', target_location: 'moon' }]) {
    const result = await town.requestDecision(resident, own, async () => responseFor(output));
    assert.ok(['move', 'talk', 'work', 'rest', 'sleep', 'wake'].includes(result.decision.action));
    assert.ok(result.modelError);
  }
});

test('model work decisions at another location fall back instead of publishing a false workplace state', async () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'qing');
  const own = town._getState().residents[resident.id];
  own.location = 'market';
  const result = await town.requestDecision(resident, own, async () => responseFor({
    action: 'work', target_location: 'school', activity: '上课学习', thought: '正在学校上课。',
  }));
  assert.ok(result.modelError);
  assert.notEqual(result.decision.action, 'work');
  assert.notEqual(result.decision.target_location, 'school');
});
test('Responses API 的 output content JSON 可被解析', async () => {
  const resident = town.RESIDENTS[0];
  const result = await town.requestDecision(resident, town._getState().residents[resident.id], async () => ({
    ok: true,
    json: async () => ({ output: [{ content: [{ type: 'output_text', text: JSON.stringify({ action: 'move', target_location: 'bakery', say: '早上好', thought: '去工作' }) }] }], usage: { total_tokens: 9 } }),
  }));
  assert.equal(result.decision.action, 'move');
  assert.equal(result.decision.target_location, 'bakery');
  assert.equal(result.usage, 9);
  assert.equal(result.modelError, null);
});
test('wake and sleep routine thoughts vary across a full recent-memory window', () => {
  const state = town._getState();
  const resident = town.RESIDENTS.find((entry) => entry.id === 'mei');
  const own = state.residents[resident.id];
  const sleepLines = new Set();
  const wakeLines = new Set();
  own.thought = '夜深了，安心休息。';
  own.memory = [{ type: 'thought', text: own.thought }];
  for (let seed = 0; seed < 36; seed += 1) {
    const sleep = town.routineNarrative(resident, own, 'sleep', '深睡', seed);
    const wake = town.routineNarrative(resident, own, 'wake', '醒来', seed);
    assert.notEqual(sleep, own.thought, 'sleep thought avoids the current thought');
    assert.ok(!own.memory.some((entry) => entry?.type === 'thought' && entry.text === sleep), 'sleep thought avoids the recent-memory window');
    assert.ok(!own.memory.some((entry) => entry?.type === 'thought' && entry.text === wake), 'wake thought avoids the recent-memory window');
    assert.ok(town.narrativeContextFits(sleep, state.weather, 90), 'sleep routine text is valid overnight');
    assert.ok(town.narrativeContextFits(wake, state.weather, 8 * 60), 'wake routine text is valid in the morning');
    sleepLines.add(sleep);
    wakeLines.add(wake);
    own.memory.push({ type: 'thought', text: sleep });
    own.memory.push({ type: 'thought', text: wake });
    own.memory = own.memory.slice(-8);
    own.thought = wake;
  }
  assert.ok(sleepLines.size >= 6, 'sleep routine has a broad set of templates');
  assert.ok(wakeLines.size >= 6, 'wake routine has a broad set of templates');
});

test('tick 推进半小时，进入夜间时居民回家睡觉', async () => {
  const state = town._getState();
  state.gameMinutes = 21 * 60 + 30;
  const resident = town.RESIDENTS[0];
  state.residents[resident.id].location = 'square';
  state.residents[resident.id].energy = 20;
  const hungerBeforeSleep = state.residents[resident.id].hunger;
  await postTick();
  const updated = await (await fetch(`${baseUrl}/api/state`)).json();
  assert.equal(updated.gameTime, '第1天 22:00');
  assert.equal(updated.residents.find((r) => r.id === resident.id).action, 'sleep');
  assert.equal(updated.residents.find((r) => r.id === resident.id).location, resident.home);
  assert.equal(updated.residents.find((r) => r.id === resident.id).energy, 32);
  assert.equal(updated.residents.find((r) => r.id === resident.id).hunger, hungerBeforeSleep + 1);
});
test('模型上下文包含服务端候选行动与可见世界状态', async () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'ning');
  let requestBody;
  const result = await town.requestDecision(resident, town._getState().residents[resident.id], async (_url, options) => {
    requestBody = JSON.parse(options.body);
    const candidates = JSON.parse(requestBody.input).candidates;
    assert.ok(candidates.length > 0);
    assert.ok(candidates.every((candidate) => candidate.id && candidate.action && candidate.target_location));
    assert.ok(JSON.parse(requestBody.input).world.resources);
    return responseFor({ candidate_id: candidates[0].id, say: '', thought: '按当前可选行动决定' });
  });
  assert.equal(result.modelError, null);
  assert.equal(result.decision.candidate_id, JSON.parse(requestBody.input).candidates[0].id);
});

test('模型不能篡改候选行动字段或注入候选之外的交易', async () => {
  const resident = town.RESIDENTS.find((entry) => entry.id === 'mei');
  const own = town._getState().residents[resident.id];
  own.location = 'market'; own.energy = 80; own.coins = 100;
  const result = await town.requestDecision(resident, structuredClone(own), async (_url, options) => {
    const candidates = JSON.parse(JSON.parse(options.body).input).candidates;
    const candidate = candidates.find((entry) => entry.activity.startsWith('buy:'));
    assert.ok(candidate, 'the valid market snapshot exposes at least one feasible purchase');
    return responseFor({ candidate_id: candidate.id, action: candidate.action, target_location: candidate.target_location, activity: candidate.activity, say: '', thought: '做出自己的选择' });
  });
  assert.equal(result.modelError, null);
  assert.ok(result.decision.activity.startsWith('buy:'));
  assert.equal(result.decision.action, 'work');
});

test('模型不能选择候选集之外的行动且回退到本地规则', async () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'ning');
  const result = await town.requestDecision(resident, town._getState().residents[resident.id], async () => responseFor({ candidate_id: 'forged|teleport|moon' }));
  assert.ok(result.modelError);
  assert.notEqual(result.decision.candidate_id, 'forged|teleport|moon');
  assert.ok(town.LOCATIONS.some((location) => location.id === result.decision.target_location));
});
test('清晨唤醒居民并恢复白天决策', async () => {
  let calls = 0;
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 10000, useModelDecisions: true, fetch: async () => {
    calls++;
    return responseFor({ action: 'work', target_location: 'homes' }, 50);
  } });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const state = town._getState();
  state.gameMinutes = 5 * 60 + 30;
  state.residents[town.RESIDENTS[0].id].action = 'sleep';
  const snapshot = await postTick();
  assert.equal(snapshot.gameTime, '第1天 06:00');
  assert.equal(calls, town.RESIDENTS.length);
  assert.equal(snapshot.residents.find((r) => r.id === town.RESIDENTS[0].id).action, 'work');
});

test('旧存档迁移新增天气、状态与近期记忆字段', async () => {
  const legacy = {
    version: 1, tick: 7, gameMinutes: 8 * 60, day: 3, paused: false, speed: 1,
    residents: Object.fromEntries(town.RESIDENTS.map((resident) => [resident.id, {
      location: resident.home, action: 'rest', thought: '旧想法', memory: [], summary: '', relationships: { ...resident.relations },
    }])),
    events: [], daily: { date: new Date().toISOString().slice(0, 10), tokens: 0, calls: 0, pausedByBudget: false }, reports: [],
  };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(legacy));
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100 });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const snapshot = await (await fetch(`${baseUrl}/api/state`)).json();
  assert.equal(snapshot.tick, 7);
  assert.equal(snapshot.weather, '晴');
  assert.equal(snapshot.residents[0].mood, 60);
  assert.equal(snapshot.residents[0].energy, 75);
  assert.deepEqual(snapshot.residents[0].recentActivities, []);
  assert.deepEqual(snapshot.residents[0].relationshipProgress, Object.fromEntries(Object.keys(town.RESIDENTS[0].relations).map((id) => [id, 0])));
});

test('本地决策连续多日变化并产生天气、事件与状态', async () => {
  const state = town._getState();
  state.gameMinutes = 8 * 60;
  const traces = Object.fromEntries(town.RESIDENTS.map((resident) => [resident.id, []]));
  let observedTownEvent = false;
  let observedStructuredEvent = false;
  for (let i = 0; i < 7 * 48; i++) {
    await town.runTick();
    const townEvents = town._getState().events.filter((event) => event.type === 'town');
    observedTownEvent ||= townEvents.length > 0;
    observedStructuredEvent ||= townEvents.some((event) => event.eventId && event.location);
    for (const resident of town.RESIDENTS) {
      const own = state.residents[resident.id];
      traces[resident.id].push(`${own.location}:${own.activity}`);
    }
  }
  const snapshot = town.snapshot();
  assert.ok(observedTownEvent);
  assert.ok(observedStructuredEvent);
  assert.ok(snapshot.residents.every((resident) => resident.recentActivities.length > 0));
  for (const resident of town.RESIDENTS) {
    const days = Array.from({ length: 7 }, (_, day) => traces[resident.id].slice(day * 48, (day + 1) * 48).join('|'));
    assert.ok(new Set(days).size > 1, `${resident.id} should have differing day schedules`);
    assert.ok(new Set(traces[resident.id]).size >= 40, `${resident.id} should perform varied activities`);
  }
});

test('状态字段由需求驱动，个人目标随日期确定', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const own = town._getState().residents[resident.id];
  own.energy = 10; own.hunger = 80; own.social = 20; own.mood = 60;
  const decision = town.fallbackDecision(resident, own, { gameMinutes: 12 * 60, day: 4, weather: '晴', seed: 44, snapshot: { [resident.id]: own } });
  assert.ok(decision.goalActivity);
  assert.ok(['疲惫', '饥饿', '想找人聊聊', '低落', '专注', '愉快', '熟睡', '平稳'].includes(own.status));
});

test('低能量与低落状态会改变本地规则的工作和恢复选择权重', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const base = { location: 'bakery', mood: 60, energy: 70, hunger: 20, social: 20, recentActivities: [] };
  const context = { gameMinutes: 11 * 60, day: 4, weather: '晴', residents: [resident], snapshot: { [resident.id]: { location: 'bakery' } } };
  const rested = { ...base, energy: 12 };
  const well = { ...base };
  const counts = (own) => Array.from({ length: 280 }, (_, seed) => town.fallbackDecision(resident, own, { ...context, seed })).reduce((result, decision) => {
    result[decision.action] = (result[decision.action] || 0) + 1;
    return result;
  }, {});
  const restedCounts = counts(rested);
  const wellCounts = counts(well);
  assert.ok((restedCounts.rest || 0) > (wellCounts.rest || 0), 'low energy should increase restorative decisions');
  assert.ok((restedCounts.work || 0) < (wellCounts.work || 0), 'low energy should reduce work decisions');

  const lowMood = { ...base, mood: 10 };
  const lowMoodCounts = counts(lowMood);
  assert.ok((lowMoodCounts.rest || 0) > (wellCounts.rest || 0), 'low mood should increase restorative decisions');
});

test('饥饿与社交需求分别提高满足对应需求的本地行动机会', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const peer = town.RESIDENTS.find((item) => item.id === 'jun');
  const base = {
    location: 'square', mood: 60, energy: 75, hunger: 15, social: 15,
    inventory: { meal: 2 }, coins: 40, inventoryCapacity: 24,
    relationships: { jun: '熟人' }, relationshipScores: { jun: 30 },
    recentActivities: [], recentSpeech: [], speechHistory: [], skills: {},
  };
  const context = {
    gameMinutes: 12 * 60, day: 4, weather: '晴', residents: [resident, peer],
    snapshot: { mei: { ...base }, jun: { location: 'square', inventory: {}, inventoryCapacity: 24 } },
    world: { farmland: [], resources: {}, market: { inventory: {}, prices: {} }, events: [] },
  };
  const rate = (own, category) => Array.from({ length: 500 }, (_, seed) => town.fallbackDecision(resident, own, { ...context, seed }))
    .filter((decision) => town.activityCategory(decision.action, decision.activity) === category).length;
  const baselineNeeds = rate(base, 'needs');
  const baselineSocial = rate(base, 'social');
  assert.ok(rate({ ...base, hunger: 90 }, 'needs') > baselineNeeds);
  assert.ok(rate({ ...base, social: 95 }, 'social') > baselineSocial);
  assert.ok(rate({ ...base, hunger: 90 }, 'work') < rate(base, 'work'));
});
test('日内时段改变居民去市场、咖啡馆与休闲地点的选择分布', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'jun');
  const own = { location: 'workshop', mood: 60, energy: 70, hunger: 20, social: 20, recentActivities: [] };
  const countDaypartVisits = (gameMinutes) => Array.from({ length: 420 }, (_, seed) => town.fallbackDecision(resident, own, {
    gameMinutes, day: 4, weather: '晴', seed, residents: [resident], snapshot: { [resident.id]: own },
  })).filter((decision) => ['market', 'cafe', 'bakery'].includes(decision.target_location)).length;
  const midday = countDaypartVisits(11 * 60);
  const afternoon = countDaypartVisits(15 * 60);
  assert.ok(midday > afternoon, `midday errands should exceed afternoon visits (${midday} vs ${afternoon})`);
});

test('个人作息窗口让不同职业在不同时间进入工作状态', () => {
  const tao = town.RESIDENTS.find((item) => item.id === 'tao');
  const mei = town.RESIDENTS.find((item) => item.id === 'mei');
  const own = (resident) => ({ location: resident.home, mood: 60, energy: 70, hunger: 20, social: 20, recentActivities: [] });
  const context = (resident, gameMinutes, seed) => ({
    gameMinutes, day: 4, weather: '晴', seed, residents: [resident], snapshot: { [resident.id]: { location: resident.home } },
  });
  const earlyWork = (resident) => Array.from({ length: 500 }, (_, seed) => town.fallbackDecision(resident, own(resident), context(resident, 7 * 60 + 30, seed))).filter((decision) => decision.action === 'work').length;
  const lateWork = (resident) => Array.from({ length: 500 }, (_, seed) => town.fallbackDecision(resident, own(resident), context(resident, 16 * 60, seed))).filter((decision) => decision.action === 'work').length;
  assert.ok(earlyWork(tao) > earlyWork(mei) * 4, 'the early-starting fisher should work more at 07:30');
  assert.ok(lateWork(mei) > lateWork(tao) * 4, 'the later-ending baker should work more at 16:00');
});

test('星期节律改变居民的常去地点分布但不固定行动', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'jun');
  const own = { location: 'workshop', mood: 60, energy: 70, hunger: 20, social: 20, recentActivities: [] };
  const sample = (day) => Array.from({ length: 600 }, (_, seed) => town.fallbackDecision(resident, own, {
    gameMinutes: 18 * 60, day, weather: '晴', seed, residents: [resident], snapshot: { [resident.id]: own },
  }));
  const monday = sample(1);
  const friday = sample(5);
  const focusRate = (decisions, locations) => decisions.filter((decision) => locations.includes(decision.target_location)).length / decisions.length;
  assert.ok(focusRate(monday, ['townhall', 'library']) > focusRate(friday, ['townhall', 'library']), 'Monday should favor civic and learning places');
  assert.ok(focusRate(friday, ['square', 'cafe']) > focusRate(monday, ['square', 'cafe']), 'Friday should favor social places');
  assert.ok(new Set(monday.map((decision) => `${decision.action}:${decision.target_location}:${decision.activity}`)).size > 1, 'weekday rhythm should remain flexible');
});

test('本地对话受关系、情境与近期台词影响且可确定复现', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const peer = town.RESIDENTS.find((item) => item.id === 'jun');
  const own = { location: 'square', mood: 60, social: 100, relationships: { jun: '好友' }, relationshipScores: { jun: 81 }, recentActivities: [], recentSpeech: [], speechHistory: [] };
  const context = { gameMinutes: 12 * 60, day: 3, weather: '晴', seed: 123, residents: [resident, peer], snapshot: { mei: { location: 'square' }, jun: { location: 'square' } } };
  const selected = Array.from({ length: 100 }, (_, seed) => ({ seed, decision: town.fallbackDecision(resident, own, { ...context, seed }) })).find(({ decision }) => decision.action === 'talk');
  assert.ok(selected, 'high social need should eventually produce a conversation');
  const first = selected.decision;
  const repeated = town.fallbackDecision(resident, own, { ...context, seed: selected.seed });
  assert.deepEqual(first, repeated);
  assert.ok(first.say);
  own.speechHistory = [first.say];
  const next = town.fallbackDecision(resident, own, { ...context, seed: selected.seed });
  assert.ok(next.say);
  assert.notEqual(next.say, first.say);
});

test('近期精确地点与活动重复会产生递增冷却，而非只避开上一 tick', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'jun');
  const repeatedChoice = { location: 'workshop', activity: '制作木器' };
  const sample = (recentActivities) => Array.from({ length: 800 }, (_, seed) => town.fallbackDecision(resident, {
    location: 'workshop', mood: 60, energy: 70, hunger: 20, social: 20, recentActivities,
  }, { gameMinutes: 12 * 60, day: 4, weather: '晴', seed, residents: [resident], snapshot: { [resident.id]: { location: 'workshop' } } }));
  const cleanRate = sample([]).filter((decision) => decision.target_location === repeatedChoice.location && decision.activity === repeatedChoice.activity).length;
  const cooledRate = sample(Array.from({ length: 4 }, (_, index) => ({ ...repeatedChoice, day: 4, tick: index })))
    .filter((decision) => decision.target_location === repeatedChoice.location && decision.activity === repeatedChoice.activity).length;
  assert.ok(cleanRate > cooledRate * 3, `a repeatedly used exact choice should cool down (${cleanRate} vs ${cooledRate})`);
});

test('七日模拟审计相邻地点与活动重复率并验证工作子活动多样', async (t) => {
  const state = town._getState();
  state.gameMinutes = 8 * 60;
  const traces = Object.fromEntries(town.RESIDENTS.map((resident) => [resident.id, []]));
  for (let i = 0; i < 7 * 48; i++) {
    await town.runTick();
    for (const resident of town.RESIDENTS) {
      const own = state.residents[resident.id];
      traces[resident.id].push(`${own.location}:${own.activity}`);
    }
  }
  const rates = Object.values(traces).map((trace) => {
    const repeated = trace.slice(1).filter((value, index) => value === trace[index]).length;
    return repeated / (trace.length - 1);
  });
  const meanRepeatRate = rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
  t.diagnostic(`七日相邻重复率：总体 ${(meanRepeatRate * 100).toFixed(2)}%；各居民 ${rates.map((rate, index) => `${town.RESIDENTS[index].id} ${(rate * 100).toFixed(1)}%`).join('，')}`);
  assert.ok(meanRepeatRate < 0.30, `mean adjacent repetition ${(meanRepeatRate * 100).toFixed(1)}% should stay below 30%`);
  for (const resident of town.RESIDENTS.filter((item) => item.job !== '学生')) {
    const workActivities = new Set(traces[resident.id].filter((entry) => entry.startsWith(`${resident.workplace}:`)).map((entry) => entry.slice(resident.workplace.length + 1)));
    assert.ok(workActivities.size >= 4, `${resident.id} should show several workplace sub-activities`);
  }
});

test('社交需求会把对话安排到快照中确有居民的地点', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const peer = town.RESIDENTS.find((item) => item.id === 'jun');
  const own = { location: 'homes', mood: 60, social: 100, energy: 70, hunger: 20, recentActivities: [] };
  const context = {
    gameMinutes: 13 * 60,
    day: 3,
    weather: '晴',
    residents: [resident, peer],
    snapshot: { [resident.id]: { location: 'homes' }, [peer.id]: { location: 'library' } },
  };
  const decisions = Array.from({ length: 100 }, (_, seed) => town.fallbackDecision(resident, own, { ...context, seed }));
  const conversations = decisions.filter((decision) => decision.action === 'talk');
  assert.ok(conversations.length > 0, 'high social need should produce conversation choices');
  for (const decision of conversations) {
    assert.equal(decision.target_location, 'library');
    assert.equal(decision.target_resident, peer.id);
  }
});

test('关系更亲近的同伴地点更容易成为社交目标', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const familiar = town.RESIDENTS.find((item) => item.id === 'jun');
  const closeFriend = town.RESIDENTS.find((item) => item.id === 'an');
  const own = { location: 'homes', mood: 60, social: 100, energy: 70, hunger: 20, relationships: { [familiar.id]: '初识', [closeFriend.id]: '好友' }, relationshipScores: { [familiar.id]: 5, [closeFriend.id]: 85 }, recentActivities: [] };
  const residents = [resident, familiar, closeFriend];
  const snapshot = { [resident.id]: { location: 'homes' }, [familiar.id]: { location: 'library' }, [closeFriend.id]: { location: 'square' } };
  const choices = Array.from({ length: 600 }, (_, seed) => town.fallbackDecision(resident, own, {
    gameMinutes: 13 * 60, day: 4, weather: '晴', seed, residents, snapshot,
  })).filter((decision) => decision.action === 'talk');
  const friendVisits = choices.filter((decision) => decision.target_location === 'square').length;
  const familiarVisits = choices.filter((decision) => decision.target_location === 'library').length;
  assert.ok(friendVisits > familiarVisits, `close-friend location should be preferred (${friendVisits} vs ${familiarVisits})`);
});

test('睡眠子活动按半小时 tick 变化而不固定重复整小时', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const activities = Array.from({ length: 8 }, (_, tick) => town.fallbackDecision(resident, {
    location: resident.home, recentActivities: [],
  }, { gameMinutes: 23 * 60 + 30, day: 4, seed: tick }).activity);
  for (let index = 1; index < activities.length; index += 1) {
    assert.notEqual(activities[index], activities[index - 1], `sleep activity repeated at tick ${index}`);
  }
  assert.ok(new Set(activities).size >= 3, 'sleep should cycle through several restful states');
});

test('工作子活动、多样睡眠与星期事件都会进入可重复的行为轨迹', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const own = { location: 'homes', mood: 60, energy: 70, hunger: 20, social: 35, recentActivities: [], activeEvent: { id: 'market-day', day: 4, location: 'square' } };
  const snapshot = Object.fromEntries(town.RESIDENTS.map((item) => [item.id, { location: 'homes' }]));
  const eventChoices = new Set(Array.from({ length: 100 }, (_, seed) => town.fallbackDecision(resident, own, { gameMinutes: 12 * 60, day: 4, weather: '晴', seed, snapshot, residents: town.RESIDENTS })).filter((decision) => decision.target_location === 'square').map((decision) => decision.activity));
  assert.ok(eventChoices.size > 0, 'active town event should sometimes attract a resident');

  const weatherChoices = new Set(Array.from({ length: 100 }, (_, seed) => {
    const sunny = town.fallbackDecision(resident, own, { gameMinutes: 12 * 60, day: 4, weather: '晴', seed });
    const rainy = town.fallbackDecision(resident, own, { gameMinutes: 12 * 60, day: 4, weather: '雨', seed });
    return `${sunny.target_location}:${sunny.activity}|${rainy.target_location}:${rainy.activity}`;
  }));
  assert.ok(weatherChoices.size > 1, 'weather should influence weighted activity choices');

  const sleeping = new Set(Array.from({ length: 7 }, (_, day) => town.fallbackDecision(resident, own, { gameMinutes: 23 * 60, day, seed: day }).activity));
  assert.ok(sleeping.size > 1, 'night activity should not be one fixed label');
});

test('跨午夜生成前一日小镇日报并写入日志', async () => {
  const state = town._getState();
  state.gameMinutes = 23 * 60 + 30;
  state.residents[town.RESIDENTS[0].id].action = 'sleep';
  state.events.push({ id: 'yesterday-event', day: 1, type: 'speech', text: '昨日有居民聊天' });
  const snapshot = await postTick();
  assert.equal(snapshot.day, 2);
  assert.equal(snapshot.reports[0].day, 1);
  assert.match(snapshot.reports[0].text, /第2天/);
  assert.match(snapshot.reports[0].text, /昨天共发生 1 件/);
  const log = fs.readFileSync(path.join(tempDir, 'logs', `${new Date().toISOString().slice(0, 10)}.md`), 'utf8');
  assert.match(log, /小镇日报/);
});

test('status labels translate internal actions and goals advance by real action category', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  assert.equal(town.activityLabel('buy:bean_seed:1'), '购买豆种（1份）');
  assert.equal(town.activityLabel('gift:jun:meal'), '准备送给陈峻的礼物');
  assert.equal(town.goalMatchesActivity('找人聊天', { action: 'talk', activity: '闲聊近况', target_resident: 'jun' }), true);
  assert.equal(town.goalMatchesActivity('找人聊天', { action: 'talk', activity: '闲聊近况', target_resident: null }), false);
  assert.equal(town.goalMatchesActivity('吃点东西', { action: 'work', activity: '备课' }), false);
  assert.equal(town.goalMatchesActivity(`从事${resident.job}工作`, { action: 'work', activity: '完成工作', target_location: resident.workplace }, resident), true);
  assert.equal(town.goalMatchesActivity(`从事${resident.job}工作`, { action: 'work', activity: '完成工作', target_location: 'market' }, resident), false);
  assert.equal(town.goalMatchesActivity(`从事${resident.job}工作`, { action: 'work', activity: '完成工作', target_location: resident.workplace }, resident, 'market'), false, '工作目标必须在真实工作地点结算');
  assert.equal(town.goalMatchesActivity('找时间喝咖啡', { action: 'work', activity: '找时间喝咖啡' }), true);
});

test('generated dialogue uses relevant time and weather and translates internal actions', () => {
  const mei = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const jun = town.RESIDENTS.find((resident) => resident.id === 'jun');
  const own = { location: 'square', mood: 60, social: 100, relationshipScores: { jun: 40 }, speechHistory: [] };
  const context = { gameMinutes: 12 * 60, day: 2, weather: '晴', seed: 'consistency-dialogue', recentDialogue: [] };
  const speech = town.dialogueFor(mei, jun, own, { action: 'talk', activity: 'buy:bean_seed:1', target_location: 'square' }, context);
  assert.match(speech, /豆种|明亮的天色|安排|小发现|镇上的变化|手头的进展|新念头|路上的见闻|计划|珍惜的时刻|读到的内容|烦恼|技巧|晴朗的光线|户外/);
  assert.doesNotMatch(speech, /buy:|夕阳|雨声|清晨|午餐之前/);
  const rainySpeeches = Array.from({ length: 30 }, (_, seed) => town.dialogueFor(mei, jun, { ...own, speechHistory: [speech] }, { action: 'talk', activity: '聊天', target_location: 'square' }, { ...context, weather: '雨', gameMinutes: 21 * 60, seed: `rainy-night-${seed}` }));
  assert.ok(rainySpeeches.some((line) => /雨声|屋檐下|潮湿的空气/.test(line)));
  for (const rainy of rainySpeeches) assert.doesNotMatch(rainy, /明亮的天色|晴朗的光线|清晨|上午|午餐之前/);
});


test('model conversation speech cannot claim an unrelated settled action', async () => {
  const state = town._getState();
  state.gameMinutes = 12 * 60;
  state.weather = '晴';
  state.residents.mei.location = 'square';
  state.residents.jun.location = 'square';

  const mei = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  const rejectedClaims = [
    '我刚买了豆种，今天还卖出几条鱼。',
    '我已经把田里的作物收获了，收成真不错。',
    '刚才我把一份礼物送给了邻居。',
    '我给了邻居一份礼物，大家都很开心。',
    '我刚钓到一条鱼，晚餐有着落了。',
    '今天捡到了几颗野莓。',
    '刚砍下几根木料，准备带回去。',
    '我挖到了一些矿石，收获不错。',
    '刚才给菜地浇过水，叶子精神多了。',
    '我今天种下了几颗萝卜种子。',
    '豆角都成熟了，得找时间收起来。',
    '刚摘了些菜，准备做顿饭。',
    '收了几颗萝卜，个头还不错。',
    '我把木头做成了一根新钓竿。',
    '刚修好锄头，明天就能下地了。',
    '把材料合成了几块木板。',
    '我拼好了一个灯笼，晚上可以用。',
    '把木料加工成工具了。',
    '我组装了一把新锄头。',
    '我找到了一条近路，回家更快了。',
    '刚才探明了通往遗迹的小径。',
    '我摸到了附近的路标，终于知道怎么走。',
  ];
  for (const say of rejectedClaims) {
    assert.equal(town.speechForSettledDecision(
      mei,
      { action: 'talk', target_resident: 'jun', activity: '找人聊天', say },
      own,
    ), '', `contradictory generated speech should be discarded: ${say}`);
  }
  assert.equal(town.speechForSettledDecision(
    mei,
    { action: 'talk', target_resident: 'jun', activity: '找人聊天', say: '以后想添些豆种。' },
    own,
  ), '以后想添些豆种。', 'non-claiming plans remain valid conversation topics');
});

test('model narrative is filtered against the actual clock and weather before publication', async () => {
  assert.equal(town.cleanNarrativeForContext('清晨听着雨声开始一天。', 160, '晴', 12 * 60), '');
  assert.equal(town.cleanNarrativeForContext('下午看着飘雪的街道。', 160, '晴', 12 * 60), '');
  assert.equal(town.cleanNarrativeForContext('夜色降临，今天的工作结束了。', 160, '晴', 12 * 60), '');
  assert.equal(town.cleanNarrativeForContext('午后把手头的事情做好。', 160, '晴', 12 * 60), '午后把手头的事情做好。');

  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({
    action: 'talk', target_location: 'square', target_resident: 'jun', say: '清晨听着雨声开始一天。', thought: '夕阳照着下雨的街道。',
  }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  const own = state.residents.mei;
  state.gameMinutes = 12 * 60;
  state.weather = '晴';
  own.location = 'square';
  own.inventory = {};
  state.residents.jun.location = 'square';
  state.residents.jun.inventory = {};
  await town.runTick(async () => responseFor({ action: 'talk', target_location: 'square', target_resident: 'jun', say: '清晨听着雨声开始一天。', thought: '夕阳照着下雨的街道。' }));
  assert.doesNotMatch(own.thought, /夕阳|下雨/);
  assert.doesNotMatch(own.recentSpeech.at(-1) || '', /清晨|雨声/);
});
test('同一句台词不会在小镇近期对话中重复', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100, useModelDecisions: false });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  state.gameMinutes = 12 * 60;
  state.recentDialogue = [{ text: '陈峻，今天的晴让你想到什么？' }];
  const mei = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const jun = town.RESIDENTS.find((resident) => resident.id === 'jun');
  const own = state.residents[mei.id];
  own.location = 'square'; own.social = 100; own.relationshipScores = { jun: 81 }; own.relationships = { jun: '好友' };
  const context = { gameMinutes: 12 * 60, day: 3, weather: '晴', seed: 123, residents: [mei, jun], snapshot: { mei: { location: 'square' }, jun: { location: 'square' } }, recentDialogue: state.recentDialogue };
  const decision = town.fallbackDecision(mei, own, context);
  assert.notEqual(decision.say, state.recentDialogue[0].text);
});

test('对话互动会推进双方关系等级并写入双方记忆', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({ action: 'talk', target_location: 'square', target_resident: 'jun', say: '最近过得怎么样？' }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  state.gameMinutes = 12 * 60;
  const mei = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const jun = town.RESIDENTS.find((resident) => resident.id === 'jun');
  state.residents[mei.id].location = 'square';
  state.residents[jun.id].location = 'square';
  state.residents[mei.id].relationshipScores ||= {};
  state.residents[mei.id].relationshipScores[jun.id] = 69;
  state.residents[mei.id].relationships[jun.id] = '熟人';
  state.residents[jun.id].relationshipScores[mei.id] = 49;
  state.residents[jun.id].relationships[mei.id] = '初识';
  // Keep this test focused on conversation; gift actions are now autonomous candidates.
  state.residents[mei.id].inventory = {};
  state.residents[jun.id].inventory = {};
  state.residents[mei.id].skills.social = 100;
  state.residents[jun.id].skills.social = 50;
  const meiBefore = state.residents[mei.id].relationshipScores[jun.id];
  const junBefore = state.residents[jun.id].relationshipScores[mei.id];
  await town.runTick(async () => responseFor({ action: 'talk', target_location: 'square', target_resident: 'jun', say: '最近过得怎么样？' }));
  const updated = town._getState();
  assert.equal(updated.residents[mei.id].relationshipScores[jun.id], meiBefore + 4, 'the initiating resident applies their social proficiency');
  assert.equal(updated.residents[mei.id].lastTalkTick, updated.tick, 'the speaker records the settled conversation tick');
  assert.equal(updated.residents[jun.id].lastTalkTick, updated.tick, 'the listener records the settled conversation tick');
  assert.equal(updated.residents[mei.id].relationships[jun.id], '好友');
  assert.equal(updated.residents[jun.id].relationshipScores[mei.id], junBefore + 3, 'the listener also applies their own social proficiency');
  assert.equal(updated.residents[mei.id].mood, 63.7, 'maximum social mastery makes the settled conversation restorative');
  assert.equal(updated.residents[jun.id].mood, 62.7, 'listener mood uses their own social proficiency');
  assert.equal(updated.residents[mei.id].skills.social, 100, 'social practice remains capped');
  assert.ok(updated.residents[jun.id].skills.social >= 51, 'the listener earns social practice for settled conversations');
  assert.equal(updated.residents[mei.id].relationshipHistory.find((entry) => entry.type === 'conversation' && entry.resident === jun.id)?.delta, 4);
  assert.equal(updated.residents[jun.id].relationshipHistory.find((entry) => entry.type === 'conversation' && entry.resident === mei.id)?.delta, 3);
  assert.ok(updated.residents[mei.id].relationshipHistory.some((entry) => entry.resident === jun.id));
  assert.ok(updated.residents[jun.id].memory.some((entry) => entry.type === 'relationship' && entry.source === mei.id));
  assert.equal(updated.residents[jun.id].memory.filter((entry) => entry.type === 'conversation' && entry.source === mei.id).length, 1, 'explicit talk should not also be replayed as an ambient encounter');
  assert.equal(updated.residents[mei.id].relationshipProgress[jun.id], 1, 'explicit talk should advance relationship progress once');
  assert.equal(updated.residents[jun.id].relationshipProgress[mei.id], 1, 'explicit talk should advance the listener once');
  assert.equal(updated.residents[mei.id].relationshipHistory.filter((entry) => entry.type === 'conversation' && entry.resident === jun.id).length, 1, 'explicit talk should add one history record');
  assert.ok(updated.events.some((entry) => entry.type === 'conversation' && entry.text.includes('最近过得怎么样？')), 'the explicit line should be published');
});

test('目标进度仅由匹配并成功结算的行动推进', () => {
  const mei = town.RESIDENTS.find((resident) => resident.id === 'mei');
  assert.equal(town.goalProgressFor('照顾自己的状态', { action: 'rest', activity: '休息' }, mei, 'homes'), false);
  assert.equal(town.goalProgressFor('照顾自己的状态', { action: 'rest', activity: '吃点东西' }, mei, 'homes'), true);
  assert.equal(town.goalProgressFor('找人聊天', { action: 'talk', activity: '找人聊天', target_resident: 'jun' }, mei, 'square'), true);
  assert.equal(town.goalProgressFor('从事面包师工作', { action: 'work', activity: '烤面包', target_location: 'bakery' }, mei, 'bakery'), true);
  assert.equal(town.goalProgressFor('从事面包师工作', { action: 'work', activity: '烤面包', target_location: 'market' }, mei, 'market'), false);
});

test('goal progress scales with completed action duration and stays bounded', () => {
  assert.equal(town.goalProgressGain(5), 10);
  assert.equal(town.goalProgressGain(30), 10);
  assert.equal(town.goalProgressGain(45), 20);
  assert.equal(town.goalProgressGain(60), 20);
  assert.equal(town.goalProgressGain(0), 0);
  assert.equal(town.goalProgressGain(Infinity), 0);
});

test('daily goal progress advances by real settled work duration', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  state.gameMinutes = 10 * 60;
  const own = state.residents.jun;
  own.location = 'workshop';
  own.goal = '完成一项工作进度';
  own.goalActivity = '从事木匠工作';
  own.goalProgress = 0;
  await town.runTick();
  assert.equal(own.goalProgress, 10, 'one settled 30-minute workplace action advances ten points');
});
test('daily goal completion rewards once, clamps progress, and ignores failed duration', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'jun');
  const own = state.residents.jun;
  own.goal = '完成一项工作进度';
  own.goalActivity = '从事木匠工作';
  own.goalProgress = 90;
  own.goalCompletedDay = null;
  own.coins = 20;
  own.mood = 60;
  assert.equal(town.advanceDailyGoal(own, def, own.goalActivity,
    { action: 'work', activity: '完成工作', target_location: def.workplace }, def.workplace, 30), true);
  assert.equal(own.goalProgress, 100);
  assert.equal(own.coins, 25);
  assert.equal(own.mood, 64);
  assert.equal(own.goalCompletedDay, state.day);
  assert.equal(town.advanceDailyGoal(own, def, own.goalActivity,
    { action: 'work', activity: '完成工作', target_location: def.workplace }, def.workplace, 30), false);
  assert.equal(own.coins, 25, 'goal completion reward is issued only once per day');
  own.goalProgress = 99;
  assert.equal(town.advanceDailyGoal(own, def, own.goalActivity,
    { action: 'work', activity: '完成工作', target_location: def.workplace }, def.workplace, 0), false);
  assert.equal(own.goalProgress, 99, 'invalid duration cannot grant progress or rewards');
});

test('活动事件在居民已到场时仍产生具体子活动', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const own = { location: 'bakery', mood: 60, energy: 70, hunger: 20, social: 35, recentActivities: [], activeEvent: { id: 'bakery-sharing', day: 4, location: 'bakery' } };
  const snapshot = { [resident.id]: own };
  const decisions = Array.from({ length: 120 }, (_, seed) => town.fallbackDecision(resident, own, {
    gameMinutes: 12 * 60, day: 4, weather: '晴', seed, snapshot, residents: [resident],
  }));
  assert.ok(decisions.some((decision) => decision.target_location === 'bakery' && decision.activity === '招待客人'), 'an on-site event should remain actionable');
});


test('本地对话在百句窗口内保持低重复率', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const peer = town.RESIDENTS.find((item) => item.id === 'jun');
  const own = { location: 'square', mood: 60, social: 100, relationships: { jun: '好友' }, relationshipScores: { jun: 81 }, recentActivities: [], recentSpeech: [], speechHistory: [] };
  const lines = [];
  for (let seed = 0; seed < 1000 && lines.length < 100; seed += 1) {
    const decision = town.fallbackDecision(resident, own, { gameMinutes: 12 * 60, day: 3, weather: seed % 2 ? '雨' : '晴', seed, residents: [resident, peer], snapshot: { mei: { location: 'square' }, jun: { location: 'square' } }, recentDialogue: [] });
    if (!decision.say) continue;
    lines.push(decision.say);
    own.speechHistory.push(decision.say);
  }
  const repeats = lines.length - new Set(lines).size;
  assert.equal(lines.length, 100);
  assert.ok(repeats / lines.length < 0.1, `dialogue repetition ${(repeats / lines.length * 100).toFixed(1)}% should stay below 10%`);
});

test('连续重复的外部决策由本地规则打破，且正常决策仍被接受', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({ action: 'work', target_location: 'workshop', activity: '反复打磨同一件木器', say: '', thought: '继续工作' }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const state = town._getState();
  state.gameMinutes = 11 * 60;
  const jun = town.RESIDENTS.find((resident) => resident.id === 'jun');
  const own = state.residents[jun.id];
  own.location = 'workshop';
  own.recentActivities = [{ day: state.day, tick: state.tick, location: 'workshop', activity: '反复打磨同一件木器' }];
  await town.runTick(async () => responseFor({ action: 'work', target_location: 'workshop', activity: '反复打磨同一件木器', say: '', thought: '继续工作' }));
  assert.notEqual(own.activity, '反复打磨同一件木器', 'an exact activity/location repeat should fall back to a varied local choice');
  assert.equal(own.location, 'workshop');
});

test('公开居民状态把内部行动编码转成人话并保留调试编码', async () => {
  const state = town._getState();
  const mei = state.residents.mei;
  mei.location = 'market';
  mei.action = 'work';
  mei.activity = 'buy:bean_seed:1';
  mei.lastAction = { day: state.day, tick: state.tick, action: 'work', activity: 'gift:jun:meal', location: 'market', durationMinutes: 15, energyCost: 2, category: 'social' };
  const view = town.snapshot();
  const resident = view.residents.find((entry) => entry.id === 'mei');
  assert.equal(resident.activity, '购买豆种（1份）');
  assert.equal(resident.activityCode, 'buy:bean_seed:1');
  assert.equal(resident.lastAction.activity, '准备送给陈峻的礼物');
  assert.equal(resident.lastAction.activityCode, 'gift:jun:meal');
});

test('结算模型行动时过滤内部指令台词并生成可读内心想法', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({ action: 'work', target_location: 'market', activity: 'buy:bean_seed:1', say: 'buy:bean_seed:1', thought: 'gift:jun:meal' }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'market'; own.coins = 100; own.inventory = {};
  state.market.inventory.bean_seed = 2;
  await town.runTick(async () => responseFor({ action: 'work', target_location: 'market', activity: 'buy:bean_seed:1', say: 'buy:bean_seed:1', thought: 'gift:jun:meal' }));
  assert.doesNotMatch(own.thought, /buy:|gift:/);
  assert.equal(own.recentSpeech.length, 0);
});

test('系统行动结算失败时公开状态回落到休息而不谎报交易', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({
    action: 'work', target_location: 'market', activity: 'buy:bean_seed:1', thought: '去买豆种。',
  }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const own = town._getState().residents.mei;
  own.location = 'market';
  own.coins = 0;
  own.inventory = {};
  town._getState().market.inventory.bean_seed = 0;
  await town.runTick(async () => responseFor({
    action: 'work', target_location: 'market', activity: 'buy:bean_seed:1', thought: '去买豆种。',
  }));

  assert.equal(own.action, 'rest');
  assert.equal(own.activity, '休息');
  assert.match(own.status, /放松|平稳/);
  assert.doesNotMatch(own.thought, /买豆种/);
  assert.equal(own.inventory.bean_seed, undefined);
});
test('过期系统行动不会把居民瞬移到候选旧地点', async () => {
  await closeServer();
  const previousKey = process.env.TOWN_API_KEY;
  process.env.TOWN_API_KEY = 'test-only-placeholder';
  let own;
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  own = town._getState().residents.mei;
  own.location = 'market';
  own.coins = 100;
  own.inventory = {};
  town._getState().market.inventory.bean_seed = 2;
  await town.runTick(async () => {
    own.location = 'cafe';
    own.coins = 0;
    return responseFor({ action: 'work', target_location: 'market', activity: 'buy:bean_seed:1', thought: '去买豆种。' });
  });
  if (previousKey === undefined) delete process.env.TOWN_API_KEY;
  else process.env.TOWN_API_KEY = previousKey;

  assert.equal(own.location, 'cafe');
  assert.equal(own.action, 'rest');
  assert.equal(own.inventory.bean_seed, undefined);
  assert.equal(town._getState().market.inventory.bean_seed, 2);
});

test('stale talk decisions cannot teleport speakers or award relationship progress', async () => {
  await closeServer();
  const previousKey = process.env.TOWN_API_KEY;
  process.env.TOWN_API_KEY = 'test-only-placeholder';
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const state = town._getState();
  const speaker = state.residents.mei;
  const listener = state.residents.jun;
  speaker.location = 'square';
  listener.location = 'square';
  speaker.relationshipProgress.jun = 0;
  listener.relationshipProgress.mei = 0;
  await town.runTick(async () => {
    listener.location = 'cafe';
    return responseFor({ action: 'talk', target_location: 'square', target_resident: 'jun', activity: '找人聊天', say: '聊聊近况吧。', thought: '和陈峻聊几句。' });
  });
  if (previousKey === undefined) delete process.env.TOWN_API_KEY;
  else process.env.TOWN_API_KEY = previousKey;

  assert.equal(speaker.location, 'square');
  assert.equal(speaker.action, 'rest');
  assert.equal(speaker.relationshipProgress.jun, 0);
  assert.equal(listener.relationshipProgress.mei, 0);
  assert.equal(state.recentDialogue.some((entry) => entry.speaker === 'mei' && entry.target === 'jun'), false);
});

test('model output cannot replace a daily goal or claim progress for an invented goal', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({
    action: 'work', target_location: 'workshop', activity: '整理木料',
    goal: '完成整理木料', goalActivity: '整理木料',
  }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const state = town._getState();
  const resident = state.residents.jun;
  resident.location = 'workshop';
  resident.goal = '今天去河边散步';
  resident.goalActivity = '探索河岸';
  resident.goalProgress = 0;
  await town.runTick(async () => responseFor({
    action: 'work', target_location: 'workshop', activity: '整理木料',
    goal: '完成整理木料', goalActivity: '整理木料',
  }));

  assert.equal(resident.goal, '今天去河边散步');
  assert.equal(resident.goalActivity, '探索河岸');
  assert.equal(resident.goalProgress, 0, 'model-authored goal must not self-validate progress');
});

test('settled concrete workplace work records career-adjusted duration', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  const resident = state.residents.mei;
  resident.location = 'bakery';
  resident.skills.crafting = 100;
  resident.energy = 80;
  resident.recentActivities = [];
  state.gameMinutes = 10 * 60;
  await town.runTick();
  assert.equal(resident.location, 'bakery');
  assert.equal(resident.action, 'work');
  assert.ok(['从事面包师工作', '烤面包', '准备明日食材', '招待客人', '清洁烤炉'].includes(resident.lastAction.activity));
  assert.equal(resident.lastAction.durationMinutes, 24);
  assert.equal(resident.activityLog.at(-1).activity, resident.lastAction.activity);
});

test('narrative time filters use narrow clock bands instead of allowing stale dayparts', () => {
  const fits = (text, hour) => town.narrativeContextFits(text, '晴', hour * 60);
  assert.equal(fits('上午继续处理手头的工作。', 10), true);
  assert.equal(fits('午后稍作休息再出发。', 10), false);
  assert.equal(fits('午餐之前把安排确认好。', 11), true);
  assert.equal(fits('午餐之前把安排确认好。', 12), false);
  assert.equal(fits('下午继续整理工作。', 14), true);
  assert.equal(fits('傍晚去广场走走。', 17), true);
  assert.equal(fits('夕阳下慢慢回家。', 18), false);
  assert.equal(fits('夜色里收拾工具。', 20), true);
  assert.equal(fits('晚上收拾工具。', 0), true, 'late-evening language remains valid just after midnight');
  assert.equal(fits('夜色里收拾工具。', 1), true, 'time checks respect the repeating game clock');
  assert.equal(fits('晚上收拾工具。', 5), false, 'the overnight wrap does not extend into dawn');
  assert.equal(fits('深夜终于安静下来。', 20), false);
  assert.equal(fits('深夜终于安静下来。', 22), true);
  assert.equal(fits('傍晚还没到就出门。', 22), false);
});

test('状态文案与实际行动地点保持一致', async () => {
  const state = town._getState();
  const qing = state.residents.qing;
  qing.location = 'school'; qing.action = 'work'; qing.activity = '上课';
  const resident = town.snapshot().residents.find((entry) => entry.id === 'qing');
  assert.equal(resident.currentLocation, '学校');
  assert.equal(resident.activity, '上课');
  assert.notEqual(resident.currentLocation, '市场');
});

test('public repair replaces narrative that describes a rejected workplace action', () => {
  const state = town._getState();
  const qing = state.residents.qing;
  qing.location = 'market';
  qing.action = 'rest';
  qing.activity = '休息';
  qing.thought = '我正在学校给孩子上课。';
  qing.lastAction = { day: state.day, tick: state.tick, action: 'work', activity: '上课', location: 'school', durationMinutes: 30, energyCost: 4, category: 'work' };

  const resident = town.snapshot().residents.find((entry) => entry.id === 'qing');
  assert.equal(resident.currentLocation, '市场');
  assert.equal(resident.action, 'rest');
  assert.equal(resident.activity, '休息');
  assert.equal(resident.lastAction.action, 'rest');
  assert.doesNotMatch(resident.thought, /学校|上课/);
  assert.match(resident.thought, /歇口气|放松|休息/);
});

test('public narrative is refreshed when only the last action is repaired', () => {
  const state = town._getState();
  const qing = state.residents.qing;
  qing.location = 'market';
  qing.action = 'rest';
  qing.activity = '休息';
  qing.thought = '我正在学校给孩子上课。';
  qing.lastAction = { day: state.day, tick: state.tick, action: 'work', activity: '上课', location: 'school', durationMinutes: 30, energyCost: 4, category: 'work' };

  const resident = town.snapshot().residents.find((entry) => entry.id === 'qing');
  assert.equal(resident.action, 'rest');
  assert.equal(resident.lastAction.action, 'rest');
  assert.doesNotMatch(resident.thought, /学校|上课/);
});

test('public narrative is refreshed when saved text conflicts with settled action category', () => {
  const state = town._getState();
  const qing = state.residents.qing;
  qing.location = 'market';
  qing.action = 'rest';
  qing.activity = '休息';
  qing.thought = '我正在市场买种子，今天要把交易办好。';

  const resident = town.snapshot().residents.find((entry) => entry.id === 'qing');
  assert.doesNotMatch(resident.thought, /买种子|交易/);
  assert.match(resident.thought, /歇口气|放松|休息/);
});

test('public narrative rejects conversational purchase and sale claims during unrelated actions', () => {
  const state = town._getState();
  const qing = state.residents.qing;
  qing.location = 'market';
  qing.action = 'rest';
  qing.activity = '休息';

  for (const thought of ['我想买点种子，之后再歇会儿。', '刚卖出几条鱼，正好休息一下。', '今天先买入一些材料再说。']) {
    qing.thought = thought;
    const resident = town.snapshot().residents.find((entry) => entry.id === 'qing');
    assert.notEqual(resident.thought, thought, `conflicting narrative should be replaced: ${thought}`);
    assert.doesNotMatch(resident.thought, /买点种子|卖出几条鱼|买入一些材料/);
  }
});

test('public narrative is refreshed when saved text conflicts with current weather, time, or location', () => {
  const state = town._getState();
  const qing = state.residents.qing;
  qing.location = 'market';
  qing.action = 'rest';
  qing.activity = '休息';
  state.weather = '晴';
  state.gameMinutes = 14 * 60;
  qing.thought = '我在河边听着雨声，等会儿看夕阳。';

  const resident = town.snapshot().residents.find((entry) => entry.id === 'qing');
  assert.doesNotMatch(resident.thought, /河边|雨声|夕阳/);
  assert.ok(town.narrativeContextFits(resident.thought, state.weather, state.gameMinutes));
  assert.ok(town.narrativeFitsSettledLocation(resident.thought, qing.location));
});

test('动作地点与职业目标不一致时拒绝冒称工作或上课', () => {
  const state = town._getState();
  const qing = state.residents.qing;
  qing.location = 'market';
  qing.action = 'work';
  qing.activity = '上课';
  qing.status = '专注';
  qing.goal = '完成一项工作进度';
  qing.goalActivity = '上课学习';
  qing.goalProgress = 0;
  qing.lastAction = { day: state.day, tick: state.tick, action: 'work', activity: '上课', location: 'school', durationMinutes: 30, energyCost: 4, category: 'work' };
  const resident = town.snapshot().residents.find((entry) => entry.id === 'qing');
  assert.equal(resident.currentLocation, '市场');
  assert.equal(resident.action, 'rest');
  assert.equal(resident.activity, '休息');
  assert.equal(resident.status, '放松中');
  assert.equal(resident.lastAction.action, 'rest');
  assert.equal(resident.lastAction.activity, '休息');
  assert.equal(resident.goalActivity, '上课学习');
  assert.equal(resident.goalProgress, 0);
});

test('模型不能把候选之外的职业活动伪装成工作目标', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({
    action: 'work', target_location: 'market', activity: '上课学习', thought: '我在学校上课。',
  }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  const resident = state.residents.qing;
  state.gameMinutes = 12 * 60;
  resident.location = 'market';
  resident.goal = '完成一项工作进度';
  resident.goalActivity = '上课学习';
  resident.goalProgress = 0;
  await town.runTick(async () => responseFor({ action: 'work', target_location: 'market', activity: '上课学习', thought: '我在学校上课。' }));
  assert.equal(resident.location, 'market');
  assert.equal(resident.goalProgress, 0);
  assert.doesNotMatch(resident.thought, /学校上课/);
  assert.notEqual(resident.lastAction?.location, 'school');
});
test('后备内心文案避开居民最近已经看过的同一句', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  const first = town.activityNarrative(def, own, 'work', '整理摊位', '晴', state.day, 1);
  own.thought = first;
  own.memory = [{ type: 'thought', text: first }];
  const next = town.freshActivityNarrative(def, own, 'work', '整理摊位', '晴', state.day, 1);
  assert.notEqual(next, first);
});

test('后备内心文案跨近期记忆窗口轮换且持续贴合已结算活动', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.action = 'work';
  own.activity = '整理摊位';
  own.location = 'market';
  own.memory = [];
  own.thought = '';
  const seen = new Set();
  for (let tick = 0; tick < 36; tick += 1) {
    const line = town.freshActivityNarrative(def, own, own.action, own.activity, '晴', state.day, tick);
    assert.ok(!own.memory.some((entry) => entry?.type === 'thought' && entry.text === line), 'fresh fallback avoids recent memory');
    assert.ok(town.narrativeFitsSettledAction(line, own.action, own.activity), 'fallback matches the settled action');
    assert.ok(town.narrativeFitsSettledLocation(line, own.location), 'fallback does not contradict the resident location');
    seen.add(line);
    own.thought = line;
    own.memory.push({ type: 'thought', text: line });
    own.memory = own.memory.slice(-8);
  }
  assert.ok(seen.size >= 8, 'activity fallback has a broad rotation pool');
});
test('模型内心文案也避开居民最近已经看过的同一句', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({
    action: 'work', target_location: 'market', activity: '整理摊位', thought: '今天把手头的事情稳稳做好。',
  }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  const resident = state.residents.qing;
  resident.location = 'market';
  resident.energy = 80;
  resident.hunger = 20;
  resident.thought = '今天把手头的事情稳稳做好。';
  resident.memory = [{ type: 'thought', text: resident.thought }];
  state.gameMinutes = 12 * 60;
  await town.runTick(async () => responseFor({ action: 'work', target_location: 'market', activity: '整理摊位', thought: resident.thought }));
  assert.notEqual(resident.thought, '今天把手头的事情稳稳做好。');
});

test('resident narrative naming a different place falls back to the settled activity', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({
    action: 'work', target_location: 'market', activity: '整理摊位', thought: '我在学校准备今天的课程。',
  }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  const resident = state.residents.qing;
  resident.location = 'market';
  resident.energy = 80;
  resident.hunger = 20;
  state.gameMinutes = 12 * 60;
  await town.runTick(async () => responseFor({ action: 'work', target_location: 'market', activity: '整理摊位', thought: '我在学校准备今天的课程。' }));
  assert.equal(resident.location, 'market');
  assert.equal(resident.activity, '整理摊位');
  assert.doesNotMatch(resident.thought, /学校/);
  assert.match(resident.thought, /整理摊位/);
  const latestThought = resident.memory.filter((entry) => entry.type === 'thought').at(-1);
  assert.ok(latestThought);
  assert.equal(latestThought.text, resident.thought, 'memory should record the settled, filtered narrative rather than raw model text');
  assert.doesNotMatch(latestThought.text, /学校/);
});
test('settled resident thoughts cannot claim a different action category', async () => {
  await closeServer();
  server = town.createServer({ dataDir: tempDir, budget: 100000, useModelDecisions: true, fetch: async () => responseFor({
    action: 'work', target_location: 'market', activity: '整理摊位', thought: '我刚买了豆种，顺便卖出几条鱼。',
  }) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  const state = town._getState();
  const resident = state.residents.qing;
  resident.location = 'market';
  resident.energy = 80;
  resident.hunger = 20;
  state.gameMinutes = 12 * 60;
  await town.runTick(async () => responseFor({
    action: 'work', target_location: 'market', activity: '整理摊位', thought: '我刚买了豆种，顺便卖出几条鱼。',
  }));
  assert.equal(resident.activity, '整理摊位');
  assert.doesNotMatch(resident.thought, /买了豆种|卖出几条鱼/);
  const latestThought = resident.memory.filter((entry) => entry.type === 'thought').at(-1);
  assert.equal(latestThought.text, resident.thought, 'memory should contain the filtered settled thought');
  assert.doesNotMatch(latestThought.text, /买了豆种|卖出几条鱼/);
});
test('事件流按 tick、类型、地点和对象去重，避免同一句日志双写', () => {
  const state = town._getState();
  const eventA = { type: 'speech', text: '同一句话只记录一次', people: ['mei', 'jun'], location: 'square' };
  const eventB = { ...eventA, people: ['jun', 'mei'] };
  const first = town.addEvent(eventA.type, eventA.text, eventA.people, eventA.location);
  const duplicate = town.addEvent(eventB.type, eventB.text, eventB.people, eventB.location);
  assert.ok(first);
  assert.equal(duplicate, null);
  assert.equal(state.events.filter((event) => event.tick === state.tick && event.type === eventA.type && event.text === eventA.text && event.location === eventA.location).length, 1);
});

test('居民叙事后备文案按类别和天气变化，且不暴露嵌入式内部指令', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  const sunny = town.activityNarrative(def, own, 'work', 'buy:bean_seed:1', '晴', state.day, 1);
  const rainy = town.activityNarrative(def, own, 'work', 'buy:bean_seed:1', '雨', state.day, 2);
  assert.doesNotMatch(sunny, /buy:|gift:|gather:/);
  assert.notEqual(sunny, rainy);
  assert.equal(town.cleanNarrativeText('我准备 buy:bean_seed:1，然后回家'), '');
});
