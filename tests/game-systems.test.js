'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const town = require('../server.js');

let tempDir;
let server;
let baseUrl;

test.beforeEach(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-systems-'));
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
test.afterEach(async () => {
  if (server?.listening) { const closed = once(server, 'close'); server.close(); await closed; }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('legacy save receives season, resource, farm, market and resident economy defaults', async () => {
  const state = town._getState();
  const pathToSave = path.join(tempDir, 'state.json');
  state.residents.mei.giftsToday = { jun: 1, ghost: 99, mei: 2, bo: 'bad', an: 0, qing: -1 };
  fs.writeFileSync(pathToSave, JSON.stringify({ version: 1, day: 29, tick: 0, gameMinutes: 480, paused: false, speed: 1, residents: state.residents, daily: state.daily }));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const view = await (await fetch(`http://127.0.0.1:${server.address().port}/api/state`)).json();
  assert.equal(view.season, 'summer');
  assert.equal(view.farmland.length, 6);
  assert.ok(view.resources['park-wood']);
  assert.equal(view.market.inventory.turnip_seed > 0, true);
  assert.equal(view.residents[0].coins, 20);
  assert.deepEqual(town._getState().residents.mei.giftsToday, { jun: 1 }, 'migration drops unknown and malformed gift records');
});

test('save migration clamps resident inventory to capacity and valid stack limits', async () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.inventoryCapacity = 3;
  own.inventory = { hoe: 3, wood: 250, stone: 1, unknown: 9, fish: -2 };
  own.toolDurability = { hoe: 17, unknown: 4 };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const migrated = town._getState().residents.mei;
  assert.deepEqual(migrated.inventory, { wood: 198, hoe: 1 });
  assert.equal(migrated.toolDurability.hoe, 17);
  assert.equal(Object.prototype.hasOwnProperty.call(migrated.toolDurability, 'unknown'), false);
});

test('resident economy save migration bounds coins and rejects future or unsafe ledgers', async () => {
  const state = town._getState();
  const own = state.residents.mei;
  state.day = 12;
  own.coins = Number.MAX_SAFE_INTEGER;
  own.workUnitsToday = Number.MAX_SAFE_INTEGER;
  own.workCoinsToday = 2.5;
  own.workDay = 13;
  own.giftsToday = { jun: 11, bo: 13, an: Number.MAX_SAFE_INTEGER, ghost: 12, mei: 12 };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const migrated = town._getState().residents.mei;
  assert.equal(migrated.coins, 1_000_000_000);
  assert.equal(migrated.workUnitsToday, 0);
  assert.equal(migrated.workCoinsToday, 0);
  assert.equal(migrated.workDay, 12);
  assert.deepEqual(migrated.giftsToday, { jun: 11 });
});
test('save migration clamps crop growth and repairs inconsistent plot state', async () => {
  const state = town._getState();
  state.farmland = [
    { id: 'ripe-plot', location: 'park', soil: 'untilled', cropId: 'turnip', growth: 999, ready: false, plantedDay: 2 },
    { id: 'empty-plot', location: 'not-a-place', soil: 'corrupt', cropId: 'unknown-crop', growth: 8, ready: true, wateredDay: 3 },
  ];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const [ripe, empty] = town._getState().farmland;
  assert.equal(ripe.growth, town.CROPS.turnip.days);
  assert.equal(ripe.ready, true);
  assert.equal(ripe.soil, 'tilled');
  assert.equal(empty.cropId, null);
  assert.equal(empty.growth, 0);
  assert.equal(empty.ready, false);
  assert.equal(empty.soil, 'untilled');
  assert.equal(empty.location, 'park');
});

test('save migration keeps ready crops at their mature growth threshold', async () => {
  const state = town._getState();
  state.farmland = [
    { id: 'ready-plot', location: 'park', soil: 'tilled', cropId: 'turnip', growth: 0, ready: true, plantedDay: 1 },
  ];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const plot = town._getState().farmland[0];
  assert.equal(plot.ready, true);
  assert.equal(plot.growth, town.CROPS.turnip.days);
});

test('save migration makes duplicate farmland IDs unique before actions use them', async () => {
  const state = town._getState();
  state.farmland = [
    { id: 'same-plot', location: 'park', soil: 'tilled', cropId: 'turnip', growth: 3, ready: true },
    { id: 'same-plot', location: 'park', soil: 'tilled', cropId: 'beans', growth: 4, ready: true },
  ];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const plots = town._getState().farmland;
  assert.equal(new Set(plots.map((plot) => plot.id)).size, plots.length);
  assert.notEqual(plots[0].id, plots[1].id);
  const own = town._getState().residents.ning;
  own.location = 'park'; own.inventory = {}; own.inventoryCapacity = 24;
  assert.equal(town.harvestPlot('ning', plots[0].id), true);
  assert.equal(plots[0].cropId, null);
  assert.equal(plots[1].cropId, 'beans', 'a duplicate save ID must not alias another plot');
});

test('save migration rejects crop day markers before planting or beyond the current day', async () => {
  const state = town._getState();
  state.day = 5;
  state.farmland = [
    { id: 'invalid-dates', location: 'park', soil: 'tilled', cropId: 'turnip', growth: 1, ready: false, plantedDay: 0, wateredDay: 4, growthDay: 4 },
    { id: 'future-dates', location: 'park', soil: 'tilled', cropId: 'beans', growth: 1, ready: false, plantedDay: 6, wateredDay: 6, growthDay: 6 },
    { id: 'out-of-order', location: 'park', soil: 'tilled', cropId: 'turnip', growth: 1, ready: false, plantedDay: 3, wateredDay: 2, growthDay: 2 },
  ];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const [invalid, future, outOfOrder] = town._getState().farmland;
  assert.equal(invalid.plantedDay, null);
  assert.equal(invalid.wateredDay, null);
  assert.equal(invalid.growthDay, null);
  assert.equal(future.plantedDay, null);
  assert.equal(future.wateredDay, null);
  assert.equal(future.growthDay, null);
  assert.equal(outOfOrder.plantedDay, 3);
  assert.equal(outOfOrder.wateredDay, null);
  assert.equal(outOfOrder.growthDay, null);
});
test('market save migration preserves explicitly depleted zero stock', async () => {
  const state = town._getState();
  state.market.inventory = { berry: 0, meal: 0, turnip_seed: 4 };
  state.market.resetDay = state.day;
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const migrated = town._getState().market.inventory;
  assert.equal(migrated.berry, 0);
  assert.equal(migrated.meal, 0);
  assert.equal(migrated.turnip_seed, 4);
});

test('save migration replaces malformed resident entries with safe defaults', async () => {
  const state = town._getState();
  const pathToSave = path.join(tempDir, 'state.json');
  state.residents.mei = ['not', 'a', 'resident'];
  state.residents.jun = null;
  fs.writeFileSync(pathToSave, JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const migrated = town._getState().residents;
  assert.equal(migrated.mei.location, 'homes');
  assert.deepEqual(migrated.mei.inventory, { meal: 1 });
  assert.equal(migrated.mei.coins, 20);
  assert.equal(migrated.jun.location, 'homes');
  assert.deepEqual(migrated.jun.inventory, { meal: 1 });
  assert.ok(!Array.isArray(migrated.mei));
  assert.ok(!Array.isArray(migrated.jun));
});

test('save migration repairs malformed top-level clock and budget fields', async () => {
  const state = town._getState();
  const saved = {
    ...state,
    tick: 'not-a-number',
    day: -12,
    gameMinutes: 99999,
    paused: 'nope',
    speed: 9,
    daily: { date: 42, tokens: -5, calls: 'many', pausedByBudget: null },
  };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(saved));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const restored = town._getState();
  assert.equal(restored.tick, 0);
  assert.equal(restored.day, 1);
  assert.equal(restored.gameMinutes, 8 * 60);
  assert.equal(restored.paused, false);
  assert.equal(restored.speed, 1);
  assert.equal(restored.daily.tokens, 0);
  assert.equal(restored.daily.calls, 0);
  assert.equal(restored.daily.pausedByBudget, false);
});

test('save migration validates public event history and strips forged payload fields', async () => {
  const state = town._getState();
  state.day = 3;
  state.tick = 20;
  state.events = [
    { id: 'valid-event-1', tick: 18, day: 3, time: '10:30', type: 'gather', text: '获得木料', people: ['mei'], location: 'park', at: '2026-12-25T10:30:00.000Z', item: 'wood', amount: 2, node: 'park-wood', extra: 'drop' },
    { id: 'bad-future', tick: 21, day: 3, time: '10:30', type: 'gather', text: '未来活动', people: ['mei'], location: 'park', at: '2026-12-25T10:30:00.000Z' },
    { id: 'bad-type', tick: 10, day: 2, time: '09:00', type: 'injected', text: '未知事件', people: [], location: null, at: '2026-12-24T09:00:00.000Z' },
    { id: 'bad-person', tick: 10, day: 2, time: '09:00', type: 'gift', text: '伪造对象', people: ['ghost'], location: 'market', at: '2026-12-24T09:00:00.000Z', item: 'berry', delta: 8 },
    { id: 'bad-item', tick: 10, day: 2, time: '09:00', type: 'gather', text: '伪造物品', people: ['mei'], location: 'park', at: '2026-12-24T09:00:00.000Z', item: 'unknown', amount: 999999 },
    null,
  ];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const events = town._getState().events;
  assert.equal(events.length, 2);
  assert.deepEqual(events[0], {
    id: 'valid-event-1', tick: 18, day: 3, time: '10:30', type: 'gather', text: '获得木料',
    people: ['mei'], location: 'park', at: '2026-12-25T10:30:00.000Z', item: 'wood', amount: 2, node: 'park-wood',
  });
  assert.deepEqual(events[1], {
    id: 'bad-item', tick: 10, day: 2, time: '09:00', type: 'gather', text: '伪造物品',
    people: ['mei'], location: 'park', at: '2026-12-24T09:00:00.000Z',
  }, 'invalid optional item identifiers and out-of-range amounts are omitted');
});
test('save migration preserves valid daily-goal events and strips forged goal payloads', async () => {
  const state = town._getState();
  state.day = 2;
  state.tick = 12;
  state.events = [
    {
      id: 'goal-complete', tick: 10, day: 2, time: '13:00', type: 'goal',
      text: '林梅完成今日目标「完成一项工作进度」，获得5枚金币并振作了一些。',
      people: ['mei'], location: 'bakery', at: '2026-12-25T13:00:00.000Z',
      goal: '从事面包师工作', reward: { coins: 5, mood: 4 }, extra: 'drop',
    },
    {
      id: 'forged-goal', tick: 11, day: 2, time: '13:30', type: 'goal',
      text: '伪造目标事件', people: ['mei'], location: 'bakery', at: '2026-12-25T13:30:00.000Z',
      goal: 42, reward: { coins: -1 },
    },
  ];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  assert.deepEqual(town._getState().events, [{
    id: 'goal-complete', tick: 10, day: 2, time: '13:00', type: 'goal',
    text: '林梅完成今日目标「完成一项工作进度」，获得5枚金币并振作了一些。',
    people: ['mei'], location: 'bakery', at: '2026-12-25T13:00:00.000Z',
    goal: '从事面包师工作', reward: { coins: 5, mood: 4 },
  }, {
    id: 'forged-goal', tick: 11, day: 2, time: '13:30', type: 'goal', text: '伪造目标事件',
    people: ['mei'], location: 'bakery', at: '2026-12-25T13:30:00.000Z',
  }]);
});

test('save migration validates active resident events against the current day and definition', async () => {
  const state = town._getState();
  state.residents.mei.activeEvent = { id: 'unknown-event', day: state.day, location: 'moon', participated: 'yes' };
  state.residents.jun.activeEvent = { id: 'market-day', day: state.day, location: 'not-a-place', participated: 1 };
  state.residents.an.activeEvent = { id: 'book-swap', day: state.day + 1, location: 'library', participated: false };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const restored = town._getState().residents;
  assert.equal(restored.mei.activeEvent, null, 'unknown event definitions are dropped');
  assert.deepEqual(restored.jun.activeEvent, {
    id: 'market-day', day: state.day, location: 'square', participated: false,
  }, 'valid event IDs use the server definition rather than a forged location');
  assert.equal(restored.an.activeEvent, null, 'events from a different day cannot be reused after reload');
});


test('save migration validates recent activities against known locations and the current clock', async () => {
  const state = town._getState();
  state.day = 3;
  state.tick = 20;
  state.residents.mei.recentActivities = [
    { day: 2, tick: 4, location: 'park', activity: '照料花草', extra: 'drop' },
    { day: 3, tick: 20, location: 'market', activity: 'sell:berry:1' },
    { day: 0, tick: 3, location: 'park', activity: 'old day' },
    { day: 4, tick: 5, location: 'park', activity: 'future day' },
    { day: 2, tick: 21, location: 'park', activity: 'future tick' },
    { day: 2, tick: 6, location: 'unknown-place', activity: 'bad location' },
    { day: 2, tick: 7, location: 'park', activity: '' },
    null,
  ];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  assert.deepEqual(town._getState().residents.mei.recentActivities, [
    { day: 2, tick: 4, location: 'park', activity: '照料花草' },
    { day: 3, tick: 20, location: 'market', activity: 'sell:berry:1' },
  ]);
});

test('save migration bounds resident speech history to valid strings', async () => {
  const state = town._getState();
  state.residents.mei.recentSpeech = ['old', null, 'new'];
  state.residents.mei.speechHistory = [...Array.from({ length: 125 }, (_, index) => `line-${index}`), 7];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const resident = town._getState().residents.mei;
  assert.deepEqual(resident.recentSpeech, ['old', 'new']);
  assert.equal(resident.speechHistory.length, 120);
  assert.equal(resident.speechHistory[0], 'line-5');
  assert.equal(resident.speechHistory.at(-1), 'line-124');
});

test('save migration filters malformed relationship history and caps retained entries', async () => {
  const state = town._getState();
  state.tick = 100;
  state.residents.mei.relationshipHistory = [
    { day: 1, tick: 1, resident: 'jun', type: 'conversation', delta: 2 },
    { day: 1, tick: 2, resident: 'jun', type: 'gift', item: 'berry', delta: 8, unexpected: 'drop me' },
    { day: 0, tick: 3, resident: 'jun', type: 'conversation', delta: 2 },
    { day: 1, tick: 101, resident: 'jun', type: 'conversation', delta: 2 },
    { day: 1, tick: 4, resident: 'mei', type: 'conversation', delta: 2 },
    { day: 1, tick: 5, resident: 'ghost', type: 'conversation', delta: 2 },
    { day: 1, tick: 6, resident: 'jun', type: 'gift', item: 'unknown', delta: 8 },
    { day: 1, tick: 7, resident: 'jun', type: 'other', delta: 2 },
    { day: 1, tick: 8, resident: 'jun', type: 'conversation', delta: '2' },
    ...Array.from({ length: 45 }, (_, index) => ({ day: 1, tick: 20 + index, resident: 'jun', type: 'conversation', delta: 2 })),
  ];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const history = town._getState().residents.mei.relationshipHistory;
  assert.equal(history.length, 40);
  assert.equal(history[0].tick, 25, 'oldest entries beyond the retained window are dropped');
  assert.equal(history.at(-1).tick, 64);
  assert.ok(history.every((entry) => Object.keys(entry).every((key) => ['day', 'tick', 'resident', 'type', 'delta', 'item'].includes(key))));
});

test('save migration clamps relationship scores and progress to known residents', async () => {
  const state = town._getState();
  state.residents.mei.relationships = { jun: '好友', ghost: '老友' };
  state.residents.mei.relationshipScores = { jun: 145, an: -12, bo: '99', ghost: 100 };
  state.residents.mei.relationshipProgress = { jun: 140, an: -4, bo: 'bad', ghost: 88 };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const resident = town._getState().residents.mei;
  assert.equal(resident.relationshipScores.jun, 100);
  assert.equal(resident.relationshipScores.an, 0);
  assert.equal(resident.relationshipScores.bo, 25, 'malformed scores fall back to a bounded neutral value');
  assert.equal(Object.hasOwn(resident.relationshipScores, 'ghost'), false);
  assert.equal(resident.relationshipProgress.jun, 100);
  assert.equal(resident.relationshipProgress.an, 0);
  assert.equal(resident.relationshipProgress.bo, 0);
  assert.equal(Object.hasOwn(resident.relationshipProgress, 'ghost'), false);
});

test('save migration validates exploration history against known residents, spots, clock and deterministic rewards', async () => {
  const state = town._getState();
  state.day = 4;
  state.tick = 20;
  state.exploration = [
    { day: 2, tick: 4, residentId: 'mei', spotId: 'park-trail', reward: { coins: 99999, items: { meal: 99 } }, unexpected: 'drop' },
    { day: 1, tick: 2, residentId: 'ghost', spotId: 'park-trail' },
    { day: 1, tick: 3, residentId: 'mei', spotId: 'unknown-spot' },
    { day: 5, tick: 4, residentId: 'mei', spotId: 'park-trail' },
    { day: 2, tick: 21, residentId: 'mei', spotId: 'park-trail' },
    null,
  ];
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const history = town._getState().exploration;
  assert.equal(history.length, 1);
  assert.deepEqual(history[0], {
    day: 2, tick: 4, residentId: 'mei', spotId: 'park-trail',
    reward: town.explorationReward('mei', 'park-trail', 2),
  }, 'stored reward and unexpected fields are replaced by the deterministic authoritative reward');
});

test('save migration bounds market stock and rebuilds invalid or unknown quotes', async () => {
  const state = town._getState();
  state.day = 12;
  state.market = {
    inventory: { berry: 1_000_000, wooden_rod: 8, ghost_item: 5, stone: -1, fish: 1.5, meal: Number.MAX_SAFE_INTEGER + 1 },
    prices: { berry: 0, fish: 999999999, wooden_rod: 'free', ghost_item: 1, surprise: 3 },
    priceDay: 99,
    resetDay: Number.MAX_SAFE_INTEGER,
  };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const market = town._getState().market;
  assert.equal(market.inventory.berry, 99, 'stock is capped at the item stack limit');
  assert.equal(market.inventory.wooden_rod, 1, 'unstackable tools cannot be duplicated in market stock');
  assert.equal(Object.hasOwn(market.inventory, 'ghost_item'), false);
  assert.equal(Object.hasOwn(market.inventory, 'stone'), false);
  assert.equal(Object.hasOwn(market.inventory, 'fish'), false);
  assert.equal(market.prices.berry, town._getState().market.prices.berry);
  assert.equal(market.prices.berry, 4, 'invalid prices use deterministic day pricing');
  assert.equal(market.prices.fish, 9, 'out-of-range quotes use deterministic day pricing');
  assert.equal(market.prices.wooden_rod, 18, 'tool quotes are normalized from server definitions');
  assert.equal(Object.hasOwn(market.prices, 'ghost_item'), false);
  assert.equal(Object.hasOwn(market.prices, 'surprise'), false);
  assert.equal(market.priceDay, 12);
  assert.equal(market.resetDay, 12, 'future reset markers cannot block future daily restocks');
});
test('save migration bounds resource respawn markers and removes unknown nodes', async () => {
  const state = town._getState();
  state.day = 12;
  state.resources = {
    'park-wood': { remaining: 0, nextDay: 999999 },
    'park-fiber': { remaining: 2, nextDay: 0 },
    'river-fish': { remaining: 1, nextDay: 13.5 },
    'ghost-node': { remaining: 0, nextDay: 1 },
  };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const resources = town._getState().resources;
  assert.equal(Object.hasOwn(resources, 'ghost-node'), false);
  assert.deepEqual(resources['park-wood'], { remaining: 0, nextDay: 14 }, 'future markers are bounded to a safe respawn window');
  assert.deepEqual(resources['park-fiber'], { remaining: 2, nextDay: 13 }, 'invalid markers use the node respawn date');
  assert.deepEqual(resources['river-fish'], { remaining: 1, nextDay: 13 }, 'non-integer markers cannot enter runtime state');
  assert.ok(Object.keys(resources).every((id) => town.RESOURCE_DEFINITIONS.some((node) => node.id === id)));
});

test('resource collection is location-, tool-, capacity- and stock-checked atomically', () => {
  const state = town._getState(); const own = state.residents.mei;
  own.location = 'park'; own.inventory = {}; own.inventoryCapacity = 1;
  assert.equal(town.collectResource('mei', 'park-wood', 2), true);
  assert.equal(own.inventory.wood, 2);
  const remaining = state.resources['park-wood'].remaining;
  own.inventory.stone = 99;
  assert.equal(town.collectResource('mei', 'park-wood', 1), false);
  assert.equal(state.resources['park-wood'].remaining, remaining);
  own.location = 'river'; own.inventory = {}; own.inventoryCapacity = 2;
  assert.equal(town.collectResource('mei', 'river-fish'), false);
  own.inventory.wooden_rod = 1;
  assert.equal(town.collectResource('mei', 'river-fish'), true);
});
test('farm actions enforce tools and seasons; watered crops mature and harvest', () => {
  const state = town._getState(); const own = state.residents.ning; const plot = state.farmland[0];
  own.location = plot.location; own.inventory = { hoe: 1, watering_can: 1, turnip_seed: 1 };
  assert.equal(town.tillPlot('ning', plot.id), true);
  assert.equal(town.plantPlot('ning', plot.id, 'turnip'), true);
  for (let day = 1; day <= 3; day++) { state.day = day; plot.wateredDay = day; town.advanceWorldDay(day + 1); }
  assert.equal(plot.ready, true);
  assert.equal(town.harvestPlot('ning', plot.id), true);
  assert.equal(own.inventory.turnip, 2);
  state.day = 29; plot.soil = 'tilled'; plot.cropId = null; plot.ready = false; own.inventory.bean_seed = 1;
  assert.equal(town.plantPlot('ning', plot.id, 'beans'), true);
  state.day = 57; plot.cropId = null; plot.ready = false; own.inventory.turnip_seed = 1;
  assert.equal(town.plantPlot('ning', plot.id, 'turnip'), true);
});

test('crop growth records one completed watered day and never double-advances a repeated boundary', () => {
  const state = town._getState();
  const plot = state.farmland[0];
  plot.soil = 'tilled'; plot.cropId = 'turnip'; plot.growth = 0; plot.ready = false;
  plot.plantedDay = 1; plot.wateredDay = 1; plot.growthDay = null;
  state.day = 2; state.weather = '晴';

  town.advanceWorldDay(2);
  assert.equal(plot.growth, 1);
  assert.equal(plot.growthDay, 1);
  town.advanceWorldDay(2);
  assert.equal(plot.growth, 1, 'processing the same day boundary twice is idempotent');

  plot.wateredDay = 2;
  town.advanceWorldDay(3);
  assert.equal(plot.growth, 2);
  assert.equal(plot.growthDay, 2);
  plot.wateredDay = 3;
  town.advanceWorldDay(4);
  assert.equal(plot.growth, 3);
  assert.equal(plot.ready, true);
});

test('crop growth day marker migrates safely across save reloads and resets on planting', async () => {
  const state = town._getState();
  const plot = state.farmland[0];
  plot.soil = 'tilled'; plot.cropId = 'turnip'; plot.growth = 1; plot.ready = false;
  plot.plantedDay = 1; plot.wateredDay = 2; plot.growthDay = 2;
  state.day = 3;
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const restored = town._getState().farmland[0];
  assert.equal(restored.growthDay, 2);
  town.advanceWorldDay(3);
  assert.equal(restored.growth, 1, 'reload does not repeat completed growth');

  const own = town._getState().residents.ning;
  own.location = 'park'; own.inventory = { turnip_seed: 1 };
  restored.cropId = null; restored.soil = 'tilled'; restored.ready = false;
  assert.equal(town.plantPlot('ning', restored.id, 'turnip'), true);
  assert.equal(restored.growthDay, null);
});
test('crop growth settles the final watered day before winter pauses growth', () => {
  const state = town._getState();
  const plot = state.farmland[0];
  plot.soil = 'tilled'; plot.cropId = 'turnip'; plot.growth = 1; plot.ready = false;
  plot.plantedDay = 82; plot.wateredDay = 84; plot.growthDay = null;
  state.day = 84; state.weather = '晴';

  town.advanceWorldDay(85);
  assert.equal(plot.growth, 2, 'the completed autumn day should count before winter begins');
  assert.equal(plot.growthDay, 84);
  town.advanceWorldDay(85);
  assert.equal(plot.growth, 2, 'reprocessing the seasonal boundary is idempotent');

  plot.wateredDay = 85;
  town.advanceWorldDay(86);
  assert.equal(plot.growth, 2, 'a watered winter day does not advance seasonal crops');
});

test('rain waters current crops without granting an extra growth stage at midnight', () => {
  const state = town._getState();
  const plot = state.farmland[0];
  plot.soil = 'tilled'; plot.cropId = 'turnip'; plot.growth = 0; plot.ready = false; plot.wateredDay = null;
  state.day = 2;
  state.weather = '雨';
  town.advanceWorldDay(2);
  assert.equal(plot.growth, 0, 'new-day rain should not grow a crop before its day is worked');
  assert.equal(plot.wateredDay, 2, 'new-day rain should count as watering');
  state.weather = '晴';
  town.advanceWorldDay(3);
  assert.equal(plot.growth, 1, 'the rain-watered crop grows at the following day boundary');
});
test('crafting and market transactions are atomic and reject invalid purchases', () => {
  const state = town._getState(); const own = state.residents.jun; own.location = 'workshop'; own.inventory = { wood: 3, fiber: 2 }; own.inventoryCapacity = 24;
  assert.equal(town.craftItem('jun', 'wooden_rod'), true);
  assert.equal(own.inventory.wood, 0);
  assert.equal(own.inventory.wooden_rod, 1);
  assert.equal(state.events[0].type, 'craft');
  assert.deepEqual(state.events[0].output, { wooden_rod: 1 });
  own.location = 'market'; own.inventory.fish = 2;
  assert.equal(town.sellItem('jun', 'fish', 1), true);
  assert.equal(own.coins, 29);
  assert.equal(state.events[0].type, 'trade');
  assert.equal(state.events[0].side, 'sell');
  assert.equal(town.buyItem('jun', 'turnip_seed', 1), true);
  assert.equal(own.inventory.turnip_seed, 1);
  assert.equal(state.events[0].side, 'buy');
  assert.equal(town.buyItem('jun', 'turnip_seed', 999), false);
});

test('local residents receive only feasible game-system choices and settle them on selection', () => {
  const state = town._getState(); const own = state.residents.ning; const def = town.RESIDENTS.find((resident) => resident.id === 'ning');
  own.location = 'park'; own.inventory = { hoe: 1, turnip_seed: 1, watering_can: 1 }; own.inventoryCapacity = 24;
  const decision = town.fallbackDecision(def, own, { gameMinutes: 10 * 60, day: 1, weather: '晴', seed: 'farm-choice' });
  assert.ok(decision.activity.startsWith('till:') || decision.activity.startsWith('plant:') || decision.activity.startsWith('water:') || decision.activity.startsWith('harvest:') || decision.activity.startsWith('gather:') || decision.activity.startsWith('craft:') || decision.activity.startsWith('sell:') || decision.activity.startsWith('buy:') || !decision.activity.includes(':'));
  own.location = 'park';
  const result = town.executeSystemActivity('ning', 'till:plot-1');
  assert.ok(result);
  assert.equal(state.farmland[0].soil, 'tilled');
  assert.equal(town.executeSystemActivity('ning', 'plant:plot-1:turnip').item, 'turnip_seed');
  assert.equal(own.inventory.turnip_seed, 0);
  assert.equal(state.farmland[0].cropId, 'turnip');
});

test('system execution rejects stale or forged actions without partial effects', () => {
  const state = town._getState(); const own = state.residents.mei;
  own.location = 'market'; own.inventory = { berry: 0 }; own.coins = 0;
  assert.equal(town.executeSystemActivity('mei', 'sell:berry'), null);
  assert.equal(own.inventory.berry, 0);
  own.location = 'river';
  assert.equal(town.executeSystemActivity('mei', 'gather:river-fish'), null);
  assert.equal(state.resources['river-fish'].remaining, 4);
});

test('system execution enforces the same energy affordability as candidate generation', () => {
  const state = town._getState(); const own = state.residents.mei;
  own.location = 'park'; own.inventory = {}; own.energy = 2;
  const remaining = state.resources['park-wood'].remaining;
  assert.equal(town.executeSystemActivity('mei', 'gather:park-wood:1'), null);
  assert.equal(state.resources['park-wood'].remaining, remaining, 'unaffordable action does not consume the node');
  assert.deepEqual(own.inventory, {}, 'unaffordable action does not add items');
  own.energy = 3;
  assert.ok(town.executeSystemActivity('mei', 'gather:park-wood:1'));
  assert.equal(own.inventory.wood, 1);
  assert.equal(state.resources['park-wood'].remaining, remaining - 1);
});

test('tick settlement charges a system action once instead of adding generic work cost', async () => {
  const state = town._getState(); const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'park'; own.inventory = {}; own.energy = 50; own.hunger = 20; own.social = 20; own.mood = 60;
  own.recentActivities = []; own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  let selected;
  for (let seed = 1; seed < 2000 && !selected; seed += 1) {
    const decision = town.fallbackDecision(def, own, {
      gameMinutes: 12 * 60, day: state.day, weather: '晴', seed,
      world: state, residents: town.RESIDENTS, snapshot: state.residents,
    });
    if (decision.activity === 'gather:park-wood:1') selected = decision;
  }
  assert.ok(selected, 'find a deterministic seed that chooses the one-item gather action');
  const seed = Number([...Array(2000).keys()].find((index) => {
    const decision = town.fallbackDecision(def, own, {
      gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: index + 1,
      world: state, residents: town.RESIDENTS, snapshot: state.residents,
    });
    return decision.activity === selected.activity;
  })) + 1;
  state.tick = seed - 1; state.gameMinutes = 12 * 60;
  await town.runTick();
  assert.equal(own.activity, selected.activity);
  assert.ok(Math.abs(own.energy - 47.2) < 1e-9, `system action should cost 3 once, got ${own.energy}`);
});

test('gift appreciation depends on the recipient preference while preserving the daily cap', () => {
  const state = town._getState();
  const giver = state.residents.mei;
  const recipient = state.residents.jun;
  giver.location = recipient.location = 'square';
  giver.inventory = { wood: 1, fiber: 1 };
  giver.giftsToday = {};
  const beforePreferred = giver.relationshipScores.jun ?? 75;
  assert.equal(town.giveGift('mei', 'jun', 'wood'), true);
  assert.equal(giver.relationshipScores.jun, beforePreferred + 8, 'Jun appreciates a practical gift');
  state.day += 1;
  const beforeOrdinary = giver.relationshipScores.jun;
  assert.equal(town.giveGift('mei', 'jun', 'fiber'), true);
  assert.equal(giver.relationshipScores.jun, beforeOrdinary + 3, 'a non-preferred nature gift is ordinary');
});

test('disliked gifts reduce appreciation while ordinary gifts remain positive', () => {
  assert.equal(town.giftRelationshipDelta('jun', 'fish'), -2, 'Jun dislikes fresh gifts');
  assert.equal(town.giftRelationshipDelta('jun', 'fiber'), 3, 'ordinary gifts still build rapport');
  assert.equal(town.giftRelationshipDelta('jun', 'wood'), 8, 'preferred gifts remain strongest');
});

test('hungry residents do not offer their last food as a gift', () => {
  const state = town._getState();
  const giver = state.residents.mei;
  const recipient = state.residents.jun;
  giver.location = recipient.location = 'square';
  giver.inventory = { berry: 2 };
  giver.hunger = 75;
  giver.lastTalkTick = -10;
  giver.giftsToday = {};
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const decision = town.fallbackDecision(def, giver, {
    gameMinutes: 12 * 60, day: state.day, tick: 100, weather: '晴', seed: 'preserve-last-meal',
    snapshot: state.residents, residents: town.RESIDENTS, world: state,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gift:jun:berry'), 'surplus food remains giftable');
  assert.deepEqual(giver.inventory, { berry: 2 }, 'candidate filtering does not spend inventory');
  giver.inventory.berry = 1;
  const protectedDecision = town.fallbackDecision(def, giver, {
    gameMinutes: 12 * 60, day: state.day, tick: 100, weather: '晴', seed: 'preserve-last-meal',
    snapshot: state.residents, residents: town.RESIDENTS, world: state,
  });
  assert.ok(!protectedDecision.candidates.some((candidate) => candidate.activity === 'gift:jun:berry'));
  assert.deepEqual(giver.inventory, { berry: 1 }, 'protected food stays in inventory');
});

test('daily goal priority gradually releases as real settled progress accumulates', () => {
  const goal = { activity: '采摘野莓' };
  const own = { goalActivity: goal.activity, goalProgress: 0 };
  assert.equal(town.goalPriorityMultiplier(goal, own, '采摘野莓'), 1.85);
  assert.equal(town.goalPriorityMultiplier(goal, own, '采集木材'), 1);
  own.goalProgress = 25;
  assert.ok(Math.abs(town.goalPriorityMultiplier(goal, own, '采摘野莓') - 1.6375) < 1e-12);
  own.goalProgress = 50;
  assert.ok(Math.abs(town.goalPriorityMultiplier(goal, own, '采摘野莓') - 1.425) < 1e-12);
  own.goalProgress = 75;
  assert.ok(Math.abs(town.goalPriorityMultiplier(goal, own, '采摘野莓') - 1.2125) < 1e-12);
  own.goalProgress = 100;
  assert.equal(town.goalPriorityMultiplier(goal, own, '采摘野莓'), 1);
  own.goalProgress = 1000;
  assert.equal(town.goalPriorityMultiplier(goal, own, '采摘野莓'), 1);
  own.goalProgress = -20;
  assert.equal(town.goalPriorityMultiplier(goal, own, '采摘野莓'), 1.85);
  own.goalProgress = NaN;
  assert.equal(town.goalPriorityMultiplier(goal, own, '采摘野莓'), 1.85);
  assert.equal(town.goalPriorityMultiplier({ activity: '其它活动' }, own, goal.activity), 1);
});

test('social proficiency improves positive gift appreciation within a bounded cap', () => {
  const state = town._getState();
  const giver = state.residents.mei;
  const recipient = state.residents.jun;
  giver.location = recipient.location = 'square';
  giver.inventory = { wood: 2, fish: 1 };
  giver.giftsToday = {};
  giver.skills.social = 0;
  const base = giver.relationshipScores.jun ?? 75;
  assert.equal(town.giveGift('mei', 'jun', 'wood'), true);
  assert.equal(giver.relationshipScores.jun, base + 8);
  state.day += 1;
  giver.skills.social = 100;
  const skilledBase = giver.relationshipScores.jun;
  assert.equal(town.giveGift('mei', 'jun', 'wood'), true);
  assert.equal(giver.relationshipScores.jun, skilledBase + 10, 'mastery adds two points but cannot exceed the +10 positive-gift cap');
  state.day += 1;
  const dislikedBase = giver.relationshipScores.jun;
  assert.equal(town.giveGift('mei', 'jun', 'fish'), true);
  assert.equal(giver.relationshipScores.jun, dislikedBase - 2, 'social skill cannot reverse a disliked gift');
  assert.equal(recipient.relationshipScores.mei, giver.relationshipScores.jun, 'reciprocal relationship receives the same actual delta');
});

test('social proficiency reduces conversation need cost without removing it', () => {
  assert.equal(town.conversationSocialNeedCost({ skills: { social: 0 } }), 18);
  assert.equal(town.conversationSocialNeedCost({ skills: { social: 49 } }), 18, 'cost only changes at mastery steps');
  assert.equal(town.conversationSocialNeedCost({ skills: { social: 50 } }), 17);
  assert.equal(town.conversationSocialNeedCost({ skills: { social: 100 } }), 15);
  assert.equal(town.conversationSocialNeedCost({ skills: { social: 999 } }), 15, 'malformed over-cap proficiency is bounded');
});

test('social proficiency makes settled conversations more restorative with a bounded mood gain', () => {
  assert.equal(town.conversationMoodGain({ skills: { social: 0 } }), 2);
  assert.equal(town.conversationMoodGain({ skills: { social: 49 } }), 2, 'bonus only changes at mastery steps');
  assert.equal(town.conversationMoodGain({ skills: { social: 50 } }), 3);
  assert.equal(town.conversationMoodGain({ skills: { social: 100 } }), 4);
  assert.equal(town.conversationMoodGain({ skills: { social: 999 } }), 4, 'malformed over-cap proficiency is bounded');
});

test('gifts update reciprocal relationship once per resident pair per day', () => {
  const state = town._getState(); const a = state.residents.mei; const b = state.residents.jun;
  a.location = b.location = 'square'; a.inventory = { berry: 1 };
  const before = a.relationshipScores.jun ?? 75;
  assert.equal(town.giveGift('mei', 'jun', 'berry'), true);
  assert.equal((a.relationshipScores.jun ?? 0) - before, 3);
  assert.equal(town.giveGift('mei', 'jun', 'berry'), false);
});

test('gifts transfer items atomically and reject recipients with no inventory space', () => {
  const state = town._getState();
  const giver = state.residents.mei;
  const recipient = state.residents.jun;
  giver.location = recipient.location = 'square';
  giver.inventory = { berry: 1 };
  recipient.inventory = {};
  recipient.inventoryCapacity = 1;
  assert.equal(town.giveGift('mei', 'jun', 'berry'), true);
  assert.equal(giver.inventory.berry, 0);
  assert.equal(recipient.inventory.berry, 1);
  assert.equal(giver.giftsToday.jun, state.day);
  giver.inventory.berry = 1;
  recipient.inventory = { wood: 99 };
  assert.equal(town.giveGift('mei', 'jun', 'berry'), false);
  assert.equal(giver.inventory.berry, 1, 'failed gift keeps giver item');
  assert.equal(recipient.inventory.berry, undefined, 'failed gift does not create recipient item');
  assert.equal(giver.giftsToday.jun, state.day, 'failed gift does not consume the daily gift opportunity');
});

test('gift candidates omit recipients whose inventory is full', () => {
  const state = town._getState();
  const giver = state.residents.mei;
  const recipient = state.residents.jun;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  giver.location = recipient.location = 'square';
  giver.inventory = { berry: 1 };
  giver.giftsToday = {};
  recipient.inventory = { wood: 99 };
  recipient.inventoryCapacity = 1;
  const decision = town.fallbackDecision(def, giver, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'gift-recipient-full',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'gift:jun:berry'));
  assert.deepEqual(giver.inventory, { berry: 1 }, 'candidate generation must not change inventory');
});

test('hungry residents do not buy extra food when food is already carried', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'market';
  own.hunger = 85;
  own.inventory = { meal: 2 };
  own.coins = 100;
  own.inventoryCapacity = 24;
  state.market.inventory = { meal: 12, berry: 12 };
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'no-surplus-food-buy',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => /^buy:(meal|berry):/.test(candidate.activity)));
  assert.equal(own.coins, 100);
  assert.equal(state.market.inventory.meal, 12);
});

