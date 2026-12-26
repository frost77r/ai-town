'use strict';

// 96 × 72 tile map. Legend: g grass, G meadow, f flowers, t tilled soil,
// c crop, r packed dirt road, w river, b bridge, F fence, T tree, m mineral rock,
// l lamp, p plaza stone, h building footprint. Coordinates are tile units.
(() => {
  const cols = 96;
  const rows = 72;
  const legacyCols = 64;
  const legacyRows = 48;
  // Deterministic ground variation uses broad patches plus fine texture. The
  // former 64×48-to-96×72 nearest-neighbor stretch duplicated tile bands and
  // made the expanded margins feel enlarged rather than newly explored.
  const hashTile = (x, y, salt = 0) => {
    let value = Math.imul(x + 1 + salt * 131, 374761393) + Math.imul(y + 1 + salt * 17, 668265263);
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
  };
  const groundFor = (x, y) => {
    const broad = hashTile(Math.floor(x / 5), Math.floor(y / 4), 1);
    const detail = hashTile(x, y, 2);
    const isWoodland = (x < 14 && y > 40) || (x > 63 && y > 12) || (x > 48 && y > 53);
    const isMeadow = y < 10 || (x > 67 && y < 20) || (x < 10 && y < 30);
    const deepGrassChance = isWoodland ? 0.36 : isMeadow ? 0.26 : 0.18;
    const flowerChance = isWoodland ? 0.075 : isMeadow ? 0.09 : 0.035;
    if (detail < flowerChance && broad > 0.32) return 'f';
    if (broad < deepGrassChance || (broad < deepGrassChance + 0.2 && detail < 0.2)) return 'G';
    return 'g';
  };
  const tiles = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => groundFor(x, y)));
  // Woodland edges and the eastern open meadow get extra clumps, while later
  // authored paths, buildings, water, and props retain precedence over ground.
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
    if (x < 12 && y > 40 && hashTile(x, y, 3) < 0.16) tiles[y][x] = 'T';
    if (x >= 84 && hashTile(x, y, 4) < 0.1) tiles[y][x] = 'f';
  }
  const put = (x, y, tile) => { if (x >= 0 && y >= 0 && x < cols && y < rows) tiles[y][x] = tile; };
  const patch = (x, y, w, h, tile) => {
    for (let yy = y; yy < y + h; yy += 1) for (let xx = x; xx < x + w; xx += 1) put(xx, yy, tile);
  };
  // Broad meadow clearings add readable landscape regions; later paths,
  // buildings, water, and props intentionally layer over these grass tones.
  for (const [x, y, w, h] of [[0, 0, 13, 8], [0, 17, 8, 12], [22, 3, 12, 7], [22, 24, 12, 11], [49, 2, 14, 9], [51, 23, 12, 6]]) {
    patch(x, y, w, h, 'G');
    for (let yy = y + 1; yy < y + h - 1; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 3) {
      if ((xx * 11 + yy * 7) % 5 === 0) put(xx, yy, 'f');
    }
  }
  const road = (x1, y1, x2, y2, width = 2) => {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= steps; i += 1) {
      const x = Math.round(x1 + (x2 - x1) * i / steps);
      const y = Math.round(y1 + (y2 - y1) * i / steps);
      patch(x - Math.floor(width / 2), y - Math.floor(width / 2), width, width, 'r');
    }
  };

  // Soft S-shaped river runs north-south; three crossings are timber bridges.
  for (let y = 0; y < rows; y += 1) {
    const center = 43 + Math.round(Math.sin(y / 5) * 2);
    for (let dx = -2; dx <= 2; dx += 1) put(center + dx, y, 'w');
  }
  patch(39, 11, 9, 3, 'b');
  patch(39, 34, 9, 3, 'b');

  // Main village lanes, joined into one walkable network and reaching both bridges.
  road(7, 8, 35, 8, 3); road(7, 8, 7, 39, 3); road(7, 22, 35, 22, 3);
  road(7, 39, 35, 39, 3); road(20, 8, 20, 39, 3); road(35, 8, 35, 39, 3);
  road(35, 12, 41, 12, 2); road(35, 21, 41, 21, 2); road(35, 35, 41, 35, 2);
  road(35, 22, 35, 39, 3);
  // Small access spurs make the quarry, garden, and east-bank orchard reachable
  // from the connected road/bridge network without routing residents through
  // trees, crops, or the market footprint.
  road(35, 8, 37, 8, 2); road(37, 8, 37, 4, 2);
  road(40, 12, 40, 16, 2); road(47, 12, 57, 12, 2); road(57, 10, 57, 15, 2);
  road(48, 21, 48, 28, 2); road(48, 28, 50, 28, 2); road(48, 28, 49, 35, 2); road(49, 28, 57, 28, 2); road(57, 28, 57, 27, 2);
  road(57, 15, 58, 15, 2);
  road(7, 25, 5, 23, 2); put(5, 23, 'r'); road(5, 23, 4, 21, 2); road(5, 23, 4, 25, 2); road(18, 30, 18, 39, 2);
  road(40, 12, 40, 17, 2);

  // A northern ridge loop opens the previously quiet upper-east margin. It
  // links back to the east-bank trail at both ends and frames a small overlook.
  road(68, 12, 68, 7, 2); road(68, 7, 80, 7, 2); road(80, 7, 80, 12, 2);
  patch(70, 2, 9, 4, 'G');
  for (let y = 3; y <= 5; y += 1) for (let x = 71; x <= 77; x += 2) {
    if ((x + y) % 3 === 0) put(x, y, 'f');
  }
  for (const [x, y] of [[66, 5], [70, 9], [74, 9], [78, 10], [82, 5], [83, 9]]) put(x, y, 'T');

  // A flower-rich apiary clearing gives the eastern wilderness a destination
  // unlike the existing ponds, quarries, camps, and lookouts. The little spur
  // stays on the established east trail; stone pads are visual hive bases, not
  // new collision or server resource types.
  patch(86, 11, 8, 6, 'G');
  for (const [x, y] of [[86, 11], [93, 12], [86, 16]]) put(x, y, 'T');
  for (const [x, y] of [[88, 12], [91, 12], [87, 14], [90, 14], [93, 16]]) put(x, y, 'f');
  for (const [x, y] of [[89, 13], [92, 13]]) put(x, y, 'p');
  road(89, 19, 89, 15, 2); road(89, 15, 92, 15, 2); road(92, 15, 92, 14, 1);
  put(91, 14, 'f'); put(92, 14, 'r'); put(92, 15, 'r');

  // A small picnic clearing gives the northern meadow a low-pressure social
  // destination beyond the commercial buildings. The spur stays on the main
  // north lane so residents can wander there without crossing the flower beds.
  road(10, 8, 10, 5, 2);
  patch(8, 2, 5, 4, 'G');
  put(10, 4, 'p'); put(10, 5, 'r'); put(9, 3, 'f'); put(12, 5, 'f');

  // The expanded eastern wilderness is a traversable district, reached from
  // the north river bridge and branching into a forest loop around a pond.
  road(35, 12, 68, 12, 2); road(68, 12, 68, 19, 2);
  road(68, 19, 89, 19, 2); road(89, 19, 89, 53, 2);
  road(68, 35, 81, 35, 2); road(81, 35, 81, 53, 2);
  road(81, 53, 89, 53, 2); road(68, 24, 69, 24, 2); road(69, 24, 69, 25, 2);
  road(81, 35, 84, 35, 2); road(84, 35, 84, 45, 2); road(81, 42, 77, 42, 2);
  // The secluded pond has a timber crossing; its other banks remain blocked.
  patch(73, 27, 7, 6, 'w'); patch(73, 29, 7, 2, 'b');
  for (const [x, y, w, h] of [[65, 12, 10, 5], [72, 39, 8, 9], [84, 25, 4, 8], [70, 56, 15, 8]]) {
    patch(x, y, w, h, 'G');
    for (let yy = y + 1; yy < y + h - 1; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 3) {
      if ((xx * 7 + yy * 13) % 4 === 0) put(xx, yy, 'f');
    }
  }
  for (const [x, y] of [[64, 14], [66, 11], [72, 15], [76, 17], [84, 16], [92, 23], [93, 31], [74, 42], [77, 49], [92, 48], [86, 57], [67, 58], [69, 63], [88, 64]]) put(x, y, 'T');
  for (const [x, y] of [[70, 24], [71, 24], [70, 25], [71, 25], [85, 44], [86, 44], [85, 45], [86, 45]]) put(x, y, 'm');
  // A second southern wilderness loop makes the enlarged map feel explorable:
  // a reed lake, a tiny timber crossing, and a forest clearing sit beyond the
  // eastern trail. It is deliberately optional scenery, not a new server place.
  road(81, 53, 81, 60, 2); road(81, 60, 54, 60, 2); road(54, 60, 54, 66, 2);
  road(70, 60, 70, 64, 2); road(70, 64, 81, 64, 2); road(75, 64, 75, 66, 2);
  road(62, 60, 61, 60, 2); road(61, 60, 61, 58, 2);
  patch(62, 57, 7, 7, 'w');
  patch(62, 60, 7, 2, 'b');
  // Clearings read as destinations on the minimap while the surrounding trees
  // retain the feeling of a wilder edge to town.
  for (const [x, y, w, h] of [[50, 54, 10, 12], [72, 54, 12, 15], [84, 56, 11, 12]]) {
    patch(x, y, w, h, 'G');
    for (let yy = y + 1; yy < y + h - 1; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 3) {
      if ((xx * 5 + yy * 11) % 4 === 0) put(xx, yy, 'f');
    }
  }
  for (const [x, y] of [[51, 55], [58, 57], [52, 64], [57, 68], [73, 55], [78, 57], [84, 55], [88, 60], [92, 66], [85, 69], [75, 68]]) put(x, y, 'T');
  // Restore the trail and access tiles after the lake/clearings are painted.
  for (let x = 54; x <= 81; x += 1) put(x, 60, 'r');
  for (let x = 62; x <= 68; x += 1) { put(x, 60, 'b'); put(x, 61, 'b'); }
  for (const [x, y] of [[81, 53], [70, 64], [75, 64], [75, 65], [54, 66], [75, 66], [61, 58], [53, 64]]) put(x, y, 'r');
  put(50, 65, 'm');
  put(75, 66, 'f');

  // A tucked-away spring on the southern trail adds a quiet exploration goal.
  // Its pool is scenery only; the west-side approach stays on a walkable path.
  road(75, 66, 78, 66, 2); road(78, 66, 78, 68, 2); road(78, 68, 79, 68, 2); road(79, 68, 79, 67, 1);
  patch(79, 65, 5, 5, 'G');
  patch(80, 66, 3, 2, 'w');
  for (const [x, y] of [[79, 65], [83, 65], [79, 70], [84, 69]]) put(x, y, 'T');
  put(80, 68, 'p'); put(79, 68, 'r');

  // A short boardwalk spur gives the reed lake a second, social destination:
  // the deck looks over the water without turning the lake into a shortcut.
  patch(69, 54, 4, 5, 'G');
  road(70, 60, 70, 56, 2);
  put(71, 56, 'p'); put(71, 57, 'p');
  put(69, 55, 'f'); put(72, 56, 'f'); put(72, 58, 'T');

  // Western foothill trail adds a quieter exploration pocket opposite the
  // eastern wilderness. A narrow pond crossing and short loops are reachable
  // from the village's west spine without adding another server location.
  road(7, 39, 7, 52, 2); road(7, 52, 14, 52, 2);
  patch(14, 49, 7, 7, 'w');
  patch(14, 52, 7, 2, 'b');
  road(21, 52, 26, 52, 2); road(26, 52, 26, 45, 2);
  road(7, 52, 7, 60, 2); road(7, 60, 20, 60, 2);
  road(20, 60, 20, 63, 2); road(20, 63, 11, 63, 2);
  road(20, 60, 20, 55, 2); road(20, 55, 26, 55, 2);
  road(7, 52, 10, 52, 2); road(10, 52, 10, 45, 2); road(10, 45, 5, 45, 2); road(5, 45, 5, 47, 2);
  road(10, 52, 11, 52, 2); road(88, 19, 89, 19, 2); road(54, 60, 54, 59, 2);
  for (const [x, y, w, h] of [[0, 42, 6, 16], [8, 43, 5, 6], [22, 42, 7, 8], [9, 62, 14, 8]]) {
    patch(x, y, w, h, 'G');
    for (let yy = y + 1; yy < y + h - 1; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 3) {
      if ((xx * 3 + yy * 17) % 5 === 0) put(xx, yy, 'f');
    }
  }
  for (const [x, y] of [[2, 43], [4, 47], [2, 53], [10, 44], [12, 47], [23, 43], [28, 47], [11, 64], [16, 67], [22, 65]]) put(x, y, 'T');
  for (const [x, y] of [[24, 50], [25, 50], [24, 51], [25, 51]]) put(x, y, 'm');
  // Restore the crossing and trails after meadow/prop placement.
  for (let x = 14; x <= 20; x += 1) { put(x, 52, 'b'); put(x, 53, 'b'); }
  for (const [x, y] of [[7, 39], [7, 52], [14, 52], [20, 52], [21, 52], [26, 52], [26, 45], [7, 60], [20, 60], [20, 55], [26, 55]]) put(x, y, 'r');
  // A sheltered western campsite creates a quiet destination off the main
  // foothill route; its short loop rejoins the south meadow path.
  road(7, 52, 3, 52, 2); road(3, 52, 3, 60, 2); road(3, 60, 7, 60, 2);
  patch(0, 54, 6, 6, 'G');
  for (const [x, y] of [[1, 55], [5, 56], [1, 59]]) put(x, y, 'T');
  put(2, 56, 'p');

  // A small fern-and-stone hollow branches from the western meadow loop. The
  // spur opens a new quiet place to explore without extending the resident map.
  road(20, 60, 17, 60, 2); road(17, 60, 17, 58, 2);
  patch(15, 56, 6, 4, 'G');
  for (const [x, y] of [[15, 56], [20, 56], [15, 59], [19, 57]]) put(x, y, 'T');
  for (const [x, y] of [[16, 57], [18, 56], [19, 58]]) put(x, y, 'f');
  put(17, 58, 'p'); put(17, 59, 'r'); put(18, 59, 'm');


  // Keep an open access tile beside the west-bank fishing shore and a walkable
  // step beside the quarry/herb targets; the target tiles themselves stay wet,
  // rocky, or decorative and remain non-traversable.
  put(13, 50, 'r'); put(26, 50, 'r'); put(11, 64, 'r');
  for (const [x, y] of [[24, 48], [25, 48], [24, 49], [25, 49]]) put(x, y, 'm');

  // A second small allotment gives the eastern edge of town usable growing
  // space while keeping the wilderness trail and homes district distinct.
  road(68, 35, 68, 44, 2);
  patch(63, 39, 4, 6, 'G');
  for (let y = 39; y <= 45; y += 1) { put(62, y, 'F'); put(68, y, 'F'); }
  for (let x = 62; x <= 68; x += 1) { put(x, 38, 'F'); put(x, 46, 'F'); }
  for (const y of [40, 42, 44]) {
    patch(63, y - 1, 2, 2, 't');
    for (let x = 63; x <= 64; x += 1) put(x, y, 'c');
    put(65, y, 'r'); put(66, y, 'r'); put(67, y, 'r');
  }
  for (const y of [41, 43]) put(65, y, 'r');
  put(68, 40, 'r');

  const buildings = [
    { id: 'square', name: '广场亭与公告屋', x: 10, y: 10, w: 5, h: 4, roof: '#c96a4b', wall: '#ead49a', door: { x: 12, y: 13, color: '#70452e' }, entry: { x: 12, y: 13, access: { x: 12, y: 14 } }, sign: '公告', signColor: '#fff0b8', windowColor: '#8bb8bd', trim: '#8e4938', windows: [{ x: 10, y: 12 }, { x: 14, y: 12 }] },
    { id: 'cafe', name: '暖炉咖啡馆', x: 16, y: 2, w: 8, h: 5, roof: '#674b76', wall: '#e4b887', door: { x: 20, y: 6, color: '#633d32' }, entry: { x: 20, y: 6, access: { x: 20, y: 7 } }, sign: '咖啡', signColor: '#ffe3a8', windowColor: '#9bc3bf', trim: '#493a5e', windows: [{ x: 17, y: 5 }, { x: 23, y: 5 }] },
    { id: 'library', name: '梧桐图书馆', x: 27, y: 2, w: 8, h: 5, roof: '#3e7181', wall: '#e8d9ab', door: { x: 31, y: 6, color: '#59472e' }, entry: { x: 31, y: 6, access: { x: 31, y: 7 } }, sign: '图书', signColor: '#e6f3d2', windowColor: '#a5cbd0', trim: '#2e5969', windows: [{ x: 28, y: 5 }, { x: 34, y: 5 }] },
    { id: 'park', name: '林间公园凉亭', x: 1, y: 13, w: 5, h: 4, roof: '#6d8a52', wall: '#d8c999', door: { x: 5, y: 15, color: '#654a32' }, entry: { x: 5, y: 15, access: { x: 6, y: 15 } }, sign: '林亭', signColor: '#f4e7ad', windowColor: '#9bb89b', trim: '#4f6c43', windows: [{ x: 2, y: 16 }, { x: 4, y: 16 }] },
    { id: 'market', name: '露天市场摊棚', x: 11, y: 25, w: 7, h: 5, roof: '#c8493d', wall: '#f0d28a', door: { x: 14, y: 29, color: '#71432d' }, entry: { x: 14, y: 29, access: { x: 14, y: 30 } }, sign: '集市', signColor: '#fff2b2', windowColor: '#e7a65e', trim: '#9e3635', windows: [{ x: 12, y: 28 }, { x: 17, y: 28 }] },
    { id: 'bakery', name: '麦穗面包房', x: 27, y: 14, w: 8, h: 6, roof: '#d77e3d', wall: '#f0d6a1', door: { x: 31, y: 19, color: '#73412d' }, entry: { x: 31, y: 19, access: { x: 31, y: 20 } }, sign: '面包', signColor: '#fff0b0', windowColor: '#a9c8bb', trim: '#af5a2f', windows: [{ x: 28, y: 18 }, { x: 34, y: 18 }] },
    { id: 'clinic', name: '白桦诊所', x: 1, y: 30, w: 5, h: 6, roof: '#5e8b83', wall: '#eee5c9', door: { x: 5, y: 33, color: '#4b635a' }, entry: { x: 5, y: 33, access: { x: 6, y: 33 } }, sign: '诊所', signColor: '#eaffef', windowColor: '#a7ced0', trim: '#3f6e6a', windows: [{ x: 2, y: 35 }, { x: 4, y: 35 }] },
    { id: 'school', name: '橡果小学', x: 11, y: 32, w: 7, h: 5, roof: '#d4a344', wall: '#e8d2a2', door: { x: 14, y: 36, color: '#644733' }, entry: { x: 14, y: 36, access: { x: 14, y: 37 } }, sign: '学校', signColor: '#fff1b5', windowColor: '#9cc5c9', trim: '#a16f2b', windows: [{ x: 12, y: 35 }, { x: 17, y: 35 }] },
    { id: 'workshop', name: '木匠工坊', x: 27, y: 25, w: 8, h: 6, roof: '#80604a', wall: '#c99c6d', door: { x: 31, y: 30, color: '#4e3828' }, entry: { x: 31, y: 30, access: { x: 31, y: 31 } }, sign: '木工', signColor: '#f5d68f', windowColor: '#9fb9a7', trim: '#604331', windows: [{ x: 28, y: 29 }, { x: 34, y: 29 }] },
    { id: 'river', name: '河湾渔具小屋', x: 49, y: 19, w: 8, h: 5, roof: '#527f8a', wall: '#d8c496', door: { x: 49, y: 21, color: '#54432f' }, entry: { x: 49, y: 21, access: { x: 48, y: 21 } }, sign: '渔具', signColor: '#dff5ef', windowColor: '#9ac8ce', trim: '#38626e', windows: [{ x: 50, y: 20 }, { x: 55, y: 22 }] },
    { id: 'homes', name: '山坡住宅', x: 49, y: 32, w: 10, h: 8, roof: '#a95755', wall: '#e8cda0', door: { x: 49, y: 35, color: '#694733' }, entry: { x: 49, y: 35, access: { x: 48, y: 35 } }, sign: '住家', signColor: '#ffe5b0', windowColor: '#9dc3c0', trim: '#804344', windows: [{ x: 50, y: 34 }, { x: 57, y: 37 }] },
    { id: 'townhall', name: '镇政府', x: 16, y: 41, w: 10, h: 6, roof: '#65718c', wall: '#e4d6b6', door: { x: 20, y: 41, color: '#4c3c36' }, entry: { x: 20, y: 41, access: { x: 20, y: 40 } }, sign: '镇务', signColor: '#e9f0ff', windowColor: '#a6c4cf', trim: '#4b5772', windows: [{ x: 17, y: 44 }, { x: 25, y: 44 }] },
  ];
  // Door orientation points from the building edge toward the exterior access
  // tile, so renderers can place the threshold and residents can face outward.
  // Label metadata is intentionally map-owned: the scene can draw readable
  // place labels above roofs and apply a shared vertical collision pass.
  for (const building of buildings) {
    const dx = building.entry.access.x - building.door.x;
    const dy = building.entry.access.y - building.door.y;
    building.entry.facing = Math.abs(dx) > Math.abs(dy)
      ? (dx < 0 ? 'left' : 'right')
      : (dy < 0 ? 'up' : 'down');
    building.label = { anchor: 'above-roof', gap: 4, backdrop: 'rgba(35, 48, 38, 0.86)', color: '#fff8dc' };
  }
  for (const building of buildings) patch(building.x, building.y, building.w, building.h, 'h');

  // Doorstep paths; every building opens directly onto the packed-dirt lane.
  road(12, 14, 12, 22, 2); road(20, 7, 20, 8, 2); road(31, 7, 31, 8, 2);
  road(5, 15, 7, 15, 2); road(14, 30, 14, 32, 2); road(31, 20, 31, 22, 2);
  road(5, 33, 7, 33, 2); road(14, 37, 14, 39, 2); road(31, 31, 31, 39, 2);
  road(41, 21, 49, 21, 2); road(41, 35, 49, 35, 2); road(20, 39, 20, 41, 2);

  // Doorstep lanes stop on the exterior access tile; restore each actual door
  // after the lane pass so a door never becomes a walkable road tile. The
  // renderer can draw the door from building metadata while collision keeps
  // the footprint solid and residents remain outside.
  for (const building of buildings) put(building.door.x, building.door.y, 'h');

  // Small stone aprons give the square, market, and town hall distinct civic
  // gathering spaces while leaving the packed-dirt route continuous.
  patch(9, 14, 3, 2, 'p'); patch(13, 14, 2, 2, 'p');
  patch(10, 30, 4, 2, 'p'); patch(15, 30, 4, 2, 'p');
  patch(17, 39, 3, 2, 'p'); patch(21, 39, 4, 2, 'p');

  patch(39, 11, 9, 3, 'b');
  patch(39, 20, 9, 3, 'b');
  patch(39, 34, 9, 3, 'b');

  // Community garden: four tilled beds, crop rows, and a fenced perimeter.
  patch(2, 20, 3, 6, 't');
  for (const y of [21, 23, 25]) for (let x = 2; x <= 4; x += 1) put(x, y, 'c');
  for (let x = 1; x <= 5; x += 1) { put(x, 19, 'F'); put(x, 26, 'F'); }
  for (let y = 20; y < 26; y += 1) { put(1, y, 'F'); put(5, y, 'F'); }
  // Three east-side gate tiles align with each crop row so residents can stand
  // directly beside the bed they tend, without crossing crops or fence.
  for (const y of [21, 23, 25]) put(5, y, 'r');
  road(5, 21, 5, 25, 1);
  for (const [x, y] of [[38, 4], [39, 4], [38, 5], [39, 5]]) put(x, y, 'm');

  // Perimeter fences and small orchard clusters, kept off the road network.
  for (let x = 49; x <= 59; x += 1) { put(x, 30, 'F'); put(x, 41, 'F'); }
  for (let y = 30; y <= 41; y += 1) { put(48, y, 'F'); put(60, y, 'F'); }
  // West-facing home entrance has a fence gate on the exterior access tile;
  // the building door remains a solid footprint tile. A short east gate lane
  // crosses the residential fence and joins the wilderness trail.
  put(48, 35, 'r'); put(49, 35, 'h');
  for (let x = 50; x <= 60; x += 1) put(x, 35, 'r');
  for (const [x, y] of [[8, 3], [11, 3], [3, 9], [24, 12], [37, 18], [8, 28], [23, 33], [37, 42], [56, 10], [59, 15], [58, 27], [5, 43], [2, 5], [5, 6], [3, 18], [3, 27], [25, 11], [23, 18], [53, 7], [61, 20], [61, 25]]) put(x, y, 'T');
  for (const [x, y] of [[8, 12], [24, 8], [24, 22], [8, 39], [36, 18], [36, 30], [37, 12], [37, 35], [26, 39]]) put(x, y, 'l');
  for (const [x, y] of [[9, 16], [24, 16], [25, 22], [8, 25], [24, 30], [19, 37], [36, 38], [47, 27], [50, 42], [40, 17], [50, 28], [4, 13], [10, 4], [26, 10], [32, 11], [55, 6], [60, 8], [53, 30], [61, 37], [3, 37]]) put(x, y, 'f');

  // Wide doorstep brush strokes can overlap the outer row of a footprint. Restore
  // every building cell after all terrain decoration so collision and rendering
  // agree that buildings are solid, while each exterior access tile stays open.
  for (const building of buildings) patch(building.x, building.y, building.w, building.h, 'h');

  const anchors = {
    square: { x: 12, y: 14 }, cafe: { x: 20, y: 8 }, library: { x: 31, y: 8 }, park: { x: 6, y: 15 },
    market: { x: 14, y: 30 }, bakery: { x: 31, y: 20 }, clinic: { x: 6, y: 33 }, school: { x: 14, y: 39 },
    workshop: { x: 31, y: 31 }, river: { x: 48, y: 21 }, homes: { x: 48, y: 35 }, townhall: { x: 20, y: 40 },
  };
  const paths = [
    { id: 'west-spine', nodes: [[7, 8], [7, 22], [7, 39]] },
    { id: 'center-spine', nodes: [[20, 8], [20, 22], [20, 39]] },
    { id: 'east-spine', nodes: [[35, 8], [35, 22], [35, 39]] },
    { id: 'north-lane', nodes: [[7, 8], [20, 8], [35, 8]] },
    { id: 'middle-lane', nodes: [[7, 22], [20, 22], [35, 22]] },
    { id: 'south-lane', nodes: [[7, 39], [20, 39], [35, 39]] },
    { id: 'river-crossing-north', nodes: [[35, 12], [43, 12], [48, 12]] },
    { id: 'river-crossing-middle', nodes: [[35, 21], [43, 21], [48, 21]] },
    { id: 'river-crossing-south', nodes: [[35, 35], [43, 35], [48, 35]] },
    { id: 'garden-link', nodes: [[7, 22], [6, 22], [6, 23], [5, 23], [5, 24], [5, 25]] },
    { id: 'garden-north-bed-link', nodes: [[7, 22], [6, 22], [6, 21], [5, 21]] },
    { id: 'garden-south-bed-link', nodes: [[7, 22], [6, 22], [6, 23], [6, 24], [6, 25], [5, 25]] },
    { id: 'market-crates-link', nodes: [[14, 30], [18, 30], [18, 39]] },
    { id: 'river-lookout-link', nodes: [[35, 12], [40, 12], [40, 17]] },
    { id: 'orchard-herbs-link', nodes: [[49, 28], [57, 28], [57, 27]] },
    { id: 'quarry-link', nodes: [[35, 8], [37, 8], [37, 5], [37, 4]] },
    { id: 'west-bank-fishing', nodes: [[35, 12], [40, 12], [40, 16]] },
    { id: 'east-orchard', nodes: [[47, 12], [57, 12], [57, 10], [57, 15]] },
    { id: 'east-bank-fishing', nodes: [[48, 21], [48, 28], [50, 28]] },
    { id: 'east-bank-tree-c', nodes: [[49, 28], [57, 28], [57, 27]] },
    { id: 'orchard-tree-b-access', nodes: [[57, 15], [58, 15]] },
    { id: 'square-doorstep', nodes: [[12, 14], [12, 22]] },
    { id: 'cafe-doorstep', nodes: [[20, 7], [20, 8]] },
    { id: 'library-doorstep', nodes: [[31, 7], [31, 8]] },
    { id: 'park-doorstep', nodes: [[6, 15], [7, 15], [7, 16], [8, 16], [8, 17], [7, 17]] },
    { id: 'market-doorstep', nodes: [[14, 30], [14, 31]] },
    { id: 'bakery-doorstep', nodes: [[31, 20], [31, 22]] },
    { id: 'clinic-doorstep', nodes: [[6, 33], [7, 33]] },
    { id: 'school-doorstep', nodes: [[14, 37], [14, 39]] },
    { id: 'workshop-doorstep', nodes: [[31, 31], [31, 39]] },
    { id: 'river-doorstep', nodes: [[41, 21], [48, 21]] },
    { id: 'homes-doorstep', nodes: [[41, 35], [48, 35]] },
    { id: 'townhall-doorstep', nodes: [[20, 39], [20, 40]] },
    { id: 'east-wilds-trail', nodes: [[35, 12], [43, 12], [48, 12], [68, 12], [68, 19], [89, 19], [89, 53], [81, 53], [81, 35], [68, 35], [68, 12]] },
    { id: 'east-pond-crossing', nodes: [[68, 35], [68, 29], [73, 29], [80, 29], [80, 35], [81, 35]] },
    { id: 'east-north-ridge-loop', nodes: [[68, 12], [68, 7], [80, 7], [80, 12]] },
    { id: 'eastern-quarry-loop', nodes: [[68, 19], [68, 24], [69, 24], [69, 25]] },
    { id: 'southern-quarry-loop', nodes: [[81, 35], [84, 35], [84, 45]] },
    { id: 'wild-meadow-herbs-link', nodes: [[81, 42], [77, 42]] },
    { id: 'south-wilds-trail', nodes: [[81, 53], [81, 60], [54, 60], [54, 66], [54, 64], [53, 64]] },
    { id: 'reed-lake-crossing', nodes: [[61, 58], [61, 60], [62, 60], [68, 60], [70, 60]] },
    { id: 'south-clearing-loop', nodes: [[70, 60], [70, 64], [75, 64], [75, 66]] },
    { id: 'south-spring-spur', nodes: [[75, 66], [78, 66], [78, 68], [79, 68], [79, 67]] },
    { id: 'south-lake-boardwalk', nodes: [[70, 60], [70, 56]] },
    { id: 'west-fern-hollow-spur', nodes: [[20, 60], [17, 60], [17, 59]] },
    { id: 'east-apiary-spur', nodes: [[89, 19], [89, 15], [92, 15], [92, 14]] },
    { id: 'west-foothill-trail', nodes: [[7, 39], [7, 52], [14, 52], [20, 52], [21, 52], [26, 52], [26, 45]] },
    { id: 'west-pond-crossing', nodes: [[13, 50], [13, 52], [14, 52], [17, 52], [20, 52]] },

    { id: 'west-forest-loop', nodes: [[7, 52], [10, 52], [10, 45], [5, 45], [5, 47]] },
    { id: 'west-quarry-link', nodes: [[26, 52], [26, 50], [26, 48]] },
    { id: 'west-meadow-herbs-link', nodes: [[7, 60], [20, 60], [20, 64], [11, 64]] },
    { id: 'west-forest-campsite-loop', nodes: [[7, 52], [3, 52], [3, 60], [7, 60]] },
    { id: 'north-meadow-picnic-spur', nodes: [[10, 8], [10, 5]] },
    { id: 'east-garden-loop', nodes: [[68, 35], [69, 35], [69, 40], [68, 40], [67, 40], [66, 40], [65, 40], [65, 42], [65, 44]] },
  ];
  // Restore route surface after decorative terrain/lamps/flowers are painted;
  // bridge and plaza tiles retain their special materials.
  for (const path of paths) for (let index = 0; index < path.nodes.length - 1; index += 1) {
    const [x1, y1] = path.nodes[index];
    const [x2, y2] = path.nodes[index + 1];
    const dx = Math.sign(x2 - x1);
    const dy = Math.sign(y2 - y1);
    const distance = Math.abs(x2 - x1) + Math.abs(y2 - y1);
    for (let step = 0; step <= distance; step += 1) {
      const x = x1 + dx * step;
      const y = y1 + dy * step;
      if (tiles[y][x] !== 'b' && tiles[y][x] !== 'p') put(x, y, 'r');
    }
  }
  const buildingById = Object.create(null);
  const buildingTileIndex = Object.create(null);
  const buildingDoorIndex = Object.create(null);
  const buildingAccessIndex = Object.create(null);
  for (const building of buildings) {
    buildingById[building.id] = building;
    for (let y = building.y; y < building.y + building.h; y += 1) {
      for (let x = building.x; x < building.x + building.w; x += 1) {
        buildingTileIndex[`${x},${y}`] = building;
      }
    }
    buildingDoorIndex[`${building.door.x},${building.door.y}`] = building;
    buildingAccessIndex[`${building.entry.access.x},${building.entry.access.y}`] = building;
  }
  const pathById = Object.create(null);
  const pathOrderById = Object.create(null);
  const pathNodeIndex = Object.create(null);
  const pathTileIndex = Object.create(null);
  const pathTilesById = Object.create(null);
  const pathTilesByRow = Array.from({ length: rows }, () => []);
  let nextPathTileOrder = 0;
  const addPathTile = (path, x, y, segment, step) => {
    const key = `${x},${y}`;
    if (!pathTileIndex[key]) pathTileIndex[key] = [];
    // A node belongs to one path only once even when two adjacent segments
    // meet there; retaining the first segment keeps the lookup deterministic.
    if (pathTileIndex[key].some((entry) => entry.path === path)) return;
    const entry = { path, pathId: path.id, segment, step, x, y, order: nextPathTileOrder };
    pathTileIndex[key].push(entry);
    if (!pathTilesById[path.id]) pathTilesById[path.id] = [];
    pathTilesById[path.id].push(entry);
    pathTilesByRow[y].push(entry);
    nextPathTileOrder += 1;
  };
  for (const [pathOrder, path] of paths.entries()) {
    pathById[path.id] = path;
    pathOrderById[path.id] = pathOrder;
    path.nodes.forEach(([x, y], index) => {
      const key = `${x},${y}`;
      if (!pathNodeIndex[key]) pathNodeIndex[key] = [];
      pathNodeIndex[key].push({ path, pathId: path.id, index, x, y });
      addPathTile(path, x, y, index, 0);
    });
    for (let segment = 0; segment < path.nodes.length - 1; segment += 1) {
      const [x1, y1] = path.nodes[segment];
      const [x2, y2] = path.nodes[segment + 1];
      const dx = Math.sign(x2 - x1);
      const dy = Math.sign(y2 - y1);
      const distance = Math.abs(x2 - x1) + Math.abs(y2 - y1);
      for (let step = 1; step < distance; step += 1) {
        addPathTile(path, x1 + dx * step, y1 + dy * step, segment, step);
      }
    }
  }
  // Sort each row once so viewport queries can skip empty columns by binary search.
  for (const row of pathTilesByRow) row.sort((a, b) => a.x - b.x || a.order - b.order);
  // Flatten the canonical path directory once for full-map viewport requests.
  // Path declaration and per-path insertion order match the global `order`.
  const allPathTileRecords = paths.flatMap((path) => pathTilesById[path.id] || []);
  // Keep only occupied rows in a compact y-ordered directory. Most map rows
  // have no path tiles, so viewport queries can jump over them entirely.
  const occupiedPathRows = pathTilesByRow
    .map((entries, y) => entries.length ? { y, entries } : null)
    .filter(Boolean);
  const lowerBoundPathRowY = (rows, y) => {
    let low = 0;
    let high = rows.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (rows[middle].y < y) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  const lowerBoundPathTileX = (row, x) => {
    let low = 0;
    let high = row.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (row[middle].x < x) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  // `pathTilesById` is a coordinate lookup bucket and is intentionally built
  // while indexing nodes. Keep a second, traversal-ordered view for smooth
  // resident movement: consecutive entries are always neighboring tiles, and
  // a shared node appears only once at a segment junction.
  const pathStepsById = Object.create(null);
  const pathStepPositionsById = Object.create(null);
  const pathStepIndex = Object.create(null);
  const pathDistanceById = Object.create(null);
  const pathSegmentsById = Object.create(null);
  for (const path of paths) {
    const steps = [];
    const appendStep = (x, y) => {
      const entry = (pathTileIndex[`${x},${y}`] || []).find((candidate) => candidate.path === path);
      if (entry && steps.at(-1) !== entry) steps.push(entry);
    };
    for (let segment = 0; segment < path.nodes.length - 1; segment += 1) {
      const [x1, y1] = path.nodes[segment];
      const [x2, y2] = path.nodes[segment + 1];
      const dx = Math.sign(x2 - x1);
      const dy = Math.sign(y2 - y1);
      const distance = Math.abs(x2 - x1) + Math.abs(y2 - y1);
      for (let step = 0; step < distance; step += 1) appendStep(x1 + dx * step, y1 + dy * step);
    }
    const [lastX, lastY] = path.nodes.at(-1);
    appendStep(lastX, lastY);
    pathStepsById[path.id] = steps;
    const positions = Object.create(null);
    for (let index = 0; index < steps.length; index += 1) {
      const step = steps[index];
      const key = `${step.x},${step.y}`;
      if (!positions[key]) positions[key] = [];
      positions[key].push(index);
    }
    pathStepPositionsById[path.id] = positions;
    pathDistanceById[path.id] = Math.max(0, steps.length - 1);
    const segments = [];
    for (let index = 0; index < steps.length - 1; index += 1) {
      const current = steps[index];
      const next = steps[index + 1];
      const direction = next.x < current.x ? 'left' : next.x > current.x ? 'right' : next.y < current.y ? 'up' : 'down';
      const previous = segments.at(-1);
      if (previous && previous.direction === direction && previous.endIndex === index) {
        previous.endIndex += 1;
        previous.to = { x: next.x, y: next.y };
        previous.distance += 1;
      } else {
        segments.push({
          index: segments.length,
          from: { x: current.x, y: current.y },
          to: { x: next.x, y: next.y },
          direction,
          startIndex: index,
          endIndex: index + 1,
          distance: 1,
        });
      }
    }
    pathSegmentsById[path.id] = segments;
    for (let index = 0; index < steps.length; index += 1) {
      const step = steps[index];
      const key = `${step.x},${step.y}`;
      if (!pathStepIndex[key]) pathStepIndex[key] = [];
      pathStepIndex[key].push({
        pathId: path.id,
        index,
        step,
        previous: steps[index - 1] || null,
        next: steps[index + 1] || null,
        fromDirection: index > 0
          ? (step.x < steps[index - 1].x ? 'left' : step.x > steps[index - 1].x ? 'right' : step.y < steps[index - 1].y ? 'up' : 'down')
          : null,
        toDirection: index + 1 < steps.length
          ? (steps[index + 1].x < step.x ? 'left' : steps[index + 1].x > step.x ? 'right' : steps[index + 1].y < step.y ? 'up' : 'down')
          : null,
      });
    }
  }

  // Keep a compact motion descriptor beside the traversal indexes. `pathPoint`
  // samples these canonical steps at normalized progress, so a renderer can
  // interpolate at a constant tile speed without rebuilding a route per frame.
  const pathMotionById = Object.create(null);
  for (const path of paths) {
    const steps = pathStepsById[path.id] || [];
    pathMotionById[path.id] = {
      id: path.id,
      distance: pathDistanceById[path.id] || 0,
      steps,
      segments: pathSegmentsById[path.id] || [],
    };
  }

  // Build a compact path-to-path graph from shared walkable tiles. Each edge
  // retains all junction coordinates so a navigator can route between named
  // paths without rescanning the expanded coordinate index.
  const pathGraph = Object.create(null);
  const pathJunctions = Object.create(null);
  for (const path of paths) pathJunctions[path.id] = Object.create(null);
  for (const [key, entries] of Object.entries(pathTileIndex)) {
    for (let i = 0; i < entries.length; i += 1) {
      for (let j = i + 1; j < entries.length; j += 1) {
        const a = entries[i].pathId;
        const b = entries[j].pathId;
        if (!pathJunctions[a][b]) pathJunctions[a][b] = [];
        if (!pathJunctions[b][a]) pathJunctions[b][a] = [];
        const [x, y] = key.split(',').map(Number);
        pathJunctions[a][b].push([x, y]);
        pathJunctions[b][a].push([x, y]);
      }
    }
  }
  for (const path of paths) {
    pathGraph[path.id] = Object.entries(pathJunctions[path.id]).map(([pathId, junctions]) => ({ pathId, junctions }));
  }
  // Resolve each named location to the paths that actually contain its anchor.
  // Keeping this derived lookup beside pathGraph lets a navigator start with a
  // location ID from server.js instead of guessing which lane to join.
  const locationPathIndex = Object.create(null);
  for (const [locationId, anchor] of Object.entries(anchors)) {
    locationPathIndex[locationId] = (pathTileIndex[`${anchor.x},${anchor.y}`] || [])
      .map((entry) => entry.pathId);
  }
  // Precompute shortest path-network routes between named locations. A route
  // lists the road segments to traverse and their shared junctions; consumers
  // still validate each tile against terrainRules before moving residents.
  const locationRouteIndex = Object.create(null);
  for (const from of Object.keys(anchors)) {
    locationRouteIndex[from] = Object.create(null);
    const starts = locationPathIndex[from] || [];
    const queue = starts.map((pathId) => ({ pathId, pathIds: [pathId], junctions: [] }));
    const best = new Map(starts.map((pathId) => [pathId, 0]));
    const routes = new Map();
    let queueIndex = 0;
    while (queueIndex < queue.length) {
      const current = queue[queueIndex++];
      for (const to of Object.keys(anchors)) {
        if (to === from || routes.has(to)) continue;
        const targetPaths = locationPathIndex[to] || [];
        const shared = targetPaths.find((pathId) => pathId === current.pathId);
        if (shared) routes.set(to, { pathIds: current.pathIds, junctions: current.junctions });
      }
      for (const edge of pathGraph[current.pathId] || []) {
        const distance = current.pathIds.length;
        if (best.has(edge.pathId) && best.get(edge.pathId) <= distance) continue;
        best.set(edge.pathId, distance);
        const junction = edge.junctions[0];
        queue.push({ pathId: edge.pathId, pathIds: [...current.pathIds, edge.pathId], junctions: [...current.junctions, junction] });
      }
    }
    for (const to of Object.keys(anchors)) locationRouteIndex[from][to] = routes.get(to) || null;
  }
  // Compose the named-location route graph into one canonical, continuously
  // sampleable traversal. PixelScene can now move from a server location ID to
  // another without stitching path endpoints on every animation frame.
  const routeMotionByKey = Object.create(null);
  const routeSlice = (pathId, from, to) => {
    const steps = pathStepsById[pathId] || [];
    const positions = pathStepPositionsById[pathId];
    const fromIndexes = positions?.[`${from.x},${from.y}`] || [];
    const toIndexes = positions?.[`${to.x},${to.y}`] || [];
    if (!fromIndexes.length || !toIndexes.length) return null;
    let startIndex = fromIndexes[0];
    let endIndex = toIndexes[0];
    let bestDistance = Math.abs(startIndex - endIndex);
    for (const candidateStart of fromIndexes) for (const candidateEnd of toIndexes) {
      const distance = Math.abs(candidateStart - candidateEnd);
      if (distance < bestDistance) {
        startIndex = candidateStart;
        endIndex = candidateEnd;
        bestDistance = distance;
      }
    }
    const slice = steps.slice(Math.min(startIndex, endIndex), Math.max(startIndex, endIndex) + 1);
    return startIndex <= endIndex ? slice : slice.reverse();
  };
  const buildRouteSegments = (steps) => {
    const segments = [];
    for (let index = 0; index < steps.length - 1; index += 1) {
      const current = steps[index];
      const next = steps[index + 1];
      const direction = next.x < current.x ? 'left' : next.x > current.x ? 'right' : next.y < current.y ? 'up' : 'down';
      const previous = segments.at(-1);
      if (previous && previous.direction === direction && previous.pathId === current.pathId && previous.endIndex === index) {
        previous.endIndex += 1;
        previous.to = { x: next.x, y: next.y };
        previous.distance += 1;
      } else {
        segments.push({
          index: segments.length,
          pathId: current.pathId,
          from: { x: current.x, y: current.y },
          to: { x: next.x, y: next.y },
          direction,
          startIndex: index,
          endIndex: index + 1,
          distance: 1,
        });
      }
    }
    return segments;
  };
  for (const from of Object.keys(anchors)) for (const to of Object.keys(anchors)) {
    if (from === to) continue;
    const route = locationRouteIndex[from]?.[to];
    if (!route) continue;
    const steps = [];
    let valid = true;
    for (let index = 0; index < route.pathIds.length; index += 1) {
      const pathId = route.pathIds[index];
      const start = index === 0
        ? anchors[from]
        : { x: route.junctions[index - 1][0], y: route.junctions[index - 1][1] };
      const end = index === route.pathIds.length - 1
        ? anchors[to]
        : { x: route.junctions[index][0], y: route.junctions[index][1] };
      const slice = routeSlice(pathId, start, end);
      if (!slice) {
        valid = false;
        break;
      }
      for (const step of slice) {
        const point = { x: step.x, y: step.y, pathId, pathIndex: step.step };
        if (!steps.length || steps.at(-1).x !== point.x || steps.at(-1).y !== point.y) steps.push(point);
      }
    }
    if (valid && steps.length) {
      routeMotionByKey[`${from}:${to}`] = {
        id: `${from}:${to}`,
        from,
        to,
        pathIds: route.pathIds.slice(),
        junctions: route.junctions.slice(),
        distance: Math.max(0, steps.length - 1),
        steps,
        segments: buildRouteSegments(steps),
      };
    }
  }
  // Index the composed location routes by traversal ordinal and coordinate. A
  // scene restoring an in-flight resident can therefore recover the same route
  // step metadata used by pathStepAt(), without scanning a full route each time.
  const routeStepByKey = Object.create(null);
  const routeStepIndex = Object.create(null);
  for (const [routeId, motion] of Object.entries(routeMotionByKey)) {
    const entries = [];
    const byTile = Object.create(null);
    for (let index = 0; index < motion.steps.length; index += 1) {
      const step = motion.steps[index];
      const previous = motion.steps[index - 1] || null;
      const next = motion.steps[index + 1] || null;
      const directionBetween = (from, to) => {
        if (!from || !to || (from.x === to.x && from.y === to.y)) return null;
        return to.x < from.x ? 'left' : to.x > from.x ? 'right' : to.y < from.y ? 'up' : 'down';
      };
      const entry = {
        routeId,
        index,
        step,
        previous,
        next,
        fromDirection: directionBetween(previous, step),
        toDirection: directionBetween(step, next),
      };
      entries.push(entry);
      const key = `${step.x},${step.y}`;
      if (!byTile[key]) byTile[key] = [];
      byTile[key].push(entry);
    }
    routeStepByKey[routeId] = entries;
    routeStepIndex[routeId] = byTile;
  }
  const cloneTraversalEntry = (entry) => entry ? {
    ...entry,
    step: entry.step ? { ...entry.step } : entry.step,
    previous: entry.previous ? { ...entry.previous } : entry.previous,
    next: entry.next ? { ...entry.next } : entry.next,
  } : null;
  const routeStepAt = (from, to, index) => {
    if (typeof from !== 'string' || typeof to !== 'string' || !from || !to || !Number.isInteger(index)) return null;
    const steps = routeStepByKey[`${from}:${to}`];
    return steps && index >= 0 && index < steps.length ? cloneTraversalEntry(steps[index]) : null;
  };
  const routeStepsAt = (from, to, x, y) => {
    if (typeof from !== 'string' || typeof to !== 'string' || !from || !to || !mapQueries.inBounds(x, y)) return [];
    return (routeStepIndex[`${from}:${to}`]?.[`${x},${y}`] || []).map(cloneTraversalEntry);
  };
  const routeStepsAtPixel = (from, to, px, py) => {
    const hit = mapQueries.tileAtPixel(px, py);
    return hit ? routeStepsAt(from, to, hit.x, hit.y) : [];
  };
  const pathStepAtPixel = (pathId, px, py) => {
    const hit = mapQueries.tileAtPixel(px, py);
    if (!hit || typeof pathId !== 'string' || !pathId) return null;
    const candidates = pathStepIndex[`${hit.x},${hit.y}`] || [];
    return cloneTraversalEntry(candidates.find((entry) => entry.pathId === pathId) || null);
  };
  const pathSegmentRecordsById = Object.create(null);
  const pathSegmentIndex = Object.create(null);
  const pathSegmentTilesByRow = Array.from({ length: rows }, () => []);
  const allPathSegmentRecords = [];
  let nextPathSegmentOrder = 0;
  for (const path of paths) {
    const records = (pathSegmentsById[path.id] || []).map((segment, index) => ({
      pathId: path.id,
      index,
      order: nextPathSegmentOrder + index,
      segment,
      from: pathStepsById[path.id]?.[segment.startIndex] || null,
      to: pathStepsById[path.id]?.[segment.endIndex] || null,
      previous: null,
      next: null,
    }));
    records.forEach((record, index) => {
      record.previous = records[index - 1] || null;
      record.next = records[index + 1] || null;
    });
    pathSegmentRecordsById[path.id] = records;
    allPathSegmentRecords.push(...records);
    nextPathSegmentOrder += records.length;
    for (const record of records) {
      const start = record.segment.startIndex;
      const end = record.segment.endIndex;
      for (let stepIndex = start; stepIndex <= end; stepIndex += 1) {
        const step = pathStepsById[path.id]?.[stepIndex];
        if (!step) continue;
        const key = `${step.x},${step.y}`;
        if (!pathSegmentIndex[key]) pathSegmentIndex[key] = [];
        pathSegmentIndex[key].push(record);
        pathSegmentTilesByRow[step.y].push({ x: step.x, order: pathSegmentTilesByRow[step.y].length, record });
      }
    }
  }
  for (const row of pathSegmentTilesByRow) row.sort((a, b) => a.x - b.x || a.order - b.order);
  const occupiedPathSegmentRows = pathSegmentTilesByRow
    .map((entries, y) => entries.length ? { y, entries } : null)
    .filter(Boolean);

  // Resolve a pixel into a segment of one named path. A corner tile may belong
  // to two adjacent segments, so the indexed pixel query intentionally returns
  // an array rather than guessing which side of the turn the pointer meant.
  const pathSegmentsAt = (pathId, x, y) => {
    if (typeof pathId !== 'string' || !pathId || !mapQueries.inBounds(x, y)) return [];
    return (pathSegmentIndex[`${x},${y}`] || []).filter((record) => record.pathId === pathId);
  };
  const pathSegmentsAtPixel = (pathId, px, py) => {
    const hit = mapQueries.tileAtPixel(px, py);
    return hit ? pathSegmentsAt(pathId, hit.x, hit.y) : [];
  };

  // Keep composed-route segment records addressable as well as step records. A
  // scene can use this index to draw/interpolate one straight run or restore a
  // resident's current run without scanning every step on long cross-town paths.
  const routeSegmentByKey = Object.create(null);
  const routeSegmentIndex = Object.create(null);
  for (const [routeId, motion] of Object.entries(routeMotionByKey)) {
    const entries = [];
    const byTile = Object.create(null);
    for (let index = 0; index < motion.segments.length; index += 1) {
      const segment = motion.segments[index];
      const entry = {
        routeId,
        index,
        segment,
        from: motion.steps[segment.startIndex],
        to: motion.steps[segment.endIndex],
        previous: entries[index - 1] || null,
        next: null,
      };
      entries.push(entry);
      for (let stepIndex = segment.startIndex; stepIndex <= segment.endIndex; stepIndex += 1) {
        const step = motion.steps[stepIndex];
        const key = `${step.x},${step.y}`;
        if (!byTile[key]) byTile[key] = [];
        byTile[key].push(entry);
      }
    }
    for (const entry of entries) {
      entry.previous = entries[entry.index - 1] || null;
      entry.next = entries[entry.index + 1] || null;
    }
    routeSegmentByKey[routeId] = entries;
    routeSegmentIndex[routeId] = byTile;
  }
  const cloneRouteSegmentSummary = (entry) => entry ? {
    ...entry,
    // Summary snapshots deliberately omit contextual links. If those links were
    // copied from the canonical record, a nested previous/next result would
    // leak the private segment index through a second hop.
    previous: null,
    next: null,
    segment: entry.segment ? {
      ...entry.segment,
      from: entry.segment.from ? { ...entry.segment.from } : entry.segment.from,
      to: entry.segment.to ? { ...entry.segment.to } : entry.segment.to,
    } : entry.segment,
    from: entry.from ? { ...entry.from } : entry.from,
    to: entry.to ? { ...entry.to } : entry.to,
  } : null;
  const cloneRouteSegmentEntry = (entry) => entry ? {
    ...cloneRouteSegmentSummary(entry),
    // Neighbor links are contextual references into the canonical segment
    // directory. Return detached snapshots without recursively following links.
    previous: cloneRouteSegmentSummary(entry.previous),
    next: cloneRouteSegmentSummary(entry.next),
  } : null;
  const routeSegmentAt = (from, to, index) => {
    if (typeof from !== 'string' || typeof to !== 'string' || !from || !to || !Number.isInteger(index)) return null;
    const segments = routeSegmentByKey[`${from}:${to}`];
    return segments && index >= 0 && index < segments.length ? cloneRouteSegmentEntry(segments[index]) : null;
  };
  const routeSegmentsAt = (from, to, x, y) => {
    if (typeof from !== 'string' || typeof to !== 'string' || !from || !to || !mapQueries.inBounds(x, y)) return [];
    return (routeSegmentIndex[`${from}:${to}`]?.[`${x},${y}`] || []).map(cloneRouteSegmentEntry);
  };
  const routeSegmentsAtPixel = (from, to, px, py) => {
    const hit = mapQueries.tileAtPixel(px, py);
    return hit ? routeSegmentsAt(from, to, hit.x, hit.y) : [];
  };
  // Collect the canonical straight runs of one composed location route that
  // overlap a clipped viewport. The route-specific tile index avoids scanning
  // unrelated resident routes, while the canonical segment list preserves
  // traversal order and keeps a run unique even when several of its tiles are
  // visible.
  const routeSegmentsInBounds = (from, to, bounds) => {
    if (typeof from !== 'string' || typeof to !== 'string' || !from || !to
      || !bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite)
      || bounds.w <= 0 || bounds.h <= 0) return [];
    const left = Math.max(0, Math.floor(bounds.x));
    const top = Math.max(0, Math.floor(bounds.y));
    const right = Math.min(cols, Math.ceil(bounds.x + bounds.w));
    const bottom = Math.min(rows, Math.ceil(bounds.y + bounds.h));
    if (left >= right || top >= bottom) return [];
    const routeId = `${from}:${to}`;
    const index = routeSegmentIndex[routeId];
    const segments = routeSegmentByKey[routeId];
    if (!index || !segments) return [];
    const visible = new Set();
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        for (const segment of index[`${x},${y}`] || []) visible.add(segment);
      }
    }
    // A wide viewport may intersect only a small fraction of a long route.
    // Sort the hit subset by its precomputed canonical index instead of
    // rescanning every segment in the route after the tile lookup.
    return [...visible].sort((a, b) => a.index - b.index).map(cloneRouteSegmentEntry);
  };
  const routeSegmentsInPixelBounds = (from, to, px, py, width, height, scale = 1) => {
    if (![px, py, width, height, scale].every(Number.isFinite)
      || width <= 0 || height <= 0 || scale <= 0) return [];
    const tileSize = mapMeta.tileSize * scale;
    return routeSegmentsInBounds(from, to, {
      x: px / tileSize,
      y: py / tileSize,
      w: width / tileSize,
      h: height / tileSize,
    });
  };
  // Resolve one canvas point to both canonical route indexes in one pass. This
  // keeps hover/debug callers from duplicating pixel-to-tile conversion while
  // preserving the existing [] miss semantics of the focused query helpers.
  const routeHitAtPixel = (from, to, px, py) => {
    const hit = mapQueries.tileAtPixel(px, py);
    if (!hit) return null;
    return {
      ...hit,
      steps: routeStepsAt(from, to, hit.x, hit.y),
      segments: routeSegmentsAt(from, to, hit.x, hit.y),
    };
  };
  const cloneMotionValue = (value) => {
    if (Array.isArray(value)) return value.map(cloneMotionValue);
    if (value && typeof value === 'object') {
      const copy = {};
      for (const [key, nested] of Object.entries(value)) copy[key] = cloneMotionValue(nested);
      return copy;
    }
    return value;
  };
  const routeMotion = (from, to) => routeMotionByKey[`${from}:${to}`] || null;
  // Sample either a single path or a composed location route with the same
  // contract. Besides position and heading, expose the local turn so a scene
  // can blend facing/leg animation at corners without guessing from a rounded
  // tile coordinate. Distance stays linear: callers can add arrival easing
  // without making movement speed frame-rate dependent.
  const directionBetween = (from, to) => {
    if (!from || !to || (from.x === to.x && from.y === to.y)) return null;
    return to.x < from.x ? 'left' : to.x > from.x ? 'right' : to.y < from.y ? 'up' : 'down';
  };
  const directionVector = (direction) => ({
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
  }[direction] || { x: 0, y: 1 });
  const smoothHeading = (direction, turnFrom, turnTo, turnBlend) => {
    const start = directionVector(turnFrom || direction);
    const end = directionVector(turnTo || direction || turnFrom);
    const blend = turnFrom && turnTo ? Math.max(0, Math.min(1, turnBlend)) : 0;
    // Ease the facing change in and out while the tile position stays linear;
    // this avoids a robotic snap without making residents move faster at bends.
    const easedBlend = blend * blend * (3 - 2 * blend);
    const x = start.x + (end.x - start.x) * easedBlend;
    const y = start.y + (end.y - start.y) * easedBlend;
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length, angle: Math.atan2(y, x) };
  };
  const sampleMotion = (motion, id, distance) => {
    if (!motion || !motion.steps.length || !Number.isFinite(distance)) return null;
    const clamped = Math.max(0, Math.min(motion.distance, distance));
    const stepIndex = Math.min(Math.floor(clamped), motion.steps.length - 1);
    const nextIndex = Math.min(stepIndex + 1, motion.steps.length - 1);
    const current = motion.steps[stepIndex];
    const next = motion.steps[nextIndex];
    const fraction = nextIndex === stepIndex ? 0 : clamped - stepIndex;
    const x = current.x + (next.x - current.x) * fraction;
    const y = current.y + (next.y - current.y) * fraction;
    const direction = directionBetween(current, next) || directionBetween(motion.steps[stepIndex - 1], current);
    const incoming = directionBetween(motion.steps[stepIndex - 1], current);
    const outgoing = directionBetween(current, motion.steps[stepIndex + 1]);
    const turning = Boolean(incoming && outgoing && incoming !== outgoing);
    // Expose a short, distance-based corner window so renderers can blend
    // facing/pose before a discrete grid turn. This is derived from route
    // distance (not frame count), so the transition is refresh-rate invariant.
    const turnWindow = Math.min(0.5, renderHints.motion.turnEaseMs / renderHints.motion.tileTravelMs);
    let turnFrom = null;
    let turnTo = null;
    let turnBlend = 0;
    if (stepIndex + 2 < motion.steps.length) {
      const approach = directionBetween(current, next);
      const afterTurn = directionBetween(next, motion.steps[stepIndex + 2]);
      if (approach && afterTurn && approach !== afterTurn && turnWindow > 0) {
        const approachProgress = fraction;
        if (approachProgress >= 1 - turnWindow) {
          turnFrom = approach;
          turnTo = afterTurn;
          turnBlend = (approachProgress - (1 - turnWindow)) / turnWindow;
        }
      }
    }
    if (!turnTo && turning) {
      turnFrom = incoming;
      turnTo = outgoing;
      turnBlend = 1;
    }
    const motionHints = renderHints.motion;
    const moving = clamped < motion.distance;
    const arrivalWindow = Math.min(0.5, motionHints.arrivalEaseMs / Math.max(1, motionHints.tileTravelMs));
    const arrivalProgress = motion.distance > 0 && arrivalWindow > 0
      ? Math.max(0, Math.min(1, (clamped - (motion.distance - arrivalWindow)) / arrivalWindow))
      : (motion.distance === 0 ? 1 : 0);
    // Keep movement position and speed linear; arrivalBlend is a separate,
    // distance-derived cross-fade hint for a renderer to settle from walk to idle
    // without making the resident jump or changing route duration.
    const arrivalBlend = arrivalProgress * arrivalProgress * (3 - 2 * arrivalProgress);
    const walkCycle = moving ? ((clamped * motionHints.tileTravelMs) / motionHints.walkCycleMs) % 1 : 0;
    const walkFrame = moving ? Math.floor(walkCycle * motionHints.walkFrames) % motionHints.walkFrames : 0;
    const heading = smoothHeading(direction, turnFrom, turnTo, turnBlend);
    return {
      id,
      distance: clamped,
      distanceRemaining: motion.distance - clamped,
      totalDistance: motion.distance,
      progress: motion.distance > 0 ? clamped / motion.distance : 1,
      stepIndex,
      nextIndex,
      fraction,
      x,
      y,
      pixelX: (x + 0.5) * 16,
      pixelY: (y + 0.5) * 16,
      direction,
      incoming,
      outgoing: outgoing || direction,
      turning,
      turnFrom,
      turnTo,
      turnBlend,
      heading,
      moving,
      arriving: moving && arrivalProgress > 0,
      arrivalProgress,
      arrivalBlend,
      walkCycle,
      walkFrame,
      atStart: clamped <= 0,
      atEnd: clamped >= motion.distance,
      // Samples are public through mapQueries and top-level helpers. Do not
      // leak the canonical route step objects that back the motion index.
      current: { ...current },
      next: { ...next },
    };
  };
  const sampleRoute = (from, to, distance) => {
    const motion = routeMotion(from, to);
    const sample = sampleMotion(motion, `${from}:${to}`, distance);
    return sample ? { ...sample, from: motion.from, to: motion.to, pathId: sample.current.pathId, pathIds: motion.pathIds.slice() } : null;
  };
  // Convert a real elapsed-time clock into the same distance-driven sample used
  // by pathSample/routeSample. Keeping this conversion here gives every scene a
  // canonical, frame-rate-independent speed and keeps gait phase in sync with
  // the sampled distance rather than with requestAnimationFrame frequency.
  const sampleMotionAtTime = (motion, id, elapsedMs, startDistance = 0) => {
    if (!motion || !Number.isFinite(elapsedMs) || !Number.isFinite(startDistance)) return null;
    const tileTravelMs = Math.max(1, renderHints.motion.tileTravelMs || 1);
    const initialDistance = Math.max(0, Math.min(motion.distance, startDistance));
    const elapsed = Math.max(0, elapsedMs);
    const distance = Math.min(motion.distance, initialDistance + elapsed / tileTravelMs);
    const sample = sampleMotion(motion, id, distance);
    if (!sample) return null;
    return {
      ...sample,
      elapsedMs: elapsed,
      startDistance: initialDistance,
      tileTravelMs,
      speedTilesPerSecond: 1000 / tileTravelMs,
      durationMs: Math.max(0, (motion.distance - initialDistance) * tileTravelMs),
      remainingMs: Math.max(0, (motion.distance - distance) * tileTravelMs),
    };
  };
  const samplePathAtTime = (id, elapsedMs, startDistance = 0) => {
    const motion = pathMotionById[id];
    const sample = sampleMotionAtTime(motion, id, elapsedMs, startDistance);
    return sample ? { ...sample, pathId: id } : null;
  };
  const sampleRouteAtTime = (from, to, elapsedMs, startDistance = 0) => {
    const motion = routeMotion(from, to);
    const sample = sampleMotionAtTime(motion, `${from}:${to}`, elapsedMs, startDistance);
    return sample ? { ...sample, from: motion.from, to: motion.to, pathId: sample.current.pathId, pathIds: motion.pathIds.slice() } : null;
  };
  const crossings = [
    { id: 'north-wood-bridge', name: '北木桥', bounds: { x: 39, y: 11, w: 9, h: 3 }, west: { x: 38, y: 12 }, east: { x: 48, y: 12 }, path: 'river-crossing-north' },
    { id: 'village-wood-bridge', name: '村中木桥', bounds: { x: 39, y: 20, w: 9, h: 3 }, west: { x: 38, y: 21 }, east: { x: 48, y: 21 }, path: 'river-crossing-middle' },
    { id: 'south-wood-bridge', name: '南木桥', bounds: { x: 39, y: 34, w: 9, h: 3 }, west: { x: 38, y: 35 }, east: { x: 48, y: 35 }, path: 'river-crossing-south' },
  ];
  // Map-side movement metadata keeps the renderer and future interaction layer
  // on the same collision vocabulary without changing the server API.
  const terrainRules = {
    walkable: ['g', 'G', 'f', 'r', 'b', 'p', 'l'],
    blocked: ['w', 'h', 'F', 'T', 'm'],
    bridge: ['b'],
    decorativeWalkable: ['f', 'l', 'p'],
    interactionOnly: ['t', 'c'],
    movement: { grid: true, diagonal: false, waterTraversal: 'bridge-only' },
    legend: {
      g: '草地', G: '深草甸', f: '花草', t: '耕地', c: '作物', r: '土路',
      w: '河流', b: '木桥', F: '栅栏', T: '树木', m: '矿石', l: '路灯', p: '石铺地', h: '建筑',
    },
  };
  // The map contract is deliberately data-only. Consumers can use this to
  // size a canvas or validate a saved tile coordinate without duplicating the
  // coordinate convention in PixelScene or a future interaction layer.
  const mapMeta = {
    version: 7,
    name: '柳影小镇',
    coordinateSystem: 'top-left tile grid; x east, y south',
    tileSize: 16,
    dimensions: { cols, rows, width: cols * 16, height: rows * 16 },
    movement: 'four-direction grid; residents stand on road/access tiles',
    collision: 'terrainRules is authoritative; buildings and water are solid except bridges',
    assetPolicy: 'CC0 Kenney atlas when available; code-drawn fallback is permitted',
  };
  const locationOrder = buildings.map((building) => building.id);
  // Snapshot the 12 IDs read from server.js. Keeping this explicit list beside
  // the derived order makes a map-only smoke check catch a coordinated rename
  // that would otherwise leave buildings and anchors internally consistent.
  const serverLocationIds = ['square', 'cafe', 'library', 'park', 'market', 'bakery', 'clinic', 'school', 'workshop', 'river', 'homes', 'townhall'];
  const tileLegend = terrainRules.legend;
  const tileMetadata = {
    g: { surface: 'grass', walkable: true, solid: false, atlas: 'grass' },
    G: { surface: 'meadow', walkable: true, solid: false, atlas: 'meadow' },
    f: { surface: 'flowers', walkable: true, solid: false, decorative: true, atlas: 'grass' },
    t: { surface: 'tilled', walkable: false, solid: false, interactionOnly: true, atlas: 'soil' },
    c: { surface: 'crop', walkable: false, solid: true, interactionOnly: true, atlas: 'crop' },
    r: { surface: 'dirt-road', walkable: true, solid: false, atlas: 'path' },
    w: { surface: 'water', walkable: false, solid: true, water: true, atlas: 'water' },
    b: { surface: 'wood-bridge', walkable: true, solid: false, bridge: true, atlas: 'bridge' },
    F: { surface: 'fence', walkable: false, solid: true, atlas: 'fence' },
    T: { surface: 'tree', walkable: false, solid: true, decorative: true, atlas: 'tree' },
    m: { surface: 'mineral', walkable: false, solid: true, decorative: true, atlas: 'rock' },
    l: { surface: 'lamp', walkable: true, solid: false, decorative: true, atlas: 'lamp' },
    p: { surface: 'stone', walkable: true, solid: false, atlas: 'stone' },
    h: { surface: 'building', walkable: false, solid: true, atlas: 'building' },
  };
  // Four-neighbor connection masks allow atlas renderers to choose edge/corner
  // variants without changing terrain or route semantics. Bit order: N=1,E=2,S=4,W=8.
  const autotileGroups = { r: 'lane', p: 'lane', b: 'lane', w: 'water', F: 'fence' };
  const autotileMasks = tiles.map((row, y) => row.map((tile, x) => {
    const group = autotileGroups[tile];
    if (!group) return 0;
    const connected = (nx, ny) => ny >= 0 && ny < rows && nx >= 0 && nx < cols
      && autotileGroups[tiles[ny][nx]] === group;
    return (connected(x, y - 1) ? 1 : 0)
      | (connected(x + 1, y) ? 2 : 0)
      | (connected(x, y + 1) ? 4 : 0)
      | (connected(x - 1, y) ? 8 : 0);
  }));
  // Stable per-cell variants prevent a tiled atlas from looking like a flat
  // checkerboard. The value is deterministic, so saved interaction coordinates
  // and screenshots remain reproducible without storing another map layer.
  const tileVariantCounts = { g: 4, G: 4, f: 3, t: 2, c: 2, r: 3, w: 4, b: 2, F: 2, T: 3, m: 2, l: 1, p: 2, h: 2 };
  const tileVariants = tiles.map((row, y) => row.map((tile, x) => {
    const variantCount = tileVariantCounts[tile] || 1;
    return (x * 13 + y * 19 + x * y * 3) % variantCount;
  }));
  // Rendering hints are intentionally data-only: PixelScene may use the CC0
  // atlas first and fall back to these colors/easing periods for missing art.
  const renderHints = {
    pixelated: true,
    atlas: { tileSize: 16, step: 17, source: 'assets/kenney/tiles.png', characters: 'assets/kenney/characters.png' },
    layers: ['terrain', 'water-animation', 'paths', 'props', 'buildings', 'residents', 'bubbles', 'lighting'],
    palette: {
      grass: ['#6f9d55', '#79a85c', '#668f4e', '#84ad63'],
      meadow: ['#83ad5d', '#91b968', '#789f52', '#9bc372'],
      road: ['#b8875d', '#c29466', '#a97952'],
      soil: ['#936242', '#a66e49'],
      water: ['#4e91a1', '#5ba6b0', '#38798f', '#73b9bb'],
      bridge: ['#9a643f', '#b87847'],
      stone: ['#a8a48d', '#c0b99a'],
      nightOverlay: 'rgba(21, 31, 62, 0.34)',
    },
    animation: {
      waterPeriodMs: 1800,
      waterShimmerPeriodMs: 950,
      foliagePeriodMs: 1350,
      lampGlowPeriodMs: 2200,
      weatherParticlePeriodMs: 1400,
      dayNightTransitionMs: 1200,
    },
    // PixelScene can use these constants for frame-rate independent movement:
    // one tile always takes the same time, while arrival and turning ease out.
    motion: {
      tileTravelMs: 180,
      walkCycleMs: 360,
      walkFrames: 4,
      arrivalEaseMs: 120,
      turnEaseMs: 100,
      cameraEaseMs: 180,
      fixedFrameMs: 1000 / 60,
      speedInvariant: true,
    },
    dayNight: {
      clockMinutes: 1440,
      phases: [
        { id: 'night', from: 0, to: 5 * 60, overlay: 'rgba(24, 34, 68, 0.42)' },
        { id: 'dawn', from: 5 * 60, to: 8 * 60, overlay: 'rgba(241, 174, 126, 0.12)' },
        { id: 'day', from: 8 * 60, to: 17 * 60, overlay: 'rgba(255, 246, 198, 0)' },
        { id: 'dusk', from: 17 * 60, to: 20 * 60, overlay: 'rgba(194, 118, 104, 0.16)' },
        { id: 'nightfall', from: 20 * 60, to: 24 * 60, overlay: 'rgba(24, 34, 68, 0.42)' },
      ],
      interpolate: true,
      transitionFraction: 0.08,
    },
    seasons: {
      cycleDays: 28,
      themes: {
        spring: { ground: '#78a960', meadow: '#94bd70', foliage: '#75a95c', flower: '#e9a6bd', water: '#55a5b0', weatherOverlay: 'rgba(255, 226, 218, 0.05)' },
        summer: { ground: '#6f9d55', meadow: '#83ad5d', foliage: '#4f873e', flower: '#f3d36b', water: '#4b98aa', weatherOverlay: 'rgba(255, 239, 176, 0.04)' },
        autumn: { ground: '#8a9a59', meadow: '#adab63', foliage: '#b56b3f', flower: '#d98958', water: '#4c8799', weatherOverlay: 'rgba(239, 167, 92, 0.06)' },
        winter: { ground: '#a6b8a4', meadow: '#bdc9b6', foliage: '#718c84', flower: '#d6e4dc', water: '#6297a4', weatherOverlay: 'rgba(220, 236, 240, 0.16)' },
      },
    },
    weather: {
      clear: { id: 'clear', particles: 0, overlay: 'rgba(255, 255, 255, 0)' },
      rain: { id: 'rain', particles: 90, overlay: 'rgba(62, 104, 132, 0.12)', sound: 'soft-rain' },
      snow: { id: 'snow', particles: 70, overlay: 'rgba(221, 235, 240, 0.15)', sound: 'quiet-snow' },
      fog: { id: 'fog', particles: 18, overlay: 'rgba(211, 220, 206, 0.18)', sound: 'low-wind' },
    },
    camera: { minZoom: 0.75, maxZoom: 3, zoomStep: 0.125, followLerp: 0.14, dragDamping: 0.82 },
    labels: {
      building: { anchor: 'above-roof', gapPx: 5, fontPx: 12, paddingX: 5, paddingY: 3, background: 'rgba(35, 48, 38, 0.88)', foreground: '#fff8dc' },
      resident: { content: 'name-only', fontPx: 11, background: 'rgba(38, 58, 45, 0.9)', overlapGapPx: 3 },
      residentGoal: { visibility: 'selected-only' },
      collision: { strategy: 'vertical-stack', gapPx: 3, searchStepPx: 16, maxSearchSteps: 8 },
    },
    building: { drawOrder: 'footprint-then-roof-then-sign', roofOverhangPx: 2, signBaseline: 'upper-edge' },
    // The map owns a stable painter's order so a renderer can add soft ground
    // shadows and canopy overlap without guessing from tile characters. These
    // are visual layers only; collision remains terrainRules' responsibility.
    visualDepth: {
      layers: ['ground', 'water-shimmer', 'roads', 'low-props', 'buildings', 'residents', 'canopy', 'labels'],
      shadow: { layer: 'low-props', opacity: 0.24, blurPx: 0, offsetPx: { x: 1, y: 2 }, footprint: 'ellipse' },
      canopy: { layer: 'canopy', sources: ['tree'], opacity: 0.92, overlap: 'resident-head' },
      sort: 'world-y-then-layer',
    },
  };
  // Keep prop semantics beside the tile grid so renderers can draw a layered
  // decoration pass without reverse-engineering the character legend. IDs are
  // coordinate-stable, making them safe keys for hover state and future saves.
  const decorationTypes = { T: 'tree', F: 'fence', f: 'flower', l: 'lamp', m: 'mineral' };
  const decorations = [];
  const decorationIndex = Object.create(null);
  const decorationsByType = Object.create(null);
  const decorationTileIndex = Object.create(null);
  const decorationsByRow = Array.from({ length: rows }, () => []);
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
    const type = decorationTypes[tiles[y][x]];
    if (type) {
      const depthLayer = type === 'tree' ? 'canopy' : 'low-props';
      const shadow = type === 'tree'
        ? { x: 0.5, y: 0.76, rx: 0.42, ry: 0.14, alpha: 0.24 }
        : type === 'mineral'
          ? { x: 0.5, y: 0.82, rx: 0.3, ry: 0.1, alpha: 0.2 }
          : null;
      const decoration = {
        id: `${type}-${x}-${y}`,
        type,
        x,
        y,
        tile: tiles[y][x],
        solid: tileMetadata[tiles[y][x]].solid,
        depth: { layer: depthLayer, sortY: y + (type === 'tree' ? 0.78 : 0.98), shadow },
      };
      const key = `${x},${y}`;
      decorations.push(decoration);
      decorationsByRow[y].push(decoration);
      decorationIndex[key] = decoration;
      decorationTileIndex[key] = [decoration];
      if (!decorationsByType[type]) decorationsByType[type] = [];
      decorationsByType[type].push(decoration);
    }
  }

  const spawnZones = [
    { id: 'village-green', name: '村中央', bounds: { x: 8, y: 9, w: 27, h: 30 }, allowed: ['g', 'G', 'f', 'r', 'p'] },
    { id: 'north-meadow', name: '北风草甸', bounds: { x: 0, y: 0, w: 16, h: 11 }, allowed: ['g', 'G', 'f'] },
    { id: 'garden-edge', name: '菜园操作带', bounds: { x: 5, y: 20, w: 2, h: 7 }, allowed: ['r'] },
    { id: 'west-riverbank', name: '西岸河堤', bounds: { x: 36, y: 0, w: 5, h: 48 }, allowed: ['g', 'G', 'f', 'r', 'p'] },
    { id: 'east-orchard', name: '河东果园', bounds: { x: 49, y: 8, w: 14, h: 34 }, allowed: ['g', 'G', 'f', 'r', 'p'] },
    { id: 'western-foothills', name: '西麓林塘', bounds: { x: 0, y: 41, w: 29, h: 30 }, allowed: ['g', 'G', 'f', 'r', 'p', 'b'] },
    { id: 'eastern-wilds', name: '东境林野', bounds: { x: 63, y: 10, w: 33, h: 45 }, allowed: ['g', 'G', 'f', 'r', 'p', 'b'] },
    { id: 'southern-grove', name: '南境林间湖', bounds: { x: 49, y: 53, w: 47, h: 19 }, allowed: ['g', 'G', 'f', 'r', 'p', 'b'] },
  ];

  // District metadata gives a renderer and a future sandbox layer a stable way
  // to frame the map without inferring regions from individual tile characters.
  // Bounds are inclusive in spirit for display, but remain x/y/w/h tile rectangles.
  const districts = [
    { id: 'north-meadow', name: '北风草甸', bounds: { x: 0, y: 0, w: 35, h: 10 }, tone: 'meadow', landmarks: ['cafe', 'library', 'quarry-stone', 'north-meadow-picnic'] },
    { id: 'village-green', name: '中央村绿地', bounds: { x: 7, y: 8, w: 29, h: 32 }, tone: 'village', landmarks: ['square', 'market', 'bakery', 'workshop', 'park'] },
    { id: 'commercial-street', name: '石榴商业街', bounds: { x: 9, y: 1, w: 27, h: 31 }, tone: 'commercial', landmarks: ['cafe', 'library', 'market', 'bakery'] },
    { id: 'town-square', name: '镇心广场', bounds: { x: 8, y: 9, w: 10, h: 9 }, tone: 'civic', landmarks: ['square', 'town-noticeboard'] },
    { id: 'community-garden', name: '社区农田', bounds: { x: 1, y: 19, w: 5, h: 8 }, tone: 'cultivated', landmarks: ['community-garden'] },
    { id: 'civic-and-learning-quarter', name: '学堂与公共服务区', bounds: { x: 0, y: 29, w: 37, h: 19 }, tone: 'civic', landmarks: ['clinic', 'school', 'townhall', 'workshop'] },
    { id: 'river-valley', name: '蜿蜒河谷', bounds: { x: 37, y: 0, w: 12, h: 48 }, tone: 'riverbank', landmarks: ['river', 'north-wood-bridge', 'village-wood-bridge', 'south-wood-bridge'] },
    { id: 'east-orchard', name: '河东果园', bounds: { x: 48, y: 8, w: 15, h: 34 }, tone: 'orchard', landmarks: ['homes', 'orchard-tree-a', 'orchard-tree-b', 'orchard-tree-c'] },
    { id: 'residential-quarter', name: '河东住宅区', bounds: { x: 48, y: 29, w: 13, h: 14 }, tone: 'residential', landmarks: ['homes', 'home-porch'] },
    { id: 'east-kitchen-garden', name: '河东共享菜园', bounds: { x: 62, y: 38, w: 7, h: 9 }, tone: 'cultivated', landmarks: ['east-garden-bed-north', 'east-garden-bed-middle', 'east-garden-bed-south'] },
    { id: 'eastern-wilds', name: '东境林野', bounds: { x: 63, y: 10, w: 33, h: 45 }, tone: 'wilderness', landmarks: ['wild-pond-fishing', 'wild-quarry-east', 'wild-quarry-south', 'wild-meadow-herbs', 'north-ridge-overlook', 'east-apiary'] },
    { id: 'west-foothills', name: '西麓林塘', bounds: { x: 0, y: 41, w: 29, h: 30 }, tone: 'wilderness', landmarks: ['west-pond-fishing', 'west-quarry', 'west-grove-wood', 'west-meadow-herbs', 'west-forest-campsite'] },
    { id: 'southern-grove', name: '南境林间湖', bounds: { x: 49, y: 53, w: 47, h: 19 }, tone: 'wilderness', landmarks: ['reed-lake-fishing', 'south-grove-wood', 'south-grove-herbs', 'south-spring', 'south-lake-boardwalk'] },
    { id: 'hidden-spring', name: '苔石泉', bounds: { x: 78, y: 64, w: 8, h: 7 }, tone: 'waterside', landmarks: ['south-spring'] },
  ];
  // Spatial and landmark indexes keep district overlays cheap for a renderer;
  // districts may overlap, so tile values are arrays in declaration order.
  const districtById = Object.create(null);
  const districtsByTile = Object.create(null);
  const districtsByLandmark = Object.create(null);
  for (const district of districts) {
    districtById[district.id] = district;
    for (const landmark of district.landmarks) {
      if (!districtsByLandmark[landmark]) districtsByLandmark[landmark] = [];
      districtsByLandmark[landmark].push(district);
    }
    const { x, y, w, h } = district.bounds;
    for (let yy = y; yy < y + h; yy += 1) for (let xx = x; xx < x + w; xx += 1) {
      const key = `${xx},${yy}`;
      if (!districtsByTile[key]) districtsByTile[key] = [];
      districtsByTile[key].push(district);
    }
  }
  // Farm rows are deliberately explicit rather than inferred from the c/t
  // characters. A gameplay layer can rotate crops or save growth state while
  // the static map keeps the same three access gates and collision boundary.
  const farmPlots = [
    { id: 'garden-bed-north', bounds: { x: 2, y: 20, w: 3, h: 2 }, rows: [{ y: 21, x: 2, w: 3 }], gate: { x: 5, y: 21 }, accessPath: 'garden-north-bed-link', seasons: ['spring', 'summer', 'autumn'] },
    { id: 'garden-bed-middle', bounds: { x: 2, y: 22, w: 3, h: 2 }, rows: [{ y: 23, x: 2, w: 3 }], gate: { x: 5, y: 23 }, accessPath: 'garden-link', seasons: ['spring', 'summer', 'autumn'] },
    { id: 'garden-bed-south', bounds: { x: 2, y: 24, w: 3, h: 2 }, rows: [{ y: 25, x: 2, w: 3 }], gate: { x: 5, y: 25 }, accessPath: 'garden-south-bed-link', seasons: ['spring', 'summer', 'autumn'] },
    { id: 'east-garden-bed-north', bounds: { x: 63, y: 39, w: 2, h: 2 }, rows: [{ y: 40, x: 63, w: 2 }], gate: { x: 65, y: 40 }, accessPath: 'east-garden-loop', seasons: ['spring', 'summer', 'autumn'] },
    { id: 'east-garden-bed-middle', bounds: { x: 63, y: 41, w: 2, h: 2 }, rows: [{ y: 42, x: 63, w: 2 }], gate: { x: 65, y: 42 }, accessPath: 'east-garden-loop', seasons: ['spring', 'summer', 'autumn'] },
    { id: 'east-garden-bed-south', bounds: { x: 63, y: 43, w: 2, h: 2 }, rows: [{ y: 44, x: 63, w: 2 }], gate: { x: 65, y: 44 }, accessPath: 'east-garden-loop', seasons: ['spring', 'summer', 'autumn'] },
  ];
  const waterway = {
    id: 'willow-river',
    name: '柳影河',
    flow: 'north-to-south',
    centerline: Array.from({ length: rows }, (_, y) => ({ x: 43 + Math.round(Math.sin(y / 5) * 2), y })),
    width: 5,
    banks: { west: { x: 38, label: '西岸' }, east: { x: 48, label: '东岸' } },
    shorelines: [],
    crossings: crossings.map((crossing) => crossing.id),
    fishingSpots: ['river-fishing-west', 'river-fishing-east'],
  };
  // The river meanders, so fixed representative bank labels are not enough for
  // shoreline effects, fishing hints, or minimap overlays. Derive the two
  // walkable-bank columns from the same centerline used by the water tiles.
  waterway.shorelines = waterway.centerline.map(({ x, y }) => ({
    y,
    west: { x: x - 3, y },
    east: { x: x + 3, y },
  }));
  waterway.tileIndex = Object.create(null);
  waterway.shorelineIndex = Object.create(null);
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
    if (tiles[y][x] === 'w') waterway.tileIndex[`${x},${y}`] = { x, y };
  }
  for (const shoreline of waterway.shorelines) {
    waterway.shorelineIndex[`${shoreline.west.x},${shoreline.west.y}`] = { ...shoreline.west, side: 'west' };
    waterway.shorelineIndex[`${shoreline.east.x},${shoreline.east.y}`] = { ...shoreline.east, side: 'east' };
  }

  // Tile hover/click queries are also used by viewport rendering, so avoid
  // rescanning every bridge and farm rectangle for each visible cell. Buckets
  // preserve declaration order and are copied at the query boundary below.
  const crossingsByTile = Object.create(null);
  for (const crossing of crossings) {
    for (let y = crossing.bounds.y; y < crossing.bounds.y + crossing.bounds.h; y += 1) {
      for (let x = crossing.bounds.x; x < crossing.bounds.x + crossing.bounds.w; x += 1) {
        const key = `${x},${y}`;
        if (!crossingsByTile[key]) crossingsByTile[key] = [];
        crossingsByTile[key].push(crossing);
      }
    }
  }
  const farmPlotsByTile = Object.create(null);
  for (const plot of farmPlots) {
    for (let y = plot.bounds.y; y < plot.bounds.y + plot.bounds.h; y += 1) {
      for (let x = plot.bounds.x; x < plot.bounds.x + plot.bounds.w; x += 1) {
        const key = `${x},${y}`;
        if (!farmPlotsByTile[key]) farmPlotsByTile[key] = [];
        farmPlotsByTile[key].push(plot);
      }
    }
  }

  // A compact directory joins server location IDs to the map objects that a
  // scene or navigation layer needs most often. It is derived from the source
  // arrays so IDs cannot silently drift apart when a building is renamed.
  const locationDirectory = Object.create(null);
  const locationAnchorIndex = Object.create(null);
  for (const building of buildings) {
    const anchor = anchors[building.id];
    locationDirectory[building.id] = {
      id: building.id,
      name: building.name,
      anchor,
      building,
      entry: building.entry,
      paths: locationPathIndex[building.id] || [],
      interactables: [],
    };
    const key = `${anchor.x},${anchor.y}`;
    if (!locationAnchorIndex[key]) locationAnchorIndex[key] = [];
    locationAnchorIndex[key].push(locationDirectory[building.id]);
  }

  // Optional sandbox interaction affordances. These are static suggestions for
  // a future interaction layer; they do not mutate resident or server state.
  const interactables = [
    { id: 'town-noticeboard', type: 'noticeboard', name: '镇公告栏', x: 12, y: 15, access: { x: 12, y: 14 }, location: 'square', actions: ['read', 'post'] },
    { id: 'community-garden', type: 'farm', name: '社区菜园', x: 4, y: 24, access: { x: 5, y: 24 }, location: 'park', actions: ['till', 'plant', 'water', 'harvest'] },
    { id: 'garden-bed-north', type: 'crop-plot', name: '北侧菜畦', x: 4, y: 21, access: { x: 5, y: 21 }, location: 'park', actions: ['plant', 'water', 'harvest'] },
    { id: 'garden-bed-middle', type: 'crop-plot', name: '中间菜畦', x: 4, y: 23, access: { x: 5, y: 23 }, location: 'park', actions: ['plant', 'water', 'harvest'] },
    { id: 'garden-bed-south', type: 'crop-plot', name: '南侧菜畦', x: 4, y: 25, access: { x: 5, y: 25 }, location: 'park', actions: ['plant', 'water', 'harvest'] },
    { id: 'river-fishing-west', type: 'fishing', name: '西岸钓点', x: 40, y: 16, access: { x: 40, y: 15 }, location: 'river', actions: ['fish'] },
    { id: 'river-fishing-east', type: 'fishing', name: '东岸钓点', x: 48, y: 28, access: { x: 49, y: 28 }, location: 'river', actions: ['fish'] },
    { id: 'market-counter', type: 'stall', name: '集市摊位', x: 14, y: 30, access: { x: 14, y: 31 }, location: 'market', actions: ['trade', 'sell', 'buy'] },
    { id: 'orchard-tree-a', type: 'tree', name: '果园树木', x: 56, y: 10, access: { x: 57, y: 10 }, location: 'homes', actions: ['gather', 'chop'], path: 'east-orchard' },
    { id: 'orchard-tree-b', type: 'tree', name: '河东树木', x: 59, y: 15, access: { x: 58, y: 15 }, location: 'river', actions: ['gather', 'chop'] },
    { id: 'orchard-tree-c', type: 'tree', name: '河湾林木', x: 58, y: 27, access: { x: 57, y: 27 }, location: 'river', actions: ['gather', 'chop'] },
    { id: 'quarry-stone', type: 'mine', name: '旧采石点', x: 38, y: 4, access: { x: 37, y: 4 }, location: 'library', actions: ['mine', 'inspect'] },
    { id: 'workshop-bench', type: 'crafting', name: '木工台', x: 31, y: 30, access: { x: 31, y: 31 }, location: 'workshop', actions: ['craft', 'repair', 'build'] },
    { id: 'bakery-counter', type: 'shop', name: '面包柜台', x: 31, y: 21, access: { x: 31, y: 22 }, location: 'bakery', actions: ['buy', 'trade'] },
    { id: 'park-flowerbed', type: 'gathering', name: '公园花圃', x: 9, y: 16, access: { x: 8, y: 16 }, location: 'park', actions: ['gather', 'plant', 'water'] },
    { id: 'townhall-board', type: 'civic', name: '镇务窗口', x: 20, y: 41, access: { x: 20, y: 40 }, location: 'townhall', actions: ['report', 'request', 'inspect'] },
    { id: 'park-bench', type: 'rest', name: '林荫长椅', x: 8, y: 17, access: { x: 7, y: 17 }, location: 'park', actions: ['rest', 'talk', 'observe'] },
    { id: 'river-lookout', type: 'scenic', name: '河湾观景石', x: 41, y: 17, access: { x: 40, y: 17 }, location: 'river', actions: ['observe', 'rest', 'talk'] },
    { id: 'orchard-herbs', type: 'gathering', name: '河东香草丛', x: 54, y: 28, access: { x: 53, y: 28 }, location: 'river', actions: ['gather', 'plant', 'water'] },
    { id: 'market-crates', type: 'storage', name: '集市周转箱', x: 18, y: 31, access: { x: 18, y: 32 }, location: 'market', actions: ['inspect', 'store', 'trade'] },
    { id: 'cafe-patio', type: 'social', name: '咖啡馆外摆桌', x: 21, y: 8, access: { x: 21, y: 8 }, location: 'cafe', actions: ['drink', 'talk', 'rest'] },
    { id: 'library-bookdrop', type: 'library', name: '图书归还口', x: 31, y: 8, access: { x: 31, y: 8 }, location: 'library', actions: ['return', 'borrow', 'read'] },
    { id: 'clinic-entry', type: 'service', name: '诊所接待处', x: 6, y: 33, access: { x: 6, y: 33 }, location: 'clinic', actions: ['check-in', 'talk', 'rest'] },
    { id: 'school-yard', type: 'social', name: '学校院门', x: 14, y: 39, access: { x: 14, y: 39 }, location: 'school', actions: ['learn', 'teach', 'talk'] },
    { id: 'home-porch', type: 'home', name: '住宅门廊', x: 48, y: 35, access: { x: 48, y: 35 }, location: 'homes', actions: ['rest', 'cook', 'talk'] },
    { id: 'wild-pond-fishing', type: 'fishing', name: '林间池塘钓点', x: 76, y: 30, access: { x: 76, y: 29 }, location: 'river', actions: ['fish'] },
    { id: 'wild-quarry-east', type: 'mine', name: '东林矿脉', x: 70, y: 25, access: { x: 69, y: 25 }, location: 'park', actions: ['mine', 'inspect'] },
    { id: 'wild-quarry-south', type: 'mine', name: '南坡露石', x: 85, y: 45, access: { x: 84, y: 45 }, location: 'park', actions: ['mine', 'inspect'] },
    { id: 'wild-meadow-herbs', type: 'gathering', name: '野地香草', x: 77, y: 43, access: { x: 77, y: 42 }, location: 'park', actions: ['gather'] },
    { id: 'reed-lake-fishing', type: 'fishing', name: '芦苇湖钓点', x: 65, y: 59, access: { x: 65, y: 60 }, location: 'river', actions: ['fish'] },
    { id: 'west-pond-fishing', type: 'fishing', name: '西麓林塘钓点', x: 14, y: 50, access: { x: 13, y: 50 }, location: 'river', actions: ['fish'] },
    { id: 'west-quarry', type: 'mine', name: '西麓石脉', x: 26, y: 49, access: { x: 26, y: 50 }, location: 'park', actions: ['mine', 'inspect'] },
    { id: 'west-grove-wood', type: 'tree', name: '西麓林木', x: 4, y: 47, access: { x: 5, y: 47 }, location: 'park', actions: ['gather', 'chop'] },
    { id: 'west-meadow-herbs', type: 'gathering', name: '西麓草甸花草', x: 12, y: 64, access: { x: 11, y: 64 }, location: 'park', actions: ['gather', 'plant'] },
    { id: 'south-grove-wood', type: 'tree', name: '南林木材点', x: 52, y: 64, access: { x: 53, y: 64 }, location: 'park', actions: ['gather', 'chop'] },
    { id: 'south-grove-herbs', type: 'gathering', name: '南林野花', x: 74, y: 63, access: { x: 74, y: 64 }, location: 'park', actions: ['gather', 'plant'] },
    { id: 'west-forest-berries', type: 'gathering', name: '西林浆果丛', x: 11, y: 52, access: { x: 10, y: 52 }, location: 'park', actions: ['gather', 'inspect'] },
    { id: 'east-wild-flowers', type: 'gathering', name: '东境野花地', x: 88, y: 18, access: { x: 88, y: 19 }, location: 'park', actions: ['gather', 'observe'] },
    { id: 'east-apiary', type: 'gathering', name: '东境花蜜园', x: 91, y: 14, access: { x: 92, y: 14 }, location: 'park', actions: ['gather', 'observe'] },
    { id: 'south-lake-reeds', type: 'gathering', name: '芦苇湖岸采集点', x: 54, y: 59, access: { x: 54, y: 60 }, location: 'river', actions: ['gather', 'inspect'] },
    { id: 'north-ridge-overlook', type: 'scenic', name: '北岭眺望台', x: 74, y: 6, access: { x: 74, y: 7 }, location: 'park', actions: ['observe', 'rest', 'talk'] },
    { id: 'west-forest-campsite', type: 'rest', name: '西麓林间营地', x: 2, y: 56, access: { x: 3, y: 56 }, location: 'park', actions: ['rest', 'talk', 'observe'] },
    { id: 'north-meadow-picnic', type: 'rest', name: '北风草甸野餐地', x: 10, y: 4, access: { x: 10, y: 5 }, location: 'park', actions: ['rest', 'talk', 'observe'] },
    { id: 'south-spring', type: 'scenic', name: '苔石泉', x: 80, y: 67, access: { x: 79, y: 67 }, location: 'river', actions: ['observe', 'rest', 'gather'] },
    { id: 'south-lake-boardwalk', type: 'scenic', name: '芦苇湖木栈台', x: 71, y: 56, access: { x: 70, y: 56 }, location: 'river', actions: ['observe', 'rest', 'talk'] },
    { id: 'west-fern-hollow', type: 'scenic', name: '蕨石幽谷', x: 18, y: 59, access: { x: 17, y: 59 }, location: 'park', actions: ['observe', 'rest', 'gather'] },
    { id: 'east-garden-bed-north', type: 'crop-plot', name: '东园北畦', x: 64, y: 40, access: { x: 65, y: 40 }, location: 'park', actions: ['plant', 'water', 'harvest'] },
    { id: 'east-garden-bed-middle', type: 'crop-plot', name: '东园中畦', x: 64, y: 42, access: { x: 65, y: 42 }, location: 'park', actions: ['plant', 'water', 'harvest'] },
    { id: 'east-garden-bed-south', type: 'crop-plot', name: '东园南畦', x: 64, y: 44, access: { x: 65, y: 44 }, location: 'park', actions: ['plant', 'water', 'harvest'] },
  ];
  const interactablePaths = {
    'town-noticeboard': 'square-doorstep',
    'community-garden': 'garden-link',
    'garden-bed-north': 'garden-north-bed-link',
    'garden-bed-middle': 'garden-link',
    'garden-bed-south': 'garden-south-bed-link',
    'river-fishing-west': 'west-bank-fishing',
    'river-fishing-east': 'east-bank-fishing',
    'market-counter': 'market-doorstep',
    'orchard-tree-a': 'east-orchard',
    'orchard-tree-b': 'orchard-tree-b-access',
    'orchard-tree-c': 'east-bank-tree-c',
    'quarry-stone': 'quarry-link',
    'workshop-bench': 'workshop-doorstep',
    'bakery-counter': 'bakery-doorstep',
    'park-flowerbed': 'park-doorstep',
    'townhall-board': 'townhall-doorstep',
    'park-bench': 'park-doorstep',
    'river-lookout': 'river-lookout-link',
    'orchard-herbs': 'orchard-herbs-link',
    'market-crates': 'market-crates-link',
    'cafe-patio': 'north-lane',
    'library-bookdrop': 'north-lane',
    'clinic-entry': 'clinic-doorstep',
    'school-yard': 'school-doorstep',
    'home-porch': 'homes-doorstep',
    'wild-pond-fishing': 'east-pond-crossing',
    'wild-quarry-east': 'eastern-quarry-loop',
    'wild-quarry-south': 'southern-quarry-loop',
    'wild-meadow-herbs': 'wild-meadow-herbs-link',
    'reed-lake-fishing': 'reed-lake-crossing',
    'west-pond-fishing': 'west-pond-crossing',
    'west-quarry': 'west-quarry-link',
    'west-grove-wood': 'west-forest-loop',
    'west-meadow-herbs': 'west-meadow-herbs-link',
    'south-grove-wood': 'south-wilds-trail',
    'south-grove-herbs': 'south-clearing-loop',
    'west-forest-berries': 'west-forest-loop',
    'east-wild-flowers': 'east-wilds-trail',
    'east-apiary': 'east-apiary-spur',
    'south-lake-reeds': 'south-wilds-trail',
    'north-ridge-overlook': 'east-north-ridge-loop',
    'west-forest-campsite': 'west-forest-campsite-loop',
    'north-meadow-picnic': 'north-meadow-picnic-spur',
    'south-spring': 'south-spring-spur',
    'south-lake-boardwalk': 'south-lake-boardwalk',
    'west-fern-hollow': 'west-fern-hollow-spur',
    'east-garden-bed-north': 'east-garden-loop',
    'east-garden-bed-middle': 'east-garden-loop',
    'east-garden-bed-south': 'east-garden-loop',
  };
  for (const item of interactables) item.path = interactablePaths[item.id];
  for (const item of interactables) {
    if (locationDirectory[item.location]) locationDirectory[item.location].interactables.push(item);
  }
  // Action capabilities make each static point useful to a free-form sandbox
  // chooser. They are hints rather than a script: the server still validates
  // inventory, time, weather, and save-state before applying an action.
  const interactionRules = {
    read: { label: '阅读', duration: 20, energy: 1, tool: null, output: ['knowledge'], repeatable: true },
    post: { label: '张贴', duration: 25, energy: 2, tool: null, output: ['town-news'], repeatable: true },
    till: { label: '翻土', duration: 18, energy: 4, tool: 'hoe', output: ['prepared-soil'], repeatable: true },
    plant: { label: '播种', duration: 16, energy: 2, tool: null, output: ['growing-crop'], repeatable: false },
    water: { label: '浇水', duration: 12, energy: 1, tool: 'watering-can', output: ['crop-growth'], repeatable: true },
    harvest: { label: '收获', duration: 18, energy: 3, tool: null, output: ['crop'], repeatable: false },
    fish: { label: '垂钓', duration: 45, energy: 5, tool: 'rod', output: ['fish'], repeatable: true },
    trade: { label: '交换', duration: 15, energy: 1, tool: null, output: ['coin', 'item'], repeatable: true },
    sell: { label: '出售', duration: 12, energy: 1, tool: null, output: ['coin'], repeatable: true },
    buy: { label: '购买', duration: 12, energy: 1, tool: null, output: ['item'], repeatable: true },
    gather: { label: '采集', duration: 20, energy: 3, tool: null, output: ['forage'], cooldownDays: 2, repeatable: false },
    chop: { label: '砍伐', duration: 30, energy: 8, tool: 'axe', output: ['wood'], cooldownDays: 2, repeatable: false },
    mine: { label: '采矿', duration: 35, energy: 10, tool: 'pickaxe', output: ['stone', 'ore'], cooldownDays: 2, repeatable: false },
    inspect: { label: '查看', duration: 10, energy: 1, tool: null, output: ['clue'], repeatable: true },
    craft: { label: '制作', duration: 40, energy: 6, tool: null, output: ['crafted-item'], repeatable: true },
    repair: { label: '修理', duration: 35, energy: 5, tool: null, output: ['restored-tool'], repeatable: true },
    build: { label: '建造', duration: 60, energy: 12, tool: null, output: ['placed-structure'], repeatable: true },
    rest: { label: '休息', duration: 30, energy: -8, tool: null, output: ['energy'], repeatable: true },
    talk: { label: '交谈', duration: 20, energy: 1, tool: null, output: ['relationship'], repeatable: true },
    observe: { label: '观察', duration: 20, energy: 1, tool: null, output: ['mood', 'knowledge'], repeatable: true },
    drink: { label: '饮用', duration: 15, energy: -2, tool: null, output: ['mood'], repeatable: true },
    return: { label: '归还', duration: 12, energy: 1, tool: null, output: ['library-credit'], repeatable: true },
    borrow: { label: '借阅', duration: 15, energy: 1, tool: null, output: ['book'], repeatable: true },
    'check-in': { label: '登记', duration: 15, energy: 1, tool: null, output: ['care'], repeatable: true },
    learn: { label: '学习', duration: 35, energy: 3, tool: null, output: ['skill'], repeatable: true },
    teach: { label: '授课', duration: 35, energy: 4, tool: null, output: ['skill', 'relationship'], repeatable: true },
    report: { label: '汇报', duration: 20, energy: 1, tool: null, output: ['civic-progress'], repeatable: true },
    request: { label: '申请', duration: 20, energy: 1, tool: null, output: ['permit', 'quest'], repeatable: true },
    store: { label: '存放', duration: 15, energy: 1, tool: null, output: ['stored-item'], repeatable: true },
    cook: { label: '烹饪', duration: 35, energy: 5, tool: null, output: ['meal'], repeatable: true },
  };
  // Visual activity cues keep the map-side affordance contract useful to a
  // Canvas scene without prescribing behavior. `loopMs` is real render time;
  // the server-side `duration` above remains the gameplay clock in minutes.
  const activityMotion = {
    default: { pose: 'idle', loopMs: 900, frames: 2, facing: 'target', effect: null },
    read: { pose: 'read', loopMs: 1200, frames: 3, facing: 'down', effect: null },
    post: { pose: 'write', loopMs: 1000, frames: 3, facing: 'target', effect: 'paper' },
    till: { pose: 'hoe', loopMs: 760, frames: 4, facing: 'target', effect: 'soil-puffs' },
    plant: { pose: 'plant', loopMs: 1050, frames: 4, facing: 'target', effect: 'seed-spark' },
    water: { pose: 'water', loopMs: 920, frames: 4, facing: 'target', effect: 'water-drops' },
    harvest: { pose: 'harvest', loopMs: 1080, frames: 4, facing: 'target', effect: 'leaf-spark' },
    fish: { pose: 'fish', loopMs: 1450, frames: 4, facing: 'target', effect: 'ripples' },
    trade: { pose: 'trade', loopMs: 1150, frames: 3, facing: 'target', effect: 'coin-spark' },
    sell: { pose: 'trade', loopMs: 1150, frames: 3, facing: 'target', effect: 'coin-spark' },
    buy: { pose: 'trade', loopMs: 1150, frames: 3, facing: 'target', effect: 'coin-spark' },
    gather: { pose: 'gather', loopMs: 900, frames: 4, facing: 'target', effect: 'leaf-spark' },
    chop: { pose: 'chop', loopMs: 720, frames: 4, facing: 'target', effect: 'wood-chips' },
    mine: { pose: 'mine', loopMs: 680, frames: 4, facing: 'target', effect: 'stone-chips' },
    inspect: { pose: 'inspect', loopMs: 1350, frames: 3, facing: 'target', effect: null },
    craft: { pose: 'craft', loopMs: 1000, frames: 4, facing: 'target', effect: 'craft-spark' },
    repair: { pose: 'craft', loopMs: 1000, frames: 4, facing: 'target', effect: 'craft-spark' },
    build: { pose: 'build', loopMs: 900, frames: 4, facing: 'target', effect: 'dust' },
    rest: { pose: 'rest', loopMs: 1800, frames: 2, facing: 'down', effect: null },
    talk: { pose: 'talk', loopMs: 1250, frames: 3, facing: 'other', effect: 'speech' },
    observe: { pose: 'observe', loopMs: 1400, frames: 3, facing: 'target', effect: null },
    drink: { pose: 'drink', loopMs: 1200, frames: 3, facing: 'target', effect: 'steam' },
    return: { pose: 'read', loopMs: 1200, frames: 3, facing: 'target', effect: 'paper' },
    borrow: { pose: 'read', loopMs: 1200, frames: 3, facing: 'target', effect: 'paper' },
    'check-in': { pose: 'write', loopMs: 1000, frames: 3, facing: 'target', effect: 'paper' },
    learn: { pose: 'read', loopMs: 1200, frames: 3, facing: 'down', effect: null },
    teach: { pose: 'talk', loopMs: 1250, frames: 3, facing: 'other', effect: 'speech' },
    report: { pose: 'write', loopMs: 1000, frames: 3, facing: 'target', effect: 'paper' },
    request: { pose: 'write', loopMs: 1000, frames: 3, facing: 'target', effect: 'paper' },
    store: { pose: 'carry', loopMs: 1100, frames: 3, facing: 'target', effect: null },
    cook: { pose: 'cook', loopMs: 950, frames: 4, facing: 'target', effect: 'steam' },
  };
  const interactionResourceByType = {
    noticeboard: 'town-news', farm: 'community-crops', 'crop-plot': 'crop-row', fishing: 'river-fish',
    stall: 'market-goods', tree: 'wild-tree', mine: 'stone-vein', crafting: 'workbench', shop: 'bakery-goods',
    gathering: 'wild-plants', civic: 'town-services', rest: 'resting-place', scenic: 'viewpoint', storage: 'shared-storage',
    social: 'social-space', library: 'library-service', service: 'clinic-service', home: 'home-space',
  };
  // Regeneration hints keep the map useful for a sandbox simulation: a future
  // server rule can consume, respawn, or season-gate a node without hard-coding
  // those decisions into the renderer. These are defaults, not live resource state.
  const resourceRules = {
    noticeboard: { renewable: true, respawnDays: 0, seasonal: false },
    farm: { renewable: true, respawnDays: 0, seasonal: true, growthCycle: 'crop' },
    'crop-plot': { renewable: true, respawnDays: 0, seasonal: true, growthCycle: 'crop' },
    fishing: { renewable: true, respawnDays: 0, seasonal: true, weatherAware: true },
    stall: { renewable: true, respawnDays: 0, seasonal: true },
    tree: { renewable: true, respawnDays: 2, seasonal: true },
    mine: { renewable: true, respawnDays: 2, seasonal: false },
    crafting: { renewable: true, respawnDays: 0, seasonal: false },
    shop: { renewable: true, respawnDays: 0, seasonal: true },
    gathering: { renewable: true, respawnDays: 2, seasonal: true },
    civic: { renewable: true, respawnDays: 0, seasonal: false },
    rest: { renewable: true, respawnDays: 0, seasonal: false },
    scenic: { renewable: true, respawnDays: 0, seasonal: false },
    storage: { renewable: true, respawnDays: 0, seasonal: false },
    social: { renewable: true, respawnDays: 0, seasonal: false },
    library: { renewable: true, respawnDays: 0, seasonal: false },
    service: { renewable: true, respawnDays: 0, seasonal: false },
    home: { renewable: true, respawnDays: 0, seasonal: false },
  };
  for (const item of interactables) {
    item.resource = interactionResourceByType[item.type] || item.type;
    item.resourceRule = resourceRules[item.type] || { renewable: true, respawnDays: 0, seasonal: false };
    item.capabilities = item.actions.map((action) => ({
      action,
      ...(interactionRules[action] || { label: action, duration: 20, energy: 1, tool: null, output: [], repeatable: true }),
      motion: activityMotion[action] || activityMotion.default,
    }));
  }
  // Access orientation points residents toward the resource or fixture when
  // they arrive, matching building entry.facing without changing route data.
  for (const item of interactables) {
    const dx = item.x - item.access.x;
    const dy = item.y - item.access.y;
    item.facing = Math.abs(dx) > Math.abs(dy)
      ? (dx < 0 ? 'left' : 'right')
      : (dy < 0 ? 'up' : 'down');
  }
  // A unified landmark catalog lets a renderer, minimap, or discovery layer draw
  // stable labels without knowing which source collection owns a point. The
  // references remain source IDs; this catalog never becomes a second stateful
  // copy of buildings, bridges, fields, or interaction affordances.
  const landmarks = [
    ...buildings.map((building) => ({
      id: `building-${building.id}`,
      kind: 'building',
      refId: building.id,
      name: building.name,
      position: anchors[building.id],
      tags: ['location', 'service'],
    })),
    ...crossings.map((crossing) => ({
      id: `bridge-${crossing.id}`,
      kind: 'bridge',
      refId: crossing.id,
      name: crossing.name,
      position: crossing.west,
      bounds: crossing.bounds,
      tags: ['crossing', 'waterway'],
    })),
    ...farmPlots.map((plot) => ({
      id: `farm-${plot.id}`,
      kind: 'farm-plot',
      refId: plot.id,
      name: plot.id === 'garden-bed-north' ? '北侧菜畦' : plot.id === 'garden-bed-middle' ? '中间菜畦' : '南侧菜畦',
      position: plot.gate,
      bounds: plot.bounds,
      tags: ['planting', 'seasonal'],
    })),
    ...interactables.map((item) => ({
      id: `resource-${item.id}`,
      kind: 'interactable',
      refId: item.id,
      name: item.name,
      position: { x: item.x, y: item.y },
      access: item.access,
      tags: [item.type, ...item.actions],
    })),
  ];
  const landmarkById = Object.create(null);
  const landmarksByTile = Object.create(null);
  const landmarksByKind = Object.create(null);
  const landmarkTileIndex = Object.create(null);
  for (const landmark of landmarks) {
    landmarkById[landmark.id] = landmark;
    const key = `${landmark.position.x},${landmark.position.y}`;
    if (!landmarksByTile[key]) landmarksByTile[key] = [];
    landmarksByTile[key].push(landmark);
    if (!landmarksByKind[landmark.kind]) landmarksByKind[landmark.kind] = [];
    landmarksByKind[landmark.kind].push(landmark);
    const extent = landmark.bounds || { x: landmark.position.x, y: landmark.position.y, w: 1, h: 1 };
    for (let y = extent.y; y < extent.y + extent.h; y += 1) {
      for (let x = extent.x; x < extent.x + extent.w; x += 1) {
        const tileKey = `${x},${y}`;
        if (!landmarkTileIndex[tileKey]) landmarkTileIndex[tileKey] = [];
        landmarkTileIndex[tileKey].push(landmark);
      }
    }
  }

  // Cache the static movement surface once so input, scene hover, and future
  // sandbox planners can enumerate candidates without scanning the full grid.
  // `walkableTiles` keeps canonical tile coordinates; `walkableIndex` is the
  // same data keyed for O(1) membership checks and preserves object identity.
  const walkableTiles = [];
  const walkableIndex = Object.create(null);
  const interactionTiles = [];
  const interactionIndex = Object.create(null);
  for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
    const tile = tiles[y][x];
    if (terrainRules.walkable.includes(tile)) {
      const point = { x, y, tile };
      walkableTiles.push(point);
      walkableIndex[`${x},${y}`] = point;
    }
    if (terrainRules.interactionOnly.includes(tile)) {
      const point = { x, y, tile };
      interactionTiles.push(point);
      interactionIndex[`${x},${y}`] = point;
    }
  }

  // Cache fallback routes by their immutable tile endpoints. PixelScene may ask
  // for the same arbitrary route every animation frame; rebuilding A* there
  // would make rendering cost grow with map distance instead of elapsed time.
  // Bound the cache because pointer-driven endpoint pairs can otherwise grow
  // toward every possible map-tile combination during a long session.
  const tileRouteMotionCache = Object.create(null);
  const tileRouteMotionCacheKeys = [];
  let tileRouteMotionCacheHead = 0;
  const tileRouteMotionCacheLimit = 2048;
  const cacheTileRouteMotion = (key, motion) => {
    if (Object.prototype.hasOwnProperty.call(tileRouteMotionCache, key)) return motion;
    if (tileRouteMotionCacheKeys.length - tileRouteMotionCacheHead >= tileRouteMotionCacheLimit) {
      const oldestKey = tileRouteMotionCacheKeys[tileRouteMotionCacheHead];
      tileRouteMotionCacheHead += 1;
      delete tileRouteMotionCache[oldestKey];
    }
    tileRouteMotionCache[key] = motion;
    tileRouteMotionCacheKeys.push(key);
    // Compact occasionally instead of shifting every surviving key on each
    // eviction; the live FIFO order and bounded cache capacity stay unchanged.
    if (tileRouteMotionCacheHead >= 512 && tileRouteMotionCacheHead * 2 >= tileRouteMotionCacheKeys.length) {
      tileRouteMotionCacheKeys.splice(0, tileRouteMotionCacheHead);
      tileRouteMotionCacheHead = 0;
    }
    return motion;
  };
  const tileRouteCacheKey = (from, to, allowInteraction) =>
    `${from.x},${from.y}>${to.x},${to.y}:${allowInteraction ? 'interaction' : 'walkable'}`;

  // Resolve arbitrary tile-to-tile travel for scene fallbacks and future player
  // interactions. Named locations use the curated road graph above; this route
  // finder is intentionally a deterministic road-preferred A* fallback for a
  // resident already standing on an access tile or for a newly placed target.
  // It never treats water, buildings, trees, fences, or minerals as shortcuts.
  const frontierCompare = (a, b) => a.score - b.score || a.cost - b.cost || a.key.localeCompare(b.key);
  const frontierPush = (frontier, entry) => {
    frontier.push(entry);
    let index = frontier.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (frontierCompare(frontier[parent], entry) <= 0) break;
      frontier[index] = frontier[parent];
      index = parent;
    }
    frontier[index] = entry;
  };
  const frontierPop = (frontier) => {
    if (!frontier.length) return null;
    const first = frontier[0];
    const last = frontier.pop();
    if (frontier.length && last) {
      let index = 0;
      while (true) {
        const left = index * 2 + 1;
        if (left >= frontier.length) break;
        const right = left + 1;
        const child = right < frontier.length && frontierCompare(frontier[right], frontier[left]) < 0 ? right : left;
        if (frontierCompare(frontier[child], last) >= 0) break;
        frontier[index] = frontier[child];
        index = child;
      }
      frontier[index] = last;
    }
    return first;
  };
  const tileRouteMotion = (from, to, options = {}) => {
    if (!from || !to || !Number.isInteger(from.x) || !Number.isInteger(from.y)
      || !Number.isInteger(to.x) || !Number.isInteger(to.y)) return null;
    const startKey = `${from.x},${from.y}`;
    const goalKey = `${to.x},${to.y}`;
    const allowInteraction = options.allowInteraction === true;
    const cacheKey = tileRouteCacheKey(from, to, allowInteraction);
    if (Object.prototype.hasOwnProperty.call(tileRouteMotionCache, cacheKey)) return tileRouteMotionCache[cacheKey];
    const canStand = (x, y, endpoint = false) => mapQueries.inBounds(x, y)
      && (Boolean(walkableIndex[`${x},${y}`])
        || (endpoint && allowInteraction && Boolean(interactionIndex[`${x},${y}`])));
    if (!canStand(from.x, from.y, true) || !canStand(to.x, to.y, true)) {
      cacheTileRouteMotion(cacheKey, null);
      return null;
    }
    if (startKey === goalKey) {
      const point = walkableIndex[startKey] || interactionIndex[startKey];
      const motion = { id: `tile:${startKey}:${goalKey}`, from: { ...from }, to: { ...to }, distance: 0, steps: [{ ...point, pathId: null, step: 0 }], segments: [] };
      cacheTileRouteMotion(cacheKey, motion);
      return motion;
    }
    const neighbors = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const costFor = (tile) => ['r', 'b', 'p', 'l'].includes(tile) ? 1 : 4;
    const heuristic = (x, y) => Math.abs(to.x - x) + Math.abs(to.y - y);
    const frontier = [{ x: from.x, y: from.y, key: startKey, cost: 0, score: heuristic(from.x, from.y) }];
    const bestCost = new Map([[startKey, 0]]);
    const previous = new Map();
    const closed = new Set();
    while (frontier.length) {
      const current = frontierPop(frontier);
      if (closed.has(current.key)) continue;
      closed.add(current.key);
      if (current.key === goalKey) break;
      for (const [dx, dy] of neighbors) {
        const x = current.x + dx;
        const y = current.y + dy;
        const key = `${x},${y}`;
        const endpoint = key === goalKey;
        if (!canStand(x, y, endpoint) || closed.has(key)) continue;
        const tile = tiles[y][x];
        const nextCost = current.cost + costFor(tile);
        if (nextCost >= (bestCost.get(key) ?? Infinity)) continue;
        bestCost.set(key, nextCost);
        previous.set(key, current.key);
        frontierPush(frontier, { x, y, key, cost: nextCost, score: nextCost + heuristic(x, y) });
      }
    }
    if (!bestCost.has(goalKey)) {
      // Keep failed searches in the same negative cache as invalid endpoints;
      // hover/drag callers can otherwise repeat the full A* scan forever for a
      // blocked island or a bridge-less cross-river target.
      cacheTileRouteMotion(cacheKey, null);
      return null;
    }
    const keys = [];
    for (let key = goalKey; key; key = previous.get(key)) keys.push(key);
    keys.reverse();
    const steps = keys.map((key, step) => {
      const [x, y] = key.split(',').map(Number);
      return { x, y, tile: tiles[y][x], pathId: null, step };
    });
    const motion = {
      id: `tile:${startKey}:${goalKey}`,
      from: { ...from },
      to: { ...to },
      distance: Math.max(0, steps.length - 1),
      steps,
      segments: buildRouteSegments(steps),
      cost: bestCost.get(goalKey),
    };
    cacheTileRouteMotion(cacheKey, motion);
    return motion;
  };
  const tileRouteSampleAtTime = (from, to, elapsedMs, options = {}) => {
    const motion = tileRouteMotion(from, to, options);
    const sample = sampleMotionAtTime(motion, motion?.id, elapsedMs, options.startDistance || 0);
    return sample ? { ...sample, from: motion.from, to: motion.to, pathId: null, pathIds: [] } : null;
  };
  // Pixel and tile inspection can run for every pointer move. Index each
  // immutable route once so subsequent hits do not rescan every step/segment.
  const tileRouteHitIndexes = new WeakMap();
  const tileRouteHit = (from, to, x, y, options = {}) => {
    if (!mapQueries.inBounds(x, y)) return null;
    const hit = { x, y, tile: tiles[y][x] };
    const motion = tileRouteMotion(from, to, options);
    if (!motion) return { ...hit, motion: null, steps: [], segments: [] };
    let index = tileRouteHitIndexes.get(motion);
    if (!index) {
      index = Object.create(null);
      const append = (key, type, value) => {
        if (!index[key]) index[key] = { steps: [], segments: [] };
        index[key][type].push(value);
      };
      for (let routeIndex = 0; routeIndex < motion.steps.length; routeIndex += 1) {
        const step = motion.steps[routeIndex];
        append(`${step.x},${step.y}`, 'steps', {
          routeId: motion.id,
          index: routeIndex,
          step,
          previous: motion.steps[routeIndex - 1] || null,
          next: motion.steps[routeIndex + 1] || null,
        });
      }
      for (const segment of motion.segments) {
        const start = motion.steps[segment.startIndex];
        const end = motion.steps[segment.endIndex];
        for (let x = Math.min(start.x, end.x); x <= Math.max(start.x, end.x); x += 1) {
          for (let y = Math.min(start.y, end.y); y <= Math.max(start.y, end.y); y += 1) {
            append(`${x},${y}`, 'segments', segment);
          }
        }
      }
      tileRouteHitIndexes.set(motion, index);
    }
    const routeHit = index[`${x},${y}`];
    return { ...hit, motion, steps: routeHit?.steps || [], segments: routeHit?.segments || [] };
  };
  const tileRouteHitAtPixel = (from, to, px, py, options = {}) => {
    const hit = mapQueries.tileAtPixel(px, py);
    return hit ? tileRouteHit(from, to, hit.x, hit.y, options) : null;
  };

  // Resolve a route to an interaction stand tile without making callers copy
  // the access-coordinate convention. This deliberately uses the same bounded
  // A* fallback as arbitrary tile movement, so a future resource placed on a
  // walkable tile gets the same collision and bridge-only guarantees.
  const interactableRoute = (from, interactableOrId, options = {}) => {
    const item = typeof interactableOrId === 'string'
      ? interactableById[interactableOrId]
      : interactableOrId;
    if (!item || !item.access) return null;
    return tileRouteMotion(from, item.access, options);
  };
  const interactableRouteSampleAtTime = (from, interactableOrId, elapsedMs, options = {}) => {
    const motion = interactableRoute(from, interactableOrId, options);
    const sample = sampleMotionAtTime(motion, motion?.id, elapsedMs, options.startDistance || 0);
    if (!sample) return null;
    const item = typeof interactableOrId === 'string' ? interactableById[interactableOrId] : interactableOrId;
    return { ...sample, interactable: item, pathId: null, pathIds: [] };
  };

  // Manhattan distance is useful for a quick hint, but it can select a target
  // across the river or behind a fence. This query ranks only reachable points
  // by the actual deterministic route cost and returns the cached motion so an
  // AI chooser can commit to the same path it previewed.
  const nearestReachableInteractables = (from, options = {}) => {
    if (!from || !Number.isInteger(from.x) || !Number.isInteger(from.y)) return [];
    let pool = options.location ? (interactablesByLocation[options.location] || [])
      : options.action ? (interactablesByAction[options.action] || []) : interactables;
    if (options.type) pool = pool.filter((item) => item.type === options.type);
    if (options.action) pool = pool.filter((item) => item.actions.includes(options.action));
    const results = [];
    for (const item of pool) {
      const motion = interactableRoute(from, item, options);
      if (!motion) continue;
      const durationMs = motion.distance * Math.max(1, renderHints.motion.tileTravelMs || 1);
      if (options.maxDistance != null && motion.distance > options.maxDistance) continue;
      results.push({
        item,
        access: item.access,
        target: { x: item.x, y: item.y },
        facing: item.facing || (item.x < item.access.x ? 'left' : item.x > item.access.x ? 'right' : item.y < item.access.y ? 'up' : 'down'),
        motion,
        distance: motion.distance,
        cost: motion.cost ?? motion.distance,
        durationMs,
      });
    }
    results.sort((a, b) => a.cost - b.cost || a.distance - b.distance || a.item.id.localeCompare(b.item.id));
    return options.limit == null ? results : results.slice(0, Math.max(0, Math.floor(options.limit)));
  };

  // Coordinate indexes let the interaction layer resolve a clicked resource or
  // an arriving resident without scanning the full affordance list. Values are
  // arrays because multiple affordances may intentionally share a tile.
  const interactableIndex = Object.create(null);
  const interactableAccessIndex = Object.create(null);
  const interactableById = Object.create(null);
  const interactablesByLocation = Object.create(null);
  const interactablesByAction = Object.create(null);
  const interactablesByType = Object.create(null);
  const interactablesByLocationAndAction = Object.create(null);
  const actionsByLocation = Object.create(null);
  const actionsByTargetTile = Object.create(null);
  const actionsByAccessTile = Object.create(null);
  const interactablesByTargetRow = Array.from({ length: rows }, () => []);
  const interactablesByAccessRow = Array.from({ length: rows }, () => []);
  const addToIndex = (index, key, item) => {
    if (!index[key]) index[key] = [];
    index[key].push(item);
  };
  for (let itemIndex = 0; itemIndex < interactables.length; itemIndex += 1) {
    const item = interactables[itemIndex];
    interactablesByTargetRow[item.y].push({ item, itemIndex, x: item.x });
    interactablesByAccessRow[item.access.y].push({ item, itemIndex, x: item.access.x });
    interactableById[item.id] = item;
    addToIndex(interactableIndex, `${item.x},${item.y}`, item);
    addToIndex(interactableAccessIndex, `${item.access.x},${item.access.y}`, item);
    const targetKey = `${item.x},${item.y}`;
    const accessKey = `${item.access.x},${item.access.y}`;
    let targetActions = actionsByTargetTile[targetKey];
    if (!targetActions) actionsByTargetTile[targetKey] = targetActions = new Set();
    let accessActions = actionsByAccessTile[accessKey];
    if (!accessActions) actionsByAccessTile[accessKey] = accessActions = new Set();
    addToIndex(interactablesByLocation, item.location, item);
    addToIndex(interactablesByType, item.type, item);
    let locationActionSet = actionsByLocation[item.location];
    if (!locationActionSet) actionsByLocation[item.location] = locationActionSet = new Set();
    for (const action of item.actions) {
      targetActions.add(action);
      accessActions.add(action);
      locationActionSet.add(action);
      addToIndex(interactablesByAction, action, item);
      addToIndex(interactablesByLocationAndAction, `${item.location}:${action}`, item);
    }
  }
  for (const row of interactablesByTargetRow) row.sort((a, b) => a.x - b.x || a.itemIndex - b.itemIndex);
  for (const row of interactablesByAccessRow) row.sort((a, b) => a.x - b.x || a.itemIndex - b.itemIndex);
  const lowerBoundInteractableX = (row, x) => {
    let low = 0;
    let high = row.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (row[middle].x < x) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  // A data-only capability manifest keeps the map useful to a future sandbox
  // layer without coupling this file to server state. The server may choose,
  // combine, or ignore these options; they are affordances rather than a script.
  const locationProfiles = {
    square: { mood: 'social', activities: ['talk', 'read', 'rest', 'event'], hours: [6, 23], interactables: ['town-noticeboard'] },
    cafe: { mood: 'cozy', activities: ['drink', 'talk', 'read', 'trade'], hours: [7, 22], interactables: ['cafe-patio'] },
    library: { mood: 'quiet', activities: ['read', 'research', 'observe'], hours: [8, 20], interactables: ['quarry-stone', 'library-bookdrop'] },
    park: { mood: 'green', activities: ['forage', 'garden', 'rest', 'talk', 'explore'], hours: [6, 21], interactables: ['community-garden', 'garden-bed-north', 'garden-bed-middle', 'garden-bed-south', 'park-flowerbed', 'park-bench', 'wild-quarry-east', 'wild-quarry-south', 'wild-meadow-herbs', 'west-quarry', 'west-grove-wood', 'west-meadow-herbs', 'south-grove-wood', 'south-grove-herbs', 'north-meadow-picnic', 'west-fern-hollow', 'east-apiary', 'west-forest-berries', 'east-wild-flowers', 'north-ridge-overlook', 'west-forest-campsite'] },
    market: { mood: 'busy', activities: ['trade', 'sell', 'buy', 'talk'], hours: [8, 18], interactables: ['market-counter', 'market-crates'] },
    bakery: { mood: 'warm', activities: ['bake', 'buy', 'trade', 'talk'], hours: [6, 20], interactables: ['bakery-counter'] },
    clinic: { mood: 'safe', activities: ['heal', 'talk', 'rest'], hours: [8, 18], interactables: ['clinic-entry'] },
    school: { mood: 'bright', activities: ['learn', 'teach', 'talk', 'event'], hours: [8, 16], interactables: ['school-yard'] },
    workshop: { mood: 'creative', activities: ['craft', 'repair', 'build', 'trade'], hours: [7, 21], interactables: ['workshop-bench'] },
    river: { mood: 'flowing', activities: ['fish', 'forage', 'observe', 'rest'], hours: [5, 22], interactables: ['river-fishing-west', 'river-fishing-east', 'orchard-tree-b', 'orchard-tree-c', 'river-lookout', 'orchard-herbs', 'wild-pond-fishing', 'reed-lake-fishing', 'west-pond-fishing', 'south-lake-reeds', 'south-spring', 'south-lake-boardwalk'] },
    homes: { mood: 'home', activities: ['sleep', 'cook', 'craft', 'talk', 'rest'], hours: [0, 24], interactables: ['orchard-tree-a', 'home-porch'] },
    townhall: { mood: 'civic', activities: ['report', 'request', 'event', 'talk'], hours: [8, 18], interactables: ['townhall-board'] },
  };
  // Keep each location's capability manifest complete as new exploration points
  // are added. Existing curated entries remain first; the map's canonical
  // interactable list supplies any omitted affordance without duplicating IDs.
  for (const profile of Object.values(locationProfiles)) {
    profile.interactables = [...new Set(profile.interactables)];
  }
  for (const item of interactables) {
    const profile = locationProfiles[item.location];
    if (profile && !profile.interactables.includes(item.id)) profile.interactables.push(item.id);
  }
  const regions = [
    { id: 'north-meadow', name: '北风草甸', bounds: { x: 0, y: 0, w: 35, h: 10 }, terrain: 'meadow', forage: ['wild-herb', 'spring-flower'], ambience: 'open' },
    { id: 'village-green', name: '中央村绿地', bounds: { x: 7, y: 8, w: 29, h: 32 }, terrain: 'grass-road', forage: ['wild-herb'], ambience: 'social' },
    { id: 'community-garden', name: '社区农田', bounds: { x: 1, y: 19, w: 5, h: 8 }, terrain: 'tilled', forage: [], ambience: 'cultivated' },
    { id: 'river-valley', name: '蜿蜒河谷', bounds: { x: 37, y: 0, w: 12, h: 48 }, terrain: 'riverbank', forage: ['reed', 'river-herb'], ambience: 'flowing' },
    { id: 'east-orchard', name: '河东果园', bounds: { x: 48, y: 8, w: 15, h: 34 }, terrain: 'orchard', forage: ['wild-berry', 'river-herb'], ambience: 'rustling' },
    { id: 'eastern-wilds', name: '东境林野', bounds: { x: 63, y: 10, w: 33, h: 45 }, terrain: 'forest-meadow', forage: ['wild-herb', 'wild-berry', 'stone'], ambience: 'rustling' },
    { id: 'west-foothills', name: '西麓林塘', bounds: { x: 0, y: 41, w: 29, h: 30 }, terrain: 'woodland-pond', forage: ['wild-herb', 'wild-berry', 'stone'], ambience: 'quiet' },
    { id: 'southern-grove', name: '南境林间湖', bounds: { x: 49, y: 53, w: 47, h: 19 }, terrain: 'lake-forest', forage: ['wild-herb', 'reed', 'wild-berry'], ambience: 'quiet' },
    // Focused subregions let sandbox consumers discover the recently added
    // clearings directly while broad regions above continue to describe travel.
    { id: 'north-picnic-meadow', name: '北风野餐草坪', bounds: { x: 8, y: 2, w: 5, h: 4 }, terrain: 'flower-meadow', forage: ['spring-flower'], ambience: 'social', interactables: ['north-meadow-picnic'] },
    { id: 'north-ridge-overlook', name: '北岭眺望台', bounds: { x: 68, y: 2, w: 13, h: 11 }, terrain: 'high-meadow', forage: ['wild-herb'], ambience: 'open', interactables: ['north-ridge-overlook'] },
    { id: 'east-apiary-clearing', name: '东境花蜜园', bounds: { x: 86, y: 11, w: 8, h: 6 }, terrain: 'flower-meadow', forage: ['wild-herb', 'wild-berry'], ambience: 'buzzing', interactables: ['east-apiary'] },
    { id: 'west-forest-campsite', name: '西麓林间营地', bounds: { x: 0, y: 54, w: 6, h: 6 }, terrain: 'woodland-clearing', forage: ['wild-berry'], ambience: 'quiet', interactables: ['west-forest-campsite'] },
    { id: 'west-fern-hollow', name: '西麓蕨石幽谷', bounds: { x: 15, y: 56, w: 6, h: 4 }, terrain: 'fern-grove', forage: ['wild-herb'], ambience: 'quiet', interactables: ['west-fern-hollow'] },
    { id: 'south-lake-boardwalk', name: '芦苇湖栈台', bounds: { x: 69, y: 54, w: 4, h: 6 }, terrain: 'waterside-meadow', forage: ['reed'], ambience: 'flowing', interactables: ['south-lake-boardwalk'] },
    { id: 'hidden-spring', name: '苔石泉', bounds: { x: 78, y: 64, w: 8, h: 7 }, terrain: 'spring-grove', forage: ['river-herb'], ambience: 'still', interactables: ['south-spring'] },
  ];
  const regionById = Object.create(null);
  const regionOrder = new Map();
  const regionsByTile = Object.create(null);
  for (const [index, region] of regions.entries()) {
    regionById[region.id] = region;
    regionOrder.set(region, index);
    for (let y = region.bounds.y; y < region.bounds.y + region.bounds.h; y += 1) {
      for (let x = region.bounds.x; x < region.bounds.x + region.bounds.w; x += 1) {
        const key = `${x},${y}`;
        if (!regionsByTile[key]) regionsByTile[key] = [];
        regionsByTile[key].push(region);
      }
    }
  }
  // Activity zones are soft staging areas, not scripted routes. They give a
  // scene or future sandbox chooser a readable place to gather residents around
  // an affordance while the server remains free to choose the actual action.
  const activityZones = [
    { id: 'town-social', name: '镇心社交区', kind: 'social', bounds: { x: 8, y: 9, w: 10, h: 10 }, activities: ['talk', 'read', 'rest', 'observe'], interactables: ['town-noticeboard', 'park-flowerbed', 'park-bench'], capacity: 8, ambience: 'voices-and-bells' },
    { id: 'commercial-row', name: '商业街活动带', kind: 'commerce', bounds: { x: 16, y: 1, w: 20, h: 32 }, activities: ['drink', 'trade', 'buy', 'read', 'talk'], interactables: ['cafe-patio', 'library-bookdrop', 'bakery-counter'], capacity: 10, ambience: 'warm-and-busy' },
    { id: 'market-square', name: '集市周转区', kind: 'commerce', bounds: { x: 9, y: 24, w: 11, h: 10 }, activities: ['trade', 'buy', 'sell', 'talk'], interactables: ['market-counter', 'market-crates'], capacity: 8, ambience: 'canopy-and-chat' },
    { id: 'community-farm', name: '社区农田操作带', kind: 'farming', bounds: { x: 1, y: 19, w: 6, h: 8 }, activities: ['till', 'plant', 'water', 'harvest'], interactables: ['community-garden', 'garden-bed-north', 'garden-bed-middle', 'garden-bed-south'], capacity: 6, ambience: 'soil-and-wind' },
    { id: 'river-workshop-bank', name: '河岸劳作带', kind: 'waterside', bounds: { x: 37, y: 10, w: 13, h: 22 }, activities: ['fish', 'observe', 'rest', 'gather'], interactables: ['river-fishing-west', 'river-lookout', 'river-fishing-east'], capacity: 7, ambience: 'running-water' },
    { id: 'east-wild-forage', name: '东境采集环', kind: 'forage', bounds: { x: 63, y: 10, w: 33, h: 45 }, activities: ['gather', 'chop', 'mine', 'fish', 'observe'], interactables: ['wild-pond-fishing', 'wild-quarry-east', 'wild-quarry-south', 'wild-meadow-herbs', 'east-apiary', 'east-wild-flowers'], capacity: 9, ambience: 'leaves-and-insects' },
    { id: 'west-wild-forage', name: '西麓探索环', kind: 'forage', bounds: { x: 0, y: 41, w: 29, h: 30 }, activities: ['gather', 'chop', 'mine', 'fish', 'rest'], interactables: ['west-pond-fishing', 'west-quarry', 'west-grove-wood', 'west-meadow-herbs', 'west-forest-berries', 'west-forest-campsite', 'west-fern-hollow'], capacity: 9, ambience: 'quiet-wilderness' },
    { id: 'south-lake-rest', name: '南境湖畔休憩区', kind: 'waterside', bounds: { x: 49, y: 53, w: 47, h: 19 }, activities: ['fish', 'gather', 'observe', 'rest', 'talk'], interactables: ['reed-lake-fishing', 'south-grove-wood', 'south-grove-herbs', 'south-lake-reeds', 'south-spring', 'south-lake-boardwalk'], capacity: 10, ambience: 'reeds-and-frogs' },
    { id: 'home-porch-circle', name: '住宅门廊圈', kind: 'home', bounds: { x: 48, y: 32, w: 13, h: 10 }, activities: ['rest', 'cook', 'talk', 'sleep'], interactables: ['home-porch'], capacity: 12, ambience: 'lamplight-and-supper' },
  ];
  const activityZoneById = Object.create(null);
  const activityZonesByTile = Object.create(null);
  for (const zone of activityZones) {
    activityZoneById[zone.id] = zone;
    for (let y = zone.bounds.y; y < zone.bounds.y + zone.bounds.h; y += 1) {
      for (let x = zone.bounds.x; x < zone.bounds.x + zone.bounds.w; x += 1) {
        const key = `${x},${y}`;
        if (!activityZonesByTile[key]) activityZonesByTile[key] = [];
        activityZonesByTile[key].push(zone);
      }
    }
  }
  const items = [
    { id: 'wild-herb', name: '野香草', category: 'forage', seasons: ['spring', 'summer', 'autumn'], value: 12, stack: 20 },
    { id: 'spring-flower', name: '春日小花', category: 'forage', seasons: ['spring'], value: 18, stack: 20 },
    { id: 'reed', name: '河芦', category: 'forage', seasons: ['spring', 'summer'], value: 9, stack: 30 },
    { id: 'river-herb', name: '河岸薄荷', category: 'forage', seasons: ['summer', 'autumn'], value: 16, stack: 20 },
    { id: 'wild-berry', name: '野莓', category: 'forage', seasons: ['summer', 'autumn'], value: 22, stack: 20 },
    { id: 'turnip-seed', name: '芜菁种子', category: 'seed', seasons: ['spring'], value: 5, stack: 99 },
    { id: 'bean-seed', name: '豆角种子', category: 'seed', seasons: ['summer'], value: 7, stack: 99 },
    { id: 'pumpkin-seed', name: '南瓜种子', category: 'seed', seasons: ['autumn'], value: 9, stack: 99 },
    { id: 'wood', name: '木材', category: 'material', value: 2, stack: 99 },
    { id: 'stone', name: '石料', category: 'material', value: 3, stack: 99 },
    { id: 'ore', name: '铜色矿石', category: 'material', value: 8, stack: 99 },
    { id: 'fish', name: '河鱼', category: 'food', value: 24, stack: 20 },
    { id: 'turnip', name: '芜菁', category: 'crop', value: 28, stack: 20 },
    { id: 'bean', name: '豆角', category: 'crop', value: 34, stack: 20 },
    { id: 'pumpkin', name: '南瓜', category: 'crop', value: 52, stack: 20 },
    { id: 'fence', name: '木栅栏', category: 'building', value: 8, stack: 99 },
    { id: 'scarecrow', name: '稻草人', category: 'building', value: 20, stack: 10 },
    { id: 'small-shed', name: '小木棚', category: 'building', value: 120, stack: 1 },
    { id: 'berry-pie', name: '野莓派', category: 'food', value: 48, stack: 10 },
  ];
  const recipes = [
    { id: 'wooden-fence', name: '木栅栏', station: 'workshop-bench', inputs: { wood: 4 }, output: { item: 'fence', count: 2 } },
    { id: 'garden-scarecrow', name: '稻草人', station: 'workshop-bench', inputs: { wood: 5, 'wild-herb': 3 }, output: { item: 'scarecrow', count: 1 } },
    { id: 'seed-bag', name: '混合种子袋', station: 'workshop-bench', inputs: { 'wild-herb': 2, stone: 1 }, output: { item: 'turnip-seed', count: 2 } },
    { id: 'berry-pie', name: '野莓派', station: 'bakery-counter', inputs: { 'wild-berry': 2, wood: 1 }, output: { item: 'berry-pie', count: 1 } },
    { id: 'small-shed', name: '小木棚', station: 'workshop-bench', inputs: { wood: 20, stone: 8 }, output: { item: 'small-shed', count: 1 }, placement: 'buildingRules.placement' },
  ];
  const seasons = [
    { id: 'spring', name: '春', days: 28, weather: ['晴', '小雨'], forage: ['wild-herb', 'spring-flower'], cropSeeds: ['turnip-seed'] },
    { id: 'summer', name: '夏', days: 28, weather: ['晴', '雷雨'], forage: ['wild-herb', 'reed', 'wild-berry'], cropSeeds: ['bean-seed'] },
    { id: 'autumn', name: '秋', days: 28, weather: ['晴', '大风'], forage: ['wild-herb', 'river-herb', 'wild-berry'], cropSeeds: ['pumpkin-seed'] },
    { id: 'winter', name: '冬', days: 28, weather: ['雪', '雾'], forage: ['reed'], cropSeeds: [] },
  ];
  const cropRules = [
    { id: 'turnip', seed: 'turnip-seed', seasons: ['spring'], stages: 3, days: 4, yield: 'turnip', bedTypes: ['crop-plot'] },
    { id: 'bean', seed: 'bean-seed', seasons: ['summer'], stages: 4, days: 6, yield: 'bean', bedTypes: ['crop-plot'] },
    { id: 'pumpkin', seed: 'pumpkin-seed', seasons: ['autumn'], stages: 4, days: 8, yield: 'pumpkin', bedTypes: ['crop-plot'] },
  ];
  const tools = [
    { id: 'axe', name: '短柄斧', category: 'tool', tier: 1, actions: ['chop'], durability: 40 },
    { id: 'pickaxe', name: '旧矿镐', category: 'tool', tier: 1, actions: ['mine'], durability: 40 },
    { id: 'hoe', name: '木柄锄', category: 'tool', tier: 1, actions: ['till'], durability: 60 },
    { id: 'watering-can', name: '浇水壶', category: 'tool', tier: 1, actions: ['water'], capacity: 8 },
    { id: 'rod', name: '竹钓竿', category: 'tool', tier: 1, actions: ['fish'], durability: 30 },
  ];
  const economy = {
    currency: 'coin',
    startingWallet: 40,
    transactionFee: 0,
    vendors: [
      { location: 'market', services: ['buy', 'sell', 'trade'], hours: [8, 18] },
      { location: 'bakery', services: ['buy', 'trade'], hours: [6, 20] },
      { location: 'workshop', services: ['repair', 'craft'], hours: [7, 21] },
    ],
    pricePolicy: 'item.value is the base sell price; vendors may vary it by season, weather, and event',
  };
  const relationshipRules = {
    levels: [
      { id: 'stranger', min: 0, label: '初识' },
      { id: 'acquaintance', min: 20, label: '熟悉' },
      { id: 'friend', min: 45, label: '朋友' },
      { id: 'close', min: 75, label: '亲近' },
    ],
    dailyTalkLimit: 2,
    dailyGiftLimit: 1,
    actions: { talk: 2, gift: 5, sharedEvent: 4, help: 6, conflict: -5 },
    giftPreferenceKey: 'resident preference data may override item category affinity',
  };
  const buildingRules = {
    placement: { allowedTiles: ['g', 'G', 't'], forbiddenTiles: ['w', 'h', 'T', 'm', 'F'], clearance: 1, requires: 'building-permit' },
    structures: [
      { id: 'wooden-fence', recipe: 'wooden-fence', footprint: [1, 1], passable: false },
      { id: 'garden-scarecrow', recipe: 'garden-scarecrow', footprint: [1, 1], passable: false },
      { id: 'small-shed', recipe: 'small-shed', footprint: [3, 2], passable: false },
    ],
    rule: 'player and residents may propose construction; server validates resources, clearance, and save state',
  };
  const exploration = {
    movement: { grid: true, diagonal: false, waterTraversal: 'bridge-only', collisionTiles: ['w', 'h', 'F', 'T', 'm'] },
    discovery: [
      { id: 'quarry-stone', reward: ['stone', 'ore'], repeatable: true, respawnDays: 2 },
      { id: 'orchard-tree-a', reward: ['wood', 'wild-berry'], repeatable: true, respawnDays: 2 },
      { id: 'river-fishing-west', reward: ['fish'], repeatable: true, weatherAware: true },
      { id: 'park-flowerbed', reward: ['spring-flower', 'wild-herb'], repeatable: true, respawnDays: 2 },
    ],
    unexploredAreas: ['north-meadow', 'river-valley', 'east-orchard', 'eastern-wilds', 'southern-grove'],
  };
  const eventTemplates = [
    { id: 'market-morning', name: '集市早市', location: 'market', season: 'any', window: [8, 12], activities: ['trade', 'talk', 'sell'], reward: 'coin' },
    { id: 'river-cleanup', name: '河岸清理日', location: 'river', season: 'any', window: [9, 16], activities: ['gather', 'fish', 'talk'], reward: 'relationship' },
    { id: 'seedling-day', name: '树苗交换日', location: 'park', season: 'spring', window: [10, 17], activities: ['plant', 'water', 'talk'], reward: 'seed' },
    { id: 'lantern-evening', name: '河畔灯会', location: 'square', season: 'summer', window: [18, 22], activities: ['talk', 'observe', 'event'], reward: 'relationship' },
    { id: 'harvest-fair', name: '收获小庆典', location: 'townhall', season: 'autumn', window: [10, 18], activities: ['trade', 'event', 'talk'], reward: 'coin' },
  ];
  // A compact interaction catalog groups map affordances by the action labels
  // that an AI chooser or input layer can reason about. Each entry keeps the
  // canonical item reference; this is an index, not a second mutable state.
  const interactionCatalog = Object.create(null);
  for (const item of interactables) {
    for (const capability of item.capabilities) {
      if (!interactionCatalog[capability.action]) interactionCatalog[capability.action] = [];
      interactionCatalog[capability.action].push({ item, capability });
    }
  }

  // A small, data-only daily rhythm gives sandbox consumers useful context
  // without prescribing a resident's route or activity. The server remains the
  // authority for decisions, time, inventory, and saved state.
  const activityWindows = [
    { id: 'dawn-forage', name: '晨光采集', hours: [5, 9], actions: ['gather', 'observe'], regions: ['north-meadow', 'east-orchard'] },
    { id: 'market-morning', name: '早市往来', hours: [8, 12], actions: ['buy', 'sell', 'trade', 'talk'], locations: ['market', 'bakery', 'square'] },
    { id: 'midday-work', name: '午间劳作', hours: [9, 16], actions: ['plant', 'water', 'craft', 'teach', 'repair'], locations: ['park', 'workshop', 'school'] },
    { id: 'golden-hour', name: '金色散步', hours: [16, 20], actions: ['fish', 'rest', 'observe', 'talk'], locations: ['river', 'park', 'square', 'cafe'] },
    { id: 'evening-home', name: '晚餐与邻聚', hours: [18, 23], actions: ['cook', 'drink', 'talk', 'rest'], locations: ['homes', 'cafe', 'square'] },
  ];

  // Static discovery hints describe optional world rules for a future UI. They
  // intentionally do not turn resources into a fixed sequence or mutate tiles.
  const discoveryRules = {
    interactableIndex: 'interactableIndex',
    accessIndex: 'interactableAccessIndex',
    actions: 'interactablesByAction',
    seasonalForage: true,
    weatherSensitiveFishing: true,
    bridgeOnlyWaterTraversal: true,
    rule: 'choose any reachable affordance; validate distance, tools, time, weather, and save state server-side',
  };

  const sandbox = {
    version: 2,
    rules: {
      dayMinutes: 24 * 60,
      seasonDays: 28,
      interactionRange: 1,
      regrowDays: 2,
      energyCosts: { walk: 0, forage: 3, fish: 5, chop: 8, mine: 10, till: 4, plant: 2, water: 1, craft: 6 },
      toolRequirements: { chop: 'axe', mine: 'pickaxe', till: 'hoe', water: 'watering-can', fish: 'rod' },
      weatherModifiers: { '小雨': { water: 0, forage: 1 }, '雷雨': { fish: 1, outdoor: -2 }, '大风': { forage: 1 }, '雪': { outdoor: -4 }, '雾': { outdoor: -1 } },
    },
    locationProfiles,
    regions,
    items,
    recipes,
    seasons,
    crops: cropRules,
    tools,
    economy,
    relationshipRules,
    buildingRules,
    exploration,
    events: eventTemplates,
    interactionCatalog,
    activityMotion,
    activityWindows,
    discoveryRules,
  };

  // Keep a callable integrity check beside the query API. It is useful in
  // development and smoke tests, while remaining opt-in for the renderer.
  const validate = () => {
    const errors = [];
    const locationIds = Object.keys(anchors);
    const knownTiles = new Set(Object.keys(tileMetadata));
    const inBounds = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < cols && y < rows;
    const coordKey = (point) => point && `${point.x},${point.y}`;
    const pointValid = (point) => point && Number.isInteger(point.x) && Number.isInteger(point.y);
    const add = (message) => { if (!errors.includes(message)) errors.push(message); };
    const labelHints = renderHints.labels;
    if (!labelHints?.building || labelHints.building.anchor !== 'above-roof'
      || !Number.isFinite(labelHints.building.fontPx) || labelHints.building.fontPx < 12
      || typeof labelHints.building.background !== 'string' || !labelHints.building.background.includes('rgba')) {
      add('building labels must be readable, backed, and placed above roofs');
    }
    if (!labelHints?.resident || labelHints.resident.content !== 'name-only'
      || !Number.isFinite(labelHints.resident.fontPx) || labelHints.resident.fontPx < 11) {
      add('resident labels must use readable name-only content');
    }
    if (labelHints?.residentGoal?.visibility !== 'selected-only') add('resident goal labels must be selected-only');
    if (labelHints?.collision?.strategy !== 'vertical-stack' || !Number.isFinite(labelHints.collision.gapPx)
      || labelHints.collision.gapPx < 3 || !Number.isInteger(labelHints.collision.searchStepPx)
      || labelHints.collision.searchStepPx <= 0 || !Number.isInteger(labelHints.collision.maxSearchSteps)
      || labelHints.collision.maxSearchSteps < 1) add('label collision hints must define a bounded vertical stack');
    if (tiles.length !== rows || tiles.some((row) => !Array.isArray(row) || row.length !== cols)) add('tile grid dimensions do not match map dimensions');
    if (tileVariants.length !== rows || tileVariants.some((row) => !Array.isArray(row) || row.length !== cols)) add('tile variant grid dimensions do not match map dimensions');
    if (autotileMasks.length !== rows || autotileMasks.some((row) => !Array.isArray(row) || row.length !== cols)) add('autotile mask grid dimensions do not match map dimensions');
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
      const mask = autotileMasks[y]?.[x];
      if (!Number.isInteger(mask) || mask < 0 || mask > 15) add(`invalid autotile mask at ${x},${y}`);
      const group = autotileGroups[tiles[y]?.[x]];
      if (group) {
        const neighbors = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]];
        for (const [dx, dy, bit] of neighbors) {
          const nx = x + dx;
          const ny = y + dy;
          const expected = ny >= 0 && ny < rows && nx >= 0 && nx < cols && autotileGroups[tiles[ny]?.[nx]] === group;
          if (((mask & bit) !== 0) !== expected) add(`autotile mask mismatch at ${x},${y}`);
        }
      } else if (mask !== 0) add(`non-autotile tile has a mask at ${x},${y}`);
    }
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
      if (!knownTiles.has(tiles[y]?.[x])) add(`unknown tile ${tiles[y]?.[x]} at ${x},${y}`);
      const tile = tiles[y]?.[x];
      const variantCount = tileVariantCounts[tile] || 1;
      const variant = tileVariants[y]?.[x];
      if (!Number.isInteger(variant) || variant < 0 || variant >= variantCount) add(`invalid tile variant at ${x},${y}`);
    }
    if (Object.keys(tileMetadata).some((tile) => !Object.prototype.hasOwnProperty.call(tileLegend, tile))
      || Object.keys(tileLegend).some((tile) => !Object.prototype.hasOwnProperty.call(tileMetadata, tile))) add('tile legend and metadata symbols do not match');
    if (!Array.isArray(renderHints.visualDepth?.layers) || new Set(renderHints.visualDepth.layers).size !== renderHints.visualDepth.layers.length
      || renderHints.visualDepth.layers.length < 4 || renderHints.visualDepth.sort !== 'world-y-then-layer') add('visual depth hints must define a unique painter layer order');
    for (const decoration of decorations) {
      if (!decoration.depth || !renderHints.visualDepth.layers.includes(decoration.depth.layer)
        || !Number.isFinite(decoration.depth.sortY)) add(`decoration ${decoration.id} has invalid visual depth`);
      const shadow = decoration.depth?.shadow;
      if (shadow && (![shadow.x, shadow.y, shadow.rx, shadow.ry, shadow.alpha].every(Number.isFinite)
        || shadow.rx <= 0 || shadow.ry <= 0 || shadow.alpha < 0 || shadow.alpha > 1)) add(`decoration ${decoration.id} has invalid shadow hint`);
    }
    const buildingIds = buildings.map((building) => building.id);
    const anchorIds = Object.keys(anchors);
    const indexedBuildingIds = Object.keys(buildingById);
    if (indexedBuildingIds.length !== buildings.length
      || indexedBuildingIds.some((id, index) => id !== buildingIds[index])) add('building ID index has unexpected entries or declaration order');
    for (const id of indexedBuildingIds) {
      if (!buildingIds.includes(id) || buildingById[id]?.id !== id) add(`building ID index has unexpected key ${id}`);
    }
    const expectedBuildingTiles = Object.create(null);
    const expectedBuildingDoors = Object.create(null);
    const expectedBuildingAccess = Object.create(null);
    for (const building of buildings) {
      if (!building || typeof building.id !== 'string') continue;
      if (building && Number.isInteger(building.x) && Number.isInteger(building.y)
        && Number.isInteger(building.w) && Number.isInteger(building.h)
        && building.w > 0 && building.h > 0) {
        for (let y = building.y; y < building.y + building.h; y += 1) for (let x = building.x; x < building.x + building.w; x += 1) {
          const key = `${x},${y}`;
          if (expectedBuildingTiles[key] && expectedBuildingTiles[key] !== building) add(`building footprints overlap at ${key}`);
          expectedBuildingTiles[key] = building;
        }
      }
      if (building.door && Number.isInteger(building.door.x) && Number.isInteger(building.door.y)) {
        const key = coordKey(building.door);
        if (expectedBuildingDoors[key] && expectedBuildingDoors[key] !== building) add(`building doors overlap at ${key}`);
        expectedBuildingDoors[key] = building;
      }
      if (building.entry?.access && Number.isInteger(building.entry.access.x) && Number.isInteger(building.entry.access.y)) {
        const key = coordKey(building.entry.access);
        if (expectedBuildingAccess[key] && expectedBuildingAccess[key] !== building) add(`building access tiles overlap at ${key}`);
        expectedBuildingAccess[key] = building;
      }
    }
    for (const [name, actual, expected] of [
      ['footprint', buildingTileIndex, expectedBuildingTiles],
      ['door', buildingDoorIndex, expectedBuildingDoors],
      ['access', buildingAccessIndex, expectedBuildingAccess],
    ]) {
      const expectedKeys = Object.keys(expected);
      const actualKeys = Object.keys(actual);
      if (actualKeys.length !== expectedKeys.length || actualKeys.some((key, index) => key !== expectedKeys[index])) {
        add(`building ${name} index has unexpected entries or declaration order`);
      }
      for (const key of new Set([...actualKeys, ...expectedKeys])) {
        if (actual[key] !== expected[key]) add(`building ${name} index mismatch at ${key}`);
      }
    }
    if (serverLocationIds.length !== locationIds.length
      || serverLocationIds.some((id, index) => id !== locationIds[index])) add('map location IDs do not match server.js order');
    if (buildings.length !== locationIds.length || new Set(buildingIds).size !== buildings.length
      || buildingIds.some((id) => !Object.prototype.hasOwnProperty.call(anchors, id))
      || locationIds.some((id) => !buildingById[id])) add('building and anchor IDs do not match exactly');
    if (anchorIds.length !== serverLocationIds.length
      || serverLocationIds.some((id, index) => anchorIds[index] !== id)) add('anchor IDs do not match server.js order exactly');
    for (const [id, anchor] of Object.entries(anchors)) {
      if (!inBounds(anchor.x, anchor.y)) add(`anchor ${id} is out of bounds`);
      else if (!mapQueries.isWalkable(anchor.x, anchor.y)) add(`anchor ${id} is not walkable`);
      if (!(locationPathIndex[id] || []).length || !(pathStepIndex[coordKey(anchor)] || []).some((entry) => (locationPathIndex[id] || []).includes(entry.pathId))) {
        add(`anchor ${id} is not connected to a path`);
      }
    }
    // Local anchor/path membership does not prove the whole town network is
    // connected: a missing bridge or broken junction can strand a district.
    // Validate every directed location pair against the composed route used by
    // residents, including endpoints and every step's walkability/adjacency.
    // Every authored road/boardwalk segment should belong to the same town
    // network; pairwise location routes alone can miss isolated exploration spurs.
    const allPathTileKeys = Object.keys(pathTileIndex);
    if (allPathTileKeys.length) {
      const reachedPathTiles = new Set([allPathTileKeys[0]]);
      const pendingPathTiles = [allPathTileKeys[0]];
      for (let index = 0; index < pendingPathTiles.length; index += 1) {
        const [x, y] = pendingPathTiles[index].split(',').map(Number);
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          const key = `${nx},${ny}`;
          if (pathTileIndex[key] && !reachedPathTiles.has(key)) {
            reachedPathTiles.add(key);
            pendingPathTiles.push(key);
          }
        }
      }
      if (reachedPathTiles.size !== allPathTileKeys.length) add(`road network has ${allPathTileKeys.length - reachedPathTiles.size} disconnected path tiles`);
    }
    for (const from of locationIds) for (const to of locationIds) {
      if (from === to) continue;
      const motion = routeMotionByKey[`${from}:${to}`];
      if (!motion) {
        add(`location route ${from} to ${to} is missing`);
        continue;
      }
      const start = motion.steps[0];
      const end = motion.steps.at(-1);
      if (!start || start.x !== anchors[from].x || start.y !== anchors[from].y
        || !end || end.x !== anchors[to].x || end.y !== anchors[to].y) {
        add(`location route ${from} to ${to} has invalid endpoints`);
      }
      for (let index = 0; index < motion.steps.length; index += 1) {
        const step = motion.steps[index];
        if (!inBounds(step.x, step.y) || !mapQueries.isWalkable(step.x, step.y)) {
          add(`location route ${from} to ${to} crosses blocked tile ${step.x},${step.y}`);
        }
        const previous = motion.steps[index - 1];
        if (previous && Math.abs(step.x - previous.x) + Math.abs(step.y - previous.y) !== 1) {
          add(`location route ${from} to ${to} has a non-adjacent step`);
        }
      }
    }
    let routeSegmentIndexEntries = 0;
    const expectedRouteIds = [];
    for (const from of locationIds) for (const to of locationIds) {
      if (from !== to) expectedRouteIds.push(`${from}:${to}`);
    }
    const expectedRouteIdSet = new Set(expectedRouteIds);
    for (const [name, index] of [['motion', routeMotionByKey], ['segment', routeSegmentByKey], ['segment tile', routeSegmentIndex]]) {
      const actualIds = Object.keys(index);
      if (actualIds.length !== expectedRouteIds.length || actualIds.some((id, index) => id !== expectedRouteIds[index])) {
        add(`location route ${name} index has unexpected entries or declaration order`);
      }
    }
    for (const routeId of Object.keys(routeMotionByKey)) {
      if (!expectedRouteIdSet.has(routeId)) add(`location route ${routeId} has an unexpected motion directory`);
    }
    for (const routeId of Object.keys(routeSegmentByKey)) {
      if (!expectedRouteIdSet.has(routeId)) add(`location route ${routeId} has an unexpected segment directory`);
    }
    for (const routeId of Object.keys(routeSegmentIndex)) {
      if (!expectedRouteIdSet.has(routeId)) add(`location route ${routeId} has an unexpected segment tile index`);
    }
    for (const from of locationIds) for (const to of locationIds) {
      if (from === to) continue;
      const routeId = `${from}:${to}`;
      const motion = routeMotionByKey[routeId];
      const entries = routeSegmentByKey[routeId];
      const indexed = routeSegmentIndex[routeId];
      if (!motion || !Array.isArray(entries) || !indexed) {
        add(`location route ${routeId} has an incomplete segment index`);
        continue;
      }
      if (entries.length !== motion.segments.length) add(`location route ${routeId} segment count does not match motion`);
      const expectedByTile = new Map();
      const expectedMembershipByTile = new Map();
      const indexedMembershipByTile = new Map(Object.entries(indexed).map(([key, bucket]) => [key, new Set(Array.isArray(bucket) ? bucket : [])]));
      const entrySet = new Set(entries);
      for (let index = 0; index < entries.length; index += 1) {
        const entry = entries[index];
        const segment = motion.segments[index];
        if (!entry || entry.routeId !== routeId || entry.index !== index || entry.segment !== segment
          || entry.from !== motion.steps[segment?.startIndex] || entry.to !== motion.steps[segment?.endIndex]
          || entry.previous !== (entries[index - 1] || null) || entry.next !== (entries[index + 1] || null)) {
          add(`location route ${routeId} segment ${index} has inconsistent canonical links`);
        }
        if (!segment) continue;
        for (let stepIndex = segment.startIndex; stepIndex <= segment.endIndex; stepIndex += 1) {
          const step = motion.steps[stepIndex];
          if (!step) continue;
          const key = `${step.x},${step.y}`;
          if (!expectedByTile.has(key)) {
            expectedByTile.set(key, []);
            expectedMembershipByTile.set(key, new Set());
          }
          expectedByTile.get(key).push(entry);
          expectedMembershipByTile.get(key).add(entry);
          const indexedMembership = indexedMembershipByTile.get(key);
          if (!indexedMembership?.has(entry)) add(`location route ${routeId} segment ${index} is missing tile index ${step.x},${step.y}`);
        }
      }
      for (const [key, bucket] of Object.entries(indexed)) {
        const [x, y] = key.split(',').map(Number);
        if (!inBounds(x, y) || !Array.isArray(bucket)) {
          add(`location route ${routeId} has an invalid segment tile index ${key}`);
          continue;
        }
        routeSegmentIndexEntries += bucket.length;
        const expected = expectedByTile.get(key) || [];
        const expectedMembership = expectedMembershipByTile.get(key);
        if (bucket.length !== expected.length || bucket.some((entry, index) => entry !== expected[index])) {
          add(`location route ${routeId} segment tile index ${key} has incorrect membership or order`);
        }
        for (const entry of bucket) {
          if (!entrySet.has(entry) || !expectedMembership?.has(entry)) {
            add(`location route ${routeId} has an unexpected segment tile index ${key}`);
          }
        }
      }
      for (const key of expectedByTile.keys()) {
        if (!Object.hasOwn(indexed, key)) add(`location route ${routeId} is missing segment tile index ${key}`);
      }
    }
    for (const building of buildings) {
      const door = building?.door;
      const entry = building?.entry;
      const access = entry?.access;
      const pointValid = (point) => point && Number.isInteger(point.x) && Number.isInteger(point.y);
      if (!pointValid(door) || !pointValid(access)) {
        add(`building ${building?.id || '(unknown)'} has invalid door or access coordinates`);
        continue;
      }
      const footprintShapeValid = Number.isInteger(building.x) && Number.isInteger(building.y)
        && Number.isInteger(building.w) && Number.isInteger(building.h) && building.w > 0 && building.h > 0;
      if (!footprintShapeValid) {
        add(`building ${building.id} has invalid footprint dimensions`);
        continue;
      }
      const footprintValid = inBounds(building.x, building.y) && inBounds(building.x + building.w - 1, building.y + building.h - 1);
      if (!footprintValid) {
        add(`building ${building.id} footprint is out of bounds`);
        continue;
      }
      for (let y = building.y; y < building.y + building.h; y += 1) for (let x = building.x; x < building.x + building.w; x += 1) {
        if (tiles[y]?.[x] !== 'h') add(`building ${building.id} footprint is not solid at ${x},${y}`);
      }
      if (!inBounds(door.x, door.y) || door.x < building.x || door.x >= building.x + building.w || door.y < building.y || door.y >= building.y + building.h) add(`building door ${building.id} is outside its footprint`);
      if (tiles[door.y]?.[door.x] !== 'h') add(`building door ${building.id} is not solid`);
      if (!inBounds(access.x, access.y)) add(`building access ${building.id} is out of bounds`);
      if (Math.abs(door.x - access.x) + Math.abs(door.y - access.y) !== 1) add(`building access ${building.id} is not adjacent to its door`);
      const expectedFacing = Math.abs(access.x - door.x) > Math.abs(access.y - door.y)
        ? (access.x < door.x ? 'left' : 'right')
        : (access.y < door.y ? 'up' : 'down');
      if (entry.facing !== expectedFacing) add(`building ${building.id} entry facing does not point outward`);
      if (tiles[access.y]?.[access.x] !== 'r') add(`building access ${building.id} is not on a road`);
      if (!(pathTileIndex[coordKey(access)] || []).some((candidate) => candidate.pathId === `${building.id}-doorstep`)) add(`building access ${building.id} has no doorstep path`);
    }
    const indexedPathTileIds = Object.keys(pathTilesById);
    if (indexedPathTileIds.length !== paths.length
      || indexedPathTileIds.some((id, index) => id !== paths[index]?.id)) add('path tile ID index has unexpected entries or declaration order');
    const expectedPathTilesById = new Map(paths.map((path) => [path.id, new Map()]));
    for (const path of paths) {
      const expectedTiles = expectedPathTilesById.get(path.id);
      for (const step of pathStepsById[path.id] || []) expectedTiles.set(coordKey(step), step);
    }
    const expectedPathTilesByKey = new Map();
    let expectedGlobalOrder = 0;
    for (const path of paths) {
      const indexedTiles = pathTilesById[path.id] || [];
      const expectedTiles = expectedPathTilesById.get(path.id);
      if (indexedTiles.length !== expectedTiles.size) add(`path ${path.id} tile index has incorrect coverage`);
      const indexedKeys = new Set();
      for (const entry of indexedTiles) {
        const key = coordKey(entry);
        if (indexedKeys.has(key) || !expectedTiles.has(key) || entry.path !== path || entry.pathId !== path.id
          || entry.x !== expectedTiles.get(key)?.x || entry.y !== expectedTiles.get(key)?.y || entry.order !== expectedGlobalOrder) {
          add(`path ${path.id} tile index has an invalid entry at ${key}`);
        }
        indexedKeys.add(key);
        expectedGlobalOrder += 1;
        if (!expectedPathTilesByKey.has(key)) expectedPathTilesByKey.set(key, []);
        expectedPathTilesByKey.get(key).push(entry);
      }
      if (indexedKeys.size !== expectedTiles.size || [...expectedTiles.keys()].some((key) => !indexedKeys.has(key))) {
        add(`path ${path.id} tile index is incomplete`);
      }
    }
    const indexedPathTileKeys = Object.keys(pathTileIndex);
    const expectedPathTileKeys = [...expectedPathTilesByKey.keys()];
    if (indexedPathTileKeys.length !== expectedPathTileKeys.length
      || indexedPathTileKeys.some((key, index) => key !== expectedPathTileKeys[index])) add('path tile index has unexpected keys or declaration order');
    for (const key of new Set([...indexedPathTileKeys, ...expectedPathTileKeys])) {
      const actual = pathTileIndex[key] || [];
      const expected = expectedPathTilesByKey.get(key) || [];
      if (actual.length !== expected.length || actual.some((entry, index) => entry !== expected[index])) {
        add(`path tile index ${key} has incorrect membership or order`);
      }
    }
    const expectedPathRows = Array.from({ length: rows }, () => []);
    for (const path of paths) for (const entry of pathTilesById[path.id] || []) expectedPathRows[entry.y]?.push(entry);
    for (const row of expectedPathRows) row.sort((a, b) => a.x - b.x || a.order - b.order);
    if (pathTilesByRow.length !== rows || expectedPathRows.some((expected, y) => {
      const actual = pathTilesByRow[y] || [];
      return actual.length !== expected.length || actual.some((entry, index) => entry !== expected[index]);
    })) add('path tile row index has incorrect membership or order');
    const indexedStepPathIds = Object.keys(pathStepsById);
    if (indexedStepPathIds.length !== paths.length
      || indexedStepPathIds.some((id, index) => id !== paths[index]?.id)) add('path traversal ID index has unexpected entries or declaration order');
    const expectedPathStepsByKey = new Map();
    for (const path of paths) {
      const expectedSteps = [];
      for (let segment = 0; segment < path.nodes.length - 1; segment += 1) {
        const [x1, y1] = path.nodes[segment];
        const [x2, y2] = path.nodes[segment + 1];
        const dx = Math.sign(x2 - x1);
        const dy = Math.sign(y2 - y1);
        const distance = Math.abs(x2 - x1) + Math.abs(y2 - y1);
        for (let step = 0; step < distance; step += 1) expectedSteps.push({ x: x1 + dx * step, y: y1 + dy * step });
      }
      const [lastX, lastY] = path.nodes.at(-1) || [];
      if (Number.isInteger(lastX) && Number.isInteger(lastY)) expectedSteps.push({ x: lastX, y: lastY });
      const actualSteps = pathStepsById[path.id] || [];
      if (actualSteps.length !== expectedSteps.length || actualSteps.some((step, index) =>
        step.x !== expectedSteps[index]?.x || step.y !== expectedSteps[index]?.y)) {
        add(`path ${path.id} traversal index has incorrect coverage or order`);
      }
      expectedSteps.forEach((step, index) => {
        const key = coordKey(step);
        if (!expectedPathStepsByKey.has(key)) expectedPathStepsByKey.set(key, []);
        expectedPathStepsByKey.get(key).push({ pathId: path.id, index, step: actualSteps[index] });
      });
    }
    const indexedStepKeys = Object.keys(pathStepIndex);
    const expectedStepKeys = [...expectedPathStepsByKey.keys()];
    if (indexedStepKeys.length !== expectedStepKeys.length
      || indexedStepKeys.some((key, index) => key !== expectedStepKeys[index])) add('path traversal tile index has unexpected keys or declaration order');
    for (const key of new Set([...indexedStepKeys, ...expectedStepKeys])) {
      const actual = pathStepIndex[key] || [];
      const expected = expectedPathStepsByKey.get(key) || [];
      if (actual.length !== expected.length || actual.some((entry, index) => {
        const target = expected[index];
        const steps = pathStepsById[target?.pathId] || [];
        return !target || entry.pathId !== target.pathId || entry.index !== target.index || entry.step !== target.step
          || entry.previous !== (steps[target.index - 1] || null) || entry.next !== (steps[target.index + 1] || null);
      })) add(`path traversal tile index ${key} has incorrect membership or order`);
    }
    const indexedPathDistanceIds = Object.keys(pathDistanceById);
    const indexedPathSegmentIds = Object.keys(pathSegmentsById);
    const indexedPathMotionIds = Object.keys(pathMotionById);
    for (const [name, ids] of [['distance', indexedPathDistanceIds], ['segment', indexedPathSegmentIds], ['motion', indexedPathMotionIds]]) {
      if (ids.length !== paths.length || ids.some((id, index) => id !== paths[index]?.id)) {
        add(`path ${name} index has unexpected entries or declaration order`);
      }
    }
    for (const path of paths) {
      const steps = pathStepsById[path.id] || [];
      const expectedDistance = Math.max(0, steps.length - 1);
      const segments = pathSegmentsById[path.id] || [];
      if (pathDistanceById[path.id] !== expectedDistance) add(`path ${path.id} has an incorrect indexed distance`);
      let expectedSegments = [];
      for (let index = 0; index < steps.length - 1; index += 1) {
        const current = steps[index];
        const next = steps[index + 1];
        const direction = next.x < current.x ? 'left' : next.x > current.x ? 'right' : next.y < current.y ? 'up' : 'down';
        const previous = expectedSegments.at(-1);
        if (previous && previous.direction === direction && previous.endIndex === index) {
          previous.endIndex += 1;
          previous.to = { x: next.x, y: next.y };
          previous.distance += 1;
        } else {
          expectedSegments.push({ index: expectedSegments.length, from: { x: current.x, y: current.y }, to: { x: next.x, y: next.y }, direction, startIndex: index, endIndex: index + 1, distance: 1 });
        }
      }
      if (segments.length !== expectedSegments.length || segments.some((segment, index) => {
        const expected = expectedSegments[index];
        return !expected || segment.index !== expected.index || segment.direction !== expected.direction
          || segment.startIndex !== expected.startIndex || segment.endIndex !== expected.endIndex || segment.distance !== expected.distance
          || segment.from?.x !== expected.from.x || segment.from?.y !== expected.from.y
          || segment.to?.x !== expected.to.x || segment.to?.y !== expected.to.y;
      })) add(`path ${path.id} segment index has incorrect coverage, order, or geometry`);
      const motion = pathMotionById[path.id];
      if (!motion || motion.id !== path.id || motion.distance !== expectedDistance
        || motion.steps !== steps || motion.segments !== segments) add(`path ${path.id} motion index does not match canonical traversal`);
    }
    for (const index of [pathDistanceById, pathSegmentsById, pathMotionById]) {
      for (const id of Object.keys(index)) if (!paths.some((path) => path.id === id)) add(`path derived index has unexpected key ${id}`);
    }
    const indexedPathIds = Object.keys(pathById);
    const indexedPathOrderIds = Object.keys(pathOrderById);
    if (indexedPathIds.length !== paths.length) add('path ID index has unexpected entries');
    if (indexedPathIds.some((id, index) => id !== paths[index]?.id)) add('path ID index has incorrect declaration order');
    if (indexedPathOrderIds.length !== paths.length) add('path order index has unexpected entries');
    if (indexedPathOrderIds.some((id, index) => id !== paths[index]?.id)) add('path order index has incorrect declaration order');
    for (let index = 0; index < paths.length; index += 1) {
      const path = paths[index];
      if (pathById[path.id] !== path) add(`path ${path.id} is missing from its ID index`);
      if (pathOrderById[path.id] !== index) add(`path ${path.id} has an incorrect indexed order`);
    }
    const declaredPathIds = new Set(paths.map((path) => path.id));
    for (const id of indexedPathIds) {
      if (!declaredPathIds.has(id) || pathById[id]?.id !== id) add(`path ID index has unexpected key ${id}`);
    }
    for (const id of indexedPathOrderIds) {
      if (!declaredPathIds.has(id) || !Number.isInteger(pathOrderById[id])) add(`path order index has unexpected key ${id}`);
    }
    for (const path of paths) {
      if (path.nodes.length < 2) add(`path ${path.id} has fewer than two nodes`);
      for (let i = 0; i < path.nodes.length; i += 1) {
        const [x, y] = path.nodes[i];
        if (!inBounds(x, y)) add(`path ${path.id} has out-of-bounds node ${x},${y}`);
        else if (!mapQueries.isWalkable(x, y)) add(`path ${path.id} has blocked node ${x},${y}`);
        if (i > 0) {
          const [px, py] = path.nodes[i - 1];
          if (px === x && py === y) add(`path ${path.id} has a zero-length segment`);
          if (px !== x && py !== y) add(`path ${path.id} has diagonal segment`);
        }
      }
      const steps = pathStepsById[path.id] || [];
      for (let i = 0; i < steps.length; i += 1) {
        const step = steps[i];
        if (!inBounds(step.x, step.y) || !mapQueries.isWalkable(step.x, step.y)) add(`path ${path.id} crosses blocked tile ${step.x},${step.y}`);
        if (!['r', 'b', 'p'].includes(tiles[step.y]?.[step.x])) add(`path ${path.id} has non-road surface at ${step.x},${step.y}`);
        if (i > 0 && Math.abs(step.x - steps[i - 1].x) + Math.abs(step.y - steps[i - 1].y) !== 1) add(`path ${path.id} has a non-adjacent traversal step`);
      }
    }
    const expectedCrossings = [
      { id: 'north-wood-bridge', name: '北木桥', bounds: { x: 39, y: 11, w: 9, h: 3 }, west: { x: 38, y: 12 }, east: { x: 48, y: 12 }, path: 'river-crossing-north' },
      { id: 'village-wood-bridge', name: '村中木桥', bounds: { x: 39, y: 20, w: 9, h: 3 }, west: { x: 38, y: 21 }, east: { x: 48, y: 21 }, path: 'river-crossing-middle' },
      { id: 'south-wood-bridge', name: '南木桥', bounds: { x: 39, y: 34, w: 9, h: 3 }, west: { x: 38, y: 35 }, east: { x: 48, y: 35 }, path: 'river-crossing-south' },
    ];
    const expectedCrossingIds = expectedCrossings.map((crossing) => crossing.id);
    if (crossings.length !== expectedCrossingIds.length
      || crossings.some((crossing, index) => crossing?.id !== expectedCrossingIds[index])) {
      add('crossing IDs do not match the canonical bridge order');
    }
    const crossingIds = new Set();
    for (const [crossingIndex, crossing] of crossings.entries()) {
      const expected = expectedCrossings[crossingIndex];
      const crossingId = typeof crossing?.id === 'string' && crossing.id ? crossing.id : '(unknown)';
      if (crossingIds.has(crossingId)) add(`crossing ${crossingId} has a duplicate ID`);
      crossingIds.add(crossingId);
      if (typeof crossing?.name !== 'string' || !crossing.name.trim()) add(`crossing ${crossingId} has no name`);
      if (expected && (crossing?.name !== expected.name || crossing?.path !== expected.path
        || crossing?.bounds?.x !== expected.bounds.x || crossing?.bounds?.y !== expected.bounds.y
        || crossing?.bounds?.w !== expected.bounds.w || crossing?.bounds?.h !== expected.bounds.h
        || crossing?.west?.x !== expected.west.x || crossing?.west?.y !== expected.west.y
        || crossing?.east?.x !== expected.east.x || crossing?.east?.y !== expected.east.y)) {
        add(`crossing ${crossingId} does not match its canonical bridge definition`);
      }
      const bounds = crossing?.bounds;
      const west = crossing?.west;
      const east = crossing?.east;
      const boundsShapeValid = bounds && Number.isInteger(bounds.x) && Number.isInteger(bounds.y)
        && Number.isInteger(bounds.w) && Number.isInteger(bounds.h) && bounds.w > 0 && bounds.h > 0;
      const boundsValid = boundsShapeValid
        && inBounds(bounds.x, bounds.y)
        && inBounds(bounds.x + bounds.w - 1, bounds.y + bounds.h - 1);
      if (!boundsValid) add(`crossing ${crossing?.id || '(unknown)'} bounds are out of bounds`);
      const westValid = pointValid(west);
      const eastValid = pointValid(east);
      if (!westValid || !eastValid || !inBounds(west.x, west.y) || !inBounds(east.x, east.y)) {
        add(`crossing ${crossing?.id || '(unknown)'} has an out-of-bounds bank access`);
      }
      const crossingTiles = [];
      if (boundsValid) {
        const walkwayY = bounds.y + Math.floor(bounds.h / 2);
        for (let x = bounds.x; x < bounds.x + bounds.w; x += 1) {
          const key = `${x},${walkwayY}`;
          crossingTiles.push(key);
          if (tiles[walkwayY]?.[x] !== 'b') add(`crossing ${crossing.id} has a non-bridge tile at ${x},${walkwayY}`);
        }
        for (let y = bounds.y; y < bounds.y + bounds.h; y += 1) for (let x = bounds.x; x < bounds.x + bounds.w; x += 1) {
          if (tiles[y]?.[x] !== 'b') add(`crossing ${crossing.id} has a non-bridge tile at ${x},${y}`);
        }
      }
      const crossingPath = crossing?.path;
      const path = pathById[crossingPath];
      if (!path) add(`crossing ${crossing?.id || '(unknown)'} references an unknown path`);
      const crossingSteps = new Set((pathStepsById[crossingPath] || []).map((step) => `${step.x},${step.y}`));
      for (const key of crossingTiles) if (!crossingSteps.has(key)) add(`crossing ${crossing.id} is not fully covered by its path`);
      if (westValid && eastValid
        && (!crossingSteps.has(`${west.x},${west.y}`) || !crossingSteps.has(`${east.x},${east.y}`))) {
        add(`crossing ${crossing?.id || '(unknown)'} path does not reach both banks`);
      }
      if (westValid && eastValid && (!mapQueries.isWalkable(west.x, west.y) || !mapQueries.isWalkable(east.x, east.y))) {
        add(`crossing ${crossing?.id || '(unknown)'} bank access is blocked`);
      }
    }
    if (!Array.isArray(waterway.centerline) || waterway.centerline.length !== rows) add('waterway centerline does not cover every row');
    for (const center of waterway.centerline || []) {
      if (!inBounds(center.x, center.y)) add(`waterway centerline is out of bounds at ${center.x},${center.y}`);
      if (tiles[center.y]?.[center.x] !== 'w' && tiles[center.y]?.[center.x] !== 'b') add(`waterway centerline does not match water at ${center.x},${center.y}`);
      const shoreline = waterway.shorelineIndex[`${center.x - 3},${center.y}`];
      const opposite = waterway.shorelineIndex[`${center.x + 3},${center.y}`];
      if (!shoreline || !opposite) add(`waterway shoreline is missing at ${center.x},${center.y}`);
    }
    for (const plot of farmPlots) {
      if (!inBounds(plot.gate.x, plot.gate.y) || tiles[plot.gate.y]?.[plot.gate.x] !== 'r') add(`farm plot ${plot.id} gate is not a road tile`);
      if (!(pathTileIndex[coordKey(plot.gate)] || []).some((candidate) => candidate.pathId === plot.accessPath)) add(`farm plot ${plot.id} has no access path`);
    }
    for (const item of interactables) {
      const distance = Math.abs(item.x - item.access.x) + Math.abs(item.y - item.access.y);
      if (!inBounds(item.x, item.y) || !inBounds(item.access.x, item.access.y)) add(`interactable ${item.id} is out of bounds`);
      if (!mapQueries.isWalkable(item.access.x, item.access.y)) add(`interactable ${item.id} access is blocked`);
      if (distance > 1) add(`interactable ${item.id} is not adjacent to access`);
      if (!locationIds.includes(item.location)) add(`interactable ${item.id} has unknown location ${item.location}`);
      if (!pathById[item.path] || !(pathTileIndex[coordKey(item.access)] || []).some((candidate) => candidate.pathId === item.path)) add(`interactable ${item.id} access is not on its path`);
      for (const capability of item.capabilities || []) {
        if (!capability.motion || !Number.isFinite(capability.motion.loopMs) || capability.motion.loopMs <= 0
          || !Number.isInteger(capability.motion.frames) || capability.motion.frames < 2) add(`interactable ${item.id} action ${capability.action} has invalid motion`);
      }
    }
    const interactableIds = new Set();
    const expectedInteractablesByLocation = Object.create(null);
    for (const id of locationIds) expectedInteractablesByLocation[id] = [];
    for (const item of interactables) {
      if (expectedInteractablesByLocation[item.location]) expectedInteractablesByLocation[item.location].push(item);
    }
    const directoryLocationIds = Object.keys(locationDirectory);
    if (directoryLocationIds.length !== locationIds.length
      || directoryLocationIds.some((id, index) => id !== locationIds[index])) add('location directory IDs do not match anchor order');
    for (const id of new Set([...directoryLocationIds, ...locationIds])) {
      const directory = locationDirectory[id];
      const expectedItems = expectedInteractablesByLocation[id] || [];
      if (!directory || directory.id !== id || directory.name !== buildingById[id]?.name
        || directory.anchor !== anchors[id] || directory.building !== buildingById[id]
        || directory.entry !== buildingById[id]?.entry || directory.paths !== (locationPathIndex[id] || [])) {
        add(`location directory ${id} does not reference its canonical anchor/building/entry/paths`);
        continue;
      }
      if (!Array.isArray(directory.interactables) || directory.interactables.length !== expectedItems.length
        || directory.interactables.some((item, index) => item !== expectedItems[index])) {
        add(`location directory ${id} has incorrect interactable membership or order`);
      }
    }
    const expectedLocationAnchorIndex = Object.create(null);
    for (const id of locationIds) {
      const key = coordKey(anchors[id]);
      if (!expectedLocationAnchorIndex[key]) expectedLocationAnchorIndex[key] = [];
      expectedLocationAnchorIndex[key].push(locationDirectory[id]);
    }
    for (const key of new Set([...Object.keys(locationAnchorIndex), ...Object.keys(expectedLocationAnchorIndex)])) {
      const expected = expectedLocationAnchorIndex[key] || [];
      const indexed = locationAnchorIndex[key] || [];
      if (indexed.length !== expected.length || indexed.some((directory, index) => directory !== expected[index])) {
        add(`location anchor index mismatch at ${key}`);
      }
    }
    const profileIds = Object.keys(locationProfiles);
    if (profileIds.length !== serverLocationIds.length
      || profileIds.some((id, index) => id !== serverLocationIds[index])) add('location profile IDs do not match server.js order');
    for (const id of new Set([...profileIds, ...serverLocationIds])) {
      const profile = locationProfiles[id];
      if (!profile || typeof profile.mood !== 'string' || !profile.mood.trim()
        || !Array.isArray(profile.activities) || !profile.activities.length
        || Object.keys(profile.activities).length !== profile.activities.length
        || profile.activities.some((activity) => typeof activity !== 'string' || !activity.trim())
        || new Set(profile.activities).size !== profile.activities.length
        || !Array.isArray(profile.interactables)
        || !Array.isArray(profile.hours) || profile.hours.length !== 2
        || Object.keys(profile.hours).length !== profile.hours.length
        || !profile.hours.every(Number.isFinite)
        || profile.hours[0] < 0 || profile.hours[0] > 24
        || profile.hours[1] < 0 || profile.hours[1] > 24
        || profile.hours[0] > profile.hours[1]) add(`location profile ${id} has incomplete or invalid metadata`);
    }
    for (const item of interactables) {
      if (interactableIds.has(item.id)) add(`duplicate interactable ${item.id}`);
      interactableIds.add(item.id);
      if (interactableById[item.id] !== item) add(`interactable ${item.id} is missing from its ID index`);
    }
    const indexedInteractableIds = Object.keys(interactableById);
    if (indexedInteractableIds.length !== interactables.length) add('interactable ID index has unexpected entries');
    if (indexedInteractableIds.some((id, index) => id !== interactables[index]?.id)) add('interactable ID index has incorrect declaration order');
    for (const id of indexedInteractableIds) {
      if (!interactableIds.has(id) || interactableById[id]?.id !== id) add(`interactable ID index has unexpected key ${id}`);
    }
    for (const [locationId, profile] of Object.entries(locationProfiles)) {
      const rawIds = profile?.interactables;
      const ids = Array.isArray(rawIds) ? rawIds : [];
      const expectedItems = expectedInteractablesByLocation[locationId] || [];
      if (!Array.isArray(rawIds) || Object.keys(ids).length !== ids.length
        || ids.some((id) => typeof id !== 'string' || !id.trim())) {
        add(`location profile ${locationId} has invalid interactable IDs`);
      }
      if (new Set(ids).size !== ids.length) add(`location profile ${locationId} contains duplicate interactables`);
      const profileInteractableIds = new Set(ids);
      if (profileInteractableIds.size !== expectedItems.length
        || expectedItems.some((item) => !profileInteractableIds.has(item.id))) {
        add(`location profile ${locationId} has incorrect interactable membership`);
      }
      for (const item of expectedItems) {
        if (!profileInteractableIds.has(item.id)) add(`location profile ${locationId} is missing interactable ${item.id}`);
      }
      for (const id of ids) {
        const item = interactableById[id];
        if (!item || item.location !== locationId) add(`location profile ${locationId} references invalid interactable ${id}`);
      }
    }
    const districtIds = new Set();
    const expectedDistrictTiles = Object.create(null);
    const expectedDistrictLandmarks = Object.create(null);
    for (const district of districts) {
      if (districtIds.has(district.id)) add(`duplicate district ${district.id}`);
      districtIds.add(district.id);
      if (districtById[district.id] !== district) add(`district ${district.id} is missing from its ID index`);
      const bounds = district.bounds;
      const boundsValid = bounds && Number.isInteger(bounds.x) && Number.isInteger(bounds.y)
        && Number.isInteger(bounds.w) && Number.isInteger(bounds.h)
        && bounds.w > 0 && bounds.h > 0
        && inBounds(bounds.x, bounds.y)
        && inBounds(bounds.x + bounds.w - 1, bounds.y + bounds.h - 1);
      if (!boundsValid) add(`district ${district.id} has invalid bounds`);
      if (typeof district.name !== 'string' || !district.name.trim() || typeof district.tone !== 'string' || !district.tone.trim()
        || !Array.isArray(district.landmarks)) add(`district ${district.id} has incomplete metadata`);
      if (new Set(district.landmarks || []).size !== (district.landmarks || []).length) add(`district ${district.id} contains duplicate landmarks`);
      for (const landmarkId of district.landmarks || []) {
        if (!expectedDistrictLandmarks[landmarkId]) expectedDistrictLandmarks[landmarkId] = [];
        expectedDistrictLandmarks[landmarkId].push(district);
        if (!landmarkById[landmarkId] && !interactableById[landmarkId] && !buildingById[landmarkId]
          && !crossings.some((crossing) => crossing.id === landmarkId)) add(`district ${district.id} references unknown landmark ${landmarkId}`);
      }
      if (boundsValid) {
        for (let y = bounds.y; y < bounds.y + bounds.h; y += 1) for (let x = bounds.x; x < bounds.x + bounds.w; x += 1) {
          const key = `${x},${y}`;
          if (!expectedDistrictTiles[key]) expectedDistrictTiles[key] = [];
          expectedDistrictTiles[key].push(district);
        }
      }
    }
    const indexedDistrictIds = Object.keys(districtById);
    if (indexedDistrictIds.length !== districts.length) add('district ID index has unexpected entries');
    if (indexedDistrictIds.some((id, index) => id !== districts[index]?.id)) add('district ID index has incorrect declaration order');
    for (const id of indexedDistrictIds) if (!districtIds.has(id) || districtById[id]?.id !== id) add(`district ID index contains unknown district ${id}`);
    const districtTileKeys = new Set([...Object.keys(expectedDistrictTiles), ...Object.keys(districtsByTile)]);
    for (const key of districtTileKeys) {
      const expected = expectedDistrictTiles[key] || [];
      const indexed = districtsByTile[key] || [];
      if (indexed.length !== expected.length || indexed.some((district, index) => district !== expected[index])) {
        add(`district tile index mismatch at ${key}`);
      }
    }
    const districtLandmarkKeys = new Set([...Object.keys(expectedDistrictLandmarks), ...Object.keys(districtsByLandmark)]);
    for (const key of districtLandmarkKeys) {
      const expected = expectedDistrictLandmarks[key] || [];
      const indexed = districtsByLandmark[key] || [];
      if (indexed.length !== expected.length || indexed.some((district, index) => district !== expected[index])) {
        add(`district landmark index mismatch at ${key}`);
      }
    }
    for (const locationId of serverLocationIds) {
      if (!(districtsByLandmark[locationId] || []).length) add(`location ${locationId} is not assigned to a district`);
    }
    const regionIds = new Set();
    const expectedRegionTiles = Object.create(null);
    for (const region of regions) {
      if (regionIds.has(region.id)) add(`duplicate region ${region.id}`);
      regionIds.add(region.id);
      if (regionById[region.id] !== region) add(`region ${region.id} is missing from its ID index`);
      const bounds = region.bounds;
      const boundsValid = bounds && Number.isInteger(bounds.x) && Number.isInteger(bounds.y)
        && Number.isInteger(bounds.w) && Number.isInteger(bounds.h)
        && bounds.w > 0 && bounds.h > 0
        && inBounds(bounds.x, bounds.y)
        && inBounds(bounds.x + bounds.w - 1, bounds.y + bounds.h - 1);
      if (!boundsValid) add(`region ${region.id} has invalid bounds`);
      if (typeof region.name !== 'string' || !region.name.trim() || typeof region.terrain !== 'string' || !region.terrain.trim()
        || typeof region.ambience !== 'string' || !region.ambience.trim() || !Array.isArray(region.forage)) {
        add(`region ${region.id} has incomplete discovery metadata`);
      }
      const ids = region.interactables || [];
      if (new Set(ids).size !== ids.length) add(`region ${region.id} contains duplicate interactables`);
      for (const id of ids) {
        const item = interactableById[id];
        if (!item) {
          add(`region ${region.id} references unknown interactable ${id}`);
          continue;
        }
        if (boundsValid && (item.x < bounds.x || item.y < bounds.y || item.x >= bounds.x + bounds.w || item.y >= bounds.y + bounds.h)) {
          add(`region ${region.id} does not contain interactable ${id}`);
        }
      }
      if (boundsValid) {
        for (let y = bounds.y; y < bounds.y + bounds.h; y += 1) for (let x = bounds.x; x < bounds.x + bounds.w; x += 1) {
          const key = `${x},${y}`;
          if (!expectedRegionTiles[key]) expectedRegionTiles[key] = [];
          expectedRegionTiles[key].push(region);
          if (!(regionsByTile[key] || []).includes(region)) add(`region ${region.id} is missing tile index ${key}`);
        }
      }
    }
    const indexedRegionIds = Object.keys(regionById);
    if (indexedRegionIds.length !== regions.length) add('region ID index has unexpected entries');
    if (indexedRegionIds.some((id, index) => id !== regions[index]?.id)) add('region ID index has incorrect declaration order');
    for (const id of indexedRegionIds) if (!regionIds.has(id)) add(`region ID index contains unknown region ${id}`);
    const regionTileKeys = new Set([...Object.keys(expectedRegionTiles), ...Object.keys(regionsByTile)]);
    for (const key of regionTileKeys) {
      const expected = expectedRegionTiles[key] || [];
      const indexed = regionsByTile[key] || [];
      if (indexed.length !== expected.length || indexed.some((region, index) => region !== expected[index])) {
        add(`region tile index mismatch at ${key}`);
      }
    }
    const activityZoneIds = new Set();
    let activityZoneIndexEntries = 0;
    for (const zone of activityZones) {
      if (typeof zone.id !== 'string' || !zone.id.trim()) add('activity zone has an invalid id');
      if (activityZoneIds.has(zone.id)) add(`duplicate activity zone ${zone.id}`);
      activityZoneIds.add(zone.id);
      if (activityZoneById[zone.id] !== zone) add(`activity zone ${zone.id} is missing from its ID index`);
      const bounds = zone.bounds;
      const boundsValid = bounds && Number.isInteger(bounds.x) && Number.isInteger(bounds.y)
        && Number.isInteger(bounds.w) && Number.isInteger(bounds.h)
        && bounds.w > 0 && bounds.h > 0
        && inBounds(bounds.x, bounds.y)
        && inBounds(bounds.x + bounds.w - 1, bounds.y + bounds.h - 1);
      if (!boundsValid) add(`activity zone ${zone.id} has invalid bounds`);
      if (typeof zone.name !== 'string' || !zone.name.trim() || typeof zone.kind !== 'string' || !zone.kind.trim()
        || typeof zone.ambience !== 'string' || !zone.ambience.trim() || !Array.isArray(zone.activities)
        || !zone.activities.length || zone.activities.some((activity) => typeof activity !== 'string' || !activity.trim())
        || !Number.isInteger(zone.capacity) || zone.capacity < 1) add(`activity zone ${zone.id} has incomplete metadata`);
      const ids = Array.isArray(zone.interactables) ? zone.interactables : [];
      if (!Array.isArray(zone.interactables) || new Set(ids).size !== ids.length) add(`activity zone ${zone.id} has invalid interactables`);
      for (const id of ids) {
        const item = interactableById[id];
        if (!item) {
          add(`activity zone ${zone.id} references unknown interactable ${id}`);
          continue;
        }
        if (boundsValid && (item.x < bounds.x || item.y < bounds.y || item.x >= bounds.x + bounds.w || item.y >= bounds.y + bounds.h)) {
          add(`activity zone ${zone.id} does not contain interactable ${id}`);
        }
      }
      if (boundsValid) {
        for (let y = bounds.y; y < bounds.y + bounds.h; y += 1) for (let x = bounds.x; x < bounds.x + bounds.w; x += 1) {
          if (!(activityZonesByTile[`${x},${y}`] || []).includes(zone)) add(`activity zone ${zone.id} is missing tile index ${x},${y}`);
        }
      }
    }
    const activityZoneIndexIds = Object.keys(activityZoneById);
    if (activityZoneIndexIds.length !== activityZones.length) add('activity zone ID index has unexpected entries');
    if (activityZoneIndexIds.some((id, index) => id !== activityZones[index]?.id)) add('activity zone ID index has incorrect declaration order');
    for (const id of activityZoneIndexIds) {
      if (!activityZoneIds.has(id) || activityZoneById[id]?.id !== id) add(`activity zone ID index has unexpected key ${id}`);
    }
    for (const [key, indexedZones] of Object.entries(activityZonesByTile)) {
      const [x, y] = key.split(',').map(Number);
      if (!inBounds(x, y) || !Array.isArray(indexedZones)) {
        add(`activity zone tile index has invalid entry ${key}`);
        continue;
      }
      const seen = new Set();
      for (const zone of indexedZones) {
        activityZoneIndexEntries += 1;
        if (!activityZoneIds.has(zone.id) || activityZoneById[zone.id] !== zone) add(`activity zone tile index ${key} references unknown zone`);
        if (seen.has(zone.id)) add(`activity zone tile index ${key} contains duplicate zone ${zone.id}`);
        seen.add(zone.id);
        const bounds = zone.bounds;
        if (!bounds || x < bounds.x || y < bounds.y || x >= bounds.x + bounds.w || y >= bounds.y + bounds.h) {
          add(`activity zone ${zone.id} has extraneous tile index ${key}`);
        }
      }
      const expected = activityZones.filter((zone) => x >= zone.bounds.x && y >= zone.bounds.y
        && x < zone.bounds.x + zone.bounds.w && y < zone.bounds.y + zone.bounds.h);
      if (!expected.length) add(`activity zone tile index has empty/extraneous bucket ${key}`);
      if (indexedZones.length !== expected.length || indexedZones.some((zone, index) => zone !== expected[index])) {
        add(`activity zone tile index ${key} has incorrect declaration order or membership`);
      }
    }
    return { ok: errors.length === 0, errors, checked: { locations: locationIds.length, buildings: buildings.length, paths: paths.length, crossings: crossings.length, farmPlots: farmPlots.length, interactables: interactables.length, regions: regions.length, activityZones: activityZones.length, activityZoneIndexEntries, routeSegmentIndexEntries } };
  };
  const tileInfoAt = (x, y) => {
    const tile = tiles[y][x];
    const key = `${x},${y}`;
    return {
      x,
      y,
      tile,
      variant: tileVariants[y][x],
      metadata: tileMetadata[tile],
      autotileGroup: autotileGroups[tile] || null,
      autotileMask: autotileMasks[y][x],
      decoration: decorationIndex[key] || null,
      building: buildingTileIndex[key] || null,
      paths: (pathTileIndex[key] || []).slice(),
      landmarks: (landmarksByTile[key] || []).slice(),
      interactables: (interactableIndex[key] || []).slice(),
      interactionAccess: (interactableAccessIndex[key] || []).slice(),
      crossings: (crossingsByTile[key] || []).slice(),
      farmPlots: (farmPlotsByTile[key] || []).slice(),
      water: waterway.tileIndex[key] || null,
      shoreline: waterway.shorelineIndex[key] || null,
    };
  };
  const mapQueries = {
    tileAt(x, y) {
      return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < cols && y < rows
        ? tiles[y][x]
        : null;
    },
    inBounds(x, y) {
      return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < cols && y < rows;
    },
    tileAtPixel(px, py) {
      if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
      const x = Math.floor(px / 16);
      const y = Math.floor(py / 16);
      return mapQueries.inBounds(x, y) ? { x, y, tile: tiles[y][x] } : null;
    },
    tileCenter(x, y) {
      return mapQueries.inBounds(x, y) ? { x: (x + 0.5) * 16, y: (y + 0.5) * 16 } : null;
    },
    // One scene-facing lookup returns every static layer for a tile while
    // retaining references to the canonical metadata objects. This keeps the
    // renderer from duplicating bounds, variant, autotile, prop, and landmark
    // lookup rules in several mouse/paint paths.
    tileInfo(x, y) {
      return mapQueries.inBounds(x, y) ? tileInfoAt(x, y) : null;
    },
    buildingAt(x, y) {
      return buildingTileIndex[`${x},${y}`] || null;
    },
    pathsAt(x, y) {
      return (pathTileIndex[`${x},${y}`] || []).slice();
    },
    pathTilesAt(x, y) {
      return mapQueries.inBounds(x, y) ? (pathTileIndex[`${x},${y}`] || []).slice() : [];
    },
    pathTilesAtPixel(px, py) {
      const hit = mapQueries.tileAtPixel(px, py);
      return hit ? mapQueries.pathTilesAt(hit.x, hit.y) : [];
    },
    // Return traversal-oriented route steps at a tile, including neighboring
    // steps and entry/exit directions for resuming a resident's road position.
    pathStepsAt(x, y, pathId) {
      if (!mapQueries.inBounds(x, y)) return [];
      const steps = pathStepIndex[`${x},${y}`] || [];
      return typeof pathId === 'string' && pathId
        ? steps.filter((entry) => entry.pathId === pathId).map(cloneTraversalEntry)
        : steps.map(cloneTraversalEntry);
    },
    pathStepsAtPixel(px, py, pathId) {
      const hit = mapQueries.tileAtPixel(px, py);
      return hit ? mapQueries.pathStepsAt(hit.x, hit.y, pathId) : [];
    },
    // Resolve one traversal ordinal directly when restoring a saved/interpolated
    // route position; the returned record is the same canonical spatial entry.
    pathStepAt(pathId, index) {
      if (typeof pathId !== 'string' || !pathId || !Number.isInteger(index)) return null;
      const steps = pathStepsById[pathId];
      if (!steps || index < 0 || index >= steps.length) return null;
      const step = steps[index];
      return cloneTraversalEntry((pathStepIndex[`${step.x},${step.y}`] || [])
        .find((entry) => entry.pathId === pathId && entry.index === index) || null);
    },
    // Resolve a pixel into the canonical step for one path. The half-open
    // 16px tile rule is shared with every other pixel query.
    pathStepAtPixel(pathId, px, py) {
      return pathStepAtPixel(pathId, px, py);
    },
    // Return every continuous segment covering a path tile. At a corner, both
    // neighboring segments are retained so callers can choose by motion phase.
    pathSegmentsAt(pathId, x, y) {
      return pathSegmentsAt(pathId, x, y);
    },
    pathSegmentsAtPixel(pathId, px, py) {
      return pathSegmentsAtPixel(pathId, px, py);
    },
    pathsInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, Math.floor(bounds.x));
      const top = Math.max(0, Math.floor(bounds.y));
      const right = Math.min(cols, Math.ceil(bounds.x + bounds.w));
      const bottom = Math.min(rows, Math.ceil(bounds.y + bounds.h));
      if (left >= right || top >= bottom) return [];
      // Every canonical path is visible in a whole-map viewport; the directory
      // is already in declaration order, so skip sparse row scans and dedup.
      if (left === 0 && top === 0 && right === cols && bottom === rows) return paths.slice();
      let firstPathId = null;
      let secondPathId = null;
      let visibleIds = null;
      for (let rowIndex = lowerBoundPathRowY(occupiedPathRows, top); rowIndex < occupiedPathRows.length && occupiedPathRows[rowIndex].y < bottom; rowIndex += 1) {
        const row = occupiedPathRows[rowIndex].entries;
        const firstVisibleIndex = left <= row[0].x ? 0 : lowerBoundPathTileX(row, left);
        for (let index = firstVisibleIndex; index < row.length && row[index].x < right; index += 1) {
          const pathId = row[index].pathId;
          if (firstPathId === null) firstPathId = pathId;
          else if (pathId !== firstPathId && secondPathId === null) secondPathId = pathId;
          else if (pathId !== firstPathId && pathId !== secondPathId) {
            if (!visibleIds) visibleIds = new Set([firstPathId, secondPathId]);
            visibleIds.add(pathId);
          }
        }
      }
      if (firstPathId === null) return [];
      // Narrow viewports usually contain one or two routes. Keep those results
      // allocation-light and restore canonical declaration order by ID lookup.
      if (secondPathId === null) return [pathById[firstPathId]];
      if (!visibleIds) {
        return pathOrderById[firstPathId] < pathOrderById[secondPathId] ? [pathById[firstPathId], pathById[secondPathId]] : [pathById[secondPathId], pathById[firstPathId]];
      }
      // Paths are a compact canonical directory; restore declaration order only
      // when the viewport spans enough routes to require a membership set.
      return paths.filter((path) => visibleIds.has(path.id));
    },
    pathsInPixelBounds(px, py, width, height, scale = 1) {
      if (![px, py, width, height, scale].every(Number.isFinite) || width <= 0 || height <= 0 || scale <= 0) return [];
      const tileSize = mapMeta.tileSize * scale;
      return mapQueries.pathsInBounds({ x: px / tileSize, y: py / tileSize, w: width / tileSize, h: height / tileSize });
    },
    pathTilesInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, Math.floor(bounds.x));
      const top = Math.max(0, Math.floor(bounds.y));
      const right = Math.min(cols, Math.ceil(bounds.x + bounds.w));
      const bottom = Math.min(rows, Math.ceil(bounds.y + bounds.h));
      if (left >= right || top >= bottom) return [];
      // A single-tile viewport already has its path records in canonical
      // declaration/traversal order; avoid row lookup and result sorting for
      // pixel picking and other point-sized viewport queries.
      if (right - left === 1 && bottom - top === 1) return (pathTileIndex[`${left},${top}`] || []).slice();
      // A one-column viewport is cheaper to resolve from the coordinate index
      // than to binary-search every occupied row. Merge the column buckets and
      // restore canonical path/traversal order with their precomputed ordinal.
      if (right - left === 1) {
        const visible = [];
        for (let y = top; y < bottom; y += 1) {
          const bucket = pathTileIndex[`${left},${y}`];
          if (bucket) for (const entry of bucket) visible.push(entry);
        }
        if (visible.length < 2) return visible;
        return visible.sort((a, b) => a.order - b.order);
      }
      // A one-row viewport can read only its occupied coordinate buckets, rather
      // than entering the sparse-row directory and binary-searching x bounds.
      if (bottom - top === 1 && right - left <= 8) {
        let firstVisible = null;
        let secondVisible = null;
        let visible = null;
        for (let x = left; x < right; x += 1) {
          const bucket = pathTileIndex[`${x},${top}`];
          if (bucket) for (const entry of bucket) {
            if (!firstVisible) firstVisible = entry;
            else if (!secondVisible) secondVisible = entry;
            else {
              if (!visible) visible = [firstVisible, secondVisible];
              visible.push(entry);
            }
          }
        }
        if (!firstVisible) return [];
        if (!secondVisible) return [firstVisible];
        if (!visible) {
          return firstVisible.order < secondVisible.order
            ? [firstVisible, secondVisible]
            : [secondVisible, firstVisible];
        }
        return visible.sort((a, b) => a.order - b.order);
      }
      // Every canonical path tile is visible in a whole-map viewport. Keep the
      // result array isolated while reusing the pre-flattened traversal order.
      if (left === 0 && top === 0 && right === cols && bottom === rows) return allPathTileRecords.slice();
      const visible = [];
      for (let rowIndex = lowerBoundPathRowY(occupiedPathRows, top); rowIndex < occupiedPathRows.length && occupiedPathRows[rowIndex].y < bottom; rowIndex += 1) {
        const row = occupiedPathRows[rowIndex].entries;
        const firstVisibleIndex = left <= row[0].x ? 0 : lowerBoundPathTileX(row, left);
        for (let index = firstVisibleIndex; index < row.length && row[index].x < right; index += 1) {
          visible.push(row[index]);
        }
      }
      if (visible.length < 2) return visible;
      return visible.sort((a, b) => a.order - b.order);
    },
    pathTilesInPixelBounds(px, py, width, height, scale = 1) {
      if (![px, py, width, height, scale].every(Number.isFinite) || width <= 0 || height <= 0 || scale <= 0) return [];
      const tileSize = mapMeta.tileSize * scale;
      return mapQueries.pathTilesInBounds({ x: px / tileSize, y: py / tileSize, w: width / tileSize, h: height / tileSize });
    },
    // Return canonical straight-run records that overlap a clipped viewport.
    // A segment is returned once even when several of its tiles are visible.
    pathSegmentsInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, Math.floor(bounds.x));
      const top = Math.max(0, Math.floor(bounds.y));
      const right = Math.min(cols, Math.ceil(bounds.x + bounds.w));
      const bottom = Math.min(rows, Math.ceil(bounds.y + bounds.h));
      if (left >= right || top >= bottom) return [];
      // A whole-map request already contains every segment in canonical order;
      // reuse that directory instead of scanning sparse rows, deduplicating, and sorting.
      if (left === 0 && top === 0 && right === cols && bottom === rows) return allPathSegmentRecords.slice();
      let firstVisibleRecord = null;
      let secondVisibleRecord = null;
      let visible = null;
      for (let rowIndex = lowerBoundPathRowY(occupiedPathSegmentRows, top); rowIndex < occupiedPathSegmentRows.length && occupiedPathSegmentRows[rowIndex].y < bottom; rowIndex += 1) {
        const row = occupiedPathSegmentRows[rowIndex].entries;
        const firstVisibleIndex = left <= row[0].x ? 0 : lowerBoundPathTileX(row, left);
        for (let index = firstVisibleIndex; index < row.length && row[index].x < right; index += 1) {
          const record = row[index].record;
          if (!firstVisibleRecord) {
            firstVisibleRecord = record;
          } else if (record !== firstVisibleRecord && !secondVisibleRecord) {
            secondVisibleRecord = record;
          } else if (record !== firstVisibleRecord && record !== secondVisibleRecord) {
            if (!visible) visible = new Set([firstVisibleRecord, secondVisibleRecord]);
            visible.add(record);
          }
        }
      }
      if (!firstVisibleRecord) return [];
      if (!secondVisibleRecord) return [firstVisibleRecord];
      if (!visible) {
        return firstVisibleRecord.order < secondVisibleRecord.order
          ? [firstVisibleRecord, secondVisibleRecord]
          : [secondVisibleRecord, firstVisibleRecord];
      }
      // The hit subset is usually much smaller than the complete path catalog;
      // sort by the precomputed declaration/traversal order instead of scanning
      // every segment after collecting visible tiles.
      return [...visible].sort((a, b) => a.order - b.order);
    },
    pathSegmentsInPixelBounds(px, py, width, height, scale = 1) {
      if (![px, py, width, height, scale].every(Number.isFinite) || width <= 0 || height <= 0 || scale <= 0) return [];
      const tileSize = mapMeta.tileSize * scale;
      return mapQueries.pathSegmentsInBounds({ x: px / tileSize, y: py / tileSize, w: width / tileSize, h: height / tileSize });
    },
    landmarksAt(x, y) {
      return (landmarksByTile[`${x},${y}`] || []).slice();
    },
    // Return canonical tile records for a half-open tile-space viewport. This is
    // the scene-facing terrain pass: it clips to the map, keeps deterministic
    // row-major order, and reuses tileInfo so variants, autotile masks, props,
    // buildings, and landmarks all describe the same cell.
    tilesInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, Math.floor(bounds.x));
      const top = Math.max(0, Math.floor(bounds.y));
      const right = Math.min(cols, Math.ceil(bounds.x + bounds.w));
      const bottom = Math.min(rows, Math.ceil(bounds.y + bounds.h));
      if (left >= right || top >= bottom) return [];
      const visible = new Array((right - left) * (bottom - top));
      let index = 0;
      for (let y = top; y < bottom; y += 1) {
        for (let x = left; x < right; x += 1) visible[index++] = tileInfoAt(x, y);
      }
      return visible;
    },
    tilesInPixelBounds(px, py, width, height, scale = 1) {
      if (![px, py, width, height, scale].every(Number.isFinite) || width <= 0 || height <= 0 || scale <= 0) return [];
      const tileSize = mapMeta.tileSize * scale;
      return mapQueries.tilesInBounds({ x: px / tileSize, y: py / tileSize, w: width / tileSize, h: height / tileSize });
    },
    // Bundle the spatial data needed by one Canvas frame using a single clipped
    // half-open viewport. Tile records include per-cell decorations/buildings;
    // the separate lists are useful for depth-sorted overlays and hit affordances.
    viewportInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return null;
      // A canvas viewport is ultimately rendered in whole cells. Snap the
      // clipped request outward once so every bundled layer (especially water
      // tiles and shoreline edges) describes the same visible tile rectangle.
      const left = Math.max(0, Math.floor(bounds.x));
      const top = Math.max(0, Math.floor(bounds.y));
      const right = Math.min(cols, Math.ceil(bounds.x + bounds.w));
      const bottom = Math.min(rows, Math.ceil(bounds.y + bounds.h));
      if (left >= right || top >= bottom) return null;
      const clipped = { x: left, y: top, w: right - left, h: bottom - top };
      return {
        bounds: clipped,
        tiles: mapQueries.tilesInBounds(clipped),
        paths: mapQueries.pathsInBounds(clipped),
        landmarks: mapQueries.landmarksInBounds(clipped),
        locations: mapQueries.locationsInBounds(clipped),
        districts: mapQueries.districtsInBounds(clipped),
        regions: mapQueries.regionsInBounds(clipped).map((region) => ({
          ...region,
          bounds: { ...region.bounds },
          forage: Array.isArray(region.forage) ? region.forage.slice() : [],
          ...(Array.isArray(region.interactables) ? { interactables: region.interactables.slice() } : {}),
        })),
        activityZones: mapQueries.activityZonesInBounds(clipped).map((zone) => ({
          ...zone,
          bounds: { ...zone.bounds },
          activities: zone.activities.slice(),
          interactables: zone.interactables.slice(),
        })),
        crossings: mapQueries.crossingsInBounds(clipped),
        waterway: mapQueries.waterwayInBounds(clipped),
        farmPlots: mapQueries.farmPlotsInBounds(clipped),
        decorations: mapQueries.decorationsInBounds(clipped),
        interactables: mapQueries.interactablesInBounds(clipped),
      };
    },
    viewportInPixelBounds(px, py, width, height, scale = 1) {
      if (![px, py, width, height, scale].every(Number.isFinite) || width <= 0 || height <= 0 || scale <= 0) return null;
      const tileSize = mapMeta.tileSize * scale;
      return mapQueries.viewportInBounds({ x: px / tileSize, y: py / tileSize, w: width / tileSize, h: height / tileSize });
    },
    // Location records contain nested building, path, and affordance data. Return
    // a detached snapshot so hover panels can annotate any level without
    // changing the canonical directory used by navigation and validation.
    location(id) {
      return locationDirectory[id] ? cloneMotionValue(locationDirectory[id]) : null;
    },
    locationAt(x, y) {
      return mapQueries.inBounds(x, y)
        ? (locationAnchorIndex[`${x},${y}`] || []).map(cloneMotionValue)
        : [];
    },
    // Regions intentionally overlap: broad travel districts contain focused
    // clearings. Return every matching region in authoring order rather than
    // forcing callers to guess which scale of region they need.
    regionsAt(x, y) {
      return mapQueries.inBounds(x, y)
        ? (regionsByTile[`${x},${y}`] || []).map(cloneMotionValue)
        : [];
    },
    regionsInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, bounds.x);
      const top = Math.max(0, bounds.y);
      const right = Math.min(cols, bounds.x + bounds.w);
      const bottom = Math.min(rows, bounds.y + bounds.h);
      if (left >= right || top >= bottom) return [];
      const found = new Set();
      const result = [];
      for (let y = Math.floor(top); y < Math.ceil(bottom); y += 1) {
        for (let x = Math.floor(left); x < Math.ceil(right); x += 1) {
          for (const region of regionsByTile[`${x},${y}`] || []) {
            if (!found.has(region)) { found.add(region); result.push(region); }
          }
        }
      }
      return result.sort((a, b) => regionOrder.get(a) - regionOrder.get(b)).map(cloneMotionValue);
    },
    region(id) {
      const region = typeof id === 'string' ? regionById[id] : null;
      return region ? cloneMotionValue(region) : null;
    },
    activityZonesAt(x, y) {
      return mapQueries.inBounds(x, y)
        ? (activityZonesByTile[`${x},${y}`] || []).map(cloneMotionValue)
        : [];
    },
    activityZonesAtPixel(px, py) {
      const hit = mapQueries.tileAtPixel(px, py);
      if (!hit) return null;
      return { ...hit, activityZones: mapQueries.activityZonesAt(hit.x, hit.y) };
    },
    activityZonesInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, bounds.x);
      const top = Math.max(0, bounds.y);
      const right = Math.min(cols, bounds.x + bounds.w);
      const bottom = Math.min(rows, bounds.y + bounds.h);
      if (left >= right || top >= bottom) return [];
      return activityZones.filter((zone) => zone.bounds.x < right
        && zone.bounds.x + zone.bounds.w > left
        && zone.bounds.y < bottom
        && zone.bounds.y + zone.bounds.h > top).map(cloneMotionValue);
    },
    activityZonesInPixelBounds(px, py, width, height, scale = 1) {
      if (![px, py, width, height, scale].every(Number.isFinite) || width <= 0 || height <= 0 || scale <= 0) return [];
      const tileSize = mapMeta.tileSize * scale;
      return mapQueries.activityZonesInBounds({ x: px / tileSize, y: py / tileSize, w: width / tileSize, h: height / tileSize });
    },
    activityZone(id) {
      const zone = typeof id === 'string' ? activityZoneById[id] : null;
      return zone ? cloneMotionValue(zone) : null;
    },
    // Districts are broader authored map zones and may overlap, just like
    // exploration regions. Use the prebuilt tile index for point queries and
    // preserve declaration order for stable UI/map overlays.
    districtsAt(x, y) {
      return mapQueries.inBounds(x, y)
        ? (districtsByTile[`${x},${y}`] || []).map(cloneMotionValue)
        : [];
    },
    districtsInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, bounds.x);
      const top = Math.max(0, bounds.y);
      const right = Math.min(cols, bounds.x + bounds.w);
      const bottom = Math.min(rows, bounds.y + bounds.h);
      if (left >= right || top >= bottom) return [];
      // Districts are authored as a compact directory, so test their bounds
      // directly instead of walking every tile in a viewport each render frame.
      return districts.filter((district) => district.bounds.x < right
        && district.bounds.x + district.bounds.w > left
        && district.bounds.y < bottom
        && district.bounds.y + district.bounds.h > top).map(cloneMotionValue);
    },
    district(id) {
      const district = typeof id === 'string' ? districtById[id] : null;
      return district ? cloneMotionValue(district) : null;
    },
    districtsForLandmark(landmarkId) {
      return typeof landmarkId === 'string'
        ? (districtsByLandmark[landmarkId] || []).map(cloneMotionValue)
        : [];
    },
    districtsForLocation(locationId) {
      return typeof locationId === 'string' && buildingById[locationId]
        ? (districtsByLandmark[locationId] || []).map(cloneMotionValue)
        : [];
    },
    crossingsInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite)
        || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, bounds.x);
      const top = Math.max(0, bounds.y);
      const right = Math.min(cols, bounds.x + bounds.w);
      const bottom = Math.min(rows, bounds.y + bounds.h);
      if (left >= right || top >= bottom) return [];
      return crossings.filter((crossing) => crossing.bounds.x < right && crossing.bounds.x + crossing.bounds.w > left
        && crossing.bounds.y < bottom && crossing.bounds.y + crossing.bounds.h > top)
        .map((crossing) => ({
          id: crossing.id,
          name: crossing.name,
          bounds: { ...crossing.bounds },
          west: { ...crossing.west },
          east: { ...crossing.east },
          path: crossing.path,
        }));
    },
    waterwayInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite)
        || bounds.w <= 0 || bounds.h <= 0) return null;
      const left = Math.max(0, Math.floor(bounds.x));
      const top = Math.max(0, Math.floor(bounds.y));
      const right = Math.min(cols, Math.ceil(bounds.x + bounds.w));
      const bottom = Math.min(rows, Math.ceil(bounds.y + bounds.h));
      if (left >= right || top >= bottom) return null;
      const centerline = waterway.centerline.filter((point) => point.x >= left && point.x < right && point.y >= top && point.y < bottom)
        .map((point) => ({ ...point }));
      const shorelines = waterway.shorelines.filter((point) => point.y >= top && point.y < bottom
        && ((point.west.x >= left && point.west.x < right) || (point.east.x >= left && point.east.x < right)))
        .map((point) => ({ y: point.y,
          ...(point.west.x >= left && point.west.x < right ? { west: { ...point.west } } : {}),
          ...(point.east.x >= left && point.east.x < right ? { east: { ...point.east } } : {}),
        }));
      const waterTiles = [];
      for (let y = top; y < bottom; y += 1) for (let x = left; x < right; x += 1) {
        const point = waterway.tileIndex[`${x},${y}`];
        if (point) waterTiles.push({ ...point });
      }
      return {
        id: waterway.id,
        name: waterway.name,
        flow: waterway.flow,
        bounds: { x: left, y: top, w: right - left, h: bottom - top },
        width: waterway.width,
        centerline,
        shorelines,
        waterTiles,
        crossings: waterway.crossings.filter((id) => crossings.some((crossing) => crossing.id === id
          && crossing.bounds.x < right && crossing.bounds.x + crossing.bounds.w > left
          && crossing.bounds.y < bottom && crossing.bounds.y + crossing.bounds.h > top)),
        fishingSpots: waterway.fishingSpots.filter((id) => {
          const spot = interactableById[id];
          return spot && spot.x >= left && spot.x < right && spot.y >= top && spot.y < bottom;
        }),
      };
    },
    farmPlotsInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite)
        || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, bounds.x);
      const top = Math.max(0, bounds.y);
      const right = Math.min(cols, bounds.x + bounds.w);
      const bottom = Math.min(rows, bounds.y + bounds.h);
      if (left >= right || top >= bottom) return [];
      return farmPlots.filter((plot) => plot.bounds.x < right && plot.bounds.x + plot.bounds.w > left
        && plot.bounds.y < bottom && plot.bounds.y + plot.bounds.h > top)
        .map((plot) => ({
          id: plot.id,
          bounds: { ...plot.bounds },
          rows: plot.rows.map((row) => ({ ...row })),
          gate: { ...plot.gate },
          accessPath: plot.accessPath,
          seasons: [...plot.seasons],
        }));
    },
    locationsInBounds(bounds) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite)
        || bounds.w <= 0 || bounds.h <= 0) return [];
      const left = Math.max(0, bounds.x);
      const top = Math.max(0, bounds.y);
      const right = Math.min(cols, bounds.x + bounds.w);
      const bottom = Math.min(rows, bounds.y + bounds.h);
      if (left >= right || top >= bottom) return [];
      const visible = [];
      for (const id of locationOrder) {
        const building = buildingById[id];
        if (building.x >= right || building.x + building.w <= left
          || building.y >= bottom || building.y + building.h <= top) continue;
        visible.push({
          id: building.id,
          name: building.name,
          bounds: { x: building.x, y: building.y, w: building.w, h: building.h },
          anchor: { ...anchors[building.id] },
          entry: {
            door: { ...building.door },
            access: { ...building.entry.access },
            facing: building.entry.facing,
          },
          label: { ...building.label },
        });
      }
      return visible;
    },
    locationsWithinTravelDistance(locationId, maxTiles = Infinity) {
      if (typeof locationId !== 'string' || !buildingById[locationId]
        || !(maxTiles === Infinity || (Number.isFinite(maxTiles) && maxTiles >= 0))) return [];
      return locationOrder
        .filter((candidate) => candidate !== locationId)
        .map((candidate) => {
          const motion = routeMotionByKey[`${locationId}:${candidate}`];
          return motion ? { id: candidate, distance: motion.distance, route: locationRouteIndex[locationId]?.[candidate] || null } : null;
        })
        .filter((entry) => entry && entry.distance <= maxTiles)
        .sort((a, b) => a.distance - b.distance || locationOrder.indexOf(a.id) - locationOrder.indexOf(b.id));
    },
    interactablesWithinTravelDistance(locationId, maxTiles = Infinity, options = {}) {
      if (typeof locationId !== 'string' || !buildingById[locationId]
        || !(maxTiles === Infinity || (Number.isFinite(maxTiles) && maxTiles >= 0))
        || !options || typeof options !== 'object' || Array.isArray(options)
        || (options.action != null && typeof options.action !== 'string')
        || (options.location != null && !buildingById[options.location])) return [];
      const origin = anchors[locationId];
      return interactables
        .filter((item) => (!options.action || item.actions.includes(options.action))
          && (!options.location || item.location === options.location))
        .map((item) => {
          const motion = tileRouteMotion(origin, item.access);
          return motion ? {
            id: item.id,
            name: item.name,
            type: item.type,
            location: item.location,
            distance: motion.distance,
            route: motion.steps.map(({ x, y }) => ({ x, y })),
          } : null;
        })
        .filter((entry) => entry && entry.distance <= maxTiles)
        .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
    },
    landmarksOfKind(kind) {
      return landmarksByKind[kind] || [];
    },
    walkableAt(x, y) {
      return walkableIndex[`${x},${y}`] || null;
    },
    interactionTileAt(x, y) {
      return interactionIndex[`${x},${y}`] || null;
    },
    isWalkable(x, y, allowInteraction = false) {
      const tile = mapQueries.tileAt(x, y);
      return tile !== null && (terrainRules.walkable.includes(tile) || (allowInteraction && terrainRules.interactionOnly.includes(tile)));
    },
    neighbors(x, y, mode = 'walkable') {
      const candidates = [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]];
      const predicate = mode === 'interaction'
        ? (nx, ny) => Boolean(interactionIndex[`${nx},${ny}`])
        : (nx, ny) => Boolean(walkableIndex[`${nx},${ny}`]);
      return candidates
        .filter(([nx, ny]) => predicate(nx, ny))
        .map(([nx, ny]) => mode === 'interaction' ? interactionIndex[`${nx},${ny}`] : walkableIndex[`${nx},${ny}`]);
    },
    spawnCandidates(zoneId) {
      const zone = spawnZones.find((candidate) => candidate.id === zoneId);
      if (!zone) return [];
      const { x, y, w, h } = zone.bounds;
      return walkableTiles.filter((point) => point.x >= x && point.x < x + w && point.y >= y && point.y < y + h
        && zone.allowed.includes(point.tile));
    },
    nearestInteractables(x, y, options = {}) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
      const pool = options.location ? (interactablesByLocation[options.location] || [])
        : options.action ? (interactablesByAction[options.action] || []) : interactables;
      return pool
        .filter((item) => !options.action || item.actions.includes(options.action))
        .map((item) => ({ item, distance: Math.abs(item.access.x - x) + Math.abs(item.access.y - y) }))
        .filter(({ distance }) => options.maxDistance == null || distance <= options.maxDistance)
        .sort((a, b) => a.distance - b.distance || a.item.id.localeCompare(b.item.id));
    },
    route(from, to) { return locationRouteIndex[from]?.[to] ?? null; },
    routeSteps(from, to) { return (routeStepByKey[`${from}:${to}`] || []).map(cloneTraversalEntry); },
    routeStepAt(from, to, index) { return routeStepAt(from, to, index); },
    routeStepsAt(from, to, x, y) { return routeStepsAt(from, to, x, y); },
    routeStepsAtPixel(from, to, px, py) { return routeStepsAtPixel(from, to, px, py); },
    routeHitAtPixel(from, to, px, py) { return routeHitAtPixel(from, to, px, py); },
    routeSegments(from, to) { return (routeSegmentByKey[`${from}:${to}`] || []).map(cloneRouteSegmentEntry); },
    routeSegmentAt(from, to, index) { return routeSegmentAt(from, to, index); },
    routeSegmentsAt(from, to, x, y) { return routeSegmentsAt(from, to, x, y); },
    routeSegmentsAtPixel(from, to, px, py) { return routeSegmentsAtPixel(from, to, px, py); },
    routeSegmentsInBounds(from, to, bounds) { return routeSegmentsInBounds(from, to, bounds); },
    routeSegmentsInPixelBounds(from, to, px, py, width, height, scale = 1) {
      return routeSegmentsInPixelBounds(from, to, px, py, width, height, scale);
    },
    pathSteps(id) { return (pathStepsById[id] || []).map((step) => ({ ...step })); },
    pathMotion(id) { return pathMotionById[id] ? cloneMotionValue(pathMotionById[id]) : null; },
    pathSample(id, distance) {
      const motion = pathMotionById[id];
      const sample = sampleMotion(motion, id, distance);
      if (!sample) return null;
      return { ...sample, pathId: id };
    },
    routeMotion(from, to) {
      const motion = routeMotion(from, to);
      return motion ? cloneMotionValue(motion) : null;
    },
    routeSample(from, to, distance) { return sampleRoute(from, to, distance); },
    tileRouteMotion(from, to, options = {}) { return tileRouteMotion(from, to, options); },
    tileRouteHit(from, to, x, y, options = {}) { return tileRouteHit(from, to, x, y, options); },
    tileRouteHitAtPixel(from, to, px, py, options = {}) { return tileRouteHitAtPixel(from, to, px, py, options); },
    tileRouteSampleAtTime(from, to, elapsedMs, options = {}) {
      return tileRouteSampleAtTime(from, to, elapsedMs, options);
    },
    interactableRoute(from, interactableOrId, options = {}) {
      return interactableRoute(from, interactableOrId, options);
    },
    interactableRouteSampleAtTime(from, interactableOrId, elapsedMs, options = {}) {
      return interactableRouteSampleAtTime(from, interactableOrId, elapsedMs, options);
    },
    nearestReachableInteractables(from, options = {}) {
      return nearestReachableInteractables(from, options);
    },
    pathSampleAtTime(id, elapsedMs, startDistance = 0) { return samplePathAtTime(id, elapsedMs, startDistance); },
    routeSampleAtTime(from, to, elapsedMs, startDistance = 0) {
      return sampleRouteAtTime(from, to, elapsedMs, startDistance);
    },
    travelDurationMs(from, to) {
      const motion = routeMotion(from, to);
      return motion ? motion.distance * Math.max(1, renderHints.motion.tileTravelMs || 1) : null;
    },
    activitySample(action, elapsedMs) {
      const resolvedAction = activityMotion[action] ? action : 'default';
      const motion = activityMotion[resolvedAction];
      if (!Number.isFinite(elapsedMs)) return null;
      const phase = ((elapsedMs % motion.loopMs) + motion.loopMs) % motion.loopMs / motion.loopMs;
      return { action: resolvedAction, requestedAction: action, pose: motion.pose, phase, frame: Math.floor(phase * motion.frames), frames: motion.frames, facing: motion.facing, effect: motion.effect };
    },
    // Resolve the server-facing clock, season, and weather vocabulary into
    // renderer-ready visual metadata. These helpers remain pure so a scene can
    // sample them every frame without copying calendar or localization rules.
    seasonAtDay(day) {
      if (!Number.isFinite(day) || !seasons.length) return null;
      const cycleDays = seasons.reduce((sum, season) => sum + (season.days || 0), 0)
        || renderHints.seasons.cycleDays * seasons.length
        || 1;
      if (!cycleDays) return null;
      const cycleDay = ((Math.max(1, Math.floor(day)) - 1) % cycleDays + cycleDays) % cycleDays;
      let elapsed = 0;
      for (let index = 0; index < seasons.length; index += 1) {
        const length = seasons[index].days || cycleDays / seasons.length;
        if (cycleDay < elapsed + length) {
          const season = seasons[index];
          return { ...season, index, dayInSeason: cycleDay - elapsed + 1, progress: (cycleDay - elapsed) / Math.max(1, length) };
        }
        elapsed += length;
      }
      const season = seasons.at(-1);
      return { ...season, index: seasons.length - 1, dayInSeason: season.days || 1, progress: 1 };
    },
    dayNightAt(minutes) {
      if (!Number.isFinite(minutes)) return null;
      const clockMinutes = renderHints.dayNight.clockMinutes || 1440;
      const normalized = ((minutes % clockMinutes) + clockMinutes) % clockMinutes;
      const phases = renderHints.dayNight.phases || [];
      if (!phases.length) return null;
      const phaseAt = (clock) => {
        const index = phases.findIndex((phase) => clock >= phase.from && clock < phase.to);
        return phases[index < 0 ? phases.length - 1 : index];
      };
      const phase = phaseAt(normalized);
      const next = phases[(phases.indexOf(phase) + 1) % phases.length];
      const duration = Math.max(1, phase.to - phase.from);
      const progress = Math.max(0, Math.min(1, (normalized - phase.from) / duration));
      const transitionMinutes = Math.min(duration / 2, duration * (renderHints.dayNight.transitionFraction || 0));
      const blend = transitionMinutes > 0 && progress > 1 - transitionMinutes / duration
        ? (progress - (1 - transitionMinutes / duration)) / (transitionMinutes / duration)
        : 0;
      const alpha = (overlay) => {
        const match = String(overlay || '').match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/);
        return match ? { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a: Number(match[4]) } : { r: 0, g: 0, b: 0, a: 0 };
      };
      const from = alpha(phase.overlay);
      const to = alpha(next.overlay);
      const eased = blend * blend * (3 - 2 * blend);
      const overlay = `rgba(${Math.round(from.r + (to.r - from.r) * eased)}, ${Math.round(from.g + (to.g - from.g) * eased)}, ${Math.round(from.b + (to.b - from.b) * eased)}, ${Number((from.a + (to.a - from.a) * eased).toFixed(3))})`;
      const solarPhase = ((normalized - 6 * 60) / (12 * 60)) * Math.PI;
      const daylight = Math.max(0, Math.sin(solarPhase));
      return {
        id: phase.id,
        overlay,
        minutes: normalized,
        from: phase.from,
        to: phase.to,
        progress,
        transition: { next: next.id, progress: eased },
        daylight,
        nightIntensity: 1 - daylight,
        next: next.id,
      };
    },
    weatherVisual(weather) {
      const aliases = { 晴: 'clear', 小雨: 'rain', 雨: 'rain', 雷雨: 'rain', 大雨: 'rain', 雪: 'snow', 雾: 'fog' };
      const id = aliases[weather] || weather;
      const visual = renderHints.weather[id] || renderHints.weather.clear;
      return { ...visual, requested: weather, resolved: visual.id };
    },
    visualState(day, minutes, weather) {
      const season = mapQueries.seasonAtDay(day);
      const theme = season ? renderHints.seasons.themes[season.id] || null : null;
      return { season, theme, dayNight: mapQueries.dayNightAt(minutes), weather: mapQueries.weatherVisual(weather) };
    },
    animationState(elapsedMs, day, minutes, weather) {
      if (!Number.isFinite(elapsedMs)) return null;
      const state = mapQueries.visualState(day, minutes, weather);
      const period = (name, fallback) => Math.max(1, renderHints.animation[name] || fallback);
      const cycle = (duration, offset = 0) => ((elapsedMs + offset) % duration + duration) % duration / duration;
      const wave = (duration, offset = 0) => Math.sin(cycle(duration, offset) * Math.PI * 2);
      const weatherVisual = state.weather;
      return {
        ...state,
        elapsedMs,
        water: { phase: cycle(period('waterShimmerPeriodMs', 950)), shimmer: (wave(period('waterShimmerPeriodMs', 950)) + 1) / 2 },
        foliage: { phase: cycle(period('foliagePeriodMs', 1350)), sway: wave(period('foliagePeriodMs', 1350)) * 0.5 },
        lamps: { phase: cycle(period('lampGlowPeriodMs', 2200)), glow: 0.72 + wave(period('lampGlowPeriodMs', 2200), 300) * 0.18 },
        weatherParticles: {
          phase: cycle(period('weatherParticlePeriodMs', 1400)),
          intensity: weatherVisual.particles > 0 ? 1 : 0,
          count: weatherVisual.particles,
          kind: weatherVisual.id,
        },
      };
    },
    // Stable particle samples let Canvas redraw weather on every RAF without
    // allocating a new random layout or making particle speed frame-dependent.
    weatherParticleAt(index, elapsedMs, weather) {
      if (!Number.isInteger(index) || index < 0 || !Number.isFinite(elapsedMs)) return null;
      const visual = mapQueries.weatherVisual(weather);
      if (index >= visual.particles || visual.id === 'clear') return null;
      const hash = (value) => {
        const n = Math.sin((value + 1) * 127.1) * 43758.5453;
        return n - Math.floor(n);
      };
      const seed = index + (visual.id === 'rain' ? 11 : visual.id === 'snow' ? 29 : 47);
      const periodMs = visual.id === 'rain' ? 1150 : visual.id === 'snow' ? 5200 : 7800;
      const phase = ((elapsedMs / periodMs + hash(seed)) % 1 + 1) % 1;
      const drift = visual.id === 'rain' ? 0.055 : visual.id === 'snow' ? 0.018 : 0.006;
      const sway = visual.id === 'snow' ? Math.sin((elapsedMs / 900 + seed) * Math.PI * 2) * 0.012 : 0;
      return {
        index,
        kind: visual.id,
        x: ((hash(seed + 1) + phase * drift + sway) % 1 + 1) % 1,
        y: phase,
        phase,
        speed: 1 / periodMs,
        opacity: visual.id === 'fog' ? 0.16 + hash(seed + 2) * 0.18 : 0.42 + hash(seed + 2) * 0.38,
        size: visual.id === 'rain' ? 1 : 1 + hash(seed + 3) * 2,
      };
    },
    shorelineAt(x, y) { return waterway.shorelineIndex[`${x},${y}`] || null; },
    waterAt(x, y) { return waterway.tileIndex[`${x},${y}`] || null; },
    interactablesAt(x, y, mode = 'target') {
      const index = mode === 'access' ? interactableAccessIndex : interactableIndex;
      return (index[`${x},${y}`] || []).slice();
    },
    // Return the full interaction geometry for a tile hit, distinguishing the
    // resource/fixture target from the outdoor tile where a resident stands.
    // A tile may serve several affordances, so preserve every matching item.
    interactionApproachesAt(x, y) {
      if (!mapQueries.inBounds(x, y)) return [];
      const key = `${x},${y}`;
      const approaches = [];
      for (const item of interactableIndex[key] || []) {
        approaches.push({ item, role: 'target', target: { x: item.x, y: item.y }, access: item.access,
          facing: item.facing || (item.x < item.access.x ? 'left' : item.x > item.access.x ? 'right' : item.y < item.access.y ? 'up' : 'down') });
      }
      for (const item of interactableAccessIndex[key] || []) {
        approaches.push({ item, role: 'access', target: { x: item.x, y: item.y }, access: item.access,
          facing: item.facing || (item.x < item.access.x ? 'left' : item.x > item.access.x ? 'right' : item.y < item.access.y ? 'up' : 'down') });
      }
      return approaches;
    },
    // Convert a Canvas-space pointer hit once, retaining the tile coordinate so
    // hover/click code can share the exact same interaction geometry lookup.
    interactionApproachesAtPixel(px, py) {
      const hit = mapQueries.tileAtPixel(px, py);
      if (!hit) return null;
      return { ...hit, approaches: mapQueries.interactionApproachesAt(hit.x, hit.y) };
    },
    interactionOptionsAt(x, y, mode = 'both') {
      if (!mapQueries.inBounds(x, y)) return [];
      const resolvedMode = mode === 'target' || mode === 'access' ? mode : 'both';
      const targets = resolvedMode === 'access' ? [] : interactableIndex[`${x},${y}`] || [];
      const accesses = resolvedMode === 'target' ? [] : interactableAccessIndex[`${x},${y}`] || [];
      const options = [];
      const append = (item, role) => options.push({
        item,
        role,
        target: { x: item.x, y: item.y },
        access: item.access,
        facing: item.facing || (item.x < item.access.x ? 'left' : item.x > item.access.x ? 'right' : item.y < item.access.y ? 'up' : 'down'),
        actions: item.actions.slice(),
        capabilities: (item.capabilities || []).slice(),
      });
      for (const item of targets) append(item, 'target');
      for (const item of accesses) append(item, 'access');
      return options;
    },
    interactionOptionsAtPixel(px, py, mode = 'both') {
      const hit = mapQueries.tileAtPixel(px, py);
      if (!hit) return null;
      return { ...hit, options: mapQueries.interactionOptionsAt(hit.x, hit.y, mode) };
    },
    // Collect affordances in a tile-space viewport without scanning every
    // interactable. Row indexes are x-sorted, so a narrow viewport begins at
    // its first visible role rather than replaying each row's western prefix.
    // Targets and access tiles are merged in row-major order, retaining the
    // established target-before-access tie break and per-item role deduplication.
    interactablesInBounds(bounds, mode = 'both') {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const resolvedMode = mode === 'target' || mode === 'access' ? mode : 'both';
      const left = Math.max(0, Math.floor(bounds.x));
      const top = Math.max(0, Math.floor(bounds.y));
      const right = Math.min(cols, Math.ceil(bounds.x + bounds.w));
      const bottom = Math.min(rows, Math.ceil(bounds.y + bounds.h));
      if (left >= right || top >= bottom) return [];
      if (resolvedMode === 'target' || resolvedMode === 'access') {
        const rowsByRole = resolvedMode === 'target' ? interactablesByTargetRow : interactablesByAccessRow;
        const role = resolvedMode;
        const visible = [];
        for (let y = top; y < bottom; y += 1) {
          const row = rowsByRole[y];
          let index = lowerBoundInteractableX(row, left);
          while (index < row.length && row[index].x < right) {
            visible.push({ item: row[index].item, roles: [role] });
            index += 1;
          }
        }
        return visible;
      }
      const found = new Map();
      const addRole = (item, role) => {
        let result = found.get(item.id);
        if (!result) {
          result = { item, roles: [] };
          found.set(item.id, result);
        }
        if (result.roles[0] !== role && result.roles[result.roles.length - 1] !== role) result.roles.push(role);
      };
      for (let y = top; y < bottom; y += 1) {
        const targetRow = interactablesByTargetRow[y];
        const accessRow = interactablesByAccessRow[y];
        const targetStart = resolvedMode === 'access' ? targetRow.length : lowerBoundInteractableX(targetRow, left);
        const accessStart = resolvedMode === 'target' ? accessRow.length : lowerBoundInteractableX(accessRow, left);
        let targetIndex = targetStart;
        let accessIndex = accessStart;
        while (targetIndex < targetRow.length && targetRow[targetIndex].x < right
          || accessIndex < accessRow.length && accessRow[accessIndex].x < right) {
          const target = targetRow[targetIndex];
          const access = accessRow[accessIndex];
          if (access === undefined || (target !== undefined
            && (target.x < access.x || target.x === access.x))) {
            addRole(target.item, 'target');
            targetIndex += 1;
          } else {
            addRole(access.item, 'access');
            accessIndex += 1;
          }
        }
      }
      return [...found.values()];
    },
    interactablesInPixelBounds(px, py, width, height, scale = 1, mode = 'both') {
      if (![px, py, width, height, scale].every(Number.isFinite) || width <= 0 || height <= 0 || scale <= 0) return [];
      const tileSize = mapMeta.tileSize * scale;
      return mapQueries.interactablesInBounds({ x: px / tileSize, y: py / tileSize, w: width / tileSize, h: height / tileSize }, mode);
    },
    // Select visible landmarks by their marker tile or footprint. Bounds use
    // The landmark directory is compact and stable, so filtering its authored
    // extents is cheaper than walking every visible tile and deduplicating the
    // same bridge/building/field landmark across its footprint. Keep declaration
    // order and half-open bounds semantics for predictable overlays.
    landmarksInBounds(bounds, options = {}) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const query = options && typeof options === 'object' ? options : {};
      const asFilter = (plural, singular) => {
        const value = query[plural] !== undefined ? query[plural] : query[singular];
        if (value == null || value === '') return null;
        if (Array.isArray(value)) return new Set(value.filter((entry) => typeof entry === 'string' && entry.length));
        return typeof value === 'string' ? new Set([value]) : new Set();
      };
      const kinds = asFilter('kinds', 'kind');
      const tags = asFilter('tags', 'tag');
      if ([kinds, tags].some((filter) => filter && filter.size === 0)) return [];
      const left = Math.max(0, bounds.x);
      const top = Math.max(0, bounds.y);
      const right = Math.min(cols, bounds.x + bounds.w);
      const bottom = Math.min(rows, bounds.y + bounds.h);
      if (left >= right || top >= bottom) return [];
      return landmarks.filter((landmark) => {
        if (kinds && !kinds.has(landmark.kind)) return false;
        if (tags && !landmark.tags.some((tag) => tags.has(tag))) return false;
        const extent = landmark.bounds || { x: landmark.position.x, y: landmark.position.y, w: 1, h: 1 };
        return extent.x < right && extent.x + extent.w > left
          && extent.y < bottom && extent.y + extent.h > top;
      });
    },
    // Resolve the visible landmark list directly from a Canvas-space viewport.
    landmarksInPixelBounds(px, py, width, height, scale = 1, options = {}) {
      if (![px, py, width, height, scale].every(Number.isFinite) || width <= 0 || height <= 0 || scale <= 0) return [];
      const tileSize = mapMeta.tileSize * scale;
      return mapQueries.landmarksInBounds({ x: px / tileSize, y: py / tileSize, w: width / tileSize, h: height / tileSize }, options);
    },
    // Decoration records are row-major. Restrict both axes with binary searches
    // so a narrow viewport does not scan the full catalog (or every map row).
    decorationsInBounds(bounds, options = {}) {
      if (!bounds || ![bounds.x, bounds.y, bounds.w, bounds.h].every(Number.isFinite) || bounds.w <= 0 || bounds.h <= 0) return [];
      const query = options && typeof options === 'object' ? options : {};
      const rawTypes = query.types !== undefined ? query.types : query.type;
      const types = rawTypes == null || rawTypes === '' ? null
        : Array.isArray(rawTypes) ? new Set(rawTypes.filter((value) => typeof value === 'string' && value.length))
          : typeof rawTypes === 'string' ? new Set([rawTypes]) : new Set();
      if (types && !types.size) return [];
      const left = Math.max(0, bounds.x);
      const top = Math.max(0, bounds.y);
      const right = Math.min(cols, bounds.x + bounds.w);
      const bottom = Math.min(rows, bounds.y + bounds.h);
      if (left >= right || top >= bottom) return [];
      const firstRow = Math.max(0, Math.floor(top));
      const lastRow = Math.min(rows, Math.ceil(bottom));
      const visible = [];
      for (let y = firstRow; y < lastRow; y += 1) {
        const row = decorationsByRow[y];
        let low = 0;
        let high = row.length;
        while (low < high) {
          const middle = (low + high) >>> 1;
          if (row[middle].x + 1 <= left) low = middle + 1;
          else high = middle;
        }
        for (let i = low; i < row.length && row[i].x < right; i += 1) {
          if (!types || types.has(row[i].type)) visible.push(row[i]);
        }
      }
      return visible;
    },
    decorationsInPixelBounds(px, py, width, height, scale = 1, options = {}) {
      if (![px, py, width, height, scale].every(Number.isFinite) || width <= 0 || height <= 0 || scale <= 0) return [];
      const tileSize = mapMeta.tileSize * scale;
      return mapQueries.decorationsInBounds({ x: px / tileSize, y: py / tileSize, w: width / tileSize, h: height / tileSize }, options);
    },
    // Viewport interaction menu data is assembled from the same spatial index
    // as the lightweight hit query, then filtered without scanning the town.
    // Returned item references stay canonical; action arrays are copied so UI
    // code can safely add temporary presentation state.
    interactionOptionsInBounds(bounds, options = {}) {
      const query = options && typeof options === 'object' ? options : {};
      const mode = query.mode === 'target' || query.mode === 'access' ? query.mode : 'both';
      const asFilter = (plural, singular) => {
        const value = query[plural] !== undefined ? query[plural] : query[singular];
        if (value == null || value === '') return null;
        if (Array.isArray(value)) return new Set(value.filter((entry) => typeof entry === 'string' && entry.length));
        return typeof value === 'string' ? new Set([value]) : new Set();
      };
      const locations = asFilter('locations', 'location');
      const types = asFilter('types', 'type');
      const actions = asFilter('actions', 'action');
      if ([locations, types, actions].some((filter) => filter && filter.size === 0)) return [];
      const visible = mapQueries.interactablesInBounds(bounds, mode);
      const optionsInView = [];
      for (const { item, roles } of visible) {
        if ((locations && !locations.has(item.location))
          || (types && !types.has(item.type))) continue;
        const itemActions = item.actions || [];
        const itemCapabilities = item.capabilities || [];
        let matchingActions = null;
        let matchingCapabilities = null;
        if (actions) {
          for (const action of itemActions) {
            if (actions.has(action)) {
              if (!matchingActions) matchingActions = [];
              matchingActions.push(action);
            }
          }
          if (!matchingActions) continue;
          if (itemCapabilities.length) {
            matchingCapabilities = [];
            for (const capability of itemCapabilities) {
              if (actions.has(capability.action)) matchingCapabilities.push(capability);
            }
          }
        }
        optionsInView.push({
          item,
          roles: roles.slice(),
          actions: matchingActions || itemActions.slice(),
          capabilities: matchingCapabilities || itemCapabilities.slice(),
        });
      }
      return optionsInView;
    },
    // Resolve a place's available affordances without making callers know the
    // internal index key format. An unknown place/action is intentionally empty
    // so AI choice code can treat it as an unavailable option.
    interactablesFor(locationId, action = null) {
      const items = action == null
        ? interactablesByLocation[locationId]
        : interactablesByLocationAndAction[`${locationId}:${action}`];
      return items ? items.slice() : [];
    },
    actionsAt(x, y, mode = 'access') {
      const index = mode === 'access' ? actionsByAccessTile : actionsByTargetTile;
      const actions = index[`${x},${y}`];
      return actions ? [...actions] : [];
    },
    locationActions(locationId) {
      const actions = actionsByLocation[locationId];
      return actions ? [...actions] : [];
    },
    isInteractable(x, y, action = null, mode = 'access') {
      const items = mapQueries.interactablesAt(x, y, mode);
      return action == null ? items.length > 0 : items.some((item) => item.actions.includes(action));
    },
    decorationsAt(type) { return (decorationsByType[type] || []).slice(); },
    interactionOptions(action, locationId = null) {
      const options = interactionCatalog[action] || [];
      const matching = locationId == null ? options : options.filter(({ item }) => item.location === locationId);
      // Catalog entries are wrapper objects too; return fresh wrappers so a UI
      // can annotate or replace item/capability fields without corrupting the
      // shared action catalog. The referenced map definitions remain canonical.
      return matching.map(({ item, capability }) => ({ item, capability }));
    },
    activityWindowsAt(hour) {
      if (!Number.isFinite(hour)) return [];
      return activityWindows.filter((window) => hour >= window.hours[0] && hour < window.hours[1]);
    },
  };
  const mapContract = {
    version: 2,
    dimensions: { tile: 16, cols, rows },
    locationIds: locationOrder.slice(),
    terrainSymbols: Object.keys(tileMetadata),
    guarantees: {
      pathsAreOrthogonal: true,
      waterCrossing: 'bridge-only',
      buildingDoorsRemainSolid: true,
      interactionAccessIsWalkable: true,
      residentAnchorsAreOutdoor: true,
      sandboxChoicesAreOpenEnded: true,
    },
    indexes: ['locationDirectory', 'pathTileIndex', 'pathStepPositionsById', 'pathStepIndex', 'pathTilesAt', 'pathTilesAtPixel', 'pathStepsAt', 'pathStepsAtPixel', 'pathStepAt', 'pathStepAtPixel', 'pathSegmentsAt', 'pathSegmentsAtPixel', 'pathSegmentsInBounds', 'pathSegmentsInPixelBounds', 'routeSteps', 'routeStepAt', 'routeStepsAt', 'routeStepsAtPixel', 'routeHitAtPixel', 'routeSegments', 'routeSegmentAt', 'routeSegmentsAt', 'routeSegmentsAtPixel', 'routeSegmentsInBounds', 'routeSegmentsInPixelBounds', 'tileRouteHit', 'tileRouteHitAtPixel', 'interactableById', 'landmarkById', 'landmarkTileIndex', 'decorationTileIndex', 'decorationsInBounds', 'decorationsInPixelBounds', 'tilesInBounds', 'tilesInPixelBounds', 'pathsInBounds', 'pathsInPixelBounds', 'pathTilesInBounds', 'pathTilesInPixelBounds', 'viewportInBounds', 'viewportInPixelBounds', 'landmarksInBounds', 'landmarksInPixelBounds', 'regionsAt', 'regionsInBounds', 'region', 'activityZonesAt', 'activityZonesAtPixel', 'activityZonesInBounds', 'activityZonesInPixelBounds', 'activityZone', 'districtsAt', 'districtsInBounds', 'district', 'districtsForLandmark', 'districtsForLocation', 'locationsInBounds', 'locationAt', 'crossingsInBounds', 'waterwayInBounds', 'farmPlotsInBounds', 'locationsWithinTravelDistance', 'waterAt', 'shorelineAt', 'interactionCatalog', 'pathSampleAtTime', 'routeSampleAtTime', 'tileRouteMotion', 'tileRouteSampleAtTime', 'interactableRoute', 'interactableRouteSampleAtTime', 'nearestReachableInteractables', 'interactionApproachesAt', 'interactionApproachesAtPixel', 'interactionOptionsAt', 'interactionOptionsAtPixel', 'interactablesInBounds', 'interactablesInPixelBounds', 'interactionOptionsInBounds', 'travelDurationMs'],
  };

  window.PixelMap = { tile: 16, cols, rows, tiles, tileVariants, autotileGroups, autotileMasks, renderHints, mapMeta, mapContract, mapQueries, validate, tileLegend, locationOrder, buildings, buildingById, buildingTileIndex, buildingDoorIndex, buildingAccessIndex, anchors, locationAnchorIndex, paths, pathById, pathNodeIndex, pathTileIndex, pathTilesById, pathStepsById, pathStepIndex, pathDistanceById, pathSegmentsById, pathGraph, locationPathIndex, locationRouteIndex, routeMotionByKey, crossings, interactables, landmarks, landmarkById, landmarksByTile, landmarksByKind, landmarkTileIndex, decorationTileIndex, interactionRules, activityMotion, interactionResourceByType, resourceRules, interactableIndex, interactableAccessIndex, interactableById, interactablesByLocation, interactablesByAction, interactablesByType, interactablesByLocationAndAction, interactionCatalog, terrainRules, tileMetadata, decorations, decorationIndex, decorationsByType, spawnZones, districts, districtById, districtsByTile, districtsByLandmark, farmPlots, waterway, locationDirectory, locationProfiles, regions, activityZones, activityZoneById, activityZonesByTile, sandbox, activityWindows, walkableTiles, walkableIndex, interactionTiles, interactionIndex, sampleMotionAtTime, samplePathAtTime, sampleRouteAtTime };
})();
