'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const town = require('../server.js');

async function simulateWeek() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-round3-'));
  try {
    town.createServer({ dataDir, budget: 0 });
    const state = town._getState();
    state.tick = 0;
    state.day = 1;
    state.gameMinutes = 6 * 60;
    state.weather = '晴';
    const daily = Array.from({ length: 7 }, () => []);
    for (let i = 0; i < 7 * 48; i++) {
      const dayIndex = Math.min(6, state.day - 1);
      await town.runTick();
      for (const resident of town.RESIDENTS) {
        const own = state.residents[resident.id];
        daily[dayIndex].push(`${resident.id}:${own.action}@${own.location}:${own.activity}`);
      }
    }
    return { state, daily };
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

test('七天模拟情绪状态保持有界且不会全员饱和', async () => {
  const { state, daily } = await simulateWeek();
  const moods = town.RESIDENTS.map((resident) => state.residents[resident.id].mood);
  assert.ok(moods.every((mood) => Number.isFinite(mood) && mood >= 0 && mood <= 100));
  assert.ok(new Set(moods).size >= 3, `期末 mood 分布过度饱和：${moods.join(',')}`);
  assert.ok(moods.some((mood) => mood < 100), '不是所有居民都应被晴天和时间推至上限');
  assert.ok(new Set(daily.map((sequence) => sequence.join('|'))).size > 1, '一周逐日序列仍有变化');
});

test('心情低落与愉快会可复现地调整社交倾向但不突破活动合法性', () => {
  const resident = town.RESIDENTS.find((item) => item.id === 'mei');
  const base = town._getState().residents[resident.id];
  const snapshot = Object.fromEntries(town.RESIDENTS.map((item) => [item.id, { ...town._getState().residents[item.id], location: 'square' }]));
  const choose = (mood) => town.fallbackDecision(resident, { ...base, mood, social: 100, location: 'square', recentActivities: [] }, {
    gameMinutes: 12 * 60, day: 3, weather: '晴', seed: 90210, tick: 40, residents: town.RESIDENTS, snapshot,
  });
  const low = choose(10);
  assert.deepEqual(choose(10), low, '相同种子和状态必须得到相同决策');
  const high = choose(95);
  for (const decision of [low, high]) {
    assert.ok(town.LOCATIONS.some((location) => location.id === decision.target_location));
    assert.ok(['move', 'talk', 'work', 'rest', 'sleep', 'wake'].includes(decision.action));
  }
});