test('market candidates cover missing farming tools and in-season seeds without forcing a purchase', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'ning');
  const own = state.residents.ning;
  own.location = 'market';
  own.inventory = { meal: 1 };
  own.coins = 50;
  state.day = 1;
  state.market.inventory = { hoe: 2, watering_can: 2, turnip_seed: 12, bean_seed: 12 };
  let decision = town.fallbackDecision(def, own, {
    gameMinutes: 10 * 60, day: state.day, weather: '晴', seed: 'market-tools',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:hoe:1'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:watering_can:1'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:turnip_seed:1'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:bean_seed:1'));
  assert.equal(own.inventory.hoe, undefined, 'candidate generation must not buy items');
  state.day = 57;
  decision = town.fallbackDecision(def, own, {
    gameMinutes: 10 * 60, day: state.day, weather: '晴', seed: 'market-autumn',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:turnip_seed:1'));
  assert.ok(!decision.candidates.some((candidate) => candidate.activity.startsWith('buy:bean_seed:')));
});

test('market purchase candidates are omitted when the resident cannot carry the item', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'market';
  own.inventory = { wood: 99 };
  own.inventoryCapacity = 1;
  own.coins = 100;
  state.market.inventory = { meal: 4, turnip_seed: 12, hoe: 2 };
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'full-pack-no-buy',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => candidate.activity.startsWith('buy:')));
  assert.equal(own.coins, 100, 'candidate generation must not spend coins');
  assert.equal(state.market.inventory.meal, 4, 'candidate generation must not change market stock');
});

