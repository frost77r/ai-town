/* Original pixel residents, drawn entirely with Canvas primitives. */
(function (root) {
  'use strict';

  const residentPalette = {
    mei:  { hair: '#49302b', hairLight: '#755044', skin: '#efbf91', shirt: '#e78b68', trim: '#f5d36f', accent: '#d46a52', pin: 'flower', pants: '#76514a', shoes: '#49352f', style: 'bob', detail: 'apron', face: 'freckles', eye: '#5a3d32', earMark: 'pearl', legMark: 'stitch', hairMark: 'clip', collarMark: 'scallop', shoeMark: 'buckle', cuffMark: 'petal', sleeveMark: 'petal', clothMark: 'sprig', beltMark: 'flower', walkStyle: 'soft' },
    jun:  { hair: '#302b2b', hairLight: '#55433a', skin: '#dba77f', shirt: '#7898ad', trim: '#a9653e', accent: '#d4a35f', pin: 'ribbon', pants: '#4d5960', shoes: '#34383a', style: 'short', detail: 'vest', face: 'brow', eye: '#374a5a', earMark: 'bar', legMark: 'stripe', hairMark: 'part', collarMark: 'double', shoeMark: 'sole', cuffMark: 'double', sleeveMark: 'bar', clothMark: 'pocket', beltMark: 'knot', walkStyle: 'measured' },
    an:   { hair: '#352b43', hairLight: '#685477', skin: '#e8bd9f', shirt: '#aa91b8', trim: '#426754', accent: '#8ec2a0', pin: 'diamond', pants: '#55506e', shoes: '#43394a', style: 'long', detail: 'satchel', face: 'glasses', eye: '#5a3c6f', earMark: 'gem', legMark: 'patch', hairMark: 'star', collarMark: 'cross', shoeMark: 'lace', cuffMark: 'cross', sleeveMark: 'cross', clothMark: 'book', beltMark: 'leaf', walkStyle: 'floating' },
    bo:   { hair: '#34302a', hairLight: '#625341', skin: '#c98f6d', shirt: '#5a9a87', trim: '#eee7d5', accent: '#d7b56e', pin: 'cross', pants: '#475456', shoes: '#383933', style: 'crop', detail: 'scarf', face: 'stubble', eye: '#315e59', earMark: 'notch', legMark: 'wrap', hairMark: 'crest', collarMark: 'stripe', shoeMark: 'patch', cuffMark: 'block', sleeveMark: 'double', clothMark: 'wave', beltMark: 'double', walkStyle: 'grounded' },
    qing: { hair: '#59402e', hairLight: '#8a6845', skin: '#efc49c', shirt: '#e8c878', trim: '#758da3', accent: '#d18a5c', pin: 'dot', pants: '#65758a', shoes: '#584639', style: 'part', detail: 'collar', face: 'wink', eye: '#6e4b2d', earMark: 'stud', legMark: 'hem', hairMark: 'dot', collarMark: 'diamond', shoeMark: 'ribbon', cuffMark: 'dots', sleeveMark: 'dots', clothMark: 'sun', beltMark: 'gem', walkStyle: 'bright' },
    lin:  { hair: '#47392e', hairLight: '#74563c', skin: '#e7b892', shirt: '#92a982', trim: '#466d4d', accent: '#d8c86a', pin: 'leaf', pants: '#59634d', shoes: '#453b32', style: 'tie', detail: 'brooch', face: 'beautyMark', eye: '#3f6343', earMark: 'leaf', legMark: 'knee', hairMark: 'leaf', collarMark: 'notch', shoeMark: 'leaf', cuffMark: 'leaf', sleeveMark: 'leaf', clothMark: 'vine', beltMark: 'wave', walkStyle: 'steady' },
    wei:  { hair: '#38272c', hairLight: '#68414b', skin: '#f0c29c', shirt: '#e87570', trim: '#788b4c', accent: '#d5b35a', pin: 'star', pants: '#5c4b56', shoes: '#45333a', style: 'pony', detail: 'apron', face: 'lashes', eye: '#6a3748', earMark: 'bow', legMark: 'tape', hairMark: 'bow', collarMark: 'bowtie', shoeMark: 'star', cuffMark: 'bow', sleeveMark: 'bow', clothMark: 'heart', beltMark: 'bow', walkStyle: 'lively' },
    tao:  { hair: '#382f2a', hairLight: '#655046', skin: '#d29a75', shirt: '#6396a2', trim: '#315b62', accent: '#e2bd68', pin: 'wave', pants: '#46565b', shoes: '#343b3c', style: 'cap', detail: 'scarf', face: 'sunglasses', eye: '#2d5666', earMark: 'ring', legMark: 'boot', hairMark: 'band', collarMark: 'wave', shoeMark: 'stripe', cuffMark: 'wave', sleeveMark: 'wave', clothMark: 'anchor', beltMark: 'bar', walkStyle: 'wide' },
    yue:  { hair: '#4b3438', hairLight: '#81515d', skin: '#f0c5a5', shirt: '#b48bc3', trim: '#e27c78', accent: '#78c7db', pin: 'moon', pants: '#655d86', shoes: '#4a3e55', style: 'fluff', detail: 'satchel', face: 'blush', eye: '#53668f', earMark: 'star', legMark: 'dots', hairMark: 'spark', collarMark: 'moon', shoeMark: 'moon', cuffMark: 'moon', sleeveMark: 'moon', clothMark: 'sparkle', beltMark: 'moon', walkStyle: 'light' },
    ke:   { hair: '#49362a', hairLight: '#806044', skin: '#dfae85', shirt: '#82b69b', trim: '#a86c3d', accent: '#d7b475', pin: 'square', pants: '#526b62', shoes: '#3c443d', style: 'spike', detail: 'toolbelt', face: 'bandage', eye: '#59472d', earMark: 'tag', legMark: 'ladder', hairMark: 'clip', collarMark: 'tabs', shoeMark: 'stud', cuffMark: 'stitch', sleeveMark: 'stitch', clothMark: 'gear', beltMark: 'gear', walkStyle: 'brisk' },
    ning: { hair: '#66503a', hairLight: '#96734e', skin: '#e8bd99', shirt: '#9dba79', trim: '#416b45', accent: '#e8c66a', pin: 'sprout', pants: '#64734f', shoes: '#4a4935', style: 'curl', detail: 'hat', face: 'dimples', eye: '#4b713e', earMark: 'sprout', legMark: 'leaf', hairMark: 'sprout', collarMark: 'leaf', shoeMark: 'petal', cuffMark: 'sprout', sleeveMark: 'sprout', clothMark: 'seed', beltMark: 'sprout', walkStyle: 'careful' },
    mo:   { hair: '#3d2926', hairLight: '#6a4036', skin: '#deb18e', shirt: '#c99b73', trim: '#68463b', accent: '#e5b868', pin: 'bar', pants: '#594849', shoes: '#3d302d', style: 'wave', detail: 'apron', face: 'monocle', eye: '#5a322b', earMark: 'chain', legMark: 'double', hairMark: 'streak', collarMark: 'apron', shoeMark: 'heel', cuffMark: 'bar', sleeveMark: 'stripe', clothMark: 'thread', beltMark: 'stitch', walkStyle: 'formal' }
  };

  const byName = {
    '林梅': 'mei', '陈峻': 'jun', '苏安': 'an', '周博': 'bo', '唐晴': 'qing', '许琳': 'lin',
    '吴薇': 'wei', '赵涛': 'tao', '叶悦': 'yue', '何可': 'ke', '白宁': 'ning', '顾墨': 'mo'
  };
  // Keep the rich object palette as the public source of truth, while exposing
  // non-enumerable tuple slots for the scene's tiny legacy side-view fallback.
  // That fallback reads [0]/[1] (shirt/hair); without these aliases a side-facing
  // resident could lose both colors even though drawResident itself was correct.
  Object.keys(residentPalette).forEach((id) => {
    const palette = residentPalette[id];
    // The page normally loads this file once, but hot reloaders and test harnesses
    // may evaluate it more than once. Do not try to redefine the non-configurable
    // compatibility slots on a palette object that survived the previous load.
    if (!Object.prototype.hasOwnProperty.call(palette, 0)) {
      Object.defineProperty(palette, 0, { value: palette.shirt, enumerable: false });
    }
    if (!Object.prototype.hasOwnProperty.call(palette, 1)) {
      Object.defineProperty(palette, 1, { value: palette.hair, enumerable: false });
    }
  });
  const fallback = residentPalette.mei;
  const dark = '#332c2b';
  const contour = '#4a3b38';
  // Labels and bubbles can be measured every animation frame for all residents.
  // Reuse the Unicode grapheme segmenter instead of reconstructing it per draw.
  const textSegmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;
  const stateAdapterFields = ['state', 'behavior', 'currentState', 'statusState'];
  const idleFrameFields = ['idleFrame', 'idlePhase', 'breathingFrame'];
  const activityFrameFields = ['activityFrame', 'actionFrame', 'animationFrame', 'frame', 'phase', 'frameIndex'];
  const nestedActivityFields = ['activity', 'subActivity', 'currentActivity', 'action'];
  const activityBlendFields = ['activityBlend', 'actionBlend', 'workBlend'];
  const directionAdapterFields = ['dir', 'direction', 'facing', 'orientation'];
  const carriedItemAliasFields = ['name', 'itemName', 'displayName', 'label', 'value', 'item', 'heldItem', 'holdingItem', 'carryingItem', 'heldObject', 'inventoryItem', 'currentItem', 'id'];
  const activityRecordFields = ['activity', 'action', 'subActivity', 'currentActivity', 'activityKey', 'actionKey', 'activityType', 'actionType', 'key', 'type', 'name', 'label', 'text', 'value', 'id'];
  const residentIdentityFields = ['id', 'residentId', 'name'];
  const residentActivityFields = ['activity', 'subActivity', 'currentActivity', 'action', 'activityState', 'currentAction', 'task'];
  const directActivityFrameFields = ['activityFrame', 'actionFrame', 'animationFrame'];
  const carriedItemFields = ['carriedItem', 'heldItem', 'currentItem', 'holding', 'carrying', 'held', 'holdingItem', 'carryingItem', 'heldObject', 'inventoryItem', 'item'];
  const activityIdentityWrapperFields = ['resident', 'speaker', 'actor', 'owner', 'residentRecord', 'residentInfo', 'person'];

  function finiteNumber(value, fallback) {
    try {
      const number = Number(value);
      return Number.isFinite(number) ? number : fallback;
    } catch (_) {
      // Public drawing inputs may come from loosely typed adapters; a Symbol or
      // hostile valueOf should degrade to the documented default, not break paint.
      return fallback;
    }
  }

  function safeString(value, fallback) {
    try {
      return value == null ? '' : String(value);
    } catch (_) {
      // Public label/text adapters can contain objects with hostile or stale
      // toString hooks. A missing visual is safer than breaking the render loop.
      return fallback == null ? '' : fallback;
    }
  }

  function safeOption(options, key) {
    try {
      return options == null ? undefined : options[key];
    } catch (_) {
      // Optional scene metadata can be backed by live getters; one malformed
      // field must not abort the rest of the frame or suppress a speech bubble.
      return undefined;
    }
  }

  function spriteScale(value) {
    const scale = finiteNumber(value, NaN);
    // A bad zoom value should never turn a resident into an infinite canvas
    // transform. Keep the public default simple while making renderer fallbacks
    // deterministic for stale state adapters and test doubles.
    return Number.isFinite(scale) && scale > 0 ? scale : 1;
  }

  function outlineFor(palette) {
    // Keep the silhouette darker than the resident's hair while letting each
    // character retain a subtly personal edge color instead of a shared brown.
    const value = Number.parseInt(String(palette.hair).slice(1), 16);
    if (!Number.isFinite(value)) return contour;
    const channel = (shift) => Math.max(20, ((value >> shift) & 255) - 26);
    return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
  }

  function residentKey(value) {
    return typeof value === 'string' ? value.trim() : value;
  }

  const genericActivityLabels = new Set([
    'activity', 'activity record', 'action', 'action record', 'task', 'task record',
    'status', 'state', 'behavior', 'record', '活动', '活动记录', '状态', '行为', '任务'
  ]);

  function isGenericActivityLabel(value) {
    const key = String(value == null ? '' : value).trim().toLowerCase().replace(/[\s_-]+/g, ' ');
    return genericActivityLabels.has(key);
  }

  function activityText(value, depth) {
    if (!value || typeof value !== 'object') return value;
    // State adapters can wrap records more than once (for example
    // { activity: { key: 'fishing' } }). Unwrap a few levels without allowing
    // cyclic or malformed objects to recurse indefinitely.
    const level = Number(depth) || 0;
    if (level >= 4) return '';
    for (const field of activityRecordFields) {
      const candidate = safeOption(value, field);
      if (candidate == null || candidate === '') continue;
      const text = candidate && typeof candidate === 'object'
        ? activityText(candidate, level + 1)
        : candidate;
      // `type: 'activity'` and similar discriminator fields describe the
      // wrapper, not the task. Continue to the stable name/key that follows.
      // This mirrors the item adapter's generic-label guard and prevents a
      // structured { type: 'activity', name: 'fishing' } snapshot from losing
      // its actionable activity.
      if (text != null && text !== '' && !isGenericActivityLabel(text)) return text;
    }
    return '';
  }

  function paletteFor(r) {
    if (r && typeof r === 'object') {
      // Resident snapshots can be live adapters rather than plain objects. A stale
      // identity getter should fall through to the next identity/default palette,
      // not abort the render loop before the sprite can be drawn.
      for (const field of residentIdentityFields) {
        const id = residentKey(safeOption(r, field));
        if (!id) continue;
        if (Object.prototype.hasOwnProperty.call(residentPalette, id)) return residentPalette[id];
        if (Object.prototype.hasOwnProperty.call(byName, id) && residentPalette[byName[id]]) return residentPalette[byName[id]];
      }
      return fallback;
    }
    const id = residentKey(r);
    if (Object.prototype.hasOwnProperty.call(residentPalette, id)) return residentPalette[id];
    if (Object.prototype.hasOwnProperty.call(byName, id) && residentPalette[byName[id]]) return residentPalette[byName[id]];
    return fallback;
  }

  // The server's activity text is intentionally descriptive (often Chinese), while
  // callers may also pass a compact English key. Normalize both forms at this edge
  // so the sprite layer can show a prop without changing the behavior/state API.
  const activityAliases = {
    plant: 'planting', farm: 'planting', farming: 'planting', garden: 'planting', gardening: 'planting', water: 'watering', fish: 'fishing', chop: 'chopping', woodcutting: 'chopping', forage: 'gathering', foraging: 'gathering',
    dig: 'digging', till: 'digging', tilling: 'digging', hoe: 'digging', hoeing: 'digging',
    cook: 'cooking', read: 'reading', mine: 'mining', build: 'building',
    craft: 'crafting', harvest: 'harvesting', gather: 'gathering', collect: 'collecting', paint: 'painting', draw: 'painting', sketch: 'painting',
    clean: 'cleaning', eat: 'eating', drink: 'drinking', walk: 'exploring', talk: 'socializing',
    trade: 'socializing', gift: 'gifting', give: 'gifting', write: 'writing', repair: 'repairing',
    work: 'crafting', rest: 'resting', sleep: 'sleeping', wake: 'resting', move: 'exploring',
    exercise: 'exercising', train: 'exercising', training: 'exercising', workout: 'exercising',
    nap: 'sleeping', napping: 'sleeping', doze: 'sleeping', dozing: 'sleeping', snooze: 'sleeping', dream: 'sleeping', dreaming: 'sleeping',
    '做梦': 'sleeping', '深睡': 'sleeping', '浅睡': 'sleeping', '翻身休息': 'resting', '休闲放松': 'resting',
    '挑选食材': 'gathering', '采购日常用品': 'gathering', '和邻居闲聊': 'socializing', '听取居民想法': 'socializing', '给孩子讲故事': 'reading',
    '沿屋檐避雨': 'exploring', '看雪景': 'exploring', '走走看看': 'exploring', '前往工作地点': 'exploring',
    heal: 'healing', healing: 'healing', diagnose: 'healing', diagnosing: 'healing', clinic: 'healing', consultation: 'healing', checkup: 'healing', 'check-up': 'healing', nurse: 'healing', nursing: 'healing', prescribe: 'healing', prescription: 'healing',
    serve: 'socializing', serving: 'socializing', host: 'socializing', hospitality: 'socializing', teach: 'reading', teaching: 'reading', lesson: 'reading', lecture: 'reading',
    organize: 'cleaning', organizing: 'cleaning', tidy: 'cleaning', tidying: 'cleaning',
    bake: 'cooking', baking: 'cooking', sunbathe: 'resting', sunbathing: 'resting',
    feed: 'animalCare', tend: 'animalCare', animalcare: 'animalCare', 'animal care': 'animalCare', animals: 'animalCare', 'care animals': 'animalCare', sew: 'sewing', stitch: 'sewing',
    socialize: 'socializing', social: 'socializing', chat: 'socializing',
    music: 'playing', play: 'playing', perform: 'playing', singing: 'playing',
    'playing music': 'playing', 'play music': 'playing', 'practice music': 'playing',
    '弹琴': 'playing', '演奏': 'playing', '吹笛': 'playing', '吹奏': 'playing', '拉琴': 'playing', '唱歌': 'playing', '练习乐器': 'playing',
    '喂鸡': 'animalCare', '喂动物': 'animalCare', '照看动物': 'animalCare', '照料动物': 'animalCare', '放牧': 'animalCare', '挤奶': 'animalCare', '收集鸡蛋': 'animalCare',
    '缝纫': 'sewing', '缝衣服': 'sewing', '织布': 'sewing', '编织': 'sewing', '修补衣物': 'sewing', '画画': 'painting', '绘画': 'painting', '素描': 'painting', '画图': 'painting',
    '跳舞': 'dancing', '舞蹈': 'dancing', '冥想': 'meditating', '打坐': 'meditating', '游泳': 'swimming', '划船': 'swimming',
    '捕鱼': 'fishing', '钓鱼': 'fishing', '观察水流': 'fishing', '修补渔网': 'fishing',
    '砍树': 'chopping', '伐木': 'chopping', '砍柴': 'chopping', '挖矿': 'mining', '采矿': 'mining',
    '种菜': 'planting', '种地': 'planting', '照料花草': 'planting', '种植': 'planting', '播种': 'planting', '浇水': 'watering',
    '收菜': 'harvesting', '收获': 'harvesting', '采摘': 'harvesting', '采果': 'harvesting', '采集': 'gathering', '挑选食材': 'gathering',
    '翻土': 'digging', '松土': 'digging', '锄地': 'digging', '挖土': 'digging', '耕地': 'digging', '耕作': 'planting',
    '除草': 'planting', '施肥': 'planting',
    '熔炼': 'crafting', '锻造': 'crafting', '打铁': 'crafting', '加工矿石': 'crafting',
    '做菜': 'cooking', '做饭': 'cooking', '看书': 'reading', '读书': 'reading',
    '摆摊经营': 'socializing', '交换消息': 'socializing', '招待客人': 'socializing', '接待居民': 'socializing', '和邻居闲聊': 'socializing', '尝试新品': 'eating',
    '健康巡访': 'healing', '接诊': 'healing', '护理': 'healing', '诊疗': 'healing', '整理药品': 'healing',
    '帮忙搬货': 'building', '制作木器': 'crafting', '修理物件': 'repairing',
    '打磨作品': 'crafting', '整理工具': 'crafting',
    '烤面包': 'cooking', '做饭': 'cooking', '准备明日食材': 'cooking', '尝试新品': 'cooking',
    '吃点东西': 'eating', '喝水': 'drinking', '喝咖啡': 'drinking', '清洁烤炉': 'cleaning', '收拾屋子': 'cleaning', '整理教室': 'cleaning',
    '安静阅读': 'reading', '读书放松': 'reading', '读报': 'reading', '阅读来信': 'reading',
    '阅读医学笔记': 'reading', '查找资料': 'reading', '给人推荐书': 'reading',
    '备课学习': 'reading', '上课': 'reading', '画画做题': 'writing', '处理镇务': 'writing',
    '规划活动': 'writing', '看公告': 'reading', '整理书架': 'cleaning',
    '散步': 'exploring', '观察鸟儿': 'exploring', '河边散心': 'exploring',
    '晒太阳': 'resting', '长椅休息': 'resting', '午休': 'resting',
    '休息': 'resting', '睡觉': 'sleeping', '熟睡': 'sleeping'
  };

  function normalizeActivity(value) {
    const raw = activityText(value);
    const key = String(raw == null ? '' : raw).toLowerCase().trim();
    if (Object.prototype.hasOwnProperty.call(activityAliases, key)) return activityAliases[key];
    // Descriptive English status strings are also accepted, matching the server's
    // Chinese descriptions without turning this renderer into a behavior layer.
    if (/exercis|workout|train(?:ing)?|jog(?:ging)?/.test(key)) return 'exercising';
    if (/danc(?:e|ing)|ballet/.test(key)) return 'dancing';
    if (/meditat(?:e|ing)|mindful/.test(key)) return 'meditating';
    if (/swim(?:ming)?|row(?:ing)? a boat/.test(key)) return 'swimming';
    if (/heal(?:ing)?|diagnos(?:e|ing)|clinic|medical|nurs(?:e|ing)|doctor/.test(key)) return 'healing';
    if (/teach(?:ing)?|lesson|lecture|classroom/.test(key)) return 'reading';
    if (/play(?:ing)? music|perform(?:ing)?|sing(?:ing)?|practice.*instrument/.test(key)) return 'playing';
    if (/gift(?:ing)?|offer(?:ing)?|present(?:ing)?|give(?:ing)?|送礼|赠礼|礼物|送给/.test(key)) return 'gifting';
    if (/fish(?:ing)?|cast(?:ing)? a line/.test(key)) return 'fishing';
    if (/water(?:ing)?|irrigat/.test(key)) return 'watering';
    if (/plant(?:ing)?|sow(?:ing)?|farm(?:ing)?|garden(?:ing)?/.test(key)) return 'planting';
    if (/till(?:ing)?|hoe(?:ing)?|dig(?:ging)?|plow(?:ing)?|cultivat/.test(key)) return 'digging';
    if (/harvest(?:ing)?|pick(?:ing)? crops/.test(key)) return 'harvesting';
    if (/chop(?:ping)?|woodcut(?:ting)?|fell(?:ing)? trees|lumber/.test(key)) return 'chopping';
    if (/min(?:e|ing)|prospect/.test(key)) return 'mining';
    if (/cook(?:ing)?|bake(?:ing)?/.test(key)) return 'cooking';
    if (/read(?:ing)?|study(?:ing)?/.test(key)) return 'reading';
    if (/craft(?:ing)?|build(?:ing)?|construct(?:ing)?/.test(key)) return 'crafting';
    if (/gather(?:ing)?|forag(?:e|ing)|collect(?:ing)?/.test(key)) return 'gathering';
    if (/repair(?:ing)?|fix(?:ing)?/.test(key)) return 'repairing';
    if (/clean(?:ing)?|sweep(?:ing)?/.test(key)) return 'cleaning';
    if (/sew(?:ing)?|knit(?:ting)?|weav(?:ing)?/.test(key)) return 'sewing';
    if (/feed(?:ing)?|tend(?:ing)? animals|care for animals/.test(key)) return 'animalCare';
    if (/talk(?:ing)?|chat(?:ting)?|socializ(?:e|ing)|trad(?:e|ing)/.test(key)) return 'socializing';
    if (/eat(?:ing)?|dine/.test(key)) return 'eating';
    if (/drink(?:ing)?|sip(?:ping)?/.test(key)) return 'drinking';
    if (/writ(?:e|ing)|journal(?:ing)?/.test(key)) return 'writing';
    if (/paint(?:ing)?|draw(?:ing)?|sketch(?:ing)?|illustrat(?:e|ing)/.test(key)) return 'painting';
    if (/explor(?:e|ing)|walk(?:ing)?|wander(?:ing)?/.test(key)) return 'exploring';
    if (/sleep(?:ing)?|nap(?:ping)?/.test(key)) return 'sleeping';
    if (/rest(?:ing)?|relax(?:ing)?/.test(key)) return 'resting';
    // Server activities are intentionally descriptive. Keep this small fuzzy edge
    // here so a newly worded, legal activity still gets a readable prop without
    // making the sprite layer a second behavior system.
    if (/演奏|弹琴|吹笛|吹奏|拉琴|唱歌|练习乐器/.test(key)) return 'playing';
    if (/钓鱼|捕鱼|渔网|河边/.test(key)) return 'fishing';
    if (/种植|播种|花草|浇水|农田|耕地|除草|施肥|翻土|耕作|松土|锄地|挖土/.test(key)) return key.includes('浇水') ? 'watering' : /翻土|耕地|锄地|挖土/.test(key) ? 'digging' : 'planting';
    if (/收获|采摘/.test(key)) return 'harvesting';
    if (/采集|采摘|食材/.test(key)) return 'gathering';
    if (/砍柴|伐木/.test(key)) return 'chopping';
    if (/采矿|挖矿/.test(key)) return 'mining';
    if (/做饭|烹饪|烤面包|厨房/.test(key)) return 'cooking';
    if (/吃|用餐/.test(key)) return 'eating';
    if (/喝|咖啡|茶/.test(key)) return 'drinking';
    if (/阅读|读书|公告|备课|学习/.test(key)) return 'reading';
    if (/写|记录|规划|镇务/.test(key)) return 'writing';
    if (/修理|维修/.test(key)) return 'repairing';
    if (/制作|打造|工坊|工具|熔炼|锻造|打铁|加工矿石/.test(key)) return 'crafting';
    if (/聊天|交谈|消息|客人|聊天|社交/.test(key)) return 'socializing';
    if (/散步|探索|鸟儿|搬货/.test(key)) return 'exploring';
    if (/睡|休息|午休|晒太阳/.test(key)) return key.includes('睡') ? 'sleeping' : 'resting';
    if (/动物|喂养|放牧|挤奶|鸡蛋|照看牲畜/.test(key)) return 'animalCare';
    if (/缝纫|缝衣|织布|编织|修补衣物/.test(key)) return 'sewing';
    return key;
  }

  function activityFor(r) {
    if (!r || typeof r !== 'object') return '';
    const fields = residentActivityFields;
    const unwrap = (value, depth) => {
      if (value == null || value === '' || depth > 3) return '';
      if (typeof value !== 'object') return value;
      const text = activityText(value, depth);
      if (text) return text;
      // Some state adapters put the activity record below a generic state node.
      for (const field of stateAdapterFields) {
        const state = safeOption(value, field);
        const result = unwrap(state, depth + 1);
        if (result) return result;
      }
      return '';
    };
    for (const field of fields) {
      const value = unwrap(safeOption(r, field), 0);
      if (value) return normalizeActivity(value);
    }
    for (const field of stateAdapterFields) {
      const value = unwrap(safeOption(r, field), 0);
      if (value) return normalizeActivity(value);
    }
    return '';
  }

  function loopPhase(value) {
    const frame = finiteNumber(value, NaN);
    if (!Number.isFinite(frame)) return 0;
    return ((frame % 4) + 4) % 4;
  }

  function phaseIndex(value) {
    return Math.floor(loopPhase(value)) % 4;
  }

  function activityPhaseFor(r, gaitPhase) {
    if (!r || typeof r !== 'object') return loopPhase(gaitPhase);
    for (const field of directActivityFrameFields) {
      const value = safeOption(r, field);
      if (value == null || value === '') continue;
      const frame = finiteNumber(value, NaN);
      if (Number.isFinite(frame)) return loopPhase(frame);
    }
    // Activity adapters sometimes keep the phase alongside the structured
    // record rather than flattening it onto the resident. Read that optional
    // metadata without making the renderer depend on a particular state shape.
    const nestedFrame = nestedActivityFrame(
      safeOption(r, 'activity') || safeOption(r, 'subActivity') || safeOption(r, 'currentActivity') || safeOption(r, 'action') || safeOption(r, 'activityState') || safeOption(r, 'currentAction') || safeOption(r, 'task'),
      0
    );
    if (nestedFrame != null) return loopPhase(nestedFrame);
    // Keep phase metadata aligned when the adapter stores both the activity and
    // its frame inside a generic state node (the same fallback as activityFor).
    for (const field of stateAdapterFields) {
      const stateFrame = nestedActivityFrame(safeOption(r, field), 0);
      if (stateFrame != null) return loopPhase(stateFrame);
    }
    return loopPhase(gaitPhase);
  }

  function nestedActivityFrame(value, depth) {
    if (!value || typeof value !== 'object' || depth >= 3) return null;
    const fields = activityFrameFields;
    for (const field of fields) {
      const valueAtField = safeOption(value, field);
      if (valueAtField == null || valueAtField === '') continue;
      const frame = finiteNumber(valueAtField, NaN);
      if (Number.isFinite(frame)) return frame;
    }
    const nested = safeOption(value, 'activity') || safeOption(value, 'subActivity') || safeOption(value, 'currentActivity') || safeOption(value, 'action');
    const direct = nestedActivityFrame(nested, depth + 1);
    if (direct != null) return direct;
    // Mirror activityFor's tolerant state-node lookup so a wrapped activity's
    // phase stays synchronized with its pose as well as its activity key.
    for (const field of stateAdapterFields) {
      const stateFrame = nestedActivityFrame(safeOption(value, field), depth + 1);
      if (stateFrame != null) return stateFrame;
    }
    return null;
  }

  function nestedActivityBlend(value, depth) {
    if (!value || typeof value !== 'object' || depth >= 3) return null;
    for (const field of activityBlendFields) {
      const rawBlend = safeOption(value, field);
      if (rawBlend == null || rawBlend === '') continue;
      const blend = finiteNumber(rawBlend, NaN);
      if (Number.isFinite(blend)) return blend;
    }
    const nested = safeOption(value, 'activity') || safeOption(value, 'subActivity') || safeOption(value, 'currentActivity') || safeOption(value, 'action');
    const direct = nestedActivityBlend(nested, depth + 1);
    if (direct != null) return direct;
    for (const field of stateAdapterFields) {
      const stateBlend = nestedActivityBlend(safeOption(value, field), depth + 1);
      if (stateBlend != null) return stateBlend;
    }
    return null;
  }

  function actionSideFor(dir) {
    // Keep held props on the resident's right hand in every view. That hand
    // appears on screen-left while facing up or left, and screen-right while
    // facing down or right.
    return dir === 'up' || dir === 'left' ? -1 : 1;
  }

  function drawActionPose(ctx, activity, dir, frame, p, rect) {
    if (!activity) return;
    const side = actionSideFor(dir);
    const phase = phaseIndex(frame);
    const cycle = loopPhase(frame);
    // Keep a discrete beat for crisp sparkle cadence, but use the continuous
    // cycle for prop positions so carried tools and work poses do not snap at
    // every quarter-turn of the activity loop.
    // A full-cycle lift starts and ends at the same resting height. Reusing this
    // eased envelope for hand-held actions prevents the old integer phase from
    // jumping by several logical pixels at the 3 -> 0 wraparound.
    const rhythm = activityRhythms[p.walkStyle] || [0, 1, 1, 0];
    const rhythmPhase = cycle * Math.PI / 2 + rhythm[0];
    const actionLift = (1 - Math.cos(rhythmPhase)) * 1.5 * rhythm[2];
    // Keep the small tool/prop motions continuous when activityFrame is fed from
    // the same interpolated clock as the resident's gait. Sparkles and other
    // pixel accents still use the nearest logical frame below.
    const swing = Math.sin(rhythmPhase) * rhythm[1];
    const drift = Math.sin(cycle * Math.PI + rhythm[0]) * 0.35;
    // Split the gait into two smooth half-waves.  Activity poses use these
    // envelopes instead of testing an integer frame, so a caller-supplied
    // fractional phase never makes an arm/tool teleport at a beat boundary.
    const leftBeat = Math.max(0, swing);
    const rightBeat = Math.max(0, -swing);
    const pulse = (swing + 1) / 2;
    const breath = Math.sin(rhythmPhase) * 0.5;
    // Work tools use the same eased lift as hand-held props so every pose
    // returns to its resting height continuously at the cycle boundary.
    const toolLift = actionLift;
    const sideBias = rhythm[3] * 2.5;
    const hand = 8 + side * 5 + sideBias;
    const far = 8 + side * 7 + sideBias * 0.7;
    const prop = p.trim;
    const wood = '#76513b';
    const metal = '#c9d0b5';
    const green = '#78a85e';
    const ink = '#4b4037';
    const mark = (x, y, w, h, color) => rect(x, y, w, h, color);

    // Activity props share the caller's interpolated phase. A sub-pixel drift
    // keeps a tool, book, or held parcel from snapping at every logical frame;
    // the silhouette itself remains made from crisp logical-pixel rectangles.
    ctx.save();
    ctx.translate(swing * 0.35, drift);
    if (activity === 'fishing') {
      mark(hand, 10, 1, 7, wood); mark(hand + side, 9, 1, 1, wood);
      // Keep the float gently bobbing and drifting across the water between
      // logical beats; the line remains a crisp rod silhouette while its end
      // follows the same caller-driven continuous activity phase.
      const floatBob = Math.sin(cycle * Math.PI / 2) * 0.7;
      const floatDrift = Math.sin(cycle * Math.PI) * 0.55;
      mark(hand + side * 2 + floatDrift, 10 + floatBob, 1, 1, ink);
      mark(hand + side * 2 + floatDrift, 11 + floatBob, 1, 4, '#78c7db');
      mark(hand + side + floatDrift, 15 + floatBob, 2, 1, '#e9d29a');
      // Ripples drift through the full phase rather than stepping at frame edges.
      mark(hand + side * (3 + Math.sin(cycle * Math.PI / 2) * 0.5), 15.5 + Math.cos(cycle * Math.PI / 2) * 0.35, 1, 1, '#bfe8ee');
    } else if (activity === 'exercising') {
      // A gentle alternating arm raise and knee lift reads clearly at sprite scale.
      mark(4, 11 - leftBeat * 2, 2, 4, p.shirt);
      mark(10, 11 - rightBeat * 2, 2, 4, p.shirt);
      mark(4, 15 - rightBeat, 3, 2, p.skin);
      mark(9, 15 - leftBeat, 3, 2, p.skin);
      mark(6, 6 - breath, 4, 1, '#f3d66b');
    } else if (activity === 'dancing') {
      // Broad alternating arm poses and a shifting hem suggest a light dance step.
      mark(1 - leftBeat, 9 - breath, 3, 2, p.shirt);
      mark(12 + rightBeat, 9 + breath, 3, 2, p.shirt);
      mark(2 - leftBeat, 8 - breath, 2, 1, p.skin);
      mark(12 + rightBeat, 8 + breath, 2, 1, p.skin);
      mark(4 + leftBeat, 16, 3, 2, p.pants);
      mark(9 - rightBeat, 16, 3, 2, p.pants);
      mark(6, 5 - pulse, 1, 1, '#f3d66b');
    } else if (activity === 'meditating') {
      // Keep hands and knees tucked in, with a softly changing breath cue.
      mark(3, 13 + breath, 3, 2, p.shirt); mark(10, 13 - breath, 3, 2, p.shirt);
      mark(4, 16, 4, 2, p.pants); mark(8, 16, 4, 2, p.pants);
      mark(6, 5 - pulse, 4, 1, '#b7a9d2');
    } else if (activity === 'swimming') {
      // Compact alternating strokes are legible even when used as a shore pose.
      mark(2 + rightBeat, 12 - breath, 4, 2, p.shirt);
      mark(10 - leftBeat, 12 + breath, 4, 2, p.shirt);
      mark(1, 15 + pulse, 4, 1, '#78c7db');
      mark(11, 14 + (1 - pulse), 4, 1, '#78c7db');
    } else if (activity === 'planting') {
      mark(hand, 10, 2, 6, wood); mark(hand - side, 9, 4, 1, metal);
      mark(hand, 15, 1, 2, green); mark(hand + side * 2, 14, 2, 1, green);
    } else if (activity === 'digging') {
      // Tilling uses a broad hoe sweep and a small soil clod, distinct from
      // planting's seed placement while sharing the caller-driven work phase.
      const hoeSweep = Math.sin(cycle * Math.PI / 2) * 1.4;
      // Two light soil taps per loop follow the downstroke, while the furrow
      // itself remains visible between impacts. Keep both curves periodic so
      // fractional activity frames never pop at the loop seam.
      const soilKick = Math.pow(Math.max(0, Math.sin(cycle * Math.PI / 2)), 2);
      // Soil flecks follow the hoe's alternating sweep, rather than drifting in
      // one screen direction on both downstrokes. The shared periodic arc keeps
      // the furrow and impact particles aligned without a loop-seam snap.
      const soilDrift = hoeSweep * 0.5;
      mark(hand + side * 2 + soilDrift, 15, 3, 1, '#76513b');
      mark(hand + side * 3 + soilDrift, 14, 2, 1, '#9b6b48');
      mark(hand, 9 - hoeSweep, 1, 7, wood); mark(hand - side, 8 - hoeSweep, 5, 1, metal);
      mark(hand + side * 3 + soilDrift, 14 - soilKick, 2, 1, '#c39a62');
    } else if (activity === 'watering') {
      mark(hand, 11, 4, 3, metal); mark(hand + side * 2, 10, 2, 1, metal);
      const waterArc = (1 - Math.cos(cycle * Math.PI / 2)) * 1.5;
      mark(far, 12, 2, 1, '#78c7db'); mark(far + side, 11 + waterArc, 1, 1, '#bfe8ee');
    } else if (activity === 'chopping') {
      const gripY = 10 - toolLift * 0.7;
      const toolImpactPulse = Math.pow((1 + Math.cos(rhythmPhase)) / 2, 2);
      const toolLean = swing * 0.72 + side * toolImpactPulse * 0.12;
      const toolMark = (x, y, w, h, color) => mark(x + (y - gripY) * toolLean, y, w, h, color);
      toolMark(hand, 6 - toolLift, 1, 9, wood); toolMark(hand - side, 5 - toolLift, 4, 2, metal);
      toolMark(hand + side * 3, 7 - toolLift, 1, 2, metal);
      // Keep the impact glint attached to the axe head's tilted edge, rather
      // than adding another free-floating spark. Its pulse matches the rebound.
      ctx.save();
      ctx.globalAlpha *= 0.18 + toolImpactPulse * 0.62;
      toolMark(hand + side * 2, 5 - toolLift, 1, 1, '#fff0c2');
      ctx.restore();
      // A narrow lit edge tracks the same tilted shaft, making the handle read
      // as one swinging object rather than a set of independently bobbing pixels.
      toolMark(hand + 1, 8 - toolLift, 1, 5, '#a77a52');
      toolMark(hand - side, 5 - toolLift, 2, 1, '#f0e3c0');
      // Both palms now sit on the visible shaft at separate heights. Keep the
      // lower wrist close enough to read as a two-handed grip, but avoid the
      // old detached brace below the tool; personal grip spacing remains subtle.
      toolMark(hand - 1, gripY, 3, 2, p.shirt);
      toolMark(hand + side * (1 + rhythm[4] * 0.35), gripY + 1, 2, 1, p.skin);
      toolMark(hand - 1, gripY + 3, 3, 2, p.shirt);
      toolMark(hand + side * (1 + rhythm[4] * 0.35), gripY + 4, 2, 1, p.skin);
    } else if (activity === 'cooking') {
      mark(5, 14, 6, 3, '#6c5142'); mark(4, 13, 8, 1, metal);
      mark(6, 12 - leftBeat * 1.2, 1, 1, '#f2d17b'); mark(9, 11 + rightBeat * 1.2, 1, 2, '#f2d17b');
    } else if (activity === 'reading') {
      mark(4, 11, 4, 4, '#e7d7a4'); mark(8, 12, 4, 3, '#e7d7a4');
      mark(7, 12, 1, 3, '#735647'); mark(10, 13, 1, 1, '#735647');
      // A page corner travels across the open book on the same continuous
      // resident-specific loop. The paired highlight/shade swap sides smoothly
      // at the turn, so the book reads as being handled rather than static.
      const pageTurn = (1 - Math.cos(rhythmPhase)) / 2;
      const pageX = 5 + pageTurn * 5;
      ctx.save();
      ctx.globalAlpha *= 0.32 + Math.sin(rhythmPhase) * 0.18;
      mark(pageX, 11.5, 1, 2, '#fff4cf');
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= 0.24 + (1 - pageTurn) * 0.24;
      mark(10 - pageTurn * 3, 14, 1, 1, '#b69d70');
      ctx.restore();
    } else if (activity === 'mining') {
      const gripY = 11 - toolLift * 0.7;
      const toolImpactPulse = Math.pow((1 + Math.cos(rhythmPhase)) / 2, 2);
      const toolLean = swing * 0.68 + side * toolImpactPulse * 0.1;
      const toolMark = (x, y, w, h, color) => mark(x + (y - gripY) * toolLean, y, w, h, color);
      toolMark(hand, 8 - toolLift, 1, 8, wood); toolMark(hand - side, 7 - toolLift, 5, 2, metal);
      // A brief edge glint lands on the pick head with its impact rebound,
      // reinforcing contact without adding particles or a detached icon.
      ctx.save();
      ctx.globalAlpha *= 0.16 + toolImpactPulse * 0.58;
      toolMark(hand + side, 7 - toolLift, 1, 1, '#fff0c2');
      ctx.restore();
      toolMark(hand + side * 3, 9 - toolLift, 2, 1, metal);
      // Keep both hands on the handle as the pick rises and falls; two vertically
      // separated grip points read clearly without adding a floating side brace.
      toolMark(hand - 1, gripY, 3, 2, p.shirt);
      toolMark(hand + side * (1 + rhythm[4] * 0.35), gripY + 1, 2, 1, p.skin);
      toolMark(hand - 1, gripY + 3, 3, 2, p.shirt);
      toolMark(hand + side * (1 + rhythm[4] * 0.35), gripY + 4, 2, 1, p.skin);
    } else if (activity === 'building' || activity === 'crafting') {
      mark(hand, 10 - actionLift, 1, 7, wood); mark(hand - side, 9 - actionLift, 4, 2, prop);
      mark(hand + side * 2, 12, 2, 2, '#d7b475');
    } else if (activity === 'harvesting' || activity === 'gathering' || activity === 'collecting') {
      mark(hand, 12, 4, 4, '#9b6b48'); mark(hand + side, 10, 2, 2, green);
      mark(hand + side * 3, 11 + actionLift, 2, 2, '#e8bf62');
    } else if (activity === 'socializing') {
      mark(hand, 8 - actionLift, 2, 5, p.skin); mark(hand + side, 7 - actionLift, 2, 1, p.skin);
    } else if (activity === 'gifting') {
      // A held parcel/flower makes goodwill and trade readable without changing
      // the resident's inventory or social state.
      mark(hand, 11 - actionLift, 4, 4, '#e8bf62');
      mark(hand + side, 10 - actionLift, 2, 1, '#e87570');
      mark(hand + side * 2, 12 - actionLift, 1, 1, '#78a85e');
    } else if (activity === 'eating') {
      mark(hand, 12, 4, 3, '#e7d7a4'); mark(hand + side, 10 - actionLift, 1, 2, wood);
      mark(hand + side * 2, 9 - actionLift, 2, 2, '#e8bf62');
    } else if (activity === 'drinking') {
      mark(hand, 11 - actionLift, 3, 4, '#8fc5d0'); mark(hand + side, 10 - actionLift, 2, 1, metal);
    } else if (activity === 'writing') {
      mark(hand, 12, 5, 4, '#e7d7a4'); mark(hand + side, 10 - actionLift, 1, 4, wood);
      mark(hand + side * 2, 13, 2, 1, '#6d86a1');
    } else if (activity === 'painting') {
      mark(4, 12, 6, 5, '#e7d7a4'); mark(5, 13, 4, 1, '#735647');
      mark(hand, 9 - actionLift, 1, 7, wood); mark(hand + side, 8 - actionLift, 2, 2, '#e87570');
      mark(hand + side * 2, 8 - actionLift, 1, 1, '#78a85e');
    } else if (activity === 'repairing') {
      mark(hand, 10 - actionLift, 1, 7, wood); mark(hand - side, 9 - actionLift, 4, 2, metal);
      mark(hand + side * 2, 14, 3, 2, '#d7b475');
    } else if (activity === 'cleaning') {
      mark(hand, 8 - actionLift, 1, 9, wood); mark(hand + side, 7 - actionLift, 3, 2, metal);
    } else if (activity === 'healing') {
      // A small satchel and alternating pulse make clinic work readable while
      // keeping the resident's silhouette intact at the native pixel scale.
      mark(hand, 11 - actionLift, 3, 4, '#e7d7a4'); mark(hand + side, 10 - actionLift, 2, 2, '#e87570');
      mark(hand + side * 2, 8 - pulse, 2, 2, '#fff0c2');
      mark(6, 5 - actionLift / 3, 4, 1, '#e87570');
    } else if (activity === 'animalCare') {
      // Small feed pouch and a few kernels suggest tending livestock without
      // tying the pose to any particular animal sprite or world asset.
      mark(hand, 12, 4, 4, '#9b6b48'); mark(hand + 1, 11, 2, 2, '#d8b75f');
      mark(hand + side * 3, 15 + actionLift, 1, 1, '#e8bf62');
    } else if (activity === 'sewing') {
      mark(5, 13, 6, 3, '#b48bc3'); mark(hand + side, 10 - actionLift, 1, 5, metal);
      mark(hand + side * 2, 10 - actionLift, 2, 1, '#e87570');
    } else if (activity === 'playing') {
      // A compact instrument silhouette keeps music readable without introducing
      // a dependency on an image asset: the hands alternate around the body.
      const playingShift = pulse * 1.5;
      mark(5 - playingShift, 11, 2, 5, wood); mark(8 + side * 2, 10 - playingShift, 2, 5, prop);
      mark(4, 15, 8, 1, wood); mark(6, 14, 1, 2, metal);
    } else if (activity === 'exploring') {
      mark(hand, 12, 4, 4, '#8ca76d'); mark(hand + side, 10, 2, 2, '#d7b475');
    } else if (activity === 'resting' || activity === 'sleeping') {
      mark(5, 14, 6, 2, '#b7a9d2'); mark(6 + pulse, 13, 2, 1, '#e3d5ee');
      if (activity === 'sleeping' && cycle > 0.05) {
        // A gently cycling Z cue separates actual sleep from an awake rest pose.
        const sleepRise = actionLift / 1.5;
        mark(12 + pulse, 4 - sleepRise, 3, 1, '#d7cbe8');
        mark(14 + pulse, 5 - sleepRise, 1, 1, '#d7cbe8');
        mark(12 + pulse, 6 - sleepRise, 3, 1, '#d7cbe8');
      }
    }

    // Tiny phase-driven feedback makes repeated work read as an action loop,
    // without changing the resident's state or introducing timed simulation.
    // Crop tending gets a continuous seed/leaf cue between the crisp beat accents:
    // it rises and settles over a full cycle instead of appearing only on a frame.
    if (activity === 'planting' || activity === 'digging') {
      const leafLift = Math.sin(cycle * Math.PI / 2) * 1.2;
      const leafDrift = Math.sin(cycle * Math.PI) * 0.7;
      const leafX = hand + side * (activity === 'planting' ? 3 : 2) + leafDrift;
      const leafY = 9 - leafLift;
      ctx.globalAlpha *= 0.45 + pulse * 0.45;
      mark(leafX, leafY, 2, 1, activity === 'planting' ? '#b8d979' : '#9b6b48');
      mark(leafX + side, leafY - 1, 1, 1, activity === 'planting' ? '#78a85e' : '#d8b75f');
    } else if (activity === 'harvesting' || activity === 'gathering' || activity === 'collecting') {
      const leafLift = Math.sin(cycle * Math.PI / 2) * 1.2;
      const leafDrift = Math.sin(cycle * Math.PI) * 0.7;
      const leafX = hand + side * 4 + leafDrift;
      const leafY = 9 - leafLift;
      ctx.globalAlpha *= 0.45 + pulse * 0.45;
      mark(leafX, leafY, 2, 1, '#e8bf62');
      mark(leafX + side, leafY - 1, 1, 1, '#78a85e');
    }
    if (phase === 1 || phase === 3) {
      if (activity === 'fishing') {
        mark(hand + side * 3, 12 + phase % 2, 1, 1, '#d8f3f4');
      } else if (activity === 'watering') {
        mark(far + side, 14 + (phase === 1 ? 0 : 2), 1, 1, '#bfe8ee');
      } else if (activity === 'chopping' || activity === 'mining') {
        mark(hand - side * 2, 5 + (phase === 1 ? 0 : 2), 1, 1, '#f4d66f');
        mark(hand - side * 4, 7, 1, 1, '#e8d8b8');
      } else if (activity === 'digging') {
        mark(hand + side * 3, 13 + (phase === 1 ? 0 : 1), 2, 1, '#d8b75f');
        mark(hand + side * 4, 15, 1, 1, '#9b6b48');
      } else if (activity === 'cooking') {
        mark(5 + phase, 10, 1, 1, '#f2d17b');
      } else if (activity === 'sewing') {
        mark(hand + side * 2, 9, 1, 1, '#fff0c2');
      } else if (activity === 'dancing') {
        mark(2 + (phase === 1 ? 0 : 2), 5, 1, 1, '#f3d66b');
        mark(13 - (phase === 3 ? 0 : 2), 7, 1, 1, '#e87570');
      } else if (activity === 'meditating') {
        mark(7, 3 + (phase === 1 ? 0 : 1), 2, 1, '#e3d5ee');
      } else if (activity === 'swimming') {
        mark(4 + phase, 10, 1, 1, '#bfe8ee'); mark(12 - phase, 15, 1, 1, '#78c7db');
      }
    }
    ctx.restore();
  }

  const itemIdentifierFields = ['itemId', 'itemType', 'kind', 'slug', 'code', 'resource', 'product', 'material', 'type', 'key'];

  function carriedItemText(value, depth) {
    if (value == null || depth >= 4) return '';
    if (typeof value !== 'object') return String(value);
    // Item adapters may wrap a payload (for example { item: { id: 'fish' } })
    // or expose a display-only id/name beside the object. Keep this renderer
    // tolerant of those shapes without traversing inventories. Prefer stable item
    // identifiers over labels: a translated/display name can be stale while the
    // identifier still tells the prop classifier exactly what is being carried.
    for (const field of itemIdentifierFields) {
      const candidate = safeOption(value, field);
      if (candidate == null || candidate === '') continue;
      const text = typeof candidate === 'object'
        ? carriedItemText(candidate, depth + 1)
        : safeString(candidate, '');
      // State bridges often put a generic discriminator such as
      // { type: 'resource', name: 'fish' } beside the useful item identity. Do
      // not let that wrapper token hide the later item name/id fallback.
      if (text && !isGenericItemLabel(text)) return text;
    }
    // Human-readable aliases remain useful when an older snapshot has no stable
    // item identifier. Keep generic database `id` last so a numeric row id never
    // hides a usable display name, while a string id still works as a fallback.
    for (const field of carriedItemAliasFields) {
      const candidate = safeOption(value, field);
      if (candidate == null || candidate === '') continue;
      const text = typeof candidate === 'object'
        ? carriedItemText(candidate, depth + 1)
        : safeString(candidate, '');
      if (text && !isGenericItemLabel(text)) return text;
    }
    return '';
  }

  const genericItemLabels = new Set([
    'resource', 'resource item', 'resource record', 'item', 'item record', 'carried item', 'held item',
    'inventory item', 'object', 'object record', 'prop', 'thing', 'unknown', 'unknown item',
    'generic', 'generic item', 'inventory', 'material', 'material item',
    '资源', '资源记录', '物品', '物品记录', '随身物品', '手持物品', '背包物品', '道具', '未知', '未知物品'
  ]);

  function isGenericItemLabel(value) {
    const key = String(value == null ? '' : value).trim().toLowerCase().replace(/[\s_-]+/g, ' ');
    return genericItemLabels.has(key);
  }

  function carriedItemFor(resident) {
    if (!resident || typeof resident !== 'object') return null;
    const fields = carriedItemFields;
    const unwrap = (value, depth) => {
      if (value == null || value === '' || depth > 3) return null;
      if (typeof value !== 'object') return value;
      const label = carriedItemText(value, depth);
      if (label) return value;
      for (const field of fields) {
        const nestedValue = safeOption(value, field);
        if (nestedValue == null || nestedValue === '') continue;
        const nested = unwrap(nestedValue, depth + 1);
        if (nested) return nested;
      }
      return null;
    };
    for (const field of fields) {
      const rawValue = safeOption(resident, field);
      const value = unwrap(rawValue, 0);
      if (value) return value;
    }
    // State adapters commonly keep the currently held item beside activity in a
    // snapshot. Read only the known state nodes; never walk arbitrary inventory data.
    for (const field of stateAdapterFields) {
      const state = safeOption(resident, field);
      if (!state || typeof state !== 'object') continue;
      for (const itemField of fields) {
        const value = unwrap(safeOption(state, itemField), 0);
        if (value) return value;
      }
    }
    return null;
  }
  function drawCarriedItem(ctx, resident, dir, rect, frame, carriedValue, movementBlend, itemBlend) {
    if (!resident || typeof resident !== 'object') return;
    // The caller may provide the already-normalized item snapshot. Keeping the
    // fallback preserves this helper's defensive behavior while drawResident can
    // keep every visual layer on the same state read when adapters expose live
    // getters or update between render passes.
    const value = carriedValue === undefined ? carriedItemFor(resident) : carriedValue;
    if (!value) return;
    const label = carriedItemText(value, 0);
    if (!label) return;
    const item = label.toLowerCase().trim();
    let kind = '';
    let variant = '';
    if (/鱼|fish/.test(item)) kind = 'fish';
    else if (/蘑菇|菌菇|mushroom|fungus/.test(item)) { kind = 'produce'; variant = 'mushroom'; }
    else if (/浆果|莓果|berry|berries/.test(item)) { kind = 'produce'; variant = 'berry'; }
    else if (/豆荚|四季豆|豆角|green\s*beans?|\bbeans?\b/.test(item)) { kind = 'produce'; variant = 'beans'; }
    else if (/韧草|fiber|fibre/.test(item)) { kind = 'produce'; variant = 'fiber'; }
    else if (/turnip_seed|芜菁种子/.test(item)) { kind = 'produce'; variant = 'turnipSeed'; }
    else if (/bean_seed|豆种/.test(item)) { kind = 'produce'; variant = 'beanSeed'; }
    else if (/香草|药草|herb|mint/.test(item)) { kind = 'produce'; variant = 'herb'; }
    else if (/种子|seed/.test(item)) { kind = 'produce'; variant = 'seed'; }
    else if (/向日葵|sunflower/.test(item)) { kind = 'produce'; variant = 'sunflower'; }
    else if (/郁金香|tulip/.test(item)) { kind = 'produce'; variant = 'tulip'; }
    else if (/花|flower|blossom/.test(item)) { kind = 'produce'; variant = 'flower'; }
    else if (/苹果|apple/.test(item)) { kind = 'produce'; variant = 'apple'; }
    else if (/胡萝卜|carrot/.test(item)) { kind = 'produce'; variant = 'carrot'; }
    else if (/小麦|麦穗|wheat/.test(item)) { kind = 'produce'; variant = 'wheat'; }
    else if (/番茄|西红柿|tomato/.test(item)) { kind = 'produce'; variant = 'tomato'; }
    else if (/土豆|马铃薯|potato/.test(item)) { kind = 'produce'; variant = 'potato'; }
    else if (/玉米|corn/.test(item)) { kind = 'produce'; variant = 'corn'; }
    else if (/萝卜|turnip/.test(item)) { kind = 'produce'; variant = 'turnip'; }
    else if (/茶叶|茶包|tea/.test(item)) { kind = 'produce'; variant = 'tea'; }
    else if (/南瓜|pumpkin/.test(item)) { kind = 'produce'; variant = 'pumpkin'; }
    else if (/葡萄|grape/.test(item)) { kind = 'produce'; variant = 'grape'; }
    else if (/桃子|桃|peach/.test(item)) { kind = 'produce'; variant = 'peach'; }
    else if (/洋葱|onion/.test(item)) { kind = 'produce'; variant = 'onion'; }
    else if (/生菜|莴苣|lettuce/.test(item)) { kind = 'produce'; variant = 'lettuce'; }
    else if (/茄子|eggplant|aubergine/.test(item)) { kind = 'produce'; variant = 'eggplant'; }
    else if (/黄瓜|cucumber/.test(item)) { kind = 'produce'; variant = 'cucumber'; }
    else if (/辣椒|chili|pepper/.test(item)) { kind = 'produce'; variant = 'pepper'; }
    else if (/柠檬|lemon/.test(item)) { kind = 'produce'; variant = 'lemon'; }
    // Check tool silhouettes before their material words. Composite labels such as
    // "木斧" or "stone pickaxe" should still read as usable tools, not raw wood/ore.
    else if (/水壶|喷壶|watering[_\s]*can/.test(item)) { kind = 'tool'; variant = 'wateringCan'; }
    else if (/鱼竿|钓竿|渔竿|fishing[_\s]*rod|wooden[_\s]*rod|\brod\b/.test(item)) { kind = 'tool'; variant = 'rod'; }
    else if (/提灯|lantern/.test(item)) { kind = 'tool'; variant = 'lantern'; }
    else if (/斧|axe/.test(item)) { kind = 'tool'; variant = 'axe'; }
    else if (/镐|pick/.test(item)) { kind = 'tool'; variant = 'pick'; }
    else if (/锄|hoe/.test(item)) { kind = 'tool'; variant = 'hoe'; }
    else if (/铲|shovel/.test(item)) { kind = 'tool'; variant = 'shovel'; }
    else if (/工具|tool/.test(item)) kind = 'tool';
    else if (/木板|plank|板材/.test(item)) { kind = 'wood'; variant = 'plank'; }
    else if (/木|柴|wood|log/.test(item)) kind = 'wood';
    else if (/书|信|book|note/.test(item)) kind = 'book';
    else if (/贝壳|shell/.test(item)) kind = 'shell';
    else if (/煤|coal/.test(item)) { kind = 'stone'; variant = 'coal'; }
    else if (/铜矿|铜锭|copper/.test(item)) { kind = 'stone'; variant = 'copper'; }
    else if (/矿砂|ore/.test(item)) { kind = 'stone'; variant = 'ore'; }
    else if (/宝石|水晶|gem|crystal/.test(item)) { kind = 'stone'; variant = 'gem'; }
    else if (/矿|石|ore|stone/.test(item)) kind = 'stone';
    else if (/水|药|瓶|drink|potion/.test(item)) kind = 'bottle';
    else if (/篮|筐|basket/.test(item)) kind = 'basket';
    else if (/针|线|缝|needle|thread/.test(item)) kind = 'sewing';
    else if (/布料|织物|布匹|fabric|cloth|textile/.test(item)) { kind = 'fabric'; variant = 'cloth'; }
    else if (/羊毛|wool/.test(item)) { kind = 'fabric'; variant = 'wool'; }
    else if (/棉花|棉絮|cotton/.test(item)) { kind = 'fabric'; variant = 'cotton'; }
    else if (/陶器|陶杯|陶罐|陶碗|陶土|制陶|陶艺|pottery|ceramic|clay\s*(?:pot|cup|bowl)?/.test(item)) { kind = 'pottery'; variant = /杯|cup/.test(item) ? 'cup' : /碗|bowl/.test(item) ? 'bowl' : 'pot'; }
    else if (/面包|bread/.test(item)) { kind = 'food'; variant = 'bread'; }
    else if (/家常餐|套餐|熟食|meal/.test(item)) { kind = 'food'; variant = 'meal'; }
    else if (/蜂蜜|奶酪|cheese|honey/.test(item)) { kind = 'food'; variant = 'jar'; }
    else if (/鸡蛋|鸭蛋|egg/.test(item)) { kind = 'food'; variant = 'egg'; }
    else if (/牛奶|羊奶|奶瓶|milk/.test(item)) { kind = 'food'; variant = 'milk'; }
    else if (/食物|菜肴|food|meal/.test(item)) kind = 'food';
    else return;

    // Carried props belong to the same interpolated pose as the resident. A
    // small gait-synced bob keeps a basket, tool, or fish from looking pinned to
    // the torso while the caller moves the resident between logical pixels.
    const motion = finiteNumber(frame, NaN);
    const rawMovementBlend = finiteNumber(movementBlend, NaN);
    const gaitEnvelope = Number.isFinite(rawMovementBlend)
      ? Math.max(0, Math.min(1, rawMovementBlend))
      : 1;
    const itemBob = Number.isFinite(motion)
      ? Math.sin(loopPhase(motion) * Math.PI / 2) * 0.35 * gaitEnvelope
      : 0;
    // Props inherit a restrained wrist roll from the same distance-driven gait
    // as the body. Pivot around the prop's center so it stays in the resident's
    // hand instead of orbiting the sprite; the 4→0 seam remains smooth and a
    // fully stopped resident returns exactly to the neutral carry pose.
    const itemRoll = Number.isFinite(motion)
      ? Math.sin(loopPhase(motion) * Math.PI / 2) * 0.055 * gaitEnvelope
      : 0;
    ctx.save();
    const taskEnvelopeValue = finiteNumber(itemBlend, NaN);
    const taskEnvelope = Number.isFinite(taskEnvelopeValue)
      ? Math.max(0, Math.min(1, taskEnvelopeValue))
      : 1;
    const inheritedAlpha = typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha)
      ? Math.max(0, Math.min(1, ctx.globalAlpha))
      : 1;
    ctx.globalAlpha = inheritedAlpha * taskEnvelope;
    ctx.translate(0, itemBob);

    // A tiny held prop is independent of the activity pose; state owners can
    // expose an inventory item without adding another behavior rule here.
    const x = actionSideFor(dir) < 0 ? 2 : 11;
    const y = 13;
    ctx.translate(x + 3, y + 2);
    ctx.rotate(itemRoll);
    ctx.translate(-(x + 3), -(y + 2));
    if (kind === 'fish') {
      // Layered side-profile river fish: forked tail, dorsal fin, bright belly,
      // and a single eye stay legible at the tiny carried-prop scale.
      rect(x, y + 1, 2, 1, '#5c9fb2'); rect(x +  1, y, 3, 3, '#78c7db');
      rect(x + 2, y + 1, 3, 2, '#91d5df'); rect(x + 2, y + 2, 2, 1, '#e9d29a');
      rect(x + 4, y + 1, 2, 1, '#78c7db'); rect(x + 5, y, 1, 1, '#5c9fb2');
      rect(x + 2, y + 1, 1, 1, '#3b4947'); rect(x + 3, y, 1, 1, '#5c9fb2');
    } else if (kind === 'produce') {
      if (variant === 'seed' || variant === 'turnipSeed' || variant === 'beanSeed') {
        // Stable crop IDs should remain recognizable even at the tiny hand-held
        // scale: turnip seed is a pale packet with a purple root mark, while bean
        // seed keeps its green sprout silhouette.
        if (variant === 'turnipSeed') {
          rect(x + 1, y + 1, 4, 4, '#eee2d1'); rect(x + 2, y, 2, 1, '#d4c2a8');
          rect(x + 2, y + 2, 2, 1, '#aa7897'); rect(x + 3, y + 3, 1, 1, '#8f6685');
          rect(x + 2, y + 4, 2, 1, '#b7d18a');
        } else if (variant === 'beanSeed') {
          rect(x + 1, y + 1, 3, 2, '#718c4d'); rect(x + 2, y, 1, 1, '#d5b16e');
          rect(x + 4, y + 2, 1, 2, '#9ac477'); rect(x + 3, y + 3, 2, 1, '#66894d');
          rect(x + 1, y + 3, 2, 1, '#b58a52');
        } else {
          rect(x + 1, y + 1, 3, 3, '#8e6541'); rect(x + 2, y, 2, 1, '#d5b16e');
          rect(x + 2, y + 2, 1, 1, '#ead39a');
        }
      } else if (variant === 'mushroom') {
        rect(x + 2, y + 2, 2, 2, '#ead9b4'); rect(x, y + 1, 6, 2, '#b66d55');
        rect(x + 1, y, 4, 1, '#cf8867'); rect(x + 2, y + 1, 1, 1, '#fff0cf');
      } else if (variant === 'berry') {
        rect(x + 1, y + 1, 2, 2, '#9b526d'); rect(x + 3, y + 2, 2, 2, '#bf6478');
        rect(x + 2, y, 2, 1, '#78a85e'); rect(x + 1, y + 2, 1, 1, '#eaa1a5');
      } else if (variant === 'beans') {
        rect(x + 1, y + 1, 4, 1, '#78a85e'); rect(x, y + 2, 5, 1, '#9ac477');
        rect(x + 1, y + 3, 4, 1, '#66894d'); rect(x + 2, y, 1, 1, '#d5b16e');
      } else if (variant === 'fiber') {
        rect(x + 2, y, 1, 5, '#6f9a57'); rect(x, y + 1, 2, 3, '#8db96b');
        rect(x + 3, y + 1, 2, 3, '#a3c77a'); rect(x + 1, y + 4, 3, 1, '#5d834b');
      } else if (variant === 'herb') {
        rect(x + 2, y + 1, 1, 4, '#5f8e4d'); rect(x, y + 1, 2, 2, '#8fbb72');
        rect(x + 3, y, 2, 2, '#a5ca7c');
      } else if (variant === 'flower') {
        rect(x + 2, y + 1, 1, 3, '#5f8e4d'); rect(x + 1, y, 1, 1, '#e78b91');
        rect(x + 3, y, 1, 1, '#e78b91'); rect(x + 2, y - 1, 1, 1, '#f3d66b');
      } else if (variant === 'sunflower') {
        rect(x + 2, y + 1, 1, 4, '#5f8e4d'); rect(x, y, 2, 2, '#e8bf62');
        rect(x + 3, y, 2, 2, '#e8bf62'); rect(x + 1, y - 1, 3, 1, '#f3d66b');
        rect(x + 2, y, 1, 1, '#76513b');
      } else if (variant === 'tulip') {
        rect(x + 2, y + 1, 1, 4, '#5f8e4d'); rect(x + 1, y - 1, 3, 2, '#d97887');
        rect(x, y, 2, 1, '#e78b91'); rect(x + 3, y, 2, 1, '#c96b7c');
        rect(x + 1, y + 2, 1, 1, '#78a85e');
      } else if (variant === 'apple') {
        rect(x + 1, y + 1, 3, 3, '#d86d55'); rect(x + 2, y, 1, 1, '#6b4935'); rect(x + 3, y, 2, 1, '#78a85e');
      } else if (variant === 'carrot') {
        rect(x + 1, y + 1, 3, 2, '#e58b52'); rect(x + 2, y + 3, 2, 1, '#d87543'); rect(x + 2, y, 1, 1, '#78a85e');
      } else if (variant === 'wheat') {
        rect(x + 2, y, 1, 4, '#b38b4b'); rect(x + 1, y, 1, 2, '#e5c66c'); rect(x + 3, y + 1, 1, 2, '#e5c66c');
      } else if (variant === 'tomato') {
        rect(x + 1, y + 1, 4, 3, '#d76555'); rect(x + 2, y, 2, 1, '#78a85e'); rect(x, y + 2, 1, 1, '#d76555');
      } else if (variant === 'potato') {
        rect(x + 1, y + 1, 4, 3, '#c89658'); rect(x + 2, y + 2, 1, 1, '#8d6545'); rect(x + 4, y + 1, 1, 1, '#ead39a');
      } else if (variant === 'corn') {
        rect(x + 1, y, 3, 5, '#e3c34f'); rect(x, y + 2, 2, 2, '#6d9b55'); rect(x + 4, y + 1, 2, 3, '#78a85e');
      } else if (variant === 'turnip') {
        rect(x + 1, y + 1, 4, 3, '#eee2d1'); rect(x + 2, y + 4, 2, 1, '#ad7f9d'); rect(x + 2, y, 2, 1, '#78a85e');
      } else if (variant === 'tea') {
        rect(x + 1, y + 1, 4, 4, '#a9c77a'); rect(x + 2, y, 2, 2, '#d6e0a2'); rect(x + 2, y + 2, 1, 2, '#6e9855');
      } else if (variant === 'pumpkin') {
        rect(x + 1, y + 1, 4, 4, '#df8b43'); rect(x + 2, y, 2, 1, '#e8a354');
        rect(x + 2, y + 1, 1, 4, '#f2bf70'); rect(x + 2, y, 2, 1, '#66894d');
      } else if (variant === 'grape') {
        rect(x + 1, y, 3, 2, '#71558e'); rect(x, y + 2, 3, 2, '#8b659c'); rect(x + 3, y + 2, 2, 2, '#684f83');
        rect(x + 2, y - 1, 2, 1, '#78a85e');
      } else if (variant === 'peach') {
        rect(x + 1, y + 1, 4, 3, '#e99178'); rect(x + 2, y, 2, 2, '#f2b08e'); rect(x + 2, y, 1, 1, '#76513b');
      } else if (variant === 'onion') {
        rect(x + 1, y + 1, 4, 3, '#b58caf'); rect(x + 2, y, 2, 2, '#d7bbd1'); rect(x + 2, y + 4, 2, 1, '#8b6b88');
      } else if (variant === 'lettuce') {
        rect(x + 1, y + 1, 4, 4, '#78a85e'); rect(x, y + 2, 2, 2, '#9cc879'); rect(x + 2, y, 3, 2, '#b5d48c');
      } else if (variant === 'eggplant') {
        rect(x + 1, y + 1, 4, 3, '#71558e'); rect(x + 3, y + 3, 2, 2, '#5d4779'); rect(x + 1, y, 3, 1, '#78a85e');
      } else if (variant === 'cucumber') {
        rect(x + 1, y + 1, 4, 4, '#59875c'); rect(x + 2, y, 2, 1, '#83ad68'); rect(x + 2, y + 2, 2, 1, '#9abf76');
      } else if (variant === 'pepper') {
        rect(x + 1, y + 1, 4, 3, '#d85f4e'); rect(x + 2, y, 2, 1, '#78a85e'); rect(x + 2, y + 4, 2, 1, '#bd5148');
      } else if (variant === 'lemon') {
        rect(x + 1, y + 1, 4, 3, '#e9d15c'); rect(x, y + 2, 1, 1, '#f2df7d'); rect(x + 5, y + 2, 1, 1, '#d5bc4b'); rect(x + 2, y, 2, 1, '#78a85e');
      } else {
        rect(x + 1, y, 3, 3, '#e8bf62'); rect(x + 2, y - 1, 2, 1, '#78a85e');
      }
    } else if (kind === 'wood') {
      if (variant === 'plank') {
        rect(x, y + 1, 5, 3, '#a9774d'); rect(x + 1, y + 2, 3, 1, '#d6ae76');
        rect(x + 4, y + 1, 1, 3, '#8b5c40');
      } else {
        // A short cut log reads differently from flat lumber: bark bands frame
        // a pale end-grain face, while the silhouette remains legible at 6px.
        rect(x, y + 1, 5, 3, '#8c5d40'); rect(x + 1, y, 4, 1, '#b57c51');
        rect(x + 1, y + 1, 3, 2, '#c58a5c'); rect(x + 2, y + 1, 2, 2, '#e1b47c');
        rect(x + 1, y + 3, 4, 1, '#704a37'); rect(x + 2, y + 2, 1, 1, '#a56e49');
      }
    } else if (kind === 'book') {
      rect(x, y, 5, 4, '#e7d7a4'); rect(x + 2, y, 1, 4, '#735647');
    } else if (kind === 'stone') {
      if (variant === 'gem') { rect(x + 1, y, 3, 1, '#b9e7e1'); rect(x, y + 1, 5, 2, '#65b9af'); rect(x + 1, y + 3, 3, 1, '#438e91'); rect(x + 2, y + 1, 1, 1, '#e1fff0'); }
      else if (variant === 'coal') { rect(x + 1, y, 3, 1, '#4b4d50'); rect(x, y + 1, 5, 2, '#292d31'); rect(x + 1, y + 3, 3, 1, '#55595b'); }
      else if (variant === 'copper') { rect(x + 1, y, 3, 1, '#e0a36e'); rect(x, y + 1, 5, 2, '#ae6848'); rect(x + 1, y + 3, 3, 1, '#d58b5d'); }
      else if (variant === 'ore') { rect(x + 1, y, 3, 1, '#788996'); rect(x, y + 1, 5, 2, '#586c79'); rect(x + 1, y + 3, 3, 1, '#82939c'); rect(x + 2, y + 1, 1, 1, '#c2a875'); }
      else {
        // Plain stone uses a cool, angular chipped silhouette; the pale fracture
        // marks distinguish it from ore's warmer vein without needing a label.
        rect(x + 1, y, 3, 1, '#aeb9bf'); rect(x, y + 1, 5, 2, '#7f9099');
        rect(x + 1, y + 3, 3, 1, '#687982'); rect(x + 1, y + 1, 2, 1, '#d1d8d8');
        rect(x + 4, y + 2, 1, 1, '#53646c'); rect(x + 2, y + 3, 1, 1, '#aeb9bf');
      }
    } else if (kind === 'shell') {
      rect(x + 1, y + 1, 4, 3, '#f1d3ad'); rect(x + 2, y, 2, 1, '#fff0d5');
      rect(x + 2, y + 2, 1, 2, '#d99891'); rect(x + 4, y + 2, 1, 2, '#d99891');
    } else if (kind === 'bottle') {
      rect(x + 1, y + 1, 4, 4, '#78c7db'); rect(x + 2, y, 2, 1, '#d8e8ee');
      rect(x + 2, y - 1, 2, 1, '#6d86a1'); rect(x + 2, y + 2, 2, 1, '#bfe8ee');
    } else if (kind === 'tool') {
      // Distinct silhouettes help the same activity read correctly when the
      // resident is carrying a tool between work spots.
      if (variant === 'rod') {
        rect(x + 2, y - 3, 1, 8, '#76513b'); rect(x + 1, y - 3, 2, 1, '#a77b50');
        rect(x + 3, y - 2, 3, 1, '#6e9eaf');
        rect(x + 5, y - 1, 1, 1, '#d7eee8');
      } else if (variant === 'wateringCan') {
        rect(x, y + 1, 4, 4, '#7196a0'); rect(x + 1, y, 2, 1, '#a8c8c5');
        rect(x + 4, y + 2, 2, 1, '#7196a0'); rect(x - 1, y + 2, 1, 2, '#a8c8c5');
      } else if (variant === 'lantern') {
        rect(x + 1, y + 1, 4, 4, '#c78c48'); rect(x + 2, y + 2, 2, 2, '#f3d66b');
        rect(x + 2, y, 2, 1, '#5b5144'); rect(x + 1, y + 5, 4, 1, '#5b5144');
      } else if (variant === 'axe') {
        rect(x + 2, y, 1, 6, '#8a6042'); rect(x + 1, y, 4, 2, '#c9d0d5'); rect(x + 1, y, 1, 2, '#8998a4');
      } else if (variant === 'pick') {
        rect(x + 2, y + 1, 1, 5, '#8a6042'); rect(x, y, 5, 1, '#c9d0d5');
        rect(x, y + 1, 1, 1, '#8998a4'); rect(x + 4, y + 1, 1, 1, '#8998a4');
      } else if (variant === 'hoe' || variant === 'shovel') {
        rect(x + 2, y + 1, 1, 5, '#8a6042'); rect(x, y, 5, 1, variant === 'hoe' ? '#aab6b5' : '#c9d0d5');
        if (variant === 'shovel') rect(x + 1, y - 1, 3, 1, '#c9d0d5');
      } else {
        rect(x + 2, y, 1, 5, '#8a6042'); rect(x, y, 1, 2, '#c9d0d5'); rect(x + 1, y, 3, 1, '#c9d0d5');
      }
    } else if (kind === 'basket') {
      rect(x, y + 1, 5, 3, '#b88655'); rect(x + 1, y, 3, 1, '#80563b'); rect(x + 1, y + 2, 1, 1, '#e8bf62'); rect(x + 3, y + 2, 1, 1, '#78a85e');
    } else if (kind === 'sewing') {
      rect(x, y + 1, 5, 3, '#b48bc3'); rect(x + 2, y, 1, 3, '#c9d0b5'); rect(x + 3, y, 2, 1, '#e87570');
    } else if (kind === 'fabric') {
      // Folded cloth, fluffy wool, and raw cotton have distinct silhouettes.
      if (variant === 'wool') {
        rect(x + 1, y + 1, 4, 4, '#eee7dc'); rect(x, y + 2, 2, 2, '#d7d1c8');
        rect(x + 2, y, 2, 1, '#fffaf0'); rect(x + 4, y + 3, 2, 2, '#e5ded4');
      } else if (variant === 'cotton') {
        rect(x + 1, y + 2, 4, 3, '#fff8e9'); rect(x + 2, y, 3, 3, '#f3ead9');
        rect(x, y + 3, 2, 2, '#fffdf4'); rect(x + 4, y + 1, 2, 2, '#fffdf4');
        rect(x + 3, y + 4, 1, 2, '#789c62');
      } else {
        rect(x, y + 2, 5, 3, '#b48bc3'); rect(x + 1, y + 1, 5, 3, '#d7c1d9');
        rect(x + 2, y + 2, 3, 1, '#f0dcec'); rect(x + 4, y + 1, 2, 1, '#9c78a8');
      }
    } else if (kind === 'pottery') {
      // Cup, bowl, and storage pot keep the handmade silhouette readable.
      if (variant === 'cup') {
        rect(x + 1, y, 4, 1, '#e1c69c'); rect(x + 1, y + 1, 4, 4, '#bd8268');
        rect(x + 2, y + 1, 2, 1, '#704e43'); rect(x + 5, y + 2, 2, 2, '#bd8268');
        rect(x + 2, y + 4, 2, 1, '#e0aa85');
      } else if (variant === 'bowl') {
        rect(x, y + 1, 6, 1, '#d9b88b'); rect(x + 1, y + 2, 4, 2, '#bd8268');
        rect(x + 2, y + 4, 2, 1, '#a96958'); rect(x + 1, y + 2, 1, 1, '#e0aa85');
      } else {
        rect(x + 1, y, 4, 1, '#d9b88b'); rect(x, y + 1, 6, 3, '#bd8268');
        rect(x + 1, y + 4, 4, 1, '#a96958'); rect(x + 1, y + 2, 1, 1, '#e8c5a0');
        rect(x + 4, y + 1, 1, 2, '#e0aa85');
      }
    } else if (kind === 'food') {
      if (variant === 'egg') {
        rect(x + 1, y + 1, 4, 4, '#efe5cb'); rect(x + 2, y, 2, 1, '#fff7df');
        rect(x + 2, y + 2, 1, 1, '#d7c9aa');
      } else if (variant === 'milk') {
        rect(x + 1, y + 1, 4, 4, '#e9f1e8'); rect(x + 2, y, 2, 1, '#c7d8df');
        rect(x + 2, y + 2, 2, 1, '#78c7db'); rect(x + 2, y + 4, 2, 1, '#fffdf4');
      } else if (variant === 'meal') {
        // A compact bowl with a warm center makes the town's crafted meal ID
        // distinct from bread, fruit, and the generic food fallback.
        rect(x, y + 2, 6, 2, '#b9784c'); rect(x + 1, y + 1, 4, 2, '#e8d39b');
        rect(x + 2, y, 2, 2, '#78a85e'); rect(x + 3, y + 2, 1, 1, '#d86d55');
        rect(x + 1, y + 4, 4, 1, '#8d5941');
      } else {
        rect(x, y + 2, 5, 2, '#e7d7a4'); rect(x + 1, y, 3, 2, variant === 'bread' ? '#cf8a4e' : '#e58b62'); rect(x + 2, y - 1, 1, 1, '#78a85e');
      }
    } else {
      rect(x + 1, y, 3, 4, '#78c7db'); rect(x + 2, y - 1, 1, 1, '#c9d0b5'); rect(x + 2, y + 1, 1, 2, '#d8e8ee');
    }
    ctx.restore();
  }

  function drawActionEffects(ctx, activity, dir, frame, rect) {
    if (!activity) return;
    const cycle = loopPhase(frame);
    const wave = (Math.sin(cycle * Math.PI / 2) + 1) / 2;
    const pulse = Math.sin(cycle * Math.PI / 2);
    const side = actionSideFor(dir);
    // Effects are often drawn inside drawResident's activity transition envelope.
    // Preserve that inherited opacity when each crisp pixel temporarily saves its
    // own local alpha; otherwise sparks, water drops, and sleep cues would remain
    // fully visible after the pose and tool had already faded out.
    const inheritedAlpha = typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha)
      ? Math.max(0, Math.min(1, ctx.globalAlpha))
      : 1;
    const mark = (x, y, color, size, alpha) => {
      ctx.save();
      const effectAlpha = alpha == null ? 1 : alpha;
      ctx.globalAlpha = inheritedAlpha * effectAlpha;
      rect(x, y, size || 1, size || 1, color);
      ctx.restore();
    };
    // Feedback is phase-driven rather than tied to integer frame boundaries. The
    // accents remain crisp rectangles, but their positions/opacity ease through
    // the whole four-beat loop so a 60fps caller never sees a sparkle teleport.
    if (activity === 'fishing') {
      mark(14 + side * (1 + wave * 2), 10.5 + wave * 1.5, '#bfe8ee', 1, .35 + wave * .45);
      mark(13 + side * (2.2 + wave * 1.5), 13.5 - wave, '#78c7db', 1, .28 + wave * .4);
    } else if (activity === 'chopping' || activity === 'mining') {
      const lift = (1 - Math.cos(cycle * Math.PI / 2)) * 1.5;
      const impact = Math.pow((1 + Math.cos(cycle * Math.PI / 2)) / 2, 2);
      const arc = Math.sin(cycle * Math.PI / 2);
      // Chip sparks fan with the same alternating tool arc, then settle back
      // to their exact starting pixels at the four-beat loop seam.
      const arcX = arc * side * 0.8;
      mark(14 + side * (1.2 + wave) + arcX, 5 + lift, '#f4d66f', 1, .2 + wave * .42);
      mark(15 + side * (2 + wave) + arcX * 1.35, 7 + lift * .7 - impact * 0.6, '#e8d8b8', 1, .14 + wave * .36);
      mark(13 + side * (1 + wave) - arcX * 0.45, 8 + lift * 0.45, activity === 'chopping' ? '#b88655' : '#91a8a0', 1, .12 + impact * .38);
      mark(15 + side * (2.5 + wave) + arcX, 4 + lift * 0.5, '#fff0c2', 1, .1 + impact * .32);
    } else if (activity === 'watering') {
      mark(14 + side * (1.2 + wave), 13 + (1 - wave) * 2, '#bfe8ee', 1, .3 + wave * .5);
      mark(12 + side * (2 + wave), 15 + wave, '#78c7db', 1, .25 + wave * .4);
    } else if (activity === 'digging') {
      // Let the soil response continue beyond the hand-held hoe: a pair of
      // phase-driven flecks briefly lifts from the furrow and follows the same
      // alternating sweep, keeping the impact readable at small scale.
      const hoeSweep = Math.sin(cycle * Math.PI / 2) * 1.4;
      const soilKick = Math.pow(Math.max(0, Math.sin(cycle * Math.PI / 2)), 2);
      const soilDrift = hoeSweep * 0.5;
      mark(14 + side * 2 + soilDrift, 15 - soilKick * 1.2, '#d8b75f', 1, .24 + soilKick * .5);
      mark(15 + side * 3 + soilDrift, 14 - soilKick * .8, '#9b6b48', 1, .16 + soilKick * .42);
      mark(10 + soilDrift, 16, '#76513b', 1, .22 + soilKick * .25);
    } else if (activity === 'cooking') {
      mark(6 + wave * 3, 10 - wave * 2, '#f2d17b', 1, .3 + wave * .45);
      mark(9 - wave * 2, 7 - wave * 2, '#f2d17b', 1, .2 + wave * .35);
    } else if (activity === 'planting' || activity === 'harvesting' || activity === 'gathering' || activity === 'collecting') {
      mark(3 + wave, 11 - wave, '#a8ce73', 1, .25 + wave * .45);
      mark(13 - wave, 13 + wave, '#e8bf62', 1, .25 + wave * .4);
    } else if (activity === 'reading') {
      mark(13 + pulse * .5, 9 - wave, '#f3d66b', 1, .2 + wave * .45);
      mark(14 + pulse * .5, 8 - wave, '#fff0c2', 1, .15 + wave * .4);
    } else if (activity === 'animalCare') {
      mark(15 + side * wave, 15 + wave, '#e8bf62', 1, .25 + wave * .45);
    } else if (activity === 'sewing') {
      mark(13 + side * wave, 10 - wave * 2, '#e87570', 1, .25 + wave * .5);
      mark(14 + side * wave, 9 - wave * 2, '#fff0c2', 1, .15 + wave * .4);
    } else if (activity === 'playing') {
      mark(3 + wave, 5 - wave, '#f3d66b', 1, .2 + wave * .45);
      mark(14 - wave, 7 + wave, '#b48bc3', 1, .2 + wave * .4);
    } else if (activity === 'drinking') {
      mark(13 + side * (1 + wave), 8 - wave * 2, '#bfe8ee', 1, .25 + wave * .45);
      mark(14 + side * (1 + wave), 6 - wave * 2, '#fff0c2', 1, .15 + wave * .35);
    } else if (activity === 'writing') {
      mark(13 + wave, 15 - wave, '#6d86a1', 1, .2 + wave * .4);
      mark(14 + wave, 14 - wave, '#e7d7a4', 1, .15 + wave * .35);
    } else if (activity === 'repairing') {
      mark(14 + side * (1 + wave), 10 - wave, '#f4d66f', 1, .25 + wave * .5);
      mark(15 + side * (1 + wave), 11 - wave, '#e8d8b8', 1, .18 + wave * .4);
    } else if (activity === 'cleaning') {
      mark(14 + side * (1 + wave), 12 + wave, '#d7e6ce', 1, .2 + wave * .4);
      mark(15 + side * (1 + wave), 10 + wave, '#fff0c2', 1, .15 + wave * .35);
    } else if (activity === 'resting') {
      mark(13 + pulse * .4, 3 - wave, '#b7a9d2', 1, .2 + wave * .35);
      mark(15 + pulse * .4, 1 - wave, '#d7cbe8', 1, .15 + wave * .3);
    } else if (activity === 'sleeping') {
      // Sleep Zs rise and fade on a loop; both return to the same baseline
      // at wraparound, keeping the cue calm instead of popping between frames.
      const rise = (1 - Math.cos(cycle * Math.PI / 2)) * 1.4;
      mark(13 + wave, 4 - rise, '#b7a9d2', 1, .18 + wave * .34);
      mark(15 + wave, 2 - rise, '#d7cbe8', 1, .12 + wave * .28);
    } else if (activity === 'gifting' || activity === 'socializing') {
      // A pair of softly drifting pixels reads as a heart/speech sparkle without
      // adding legible text or assuming who the resident is interacting with.
      mark(13 + pulse * .65, 5 - wave * 1.5, activity === 'gifting' ? '#e87570' : '#fff0c2', 1, .2 + wave * .5);
      mark(15 - pulse * .45, 7 - wave, '#f3d66b', 1, .15 + wave * .4);
    } else if (activity === 'building' || activity === 'crafting' || activity === 'repairing') {
      // Fine wood/metal flecks accompany the existing tool pose, following a
      // shallow smooth arc and fading before each new strike.
      const lift = (1 - Math.cos(cycle * Math.PI / 2)) * 1.2;
      mark(14 + side * (1 + wave), 11 - lift, '#d7b475', 1, .16 + wave * .42);
      mark(15 + side * (2 + wave), 9 - lift * .6, '#c9d0b5', 1, .12 + wave * .32);
    } else if (activity === 'healing') {
      const glow = (Math.sin(cycle * Math.PI / 2) + 1) / 2;
      mark(14 + pulse * .45, 7 - wave, '#fff0c2', 1, .18 + glow * .42);
      mark(15 - pulse * .35, 5 - wave * .5, '#e87570', 1, .12 + glow * .3);
    }
  }

  function moodText(value, depth) {
    if (value == null || value === '') return '';
    if (typeof value !== 'object') return safeString(value, '');
    const level = Number(depth) || 0;
    if (level >= 3) return '';
    // Behavior adapters sometimes wrap the mood in a status record (for example
    // { status: { mood: 'happy' } }) or expose it only on a state snapshot. Read
    // the small, mood-specific vocabulary without walking arbitrary state.
    for (const field of nestedMoodFields) {
      const candidate = safeOption(value, field);
      if (candidate == null || candidate === '') continue;
      const text = typeof candidate === 'object'
        ? moodText(candidate, level + 1)
        : safeString(candidate, '');
      if (text) return text;
    }
    return '';
  }

  function classifyMood(text) {
    if (/开心|高兴|快乐|喜悦|兴奋|happy|joy|excited|cheerful/.test(text)) return 'happy';
    if (/难过|伤心|低落|悲伤|sad|down|blue/.test(text)) return 'sad';
    if (/疲惫|困倦|累|疲劳|tired|exhausted|sleepy/.test(text)) return 'tired';
    if (/生病|不适|受伤|疼痛|病|sick|ill|hurt|injured/.test(text)) return 'unwell';
    if (/生气|愤怒|恼火|angry|mad|annoyed/.test(text)) return 'angry';
    if (/惊讶|吃惊|震惊|surpris|amazed|astonished/.test(text)) return 'surprised';
    if (/好奇|疑惑|困惑|curious|confused|wondering|questioning/.test(text)) return 'curious';
    if (/喜欢|喜爱|亲切|心动|loving|affectionate|fond|heartfelt/.test(text)) return 'affectionate';
    if (/专注|认真|投入|focused|concentrated|attentive/.test(text)) return 'focused';
    return '';
  }

  function moodFor(r) {
    if (!r || typeof r !== 'object') return '';
    for (const field of moodFields) {
      const value = safeOption(r, field);
      const mood = classifyMood(moodText(value, 0).toLowerCase().trim());
      if (mood) return mood;
    }
    // Keep the renderer tolerant when the state adapter nests condition fields
    // below its generic state/behavior snapshot instead of flattening them.
    for (const field of moodStateFields) {
      const state = safeOption(r, field);
      const mood = classifyMood(moodText(state, 0).toLowerCase().trim());
      if (mood) return mood;
    }
    return '';
  }

  function drawMoodCue(mood, rect) {
    // A compact pixel mark above the hair gives social/condition state a glanceable
    // cue without changing the face, behavior, or palette of the resident.
    if (mood === 'happy') {
      rect(6, -2, 1, 2, '#f3d66b'); rect(9, -2, 1, 2, '#f3d66b'); rect(7, -3, 2, 1, '#fff0c2');
    } else if (mood === 'sad') {
      rect(12, 4, 1, 2, '#78c7db'); rect(12, 6, 1, 1, '#bfe8ee');
    } else if (mood === 'tired') {
      rect(12, -2, 3, 1, '#d7cbe8'); rect(13, -1, 1, 1, '#d7cbe8'); rect(12, 0, 3, 1, '#d7cbe8');
    } else if (mood === 'unwell') {
      rect(12, 4, 2, 2, '#8fc5d0'); rect(13, 6, 1, 1, '#bfe8ee');
    } else if (mood === 'angry') {
      rect(5, 0, 1, 2, '#e87570'); rect(10, -2, 1, 2, '#e87570'); rect(6, -1, 1, 1, '#e87570');
    } else if (mood === 'surprised') {
      rect(7, -3, 2, 2, '#fff0c2'); rect(7, -2, 2, 1, '#f3d66b');
    } else if (mood === 'curious') {
      rect(12, -3, 3, 1, '#f3d66b'); rect(13, -2, 1, 2, '#f3d66b'); rect(13, 1, 1, 1, '#fff0c2');
    } else if (mood === 'affectionate') {
      rect(6, -3, 1, 1, '#e87570'); rect(8, -3, 1, 1, '#e87570'); rect(6, -2, 3, 1, '#e87570'); rect(7, -1, 1, 1, '#e87570');
    } else if (mood === 'focused') {
      rect(12, 1, 1, 1, '#f3d66b'); rect(14, 1, 1, 1, '#fff0c2'); rect(13, 0, 1, 1, '#f3d66b');
    }
  }

  function drawMoodFace(mood, dir, rect) {
    // Keep the existing overhead cue, but give the mood a tiny face-level acting
    // mark too. It stays inside the head so the 12 silhouettes remain readable
    // without changing the public palette or adding a renderer-owned clock.
    if (!mood) return;
    const ink = '#4b3735';
    const blush = '#e78b91';
    const cool = '#78c7db';
    if (dir === 'down') {
      if (mood === 'happy' || mood === 'affectionate') {
        rect(6, 8, 1, 1, ink); rect(8, 8, 1, 1, ink); rect(7, 9, 1, 1, ink);
        if (mood === 'affectionate') { rect(4, 7, 1, 1, blush); rect(11, 7, 1, 1, blush); }
      } else if (mood === 'sad') {
        rect(7, 8, 2, 1, ink); rect(7, 9, 1, 1, cool); rect(10, 8, 1, 1, cool);
      } else if (mood === 'surprised') {
        rect(7, 8, 2, 2, ink); rect(7, 8, 1, 1, '#e7b9a0');
      } else if (mood === 'angry') {
        rect(5, 5, 2, 1, ink); rect(10, 5, 2, 1, ink); rect(7, 8, 2, 1, ink);
      } else if (mood === 'tired') {
        rect(5, 6, 2, 1, ink); rect(9, 6, 2, 1, ink); rect(7, 8, 2, 1, '#8c6c72');
      } else if (mood === 'unwell') {
        rect(5, 7, 2, 1, cool); rect(9, 7, 2, 1, cool); rect(7, 8, 2, 1, '#8c6c72');
      } else if (mood === 'focused' || mood === 'curious') {
        rect(5, 5, 2, 1, ink); rect(9, 5, 2, 1, ink); rect(7, 8, 2, 1, ink);
      }
    } else if (dir === 'left' || dir === 'right') {
      if (mood === 'happy' || mood === 'affectionate') {
        rect(10, 8, 1, 1, ink); rect(10, 9, 1, 1, ink);
        if (mood === 'affectionate') rect(11, 7, 1, 1, blush);
      } else if (mood === 'sad') {
        rect(10, 8, 1, 1, ink); rect(10, 9, 1, 1, cool);
      } else if (mood === 'surprised') {
        rect(10, 8, 2, 2, ink); rect(10, 8, 1, 1, '#e7b9a0');
      } else if (mood === 'angry' || mood === 'focused' || mood === 'curious') {
        rect(9, 5, 2, 1, ink); rect(10, 8, 1, 1, ink);
      } else if (mood === 'tired' || mood === 'unwell') {
        rect(10, 6, 2, 1, ink); rect(10, 8, 1, 1, '#8c6c72');
      }
    }
  }

  function drawActivityFace(ctx, activity, dir, actionCycle, activityBlend, rect) {
    // Let a stopped resident's eyes acknowledge the task without adding a new
    // animation clock. The gaze is deliberately a tiny cross-fade between
    // neighboring logical pixels, so reading, fishing, and tool work feel alive
    // while the face remains crisp at the native sprite scale.
    if (!activity || activityBlend <= 0.001 || dir === 'up') return;
    const loop = Number.isFinite(actionCycle) ? actionCycle * Math.PI * 2 : 0;
    let gaze = 0;
    if (activity === 'reading') {
      // Scan the open pages from side to side in the same loop as the page turn.
      gaze = Math.sin(loop) * 0.8;
    } else if (activity === 'fishing' || activity === 'chopping' || activity === 'mining'
      || activity === 'planting' || activity === 'digging' || activity === 'watering'
      || activity === 'harvesting' || activity === 'gathering' || activity === 'collecting'
      || activity === 'animalCare') {
      // Tool and crop work draw the gaze toward the resident's active hand.
      gaze = actionSideFor(dir) * (0.25 + (Math.sin(loop) + 1) * 0.18);
    } else if (activity === 'cooking' || activity === 'crafting' || activity === 'building'
      || activity === 'repairing' || activity === 'sewing' || activity === 'writing') {
      gaze = Math.sin(loop) * 0.45;
    } else if (activity === 'socializing') {
      gaze = Math.sin(loop) * 0.25;
    } else {
      return;
    }
    const inheritedAlpha = typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha)
      ? Math.max(0, Math.min(1, ctx.globalAlpha)) : 1;
    const faceAlpha = inheritedAlpha * Math.max(0, Math.min(1, activityBlend));
    const drawEye = (baseX, y) => {
      const targetX = baseX + gaze;
      const lower = Math.floor(targetX), upper = Math.ceil(targetX);
      const upperBlend = targetX - lower;
      ctx.globalAlpha = faceAlpha * (1 - upperBlend);
      rect(lower, y, 1, 1, '#3b302e');
      if (upper !== lower) {
        ctx.globalAlpha = faceAlpha * upperBlend;
        rect(upper, y, 1, 1, '#3b302e');
      }
    };
    ctx.save();
    // The profile painter uses the right-facing coordinate system as its source;
    // mirror the gaze with that same transform for left-facing residents.
    if (dir === 'left') ctx.scale(-1, 1);
    if (dir === 'down') {
      drawEye(5, 6); drawEye(10, 6);
    } else {
      drawEye(10, 6);
    }
    ctx.restore();
  }

  function firstBlendValue(source, fields) {
    if (!source || typeof source !== 'object') return null;
    for (const field of fields) {
      const value = safeOption(source, field);
      // A blank adapter field is missing metadata. Continue to the next alias so
      // a stale movementBlend/activityBlend does not hide a valid fallback field.
      if (value != null && value !== '') return value;
    }
    return null;
  }

  function idlePhaseFor(r) {
    if (!r || typeof r !== 'object') return 0;
    // Idle breathing is caller-phased, just like gait and activity animation;
    // accept the existing compact aliases at the resident or known state nodes.
    let value = firstBlendValue(r, idleFrameFields);
    if (value == null) {
      for (const field of stateAdapterFields) {
        const state = safeOption(r, field);
        if (!state || typeof state !== 'object') continue;
        value = firstBlendValue(state, idleFrameFields);
        if (value != null) break;
      }
    }
    const phase = finiteNumber(value, 0);
    return ((phase % 4) + 4) % 4;
  }

  function movementBlendFor(r) {
    if (!r || typeof r !== 'object') return 1;
    // Movement owners may provide a smoothed stop/start envelope. Keep this
    // optional and caller-driven so the sprite never adds its own clock.
    let value = firstBlendValue(r, ['movementBlend', 'gaitBlend', 'walkBlend']);
    // State snapshots sometimes keep movement transition metadata alongside the
    // activity, just like the other renderer adapters. Read only known nodes so
    // a stale snapshot cannot turn this into an arbitrary object walk.
    if (value == null) {
      for (const field of stateAdapterFields) {
        const state = safeOption(r, field);
        if (!state || typeof state !== 'object') continue;
        value = firstBlendValue(state, ['movementBlend', 'gaitBlend', 'walkBlend']);
        if (value != null) break;
      }
    }
    if (value == null) return 1;
    const blend = finiteNumber(value, NaN);
    if (!Number.isFinite(blend)) return 1;
    // Treat the adapter value as a normalized envelope, then ease its edges so
    // a linear scene-side stop does not make limbs snap into the idle pose.
    const t = Math.max(0, Math.min(1, blend));
    return t * t * (3 - 2 * t);
  }

  function activityBlendFor(r) {
    if (!r || typeof r !== 'object') return 1;
    // Activity owners may expose a normalized transition envelope while a
    // resident arrives, finishes a task, or switches to a new task. Keep this
    // optional and caller-driven; the sprite must not invent a timer.
    let value = firstBlendValue(r, ['activityBlend', 'actionBlend', 'workBlend']);
    if (value == null) {
      for (const field of stateAdapterFields) {
        const state = safeOption(r, field);
        if (!state || typeof state !== 'object') continue;
        value = firstBlendValue(state, ['activityBlend', 'actionBlend', 'workBlend']);
        if (value != null) break;
      }
    }
    if (value == null) {
      value = nestedActivityBlend(
        safeOption(r, 'activity') || safeOption(r, 'subActivity') || safeOption(r, 'currentActivity') || safeOption(r, 'action') || safeOption(r, 'activityState') || safeOption(r, 'currentAction') || safeOption(r, 'task'),
        0
      );
    }
    if (value == null || value === '') return 1;
    const blend = finiteNumber(value, NaN);
    if (!Number.isFinite(blend)) return 1;
    const t = Math.max(0, Math.min(1, blend));
    return t * t * (3 - t * 2);
  }

  function itemBlendFor(r, activityBlend) {
    if (!r || typeof r !== 'object') return activityBlend;
    // Prefer the item-specific envelope, but skip blank aliases so a partially
    // migrated snapshot can still use its valid itemBlend fallback.
    let value = firstBlendValue(r, ['carriedItemBlend', 'itemBlend']);
    if (value == null) {
      for (const field of stateAdapterFields) {
        const state = safeOption(r, field);
        if (!state || typeof state !== 'object') continue;
        value = firstBlendValue(state, ['carriedItemBlend', 'itemBlend']);
        if (value != null) break;
      }
    }
    // Preserve the original activity-synchronized fade unless the caller
    // explicitly supplies an item-specific transition envelope.
    if (value == null || value === '') return activityBlend;
    const blend = finiteNumber(value, NaN);
    if (!Number.isFinite(blend)) return 1;
    const t = Math.max(0, Math.min(1, blend));
    return t * t * (3 - 2 * t);
  }

  function normalizeDirection(value, depth) {
    const level = Number(depth) || 0;
    // Some state adapters expose a direction record instead of the bare
    // contract string (for example { facing: 'east' }). Unwrap only the small
    // set of directional fields and cap recursion so arbitrary resident state
    // cannot turn this renderer into a general object walker.
    if (value && typeof value === 'object' && level < 3) {
      for (const field of directionAdapterFields) {
        const candidate = safeOption(value, field);
        if (candidate != null && candidate !== '') return normalizeDirection(candidate, level + 1);
      }
    }
    const key = String(value == null ? '' : value).trim().toLowerCase();
    // Direction adapters are not all shaped alike. Keep the public contract's
    // four canonical values, but accept common compass aliases at the rendering
    // edge so a malformed/legacy state cannot silently face everyone south.
    if (key === 'up' || key === 'north' || key === 'n' || key === '北' || key === '上') return 'up';
    if (key === 'left' || key === 'west' || key === 'w' || key === '西' || key === '左') return 'left';
    if (key === 'right' || key === 'east' || key === 'e' || key === '东' || key === '右') return 'right';
    if (key === 'down' || key === 'south' || key === 's' || key === '南' || key === '下') return 'down';
    return 'down';
  }

  function directionTransition(value) {
    if (!value || typeof value !== 'object') return null;
    const fromValue = safeOption(value, 'from');
    const toValue = safeOption(value, 'to');
    const previous = safeOption(value, 'previous');
    const next = safeOption(value, 'next');
    const blendValue = safeOption(value, 'blend');
    const turnBlend = safeOption(value, 'turnBlend');
    const from = fromValue != null ? fromValue : previous;
    const to = toValue != null ? toValue : next;
    const rawBlend = blendValue != null ? blendValue : turnBlend;
    // An empty adapter field is missing metadata, not a request to snap to the
    // first facing. Keep numeric strings compatible while rejecting blank text.
    if (from == null || to == null || rawBlend === '' || rawBlend == null) return null;
    const blend = finiteNumber(rawBlend, NaN);
    if (!Number.isFinite(blend)) return null;
    return { from: normalizeDirection(from), to: normalizeDirection(to), blend: Math.max(0, Math.min(1, blend)) };
  }

  const moodFields = ['mood', 'emotion', 'feeling', 'status'];
  const nestedMoodFields = ['mood', 'emotion', 'feeling', 'sentiment', 'condition', 'status', 'value', 'label', 'text'];
  const moodStateFields = stateAdapterFields;
  const seatedActivities = new Set(['reading', 'writing', 'resting', 'sleeping', 'meditating']);
  const groundWorkActivities = new Set(['planting', 'digging', 'watering', 'harvesting', 'gathering', 'collecting', 'animalCare']);
  const expressiveActivities = new Set(['dancing', 'exercising', 'swimming', 'playing']);
  const workingActivities = new Set(['fishing', 'planting', 'digging', 'watering', 'chopping', 'mining', 'cooking', 'building', 'crafting', 'harvesting', 'gathering', 'collecting', 'repairing', 'cleaning', 'sewing', 'animalCare']);
  const reachActivities = new Set(['fishing', 'planting', 'watering', 'chopping', 'cooking', 'reading', 'mining', 'building', 'crafting', 'harvesting', 'gathering', 'collecting', 'repairing', 'cleaning', 'sewing', 'writing', 'painting']);

  const gaitProfiles = {
    soft: [0.78, 0.72, 0.55, -0.10, 0.18], measured: [0.92, 0.88, 0.82, 0.02, -0.08], floating: [0.68, 0.62, 0.36, 0.12, 0.12],
    grounded: [1.12, 1.08, 1.12, -0.16, -0.16], bright: [1.04, 1.16, 0.94, 0.14, 0.16], steady: [0.86, 0.96, 0.76, -0.04, -0.04],
    lively: [1.16, 1.22, 1.08, 0.18, 0.20], wide: [1.22, 1.08, 1.02, -0.12, -0.12], light: [0.74, 0.82, 0.48, 0.10, 0.10],
    brisk: [1.1, 1.02, 0.92, -0.08, -0.14], careful: [0.8, 0.68, 0.62, 0.04, 0.06], formal: [0.9, 0.72, 0.7, -0.02, -0.02]
  };
  // A second, quieter personality layer applies only while standing: residents
  // settle onto different sides and hold their arms with slightly different ease.
  // The values are intentionally independent of the walking gait magnitudes.
  const idleProfiles = {
    soft: [-0.22, 0.18], measured: [0.10, -0.08], floating: [0.18, 0.12], grounded: [-0.28, -0.16],
    bright: [0.14, 0.24], steady: [-0.08, 0.06], lively: [0.25, -0.22], wide: [-0.18, 0.16],
    light: [0.20, 0.10], brisk: [-0.12, -0.18], careful: [0.08, 0.04], formal: [-0.04, -0.12]
  };
  // Residents breathe at subtly different idle tempos. Integer harmonics keep
  // both position and velocity continuous when the caller's 0–4 idle phase wraps.
  const breathingProfiles = {
    soft: [1, 0.11, 0.15], measured: [1, 0.09, 0.62], floating: [2, 0.055, 0.28], grounded: [1, 0.14, 0.92],
    bright: [2, 0.065, 0.48], steady: [1, 0.10, 1.14], lively: [2, 0.07, 0.76], wide: [1, 0.12, 0.34],
    light: [2, 0.05, 1.32], brisk: [1, 0.085, 0.81], careful: [1, 0.095, 0.19], formal: [2, 0.06, 1.02]
  };
  // Activity gestures share the caller-owned phase while each resident keeps a
  // subtle timing, weight, and hand-side signature for readable individuality.
  const ornamentRhythms = {
    soft: [0.18, 0.2], measured: [0.12, 1.1], floating: [0.24, 2.2], grounded: [0.10, 0.7],
    bright: [0.21, 1.8], steady: [0.14, 2.8], lively: [0.26, 0.4], wide: [0.16, 2.4],
    light: [0.20, 1.3], brisk: [0.23, 3.0], careful: [0.11, 1.5], formal: [0.13, 2.0]
  };
  // Tiny planted-foot fidgets make a long idle feel lived-in without turning it
  // into a walk cycle. Each resident gets a different period offset and lift.
  const idleFootRhythms = {
    soft: [0.22, 0.10], measured: [0.34, 1.2], floating: [0.16, 2.4], grounded: [0.12, 0.6],
    bright: [0.28, 1.7], steady: [0.18, 2.9], lively: [0.36, 0.3], wide: [0.20, 2.1],
    light: [0.25, 1.0], brisk: [0.31, 3.0], careful: [0.14, 1.5], formal: [0.17, 2.5]
  };

  const activityRhythms = {
    soft: [0.08, 0.92, 0.94, -0.16, -0.35], measured: [0.42, 1.02, 1.04, 0.10, 0.2], floating: [0.72, 0.78, 0.82, 0.18, 0.5], grounded: [1.02, 1.08, 1.14, -0.12, -0.1],
    bright: [1.34, 1.12, 1.08, 0.16, 0.4], steady: [1.66, 0.88, 0.96, -0.08, -0.45], lively: [1.92, 1.20, 1.16, 0.22, 0.55], wide: [2.18, 1.06, 1.10, -0.18, -0.2],
    light: [2.46, 0.82, 0.86, 0.14, 0.3], brisk: [2.72, 1.10, 1.06, -0.10, -0.5], careful: [3.02, 0.84, 0.90, 0.06, 0.1], formal: [3.34, 0.94, 0.98, -0.06, -0.3]
  };

  function drawResident(ctx, r, px, py, dir, frame, scale) {
    if (!ctx) return;
    const transition = directionTransition(dir);
    if (transition && transition.from !== transition.to && transition.blend > 0 && transition.blend < 1) {
      // Scene adapters may provide the previous and next facing during a turn.
      // Crossfade two deterministic poses rather than snapping the silhouette;
      // direction remains caller-owned and no renderer clock is introduced.
      const t = transition.blend * transition.blend * (3 - 2 * transition.blend);
      // Canvas exposes globalAlpha as a number. Treat absent or malformed mock
      // values as the default opacity, but preserve an intentional numeric zero.
      const sceneAlpha = ctx.globalAlpha;
      const baseAlpha = typeof sceneAlpha === 'number' && Number.isFinite(sceneAlpha)
        ? Math.max(0, Math.min(1, sceneAlpha))
        : 1;
      ctx.save();
      ctx.globalAlpha = baseAlpha * (1 - t);
      drawResident(ctx, r, px, py, transition.from, frame, scale);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = baseAlpha * t;
      drawResident(ctx, r, px, py, transition.to, frame, scale);
      ctx.restore();
      return;
    }
    const p = paletteFor(r);
    // 40px-tall silhouette (20 logical pixels × 2) so residents remain legible
    // at the normal town zoom; callers can still scale the complete sprite.
    const s = spriteScale(scale) * 2;
    const rawFrame = finiteNumber(frame, NaN);
    const phase = Number.isFinite(rawFrame) ? ((rawFrame % 4) + 4) % 4 : 0;
    const movementBlend = movementBlendFor(r);
    const idlePhase = idlePhaseFor(r);
    const activity = activityFor(r);
    // A restrained breathing loop keeps stopped residents from looking like
    // static cutouts. It vanishes while moving or doing an activity pose.
    // A fully eased stop should be visually identical to the canonical standing
    // frame, even if the caller's distance phase is still at a walking beat. This
    // prevents a stopped resident from briefly blinking on frame 2 while the
    // limbs have already settled; independent activity animation remains driven
    // by its own action phase below.
    const stopped = movementBlend <= 0.001;
    // Four-step gait: phase 0 rests, 1/3 are opposing strides, and 2 is
    // the passing pose. Fractional phases are intentionally preserved so a
    // distance-driven caller can blend the body and limbs without frame pops.
    // The optional movement envelope softens starts/stops without a sprite clock.
    const gait = Math.sin(phase * Math.PI / 2) * movementBlend;
    // The body bob remains tied to the distance phase; grounded and seated
    // transitions only ease the leg-specific lift below.
    const bob = -(1 - Math.cos(phase * Math.PI / 2)) / 2 * movementBlend;
    // Each resident has a restrained gait signature. It changes only the
    // silhouette's stride/bob/arm emphasis while the caller still owns speed,
    // phase, position, and stop blending; the 12 people therefore feel distinct
    // in motion without turning this renderer into a behavior system.
    const gaitProfile = gaitProfiles[p.walkStyle] || [1, 1, 1];
    const idleProfile = idleProfiles[p.walkStyle] || [0, 0];
    const breathingProfile = breathingProfiles[p.walkStyle] || [1, 0.1, 0];
    const strideScale = gaitProfile[0], armScale = gaitProfile[1], bobScale = gaitProfile[2], leanScale = gaitProfile[3], footRollScale = gaitProfile[4];
    const gaitStep = gait * strideScale;
    const gaitBob = bob * bobScale;
    const gaitArm = gait * armScale;
    const gaitLean = gait * leanScale;
    const pose = stopped ? 0 : Math.trunc(phase);
    // Idle blink is centered on the caller's 4→0 phase seam. Measure circular
    // distance so wrapping the phase does not create an extra open-eye frame.
    const idleBlinkDistance = Math.min(idlePhase, 4 - idlePhase);
    const idleBlinkWindow = 0.20;
    const idleBlinkAmount = !activity && stopped
      ? Math.max(0, 1 - idleBlinkDistance / idleBlinkWindow)
      : 0;
    const walkBlink = !stopped && Math.abs(phase - 2) < 0.12;
    const blink = walkBlink || idleBlinkAmount > 0;
    const blinkAmount = walkBlink ? 1 : idleBlinkAmount;
    const d = transition
      ? (transition.blend >= 1 ? transition.to : transition.from)
      : normalizeDirection(dir);
    const idleBreath = Math.sin(idlePhase * Math.PI / 2) * (1 - movementBlend) * (activity ? 0 : breathingProfile[1]);
    const idleSway = Math.sin((idlePhase * breathingProfile[0] * Math.PI / 2) + breathingProfile[2])
      * (1 - movementBlend) * (activity ? 0 : 0.12);
    const actionPhase = activityPhaseFor(r, phase);
    const carriedItem = carriedItemFor(r);
    const mood = moodFor(r);
    const activityBlend = activityBlendFor(r);
    const itemBlend = itemBlendFor(r, activityBlend);
    const actionSwing = Math.sin(loopPhase(actionPhase) * Math.PI / 2);
    const actionCycle = loopPhase(actionPhase) / 4;
    // A smooth center-of-mass loop gives stationary expressive activities a
    // continuous weight shift, independent of the discrete sparkle/effect beats.
    // The activity envelope also governs the body-level weight shift. Keeping
    // these offsets in the same eased envelope as the tools/effects prevents a
    // new task from snapping the torso or shoes before its prop pose fades in.
    const activitySway = (activity === 'dancing' ? Math.sin(actionCycle * Math.PI * 2) * 0.65
      : activity === 'exercising' ? Math.sin(actionCycle * Math.PI * 2) * 0.3
        : activity === 'swimming' ? Math.sin(actionCycle * Math.PI * 2) * 0.22 : 0) * activityBlend;
    const seatedActivity = seatedActivities.has(activity);
    const groundWorkActivity = groundWorkActivities.has(activity);
    // Keep posture categories separate from their transition amount. A task blend
    // can start at a tiny non-zero value; using that as a boolean would snap the
    // feet and arms into a seated/crouched pose on the first frame.
    const seatedBlend = seatedActivity ? activityBlend : 0;
    const groundWorkBlend = groundWorkActivity ? activityBlend : 0;
    const postureBlend = Math.max(seatedBlend, groundWorkBlend);
    const shoulderCounterLean = -gaitLean * movementBlend * (1 - postureBlend) * 0.18;
    // Asymmetric hand work carries a little of its weight into the shoulder on
    // the reaching side, mirrored with facing and masked out of crouched poses.
    const reachSide = actionSideFor(normalizeDirection(dir));
    const reachCounterLean = reachActivities.has(activity)
      ? -reachSide * Math.sin(actionCycle * Math.PI * 2 + (activityRhythms[p.walkStyle] || [0])[0])
        * 0.11 * activityBlend * (1 - postureBlend) * (1 - movementBlend * 0.75)
      : 0;
    // Keep the subtle general shoulder settle for non-reaching stationary
    // actions; reaching work now gets its directional counterweight above.
    const activityShoulderSettle = (reachActivities.has(activity) ? 0
      : -Math.sin(actionCycle * Math.PI * 2) * 0.084) * activityBlend * (1 - postureBlend) * (1 - movementBlend * 0.75);
    const movingLegFactor = 1 - postureBlend;
    // Walking feet ease into a planted work/seated pose instead of switching
    // off at the final frame of an activity transition.
    const footRoll = gait * footRollScale * movingLegFactor;
    const stepLift = -gaitStep * movingLegFactor;
    // Switch to the compact seated/crouched geometry only after the transition
    // has visually converged. Before then, the shared walking geometry is eased
    // toward it so the first non-zero activity blend cannot freeze a leg or arm.
    const seated = seatedActivity && seatedBlend >= 0.999;
    const groundWork = groundWorkActivity && groundWorkBlend >= 0.999;
    const groundCrouch = groundWorkActivity ? (1 - Math.cos(actionCycle * Math.PI * 2)) * 0.55 * groundWorkBlend : 0;
    const activityBob = (expressiveActivities.has(activity)
      ? (1 - Math.cos(actionCycle * Math.PI * 4)) * -0.22
      : activity === 'socializing' ? Math.sin(actionCycle * Math.PI * 2) * -0.12
      : groundWorkActivity ? (1 - Math.cos(actionCycle * Math.PI * 2)) * 0.38
        : seatedActivity ? Math.sin(actionCycle * Math.PI * 2) * 0.18 : 0) * activityBlend;
    // Heavy tools dip on the downstroke, when the tool returns to its low
    // position at the activity-loop seam. Use the same resident-specific phase
    // offset as the hands and tool head so the torso/shadow rebound lands on the
    // visible impact, while preserving a rounded periodic pulse at phase 4 -> 0.
    const toolRhythm = activityRhythms[p.walkStyle] || [0, 1, 1, 0];
    const toolImpact = (activity === 'chopping' || activity === 'mining')
      ? Math.pow((1 + Math.cos(actionCycle * Math.PI * 2 + toolRhythm[0])) / 2, 2) * 0.32 * activityBlend : 0;
    // Stationary work gets a smooth, full-cycle reach/return in the arms. Using
    // the same periodic envelope as the torso sway gives matching pose and
    // velocity at the activity-loop seam (phase 4 -> 0), avoiding a tiny wrist
    // reversal when callers provide fractional frames at display rate.
    const working = workingActivities.has(activity);
    // Conversation gets a restrained alternating hand gesture. Reuse the activity
    // cycle and blend so the raised hand settles cleanly when dialogue ends.
    const conversationMotion = activity === 'socializing' ? Math.sin(actionCycle * Math.PI * 2) * activityBlend : 0;
    const gestureLeft = Math.max(0, conversationMotion) * 1.15;
    const gestureRight = Math.max(0, -conversationMotion) * 1.15;
    const workReach = working ? Math.sin(actionCycle * Math.PI * 2) * 0.7 * activityBlend : 0;
    // Stationary tasks shift weight between the feet in a small, full-cycle
    // sway. Keep it activity-phase-driven so the silhouette settles exactly at
    // the same place at every loop boundary, with no renderer-owned clock.
    const workLean = working ? Math.sin(actionCycle * Math.PI * 2) * 0.22 * activityBlend : 0;
    // A restrained lateral weight shift makes each gait read beyond amplitude
    // alone; the periodic wave returns position and velocity smoothly at the loop seam.
    const walkLean = gaitLean * movingLegFactor;
    // Stationary residents keep a faint personal weight bias, eased away during
    // movement and seated/grounded poses so it never fights their planted feet.
    const idleLean = idleProfile[0] * (1 - movementBlend) * (1 - postureBlend);
    const idleArmSettle = idleProfile[1] * (1 - movementBlend) * (1 - postureBlend);
    const idleFootRhythm = idleFootRhythms[p.walkStyle] || [0.18, 0];
    // Shift one foot just a fraction, then return it to neutral with a smooth
    // periodic envelope. Activity and gait masks keep the foot plant intact.
    const idleFootShift = Math.sin(idlePhase * Math.PI / 2 + idleFootRhythm[1])
      * idleFootRhythm[0] * (1 - movementBlend) * (1 - postureBlend) * (activity ? 0 : 1);
    // The middle beat is a passing pose rather than a duplicate standing pose.
    // Use a raised cosine instead of a half-cycle sine: it narrows the stance at
    // phase 2 while both position and velocity return to the same value at the
    // 0/4 loop seam. This avoids a tiny foot-speed reversal when a distance
    // phase wraps from 3.99 back to 0.
    const passStep = (1 - Math.cos(phase * Math.PI / 2)) * movementBlend * 0.325 * strideScale * movingLegFactor;
    // A resident-specific idle breath reaches the contact shadow as a barely
    // perceptible pressure change. It stays centered on the foot anchor, follows
    // the existing idle harmonic, and disappears as soon as walking or work wins.
    const idleShadowPulse = !activity && stopped
      ? Math.sin(idlePhase * breathingProfile[0] * Math.PI / 2 + breathingProfile[2]) * breathingProfile[1] * 0.55
      : 0;
    // Let the contact shadow breathe with the stride instead of leaving a
    // perfectly static oval under a moving body. The small range keeps feet
    // grounded while making the gait read continuously between logical frames.
    const stride = seated ? 0 : Math.min(1, Math.abs(gaitStep));
    // Ground work lowers the torso while the shoes stay planted. Let the contact
    // oval broaden and flatten slightly as a resident bends, and let heavy tool
    // impacts add a tiny compression pulse; both remain centered on the foot
    // anchor, so the shadow never drifts with the upper-body pose.
    const shadowWidth = 8 + stride * 0.45 + postureBlend * 0.7 + toolImpact * 0.45 + idleShadowPulse;
    const shadowDepth = 2 - stride * 0.12 - postureBlend * 0.22 - toolImpact * 0.12 - idleShadowPulse * 0.06;
    const highlightWidth = 6 + stride * 0.25 + postureBlend * 0.35;
    const highlightDepth = 1 - stride * 0.04 - postureBlend * 0.08;
    ctx.save();
    // Preserve the interpolated anchor supplied by PixelScene. Rounding here
    // makes a resident pause for a frame whenever smooth movement crosses a
    // logical pixel, which reads as jitter at 60 fps. The body remains made of
    // integer logical pixels while the whole sprite glides with the world.
    const anchorX = finiteNumber(px, 0), anchorY = finiteNumber(py, 0);
    ctx.translate(anchorX, anchorY);
    ctx.scale(s, s);
    ctx.imageSmoothingEnabled = false;

    // Soft, two-tone oval contact shadow. The public anchor is the foot center,
    // so keep the oval directly under the shoes rather than leaving a visible
    // gap between the resident and the ground. It shares the resident transform
    // so zooming the sprite also zooms its contact footprint.
    ctx.fillStyle = 'rgba(37,48,34,.24)';
    if (typeof ctx.ellipse === 'function') {
      ctx.beginPath(); ctx.ellipse(0, 1, shadowWidth, shadowDepth, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(37,48,34,.18)';
      ctx.beginPath(); ctx.ellipse(0, .35, highlightWidth, highlightDepth, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      // Rasterize the same stride-responsive oval as stepped pixel rows. Sample
      // each logical pixel at its center and keep every rectangle on the integer
      // sprite grid; fractional row positions otherwise soften the fallback on
      // canvases without ellipse() and can make the shadow look detached.
      const pixelEllipse = (centerY, radiusX, radiusY) => {
        const centerRow = Math.round(centerY);
        const halfRows = Math.ceil(radiusY);
        for (let row = -halfRows; row <= halfRows; row += 1) {
          const sampleY = centerRow + row + 0.5 - centerY;
          const normalizedY = sampleY / Math.max(0.5, radiusY);
          if (Math.abs(normalizedY) > 1) continue;
          const span = radiusX * Math.sqrt(Math.max(0, 1 - normalizedY * normalizedY));
          const left = Math.floor(-span);
          const right = Math.ceil(span);
          ctx.fillRect(left, centerRow + row, Math.max(1, right - left), 1);
        }
      };
      pixelEllipse(1, shadowWidth, shadowDepth);
      ctx.fillStyle = 'rgba(37,48,34,.18)';
      pixelEllipse(.35, highlightWidth, highlightDepth);
    }
    // A faint palette-colored contact glint makes residents easier to tell apart
    // when sprites overlap or are seen at reduced zoom. It stays inside the dark
    // footprint, follows the same interpolated ground anchor, and never colors
    // the body or changes the resident's collision/readability silhouette.
    const inheritedShadowAlpha = typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha)
      ? Math.max(0, Math.min(1, ctx.globalAlpha)) : 1;
    ctx.globalAlpha = inheritedShadowAlpha * 0.18;
    ctx.fillStyle = p.accent;
    if (typeof ctx.ellipse === 'function') {
      ctx.beginPath(); ctx.ellipse(0, 1.1, Math.max(2, shadowWidth * 0.48), Math.max(0.5, shadowDepth * 0.45), 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillRect(-Math.round(shadowWidth * 0.35), 1, Math.max(3, Math.round(shadowWidth * 0.7)), 1);
    }
    ctx.globalAlpha = inheritedShadowAlpha;

    // A pair of low-contrast dust pixels trails the planted foot at each
    // alternating contact. Draw them in the foot-anchor space, after the shadow
    // but before body offsets, so crouching, bobbing, and tool impacts never lift
    // ground feedback away from the terrain. The periodic envelopes fade with
    // movement and require no renderer clock or frame-rate-dependent particles.
    if (!activity && movementBlend > 0.001) {
      const contact = (center) => {
        const distance = Math.abs(phase - center);
        const wrappedDistance = Math.min(distance, 4 - distance);
        return Math.max(0, 1 - wrappedDistance / 0.42) * movementBlend;
      };
      const leftContact = contact(1), rightContact = contact(3);
      const dustAlpha = typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha)
        ? Math.max(0, Math.min(1, ctx.globalAlpha)) : 1;
      const dust = (x, amount) => {
        if (amount <= 0) return;
        ctx.globalAlpha = dustAlpha * amount * 0.42;
        ctx.fillStyle = '#d9c79a';
        ctx.fillRect(x - 8, -1, 1, 1);
        ctx.globalAlpha = dustAlpha * amount * 0.26;
        ctx.fillStyle = '#f0dfb1';
        ctx.fillRect(x + (x < -1 ? -1 : 1) - 8, -2, 1, 1);

        // The landing point also leaves a tiny personal ground mark. These are
        // intentionally different from the shoe's toe/heel highlights above:
        // each motif sits behind the planted foot and is visible only at contact.
        ctx.globalAlpha = dustAlpha * amount * 0.34;
        ctx.fillStyle = p.trim;
        const markX = x;
        if (p.walkStyle === 'soft') {
          ctx.fillRect(markX, -3, 1, 1); ctx.fillStyle = p.accent; ctx.fillRect(markX + 1, -2, 1, 1);
        } else if (p.walkStyle === 'measured') {
          ctx.fillRect(markX - 1, -2, 1, 1); ctx.fillRect(markX + 1, -2, 1, 1);
        } else if (p.walkStyle === 'floating') {
          ctx.fillRect(markX, -4, 1, 1); ctx.fillStyle = p.accent; ctx.fillRect(markX - 1, -2, 1, 1); ctx.fillRect(markX + 1, -2, 1, 1);
        } else if (p.walkStyle === 'grounded') {
          ctx.fillRect(markX - 1, -1, 3, 1); ctx.fillStyle = p.accent; ctx.fillRect(markX, -2, 1, 1);
        } else if (p.walkStyle === 'bright') {
          ctx.fillRect(markX, -3, 1, 1); ctx.fillRect(markX - 1, -2, 1, 1); ctx.fillRect(markX + 1, -2, 1, 1); ctx.fillStyle = p.accent; ctx.fillRect(markX, -1, 1, 1);
        } else if (p.walkStyle === 'steady') {
          ctx.fillRect(markX, -3, 1, 2); ctx.fillStyle = p.accent; ctx.fillRect(markX - 1, -2, 1, 1);
        } else if (p.walkStyle === 'lively') {
          ctx.fillRect(markX - 1, -3, 1, 1); ctx.fillRect(markX + 1, -3, 1, 1); ctx.fillStyle = p.accent; ctx.fillRect(markX, -2, 1, 1);
        } else if (p.walkStyle === 'wide') {
          ctx.fillRect(markX - 2, -2, 1, 1); ctx.fillRect(markX + 2, -2, 1, 1); ctx.fillStyle = p.accent; ctx.fillRect(markX, -1, 1, 1);
        } else if (p.walkStyle === 'light') {
          ctx.fillRect(markX, -3, 1, 1); ctx.fillStyle = p.accent; ctx.fillRect(markX - 1, -2, 1, 1); ctx.fillRect(markX + 1, -2, 1, 1);
        } else if (p.walkStyle === 'brisk') {
          ctx.fillRect(markX - 1, -3, 1, 1); ctx.fillRect(markX, -2, 1, 1); ctx.fillRect(markX + 1, -1, 1, 1);
        } else if (p.walkStyle === 'careful') {
          ctx.fillRect(markX, -3, 1, 1); ctx.fillStyle = p.accent; ctx.fillRect(markX - 1, -2, 1, 1); ctx.fillRect(markX + 1, -2, 1, 1);
        } else {
          ctx.fillRect(markX - 1, -2, 3, 1); ctx.fillStyle = p.accent; ctx.fillRect(markX, -3, 1, 1);
        }
      };
      dust(-7, leftContact);
      dust(7, rightContact);
      ctx.globalAlpha = dustAlpha;
    }

    // Grounded activities leave a tiny, phase-synchronized trace at the feet.
    // It lives in the anchor space (like the shadow and walking dust), so a
    // crouching resident can move their torso without lifting soil, water, or
    // forage feedback off the terrain. The full-cycle raised cosine is seam-safe
    // at activity phase 4 -> 0 and fades with the same caller-owned envelope.
    if ((groundWorkActivity || activity === 'cooking' || activity === 'building' || activity === 'crafting' || activity === 'reading' || activity === 'socializing' || activity === 'resting' || activity === 'sleeping' || activity === 'sewing' || activity === 'writing' || activity === 'painting' || activity === 'exercising' || activity === 'dancing' || activity === 'meditating' || activity === 'swimming' || activity === 'playing' || activity === 'healing' || activity === 'gifting' || activity === 'eating' || activity === 'drinking' || activity === 'cleaning' || activity === 'repairing' || activity === 'exploring') && activityBlend > 0.001) {
      const workPulse = (1 - Math.cos(actionCycle * Math.PI * 2)) / 2;
      const traceDrift = Math.sin(actionCycle * Math.PI * 2) * 1.1;
      const traceAlpha = typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha)
        ? Math.max(0, Math.min(1, ctx.globalAlpha)) : 1;
      const traceColor = activity === 'watering' ? '#bfe8ee'
        : activity === 'harvesting' || activity === 'gathering' || activity === 'collecting' ? '#b8d979'
          : activity === 'animalCare' ? '#e8bf62' : '#b98559';
      ctx.globalAlpha = traceAlpha * activityBlend * (0.12 + workPulse * 0.22);
      ctx.fillStyle = traceColor;
      ctx.fillRect(-7 + traceDrift, 1, 1, 1);
      ctx.fillRect(6 - traceDrift, 2, 1, 1);
      // Give the ground trace a tiny, readable task silhouette instead of making
      // every grounded activity look like two generic motes. Keep it in the same
      // foot-anchor layer and phase envelope so it never floats with a crouch.
      const markX = Math.round(traceDrift * 0.6);
      if (activity === 'planting') {
        ctx.fillStyle = '#8b6248';
        ctx.fillRect(markX - 2, 2, 5, 1);
        ctx.fillStyle = '#b8d979';
        ctx.fillRect(markX, 0, 1, 2);
        ctx.fillRect(markX - 1, 1, 1, 1);
        ctx.fillRect(markX + 1, 1, 1, 1);
      } else if (activity === 'watering') {
        ctx.fillStyle = '#c4edf0';
        ctx.fillRect(markX - 2, 2, 5, 1);
        ctx.fillRect(markX - 2, 0, 1, 1);
        ctx.fillRect(markX + 2, -1, 1, 1);
      } else if (activity === 'digging') {
        ctx.fillStyle = '#8b6248';
        ctx.fillRect(markX - 3, 2, 6, 1);
        ctx.fillRect(markX - 2, 1, 1, 1);
        ctx.fillRect(markX + 1, 0, 2, 1);
        ctx.fillStyle = '#c99c62';
        ctx.fillRect(markX - 1, 0, 1, 1);
      } else if (activity === 'animalCare') {
        ctx.fillStyle = '#e8bf62';
        ctx.fillRect(markX - 2, 1, 4, 2);
        ctx.fillRect(markX - 1, 0, 2, 1);
        ctx.fillStyle = '#f4e5bd';
        ctx.fillRect(markX - 1, 2, 1, 1);
        ctx.fillRect(markX + 1, 2, 1, 1);
      } else if (activity === 'cooking') {
        // A tiny hearth and alternating ember/steam glint ground kitchen work.
        ctx.fillStyle = '#735647';
        ctx.fillRect(markX - 3, 2, 6, 1);
        ctx.fillRect(markX - 2, 1, 1, 1);
        ctx.fillRect(markX + 1, 1, 1, 1);
        ctx.fillStyle = workPulse > 0.55 ? '#f2d17b' : '#d78355';
        ctx.fillRect(markX, 0, 1, 1);
        ctx.fillRect(markX + (workPulse > 0.5 ? 2 : -2), -1, 1, 1);
      } else if (activity === 'building' || activity === 'crafting') {
        // A small plank with a bright fastener distinguishes making/repairing.
        ctx.fillStyle = '#9b6b48';
        ctx.fillRect(markX - 3, 2, 6, 1);
        ctx.fillRect(markX - 2, 1, 4, 1);
        ctx.fillStyle = '#d7b475';
        ctx.fillRect(markX - 1, 1, 1, 1);
        ctx.fillRect(markX + 2, 0, 1, 1);
      } else if (activity === 'harvesting' || activity === 'gathering' || activity === 'collecting') {
        ctx.fillStyle = '#78a85e';
        ctx.fillRect(markX - 1, 1, 1, 2);
        ctx.fillRect(markX, 0, 2, 1);
        ctx.fillRect(markX + 1, 2, 2, 1);
        ctx.fillStyle = '#e8c66a';
        ctx.fillRect(markX - 2, 0, 1, 1);
      } else if (activity === 'reading') {
        // An open book and a slow, paired page glint anchor quiet reading.
        ctx.fillStyle = '#8b6248';
        ctx.fillRect(markX - 3, 1, 3, 2);
        ctx.fillRect(markX, 1, 3, 2);
        ctx.fillStyle = '#ead9b4';
        ctx.fillRect(markX - 2, 1, 2, 1);
        ctx.fillRect(markX + 1, 1, 2, 1);
        ctx.fillStyle = workPulse > 0.5 ? '#fff0c2' : '#d7b475';
        ctx.fillRect(markX + (workPulse > 0.5 ? 3 : -3), -1, 1, 1);
      } else if (activity === 'socializing') {
        // Two neighboring footprints with a warm shared conversational spark.
        ctx.fillStyle = '#c99c82';
        ctx.fillRect(markX - 3, 1, 2, 2);
        ctx.fillRect(markX + 2, 1, 2, 2);
        ctx.fillStyle = workPulse > 0.5 ? '#f4d66f' : '#e8bf62';
        ctx.fillRect(markX - 1, -1, 1, 1);
        ctx.fillRect(markX + 1, -1, 1, 1);
      } else if (activity === 'resting' || activity === 'sleeping') {
        // A small folded blanket mark shifts from dusk blue to sleep lavender.
        ctx.fillStyle = activity === 'sleeping' ? '#8e83aa' : '#8da2ad';
        ctx.fillRect(markX - 3, 1, 6, 2);
        ctx.fillRect(markX - 2, 0, 4, 1);
        ctx.fillStyle = activity === 'sleeping' ? '#d7cbe8' : '#d5e2dc';
        ctx.fillRect(markX - 1, 1, 2, 1);
        if (activity === 'sleeping') {
          ctx.fillStyle = '#fff0c2';
          ctx.fillRect(markX + (workPulse > 0.5 ? 3 : -3), -1, 1, 1);
        }
      } else if (activity === 'sewing') {
        // A tiny spool and crossed thread identify hand-stitching at ground level.
        ctx.fillStyle = '#b48bc3';
        ctx.fillRect(markX - 2, 0, 2, 3);
        ctx.fillRect(markX - 3, 0, 4, 1);
        ctx.fillRect(markX - 3, 2, 4, 1);
        ctx.fillStyle = '#f0dcec';
        ctx.fillRect(markX + 1, 0, 1, 1);
        ctx.fillRect(markX + 2, 1, 1, 1);
        ctx.fillRect(markX + 3, 2, 1, 1);
      } else if (activity === 'writing') {
        // A paper slip, ink line, and phase-switched quill tip mark note taking.
        ctx.fillStyle = '#ead9b4';
        ctx.fillRect(markX - 3, 0, 6, 3);
        ctx.fillStyle = '#8b6248';
        ctx.fillRect(markX - 2, 1, 3, 1);
        ctx.fillStyle = workPulse > 0.5 ? '#f4d66f' : '#b7c3cc';
        ctx.fillRect(markX + 2, -1, 1, 1);
      } else if (activity === 'painting') {
        // A small palette with a moving paint dab distinguishes visual arts.
        ctx.fillStyle = '#9b6b48';
        ctx.fillRect(markX - 3, 1, 5, 2);
        ctx.fillStyle = '#e87570';
        ctx.fillRect(markX - 2, 1, 1, 1);
        ctx.fillStyle = '#78a85e';
        ctx.fillRect(markX, 2, 1, 1);
        ctx.fillStyle = '#78c7db';
        ctx.fillRect(markX + 2, workPulse > 0.5 ? 0 : 2, 1, 1);
      } else if (activity === 'exercising' || activity === 'dancing') {
        // Alternating shoe marks and a bright beat make movement activities legible.
        ctx.fillStyle = activity === 'dancing' ? '#b48bc3' : '#8da2ad';
        ctx.fillRect(markX - 4 + traceDrift, 1, 2, 1);
        ctx.fillRect(markX + 2 - traceDrift, 2, 2, 1);
        ctx.fillStyle = activity === 'dancing' ? '#f4d66f' : '#d5e2dc';
        ctx.fillRect(markX + (workPulse > 0.5 ? 2 : -2), -1, 1, 1);
      } else if (activity === 'meditating') {
        // A calm centered cushion and paired breath lights avoid an energetic cue.
        ctx.fillStyle = '#8e83aa';
        ctx.fillRect(markX - 3, 1, 6, 2);
        ctx.fillStyle = '#d7cbe8';
        ctx.fillRect(markX - 1, 0, 1, 1);
        ctx.fillRect(markX + 1, workPulse > 0.5 ? 0 : -1, 1, 1);
      } else if (activity === 'swimming') {
        // Parallel water bands ripple in opposite directions under a swimmer.
        ctx.fillStyle = '#78c7db';
        ctx.fillRect(markX - 4 + traceDrift, 0, 3, 1);
        ctx.fillRect(markX + 1 - traceDrift, 2, 3, 1);
        ctx.fillStyle = '#c4edf0';
        ctx.fillRect(markX + (workPulse > 0.5 ? 3 : -3), 1, 1, 1);
      } else if (activity === 'playing') {
        // A compact instrument silhouette with a periodic note sparkle.
        ctx.fillStyle = '#9b6b48';
        ctx.fillRect(markX - 2, 1, 4, 2);
        ctx.fillStyle = '#d7b475';
        ctx.fillRect(markX - 1, 0, 2, 1);
        ctx.fillStyle = workPulse > 0.5 ? '#f4d66f' : '#b48bc3';
        ctx.fillRect(markX + 3, workPulse > 0.5 ? -1 : 0, 1, 1);
      } else if (activity === 'healing') {
        // A soft clinic cross and clean dressing mark identify care work.
        ctx.fillStyle = '#ead9b4';
        ctx.fillRect(markX - 3, 1, 6, 2);
        ctx.fillStyle = '#e87570';
        ctx.fillRect(markX - 1, 0, 2, 1);
        ctx.fillRect(markX, -1, 1, 3);
        ctx.fillStyle = '#fff0c2';
        ctx.fillRect(markX + 3, workPulse > 0.5 ? 0 : 2, 1, 1);
      } else if (activity === 'gifting') {
        // A tied parcel rests at the feet while the resident offers a present.
        ctx.fillStyle = '#e8bf62';
        ctx.fillRect(markX - 3, 0, 6, 4);
        ctx.fillStyle = '#e87570';
        ctx.fillRect(markX - 1, 0, 2, 4);
        ctx.fillRect(markX - 2, -1, 2, 1);
        ctx.fillRect(markX + 1, -1, 2, 1);
      } else if (activity === 'eating') {
        // Bowl and spoon distinguish a meal break from cooking at a hearth.
        ctx.fillStyle = '#b9784c';
        ctx.fillRect(markX - 3, 1, 6, 2);
        ctx.fillRect(markX - 2, 3, 4, 1);
        ctx.fillStyle = '#e8d39b';
        ctx.fillRect(markX - 2, 0, 4, 1);
        ctx.fillStyle = '#d86d55';
        ctx.fillRect(markX + 1, -1, 1, 1);
      } else if (activity === 'drinking') {
        // A small cup and alternating glint mark a drink pause.
        ctx.fillStyle = '#78c7db';
        ctx.fillRect(markX - 2, 0, 4, 4);
        ctx.fillRect(markX + 2, 1, 2, 2);
        ctx.fillStyle = '#d8e8ee';
        ctx.fillRect(markX - 1, workPulse > 0.5 ? 0 : 1, 2, 1);
      } else if (activity === 'cleaning') {
        // A short broom head and swept dust trail point toward tidying.
        ctx.fillStyle = '#76513b';
        ctx.fillRect(markX, -1, 1, 4);
        ctx.fillStyle = '#c9d0b5';
        ctx.fillRect(markX - 3, 2, 6, 2);
        ctx.fillStyle = '#ead9b4';
        ctx.fillRect(markX - 5 + traceDrift, 1, 1, 1);
      } else if (activity === 'repairing') {
        // A fixed plank with a bright nail reads as repair rather than building.
        ctx.fillStyle = '#a9774d';
        ctx.fillRect(markX - 4, 1, 8, 3);
        ctx.fillStyle = '#d6ae76';
        ctx.fillRect(markX - 3, 2, 6, 1);
        ctx.fillStyle = '#c9d0b5';
        ctx.fillRect(markX + 1, workPulse > 0.5 ? 0 : 1, 1, 2);
      } else if (activity === 'exploring') {
        // A tiny compass rose marks an intentional look-around or exploration.
        ctx.fillStyle = '#91b9cf';
        ctx.fillRect(markX - 3, 0, 6, 4);
        ctx.fillStyle = '#4f6572';
        ctx.fillRect(markX - 1, 1, 2, 2);
        ctx.fillStyle = '#f4d66b';
        ctx.fillRect(markX, workPulse > 0.5 ? 0 : 1, 1, 2);
      }
      ctx.globalAlpha = traceAlpha;
    } else if ((activity === 'fishing' || activity === 'chopping' || activity === 'mining') && activityBlend > 0.001) {
      // Keep water ripples and tool debris on the terrain plane rather than in
      // the torso effect layer. Their compact pulse has matching endpoints and
      // velocity at the activity-loop seam, so fractional frames stay calm.
      const impact = (1 - Math.cos(actionCycle * Math.PI * 2)) / 2;
      const drift = Math.sin(actionCycle * Math.PI * 2) * 1.25;
      const groundAlpha = typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha)
        ? Math.max(0, Math.min(1, ctx.globalAlpha)) : 1;
      ctx.globalAlpha = groundAlpha * activityBlend * (0.1 + impact * 0.28);
      if (activity === 'fishing') {
        ctx.fillStyle = '#c4edf0';
        ctx.fillRect(-5 + drift, 1, 3, 1);
        ctx.fillRect(3 - drift, 2, 2, 1);
        ctx.fillStyle = '#78c7db';
        ctx.fillRect(-3 + drift, 3, 1, 1);
      } else if (activity === 'chopping') {
        ctx.fillStyle = '#8b6248';
        ctx.fillRect(-3 + drift, 2, 6, 1);
        ctx.fillRect(-2 + drift, 1, 4, 1);
        ctx.fillStyle = '#e1c48a';
        ctx.fillRect(-4 + drift, 0, 2, 1);
        ctx.fillRect(3 - drift, 1, 2, 1);
        ctx.fillStyle = '#c99c62';
        ctx.fillRect(1 - drift, 0, 1, 1);
      } else {
        ctx.fillStyle = '#b7c3cc';
        ctx.fillRect(-3 + drift, 2, 6, 1);
        ctx.fillRect(-2 + drift, 1, 4, 1);
        ctx.fillStyle = '#e8d8b8';
        ctx.fillRect(-4 + drift, 0, 2, 1);
        ctx.fillRect(3 - drift, 1, 2, 1);
        ctx.fillStyle = '#d78355';
        ctx.fillRect(1 - drift, 0, 1, 1);
      }
      ctx.globalAlpha = groundAlpha;
    }

    // Local character canvas: 16x20 logical pixels, anchored at the feet.
    // Walking uses distinct stride and passing poses in every direction.
    // Keep the foot contact layer on the original anchor. Grounded work lowers
    // only the upper body below, rather than translating shoes away from the
    // contact shadow during the crouch.
    ctx.translate(workLean + walkLean + idleLean + shoulderCounterLean + reachCounterLean + activityShoulderSettle + idleSway * 0.14, gaitBob + activityBob + toolImpact - idleBreath);
    const rect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x - 8, y - 20, w, h); };
    const outlineColor = outlineFor(p);
    const outlineRect = (x, y, w, h) => rect(x, y, w, h, outlineColor);
    const leg = (gaitStep + activitySway) * movingLegFactor + idleFootShift;
    const footLeg = leg + passStep;
    const arm = (-gaitArm + workReach - activitySway * 0.5) * movingLegFactor + idleArmSettle + idleSway * 0.10;
    // Ground-work crouches lower the torso, head, arms and props as one unit,
    // while the shoes stay on the contact plane above. This keeps the oval
    // shadow attached to the feet and makes tending actions read as a bend.
    if (seated) {
      outlineRect(2, 15, 5, 4); outlineRect(9, 15, 5, 4);
    } else {
      outlineRect(3 + footLeg, 15 + stepLift, 5, 5);
      outlineRect(8 - footLeg, 15 - stepLift, 5, 5);
    }
    if (seated) {
      rect(3, 16, 5, 2, p.pants); rect(8, 16, 5, 2, p.pants);
      rect(2, 18, 5, 1, p.shoes); rect(9, 18, 5, 1, p.shoes);
    } else {
      // Individual foot roll adds a tiny toe-first / heel-first landing cue.
      // It only changes the shoe's top pixel row; the two-row shoe and foot
      // anchor remain planted, and the sinusoid returns smoothly at phase wrap.
      const leftToe = Math.max(0, footRoll), rightToe = Math.max(0, -footRoll);
      const leftHeel = Math.max(0, -footRoll), rightHeel = Math.max(0, footRoll);
      rect(4 + footLeg, 16 + stepLift, 3, 3, p.pants); rect(9 - footLeg, 16 - stepLift, 3, 3, p.pants);
      rect(3 + footLeg, 18 + stepLift, 4, 2, p.shoes); rect(9 - footLeg, 18 - stepLift, 4, 2, p.shoes);
      rect(4 + footLeg, 18 + stepLift, 2, 1, leftToe >= leftHeel ? p.trim : p.accent);
      rect(10 - footLeg, 18 - stepLift, 2, 1, rightToe >= rightHeel ? p.trim : p.accent);
    }
    ctx.save();
    ctx.translate(0, groundCrouch);
    outlineRect(2, 1, 12, 10);
    outlineRect(3, 9, d === 'down' || d === 'up' ? 10 : 11, 9);
    // Seated/quiet activities keep a planted lower body and bring the arms
    // inward; their action loop is layered afterward without foot shuffling.
    // Keep the front/back torso solid; profile gets the same planted core.
    if (d === 'down' || d === 'up') rect(4, 10, 8, 7, p.shirt);
    else rect(4, 10, 9, 7, p.shirt);
    // A restrained directional cloth-light pass gives the torso volume at game
    // zoom without changing its outline or competing with resident-specific marks.
    // The lit shoulder follows the facing while the lower hem stays softly shaded.
    const clothTone = (hex, amount) => {
      const value = Number.parseInt(String(hex).slice(1), 16);
      if (!Number.isFinite(value)) return hex;
      const channel = (shift) => Math.max(0, Math.min(255, ((value >> shift) & 255) + amount));
      return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
    };
    const clothShade = clothTone(p.shirt, -24);
    const clothLight = clothTone(p.shirt, 20);
    if (d === 'down') {
      rect(4, 15, 8, 2, clothShade); rect(4, 10, 2, 1, clothLight);
    } else if (d === 'up') {
      rect(4, 15, 8, 2, clothShade); rect(10, 10, 2, 1, clothLight);
    } else {
      rect(4, 15, 9, 2, clothShade); rect(d === 'right' ? 4 : 11, 10, 2, 1, clothLight);
    }
    // A tiny alternating hem flick gives the outfit a second, independent
    // motion cue: it follows the weight shift but settles with the gait blend.
    // Keep the pixels inside the existing shirt silhouette so no character's
    // footprint, outfit identity or ground-contact anchor changes.
    const hemSway = (gait * 0.45 + activitySway * 0.3 + workReach * 0.12) * (1 - postureBlend * 0.45);
    const hemY = 16 + groundCrouch * 0.35;
    if (d === 'down' || d === 'up') {
      rect(5 + hemSway, hemY, 2, 1, p.accent);
      rect(9 - hemSway, hemY, 2, 1, p.trim);
    } else {
      rect(5 + hemSway, hemY, 2, 1, p.accent);
      rect(10 - hemSway, hemY, 2, 1, p.trim);
    }
    // Two restrained fabric-fold pixels add a second depth cue above the hem.
    // They follow the same caller-owned gait/activity phase, so the shirt does
    // not shimmer on its own clock and the fold motion settles with the body.
    const foldSway = gait * 0.28 + activitySway * 0.18 + workReach * 0.16 + idleBreath * 0.35;
    if (d === 'down') {
      rect(5 + foldSway, 13, 1, 2, clothLight);
      rect(10 - foldSway, 14, 1, 2, clothShade);
    } else if (d === 'up') {
      rect(10 - foldSway, 13, 1, 2, clothLight);
      rect(5 + foldSway, 14, 1, 2, clothShade);
    } else {
      rect(5 + foldSway, 13, 1, 2, clothLight);
      rect(11 - foldSway, 14, 1, 2, clothShade);
    }
    if (seated) {
      rect(2, 13, 3, 3, p.shirt); rect(11, 13, 3, 3, p.shirt);
      rect(3, 15, 2, 2, p.skin); rect(11, 15, 2, 2, p.skin);
    } else if (d === 'down' || d === 'up') {
      rect(3 + arm - gestureLeft * 0.35, 12 + leg - gestureLeft, 2, 4, p.shirt); rect(12 - arm + gestureRight * 0.35, 12 - leg - gestureRight, 2, 4, p.shirt);
      rect(2 + arm - gestureLeft * 0.45, 15 + leg - gestureLeft, 2, 2, p.skin); rect(13 - arm + gestureRight * 0.45, 15 - leg - gestureRight, 2, 2, p.skin);
    } else {
      rect(3 + arm - gestureLeft * 0.35, 12 + leg - gestureLeft, 2, 4, p.shirt); rect(11 - arm + gestureRight * 0.35, 11 - leg - gestureRight, 2, 4, p.shirt);
      rect(2 + arm - gestureLeft * 0.45, 15 + leg - gestureLeft, 2, 2, p.skin); rect(13 - arm + gestureRight * 0.45, 14 - leg - gestureRight, 2, 2, p.skin);
    }
    rect(4, 11, 8, 1, p.trim);
    // Make the waistline read as actual clothing construction: the yoke and
    // narrow belt use the character's own trim, while a tiny buckle anchors it.
    // Keep the stripe inside the torso so all four walking silhouettes stay put.
    rect(5, 16, 6, 1, p.trim);
    rect(7, 16, 2, 1, p.accent);
    rect(7, 16, 1, 1, '#fff0c2');
    // Each resident gets a small belt/sash motif in addition to the shared
    // waistband and buckle. These low pixels stay inside the shirt/pants join,
    // adding a new identity cue without changing the silhouette or foot anchor.
    const drawBeltMark = () => {
      if (p.beltMark === 'flower') { rect(5, 16, 1, 1, p.accent); rect(6, 15, 1, 1, p.trim); rect(6, 16, 1, 1, p.accent); }
      else if (p.beltMark === 'knot') { rect(6, 16, 2, 1, p.accent); rect(7, 15, 1, 1, p.trim); rect(8, 16, 2, 1, p.accent); }
      else if (p.beltMark === 'leaf') { rect(5, 16, 2, 1, p.trim); rect(6, 15, 1, 1, p.accent); rect(7, 16, 2, 1, p.trim); }
      else if (p.beltMark === 'double') { rect(5, 15, 2, 1, p.accent); rect(9, 15, 2, 1, p.trim); rect(6, 16, 1, 1, p.accent); rect(9, 16, 1, 1, p.trim); }
      else if (p.beltMark === 'gem') { rect(6, 15, 3, 1, p.trim); rect(7, 16, 1, 1, p.accent); rect(8, 15, 1, 1, '#fff0c2'); }
      else if (p.beltMark === 'wave') { rect(5, 16, 1, 1, p.accent); rect(6, 15, 1, 1, p.trim); rect(7, 16, 1, 1, p.accent); rect(8, 15, 1, 1, p.trim); rect(9, 16, 1, 1, p.accent); }
      else if (p.beltMark === 'bow') { rect(5, 15, 2, 1, p.accent); rect(8, 15, 2, 1, p.accent); rect(7, 16, 1, 1, p.trim); }
      else if (p.beltMark === 'bar') { rect(5, 15, 2, 1, p.trim); rect(9, 15, 2, 1, p.trim); rect(6, 16, 4, 1, p.accent); }
      else if (p.beltMark === 'moon') { rect(6, 15, 1, 1, p.trim); rect(7, 16, 2, 1, p.accent); rect(9, 15, 1, 1, p.trim); }
      else if (p.beltMark === 'gear') { rect(5, 15, 1, 1, p.trim); rect(6, 16, 4, 1, p.accent); rect(10, 15, 1, 1, p.trim); }
      else if (p.beltMark === 'sprout') { rect(6, 16, 1, 1, p.trim); rect(7, 15, 1, 1, p.accent); rect(8, 16, 1, 1, p.trim); }
      else if (p.beltMark === 'stitch') { rect(5, 15, 1, 1, p.accent); rect(7, 15, 1, 1, p.trim); rect(9, 15, 1, 1, p.accent); rect(6, 16, 1, 1, p.trim); rect(8, 16, 1, 1, p.trim); }
    };
    const drawProfileBeltMark = () => {
      const markColor = p.accent;
      if (p.beltMark === 'flower' || p.beltMark === 'sprout') { rect(9, 15, 1, 1, p.trim); rect(10, 16, 1, 1, markColor); }
      else if (p.beltMark === 'knot' || p.beltMark === 'bow') { rect(9, 15, 2, 1, markColor); rect(10, 16, 1, 1, p.trim); }
      else if (p.beltMark === 'leaf' || p.beltMark === 'wave') { rect(10, 15, 1, 1, markColor); rect(10, 16, 1, 1, p.trim); }
      else if (p.beltMark === 'double' || p.beltMark === 'bar' || p.beltMark === 'gear') { rect(9, 15, 2, 1, p.trim); rect(10, 16, 1, 1, markColor); }
      else if (p.beltMark === 'gem' || p.beltMark === 'moon') { rect(10, 15, 1, 1, '#fff0c2'); rect(10, 16, 1, 1, markColor); }
      else { rect(9, 15, 1, 1, p.trim); rect(10, 16, 1, 1, markColor); }
    };
    if (d === 'down' || d === 'up') drawBeltMark();
    const skinTone = (hex, amount) => {
      const value = Number.parseInt(String(hex).slice(1), 16);
      if (!Number.isFinite(value)) return hex;
      const channel = (shift) => Math.max(0, Math.min(255, ((value >> shift) & 255) + amount));
      return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
    };
    const skinShade = skinTone(p.skin, -16);
    const skinLight = skinTone(p.skin, 14);
    // The head has a tiny, damped follow-through of the existing body weight
    // shift. Keeping it in a local transform lets the neck read as a connected
    // joint rather than a rigid stack, while feet, shadow, outfit marks and all
    // caller-owned phases remain anchored exactly as before.
    const headFollowX = (-walkLean * 0.16 + activitySway * 0.12 + workReach * 0.08
      + reachCounterLean * 0.22) * (1 - seatedBlend * 0.45);
    const headFollowY = (-gaitBob * 0.12 + (activityBob + toolImpact) * 0.10
      - idleBreath * 0.18) * (1 - groundWorkBlend * 0.35);
    ctx.save();
    ctx.translate(headFollowX, headFollowY);
    if (d === 'down' || d === 'up') {
      if (d === 'down') {
        rect(3, 2, 10, 8, p.hair); rect(4, 3, 8, 7, p.skin);
        rect(4, 2, 8, 2, p.hair); rect(3, 4, 2, 4, p.hair); rect(11, 4, 2, 4, p.hair);
        if (activity === 'sleeping' || activity === 'meditating') {
          // Quiet poses close the eyes so sleep and meditation read differently
          // from a resident who is merely standing still.
          rect(5, 6, 2, 1, dark); rect(9, 6, 2, 1, dark);
        } else if (blink) {
          if (walkBlink) {
            rect(5, 6, 2, 1, dark); rect(9, 6, 2, 1, dark);
          } else {
            // Crossfade open eyes into the closed-eye line so fractional caller
            // phases never jump between two differently sized pixel shapes.
            const eyeAlpha = Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1;
            ctx.globalAlpha = eyeAlpha * (1 - idleBlinkAmount);
            rect(5, 6, 1, 1, p.eye || dark); rect(10, 6, 1, 1, p.eye || dark);
            ctx.globalAlpha = eyeAlpha * idleBlinkAmount;
            rect(5, 6, 2, 1, dark); rect(9, 6, 2, 1, dark);
            ctx.globalAlpha = eyeAlpha;
          }
        }
        else { rect(5, 6, 1, 1, p.eye || dark); rect(10, 6, 1, 1, p.eye || dark); }
        const talkMouth = activity === 'socializing' ? Math.max(0, Math.sin(actionCycle * Math.PI * 2)) * activityBlend : 0;
        rect(7, 8, 2, 1, talkMouth > 0.35 ? dark : '#b66f68');
        if (talkMouth > 0.35) rect(7, 9, 2, 1, '#d8877b');
        // A small directional skin-light pass gives the face a readable plane at
        // the enlarged town zoom. Keep it inside the existing head silhouette so
        // resident-specific hair, eyes and face marks remain the stronger cues.
        rect(4, 9, 8, 1, skinShade);
        rect(4, 3, 2, 1, skinLight);
        // Tiny personal face marks provide another readable cue at close zoom.
        if (p.face === 'freckles') { rect(4, 7, 1, 1, '#bd806c'); rect(11, 7, 1, 1, '#bd806c'); }
        if (p.face === 'brow') { rect(5, 5, 2, 1, p.hair); rect(10, 5, 2, 1, p.hair); }
        if (p.face === 'glasses') { rect(4, 5, 3, 2, '#7a6250'); rect(9, 5, 3, 2, '#7a6250'); rect(7, 6, 2, 1, '#7a6250'); rect(5, 6, 1, 1, '#e8bd9f'); rect(10, 6, 1, 1, '#e8bd9f'); }
        if (p.face === 'stubble') { rect(5, 8, 1, 1, '#795746'); rect(10, 8, 1, 1, '#795746'); }
        if (p.face === 'wink') { rect(10, 6, 1, 1, p.skin); rect(9, 5, 2, 1, p.hair); }
        if (p.face === 'beautyMark') rect(11, 8, 1, 1, '#754d52');
        if (p.face === 'lashes') { rect(4, 5, 2, 1, dark); rect(10, 5, 2, 1, dark); }
        if (p.face === 'sunglasses') { rect(4, 5, 3, 2, '#343b3c'); rect(9, 5, 3, 2, '#343b3c'); rect(7, 6, 2, 1, '#343b3c'); }
        if (p.face === 'blush') { rect(3, 7, 2, 1, '#e78b91'); rect(11, 7, 2, 1, '#e78b91'); }
        if (p.face === 'bandage') { rect(8, 5, 3, 1, '#fff0c2'); rect(9, 4, 1, 1, '#fff0c2'); }
        if (p.face === 'dimples') { rect(4, 8, 1, 1, '#bd806c'); rect(11, 8, 1, 1, '#bd806c'); }
        if (p.face === 'monocle') { rect(9, 5, 3, 3, '#d7b475'); rect(10, 6, 1, 1, '#efbf91'); rect(11, 7, 1, 2, '#d7b475'); }
        if (p.style === 'cap') { rect(3, 2, 10, 2, p.trim); rect(5, 1, 6, 1, p.trim); }
        if (p.style === 'pony') rect(12, 4, 2, 4, p.hair);
        if (p.style === 'tie') rect(7, 4, 2, 3, p.hair);
      } else {
        rect(3, 2, 10, 8, p.hair); rect(4, 8, 8, 2, p.skin);
        rect(4, 1, 8, 2, p.hair);
        // Rear-facing silhouettes used to collapse most residents into the same
        // plain hair cap. Give the crown and nape a small style-specific shape,
        // staying within the existing head outline so scale and foot anchoring
        // remain unchanged in all four directions.
        if (p.style === 'bob') { rect(2, 5, 2, 4, p.hair); rect(12, 5, 2, 4, p.hair); rect(4, 9, 8, 2, p.hairLight); }
        else if (p.style === 'short') { rect(5, 0, 6, 2, p.hairLight); rect(6, 8, 4, 1, p.hairLight); }
        else if (p.style === 'crop') { rect(4, 1, 3, 2, p.hairLight); rect(9, 1, 3, 2, p.hair); rect(5, 8, 6, 1, p.hairLight); }
        else if (p.style === 'long') { rect(3, 7, 2, 4, p.hair); rect(11, 7, 2, 4, p.hair); rect(4, 9, 8, 2, p.hairLight); }
        else if (p.style === 'pony') { rect(11, 4, 3, 2, p.hairLight); rect(12, 6, 3, 4, p.hair); rect(13, 8, 2, 2, p.hairLight); }
        else if (p.style === 'tie') { rect(6, 4, 4, 2, p.hairLight); rect(7, 5, 2, 4, p.hair); }
        else if (p.style === 'cap') { rect(3, 2, 10, 2, p.trim); rect(5, 1, 6, 1, p.trim); rect(5, 3, 6, 1, p.accent); }
        else if (p.style === 'fluff') { rect(2, 4, 2, 3, p.hairLight); rect(12, 4, 2, 3, p.hairLight); rect(5, 0, 2, 2, p.hairLight); rect(9, 0, 2, 2, p.hairLight); }
        else if (p.style === 'spike') { rect(4, 0, 2, 3, p.hairLight); rect(7, 0, 2, 2, p.hair); rect(10, 0, 2, 3, p.hairLight); }
        else if (p.style === 'curl') { rect(2, 4, 3, 3, p.hairLight); rect(11, 4, 3, 3, p.hairLight); rect(5, 8, 2, 2, p.hairLight); rect(9, 8, 2, 2, p.hairLight); }
        else if (p.style === 'wave') { rect(3, 3, 3, 2, p.hairLight); rect(8, 2, 4, 2, p.hairLight); rect(11, 6, 3, 3, p.hair); }
        else if (p.style === 'part') { rect(8, 1, 4, 2, p.hairLight); rect(10, 3, 3, 2, p.hair); }
        if (p.style === 'cap') { rect(3, 2, 10, 2, p.trim); rect(5, 1, 6, 1, p.trim); }
        if (p.style === 'pony') rect(12, 4, 2, 4, p.hair);
      }
    } else {
      // Profile silhouette; mirror the same readable profile to either side.
      ctx.save();
      if (d === 'left') { ctx.translate(0, 0); ctx.scale(-1, 1); }
      if (seated) {
        rect(4, 10, 9, 7, p.shirt); rect(2, 13, 3, 3, p.shirt); rect(11, 13, 3, 3, p.shirt);
        rect(3, 15, 2, 2, p.skin); rect(11, 15, 2, 2, p.skin);
      } else {
        rect(4 + footLeg, 16 + stepLift, 3, 3, p.pants); rect(9 - footLeg, 16 - stepLift, 3, 3, p.pants);
        rect(3 + footLeg, 18 + stepLift, 4, 2, p.shoes); rect(9 - footLeg, 18 - stepLift, 4, 2, p.shoes);
        rect(4, 10, 9, 7, p.shirt);
        // Profile redraws the torso after the shared front/back waist pass, so
        // restore a compact side-facing waistband here rather than letting it
        // disappear beneath the shirt. The buckle stays toward the visible front.
        rect(5, 16, 7, 1, p.trim);
        rect(9, 16, 2, 1, p.accent);
        rect(9, 16, 1, 1, '#fff0c2');
        drawProfileBeltMark();
        rect(3 + arm - gestureLeft * 0.35, 12 + leg - gestureLeft, 2, 4, p.shirt); rect(11 - arm + gestureRight * 0.35, 11 - leg - gestureRight, 2, 4, p.shirt);
      }
      rect(4, 11, 8, 1, p.trim);
      rect(4, 2, 9, 8, p.hair); rect(5, 3, 7, 7, p.skin); rect(4, 2, 8, 2, p.hair); rect(4, 4, 2, 4, p.hair);
      const profileBlink = blink;
      if (profileBlink) {
        if (walkBlink) {
          rect(10, 6, 2, 1, dark);
        } else {
          // Match the front-facing eyelid crossfade so profile blinks remain
          // smooth when idlePhase is fractional instead of switching abruptly.
          const eyeAlpha = Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1;
          ctx.globalAlpha = eyeAlpha * (1 - idleBlinkAmount);
          rect(10, 6, 1, 1, p.eye || dark);
          ctx.globalAlpha = eyeAlpha * idleBlinkAmount;
          rect(10, 6, 2, 1, dark);
          ctx.globalAlpha = eyeAlpha;
        }
      } else rect(10, 6, 1, 1, p.eye || dark);
      // Side-facing residents now share the conversation's caller-owned phase:
      // a tiny lower-face mouth opens and closes in sync with the alternating
      // gesture, then fades away with activityBlend instead of popping on/off.
      if (activity === 'socializing' && activityBlend > 0) {
        const talkMouth = Math.max(0, Math.sin(actionCycle * Math.PI * 2)) * activityBlend;
        const mouthAlpha = Number.isFinite(ctx.globalAlpha) ? ctx.globalAlpha : 1;
        ctx.globalAlpha = mouthAlpha * talkMouth;
        rect(10, 8, 2, 1, '#713f3b');
        ctx.globalAlpha = mouthAlpha * talkMouth * 0.72;
        rect(10, 9, 1, 1, '#d8877b');
        ctx.globalAlpha = mouthAlpha;
      }
      // Keep a few signature facial cues legible in profile, not only when the
      // resident happens to face the camera. These stay within the head pixels.
      if (p.face === 'glasses') { rect(9, 5, 3, 2, '#7a6250'); rect(10, 6, 1, 1, '#e8bd9f'); }
      if (p.face === 'sunglasses') rect(9, 5, 3, 2, '#343b3c');
      if (p.face === 'blush' || p.face === 'freckles') rect(11, 7, 1, 1, p.face === 'blush' ? '#e78b91' : '#bd806c');
      if (p.face === 'stubble') { rect(9, 8, 1, 1, '#795746'); rect(11, 8, 1, 1, '#795746'); }
      if (p.face === 'bandage') { rect(9, 5, 3, 1, '#fff0c2'); rect(10, 4, 1, 1, '#fff0c2'); }
      if (p.face === 'monocle') { rect(9, 5, 3, 3, '#d7b475'); rect(10, 6, 1, 1, '#efbf91'); rect(11, 7, 1, 2, '#d7b475'); }
      if (p.style === 'cap') rect(3, 2, 10, 2, p.trim);
      ctx.restore();
    }

    ctx.restore();

    ctx.save();
    if (d === 'left') ctx.scale(-1, 1);
    drawMoodFace(mood, d, rect);
    ctx.restore();

    drawActivityFace(ctx, activity, d, actionCycle, activityBlend, rect);

    // Distinctive hair silhouettes and small profession/personality accents.
    // The profile body is mirrored for left-facing residents, so mirror these
    // overlays too; otherwise ponytails, satchels, and badges stay on the wrong side.
    ctx.save();
    if (d === 'left') ctx.scale(-1, 1);
    // Hair tips respond to both travel and a resident's active weight shift. The
    // activity terms are already blended by the caller's task envelope, so hair
    // settles into an idle silhouette as work ends instead of stopping abruptly.
    const hairResponse = p.style === 'pony' || p.style === 'long' ? 1.2
      : p.style === 'curl' || p.style === 'fluff' ? 0.72 : 0.48;
    // Loose hair follows the body's local acceleration rather than only its
    // position. This small velocity-shaped lag is zero at standing and gait
    // extrema, so it adds a soft overshoot between steps without introducing a
    // renderer clock or a discontinuity at the 0/4 phase seam.
    const hairFollowThrough = Math.sin(phase * Math.PI) * movementBlend * 0.22;
    const hairRecovery = Math.sin(phase * Math.PI * 2) * movementBlend * 0.09;
    const hairDrift = gait * 0.3 + hairFollowThrough + hairRecovery + (activitySway * 0.45 + workReach * 0.22) * hairResponse + idleBreath * hairResponse * 0.7;
    // Loose accessories share the movement envelope rather than staying pasted to
    // the torso. Keep the sway subtle so a walking bag/scarf follows the same
    // continuous gait without changing the resident's foot anchor.
    const ornamentRhythm = ornamentRhythms[p.walkStyle] || [0.14, 0];
    const idleAccessorySway = Math.sin(idlePhase * Math.PI / 2 * 2 + ornamentRhythm[1])
      * ornamentRhythm[0] * (1 - movementBlend) * (activity ? 0 : 1);
    const accessorySway = gait * 0.38 + (working ? workReach * 0.16 : 0) + idleAccessorySway;
    if (p.style === 'bob' || p.style === 'long') rect(2, 6 + hairDrift, 2, 5, p.hair);
    if (p.style === 'long') rect(12, 6 - hairDrift, 2, 5, p.hair);
    if (p.style === 'pony') rect(12, 4 + hairDrift, 2, 4, p.hair);
    // Loose ends get a style-specific gait response so long cuts, curls, and
    // tied hair feel like different silhouettes in motion, not just recolors.
    // `hairDrift` comes from the same interpolated gait envelope as the limbs.
    if (p.style === 'pony') { rect(13 + hairDrift * 0.35, 7 + hairDrift, 2, 3, p.hair); rect(14 + hairDrift * 0.35, 8 + hairDrift, 1, 1, p.hairLight); }
    if (p.style === 'long') { rect(2, 10 + hairDrift, 1, 2, p.hairLight); rect(13, 10 - hairDrift, 1, 2, p.hair); }
    if (p.style === 'bob') { rect(2, 10 + hairDrift, 1, 1, p.hairLight); rect(13, 10 - hairDrift, 1, 1, p.hair); }
    if (p.style === 'curl') { rect(2, 7 + hairDrift, 2, 2, p.hair); rect(12, 7 - hairDrift, 2, 2, p.hairLight); }
    if (p.style === 'fluff') { rect(2, 5 + hairDrift, 2, 2, p.hairLight); rect(12, 5 - hairDrift, 2, 2, p.hair); }
    if (p.style === 'wave') { rect(2, 5 + hairDrift, 1, 2, p.hair); rect(12, 6 - hairDrift, 2, 2, p.hairLight); }
    if (p.style === 'bob') { rect(3, 8 + hairDrift, 2, 3, p.hairLight); rect(11, 8 - hairDrift, 2, 3, p.hair); }
    if (p.style === 'long') { rect(2, 9 + hairDrift, 2, 3, p.hairLight); rect(12, 9 - hairDrift, 2, 3, p.hairLight); }
    // Give the simpler cuts a silhouette cue too; these details remain visible
    // from the back and profile without depending on face pixels.
    if (p.style === 'short') { rect(3, 3, 2, 2, p.hairLight); rect(11, 3, 2, 2, p.hair); }
    if (p.style === 'crop') { rect(5, 1, 5, 1, p.hairLight); rect(4, 2, 2, 2, p.hair); rect(10, 2, 2, 2, p.hair); }
    if (p.style === 'part') { rect(9, 1, 3, 2, p.hairLight); rect(11, 3, 2, 2, p.hair); }
    if (p.style === 'tie') { rect(6, 1, 4, 2, p.hairLight); rect(7, 3, 2, 2, p.hair); }
    if (p.style === 'wave') { rect(3, 2, 2, 2, p.hairLight); rect(11, 5, 2, 2, p.hair); }
    if (p.style === 'fluff') { rect(2, 3, 2, 3, p.hair); rect(12, 3, 2, 3, p.hair); rect(5, 1, 2, 2, p.hair); rect(9, 1, 2, 2, p.hair); }
    if (p.style === 'curl') { rect(2, 3, 2, 3, p.hair); rect(12, 3, 2, 3, p.hair); rect(3, 1, 2, 2, p.hair); rect(11, 1, 2, 2, p.hair); }
    if (p.style === 'spike') { rect(5, 0, 2, 2, p.hair); rect(9, 0, 2, 2, p.hair); }
    if (p.style === 'wave' || p.style === 'part') rect(10, 2, 3, 2, p.hair);
    // Give every remaining cut a genuinely different silhouette, not just a
    // different palette. These small locks stay inside the 16px head and read
    // from the back/profile as well as the front; the left-side transform above
    // mirrors them together with the rest of the resident's hair.
    if (p.style === 'short') { rect(4, 5, 2, 2, p.hair); rect(10, 4, 2, 2, p.hairLight); }
    if (p.style === 'part') { rect(4, 3, 3, 1, p.hairLight); rect(5, 4, 2, 2, p.hair); }
    if (p.style === 'tie') { rect(4, 3, 2, 2, p.hair); rect(10, 3, 2, 2, p.hairLight); }
    if (p.style === 'pony') { rect(12, 5, 2, 2, p.hairLight); rect(13, 7, 2, 3, p.hair); }
    if (p.style === 'cap') { rect(2, 3, 12, 1, p.hairLight); rect(4, 0, 8, 1, p.hair); }
    if (p.style === 'fluff') { rect(3, 6, 2, 2, p.hairLight); rect(11, 6, 2, 2, p.hairLight); }
    if (p.style === 'spike') { rect(4, 2, 2, 2, p.hair); rect(10, 2, 2, 2, p.hairLight); }
    if (p.style === 'curl') { rect(4, 5, 2, 2, p.hairLight); rect(10, 5, 2, 2, p.hairLight); rect(6, 8, 2, 1, p.hair); }
    if (p.style === 'wave') { rect(3, 4, 2, 2, p.hairLight); rect(9, 2, 3, 1, p.hairLight); }
    if (p.style === 'bob') { rect(4, 4, 2, 2, p.hairLight); rect(10, 4, 2, 2, p.hair); }
    // Back-facing and profile silhouettes also get a highlight, so hair identity
    // remains visible from every direction rather than becoming a flat block.
    // Let that highlight lag by a fraction of the same hair motion as the loose
    // locks: even cropped cuts get a quiet, readable response to gait and breath.
    if (d === 'up') { rect(5 + hairDrift * 0.35, 3, 2, 1, p.hairLight); rect(9 - hairDrift * 0.35, 5, 2, 1, p.hairLight); }
    else if (d !== 'down') rect(6 + hairDrift * 0.4, 3, 2, 1, p.hairLight);
    else rect(6 + hairDrift * 0.4, 2, 2, 1, p.hairLight);

    // Hair ornaments lag just behind loose locks, rather than reading as pins
    // painted onto a still head. The same caller-driven drift keeps this motion
    // continuous through gait, work, and idle breathing without a new clock.
    ctx.save();
    ctx.translate(hairDrift * 0.24, hairDrift * 0.12);
    if (p.hairMark === 'clip') { rect(11, 4, 2, 1, p.trim); rect(11, 5, 1, 1, p.accent); }
    else if (p.hairMark === 'part') { rect(5, 2, 3, 1, p.hairLight); rect(7, 3, 2, 1, p.trim); }
    else if (p.hairMark === 'star') { rect(4, 3, 1, 1, p.trim); rect(5, 2, 1, 1, p.accent); rect(6, 3, 1, 1, p.trim); rect(5, 4, 1, 1, p.trim); }
    else if (p.hairMark === 'crest') { rect(6, 1, 4, 1, p.accent); rect(7, 0, 2, 1, p.trim); }
    else if (p.hairMark === 'dot') { rect(11, 3, 1, 1, p.accent); rect(12, 4, 1, 1, p.trim); }
    else if (p.hairMark === 'leaf') { rect(3, 3, 2, 1, p.accent); rect(4, 2, 1, 1, p.trim); rect(5, 3, 1, 1, p.trim); }
    else if (p.hairMark === 'bow') { rect(11, 4, 2, 2, p.accent); rect(10, 4, 1, 1, p.trim); rect(13, 5, 1, 1, p.trim); }
    else if (p.hairMark === 'band') { rect(3, 4, 9, 1, p.trim); rect(4, 4, 2, 1, p.accent); }
    else if (p.hairMark === 'spark') { rect(4, 2, 1, 1, p.trim); rect(5, 3, 1, 1, p.accent); rect(6, 2, 1, 1, p.trim); }
    else if (p.hairMark === 'sprout') { rect(7, 1, 1, 2, p.accent); rect(6, 1, 1, 1, p.trim); rect(8, 0, 1, 1, p.trim); }
    else if (p.hairMark === 'streak') { rect(4, 3, 4, 1, p.accent); rect(5, 4, 3, 1, p.trim); }
    ctx.restore();

    // Ear-side ornaments get a softer, shorter secondary swing than the hair
    // ornaments: the tiny lag keeps beads, rings and leaves from looking painted
    // onto the cheek, while staying inside the 16px silhouette in all facings.
    ctx.save();
    ctx.translate(hairDrift * 0.14, hairDrift * 0.32);
    if (p.earMark === 'pearl') rect(12, 7, 1, 1, p.trim);
    else if (p.earMark === 'bar') { rect(12, 6, 1, 2, p.accent); rect(13, 7, 1, 1, p.trim); }
    else if (p.earMark === 'gem') { rect(12, 7, 1, 1, p.accent); rect(13, 8, 1, 1, p.trim); }
    else if (p.earMark === 'notch') rect(12, 7, 1, 1, p.hairLight);
    else if (p.earMark === 'stud') rect(12, 8, 1, 1, p.accent);
    else if (p.earMark === 'leaf') { rect(12, 6, 1, 2, p.accent); rect(13, 6, 1, 1, p.trim); }
    else if (p.earMark === 'bow') { rect(12, 6, 2, 1, p.accent); rect(13, 7, 1, 1, p.trim); }
    else if (p.earMark === 'ring') { rect(12, 7, 1, 2, p.trim); rect(13, 8, 1, 1, p.accent); }
    else if (p.earMark === 'star') { rect(12, 6, 1, 1, p.trim); rect(13, 7, 1, 1, p.accent); rect(12, 8, 1, 1, p.trim); }
    else if (p.earMark === 'tag') { rect(12, 6, 2, 1, p.trim); rect(13, 7, 1, 2, p.accent); }
    else if (p.earMark === 'sprout') { rect(12, 7, 1, 2, p.accent); rect(13, 6, 1, 1, p.trim); }
    else if (p.earMark === 'chain') { rect(12, 6, 1, 1, p.trim); rect(12, 8, 1, 1, p.accent); rect(13, 9, 1, 1, p.trim); }
    ctx.restore();

    // A resident-specific shoulder insignia gives each outfit a high-contrast
    // silhouette cue even when the torso pin is hidden by a carried prop.
    // Keep the mark inside the existing sleeve/shoulder footprint in every view.
    if (p.beltMark === 'flower') { rect(4, 12, 1, 1, p.trim); rect(5, 11, 1, 1, p.accent); rect(6, 12, 1, 1, p.trim); }
    else if (p.beltMark === 'knot') { rect(4, 12, 1, 2, p.accent); rect(5, 11, 1, 1, p.trim); rect(6, 12, 1, 2, p.accent); }
    else if (p.beltMark === 'leaf') { rect(4, 12, 2, 1, p.trim); rect(5, 11, 1, 1, p.accent); rect(6, 13, 1, 1, p.trim); }
    else if (p.beltMark === 'double') { rect(4, 11, 3, 1, p.accent); rect(4, 13, 3, 1, p.trim); }
    else if (p.beltMark === 'gem') { rect(4, 11, 2, 1, p.trim); rect(5, 12, 1, 1, '#fff0c2'); rect(6, 13, 1, 1, p.accent); }
    else if (p.beltMark === 'wave') { rect(4, 11, 1, 1, p.trim); rect(5, 12, 1, 1, p.accent); rect(6, 13, 1, 1, p.trim); }
    else if (p.beltMark === 'bow') { rect(4, 11, 1, 1, p.accent); rect(6, 11, 1, 1, p.accent); rect(5, 12, 1, 2, p.trim); }
    else if (p.beltMark === 'bar') { rect(4, 11, 3, 1, p.trim); rect(5, 12, 1, 2, p.accent); }
    else if (p.beltMark === 'moon') { rect(4, 11, 2, 1, p.trim); rect(4, 12, 1, 1, p.accent); rect(5, 13, 2, 1, p.trim); }
    else if (p.beltMark === 'gear') { rect(4, 11, 1, 1, p.trim); rect(5, 12, 1, 2, p.accent); rect(6, 11, 1, 1, p.trim); }
    else if (p.beltMark === 'sprout') { rect(5, 12, 1, 2, p.accent); rect(4, 11, 1, 1, p.trim); rect(6, 11, 1, 1, p.trim); }
    else if (p.beltMark === 'stitch') { rect(4, 11, 1, 1, p.accent); rect(5, 12, 1, 1, p.trim); rect(6, 13, 1, 1, p.accent); }
    rect(10, 12, 1, 1, p.trim);
    rect(10, 13, 1, 1, p.accent);

    // A second, resident-specific garment motif sits at the neckline/back yoke.
    // These small silhouettes remain visible when hands or carried props cover the chest.
    if (p.collarMark === 'scallop') { rect(6, 10, 1, 2, p.trim); rect(8, 11, 1, 1, p.accent); rect(9, 10, 1, 2, p.trim); }
    else if (p.collarMark === 'double') { rect(6, 10, 1, 3, p.accent); rect(9, 10, 1, 3, p.accent); rect(7, 11, 2, 1, p.trim); }
    else if (p.collarMark === 'cross') { rect(7, 10, 2, 1, p.trim); rect(7, 11, 2, 2, p.accent); rect(6, 12, 4, 1, p.trim); }
    else if (p.collarMark === 'stripe') { rect(6, 10, 4, 1, p.trim); rect(7, 11, 2, 1, p.accent); }
    else if (p.collarMark === 'diamond') { rect(7, 10, 2, 1, p.trim); rect(6, 11, 4, 1, p.accent); rect(7, 12, 2, 1, p.trim); }
    else if (p.collarMark === 'notch') { rect(6, 10, 1, 2, p.trim); rect(7, 11, 2, 1, p.accent); rect(9, 10, 1, 2, p.trim); }
    else if (p.collarMark === 'bowtie') { rect(6, 10, 2, 2, p.accent); rect(8, 10, 2, 2, p.accent); rect(7, 10, 2, 1, p.trim); }
    else if (p.collarMark === 'wave') { rect(6, 10, 2, 1, p.trim); rect(8, 11, 2, 1, p.accent); rect(6, 12, 2, 1, p.trim); }
    else if (p.collarMark === 'moon') { rect(6, 10, 3, 1, p.trim); rect(6, 11, 1, 1, p.accent); rect(8, 11, 1, 1, p.accent); rect(7, 12, 1, 1, p.trim); }
    else if (p.collarMark === 'tabs') { rect(6, 10, 1, 3, p.trim); rect(9, 10, 1, 3, p.accent); rect(7, 11, 2, 1, '#f0d39c'); }
    else if (p.collarMark === 'leaf') { rect(6, 10, 2, 1, p.trim); rect(7, 11, 2, 1, p.accent); rect(8, 12, 2, 1, p.trim); }
    else if (p.collarMark === 'apron') { rect(6, 10, 4, 1, p.trim); rect(7, 11, 2, 2, p.accent); rect(8, 12, 1, 1, '#fff0c2'); }

    // Small woven garment marks sit below the collar and above the waist so
    // each resident keeps a readable textile signature in front, rear and profile.
    // They ride the torso's existing movement rather than starting another clock.
    const weaveY = 13 + groundCrouch * 0.4;
    const weaveShift = accessorySway * 0.35;
    if (p.clothMark === 'sprig') { rect(7 + weaveShift, weaveY, 1, 3, p.trim); rect(6 + weaveShift, weaveY + 1, 1, 1, p.accent); rect(8 + weaveShift, weaveY + 2, 1, 1, p.accent); }
    else if (p.clothMark === 'pocket') { rect(9 + weaveShift, weaveY, 3, 2, p.trim); rect(10 + weaveShift, weaveY + 1, 1, 1, p.accent); }
    else if (p.clothMark === 'book') { rect(6 + weaveShift, weaveY, 2, 3, p.trim); rect(8 + weaveShift, weaveY + 1, 2, 2, p.accent); rect(7 + weaveShift, weaveY + 1, 1, 1, '#fff0c2'); }
    else if (p.clothMark === 'wave') { rect(5 + weaveShift, weaveY, 2, 1, p.trim); rect(7 + weaveShift, weaveY + 1, 2, 1, p.accent); rect(9 + weaveShift, weaveY, 2, 1, p.trim); }
    else if (p.clothMark === 'sun') { rect(7 + weaveShift, weaveY, 2, 2, p.accent); rect(6 + weaveShift, weaveY + 1, 1, 1, p.trim); rect(9 + weaveShift, weaveY + 1, 1, 1, p.trim); }
    else if (p.clothMark === 'vine') { rect(5 + weaveShift, weaveY, 1, 3, p.trim); rect(6 + weaveShift, weaveY + 1, 2, 1, p.accent); rect(8 + weaveShift, weaveY + 2, 2, 1, p.trim); }
    else if (p.clothMark === 'heart') { rect(7 + weaveShift, weaveY, 1, 1, p.trim); rect(9 + weaveShift, weaveY, 1, 1, p.trim); rect(7 + weaveShift, weaveY + 1, 3, 1, p.accent); rect(8 + weaveShift, weaveY + 2, 1, 1, p.accent); }
    else if (p.clothMark === 'anchor') { rect(7 + weaveShift, weaveY, 1, 3, p.trim); rect(5 + weaveShift, weaveY + 1, 5, 1, p.accent); rect(6 + weaveShift, weaveY + 2, 1, 1, p.trim); rect(8 + weaveShift, weaveY + 2, 1, 1, p.trim); }
    else if (p.clothMark === 'sparkle') { rect(7 + weaveShift, weaveY, 1, 3, p.accent); rect(6 + weaveShift, weaveY + 1, 3, 1, p.trim); rect(10 + weaveShift, weaveY + 2, 1, 1, p.accent); }
    else if (p.clothMark === 'gear') { rect(6 + weaveShift, weaveY, 3, 1, p.trim); rect(5 + weaveShift, weaveY + 1, 1, 2, p.accent); rect(7 + weaveShift, weaveY + 1, 2, 2, p.accent); rect(9 + weaveShift, weaveY + 1, 1, 2, p.trim); }
    else if (p.clothMark === 'seed') { rect(7 + weaveShift, weaveY, 2, 2, p.trim); rect(8 + weaveShift, weaveY + 1, 1, 2, p.accent); }
    else if (p.clothMark === 'thread') { rect(5 + weaveShift, weaveY, 1, 1, p.accent); rect(6 + weaveShift, weaveY + 1, 1, 1, p.trim); rect(7 + weaveShift, weaveY + 2, 1, 1, p.accent); rect(8 + weaveShift, weaveY + 1, 1, 1, p.trim); rect(9 + weaveShift, weaveY, 1, 1, p.accent); }

    // Outfit signatures are deliberately tiny, high-contrast pixel motifs.
    if (p.detail === 'apron') { rect(6, 13, 4, 4, p.trim); rect(6, 16, 1, 1, '#fff0c2'); }
    if (p.detail === 'vest') { rect(6, 11, 1, 3, p.trim); rect(9, 11, 1, 3, p.trim); }
    if (p.detail === 'satchel') { rect(2 + accessorySway, 12, 2, 4, p.trim); rect(3 + accessorySway, 12, 2, 1, '#eee0bd'); }
    if (p.detail === 'scarf') { rect(6, 10, 4, 2, p.trim); rect(9 + accessorySway, 11, 1, 2, p.trim); }
    if (p.detail === 'collar') { rect(5, 10, 2, 1, '#fff1c7'); rect(9, 10, 2, 1, '#fff1c7'); }
    if (p.detail === 'brooch') { rect(10, 11, 1, 1, '#f4d66f'); rect(10, 12, 1, 1, '#fff2a8'); }
    if (p.detail === 'toolbelt') { rect(5, 15, 6, 1, p.trim); rect(10, 14, 2, 2, '#6d523a'); }
    if (p.detail === 'hat') { rect(3, 1, 10, 2, p.trim); rect(5, 0, 6, 1, '#c4d698'); }

    // Small garment construction details keep the outfits readable at game scale.
    // Put the marks on the torso (not the face) so they survive all four views.
    if (p.detail === 'apron') {
      rect(6, 14, 1, 1, '#fff0c2'); rect(9, 14, 1, 1, '#fff0c2');
      rect(5, 16, 1, 1, p.shirt); rect(10, 16, 1, 1, p.shirt);
    } else if (p.detail === 'vest') {
      rect(7, 12, 1, 1, '#f0d39c'); rect(7, 14, 1, 1, '#f0d39c');
      rect(5, 16, 1, 1, p.trim); rect(10, 16, 1, 1, p.trim);
    } else if (p.detail === 'satchel') {
      rect(5, 11, 1, 3, p.trim); rect(10 + accessorySway, 15, 1, 1, '#eee0bd');
    } else if (p.detail === 'scarf') {
      rect(7, 12, 2, 1, '#fff0c2'); rect(10 + accessorySway, 16, 1, 1, p.trim);
    } else if (p.detail === 'collar') {
      rect(7, 12, 2, 2, '#f3e5bd'); rect(7, 14, 2, 1, p.trim);
    } else if (p.detail === 'brooch') {
      rect(6, 14, 1, 2, p.trim); rect(9, 16, 2, 1, '#d4c894');
    } else if (p.detail === 'toolbelt') {
      rect(6, 12, 1, 2, '#d8c39a'); rect(9, 12, 1, 2, '#d8c39a');
    } else if (p.detail === 'hat') {
      rect(6, 12, 4, 1, '#d6e3ad'); rect(7, 14, 2, 1, p.trim);
    }
    // Give the rear view its own clothing construction instead of leaving every
    // resident with the same flat shirt panel. These marks stay within the torso
    // and echo each resident's front-facing signature without pretending to be a
    // second copy of the front accessory.
    if (d === 'up') {
      if (p.detail === 'apron') { rect(5, 11, 1, 3, p.trim); rect(10, 11, 1, 3, p.trim); rect(6, 14, 4, 1, p.trim); }
      else if (p.detail === 'vest') { rect(6, 12, 4, 1, p.trim); rect(7, 13, 1, 2, '#f0d39c'); }
      else if (p.detail === 'satchel') { rect(5, 11, 1, 4, p.trim); rect(10, 11, 1, 3, p.trim); rect(6, 14, 4, 1, '#eee0bd'); }
      else if (p.detail === 'scarf') { rect(5, 10, 6, 2, p.trim); rect(6, 12, 4, 1, '#fff0c2'); }
      else if (p.detail === 'collar') { rect(5, 10, 2, 2, '#fff1c7'); rect(9, 10, 2, 2, '#fff1c7'); rect(7, 12, 2, 1, p.trim); }
      else if (p.detail === 'brooch') { rect(6, 11, 4, 1, p.trim); rect(7, 12, 2, 1, '#f4d66f'); }
      else if (p.detail === 'toolbelt') { rect(5, 15, 6, 1, p.trim); rect(7, 14, 2, 1, '#d8c39a'); }
      else if (p.detail === 'hat') { rect(6, 10, 4, 1, '#d6e3ad'); rect(5, 11, 6, 1, p.trim); }
    }
    // Personal pins use the same palette accent and torso anchor in every view.
    if (p.pin === 'flower') { rect(7, 14, 1, 1, p.accent); rect(6, 15, 1, 1, p.accent); rect(8, 15, 1, 1, p.accent); rect(7, 16, 1, 1, p.trim); }
    else if (p.pin === 'bar') { rect(6, 15, 4, 1, p.accent); }
    else if (p.pin === 'ribbon') { rect(7, 14, 2, 2, p.accent); rect(5, 14, 2, 1, p.trim); rect(9, 14, 2, 1, p.trim); rect(6, 15, 1, 2, p.trim); rect(9, 15, 1, 2, p.trim); }
    else if (p.pin === 'diamond') { rect(7, 14, 2, 1, p.accent); rect(7, 15, 2, 1, p.trim); }
    else if (p.pin === 'cross') { rect(7, 14, 2, 3, p.accent); rect(6, 15, 4, 1, p.trim); }
    else if (p.pin === 'dot') { rect(7, 15, 2, 2, p.accent); }
    else if (p.pin === 'leaf') { rect(7, 14, 2, 2, p.accent); rect(6, 16, 2, 1, p.trim); }
    else if (p.pin === 'star') { rect(7, 14, 2, 3, p.accent); rect(6, 15, 4, 1, p.trim); }
    else if (p.pin === 'wave') { rect(6, 14, 2, 1, p.accent); rect(8, 15, 2, 1, p.trim); rect(6, 16, 2, 1, p.accent); }
    else if (p.pin === 'square') { rect(6, 14, 4, 3, p.accent); rect(7, 15, 2, 1, p.trim); }
    else if (p.pin === 'moon') { rect(7, 14, 2, 3, p.accent); rect(6, 14, 1, 1, p.trim); rect(6, 16, 1, 1, p.trim); rect(8, 15, 1, 1, p.trim); }
    else if (p.pin === 'sprout') { rect(7, 15, 1, 2, p.accent); rect(6, 14, 2, 1, p.trim); rect(8, 13, 2, 1, p.accent); }
    // A shared pair of tiny sleeve pixels gives the shirt a finished edge;
    // resident-specific trim color keeps the cue consistent with each palette.
    rect(3, 14, 1, 1, p.trim); rect(12, 14, 1, 1, p.trim);
    // Personal sleeve cuffs are placed on the moving arm pixels, making each
    // outfit readable in motion as well as at rest. The enclosing profile
    // transform mirrors these marks for left-facing residents.
    const sleeveY = 13 + leg;
    const sleeveLeftX = 3 + arm, sleeveRightX = d === 'down' || d === 'up' ? 12 - arm : 11 - arm;
    if (p.sleeveMark === 'petal') { rect(sleeveLeftX, sleeveY, 2, 1, p.accent); rect(sleeveRightX, sleeveY, 2, 1, p.trim); }
    else if (p.sleeveMark === 'bar') { rect(sleeveLeftX, sleeveY, 2, 1, p.trim); rect(sleeveRightX, sleeveY, 2, 1, p.accent); }
    else if (p.sleeveMark === 'cross') { rect(sleeveLeftX, sleeveY, 1, 2, p.trim); rect(sleeveLeftX - .5, sleeveY + .5, 2, 1, p.accent); rect(sleeveRightX, sleeveY, 1, 2, p.accent); }
    else if (p.sleeveMark === 'double') { rect(sleeveLeftX, sleeveY, 2, 1, p.trim); rect(sleeveLeftX, sleeveY + 1, 2, 1, p.accent); rect(sleeveRightX, sleeveY, 2, 1, p.accent); }
    else if (p.sleeveMark === 'dots') { rect(sleeveLeftX, sleeveY, 1, 1, p.accent); rect(sleeveRightX + 1, sleeveY, 1, 1, p.trim); }
    else if (p.sleeveMark === 'leaf') { rect(sleeveLeftX, sleeveY, 1, 1, p.trim); rect(sleeveLeftX + 1, sleeveY + 1, 1, 1, p.accent); rect(sleeveRightX, sleeveY, 1, 1, p.accent); }
    else if (p.sleeveMark === 'bow') { rect(sleeveLeftX, sleeveY, 1, 1, p.trim); rect(sleeveLeftX + 1, sleeveY + 1, 1, 1, p.accent); rect(sleeveRightX, sleeveY, 1, 1, p.accent); }
    else if (p.sleeveMark === 'wave') { rect(sleeveLeftX, sleeveY, 2, 1, p.accent); rect(sleeveLeftX + 1, sleeveY + 1, 2, 1, p.trim); rect(sleeveRightX, sleeveY, 2, 1, p.trim); }
    else if (p.sleeveMark === 'moon') { rect(sleeveLeftX, sleeveY, 2, 1, p.trim); rect(sleeveLeftX + 1, sleeveY + 1, 1, 1, p.accent); rect(sleeveRightX, sleeveY, 1, 1, p.accent); }
    else if (p.sleeveMark === 'stitch') { rect(sleeveLeftX, sleeveY, 1, 1, p.trim); rect(sleeveLeftX + 1, sleeveY + 1, 1, 1, p.accent); rect(sleeveRightX, sleeveY, 1, 1, p.accent); }
    else if (p.sleeveMark === 'sprout') { rect(sleeveLeftX, sleeveY + 1, 1, 1, p.accent); rect(sleeveLeftX + 1, sleeveY, 1, 1, p.trim); rect(sleeveRightX, sleeveY, 1, 1, p.trim); }
    else if (p.sleeveMark === 'stripe') { rect(sleeveLeftX, sleeveY, 1, 2, p.accent); rect(sleeveRightX + 1, sleeveY, 1, 2, p.trim); }

    // A tiny resident-specific trouser seam/patch adds a second silhouette cue
    // below the shared shirt details, visible at ordinary game zoom without
    // widening the sprite or changing its walk cycle.
    if (p.legMark === 'cuff') { rect(4 + footLeg, 17 + stepLift, 3, 1, p.trim); rect(9 - footLeg, 17 - stepLift, 3, 1, p.accent); }
    else if (p.legMark === 'stripe') { rect(5 + footLeg, 16 + stepLift, 1, 2, p.accent); rect(10 - footLeg, 16 - stepLift, 1, 2, p.trim); }
    else if (p.legMark === 'patch') { rect(5 + footLeg, 16 + stepLift, 2, 1, p.accent); rect(9 - footLeg, 17 - stepLift, 2, 1, p.trim); }
    else if (p.legMark === 'wrap') { rect(4 + footLeg, 16 + stepLift, 3, 1, p.trim); rect(9 - footLeg, 16 - stepLift, 3, 1, p.accent); }
    else if (p.legMark === 'hem') { rect(4 + footLeg, 17 + stepLift, 1, 1, p.accent); rect(11 - footLeg, 17 - stepLift, 1, 1, p.trim); }
    else if (p.legMark === 'knee') { rect(5 + footLeg, 15 + stepLift, 2, 1, p.trim); rect(9 - footLeg, 15 - stepLift, 2, 1, p.accent); }
    else if (p.legMark === 'tape') { rect(4 + footLeg, 16 + stepLift, 1, 2, p.accent); rect(11 - footLeg, 16 - stepLift, 1, 2, p.trim); }
    else if (p.legMark === 'boot') { rect(3 + footLeg, 18 + stepLift, 1, 1, p.trim); rect(12 - footLeg, 18 - stepLift, 1, 1, p.accent); }
    else if (p.legMark === 'dots') { rect(5 + footLeg, 17 + stepLift, 1, 1, p.accent); rect(10 - footLeg, 17 - stepLift, 1, 1, p.trim); }
    else if (p.legMark === 'stitch') { rect(5 + footLeg, 16 + stepLift, 1, 2, p.trim); rect(6 + footLeg, 16 + stepLift, 1, 1, p.accent); rect(9 - footLeg, 16 - stepLift, 1, 2, p.trim); rect(10 - footLeg, 17 - stepLift, 1, 1, p.accent); }
    else if (p.legMark === 'ladder') { rect(5 + footLeg, 15 + stepLift, 2, 1, p.trim); rect(5 + footLeg, 17 + stepLift, 2, 1, p.accent); rect(9 - footLeg, 15 - stepLift, 2, 1, p.accent); rect(9 - footLeg, 17 - stepLift, 2, 1, p.trim); }
    else if (p.legMark === 'leaf') { rect(5 + footLeg, 16 + stepLift, 2, 1, p.accent); rect(6 + footLeg, 15 + stepLift, 1, 1, p.trim); rect(9 - footLeg, 16 - stepLift, 2, 1, p.trim); }
    else if (p.legMark === 'double') { rect(4 + footLeg, 16 + stepLift, 1, 2, p.accent); rect(6 + footLeg, 17 + stepLift, 1, 1, p.trim); rect(10 - footLeg, 16 - stepLift, 1, 2, p.trim); rect(12 - footLeg, 17 - stepLift, 1, 1, p.accent); }
    // Footwear marks finish each resident's silhouette at ground level. They
    // follow the moving shoe coordinates, so the identity detail never slides
    // independently of the step or the planted contact shadow.
    const shoeLeftX = seated ? 2 : 3 + footLeg;
    const shoeRightX = seated ? 9 : 9 - footLeg;
    const shoeLeftY = seated ? 18 : 18 + stepLift;
    const shoeRightY = seated ? 18 : 18 - stepLift;
    if (p.shoeMark === 'buckle') { rect(shoeLeftX + 1, shoeLeftY, 1, 1, p.trim); rect(shoeRightX + 1, shoeRightY, 1, 1, p.accent); }
    else if (p.shoeMark === 'sole') { rect(shoeLeftX, shoeLeftY + 1, 4, 1, p.trim); rect(shoeRightX, shoeRightY + 1, 4, 1, p.accent); }
    else if (p.shoeMark === 'lace') { rect(shoeLeftX + 1, shoeLeftY, 2, 1, p.trim); rect(shoeRightX + 1, shoeRightY, 2, 1, p.accent); }
    else if (p.shoeMark === 'patch') { rect(shoeLeftX + 1, shoeLeftY, 2, 1, p.accent); rect(shoeRightX + 1, shoeRightY, 2, 1, p.trim); }
    else if (p.shoeMark === 'ribbon') { rect(shoeLeftX + 1, shoeLeftY, 1, 1, p.accent); rect(shoeRightX + 2, shoeRightY, 1, 1, p.trim); }
    else if (p.shoeMark === 'leaf') { rect(shoeLeftX + 1, shoeLeftY, 2, 1, p.trim); rect(shoeRightX + 1, shoeRightY, 1, 1, p.accent); }
    else if (p.shoeMark === 'star') { rect(shoeLeftX + 1, shoeLeftY, 1, 1, p.trim); rect(shoeRightX + 2, shoeRightY, 1, 1, p.accent); }
    else if (p.shoeMark === 'stripe') { rect(shoeLeftX, shoeLeftY, 1, 2, p.accent); rect(shoeRightX + 3, shoeRightY, 1, 2, p.trim); }
    else if (p.shoeMark === 'moon') { rect(shoeLeftX + 1, shoeLeftY, 2, 1, p.accent); rect(shoeRightX + 1, shoeRightY, 1, 1, p.trim); }
    else if (p.shoeMark === 'stud') { rect(shoeLeftX + 2, shoeLeftY, 1, 1, p.trim); rect(shoeRightX + 1, shoeRightY, 1, 1, p.accent); }
    else if (p.shoeMark === 'petal') { rect(shoeLeftX + 1, shoeLeftY, 1, 1, p.accent); rect(shoeLeftX + 2, shoeLeftY + 1, 1, 1, p.trim); rect(shoeRightX + 1, shoeRightY, 1, 1, p.trim); }
    else if (p.shoeMark === 'heel') { rect(shoeLeftX, shoeLeftY + 1, 1, 1, p.accent); rect(shoeRightX + 3, shoeRightY + 1, 1, 1, p.trim); }
    // A contrasting ankle/cuff treatment completes the outfit silhouette. These
    // marks ride the trouser legs with the same stride offsets as their shoes.
    const cuffLeftX = 4 + footLeg, cuffRightX = 9 - footLeg;
    const cuffLeftY = 16 + stepLift, cuffRightY = 16 - stepLift;
    if (p.cuffMark === 'petal') { rect(cuffLeftX + 1, cuffLeftY, 1, 1, p.accent); rect(cuffRightX + 1, cuffRightY, 1, 1, p.trim); }
    else if (p.cuffMark === 'double') { rect(cuffLeftX, cuffLeftY + 1, 3, 1, p.trim); rect(cuffRightX, cuffRightY + 1, 3, 1, p.accent); }
    else if (p.cuffMark === 'cross') { rect(cuffLeftX + 1, cuffLeftY, 1, 2, p.accent); rect(cuffLeftX, cuffLeftY + 1, 3, 1, p.trim); }
    else if (p.cuffMark === 'block') { rect(cuffLeftX, cuffLeftY, 2, 2, p.trim); rect(cuffRightX + 1, cuffRightY, 2, 2, p.accent); }
    else if (p.cuffMark === 'dots') { rect(cuffLeftX + 1, cuffLeftY + 1, 1, 1, p.accent); rect(cuffRightX + 1, cuffRightY + 1, 1, 1, p.trim); }
    else if (p.cuffMark === 'leaf') { rect(cuffLeftX + 1, cuffLeftY, 2, 1, p.trim); rect(cuffRightX, cuffRightY + 1, 2, 1, p.accent); }
    else if (p.cuffMark === 'bow') { rect(cuffLeftX, cuffLeftY, 1, 1, p.trim); rect(cuffLeftX + 2, cuffLeftY, 1, 1, p.accent); rect(cuffLeftX + 1, cuffLeftY + 1, 1, 1, p.trim); }
    else if (p.cuffMark === 'wave') { rect(cuffLeftX, cuffLeftY, 2, 1, p.accent); rect(cuffLeftX + 1, cuffLeftY + 1, 2, 1, p.trim); }
    else if (p.cuffMark === 'moon') { rect(cuffLeftX + 1, cuffLeftY, 1, 1, p.accent); rect(cuffLeftX + 2, cuffLeftY + 1, 1, 1, p.trim); }
    else if (p.cuffMark === 'stitch') { rect(cuffLeftX, cuffLeftY, 1, 1, p.trim); rect(cuffLeftX + 2, cuffLeftY + 1, 1, 1, p.accent); rect(cuffRightX + 1, cuffRightY, 1, 1, p.accent); }
    else if (p.cuffMark === 'sprout') { rect(cuffLeftX + 1, cuffLeftY + 1, 1, 1, p.accent); rect(cuffLeftX, cuffLeftY, 1, 1, p.trim); }
    else if (p.cuffMark === 'bar') { rect(cuffLeftX, cuffLeftY, 3, 1, p.accent); rect(cuffRightX, cuffRightY + 1, 3, 1, p.trim); }
    // Reuse the normalized snapshot for every layered draw. Besides avoiding
    // repeated adapter walks, this keeps pose, carried props, and effects on
    // the same activity if a live state bridge updates during rendering.
    drawMoodCue(mood, rect);
    ctx.save();
    // Lightweight Canvas mocks and a few embedded renderers leave globalAlpha
    // undefined until the first assignment. Normalize that inherited opacity
    // before applying the activity envelope; `undefined * blend` would turn all
    // work poses/effects into NaN and make the resident disappear in those
    // renderers, even though native Canvas defaults to 1.
    const inheritedActivityAlpha = typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha)
      ? Math.max(0, Math.min(1, ctx.globalAlpha)) : 1;
    ctx.globalAlpha = inheritedActivityAlpha * activityBlend;
    drawActionPose(ctx, activity, d, actionPhase, p, rect);
    drawActionEffects(ctx, activity, d, actionPhase, rect);
    ctx.restore();
    drawCarriedItem(ctx, r, d, rect, phase, carriedItem, movementBlend, itemBlend);
    ctx.restore();
    ctx.restore();
  }

  function textUnits(value, limit) {
    const text = safeString(value, '');
    const units = [];
    const maxUnits = Number.isFinite(Number(limit)) ? Math.max(0, Math.floor(Number(limit))) : Infinity;
    // Bubble input can come from live resident dialogue. Read only enough
    // graphemes to decide whether truncation is needed instead of allocating a
    // second array proportional to an arbitrarily long message.
    if (textSegmenter) {
      for (const part of textSegmenter.segment(text)) {
        if (units.length >= maxUnits) break;
        units.push(part.segment);
      }
      return units;
    }
    // Old runtimes retain code-point-safe truncation, bounded by the same cap.
    for (const unit of text) {
      if (units.length >= maxUnits) break;
      units.push(unit);
    }
    return units;
  }

  function cleanText(value, maxUnits) {
    const text = safeString(value, '');
    const limit = Math.max(1, Math.floor(Number(maxUnits) || 1));
    const pieces = [];
    let visibleUnits = 0;
    let scannedUnits = 0;
    let pendingControlSpace = false;
    const scanLimit = limit * 8 + 32;
    const controlOnly = /^[\u0000-\u001f\u007f-\u009f]+$/;
    const append = (unit) => {
      scannedUnits += 1;
      if (scannedUnits > scanLimit) return;
      if (controlOnly.test(unit)) {
        pendingControlSpace = pieces.length > 0;
        return;
      }
      if (visibleUnits >= limit) return;
      if (pendingControlSpace && pieces.length && !pieces[pieces.length - 1].endsWith(' ')) pieces.push(' ');
      pendingControlSpace = false;
      pieces.push(unit.replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' '));
      visibleUnits += 1;
    };
    if (textSegmenter) {
      for (const part of textSegmenter.segment(text)) {
        if (visibleUnits >= limit || scannedUnits >= scanLimit) break;
        append(part.segment);
      }
    } else {
      for (const unit of text) {
        if (visibleUnits >= limit || scannedUnits >= scanLimit) break;
        append(unit);
      }
    }
    return pieces.join('').trim();
  }

  function measureTextSafe(ctx, text) {
    if (ctx && typeof ctx.measureText === 'function') {
      try {
        const measured = ctx.measureText(text);
        const width = measured && finiteNumber(measured.width, NaN);
        if (Number.isFinite(width)) return width;
      } catch (_) {
        // Fall through to the deterministic estimate for partial Canvas shims.
      }
    }
    // A few embedded Canvas shims expose drawing primitives but omit text
    // measurement. Keep labels/bubbles usable there instead of throwing during
    // the first render; the native path above remains pixel-accurate.
    return textUnits(text).reduce((width, unit) => width + (/^[\x00-\x7f]$/.test(unit) ? 5 : 10), 0);
  }

  function fitText(ctx, value, maxWidth, maxChars) {
    const limit = Math.max(1, Math.floor(Number(maxChars) || 0));
    // One extra unit is enough to detect overflow; never materialize the entire
    // source string as a grapheme array just to fit a tiny speech balloon.
    const units = textUnits(value, limit + 1);
    const wasLimited = units.length > limit;
    // Count the ellipsis inside the public character limit. The previous
    // take-then-append approach could turn a 20-grapheme bubble into 21, which
    // was especially easy to miss with CJK text whose measured width still fit.
    const visible = wasLimited ? units.slice(0, Math.max(0, limit - 1)) : units.slice(0, limit);
    let label = visible.join('');
    if (wasLimited) label += '…';
    if (measureTextSafe(ctx, label) > maxWidth) {
      const chars = visible.slice();
      while (chars.length && measureTextSafe(ctx, chars.join('') + '…') > maxWidth) chars.pop();
      label = chars.join('') + '…';
    }
    return label;
  }

  function itemStackCount(item) {
    if (!item || typeof item !== 'object') return 0;
    for (const field of ['quantity', 'count', 'stack', 'amount']) {
      const raw = safeOption(item, field);
      if (raw == null || raw === '') continue;
      const count = finiteNumber(raw, NaN);
      if (Number.isFinite(count) && count > 1) return Math.floor(count);
    }
    return 0;
  }

  function drawItem(ctx, item, px, py, scale, frame) {
    if (!ctx || item == null) return;
    const label = carriedItemText(item, 0);
    if (!label) return;
    const stackCount = itemStackCount(item);
    const key = label.toLowerCase().trim();
    let kind = '';
    // Check named tools before broad fish/material words. Composite drop IDs such
    // as `fishing_rod`, `stone_pickaxe`, and `wooden_axe` must keep their tool
    // silhouette instead of being swallowed by the fish, stone, or wood branch.
    if (/鱼竿|钓竿|渔竿|水壶|喷壶|提灯|fishing[_\s]*rod|wooden[_\s]*rod|watering[_\s]*can|lantern|\brod\b|axe|pick|hoe|shovel|工具|tool/.test(key)) kind = 'tool';
    else if (/鱼|fish/.test(key)) kind = 'fish';
    else if (/种子|seed/.test(key)) kind = 'seed';
    else if (/鸡蛋|鸭蛋|蛋|egg/.test(key)) kind = 'egg';
    else if (/纤维|韧草|fiber/.test(key)) kind = 'fiber';
    else if (/金币|硬币|coin|gold/.test(key)) kind = 'coin';
    else if (/花|果|菜|莓|蘑菇|作物|apple|berry|mushroom|carrot|tomato|produce|flower|crop|corn|pumpkin|grape|peach|onion|lettuce|eggplant|cucumber|pepper|lemon|potato|wheat/.test(key)) kind = 'produce';
    else if (/木|柴|wood|log|plank/.test(key)) kind = 'wood';
    else if (/矿|石|煤|铜|宝石|ore|stone|coal|copper|gem/.test(key)) kind = 'stone';
    else if (/书|信|book|note/.test(key)) kind = 'book';
    else if (/食物|面包|餐|food|bread|meal/.test(key)) kind = 'food';
    else if (/瓶|水|药|奶|milk|drink|potion/.test(key)) kind = 'bottle';
    else if (/篮|筐|basket/.test(key)) kind = 'basket';
    else return;

    const s = spriteScale(scale);
    const phase = loopPhase(frame);
    const bob = Math.sin(phase * Math.PI / 2) * 0.7;
    // Keep the world anchor fractional so a carried/placed item glides with the
    // same interpolated camera and resident positions as the rest of the scene.
    // Only the item layer bobs; its contact shadow stays planted on the terrain.
    const anchorX = finiteNumber(px, 0);
    const anchorY = finiteNumber(py, 0);
    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(38,46,34,.22)';
    if (typeof ctx.ellipse === 'function') {
      // The Canvas current path is not part of save()/restore(). Start a fresh
      // path so a caller's pending shape cannot be refilled together with the
      // item's contact shadow on the next paint.
      ctx.beginPath();
      ctx.ellipse(0, 5, 6, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    else ctx.fillRect(-5, 4, 10, 2);
    ctx.save();
    ctx.translate(0, bob);
    // A restrained dark outline and a one-pixel highlight keep dropped loot
    // readable against grass, dirt, and water without borrowing sprite assets.
    const pixel = (dx, dy, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(dx, dy, w, h); };
    const ink = '#493d32';
    if (kind === 'egg') {
      pixel(-4, -4, 8, 8, ink); pixel(-3, -3, 6, 6, '#f2e5c3');
      pixel(-2, -2, 3, 2, '#fff8e4'); pixel(2, 1, 2, 2, '#dccb9f');
    } else if (kind === 'fiber') {
      pixel(-5, 0, 10, 5, ink); pixel(-4, 1, 8, 3, '#6b9858');
      pixel(-4, -3, 2, 5, '#94b86a'); pixel(-1, -5, 2, 7, '#b1c879');
      pixel(2, -4, 2, 6, '#7fa75e'); pixel(4, -2, 2, 5, '#d4bd78');
    } else if (kind === 'coin') {
      pixel(-4, -4, 8, 8, ink); pixel(-3, -3, 6, 6, '#d09b42');
      pixel(-2, -2, 4, 4, '#f0d36d'); pixel(-1, -2, 2, 1, '#fff0a3');
      pixel(-1, 0, 2, 2, '#bb7832');
    } else if (kind === 'fish') {
      const fishTone = /鲑|三文|salmon/.test(key) ? ['#e28b67', '#b95e52']
        : /金鱼|goldfish/.test(key) ? ['#efbb55', '#d88a3f']
          : /鲤|carp/.test(key) ? ['#b87855', '#825b49'] : ['#78c7db', '#5c9fb2'];
      pixel(-5, -2, 9, 5, ink); pixel(-7, -1, 2, 3, ink);
      pixel(-4, -1, 7, 3, fishTone[0]); pixel(3, -1, 2, 2, fishTone[1]);
      pixel(-2, 0, 3, 1, '#f0d89b'); pixel(1, -1, 1, 1, '#fff4cf');
      if (/河豚|puffer/.test(key)) { pixel(-1, -4, 2, 2, ink); pixel(-1, 3, 2, 2, ink); }
    } else if (kind === 'produce' || kind === 'seed') {
      const produceTone = /蓝莓|blueberr/.test(key) ? ['#596fa7', '#8da5d2']
        : /草莓|strawber/.test(key) ? ['#d95359', '#f09276']
          : /南瓜|pumpkin/.test(key) ? ['#e68b43', '#f4bd62']
            : /葡萄|grape/.test(key) ? ['#8765ad', '#b89bd4']
              : /玉米|corn/.test(key) ? ['#e5bb4e', '#f4df83']
                : /苹果|apple/.test(key) ? ['#c9534d', '#ed8a68']
                  : /胡萝卜|carrot/.test(key) ? ['#df8748', '#f2bd65'] : null;
      if (kind === 'produce' && /南瓜|pumpkin/.test(key)) {
        pixel(-5, -3, 10, 7, ink); pixel(-4, -3, 8, 6, produceTone[0]);
        pixel(-2, -4, 4, 1, '#759b52'); pixel(-1, -2, 2, 5, produceTone[1]);
      } else if (kind === 'produce' && /葡萄|grape/.test(key)) {
        pixel(-4, -4, 8, 8, ink); pixel(-3, -4, 6, 3, produceTone[0]);
        pixel(-4, -1, 6, 3, produceTone[0]); pixel(-2, 2, 4, 2, produceTone[0]);
        pixel(-1, -5, 3, 1, '#719a55'); pixel(-2, -3, 2, 1, produceTone[1]);
      } else if (kind === 'produce' && /玉米|corn/.test(key)) {
        pixel(-4, -5, 8, 11, ink); pixel(-3, -4, 6, 9, produceTone[0]);
        pixel(-2, -2, 1, 1, produceTone[1]); pixel(1, 0, 1, 1, produceTone[1]);
        pixel(-5, 0, 2, 5, '#719a55'); pixel(3, -3, 2, 6, '#719a55');
      } else {
        pixel(-4, -4, 8, 8, ink); pixel(-3, -3, 6, 6, kind === 'seed' ? '#a68150' : (produceTone ? produceTone[0] : '#d97862'));
        pixel(-1, -5, 3, 2, '#6e9b57'); pixel(-2, -2, 2, 2, produceTone ? produceTone[1] : '#f4d18a');
        pixel(2, 1, 2, 2, kind === 'seed' ? '#d5b16e' : (produceTone ? produceTone[0] : '#b94f58'));
      }
    } else if (kind === 'wood') {
      pixel(-6, -3, 12, 7, ink); pixel(-5, -2, 10, 5, '#986544');
      pixel(-3, -1, 6, 1, '#c28c57'); pixel(3, -2, 1, 5, '#76513b');
    } else if (kind === 'stone') {
      pixel(-5, -3, 10, 7, ink); pixel(-4, -4, 8, 7, '#858b83');
      pixel(-3, -3, 4, 2, '#c6cbb9'); pixel(2, 1, 3, 2, '#686f69');
    } else if (kind === 'tool') {
      pixel(-1, -6, 3, 12, ink); pixel(0, -5, 1, 10, '#9a704b');
      pixel(-5, -5, 6, 3, ink); pixel(-4, -4, 5, 1, '#cbd1c0');
    } else if (kind === 'book') {
      pixel(-6, -4, 12, 9, ink); pixel(-5, -3, 5, 7, '#ead8a6');
      pixel(0, -3, 5, 7, '#d9c48f'); pixel(-1, -3, 2, 7, '#785a46');
    } else if (kind === 'food') {
      pixel(-5, -3, 10, 7, ink); pixel(-4, -2, 8, 5, '#d99a58');
      pixel(-3, -3, 6, 2, '#f0cf83'); pixel(-1, -1, 2, 2, '#fff0c2');
    } else if (kind === 'bottle') {
      pixel(-3, -5, 6, 11, ink); pixel(-2, -4, 4, 9, '#78b9b3');
      pixel(-1, -6, 2, 2, '#c9a66c'); pixel(-1, -2, 2, 3, '#d7eee0');
    } else {
      pixel(-5, -3, 10, 8, ink); pixel(-4, -2, 8, 6, '#a97849');
      pixel(-3, -4, 6, 2, '#d1a56a'); pixel(-2, 0, 1, 3, '#e5d29d');
    }
    ctx.restore();
    if (stackCount > 1) {
      // A tiny quantity tag makes stacked drops readable without changing their
      // silhouette or requiring scene code to unpack inventory records.
      const countLabel = stackCount > 99 ? '99+' : String(stackCount);
      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.scale(s, s);
      ctx.font = 'bold 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tagWidth = Math.max(10, Math.ceil(measureTextSafe(ctx, countLabel)) + 4);
      ctx.fillStyle = '#493d32';
      ctx.fillRect(5, -9, tagWidth, 9);
      ctx.fillStyle = '#fff1c9';
      ctx.fillText(countLabel, 5 + tagWidth / 2, -4.5);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawBubble(ctx, text, px, py, options) {
    if (!ctx) return;
    const content = cleanText(text, 21);
    if (!content) return;
    const opts = options && typeof options === 'object' ? options : {};
    const rawAlpha = safeOption(opts, 'alpha');
    const alphaValue = finiteNumber(rawAlpha, NaN);
    const alpha = rawAlpha == null || rawAlpha === '' || !Number.isFinite(alphaValue)
      ? 1
      : Math.max(0, Math.min(1, alphaValue));
    // Collision staggering only needs a few dozen pixels. Bound finite but
    // accidentally huge offsets so a stale layout value cannot send the bubble
    // geometry far outside the canvas coordinate range.
    const offsetX = Math.max(-128, Math.min(128, finiteNumber(safeOption(opts, 'offsetX'), 0)));
    const offsetY = Math.max(-128, Math.min(128, finiteNumber(safeOption(opts, 'offsetY'), 0)));
    // Optional speaker color can tie a balloon to a resident without changing
    // the shared white shell or requiring the scene to know bubble geometry.
    const accent = safeOption(opts, 'accent');
    const accentColor = typeof accent === 'string' && accent.length <= 32 ? accent : '';
    if (alpha <= 0) return;
    ctx.save();
    const inheritedAlpha = ctx.globalAlpha;
    const baseAlpha = typeof inheritedAlpha === 'number' && Number.isFinite(inheritedAlpha)
      ? Math.max(0, Math.min(1, inheritedAlpha))
      : 1;
    ctx.globalAlpha = baseAlpha * alpha;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const requestedTextWidth = finiteNumber(safeOption(opts, 'maxTextWidth'), 84);
    // Bubble callers can reserve space around neighbors or near the viewport
    // edge. Keep the default compact, but bound the requested wrap width so a
    // stale layout value cannot create an unbounded canvas path or text run.
    const maxWidth = Math.max(24, Math.min(480, requestedTextWidth));
    const bubbleText = cleanText(text, 21);
    const textUnitsForBubble = textUnits(bubbleText, 21);
    const wasLimited = textUnitsForBubble.length > 20;
    const visibleUnits = wasLimited ? textUnitsForBubble.slice(0, 19) : textUnitsForBubble.slice(0, 20);
    if (wasLimited) visibleUnits.push('…');
    const lines = [];
    let line = '';
    for (const unit of visibleUnits) {
      const candidate = line + unit;
      if (line && measureTextSafe(ctx, candidate) > maxWidth) {
        lines.push(line);
        line = unit;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    // The public bubble contract caps speech at 20 graphemes; retain every kept
    // grapheme even when a font reports unusually wide glyphs. The ordinary
    // CJK case stays at three rows, while rare wide symbols can add a row.
    const labelLines = lines.length ? lines : [fitText(ctx, bubbleText, maxWidth, 20)];
    const measuredWidth = Math.ceil(Math.max(...labelLines.map((part) => measureTextSafe(ctx, part))) + 12);
    // Keep measured wide glyphs at their natural Canvas size. A short grapheme
    // budget bounds ordinary input; the hard ceiling only protects the world
    // renderer from pathological font metrics supplied by a host environment.
    const width = Math.max(24, Math.min(512, Math.ceil(measuredWidth / 2) * 2));
    const height = 20 + (labelLines.length - 1) * 10;
    const anchorX = finiteNumber(px, 0), anchorY = finiteNumber(py, 0);
    // Snap the balloon shell and pointer to device-space pixels. Fractional
    // camera interpolation otherwise makes the stepped outline shimmer even
    // though every segment is intended to land on the pixel grid.
    const bubbleX = Math.round(anchorX + offsetX);
    const tailX = Math.round(anchorX);
    const bubbleY = Math.round(anchorY + offsetY);
    const x = Math.round(bubbleX - width / 2), y = Math.round(bubbleY - height - 5);
    // Scene offsets are used to stagger simultaneous dialogue. Move the balloon
    // body, but keep its pointer attached to the resident's real x anchor so a
    // displaced bubble still reads as belonging to that speaker.
    const radius = Math.min(5, Math.floor(width / 4), Math.floor(height / 4));
    const pointerInset = Math.min(width / 2, radius + 5);
    const pointerX = Math.max(x + pointerInset, Math.min(x + width - pointerInset, tailX));
    ctx.beginPath();
    // Keep the stepped body and pointer in one closed silhouette. Separate
    // strokes at this join could leave a pale notch or double-dark seam when
    // the resident anchor lands on a fractional canvas coordinate.
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.lineTo(x + width - radius + 1, y + 1);
    ctx.lineTo(x + width - 2, y + 1);
    ctx.lineTo(x + width - 2, y + radius - 1);
    ctx.lineTo(x + width - 1, y + radius);
    ctx.lineTo(x + width - 1, y + height - radius);
    ctx.lineTo(x + width - 2, y + height - radius + 1);
    ctx.lineTo(x + width - 2, y + height - 2);
    ctx.lineTo(x + width - radius, y + height - 2);
    ctx.lineTo(x + width - radius - 1, y + height - 1);
    ctx.lineTo(pointerX + 4, y + height - 1);
    ctx.lineTo(pointerX + 3, y + height);
    ctx.lineTo(pointerX + 2, y + height + 1);
    ctx.lineTo(pointerX + 1, y + height + 2);
    ctx.lineTo(pointerX, y + height + 4);
    ctx.lineTo(pointerX - 1, y + height + 2);
    ctx.lineTo(pointerX - 2, y + height + 1);
    ctx.lineTo(pointerX - 3, y + height);
    ctx.lineTo(pointerX - 4, y + height - 1);
    ctx.lineTo(x + radius, y + height - 1);
    ctx.lineTo(x + radius - 1, y + height - 2);
    ctx.lineTo(x + 2, y + height - 2);
    ctx.lineTo(x + 2, y + height - radius);
    ctx.lineTo(x + 1, y + radius);
    ctx.lineTo(x + 2, y + radius - 1);
    ctx.lineTo(x + 2, y + 1);
    ctx.lineTo(x + radius, y);
    ctx.closePath();
    // A restrained outer keyline separates the light balloon from bright
    // terrain; the inner border is now continuous around the pointer as well.
    ctx.strokeStyle = 'rgba(49,42,35,.42)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = '#564b3d'; ctx.lineWidth = 1;
    ctx.fill(); ctx.stroke();
    // A thin inset highlight keeps the white balloon legible against bright
    // grass and snow without introducing blur or non-pixel canvas effects.
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 2); ctx.lineTo(x + width - 6, y + 2);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1; ctx.stroke();
    // A compact resident-color stitch on the top edge adds an identity cue while
    // retaining the high-contrast neutral balloon. Fill pixels directly so the
    // cue remains crisp instead of landing on a half-pixel Canvas stroke.
    if (accentColor) {
      const stitchWidth = Math.min(12, width - 14);
      const stitchX = bubbleX - stitchWidth / 2;
      // Give the identity cue a two-pixel embroidered edge rather than a
      // hairline: at normal zoom the resident color stays visible, and both
      // rows remain integer-aligned when the camera interpolates.
      ctx.fillStyle = accentColor;
      ctx.fillRect(stitchX, y + 1, stitchWidth, 2);
      ctx.fillStyle = 'rgba(255,255,255,.42)';
      ctx.fillRect(stitchX + 1, y + 1, Math.max(1, stitchWidth - 2), 1);
    }
    ctx.fillStyle = '#3b352e';
    const lineSpacing = 10;
    const firstLineY = y + height / 2 - ((labelLines.length - 1) * lineSpacing) / 2;
    labelLines.forEach((part, index) => {
      // The measured shell normally fits each line. For exceptional glyph metrics
      // beyond the 512px shell safety ceiling, do not ask Canvas to horizontally
      // squeeze the speech text: preserving legibility is better than clipping it
      // to an artificial width.
      ctx.fillText(part, bubbleX, firstLineY + index * lineSpacing);
    });
    ctx.restore();
  }

  function drawName(ctx, name, px, py, options) {
    if (!ctx || !name) return;
    const opts = options && typeof options === 'object' ? options : {};
    const accent = safeOption(opts, 'accent');
    const accentColor = typeof accent === 'string' && accent.length <= 32 ? accent : '';
    const labelScale = spriteScale(safeOption(opts, 'scale'));
    const rawAlpha = safeOption(opts, 'alpha');
    const alphaValue = finiteNumber(rawAlpha, NaN);
    const labelAlpha = rawAlpha == null || rawAlpha === '' || !Number.isFinite(alphaValue)
      ? 1
      : Math.max(0, Math.min(1, alphaValue));
    if (labelAlpha <= 0) return;
    ctx.save();
    const inheritedAlpha = ctx.globalAlpha;
    const baseAlpha = typeof inheritedAlpha === 'number' && Number.isFinite(inheritedAlpha)
      ? Math.max(0, Math.min(1, inheritedAlpha))
      : 1;
    ctx.globalAlpha = baseAlpha * labelAlpha;
    ctx.font = `${9 * labelScale}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const maxWidth = 88;
    // Names are rendered every frame too; cap grapheme collection before fitting
    // instead of materializing an arbitrarily long resident label first.
    const nameText = cleanText(name, 129);
    const label = fitText(ctx, nameText, maxWidth, 128);
    if (!label) { ctx.restore(); return; }
    const w = Math.min(maxWidth + 8, measureTextSafe(ctx, label) + 8);
    const anchorX = finiteNumber(px, 0), anchorY = finiteNumber(py, 0);
    const labelX = anchorX + Math.max(-128, Math.min(128, finiteNumber(safeOption(opts, 'offsetX'), 0)));
    const labelY = anchorY - 50 * labelScale + Math.max(-128, Math.min(128, finiteNumber(safeOption(opts, 'offsetY'), 0)));
    // Keep the optional name label as text only; the former dark pill competed
    // with speech bubbles and visually reduced the sprite to a name bar.
    if (accentColor) {
      const accentWidth = Math.max(3, Math.min(12, Math.floor(w * 0.32)));
      ctx.fillStyle = accentColor;
      ctx.fillRect(Math.round(labelX - accentWidth / 2), Math.round(labelY - 14 * labelScale), accentWidth * labelScale, 2 * labelScale);
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.fillRect(Math.round(labelX - accentWidth / 2) + labelScale, Math.round(labelY - 14 * labelScale), Math.max(1, (accentWidth - 2) * labelScale), labelScale);
    }
    if (typeof ctx.strokeText === 'function') {
      ctx.lineWidth = 3 * labelScale;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(35,31,28,.88)';
      ctx.strokeText(label, labelX, labelY, maxWidth * labelScale);
    }
    ctx.fillStyle = '#fff7dc'; ctx.fillText(label, labelX, labelY, maxWidth * labelScale);
    ctx.restore();
  }

  const activityBadgeIcons = {
    fishing: ['#78c7db', '#e9d29a', 'fish'], farming: ['#8fc46e', '#80563b', 'sprout'],
    watering: ['#78c7db', '#d8e8ee', 'drop'], chopping: ['#b88655', '#68503a', 'axe'],
    cooking: ['#e58b62', '#f2d17b', 'pot'], reading: ['#e7d7a4', '#735647', 'book'],
    mining: ['#aeb8c7', '#697784', 'pick'], building: ['#d7b475', '#77593e', 'hammer'],
    harvesting: ['#e8bf62', '#7da85c', 'crop'], planting: ['#8fc46e', '#80563b', 'sprout'],
    crafting: ['#d5aa72', '#75583d', 'craft'], gathering: ['#99bf69', '#557747', 'basket'],
    collecting: ['#d6b66e', '#795c3d', 'basket'], exploring: ['#91b9cf', '#4f6572', 'compass'],
    socializing: ['#e68b91', '#8b4c60', 'heart'], eating: ['#e8bf62', '#9b6b48', 'food'],
    drinking: ['#78c7db', '#4d8993', 'cup'], writing: ['#e7d7a4', '#735647', 'book'],
    repairing: ['#c9d0b5', '#76513b', 'hammer'], cleaning: ['#c9d0b5', '#76513b', 'broom'], painting: ['#e87570', '#735647', 'palette'], healing: ['#fff0c2', '#e87570', 'healing'],
    animalCare: ['#d8b75f', '#9b6b48', 'basket'], sewing: ['#e87570', '#b48bc3', 'craft'],
    exercising: ['#e87570', '#f3d66b', 'exercise'],
    dancing: ['#e87570', '#b48bc3', 'dance'], digging: ['#9b6b48', '#76513b', 'hoe'], meditating: ['#b7a9d2', '#645b7a', 'meditate'],
    swimming: ['#78c7db', '#4d8993', 'swim'],
    gifting: ['#e8bf62', '#e87570', 'gift'], playing: ['#d7b475', '#76513b', 'instrument'], resting: ['#b7a9d2', '#645b7a', 'zzz'], sleeping: ['#b7a9d2', '#645b7a', 'zzz']
  };

  function activityIdentityFor(value, seen) {
    if (!value || typeof value !== 'object') return null;
    const visited = seen || new Set();
    if (visited.has(value)) return null;
    visited.add(value);
    for (const field of residentIdentityFields) {
      const id = residentKey(safeOption(value, field));
      if (!id) continue;
      if (Object.prototype.hasOwnProperty.call(residentPalette, id)) return residentPalette[id];
      if (Object.prototype.hasOwnProperty.call(byName, id) && residentPalette[byName[id]]) return residentPalette[byName[id]];
    }
    for (const field of activityIdentityWrapperFields) {
      const nested = safeOption(value, field);
      if (!nested || typeof nested !== 'object') continue;
      const palette = activityIdentityFor(nested, visited);
      if (palette) return palette;
    }
    return null;
  }

  function drawActivity(ctx, activity, px, py, scale, frame) {
    if (!ctx || !activity) return;
    // Use the same resident-side adapter for structured snapshots so a standalone
    // badge does not disappear when the activity is nested under state/behavior.
    // Plain keys/text keep the lightweight normalization path used historically.
    const key = typeof activity === 'object'
      ? (activityFor(activity) || normalizeActivity(activity))
      : normalizeActivity(activity);
    const icon = Object.prototype.hasOwnProperty.call(activityBadgeIcons, key) ? activityBadgeIcons[key] : null;
    if (!icon) return;
    const s = spriteScale(scale);
    const suppliedFrame = finiteNumber(frame, NaN);
    const hasSuppliedFrame = frame != null && frame !== '' && Number.isFinite(suppliedFrame);
    // Keep the standalone badge compatible with the same structured activity
    // records accepted by drawResident. Callers may pass { activity: '钓鱼',
    // activityFrame: 1.5 } and omit the separate frame argument; an explicit
    // finite frame still wins so the public five-argument form remains in
    // control when both sources are present.
    const recordFrame = nestedActivityFrame(activity, 0);
    const phase = hasSuppliedFrame
      ? loopPhase(suppliedFrame)
      : recordFrame != null ? loopPhase(recordFrame) : activityPhaseFor(activity, 0);
    // The activity badge follows the same caller-owned continuous clock as the
    // resident pose: a tiny eased hover avoids a static sticker look without
    // introducing a timer or frame-rate-dependent animation.
    const hover = Math.sin(phase * Math.PI / 2) * 0.65;
    const anchorX = finiteNumber(px, 0), anchorY = finiteNumber(py, 0);
    // drawResident uses a 40px-tall logical silhouette at scale 1. Keep the
    // activity badge fully above its hairline instead of covering the upper body.
    ctx.save(); ctx.translate(anchorX, anchorY - 47 * s + hover * s); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(35,40,34,.18)'; ctx.fillRect(-5, -6, 10, 12); ctx.fillRect(-6, -5, 12, 10);
    // A tiny outlined pointer bridges the badge to the resident without
    // intruding on the hairline, keeping it readable as an overhead cue.
    ctx.fillStyle = 'rgba(35,40,34,.18)'; ctx.fillRect(-1, 5, 3, 3);
    ctx.fillStyle = '#5a4b39'; ctx.fillRect(-1, 4, 3, 1); ctx.fillRect(-1, 7, 3, 1);
    ctx.fillStyle = '#fff8df'; ctx.fillRect(0, 5, 1, 2);
    ctx.fillStyle = '#5a4b39';
    // Stepped corners soften the icon's silhouette without losing pixel clarity.
    ctx.fillRect(-5, -7, 10, 1); ctx.fillRect(-6, -6, 12, 1);
    ctx.fillRect(-7, -5, 1, 7); ctx.fillRect(6, -5, 1, 7);
    ctx.fillRect(-6, 2, 5, 1); ctx.fillRect(2, 2, 4, 1);
    ctx.fillRect(-5, 3, 4, 1); ctx.fillRect(2, 3, 3, 1);
    ctx.fillStyle = '#fff8df';
    ctx.fillRect(-5, -6, 10, 1); ctx.fillRect(-6, -5, 12, 7);
    ctx.fillRect(-5, 2, 4, 1); ctx.fillRect(2, 2, 3, 1);
    ctx.fillRect(-4, 3, 3, 1); ctx.fillRect(2, 3, 2, 1);
    const identityPalette = activity && typeof activity === 'object' ? activityIdentityFor(activity) : null;
    if (identityPalette) {
      ctx.fillStyle = identityPalette.accent;
      ctx.fillRect(-4, -5, 8, 1);
      ctx.fillStyle = 'rgba(255,255,255,.62)';
      ctx.fillRect(-3, -5, 6, 1);
    }
    ctx.save();
    // Let living and hand-worked symbols breathe on the same caller-owned
    // activity clock as the resident pose; no private timer or frame stepping.
    const iconBob = Math.sin(phase * Math.PI / 2) * 0.45;
    ctx.translate(0, iconBob);
    const iconInheritedAlpha = typeof ctx.globalAlpha === 'number' && Number.isFinite(ctx.globalAlpha)
      ? Math.max(0, Math.min(1, ctx.globalAlpha)) : 1;
    const crossFadeIconPixels = (alpha, draw) => {
      ctx.save();
      ctx.globalAlpha = iconInheritedAlpha * Math.max(0, Math.min(1, alpha));
      draw();
      ctx.restore();
    };
    ctx.fillStyle = icon[0];
    if (icon[2] === 'fish') {
      // Keep the tail's extra pixel continuous at both zero crossings. The old
      // boolean branch changed shape immediately after phase 0 and immediately
      // before phase 2, which was visible when activityFrame was fractional.
      const tailLift = (Math.sin(phase * Math.PI / 2) + 1) / 2;
      ctx.fillRect(-4, -2, 7, 4); ctx.fillRect(3, -1, 2, 2);
      crossFadeIconPixels(tailLift, () => ctx.fillRect(3, -2, 2, 1));
      ctx.fillStyle = '#5a4b39'; ctx.fillRect(-2, -1, 1, 1);
    }
    else if (icon[2] === 'sprout' || icon[2] === 'crop') {
      // Cross-fade the two neighboring leaf rows instead of snapping between
      // integer positions; the trunk and soil stay crisp while the leaves ease.
      const leafLift = (Math.sin(phase * Math.PI / 2) + 1) / 2;
      ctx.fillRect(-1, -3, 2, 6);
      crossFadeIconPixels(1 - leafLift, () => {
        ctx.fillRect(-4, -3, 3, 2); ctx.fillRect(1, -5, 3, 2);
      });
      crossFadeIconPixels(leafLift, () => {
        ctx.fillRect(-4, -4, 3, 2); ctx.fillRect(1, -4, 3, 2);
      });
      ctx.fillStyle = icon[1]; ctx.fillRect(-4, 2, 8, 2);
    }
    else if (icon[2] === 'drop') { ctx.fillRect(-1, -4, 2, 2); ctx.fillRect(-3, -2, 6, 4); ctx.fillRect(-2, 2, 4, 1); }
    else if (icon[2] === 'axe' || icon[2] === 'pick' || icon[2] === 'hammer') { ctx.fillStyle = icon[1]; ctx.fillRect(-1, -4, 2, 8); ctx.fillStyle = icon[0]; ctx.fillRect(0, -4, 4, 2); ctx.fillRect(-4, -4, 4, 2); }
    else if (icon[2] === 'pot') { ctx.fillRect(-4, -1, 8, 5); ctx.fillStyle = icon[1]; ctx.fillRect(-3, -3, 6, 2); ctx.fillRect(-2, 4, 1, 1); ctx.fillRect(1, 4, 1, 1); }
    else if (icon[2] === 'craft') { ctx.fillRect(-4, -3, 8, 2); ctx.fillRect(-3, -1, 6, 4); ctx.fillStyle = icon[1]; ctx.fillRect(-2, 0, 4, 2); }
    else if (icon[2] === 'basket') { ctx.fillRect(-4, -1, 8, 5); ctx.fillRect(-3, -3, 6, 2); ctx.fillStyle = icon[1]; ctx.fillRect(-4, 0, 1, 3); ctx.fillRect(-1, 0, 1, 3); ctx.fillRect(2, 0, 1, 3); }
    else if (icon[2] === 'compass') { ctx.fillRect(-4, -4, 8, 8); ctx.fillStyle = icon[1]; ctx.fillRect(-1, -3, 2, 6); ctx.fillRect(-3, -1, 6, 2); }
    else if (icon[2] === 'heart') { ctx.fillRect(-4, -3, 3, 2); ctx.fillRect(1, -3, 3, 2); ctx.fillRect(-5, -1, 10, 3); ctx.fillRect(-3, 2, 6, 2); ctx.fillRect(-1, 4, 2, 1); }
    else if (icon[2] === 'gift') { ctx.fillRect(-4, -3, 8, 7); ctx.fillStyle = icon[1]; ctx.fillRect(-1, -3, 2, 7); ctx.fillRect(-4, -1, 8, 2); ctx.fillStyle = icon[0]; ctx.fillRect(-3, -5, 2, 2); ctx.fillRect(1, -5, 2, 2); }
    else if (icon[2] === 'food') { ctx.fillRect(-4, -2, 7, 5); ctx.fillStyle = icon[1]; ctx.fillRect(-3, -4, 5, 2); ctx.fillRect(-2, 3, 1, 1); ctx.fillRect(2, 3, 1, 1); }
    else if (icon[2] === 'cup') { ctx.fillRect(-4, -3, 6, 7); ctx.fillRect(2, -1, 2, 3); ctx.fillStyle = icon[1]; ctx.fillRect(-3, -4, 4, 1); }
    else if (icon[2] === 'broom') { ctx.fillStyle = icon[1]; ctx.fillRect(-1, -4, 2, 7); ctx.fillStyle = icon[0]; ctx.fillRect(-4, 2, 8, 2); ctx.fillRect(-3, 4, 6, 1); }
    else if (icon[2] === 'instrument') { ctx.fillStyle = icon[1]; ctx.fillRect(-1, -4, 2, 8); ctx.fillRect(-4, 2, 8, 2); ctx.fillStyle = icon[0]; ctx.fillRect(1, -3, 3, 2); ctx.fillRect(1, 0, 3, 2); }
    else if (icon[2] === 'palette') { ctx.fillRect(-4, -3, 8, 7); ctx.fillStyle = icon[1]; ctx.fillRect(-3, -2, 2, 2); ctx.fillRect(1, -2, 2, 2); ctx.fillRect(-2, 2, 2, 1); ctx.fillStyle = icon[0]; ctx.fillRect(2, 2, 2, 2); }
    else if (icon[2] === 'exercise') { ctx.fillRect(-4, -4, 8, 2); ctx.fillRect(-3, -2, 6, 4); ctx.fillRect(-4, 2, 8, 2); ctx.fillStyle = icon[1]; ctx.fillRect(-1, -3, 2, 6); }
    else if (icon[2] === 'healing') {
      ctx.fillRect(-1, -5, 2, 10); ctx.fillRect(-5, -1, 10, 2);
      ctx.fillStyle = icon[1]; ctx.fillRect(-4, -4, 2, 2); ctx.fillRect(2, 2, 2, 2);
    }
    else if (icon[2] === 'dance') { ctx.fillRect(-4, -3, 3, 3); ctx.fillRect(1, -3, 3, 3); ctx.fillRect(-2, 0, 4, 3); ctx.fillStyle = icon[1]; ctx.fillRect(-5, -4, 2, 1); ctx.fillRect(3, -4, 2, 1); ctx.fillRect(-4, 4, 2, 1); ctx.fillRect(2, 4, 2, 1); }
    else if (icon[2] === 'meditate') { ctx.fillRect(-1, -4, 2, 3); ctx.fillRect(-3, -1, 6, 2); ctx.fillRect(-5, 2, 10, 2); ctx.fillRect(-4, 4, 8, 1); ctx.fillStyle = icon[1]; ctx.fillRect(-1, -5, 2, 1); }
    else if (icon[2] === 'swim') { ctx.fillRect(-5, -1, 10, 2); ctx.fillRect(-3, -3, 6, 2); ctx.fillRect(-3, 2, 6, 2); ctx.fillStyle = icon[1]; ctx.fillRect(-5, 4, 3, 1); ctx.fillRect(2, 4, 3, 1); }
    else if (icon[2] === 'zzz') { ctx.fillRect(-4, -3, 6, 1); ctx.fillRect(0, -2, 2, 1); ctx.fillRect(-3, -1, 5, 1); ctx.fillRect(0, 1, 5, 1); ctx.fillRect(-1, 2, 2, 1); ctx.fillRect(-2, 3, 6, 1); }
    else { ctx.fillRect(-4, -3, 3, 7); ctx.fillStyle = icon[1]; ctx.fillRect(-1, -3, 5, 7); ctx.fillRect(-1, -2, 1, 5); }
    ctx.restore();
    ctx.restore();
  }

  root.PixelSprites = { drawResident, drawBubble, drawName, drawActivity, drawItem, residentPalette };
})(typeof window !== 'undefined' ? window : globalThis);
