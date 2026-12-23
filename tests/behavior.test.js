'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const town = require('../server.js');

async function simulateWeek() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-behavior-'));
  try {
    town.createServer({ dataDir, budget: 0 });
    const state = town._getState();
    state.tick = 0; state.day = 1; state.gameMinutes = 6 * 60; state.weather = '晴';
    const days = Array.from({ length: 7 }, () => new Map(town.RESIDENTS.map((resident) => [resident.id, []])));
    const activities = new Map(town.RESIDENTS.map((resident) => [resident.id, new Set()]));
    for (let i = 0; i < 7 * 48; i++) {
      const dayIndex = Math.min(6, state.day - 1);
      await town.runTick();
      for (const resident of town.RESIDENTS) {
        const own = state.residents[resident.id];
        days[dayIndex].get(resident.id).push({ action: own.action, location: own.location, activity: own.activity });
        if (own.action !== 'sleep') activities.get(resident.id).add(own.activity);
      }
    }
    return { days, activities };
  } finally { fs.rmSync(dataDir, { recursive: true, force: true }); }
}

test('固定种子模拟一周：逐日序列变化、居民活动多样并体现职业地点', async () => {
  const { days, activities } = await simulateWeek();
  const dailySequences = days.map((day) => town.RESIDENTS.map((resident) => day.get(resident.id).map((entry) => `${entry.action}@${entry.location}:${entry.activity}`).join('|')).join('||'));
  assert.ok(new Set(dailySequences).size > 1, '并非所有日期都完全相同');
  const varied = [...activities.values()].filter((items) => items.size > 1).length;
  assert.ok(varied >= 10, `${varied}/12 居民有多种活动`);
  for (const resident of town.RESIDENTS) {
    const workplaceTicks = days.flatMap((day) => day.get(resident.id)).filter((entry) => entry.location === resident.workplace && ['work', 'move'].includes(entry.action)).length;
    assert.ok(workplaceTicks > 0, `${resident.id} 在一周内到达其职业地点`);
  }
  assert.ok(days.some((day) => day.get('ning').some((entry) => entry.location === 'park')));
  assert.ok(days.some((day) => day.get('tao').some((entry) => entry.location === 'river')));
});