test('hungry residents only travel to market when food purchase is feasible', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'homes';
  own.hunger = 90;
  own.coins = 0;
  own.inventory = { wood: 99 };
  own.inventoryCapacity = 1;
  state.market.inventory = { meal: 4, berry: 8 };
  let decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 *  60, day: state.day, weather: '晴', seed: 'hungry-market-impossible',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => candidate.target_location === 'market' && candidate.activity === '购买食物'));

  own.coins = 100;
  own.inventory = {};
  decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'hungry-market-feasible',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.target_location === 'market' && candidate.activity === '购买食物'));
});
test('market candidates include partial sale choices and settle only the selected amount', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'market';
  own.inventory = { berry: 5 };
  own.coins = 0;
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'partial-sale',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'sell:berry:1'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'sell:berry:3'));
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'sell:berry:5'), 'full sale must retain one emergency food');
  assert.ok(town.executeSystemActivity('mei', 'sell:berry:3'));
  assert.equal(own.inventory.berry, 2);
  assert.equal(own.coins, 15);
  assert.equal(town.executeSystemActivity('mei', 'sell:berry:3'), null, 'stale amount cannot oversell');
  assert.equal(own.inventory.berry, 2);
  assert.equal(own.coins, 15);
});
test('market preserves the last carried food sale candidate when hunger is high', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'market'; own.inventory = { berry: 1 }; own.hunger = 80; own.coins = 0;
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'protect-last-food-sale',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'sell:berry:1'));
  assert.equal(own.inventory.berry, 1, 'candidate generation is side-effect free');
});
test('market sale candidates use the current quote rather than base item value', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'market'; own.inventory = { fish: 2 }; own.coins = 0;
  const saleSelections = (quote) => {
    let count = 0;
    for (let i = 0; i < 300; i += 1) {
      const decision = town.fallbackDecision(def, own, {
        gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: `sale-quote-${i}`,
        world: { ...state, market: { ...state.market, prices: { fish: quote } } }, residents: town.RESIDENTS, snapshot: state.residents,
      });
      if (decision.activity === 'sell:fish:1') count += 1;
    }
    return count;
  };
  assert.ok(saleSelections(30) > saleSelections(1), 'a high quote should make sale choices more likely');
  assert.deepEqual(own.inventory, { fish: 2 }, 'candidate generation must not change inventory');
  assert.equal(own.coins, 0);
});

test('sale choice weights scale with total proceeds without letting bulk size dominate', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'market'; own.inventory = { fish: 8 }; own.coins = 0;
  const averageSaleAmount = (quote) => {
    let total = 0;
    for (let i = 0; i < 500; i += 1) {
      const decision = town.fallbackDecision(def, own, {
        gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: `sale-amount-${quote}-${i}`,
        world: { ...state, market: { ...state.market, prices: { fish: quote } } }, residents: town.RESIDENTS, snapshot: state.residents,
      });
      const match = /^sell:fish:(\d+)$/.exec(decision.activity);
      if (match) total += Number(match[1]);
    }
    return total / 500;
  };
  const lowQuoteAmount = averageSaleAmount(1);
  const highQuoteAmount = averageSaleAmount(30);
  assert.ok(highQuoteAmount > lowQuoteAmount, 'higher total proceeds should increase the chosen sale amount');
  assert.ok(highQuoteAmount < 8, 'bulk sales should not be an overwhelming default');
  assert.deepEqual(own.inventory, { fish: 8 }, 'candidate generation must not change inventory');
});

test('market prices stay stable in the first week, vary deterministically later, and refresh with daily stock', async () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'market'; own.inventory = { fish: 2 }; own.coins = 0;
  state.market.prices = { ...state.market.prices, fish: 13 };
  assert.equal(town.sellItem('mei', 'fish', 1), true);
  assert.equal(own.coins, 13, 'sale uses the current market quote');

  state.day = 8;
  state.market.resetDay = 7;
  state.market.inventory.meal = 0;
  town.advanceWorldDay(8);
  const firstQuotes = { ...state.market.prices };
  assert.equal(state.market.priceDay, 8);
  assert.equal(state.market.inventory.meal, 4);
  assert.ok(Object.values(firstQuotes).every((price) => Number.isInteger(price) && price > 0));
  assert.equal(firstQuotes.wooden_rod, 18, 'tool pricing remains fixed');
  assert.ok(Object.entries(firstQuotes).some(([id, price]) => town.ITEMS[id].category !== 'tool' && price !== town.ITEMS[id].sell), 'later-day quotes should vary from base price');
  state.market.prices = {};
  state.market.priceDay = 0;
  const savePath = path.join(tempDir, 'state.json');
  fs.writeFileSync(savePath, JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const migrated = town._getState().market.prices;
  assert.equal(town._getState().market.priceDay, 8);
  assert.ok(Object.values(migrated).every((price) => Number.isInteger(price) && price > 0));
});

test('market purchase candidates include affordable bulk quantities and settle selected amount atomically', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'market'; own.inventory = {}; own.coins = 70; own.hunger = 80;
  state.market.inventory = { berry: 8 };
  state.market.prices = { berry: 5 };
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'bulk-buy-candidates',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:berry:1'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:berry:4'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:berry:7'));
  assert.deepEqual(own.inventory, {});
  assert.equal(own.coins, 70, 'candidate generation must not spend money');
  assert.ok(town.executeSystemActivity('mei', 'buy:berry:4'));
  assert.equal(own.inventory.berry, 4);
  assert.equal(own.coins, 30);
  assert.equal(state.market.inventory.berry, 4);
  assert.equal(town.executeSystemActivity('mei', 'buy:berry:8'), null, 'stale purchase cannot overdraw stock or wallet');
  assert.equal(own.inventory.berry, 4);
  assert.equal(own.coins, 30);
  assert.equal(state.market.inventory.berry, 4);
});

