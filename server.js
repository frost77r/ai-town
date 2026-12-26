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
const WORK_UNITS_FOR_WAGE = 4;
const DAILY_WORK_WAGE = 4;
const MAX_DAILY_WORK_WAGE = DAILY_WORK_WAGE + 2;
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
const SKILL_KEYS = ['gathering', 'farming', 'crafting', 'trading', 'social', 'exploration'];
const JOB_SKILLS = {
  '面包师': { crafting: 24, trading: 8 }, '木匠': { crafting: 28, gathering: 14 }, '图书管理员': { exploration: 22 },
  '医生': { social: 20, exploration: 8 }, '教师': { social: 24, exploration: 10 }, '镇长': { social: 22, trading: 10 },
  '市场摊主': { trading: 28, social: 14 }, '渔夫': { gathering: 26, exploration: 10 }, '学生': { exploration: 14, crafting: 8 },
  '园丁': { farming: 30, gathering: 12 }, '咖啡师': { crafting: 18, social: 18 },
};
const JOB_PRIMARY_SKILL = {
  '面包师': 'crafting', '木匠': 'crafting', '图书管理员': 'exploration', '医生': 'social',
  '教师': 'social', '镇长': 'social', '市场摊主': 'trading', '渔夫': 'gathering',
  '学生': 'exploration', '园丁': 'farming', '咖啡师': 'crafting',
};
function defaultSkills(def) {
  const skills = Object.fromEntries(SKILL_KEYS.map((key) => [key, 0]));
  for (const [key, value] of Object.entries(JOB_SKILLS[def.job] || {})) skills[key] = value;
  return skills;
}
function normalizeSkills(value, fallback = {}) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : fallback;
  return Object.fromEntries(SKILL_KEYS.map((key) => {
    const score = Number(source[key]);
    return [key, Number.isFinite(score) ? Math.max(0, Math.min(100, Math.floor(score))) : 0];
  }));
}
function skillForActivity(action, activity = '') {
  const text = String(activity);
  if (action === 'work' && text === '上课学习') return 'exploration';
  if (action === 'work') {
    const match = /^从事(.+)工作$/.exec(text);
    if (match) return JOB_PRIMARY_SKILL[match[1]] || null;
  }
  const category = activityCategory(action, activity);
  return ({ gather: 'gathering', farming: 'farming', craft: 'crafting', trade: 'trading', social: 'social', explore: 'exploration' })[category] || null;
}
function skillMultiplier(own, action, activity) {
  // Career proficiency affects settled work duration and future skill benefits,
  // but must not snowball the resident's choice weight toward work itself.
  if (action === 'work') return 1;
  const skill = skillForActivity(action, activity);
  return skill ? 1 + (Number(own?.skills?.[skill]) || 0) / 250 : 1;
}
function economicOpportunityMultiplier(own, action, activity) {
  if (action !== 'work') return 1;
  const kind = /^(gather|craft|sell|buy):/.exec(String(activity || ''))?.[1];
  if (!kind) return 1;
  const coins = Math.max(0, Math.min(1_000_000_000, Number(own?.coins) || 0));
  const reserve = Math.min(1, coins / 100);
  // Economic actions remain optional, but scarcity nudges residents toward
  // gathering/selling while a healthy purse makes useful purchases less costly.
  if (kind === 'gather' || kind === 'sell') return 0.75 + 0.75 * (1 - reserve);
  if (kind === 'buy') return 0.8 + 0.4 * reserve;
  return 0.9 + 0.2 * reserve;
}
function awardSkill(own, skill, amount = 1) {
  if (!own || !SKILL_KEYS.includes(skill) || !Number.isFinite(amount) || amount <= 0) return;
  own.skills = normalizeSkills(own.skills, {});
  own.skills[skill] = Math.min(100, own.skills[skill] + Math.max(1, Math.floor(amount)));
}
function skillExperienceFor(activity) {
  const match = /^(gather|harvest|water|till|plant|sell|buy):([^:]+)(?::([^:]+))?$/.exec(String(activity || ''));
  if (!match) return 1;
  const [, kind, first, second] = match;
  const amount = ['harvest', 'water', 'till', 'plant'].includes(kind)
    ? first.split(',').length
    : ['gather', 'sell', 'buy'].includes(kind) ? Math.max(1, Number(second) || 1) : 1;
  // A completed batch gives modest extra practice, but large stacks cannot
  // shortcut progression: one to three points per action, with a point per
  // three units after the first.
  return Math.min(3, 1 + Math.floor(Math.max(0, amount - 1) / 3));
}
function cropYieldFor(own, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return 0;
  // Farming proficiency rewards long-term care without changing the early-game
  // economy: the first bonus arrives at 50, and the bounded skill cap allows at
  // most two extra units per mature plot.
  const farming = Math.max(0, Math.min(100, Number(own?.skills?.farming) || 0));
  return crop.yield + Math.floor(farming / 50);
}
function fishingRodUsesFor(own, fishCount) {
  if (!Number.isInteger(fishCount) || fishCount < 1) return 0;
  const gathering = Math.max(0, Math.min(100, Number(own?.skills?.gathering) || 0));
  // Every fishing batch still costs at least one use. Higher gathering skill
  // preserves the rod on larger batches, capped at one use for a perfect cast.
  return Math.max(1, Math.ceil(fishCount * (100 - gathering) / 100));
}
function farmToolUsesFor(own, plotCount) {
  if (!Number.isInteger(plotCount) || plotCount < 1) return 0;
  const farming = Math.max(0, Math.min(100, Number(own?.skills?.farming) || 0));
  // Farm experience teaches residents to work several plots with less wear,
  // while still spending at least one use for every non-empty batch.
  return Math.max(1, Math.ceil(plotCount * (100 - farming) / 100));
}
function gatheringYieldFor(own, node, requested, available) {
  if (!node || !Number.isInteger(requested) || requested < 1 || !Number.isInteger(available) || available < requested) return 0;
  // Experienced gatherers find extra material in a work batch, but food and
  // fish retain their existing balance. The resource node remains the hard cap.
  const bonus = node.item === 'fish' || ITEMS[node.item]?.category !== 'material'
    ? 0 : Math.floor(Math.max(0, Math.min(100, Number(own?.skills?.gathering) || 0)) / 50);
  return Math.min(available, requested + bonus);
}
function recipeOutputFor(own, recipe) {
  if (!recipe?.output || typeof recipe.output !== 'object') return {};
  const output = { ...recipe.output };
  // Skilled cooks can stretch a meal batch. Tool recipes stay single-item so
  // proficiency never creates duplicate tools or changes durability semantics.
  if (output.meal) output.meal += Math.floor(Math.max(0, Math.min(100, Number(own?.skills?.crafting) || 0)) / 50);
  return output;
}

const ITEMS = {
  wood: { name: '木料', category: 'material', giftTag: 'practical', sell: 4, stack: 99 }, stone: { name: '石块', category: 'material', giftTag: 'practical', sell: 3, stack: 99 },
  fiber: { name: '韧草', category: 'material', giftTag: 'nature', sell: 2, stack: 99 }, ore: { name: '矿砂', category: 'material', giftTag: 'practical', sell: 7, stack: 99 },
  fish: { name: '河鱼', category: 'food', giftTag: 'fresh', sell: 9, stack: 99 }, berry: { name: '野莓', category: 'food', giftTag: 'nature', sell: 5, stack: 99 },
  turnip_seed: { name: '芜菁种子', category: 'seed', giftTag: 'garden', sell: 3, stack: 99 }, bean_seed: { name: '豆种', category: 'seed', giftTag: 'garden', sell: 5, stack: 99 },
  turnip: { name: '芜菁', category: 'crop', giftTag: 'harvest', sell: 11, stack: 99 }, beans: { name: '豆荚', category: 'crop', giftTag: 'harvest', sell: 14, stack: 99 },
  meal: { name: '家常餐', category: 'food', giftTag: 'crafted', sell: 12, stack: 99 }, wooden_rod: { name: '木钓竿', category: 'tool', giftTag: 'practical', sell: 0, stack: 1 },
  hoe: { name: '园艺锄', category: 'tool', giftTag: 'practical', sell: 0, stack: 1 }, watering_can: { name: '洒水壶', category: 'tool', giftTag: 'practical', sell: 0, stack: 1 }, lantern: { name: '手提灯', category: 'tool', giftTag: 'practical', sell: 0, stack: 1 },
};
const TOOL_DURABILITY = { wooden_rod: 24, hoe: 40, watering_can: 40, lantern: 80 };
function normalizeToolDurability(value, inventory = {}) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const result = {};
  for (const [itemId, maximum] of Object.entries(TOOL_DURABILITY)) {
    if (!(inventory[itemId] > 0)) continue;
    const stored = Number(source[itemId]);
    result[itemId] = Number.isInteger(stored) ? Math.max(0, Math.min(maximum, stored)) : maximum;
  }
  return result;
}
function toolDurability(own, itemId) {
  const maximum = TOOL_DURABILITY[itemId];
  if (!own || !maximum || !(own.inventory?.[itemId] > 0)) return 0;
  const stored = Number(own.toolDurability?.[itemId]);
  return Number.isInteger(stored) ? Math.max(0, Math.min(maximum, stored)) : maximum;
}
function hasUsableTool(own, itemId) { return toolDurability(own, itemId) > 0; }
function toolUsesAvailable(own, itemId, uses = 1) {
  return Number.isInteger(uses) && uses > 0 && toolDurability(own, itemId) >= uses;
}
function hasSnapshotUsableTool(resident, itemId) {
  if (!(resident?.inventory?.[itemId] > 0)) return false;
  const maximum = TOOL_DURABILITY[itemId];
  if (!maximum) return true;
  const stored = Number(resident.toolDurability?.[itemId]);
  return !Number.isInteger(stored) || stored > 0;
}
function grantTool(own, itemId) {
  const maximum = TOOL_DURABILITY[itemId];
  if (!own || !maximum) return false;
  own.inventory ||= {};
  if (!(own.inventory[itemId] > 0)) own.inventory[itemId] = 1;
  own.toolDurability = normalizeToolDurability(own.toolDurability, own.inventory);
  own.toolDurability[itemId] = maximum;
  return true;
}
function consumeTool(own, itemId) {
  const maximum = TOOL_DURABILITY[itemId];
  if (!own || !maximum || !hasUsableTool(own, itemId)) return false;
  own.toolDurability = normalizeToolDurability(own.toolDurability, own.inventory);
  own.toolDurability[itemId] = Math.max(0, own.toolDurability[itemId] - 1);
  return true;
}
const CROPS = { turnip: { seed: 'turnip_seed', seasons: ['spring', 'autumn'], days: 3, yield: 2 }, beans: { seed: 'bean_seed', seasons: ['spring', 'summer'], days: 4, yield: 2 } };
const RECIPES = {
  wooden_rod: { inputs: { wood: 3, fiber: 2 }, output: { wooden_rod: 1 }, location: 'workshop', minutes: 60 },
  hoe: { inputs: { wood: 2, stone: 2 }, output: { hoe: 1 }, location: 'workshop', minutes: 60 },
  watering_can: { inputs: { wood: 1, stone: 3 }, output: { watering_can: 1 }, location: 'workshop', minutes: 60 },
  meal: { inputs: { fish: 1, berry: 1 }, output: { meal: 1 }, location: 'bakery', minutes: 30 },
};
const RESOURCE_DEFINITIONS = [
  { id: 'park-wood', location: 'park', item: 'wood', capacity: 4, respawn: 2 }, { id: 'park-fiber', location: 'park', item: 'fiber', capacity: 5, respawn: 1 },
  { id: 'park-berry', location: 'park', item: 'berry', capacity: 3, respawn: 2, seasons: ['spring', 'summer', 'autumn'] }, { id: 'river-fish', location: 'river', item: 'fish', capacity: 4, respawn: 1, seasonCapacity: { winter: 2 } },
  { id: 'river-stone', location: 'river', item: 'stone', capacity: 3, respawn: 2 }, { id: 'workshop-stone', location: 'workshop', item: 'stone', capacity: 4, respawn: 2 },
  { id: 'workshop-ore', location: 'workshop', item: 'ore', capacity: 2, respawn: 3 },
];
const EXPLORATION_DEFINITIONS = [
  { id: 'park-trail', location: 'park', text: '沿着公园小径走了一圈，发现了被树叶掩住的小角落。', rewards: [{ id: 'park-berry-cache', items: { berry: 1 }, mood: 2 }, { id: 'park-fiber-cache', items: { fiber: 2 }, mood: 1 }, { id: 'park-found-coin', coins: 2, mood: 3 }] },
  { id: 'river-bank', location: 'river', text: '在河岸边观察水流，找到了一块适合打磨的光滑石块。', rewards: [{ id: 'river-stone-cache', items: { stone: 1 }, mood: 2 }, { id: 'river-fiber-cache', items: { fiber: 1 }, mood: 2 }, { id: 'river-found-coin', coins: 3, mood: 1 }] },
  { id: 'workshop-corner', location: 'workshop', text: '在工坊的旧木料堆里翻看，找到了尚可使用的边角料。', rewards: [{ id: 'workshop-wood-cache', items: { wood: 1 }, mood: 1 }, { id: 'workshop-ore-cache', items: { ore: 1 }, mood: 2 }, { id: 'workshop-stone-cache', items: { stone: 2 }, mood: 1 }] },
  { id: 'library-shelf', location: 'library', text: '在书架缝隙里发现了一张记录小镇旧路的手绘便笺。', rewards: [{ id: 'library-berry-note', items: { berry: 1 }, mood: 4 }, { id: 'library-found-coin', coins: 2, mood: 4 }, { id: 'library-curiosity', mood: 6 }] },
  { id: 'square-notice', location: 'square', text: '在广场公告栏旁留意到一条还没有人注意的新消息。', rewards: [{ id: 'square-found-coin', coins: 2, mood: 3 }, { id: 'square-fiber-note', items: { fiber: 1 }, mood: 3 }, { id: 'square-berry-note', items: { berry: 1 }, mood: 2 }] },
];
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
function seasonForDay(day) { return SEASONS[Math.floor((Math.max(1, day) - 1) / 28) % 4]; }
function resourceCapacityForSeason(node, season) {
  if (!node || (Array.isArray(node.seasons) && !node.seasons.includes(season))) return 0;
  const capacity = node.seasonCapacity?.[season];
  return Number.isSafeInteger(capacity) && capacity >= 0 ? Math.min(node.capacity, capacity) : node.capacity;
}
function resourceWeatherFactor(node, weather) {
  // Weather changes the catchable part of a node without creating new items out
  // of thin air. Fog and snow make river fishing less productive; the seasonal
  // capacity remains the hard upper bound. Other materials keep their stable
  // supply so a bad forecast changes choices rather than disabling the town.
  if (node?.item !== 'fish') return 1;
  if (weather === '雾') return 0.75;
  if (weather === '雪') return 0.5;
  return 1;
}
function resourceCapacityForWeather(node, day, weather = weatherForDay(day)) {
  const seasonalCapacity = resourceCapacityForSeason(node, seasonForDay(day));
  if (!seasonalCapacity) return 0;
  return Math.max(0, Math.min(seasonalCapacity, Math.floor(seasonalCapacity * resourceWeatherFactor(node, weather))));
}
function resourceAvailableAmount(node, day, remaining, weather = weatherForDay(day)) {
  const capacity = resourceCapacityForWeather(node, day, weather);
  return Number.isSafeInteger(remaining) && remaining > 0 ? Math.min(capacity, remaining) : 0;
}
function resourceAvailable(node, day, remaining, weather = weatherForDay(day)) {
  return resourceAvailableAmount(node, day, remaining, weather) > 0;
}
function defaultResources(day = 1, weather = weatherForDay(day)) { return Object.fromEntries(RESOURCE_DEFINITIONS.map((node) => [node.id, { remaining: resourceCapacityForWeather(node, day, weather), nextDay: day }])); }
function emptyFarmland() { return Array.from({ length: 6 }, (_, index) => ({ id: `plot-${index + 1}`, location: 'park', soil: 'untilled', cropId: null, growth: 0, wateredDay: null, plantedDay: null, growthDay: null, ready: false })); }
function inventorySlots(inventory) { return Object.entries(inventory || {}).reduce((sum, [id, count]) => sum + Math.ceil(count / (ITEMS[id]?.stack || 99)), 0); }
function canAddItems(inventory, additions, capacity = 24) {
  if (!additions || Object.entries(additions).some(([id, count]) => !ITEMS[id] || !Number.isInteger(count) || count < 0)) return false;
  const next = { ...(inventory || {}) };
  for (const [id, count] of Object.entries(additions)) next[id] = (next[id] || 0) + count;
  return inventorySlots(next) <= capacity;
}
function addItems(inventory, additions, capacity = 24) {
  if (!canAddItems(inventory, additions, capacity)) return false;
  for (const [id, count] of Object.entries(additions)) if (count) inventory[id] = (inventory[id] || 0) + count;
  return true;
}
const MARKET_DAILY_STOCK = { turnip_seed: 12, bean_seed: 12, wooden_rod: 2, hoe: 2, watering_can: 2, lantern: 2, berry: 8, meal: 4 };
function marketPricesForDay(day) {
  return Object.fromEntries(Object.entries(ITEMS).map(([itemId, item]) => {
    if (item.category === 'tool') return [itemId, 18];
    // Day one remains the transparent base price; later days have bounded,
    // deterministic variation so residents can make real sell/hold decisions
    // without introducing an external clock or random state.
    const variation = day <= 7 ? 1 : Math.max(0.8, Math.min(1.2, 1 + (((hash(`market-price:${day}:${itemId}`) % 41) - 20) / 100)));
    return [itemId, Math.max(1, Math.round(item.sell * variation))];
  }));
}
function validMarketPrice(value) { return Number.isSafeInteger(value) && value > 0 && value <= 100_000 ? value : null; }
function marketSellPrice(itemId, market = state?.market) {
  const quoted = validMarketPrice(market?.prices?.[itemId]);
  return quoted || ITEMS[itemId]?.sell || 0;
}
function residentSellPrice(own, itemId, market = state?.market) {
  const basePrice = marketSellPrice(itemId, market);
  const skill = Math.max(0, Math.min(100, Number(own?.skills?.trading) || 0));
  // Trading proficiency improves the resident's realized sale price at bounded
  // 50/100-point steps. Small prices remain unchanged when integer rounding
  // would otherwise create an outsized percentage jump.
  return basePrice >= 10 ? Math.floor(basePrice * (1 + Math.floor(skill / 50) * 0.05)) : basePrice;
}
function marketBuyPrice(itemId, market = state?.market) {
  if (ITEMS[itemId]?.category === 'tool') return 18;
  const sell = marketSellPrice(itemId, market);
  return sell > 0 ? sell * 2 : 0;
}
function residentBuyPrice(own, itemId, market = state?.market) {
  const basePrice = marketBuyPrice(itemId, market);
  // Trading proficiency negotiates only durable tools. Their sale value is zero,
  // so the discount cannot be converted into a buy/sell arbitrage loop.
  if (ITEMS[itemId]?.category !== 'tool' || basePrice <= 0) return basePrice;
  const skill = Math.max(0, Math.min(100, Number(own?.skills?.trading) || 0));
  return Math.max(1, Math.ceil(basePrice * (1 - Math.floor(skill / 50) * 0.05)));
}
const DEFAULT_STATE = () => ({ version: 1, tick: 0, gameMinutes: 8 * 60, day: 1, paused: false, speed: 1, updatedAt: new Date().toISOString(), weather: '晴', season: 'spring', resources: defaultResources(), farmland: emptyFarmland(), market: { inventory: { ...MARKET_DAILY_STOCK }, prices: marketPricesForDay(1), priceDay: 1, resetDay: 1 }, exploration: [], residents: Object.fromEntries(RESIDENTS.map((r) => [r.id, { location: r.home, action: 'sleep', activity: '休息', thought: '', memory: [], summary: '', relationships: { ...r.relations }, relationshipProgress: {}, relationshipScores: {}, mood: 60, energy: 75, hunger: 25, social: 35, status: '平稳', goal: '', goalActivity: '', goalProgress: 0, activeEvent: null, recentActivities: [], recentSpeech: [], speechHistory: [], lastMoveEventTick: null, lastTalkTick: null, relationshipHistory: [], activityEvidence: {}, activityLog: [], lastAction: null, schedule: null, inventory: { meal: 1 }, toolDurability: {}, coins: 20, inventoryCapacity: 24, giftsToday: {}, workUnitsToday: 0, workCoinsToday: 0, workDay: 1, skills: defaultSkills(r) }])), events: [], recentDialogue: [], daily: { date: new Date().toISOString().slice(0, 10), tokens: 0, calls: 0, pausedByBudget: false }, reports: [] });
let state;
let ticking = false;
let timer;
let useModelDecisions = false;
let lastError = null;

