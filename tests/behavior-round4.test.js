'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const town = require('../server.js');

async function simulateWeek() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-round4-'));
  try {
    town.createServer({ dataDir, budget: 0 });
    const state = town._getState();
    state.tick = 0;
    state.day = 1;
    state.gameMinutes = 6 * 60;
    state.weather = '晴';
    const activities = new Map(town.RESIDENTS.map((resident) => [resident.id, new Set()]));
    const daily = Array.from({ length: 7 }, () => new Map(town.RESIDENTS.map((resident) => [resident.id, []])));
    for (let i = 0; i < 7 * 48; i++) {
      const dayIndex = Math.min(6, state.day - 1);
      await town.runTick();
      for (const resident of town.RESIDENTS) {
        const own = state.residents[resident.id];
        daily[dayIndex].get(resident.id).push(`${own.action}@${own.location}:${own.activity}`);
        if (own.action !== 'sleep') activities.get(resident.id).add(own.activity);
      }
    }
    return { state, activities, daily };
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

test('七天真实轨迹满足活动差异，需求值有界且不普遍饱和', async () => {
  const { state, activities, daily } = await simulateWeek();
  const dailySequences = daily.map((day) => town.RESIDENTS.map((resident) => day.get(resident.id).join('|')).join('||'));
  assert.ok(new Set(dailySequences).size > 1, '至少有不同的逐日行动/地点序列');
  const varied = [...activities.values()].filter((items) => items.size > 1).length;
  assert.ok(varied >= 10, `${varied}/12 居民一周内有多种活动`);

  for (const resident of town.RESIDENTS) {
    const workplaceTicks = daily.flatMap((day) => day.get(resident.id)).filter((entry) => entry.includes(`@${resident.workplace}:`)).length;
    assert.ok(workplaceTicks > 0, `${resident.id} 一周内到达职业地点 ${resident.workplace}`);
  }

  for (const field of ['energy', 'hunger', 'social']) {
    const values = town.RESIDENTS.map((resident) => state.residents[resident.id][field]);
    assert.ok(values.every((value) => Number.isFinite(value) && value >= 0 && value <= 100), `${field} 始终在 [0,100]`);
    assert.ok(values.filter((value) => value >= 99.9).length < 6, `${field} 不应有半数居民饱和：${values.join(',')}`);
  }
  assert.ok(new Set(town.RESIDENTS.map((resident) => state.residents[resident.id].energy)).size >= 8, '能量状态保持居民间差异');
});

test('移动事件节流后重要事件在 300 条事件窗口内仍可见', async () => {
  const { state } = await simulateWeek();
  assert.equal(state.events.length, 300, '事件容量和既有接口行为保持不变');
  const counts = state.events.reduce((result, event) => {
    result[event.type] = (result[event.type] || 0) + 1;
    return result;
  }, {});
  assert.ok((counts.move || 0) < state.events.length * 0.85, `move 不应挤占绝大部分事件：${JSON.stringify(counts)}`);
  assert.ok((counts.conversation || 0) >= 30, `滚动窗口保留可观察对话：${JSON.stringify(counts)}`);
  assert.ok((counts.weather || 0) > 0 && (counts.daily || 0) > 0, '天气及日报事件仍留存');
});

 test('旧存档缺少移动事件节流字段仍可迁移并运行', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-town-round4-migration-'));
  try {
    town.createServer({ dataDir, budget: 0 });
    const state = town._getState();
    state.day = 2;
    state.gameMinutes = 12 * 60;
    for (const resident of town.RESIDENTS) {
      delete state.residents[resident.id].lastMoveEventTick;
      delete state.residents[resident.id].lastMoveEventLocation;
    }
    await town.runTick();
    assert.equal(state.tick, 1);
    assert.ok(town.RESIDENTS.every((resident) => town.LOCATIONS.some((location) => location.id === state.residents[resident.id].location)));
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
