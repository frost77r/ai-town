'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const town = require('../server.js');

let dataDir;
test.beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-round5-'));
  town.createServer({ dataDir, budget: 0 });
});
test.afterEach(() => fs.rmSync(dataDir, { recursive: true, force: true }));

function decisionFor(seed, recentActivities) {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const state = town._getState();
  const snapshot = Object.fromEntries(town.RESIDENTS.map((item) => [item.id, { ...state.residents[item.id], location: 'cafe' }]));
  const own = { ...state.residents[resident.id], location: 'cafe', recentActivities };
  return town.fallbackDecision(resident, own, {
    gameMinutes: 20 * 60,
    day: 6,
    weather: '晴',
    seed,
    tick: seed,
    residents: town.RESIDENTS,
    snapshot,
  });
}

test('近期重复活动显著降权，但同地点的其它子活动仍可选择', () => {
  const recentActivities = Array.from({ length: 4 }, (_, index) => ({
    tick: 100 - index,
    location: 'cafe',
    activity: '喝咖啡',
  }));
  const choices = Array.from({ length: 120 }, (_, seed) => decisionFor(seed + 1, recentActivities));
  assert.ok(choices.some((choice) => choice.activity === '读报'), '同地点其它活动仍然有机会被选中');
  assert.ok(choices.filter((choice) => choice.activity === '喝咖啡').length < 15, '重复活动不能压过同地点其它子活动');
});

test('相同决策输入保持确定性', () => {
  const history = [{ tick: 20, location: 'cafe', activity: '读报' }];
  assert.deepEqual(decisionFor(90210, history), decisionFor(90210, history));
});

test('移动事件冷却在窗内抑制低价值路线，但冷却后可再次记录', async () => {
  const state = town._getState();
  state.tick = 20;
  state.gameMinutes = 12 * 60;
  state.day = 2;
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const own = state.residents[resident.id];
  Object.assign(own, { location: 'square', action: 'rest', social: 0, lastMoveEventTick: 10, lastMoveEventLocation: 'park', recentActivities: [], relationships: {}, relationshipProgress: {} });
  await town.runTick();
  assert.ok(own.location !== 'square', '被测居民实际发生了路线变化');
  assert.equal(state.events.filter((event) => event.type === 'move' && event.people.includes(resident.id)).length, 0, '冷却窗内不重复刷路线事件');
  state.tick = 33;
  own.location = 'square';
  own.action = 'rest';
  await town.runTick();
  assert.ok(state.events.some((event) => event.type === 'move' && event.people.includes(resident.id)), '冷却结束后路线事件恢复');
});

test('七天事件窗口保留重要活动且不被移动噪声主导', async () => {
  const state = town._getState();
  Object.assign(state, { tick: 0, day: 1, gameMinutes: 6 * 60, weather: '晴' });
  for (let index = 0; index < 7 * 48; index++) await town.runTick();
  assert.ok(state.events.length <= 300);
  const counts = state.events.reduce((result, event) => {
    result[event.type] = (result[event.type] || 0) + 1;
    return result;
  }, {});
  assert.ok((counts.move || 0) <= 150, JSON.stringify(counts));
  assert.ok((counts.conversation || 0) >= 30, JSON.stringify(counts));
  assert.ok((counts.daily || 0) > 0 && (counts.weather || 0) > 0, JSON.stringify(counts));
  const keyMoves = state.events.filter((event) => event.type === 'move' && town.RESIDENTS.some((resident) => event.people.includes(resident.id) && event.location === resident.workplace));
  assert.ok(keyMoves.length > 0, '事件中至少保留居民抵达工作地点的移动');
});