function ensureDirs() { fs.mkdirSync(LOG_DIR, { recursive: true }); }
function loadState() {
  ensureDirs();
  try {
    const saved = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    if (saved.version !== 1 || !saved.residents || !saved.daily) throw new Error('存档版本或结构不兼容');
    const defaults = DEFAULT_STATE();
    saved.residents = saved.residents && typeof saved.residents === 'object' && !Array.isArray(saved.residents) ? saved.residents : {};
    for (const r of RESIDENTS) {
      const base = defaults.residents[r.id];
      const stored = saved.residents[r.id] && typeof saved.residents[r.id] === 'object' && !Array.isArray(saved.residents[r.id])
        ? saved.residents[r.id] : {};
      saved.residents[r.id] = { ...base, ...stored };
      const own = saved.residents[r.id];
      own.relationships = Object.fromEntries(Object.entries(own.relationships && typeof own.relationships === 'object' && !Array.isArray(own.relationships) ? { ...base.relationships, ...own.relationships } : { ...base.relationships })
        .filter(([id]) => RESIDENT_IDS.has(id) && id !== r.id)
        .map(([id, relation]) => [id, typeof relation === 'number' && Number.isFinite(relation) ? clamp(relation) : (RELATION_SCORES[relation] !== undefined ? relation : '熟人')]));
      own.relationshipProgress = own.relationshipProgress && typeof own.relationshipProgress === 'object' && !Array.isArray(own.relationshipProgress) ? own.relationshipProgress : {};
      own.memory = Array.isArray(own.memory) ? own.memory : [];
      own.recentActivities = normalizeRecentActivities(own.recentActivities, Number.isSafeInteger(saved.day) && saved.day >= 1 ? saved.day : defaults.day, Number.isSafeInteger(saved.tick) && saved.tick >= 0 ? saved.tick : defaults.tick);
      own.recentSpeech = Array.isArray(own.recentSpeech) ? own.recentSpeech.filter((line) => typeof line === 'string').slice(-8) : [];
      own.speechHistory = Array.isArray(own.speechHistory) ? own.speechHistory.filter((line) => typeof line === 'string').slice(-120) : [];
      own.relationshipHistory = Array.isArray(own.relationshipHistory) ? own.relationshipHistory : [];
      own.relationshipScores = own.relationshipScores && typeof own.relationshipScores === 'object' && !Array.isArray(own.relationshipScores) ? own.relationshipScores : {};
      own.activityEvidence = normalizeActivityEvidence(own.activityEvidence);
      own.activityLog = normalizeActivityLog(own.activityLog, Number.isSafeInteger(saved.day) && saved.day >= 1 ? saved.day : defaults.day, Number.isSafeInteger(saved.tick) && saved.tick >= 0 ? saved.tick : defaults.tick);
      own.lastTalkTick = Number.isSafeInteger(own.lastTalkTick) && own.lastTalkTick >= 0 && own.lastTalkTick <= (Number.isSafeInteger(saved.tick) && saved.tick >= 0 ? saved.tick : defaults.tick)
        ? own.lastTalkTick : null;
      own.lastAction = normalizeLastAction(own.lastAction, Number.isSafeInteger(saved.day) && saved.day >= 1 ? saved.day : defaults.day, Number.isSafeInteger(saved.tick) && saved.tick >= 0 ? saved.tick : defaults.tick);
      own.schedule = normalizeSchedule(own.schedule, Number.isSafeInteger(saved.day) && saved.day >= 1 ? saved.day : defaults.day);
      own.skills = normalizeSkills(own.skills, base.skills);
      own.goalProgress = Number.isFinite(own.goalProgress) ? Math.max(0, Math.min(100, own.goalProgress)) : 0;
      own.goalCompletedDay = Number.isSafeInteger(own.goalCompletedDay) && own.goalCompletedDay >= 1 && own.goalCompletedDay <= saved.day ? own.goalCompletedDay : null;
      own.relationshipScores = Object.fromEntries(Object.entries(own.relationshipScores)
        .filter(([id]) => RESIDENT_IDS.has(id) && id !== r.id)
        .map(([id, score]) => [id, Number.isFinite(score) ? clamp(score) : 25]));
      for (const [id, relation] of Object.entries(own.relationships)) {
        if (own.relationshipScores[id] === undefined) own.relationshipScores[id] = typeof relation === 'number' ? clamp(relation) : (RELATION_SCORES[relation] || 25);
        const progress = Number(own.relationshipProgress[id]); own.relationshipProgress[id] = Number.isFinite(progress) ? Math.max(0, Math.min(100, progress)) : 0;
      }
      own.relationshipProgress = Object.fromEntries(Object.entries(own.relationshipProgress)
        .filter(([id]) => RESIDENT_IDS.has(id) && id !== r.id)
        .map(([id, progress]) => [id, Number.isFinite(Number(progress)) ? Math.max(0, Math.min(100, Number(progress))) : 0]));
      for (const key of ['mood', 'energy', 'hunger', 'social']) own[key] = Number.isFinite(own[key]) ? (key === 'mood' ? clamp(own[key]) : needClamp(own[key], needCeiling(r.id))) : base[key];
      if (!LOCATION_IDS.has(own.location)) own.location = r.home;
    }
    saved.weather = ['晴', '雨', '雪', '雾'].includes(saved.weather) ? saved.weather : '晴';
    normalizeWorldState(saved, defaults);
    for (const resident of Object.values(saved.residents)) resident.activeEvent = normalizeActiveEvent(resident.activeEvent, saved.day);
    saved.events = normalizeEventHistory(saved.events, saved.day, saved.tick); saved.reports = Array.isArray(saved.reports) ? saved.reports : [];
    saved.recentDialogue = Array.isArray(saved.recentDialogue) ? saved.recentDialogue : [];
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
  const moveCount = state.events.filter((event) => event.type === 'move').length;
  if (type === 'move' && moveCount >= 100) return null;
  const message = String(text).slice(0, 600);
  const uniquePeople = [...new Set(people)].sort();
  const duplicate = ['speech', 'conversation', 'daily', 'weather', 'town'].includes(type)
    && state.events.some((event) => event.tick === state.tick && event.type === type
      && event.text === message && event.location === location
      && JSON.stringify([...new Set(event.people || [])].sort()) === JSON.stringify(uniquePeople));
  if (duplicate) return null;
  const ev = { id: crypto.randomUUID(), tick: state.tick, day: state.day, time: gameClock(), type, text: message, people, location, at: new Date().toISOString(), ...extra };
  state.events.unshift(ev); state.events = state.events.slice(0, 300);
  const logPath = path.join(LOG_DIR, `${new Date().toISOString().slice(0, 10)}.md`);
  fs.appendFileSync(logPath, `- [${dateLabel()}] ${type}: ${ev.text}\n`, { mode: 0o600 });
  return ev;
}
function getResident(id) { return RESIDENTS.find((r) => r.id === id); }
function awake(mins = state.gameMinutes) { return mins >= 6 * 60 && mins < 22 * 60; }
const ACTIVITIES = {
  square: ['散步', '看公告', '和邻居闲聊', '晒太阳'], cafe: ['喝咖啡', '读报', '聊天', '尝试新品'],
  library: ['整理书架', '安静阅读', '查找资料', '给人推荐书'], park: ['照料花草', '散步', '观察鸟儿', '长椅休息'],
  market: ['挑选食材', '摆摊经营', '交换消息', '帮忙搬货'], bakery: ['烤面包', '准备明日食材', '招待客人', '清洁烤炉'],
  clinic: ['接诊', '整理药品', '健康巡访', '阅读医学笔记'], school: ['备课学习', '上课', '画画做题', '整理教室'],
  workshop: ['制作木器', '修理物件', '打磨作品', '整理工具'], river: ['捕鱼', '观察水流', '修补渔网', '河边散心'],
  homes: ['收拾屋子', '做饭', '午休', '读书放松'], townhall: ['处理镇务', '阅读来信', '规划活动', '接待居民'],
};
const WEATHER = ['晴', '雨', '雪', '雾'];
const RESIDENT_PROFILES = {
  mei: { interests: ['cafe', 'market'], leisure: '尝试新品', favoriteLocations: ['bakery', 'market', 'cafe'], favoriteActivities: ['烤面包', '招待客人', '挑选食材'], social: 1.1, workStart: 8.5, workEnd: 16.5 },
  jun: { interests: ['workshop', 'river'], leisure: '修理物件', favoriteLocations: ['workshop', 'river', 'square'], favoriteActivities: ['制作木器', '修理物件', '打磨作品'], social: 0.7, workStart: 9, workEnd: 17 },
  an: { interests: ['library', 'cafe'], leisure: '查找资料', favoriteLocations: ['library', 'cafe', 'park'], favoriteActivities: ['安静阅读', '查找资料', '给人推荐书'], social: 0.75, workStart: 9, workEnd: 17 },
  bo: { interests: ['clinic', 'park'], leisure: '健康巡访', favoriteLocations: ['clinic', 'park', 'cafe'], favoriteActivities: ['接诊', '健康巡访', '阅读医学笔记'], social: 0.9, workStart: 8, workEnd: 16 },
  qing: { interests: ['school', 'square'], leisure: '给孩子讲故事', favoriteLocations: ['school', 'library', 'park'], favoriteActivities: ['备课学习', '上课', '画画做题'], social: 1.15, workStart: 8.5, workEnd: 16.5 },
  lin: { interests: ['townhall', 'square'], leisure: '听取居民想法', favoriteLocations: ['townhall', 'square', 'market'], favoriteActivities: ['处理镇务', '接待居民', '规划活动'], social: 1.2, workStart: 9, workEnd: 17.5 },
  wei: { interests: ['market', 'bakery'], leisure: '交换消息', favoriteLocations: ['market', 'bakery', 'square'], favoriteActivities: ['摆摊经营', '交换消息', '挑选食材'], social: 1.25, workStart: 8.5, workEnd: 16.5 },
  tao: { interests: ['river', 'market'], leisure: '观察水流', favoriteLocations: ['river', 'market', 'park'], favoriteActivities: ['捕鱼', '修补渔网', '观察水流'], social: 0.85, workStart: 6.5, workEnd: 14.5 },
  yue: { interests: ['school', 'park'], leisure: '画画做题', favoriteLocations: ['school', 'library', 'square'], favoriteActivities: ['画画做题', '安静阅读', '散步'], social: 1.05, workStart: 9, workEnd: 15 },
  ke: { interests: ['workshop', 'library'], leisure: '修理物件', favoriteLocations: ['workshop', 'school', 'market'], favoriteActivities: ['修理物件', '整理工具', '查找资料'], social: 0.95, workStart: 9, workEnd: 16 },
  ning: { interests: ['park', 'river'], leisure: '照料花草', favoriteLocations: ['park', 'river', 'market'], favoriteActivities: ['照料花草', '观察鸟儿', '散步'], social: 0.8, workStart: 7.5, workEnd: 15.5 },
  mo: { interests: ['cafe', 'square'], leisure: '读报', favoriteLocations: ['cafe', 'square', 'market'], favoriteActivities: ['喝咖啡', '聊天', '尝试新品'], social: 1.2, workStart: 10, workEnd: 18 },
};
const RELATION_SCORES = { 好友: 75, 老友: 85, 同事: 55, 邻居: 40, 同行: 50, 熟客: 35, 学徒: 45, 读者: 35, 熟人: 25 };
const GIFT_PREFERENCES = {
  mei: ['crafted', 'fresh'], jun: ['practical'], an: ['curiosity', 'crafted'], bo: ['fresh', 'garden'],
  qing: ['garden', 'curiosity'], lin: ['practical', 'garden'], wei: ['fresh', 'harvest'], tao: ['fresh', 'nature'],
  yue: ['nature', 'curiosity'], ke: ['practical', 'crafted'], ning: ['garden', 'nature', 'harvest'], mo: ['crafted', 'fresh'],
};
const GIFT_DISLIKES = {
  mei: ['practical'], jun: ['fresh'], an: ['harvest'], bo: ['practical'], qing: ['fresh'], lin: ['crafted'],
  wei: ['nature'], tao: ['crafted'], yue: ['practical'], ke: ['fresh'], ning: ['crafted'], mo: ['garden'],
};
function normalizeRelationshipHistory(value, residentId, day, tick) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
    if (!RESIDENT_IDS.has(entry.resident) || entry.resident === residentId) return false;
    if (!['conversation', 'gift'].includes(entry.type)) return false;
    if (!Number.isSafeInteger(entry.day) || entry.day < 1 || entry.day > day) return false;
    if (!Number.isSafeInteger(entry.tick) || entry.tick < 0 || entry.tick > tick) return false;
    if (!Number.isSafeInteger(entry.delta) || entry.delta < -100 || entry.delta > 100) return false;
    if (entry.type === 'gift' && !ITEMS[entry.item]) return false;
    return true;
  }).slice(-40).map((entry) => ({
    day: entry.day,
    tick: entry.tick,
    resident: entry.resident,
    type: entry.type,
    delta: entry.delta,
    ...(entry.type === 'gift' ? { item: entry.item } : {}),
  }));
}
function giftRelationshipDelta(recipientId, itemId) {
  const tag = ITEMS[itemId]?.giftTag;
  if (!tag) return 0;
  const preferences = GIFT_PREFERENCES[recipientId] || [];
  if (preferences.includes(tag)) return 8;
  if ((GIFT_DISLIKES[recipientId] || []).includes(tag)) return -2;
  if (['practical', 'nature', 'harvest', 'fresh', 'garden', 'crafted'].includes(tag)) return 3;
  return -2;
}
const EVENT_DEFINITIONS = [
  { id: 'market-day', text: '广场举办了邻里集市', location: 'square', impact: 'social', activities: ['交换消息', '挑选食材'], reward: { coins: 4 } },
  { id: 'book-swap', text: '镇图书馆推出了旧书交换日', location: 'library', impact: 'curiosity', activities: ['安静阅读', '给人推荐书', '查找资料'], reward: { mood: 6 } },
  { id: 'river-cleanup', text: '居民们一起整理了河岸步道', location: 'river', impact: 'community', activities: ['观察水流', '河边散心', '散步'], reward: { items: { fiber: 1 } } },
  { id: 'bakery-sharing', text: '面包房送来一批分享点心', location: 'bakery', impact: 'comfort', activities: ['招待客人', '吃点东西'], reward: { items: { meal: 1 } } },
  { id: 'park-seedlings', text: '公园收到一批新树苗，园丁邀请大家来帮忙', location: 'park', impact: 'community', activities: ['照料花草', '观察鸟儿'], reward: { items: { berry: 1 }, mood: 3 } },
];
function clamp(value) { return Math.max(0, Math.min(100, value)); }
function needCeiling(id) { return 93 + (hash(`need-ceiling:${id}`) % 59) / 10; }
function needClamp(value, ceiling = 98.5) { return Math.max(0, Math.min(ceiling, value)); }
function hash(text) { let h = 2166136261; for (const char of text) { h ^= char.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function weatherForDay(day) { const season = seasonForDay(day); const options = season === 'winter' ? ['晴', '雨', '雾', '雪', '雪'] : season === 'summer' ? ['晴', '晴', '雨', '雾'] : ['晴', '雨', '雨', '雾']; return options[hash(`weather:${day}`) % options.length]; }
function normalizeInventory(value, capacity = 24) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const maxSlots = Number.isInteger(capacity) ? Math.max(1, Math.min(200, capacity)) : 24;
  const result = {};
  let usedSlots = 0;
  for (const [id, rawCount] of Object.entries(value)) {
    const item = ITEMS[id];
    if (!item || !Number.isInteger(rawCount) || rawCount <= 0 || usedSlots >= maxSlots) continue;
    // Migration must enforce the same stack and slot invariants as addItems:
    // malformed saves cannot create a backpack larger than its declared capacity.
    const stack = item.stack || 99;
    const count = TOOL_DURABILITY[id] ? 1 : Math.min(rawCount, stack * maxSlots);
    const slots = Math.ceil(count / stack);
    const availableSlots = maxSlots - usedSlots;
    const fittedCount = slots <= availableSlots ? count : availableSlots * stack;
    if (fittedCount < 1) continue;
    result[id] = fittedCount;
    usedSlots += Math.ceil(fittedCount / stack);
  }
  return result;
}
function normalizeMarketInventory(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result = {};
  for (const [id, count] of Object.entries(value)) {
    const item = ITEMS[id];
    if (!item || !Number.isSafeInteger(count) || count < 0) continue;
    const maxStock = TOOL_DURABILITY[id] ? 1 : Math.max(0, item.stack || 99);
    result[id] = Math.min(count, maxStock);
  }
  return result;
}
function normalizeMarketPrices(value, day) {
  const fallback = marketPricesForDay(day);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback;
  return Object.fromEntries(Object.keys(ITEMS).map((id) => [id, validMarketPrice(value[id]) || fallback[id]]));
}
function normalizeExploration(value, day = 1, tick = 0) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
    if (!RESIDENT_IDS.has(entry.residentId) || !EXPLORATION_DEFINITIONS.some((spot) => spot.id === entry.spotId)) return false;
    if (!Number.isSafeInteger(entry.day) || entry.day < 1 || entry.day > day) return false;
    if (!Number.isSafeInteger(entry.tick) || entry.tick < 0 || entry.tick > tick) return false;
    return true;
  }).slice(0, 100).map((entry) => {
    // The reward is deterministic from the authoritative spot, resident and day.
    // Re-derive it instead of trusting forged save data in the public history.
    const reward = explorationReward(entry.residentId, entry.spotId, entry.day);
    return {
      day: entry.day,
      tick: entry.tick,
      residentId: entry.residentId,
      spotId: entry.spotId,
      ...(reward ? { reward: { ...reward, ...(reward.items ? { items: { ...reward.items } } : {}) } } : {}),
    };
  });
}
function normalizeRecentActivities(value, day, tick) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => entry && typeof entry === 'object' && !Array.isArray(entry)
    && Number.isSafeInteger(entry.day) && entry.day >= 1 && entry.day <= day
    && Number.isSafeInteger(entry.tick) && entry.tick >= 0 && entry.tick <= tick
    && LOCATION_IDS.has(entry.location) && typeof entry.activity === 'string' && entry.activity.length > 0)
    .slice(-8)
    .map((entry) => ({ day: entry.day, tick: entry.tick, location: entry.location, activity: entry.activity.slice(0, 160) }));
}
function normalizeActivityEvidence(value) {
  const categories = new Set(['gather', 'farming', 'craft', 'trade', 'social', 'needs', 'travel', 'work', 'rest', 'sleep', 'other']);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([category, count]) => categories.has(category) && Number.isSafeInteger(count) && count >= 0 && count <= 1_000_000)
    .map(([category, count]) => [category, count]));
}
function normalizeActivityLog(value, day, tick) {
  const phases = new Set(['night', 'morning', 'work', 'afternoon', 'late-afternoon', 'evening']);
  const categories = new Set(['gather', 'farming', 'craft', 'trade', 'social', 'needs', 'travel', 'work', 'rest', 'sleep', 'other']);
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => entry && typeof entry === 'object' && !Array.isArray(entry)
    && Number.isSafeInteger(entry.day) && entry.day >= 1 && entry.day <= day
    && Number.isSafeInteger(entry.tick) && entry.tick >= 0 && entry.tick <= tick
    && phases.has(entry.phase) && categories.has(entry.category)
    && LOCATION_IDS.has(entry.location) && typeof entry.activity === 'string' && entry.activity.length > 0)
    .slice(-24)
    .map((entry) => ({
      day: entry.day,
      tick: entry.tick,
      phase: entry.phase,
      category: entry.category,
      location: entry.location,
      activity: entry.activity.slice(0, 160),
    }));
}
function normalizeLastAction(value, day, tick) {
  const actions = new Set(['move', 'talk', 'work', 'rest', 'sleep', 'wake']);
  const categories = new Set(['gather', 'farming', 'craft', 'trade', 'social', 'needs', 'travel', 'work', 'rest', 'sleep', 'other']);
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || !Number.isSafeInteger(value.day) || value.day < 1 || value.day > day
    || !Number.isSafeInteger(value.tick) || value.tick < 0 || value.tick > tick
    || !actions.has(value.action) || !categories.has(value.category)
    || !LOCATION_IDS.has(value.location) || typeof value.activity !== 'string' || value.activity.length === 0
    || !Number.isSafeInteger(value.durationMinutes) || value.durationMinutes < 0 || value.durationMinutes > 1440
    || (value.energyCost !== null && (!Number.isSafeInteger(value.energyCost) || value.energyCost < 0 || value.energyCost > 100))) return null;
  return {
    day: value.day,
    tick: value.tick,
    action: value.action,
    activity: value.activity.slice(0, 160),
    location: value.location,
    durationMinutes: value.durationMinutes,
    energyCost: value.energyCost,
    category: value.category,
  };
}
function normalizeRecentDialogue(value, day, tick) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => entry && typeof entry === 'object' && !Array.isArray(entry)
    && Number.isSafeInteger(entry.day) && entry.day >= 1 && entry.day <= day
    && Number.isSafeInteger(entry.tick) && entry.tick >= 0 && entry.tick <= tick
    && LOCATION_IDS.has(entry.location) && RESIDENT_IDS.has(entry.speaker)
    && (entry.target === null || RESIDENT_IDS.has(entry.target))
    && typeof entry.text === 'string' && entry.text.trim().length > 0)
    .slice(-60)
    .map((entry) => ({
      day: entry.day,
      tick: entry.tick,
      location: entry.location,
      speaker: entry.speaker,
      target: entry.target,
      text: entry.text.trim().slice(0, 240),
    }));
}
function normalizeReports(value, day) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => entry && typeof entry === 'object' && !Array.isArray(entry)
    && Number.isSafeInteger(entry.day) && entry.day >= 1 && entry.day <= day
    && typeof entry.text === 'string' && entry.text.trim().length > 0
    && typeof entry.at === 'string' && Number.isFinite(Date.parse(entry.at)))
    .slice(0, 30)
    .map((entry) => ({ day: entry.day, text: entry.text.trim().slice(0, 4000), at: new Date(entry.at).toISOString() }));
}
function normalizeSchedule(value, day) {
  const phases = new Set(['night', 'morning', 'work', 'afternoon', 'late-afternoon', 'evening']);
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || !Number.isSafeInteger(value.day) || value.day < 1 || value.day > day
    || !phases.has(value.phase) || !LOCATION_IDS.has(value.workplace)
    || typeof value.reason !== 'string' || value.reason.length === 0) return null;
  return { day: value.day, phase: value.phase, workplace: value.workplace, reason: value.reason.slice(0, 160) };
}
function normalizeEventHistory(value, day, tick) {
  const types = new Set(['budget', 'conversation', 'craft', 'daily', 'event-participation', 'explore', 'gather', 'gift', 'goal', 'move', 'speech', 'system', 'town', 'trade', 'wage', 'weather']);
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => entry && typeof entry === 'object' && !Array.isArray(entry)
    && typeof entry.id === 'string' && /^[\w-]{1,80}$/.test(entry.id)
    && types.has(entry.type)
    && Number.isSafeInteger(entry.day) && entry.day >= 1 && entry.day <= day
    && Number.isSafeInteger(entry.tick) && entry.tick >= 0 && entry.tick <= tick
    && typeof entry.time === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(entry.time)
    && typeof entry.text === 'string' && entry.text.length > 0
    && Array.isArray(entry.people) && entry.people.length <= 12 && entry.people.every((id) => RESIDENT_IDS.has(id))
    && (entry.location === null || LOCATION_IDS.has(entry.location))
    && typeof entry.at === 'string' && Number.isFinite(Date.parse(entry.at)))
    .slice(0, 300)
    .map((entry) => {
      const clean = {
        id: entry.id,
        tick: entry.tick,
        day: entry.day,
        time: entry.time,
        type: entry.type,
        text: entry.text.slice(0, 600),
        people: [...new Set(entry.people)],
        location: entry.location,
        at: new Date(entry.at).toISOString(),
      };
      const extras = {
        item: (id) => !!ITEMS[id],
        amount: (number) => Number.isSafeInteger(number) && number > 0 && number <= 999,
        node: (id) => RESOURCE_DEFINITIONS.some((node) => node.id === id),
        spotId: (id) => EXPLORATION_DEFINITIONS.some((spot) => spot.id === id),
        recipeId: (id) => !!RECIPES[id],
        eventId: (id) => EVENT_DEFINITIONS.some((event) => event.id === id),
        goal: (goal) => typeof goal === 'string' && goal.length > 0 && goal.length <= 160,
        side: (side) => side === 'buy' || side === 'sell',
        unitPrice: (number) => Number.isSafeInteger(number) && number > 0 && number <= 1_000_000,
        coins: (number) => Number.isSafeInteger(number) && number >= 0 && number <= 1_000_000_000,
        delta: (number) => Number.isSafeInteger(number) && number >= -100 && number <= 100,
        relationshipProgress: (number) => Number.isFinite(number) && number >= 0 && number <= 100,
        weather: (weather) => WEATHER.includes(weather),
        activities: (activities) => Array.isArray(activities) && activities.length <= 20 && activities.every((activity) => typeof activity === 'string' && activity.length <= 160),
        repaired: (ids) => Array.isArray(ids) && ids.length <= 12 && ids.every((id) => !!TOOL_DURABILITY[id]),
        inputs: (items) => validEventItemCounts(items),
        output: (items) => validEventItemCounts(items),
        reward: (reward) => reward && typeof reward === 'object' && !Array.isArray(reward) && validEventReward(reward),
        impact: (impact) => typeof impact === 'string' && impact.length <= 160,
      };
      for (const [key, valid] of Object.entries(extras)) {
        if (Object.hasOwn(entry, key) && valid(entry[key])) clean[key] = entry[key];
      }
      return clean;
    });
}
function validEventItemCounts(items) {
  return !!items && typeof items === 'object' && !Array.isArray(items)
    && Object.keys(items).length <= 20
    && Object.entries(items).every(([id, count]) => !!ITEMS[id] && Number.isSafeInteger(count) && count > 0 && count <= 999);
}
function validEventReward(reward) {
  return Object.keys(reward).every((key) => ['coins', 'items', 'mood'].includes(key))
    && (reward.coins === undefined || (Number.isSafeInteger(reward.coins) && reward.coins >= 0 && reward.coins <= 1_000_000_000))
    && (reward.mood === undefined || (Number.isSafeInteger(reward.mood) && reward.mood >= 0 && reward.mood <= 100))
    && (reward.items === undefined || validEventItemCounts(reward.items));
}
function normalizeActiveEvent(value, day) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const definition = EVENT_DEFINITIONS.find((event) => event.id === value.id);
  if (!definition || !Number.isSafeInteger(value.day) || value.day !== day) return null;
  return {
    id: definition.id,
    day,
    location: definition.location,
    participated: value.participated === true,
  };
}
function normalizeWorldState(saved, defaults) {
  const safeInteger = (value, fallback, minimum = 0) => Number.isSafeInteger(value) && value >= minimum ? value : fallback;
  // Top-level clock fields are part of the save contract. Do not let a malformed
  // JSON value turn the next tick into string concatenation, a negative day, or
  // an unsupported simulation speed.
  saved.tick = safeInteger(saved.tick, defaults.tick, 0);
  saved.day = safeInteger(saved.day, defaults.day, 1);
  saved.gameMinutes = Number.isSafeInteger(saved.gameMinutes) && saved.gameMinutes >= 0 && saved.gameMinutes < 1440 ? saved.gameMinutes : defaults.gameMinutes;
  saved.paused = typeof saved.paused === 'boolean' ? saved.paused : defaults.paused;
  saved.speed = [1, 2, 4].includes(saved.speed) ? saved.speed : defaults.speed;
  saved.daily = saved.daily && typeof saved.daily === 'object' && !Array.isArray(saved.daily) ? saved.daily : { ...defaults.daily };
  saved.daily = {
    ...defaults.daily,
    ...saved.daily,
    date: typeof saved.daily.date === 'string' ? saved.daily.date : defaults.daily.date,
    tokens: safeInteger(saved.daily.tokens, defaults.daily.tokens, 0),
    calls: safeInteger(saved.daily.calls, defaults.daily.calls, 0),
    pausedByBudget: typeof saved.daily.pausedByBudget === 'boolean' ? saved.daily.pausedByBudget : defaults.daily.pausedByBudget,
  };
  saved.season = seasonForDay(saved.day);
  const resourceSource = saved.resources && typeof saved.resources === 'object' && !Array.isArray(saved.resources) ? saved.resources : {};
  // Resource respawn markers are part of the save contract. Keep only known
  // nodes and a bounded, safe date so a corrupt future marker cannot make a
  // depleted node unavailable forever (or leak arbitrary keys through /state).
  saved.resources = Object.fromEntries(RESOURCE_DEFINITIONS.map((node) => {
    const entry = resourceSource[node.id];
    const capacity = resourceCapacityForWeather(node, saved.day, saved.weather);
    const remaining = Number.isSafeInteger(entry?.remaining)
      ? Math.max(0, Math.min(capacity, entry.remaining))
      : capacity;
    const latestValidRespawn = saved.day + node.respawn;
    const nextDay = capacity === 0 ? saved.day : Number.isSafeInteger(entry?.nextDay) && entry.nextDay >= saved.day && entry.nextDay <= latestValidRespawn
      ? entry.nextDay
      : (remaining < capacity ? latestValidRespawn : saved.day);
    return [node.id, { remaining, nextDay }];
  }));
  saved.farmland = Array.isArray(saved.farmland) && saved.farmland.length ? saved.farmland.slice(0, 24) : defaults.farmland;
  const usedPlotIds = new Set();
  saved.farmland = saved.farmland.map((plot, index) => {
    const base = defaults.farmland[index % defaults.farmland.length];
    let plotId = typeof plot?.id === 'string' && plot.id.length ? plot.id : `plot-${index + 1}`;
    if (usedPlotIds.has(plotId)) {
      const root = `plot-${index + 1}`;
      plotId = root;
      let suffix = 2;
      while (usedPlotIds.has(plotId)) plotId = `${root}-${suffix++}`;
    }
    usedPlotIds.add(plotId);
    const cropId = CROPS[plot?.cropId] ? plot.cropId : null;
    const crop = cropId ? CROPS[cropId] : null;
    const growth = crop ? Math.max(0, Math.min(crop.days, Number.isInteger(plot?.growth) ? plot.growth : 0)) : 0;
    const soil = plot?.soil === 'tilled' || plot?.soil === 'untilled' ? plot.soil : (crop ? 'tilled' : base.soil);
    const ready = !!crop && (plot?.ready === true || growth >= crop.days);
    const normalizedGrowth = ready ? crop.days : growth;
    const plantedDay = crop && Number.isInteger(plot?.plantedDay) && plot.plantedDay >= 1 && plot.plantedDay <= (Number.isInteger(saved.day) ? saved.day : 1) ? plot.plantedDay : null;
    const wateredDay = crop && plantedDay !== null && Number.isInteger(plot?.wateredDay) && plot.wateredDay >= plantedDay && plot.wateredDay <= (Number.isInteger(saved.day) ? saved.day : 1) ? plot.wateredDay : null;
    return {
      ...base,
      ...plot,
      id: plotId,
      location: LOCATION_IDS.has(plot?.location) ? plot.location : base.location,
      soil: crop ? 'tilled' : soil,
      cropId,
      growth: normalizedGrowth,
      wateredDay,
      plantedDay,
      growthDay: crop && plantedDay !== null && Number.isInteger(plot?.growthDay) && plot.growthDay >= plantedDay && plot.growthDay <= (Number.isInteger(saved.day) ? saved.day : 1) ? plot.growthDay : null,
      ready,
    };
  });
  saved.exploration = normalizeExploration(saved.exploration, saved.day, saved.tick);
  saved.market = saved.market && typeof saved.market === 'object' && !Array.isArray(saved.market) ? { ...defaults.market, ...saved.market } : { ...defaults.market };
  saved.market.inventory = { ...defaults.market.inventory, ...normalizeMarketInventory(saved.market.inventory) };
  saved.market.prices = normalizeMarketPrices(saved.market.prices, saved.day);
  saved.market.priceDay = safeInteger(saved.market.priceDay, saved.day, 1);
  if (saved.market.priceDay !== saved.day) {
    saved.market.prices = marketPricesForDay(saved.day);
    saved.market.priceDay = saved.day;
  }
  saved.market.resetDay = safeInteger(saved.market.resetDay, saved.day, 1);
  if (saved.market.resetDay > saved.day) saved.market.resetDay = saved.day;
  for (const [residentId, resident] of Object.entries(saved.residents)) {
    resident.relationshipHistory = normalizeRelationshipHistory(resident.relationshipHistory, residentId, saved.day, saved.tick);
    resident.inventoryCapacity = Number.isInteger(resident.inventoryCapacity) ? Math.max(1, Math.min(200, resident.inventoryCapacity)) : 24;
    resident.inventory = normalizeInventory(resident.inventory, resident.inventoryCapacity);
    resident.toolDurability = normalizeToolDurability(resident.toolDurability, resident.inventory);
    resident.coins = Number.isSafeInteger(resident.coins) ? Math.max(0, Math.min(1_000_000_000, resident.coins)) : 20;
    resident.giftsToday = resident.giftsToday && typeof resident.giftsToday === 'object' && !Array.isArray(resident.giftsToday) ? Object.fromEntries(Object.entries(resident.giftsToday).filter(([id, giftDay]) => RESIDENT_IDS.has(id) && id !== residentId && Number.isSafeInteger(giftDay) && giftDay >= 1 && giftDay <= saved.day)) : {};
    resident.workUnitsToday = Number.isSafeInteger(resident.workUnitsToday) && resident.workUnitsToday >= 0 && resident.workUnitsToday <= WORK_UNITS_FOR_WAGE ? resident.workUnitsToday : 0;
    resident.workCoinsToday = Number.isSafeInteger(resident.workCoinsToday) && resident.workCoinsToday >= 0 && resident.workCoinsToday <= MAX_DAILY_WORK_WAGE ? resident.workCoinsToday : 0;
    resident.workDay = Number.isSafeInteger(resident.workDay) && resident.workDay >= 1 && resident.workDay <= saved.day ? resident.workDay : saved.day;
    resident.skills = normalizeSkills(resident.skills, defaultSkills(getResident(resident.id) || {}));
  }
}
function collectResource(residentId, nodeId, amount = 1) {
  const own = state?.residents?.[residentId];
  const node = RESOURCE_DEFINITIONS.find((entry) => entry.id === nodeId); const stored = state?.resources?.[nodeId];
  if (!own || !node || !stored || !Number.isInteger(amount) || amount < 1 || own.location !== node.location || stored.remaining < amount) return false;
  const available = resourceAvailableAmount(node, state.day, stored.remaining, state.weather);
  const yieldAmount = gatheringYieldFor(own, node, amount, available);
  if (!yieldAmount) return false;
  if (node.item === 'fish' && !toolUsesAvailable(own, 'wooden_rod', fishingRodUsesFor(own, amount))) return false;
  if (!canAddItems(own.inventory, { [node.item]: yieldAmount }, own.inventoryCapacity)) return false;
  stored.remaining -= yieldAmount; if (stored.remaining < node.capacity && (!Number.isInteger(stored.nextDay) || stored.nextDay <= state.day)) stored.nextDay = state.day + node.respawn; addItems(own.inventory, { [node.item]: yieldAmount }, own.inventoryCapacity);
  if (node.item === 'fish') for (let index = 0; index < fishingRodUsesFor(own, amount); index += 1) consumeTool(own, 'wooden_rod');
  addEvent('gather', `${getResident(residentId).name}获得${ITEMS[node.item].name} ×${yieldAmount}。`, [residentId], own.location, { item: node.item, amount: yieldAmount, requested: amount, node: nodeId }); return true;
}
function exploreLocation(residentId, spotId) {
  const own = state?.residents?.[residentId];
  const spot = EXPLORATION_DEFINITIONS.find((entry) => entry.id === spotId);
  if (!own || !spot || own.location !== spot.location) return null;
  const existing = state.exploration.find((entry) => entry.residentId === residentId && entry.spotId === spotId && entry.day === state.day);
  if (existing) return null;
  const reward = explorationReward(residentId, spotId, state.day);
  const additions = reward.items || {};
  if (Object.keys(additions).length && !canAddItems(own.inventory, additions, own.inventoryCapacity)) return null;
  if (Object.keys(additions).length) addItems(own.inventory, additions, own.inventoryCapacity);
  if (Number.isInteger(reward.coins)) own.coins = Math.max(0, own.coins + reward.coins);
  if (Number.isFinite(reward.mood)) own.mood = clamp((own.mood ?? 60) + reward.mood);
  const record = { day: state.day, tick: state.tick, residentId, spotId, reward: { ...reward } };
  state.exploration.unshift(record); state.exploration = state.exploration.slice(0, 100);
  addEvent('explore', `${getResident(residentId).name}${spot.text}`, [residentId], spot.location, { spotId, reward: { ...reward } });
  return { spotId, reward: { ...reward } };
}

