'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const town = require('../server.js');

let dataDir;
test.beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-round7-'));
  town.createServer({ dataDir, budget: 0 });
});
test.afterEach(() => fs.rmSync(dataDir, { recursive: true, force: true }));

test('七天事件窗口移动记录最多三分之一且对话、天气和日报持续可见', async () => {
  const state = town._getState();
  Object.assign(state, { tick: 0, day: 1, gameMinutes: 6 * 60, weather: '晴', events: [] });
  for (let index = 0; index < 7 * 48; index++) await town.runTick();
  const counts = state.events.reduce((result, event) => {
    result[event.type] = (result[event.type] || 0) + 1;
    return result;
  }, {});
  assert.ok(state.events.length <= 300);
  assert.ok((counts.move || 0) <= 100, JSON.stringify(counts));
  assert.ok((counts.conversation || 0) >= 30, JSON.stringify(counts));
  assert.ok((counts.daily || 0) > 0 && (counts.weather || 0) > 0, JSON.stringify(counts));
  assert.ok(state.events.some((event) => event.type === 'move' && town.RESIDENTS.some((resident) => event.people.includes(resident.id) && event.location === resident.workplace)));
});

test('移动事件达到上限时仍记录新的一天和镇级事件', async () => {
  const state = town._getState();
  state.tick = 400;
  state.day = 1;
  state.gameMinutes = 23 * 60 + 30;
  state.events = Array.from({ length: 100 }, (_, index) => ({ type: 'move', tick: index + 1 }));
  await town.runTick();
  assert.ok(state.events.some((event) => event.type === 'weather' || event.type === 'town'));
  assert.ok(state.events.some((event) => event.type === 'daily'));
  assert.ok(state.events.filter((event) => event.type === 'move').length <= 100);
});