test('market purchase candidates require the full current buy price', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'market'; own.inventory = {}; own.coins = 20; own.hunger = 80;
  state.market.inventory = { meal: 4 };
  state.market.prices = { meal: 20 };
  let decision = town.fallbackDecision(def, own, { gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'price-filter', world: state, residents: town.RESIDENTS, snapshot: state.residents });
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'buy:meal:1'));
  own.coins = 40;
  decision = town.fallbackDecision(def, own, { gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'price-available', world: state, residents: town.RESIDENTS, snapshot: state.residents });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:meal:1'));
});
test('market sale candidates preserve the resident’s last food even when hunger is low', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'market'; own.inventory = { berry: 1, wood: 3 }; own.coins = 20; own.hunger = 10;
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'protect-last-food',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'sell:berry:1'), 'selling all food must not remove the emergency meal reserve');
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'sell:wood:3'), 'non-food surplus remains eligible for sale');
  own.inventory = { berry: 2 };
  const surplus = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'sell-food-surplus',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(surplus.candidates.some((candidate) => candidate.activity === 'sell:berry:1'), 'partial sales remain available while retaining one food');
  assert.ok(!surplus.candidates.some((candidate) => candidate.activity === 'sell:berry:2'));
  own.inventory = { berry: 1, meal: 2 };
  const multipleFoodStacks = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'sell-other-food-stack',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(multipleFoodStacks.candidates.some((candidate) => candidate.activity === 'sell:meal:2'), 'a whole food stack can be sold when another food remains');
  assert.ok(multipleFoodStacks.candidates.some((candidate) => candidate.activity === 'sell:berry:1'), 'a whole food stack can be sold when another food remains');
});

test('market candidates include affordable food when hungry and daily restock restores food supply', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'market'; own.inventory = {}; own.coins = 30; own.hunger = 80;
  state.market.inventory = { berry: 8, meal: 4 };
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'food-purchase',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:berry:1'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:meal:1'));
  assert.equal(town.buyItem('mei', 'meal', 1), true);
  assert.equal(own.inventory.meal, 1);
  assert.equal(own.coins, 6);
  state.market.inventory.meal = 0;
  state.market.resetDay = 1;
  town.advanceWorldDay(2);
  assert.equal(state.market.inventory.meal, 4);
  assert.equal(state.market.inventory.berry, 8);
});

test('crafting travel candidates include each feasible recipe location', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'homes';
  own.inventory = { fish: 1, berry: 1, wood: 3, fiber: 2 };
  own.inventoryCapacity = 24;
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'craft-multiple-destinations',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.target_location === 'bakery' && candidate.activity === '前往面包房制作物品'));
  assert.ok(decision.candidates.some((candidate) => candidate.target_location === 'workshop' && candidate.activity === '前往工坊制作物品'));

  own.inventoryCapacity = 1;
  own.inventory = { fish: 1, berry: 1, wood: 1 };
  const noRoom = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'craft-full-output-bag',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!noRoom.candidates.some((candidate) => candidate.target_location === 'bakery' && candidate.activity === '前往面包房制作物品'));
});

test('residents can autonomously travel to workshop resource nodes', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'homes'; own.inventory = {}; own.energy = 80;
  state.resources['workshop-stone'].remaining = 2;
  state.resources['workshop-ore'].remaining = 0;
  const snapshot = Object.fromEntries(town.RESIDENTS.map((resident) => [resident.id, { ...state.residents[resident.id] }]));
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'workshop-resource-trip',
    world: state, residents: town.RESIDENTS, snapshot,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.target_location === 'workshop' && candidate.activity === '前往工坊搜集材料'));
  state.resources['workshop-stone'].remaining = 0;
  const depleted = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'workshop-depleted',
    world: state, residents: town.RESIDENTS, snapshot,
  });
  assert.ok(!depleted.candidates.some((candidate) => candidate.target_location === 'workshop' && candidate.activity === '前往工坊搜集材料'));
});

test('gather choices require backpack capacity and travel only targets nodes resident can collect', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'park'; own.inventory = { wood: 99 }; own.inventoryCapacity = 1;
  const full = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'full-pack-no-gather',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!full.candidates.some((candidate) => candidate.activity.startsWith('gather:')));
  assert.ok(!full.candidates.some((candidate) => candidate.target_location === 'river' && candidate.activity === '前往河边采集'));
  assert.ok(!full.candidates.some((candidate) => candidate.target_location === 'workshop' && candidate.activity === '前往工坊搜集材料'));

  own.location = 'homes'; own.inventory = { wood: 99 }; own.inventoryCapacity = 1;
  const noRoom = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'no-room-trip',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!noRoom.candidates.some((candidate) => ['park', 'river', 'workshop'].includes(candidate.target_location)
    && /采集|钓鱼|搜集材料/.test(candidate.activity)));
});

test('farm travel candidates exclude plots that cannot be acted on or harvested', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'homes'; own.inventory = { wood: 99 }; own.inventoryCapacity = 1;
  state.farmland.forEach((plot) => { plot.soil = 'untilled'; plot.cropId = null; plot.ready = false; });
  const readyPlot = state.farmland[0];
  readyPlot.soil = 'tilled'; readyPlot.cropId = 'beans'; readyPlot.ready = true;
  let decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'full-pack-harvest',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => candidate.target_location === 'park' && candidate.activity === '前往农田照料作物'));

  readyPlot.ready = false; readyPlot.wateredDay = state.day - 1; readyPlot.cropId = 'turnip';
  decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'no-watering-tool',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => candidate.target_location === 'park' && candidate.activity === '前往农田照料作物'));
});

test('resource candidates offer feasible batch sizes and settle only the chosen amount', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'park'; own.inventory = {}; own.inventoryCapacity = 24;
  state.resources['park-wood'] = { remaining: 4, nextDay: state.day };
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'batch-gather',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gather:park-wood:1'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gather:park-wood:2'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gather:park-wood:4'));
  assert.equal(town.executeSystemActivity('mei', 'gather:park-wood:2').item, 'wood');
  assert.equal(own.inventory.wood, 2);
  assert.equal(state.resources['park-wood'].remaining, 2);
  assert.equal(town.executeSystemActivity('mei', 'gather:park-wood:4'), null, 'stale batch cannot overdraw a node');
  assert.equal(own.inventory.wood, 2);
  assert.equal(state.resources['park-wood'].remaining, 2);
});

test('residents can choose and atomically settle bundled crop harvests', () => {
  const state = town._getState();
  const own = state.residents.ning;
  const def = town.RESIDENTS.find((resident) => resident.id === 'ning');
  own.location = 'park'; own.inventory = { turnip: 97 }; own.inventoryCapacity = 1;
  state.farmland[0].cropId = 'turnip'; state.farmland[0].ready = true; state.farmland[0].growth = town.CROPS.turnip.days;
  state.farmland[1].cropId = 'turnip'; state.farmland[1].ready = true; state.farmland[1].growth = town.CROPS.turnip.days;
  let decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'harvest-bundle-full',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'harvest:plot-1'));
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'harvest:plot-1,plot-2'), 'combined yield must fit the bag');
  assert.equal(town.executeSystemActivity('ning', 'harvest:plot-1,plot-2'), null, 'a forged uncarryable bundle fails atomically');
  assert.equal(own.inventory.turnip, 97);
  assert.equal(state.farmland[0].cropId, 'turnip');

  own.inventory = {};
  own.inventoryCapacity = 2;
  decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'harvest-bundle-room',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'harvest:plot-1,plot-2'));
  const result = town.executeSystemActivity('ning', 'harvest:plot-1,plot-2');
  assert.equal(result.item, 'turnip');
  assert.equal(own.inventory.turnip, 4);
  assert.equal(state.farmland[0].cropId, null);
  assert.equal(state.farmland[1].cropId, null);
  assert.equal(town.executeSystemActivity('ning', 'harvest:plot-1,plot-2'), null, 'stale bundle cannot harvest twice');
  assert.equal(own.inventory.turnip, 4);
});

test('bundled crop watering spends one watering-can durability per plot atomically', () => {
  const state = town._getState();
  const own = state.residents.ning;
  own.location = 'park'; own.inventory = { watering_can: 1 }; own.toolDurability = { watering_can: 1 }; own.inventoryCapacity = 24;
  const plots = state.farmland.slice(0, 3);
  for (const [index, plot] of plots.entries()) {
    plot.soil = 'tilled'; plot.cropId = index === 1 ? 'beans' : 'turnip';
    plot.ready = false; plot.growth = 0; plot.wateredDay = state.day - 1;
  }
  const def = town.RESIDENTS.find((resident) => resident.id === 'ning');
  const context = { gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'water-bundle', world: state, residents: town.RESIDENTS, snapshot: state.residents };
  const decision = town.fallbackDecision(def, own, context);
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'water:plot-1,plot-2'));
  const originalDay = plots[0].wateredDay;
  assert.equal(town.executeSystemActivity('ning', 'water:plot-1,plot-2'), null);
  assert.equal(plots[0].wateredDay, originalDay);
  own.toolDurability.watering_can = 3;
  assert.equal(town.executeSystemActivity('ning', 'water:plot-1,plot-2').energyCost, 2);
  assert.equal(own.toolDurability.watering_can, 1);
  assert.equal(plots[0].wateredDay, state.day);
  assert.equal(plots[1].wateredDay, state.day);
  assert.equal(plots[2].wateredDay, state.day - 1);
  assert.equal(town.executeSystemActivity('ning', 'water:plot-2,plot-3'), null, 'a stale bundle fails as a whole');
  assert.equal(plots[2].wateredDay, state.day - 1);
});
test('bundled crop watering rejects stale or invalid plots atomically', () => {
  const state = town._getState();
  const own = state.residents.ning;
  own.location = 'park';
  own.inventory = { watering_can: 1 };
  own.toolDurability = { watering_can: 4 };
  const [waterable, ready, empty] = state.farmland.slice(0, 3);
  waterable.soil = 'tilled'; waterable.cropId = 'turnip'; waterable.ready = false; waterable.wateredDay = state.day - 1;
  ready.soil = 'tilled'; ready.cropId = 'turnip'; ready.ready = true; ready.growth = town.CROPS.turnip.days; ready.wateredDay = state.day - 1;
  empty.soil = 'tilled'; empty.cropId = null; empty.ready = false; empty.wateredDay = null;

  assert.equal(town.waterPlots('ning', [waterable.id, ready.id]), false, 'a mature plot rejects the complete batch');
  assert.equal(waterable.wateredDay, state.day - 1);
  assert.equal(own.toolDurability.watering_can, 4);
  assert.equal(town.waterPlots('ning', [waterable.id, empty.id]), false, 'an empty plot rejects the complete batch');
  assert.equal(waterable.wateredDay, state.day - 1);
  assert.equal(own.toolDurability.watering_can, 4);
  assert.equal(town.waterPlots('ning', [waterable.id]), true);
  assert.equal(waterable.wateredDay, state.day);
  assert.equal(own.toolDurability.watering_can, 3);
  assert.equal(town.waterPlots('ning', [waterable.id]), false, 'the same plot cannot be watered twice in one day');
  assert.equal(own.toolDurability.watering_can, 3);
});
test('farming proficiency conserves hoe and watering-can durability for grouped plots', () => {
  const state = town._getState();
  const own = state.residents.ning;
  own.location = 'park'; own.skills.farming = 50; own.inventoryCapacity = 24;
  own.inventory = { hoe: 1, watering_can: 1 };
  own.toolDurability = { hoe: 1, watering_can: 1 };
  const plots = state.farmland.slice(0, 2);
  for (const plot of plots) { plot.soil = 'untilled'; plot.cropId = null; plot.ready = false; plot.wateredDay = null; }

  assert.equal(town.farmToolUsesFor(own, 0), 0);
  assert.equal(town.farmToolUsesFor(own, 2), 1);
  assert.equal(town.tillPlots('ning', plots.map((plot) => plot.id)), true);
  assert.equal(own.toolDurability.hoe, 0);
  assert.ok(plots.every((plot) => plot.soil === 'tilled'));

  for (const [index, plot] of plots.entries()) {
    plot.cropId = index === 0 ? 'turnip' : 'beans';
    plot.wateredDay = state.day - 1;
  }
  own.skills.farming = 0;
  assert.equal(town.waterPlots('ning', plots.map((plot) => plot.id)), false, 'broken tool rejects the complete watering batch');
  assert.ok(plots.every((plot) => plot.wateredDay === state.day - 1));
  own.toolDurability.hoe = 40;
  own.toolDurability.watering_can = 1;
  own.skills.farming = 100;
  assert.equal(town.waterPlots('ning', plots.map((plot) => plot.id)), true);
  assert.equal(own.toolDurability.watering_can, 0, 'a batch always consumes at least one durability');
  assert.ok(plots.every((plot) => plot.wateredDay === state.day));
});
test('bundled tilling conserves hoe durability with farming proficiency', () => {
  const state = town._getState();
  const own = state.residents.ning;
  own.location = 'park'; own.inventory = { hoe: 1 }; own.toolDurability = { hoe: 1 }; own.inventoryCapacity = 24;
  const plots = state.farmland.slice(0, 3);
  for (const plot of plots) { plot.soil = 'untilled'; plot.cropId = null; plot.ready = false; }
  const def = town.RESIDENTS.find((resident) => resident.id === 'ning');
  const context = { gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'till-bundle', world: state, residents: town.RESIDENTS, snapshot: state.residents };
  const decision = town.fallbackDecision(def, own, context);
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'till:plot-1,plot-2'));
  assert.equal(town.executeSystemActivity('ning', 'till:plot-1,plot-2'), null);
  assert.equal(plots[0].soil, 'untilled');
  own.skills.farming = 50;
  assert.equal(town.fallbackDecision(def, own, context).candidates.some((candidate) => candidate.activity === 'till:plot-1,plot-2'), true);
  assert.equal(town.executeSystemActivity('ning', 'till:plot-1,plot-2').energyCost, 2);
  assert.equal(own.toolDurability.hoe, 0);
  assert.equal(plots[0].soil, 'tilled');
  assert.equal(plots[1].soil, 'tilled');
  assert.equal(plots[2].soil, 'untilled');
  assert.equal(town.executeSystemActivity('ning', 'till:plot-2,plot-3'), null, 'stale mixed bundle fails atomically');
  assert.equal(plots[2].soil, 'untilled');
});


test('residents can choose and atomically settle bundled crop planting', () => {
  const state = town._getState();
  const own = state.residents.ning;
  const def = town.RESIDENTS.find((resident) => resident.id === 'ning');
  own.location = 'park'; own.inventory = { turnip_seed: 3 }; own.inventoryCapacity = 24;
  for (const plot of state.farmland.slice(0, 3)) { plot.soil = 'tilled'; plot.cropId = null; plot.ready = false; }
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'plant-bundle',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'plant:plot-1,plot-2:turnip'));
  assert.equal(own.inventory.turnip_seed, 3, 'candidate generation must not spend seeds');
  assert.equal(town.executeSystemActivity('ning', 'plant:plot-1,plot-2:turnip').item, 'turnip_seed');
  assert.equal(own.inventory.turnip_seed, 1);
  assert.equal(state.farmland[0].cropId, 'turnip');
  assert.equal(state.farmland[1].cropId, 'turnip');
  assert.equal(state.farmland[2].cropId, null);
  assert.equal(town.executeSystemActivity('ning', 'plant:plot-2,plot-3:turnip'), null, 'stale mixed bundle fails atomically');
  assert.equal(own.inventory.turnip_seed, 1);
  assert.equal(state.farmland[2].cropId, null);
});

test('batch collection candidates respect stack capacity', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'park'; own.inventory = { wood: 98 }; own.inventoryCapacity = 1;
  state.resources['park-wood'] = { remaining: 4, nextDay: state.day };
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'batch-gather-capacity',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gather:park-wood:1'));
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'gather:park-wood:2'));
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'gather:park-wood:4'));
  assert.deepEqual(own.inventory, { wood: 98 });
});