function conversationRelationshipDelta(own) {
  const social = Math.max(0, Math.min(100, Number(own?.skills?.social) || 0));
  // Skilled conversationalists build trust a little faster, with a small cap so
  // one chat never replaces repeated, reciprocal interaction.
  return 2 + Math.floor(social / 50);
}
function conversationSocialNeedCost(own) {
  const social = Math.max(0, Math.min(100, Number(own?.skills?.social) || 0));
  // Practice makes conversations less draining, while preserving a real cost.
  return Math.max(1, Math.ceil(18 * (1 - Math.floor(social / 50) * 0.1)));
}
function conversationMoodGain(own) {
  const social = Math.max(0, Math.min(100, Number(own?.skills?.social) || 0));
  // Social practice makes a settled conversation more restorative, with a small
  // bounded bonus so mood cannot be farmed without limit.
  return 2 + Math.floor(social / 50);
}
function giftRelationshipDeltaFor(giver, recipientId, itemId) {
  const base = giftRelationshipDelta(recipientId, itemId);
  if (base <= 0) return base;
  const social = Math.max(0, Math.min(100, Number(giver?.skills?.social) || 0));
  // Social skill improves how thoughtfully a positive gift is received, but
  // cannot turn a disliked gift into a positive one or exceed +10.
  return Math.min(10, base + Math.floor(social / 50));
}
function explorationMoodBonus(own) {
  // Careful observers get a small, bounded mood lift from discoveries; rewards
  // remain deterministic and this never changes item, coin, or inventory rules.
  return Math.floor(Math.max(0, Math.min(100, Number(own?.skills?.exploration) || 0)) / 25);
}
function explorationReward(residentId, spotId, day = state.day) {
  const spot = EXPLORATION_DEFINITIONS.find((entry) => entry.id === spotId);
  if (!spot) return null;
  const base = spot.rewards[hash(`explore:${day}:${residentId}:${spotId}`) % spot.rewards.length];
  const own = state?.residents?.[residentId];
  const bonus = explorationMoodBonus(own);
  return { ...base, ...(base.items ? { items: { ...base.items } } : {}), ...(Number.isFinite(base.mood) ? { mood: Math.min(10, base.mood + bonus) } : {}) };
}
function exploredToday(residentId, spotId, day = state.day) {
  return state.exploration.some((entry) => entry.residentId === residentId && entry.spotId === spotId && entry.day === day);
}
function tillPlot(residentId, plotId) { return tillPlots(residentId, [plotId]); }
function tillPlots(residentId, plotIds) {
  const own = state.residents[residentId];
  if (!own || !Array.isArray(plotIds) || !plotIds.length || new Set(plotIds).size !== plotIds.length) return false;
  const plots = plotIds.map((id) => state.farmland.find((entry) => entry.id === id));
  if (plots.some((plot) => !plot || own.location !== plot.location || plot.soil !== 'untilled' || plot.cropId || plot.ready)) return false;
  const requiredUses = farmToolUsesFor(own, plots.length);
  if (!toolUsesAvailable(own, 'hoe', requiredUses)) return false;
  for (const plot of plots) plot.soil = 'tilled';
  for (let index = 0; index < requiredUses; index += 1) consumeTool(own, 'hoe');
  return true;
}
function plantPlots(residentId, plotIds, cropId) {
  const own = state.residents[residentId]; const crop = CROPS[cropId];
  if (!own || !crop || !Array.isArray(plotIds) || !plotIds.length || new Set(plotIds).size !== plotIds.length || !crop.seasons.includes(seasonForDay(state.day))) return false;
  const plots = plotIds.map((id) => state.farmland.find((entry) => entry.id === id));
  if (plots.some((plot) => !plot || own.location !== plot.location || plot.soil !== 'tilled' || plot.cropId || plot.ready)) return false;
  if ((own.inventory[crop.seed] || 0) < plots.length) return false;
  own.inventory[crop.seed] -= plots.length;
  for (const plot of plots) { plot.cropId = cropId; plot.growth = 0; plot.ready = false; plot.plantedDay = state.day; plot.wateredDay = null; plot.growthDay = null; }
  return true;
}
function plantPlot(residentId, plotId, cropId) { return plantPlots(residentId, [plotId], cropId); }
function waterPlots(residentId, plotIds) {
  const own = state.residents[residentId];
  if (!own || !Array.isArray(plotIds) || !plotIds.length || new Set(plotIds).size !== plotIds.length) return false;
  const plots = plotIds.map((id) => state.farmland.find((entry) => entry.id === id));
  // Candidate generation filters to living, unwatered crops, but settlement must
  // repeat the whole farm-state check for stale/model/direct actions. Keep the
  // batch atomic: an empty, mature, already-watered, or foreign plot rejects the
  // complete operation without spending any can durability.
  if (plots.some((plot) => !plot || own.location !== plot.location || !plot.cropId || !CROPS[plot.cropId] || plot.ready || plot.wateredDay === state.day)) return false;
  const requiredUses = farmToolUsesFor(own, plots.length);
  if (!toolUsesAvailable(own, 'watering_can', requiredUses)) return false;
  for (const plot of plots) plot.wateredDay = state.day;
  for (let index = 0; index < requiredUses; index += 1) consumeTool(own, 'watering_can');
  return true;
}
function waterPlot(residentId, plotId) { return waterPlots(residentId, [plotId]); }
function harvestPlots(residentId, plotIds) {
  const own = state.residents[residentId];
  if (!own || !Array.isArray(plotIds) || !plotIds.length || new Set(plotIds).size !== plotIds.length) return false;
  const plots = plotIds.map((id) => state.farmland.find((entry) => entry.id === id));
  if (plots.some((plot) => !plot || !plot.cropId || !CROPS[plot.cropId] || !plot.ready || own.location !== plot.location)) return false;
  const additions = {};
  for (const plot of plots) additions[plot.cropId] = (additions[plot.cropId] || 0) + cropYieldFor(own, plot.cropId);
  if (!canAddItems(own.inventory, additions, own.inventoryCapacity)) return false;
  addItems(own.inventory, additions, own.inventoryCapacity);
  for (const plot of plots) {
    plot.cropId = null; plot.growth = 0; plot.ready = false; plot.soil = 'tilled';
    plot.plantedDay = null; plot.wateredDay = null; plot.growthDay = null;
  }
  return true;
}
function harvestPlot(residentId, plotId) { return harvestPlots(residentId, [plotId]); }
function craftOutputPlan(own, output, inputs = {}) {
  const inventory = own?.inventory || {};
  // Capacity is checked after the recipe consumes its inputs. Checking the
  // pre-craft backpack rejects valid one-slot conversions (for example, two
  // material stacks becoming one tool) and hides those opportunities from AI.
  const projected = { ...inventory };
  for (const [itemId, count] of Object.entries(inputs || {})) {
    if (!ITEMS[itemId] || !Number.isInteger(count) || count < 0 || (projected[itemId] || 0) < count) {
      return { repairedTools: new Set(), duplicateTools: new Set(), additions: {}, canFit: false };
    }
    projected[itemId] -= count;
    if (projected[itemId] <= 0) delete projected[itemId];
  }
  const repairedTools = new Set(Object.entries(output || {})
    .filter(([itemId, count]) => TOOL_DURABILITY[itemId] && count === 1
      && inventory[itemId] > 0 && !hasSnapshotUsableTool(own, itemId))
    .map(([itemId]) => itemId));
  const duplicateTools = new Set(Object.entries(output || {})
    .filter(([itemId, count]) => TOOL_DURABILITY[itemId] && count === 1
      && inventory[itemId] > 0 && hasSnapshotUsableTool(own, itemId))
    .map(([itemId]) => itemId));
  const additions = Object.fromEntries(Object.entries(output || {})
    .filter(([itemId]) => !repairedTools.has(itemId)));
  return { repairedTools, duplicateTools, additions, canFit: duplicateTools.size === 0 && canAddItems(projected, additions, own?.inventoryCapacity) };
}
function craftItem(residentId, recipeId) {
  const own = state.residents[residentId];
  const recipe = RECIPES[recipeId];
  if (!own || !recipe || own.location !== recipe.location
    || Object.entries(recipe.inputs).some(([id, count]) => (own.inventory[id] || 0) < count)) return false;
  const output = recipeOutputFor(own, recipe);
  // A broken tool is an existing slot that can be restored by its recipe. Treat
  // that output as a repair rather than requiring a second tool slot; usable
  // tools still require normal output capacity, and every other output keeps
  // the usual atomic capacity check.
  const plan = craftOutputPlan(own, output, recipe.inputs);
  if (!plan.canFit) return false;
  for (const [id, count] of Object.entries(recipe.inputs)) own.inventory[id] -= count;
  if (Object.keys(plan.additions).length) addItems(own.inventory, plan.additions, own.inventoryCapacity);
  for (const itemId of Object.keys(output)) if (TOOL_DURABILITY[itemId]) grantTool(own, itemId);
  addEvent('craft', `${getResident(residentId).name}制作了${Object.entries(output).map(([id, count]) => `${ITEMS[id].name} ×${count}`).join('、')}。`, [residentId], own.location, { recipeId, inputs: { ...recipe.inputs }, output: { ...output }, repaired: [...plan.repairedTools] });
  return true;
}
function sellItem(residentId, itemId, amount) {
  const own = state.residents[residentId];
  const price = residentSellPrice(own, itemId);
  const carriedFood = Object.entries(own?.inventory || {}).reduce((total, [id, count]) => total + (ITEMS[id]?.category === 'food' ? count : 0), 0);
  const sellingFood = ITEMS[itemId]?.category === 'food';
  if (!own || own.location !== 'market' || !ITEMS[itemId] || ITEMS[itemId].category === 'tool'
    || !Number.isSafeInteger(amount) || amount < 1 || !price || (own.inventory[itemId] || 0) < amount
    || (sellingFood && carriedFood - amount < 1)) return false;
  const coins = amount * price;
  if (!Number.isSafeInteger(coins) || !Number.isSafeInteger(own.coins + coins) || own.coins + coins > 1_000_000_000) return false;
  own.inventory[itemId] -= amount;
  own.coins += coins;
  addEvent('trade', `${getResident(residentId).name}出售${ITEMS[itemId].name} ×${amount}，获得${coins}枚金币。`, [residentId], own.location, { side: 'sell', item: itemId, amount, unitPrice: price, coins });
  return true;
}
function buyItem(residentId, itemId, amount = 1) { const own = state.residents[residentId]; const price = residentBuyPrice(own, itemId); const tool = TOOL_DURABILITY[itemId]; const replacingBrokenTool = !!tool && amount === 1 && own?.inventory?.[itemId] > 0 && !hasUsableTool(own, itemId); const duplicateUsableTool = !!tool && own?.inventory?.[itemId] > 0 && hasUsableTool(own, itemId); const addsInventory = !replacingBrokenTool; if (!own || own.location !== 'market' || !Number.isInteger(amount) || amount < 1 || (tool && amount !== 1) || duplicateUsableTool || !price || (state.market.inventory[itemId] || 0) < amount || own.coins < price * amount || (addsInventory && !canAddItems(own.inventory, { [itemId]: amount }, own.inventoryCapacity))) return false; const coins = price * amount; own.coins -= coins; state.market.inventory[itemId] -= amount; if (replacingBrokenTool) grantTool(own, itemId); else { addItems(own.inventory, { [itemId]: amount }, own.inventoryCapacity); if (tool) grantTool(own, itemId); } addEvent('trade', `${getResident(residentId).name}购买${ITEMS[itemId].name} ×${amount}，花费${coins}枚金币。`, [residentId], own.location, { side: 'buy', item: itemId, amount, unitPrice: price, coins }); return true; }
function giveGift(fromId, toId, itemId) { const from = state.residents[fromId]; const to = state.residents[toId]; const tool = TOOL_DURABILITY[itemId]; if (!from || !to || fromId === toId || from.location !== to.location || !ITEMS[itemId] || !from.inventory[itemId] || from.giftsToday[toId] === state.day || (tool && to.inventory?.[itemId] > 0) || !canAddItems(to.inventory, { [itemId]: 1 }, to.inventoryCapacity)) return false; const delta = giftRelationshipDeltaFor(from, toId, itemId); const transferredDurability = tool ? toolDurability(from, itemId) : null; from.inventory[itemId]--; if (tool) from.toolDurability = normalizeToolDurability(from.toolDurability, from.inventory); addItems(to.inventory, { [itemId]: 1 }, to.inventoryCapacity); if (tool) { to.toolDurability = normalizeToolDurability(to.toolDurability, to.inventory); to.toolDurability[itemId] = transferredDurability; } from.giftsToday[toId] = state.day; from.relationshipScores[toId] = clamp(relationScore(from, toId) + delta); to.relationshipScores[fromId] = clamp(relationScore(to, fromId) + delta); from.relationships[toId] = relationLabel(from.relationshipScores[toId]); to.relationships[fromId] = relationLabel(to.relationshipScores[fromId]); from.relationshipHistory.push({ day: state.day, tick: state.tick, resident: toId, type: 'gift', item: itemId, delta }); to.relationshipHistory.push({ day: state.day, tick: state.tick, resident: fromId, type: 'gift', item: itemId, delta }); addEvent('gift', `${getResident(fromId).name}送给${getResident(toId).name}${ITEMS[itemId].name}。`, [fromId, toId], from.location, { item: itemId, delta }); return true; }
function participateInEvent(residentId, activity) {
  const own = state?.residents?.[residentId];
  const active = own?.activeEvent;
  const definition = active && active.day === state.day ? EVENT_DEFINITIONS.find((event) => event.id === active.id) : null;
  if (!own || !definition || own.location !== definition.location || !definition.activities.includes(activity) || active.participated) return null;
  const reward = definition.reward || {};
  const additions = reward.items || {};
  if (Object.keys(additions).length && !canAddItems(own.inventory, additions, own.inventoryCapacity)) return null;
  if (Object.keys(additions).length) addItems(own.inventory, additions, own.inventoryCapacity);
  if (Number.isInteger(reward.coins)) own.coins = Math.max(0, own.coins + reward.coins);
  if (Number.isFinite(reward.mood)) own.mood = clamp((own.mood ?? 60) + reward.mood);
  active.participated = true;
  addEvent('event-participation', `${getResident(residentId).name}参加了${definition.text}。`, [residentId], definition.location, { eventId: definition.id, reward: { ...reward } });
  return { eventId: definition.id, reward: { ...reward } };
}