test('夜间强制回家睡觉时同步地点、行动和活动状态', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-night-'));
  try {
    town.createServer({ dataDir, budget: 0 });
    const state = town._getState(); state.day = 1; state.tick = 20; state.gameMinutes = 21 * 60 + 30;
    for (const resident of town.RESIDENTS) Object.assign(state.residents[resident.id], { location: 'square', activity: '广场走走看看', action: 'move' });
    await town.runTick();
    for (const resident of town.RESIDENTS) {
      const own = state.residents[resident.id];
      assert.equal(own.action, 'sleep'); assert.equal(own.location, resident.home); assert.equal(own.activity, '睡觉');
    }
  } finally { fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('本地决策始终让活动发生在居民当前地点或其有效目标地点', () => {
  const def = town.RESIDENTS.find((resident) => resident.id === 'mei');
  const own = { ...town._getState().residents[def.id], location: 'homes', recentActivities: [] };
  const decision = town.fallbackDecision(def, own, { gameMinutes: 12 * 60, day: 2, weather: '晴', seed: 12345 });
  assert.ok(town.LOCATIONS.some((location) => location.id === decision.target_location));
  if (decision.action === 'move') assert.notEqual(decision.target_location, own.location);
  else assert.equal(decision.target_location, own.location);
});

test('100 条本地生成台词完全重复率低于 10%', () => {
  const resident = town.RESIDENTS[0];
  const own = { ...town._getState().residents[resident.id], location: 'square', social: 100, recentActivities: [], recentSpeech: [] };
  const snapshot = Object.fromEntries(town.RESIDENTS.map((r) => [r.id, { ...town._getState().residents[r.id], location: 'square' }]));
  const lines = [];
  for (let i = 0; i < 100; i++) {
    const decision = town.fallbackDecision(resident, own, { gameMinutes: 12 * 60, day: i + 1, weather: '晴', seed: i + 9000, residents: town.RESIDENTS, snapshot });
    if (decision.say) lines.push(decision.say);
  }
  assert.ok(lines.length > 20, `生成了 ${lines.length} 条台词`);
  const repeats = lines.length - new Set(lines).size;
  assert.ok(repeats / lines.length < 0.1, `${repeats}/${lines.length} 为完全重复台词`);
});

test('同一地点活动决策读取 tick 快照且不会把行动位置错配', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-snapshot-'));
  try {
    town.createServer({ dataDir, budget: 0 });
    const state = town._getState(); state.gameMinutes = 12 * 60; state.day = 2; state.tick = 48;
    const before = structuredClone(state.residents);
    await town.runTick();
    for (const resident of town.RESIDENTS) {
      const own = state.residents[resident.id];
      if (!['move', 'sleep', 'wake'].includes(own.action)) assert.equal(own.location, before[resident.id].location);
    }
  } finally { fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('真实对话按决策对象写入双方记忆并推进有界关系熟悉度', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-relations-'));
  try {
    town.createServer({ dataDir, budget: 0 });
    const state = town._getState();
    state.tick = 0; state.day = 2; state.gameMinutes = 12 * 60; state.weather = '晴';
    for (const resident of town.RESIDENTS) {
      const own = state.residents[resident.id];
      own.location = 'square'; own.action = 'rest'; own.social = 100; own.recentActivities = []; own.relationshipProgress ||= {};
    }
    await town.runTick();
    const conversations = state.events.filter((event) => event.tick === state.tick && event.type === 'conversation');
    assert.ok(conversations.length > 0, '模拟实际生成会话');
    for (const event of conversations) {
      assert.equal(event.people.length, 2);
      const [speakerId, listenerId] = event.people;
      assert.ok(state.residents[speakerId].memory.some((entry) => entry.type === 'speech' && entry.tick === state.tick));
      assert.ok(state.residents[listenerId].memory.some((entry) => entry.type === 'conversation' && entry.source === speakerId && entry.tick === state.tick));
      assert.ok(state.residents[speakerId].relationshipProgress[listenerId] >= 1);
      assert.ok(state.residents[listenerId].relationshipProgress[speakerId] >= 1);
      assert.match(event.text, new RegExp(town.RESIDENTS.find((r) => r.id === listenerId).name));
      assert.ok(event.relationshipProgress <= 100);
    }
    assert.equal(conversations.length, new Set(conversations.map((event) => event.people.join(':'))).size, '每对居民每 tick 只记录一次会话');
  } finally { fs.rmSync(dataDir, { recursive: true, force: true }); }
});

test('本地规则对低社交需求居民不强制交谈且 talk 有冷却', () => {
  const resident = town.RESIDENTS.find((r) => r.id === 'mei');
  const own = { ...town._getState().residents[resident.id], location: 'square', social: 0, recentActivities: [] };
  const snapshot = Object.fromEntries(town.RESIDENTS.map((r) => [r.id, { ...town._getState().residents[r.id], location: 'square' }]));
  const decision = town.fallbackDecision(resident, own, { gameMinutes: 12 * 60, day: 2, seed: 9, tick: 9, residents: town.RESIDENTS, snapshot });
  assert.notEqual(decision.action, 'talk');
  own.social = 100; own.lastTalkTick = 8;
  const cooled = town.fallbackDecision(resident, own, { gameMinutes: 12 * 60, day: 2, seed: 9, tick: 9, residents: town.RESIDENTS, snapshot });
  assert.notEqual(cooled.action, 'talk');
});

test('真实 100 句会话流完全重复率低于 10%', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-speech-stream-'));
  try {
    town.createServer({ dataDir, budget: 0 });
    const state = town._getState();
    state.tick = 0; state.day = 2; state.gameMinutes = 12 * 60; state.weather = '晴';
    for (const resident of town.RESIDENTS) {
      const own = state.residents[resident.id];
      own.location = 'square'; own.action = 'rest'; own.social = 100; own.recentActivities = []; own.relationshipProgress ||= {};
    }
    const lines = [];
    for (let i = 0; i < 60 && lines.length < 100; i++) {
      for (const resident of town.RESIDENTS) {
        const own = state.residents[resident.id];
        own.location = 'square'; own.action = 'rest'; own.social = 100; own.lastTalkTick = undefined;
      }
      await town.runTick();
      lines.push(...state.events.filter((event) => event.tick === state.tick && event.type === 'conversation').map((event) => event.text));
      state.gameMinutes = 12 * 60;
    }
    assert.ok(lines.length >= 100, `获得 ${lines.length} 条实际会话台词`);
    const window = lines.slice(-100);
    const repeats = window.length - new Set(window).size;
    assert.ok(repeats / window.length < 0.1, `${repeats}/100 条实际台词重复`);
  } finally { fs.rmSync(dataDir, { recursive: true, force: true }); }
});