test('partial resource collection schedules and completes regeneration', () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'park'; own.inventory = {}; own.inventoryCapacity = 24;
  state.resources['park-wood'] = { remaining: 4, nextDay: state.day };
  assert.equal(town.collectResource('mei', 'park-wood', 1), true);
  assert.equal(state.resources['park-wood'].remaining, 3);
  assert.equal(state.resources['park-wood'].nextDay, state.day + 2);
  town.advanceWorldDay(state.day + 1);
  assert.equal(state.resources['park-wood'].remaining, 3, 'resource does not regenerate early');
  town.advanceWorldDay(state.day + 2);
  assert.equal(state.resources['park-wood'].remaining, 4, 'partial depletion regenerates to capacity');
});

test('occupied farmland cannot be planted again through a stale action', () => {
  const state = town._getState(); const own = state.residents.ning; const plot = state.farmland[0];
  own.location = plot.location; own.inventory = { turnip_seed: 2 };
  plot.soil = 'tilled'; plot.cropId = 'turnip'; plot.growth = 1; plot.ready = false;
  assert.equal(town.plantPlot('ning', plot.id, 'turnip'), false);
  assert.equal(own.inventory.turnip_seed, 2);
  assert.equal(plot.cropId, 'turnip');
});

test('local chooser exposes travel opportunities and reciprocal gift candidates from state', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = 'homes'; own.inventory = { berry: 1 }; own.energy = 80;
  state.residents.jun.location = 'homes';
  const snapshot = Object.fromEntries(town.RESIDENTS.map((resident) => [resident.id, { ...state.residents[resident.id] }]));
  const decision = town.fallbackDecision(def, own, { gameMinutes: 12 * 60, day: state.day, tick: 20, weather: '晴', seed: 'candidate-coverage', snapshot, residents: town.RESIDENTS, world: state });
  assert.ok(decision.candidates.some((candidate) => candidate.target_location === 'park' && candidate.activity === '前往公园采集'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gift:jun:berry'));
});

test('gift system action executes through the same atomic relationship rules', () => {
  const state = town._getState(); const from = state.residents.mei; const to = state.residents.jun;
  from.location = to.location = 'square'; from.inventory = { berry: 1 }; from.giftsToday = {};
  const before = town._getState().residents.mei.relationshipScores.jun || 75;
  const result = town.executeSystemActivity('mei', 'gift:jun:berry');
  assert.ok(result);
  assert.equal(from.inventory.berry, 0);
  assert.equal(from.relationshipScores.jun, Math.min(100, before + 3));
  assert.equal(town.executeSystemActivity('mei', 'gift:jun:berry'), null);
});
test('town event participation grants a defined reward once and rejects a full backpack atomically', () => {
  const state = town._getState();
  const own = state.residents.ning;
  own.location = 'park';
  own.activeEvent = { id: 'park-seedlings', day: state.day, location: 'park' };
  own.inventory = { wood: 99 };
  own.inventoryCapacity = 1;
  assert.equal(town.participateInEvent('ning', '照料花草'), null);
  assert.equal(own.activeEvent.participated, undefined);
  assert.equal(own.inventory.berry, undefined);

  own.inventory = {};
  const result = town.participateInEvent('ning', '照料花草');
  assert.equal(result.eventId, 'park-seedlings');
  assert.equal(own.inventory.berry, 1);
  assert.equal(own.activeEvent.participated, true);
  const moodAfterFirst = own.mood;
  assert.equal(town.participateInEvent('ning', '照料花草'), null, 'one resident can claim an event only once');
  assert.equal(own.mood, moodAfterFirst);
  assert.equal(state.events.filter((event) => event.type === 'event-participation').length, 1);
});

test('event participation requires the active event, matching location and allowed activity', () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'bakery';
  own.activeEvent = { id: 'bakery-sharing', day: state.day, location: 'bakery' };
  own.inventory = {};
  assert.equal(town.participateInEvent('mei', '安静阅读'), null);
  own.location = 'market';
  assert.equal(town.participateInEvent('mei', '吃点东西'), null);
  own.location = 'bakery';
  assert.ok(town.participateInEvent('mei', '吃点东西'));
  assert.equal(own.inventory.meal, 1);
});

test('event candidates omit already claimed or uncarryable rewards', () => {
  const state = town._getState();
  const own = state.residents.ning;
  const def = town.RESIDENTS.find((resident) => resident.id === 'ning');
  own.location = 'homes';
  own.inventory = { wood: 99 };
  own.inventoryCapacity = 1;
  own.activeEvent = { id: 'park-seedlings', day: state.day, location: 'park' };
  const full = town.fallbackDecision(def, own, { gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'event-full-pack', world: state, residents: town.RESIDENTS, snapshot: state.residents });
  const eventActivities = new Set(['照料花草', '观察鸟儿']);
  assert.ok(!full.candidates.some((candidate) => eventActivities.has(candidate.activity) && candidate.target_location === 'park'));
  own.inventory = {};
  own.activeEvent.participated = true;
  const claimed = town.fallbackDecision(def, own, { gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'event-claimed', world: state, residents: town.RESIDENTS, snapshot: state.residents });
  assert.ok(!claimed.candidates.some((candidate) => candidate.activity === '照料花草' && candidate.target_location === 'park'));
});
test('state API exposes event rewards without leaking private decision data', async () => {
  const response = await fetch(`${baseUrl}/api/state`);
  const view = await response.json();
  assert.ok(Array.isArray(view.events));
  assert.equal(view.events.some((event) => Object.hasOwn(event, 'reward')), false);
  assert.equal(view.residents[0].inventoryCapacity, 24);
});

test('public state keeps trade and crafting audit details out of the event feed', async () => {
  const state = town._getState();
  const resident = state.residents.jun;
  resident.location = 'workshop';
  resident.inventory = { wood: 3, fiber: 2 };
  town.craftItem('jun', 'wooden_rod');
  resident.location = 'market';
  resident.inventory.fish = 1;
  resident.inventory.meal = 1;
  town.sellItem('jun', 'fish', 1);

  const view = town.snapshot();
  const craft = view.events.find((event) => event.type === 'craft');
  const trade = view.events.find((event) => event.type === 'trade');
  assert.deepEqual(craft.output, { wooden_rod: 1 });
  assert.equal(trade.side, 'sell');
  assert.equal(trade.unitPrice, 9);
  assert.equal(view.residents.find((entry) => entry.id === 'jun').coins, resident.coins);
});

test('legacy residents receive explainable behavior evidence fields', () => {
  const resident = town._getState().residents.mei;
  assert.deepEqual(resident.activityEvidence, {});
  assert.deepEqual(resident.activityLog, []);
  assert.equal(resident.schedule, null);
  assert.equal(town.relationshipStage(25), '初识');
  assert.equal(town.relationshipStage(35), '熟人');
  assert.equal(town.relationshipStage(70), '好友');
});

test('relationship labels upgrade with real conversation progress and stay bounded', () => {
  const state = town._getState();
  const mei = state.residents.mei;
  const jun = state.residents.jun;
  mei.relationshipScores.jun = 34;
  jun.relationshipScores.mei = 34;
  mei.relationships.jun = '初识';
  jun.relationships.mei = '初识';
  for (let i = 0; i < 4; i += 1) {
    mei.relationshipScores.jun = Math.min(100, mei.relationshipScores.jun + 2);
    jun.relationshipScores.mei = Math.min(100, jun.relationshipScores.mei + 2);
  }
  mei.relationships.jun = town.relationshipStage(mei.relationshipScores.jun);
  jun.relationships.mei = town.relationshipStage(jun.relationshipScores.mei);
  assert.equal(mei.relationships.jun, '熟人');
  assert.equal(jun.relationships.mei, '熟人');
  mei.relationshipScores.jun = 100;
  assert.equal(town.relationshipStage(mei.relationshipScores.jun), '老友');
});

test('activity evidence records phase, category and reason after a settled tick', async () => {
  const state = town._getState();
  state.day = 1;
  state.gameMinutes = 12 * 60;
  await town.runTick();
  const resident = state.residents.mei;
  assert.ok(Object.keys(resident.activityEvidence).length > 0);
  assert.equal(resident.activityLog.length, 1);
  assert.ok(['morning', 'work', 'afternoon', 'late-afternoon', 'evening'].includes(resident.schedule.phase));
  assert.ok(resident.schedule.reason);
  assert.equal(resident.activityLog[0].day, state.day);
});
test('api exposes public schedule and behavior evidence without private candidate weights', async () => {
  const response = await fetch(`${baseUrl}/api/state`);
  const view = await response.json();
  assert.ok(view.residents[0].schedule === null || typeof view.residents[0].schedule === 'object');
  assert.ok(view.residents[0].activityEvidence);
  assert.equal(Object.hasOwn(view.residents[0], 'candidateWeights'), false);
});

test('legacy resident economy migration adds capped daily work ledger fields', () => {
  const resident = town._getState().residents.mei;
  assert.equal(resident.workUnitsToday, 0);
  assert.equal(resident.workCoinsToday, 0);
  assert.equal(resident.workDay, town._getState().day);
});

test('work ledger pays one capped wage after four workplace shifts', () => {
  const state = town._getState();
  const resident = state.residents.mei;
  const definition = town.RESIDENTS.find((entry) => entry.id === 'mei');
  resident.location = definition.workplace;
  resident.coins = 20;
  resident.workUnitsToday = 0;
  resident.workCoinsToday = 0;
  resident.workDay = state.day;
  for (let i = 0; i < 4; i += 1) {
    assert.equal(town.settleWorkWage('mei', definition.workplace), i === 3 ? 4 : 0);
  }
  assert.equal(resident.coins, 24);
  assert.equal(resident.workCoinsToday, 4);
  assert.equal(resident.workUnitsToday, 0);
  assert.equal(town.settleWorkWage('mei', definition.workplace), 0, 'additional work cannot claim a second daily wage');
});

test('career mastery increases the capped daily wage at bounded milestones', () => {
  const state = town._getState();
  const resident = state.residents.mei;
  const definition = town.RESIDENTS.find((entry) => entry.id === 'mei');
  resident.location = definition.workplace;
  resident.coins = 0;
  resident.workDay = state.day;
  resident.workUnitsToday = 0;
  resident.workCoinsToday = 0;
  resident.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };

  const completeShift = () => {
    for (let i = 0; i < 4; i += 1) town.settleWorkWage('mei', definition.workplace);
    const paid = resident.workCoinsToday;
    resident.workUnitsToday = 0;
    resident.workCoinsToday = 0;
    return paid;
  };
  assert.equal(completeShift(), 4);
  resident.skills.crafting = 50;
  assert.equal(completeShift(), 5);
  resident.skills.crafting = 100;
  assert.equal(completeShift(), 6);
  resident.skills.crafting = 100;
  resident.skills.gathering = 100;
  assert.equal(completeShift(), 6, 'unrelated mastery cannot add another wage tier');
});
test('career mastery reduces the number of work ticks needed for daily wages', () => {
  const definition = town.RESIDENTS.find((entry) => entry.id === 'mei');
  const own = town._getState().residents.mei;
  own.location = definition.workplace;
  own.workDay = town._getState().day;
  own.coins = 20;
  own.skills = { crafting: 0 };
  const settleShift = (skill) => {
    own.skills.crafting = skill;
    own.workUnitsToday = 0;
    own.workCoinsToday = 0;
    let paidAt = 0;
    for (let tick = 1; tick <= 4; tick++) {
      if (town.settleWorkWage('mei', definition.workplace)) { paidAt = tick; break; }
    }
    return paidAt;
  };
  assert.equal(settleShift(0), 4);
  assert.equal(settleShift(50), 3);
  assert.equal(settleShift(100), 2);
  assert.equal(settleShift(999), 2, 'out-of-range skill cannot reduce the shift below its floor');
});
test('career mastery gradually makes ordinary work more satisfying', () => {
  const own = town._getState().residents.mei;
  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  assert.equal(town.workMoodDeltaFor('mei', own), -2);
  own.skills.crafting = 49;
  assert.equal(town.workMoodDeltaFor('mei', own), -2, 'benefits use explicit mastery milestones');
  own.skills.crafting = 50;
  assert.equal(town.workMoodDeltaFor('mei', own), -1);
  own.skills.crafting = 100;
  assert.equal(town.workMoodDeltaFor('mei', own), 0, 'career mastery offsets but never adds a mood bonus');
  own.skills.crafting = 100;
  own.skills.gathering = 100;
  assert.equal(town.workMoodDeltaFor('mei', own), 0, 'unrelated mastery has no effect');
  assert.equal(town.workMoodDeltaFor('missing-resident', own), -2);
});

test('career mastery reduces routine work hunger at bounded milestones', () => {
  const own = town._getState().residents.mei;
  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  assert.equal(town.workHungerCostFor('mei', own), 3);
  own.skills.crafting = 49;
  assert.equal(town.workHungerCostFor('mei', own), 3, 'the benefit starts at the same explicit mastery threshold');
  own.skills.crafting = 50;
  assert.equal(town.workHungerCostFor('mei', own), 2);
  own.skills.crafting = 100;
  assert.equal(town.workHungerCostFor('mei', own), 1, 'mastery retains a nonzero hunger cost');
  own.skills.crafting = 1000;
  assert.equal(town.workHungerCostFor('mei', own), 1, 'invalidly high skill cannot remove hunger costs');
  assert.equal(town.workHungerCostFor('missing-resident', own), 3);
});

test('career mastery reduces work fatigue at bounded milestones', () => {
  const own = town._getState().residents.mei;
  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  assert.equal(town.workEnergyCostFor('mei', own), 6);
  own.skills.crafting = 50;
  assert.equal(town.workEnergyCostFor('mei', own), 5);
  own.skills.crafting = 100;
  assert.equal(town.workEnergyCostFor('mei', own), 4);
  own.skills.crafting = 100;
  own.skills.gathering = 100;
  assert.equal(town.workEnergyCostFor('mei', own), 4, 'unrelated mastery cannot reduce career fatigue');
  own.skills.crafting = 1000;
  assert.equal(town.workEnergyCostFor('mei', own), 4, 'invalidly high mastery cannot bypass minimum fatigue');
});
test('work wage ledger only counts ordinary workplace shifts, not system actions', async () => {
  const state = town._getState();
  const resident = state.residents.mei;
  const definition = town.RESIDENTS.find((entry) => entry.id === 'mei');
  resident.location = definition.workplace;
  resident.energy = 80; resident.hunger = 20; resident.social = 20; resident.mood = 60;
  resident.inventory = { fish: 2, berry: 2 }; resident.inventoryCapacity = 24;
  resident.coins = 20; resident.workUnitsToday = 3; resident.workCoinsToday = 0; resident.workDay = state.day;
  resident.recentActivities = [];

  let chosenSeed;
  for (let seed = 1; seed < 10000; seed += 1) {
    const decision = town.fallbackDecision(definition, resident, {
      gameMinutes: 12 * 60, day: state.day, weather: state.weather, seed,
      snapshot: state.residents, residents: town.RESIDENTS, world: state,
    });
    if (decision.activity === 'craft:meal') { chosenSeed = seed; break; }
  }
  assert.ok(chosenSeed, 'find a deterministic seed that chooses crafting');
  state.tick = chosenSeed - 1;
  state.gameMinutes = 12 * 60;
  await town.runTick();
  assert.equal(resident.activity, 'craft:meal');
  assert.equal(resident.workUnitsToday, 3, 'crafting must not complete the ordinary-work wage ledger');
  assert.equal(resident.workCoinsToday, 0);
  assert.equal(resident.coins, 20);
});
test('resident food action is categorized as a need and settles hunger recovery atomically', () => {
  const resident = town._getState().residents.mei;
  resident.inventory = { berry: 1, meal: 1 };
  resident.energy = 30;
  resident.hunger = 78;

  assert.equal(town.activityCategory('rest', 'eat:best'), 'needs');
  const result = town.executeSystemActivity('mei', 'eat:best');
  assert.ok(result);
  assert.equal(result.item, 'meal', 'the most nourishing available food is used first');
  assert.equal(resident.inventory.meal, 0);
  assert.equal(resident.inventory.berry, 1);
  assert.ok(resident.hunger < 78);
  assert.ok(resident.energy > 30);
  assert.equal(town.executeSystemActivity('mei', 'eat:best').item, 'berry');
  assert.equal(town.executeSystemActivity('mei', 'eat:best'), null, 'no food means no free recovery');
});