function advanceWorldDay(day) {
  state.season = seasonForDay(day);
  for (const resident of Object.values(state.residents)) {
    resident.workDay = day;
    resident.workUnitsToday = 0;
    resident.workCoinsToday = 0;
  }
  for (const node of RESOURCE_DEFINITIONS) {
    const stored = state.resources[node.id];
    const capacity = resourceCapacityForWeather(node, day, state.weather);
    if (capacity === 0) {
      stored.remaining = 0;
      stored.nextDay = day;
    } else if (stored.remaining < capacity && day >= stored.nextDay) {
      stored.remaining = capacity;
    } else if (stored.remaining > capacity) {
      stored.remaining = capacity;
    }
  }
  if (state.market.resetDay < day) {
    state.market.inventory = { ...MARKET_DAILY_STOCK };
    state.market.prices = marketPricesForDay(day);
    state.market.priceDay = day;
    state.market.resetDay = day;
  }
  // Growth is settled once for every completed watered day. Persist growthDay
  // so loading an older save or repeating a boundary cannot double-advance.
  for (const plot of state.farmland) {
    if (!plot.cropId || plot.ready || seasonForDay(day - 1) === 'winter' || plot.wateredDay !== day - 1) continue;
    if (plot.growthDay === day - 1) continue;
    const crop = CROPS[plot.cropId];
    if (!crop) continue;
    plot.growth = Math.min(crop.days, plot.growth + 1);
    plot.growthDay = day - 1;
    if (plot.growth >= crop.days) plot.ready = true;
  }
  // Rain determines moisture for the new day; growth is not awarded until
  // that day has actually elapsed and its boundary is processed.
  if (state.weather === '雨') {
    for (const plot of state.farmland) if (plot.cropId && !plot.ready && seasonForDay(day) !== 'winter') plot.wateredDay = day;
  }
}
function actionCandidateId(candidate) { return `${candidate.action}|${candidate.target_location}|${candidate.activity}`; }
function weightedPick(items, seed) {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let cursor = (hash(seed) / 0x1_0000_0000) * total;
  for (const item of items) { cursor -= item.weight; if (cursor <= 0) return item; }
  return items.at(-1);
}
function cleanNarrativeText(value, maxLength = 240) {
  if (typeof value !== 'string') return '';
  const text = value.trim().slice(0, maxLength);
  // Action encodings are for the decision protocol and event audit only; never
  // let them become resident-facing speech or thoughts, even when embedded in prose.
  return /\b(?:gather|explore|craft|harvest|water|till|plant|sell|buy|gift|eat):[\w,-]+(?::[\w,-]+)?/i.test(text) ? '' : text;
}
function narrativeContextFits(text, weather = state.weather, gameMinutes = state.gameMinutes) {
  if (typeof text !== 'string' || !text) return false;
  const minute = ((Number(gameMinutes) % 1440) + 1440) % 1440;
  const hour = minute / 60;
  const weatherClaims = {
    雨: /晴天|晴朗|阳光明媚|飘雪|雪天|雪景|浓雾|薄雾|雾气/,
    雪: /晴天|晴朗|阳光明媚|雨声|下雨|雨天|浓雾|薄雾|雾气/,
    雾: /晴天|晴朗|阳光明媚|雨声|下雨|雨天|飘雪|雪天|雪景/,
    晴: /雨声|下雨|雨天|飘雪|雪天|雪景|浓雾|薄雾|雾气/,
  };
  const conflict = weatherClaims[weather];
  if (conflict && conflict.test(text)) return false;
  const timeClaims = [
    { pattern: /清晨|早晨|日出/, start: 5, end: 9 },
    { pattern: /上午/, start: 6, end: 12 },
    { pattern: /午餐之前/, start: 10, end: 12 },
    { pattern: /午后/, start: 12, end: 17 },
    { pattern: /下午/, start: 13, end: 18 },
    { pattern: /傍晚/, start: 17, end: 20 },
    { pattern: /夕阳/, start: 17, end: 18 },
    { pattern: /晚上|夜色/, start: 19, end: 26 },
    { pattern: /深夜/, start: 22, end: 29 },
  ];
  const timeInBand = (hour, start, end) => end <= 24
    ? hour >= start && hour < end
    : hour >= start || hour < end - 24;
  if (timeClaims.some(({ pattern, start, end }) => pattern.test(text) && !timeInBand(hour, start, end))) return false;
  return true;
}
function cleanNarrativeForContext(value, maxLength = 240, weather = state.weather, gameMinutes = state.gameMinutes) {
  const text = cleanNarrativeText(value, maxLength);
  return narrativeContextFits(text, weather, gameMinutes) ? text : '';
}
function narrativeFitsSettledLocation(text, locationId) {
  if (typeof text !== 'string' || !text) return false;
  const actualName = LOCATIONS.find((location) => location.id === locationId)?.name;
  const mentionedLocations = LOCATIONS.filter((location) => location.name && text.includes(location.name));
  return mentionedLocations.every((location) => location.id === locationId)
    && (!mentionedLocations.length || !!actualName);
}
function narrativeFitsSettledAction(text, action, activity) {
  if (typeof text !== 'string' || !text) return false;
  const category = activityCategory(action, activity);
  const claims = [
    { category: 'gather', pattern: /采集|砍树|砍(?:了|下|到|出)[^，。！？]{0,8}(?:木|树枝)|挖矿|挖(?:了|到|出)[^，。！？]{0,8}(?:矿|石)|钓鱼|钓(?:到|上来|了)[^，。！？]{0,8}(?:鱼|虾)|捡拾|捡(?:到|了)[^，。！？]{0,8}(?:莓|果|木|石)|摘.*(?:果|莓)/ },
    { category: 'farming', pattern: /翻地|耕地|播种|浇水|照料.*田|收获(?:作物|了|到|一批)|收成|(?:给|替).{0,8}(?:田|菜地|作物).{0,6}浇(?:了|过)?水|(?:种下|栽下|播下)(?:了)?[^，。！？]{0,8}(?:种子|豆|菜|作物)|摘(?:了|到|下)[^，。！？]{0,8}(?:菜|萝卜|豆|作物)|(?:萝卜|豆子|豆角|作物).{0,8}(?:熟了|成熟了)|收(?:了|起)[^，。！？]{0,8}(?:菜|萝卜|豆|作物)/ },
    { category: 'craft', pattern: /制作|修理工具|合成|(?:做|修|合|拼|组装|打造|加工)(?:了|好|成|出)?(?:把|个|份|些|根|块)?[^，。！？]{0,10}(?:钓竿|锄头|洒水壶|灯笼|工具|饭|餐|料理|木板)|把[^，。！？]{1,8}(?:木头|材料|木料).{0,4}做成(?:了)?[^，。！？]{0,8}(?:钓竿|工具|木板)/ },
    { category: 'trade', pattern: /购买|买(?:了|下|些|点|入)?|出售|卖(?:出|掉|了)?|交易|摆摊/ },
    { category: 'gift', pattern: /送(?:给|了|出)(?:了)?|赠(?:给|送)|把.*礼物.*(?:给|送)|给(?:了)?[^，。！？]{0,12}(?:一份|一个|一件)?礼物/ },
    { category: 'explore', pattern: /探索|寻路|发现.*(?:小径|遗迹|线索|路标|旧路)|(?:找到|摸到|探出|认出)(?:了)?[^，。！？]{0,10}(?:近路|小径|岔路|路标|遗迹|线索)|(?:绕到|走通|探明)(?:了)?[^，。！？]{0,10}(?:小路|近路|路径|遗迹)/ },
    { category: 'needs', pattern: /吃点东西|进食|吃了(?:一|些|点)/ },
    { category: 'work', pattern: /上课|授课|诊疗|备课|工作进度|专心工作/ },
    { category: 'rest', pattern: /休息|歇口气|放松|恢复精神/ },
    { category: 'travel', pattern: /赶路|前往|走向|出发去/ },
  ];
  return claims.every(({ category: claimedCategory, pattern }) => claimedCategory === category || !pattern.test(text));
}
function narrativeIsFresh(text, own) {
  if (typeof text !== 'string' || !text) return false;
  const previous = [
    own?.thought,
    ...(Array.isArray(own?.memory) ? own.memory.slice(-8).filter((entry) => entry?.type === 'thought').map((entry) => entry.text) : []),
  ].filter((line) => typeof line === 'string' && line);
  return !previous.includes(text);
}
function freshActivityNarrative(def, own, action, activity, weather = state.weather, day = state.day, tick = state.tick) {
  const variants = activityNarrativeVariants(def, own, action, activity, weather, day, tick);
  for (let offset = 0; offset < variants.length; offset += 1) {
    const line = variants[(hash(`narrative-order:${def?.id || 'resident'}:${day}:${tick}:${action}:${activity}`) + offset) % variants.length];
    if (narrativeIsFresh(line, own)) return line;
  }
  return variants[hash(`narrative-final:${def?.id || 'resident'}:${day}:${tick}:${action}:${activity}`) % variants.length];
}
function speechForSettledDecision(def, decision, own) {
  if (decision.action !== 'talk' || !RESIDENT_IDS.has(decision.target_resident)) return '';
  const target = state.residents[decision.target_resident];
  if (!target || target.location !== own.location) return '';
  const speech = cleanNarrativeForContext(decision.say, 240, state.weather, state.gameMinutes);
  return narrativeFitsSettledLocation(speech, own.location)
    && narrativeFitsSettledAction(speech, decision.action, decision.activity || '找人聊天') ? speech : '';
}
function updateStatus(own, action, activity = '') {
  if (own.energy < 25) return '疲惫';
  if (own.hunger > 70) return '饥饿';
  if (own.social > 70 && activityCategory(action, activity) !== 'social') return '想找人聊聊';
  if (own.mood < 35 && activityCategory(action, activity) !== 'rest') return '低落';
  if (action === 'sleep') return '熟睡';
  if (action === 'work' && activity === '准备工作') return '准备中';
  const category = activityCategory(action, activity);
  const activeLabels = {
    gather: '采集中', farming: '照料农田', craft: '制作中', trade: '交易中',
    social: action === 'talk' ? '聊天中' : '送礼中', explore: '探索中', needs: '进食中',
    travel: '赶路中', work: '专注', rest: '放松中',
  };
  return activeLabels[category] || (action === 'talk' ? '愉快' : '平稳');
}
function workDecisionFits(def, own, decision) {
  if (!def || !own || decision?.action !== 'work') return true;
  const activity = decision.activity || '';
  // Occupation-specific activities cannot be claimed away from the real
  // workplace. Generic work-like activities (for example, sorting a stall at
  // the market) remain valid wherever the resident actually is.
  const workplaceActivities = new Set([
    `从事${def.job}工作`,
    ...(def.job === '学生' ? ['上课学习'] : []),
    ...(ACTIVITIES[def.workplace] || []),
  ]);
  const occupationActivity = activity.startsWith('从事') || workplaceActivities.has(activity);
  if (!occupationActivity) return true;
  const settledLocation = decision.target_location || decision.location || own.location;
  return settledLocation === own.location && own.location === def.workplace;
}
function reconcileResidentAction(def, own) {
  if (!def || !own) return own;
  if (own.action === 'work' && !workDecisionFits(def, own, own)) {
    // A malformed/legacy save must not publish a workplace action at a market,
    // nor let a model-authored activity masquerade as a real job. Keep the
    // resident at the authoritative location and show the safe settled state.
    own.action = 'rest';
    own.activity = '休息';
  }
  if (own.lastAction?.action === 'work' && !workDecisionFits(def, own, own.lastAction)) {
    own.lastAction = { ...own.lastAction, action: 'rest', activity: '休息', category: 'rest', energyCost: null };
  }
  own.status = updateStatus(own, own.action, own.activity);
  return own;
}
function sleepActivity(def, day, tick) {
  const activities = ['深睡', '做梦', '翻身休息', '浅睡'];
  return activities[(hash(`sleep:${def.id}:${day}`) + tick) % activities.length];
}
function routineNarrative(def, own, action, activity, seed = state.tick) {
  const lines = action === 'sleep'
    ? [
      '夜深了，安心休息。', '今天的热闹暂告一段落，先睡个好觉。', '屋里安静下来，正好养足精神。',
      '把今天的疲惫放下，明早再继续忙碌。', '窗外渐渐静了，今晚好好睡一觉。', '一天结束了，闭上眼歇息片刻。',
      '回到熟悉的住处，慢慢进入梦乡。', '夜色渐浓，先让身体恢复精神。',
    ]
    : [
      '天亮了，慢慢开始新的一天。', '醒来后先整理思绪，再决定今天的安排。', '新一天开始了，看看小镇有什么新变化。',
      '伸个懒腰，准备迎接今天的小镇生活。', '睡意散去，今天也有许多事情可以选择。', '醒来先缓一缓，再想想接下来做什么。',
      '晨光照进屋里，是时候开始新一天了。', '精神恢复了一些，今天按自己的节奏来吧。',
    ];
  for (let offset = 0; offset < lines.length; offset += 1) {
    const line = lines[(hash(`routine:${def.id}:${state.day}:${seed}`) + offset) % lines.length];
    if (narrativeIsFresh(line, own)) return line;
  }
  return lines[hash(`routine:${def.id}:${state.day}:${seed}:final`) % lines.length];
}

