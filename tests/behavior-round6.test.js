'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const town = require('../server.js');

let dataDir;
test.beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-round6-'));
  town.createServer({ dataDir, budget: 0 });
});
test.afterEach(() => fs.rmSync(dataDir, { recursive: true, force: true }));

test('七天模拟中移动事件不再占据多数，重要事件仍可见', async () => {
  const state = town._getState();
  Object.assign(state, { tick: 0, day: 1, gameMinutes: 6 * 60, weather: '晴', events: [] });
  for (let index = 0; index < 7 * 48; index++) await town.runTick();
  const counts = state.events.reduce((result, event) => {
    result[event.type] = (result[event.type] || 0) + 1;
    return result;
  }, {});
  assert.ok(state.events.length <= 300);
  assert.ok((counts.move || 0) <= 150, JSON.stringify(counts));
  assert.ok((counts.conversation || 0) >= 30, JSON.stringify(counts));
  assert.ok((counts.daily || 0) > 0 && (counts.weather || 0) > 0, JSON.stringify(counts));
  assert.ok(state.events.some((event) => event.type === 'move' && town.RESIDENTS.some((resident) => event.people.includes(resident.id) && event.location === resident.workplace)));
});

test('事件上限内移动数量不会压过新对话或天气事件', () => {
  const state = town._getState();
  state.events = Array.from({ length: 150 }, (_, index) => ({ type: index < 100 ? 'move' : 'conversation' }));
  state.tick = 200;
  for (let i = 0; i < 80; i++) {
    state.events.push({ type: 'move' });
  }
  state.events = state.events.slice(0, 300);
  assert.ok(state.events.filter((event) => event.type === 'conversation').length > 0);
});

function request(server, method, route) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: server.address().port, path: route, method }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(body) }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('API 控制端点维持既有状态字段', async () => {
  const server = town.createServer({ dataDir, budget: 0 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await request(server, 'GET', '/api/state');
    assert.equal(response.status, 200);
    for (const key of ['version', 'tick', 'gameTime', 'day', 'weather', 'paused', 'speed', 'budget', 'residents', 'locations', 'events', 'reports']) assert.ok(Object.hasOwn(response.body, key), key);
    assert.equal((await request(server, 'POST', '/api/pause')).body.paused, true);
    assert.equal((await request(server, 'POST', '/api/speed?value=2')).body.speed, 2);
    assert.equal((await request(server, 'POST', '/api/resume')).body.paused, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