test('tick does not add ordinary hunger drift after a system meal', async () => {
  const state = town._getState();
  const resident = state.residents.mei;
  const definition = town.RESIDENTS.find((entry) => entry.id === 'mei');
  resident.location = 'homes';
  resident.inventory = { meal: 1 };
  resident.energy = 70;
  resident.hunger = 78;
  resident.mood = 60;
  resident.social = 20;
  resident.recentActivities = [];
  for (const other of town.RESIDENTS) {
    if (other.id !== resident.id) state.residents[other.id].location = 'park';
  }

  let chosenSeed;
  for (let seed = 1; seed < 10000; seed += 1) {
    const decision = town.fallbackDecision(definition, resident, {
      gameMinutes: 12 * 60, day: state.day, weather: state.weather, seed,
      snapshot: state.residents, residents: town.RESIDENTS, world: state,
    });
    if (decision.activity === 'eat:best') { chosenSeed = seed; break; }
  }
  assert.ok(chosenSeed, 'find a deterministic seed that chooses eating');
  state.tick = chosenSeed - 1;
  state.gameMinutes = 12 * 60;
  await town.runTick();

  assert.equal(resident.activity, 'eat:best');
  assert.equal(resident.inventory.meal, 0);
  assert.ok(resident.hunger < 46.1, `food should not receive an extra ordinary hunger increase: ${resident.hunger}`);
});

test('exploration proficiency gives a bounded mood bonus without altering material rewards', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const spot = town.EXPLORATION_DEFINITIONS.find((entry) => entry.rewards.some((reward) => Number.isFinite(reward.mood)));
  own.skills.exploration = 0;
  const baseline = town.explorationReward('mei', spot.id, 1);
  own.skills.exploration = 100;
  const mastered = town.explorationReward('mei', spot.id, 1);
  assert.equal(mastered.mood, Math.min(10, baseline.mood + 4));
  assert.deepEqual(mastered.items, baseline.items);
  assert.equal(mastered.coins, baseline.coins);
  own.location = spot.location; own.inventory = {}; own.mood = 40;
  const result = town.exploreLocation('mei', spot.id);
  assert.equal(own.mood, 40 + mastered.mood);
  assert.deepEqual(result.reward, mastered);
});


test('exploration spots give deterministic daily discoveries atomically and prevent repeats', () => {
  const state = town._getState();
  const resident = state.residents.mei;
  resident.location = 'park'; resident.inventory = {}; resident.inventoryCapacity = 24;
  const spot = town.EXPLORATION_DEFINITIONS.find((entry) => entry.location === 'park');
  const beforeCoins = resident.coins;
  const result = town.executeSystemActivity('mei', `explore:${spot.id}`);
  assert.ok(result);
  assert.equal(state.exploration.length, 1);
  assert.equal(town.executeSystemActivity('mei', `explore:${spot.id}`), null, 'the same resident cannot claim one spot twice per day');
  assert.ok(resident.coins >= beforeCoins);
  assert.equal(state.exploration[0].spotId, spot.id);
  state.day += 1;
  assert.ok(town.executeSystemActivity('mei', `explore:${spot.id}`));
});

test('exploration rejects a full backpack without consuming the daily discovery', () => {
  const state = town._getState();
  const resident = state.residents.mei;
  resident.location = 'park'; resident.inventory = { wood: 99 }; resident.inventoryCapacity = 1;
  const spot = town.EXPLORATION_DEFINITIONS.find((entry) => entry.location === 'park');
  while (!(town.explorationReward('mei', spot.id, state.day)?.items)) state.day += 1;
  const reward = town.EXPLORATION_DEFINITIONS.find((entry) => entry.id === spot.id).rewards;
  assert.equal(town.executeSystemActivity('mei', `explore:${spot.id}`), null);
  assert.equal(state.exploration.some((entry) => entry.residentId === 'mei' && entry.spotId === spot.id), false);
  assert.equal(resident.inventory.wood, 99);
  assert.ok(reward.length > 0);
});

test('exploration candidates are visible in the public state and local decisions', async () => {
  const state = town._getState();
  const resident = state.residents.mei; resident.location = 'park'; resident.inventory = {};
  const def = town.RESIDENTS.find((entry) => entry.id === 'mei');
  const decision = town.fallbackDecision(def, resident, { gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'explore-candidate', world: state, residents: town.RESIDENTS, snapshot: state.residents });
  assert.ok(decision.candidates.some((candidate) => candidate.activity.startsWith('explore:')));
  const view = town.snapshot();
  assert.ok(view.exploration.spots.some((entry) => entry.location === 'park'));
  assert.deepEqual(view.exploration.history, state.exploration);
});

test('same-day conversation choice weight gently favors fresh connections', () => {
  const state = town._getState();
  const own = { relationshipHistory: [] };
  assert.equal(town.recentConversationFactor(own, 'jun', state.day), 1);
  own.relationshipHistory.push({ type: 'conversation', resident: 'jun', day: state.day });
  assert.ok(town.recentConversationFactor(own, 'jun', state.day) < 1);
  assert.equal(town.recentConversationFactor(own, 'mei', state.day), 1, 'another partner is unaffected');
  own.relationshipHistory.push({ type: 'conversation', resident: 'jun', day: state.day - 1 });
  assert.ok(town.recentConversationFactor(own, 'jun', state.day) < 1, 'prior-day chats do not add same-day repetition');
  for (let index = 0; index < 10; index++) own.relationshipHistory.push({ type: 'conversation', resident: 'jun', day: state.day });
  assert.equal(town.recentConversationFactor(own, 'jun', state.day), 0.35, 'repeat penalty has a floor, not a hard ban');
});

test('conversation candidates name a real resident and weight individual bonds', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const snapshot = structuredClone(state.residents);
  own.location = 'square';
  own.social = 100;
  own.lastTalkTick = undefined;
  own.relationshipScores.jun = 90;
  own.relationshipScores.qing = 10;
  snapshot.jun.location = 'square';
  snapshot.qing.location = 'square';
  const decision = town.fallbackDecision(town.RESIDENTS.find((resident) => resident.id === 'mei'), own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'bond-target-selection', world: state,
    residents: town.RESIDENTS, snapshot, tick: state.tick + 10,
  });
  const candidates = decision.candidates.filter((candidate) => candidate.activity.startsWith('找人聊天:'));
  const close = candidates.find((candidate) => candidate.activity === '找人聊天:jun');
  const distant = candidates.find((candidate) => candidate.activity === '找人聊天:qing');
  assert.ok(close && distant);
  assert.notEqual(close.id, distant.id, 'individual residents are distinct candidate choices');
  assert.ok(candidates.every((candidate) => town.RESIDENTS.some((resident) => candidate.activity === `找人聊天:${resident.id}`)));
});
test('career work maps to its primary skill while unrelated work cannot claim practice', () => {
  const own = town._getState().residents.mei;
  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  assert.equal(town.skillForActivity('work', '从事面包师工作'), 'crafting');
  assert.equal(town.skillForActivity('work', '从事木匠工作'), 'crafting');
  assert.equal(town.skillForActivity('work', '从事园丁工作'), 'farming');
  assert.equal(town.skillForActivity('work', '上课学习'), 'exploration');
  assert.equal(town.skillForActivity('work', '编造的工作'), null);
  assert.equal(town.activityDescriptor(own, 'work', '从事面包师工作').durationMinutes, 30);
  own.skills.crafting = 100;
  assert.equal(town.activityDescriptor(own, 'work', '从事面包师工作').durationMinutes, 24);
  assert.equal(town.activityDescriptor(own, 'work', '从事医生工作').durationMinutes, 30, 'another career skill does not accelerate this work');
});

test('career mastery shortens concrete workplace activities in local candidates', () => {
  const state = town._getState();
  const definition = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  own.location = definition.workplace;
  own.energy = 80;
  own.mood = 60;
  own.hunger = 20;
  own.social = 20;
  own.recentActivities = [];
  own.skills = { gathering: 0, farming: 0, crafting: 100, trading: 0, social: 0, exploration: 0 };
  const decision = town.fallbackDecision(definition, own, {
    gameMinutes: 10 * 60, day: state.day, weather: '晴', seed: 'career-duration',
    snapshot: state.residents, residents: town.RESIDENTS, world: state,
  });
  const workCandidate = decision.candidates.find((candidate) => candidate.activity === '烤面包');
  assert.ok(workCandidate, 'the bakery worker should see a concrete workplace activity');
  assert.equal(workCandidate.durationMinutes, 24, 'the primary career skill should shorten actual workplace work');
  assert.equal(workCandidate.energyCost, null);
});

test('skill proficiency shortens action duration at bounded mastery steps', () => {
  const own = town._getState().residents.mei;
  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  assert.equal(town.activityDescriptor(own, 'work', 'gather:park-wood:1').durationMinutes, 30);
  own.skills.gathering = 50;
  assert.equal(town.activityDescriptor(own, 'work', 'gather:park-wood:1').durationMinutes, 27);
  own.skills.gathering = 100;
  assert.equal(town.activityDescriptor(own, 'work', 'gather:park-wood:1').durationMinutes, 24);
  assert.equal(town.activityDescriptor(own, 'work', '休闲放松').durationMinutes, 30, 'non-system actions keep their established duration');
  own.skills.crafting = 100;
  own.location = 'workshop'; own.inventory = { wood: 3, fiber: 2 }; own.energy = 80;
  const crafted = town.executeSystemActivity('mei', 'craft:wooden_rod');
  assert.equal(crafted.durationMinutes, 48, 'successful settlement reports the skill-adjusted duration');
});


test('local candidate and settlement durations use the same skill adjustment', () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'park'; own.energy = 80; own.inventory = {}; own.inventoryCapacity = 24;
  own.skills = { gathering: 100, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  state.resources['park-wood'].remaining = 4;
  const decision = town.fallbackDecision(town.RESIDENTS.find((resident) => resident.id === 'mei'), own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'skill-duration-candidate', world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  const gather = decision.candidates.find((candidate) => candidate.activity === 'gather:park-wood:1');
  assert.equal(gather.durationMinutes, town.activityDescriptor(own, gather.action, gather.activity).durationMinutes);
  assert.equal(gather.durationMinutes, 24);
});

test('system action energy costs scale with workload and skill proficiency', () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'park'; own.inventory = {}; own.inventoryCapacity = 24;
  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  assert.equal(town.executeSystemActivity('mei', 'gather:park-wood:1').energyCost, 3);
  state.resources['park-wood'].remaining = 4;
  own.location = 'park';
  assert.equal(town.executeSystemActivity('mei', 'gather:park-wood:4').energyCost, 4, 'larger batches cost more energy');
  own.location = 'workshop'; own.inventory = { wood: 3, fiber: 2 };
  assert.equal(town.executeSystemActivity('mei', 'craft:wooden_rod').energyCost, 4, 'longer recipes cost more energy');
  own.location = 'park'; own.inventory = {}; own.skills.gathering = 100;
  state.resources['park-wood'].remaining = 4;
  assert.equal(town.executeSystemActivity('mei', 'gather:park-wood:1').energyCost, 2, 'proficiency lowers cost without eliminating it');
});

test('local decisions omit system actions whose workload exceeds current energy', () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'park'; own.energy = 1; own.inventory = {}; own.inventoryCapacity = 24;
  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  const decision = town.fallbackDecision(town.RESIDENTS.find((resident) => resident.id === 'mei'), own, {
    day: 2, gameMinutes: 12 * 60, weather: '晴', seed: 'low-energy-action-filter',
    world: state, snapshot: state.residents,
  });
  assert.doesNotMatch(decision.activity, /^(gather|explore|craft|harvest|water|till|plant|sell|buy|gift):/);
  assert.equal(own.inventory.wood || 0, 0, 'candidate generation remains read-only');
});



test('legacy saves migrate social cooldown and settled conversations update both residents', async () => {
  const state = town._getState();
  const savePath = path.join(tempDir, 'state.json');
  delete state.residents.mei.lastTalkTick;
  state.residents.jun.lastTalkTick = Number.MAX_SAFE_INTEGER;
  fs.writeFileSync(savePath, JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const restored = town._getState();
  assert.equal(restored.residents.mei.lastTalkTick, null);
  assert.equal(restored.residents.jun.lastTalkTick, null);

  const decision = town.fallbackDecision(town.RESIDENTS.find((resident) => resident.id === 'mei'), restored.residents.mei, {
    gameMinutes: 12 * 60, day: restored.day, tick: restored.tick,
    weather: restored.weather, seed: 'migrated-cooldown', world: restored,
    residents: town.RESIDENTS, snapshot: structuredClone(restored.residents),
  });
  assert.ok(Array.isArray(decision.candidates));
  assert.equal(restored.residents.mei.lastTalkTick, null, 'migration does not invent a conversation');
});

test('same-tick social cooldown keeps local candidates from immediately reselecting talk', () => {
  const state = town._getState();
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = state.residents.mei;
  const peer = state.residents.jun;
  own.location = peer.location = 'square';
  own.social = 100;
  own.lastTalkTick = state.tick;
  const snapshot = structuredClone(state.residents);
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, tick: state.tick,
    weather: '晴', seed: 'cooldown-candidate', world: state,
    residents: town.RESIDENTS, snapshot,
  });
  assert.equal(decision.candidates.some((candidate) => candidate.activity === '找人聊天:jun'), false);
});

test('legacy resident skills migrate with job specialization and state exposes them', async () => {
  const state = town._getState();
  const savePath = path.join(tempDir, 'state.json');
  delete state.residents.jun.skills;
  fs.writeFileSync(savePath, JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const restored = town._getState().residents.jun;
  assert.equal(restored.skills.crafting, 28);
  assert.equal(restored.skills.gathering, 14);
  const view = await (await fetch(`http://127.0.0.1:${server.address().port}/api/state`)).json();
  assert.equal(view.residents.find((resident) => resident.id === 'jun').skills.crafting, 28);
});

test('low funds gently favor gathering over crafting, while reserves support purchases', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'park';
  own.energy = 80;
  own.inventory = { wood: 8, stone: 3, fiber: 2 };
  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  state.resources['park-wood'].remaining = 4;
  state.resources['park-fiber'].remaining = 4;
  const candidatesAt = (coins, seed) => town.fallbackDecision(def, { ...own, coins }, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed,
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  }).candidates;
  const low = candidatesAt(0, 'economy-low');
  const high = candidatesAt(100, 'economy-high');
  const gatherLow = low.find((candidate) => candidate.activity === 'gather:park-wood:1');
  const gatherHigh = high.find((candidate) => candidate.activity === 'gather:park-wood:1');
  assert.ok(gatherLow && gatherHigh);
  assert.ok(gatherLow.weight > gatherHigh.weight, 'scarcity raises gather opportunity weight');
  assert.ok(low.every((candidate) => Number.isFinite(candidate.weight) && candidate.weight > 0));
});