function visitActivity(def, location, weather, seed) {
  const profile = RESIDENT_PROFILES[def.id] || { favoriteActivities: [] };
  const options = [...(ACTIVITIES[location] || [])];
  const outdoor = ['park', 'river', 'square'].includes(location);
  const weatherActivity = outdoor && weather === '雨' ? '沿屋檐避雨' : outdoor && weather === '雪' ? '看雪景' : null;
  if (weatherActivity) options.push(weatherActivity);
  const preferred = options.filter((activity) => profile.favoriteActivities.includes(activity));
  const pool = preferred.length ? preferred : options;
  if (!pool.length) return `${location}短暂停留`;
  return pool[hash(`visit:${def.id}:${location}:${weather}:${seed}`) % pool.length];
}
function eventForDay(day) {
  if (day % 3 !== 0 && day !== 2) return null;
  return EVENT_DEFINITIONS[hash(`town-event-definition:${day}`) % EVENT_DEFINITIONS.length];
}
function relationScore(own, id) {
  const value = own.relationshipScores?.[id] ?? own.relationships?.[id];
  return typeof value === 'number' ? value : (RELATION_SCORES[value] || 25);
}
function recentConversationFactor(own, residentId, day = state.day) {
  const count = (Array.isArray(own?.relationshipHistory) ? own.relationshipHistory : [])
    .filter((entry) => entry?.type === 'conversation' && entry.resident === residentId && entry.day === day).length;
  // Encourage varied social opportunities without imposing a cooldown: the
  // first chat is unpenalized, then same-day repeats gradually lose weight.
  return Math.max(0.35, 1 / (1 + count * 0.55));
}
function relationLabelForScore(score) {
  if (score >= 85) return '老友';
  if (score >= 70) return '好友';
  if (score >= 50) return '同事';
  if (score >= 35) return '熟人';
  return '初识';
}
function relationLabel(score) { return relationLabelForScore(score); }
function applyRelationshipDelta(own, residentId, delta) {
  own.relationshipScores ||= {};
  own.relationships ||= {};
  own.relationshipScores[residentId] = clamp(relationScore(own, residentId) + delta);
  own.relationships[residentId] = relationLabel(own.relationshipScores[residentId]);
  return own.relationshipScores[residentId];
}
function activityCategory(action, activity = '') {
  const kind = String(activity).split(':', 1)[0];
  if (['gather'].includes(kind)) return 'gather';
  if (kind === 'explore') return 'explore';
  if (kind === 'eat') return 'needs';
  if (['harvest', 'water', 'till', 'plant'].includes(kind)) return 'farming';
  if (['craft'].includes(kind)) return 'craft';
  if (['sell', 'buy'].includes(kind)) return 'trade';
  if (['gift'].includes(kind) || action === 'talk') return 'social';
  if (kind === 'eat' || activity === '吃点东西') return 'needs';
  if (action === 'sleep') return 'sleep';
  if (action === 'move') return 'travel';
  if (action === 'work') return 'work';
  if (action === 'rest') return 'rest';
  return 'other';
}
function schedulePhaseFor(def, mins, day) {
  const profile = RESIDENT_PROFILES[def.id] || { workStart: 9, workEnd: 17 };
  const hour = ((mins % 1440) + 1440) % 1440 / 60;
  if (hour < 6 || hour >= 22) return 'night';
  if (hour < (profile.workStart ?? 9)) return 'morning';
  if (day % 7 !== 6 && day % 7 !== 0 && hour < (profile.workEnd ?? 17)) return 'work';
  if (hour < 14) return 'afternoon';
  if (hour < 18) return 'late-afternoon';
  return 'evening';
}
function activityLabel(activity, action = '') {
  const labels = {
    '上课学习': '上课学习', '从事教师工作': '备课与授课', '从事医生工作': '诊疗工作',
    '从事工程师工作': '处理工作事务', '从事面包师工作': '准备点心', '找人聊天': '聊天',
    '吃点东西': '吃点东西', '招待客人': '招待客人', '休息': '休息', '睡觉': '睡觉',
  };
  if (labels[activity]) return labels[activity];
  const match = /^(gather|explore|craft|harvest|water|till|plant|sell|buy|gift|eat):([^:]+)(?::([^:]+))?$/.exec(activity || '');
  if (!match) return activity || action || '活动';
  const [, kind, first, second] = match;
  const itemName = ITEMS[first]?.name || first;
  const locationName = LOCATIONS.find((location) => location.id === first)?.name || first;
  if (kind === 'gather') return `采集${itemName}（${second || 1}份）`;
  if (kind === 'buy') return `购买${itemName}（${second || 1}份）`;
  if (kind === 'sell') return `出售${itemName}（${second || 1}份）`;
  if (kind === 'gift') return `准备送给${getResident(first)?.name || '镇民'}的礼物`;
  if (kind === 'explore') return `探索${locationName}`;
  if (kind === 'craft') return `制作${itemName}`;
  if (kind === 'eat') return '吃点东西';
  return ({ harvest: '收获作物', water: '浇灌农田', till: '整理农田', plant: '播种' })[kind] || activity;
}
function activityNarrativeVariants(def, own, action, activity, weather = state.weather, day = state.day, tick = state.tick) {
  const label = activityLabel(activity, action);
  const category = activityCategory(action, activity);
  const hour = ((state.gameMinutes % 1440) + 1440) / 60 % 24;
  const time = hour < 10 ? '上午' : hour < 14 ? '午后' : hour < 18 ? '下午' : '傍晚';
  const weatherText = weather === '雨' ? '雨天' : weather === '雪' ? '雪天' : weather === '雾' ? '雾气里的今天' : '今天';
  const pools = {
    gather: [`${label}，${weatherText}也有收获。`, `先把${label}做好，再想下一步。`, `${time}适合${label}，手头正好有空。`],
    farming: [`${label}，看着田地有变化就安心。`, `${time}照看一会儿农田，别让作物错过时机。`, `今天的${weatherText}提醒我把农活安排妥当。`],
    craft: [`${label}，一步一步来就会成形。`, `手上的活是${label}，细节不能马虎。`, `${time}适合静下心${label}。`],
    trade: [`${label}，把需要的东西安排好。`, `${time}来处理${label}，账目要清楚。`, `先完成${label}，之后再回去做别的。`],
    social: [`${label}，见面聊几句总有新收获。`, `${time}和镇民交换一下近况。`, `今天想把${label}说得轻松些。`],
    explore: [`${label}，也许会遇到没见过的小细节。`, `${weatherText}的路上适合${label}。`, `我去${label}，回来再整理思路。`],
    needs: [`有点饿了，${label}之后会舒服些。`, `${time}先${label}，身体比安排更重要。`, `先照顾好自己，再继续今天的事。`],
    travel: [`去该去的地方，${time}的安排不能耽搁。`, `先赶路，到了地方再决定下一步。`, `${weatherText}里慢一点走，安全要紧。`],
    work: [`${label}，把今天的进度稳稳推进。`, `${time}专心做${label}，暂时不想别的。`, `手头的${label}还没结束，继续加把劲。`],
    rest: [`先${label}，恢复精神再出发。`, `${weatherText}里放慢一点，正好歇口气。`, `${time}留点空闲给自己。`],
  };
  const baseLines = pools[category] || [`${label}，今天也按自己的节奏来。`, `${time}先把${label}完成。`, `${weatherText}让这件小事别有一番味道。`];
  const variedLines = [
    `这会儿先专注${label}，其他事情稍后再想。`,
    `把${label}安排进今天的节奏，慢慢来就好。`,
    `现在手边最合适的事就是${label}。`,
    `留些心思给${label}，一步一步处理。`,
    `${weatherText}也不妨碍我认真${label}。`,
    `先把注意力放在${label}上，按自己的步调完成。`,
    `今天有空处理${label}，正好把事情理顺。`,
    `做着${label}的时候，也能发现新的小细节。`,
    `不急着赶进度，${label}做好就很不错。`,
    `眼下安稳地完成${label}，接下来再看情况。`,
  ];
  return [...baseLines, ...variedLines];
}
function activityNarrative(def, own, action, activity, weather = state.weather, day = state.day, tick = state.tick) {
  const lines = activityNarrativeVariants(def, own, action, activity, weather, day, tick);
  return lines[hash(`narrative:${def?.id || 'resident'}:${day}:${tick}:${action}:${activity}:${weather}`) % lines.length];
}
function activityNarrativeForDecision(def, own, decision, context = {}) {
  return activityNarrative(def, own, decision.action, decision.activity || decision.action, context.weather ?? state.weather, context.day ?? state.day, context.seed ?? state.tick);
}
function goalMatchesActivity(goalActivity, decision, def = null, settledLocation = null) {
  if (!goalActivity) return false;
  const activity = decision.activity || '';
  const category = activityCategory(decision.action, activity);
  if (goalActivity.startsWith('从事') || goalActivity === '上课学习') {
    const workplace = def?.workplace;
    return decision.action === 'work'
      && (!workplace || decision.target_location === workplace)
      && (settledLocation == null || settledLocation === workplace);
  }
  if (activity === goalActivity) return true;
  if (goalActivity === '找人聊天') return decision.action === 'talk' && RESIDENT_IDS.has(decision.target_resident);
  if (goalActivity === '吃点东西') return category === 'needs';
  return false;
}
function goalProgressFor(goalActivity, decision, def = null, settledLocation = null) {
  if (goalMatchesActivity(goalActivity, decision, def, settledLocation)) return true;
  const category = activityCategory(decision.action, decision.activity || decision.action);
  if (goalActivity === '照顾自己的状态' || goalActivity === '吃点东西') return category === 'needs';
  if (goalActivity === '找人聊天') return category === 'social' && decision.action === 'talk';
  if (goalActivity?.startsWith('从事') || goalActivity === '上课学习') return decision.action === 'work'
    && (!def?.workplace || decision.target_location === def.workplace)
    && (settledLocation == null || settledLocation === def?.workplace);
  if (def && (RESIDENT_PROFILES[def.id]?.favoriteActivities || []).includes(goalActivity)) {
    return category === activityCategory('work', goalActivity)
      && decision.activity === goalActivity;
  }
  return false;
}
function goalPriorityMultiplier(goal, own, activity = own?.goalActivity) {
  if (!goal?.activity || goal.activity !== activity) return 1;
  const progress = Number.isFinite(own?.goalProgress) ? Math.max(0, Math.min(100, own.goalProgress)) : 0;
  // Keep goals influential without making residents tunnel on a nearly finished
  // task; attention gradually returns to needs, relationships, and opportunities.
  return 1.85 - (0.85 * progress / 100);
}
function goalProgressGain(durationMinutes) {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return 0;
  // Daily goals represent focused time rather than a single binary checkbox.
  // Ten percentage points per half-hour makes ordinary progress visible and
  // lets a resident complete a goal through several genuinely settled actions.
  return Math.max(1, Math.min(100, Math.ceil(durationMinutes / 30) * 10));
}
function advanceDailyGoal(own, def, goalActivity, decision, settledLocation, durationMinutes) {
  if (!own || !goalProgressFor(goalActivity, decision, def, settledLocation)) return false;
  const gain = goalProgressGain(durationMinutes);
  if (!gain) return false;
  const previous = Number.isFinite(own.goalProgress) ? Math.max(0, Math.min(100, own.goalProgress)) : 0;
  own.goalProgress = Math.min(100, previous + gain);
  if (previous >= 100 || own.goalProgress < 100 || own.goalCompletedDay === state.day) return false;
  own.goalCompletedDay = state.day;
  own.coins = Math.min(1_000_000_000, Math.max(0, Number(own.coins) || 0) + 5);
  own.mood = clamp((Number(own.mood) || 0) + 4);
  addEvent('goal', `${def.name}完成今日目标「${own.goal}」，获得5枚金币并振作了一些。`, [def.id], settledLocation, { goal: own.goalActivity, reward: { coins: 5, mood: 4 } });
  return true;
}
function decisionReason(own, decision, def, context = {}) {
  const activity = decision.activity || decision.action || '';
  if ((own.hunger ?? 0) > 65 && activityCategory(decision.action, activity) === 'needs') return '饥饿需求';
  if ((own.energy ?? 100) < 35 && ['rest', 'sleep'].includes(decision.action)) return '恢复体力';
  if ((own.social ?? 0) > 65 && activityCategory(decision.action, activity) === 'social') return '社交需求';
  if (own.goalActivity && activity === own.goalActivity) return '今日目标';
  if (decision.action === 'work' && def.workplace === decision.target_location) return '职业时段';
  if (['gather', 'farming', 'craft', 'trade'].includes(activityCategory(decision.action, activity))) return '可用机会';
  if (context.weather && ['雨', '雪'].includes(context.weather) && decision.action === 'rest') return '天气适应';
  return schedulePhaseFor(def, context.gameMinutes ?? state.gameMinutes, context.day ?? state.day);
}
function recordActivityEvidence(own, def, decision, context = {}) {
  const category = activityCategory(decision.action, decision.activity);
  const phase = schedulePhaseFor(def, context.gameMinutes ?? state.gameMinutes, context.day ?? state.day);
  own.activityEvidence ||= {};
  own.activityEvidence[category] = (own.activityEvidence[category] || 0) + 1;
  own.activityLog ||= [];
  own.activityLog.push({ day: context.day ?? state.day, tick: context.tick ?? state.tick, phase, category, activity: decision.activity || decision.action, location: own.location });
  own.activityLog = own.activityLog.slice(-24);
  const descriptor = activityDescriptor(own, decision.action, decision.activity || decision.action, decision.action === 'work' && own.location === def.workplace ? JOB_PRIMARY_SKILL[def.job] : null);
  own.lastAction = {
    day: context.day ?? state.day,
    tick: context.tick ?? state.tick,
    action: decision.action,
    activity: decision.activity || decision.action,
    location: own.location,
    durationMinutes: descriptor.durationMinutes,
    energyCost: descriptor.energyCost,
    category,
  };
  own.schedule = { day: context.day ?? state.day, phase, workplace: def.workplace, reason: decisionReason(own, decision, def, context) };
}
function relationshipStage(score) { return relationLabel(score); }
function chooseGoal(def, day, weather) {
  const profile = RESIDENT_PROFILES[def.id] || { favoriteActivities: [] };
  const goals = [
    { text: '完成一项工作进度', activity: def.job === '学生' ? '上课学习' : `从事${def.job}工作` },
    { text: '照顾自己的状态', activity: '吃点东西' },
    { text: '和镇民交换近况', activity: '找人聊天' },
    ...profile.favoriteActivities.map((activity) => ({ text: `找时间${activity}`, activity })),
  ];
  return goals[hash(`goal:${day}:${weather}:${def.id}`) % goals.length];
}
function dialogueFor(def, other, own, selected, context) {
  const relation = relationScore(own, other.id);
  const situation = selected.activity || '这会儿';
  const profile = RESIDENT_PROFILES[def.id] || { favoriteActivities: [] };
  const hour = ((Number(context.gameMinutes ?? state.gameMinutes) % 1440) + 1440) % 1440 / 60;
  const timeHints = hour < 6 ? ['清晨', '新的一天开始时', '开门以后']
    : hour < 11 ? ['上午', '忙碌间隙', '工作告一段落']
      : hour < 14 ? ['午后', '刚吃过饭', '今天的安排']
        : hour < 17 ? ['午后', '散步回来', '忙碌间隙']
          : hour < 20 ? ['傍晚', '回家路上', '工作告一段落'] : ['夜色降临前', '晚些时候', '一天快结束时'];
  const weatherHints = context.weather === '雨' ? ['雨声', '屋檐下', '潮湿的空气']
    : context.weather === '雪' ? ['雪后的街道', '暖和的屋里', '冷空气']
      : context.weather === '雾' ? ['薄雾', '安静的街道', '朦胧的远处'] : ['明亮的天色', '户外', '晴朗的光线'];
  const weatherHint = weatherHints[hash(`speech-weather:${context.seed ?? 0}:${context.day}:${def.id}:${other.id}`) % weatherHints.length];
  const topics = ['今天的安排', '最近的小发现', '镇上的变化', '手头的进展', '一个新念头', '路上的见闻', '接下来的计划', '值得珍惜的时刻', '最近读到的内容', '一件小小的烦恼', '明天想尝试的事', '刚刚学会的技巧'];
  const cleanSituation = activityLabel(situation, selected.action);
  const lines = [
    `${other.name}，${cleanSituation}还顺利吗？`, `${other.name}，这会儿的${weatherHint}让你想到什么？`,
    `${other.name}，我刚发现${cleanSituation}也能有新办法。`, `${other.name}，晚些时候一起去${LOCATIONS.find((l) => l.id === selected.target_location)?.name || '附近'}走走？`,
    `${other.name}，你上次提到的事后来怎么样了？`, `${other.name}，这里今天比平时安静。`,
    `${other.name}，你的状态看起来不错，辛苦了。`, `${other.name}，要不要交换一下近况？`,
    `${other.name}，我最近在${activityLabel(profile.favoriteActivities[0] || '留意小镇')}，你有什么新发现？`,
    relation >= 70 ? `${other.name}，见到老朋友总是让人安心。` : `${other.name}，和熟人碰面真巧。`,
    `${other.name}，如果今天只能记住一件事，你会选什么？`, `${other.name}，我把刚才的见闻带来了，想听听你的看法。`,
    `${other.name}，等忙完这阵，我们去${weatherHint === '明亮的天色' || weatherHint === '晴朗的光线' || weatherHint === '户外' ? '外面' : '屋檐下'}再聊一会儿？`,
    `${other.name}，你最近有没有发现一个值得分享的小细节？`, `${other.name}，我觉得${cleanSituation}和昨天不太一样，你也这么想吗？`,
    `${other.name}，今天先不急着做决定，听听你怎么说。`, `${other.name}，谢谢你总愿意把近况说给我听。`,
  ].filter((line) => !(hour < 16 && /夕阳|夜色|傍晚/.test(line)) && !(hour >= 20 && /清晨|上午|午餐之前/.test(line)));
  const variedLines = lines.map((line, index) => {
    const variant = hash(`speech-variation:${context.seed ?? 0}:${context.day}:${def.id}:${other.id}:${index}`);
    return `${line}（${timeHints[variant % timeHints.length]}想起${topics[Math.floor(variant / timeHints.length) % topics.length]}）`;
  });
  const recent = new Set([
    ...(own.speechHistory || own.recentSpeech || []).slice(-120),
    ...(context.recentDialogue || []).slice(-120).map((entry) => entry.text),
  ]);
  const start = hash(`speech:${context.seed ?? 0}:${context.day}:${def.id}:${other.id}:${situation}`) % variedLines.length;
  for (let offset = 0; offset < variedLines.length; offset += 1) {
    const line = variedLines[(start + offset) % variedLines.length];
    if (!recent.has(line)) return line;
  }
  const details = ['也许值得记下来', '说不定会有新答案', '我想听听你的看法', '这让我想起了昨天', '下次可以一起验证', '先从小事开始吧', '慢慢来就好', '这件事挺有意思', '我还在琢磨其中的道理', '或许能换个角度看看', '今天正适合聊这个', '等有空再继续说', '这会成为不错的回忆', '我希望你也会喜欢', '听起来值得期待', '这让我觉得很踏实', '我们可以留意一下', '也许明天会更清楚', '我很想知道你的答案', '这正是我最近在想的事', '先把这个念头放在心上', '说到这里我又有了灵感', '这让平常的一天有了变化', '我会把它记在心里'];
  const variant = hash(`speech-variant:${context.seed ?? 0}:${context.day}:${def.id}:${other.id}:${own.speechHistory?.length || own.recentSpeech?.length || 0}`);
  return `${other.name}，${timeHints[variant % timeHints.length]}聊聊${topics[Math.floor(variant / timeHints.length) % topics.length]}吧，${details[Math.floor(variant / (timeHints.length * topics.length)) % details.length]}。`;
}
function dailyWorkWageFor(residentId, own = state?.residents?.[residentId]) {
  const definition = getResident(residentId);
  const skill = definition ? JOB_PRIMARY_SKILL[definition.job] : null;
  const proficiency = Math.max(0, Math.min(100, Number(own?.skills?.[skill]) || 0));
  // Career mastery improves the value of a completed shift, but only at the
  // same bounded 50/100 milestones used elsewhere in the economy. This keeps
  // wages meaningful without letting an unbounded skill value mint coins.
  return DAILY_WORK_WAGE + Math.min(MAX_DAILY_WORK_WAGE - DAILY_WORK_WAGE, Math.floor(proficiency / 50));
}
function workUnitsForWage(residentId, own = state?.residents?.[residentId]) {
  const definition = getResident(residentId);
  const skill = definition ? JOB_PRIMARY_SKILL[definition.job] : null;
  const proficiency = Math.max(0, Math.min(100, Number(own?.skills?.[skill]) || 0));
  // Skilled residents complete the same wage-earning shift in fewer work ticks,
  // with a two-tick floor so career mastery cannot bypass the daily wage cap.
  return Math.max(2, WORK_UNITS_FOR_WAGE - Math.floor(proficiency / 50));
}
function workEnergyCostFor(residentId, own = state?.residents?.[residentId]) {
  const definition = getResident(residentId);
  const skill = definition ? JOB_PRIMARY_SKILL[definition.job] : null;
  const proficiency = Math.max(0, Math.min(100, Number(own?.skills?.[skill]) || 0));
  // Career mastery makes a settled shift less draining at the same bounded
  // milestones as wage growth, while preserving a meaningful minimum cost.
  return Math.max(4, 6 - Math.floor(proficiency / 50));
}
function workHungerCostFor(residentId, own = state?.residents?.[residentId]) {
  const definition = getResident(residentId);
  const skill = definition ? JOB_PRIMARY_SKILL[definition.job] : null;
  const proficiency = Math.max(0, Math.min(100, Number(own?.skills?.[skill]) || 0));
  // Experienced residents pace routine shifts more efficiently, but work always
  // increases hunger by at least one point so meals remain part of the economy.
  return Math.max(1, 3 - Math.floor(proficiency / 50));
}
function workMoodDeltaFor(residentId, own = state?.residents?.[residentId]) {
  const definition = getResident(residentId);
  const skill = definition ? JOB_PRIMARY_SKILL[definition.job] : null;
  const proficiency = Math.max(0, Math.min(100, Number(own?.skills?.[skill]) || 0));
  // Familiarity with a resident's occupation makes ordinary work feel more
  // satisfying, offsetting its baseline mood cost without creating a bonus.
  return -2 + Math.floor(proficiency / 50);
}
function settleWorkWage(residentId, workplace) {
  const own = state?.residents?.[residentId];
  const definition = getResident(residentId);
  // The caller must identify the resident's real workplace. Do not let a null
  // or forged workplace turn this bookkeeping helper into a money mint.
  if (!own || !definition || workplace !== definition.workplace || own.location !== definition.workplace) return 0;
  if (own.workDay !== state.day) {
    own.workDay = state.day;
    own.workUnitsToday = 0;
    own.workCoinsToday = 0;
  }
  const dailyWage = dailyWorkWageFor(residentId, own);
  if (own.workCoinsToday >= dailyWage) return 0;
  const unitsForWage = workUnitsForWage(residentId, own);
  own.workUnitsToday = Math.min(unitsForWage, (own.workUnitsToday || 0) + 1);
  if (own.workUnitsToday < unitsForWage) return 0;
  const payment = Math.min(dailyWage - (own.workCoinsToday || 0), dailyWage);
  own.workCoinsToday += payment;
  own.workUnitsToday = 0;
  own.coins = Math.max(0, (own.coins || 0) + payment);
  addEvent('wage', `${getResident(residentId).name}完成了一段工作，获得${payment}枚金币。`, [residentId], own.location, { coins: payment });
  return payment;
}
function activityDurationMinutes(action, activity = '') {
  const match = /^(gather|explore|craft|harvest|water|till|plant|sell|buy|gift|eat):(.+?)(?::(.+))?$/.exec(activity);
  if (!match) return action === 'sleep' ? 30 : 30;
  const [, kind, first, second] = match;
  if (kind === 'eat') return 20;
  if (kind === 'explore') return 45;
  if (kind === 'craft') return Math.max(15, Number(RECIPES[first]?.minutes) || 30);
  const quantity = ['harvest', 'water', 'till'].includes(kind) ? first.split(',').length
    : kind === 'plant' ? first.split(',').length
      : ['gather', 'sell', 'buy'].includes(kind) ? Math.max(1, Number(second) || 1) : 1;
  const base = { gather: 20, harvest: 15, water: 10, till: 15, plant: 15, sell: 10, buy: 10, gift: 15 }[kind] || 30;
  const perItem = { gather: 10, harvest: 10, water: 5, till: 5, plant: 5, sell: 5, buy: 5, gift: 0 }[kind] || 0;
  return base + Math.max(0, quantity) * perItem;
}
function skillAdjustedDuration(own, action, activity, skillOverride = null) {
  const base = activityDurationMinutes(action, activity);
  const skill = skillOverride || skillForActivity(action, activity);
  if (!skill) return base;
  const proficiency = Math.max(0, Math.min(100, Number(own?.skills?.[skill]) || 0));
  // Skilled residents work more efficiently, but each activity retains a
  // meaningful minimum duration and the effect is capped at twenty percent.
  return Math.max(5, Math.ceil(base * (1 - Math.floor(proficiency / 50) * 0.1)));
}
function activityDescriptor(own, action, activity, skillOverride = null) {
  const category = activityCategory(action, activity);
  const match = /^(gather|explore|craft|harvest|water|till|plant|sell|buy|gift|eat):(.+?)(?::(.+))?$/.exec(activity || '');
  const energyCost = match ? systemActionEnergyCost(own, match[1], match[2], match[3]) : null;
  return {
    durationMinutes: skillAdjustedDuration(own, action, activity, skillOverride),
    energyCost: Number.isFinite(energyCost) ? energyCost : null,
    category,
  };
}
function systemActionEnergyCost(own, kind, first, second) {
  if (kind === 'eat' && first === 'best') return 0;
  const quantity = ['harvest', 'water', 'till', 'plant'].includes(kind) ? first.split(',').length
    : kind === 'gather' || kind === 'sell' || kind === 'buy' ? (second ? Number(second) : 1) : 1;
  const baseEnergyCost = kind === 'gather' ? 2 + Math.ceil(quantity / 2)
    : kind === 'harvest' ? 2 + Math.ceil(quantity / 2)
      : ['water', 'till', 'plant'].includes(kind) ? 1 + Math.ceil(quantity / 2)
        : kind === 'craft' ? 2 + Math.ceil((RECIPES[first]?.minutes || 30) / 30)
          : ['sell', 'buy'].includes(kind) ? 1 + Math.ceil(quantity / 3)
            : kind === 'gift' || kind === 'explore' ? 2 : 3;
  const skill = skillForActivity('work', `${kind}:${first}${second ? `:${second}` : ''}`);
  const proficiency = Number(own.skills?.[skill]) || 0;
  return Math.max(1, Math.ceil(baseEnergyCost * (1 - proficiency / 250)));
}
function executeSystemActivity(residentId, activity) {
  const own = state?.residents?.[residentId];
  if (!own) return null;
  const match = /^(gather|explore|craft|harvest|water|till|plant|sell|buy|gift|eat):(.+?)(?::(.+))?$/.exec(activity);
  if (!match) return null;
  const [, kind, first, second] = match;
  const energyCost = systemActionEnergyCost(own, kind, first, second);
  // Candidate generation is only advisory: model decisions, stale snapshots, and
  // direct callers must meet the same affordability rule before any mutation.
  if (!Number.isFinite(energyCost) || (own.energy ?? 0) < energyCost) return null;
  let ok = false; let item = null;
  if (kind === 'eat' && first === 'best') {
    const food = ['meal', 'fish', 'berry'].find((id) => (own.inventory?.[id] || 0) > 0);
    if (!food) return null;
    own.inventory[food]--;
    own.energy = needClamp((own.energy || 0) + (food === 'meal' ? 22 : 10), needCeiling(residentId));
    own.hunger = needClamp((own.hunger || 0) - (food === 'meal' ? 32 : 18), needCeiling(residentId));
    return { energyCost, item: food, message: `${getResident(residentId).name}吃了${ITEMS[food].name}。` };
  }
  if (kind === 'gather') { const node = RESOURCE_DEFINITIONS.find((entry) => entry.id === first); const amount = second ? Number(second) : 1; ok = !!node && Number.isInteger(amount) && amount > 0 && collectResource(residentId, first, amount); item = node?.item; }
  else if (kind === 'explore') { const result = exploreLocation(residentId, first); ok = !!result; item = Object.keys(result?.reward?.items || {})[0] || null; }
  else if (kind === 'craft') { const recipe = RECIPES[first]; const output = recipeOutputFor(own, recipe); ok = craftItem(residentId, first); item = Object.keys(output)[0] || null; }
  else if (kind === 'harvest') { const plotIds = first.split(','); const plot = state.farmland.find((entry) => entry.id === plotIds[0]); item = plot?.cropId; ok = harvestPlots(residentId, plotIds); }
  else if (kind === 'water') { const plotIds = first.split(','); ok = waterPlots(residentId, plotIds); }
  else if (kind === 'till') ok = tillPlots(residentId, first.split(','));
  else if (kind === 'plant') { item = CROPS[second]?.seed; const plotIds = first.split(','); ok = plantPlots(residentId, plotIds, second); }
  else if (kind === 'sell') { const amount = second ? Number(second) : (own.inventory?.[first] || 0); ok = Number.isInteger(amount) && amount > 0 && sellItem(residentId, first, amount); item = first; }
  else if (kind === 'buy') { const amount = second ? Number(second) : 1; ok = Number.isInteger(amount) && amount > 0 && buyItem(residentId, first, amount); item = first; }
  else if (kind === 'gift') { item = second; ok = giveGift(residentId, first, second); }
  if (!ok) return null;
  const message = `${getResident(residentId).name}完成${activityLabel(activity, 'work')}。`;
  return { energyCost, durationMinutes: skillAdjustedDuration(own, 'work', activity), category: activityCategory('work', activity), item, message };
}
function selectConversationTarget(residents, snapshot, own, residentId, location, day, seed) {
  return residents
    .filter((resident) => resident.id !== residentId && snapshot[resident.id]?.location === location)
    .sort((a, b) => {
      const bondDifference = relationScore(own, b.id) - relationScore(own, a.id);
      if (bondDifference) return bondDifference;
      return hash(`${residentId}:${a.id}:${day}:${seed}`) - hash(`${residentId}:${b.id}:${day}:${seed}`);
    })[0] || null;
}
function fallbackDecision(def, own, context = {}) {
  const mins = (context.gameMinutes ?? state.gameMinutes) % 1440;
  const day = context.day ?? state.day;
  const weather = context.weather ?? state.weather ?? '晴';
  if (!awake(mins)) return { action: 'sleep', target_location: def.home, say: '', thought: '夜深了，回家休息。', activity: sleepActivity(def, day, context.seed ?? state.tick) };
  const weekend = day % 7 === 6 || day % 7 === 0;
  const weekday = day % 7;
  const profile = RESIDENT_PROFILES[def.id] || { favoriteLocations: [], favoriteActivities: [], social: 1, workStart: 9, workEnd: 17 };
  const socialNeed = own.social ?? 35;
  const energy = own.energy ?? 75;
  const hunger = own.hunger ?? 25;
  const hour = mins / 60;
  const workStart = profile.workStart ?? 9;
  const workEnd = profile.workEnd ?? 17;
  const workingNow = !weekend && hour >= workStart && hour < workEnd;
  const beforeWork = !weekend && hour < workStart;
  const afterWork = weekend || hour >= workEnd;
  const recentActivities = own.recentActivities || [];
  const previous = recentActivities.at(-1);
  const activeEvent = own.activeEvent?.day === day ? own.activeEvent : null;
  const goal = own.goal ? { text: own.goal, activity: own.goalActivity } : chooseGoal(def, day, weather);
  const residents = context.residents || RESIDENTS;
  const snapshot = context.snapshot || state.residents;
  const candidates = [];
  const add = (action, location, activity, weight) => {
    if (!location || !activity || weight <= 0) return;
    const recent = recentActivities.slice(-6).filter((entry) => entry.activity === activity).length;
    const samePlace = recentActivities.slice(-3).filter((entry) => entry.location === location).length;
    const exactRepeatCount = recentActivities.slice(-6).filter((entry) => entry.location === location && entry.activity === activity).length;
    const weatherPenalty = ['雨', '雪', '雾'].includes(weather) && ['park', 'river', 'square'].includes(location) ? 0.45 : 1;
    const preference = profile.favoriteLocations.includes(location) ? 1.55 : 1;
    const activityPreference = profile.favoriteActivities.includes(activity) ? 1.45 : 1;
    const goalBonus = goalPriorityMultiplier(goal, own, activity);
    // Residents keep flexible routines, but the town has a light daily pulse:
    // errands and cafés are likelier around midday; quiet/outdoor visits later.
    const hourOfDay = Math.floor(mins / 60);
    const daypartLocations = hourOfDay < 10 ? ['market', 'cafe'] : hourOfDay < 14 ? ['market', 'cafe', 'bakery'] : hourOfDay < 17 ? ['library', 'park', 'river'] : ['square', 'cafe', 'park'];
    const daypartFactor = daypartLocations.includes(location) ? 1.45 : 1;
    // A soft weekly rhythm gives weekdays distinct errands without forcing residents
    // onto a fixed route; personal preferences, needs, events, and cooldowns still apply.
    const weekdayFocus = {
      1: ['townhall', 'library'],
      2: ['clinic', 'park'],
      3: ['market', 'bakery'],
      4: ['library', 'workshop'],
      5: ['square', 'cafe'],
    }[weekday] || [];
    const weekdayFactor = weekdayFocus.includes(location) ? 1.6 : 1;
    // Needs should change the actual choice distribution, not only the displayed status.
    // Exhausted residents avoid extra work; low mood nudges toward restorative activities.
    const energyFactor = action === 'work' && energy < 35 ? 0.3 : action === 'rest' && energy < 35 ? 2.2 : 1;
    const needCategory = activityCategory(action, activity);
    const hungerFactor = action === 'work' && hunger >= 75 ? 0.55 : action === 'work' && hunger >= 55 ? 0.78 : 1;
    const hungerNeedFactor = needCategory === 'needs' ? 0.65 + Math.min(1.5, hunger / 55) : 1;
    const socialNeedFactor = needCategory === 'social' ? 0.7 + Math.min(1.35, socialNeed / 60) : 1;
    const moodFactor = own.mood < 35 && action === 'rest' ? 2.1 : own.mood > 75 && action === 'talk' ? 1.35 : 1;
    const activityCooldown = Math.pow(0.55, recent);
    const locationCooldown = Math.pow(0.65, samePlace);
    const repeatPenalty = activityCooldown * locationCooldown * Math.pow(0.12, exactRepeatCount);
    const descriptor = activityDescriptor(own, action, activity, action === 'work' && location === def.workplace ? JOB_PRIMARY_SKILL[def.job] : null);
    candidates.push({ action, target_location: location, activity, durationMinutes: descriptor.durationMinutes, energyCost: descriptor.energyCost, weight: Math.max(0.05, weight * weatherPenalty * preference * activityPreference * goalBonus * daypartFactor * weekdayFactor * energyFactor * hungerFactor * hungerNeedFactor * socialNeedFactor * moodFactor * repeatPenalty * skillMultiplier(own, action, activity) * economicOpportunityMultiplier(own, action, activity)) });
  };
  if (workingNow) {
    if (own.location === def.workplace) {
      add('work', def.workplace, def.job === '学生' ? '上课学习' : `从事${def.job}工作`, 3.1);
      // Occupations have several concrete sub-activities; rotate through them instead
      // of collapsing every work-hour tick into the same generic job label.
      for (const activity of ACTIVITIES[def.workplace] || []) {
        add('work', def.workplace, activity, 1.65);
      }
    } else {
      add('work', own.location, '准备工作', 9);
      add('move', def.workplace, '前往工作地点', 7);
    }
  }
  if (beforeWork) add('move', def.workplace, '开始工作', 5);
  if (afterWork) add('rest', own.location, '休闲放松', 2 * (weekend ? 1.35 : 1));

  // An exhausted or low-mood resident should prefer recovery even when at work.
  const needRecovery = energy < 35 || own.mood < 35;
  if (needRecovery) add('rest', own.location, '休闲放松', energy < 35 ? 4.5 : 3.2);
  if (!weekend && weekday === 3) add('move', 'market', '采购日常用品', 1.15);
  if (!weekend && weekday === 5) add('talk', 'square', '约人聊聊', 1.2 * profile.social);
  if (activeEvent) {
    const eventDefinition = EVENT_DEFINITIONS.find((event) => event.id === activeEvent.id);
    const eventActivity = eventDefinition?.activities?.[hash(`event-activity:${def.id}:${day}`) % eventDefinition.activities.length];
    const rewardItems = eventDefinition?.reward?.items || {};
    const canClaimReward = !!eventDefinition && !activeEvent.participated
      && (!Object.keys(rewardItems).length || canAddItems(own.inventory || {}, rewardItems, own.inventoryCapacity));
    if (eventActivity && canClaimReward) add(own.location === activeEvent.location ? 'rest' : 'move', activeEvent.location, eventActivity, own.location === activeEvent.location ? 3.2 : 2.4);
  }
  add('rest', def.home, '回家休息', energy < 30 ? 7 : 1.4);
  // Game-system actions are generated from the tick snapshot and remain ordinary
  // weighted choices: residents are not assigned fixed profession scripts.
  const world = context.world || state;
  const inventory = own.inventory || {};
  const addSystem = (action, location, activity, weight) => {
    const match = /^(gather|explore|craft|harvest|water|till|plant|sell|buy|gift|eat):(.+?)(?::(.+))?$/.exec(activity);
    if (match && match[1] !== 'eat') {
      const quantity = ['water', 'till'].includes(match[1]) ? match[2].split(',').length
        : match[1] === 'gather' ? Math.max(1, Number(match[3]) || 1) : 1;
      if (energy < systemActionEnergyCost(own, match[1], match[2], match[3])) return;
      if (match[1] === 'water' && !toolUsesAvailable(own, 'watering_can', farmToolUsesFor(own, quantity))) return;
      if (match[1] === 'till' && !toolUsesAvailable(own, 'hoe', farmToolUsesFor(own, quantity))) return;
    }
    add(action, location, activity, weight);
  };
  // A resident should not choose a collection action that is already impossible
  // because the snapshot backpack is full. The executor still rechecks this at
  // settlement, but filtering here keeps model and local candidate sets honest.
  const canCollectNode = (node) => {
    const available = resourceAvailableAmount(node, day, world.resources?.[node.id]?.remaining ?? node.capacity, context.weather ?? state.weather);
    const yieldAmount = gatheringYieldFor(own, node, 1, available);
    return yieldAmount > 0 && canAddItems(inventory, { [node.item]: yieldAmount }, own.inventoryCapacity)
      && (node.item !== 'fish' || toolUsesAvailable(own, 'wooden_rod', fishingRodUsesFor(own, 1)));
  };
  const canCollectAmount = (node, amount) => {
    const available = resourceAvailableAmount(node, day, world.resources?.[node.id]?.remaining ?? node.capacity, context.weather ?? state.weather);
    const yieldAmount = gatheringYieldFor(own, node, amount, available);
    return yieldAmount > 0 && canAddItems(inventory, { [node.item]: yieldAmount }, own.inventoryCapacity)
      && (node.item !== 'fish' || toolUsesAvailable(own, 'wooden_rod', fishingRodUsesFor(own, amount)));
  };
  const availableNodesAt = (location) => RESOURCE_DEFINITIONS.filter((entry) => entry.location === location
    && resourceAvailableAmount(entry, day, world.resources?.[entry.id]?.remaining ?? entry.capacity, context.weather ?? state.weather) > 0
    && (entry.item !== 'fish' || hasSnapshotUsableTool(own, 'wooden_rod'))
    && canCollectNode(entry));
  if (own.location === 'park') {
    for (const node of availableNodesAt('park')) {
      const remaining = world.resources?.[node.id]?.remaining ?? node.capacity;
      const amounts = [...new Set([1, Math.ceil(remaining / 2), remaining])]
        .filter((amount) => amount > 0 && canCollectAmount(node, amount));
      for (const amount of amounts) addSystem('work', 'park', `gather:${node.id}:${amount}`, (profile.interests.includes('park') ? 1.5 : 0.75) * (energy < 25 ? 0.45 : 1) * (amount === remaining ? 0.85 : 1));
    }
  }
  if (own.location === 'river') {
    for (const node of availableNodesAt('river')) {
      const remaining = world.resources?.[node.id]?.remaining ?? node.capacity;
      const amounts = [...new Set([1, Math.ceil(remaining / 2), remaining])]
        .filter((amount) => amount > 0 && canCollectAmount(node, amount));
      for (const amount of amounts) addSystem('work', 'river', `gather:${node.id}:${amount}`, (profile.interests.includes('river') ? 1.7 : 0.7) * (energy < 25 ? 0.4 : 1) * (amount === remaining ? 0.85 : 1));
    }
  }
  if (own.location === 'workshop') {
    for (const node of availableNodesAt('workshop')) {
      const remaining = world.resources?.[node.id]?.remaining ?? node.capacity;
      const amounts = [...new Set([1, Math.ceil(remaining / 2), remaining])]
        .filter((amount) => amount > 0 && canCollectAmount(node, amount));
      for (const amount of amounts) addSystem('work', 'workshop', `gather:${node.id}:${amount}`, 0.8 * (amount === remaining ? 0.85 : 1));
    }
    for (const [recipeId, recipe] of Object.entries(RECIPES)) if (recipe.location === 'workshop' && Object.entries(recipe.inputs).every(([id, n]) => (inventory[id] || 0) >= n) && craftOutputPlan(own, recipeOutputFor(own, recipe), recipe.inputs).canFit) addSystem('work', 'workshop', `craft:${recipeId}`, 0.65);
  }
  if (own.location === 'bakery' && inventory.fish && inventory.berry && craftOutputPlan(own, recipeOutputFor(own, RECIPES.meal), RECIPES.meal.inputs).canFit) addSystem('work', 'bakery', 'craft:meal', 0.7 * (1 + (Number(own.skills?.crafting) || 0) / 200));
  if (own.location === 'park') {
    const readyPlots = (world.farmland || []).filter((plot) => plot.location === 'park' && plot.ready && plot.cropId && CROPS[plot.cropId]);
    for (const plot of readyPlots) if (canAddItems(inventory, { [plot.cropId]: cropYieldFor(own, plot.cropId) }, own.inventoryCapacity)) addSystem('work', 'park', `harvest:${plot.id}`, 2.2 * (1 + (Number(own.skills?.farming) || 0) / 200));
    // Offer small and larger harvest bundles as separate choices. Every bundle is
    // filtered against the combined yield so a resident never travels for an
    // impossible full-bag action.
    const bundles = [...new Set([2, 3, readyPlots.length])].filter((size) => size > 1 && size <= readyPlots.length);
    for (const size of bundles) {
      for (let start = 0; start + size <= readyPlots.length; start += 1) {
        const plots = readyPlots.slice(start, start + size);
        const additions = {};
        for (const plot of plots) additions[plot.cropId] = (additions[plot.cropId] || 0) + cropYieldFor(own, plot.cropId);
        if (canAddItems(inventory, additions, own.inventoryCapacity)) addSystem('work', 'park', `harvest:${plots.map((plot) => plot.id).join(',')}`, 1.7 / Math.sqrt(size));
      }
    }
    const waterablePlots = (world.farmland || []).filter((plot) => plot.location === 'park' && plot.cropId && !plot.ready && plot.wateredDay !== day);
    if (hasSnapshotUsableTool(own, 'watering_can')) {
      for (const plot of waterablePlots) addSystem('work', 'park', `water:${plot.id}`, 1.15);
      const bundles = [...new Set([2, 3, waterablePlots.length])].filter((size) => size > 1 && size <= waterablePlots.length);
      for (const size of bundles) {
        for (let start = 0; start + size <= waterablePlots.length; start += 1) {
          const plots = waterablePlots.slice(start, start + size);
          addSystem('work', 'park', `water:${plots.map((plot) => plot.id).join(',')}`, 0.95 / Math.sqrt(size));
        }
      }
    }
    for (const plot of (world.farmland || []).filter((entry) => entry.location === 'park' && !entry.ready && (!entry.cropId || entry.wateredDay === day))) {
      if (plot.soil === 'untilled' && hasSnapshotUsableTool(own, 'hoe')) addSystem('work', 'park', `till:${plot.id}`, 0.35);
      else if (plot.soil === 'tilled' && !plot.cropId) for (const [cropId, crop] of Object.entries(CROPS)) if (inventory[crop.seed] && crop.seasons.includes(seasonForDay(day))) addSystem('work', 'park', `plant:${plot.id}:${cropId}`, 1.05);
    }
    // Bundled tilling lets residents prepare a small patch in one atomic
    // choice, while keeping single-plot work available for partial upkeep.
    if (hasSnapshotUsableTool(own, 'hoe')) {
      const tillablePlots = (world.farmland || []).filter((plot) => plot.location === 'park' && plot.soil === 'untilled' && !plot.cropId && !plot.ready);
      const bundles = [...new Set([2, 3, tillablePlots.length])].filter((size) => size > 1 && size <= tillablePlots.length);
      for (const size of bundles) for (let start = 0; start + size <= tillablePlots.length; start += 1) {
        const plots = tillablePlots.slice(start, start + size);
        addSystem('work', 'park', `till:${plots.map((plot) => plot.id).join(',')}`, 0.75 / Math.sqrt(size));
      }
    }
    // Bundled planting is a single atomic choice: all plots use one crop and
    // seeds are only spent if every selected plot can be planted.
    const plantablePlots = (world.farmland || []).filter((plot) => plot.location === 'park' && plot.soil === 'tilled' && !plot.cropId && !plot.ready);
    for (const [cropId, crop] of Object.entries(CROPS)) {
      const available = plantablePlots.filter(() => crop.seasons.includes(seasonForDay(day)));
      const count = Math.min(available.length, inventory[crop.seed] || 0);
      const sizes = [...new Set([2, 3, count])].filter((size) => size > 1 && size <= count);
      for (const size of sizes) for (let start = 0; start + size <= available.length; start += 1) {
        const plots = available.slice(start, start + size);
        addSystem('work', 'park', `plant:${plots.map((plot) => plot.id).join(',')}:${cropId}`, 0.9 / Math.sqrt(size));
      }
    }
  }
  const lowEnergy = energy < 35;
  const hungerNeed = hunger > 45;
  // Exploration is a light, daily renewable discovery layer. The reward is
  // deterministic for the resident/day/spot, but the choice remains weighted
  // alongside gathering, farming, trade and social actions.
  const explorationSpots = EXPLORATION_DEFINITIONS.filter((spot) => spot.location === own.location);
  for (const spot of explorationSpots) {
    const reward = explorationReward(def.id, spot.id, day);
    const rewardItems = reward?.items || {};
    if (!exploredToday(def.id, spot.id, day) && (!Object.keys(rewardItems).length || canAddItems(inventory, rewardItems, own.inventoryCapacity))) {
      addSystem('rest', spot.location, `explore:${spot.id}`, (profile.favoriteLocations.includes(spot.location) ? 1.15 : 0.65) * (own.mood < 45 ? 1.25 : 1));
    }
  }

  const explorationDestinations = EXPLORATION_DEFINITIONS.filter((spot) => spot.location !== own.location && !exploredToday(def.id, spot.id, day));
  for (const spot of explorationDestinations) {
    const reward = explorationReward(def.id, spot.id, day);
    const rewardItems = reward?.items || {};
    if (Object.keys(rewardItems).length && !canAddItems(inventory, rewardItems, own.inventoryCapacity)) continue;
    const locationPreference = profile.favoriteLocations.includes(spot.location) ? 1.7 : 0.55;
    add('move', spot.location, '前往探索', 0.3 * locationPreference * (own.mood < 45 ? 1.35 : 1));
  }

  const carriedFood = Object.entries(inventory).reduce((total, [itemId, amount]) => total + (ITEMS[itemId]?.category === 'food' ? amount : 0), 0);
  if (own.location === 'market') {
    for (const [itemId, count] of Object.entries(inventory)) {
      if (count < 1 || ITEMS[itemId]?.category === 'tool') continue;
      const amounts = [...new Set([1, Math.ceil(count / 2), count])];
      for (const amount of amounts) {
        if (ITEMS[itemId]?.category === 'food' && carriedFood - amount < 1) continue;
        const keepRatio = amount < count ? 1.2 : 0.9;
        const price = residentSellPrice(own, itemId, world.market);
        const proceedsValue = Math.log1p(price * amount) / 4;
        addSystem('work', 'market', `sell:${itemId}:${amount}`, Math.min(2, 0.45 + proceedsValue) * keepRatio);
      }
    }
    const season = seasonForDay(day);
    const hasCarriedFood = carriedFood > 0;
    const desiredItems = [
      ...(!hasSnapshotUsableTool(own, 'hoe') ? ['hoe'] : []),
      ...(!hasSnapshotUsableTool(own, 'watering_can') && (hasSnapshotUsableTool(own, 'hoe') || inventory.turnip_seed || inventory.bean_seed || (world.market?.inventory?.turnip_seed || 0) > 0 || (world.market?.inventory?.bean_seed || 0) > 0) ? ['watering_can'] : []),
      ...(!hasSnapshotUsableTool(own, 'wooden_rod') ? ['wooden_rod'] : []),
      ...(season === 'spring' || season === 'autumn' ? ['turnip_seed'] : []),
      ...(season === 'spring' || season === 'summer' ? ['bean_seed'] : []),
      ...(hungerNeed && !hasCarriedFood ? ['meal', 'berry'] : []),
    ];;
    for (const itemId of new Set(desiredItems)) {
      const price = residentBuyPrice(own, itemId, world.market);
      const stock = world.market?.inventory?.[itemId] || 0;
      const affordable = price > 0 ? Math.floor(own.coins / price) : 0;
      const maxAmount = Math.min(stock, affordable);
      const brokenToolRepair = !!TOOL_DURABILITY[itemId] && inventory[itemId] > 0 && !hasSnapshotUsableTool(own, itemId);
      const duplicateUsableTool = !!TOOL_DURABILITY[itemId] && inventory[itemId] > 0 && hasSnapshotUsableTool(own, itemId);
      const amounts = maxAmount > 0
        ? (TOOL_DURABILITY[itemId]
          ? [1].filter((amount) => amount <= maxAmount
            && !duplicateUsableTool
            && (brokenToolRepair || canAddItems(inventory, { [itemId]: amount }, own.inventoryCapacity)))
          : [...new Set([1, Math.ceil(maxAmount / 2), maxAmount])].filter((amount) => amount <= maxAmount && canAddItems(inventory, { [itemId]: amount }, own.inventoryCapacity)))
        : [];
      for (const amount of amounts) {
        const foodNeed = ITEMS[itemId]?.category === 'food' ? Math.min(2.5, 0.7 + hunger / 45) : 1;
        const quantityValue = Math.log1p(price * amount) / 5;
        const bulkFactor = amount === maxAmount ? 0.9 : 1.15;
        addSystem('work', 'market', `buy:${itemId}:${amount}`, Math.min(2, 0.35 + quantityValue) * bulkFactor * foodNeed);
      }
    }
  }
  // System destinations are opportunities, not schedules: residents may travel toward
  // available resources, useful farm work, crafting, or trade when their state supports it.
  const parkResourceOpportunity = availableNodesAt('park').length;
  if (own.location !== 'park' && parkResourceOpportunity) add('move', 'park', '前往公园采集', (0.25 + Math.min(parkResourceOpportunity, 4) * 0.2) * (profile.interests.includes('park') ? 1.8 : 1));
  const riverResourceOpportunity = availableNodesAt('river').length;
  if (own.location !== 'river' && riverResourceOpportunity) add('move', 'river', '前往河边采集', (profile.interests.includes('river') ? 0.85 : 0.35) * Math.min(1.5, 0.7 + riverResourceOpportunity * 0.2));
  const workshopResourceOpportunity = availableNodesAt('workshop').length;
  if (own.location !== 'workshop' && workshopResourceOpportunity) add('move', 'workshop', '前往工坊搜集材料', (0.2 + Math.min(workshopResourceOpportunity, 3) * 0.18) * (profile.interests.includes('workshop') ? 1.8 : 0.8));
  const farmOpportunity = (world.farmland || []).some((plot) => {
    if (plot.location !== 'park') return false;
    if (plot.ready && plot.cropId) return canAddItems(inventory, { [plot.cropId]: cropYieldFor(own, plot.cropId) }, own.inventoryCapacity);
    if (plot.cropId && !plot.ready) return hasSnapshotUsableTool(own, 'watering_can') && plot.wateredDay !== day;
    if (plot.soil === 'tilled' && !plot.cropId) return Object.entries(CROPS).some(([cropId, crop]) => inventory[crop.seed] > 0 && crop.seasons.includes(seasonForDay(day)));
    return plot.soil === 'untilled' && hasSnapshotUsableTool(own, 'hoe')
      && Object.values(CROPS).some((crop) => inventory[crop.seed] > 0 && crop.seasons.includes(seasonForDay(day)));
  });
  if (own.location !== 'park' && farmOpportunity) add('move', 'park', '前往农田照料作物', (profile.interests.includes('park') ? 1.1 : 0.5) * (energy > 20 ? 1 : 0.35));
  const craftDestinations = [...new Set(Object.values(RECIPES)
    .filter((recipe) => recipe.location !== own.location
      && Object.entries(recipe.inputs).every(([id, amount]) => (inventory[id] || 0) >= amount)
      && craftOutputPlan(own, recipeOutputFor(own, recipe), recipe.inputs).canFit)
    .map((recipe) => recipe.location))];
  for (const location of craftDestinations) {
    const recipesAtLocation = Object.values(RECIPES).filter((recipe) => recipe.location === location
      && Object.entries(recipe.inputs).every(([id, amount]) => (inventory[id] || 0) >= amount)
      && craftOutputPlan(own, recipeOutputFor(own, recipe), recipe.inputs).canFit).length;
    add('move', location, `前往${LOCATIONS.find((place) => place.id === location)?.name || location}制作物品`, (profile.interests.includes(location) ? 0.9 : 0.3) * Math.min(1.5, 1 + (recipesAtLocation - 1) * 0.15));
  }
  const canReachMarket = own.location === 'market' || LOCATION_IDS.has('market');
  if (own.location !== 'market' && canReachMarket && (
    Object.entries(inventory).some(([id, amount]) => amount > 0 && ITEMS[id]?.category !== 'tool')
    || own.coins >= 6
  )) {
    add('move', 'market', '前往市场交易', own.coins < 6 ? 0.8 : 0.45);
  }
  if (own.location !== 'market' && own.coins >= 18) {
    const canBuyNeededTool = ['hoe', 'watering_can', 'wooden_rod'].some((id) => !inventory[id] && (world.market?.inventory?.[id] || 0) > 0);
    if (canBuyNeededTool) add('move', 'market', '前往市场采购工具', 0.5);
  }
  const nearbyResidents = residents.filter((resident) => resident.id !== def.id && snapshot[resident.id]?.location === own.location);
  for (const resident of nearbyResidents) {
    if ((context.tick ?? state.tick) - (own.lastTalkTick ?? -10) >= 2) {
      for (const itemId of ['berry', 'fish', 'meal', 'turnip', 'beans']) {
          const protectsLastMeal = hunger >= 70 && ITEMS[itemId]?.category === 'food' && (inventory[itemId] || 0) <= 1;
          if (!protectsLastMeal && (inventory[itemId] || 0) > 0 && own.giftsToday?.[resident.id] !== day && canAddItems(snapshot[resident.id]?.inventory || {}, { [itemId]: 1 }, snapshot[resident.id]?.inventoryCapacity)) {
            const appreciation = giftRelationshipDelta(resident.id, itemId);
            addSystem('talk', own.location, `gift:${resident.id}:${itemId}`, (0.35 + relationScore(own, resident.id) / 100) * (appreciation < 0 ? 0.55 : appreciation > 3 ? 1.15 : 0.9));
          }
      }
    }
  }
  if (hunger > 50 && (inventory.meal || inventory.fish || inventory.berry)) addSystem('rest', own.location, 'eat:best', hunger / 16);
  if (hunger > 50 && ['market'].some((location) => location !== own.location && ['meal', 'berry'].some((itemId) => {
      const price = residentBuyPrice(own, itemId, world.market);
      return (world.market?.inventory?.[itemId] || 0) > 0 && own.coins >= price
      && canAddItems(inventory, { [itemId]: 1 }, own.inventoryCapacity);
  }))) add('move', 'market', '购买食物', Math.min(1.2, hunger / 70));
  if (socialNeed > 45 && (own.lastTalkTick === undefined || (context.tick ?? state.tick) - own.lastTalkTick >= 2)) {
    const companionLocations = [...new Set(residents
      .filter((resident) => resident.id !== def.id && snapshot[resident.id]?.location)
      .map((resident) => snapshot[resident.id].location))];
    for (const location of companionLocations) {
      const companionsAtLocation = residents.filter((resident) => resident.id !== def.id && snapshot[resident.id]?.location === location);
      for (const companion of companionsAtLocation) {
        // Relationship preference belongs to the named conversation partner;
        // another resident's bond must not boost this candidate indirectly.
        const relationshipFactor = 0.2 + (relationScore(own, companion.id) / 100) * 3;
        const varietyFactor = recentConversationFactor(own, companion.id, day);
        add('talk', location, `找人聊天:${companion.id}`, (socialNeed / 13) * profile.social * relationshipFactor * varietyFactor * 1.98);
      }
    }
  }
  for (const place of LOCATIONS) {
    const workplace = place.id === def.workplace;
    if (place.id !== own.location) {
      if (workplace) continue;
      const favorite = profile.favoriteLocations.includes(place.id);
      const outdoor = ['park', 'river', 'square'].includes(place.id);
      add('move', place.id, `${place.name}${outdoor && weather !== '晴' ? '躲雨避雪' : '走走看看'}`, (weekend ? 1.25 : 0.55) * (favorite ? 2 : 0.45));
      continue;
    }
    const activityWeight = workplace && workingNow ? 1.8 : 0.6;
    for (const activity of ACTIVITIES[place.id] || []) add(workplace && workingNow ? 'work' : 'rest', place.id, activity, activityWeight);
  }
  if (workingNow && def.workplace && own.location !== def.workplace) add('move', def.workplace, '前往工作地点', 2.2);
  let available = candidates.filter((candidate) => !previous || candidate.target_location !== previous.location || candidate.activity !== previous.activity);
  if (!available.length) available = candidates;
  const selected = weightedPick(available, `${context.seed ?? state.tick}:${day}:${def.id}:${own.location}:${own.mood ?? 60}:${weather}`);
  if (selected.action === 'move' && selected.target_location === own.location) {
    const alternative = available.find((candidate) => candidate.target_location !== own.location);
    if (alternative) return fallbackDecision(def, { ...own, recentActivities: [...recentActivities, { location: own.location, activity: selected.activity }] }, { ...context, seed: `${context.seed ?? state.tick}:move-away` });
  }
  const encodedTargetId = selected.activity.startsWith('找人聊天:') ? selected.activity.slice('找人聊天:'.length) : null;
  const companions = residents.filter((r) => r.id !== def.id && snapshot[r.id]?.location === selected.target_location);
  const other = encodedTargetId
    ? companions.find((resident) => resident.id === encodedTargetId) || null
    : selectConversationTarget(residents, snapshot, own, def.id, selected.target_location, day, context.seed ?? state.tick);
  const greetings = ['最近镇上挺热闹的', '这天气让人想起小时候', '你今天过得怎么样', '刚才遇到一件有趣的小事', '改天一起去走走吧', '我发现了一处新风景', '忙完之后想歇一会儿', '今天学到了一点新东西', '路上碰到熟人了', '我正想找人聊聊', '你觉得这里最近有变化吗', '有空的话一起喝杯茶', '我今天心情还不错', '刚才看到一只小猫', '最近有没有读到好书', '我想试试新的做法', '这条路今天很安静', '你看起来有点忙', '我记得你上次说过这件事', '下周镇上应该更热闹', '今天的阳光刚刚好', '我刚从街那头过来', '附近好像多了些新面孔', '做完手头的事就轻松了', '刚才有人提起你了', '我喜欢这样的慢节奏', '有空来我工作的地方看看', '今天遇到不少熟人', '这阵子大家都挺努力', '我正想听听你的意见', '晚些时候天气会变吗', '每一天都有点新发现'];
  const topics = ['广场的公告好像更新了', '河边风有点大', '咖啡馆今天闻起来很香', '市场上来了新鲜食材', '图书馆有本书挺有意思', '公园里的花开得不错', '街坊们都在忙自己的事', '今天的安排比想象中顺利', '天气转凉记得多穿一点', '下次可以一起去看看', '最近大家精神都不错', '这会儿正适合慢慢聊', '早上路过时看见了新摊位', '附近的孩子玩得很开心', '镇上的小路该修整一下了', '我发现了一个安静的角落', '新做的点心大家都喜欢', '今天工作时碰到个难题', '最近几天雨水不算多', '晚上可以早点回家休息', '这附近的树长高了不少', '有人把长椅擦得很干净', '今天学到的东西挺实用', '我想起小时候的一件事', '大家互相帮忙真不错', '最近的事情终于有了进展', '河面上今天有几只水鸟', '我准备换个方法试试', '街角的灯已经修好了', '下次集市一定会更热闹', '这本书让我想到很多事', '今天做的活比预想中顺手'];
  const say = selected.action === 'talk' && other ? dialogueFor(def, other, own, selected, { ...context, day, weather }) : '';
  const thought = selected.activity === '吃点东西' ? '肚子有点饿，先找点吃的。' : (selected.activity === '找人聊天' || encodedTargetId) ? '想和熟人聊聊近况。' : `${activityLabel(selected.activity, selected.action)}，${weather}天也有自己的节奏。`;
  return { action: selected.action, target_location: selected.target_location, say, thought, target_resident: other?.id || null, activity: encodedTargetId ? '找人聊天' : selected.activity, durationMinutes: selected.durationMinutes, energyCost: selected.energyCost, category: activityCategory(selected.action, encodedTargetId ? '找人聊天' : selected.activity), goal: goal.text, goalActivity: goal.activity, candidates: available.map((candidate) => ({ id: actionCandidateId(candidate), action: candidate.action, target_location: candidate.target_location, activity: candidate.activity, durationMinutes: candidate.durationMinutes, energyCost: candidate.energyCost, category: activityCategory(candidate.action, candidate.activity), weight: candidate.weight })) };
}

function decisionCandidates(def, own, context = {}) {
  const decision = fallbackDecision(def, own, context);
  return Array.isArray(decision.candidates) ? decision.candidates : [];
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
  const decisionContext = {
    gameMinutes: state.gameMinutes,
    day: state.day,
    weather: state.weather,
    snapshot: structuredClone(state.residents),
    residents: RESIDENTS,
    seed: state.tick,
    recentDialogue: state.recentDialogue,
    world: state,
  };
  const candidates = decisionCandidates(def, own, decisionContext);
  const model = MODELS[(RESIDENTS.findIndex((r) => r.id === def.id) + (state?.tick || 0)) % MODELS.length] || MODEL;
  const body = {
    model, store: false, max_output_tokens: 300,
    instructions: '你是 AI 小镇居民的行动决策器。仅从 candidates 中选择一个 candidate_id，输出一个 JSON 对象，不要 Markdown。不要自造地点、物品、库存、价格、关系或事件。可补充简短中文台词 say、40字内内心想法 thought、target_resident（必须是同地点候选对象）；服务端会再次校验并结算行动。为兼容旧客户端，candidate_id 缺失时才读取 action/target_location/activity，但仍不得超出候选集。',
    input: JSON.stringify({
      resident: { ...def, current: own, clock: gameClock(), day: state.day, season: state.season, weather: state.weather },
      needs: { energy: own.energy, hunger: own.hunger, social: own.social, mood: own.mood },
      inventory: own.inventory,
      coins: own.coins,
      nearby,
      recent_memory: own.memory.slice(-10),
      long_term_summary: own.summary,
      world: {
        season: state.season,
        weather: state.weather,
        resources: state.resources,
        farmland: state.farmland,
        market: state.market,
        events: state.events.slice(0, 10),
      },
      candidates,
    }),
    text: { format: { type: 'json_object' } },
  };
  try {
    const response = await fetchImpl(`${BASE_URL}/v1/responses`, { method: 'POST', headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(25_000) });
    if (!response.ok) throw new Error(`模型 HTTP ${response.status}`);
    const data = await response.json();
    const raw = data.output_text || data.output?.flatMap((x) => x.content || []).find((x) => x.type === 'output_text')?.text;
    const parsed = JSON.parse(raw || '{}');
    const validActions = new Set(['move', 'talk', 'work', 'rest', 'sleep', 'wake']);
    const candidateById = new Map(candidates.map((candidate) => [candidate.id, candidate]));
    const strictCandidate = typeof parsed.candidate_id === 'string' && parsed.candidate_id.length > 0;
    let selectedCandidate = strictCandidate ? candidateById.get(parsed.candidate_id) : null;
    if (strictCandidate && !selectedCandidate) throw new Error('模型选择了不在候选集中的行动');
    if (!strictCandidate) {
      if (!validActions.has(parsed.action) || !LOCATION_IDS.has(parsed.target_location)) throw new Error('模型输出含无效行动或地点');
      selectedCandidate = candidates.find((candidate) => candidate.action === parsed.action && candidate.target_location === parsed.target_location && (!parsed.activity || candidate.activity === parsed.activity));
      if (parsed.action === 'work' && parsed.target_location !== own.location) throw new Error('工作地点与居民当前位置不一致');
      if (!selectedCandidate) selectedCandidate = { id: `legacy|${parsed.action}|${parsed.target_location}`, action: parsed.action, target_location: parsed.target_location, activity: parsed.activity || parsed.action };
    }
    if (!selectedCandidate) throw new Error('模型行动不在候选集');
    if (strictCandidate && parsed.action && parsed.action !== selectedCandidate.action) throw new Error('模型行动字段与所选候选不一致');
    if (strictCandidate && parsed.target_location && parsed.target_location !== selectedCandidate.target_location) throw new Error('模型地点字段与所选候选不一致');
    if (strictCandidate && parsed.activity && parsed.activity !== selectedCandidate.activity) throw new Error('模型活动字段与所选候选不一致');
    const settled = strictCandidate ? selectedCandidate : parsed;
    if (!workDecisionFits(def, own, settled)) throw new Error('职业行动地点或活动与居民状态不一致');
    if (settled.action === 'talk' && String(settled.activity || '').startsWith('找人聊天:')) {
      parsed.target_resident = settled.activity.slice('找人聊天:'.length);
      if (strictCandidate) parsed.activity = '找人聊天';
    } else if (strictCandidate) {
      parsed.activity = selectedCandidate.activity;
    }
    if (strictCandidate) {
      parsed.action = selectedCandidate.action;
      parsed.target_location = selectedCandidate.target_location;
      parsed.candidate_id = selectedCandidate.id;
    }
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
    if (state.day !== previousDay) {
      const oldWeather = state.weather;
      state.weather = weatherForDay(state.day);
      advanceWorldDay(state.day);
      if (oldWeather !== state.weather) addEvent('weather', `天气转为${state.weather}，居民开始调整今天的安排。`, [], null, { weather: state.weather });
      const townEvent = eventForDay(state.day);
      if (townEvent) {
        addEvent('town', townEvent.text, [], townEvent.location, { impact: townEvent.impact, eventId: townEvent.id, activities: townEvent.activities });
        for (const resident of Object.values(state.residents)) {
          resident.mood = clamp((resident.mood ?? 60) + 5);
          resident.activeEvent = { id: townEvent.id, day: state.day, location: townEvent.location };
        }
      }
      for (const def of RESIDENTS) {
        const own = state.residents[def.id];
        const goal = chooseGoal(def, state.day, state.weather);
        own.goal = goal.text; own.goalActivity = goal.activity; own.goalProgress = 0; own.goalCompletedDay = null;
        own.activeEvent = townEvent ? { id: townEvent.id, day: state.day, location: townEvent.location } : null;
      }
    }
    const decisionSnapshot = structuredClone(state.residents);
    // Decision-only context intentionally includes the same world snapshot used for
    // local candidates, so one resident's earlier settlement cannot change another's
    // choice or make a full backpack look actionable to a model.
    const decisionContext = { gameMinutes: state.gameMinutes, day: state.day, weather: state.weather, snapshot: decisionSnapshot, residents: RESIDENTS, seed: state.tick, recentDialogue: state.recentDialogue, world: { ...state, residents: decisionSnapshot } };
    if (!awake()) {
      for (const def of RESIDENTS) {
        const own = state.residents[def.id];
        const before = own.location;
        if (before !== def.home) {
          own.location = def.home;
          addEvent('move', `${def.name}回到${LOCATIONS.find((l) => l.id === def.home)?.name}休息。`, [def.id], def.home);
        }
        const wasSleeping = own.action === 'sleep';
        own.action = 'sleep';
        own.activity = wasSleeping ? sleepActivity(def, state.day, state.tick) : '睡觉';
        own.energy = needClamp((own.energy ?? 75) + 12, needCeiling(def.id));
        own.hunger = needClamp((own.hunger ?? 25) + 1, needCeiling(def.id));
        own.status = updateStatus(own, 'sleep');
        own.thought = routineNarrative(def, own, 'sleep', own.activity, state.tick);
      }
    } else {
      for (const def of RESIDENTS) {
        const own = state.residents[def.id];
        if (own.action === 'sleep') {
          own.action = 'wake'; own.thought = routineNarrative(def, own, 'wake', '醒来', state.tick);
          addMemory(def.id, { type: 'thought', text: own.thought, source: 'routine' });
        }
      }
    }
    // 所有居民并发决策；预算耗尽后改由内置规则继续生活。
      const requests = RESIDENTS.filter((def) => awake() || state.residents[def.id].action !== 'sleep').slice(0, 12);
      const results = [];
      const settledTalkPairs = new Set();
    // 本地规则统一读取 tick 开始快照，避免先后顺序影响选择。
    const batch = [];
    let reservedTokens = state.daily.tokens;
    for (const def of requests) {
      const own = decisionSnapshot[def.id];
      if (reservedTokens + MAX_DECISION_USAGE > DAILY_TOKEN_BUDGET) {
        batch.push({ def, own: state.residents[def.id], decision: fallbackDecision(def, own, decisionContext), usage: 0, budget: true });
        continue;
      }
      const result = useModelDecisions && (process.env.TOWN_API_KEY || process.env.ZIRO_API_KEY) ? { ...(await requestDecision(def, own, fetchImpl)), modelUsed: true } : { decision: fallbackDecision(def, own, decisionContext), usage: 0, modelError: null, modelUsed: false };
      reservedTokens += Math.max(0, Number(result.usage) || 0);
      batch.push({ def, own: state.residents[def.id], ...result });
    }
    results.push(...batch);
    const budgetNoted = state.daily.pausedByBudget;
    for (const result of results) {
      if (result.skipped) continue;
      const { def, own } = result; let d = result.decision;
      // Model answers bypass the local chooser; apply the same exact-repeat guard
      // to every decision source so a deterministic model cannot pin a resident.
      const previousActivity = own.recentActivities?.at(-1);
      const proposedLocation = LOCATION_IDS.has(d.target_location) ? d.target_location : own.location;
      const proposedActivity = d.activity || d.action;
      if (previousActivity && previousActivity.location === proposedLocation && previousActivity.activity === proposedActivity) {
        d = fallbackDecision(def, decisionSnapshot[def.id], { ...decisionContext, seed: `${state.tick}:repeat-guard` });
      }
      state.daily.calls += result.modelUsed && !result.budget ? 1 : 0;
      state.daily.tokens += result.usage || 0;
      if (result.budget && !budgetNoted) { state.daily.pausedByBudget = true; addEvent('budget', `今日模型预算已达 ${DAILY_TOKEN_BUDGET.toLocaleString()} tokens；居民切换为本地规则继续生活。`); }
      if (result.modelError && !result.modelError.includes('未设置')) lastError = result.modelError;
      const target = LOCATION_IDS.has(d.target_location) ? d.target_location : own.location;
      const before = own.location;
      const isSystemActivity = /^(gather|explore|craft|harvest|water|till|plant|sell|buy|gift|eat):/.test(d.activity || '');
      // Social decisions are also tied to the live snapshot: another resident may
      // have moved while this decision waited, so don't teleport the speaker or
      // award relationship progress for a conversation that cannot happen.
      const talkTarget = d.action === 'talk' && d.target_resident ? state.residents[d.target_resident] : null;
      const talkTargetMismatch = d.action === 'talk' && d.target_resident
        && (!talkTarget || talkTarget.location !== target || talkTarget.location !== own.location);
      // A system action is anchored to the live location where it settles. The
      // decision snapshot may be stale (for example, a gift recipient moved while
      // model work was pending); never move the actor to that old candidate location.
      const systemLocationMismatch = isSystemActivity && target !== own.location;
      if (talkTargetMismatch) {
        d.action = 'rest';
        d.activity = '休息';
        d.say = '';
        d.thought = '';
        d.target_resident = null;
      }
      const staleAction = systemLocationMismatch || talkTargetMismatch;
      if (d.action === 'talk' && !staleAction) {
        // Explicit talk is a paired interaction: settle only the first decision for
        // a resident pair this tick so reciprocal model decisions cannot double-award.
        const pairKey = [def.id, d.target_resident].sort().join(':');
        if (settledTalkPairs.has(pairKey)) {
          d.action = 'rest'; d.activity = '休息'; d.say = ''; d.thought = ''; d.target_resident = null;
        } else settledTalkPairs.add(pairKey);
      }
      if (!staleAction && (d.action === 'move' || d.action === 'talk')) own.location = target;
      else if (d.action === 'sleep') own.location = def.home;
      else if (d.action === 'wake') own.location = def.home;
      const systemResult = systemLocationMismatch ? null : executeSystemActivity(def.id, d.activity || '');
      const eventResult = systemLocationMismatch ? null : participateInEvent(def.id, d.activity || '');
      // A selected candidate is only an opportunity. If its preconditions changed
      // before settlement, publish the outcome as a safe no-op instead of retaining
      // an activity label that claims the resident gathered/crafted/traded.
      const systemActionFailed = isSystemActivity && !systemResult;
      if (systemActionFailed) {
        d.action = 'rest';
        d.activity = '休息';
        d.say = '';
        d.thought = '';
      }
      const chosenDescriptor = activityDescriptor(own, d.action, d.activity || d.action, d.action === 'work' && own.location === def.workplace ? JOB_PRIMARY_SKILL[def.job] : null);
      if (systemResult) {
        const skill = skillForActivity(d.action, d.activity);
        if (skill) awardSkill(own, skill, skillExperienceFor(d.activity));
      }
      if (d.action === 'work' && !systemResult && own.location === def.workplace) {
        settleWorkWage(def.id, def.workplace);
        // Workplace practice follows the resident's server-defined occupation,
        // regardless of which valid sub-activity was selected for this shift.
        awardSkill(own, JOB_PRIMARY_SKILL[def.job], 1);
      }
      if (systemResult) {
        own.energy = needClamp((own.energy ?? 75) - systemResult.energyCost, needCeiling(def.id));
        if (systemResult.item) addMemory(def.id, { type: 'game', text: systemResult.message, source: systemResult.item });
      }
      if (eventResult) addMemory(def.id, { type: 'event', text: `参加了${eventResult.eventId}，获得活动回馈。`, source: eventResult.eventId });
      own.lastAction = {
        day: state.day,
        tick: state.tick,
        action: d.action,
        activity: d.activity || d.action,
        location: own.location,
        durationMinutes: systemResult?.durationMinutes ?? chosenDescriptor.durationMinutes,
        energyCost: systemResult?.energyCost ?? chosenDescriptor.energyCost,
        category: activityCategory(d.action, d.activity || d.action),
      };
      own.action = d.action; own.activity = d.activity || d.action;
      const readableThought = cleanNarrativeForContext(d.thought, 160, state.weather, state.gameMinutes);
      const settledNarrative = narrativeFitsSettledLocation(readableThought, own.location)
        && narrativeFitsSettledAction(readableThought, d.action, d.activity || d.action)
        ? readableThought : '';
      own.thought = settledNarrative && narrativeIsFresh(settledNarrative, own)
        ? settledNarrative
        : freshActivityNarrative(def, own, d.action, d.activity || d.action, state.weather, state.day, state.tick);
      // Goals are server-owned daily state, not model-authored action fields. Keeping
      // them stable prevents a model response from replacing a goal with its own
      // activity and immediately claiming progress for that invented goal.
      const goalActivity = own.goalActivity;
      const goalText = own.goal;
      const goalLocation = own.location;
      const goalCategory = activityCategory(d.action, d.activity || d.action);
      const systemGoalSettled = !['gather', 'farming', 'craft', 'trade', 'explore', 'needs'].includes(goalCategory) || !!systemResult;
      if (systemGoalSettled) advanceDailyGoal(own, def, goalActivity, d, goalLocation, systemResult?.durationMinutes ?? chosenDescriptor.durationMinutes);
      own.goal = goalText; own.goalActivity = goalActivity;
      own.energy = needClamp((own.energy ?? 75) + (systemResult ? 0 : (d.action === 'sleep' ? 5 : d.action === 'rest' ? 5 : d.action === 'work' ? -workEnergyCostFor(def.id, own) : -3)) + ((55 - (own.energy ?? 75)) * 0.025), needCeiling(def.id));
      const ateSystemFood = !!systemResult && activityCategory(d.action, d.activity) === 'needs';
      own.hunger = needClamp((own.hunger ?? 25) + (ateSystemFood ? 0 : (d.action === 'work' ? workHungerCostFor(def.id, own) : 1.5)) + (((own.hunger ?? 25) < 45 ? 45 : 0) - (own.hunger ?? 25)) * 0.025, needCeiling(def.id));
      own.social = needClamp((own.social ?? 35) + (d.action === 'talk' ? -conversationSocialNeedCost(own) : ['sleep', 'rest'].includes(d.action) ? 1 : 2) + (((own.social ?? 35) < 42 ? 42 : 0) - (own.social ?? 35)) * 0.035, needCeiling(def.id));
      const moodDelta = (d.action === 'talk' ? conversationMoodGain(own) : d.action === 'work' ? workMoodDeltaFor(def.id, own) : d.action === 'rest' ? 1 : 0) + (d.action === 'rest' && state.weather === '晴' ? 1 : 0) - (state.weather === '雨' && d.action === 'move' ? 1 : 0);
      own.mood = clamp((own.mood ?? 60) + (55 - (own.mood ?? 60)) * 0.06 + moodDelta);
      own.status = updateStatus(own, d.action, d.activity || d.action);
      own.recentActivities ||= [];
      own.recentActivities.push({ day: state.day, tick: state.tick, location: own.location, activity: own.activity });
      own.recentActivities = own.recentActivities.slice(-8);
      recordActivityEvidence(own, def, d, { day: state.day, tick: state.tick, gameMinutes: state.gameMinutes, weather: state.weather });
      if (before !== own.location) {
        const importantRoute = own.location === def.workplace && own.lastMoveEventLocation == null;
        const sameDestinationCooling = own.lastMoveEventLocation === own.location
          && own.lastMoveEventTick != null
          && state.tick - own.lastMoveEventTick < 24;
        if (importantRoute || !sameDestinationCooling) {
          addEvent('move', `${def.name}从${LOCATIONS.find((l) => l.id === before)?.name}前往${LOCATIONS.find((l) => l.id === own.location)?.name}。`, [def.id], own.location);
          own.lastMoveEventLocation = own.location;
          own.lastMoveEventTick = state.tick;
        }
      }
      const settledSpeech = speechForSettledDecision(def, d, own);
      if (settledSpeech) {
        own.recentSpeech ||= [];
        if (!own.recentSpeech.slice(-8).includes(settledSpeech)) {
          own.recentSpeech.push(settledSpeech); own.recentSpeech = own.recentSpeech.slice(-8);
          own.speechHistory ||= [];
          own.speechHistory.push(settledSpeech); own.speechHistory = own.speechHistory.slice(-120);
          state.recentDialogue ||= [];
          state.recentDialogue.push({ day: state.day, tick: state.tick, location: own.location, speaker: def.id, target: d.target_resident || null, text: settledSpeech });
          state.recentDialogue = state.recentDialogue.slice(-60);
          addMemory(def.id, { type: 'speech', text: settledSpeech, source: def.id });
        }
      }
      if (d.action === 'talk' && d.target_resident && state.residents[d.target_resident] && decisionSnapshot[d.target_resident]?.location === own.location) {
        const other = state.residents[d.target_resident];
        const relation = other.relationships[def.id];
        const current = relationScore(other, def.id);
        other.relationshipScores ||= {};
        const listenerDelta = conversationRelationshipDelta(other);
        other.relationshipScores[def.id] = clamp(current + listenerDelta);
        other.relationships[def.id] = relationLabel(other.relationshipScores[def.id]);
        own.relationshipScores ||= {};
        const speakerDelta = conversationRelationshipDelta(own);
        own.relationshipScores[d.target_resident] = clamp(relationScore(own, d.target_resident) + speakerDelta);
        own.relationships[d.target_resident] = relationLabel(own.relationshipScores[d.target_resident]);
        // A settled two-way conversation is social practice for both residents.
        // Award only here, after the live-location check, never while generating candidates.
        awardSkill(own, 'social');
        awardSkill(other, 'social');
        own.relationshipProgress ||= {};
        own.relationshipProgress[d.target_resident] = clamp((own.relationshipProgress[d.target_resident] || 0) + 1);
        other.relationshipProgress ||= {};
        other.relationshipProgress[def.id] = clamp((other.relationshipProgress[def.id] || 0) + 1);
        own.lastTalkTick = state.tick;
        other.lastTalkTick = state.tick;
        const interaction = { day: state.day, tick: state.tick, resident: d.target_resident, type: 'conversation', delta: speakerDelta };
        own.relationshipHistory ||= [];
        own.relationshipHistory.push(interaction);
        own.relationshipHistory = own.relationshipHistory.slice(-40);
        other.relationshipHistory ||= [];
        other.relationshipHistory.push({ day: state.day, tick: state.tick, resident: def.id, type: 'conversation', delta: listenerDelta });
        other.relationshipHistory = other.relationshipHistory.slice(-40);
        addMemory(def.id, { type: 'relationship', text: `和${getResident(d.target_resident)?.name || '镇民'}聊过近况，关系更熟悉了。`, source: d.target_resident });
        addMemory(d.target_resident, { type: 'relationship', text: `和${def.name}聊过近况，关系更熟悉了。`, source: def.id });
        const speech = speechForSettledDecision(def, d, own) || `${getResident(d.target_resident)?.name || '镇民'}，聊聊近况吧。`;
        addMemory(def.id, { type: 'speech', text: speech, source: def.id });
        addMemory(d.target_resident, { type: 'conversation', text: `${def.name}说：「${speech}」`, source: def.id });
        addEvent('conversation', `${def.name}对${getResident(d.target_resident)?.name || '镇民'}说：「${speech}」`, [def.id, d.target_resident], own.location, { relationshipProgress: own.relationshipProgress[d.target_resident] });
      }
      addMemory(def.id, { type: 'thought', text: own.thought || `${def.name}继续生活。`, source: 'self' });
    }
    // 同地点自然相遇；对话由实际在场居民的台词构成，互相写入短期记忆。
    for (const place of LOCATIONS) {
      const present = RESIDENTS.filter((r) => state.residents[r.id].location === place.id && awake()).sort((a, b) => a.id.localeCompare(b.id));
      if (present.length < 2) continue;
      const speakers = present.filter((r) => results.find((x) => x.def.id === r.id)?.decision?.say);
      if (!speakers.length) continue;
      const speaker = speakers[0];
      const settledDecision = results.find((x) => x.def.id === speaker.id)?.decision;
      if (settledDecision?.action === 'talk') continue;
      const listener = present.find((r) => r.id !== speaker.id);
      if (!listener) continue;
      const line = state.residents[speaker.id].recentSpeech?.at(-1) || '';
      if (!line) continue;
      addMemory(listener.id, { type: 'conversation', text: `${speaker.name}说：「${line}」`, source: speaker.id });
      const speakerOwn = state.residents[speaker.id];
      speakerOwn.relationshipProgress ||= {};
      speakerOwn.relationshipProgress[listener.id] = clamp((speakerOwn.relationshipProgress[listener.id] || 0) + 1);
      const listenerOwn = state.residents[listener.id];
      listenerOwn.relationshipProgress ||= {};
      listenerOwn.relationshipProgress[speaker.id] = clamp((listenerOwn.relationshipProgress[speaker.id] || 0) + 1);
      if (line) addEvent('conversation', `${speaker.name}对${listener.name}说：「${line}」`, [speaker.id, listener.id], place.id, { relationshipProgress: speakerOwn.relationshipProgress[listener.id] });
      speakerOwn.lastTalkTick = state.tick;
      listenerOwn.lastTalkTick = state.tick;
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
function publicResidentSnapshot(def, own) {
  const previousAction = own.action;
  const previousActivity = own.activity;
  const previousLastAction = own.lastAction;
  const previousLastActionAction = own.lastAction?.action;
  const previousLastActionActivity = own.lastAction?.activity;
  reconcileResidentAction(def, own);
  const actionWasRepaired = previousAction !== own.action || previousActivity !== own.activity;
  const lastActionWasRepaired = previousLastAction !== own.lastAction
    || previousLastActionAction !== own.lastAction?.action
    || previousLastActionActivity !== own.lastAction?.activity;
  const narrativeNeedsRepair = actionWasRepaired || lastActionWasRepaired
    || !cleanNarrativeForContext(own.thought, 160, state.weather, state.gameMinutes)
    || !narrativeFitsSettledLocation(own.thought, own.location)
    || !narrativeFitsSettledAction(own.thought, own.action, own.activity);
  const publicThought = narrativeNeedsRepair
    ? freshActivityNarrative(def, own, own.action, own.activity, state.weather, state.day, state.tick)
    : own.thought;
  const activityCode = typeof own.activity === 'string' ? own.activity : '';
  const lastAction = own.lastAction && typeof own.lastAction === 'object'
    ? { ...own.lastAction, activityCode: own.lastAction.activity, activity: activityLabel(own.lastAction.activity, own.lastAction.action) }
    : own.lastAction;
  const relationLabel = (id) => own.relationships?.[id] || (own.relationshipScores?.[id] === undefined ? null : relationLabelForScore(own.relationshipScores[id]));
  const publicRelationships = Object.fromEntries(RESIDENTS.filter((resident) => resident.id !== def.id)
    .map((resident) => [resident.id, { score: relationScore(own, resident.id), label: relationLabel(resident.id) || '初识' }]));
  return {
    ...def,
    ...own,
    ...(narrativeNeedsRepair ? { thought: publicThought } : {}),
    relationships: publicRelationships,
    activityCode,
    activity: activityLabel(activityCode, own.action),
    lastAction,
    skills: normalizeSkills(own.skills, defaultSkills(def)),
    currentLocation: LOCATIONS.find((l) => l.id === own.location)?.name || '未知',
  };
}
function snapshot() {
  return { version: state.version, tick: state.tick, gameTime: dateLabel(), day: state.day, season: state.season || seasonForDay(state.day), weather: state.weather, resources: state.resources, farmland: state.farmland, exploration: { spots: EXPLORATION_DEFINITIONS.map(({ id, location, text }) => ({ id, location, text })), history: state.exploration }, market: state.market, paused: state.paused, speed: state.speed, budget: { used: state.daily.tokens, limit: DAILY_TOKEN_BUDGET, calls: state.daily.calls, pausedByBudget: state.daily.pausedByBudget }, residents: RESIDENTS.map((r) => publicResidentSnapshot(r, state.residents[r.id])), locations: LOCATIONS, events: state.events.slice(0, 100), reports: state.reports, error: lastError, tickMs: TICK_MS, models: MODELS };
}
function sendJson(res, status, value) { const text = JSON.stringify(value); res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(text), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(text); }
function safeStaticPath(urlPath) { let decoded; try { decoded = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; } const rel = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, ''); const file = path.resolve(ROOT, 'public', rel); return file.startsWith(path.resolve(ROOT, 'public') + path.sep) ? file : null; }
function createServer(options = {}) {
  DATA_DIR = options.dataDir ? path.resolve(options.dataDir) : (process.env.TOWN_DATA_DIR ? path.resolve(process.env.TOWN_DATA_DIR) : path.join(ROOT, 'data'));
  STATE_FILE = path.join(DATA_DIR, 'state.json'); LOG_DIR = path.join(DATA_DIR, 'logs');
  DAILY_TOKEN_BUDGET = options.budget === undefined ? (Number.isFinite(BUDGET_VALUE) ? Math.max(0, BUDGET_VALUE) : 30_000_000) : Math.max(0, Number(options.budget) || 0);
  const fetchImpl = options.fetch || global.fetch;
  useModelDecisions = options.useModelDecisions === true;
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
  fs.readFile(file, (err, body) => { if (err) return sendJson(res, err.code === 'ENOENT' ? 404 : 500, { error: 'Not found' }); const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.css') ? 'text/css; charset=utf-8' : file.endsWith('.js') ? 'text/javascript; charset=utf-8' : file.endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream'; res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' }); if (req.method === 'HEAD') return res.end(); res.end(body); });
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
module.exports = { RESIDENTS, LOCATIONS, ITEMS, CROPS, RECIPES, RESOURCE_DEFINITIONS, resourceCapacityForSeason, resourceCapacityForWeather, resourceAvailableAmount, resourceAvailable, cropYieldFor, fishingRodUsesFor, farmToolUsesFor, gatheringYieldFor, recipeOutputFor, skillForActivity, skillExperienceFor, awardSkill, residentSellPrice, residentBuyPrice, EXPLORATION_DEFINITIONS, explorationReward, seasonForDay, weatherForDay, giftRelationshipDelta, relationshipStage, recentConversationFactor, activityCategory, activityLabel, activityNarrative, freshActivityNarrative, routineNarrative, cleanNarrativeText, cleanNarrativeForContext, narrativeContextFits, narrativeFitsSettledLocation, narrativeFitsSettledAction, speechForSettledDecision, addEvent, goalMatchesActivity, goalProgressFor, goalProgressGain, goalPriorityMultiplier, conversationSocialNeedCost, conversationMoodGain, workMoodDeltaFor, workHungerCostFor, advanceDailyGoal, dialogueFor, schedulePhaseFor, activityDurationMinutes, skillAdjustedDuration, activityDescriptor, collectResource, exploreLocation, tillPlot, tillPlots, plantPlot, plantPlots, waterPlot, waterPlots, harvestPlot, harvestPlots, craftItem, sellItem, buyItem, giveGift, participateInEvent, advanceWorldDay, settleWorkWage, workEnergyCostFor, executeSystemActivity, fallbackDecision, createServer, requestDecision, runTick, snapshot, generateDailyReport, _getState() { return state; } };