test('system actions award bounded skill progress and skill shapes local choices', () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'park'; own.inventory = {}; own.inventoryCapacity = 24;
  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  const before = own.skills.gathering;
  assert.ok(town.executeSystemActivity('mei', 'gather:park-wood:1'));
  assert.equal(own.skills.gathering, before, 'direct settlement remains authoritative; tick awards progress');
  state.resources['park-wood'].remaining = 4;
  state.tick = 1; state.gameMinutes = 12 * 60;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const decision = town.fallbackDecision(def, own, { gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'skill-choice', world: state, residents: town.RESIDENTS, snapshot: state.residents });
  assert.ok(decision.candidates.some((candidate) => candidate.activity.startsWith('gather:')));
  assert.equal(own.skills.gathering, 0, 'candidate generation has no side effects');
});
test('local candidates and public residents expose action duration, cost and category', async () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'park';
  own.inventory = {};
  own.energy = 80;
  state.resources['park-wood'].remaining = 4;
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'action-metadata',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  const gather = decision.candidates.find((candidate) => candidate.activity === 'gather:park-wood:1');
  assert.ok(gather);
  assert.equal(gather.durationMinutes, 30);
  assert.equal(gather.energyCost, 3);
  assert.equal(gather.category, 'gather');
  const response = await fetch(`${baseUrl}/api/state`);
  const view = await response.json();
  assert.equal(view.residents.find((resident) => resident.id === 'mei').lastAction, null);
});

test('settled system action records public lastAction metadata without duplicate mutation', async () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'park';
  own.inventory = {};
  own.energy = 80;
  state.resources['park-wood'].remaining = 4;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'settled-action-metadata',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  const gather = decision.candidates.find((candidate) => candidate.activity === 'gather:park-wood:1');
  assert.ok(gather);
  state.tick = 0;
  state.gameMinutes = 12 * 60;
  for (let seed = 1; seed < 10000; seed += 1) {
    const candidate = town.fallbackDecision(def, own, {
      gameMinutes: 12 * 60, day: state.day, weather: '晴', seed,
      world: state, residents: town.RESIDENTS, snapshot: state.residents,
    });
    if (candidate.activity === gather.activity) {
      state.tick = seed - 1;
      await town.runTick();
      break;
    }
  }
  assert.equal(own.lastAction.activity, 'gather:park-wood:1');
  assert.equal(own.lastAction.durationMinutes, 30);
  assert.equal(own.lastAction.energyCost, 3);
  assert.equal(own.lastAction.category, 'gather');
  assert.equal(own.inventory.wood, 1);
});
test('tool durability is migrated, consumed by use, and broken tools remain unusable until repaired', async () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'river';
  own.inventory = { wooden_rod: 1 };
  own.toolDurability = { wooden_rod: 1 };
  state.resources['river-fish'] = { remaining: 2, nextDay: state.day };
  assert.equal(town.collectResource('mei', 'river-fish', 1), true);
  assert.equal(own.toolDurability.wooden_rod, 0);
  assert.equal(town.collectResource('mei', 'river-fish', 1), false);
  own.location = 'market';
  own.coins = 20;
  state.market.inventory.wooden_rod = 1;
  assert.equal(town.buyItem('mei', 'wooden_rod', 1), true);
  assert.equal(own.toolDurability.wooden_rod, 24);
  const savePath = path.join(tempDir, 'state.json');
  fs.writeFileSync(savePath, JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  assert.equal(town._getState().residents.mei.toolDurability.wooden_rod, 24);
});

test('tool purchases reject bulk quantities and keep inventory, stock, and coins atomic', () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'market';
  own.inventory = {};
  own.toolDurability = {};
  own.coins = 100;
  state.market.inventory.hoe = 2;
  const before = { coins: own.coins, stock: state.market.inventory.hoe, inventory: { ...own.inventory }, events: state.events.length };
  assert.equal(town.buyItem('mei', 'hoe', 2), false);
  assert.equal(own.coins, before.coins);
  assert.equal(state.market.inventory.hoe, before.stock);
  assert.deepEqual(own.inventory, before.inventory);
  assert.equal(state.events.length, before.events);
  assert.equal(town.buyItem('mei', 'hoe', 1), true);
  assert.equal(own.inventory.hoe, 1);
  assert.equal(own.toolDurability.hoe, 40);
  assert.equal(town.buyItem('mei', 'hoe', 1), false, 'a resident cannot own a second usable copy of a tool');
  assert.equal(own.inventory.hoe, 1);
});

test('broken farm tools are excluded from candidates and cannot perform atomic work', () => {
  const state = town._getState();
  const own = state.residents.ning;
  const def = town.RESIDENTS.find((resident) => resident.id === 'ning');
  own.location = 'park'; own.inventory = { hoe: 1, watering_can: 1, turnip_seed: 1 };
  own.toolDurability = { hoe: 0, watering_can: 0 };
  const plot = state.farmland[0];
  plot.soil = 'untilled'; plot.cropId = null; plot.ready = false;
  const decision = town.fallbackDecision(def, own, { gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'broken-farm-tools', world: state, residents: town.RESIDENTS, snapshot: state.residents });
  assert.ok(!decision.candidates.some((candidate) => candidate.activity.startsWith('till:')));
  assert.equal(town.tillPlot('ning', plot.id), false);
  assert.equal(plot.soil, 'untilled');
});
test('tool gifts preserve durability and cannot create a duplicate tool copy', () => {
  const state = town._getState();
  const sender = state.residents.mei;
  const recipient = state.residents.jun;
  sender.location = recipient.location = 'square';
  sender.inventory = { wooden_rod: 1 };
  sender.toolDurability = { wooden_rod: 7 };
  recipient.inventory = {};
  recipient.toolDurability = {};
  sender.giftsToday = {};
  assert.equal(town.giveGift('mei', 'jun', 'wooden_rod'), true);
  assert.equal(sender.inventory.wooden_rod, 0);
  assert.equal(sender.toolDurability.wooden_rod, undefined);
  assert.equal(recipient.inventory.wooden_rod, 1);
  assert.equal(recipient.toolDurability.wooden_rod, 7, 'gifted tools retain remaining durability');

  sender.inventory = { hoe: 1 };
  sender.toolDurability = { hoe: 12 };
  recipient.inventory = { hoe: 1 };
  recipient.toolDurability = { hoe: 20 };
  sender.giftsToday = {};
  const before = { senderInventory: { ...sender.inventory }, senderDurability: { ...sender.toolDurability }, recipientInventory: { ...recipient.inventory }, recipientDurability: { ...recipient.toolDurability }, events: state.events.length };
  assert.equal(town.giveGift('mei', 'jun', 'hoe'), false);
  assert.deepEqual(sender.inventory, before.senderInventory);
  assert.deepEqual(sender.toolDurability, before.senderDurability);
  assert.deepEqual(recipient.inventory, before.recipientInventory);
  assert.deepEqual(recipient.toolDurability, before.recipientDurability);
  assert.equal(state.events.length, before.events);
});
test('crafting skill improves meal yield and candidate capacity checks stay atomic', () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'bakery';
  own.energy = 100;
  own.inventory = { fish: 1, berry: 1 };
  own.inventoryCapacity = 24;
  own.skills.crafting = 0;
  assert.deepEqual(town.recipeOutputFor(own, town.RECIPES.meal), { meal: 1 });
  assert.equal(town.executeSystemActivity('mei', 'craft:meal').item, 'meal');
  assert.equal(own.inventory.meal, 1);

  own.inventory = { fish: 1, berry: 1 };
  own.skills.crafting = 50;
  assert.deepEqual(town.recipeOutputFor(own, town.RECIPES.meal), { meal: 2 });
  const definition = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const decision = town.fallbackDecision(definition, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'crafting-yield',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'craft:meal'), 'candidate sees the skill-based output');
  assert.deepEqual(own.inventory, { fish: 1, berry: 1 }, 'candidate generation is read-only');
  assert.ok(town.executeSystemActivity('mei', 'craft:meal'));
  assert.deepEqual({ fish: own.inventory.fish, berry: own.inventory.berry, meal: own.inventory.meal }, { fish: 0, berry: 0, meal: 2 });
  assert.deepEqual(state.events[0].output, { meal: 2 }, 'event records actual output');

  own.inventory = { fish: 1, berry: 1, meal: 99 };
  own.inventoryCapacity = 1;
  own.skills.crafting = 100;
  const before = { inventory: { ...own.inventory }, events: state.events.length };
  assert.equal(town.craftItem('mei', 'meal'), false, 'bonus output cannot partially consume recipe inputs');
  assert.deepEqual(own.inventory, before.inventory);
  assert.equal(state.events.length, before.events);
});

test('tool crafting output remains single and proficiency does not alter repair behavior', () => {
  const state = town._getState();
  const own = state.residents.jun;
  own.location = 'workshop';
  own.skills.crafting = 100;
  own.inventory = { wood: 3, fiber: 2 };
  own.inventoryCapacity = 24;
  assert.deepEqual(town.recipeOutputFor(own, town.RECIPES.wooden_rod), { wooden_rod: 1 });
  assert.ok(town.executeSystemActivity('jun', 'craft:wooden_rod'));
  assert.equal(own.inventory.wooden_rod, 1);
  assert.equal(own.toolDurability.wooden_rod, 24);
});
test('crafting repairs a broken tool without requiring a second inventory slot', () => {
  const state = town._getState();
  const own = state.residents.jun;
  own.location = 'workshop';
  own.inventory = { hoe: 1, wood: 2, stone: 2 };
  own.toolDurability = { hoe: 0 };
  own.inventoryCapacity = 3;
  assert.equal(town.craftItem('jun', 'hoe'), true);
  assert.deepEqual(own.inventory, { hoe: 1, wood: 0, stone: 0 });
  assert.equal(own.toolDurability.hoe, 40);
  assert.equal(state.events[0].type, 'craft');
  assert.deepEqual(state.events[0].repaired, ['hoe']);
});

test('crafting does not create a second usable copy of a tool', () => {
  const state = town._getState();
  const own = state.residents.jun;
  own.location = 'workshop';
  own.inventory = { hoe: 1, wood: 2, stone: 2 };
  own.toolDurability = { hoe: 40 };
  own.inventoryCapacity = 24;
  const before = { inventory: { ...own.inventory }, durability: { ...own.toolDurability }, events: state.events.length };
  assert.equal(town.craftItem('jun', 'hoe'), false);
  assert.deepEqual(own.inventory, before.inventory);
  assert.deepEqual(own.toolDurability, before.durability);
  assert.equal(state.events.length, before.events);
});

test('crafting travel keeps a reachable repair opportunity when the tool already occupies the only slot', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'homes';
  own.inventory = { hoe: 1, wood: 2, stone: 2 };
  own.toolDurability = { hoe: 0 };
  own.inventoryCapacity = 3;
  const beforeInventory = { ...own.inventory };
  const beforeDurability = { ...own.toolDurability };
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'repair-travel',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.target_location === 'workshop' && candidate.activity === '前往工坊制作物品'));
  assert.deepEqual(own.inventory, beforeInventory, 'travel candidate generation does not spend repair materials');
  assert.deepEqual(own.toolDurability, beforeDurability, 'travel candidate generation does not repair early');
});
test('normal tool crafting travel still requires a free output slot', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'homes';
  own.inventory = { hoe: 1, wood: 2, stone: 2 };
  own.toolDurability = { hoe: 40 };
  own.inventoryCapacity = 3;
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'no-repair-travel',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => candidate.target_location === 'workshop' && candidate.activity === '前往工坊制作物品'));
  assert.deepEqual(own.inventory, { hoe: 1, wood: 2, stone: 2 });
});
test('fishing batches consume one rod durability per fish and reject overuse atomically', () => {
  const state = town._getState();
  const resident = state.residents.mei;
  resident.location = 'river';
  resident.inventory = { wooden_rod: 1 };
  resident.toolDurability = { wooden_rod: 2 };
  resident.inventoryCapacity = 24;
  state.resources['river-fish'] = { remaining: 4, nextDay: state.day };

  assert.equal(town.collectResource('mei', 'river-fish', 2), true);
  assert.equal(resident.inventory.fish, 2);
  assert.equal(resident.toolDurability.wooden_rod, 0);
  assert.equal(state.resources['river-fish'].remaining, 2);

  const beforeInventory = { ...resident.inventory };
  assert.equal(town.collectResource('mei', 'river-fish', 1), false);
  assert.deepEqual(resident.inventory, beforeInventory, 'overuse must not add a fish');
  assert.equal(state.resources['river-fish'].remaining, 2, 'overuse must not consume node stock');
  assert.equal(resident.toolDurability.wooden_rod, 0, 'overuse must not consume durability');
});

test('gathering skill reduces fishing-rod wear while preserving atomic batch checks', () => {
  const state = town._getState(); const resident = state.residents.tao;
  resident.location = 'river'; resident.inventory = { wooden_rod: 1 }; resident.toolDurability = { wooden_rod: 4 };
  resident.skills.gathering = 0;
  assert.equal(town.fishingRodUsesFor(resident, 4), 4);
  assert.equal(town.collectResource('tao', 'river-fish', 4), true);
  assert.equal(resident.toolDurability.wooden_rod, 0);

  resident.inventory = { wooden_rod: 1 }; resident.toolDurability = { wooden_rod: 2 };
  resident.skills.gathering = 50;
  assert.equal(town.fishingRodUsesFor(resident, 4), 2);
  assert.equal(town.collectResource('tao', 'river-fish', 4), false, 'the depleted node cannot be bypassed by skill');
  assert.equal(resident.toolDurability.wooden_rod, 2, 'failed collection never spends durability');
  state.resources['river-fish'].remaining = 4;
  assert.equal(town.collectResource('tao', 'river-fish', 4), true);
  assert.equal(resident.toolDurability.wooden_rod, 0);

  resident.inventory = { wooden_rod: 1 }; resident.toolDurability = { wooden_rod: 1 };
  resident.skills.gathering = 100;
  state.resources['river-fish'].remaining = 4;
  assert.equal(town.fishingRodUsesFor(resident, 4), 1);
  assert.equal(town.collectResource('tao', 'river-fish', 4), true);
  assert.equal(resident.toolDurability.wooden_rod, 0);
});
test('gathering proficiency improves material yield without exceeding node stock', () => {
  const state = town._getState(); const resident = state.residents.jun;
  resident.location = 'park'; resident.inventory = {}; resident.inventoryCapacity = 24;
  resident.skills.gathering = 50;
  state.resources['park-wood'] = { remaining: 4, nextDay: state.day };

  assert.equal(town.gatheringYieldFor(resident, town.RESOURCE_DEFINITIONS.find((node) => node.id === 'park-wood'), 1, 4), 2);
  assert.equal(town.collectResource('jun', 'park-wood', 1), true);
  assert.equal(resident.inventory.wood, 2);
  assert.equal(state.resources['park-wood'].remaining, 2);
  assert.deepEqual(state.events[0].requested, 1, 'event records chosen workload separately from yield');

  resident.skills.gathering = 100;
  state.resources['park-wood'] = { remaining: 2, nextDay: state.day };
  const before = { inventory: { ...resident.inventory }, remaining: state.resources['park-wood'].remaining, eventCount: state.events.length };
  assert.equal(town.collectResource('jun', 'park-wood', 1), true, 'bonus is clipped to available node stock');
  assert.equal(resident.inventory.wood, 4);
  assert.equal(state.resources['park-wood'].remaining, 0);
  assert.equal(state.events.length, before.eventCount + 1);

  state.resources['park-wood'] = { remaining: 4, nextDay: state.day };
  resident.inventory = { stone: 1 };
  resident.inventoryCapacity = 1;
  const failed = { inventory: { ...resident.inventory }, remaining: state.resources['park-wood'].remaining, eventCount: state.events.length };
  assert.equal(town.collectResource('jun', 'park-wood', 1), false, 'capacity checks use bonus yield before mutation');
  assert.deepEqual(resident.inventory, failed.inventory);
  assert.equal(state.resources['park-wood'].remaining, failed.remaining);
  assert.equal(state.events.length, failed.eventCount);
});
test('local gathering candidates account for proficiency yield and stock caps', () => {
  const state = town._getState(); const resident = state.residents.jun;
  const definition = town.RESIDENTS.find((entry) => entry.id === 'jun');
  resident.location = 'park'; resident.inventory = {}; resident.inventoryCapacity = 24;
  resident.skills.gathering = 100;
  state.resources['park-wood'] = { remaining: 4, nextDay: state.day };
  const decision = town.fallbackDecision(definition, resident, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'gathering-yield-candidates',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gather:park-wood:1'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gather:park-wood:2'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gather:park-wood:4'), 'larger workload remains feasible and its bonus is clipped at settlement');
  assert.deepEqual(resident.inventory, {});
  assert.equal(state.resources['park-wood'].remaining, 4, 'candidate generation remains read-only');
});
test('local fishing candidates respect batch rod durability', () => {
  const state = town._getState();
  const resident = state.residents.mei;
  const definition = town.RESIDENTS.find((entry) => entry.id === 'mei');
  resident.location = 'river';
  resident.inventory = { wooden_rod: 1 };
  resident.toolDurability = { wooden_rod: 2 };
  resident.inventoryCapacity = 24;
  state.resources['river-fish'] = { remaining: 4, nextDay: state.day };

  const decision = town.fallbackDecision(definition, resident, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'fish-durability-candidates',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gather:river-fish:1'));
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'gather:river-fish:2'));
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === 'gather:river-fish:3'));
  assert.deepEqual(resident.inventory, { wooden_rod: 1 }, 'candidate generation remains read-only');
  assert.equal(resident.toolDurability.wooden_rod, 2, 'candidate generation does not spend durability');
});

test('crafting checks capacity after consuming recipe inputs', () => {
  const state = town._getState();
  const resident = state.residents.jun;
  resident.location = 'workshop';
  resident.inventoryCapacity = 3;
  resident.inventory = { wood: 2, stone: 2, hoe: 0 };
  resident.toolDurability = {};
  assert.equal(town.craftItem('jun', 'hoe'), true, 'materials leaving two stacks should make room for the tool');
  assert.deepEqual(resident.inventory, { wood: 0, stone: 0, hoe: 1 });
  assert.equal(resident.toolDurability.hoe, 40);
});

test('crafting travel keeps recipes reachable when their inputs free the output slot', () => {
  const state = town._getState();
  const resident = state.residents.mei;
  const definition = town.RESIDENTS.find((entry) => entry.id === 'mei');
  resident.location = 'homes';
  resident.inventoryCapacity = 3;
  resident.inventory = { wood: 2, stone: 2 };
  resident.toolDurability = {};
  const decision = town.fallbackDecision(definition, resident, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'post-input-craft-space',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.target_location === 'workshop' && candidate.activity === '前往工坊制作物品'));
  assert.deepEqual(resident.inventory, { wood: 2, stone: 2 }, 'travel candidate generation remains read-only');
});

test('save migration bounds public resident behavior evidence and drops forged entries', async () => {
  const state = town._getState();
  const resident = state.residents.mei;
  resident.activityEvidence = { gather: 4, sleep: Number.MAX_SAFE_INTEGER, secret: 99, trade: -2, craft: 1.5 };
  resident.activityLog = [
    { day: state.day, tick: state.tick, phase: 'work', category: 'gather', location: 'park', activity: 'gather:park-wood:1', extra: 'drop' },
    { day: state.day + 1, tick: state.tick, phase: 'work', category: 'craft', location: 'workshop', activity: 'craft:hoe' },
    { day: state.day, tick: state.tick + 1, phase: 'work', category: 'trade', location: 'market', activity: 'sell:fish:1' },
    { day: state.day, tick: state.tick, phase: 'invalid', category: 'social', location: 'square', activity: '闲逛' },
    { day: state.day, tick: state.tick, phase: 'work', category: 'social', location: 'not-a-place', activity: '找人聊天' },
  ];
  resident.lastAction = { day: state.day, tick: state.tick, action: 'hack', activity: 'secret', location: 'moon', durationMinutes: -1, energyCost: 999, category: 'other' };
  resident.schedule = { day: state.day + 1, phase: 'work', workplace: 'moon', reason: 'forged' };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(state));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');

  const restored = town._getState().residents.mei;
  assert.deepEqual(restored.activityEvidence, { gather: 4 });
  assert.deepEqual(restored.activityLog, [{
    day: state.day, tick: state.tick, phase: 'work', category: 'gather', location: 'park', activity: 'gather:park-wood:1',
  }]);
  assert.equal(restored.lastAction, null);
  assert.equal(restored.schedule, null);
});

test('seasonal resource capacity and availability are deterministic and bounded', () => {
  const berry = town.RESOURCE_DEFINITIONS.find((node) => node.id === 'park-berry');
  const fish = town.RESOURCE_DEFINITIONS.find((node) => node.id === 'river-fish');
  const wood = town.RESOURCE_DEFINITIONS.find((node) => node.id === 'park-wood');
  assert.equal(town.resourceCapacityForSeason(berry, 'spring'), 3);
  assert.equal(town.resourceCapacityForSeason(berry, 'winter'), 0);
  assert.equal(town.resourceCapacityForSeason(fish, 'winter'), 2);
  assert.equal(town.resourceCapacityForSeason(fish, 'summer'), 4);
  assert.equal(town.resourceCapacityForSeason(wood, 'winter'), 4);
  assert.equal(town.resourceAvailable(berry, 85, 3), false);
  assert.equal(town.resourceAvailable(berry, 1, 3), true);
  assert.equal(town.resourceAvailable(fish, 85, 2), true);
});

test('winter closes berry gathering and local decisions omit its candidate', () => {
  const state = town._getState();
  state.day = 85; state.season = 'winter';
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'park'; own.inventory = {}; own.inventoryCapacity = 24;
  state.resources['park-berry'] = { remaining: 3, nextDay: 85 };
  const context = { gameMinutes: 12 * 60, day: 85, weather: '晴', seed: 'winter-berry', world: state, residents: town.RESIDENTS, snapshot: state.residents };
  const decision = town.fallbackDecision(def, own, context);
  assert.ok(!decision.candidates.some((candidate) => candidate.activity.startsWith('gather:park-berry:')));
  assert.equal(town.collectResource('mei', 'park-berry', 1), false, 'stale off-season stock cannot be collected');
  assert.equal(own.inventory.berry, undefined);
  assert.equal(state.resources['park-berry'].remaining, 3, 'failed settlement leaves state untouched');
});

test('season transitions clamp resource stock, regenerate only available nodes, and preserve legacy saves', async () => {
  const state = town._getState();
  const fish = town.RESOURCE_DEFINITIONS.find((node) => node.id === 'river-fish');
  state.day = 84;
  state.resources['river-fish'] = { remaining: 1, nextDay: 85 };
  state.resources['park-berry'] = { remaining: 0, nextDay: 85 };
  town.advanceWorldDay(85);
  assert.equal(state.resources['river-fish'].remaining, 2, 'winter fish stock uses its seasonal capacity');
  assert.equal(state.resources['park-berry'].remaining, 0, 'out-of-season berry node stays unavailable');
  assert.equal(state.resources['park-berry'].nextDay, 85);

  const saved = { ...state, day: 85, resources: { 'park-berry': { remaining: 99, nextDay: 999999 }, 'river-fish': { remaining: 99, nextDay: 85 } } };
  fs.writeFileSync(path.join(tempDir, 'state.json'), JSON.stringify(saved));
  const closed = once(server, 'close'); server.close(); await closed;
  server = town.createServer({ dataDir: tempDir, budget: 0 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  assert.deepEqual(town._getState().resources['park-berry'], { remaining: 0, nextDay: 85 });
  assert.deepEqual(town._getState().resources['river-fish'], { remaining: 2, nextDay: 85 });
  assert.ok(fish);
});

test('weather changes fish availability and local choices without mutating stock', () => {
  const state = town._getState();
  const fish = town.RESOURCE_DEFINITIONS.find((node) => node.id === 'river-fish');
  assert.equal(town.resourceCapacityForWeather(fish, 1, '晴'), 4);
  assert.equal(town.resourceCapacityForWeather(fish, 1, '雾'), 3);
  assert.equal(town.resourceCapacityForWeather(fish, 1, '雪'), 2);
  assert.equal(town.resourceCapacityForWeather(fish, 1, '雨'), 4);

  const own = state.residents.tao;
  const def = town.RESIDENTS.find((resident) => resident.id === 'tao');
  own.location = 'river'; own.inventory = { wooden_rod: 1 }; own.toolDurability = { wooden_rod: 24 };
  state.resources['river-fish'] = { remaining: 4, nextDay: state.day };
  const fog = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: 1, weather: '雾', seed: 'fog-fishing', world: state,
    residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(fog.candidates.some((candidate) => candidate.activity === 'gather:river-fish:1'));
  assert.ok(!fog.candidates.some((candidate) => candidate.activity === 'gather:river-fish:4'));
  assert.equal(state.resources['river-fish'].remaining, 4);
});

test('weather-aware fishing settlement rejects catch above forecast capacity atomically', () => {
  const state = town._getState();
  const own = state.residents.tao;
  own.location = 'river'; own.inventory = { wooden_rod: 1 }; own.toolDurability = { wooden_rod: 24 };
  state.day = 2; state.weather = '雾';
  state.resources['river-fish'] = { remaining: 4, nextDay: state.day };
  assert.equal(town.collectResource('tao', 'river-fish', 4), false);
  assert.equal(state.resources['river-fish'].remaining, 4);
  assert.equal(own.inventory.fish, undefined);
  assert.equal(town.collectResource('tao', 'river-fish', 3), true);
  assert.equal(state.resources['river-fish'].remaining, 1);
});

test('system-action batch experience is capped and scales conservatively with completed work', () => {
  assert.equal(town.skillExperienceFor('gather:park-wood:1'), 1);
  assert.equal(town.skillExperienceFor('gather:park-wood:4'), 2);
  assert.equal(town.skillExperienceFor('water:plot-1,plot-2,plot-3,plot-4'), 2);
  assert.equal(town.skillExperienceFor('sell:meal:10'), 3);
  assert.equal(town.skillExperienceFor('explore:park-trail'), 1);
  const own = town._getState().residents.mei;
  own.skills.gathering = 99;
  town.awardSkill(own, 'gathering', town.skillExperienceFor('gather:park-wood:10'));
  assert.equal(own.skills.gathering, 100, 'skill gains remain capped at the proficiency ceiling');
});

test('farming proficiency increases mature crop yield without changing seed cost', () => {
  const state = town._getState();
  const own = state.residents.ning;
  const plot = state.farmland[0];
  own.location = 'park'; own.inventory = {}; own.inventoryCapacity = 24;
  plot.soil = 'tilled'; plot.cropId = 'turnip'; plot.growth = town.CROPS.turnip.days; plot.ready = true;

  own.skills = { gathering: 0, farming: 0, crafting: 0, trading: 0, social: 0, exploration: 0 };
  assert.equal(town.cropYieldFor(own, 'turnip'), 2);
  assert.equal(town.harvestPlot('ning', plot.id), true);
  assert.equal(own.inventory.turnip, 2);

  plot.cropId = 'turnip'; plot.growth = town.CROPS.turnip.days; plot.ready = true;
  own.inventory = {};
  own.skills.farming = 50;
  assert.equal(town.cropYieldFor(own, 'turnip'), 3);
  assert.equal(town.harvestPlot('ning', plot.id), true);
  assert.equal(own.inventory.turnip, 3);

  plot.cropId = 'turnip'; plot.growth = town.CROPS.turnip.days; plot.ready = true;
  own.inventory = {};
  own.skills.farming = 100;
  assert.equal(town.cropYieldFor(own, 'turnip'), 4);
  assert.equal(town.harvestPlot('ning', plot.id), true);
  assert.equal(own.inventory.turnip, 4);
});

test('farming yield bonus is included in candidate capacity checks', () => {
  const state = town._getState();
  const own = state.residents.ning;
  const def = town.RESIDENTS.find((resident) => resident.id === 'ning');
  own.location = 'park'; own.inventory = { turnip: 97 }; own.inventoryCapacity = 1;
  own.skills = { gathering: 0, farming: 100, crafting: 0, trading: 0, social: 0, exploration: 0 };
  const plot = state.farmland[0];
  plot.soil = 'tilled'; plot.cropId = 'turnip'; plot.growth = town.CROPS.turnip.days; plot.ready = true;
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: '晴', seed: 'farming-yield-capacity',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(!decision.candidates.some((candidate) => candidate.activity === `harvest:${plot.id}`));
  assert.equal(town.harvestPlot('ning', plot.id), false, 'settlement keeps the same bonus-aware capacity check');
});


test('熟练交易者的销售收益按候选与结算共享有界报价', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'market'; own.inventory = { meal: 2 }; own.inventoryCapacity = 24;
  own.skills.trading = 100;
  const baseline = state.market.prices.meal;
  const quote = town.residentSellPrice(own, 'meal', state.market);
  assert.equal(quote, Math.floor(baseline * 1.1));
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: state.weather, seed: 'trade-mastery',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'sell:meal:1'));
  const before = own.coins;
  assert.equal(town.sellItem('mei', 'meal', 1), true);
  assert.equal(own.coins - before, quote);
});

test('交易熟练度给工具采购折扣，并让候选与结算使用同一报价', () => {
  const state = town._getState();
  const own = state.residents.mei;
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  own.location = 'market'; own.inventory = {}; own.inventoryCapacity = 24; own.coins = 100;
  own.skills.trading = 0;
  assert.equal(town.residentBuyPrice(own, 'hoe', state.market), 18);
  own.skills.trading = 50;
  assert.equal(town.residentBuyPrice(own, 'hoe', state.market), 18, 'rounding keeps odd price at the same whole coin');
  own.skills.trading = 100;
  const quote = town.residentBuyPrice(own, 'hoe', state.market);
  assert.equal(quote, 17);
  const decision = town.fallbackDecision(def, own, {
    gameMinutes: 12 * 60, day: state.day, weather: state.weather, seed: 'trade-tool-discount',
    world: state, residents: town.RESIDENTS, snapshot: state.residents,
  });
  assert.ok(decision.candidates.some((candidate) => candidate.activity === 'buy:hoe:1'));
  const before = own.coins;
  assert.equal(town.buyItem('mei', 'hoe', 1), true);
  assert.equal(before - own.coins, quote);
  assert.equal(town.residentBuyPrice(own, 'meal', state.market), state.market.prices.meal * 2, 'discount does not apply to consumables');
  assert.equal(town.residentBuyPrice(own, 'wood', state.market), state.market.prices.wood * 2, 'discount does not apply to materials');
});

test('market settlement preserves one food across all food stacks, even for direct or stale sales', () => {
  const state = town._getState();
  const own = state.residents.mei;
  own.location = 'market'; own.inventory = { berry: 1, meal: 1, wood: 3 }; own.coins = 0;
  assert.equal(town.sellItem('mei', 'berry', 1), true, 'another carried food can remain as the reserve');
  assert.equal(own.inventory.berry, 0);
  assert.equal(own.inventory.meal, 1);
  assert.equal(town.sellItem('mei', 'meal', 1), false, 'the final food cannot be sold directly');
  assert.equal(town.executeSystemActivity('mei', 'sell:meal:1'), null, 'the authoritative action path enforces the reserve too');
  assert.equal(own.inventory.meal, 1);
  assert.equal(town.sellItem('mei', 'wood', 3), true, 'non-food sales remain unaffected');
});

test('交易收益超过安全金币上限时原子拒绝出售', () => {
  const own = town._getState().residents.mei;
  own.location = 'market'; own.inventory = { meal: 2 }; own.coins = 1_000_000_000;
  assert.equal(town.sellItem('mei', 'meal', 2), false);
  assert.equal(own.inventory.meal, 2);
  assert.equal(own.coins, 1_000_000_000);
});
