'use strict';
(() => {
  const fallback = (() => {
    const tile = 16, cols = 40, rows = 28;
    const places = [
      ['square', '广场', 6, 6, 4, 3, '#a6956a'], ['cafe', '咖啡馆', 14, 4, 4, 4, '#a65d4d'],
      ['library', '图书馆', 22, 5, 4, 4, '#657e5b'], ['park', '公园', 7, 14, 5, 4, '#668b4f'],
      ['market', '市场', 16, 12, 5, 4, '#bd914c'], ['bakery', '面包房', 25, 11, 4, 4, '#a76645'],
      ['clinic', '诊所', 5, 22, 4, 4, '#b7655b'], ['school', '学校', 14, 21, 5, 4, '#c4a45b'],
      ['workshop', '工坊', 24, 20, 5, 4, '#8b6848'], ['river', '河岸', 33, 20, 4, 3, '#568d88'],
      ['homes', '住宅区', 34, 5, 4, 5, '#79865b'], ['townhall', '镇公所', 31, 12, 5, 4, '#89916c'],
    ];
    const buildings = places.filter(([id]) => !['park', 'river'].includes(id)).map(([id, name, x, y, w, h, roof]) => ({ id, name, x, y, w, h, roof, wall: '#d4bd83', door: '#644b35' }));
    const anchors = Object.fromEntries(places.map(([id, , x, y, w, h]) => [id, { x: x + w / 2, y: y + h + 1 }]));
    const tiles = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => {
      if (x >= 35 || (x >= 32 && y > 18 && !(x <= 35 && y >= 20 && y <= 22))) return 'W';
      if (x >= 32 && x <= 35 && y >= 20 && y <= 22) return 'B';
      if (y >= 25 && y <= 26 && x >= 17 && x <= 27) return 'F';
      if (y === 24 && x >= 16 && x <= 28) return 'f';
      return (x * 13 + y * 7) % 31 === 0 ? 'S' : 'G';
    }));
    return {
      tile, cols, rows, tiles, buildings, anchors,
      paths: [['square', 'cafe'], ['cafe', 'library'], ['library', 'homes'], ['square', 'market'],
        ['market', 'bakery'], ['bakery', 'townhall'], ['market', 'school'], ['school', 'clinic'],
        ['school', 'workshop'], ['workshop', 'river'], ['park', 'market'], ['market', 'townhall']],
    };
  })();
  const colors = { G: '#78a95e', D: '#b89a68', W: '#57989a', B: '#8d6845', A: '#7da34e', C: '#7da34e', T: '#397247', f: '#d6c38b', Q: '#91a477', H: '#d4bd83', S: '#91a477', L: '#91a477' };
  const palette = { mei: '#e9a878', jun: '#6d9db1', an: '#a38ab4', bo: '#6da894', qing: '#e2bf69', lin: '#91a77d', wei: '#d87e70', tao: '#64a8b3', yue: '#aa86c0', ke: '#83ae8f', ning: '#a5c277', mo: '#c89867' };
  const placeNames = { square: '广场', cafe: '咖啡馆', library: '图书馆', park: '公园', market: '市场', bakery: '面包房', clinic: '诊所', school: '学校', workshop: '工坊', river: '河岸', homes: '住宅区', townhall: '镇公所' };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  // Keep ambient/action phases stable per resident instead of deriving them
  // from the length of an ID. The latter made equally named IDs animate in
  // lockstep; a deterministic hash gives each resident a distinct rhythm.
  const residentSeed = id => [...String(id || '')].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
  const residentPhase = id => (residentSeed(id) % 997) / 997;
  // One ordering rule for painter order and exact-distance hit ties: greater
  // ground depth and later stable IDs are visually in front.
  const compareResidentDepth = (depthA, idA, depthB, idB) => depthA - depthB || String(idA).localeCompare(String(idB));
  const phase = time => {
    const match = String(time || '').match(/(\d{2}):(\d{2})/);
    const h = Number(match?.[1] || 12), m = Number(match?.[2] || 0), value = h + m / 60;
    return value < 5 || value >= 20 ? 'night' : value < 9 ? 'morning' : value < 17 ? 'day' : 'dusk';
  };

  function mount(canvas, getState) {
    // The app normally mounts once, but hot reloads or an embedding page may
    // mount the same canvas again. Tear down the prior owner before attaching
    // listeners/observers so pointer and animation handlers cannot multiply.
    canvas.__pixelSceneCleanup?.();
    let ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return () => {};
    const map = window.PixelMap || fallback;
    const sprites = window.PixelSprites || {};
    const tile = map.tile || 16, cols = map.cols || 40, rows = map.rows || 28;
    const cameraHints = map.renderHints?.camera || {};
    const minZoom = Number.isFinite(cameraHints.minZoom) ? cameraHints.minZoom : 0.75;
    const maxZoom = Number.isFinite(cameraHints.maxZoom) ? cameraHints.maxZoom : 3;
    const zoomStep = Number.isFinite(cameraHints.zoomStep) && cameraHints.zoomStep > 0 ? cameraHints.zoomStep : 0.125;
    const motionHints = map.renderHints?.motion || {};
    const tileTravelMs = Number.isFinite(motionHints.tileTravelMs) && motionHints.tileTravelMs > 0 ? motionHints.tileTravelMs : 180;
    const walkCycleMs = Number.isFinite(motionHints.walkCycleMs) && motionHints.walkCycleMs > 0 ? motionHints.walkCycleMs : 360;
    const walkFrames = Number.isFinite(motionHints.walkFrames) && motionHints.walkFrames > 0 ? motionHints.walkFrames : 4;
    const arrivalEaseMs = Number.isFinite(motionHints.arrivalEaseMs) && motionHints.arrivalEaseMs > 0 ? motionHints.arrivalEaseMs : 120;
    const turnEaseMs = Number.isFinite(motionHints.turnEaseMs) && motionHints.turnEaseMs > 0 ? motionHints.turnEaseMs : 100;
    const cameraEaseMs = Number.isFinite(motionHints.cameraEaseMs) && motionHints.cameraEaseMs > 0 ? motionHints.cameraEaseMs : 180;
    const gaitFrameDistance = tile * walkCycleMs / tileTravelMs / walkFrames;
    let width = 1, height = 1, dpr = 1, zoom = 1, camX = 0, camY = 0;
    let aimZoom = 1, aimCamX = 0, aimCamY = 0;
    let drag = null, suppressClickUntil = 0, raf = 0, last = 0, elapsed = 0, state;
    let panInertia = null;
    let visualClock = null, visualClockTarget = null, visualClockStart = 0, visualClockChangedAt = 0;
    let seasonalWash = null, seasonalWashTarget = null, seasonalWashStart = 0, seasonalWashChangedAt = 0;
    let weatherOpacity = 0, weatherOpacityStart = 0, weatherOpacityTarget = 0, weatherOpacityChangedAt = 0;
    let staticCanvas = null, staticCtx = null, staticDirty = true;
    let disposed = false;
    const reduceMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reduceMotion = !!reduceMotionQuery?.matches;
    let autoFollow = true, followedResident = null, selectedResident = null, selectedLocation = null, overviewHover = null, overviewLocationHover = null;
    const previous = new Map(), walks = new Map(), arrivals = new Map(), facing = new Map(), turns = new Map(), bubbles = new Map(), activityTransitions = new Map();
    let lastEvents = new Set(), lastBubbleEvents = null, lastBubbleTick = null, eventLookupSource = null, eventLookup = new Map(), tileset = null, atlasReady = false, characters = null, charactersReady = false;
    const atlasCells = [], spriteGroups = [];
    let characterColumns = 0, characterRows = 0;
    const spriteSeeds = new Map();
    const atlasKey = (x, y) => `${x}:${y}`;
    const eventKey = event => event?.id ?? [event?.type, event?.day, event?.time, event?.text, ...(event?.people || [])].join('|');
    const activityText = value => {
      if (!value || typeof value !== 'object') return value;
      // State adapters may expose an activity as { key, label } or { activity, name }.
      return value.key || value.id || value.type || value.activity || value.action
        || value.name || value.label || value.text || '';
    };
    const activityKey = value => String(activityText(value) ?? '').toLowerCase().trim();
    const goalText = resident => String(activityText(resident?.goalActivity || resident?.goal || '') || '').trim();
    const goalProgress = resident => {
      const value = Number(resident?.goalProgress);
      return Number.isFinite(value) ? clamp(value, 0, 100) : null;
    };
    const anchors = map.anchors || {}, placeIds = Object.keys(placeNames);
    // Normalize both the original landmark-edge format and the richer map
    // contract ({nodes:[[x,y], ...]}). The renderer then shares one road graph
    // for terrain styling and resident travel without mutating API state.
    const rawPaths = Array.isArray(map.paths) ? map.paths : [];
    const roadPaths = [], pathSegments = [], coordinateNodes = new Map();
    const pointFor = value => {
      let point = null;
      if (Array.isArray(value) && value.length >= 2) point = { x: Number(value[0]), y: Number(value[1]) };
      else if (value && typeof value === 'object') point = { x: Number(value.x), y: Number(value.y) };
      else if (typeof value === 'string' && anchors[value]) point = { x: Number(anchors[value].x), y: Number(anchors[value].y) };
      return point && Number.isFinite(point.x) && Number.isFinite(point.y) ? point : null;
    };
    const pointKey = point => `${point.x},${point.y}`;
    const addCoordinateEdge = (a, b) => {
      if (!a || !b || (a.x === b.x && a.y === b.y)) return;
      const aKey = pointKey(a), bKey = pointKey(b);
      if (!coordinateNodes.has(aKey)) coordinateNodes.set(aKey, { point: a, next: new Set() });
      if (!coordinateNodes.has(bKey)) coordinateNodes.set(bKey, { point: b, next: new Set() });
      coordinateNodes.get(aKey).next.add(bKey); coordinateNodes.get(bKey).next.add(aKey);
      pathSegments.push({ a, b });
    };
    for (const path of rawPaths) {
      if (Array.isArray(path) && path.length >= 2) {
        const allIds = path.every(value => typeof value === 'string');
        const nodes = path.map(pointFor).filter(Boolean);
        if (allIds) {
          for (let i = 1; i < path.length; i += 1) roadPaths.push([path[i - 1], path[i]]);
        }
        for (let i = 1; i < nodes.length; i += 1) {
          const a = nodes[i - 1], b = nodes[i];
          if (allIds) {
            const bend = { x: Math.round((a.x + b.x) / 2), y: a.y };
            addCoordinateEdge(a, bend); addCoordinateEdge(bend, b);
          } else addCoordinateEdge(a, b);
        }
        continue;
      }
      const nodes = Array.isArray(path?.nodes) ? path.nodes.map(pointFor).filter(Boolean) : [];
      for (let i = 1; i < nodes.length; i += 1) addCoordinateEdge(nodes[i - 1], nodes[i]);
    }
    // Lowercase `f` is also the legacy map's fence code, so it cannot by
    // itself identify the richer lowercase terrain legend. Detect that format
    // from its unambiguous road/water/bridge/house/field/crop codes instead.
    const modernLegend = rawPaths.some(path => !Array.isArray(path) || path.some?.(value => typeof value !== 'string'))
      || (map.tiles || []).some(row => row?.some(code => ['g', 'r', 'w', 'b', 'h', 't', 'c'].includes(code)));
    const canonicalTile = code => modernLegend
      ? ({ g: 'G', G: 'G', f: 'G', r: 'D', w: 'W', b: 'B', t: 'A', c: 'C', F: 'Q', T: 'T', m: 'S', l: 'L', p: 'S', h: 'H' }[code] || code)
      : code;
    const isHomeLand = (x, y) => !modernLegend && ((x >= 34 && x <= 39 && y >= 3 && y <= 12)
      || (x >= 34 && x <= 36 && y >= 13 && y <= 24));
    const roadPointNear = (x, y, segment) => {
      const { a, b } = segment;
      if (Math.abs(a.y - b.y) < 0.01) return Math.abs(y - a.y) <= 0.8 && x >= Math.min(a.x, b.x) - 0.8 && x <= Math.max(a.x, b.x) + 0.8;
      if (Math.abs(a.x - b.x) < 0.01) return Math.abs(x - a.x) <= 0.8 && y >= Math.min(a.y, b.y) - 0.8 && y <= Math.max(a.y, b.y) + 0.8;
      return false;
    };
    const isRoad = (x, y) => pathSegments.some(segment => roadPointNear(x, y, segment));
    const nearBuilding = (x, y) => (map.buildings || []).some(item => x >= item.x - 2 && x <= item.x + item.w + 2 && y >= item.y - 2 && y <= item.y + item.h + 2);
    const nearAnchor = (x, y) => Object.values(anchors).some(point => Math.abs(point.x - x) < 3 && Math.abs(point.y - y) < 3);
    const isModernMap = modernLegend;
    const mapPoint = point => ({ x: point.x * tile, y: point.y * tile });
    const coordinateRoute = (from, to) => {
      if (!isModernMap || !coordinateNodes.size) return null;
      const start = pos(from), finish = pos(to);
      const nearest = target => [...coordinateNodes.entries()].reduce((best, [key, node]) => {
        const distance = Math.hypot(node.point.x * tile - target.x, node.point.y * tile - target.y);
        return !best || distance < best.distance ? { key, distance } : best;
      }, null);
      const source = nearest(start), destination = nearest(finish);
      if (!source || !destination) return null;
      const queue = [source.key], previousNode = new Map([[source.key, null]]);
      while (queue.length) {
        const current = queue.shift(); if (current === destination.key) break;
        for (const next of coordinateNodes.get(current)?.next || []) {
          if (!previousNode.has(next)) { previousNode.set(next, current); queue.push(next); }
        }
      }
      if (!previousNode.has(destination.key)) return null;
      const points = [];
      for (let key = destination.key; key; key = previousNode.get(key)) points.unshift(coordinateNodes.get(key).point);
      return [start, ...points.map(mapPoint), finish]
        .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y);
    };
    const waterMarks = [], currentMarks = [], shoreMarks = [], riverFish = [], bridgeTiles = [], mineralTiles = [], farmTiles = [], cropTiles = [], flowerTiles = [], treeTiles = [], lampTiles = [];
    const waterLeaves = [];
    const riverLilies = [];
    const orchardBirds = isModernMap ? [
      { x: 56, y: 10, phase: .4 }, { x: 59, y: 15, phase: 2.3 }, { x: 58, y: 27, phase: 4.1 },
    ] : [];
    const orchardGroundFruit = isModernMap ? (map.interactables || [])
      .filter(item => item?.type === 'tree' && String(item.id || '').startsWith('orchard-tree-'))
      .flatMap((tree, index) => [[tree.x - 1, tree.y + 1], [tree.x + 1, tree.y + 1]]
        .filter(([x, y]) => ['G', 'f', 'g'].includes(canonicalTile(map.tiles?.[y]?.[x]))
          && !isRoad(x + .5, y + .5) && !nearAnchor(x + .5, y + .5)
          && !nearBuilding(x + .5, y + .5))
        .map(([x, y], fruitIndex) => ({ x, y, phase: (index * 2.1 + fruitIndex * 2.8) % (Math.PI * 2) }))) : [];
    const orchardSquirrels = isModernMap ? (map.interactables || [])
      .filter(item => item?.type === 'tree' && String(item.id || '').startsWith('orchard-tree-'))
      .map((tree, index) => ({ x: tree.x + .5, y: tree.y + 1.1, phase: index * 2.2 + .6 })) : [];
    const clotheslines = [];
    const gardenBeds = [];
    const yardSpinners = [];
    const canopySeeds = [];
    const weatherPuddles = [];
    const cloudShadowTiles = [];
    const grassTufts = [];
    const meadowSeeds = [];
    const woodlandFireflies = isModernMap ? [
      { x: 0.7, y: 2.4, phase: 0.2 }, { x: 2.4, y: 6.2, phase: 1.7 },
      { x: 4.6, y: 2.8, phase: 3.1 }, { x: 3.7, y: 5.1, phase: 4.4 },
      { x: 0.7, y: 5.4, phase: 5.6 },
    ] : [];
    const woodlandButterflies = isModernMap ? [
      { x: 2.6, y: 2.2, phase: 0.3, color: '#f3d87a' },
      { x: 4.5, y: 4.3, phase: 2.4, color: '#efb7a6' },
      { x: 2.4, y: 6.2, phase: 4.1, color: '#d9c2ef' },
    ] : [];
    const woodlandFungi = [];
    const squareBunting = isModernMap ? [
      { x: 10.45, y: 9.1, phase: .2, color: '#d88764' },
      { x: 11.45, y: 9.1, phase: 1.1, color: '#e8c96c' },
      { x: 12.45, y: 9.1, phase: 2.0, color: '#83b69a' },
      { x: 13.45, y: 9.1, phase: 2.9, color: '#9f91bd' },
      { x: 14.45, y: 9.1, phase: 3.8, color: '#d88764' },
    ] : [];
    if (isModernMap) {
      // A few tiny forest-floor clusters make the northwest clearing feel
      // explorable without pretending these visual props are collectible state.
      for (const [x, y] of [[8, 2], [10, 5], [8, 7], [11, 2]]) {
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        if (['G', 'f', 'g'].includes(code) && !isRoad(x + .5, y + .5)
          && !nearAnchor(x + .5, y + .5) && !nearBuilding(x + .5, y + .5)
          && !treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 1.5)) {
          woodlandFungi.push({ x, y, phase: (x * 1.7 + y * 2.9) % (Math.PI * 2), variant: (x + y) % 3 });
        }
      }
    }
    const woodlandFerns = [];
    if (isModernMap) {
      // Ferns hug the woodland edge, away from paths and interactive anchors.
      for (const [x, y] of [[7, 1], [9, 4], [7, 6], [12, 3], [2, 8], [5, 9]]) {
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        if (['G', 'f', 'g'].includes(code) && !isRoad(x + .5, y + .5)
          && !nearAnchor(x + .5, y + .5) && !nearBuilding(x + .5, y + .5)
          && !treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 1.3)) {
          woodlandFerns.push({ x, y, phase: (x * 2.1 + y * 1.3) % (Math.PI * 2), variant: (x + y) % 3 });
        }
      }
    }
    const woodlandBerryShrubs = [];
    if (isModernMap) {
      // Low berry shrubs add a distinct woodland understory silhouette; these
      // are scenery only and stay clear of trails, trees, buildings, and anchors.
      for (const [x, y] of [[1, 1], [5, 3], [10, 8], [3, 9], [12, 6]]) {
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        if (['G', 'f', 'g'].includes(code) && !isRoad(x + .5, y + .5)
          && !nearAnchor(x + .5, y + .5) && !nearBuilding(x + .5, y + .5)
          && !treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 1.1)) {
          woodlandBerryShrubs.push({ x, y, phase: (x * 1.7 + y * 2.2) % (Math.PI * 2), variant: (x * 3 + y) % 3 });
        }
      }
    }
    const woodlandFallenLogs = [];
    if (isModernMap) {
      // Fallen timber adds a horizontal forest-floor landmark distinct from the
      // upright tree canopy and small understory plants. Keep each log on clear
      // grass, away from navigation, landmarks, buildings, and standing trees.
      for (const [x, y] of [[1, 8], [6, 1], [11, 7], [4, 5]]) {
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        if (['G', 'f', 'g'].includes(code) && !isRoad(x + .5, y + .5)
          && !nearAnchor(x + .5, y + .5) && !nearBuilding(x + .5, y + .5)
          && !treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 1.5)) {
          woodlandFallenLogs.push({ x, y, phase: (x * 1.3 + y * 2.1) % (Math.PI * 2), variant: (x + y * 2) % 3 });
        }
      }
    }
    const woodlandStones = [];
    if (isModernMap) {
      // Weathered stones add a low cool silhouette to the forest floor, distinct
      // from mineral nodes and the taller understory clusters. Keep them sparse.
      for (const [x, y] of [[2, 4], [9, 1], [12, 8], [4, 10], [10, 10]]) {
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        const crowded = woodlandFallenLogs.some(log => Math.hypot(log.x - x, log.y - y) < 1.5)
          || woodlandFerns.some(fern => Math.hypot(fern.x - x, fern.y - y) < 1.2)
          || woodlandFungi.some(patch => Math.hypot(patch.x - x, patch.y - y) < 1.2)
          || woodlandBerryShrubs.some(shrub => Math.hypot(shrub.x - x, shrub.y - y) < 1.2);
        if (['G', 'f', 'g'].includes(code) && !crowded && !isRoad(x + .5, y + .5)
          && !nearAnchor(x + .5, y + .5) && !nearBuilding(x + .5, y + .5)
          && !treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 1.5)) {
          woodlandStones.push({ x, y, phase: (x * 2.3 + y * 1.1) % (Math.PI * 2), variant: (x + y) % 3 });
        }
      }
    }
    const woodlandLeafLitter = [];
    const woodlandSunflecks = isModernMap ? [
      { x: 0, y: 0, phase: .2 }, { x: 3, y: 4, phase: 1.8 },
      { x: 6, y: 7, phase: 3.1 }, { x: 11, y: 0, phase: 4.4 },
      { x: 0, y: 10, phase: 5.5 }, { x: 6, y: 3, phase: 2.6 },
    ].filter(({ x, y }) => {
      const code = canonicalTile(map.tiles?.[y]?.[x]);
      return ['G', 'f', 'g'].includes(code) && !isRoad(x + .5, y + .5)
        && !nearAnchor(x + .5, y + .5) && !nearBuilding(x + .5, y + .5)
        && !treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 1.2);
    }) : [];
    if (isModernMap) {
      // Thin leaf drifts break up broad clearings without adding another plant
      // silhouette. Place only on open woodland grass and keep props legible.
      for (const [x, y] of [[3, 2], [9, 3], [11, 6], [2, 9], [10, 9]]) {
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        const occupied = [...woodlandFungi, ...woodlandFerns, ...woodlandBerryShrubs,
          ...woodlandFallenLogs, ...woodlandStones].some(prop => Math.hypot(prop.x - x, prop.y - y) < 1.25);
        if (['G', 'f', 'g'].includes(code) && !occupied && !isRoad(x + .5, y + .5)
          && !nearAnchor(x + .5, y + .5) && !nearBuilding(x + .5, y + .5)
          && !treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 1.4)) {
          woodlandLeafLitter.push({ x, y, phase: (x * 1.9 + y * 2.7) % (Math.PI * 2), variant: (x + y * 2) % 3 });
        }
      }
    }
    const woodlandTrailMarkers = [];
    if (isModernMap) {
      // Small cairns mark optional woodland branches without turning them into
      // destinations or changing the shared navigation graph.
      const trailDirectionAt = (x, y) => {
        let nearest = null;
        for (const segment of pathSegments) {
          const dx = segment.b.x - segment.a.x, dy = segment.b.y - segment.a.y;
          const lengthSq = dx * dx + dy * dy || 1;
          const t = clamp(((x - segment.a.x) * dx + (y - segment.a.y) * dy) / lengthSq, 0, 1);
          const distanceSq = (segment.a.x + dx * t - x) ** 2 + (segment.a.y + dy * t - y) ** 2;
          if (!nearest || distanceSq < nearest.distanceSq) nearest = { dx: segment.a.x + dx * t - x, dy: segment.a.y + dy * t - y, distanceSq };
        }
        if (!nearest) return 'right';
        return Math.abs(nearest.dx) > Math.abs(nearest.dy)
          ? (nearest.dx < 0 ? 'left' : 'right') : (nearest.dy < 0 ? 'up' : 'down');
      };
      for (const [x, y] of [[8, 1], [12, 5], [8, 9]]) {
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        const props = [...woodlandFungi, ...woodlandFerns, ...woodlandBerryShrubs,
          ...woodlandFallenLogs, ...woodlandStones, ...woodlandLeafLitter];
        if (['G', 'f', 'g'].includes(code) && !isRoad(x + .5, y + .5)
          && !nearAnchor(x + .5, y + .5) && !nearBuilding(x + .5, y + .5)
          && !treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 1.5)
          && !props.some(prop => Math.hypot(prop.x - x, prop.y - y) < 1.6)) {
          woodlandTrailMarkers.push({ x, y, variant: (x + y) % 3, direction: trailDirectionAt(x + .5, y + .5) });
        }
      }
    }
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
      const rawCode = map.tiles?.[y]?.[x];
      const code = canonicalTile(rawCode);
      if (modernLegend && rawCode === 'f') flowerTiles.push({ x, y, variant: (x * 7 + y * 11) % 4 });
      if (code === 'W' && !isHomeLand(x, y) && (x * 19 + y * 23) % 13 === 0) {
        currentMarks.push({ x, y, phase: (x * 7 + y * 11) % 17, direction: (x + y) % 2 ? 1 : -1 });
      }
      if (code === 'W' && !isHomeLand(x, y) && (x * 7 + y * 11) % 5 <= 1) {
        waterMarks.push({ x, y, offset: (x * 2 + y) % 4, row: (x + y) % 8, color: (x + y) % 3 ? '#a7d9ca' : '#c1e4d0' });
      }
      if (code === 'W' && !isHomeLand(x, y) && x > 6 && x < cols - 5 && (x * 17 + y * 29) % 47 === 0) {
        riverFish.push({ x, y, phase: (x * 3 + y * 5) % 19 });
      }
      if (code === 'W' && !isHomeLand(x, y) && (x * 31 + y * 17) % 97 === 0) {
        // A tiny seasonal leaf drifts along the current; pin its channel and
        // phase to the map so rerenders never spawn or teleport new debris.
        waterLeaves.push({ x, y, phase: (x * 13 + y * 7) % 29, direction: (x + y) % 2 ? 1 : -1 });
      }
      if (isModernMap && code === 'W' && !isHomeLand(x, y)
        && canonicalTile(map.tiles?.[y]?.[x - 1]) === 'W'
        && canonicalTile(map.tiles?.[y]?.[x + 1]) === 'W'
        && canonicalTile(map.tiles?.[y - 1]?.[x]) === 'W'
        && canonicalTile(map.tiles?.[y + 1]?.[x]) === 'W'
        && (x * 19 + y * 37) % 83 === 0) {
        // Sparse lily pads sit only in broad, uninterrupted water, away from
        // bridge edges and shorelines; fixed coordinates keep them calm.
        riverLilies.push({ x, y, phase: (x * 2.3 + y * 1.7) % (Math.PI * 2), bloom: (x + y) % 3 });
      }
      if (code === 'W' && !isHomeLand(x, y)) {
        const edges = [[-1, 0, 'left'], [1, 0, 'right'], [0, -1, 'top'], [0, 1, 'bottom']];
        for (const [dx, dy, side] of edges) {
          const adjacent = canonicalTile(map.tiles?.[y + dy]?.[x + dx]);
          if (adjacent !== 'W' && adjacent !== 'B') shoreMarks.push({ x, y, side, phase: (x * 13 + y * 7 + dx * 3 + dy) % 17 });
        }
      }
      if (code === 'B') bridgeTiles.push({ x, y });
      if (modernLegend && rawCode === 'm') mineralTiles.push({ x, y, variant: (x * 3 + y) % 3 });
      if (code === 'A') farmTiles.push({ x, y });
      if (code === 'C') cropTiles.push({ x, y });
      if (code === 'T') {
        treeTiles.push({ x, y });
        // Stable per-tree seed positions keep tiny canopy visitors sparse and
        // make them follow seasonal palette changes without extra map state.
        if ((x * 13 + y * 7) % 5 === 0) canopySeeds.push({
          x: x * tile + 3 + (x * 5 + y * 3) % 10,
          y: y * tile + 3 + (x * 2 + y * 11) % 6,
          phase: (x * 1.7 + y * 2.3) % (Math.PI * 2),
          color: (x + y) % 3,
        });
      }
      if (['L', 'l'].includes(code)) lampTiles.push({ x, y });
      if ((code === 'G' || code === 'D' || code === 'S') && isRoad(x + .5, y + .5)
        && !nearBuilding(x + .5, y + .5) && (x * 17 + y * 31) % 19 === 0) {
        // Wet/snowy ground accents are sparse, stable world props rather than
        // per-frame random marks. Their weather response is drawn below.
        weatherPuddles.push({ x, y, phase: (x * 1.7 + y * 2.3) % (Math.PI * 2), wide: (x + y) % 3 });
      }
      if (code === 'G' && !nearBuilding(x + .5, y + .5) && !isRoad(x + .5, y + .5)
        && !nearAnchor(x + .5, y + .5) && (x * 23 + y * 37) % 29 === 0) {
        // Sparse grass-only shade marks move slowly like high cloud cover,
        // adding soft daylight depth without washing out paths or landmarks.
        cloudShadowTiles.push({ x, y, phase: (x * 1.13 + y * 1.71) % (Math.PI * 2), span: 2 + (x + y) % 3 });
      }
      if (code === 'G' && !nearBuilding(x + .5, y + .5) && !isRoad(x + .5, y + .5)
        && !nearAnchor(x + .5, y + .5) && (x * 17 + y * 31) % 41 === 0) {
        // Sparse, low tufts add meadow texture without crowding routes, landmarks,
        // or existing flower clusters. Each tuft has a stable world-space phase.
        grassTufts.push({ x, y, phase: (x * 1.9 + y * 2.7) % (Math.PI * 2) });
      }
      if (code === 'G' && !nearBuilding(x + .5, y + .5) && !isRoad(x + .5, y + .5)
        && !nearAnchor(x + .5, y + .5) && (x * 29 + y * 13) % 53 === 0) {
        // Tiny meadow seed heads nod at a different cadence than the recent
        // grass tufts, creating a restrained second layer across open lawns.
        meadowSeeds.push({ x, y, phase: (x * 2.3 + y * 1.1) % (Math.PI * 2), height: 2 + (x + y) % 2 });
      }
    }
    const waterSkimmers = isModernMap
      ? waterMarks.filter((mark, index) => (mark.x * 13 + mark.y * 5 + index) % 11 === 0).slice(0, 12)
        .map((mark, index) => ({ x: mark.x + 0.5, y: mark.y + 0.5, phase: (index * 2.37 + mark.x * 0.31) % (Math.PI * 2) }))
      : [];
    const waterfowl = isModernMap
      ? waterMarks.filter((mark, index) => {
          const open = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([dx, dy]) =>
            canonicalTile(map.tiles?.[mark.y + dy]?.[mark.x + dx]) === 'W').length >= 3;
          return open && (mark.x * 17 + mark.y * 29 + index) % 23 === 0;
        }).slice(0, 5).map((mark, index) => ({
          x: mark.x, y: mark.y, phase: (mark.x * 1.7 + mark.y * 2.3 + index) % (Math.PI * 2),
          direction: (mark.x + mark.y + index) % 2 ? 1 : -1,
        }))
      : [];
    const meadowFireflies = [];
    const meadowSeedFluffs = [];
    if (isModernMap) {
      // A few town-meadow lights complement the forest-edge fireflies without
      // reusing their clearing: deterministic open cells keep roads and doors clear.
      for (const [x, y] of [[18, 5], [26, 14], [39, 10], [45, 27], [22, 35], [54, 39]]) {
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        if (!['G', 'f', 'g'].includes(code) || isRoad(x + .5, y + .5)
          || nearAnchor(x + .5, y + .5) || nearBuilding(x + .5, y + .5)
          || treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 1.25)) continue;
        meadowFireflies.push({ x: x + .5, y: y + .5, phase: (x * 1.7 + y * 2.3) % (Math.PI * 2) });
      }
      // Seed fluff is sparse and limited to clear meadow cells, separate from
      // the tree-canopy motes; fixed seeds avoid runtime randomness or state churn.
      for (let y = 2; y < rows - 2 && meadowSeedFluffs.length < 18; y += 1) {
        for (let x = 2; x < cols - 2 && meadowSeedFluffs.length < 18; x += 1) {
          const code = canonicalTile(map.tiles?.[y]?.[x]);
          if (!['G', 'f'].includes(code) || (x * 19 + y * 31) % 47 !== 0
            || isRoad(x + .5, y + .5) || nearAnchor(x + .5, y + .5)
            || nearBuilding(x + .5, y + .5)
            || treeTiles.some(tree => Math.hypot(tree.x - x, tree.y - y) < 2)) continue;
          meadowSeedFluffs.push({ x: x + .5, y: y + .5, phase: (x * 2.17 + y * 1.31) % (Math.PI * 2) });
        }
      }
    }
    for (const home of map.buildings || []) {
      if (String(home.id) !== 'homes') continue;
      const y = home.y + home.h + 1;
      const x = home.x + Math.max(1, Math.floor(home.w / 2) - 1);
      const clear = [x, x + 1, x + 2].every(cellX => canonicalTile(map.tiles?.[y]?.[cellX]) === 'G'
        && !isRoad(cellX + .5, y + .5) && !nearBuilding(cellX + .5, y + .5));
      if (clear) clotheslines.push({ x, y, phase: (home.x * 1.7 + home.y * 2.3) % (Math.PI * 2) });

      // Tuck a rain barrel beside an actual home, only on a spare grass cell.
      // Scan a small deterministic neighborhood so varied map layouts do not
      // place this prop through a fence, road, door approach, or another roof.
      const candidates = [];
      for (let dy = -1; dy <= home.h + 1; dy += 1) {
        for (let dx = -1; dx <= home.w; dx += 1) {
          const cellX = home.x + dx, cellY = home.y + dy;
          const underBuilding = (map.buildings || []).some(building => cellX >= building.x
            && cellX < building.x + building.w && cellY >= building.y && cellY < building.y + building.h);
          if (canonicalTile(map.tiles?.[cellY]?.[cellX]) !== 'G' || underBuilding
            || isRoad(cellX + .5, cellY + .5) || nearAnchor(cellX + .5, cellY + .5)) continue;
          candidates.push({ x: cellX, y: cellY });
        }
      }
      if (candidates.length) {
        const spot = candidates[(home.x * 7 + home.y * 11) % candidates.length];
        gardenBeds.push({ ...spot, homeX: home.x, homeY: home.y, homeW: home.w, homeH: home.h, phase: (home.x * 1.1 + home.y * 1.9) % (Math.PI * 2) });
        const spinnerSpot = candidates.find(candidate => Math.hypot(candidate.x - spot.x, candidate.y - spot.y) >= 2);
        if (spinnerSpot) yardSpinners.push({ ...spinnerSpot, phase: (home.x * 2.3 + home.y * 1.7) % (Math.PI * 2) });
      }
    }
    const tileAtlas = { G: [5, 0], D: [6, 0], W: [0, 0], B: [8, 0], F: [5, 1], f: [8, 0], S: [7, 0], T: [5, 0] };

    try {
      tileset = new Image();
      tileset.onload = () => { if (disposed) return; atlasReady = true; staticDirty = true; draw(); };
      tileset.onerror = () => { if (!disposed) tileset = null; };
      tileset.src = '/assets/kenney/tiles.png';
      characters = new Image();
      characters.onload = () => {
        if (disposed) return;
        charactersReady = true;
        characterColumns = Math.ceil(characters.width / 17);
        characterRows = Math.ceil(characters.height / 17);
        atlasCells.length = 0;
        for (let row = 0; row < characterRows; row += 1) {
          for (let column = 0; column < characterColumns; column += 1) {
            // Kenney's sheet is a mixed atlas. Keep only cells with visible
            // pixels so transparent padding never becomes a resident sprite.
            const probe = document.createElement('canvas');
            probe.width = 16; probe.height = 16;
            const probeCtx = probe.getContext('2d');
            if (!probeCtx) continue;
            probeCtx.drawImage(characters, column * 17, row * 17, 16, 16, 0, 0, 16, 16);
            const pixels = probeCtx.getImageData(0, 0, 16, 16).data;
            let visible = false;
            for (let i = 3; i < pixels.length; i += 4) {
              if (pixels[i] > 12) { visible = true; break; }
            }
            if (visible) atlasCells.push({ x: column, y: row });
          }
        }
        // Accept only complete 4×4 character blocks: four gait frames in each
        // direction. Incomplete atlas blocks can otherwise sample transparent
        // padding or another character when a gait frame advances.
        const blockStarts = [6, 10, 14, 19, 23, 28, 33, 37, 42, 46, 50];
        const visibleCells = new Set(atlasCells.map(cell => atlasKey(cell.x, cell.y)));
        for (const y of [0, 4, 8]) {
          for (const x of blockStarts) {
            const cells = [];
            for (let row = y; row < y + 4 && row < characterRows; row += 1) {
              for (let column = x; column < x + 4 && column < characterColumns; column += 1) {
                if (visibleCells.has(atlasKey(column, row))) cells.push({ x: column, y: row });
              }
            }
            if (cells.length === 16) spriteGroups.push({ x, y, cells });
          }
        }
        draw();
      };
      characters.onerror = () => { if (!disposed) characters = null; };
      characters.src = '/assets/kenney/characters.png';
    } catch (_) { tileset = null; characters = null; }

    const pos = id => {
      const point = anchors[id];
      if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) return { x: point.x * tile, y: point.y * tile };
      const index = Math.max(0, placeIds.indexOf(id));
      return { x: (5 + (index % 4) * 8) * tile, y: (5 + Math.floor(index / 4) * 7) * tile };
    };
    const fallbackRoute = (from, to) => {
      const a = pos(from), b = pos(to), midX = Math.round((a.x + b.x) / (2 * tile)) * tile;
      return [{ x: a.x, y: a.y }, { x: midX, y: a.y }, { x: midX, y: b.y }, { x: b.x, y: b.y }]
        .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y);
    };
    const neighbors = id => roadPaths.reduce((out, edge) => {
      if (!Array.isArray(edge) || edge.length < 2) return out;
      if (edge[0] === id) out.push(edge[1]);
      if (edge[1] === id) out.push(edge[0]);
      return out;
    }, []);
    function orthogonal(from, to) {
      const a = pos(from), b = pos(to);
      if (Math.abs(a.x - b.x) < 1 || Math.abs(a.y - b.y) < 1) return [a, b];
      const midX = Math.round((a.x + b.x) / (2 * tile)) * tile;
      return [a, { x: midX, y: a.y }, { x: midX, y: b.y }, b]
        .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y);
    }
    function bridgeRoute(from, to) {
      const bridge = { x: 34.5 * tile, y: 21.5 * tile };
      const northBank = { x: 34.5 * tile, y: 12 * tile };
      if (to === 'homes') {
        const approach = from === 'river' ? [pos('river')] : route(from, 'river');
        return [...approach, bridge, northBank, pos('homes')]
          .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y);
      }
      if (from === 'homes') return bridgeRoute(to, from).reverse();
      return null;
    }
    function route(from, to) {
      if (!from || !to || from === to) return [pos(from || to)];
      const coordinatePath = coordinateRoute(from, to);
      if (coordinatePath) return coordinatePath;
      const bridgePath = (from === 'homes' || to === 'homes') ? bridgeRoute(from, to) : null;
      if (bridgePath) return bridgePath;
      const queue = [from], previousNode = new Map([[from, null]]);
      while (queue.length) {
        const current = queue.shift();
        if (current === to) break;
        for (const next of neighbors(current)) {
          if (!previousNode.has(next)) { previousNode.set(next, current); queue.push(next); }
        }
      }
      if (!previousNode.has(to)) return fallbackRoute(from, to);
      const ids = [];
      for (let id = to; id; id = previousNode.get(id)) ids.unshift(id);
      return ids.slice(1).reduce((points, id, index) => points.concat(orthogonal(ids[index], id).slice(1)), [pos(ids[0])]);
    }
    function continueRoute(walk, progress, destination) {
      const normalized = clamp(progress, 0, 1);
      const travelledTarget = walk.length * easedProgress(normalized);
      const current = pointAt(walk, normalized);
      const points = [{ x: current.x, y: current.y }];
      let travelled = 0;
      for (let i = 1; i < walk.points.length; i += 1) {
        const a = walk.points[i - 1], b = walk.points[i];
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        if (travelledTarget < travelled + length - 0.001) {
          // The first segment starts at the old route origin, so only keep
          // its endpoint when the resident is still inside that segment.
          points.push(b, ...walk.points.slice(i + 1));
          break;
        }
        travelled += length;
      }
      return points.concat(route(walk.destination, destination).slice(1));
    }
    function beginMove(resident, from, to, startPoint, activeWalk, progress = 0) {
      arrivals.delete(resident.id);
      if (reduceMotion) { walks.delete(resident.id); return; }
      const points = startPoint && activeWalk
        ? continueRoute(activeWalk, progress, to)
        : startPoint ? [{ x: startPoint.x, y: startPoint.y }, ...route(from, to)] : route(from, to);
      const length = points.slice(1).reduce((sum, point, index) => sum + Math.hypot(point.x - points[index].x, point.y - points[index].y), 0);
      walks.set(resident.id, { points, start: elapsed, duration: Math.max(1, length / (tile / tileTravelMs)), length, destination: to, distanceOffset: activeWalk ? (activeWalk.distanceOffset || 0) + activeWalk.length * easedProgress(progress) : 0 });
    }

    function easedProgress(progress) {
      // Keep a constant cruise speed for most of the route, then brake smoothly
      // into the destination. The landing curve has a unit slope at cruise entry
      // and reaches zero velocity at arrival, without a startup speed wobble.
      const cruise = 0.88;
      if (progress <= cruise) return progress;
      const tail = (progress - cruise) / (1 - cruise);
      return cruise + (1 - cruise) * (tail + tail * tail - tail * tail * tail);
    }
    function pointAt(walk, t) {
      const targetDistance = walk.length * easedProgress(t);
      let remaining = targetDistance;
      for (let i = 1; i < walk.points.length; i += 1) {
        const a = walk.points[i - 1], b = walk.points[i], length = Math.hypot(b.x - a.x, b.y - a.y);
        if (remaining <= length || i === walk.points.length - 1) {
          const ratio = length ? remaining / length : 1;
          const dir = Math.abs(b.x - a.x) > Math.abs(b.y - a.y)
            ? (b.x >= a.x ? 'right' : 'left') : (b.y >= a.y ? 'down' : 'up');
          return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio, dir, distance: targetDistance };
        }
        remaining -= length;
      }
      return { ...walk.points[walk.points.length - 1], dir: 'down' };
    }
    function updateBubbles() {
      // The event list is stable between API polls. Compare the array itself
      // rather than serializing/re-scanning it on every animation frame.
      const events = state?.events || [];
      const tick = state?.tick ?? null;
      if (events === lastBubbleEvents && tick === lastBubbleTick) return;
      lastBubbleEvents = events;
      lastBubbleTick = tick;
      // The state API returns events newest-first. Replay unseen events oldest-first
      // so the newest line for a resident wins when several arrived between polls.
      // On first mount, age bubbles from the event timestamp instead of replaying
      // the whole persisted event window as if every line had just been spoken.
      const active = new Set((state?.residents || []).map(resident => resident.id));
      const firstReplay = lastEvents.size === 0;
      for (const event of [...events].reverse()) {
        if (!['speech', 'conversation'].includes(event.type) || lastEvents.has(eventKey(event))) continue;
        const timestamp = Date.parse(event.at);
        let age = Number.isFinite(timestamp) ? clamp(Date.now() - timestamp, 0, 6000) : null;
        // Older saved events may not have an ISO timestamp. Do not make an
        // entire persisted history look freshly spoken after a reload; retain
        // only a small current-tick window for those legacy records.
        if (age === null) {
          const tickAge = Number.isFinite(state?.tick) && Number.isFinite(Number(event.tick))
            ? Math.max(0, Number(state.tick) - Number(event.tick)) : null;
          const sameDay = event.day == null || state?.day == null || Number(event.day) === Number(state.day);
          if (firstReplay && (!sameDay || tickAge === null || tickAge > 2)) continue;
          age = tickAge === null ? 0 : clamp(tickAge * 1000, 0, 6000);
        }
        if (age >= 6000) continue;
        const now = Date.now();
        const text = String(event.text || '').replace(/^.*?[：:「“]/, '').replace(/[」”]$/, '').slice(0, 32);
        const layout = measureSafeBubble(text);
        for (const id of (Array.isArray(event.people) ? event.people : [])) {
          if (!active.has(id)) continue;
          bubbles.set(id, { text, layout, born: now - age, until: now - age + 6000 });
        }
      }
      lastEvents = new Set(events.map(eventKey));
    }
    function syncResidentState() {
      const active = new Set((state?.residents || []).map(resident => resident.id));
      // A state refresh can remove a resident while an atlas load or route is in
      // flight. Drop those transient entries so a later resident cannot inherit
      // a stale walk, bubble, facing, or atlas slot.
      for (const collection of [previous, walks, arrivals, facing, turns, bubbles, spriteSeeds, activityTransitions]) {
        for (const id of collection.keys()) if (!active.has(id)) collection.delete(id);
      }
    }
    function resize() {
      const rect = canvas.getBoundingClientRect();
      const raw = window.devicePixelRatio || 1;
      dpr = Math.min(2, Math.max(1, raw));
      width = Math.max(1, rect.width); height = Math.max(1, rect.height);
      const pixelWidth = Math.round(width * dpr), pixelHeight = Math.round(height * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth; canvas.height = pixelHeight;
        // Assigning either backing dimension resets all 2D context state.
        ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;
        ctx.imageSmoothingEnabled = false;
      }
      clampCamera(); draw();
    }
    function clampCamera() {
      const base = Math.min(width / (cols * tile), height / (rows * tile));
      const bounds = (value, worldSize) => worldSize <= value - 36 ? [0, 0] : [value / 2 - 18 - worldSize / 2, 18 - value / 2 + worldSize / 2];
      const [minX, maxX] = bounds(width, cols * tile * base * zoom);
      const [minY, maxY] = bounds(height, rows * tile * base * zoom);
      const [aimMinX, aimMaxX] = bounds(width, cols * tile * base * aimZoom);
      const [aimMinY, aimMaxY] = bounds(height, rows * tile * base * aimZoom);
      camX = clamp(camX, minX, maxX); camY = clamp(camY, minY, maxY);
      aimCamX = clamp(aimCamX, aimMinX, aimMaxX); aimCamY = clamp(aimCamY, aimMinY, aimMaxY);
    }
    function drawBridgeTile(x, y) {
      const left = x * tile, top = y * tile;
      // The map contract marks bridges with B. Paint the planks on top of the
      // atlas cell so a missing/changed tileset can never turn the crossing into
      // an ambiguous brown square. The three rows read as one continuous
      // west-east crossing over the eastern river.
      ctx.fillStyle = '#5b402d'; ctx.fillRect(left, top + 1, tile, tile - 2);
      ctx.fillStyle = '#9b6d45'; ctx.fillRect(left + 1, top + 3, tile - 2, tile - 6);
      ctx.fillStyle = '#c18a55';
      ctx.fillRect(left + 2, top + 4, tile - 4, 2);
      ctx.fillRect(left + 2, top + 9, tile - 4, 2);
      ctx.fillStyle = '#704b32';
      ctx.fillRect(left + 3, top + 2, 2, tile - 4);
      ctx.fillRect(left + 11, top + 2, 2, tile - 4);
      // Short capped posts at regular spans make the crossing read as a raised
      // timber structure over water, not merely a brown road tile. Keep these
      // details inside the bridge cell so they cannot cover either bank path.
      const bridgeAt = (xx, yy) => canonicalTile(map.tiles?.[yy]?.[xx]) === 'B';
      const startsNorthEdge = !bridgeAt(x, y - 1), endsSouthEdge = !bridgeAt(x, y + 1);
      // Short rail caps follow the actual bridge footprint rather than fixed map
      // rows, so every crossing keeps the same silhouette on custom maps too.
      if (startsNorthEdge) {
        ctx.fillStyle = '#4c392c'; ctx.fillRect(left + 1, top + 1, tile - 2, 2);
        ctx.fillStyle = '#d1a16a'; ctx.fillRect(left + 4, top, 2, 4); ctx.fillRect(left + 11, top, 2, 4);
      }
      if (endsSouthEdge) {
        ctx.fillStyle = '#4c392c'; ctx.fillRect(left + 1, top + tile - 3, tile - 2, 2);
        ctx.fillStyle = '#d1a16a'; ctx.fillRect(left + 4, top + tile - 4, 2, 4); ctx.fillRect(left + 11, top + tile - 4, 2, 4);
      }
    }
    function drawFenceTile(x, y) {
      const left = x * tile, top = y * tile;
      const isFence = (xx, yy) => canonicalTile(map.tiles?.[yy]?.[xx]) === (modernLegend ? 'Q' : 'F');
      const horizontal = isFence(x - 1, y) || isFence(x + 1, y);
      const vertical = isFence(x, y - 1) || isFence(x, y + 1);
      // The atlas has a generic prop cell for fences, but a directional wooden
      // rail reads much more clearly at the default zoom. Keep every stroke
      // inside this terrain cell so a fence can never visually cover a lane.
      ctx.fillStyle = '#4a3428';
      if (horizontal) {
        ctx.fillRect(left, top + 4, tile, 2);
        ctx.fillRect(left, top + 10, tile, 2);
      }
      if (vertical) {
        ctx.fillRect(left + 4, top, 2, tile);
        ctx.fillRect(left + 10, top, 2, tile);
      }
      ctx.fillStyle = '#9b6b43';
      if (horizontal) {
        ctx.fillRect(left + 1, top + 5, tile - 2, 1);
        ctx.fillRect(left + 1, top + 11, tile - 2, 1);
      }
      if (vertical) {
        ctx.fillRect(left + 5, top + 1, 1, tile - 2);
        ctx.fillRect(left + 11, top + 1, 1, tile - 2);
      }
      ctx.fillStyle = '#c18a55';
      ctx.fillRect(left + 6, top + 2, 4, 3);
      ctx.fillRect(left + 6, top + 9, 4, 3);
      ctx.fillStyle = '#704932';
      ctx.fillRect(left + 7, top + 1, 2, 13);
      if (vertical) {
        ctx.fillRect(left + 1, top + 7, 13, 2);
      }
    }
    function drawTile(code, x, y) {
      code = canonicalTile(code);
      if (code === 'W' && isHomeLand(x, y)) code = 'G';
      if (code === 'G' && isRoad(x, y)) code = 'D';
      else if (code === 'G' && !nearBuilding(x, y) && !nearAnchor(x, y)) {
        const seed = (x * 73 + y * 131) % 211;
        if (seed < 7) code = 'T';
        else if (seed < 10) code = 'S';
      }
      const atlas = tileAtlas[code] || tileAtlas.G;
      if (atlasReady && tileset) {
        ctx.drawImage(tileset, atlas[0] * 17, atlas[1] * 17, 16, 16, x * tile, y * tile, tile, tile);
      } else {
        ctx.fillStyle = colors[code] || colors.G; ctx.fillRect(x * tile, y * tile, tile, tile);
      }
      if (code === 'B') drawBridgeTile(x, y);
      if (code === 'Q' || code === 'F') drawFenceTile(x, y);
      if (code === 'A' || code === 'C') {
        ctx.fillStyle = code === 'A' ? '#79563a' : '#6f5138';
        ctx.fillRect(x * tile, y * tile + 3, tile, 10);
        ctx.fillStyle = code === 'A' ? '#aa8052' : '#987047';
        ctx.fillRect(x * tile + 1, y * tile + 4, tile - 2, 1);
        if (code === 'C') {
          ctx.fillStyle = '#76ad58';
          ctx.fillRect(x * tile + 4, y * tile + 6, 2, 6);
          ctx.fillRect(x * tile + 10, y * tile + 5, 2, 7);
          ctx.fillStyle = '#e8ca68';
          ctx.fillRect(x * tile + 3, y * tile + 5, 3, 2);
          ctx.fillRect(x * tile + 10, y * tile + 4, 3, 2);
        }
      }
      // Tree tiles are explicit terrain objects. They are drawn from their tile
      // cell here and are excluded from the legacy scatter pass below, so a
      // richer map cannot accidentally grow a second tree on top of them.
      if (code === 'T') {
        tree(x * tile, y * tile, (x + y) % 3);
        return;
      }
      // Deterministic legacy scatter only fills empty grass. Explicit farms,
      // fences, stones, water and bridges keep their supplied semantics.
      if (code === 'G' && (x * 17 + y * 29) % 23 === 0) {
        ctx.fillStyle = '#a4bf70'; ctx.fillRect(x * tile + 4, y * tile + 5, 2, 1); ctx.fillRect(x * tile + 6, y * tile + 7, 1, 2);
      }
      if (code === 'f') {
        ctx.fillStyle = '#9a744d'; ctx.fillRect(x * tile, y * tile + 5, tile, 2); ctx.fillRect(x * tile, y * tile + 11, tile, 2);
        for (let post = 2; post < tile; post += 6) ctx.fillRect(x * tile + post, y * tile + 2, 2, 12);
      }
    }
    function stateClockMinutes(value) {
      const fullMatch = String(value || '').match(/第\s*(\d+)\s*天\s+(\d{1,2}):(\d{2})/);
      const shortMatch = String(value || '').match(/(\d{1,2}):(\d{2})/);
      const match = fullMatch || shortMatch;
      if (!match) return null;
      const day = fullMatch ? Number(match[1]) : Math.max(1, Number(state?.day) || 1);
      const offset = fullMatch ? 2 : 1;
      const hours = Number(match[offset]), minutes = Number(match[offset + 1]);
      return Number.isFinite(day) && Number.isFinite(hours) && Number.isFinite(minutes)
        ? (day - 1) * 1440 + hours * 60 + minutes : null;
    }
    function smoothClock(now) {
      const target = stateClockMinutes(state?.gameTime);
      if (target === null) return elapsed / 1000;
      if (visualClockTarget === null || visualClockTarget !== target) {
        visualClock = visualClock === null ? target : visualClock;
        visualClockTarget = target;
        visualClockStart = visualClock;
        visualClockChangedAt = now;
      }
      // State polls are coarse (and manual ticks can jump several minutes). Keep
      // the sun, tint and window glow continuous by easing only the visual clock;
      // simulation decisions still use the exact API clock above.
      const duration = 900;
      const progress = clamp((now - visualClockChangedAt) / duration, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      visualClock = visualClockStart + (visualClockTarget - visualClockStart) * eased;
      return visualClock;
    }
    function drawBridgeCurrent(now) {
      if (!bridgeTiles.length) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      const night = tone(state?.gameTime, now).starAlpha;
      ctx.save();
      // Cool reflections drift across the plank grain in short, restrained
      // dashes. They stay within marked bridge cells, so bank roads remain clear.
      for (const bridge of bridgeTiles) {
        const phase = (seconds * 2.1 + bridge.x * .37 + bridge.y * .19) % 1;
        const x = bridge.x * tile + 5 + Math.round(phase * 5);
        const y = bridge.y * tile + 6 + (bridge.y % 2) * 3;
        ctx.globalAlpha = .12 + night * .1;
        ctx.fillStyle = '#d6e6d2';
        ctx.fillRect(x, y, 2, 1);
        ctx.globalAlpha = .07 + night * .05;
        ctx.fillRect(x - 2, y + 2, 3, 1);
      }
      ctx.restore();
    }

    function drawWater(now) {
      const shimmer = reduceMotion ? 0 : now / 1000 * 3;
      ctx.save();
      for (const mark of waterMarks) {
        const phase = (shimmer + mark.offset) % 4;
        const drift = Math.floor(phase), blend = phase - drift;
        const x = mark.x * tile + 3, y = mark.y * tile + 4 + mark.row;
        ctx.fillStyle = mark.color;
        ctx.globalAlpha = 1 - blend;
        ctx.fillRect(x + drift, y, 4, 1);
        if (blend > 0.001) {
          ctx.globalAlpha = blend;
          ctx.fillRect(x + ((drift + 1) % 4), y, 4, 1);
        }
      }
      // Sparse, directional current marks add readable river flow. Each short
      // pixel dash travels within its own tile on a continuous clock, avoiding
      // discrete frame steps while keeping the water atlas visible underneath.
      ctx.globalAlpha = .62;
      for (const mark of currentMarks) {
        const travel = reduceMotion ? 0 : (now / 1000 * 4 + mark.phase) % 12;
        const x = mark.x * tile + 2 + travel;
        const y = mark.y * tile + 5 + (mark.phase % 6);
        ctx.fillStyle = '#d1e8d2';
        ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
        ctx.globalAlpha = .3;
        ctx.fillRect(Math.round(x - mark.direction * 2), Math.round(y + 2), 1, 1);
        ctx.globalAlpha = .62;
      }
      // A narrow animated foam line makes the river bank legible even when a
      // tileset is unavailable. Keep it on the water edge instead of repainting
      // the whole terrain layer, so the motion stays cheap at high zoom.
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.globalAlpha = .7;
      ctx.fillStyle = '#d0e3c2';
      for (const mark of shoreMarks) {
        const wave = Math.round(Math.sin(seconds * 1.8 + mark.phase));
        const left = mark.x * tile, top = mark.y * tile;
        if (mark.side === 'left') ctx.fillRect(left + 1, top + 4 + wave, 2, 8);
        else if (mark.side === 'right') ctx.fillRect(left + tile - 3, top + 4 + wave, 2, 8);
        else if (mark.side === 'top') ctx.fillRect(left + 4 + wave, top + 1, 8, 2);
        else ctx.fillRect(left + 4 + wave, top + tile - 3, 8, 2);
      }
      // Sparse reeds give the river edge a little vertical life distinct from
      // the existing foam line. Anchors are selected deterministically from
      // shoreline cells, and every stem/pixel stays inside its water tile.
      const reedSeason = String(state?.season || 'spring').toLowerCase();
      const reedColors = reedSeason === 'autumn'
        ? ['#a99b55', '#c1a765']
        : reedSeason === 'winter' ? ['#82958c', '#a6b6a7'] : ['#739f62', '#91b878'];
      ctx.globalAlpha = .8;
      for (let index = 0; index < shoreMarks.length; index += 1) {
        const mark = shoreMarks[index];
        if ((mark.x * 11 + mark.y * 7 + index) % 9 !== 0) continue;
        const sway = reduceMotion ? 0 : Math.round(Math.sin(seconds * .9 + mark.phase) * 1.2);
        const left = mark.x * tile, top = mark.y * tile;
        let baseX = left + 8, baseY = top + 8, directionX = 0, directionY = -1;
        if (mark.side === 'left') { baseX = left + 4; baseY = top + 8; directionX = 1; directionY = 0; }
        else if (mark.side === 'right') { baseX = left + 12; baseY = top + 8; directionX = -1; directionY = 0; }
        else if (mark.side === 'top') { baseX = left + 8; baseY = top + 4; directionX = 0; directionY = 1; }
        else { baseX = left + 8; baseY = top + 12; directionX = 0; directionY = -1; }
        ctx.fillStyle = reedColors[(mark.x + mark.y) % reedColors.length];
        for (let stem = 0; stem < 3; stem += 1) {
          const offset = stem - 1;
          const bend = sway + offset;
          const startX = baseX + directionX * offset;
          const startY = baseY + directionY * offset;
          ctx.fillRect(startX, startY, 1, 1);
          ctx.fillRect(startX + bend, startY + directionY, 1, 2);
          ctx.fillRect(startX + bend + directionX, startY + directionY * 3, 2, 1);
        }
      }
      // A few dragonflies hover over sheltered shoreline tiles in warm seasons.
      // Their tiny elliptical flight paths and alternating wing pixels use the
      // shared visual clock, and remain still when reduced motion is requested.
      if (reedSeason === 'spring' || reedSeason === 'summer') {
        ctx.save();
        for (let index = 1; index < shoreMarks.length; index += 17) {
          const mark = shoreMarks[index];
          const flight = seconds * 0.48 + mark.phase;
          const driftX = reduceMotion ? 0 : Math.sin(flight) * 3;
          const driftY = reduceMotion ? 0 : Math.cos(flight * 0.73) * 2;
          const centerX = Math.round(mark.x * tile + 8 + driftX);
          const centerY = Math.round(mark.y * tile + 8 + driftY);
          const wingBeat = reduceMotion ? 0 : Math.sin(flight * 5);
          ctx.globalAlpha = .72;
          ctx.fillStyle = (mark.x + mark.y) % 2 ? '#d8d18a' : '#c4d9a0';
          ctx.fillRect(centerX - 1, centerY, 3, 1);
          ctx.fillStyle = '#e7e4c0';
          ctx.fillRect(centerX - 2, centerY - (wingBeat > 0 ? 1 : 0), 2, 1);
          ctx.fillRect(centerX + 1, centerY - (wingBeat < 0 ? 1 : 0), 2, 1);
          ctx.fillStyle = '#526e62';
          ctx.fillRect(centerX + 1, centerY, 1, 1);
        }
        ctx.restore();
      }
      // Warm-season fireflies near the banks leave faint, wavering reflections
      // on adjacent water. Keep each reflection fully inside a water tile and
      // let it fade with the same continuous night clock as the lantern glow.
      const fireflyReflection = tone(state?.gameTime, now).starAlpha;
      if (fireflyReflection > 0.01 && (reedSeason === 'spring' || reedSeason === 'summer')) {
        ctx.save();
        for (let index = 3; index < shoreMarks.length; index += 23) {
          const mark = shoreMarks[index];
          const phase = seconds * 1.35 + mark.phase;
          const pulse = reduceMotion ? 0.55 : (Math.sin(phase) + 1) * 0.5;
          const drift = reduceMotion ? 0 : Math.sin(phase * 0.57) * 2;
          const x = Math.round(mark.x * tile + 8 + drift);
          const y = Math.round(mark.y * tile + 8 + Math.cos(phase * 0.43));
          ctx.globalAlpha = fireflyReflection * (0.08 + pulse * 0.13);
          ctx.fillStyle = '#d8e9ad';
          ctx.fillRect(x - 1, y, 2, 1);
          if (pulse > 0.7) {
            ctx.globalAlpha *= 0.55;
            ctx.fillRect(x, y + 1, 1, 1);
          }
        }
        ctx.restore();
      }
      const moonlight = tone(state?.gameTime, now).starAlpha;
      // A few open-water tiles carry soft, expanding pixel ripples through the
      // day as well as at night. Their centers and phase are map-stable, and
      // the ring stays inside its tile so it cannot spill over bridges or banks.
      for (let index = 4; index < waterMarks.length; index += 13) {
        const mark = waterMarks[index];
        const phase = ((seconds * 0.22 + mark.offset * 0.19 + mark.row * 0.07) % 1 + 1) % 1;
        const radius = 1 + Math.floor(phase * 4);
        const alpha = (1 - phase) * (0.09 + moonlight * 0.08);
        const centerX = mark.x * tile + 8;
        const centerY = mark.y * tile + 8;
        ctx.fillStyle = '#c4e4d9';
        ctx.globalAlpha = alpha;
        // Four separated strokes read as a ring at native pixel scale without
        // making the current look like a bright resource marker.
        ctx.fillRect(centerX - radius, centerY - radius, radius, 1);
        ctx.fillRect(centerX + 1, centerY - radius, radius, 1);
        ctx.fillRect(centerX - radius, centerY + radius, radius, 1);
        ctx.fillRect(centerX + 1, centerY + radius, radius, 1);
        ctx.fillRect(centerX - radius, centerY - radius + 1, 1, radius * 2 - 1);
        ctx.fillRect(centerX + radius, centerY - radius + 1, 1, radius * 2 - 1);
      }
      // Tiny fish silhouettes turn occasional deep-water tiles into quiet signs
      // of life; their looping movement stays within each water cell and fades
      // in under moonlight so it never reads as a daytime resource marker.
      if (moonlight > 0.02) {
        ctx.save();
        for (const fish of riverFish) {
          const phase = seconds * 0.62 + fish.phase;
          const drift = Math.sin(phase) * 2;
          const facing = Math.cos(phase) >= 0 ? 1 : -1;
          const centerX = Math.round(fish.x * tile + 8 + drift);
          const top = fish.y * tile + 6 + Math.round(Math.sin(phase * 0.7));
          // The tail swaps sides as the fish turns at the ends of its tiny
          // looping swim, keeping the silhouette readable instead of sliding
          // sideways with a permanently fixed heading.
          ctx.globalAlpha = moonlight * (0.16 + (Math.sin(phase * 0.8) + 1) * 0.08);
          ctx.fillStyle = '#d3e5ce';
          ctx.fillRect(centerX - 2, top, 4, 1);
          ctx.fillRect(centerX - facing * 3, top + 1, 2, 1);
          ctx.fillRect(centerX + facing * 2, top + 1, 1, 1);
          ctx.fillRect(centerX - facing, top - 1, 1, 1);
          ctx.fillRect(centerX - facing, top + 1, 1, 1);
        }
        ctx.restore();
      }
      if (moonlight > 0.01) {
        for (let index = 2; index < waterMarks.length; index += 11) {
          const mark = waterMarks[index];
          const phase = seconds * 0.46 + mark.offset * 0.9 + mark.row * 0.6;
          const drift = Math.sin(phase) * 2;
          ctx.fillStyle = '#c8e2d8';
          ctx.globalAlpha = moonlight * (0.07 + (Math.sin(phase * 0.8) + 1) * 0.045);
          ctx.fillRect(Math.round(mark.x * tile + 4 + drift), mark.y * tile + 7, 7, 1);
        }
      }
      // A sparse moonlit ribbon gives the river a distinct night depth cue.
      // Keep the glints inside water tiles and fade them continuously with the
      // existing day/night clock; the static marks avoid any frame-rate stepping.
      if (moonlight > 0.01) {
        ctx.fillStyle = '#d6e8dc';
        for (let index = 0; index < waterMarks.length; index += 7) {
          const mark = waterMarks[index];
          const phase = seconds * 0.7 + mark.offset * 1.4 + mark.row;
          const shimmerAlpha = moonlight * (0.12 + (Math.sin(phase) + 1) * 0.13);
          const drift = Math.sin(phase * 0.53) * 2;
          ctx.globalAlpha = shimmerAlpha;
          ctx.fillRect(Math.round(mark.x * tile + 5 + drift), mark.y * tile + 11, 3, 1);
        }
      }
      // Autumn leaves and spring petals travel only across selected water
      // cells. Their continuous drift follows the current marks while remaining
      // clipped to the originating tile, so neither banks nor bridge planks are
      // painted over. Sparse deterministic placement avoids noisy repetition.
      const season = String(state?.season || 'spring').toLowerCase();
      const debrisColor = season === 'autumn' ? '#c8894f'
        : season === 'winter' ? '#c5d5c9' : season === 'summer' ? '#d6cf83' : '#e6a8ad';
      for (const leaf of waterLeaves) {
        const drift = reduceMotion ? 0 : (seconds * 2.1 + leaf.phase) % 10;
        const x = leaf.x * tile + 3 + (leaf.direction > 0 ? drift : 10 - drift);
        const y = leaf.y * tile + 4 + Math.round(Math.sin(seconds * .8 + leaf.phase) * 2);
        ctx.globalAlpha = .76;
        ctx.fillStyle = debrisColor;
        ctx.fillRect(Math.round(x), y, 3, 1);
        ctx.fillRect(Math.round(x + leaf.direction), y + 1, 1, 1);
        ctx.globalAlpha = .38;
        ctx.fillStyle = '#e1eee0';
        ctx.fillRect(Math.round(x - leaf.direction * 2), y + 2, 2, 1);
      }
      // Lily pads add a quiet, grounded focal point to the river between its
      // current streaks. Their small fixed silhouettes avoid covering fish or
      // turning the water surface into a dense decorative layer.
      for (const lily of riverLilies) {
        const sway = reduceMotion ? 0 : Math.sin(seconds * .48 + lily.phase) * 1.1;
        const x = Math.round((lily.x + .5) * tile + sway);
        const y = lily.y * tile + 7;
        const green = lily.bloom === 0 ? '#668e65' : lily.bloom === 1 ? '#72996a' : '#5d845f';
        ctx.globalAlpha = .82;
        ctx.fillStyle = '#315e62';
        ctx.fillRect(x - 5, y + 2, 10, 2);
        ctx.fillStyle = green;
        ctx.fillRect(x - 4, y, 7, 3);
        ctx.fillRect(x - 2, y - 1, 4, 1);
        ctx.fillStyle = '#8caf78';
        ctx.fillRect(x - 2, y, 3, 1);
        ctx.fillStyle = '#d9c77a';
        ctx.fillRect(x + 1, y - 1, 1, 1);
      }
      ctx.restore();
    }
    function drawFarmAnimation(now) {
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      // Map coordinates are indexed once at mount so the active farm layer only
      // visits crop tiles, not every cell in the world on every animation frame.
      for (const {x,y} of farmTiles) {
        const phase = seconds * 1.6 + x * .8 + y * 1.7;
        const lift = Math.round((Math.sin(phase) + 1) * .5);
        ctx.fillStyle = (x + y) % 2 ? '#71984c' : '#87ad57';
        ctx.fillRect(x * tile + 4, y * tile + 5 - lift, 2, 5 + lift);
        ctx.fillRect(x * tile + 10, y * tile + 7 + lift, 2, 4);
        if ((x + y) % 4 === 0) {
          ctx.fillStyle = '#e4c86f';
          ctx.fillRect(x * tile + 5, y * tile + 4 - lift, 1, 2);
        }
      }
      ctx.restore();
    }
    function drawFarmlandState() {
      const plots = Array.isArray(state?.farmland) ? state.farmland : [];
      if (!plots.length || !cropTiles.length) return;
      const slots = cropTiles.filter((_, index) => index % 3 !== 1).slice(0, 6);
      ctx.save();
      plots.forEach((plot, index) => {
        const point = slots[index];
        if (!point || !plot || typeof plot !== 'object') return;
        const left = point.x * tile, top = point.y * tile;
        // The map's crop marks are only a decorative baseline. Paint the live
        // server plot state on top so tilling, sowing, growth and ripe produce
        // are visible without rebuilding the cached terrain.
        ctx.fillStyle = plot.soil === 'tilled' ? '#765039' : '#a27b50';
        ctx.fillRect(left + 2, top + 3, 12, 10);
        if (plot.soil === 'tilled') {
          // Repeated furrows make prepared, empty soil readable as a usable
          // planting bed rather than an already occupied crop tile.
          ctx.fillStyle = '#9a7049';
          ctx.fillRect(left + 2, top + 5, 12, 2);
          ctx.fillRect(left + 2, top + 9, 12, 2);
          ctx.fillStyle = '#4f382b';
          ctx.fillRect(left + 3, top + 4, 1, 8);
          ctx.fillRect(left + 8, top + 4, 1, 8);
          ctx.fillRect(left + 13, top + 4, 1, 8);
        } else {
          ctx.fillStyle = '#b78d5c';
          ctx.fillRect(left + 4, top + 5, 2, 2);
          ctx.fillRect(left + 10, top + 9, 2, 2);
        }
        if (plot.soil === 'untilled' && !plot.cropId) {
          ctx.fillStyle = '#c59a66';
          ctx.fillRect(left + 5, top + 7, 6, 2);
          return;
        }
        if (!plot.cropId) {
          return;
        }
        const growth = plot.ready ? 1 : clamp((Number(plot.growth) || 0) / (plot.cropId === 'beans' ? 4 : 3), 0, 1);
        const sprout = Math.max(2, Math.round(3 + growth * 7));
        const cropColor = plot.ready ? '#edc45f' : growth > .55 ? '#87b95e' : '#65954c';
        ctx.fillStyle = cropColor;
        if (plot.cropId === 'beans') {
          // Beans climb broad leafy supports; the silhouette distinguishes this
          // crop from low turnip tops even when both are still immature.
          for (let row = 0; row < 3; row += 1) {
            const x = left + 4 + row * 4;
            const height = Math.max(3, sprout - (row === 1 ? 0 : 2));
            ctx.fillRect(x, top + 12 - height, 2, height);
            ctx.fillRect(x - 2, top + 12 - height + 2, 3, 2);
            ctx.fillRect(x + 1, top + 12 - Math.max(3, height - 3), 3, 2);
          }
          ctx.fillStyle = '#9b7547';
          ctx.fillRect(left + 3, top + 4, 1, 7); ctx.fillRect(left + 8, top + 3, 1, 8); ctx.fillRect(left + 13, top + 4, 1, 7);
          if (plot.ready) {
            ctx.fillStyle = '#d8b95d';
            ctx.fillRect(left + 5, top + 6, 1, 3); ctx.fillRect(left + 10, top + 8, 1, 3);
          }
        } else {
          // Turnips stay close to the soil and form a rounded root with a small
          // fan of leaves, unlike the taller climbing bean rows.
          for (let row = 0; row < 3; row += 1) {
            const x = left + 4 + row * 4;
            const height = Math.max(2, sprout - 2);
            ctx.fillRect(x, top + 12 - height, 2, height);
            ctx.fillRect(x - 1, top + 12 - height + 1, 2, 2);
            ctx.fillRect(x + 1, top + 12 - height + 3, 2, 2);
          }
          ctx.fillStyle = '#d9c18c';
          ctx.fillRect(left + 4, top + 10, 2, 2); ctx.fillRect(left + 8, top + 11, 2, 2); ctx.fillRect(left + 12, top + 10, 2, 2);
          if (plot.ready) {
            ctx.fillStyle = '#f5dc82';
            ctx.fillRect(left + 5, top + 4, 2, 2); ctx.fillRect(left + 10, top + 6, 2, 2);
          }
        }
        if (plot.wateredDay === state.day) {
          ctx.fillStyle = '#9ed8dd';
          ctx.fillRect(left + 2, top + 12, 2, 1);
          ctx.fillRect(left + 12, top + 12, 2, 1);
        }
      });
      ctx.restore();
    }
    function drawWaterSkimmers(now) {
      if (reduceMotion || waterSkimmers.length === 0) return;
      const seconds = now / 1000;
      const twilight = tone(state?.gameTime, now);
      ctx.save();
      for (const mote of waterSkimmers) {
        const orbit = seconds * 0.38 + mote.phase;
        const x = mote.x * tile + Math.cos(orbit) * 4;
        const y = mote.y * tile + Math.sin(orbit * 0.73) * 2;
        const shimmer = (Math.sin(seconds * 1.5 + mote.phase) + 1) * 0.5;
        // Tiny water striders stay inside their source tile and remain subtle
        // beneath the larger current marks and shoreline animation.
        ctx.globalAlpha = 0.28 + shimmer * 0.24 + twilight.starAlpha * 0.12;
        ctx.fillStyle = twilight.starAlpha > 0.15 ? '#e3ebcc' : '#314f49';
        const px = Math.round(x), py = Math.round(y);
        ctx.fillRect(px, py, 2, 1);
        ctx.fillRect(px - 1, py - 1, 1, 1);
        ctx.fillRect(px + 2, py - 1, 1, 1);
        ctx.fillRect(px - 1, py + 1, 1, 1);
        ctx.fillRect(px + 2, py + 1, 1, 1);
      }
      ctx.restore();
    }
    function drawFlowerMotion(now) {
      if (!flowerTiles.length) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      // Flowers are rendered as tiny, cell-contained pixel clusters. The subtle
      // sway keeps meadow clearings alive without turning them into noisy noise.
      for (const { x, y, variant } of flowerTiles) {
        const sway = reduceMotion ? 0 : Math.round(Math.sin(seconds * .8 + x * .7 + y * .9) * .5);
        const left = x * tile, top = y * tile;
        const season = String(state?.season || 'spring').toLowerCase();
        const seasonalColors = {
          spring: ['#f0b8a8', '#f3d67b', '#d8a8dc', '#f4e4b1'],
          summer: ['#f28b72', '#f5d35c', '#d98bc8', '#fff0ae'],
          autumn: ['#c8794b', '#d9a34f', '#b87891', '#e5c77c'],
          winter: ['#a7b9b2', '#d7d9c6', '#9aabbc', '#e5e1ce'],
        };
        const colors = seasonalColors[season] || seasonalColors.spring;
        ctx.fillStyle = season === 'winter' ? '#789276' : '#6b9a50';
        ctx.fillRect(left + 7, top + 8, 1, 5);
        ctx.fillRect(left + 4 + sway, top + 10, 3, 1);
        ctx.fillStyle = colors[variant];
        if (season === 'winter') {
          // Winter meadows keep their stems, but blooms become small frosted
          // seed heads instead of displaying spring-bright petals.
          ctx.fillRect(left + 3 + sway, top + 7, 2, 1);
          ctx.fillRect(left + 9 + sway, top + 6, 2, 1);
          ctx.fillStyle = '#e5eee5';
          ctx.fillRect(left + 3 + sway, top + 6, 1, 1);
          ctx.fillRect(left + 10 + sway, top + 5, 1, 1);
        } else {
          ctx.fillRect(left + 3 + sway, top + 7, 2, 2);
          ctx.fillRect(left + 9 + sway, top + 6, 2, 2);
        }
      }
      ctx.restore();
    }
    function drawMorningDew(now) {
      if (reduceMotion || !flowerTiles.length) return;
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      // Dew catches light only as the sun clears the horizon, then fades away
      // before it competes with daytime activity or evening lamp highlights.
      const dawn = clamp(1 - Math.abs(hour - 7) / 2.4, 0, 1);
      if (dawn <= 0.01 || ['雨', '雪', '雾'].includes(String(state?.weather || ''))) return;
      const seconds = now / 1000;
      ctx.save();
      for (let index = 0; index < flowerTiles.length; index += 3) {
        const { x, y, variant } = flowerTiles[index];
        const pulse = (Math.sin(seconds * 1.7 + x * 1.31 + y * 0.83) + 1) * 0.5;
        if (pulse < 0.42) continue;
        const px = x * tile + 4 + (variant * 3) % 9;
        const py = y * tile + 5 + (variant * 5) % 8;
        ctx.globalAlpha = dawn * (pulse - 0.35) * 0.42;
        ctx.fillStyle = '#e5f6d1';
        ctx.fillRect(px, py, 2, 1);
        ctx.globalAlpha *= 0.8;
        ctx.fillStyle = '#fff5cc';
        ctx.fillRect(px, py, 1, 1);
      }
      ctx.restore();
    }
    function drawQuarryMinerals(now) {
      if (!mineralTiles.length) return;
      const night = tone(state?.gameTime, now).starAlpha;
      const season = String(state?.season || 'spring').toLowerCase();
      const frost = season === 'winter' || season === 'snow';
      ctx.save();
      for (const mineral of mineralTiles) {
        const x = mineral.x * tile, y = mineral.y * tile;
        const palette = frost
          ? ['#91a9a4', '#b6c6b6', '#738f8d']
          : [['#6d786c', '#a9b191', '#48594f'], ['#867961', '#c0a878', '#574b40'], ['#777b8a', '#b5b2c0', '#4e5265']][mineral.variant];
        // Irregular, low stone piles use only their explicitly marked quarry
        // cells, leaving nearby road access and the excavation path unobstructed.
        ctx.globalAlpha = .92;
        ctx.fillStyle = '#4e5a4d';
        ctx.fillRect(x + 1, y + 11, 14, 3);
        ctx.fillStyle = palette[0];
        ctx.fillRect(x + 2, y + 7, 5, 5);
        ctx.fillRect(x + 6, y + 4, 6, 8);
        ctx.fillRect(x + 10, y + 8, 4, 4);
        ctx.fillStyle = palette[1];
        ctx.fillRect(x + 3, y + 7, 3, 2);
        ctx.fillRect(x + 7, y + 5, 3, 2);
        ctx.fillRect(x + 11, y + 8, 2, 2);
        ctx.fillStyle = palette[2];
        ctx.fillRect(x + 2, y + 10, 4, 2);
        ctx.fillRect(x + 8, y + 10, 5, 2);
        const glint = reduceMotion ? .18 : .12 + (Math.sin(now / 1250 + mineral.x * .8) + 1) * .11;
        ctx.globalAlpha = glint * (1 - night * .25);
        ctx.fillStyle = '#f2e6bd';
        ctx.fillRect(x + 8, y + 6, 1, 1);
      }
      ctx.restore();
    }

    function drawWoodlandFungi(now) {
      if (!woodlandFungi.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const winter = season === 'winter' || season === 'snow';
      const night = tone(state?.gameTime, now).starAlpha;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      for (const patch of woodlandFungi) {
        const x = patch.x * tile, y = patch.y * tile;
        const sway = Math.round(Math.sin(seconds * .7 + patch.phase) * .35);
        ctx.globalAlpha = winter ? .56 : .82 - night * .22;
        ctx.fillStyle = '#536247';
        ctx.fillRect(x + 4, y + 10, 9, 2);
        for (let i = 0; i < 2; i += 1) {
          const mx = x + 5 + i * 5, my = y + (i ? 6 : 8) + (patch.variant === i ? sway : 0);
          ctx.fillStyle = winter ? '#c9b8a3' : ['#c96e59', '#d8ad62', '#a77eaa'][(patch.variant + i) % 3];
          ctx.fillRect(mx + 1, my + 2, 2, 3);
          ctx.fillRect(mx, my + 1, 4, 2);
          ctx.fillStyle = '#f1dfb6';
          ctx.fillRect(mx + 1, my + 3, 1, 1);
        }
      }
      ctx.restore();
    }
    function drawWoodlandFerns(now) {
      if (!woodlandFerns.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const winter = season === 'winter' || season === 'snow';
      const seconds = reduceMotion ? 0 : now / 1000;
      const night = tone(state?.gameTime, now).starAlpha;
      ctx.save();
      for (const fern of woodlandFerns) {
        const x = fern.x * tile, y = fern.y * tile;
        const sway = reduceMotion ? 0 : Math.sin(seconds * .62 + fern.phase) * 1.2;
        ctx.globalAlpha = winter ? .43 : .72 - night * .2;
        ctx.fillStyle = winter ? '#75816a' : ['#4d7650', '#648454', '#567b61'][(fern.variant + (season === 'autumn' ? 1 : 0)) % 3];
        ctx.fillRect(x + 7, y + 9, 2, 5);
        for (let leaf = 0; leaf < 3; leaf += 1) {
          const rise = leaf * 2;
          const offset = Math.round(sway * (leaf + 1) / 3);
          ctx.fillRect(x + 4 - offset, y + 8 - rise, 4, 2);
          ctx.fillRect(x + 8 + offset, y + 8 - rise, 4, 2);
        }
        ctx.fillStyle = winter ? '#9a9b76' : '#8ba56a';
        ctx.fillRect(x + 7, y + 4, 2, 2);
      }
      ctx.restore();
    }

    function drawWoodlandBerryShrubs(now) {
      if (!woodlandBerryShrubs.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const winter = season === 'winter' || season === 'snow';
      const dormant = season === 'winter' || season === 'snow';
      const seconds = reduceMotion ? 0 : now / 1000;
      const night = tone(state?.gameTime, now).starAlpha;
      const foliage = dormant ? ['#626b55', '#697257', '#5c6952']
        : season === 'autumn' ? ['#76553c', '#866044', '#6f543d']
          : ['#52734b', '#5e7b4c', '#4d704d'];
      const berryColors = ['#b75558', '#d6a24e', '#7866a1'];
      ctx.save();
      for (const shrub of woodlandBerryShrubs) {
        const x = shrub.x * tile, y = shrub.y * tile;
        const sway = Math.round(Math.sin(seconds * .48 + shrub.phase) * 0.6);
        ctx.globalAlpha = (winter ? .48 : .78) - night * .18;
        ctx.fillStyle = foliage[shrub.variant];
        // Dappled multi-height canopy reads differently from the upright fern
        // fans and compact two-cap woodland fungi.
        ctx.fillRect(x + 4, y + 8 + sway, 8, 4);
        ctx.fillRect(x + 6, y + 5 + sway, 5, 4);
        ctx.fillRect(x + 3, y + 9 + sway, 3, 2);
        ctx.fillRect(x + 10, y + 9 + sway, 3, 2);
        ctx.fillStyle = '#354b39';
        ctx.fillRect(x + 5, y + 12, 2, 2);
        ctx.fillRect(x + 10, y + 12, 2, 2);
        if (!dormant && (season !== 'summer' || shrub.variant !== 2)) {
          ctx.fillStyle = berryColors[(shrub.variant + (season === 'autumn' ? 1 : 0)) % berryColors.length];
          ctx.fillRect(x + 5 + shrub.variant % 2, y + 8 + sway, 2, 2);
          ctx.fillRect(x + 10 - shrub.variant % 2, y + 10 + sway, 2, 2);
          ctx.fillStyle = '#e2c98f';
          ctx.fillRect(x + 7, y + 6 + sway, 1, 1);
        }
      }
      ctx.restore();
    }

    function drawWoodlandFallenLogs(now) {
      if (!woodlandFallenLogs.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const winter = season === 'winter' || season === 'snow';
      const night = tone(state?.gameTime, now).starAlpha;
      const seconds = reduceMotion ? 0 : now / 1000;
      const bark = winter ? ['#746854', '#81715b', '#665c4c']
        : season === 'autumn' ? ['#72513a', '#805a3b', '#694c38']
          : ['#80583c', '#916441', '#755238'];
      ctx.save();
      for (const log of woodlandFallenLogs) {
        const x = log.x * tile, y = log.y * tile;
        const settle = Math.round(Math.sin(seconds * .28 + log.phase) * .25);
        ctx.globalAlpha = (winter ? .7 : .9) - night * .16;
        // A small cool contact shadow and offset bark highlight give the log a
        // grounded, horizontal silhouette without covering a full terrain tile.
        ctx.fillStyle = '#354337';
        ctx.fillRect(x + 2, y + 11, 12, 2);
        ctx.fillStyle = bark[log.variant];
        ctx.fillRect(x + 3, y + 7 + settle, 10, 4);
        ctx.fillRect(x + 5, y + 6 + settle, 6, 1);
        ctx.fillStyle = '#b08a5b';
        ctx.fillRect(x + 4, y + 8 + settle, 6, 1);
        ctx.fillStyle = '#d0ae78';
        ctx.fillRect(x + 11, y + 8 + settle, 2, 2);
        ctx.fillStyle = '#543f31';
        ctx.fillRect(x + 12, y + 8 + settle, 1, 2);
        // Moss patches keep the fallen trunk visually separate from bare earth.
        if (!winter) {
          ctx.fillStyle = season === 'autumn' ? '#77734d' : '#678052';
          ctx.fillRect(x + 5 + (log.variant % 2) * 3, y + 6 + settle, 2, 1);
        }
      }
      ctx.restore();
    }

    function drawWoodlandStones(now) {
      if (!woodlandStones.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const winter = season === 'winter' || season === 'snow';
      const night = tone(state?.gameTime, now).starAlpha;
      const seconds = reduceMotion ? 0 : now / 1000;
      const stoneColors = winter ? ['#8b9790', '#a3a99c', '#767f7d']
        : season === 'autumn' ? ['#817d70', '#9a8d76', '#706f69']
          : ['#7e8981', '#9ca092', '#737c76'];
      ctx.save();
      for (const stone of woodlandStones) {
        const x = stone.x * tile, y = stone.y * tile;
        const settle = Math.round(Math.sin(seconds * .2 + stone.phase) * .2);
        const color = stoneColors[stone.variant];
        ctx.globalAlpha = .78 - night * .18;
        ctx.fillStyle = '#39443d';
        ctx.fillRect(x + 3, y + 11, 10, 2);
        ctx.fillStyle = color;
        ctx.fillRect(x + 4, y + 8 + settle, 8, 3);
        ctx.fillRect(x + 6, y + 6 + settle, 5, 3);
        ctx.fillRect(x + 8, y + 5 + settle, stone.variant === 1 ? 2 : 3, 2);
        ctx.fillStyle = winter ? '#d0d4ca' : '#b9b9a7';
        ctx.fillRect(x + 6, y + 7 + settle, 2, 1);
        ctx.fillStyle = '#657365';
        ctx.fillRect(x + 5, y + 10 + settle, 2, 1);
        if (stone.variant === 2) {
          ctx.fillStyle = '#5f6b63';
          ctx.fillRect(x + 10, y + 9 + settle, 1, 1);
        }
      }
      ctx.restore();
    }

    function drawWoodlandLeafLitter(now) {
      if (!woodlandLeafLitter.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const winter = season === 'winter' || season === 'snow';
      const palette = winter ? ['#887e68', '#9a8f78', '#726d5f']
        : season === 'autumn' ? ['#a36c3f', '#bd8245', '#805b42']
          : ['#8d8756', '#9b935b', '#776e4b'];
      const night = tone(state?.gameTime, now).starAlpha;
      ctx.save();
      for (const patch of woodlandLeafLitter) {
        const x = patch.x * tile, y = patch.y * tile;
        ctx.globalAlpha = .66 - night * .14;
        ctx.fillStyle = palette[patch.variant];
        // A few flat, angular leaf pixels read as fallen foliage, not another shrub.
        ctx.fillRect(x + 3, y + 9, 3, 1);
        ctx.fillRect(x + 5, y + 7, 2, 2);
        ctx.fillRect(x + 7, y + 10, 4, 1);
        ctx.fillRect(x + 10, y + 8, 2, 2);
        ctx.fillStyle = winter ? '#b2aa91' : '#c49a5d';
        ctx.fillRect(x + 4 + patch.variant, y + 8, 1, 1);
        ctx.fillStyle = '#5c6344';
        ctx.fillRect(x + 8, y + 9, 1, 1);
      }
      ctx.restore();
    }

    function drawWoodlandTrailMarkers() {
      if (!woodlandTrailMarkers.length) return;
      const night = tone(state?.gameTime, elapsed).starAlpha;
      const stone = ['#867e69', '#978b72', '#756d5c'];
      ctx.save();
      for (const marker of woodlandTrailMarkers) {
        const x = marker.x * tile, y = marker.y * tile;
        const direction = marker.direction;
        // Low stacked stones and a tiny ribbon point along the nearest real
        // trail segment, making each cairn useful as a landmark without adding
        // navigation edges or obscuring the footpath.
        ctx.globalAlpha = .92 - night * .2;
        ctx.fillStyle = '#526047';
        ctx.fillRect(x + 3, y + 12, 10, 2);
        ctx.fillStyle = stone[marker.variant];
        ctx.fillRect(x + 4, y + 8, 8, 4);
        ctx.fillRect(x + 6, y + 5, 5, 3);
        ctx.fillRect(x + 7, y + 3, 3, 2);
        ctx.fillStyle = '#c5b997';
        ctx.fillRect(x + 5, y + 9, 2, 1);
        ctx.fillRect(x + 7, y + 6, 2, 1);
        ctx.fillStyle = marker.variant === 1 ? '#d18b62' : '#d6c77f';
        if (direction === 'left' || direction === 'right') {
          const sign = direction === 'left' ? -1 : 1;
          ctx.fillRect(x + 11, y + 6, 2, 3);
          ctx.fillRect(x + 11 + sign * 2, y + 7, 2, 1);
          ctx.fillRect(x + 11 + sign * 3, y + 6, 1, 1);
          ctx.fillRect(x + 11 + sign * 3, y + 8, 1, 1);
        } else {
          const sign = direction === 'up' ? -1 : 1;
          ctx.fillRect(x + 11, y + 6, 2, 3);
          ctx.fillRect(x + 11, y + 6 + sign * 2, 2, 1);
          ctx.fillRect(x + 10, y + 6 + sign * 3, 1, 1);
          ctx.fillRect(x + 13, y + 6 + sign * 3, 1, 1);
        }
      }
      ctx.restore();
    }

    function drawWoodlandSunflecks(now) {
      if (!woodlandSunflecks.length) return;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      if (daylight <= .02) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      const season = String(state?.season || 'spring').toLowerCase();
      const warmth = season === 'autumn' ? '#dbad68' : season === 'winter' || season === 'snow' ? '#d8e1ca' : '#d9d88b';
      ctx.save();
      for (const fleck of woodlandSunflecks) {
        const phase = seconds * .22 + fleck.phase;
        const pulse = reduceMotion ? .5 : .5 + Math.sin(phase) * .16;
        const drift = reduceMotion ? 0 : Math.round(Math.sin(phase * .63) * 1.25);
        const x = fleck.x * tile, y = fleck.y * tile;
        // Small, broken patches suggest light passing through the canopy while
        // remaining inside an open grass tile and below the woodland props.
        ctx.globalAlpha = daylight * pulse * .15;
        ctx.fillStyle = warmth;
        ctx.fillRect(x + 3 + drift, y + 4, 4, 2);
        ctx.fillRect(x + 9 - drift, y + 7, 3, 2);
        ctx.globalAlpha = daylight * pulse * .21;
        ctx.fillRect(x + 5 + drift, y + 5, 2, 1);
      }
      ctx.restore();
    }

    function drawWoodlandFireflies(now) {
      if (reduceMotion || !woodlandFireflies.length) return;
      const seconds = now / 1000;
      const night = tone(state?.gameTime, now).starAlpha;
      if (night <= 0.01) return;
      ctx.save();
      for (const mote of woodlandFireflies) {
        const pulse = (Math.sin(seconds * 1.15 + mote.phase) + 1) * 0.5;
        const driftX = Math.sin(seconds * 0.42 + mote.phase) * 3;
        const driftY = Math.cos(seconds * 0.58 + mote.phase * 1.7) * 2;
        const px = mote.x * tile + driftX;
        const py = mote.y * tile + driftY;
        ctx.globalAlpha = night * (0.18 + pulse * 0.48);
        ctx.fillStyle = '#ffeaa0';
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.globalAlpha = night * (0.42 + pulse * 0.58);
        ctx.fillStyle = '#fff6c7';
        ctx.fillRect(px, py, 1, 1);
      }
      ctx.restore();
    }
    function drawMeadowFireflies(now) {
      if (!meadowFireflies.length) return;
      const night = tone(state?.gameTime, now).starAlpha;
      if (night <= 0.015) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      for (const mote of meadowFireflies) {
        const pulse = reduceMotion ? .42 : (Math.sin(seconds * 1.05 + mote.phase) + 1) * .5;
        const driftX = reduceMotion ? 0 : Math.sin(seconds * .31 + mote.phase) * 2.2;
        const driftY = reduceMotion ? 0 : Math.cos(seconds * .43 + mote.phase * 1.4) * 1.5;
        const x = Math.round(mote.x * tile + driftX);
        const y = Math.round(mote.y * tile + driftY);
        // Keep the low-key halo tiny: it reads as a meadow glimmer at night,
        // without competing with residents, street lamps, or resource markers.
        ctx.globalAlpha = night * (.1 + pulse * .16);
        ctx.fillStyle = '#d7ed9e';
        ctx.fillRect(x - 2, y - 2, 5, 5);
        ctx.globalAlpha = night * (.25 + pulse * .5);
        ctx.fillStyle = '#f5f2b0';
        ctx.fillRect(x, y, 1, 1);
      }
      ctx.restore();
    }
    function drawWoodlandButterflies(now) {
      if (reduceMotion || !woodlandButterflies.length) return;
      const seconds = now / 1000;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      if (daylight <= 0.02) return;
      ctx.save();
      for (const mote of woodlandButterflies) {
        const angle = seconds * 0.48 + mote.phase;
        const x = mote.x * tile + Math.sin(angle) * 9 + Math.sin(angle * 0.43) * 3;
        const y = mote.y * tile + Math.cos(angle * 0.76) * 6;
        const flap = Math.sin(seconds * 8 + mote.phase);
        const wing = Math.max(1, Math.round(1 + Math.abs(flap) * 1.5));
        ctx.globalAlpha = daylight * (0.52 + (Math.sin(angle * 1.3) + 1) * 0.16);
        ctx.fillStyle = mote.color;
        ctx.fillRect(Math.round(x - wing - 1), Math.round(y - 1), wing, 2);
        ctx.fillRect(Math.round(x + 2), Math.round(y - 1), wing, 2);
        ctx.fillStyle = '#614f3e';
        ctx.fillRect(Math.round(x), Math.round(y - 1), 2, 3);
      }
      ctx.restore();
    }
    function drawMeadowPollinators(now) {
      if (reduceMotion || !flowerTiles.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      if (season !== 'spring' && season !== 'summer') return;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      if (daylight <= 0.08) return;
      const seconds = now / 1000;
      const blooms = flowerTiles.filter((_, index) => index % 4 === 1).slice(0, 7);
      if (!blooms.length) return;
      ctx.save();
      for (let index = 0; index < blooms.length; index += 1) {
        const bloom = blooms[index];
        const phase = seconds * 1.1 + bloom.x * 0.73 + bloom.y * 1.17;
        const orbit = phase * 0.8 + index * 1.9;
        const x = Math.round(bloom.x * tile + 8 + Math.sin(orbit) * 4);
        const y = Math.round(bloom.y * tile + 5 + Math.sin(phase * 1.37) * 3);
        const flutter = Math.sin(phase * 7) > 0;
        ctx.globalAlpha = daylight * (0.48 + (Math.sin(phase * 0.61) + 1) * 0.16);
        ctx.fillStyle = '#e9c45f';
        ctx.fillRect(x, y, 2, 2);
        ctx.fillRect(x - 1, y + 1, 1, 1);
        ctx.fillStyle = '#584a38';
        ctx.fillRect(x + 1, y, 1, 2);
        ctx.fillStyle = '#e8f0df';
        if (flutter) {
          ctx.fillRect(x - 2, y - 1, 1, 1);
          ctx.fillRect(x + 2, y - 1, 1, 1);
        }
      }
      ctx.restore();
    }
    function drawCanopySeasonMotes(now) {
      if (reduceMotion || !canopySeeds.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      if (season !== 'spring' && season !== 'autumn') return;
      const seconds = now / 1000;
      const color = season === 'autumn' ? ['#d88648', '#e4b55e', '#c66045'] : ['#f4d6df', '#f5df9b', '#e8b6cf'];
      ctx.save();
      for (const seed of canopySeeds) {
        const phase = seconds * (season === 'autumn' ? .24 : .31) + seed.phase;
        const x = seed.x + Math.sin(phase) * (season === 'autumn' ? 7 : 3);
        const y = seed.y + Math.sin(phase * .73 + seed.phase) * 1.5;
        const flutter = Math.sin(phase * 2.1 + seed.phase) > .15;
        ctx.globalAlpha = .52 + (Math.sin(phase * .8) + 1) * .17;
        ctx.fillStyle = color[seed.color];
        ctx.fillRect(Math.round(x), Math.round(y), flutter ? 2 : 1, 1);
        if (flutter) ctx.fillRect(Math.round(x + (Math.cos(phase) > 0 ? 1 : 0)), Math.round(y - 1), 1, 1);
      }
      ctx.restore();
    }
    function drawMeadowSeedFluffs(now) {
      const season = String(state?.season || 'spring').toLowerCase();
      if (reduceMotion || !meadowSeedFluffs.length || (season !== 'spring' && season !== 'summer')) return;
      const wind = String(state?.weather || '') === '风' ? 1.65 : 1;
      const seconds = now / 1000;
      ctx.save();
      for (const seed of meadowSeedFluffs) {
        const phase = seconds * .24 + seed.phase;
        const lift = (seconds * (2.1 + (seed.phase % 1)) + seed.phase * 9) % 19;
        const x = Math.round(seed.x * tile + Math.sin(phase) * (4 + wind * 2));
        const y = Math.round(seed.y * tile - lift);
        const fade = Math.min(1, lift / 3, (19 - lift) / 5);
        ctx.globalAlpha = Math.max(0, fade) * .62;
        ctx.fillStyle = (Math.floor(seed.phase * 3) % 2) ? '#f7f0d4' : '#f4e2b7';
        // A tiny tuft and two drifting seed pixels stay readable at native scale.
        ctx.fillRect(Math.round(seed.x * tile), Math.round(seed.y * tile + 4), 1, 4);
        ctx.fillRect(x, y, 1, 2);
        ctx.fillRect(x + (Math.sin(phase * 1.7) > 0 ? 1 : -1), y + 2, 1, 1);
      }
      ctx.restore();
    }
    function drawGrassTufts(now) {
      if (!grassTufts.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const winter = season === 'winter';
      const weather = String(state?.weather || '晴');
      const subdued = weather === '雨' || weather === '雪' || weather === '雾';
      const seconds = reduceMotion ? 0 : now / 1000;
      const colors = winter ? ['#a8b39a', '#c1c3a3']
        : season === 'autumn' ? ['#9caa63', '#c0a65e'] : ['#78a760', '#a6bd71'];
      ctx.save();
      for (const tuft of grassTufts) {
        const sway = reduceMotion ? 0 : Math.sin(seconds * .72 + tuft.phase) * 1.35;
        const x = tuft.x * tile, y = tuft.y * tile;
        ctx.globalAlpha = subdued ? .42 : .72;
        ctx.fillStyle = colors[(tuft.x + tuft.y) % colors.length];
        ctx.fillRect(Math.round(x + 5 + sway), y + 8, 2, 2);
        ctx.fillRect(Math.round(x + 8 + sway * .6), y + 6, 2, 3);
        ctx.fillStyle = winter ? '#d2d5bd' : colors[(tuft.x + tuft.y + 1) % colors.length];
        ctx.fillRect(Math.round(x + 10 + sway * .35), y + 9, 2, 1);
      }
      ctx.restore();
    }
    function drawMeadowSeedHeads(now) {
      if (!meadowSeeds.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const winter = season === 'winter';
      const colors = winter ? ['#bac8b7', '#e0dcca']
        : season === 'autumn' ? ['#c7a45c', '#dfc278'] : ['#a5be69', '#d2d68a'];
      const weather = String(state?.weather || '晴');
      const gustScale = weather === '雨' || weather === '雪' ? .55 : weather === '风' ? 1.45 : 1;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      for (const seed of meadowSeeds) {
        const gust = Math.sin(seconds * .48 + seed.phase * .31) * .6
          + Math.sin(seconds * .19 + seed.phase) * .4;
        const bend = reduceMotion ? 0 : Math.round(gust * gustScale * 1.5);
        const x = seed.x * tile, y = seed.y * tile;
        const baseX = x + 6 + (seed.x + seed.y) % 5;
        const baseY = y + 12;
        ctx.globalAlpha = weather === '雾' ? .52 : .78;
        ctx.fillStyle = colors[(seed.x + seed.y) % colors.length];
        ctx.fillRect(baseX, baseY, 1, 2);
        ctx.fillRect(baseX + bend, baseY - seed.height, 1, seed.height);
        ctx.fillRect(baseX + bend + (bend > 0 ? 1 : 0), baseY - seed.height, 2, 1);
        ctx.fillStyle = winter ? '#d8dfd2' : colors[(seed.x + seed.y + 1) % colors.length];
        ctx.fillRect(baseX + bend + (bend < 0 ? -1 : 1), baseY - seed.height + 1, 1, 1);
      }
      ctx.restore();
    }
    function drawTreeMotion(now) {
      // Seasonal canopy colors are state-driven and should remain visible even
      // when motion is reduced; only the highlight sway is suppressed.
      if (!treeTiles.length) return;
      renderTerrainLayer(now);
      drawCanopySeasonMotes(now);
    }
    function drawAmbient(now) {
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      // Slow pixel clouds add depth without competing with the residents. Their
      // loop is continuous, so a frame-rate change never makes them teleport.
      ctx.globalAlpha = .13;
      ctx.fillStyle = '#f7f0d0';
      for (let i = 0; i < 3; i += 1) {
        const cloudWidth = 34 + i * 9;
        const x = ((seconds * (3.5 + i * .8) + i * 151) % (cols * tile + cloudWidth)) - cloudWidth;
        const y = 18 + i * 71;
        ctx.fillRect(Math.round(x), y, cloudWidth, 3);
        ctx.fillRect(Math.round(x + 7), y - 3, 18, 3);
        ctx.fillRect(Math.round(x + 18), y - 5, 12, 5);
      }
      ctx.restore();

      const fountain = anchors.square;
      if (fountain) {
        const x = fountain.x * tile, y = fountain.y * tile - 4;
        const pulse = reduceMotion ? 0 : Math.sin(seconds * 3.2) * .5 + .5;
        ctx.save();
        ctx.fillStyle = '#7b8173'; ctx.fillRect(x - 13, y - 3, 26, 12);
        ctx.fillStyle = '#bfc3a1'; ctx.fillRect(x - 10, y - 1, 20, 7);
        ctx.fillStyle = '#75b6b5'; ctx.fillRect(x - 7, y + 1, 14, 3);
        ctx.fillStyle = '#d5eee0';
        ctx.fillRect(x - 1, y - 8 - Math.round(pulse * 2), 2, 5);
        ctx.fillRect(x - 5, y - 5 - Math.round(pulse), 2, 3);
        ctx.fillRect(x + 3, y - 5 - Math.round(pulse), 2, 3);
        // Three offset droplets arc out from the fountain's jets and return to
        // the basin on a wall-clock cycle. Position is continuous between frames;
        // only the final pixel coordinate is rounded for the crisp canvas style.
        if (!reduceMotion) {
          for (let jet = 0; jet < 3; jet += 1) {
            const cycle = (seconds * .72 + jet / 3) % 1;
            const arc = Math.sin(cycle * Math.PI);
            const side = jet - 1;
            const dropX = Math.round(x + side * (2 + cycle * 5));
            const dropY = Math.round(y - 3 - arc * (5 + (jet === 1 ? 3 : 0)));
            ctx.globalAlpha = .38 + arc * .48;
            ctx.fillStyle = jet === 1 ? '#f2f4db' : '#b9e4d6';
            ctx.fillRect(dropX, dropY, 2, 2);
            if (cycle > .82) {
              const splash = (cycle - .82) / .18;
              ctx.globalAlpha = (1 - splash) * .48;
              ctx.fillStyle = '#d9f1df';
              ctx.fillRect(Math.round(x + side * 4 - splash * 2), y + 4, 2, 1);
              ctx.fillRect(Math.round(x + side * 4 + splash * 2), y + 4, 2, 1);
            }
          }
        }
        ctx.restore();
      }
    }
    function drawWaterfowl(now) {
      if (reduceMotion || !waterfowl.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      if (season === 'winter') return;
      const seconds = now / 1000;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      const weather = String(state?.weather || '晴');
      const visibility = daylight * (weather === '雾' ? .42 : weather === '雨' || weather === '雪' ? .62 : 1);
      if (visibility < .1) return;
      ctx.save();
      for (const bird of waterfowl) {
        const phase = seconds * .38 + bird.phase;
        const drift = Math.sin(phase) * 5;
        const bob = Math.sin(phase * 1.7) * 1.4;
        const px = Math.round(bird.x * tile + 8 + drift);
        const py = Math.round(bird.y * tile + 8 + bob);
        const facing = Math.cos(phase) * bird.direction;
        ctx.globalAlpha = visibility * (.72 + (Math.sin(phase * .6) + 1) * .1);
        // Small, low-profile ducks paddle in open water cells only. A soft
        // wake trails the tail, while a slow head dip gives each bird a calm
        // independent rhythm rather than another fast flying particle.
        ctx.fillStyle = '#b7c2a2';
        ctx.fillRect(px - 5, py + 3, 3, 1);
        ctx.fillStyle = '#e1d9b8';
        ctx.fillRect(px - 3, py, 7, 3);
        ctx.fillRect(px - 1, py - 2 + (Math.sin(phase * 1.3) > .65 ? 1 : 0), 3, 2);
        ctx.fillStyle = '#8c9b80';
        ctx.fillRect(px + (facing > 0 ? 2 : -3), py - 1, 2, 1);
        ctx.fillStyle = '#d79a58';
        ctx.fillRect(px + (facing > 0 ? 4 : -4), py, 2, 1);
        ctx.fillStyle = '#52675e';
        ctx.fillRect(px + (facing > 0 ? 1 : -2), py - 1, 1, 1);
        ctx.globalAlpha = visibility * .22;
        ctx.fillStyle = '#d8eee0';
        ctx.fillRect(px - 6, py + 5, 5, 1);
      }
      ctx.restore();
    }
    function drawDaytimeBirds(now) {
      if (reduceMotion) return;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      if (daylight < 0.12) return;
      const weather = String(state?.weather || '晴');
      const weatherVisibility = weather === '雾' ? 0.38 : weather === '雨' || weather === '雪' ? 0.58 : 1;
      const seconds = now / 1000;
      const span = cols * tile + 160;
      // A few small, deterministic flocks cross the open upper map at different
      // heights and speeds. Their looping world-space paths stay continuous and
      // are independent of state polling or frame rate.
      ctx.save();
      ctx.globalAlpha = daylight * weatherVisibility * 0.62;
      for (let flock = 0; flock < 3; flock += 1) {
        const speed = 7 + flock * 2.1;
        const x = ((seconds * speed + flock * 271) % span) - 80;
        const baseY = 43 + flock * 56 + Math.sin(seconds * 0.22 + flock * 1.8) * 6;
        const count = flock === 1 ? 3 : 2;
        for (let bird = 0; bird < count; bird += 1) {
          const bx = x - bird * 9;
          const by = baseY + Math.sin(seconds * 1.15 + bird * 1.4 + flock) * 2;
          const wing = Math.sin(seconds * 5.4 + bird * 1.7 + flock * 2.1);
          const lift = wing > 0 ? 2 : 0;
          ctx.fillStyle = flock === 2 ? '#4f5b50' : '#596354';
          ctx.fillRect(bx - 3, by + lift, 3, 1);
          ctx.fillRect(bx, by, 2, 1);
          ctx.fillRect(bx + 2, by + lift, 3, 1);
        }
      }
      ctx.restore();
    }
    function drawSquareBunting(now) {
      if (!squareBunting.length || reduceMotion) return;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      const weather = String(state?.weather || '晴');
      const visibility = daylight * (weather === '雾' ? .45 : weather === '雨' || weather === '雪' ? .62 : 1);
      if (visibility < .12) return;
      const breeze = weather === '风' || weather === '大风' ? 1.8 : .8;
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#715b3c';
      ctx.globalAlpha = visibility * .82;
      ctx.beginPath();
      ctx.moveTo(10.25 * tile, 9.05 * tile);
      ctx.lineTo(14.65 * tile, 9.05 * tile);
      ctx.stroke();
      for (const flag of squareBunting) {
        const flutter = Math.sin(now / 310 + flag.phase) * breeze;
        const x = Math.round(flag.x * tile), y = Math.round(flag.y * tile + flutter);
        ctx.fillStyle = flag.color;
        ctx.fillRect(x, y, 8, 6);
        ctx.fillRect(x + 2, y + 6, 4, 3);
        ctx.fillRect(x + 3, y + 9, 2, 2);
        ctx.fillStyle = '#fff4ce';
        ctx.globalAlpha = visibility * .45;
        ctx.fillRect(x + 2, y + 1, 2, 1);
        ctx.globalAlpha = visibility * .82;
      }
      ctx.restore();
    }
    function drawOrchardBirds(now) {
      if (reduceMotion || !orchardBirds.length) return;
      const hourMatch = String(state?.gameTime || '').match(/(\d{1,2}):(\d{2})/);
      const hour = Number(hourMatch?.[1] ?? 12) + Number(hourMatch?.[2] ?? 0) / 60;
      if (hour < 5.5 || hour > 19.5) return;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      const weather = String(state?.weather || '晴');
      const visibility = daylight * (weather === '雾' ? .38 : weather === '雨' || weather === '雪' ? .5 : 1);
      if (visibility < .08) return;
      const seconds = now / 1000;
      ctx.save();
      for (const bird of orchardBirds) {
        // Birds stay within the orchard canopy footprint and make brief, staggered
        // hops between branches; the path is deterministic and never crosses a lane.
        const hop = (seconds * .22 + bird.phase) % 1;
        const x = Math.round((bird.x + Math.sin(hop * Math.PI * 2) * .28) * tile + 8);
        const y = Math.round((bird.y + Math.cos(hop * Math.PI * 2) * .12) * tile + 6);
        const wing = Math.sin(seconds * 5.1 + bird.phase * 3) > .1;
        ctx.globalAlpha = visibility * (.62 + Math.sin(seconds * .7 + bird.phase) * .12);
        ctx.fillStyle = '#524b3d';
        ctx.fillRect(x - 2, y, 5, 3);
        ctx.fillRect(x - 1, y - (wing ? 2 : 1), 3, 2);
        ctx.fillStyle = '#d18a58';
        ctx.fillRect(x + 2, y + 1, 2, 1);
        ctx.fillStyle = '#f1d9a0';
        ctx.fillRect(x - 1, y + 1, 1, 1);
      }
      ctx.restore();
    }
    function drawOrchardSquirrels(now) {
      if (!orchardSquirrels.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      if (season === 'winter' || season === 'snow') return;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      const weather = String(state?.weather || '晴');
      const visibility = daylight * (weather === '雾' ? .38 : weather === '雨' || weather === '雪' ? .5 : 1);
      if (visibility < .08) return;
      const seconds = now / 1000;
      ctx.save();
      for (const squirrel of orchardSquirrels) {
        // Each tiny visitor alternates a canopy pause with a short, smooth trunk
        // descent and return; its fixed phase keeps the loop stable across polls.
        const cycle = (seconds * .085 + squirrel.phase / (Math.PI * 2)) % 1;
        const descent = cycle < .28 ? Math.sin((cycle / .28) * Math.PI) : 0;
        const pause = cycle >= .28 && cycle < .72 ? 1 : 0;
        const x = Math.round(squirrel.x * tile + Math.sin(seconds * .17 + squirrel.phase) * 2);
        const y = Math.round(squirrel.y * tile + 2 + descent * 12 + pause * Math.sin(seconds * 1.8 + squirrel.phase) * 1.2);
        ctx.globalAlpha = visibility * .8;
        ctx.fillStyle = '#624936';
        ctx.fillRect(x - 3, y + 1, 2, 4); ctx.fillRect(x - 5, y + 3, 2, 2);
        ctx.fillStyle = '#b97848';
        ctx.fillRect(x - 1, y, 5, 4); ctx.fillRect(x, y - 2, 3, 3);
        ctx.fillStyle = '#d79a5c';
        ctx.fillRect(x + 1, y - 3, 2, 2); ctx.fillRect(x + 3, y - 1, 2, 1);
        ctx.fillStyle = '#302d29';
        ctx.fillRect(x + 2, y - 1, 1, 1);
        if (pause && Math.sin(seconds * 2.7 + squirrel.phase) > .96) {
          ctx.fillStyle = '#e6c875';
          ctx.fillRect(x + 5, y - 5, 1, 1); ctx.fillRect(x + 7, y - 7, 1, 1);
        }
      }
      ctx.restore();
    }
    function drawOrchardGroundFruit(now) {
      if (!orchardGroundFruit.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      const weather = String(state?.weather || '晴');
      const visibility = daylight * (weather === '雾' ? .58 : weather === '雨' || weather === '雪' ? .72 : 1);
      if (visibility < .06 || season === 'winter' || season === 'snow') return;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      for (const fruit of orchardGroundFruit) {
        // Fallen fruit appears only on grass beneath orchard trees. A gentle
        // firefly-like glint is deliberately restrained so the fruit remains a
        // static, readable gathering hint rather than another particle effect.
        const ripe = season === 'autumn' || season === 'fall';
        const color = ripe ? '#c75b46' : '#d99b4f';
        const px = Math.round((fruit.x + .5) * tile);
        const py = Math.round((fruit.y + .55) * tile);
        const glint = reduceMotion ? .35 : .22 + (Math.sin(seconds * 1.1 + fruit.phase) + 1) * .2;
        ctx.globalAlpha = visibility * .82;
        ctx.fillStyle = '#73513b';
        ctx.fillRect(px - 2, py + 2, 5, 1);
        ctx.fillStyle = color;
        ctx.fillRect(px - 2, py - 1, 3, 3);
        ctx.fillRect(px + 1, py, 2, 2);
        ctx.fillStyle = '#63814b';
        ctx.fillRect(px, py - 2, 2, 1);
        ctx.fillStyle = '#fff0b0';
        ctx.globalAlpha = visibility * glint;
        ctx.fillRect(px - 1, py - 1, 1, 1);
      }
      ctx.restore();
    }
    function drawBakerySmoke(now) {
      const bakery = (map.buildings || []).find(item => item.id === 'bakery');
      if (!bakery || reduceMotion || ['雨', '雪', '雾'].includes(String(state?.weather || ''))) return;
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      // A short, low-volume chimney plume turns the bakery into a recognizable
      // lived-in landmark without filling the sky or extending over neighboring tiles.
      const warmth = clamp(1 - Math.abs(hour - 8.5) / 6, 0, 1) * (hour >= 5 && hour < 17 ? 1 : 0.42);
      if (warmth < 0.04) return;
      const seconds = now / 1000;
      const chimneyX = bakery.x * tile + bakery.w * tile - 13;
      const chimneyY = bakery.y * tile - 7;
      ctx.save();
      for (let puff = 0; puff < 3; puff += 1) {
        const cycle = (seconds * 0.18 + puff / 3) % 1;
        const drift = Math.sin(seconds * 0.55 + puff * 1.9) * (2 + cycle * 3);
        const x = Math.round(chimneyX + drift);
        const y = Math.round(chimneyY - cycle * 15);
        ctx.globalAlpha = warmth * (1 - cycle) * 0.26;
        ctx.fillStyle = '#a69c8b';
        ctx.fillRect(x - 2, y, 5, 2);
        ctx.fillRect(x - 1, y - 2, 4, 2);
        ctx.fillStyle = '#d8d0bd';
        ctx.fillRect(x, y - 1, 2, 1);
      }
      ctx.restore();
    }
    function drawSeasonalAtmosphere(now, animationTime = elapsed) {
      const season = String(state?.season || 'spring').toLowerCase();
      const palette = {
        spring: { color: [244, 173, 190], alpha: .035, particle: '#f2c4c6' },
        summer: { color: [255, 224, 137], alpha: .022, particle: '#f4da85' },
        autumn: { color: [224, 143, 78], alpha: .052, particle: '#d78a55' },
        winter: { color: [192, 221, 230], alpha: .075, particle: '#e5f2ed' },
      };
      const target = palette[season] || palette.spring;
      if (seasonalWashTarget !== season) {
        seasonalWash = seasonalWash || target;
        seasonalWashTarget = season;
        seasonalWashStart = seasonalWash;
        seasonalWashChangedAt = now;
      }
      const transition = reduceMotion ? 1 : clamp((now - seasonalWashChangedAt) / 1200, 0, 1);
      const eased = transition * transition * (3 - 2 * transition);
      const start = seasonalWashStart || target;
      seasonalWash = {
        color: start.color.map((channel, index) => channel + (target.color[index] - channel) * eased),
        alpha: start.alpha + (target.alpha - start.alpha) * eased,
        particle: target.particle,
      };
      ctx.save();
      ctx.fillStyle = `rgb(${seasonalWash.color.map(channel => Math.round(channel)).join(',')})`;
      ctx.globalAlpha = seasonalWash.alpha;
      ctx.fillRect(0, 0, cols * tile, rows * tile);
      if (!reduceMotion) {
        const seconds = animationTime / 1000;
        const particleCount = season === 'winter' ? 22 : season === 'autumn' ? 14 : season === 'spring' ? 10 : 7;
        ctx.globalAlpha = season === 'winter' ? .52 : .42;
        ctx.fillStyle = seasonalWash.particle;
        for (let index = 0; index < particleCount; index += 1) {
          const drift = season === 'autumn'
            ? Math.sin(seconds * .8 + index * 1.7) * 5
            : season === 'spring' ? Math.sin(seconds * .55 + index * 2.1) * 2 : 0;
          const speed = season === 'winter' ? 7 + index % 4 : season === 'autumn' ? 5 + index % 3 : 2;
          const x = (index * 97 + drift + cols * tile) % (cols * tile);
          const y = (index * 53 + seconds * speed) % (rows * tile);
          const size = season === 'winter' && index % 5 === 0 ? 2 : 1;
          ctx.fillRect(Math.round(x), Math.round(y), size, size);
        }
      }
      ctx.restore();
    }
    function drawWeatherAtmosphere(now, animationTime = elapsed) {
      const weather = String(state?.weather || '晴');
      const targets = { 晴: 0, 雨: .72, 雪: .88, 雾: .48 };
      const target = targets[weather] ?? 0;
      if (weatherOpacityTarget !== target) {
        weatherOpacityStart = weatherOpacity;
        weatherOpacityTarget = target;
        weatherOpacityChangedAt = now;
      }
      const progress = reduceMotion ? 1 : clamp((now - weatherOpacityChangedAt) / 950, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      weatherOpacity = weatherOpacityStart + (weatherOpacityTarget - weatherOpacityStart) * eased;
      if (weatherOpacity <= .005) return;
      const seconds = reduceMotion ? 0 : animationTime / 1000;
      ctx.save();
      if (weather === '雾') {
        // Layered low-contrast veils preserve map readability while giving fog
        // a slow drift independent of the game's coarse state polling cadence.
        ctx.fillStyle = '#dce7df';
        ctx.globalAlpha = weatherOpacity * .13;
        ctx.fillRect(0, 0, cols * tile, rows * tile);
        ctx.globalAlpha = weatherOpacity * .16;
        for (let band = 0; band < 5; band += 1) {
          const y = (band * 131 + seconds * (5 + band)) % (rows * tile);
          const x = Math.sin(seconds * .12 + band) * 18;
          ctx.fillRect(x, y, cols * tile, 12 + band % 3 * 4);
        }
      } else {
        const flakes = weather === '雪';
        const count = flakes ? 34 : 58;
        ctx.globalAlpha = weatherOpacity * (flakes ? .72 : .58);
        ctx.fillStyle = flakes ? '#f1f6f0' : '#c8e0ec';
        for (let index = 0; index < count; index += 1) {
          const x = (index * 83 + (flakes ? Math.sin(seconds * .42 + index) * 8 : -seconds * 22) + cols * tile) % (cols * tile);
          const y = (index * 47 + seconds * (flakes ? 10 + index % 5 : 31 + index % 17)) % (rows * tile);
          const px = Math.round(x), py = Math.round(y);
          if (flakes) ctx.fillRect(px, py, index % 7 === 0 ? 2 : 1, index % 7 === 0 ? 2 : 1);
          else ctx.fillRect(px, py, 1, 4 + index % 3);
        }
      }
      ctx.restore();
    }
    function drawWeatherGround(now) {
      if (!weatherPuddles.length) return;
      const weather = String(state?.weather || '晴');
      if (!['雨', '雪'].includes(weather)) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      ctx.save();
      for (const puddle of weatherPuddles) {
        const left = puddle.x * tile, top = puddle.y * tile;
        const width = puddle.wide === 0 ? 7 : puddle.wide === 1 ? 10 : 6;
        const offset = puddle.wide === 1 ? 2 : 4;
        if (weather === '雪') {
          // A thin, broken snow lip sits on the road edge instead of repainting
          // the dirt lane. It makes a snowy day read as ground accumulation while
          // preserving the walkable route and the map's original tile texture.
          ctx.globalAlpha = .28 + daylight * .12;
          ctx.fillStyle = '#e6f0e7';
          ctx.fillRect(left + offset, top + 2, Math.max(3, width - 2), 1);
          ctx.fillRect(left + offset + 2, top + 3, Math.max(2, width - 5), 1);
          continue;
        }
        // Rain leaves shallow, cell-contained puddles on selected packed-dirt
        // tiles. Their reflection breathes with the same clock as the rainfall,
        // so a weather transition never pops a hard-coded highlight on screen.
        const ripple = reduceMotion ? 0 : Math.sin(seconds * 2.1 + puddle.phase) * .5 + .5;
        ctx.globalAlpha = .16 + ripple * .08;
        ctx.fillStyle = '#8cb5aa';
        ctx.fillRect(left + offset, top + 7, width, 2);
        ctx.globalAlpha = .16 + ripple * .12;
        ctx.fillStyle = '#d0e7d4';
        ctx.fillRect(left + offset + 1, top + 7, Math.max(2, width - 3), 1);
        if (!reduceMotion) {
          const glint = (seconds * .38 + puddle.phase) % 1;
          ctx.globalAlpha *= 1 - glint;
          ctx.fillRect(left + offset + Math.round(glint * Math.max(1, width - 3)), top + 6, 2, 1);
        }
      }
      ctx.restore();
    }
    function drawCloudShadows(now) {
      if (!cloudShadowTiles.length) return;
      const weather = String(state?.weather || '晴');
      // Overcast/rain have already dimmed the scene; only clear and breezy
      // conditions get these slow, low-contrast patches of canopy-like shade.
      if (!['晴', '多云', '风'].includes(weather)) return;
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      if (daylight < .08) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      for (const patch of cloudShadowTiles) {
        const drift = reduceMotion ? 0 : Math.sin(seconds * .11 + patch.phase) * 1.5;
        const pulse = reduceMotion ? .5 : (Math.sin(seconds * .18 + patch.phase) + 1) * .5;
        ctx.globalAlpha = daylight * (.035 + pulse * .035);
        ctx.fillStyle = '#263b43';
        const x = patch.x * tile + Math.round(drift);
        const y = patch.y * tile;
        // Softness is simulated with staggered pixel rows, staying within the
        // source cell so roads, buildings, props and characters remain clear.
        for (let row = 0; row < 4; row += 1) {
          const inset = row === 0 || row === 3 ? 2 : 0;
          ctx.fillRect(x + inset, y + 4 + row * 2, Math.max(1, patch.span * 2 - inset * 2), 2);
        }
      }
      ctx.restore();
    }
    function drawStreetLights(gameTime, now = elapsed) {
      const rawMinutes = smoothClock(now);
      const value = ((rawMinutes % 1440) + 1440) % 1440 / 60;
      const dusk = value >= 17 ? clamp((value - 17) / 3, 0, 1)
        : value >= 5 && value < 9 ? 1 - clamp((value - 5) / 4, 0, 1) : 0;
      if (dusk <= .01) return;
      const fallbackLights = [[10, 10], [20, 10], [29, 16], [13, 18], [22, 18], [31, 23]];
      const lights = lampTiles.length ? lampTiles.map(({ x, y }) => [x, y]) : fallbackLights;
      ctx.save();
      for (const [x, y] of lights) {
        const centerX = x * tile, centerY = y * tile;
        // Build a stepped pool beneath each lamp before drawing its post. The
        // nested pixel rectangles keep the glow crisp and let the dusk ramp
        // read as light reaching the path, not just a bright fixture pixel.
        ctx.globalAlpha = dusk * .055;
        ctx.fillStyle = '#ffd66f'; ctx.fillRect(centerX - 15, centerY - 5, 30, 12);
        ctx.globalAlpha = dusk * .085;
        ctx.fillRect(centerX - 11, centerY - 3, 22, 9);
        ctx.globalAlpha = dusk * .12;
        ctx.fillRect(centerX - 7, centerY - 1, 14, 6);
        ctx.globalAlpha = dusk * .85;
        ctx.fillStyle = '#594733'; ctx.fillRect(centerX, centerY - 8, 2, 10);
        ctx.fillStyle = '#edc96c'; ctx.fillRect(centerX - 2, centerY - 10, 6, 3);
        ctx.globalAlpha = dusk * .13;
        ctx.fillStyle = '#ffd66f'; ctx.fillRect(centerX - 7, centerY - 15, 16, 14);
      }
      ctx.restore();
    }
    function drawLampMoths(now) {
      if (reduceMotion || !lampTiles.length) return;
      const night = tone(state?.gameTime, now).starAlpha;
      if (night < 0.03) return;
      const seconds = now / 1000;
      ctx.save();
      for (let index = 0; index < lampTiles.length; index += 1) {
        const lamp = lampTiles[index];
        // A pair of tiny moths circles each lit path lamp at different radii and
        // phases. Their compact orbits keep them distinct from free-drifting
        // fireflies and make the streetlight pools feel inhabited after dusk.
        for (let moth = 0; moth < 2; moth += 1) {
          const phase = seconds * (moth ? 0.82 : 1.17) + index * 2.13 + moth * Math.PI;
          const radiusX = moth ? 8 : 5;
          const radiusY = moth ? 4 : 7;
          const px = Math.round(lamp.x * tile + Math.cos(phase) * radiusX);
          const py = Math.round(lamp.y * tile - 7 + Math.sin(phase * 1.23) * radiusY);
          const flutter = Math.sin(phase * 3.1 + moth) > 0.25 ? 1 : 0;
          ctx.globalAlpha = night * (0.22 + (Math.sin(phase * 1.7) + 1) * 0.16);
          ctx.fillStyle = index % 2 ? '#f4e6b2' : '#e8d69a';
          ctx.fillRect(px - 1, py, 3, 1);
          if (flutter) {
            ctx.fillRect(px - 2, py - 1, 1, 1);
            ctx.fillRect(px + 2, py - 1, 1, 1);
          }
        }
      }
      ctx.restore();
    }
    function eventFor(id) {
      const events = state?.events || [];
      if (events !== eventLookupSource) {
        eventLookupSource = events;
        eventLookup = new Map();
        for (const event of events) if (event?.id != null && !eventLookup.has(event.id)) eventLookup.set(event.id, event);
      }
      return eventLookup.get(id);
    }
    function drawTownEvents(now) {
      const currentDay = state?.day;
      const events = new Map();
      for (const resident of state?.residents || []) {
        const event = resident.activeEvent;
        if (!event || event.day !== currentDay || !event.location || events.has(event.location)) continue;
        const detail = eventFor(event.id) || event;
        events.set(event.location, detail);
      }
      if (!events.size) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const [location, event] of events) {
        const point = anchors[location] ? { x: anchors[location].x * tile, y: anchors[location].y * tile } : pos(location);
        const pulse = Math.sin(seconds * 3 + residentPhase(location) * Math.PI * 2) * 1.5;
        const label = String(event.text || event.name || event.id || '镇上事件').replace(/^.*?[：:「“]/, '').replace(/[」”]$/, '').slice(0, 18);
        const width = Math.max(48, Math.min(136, label.length * 7 + 16));
        const left = point.x - width / 2, top = point.y - 27 + pulse;
        ctx.globalAlpha = .92;
        ctx.fillStyle = '#493b2de8';
        ctx.fillRect(left, top, width, 14);
        ctx.strokeStyle = '#f1d47c';
        ctx.lineWidth = 1;
        ctx.strokeRect(left + .5, top + .5, width - 1, 13);
        ctx.fillStyle = '#fff2b5';
        ctx.fillText(label, point.x, top + 7, width - 8);
        ctx.fillStyle = '#eecb68';
        ctx.save();
        ctx.translate(point.x, point.y - 10 + pulse);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
      ctx.restore();
    }
    function drawResidentStatus(resident, point) {
      if (selectedResident !== resident?.id) return;
      // The selected resident gets a compact in-world readout so the sandbox
      // state is visible without opening the profile modal. Keep this strictly
      // state-driven: the bars mirror server values and the bag count does not
      // invent item art or another activity system.
      const bounded = (value, fallback) => {
        const number = Number(value);
        return Number.isFinite(number) ? clamp(number, 0, 100) : fallback;
      };
      const mood = bounded(resident?.mood, 60);
      const energy = bounded(resident?.energy, 75);
      const hunger = bounded(100 - Number(resident?.hunger ?? 25), 75);
      const social = bounded(100 - Number(resident?.social ?? 35), 65);
      const itemEntries = Array.isArray(resident?.inventory) ? resident.inventory
        : Array.isArray(resident?.items) ? resident.items
          : resident?.inventory && typeof resident.inventory === 'object' ? Object.entries(resident.inventory).map(([id, count]) => ({ id, count })) : [];
      const bagCount = itemEntries.reduce((total, item) => {
        if (item && typeof item === 'object') {
          const count = Number(item.count ?? item.quantity ?? 1);
          return total + (Number.isFinite(count) ? Math.max(0, count) : 1);
        }
        return total + 1;
      }, 0);
      const itemNames = itemEntries.map(item => {
        if (typeof item === 'string') return item;
        const count = Number(item?.count ?? item?.quantity ?? 1);
        const name = String(item?.name || item?.label || item?.id || item?.item || '物品')
          .replaceAll('_', ' ');
        return `${name}×${Number.isFinite(count) ? Math.max(0, count) : 1}`;
      }).filter(Boolean).slice(0, 3);
      const activeEvent = resident?.activeEvent && resident.activeEvent.day === state?.day ? resident.activeEvent : null;
      const eventDetail = activeEvent ? (eventFor(activeEvent.id) || activeEvent) : null;
      const eventText = String(eventDetail?.text || eventDetail?.name || '').replace(/^.*?[：:「“]/, '').replace(/[」”]$/, '').slice(0, 18);
      const actionText = String(activityText(resident?.activity || resident?.action || '') || '观察小镇').slice(0, 14);
      const goal = goalText(resident);
      const progress = goalProgress(resident);
      const goalTextLine = goal ? `目标 ${goal.slice(0, 12)}${progress === null ? '' : ` ${Math.round(progress)}%`}` : '';
      const coins = Number(resident?.coins);
      const schedule = resident?.schedule && Number(resident.schedule.day) === Number(state?.day) ? resident.schedule : null;
      const scheduleReason = String(schedule?.reason || '').slice(0, 10);
      const actionLine = eventText ? `${actionText} · 事件 ${eventText}` : actionText;
      const actionEvidence = scheduleReason ? `${actionLine} · 因${scheduleReason}` : actionLine;
      const boxWidth = 184, boxHeight = 48;
      // Clamp against the visible world-space viewport, not just the map bounds:
      // at close zoom the selected resident can be near an edge while most of
      // the town remains off-screen, otherwise clipping this readout at canvas.
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * zoom;
      const worldCenterX = cols * tile / 2, worldCenterY = rows * tile / 2;
      const viewLeft = clamp(worldCenterX - (width / 2 + camX) / scale, 0, cols * tile);
      const viewTop = clamp(worldCenterY - (height / 2 + camY) / scale, 0, rows * tile);
      const viewRight = clamp(worldCenterX + (width / 2 - camX) / scale, 0, cols * tile);
      const viewBottom = clamp(worldCenterY + (height / 2 - camY) / scale, 0, rows * tile);
      const leftMin = Math.max(2, viewLeft + 2);
      const topMin = Math.max(2, viewTop + 2);
      const leftMax = Math.max(leftMin, Math.min(cols * tile - boxWidth - 2, viewRight - boxWidth - 2));
      const topMax = Math.max(topMin, Math.min(rows * tile - boxHeight - 2, viewBottom - boxHeight - 2));
      const left = clamp(Math.round(point.x - boxWidth / 2), leftMin, leftMax);
      const top = clamp(Math.round(point.y - 97), topMin, topMax);
      ctx.save();
      ctx.font = '8px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#263a2de8'; ctx.fillRect(left, top, boxWidth, boxHeight);
      ctx.fillStyle = '#e8ce86'; ctx.fillRect(left, top, 3, boxHeight);
      const meter = (offset, label, value, color) => {
        ctx.fillStyle = '#fff5d2'; ctx.fillText(label, left + offset, top + 8.5);
        const barLeft = left + offset + 9;
        ctx.fillStyle = '#17251d'; ctx.fillRect(barLeft, top + 5, 28, 7);
        ctx.fillStyle = color; ctx.fillRect(barLeft + 1, top + 6, Math.max(1, Math.round(26 * value / 100)), 5);
      };
      meter(7, '心', mood, '#dfaa62');
      meter(51, '力', energy, '#82b78b');
      meter(95, '饱', hunger, '#d5bd70');
      meter(139, '社', social, '#8ab7c2');
      ctx.fillStyle = '#f5e8bb';
      ctx.fillText(actionEvidence, left + 7, top + 21, boxWidth - 12);
      ctx.fillStyle = '#d8e7b0';
      ctx.fillText(`包 ${itemNames.length ? itemNames.join(' · ') : '暂空'}（${bagCount}）`, left + 7, top + 33, boxWidth - 12);
      ctx.fillStyle = '#f0d58d';
      const skillEntries = Object.entries(resident?.skills || {}).filter(([, value]) => Number.isFinite(Number(value)))
        .sort((a, b) => Number(b[1]) - Number(a[1]) || String(a[0]).localeCompare(String(b[0]))).slice(0, 2);
      const skillLine = skillEntries.length ? `技 ${skillEntries.map(([key, value]) => `${String(key).slice(0, 4)}${Math.round(Number(value))}`).join(' · ')}` : '';
      const economyLine = [goalTextLine, skillLine, Number.isFinite(coins) ? `金 ${Math.max(0, Math.round(coins))}` : ''].filter(Boolean).join(' · ');
      ctx.fillText(economyLine || '自由行动中', left + 7, top + 44, boxWidth - 12);
      ctx.restore();
    }

    function drawResidentActivityBadge(resident, point, walking) {
      if (walking || !resident || resident.action === 'move') return;
      const activity = activityKey(resident.activity || resident.action);
      if (!activity || activity === 'observe' || activity === 'idle') return;
      const text = `${activityText(resident.activity || resident.action) || ''}`.toLowerCase();
      const kind = /fish|钓|捕鱼|渔/.test(text) ? 'fish'
        : /mine|采矿|挖矿|ore/.test(text) ? 'mine'
          : /plant|water|harvest|种|浇|收获|耕|田/.test(text) ? 'farm'
            : /craft|build|repair|制作|合成|建造|修理/.test(text) ? 'craft'
              : /cook|烘焙|做饭|烹饪|咖啡/.test(text) ? 'cook'
                : /gather|forage|采集|采摘/.test(text) ? 'gather'
                  : /talk|conversation|聊天|交谈|社交/.test(text) ? 'talk'
                    : /sleep|睡/.test(text) ? 'sleep'
                      : /rest|休|sit|坐/.test(text) ? 'rest' : 'work';
      // Keep the badge to the side of the resident: the activity prop and the
      // name/goal chip can remain readable, while the small marker still makes
      // sandbox actions legible at the default overview zoom.
      const bob = reduceMotion ? 0 : Math.sin(elapsed / 420 + residentPhase(resident.id) * Math.PI * 2) * .7;
      const x = Math.round(point.x + 10), y = Math.round(point.y - 22 + bob);
      const colorsByKind = { fish: '#6c9fa8', mine: '#8a7a64', farm: '#709b57', craft: '#b4774d', cook: '#c88954', gather: '#9a6b55', talk: '#b487b1', sleep: '#7588ae', rest: '#8b9c78', work: '#b28b50' };
      ctx.save();
      ctx.fillStyle = '#283b2e'; ctx.fillRect(x - 1, y - 1, 11, 11);
      ctx.fillStyle = colorsByKind[kind] || '#8b9a72'; ctx.fillRect(x, y, 9, 9);
      ctx.fillStyle = '#fff0b4';
      if (kind === 'fish') {
        ctx.fillRect(x + 2, y + 4, 4, 2); ctx.fillRect(x + 5, y + 3, 2, 4); ctx.fillRect(x + 1, y + 3, 1, 2);
      } else if (kind === 'mine') {
        ctx.fillRect(x + 2, y + 5, 5, 1); ctx.fillRect(x + 4, y + 2, 1, 6); ctx.fillRect(x + 2, y + 3, 2, 1);
      } else if (kind === 'farm') {
        ctx.fillRect(x + 4, y + 3, 1, 5); ctx.fillRect(x + 2, y + 3, 3, 1); ctx.fillRect(x + 5, y + 5, 3, 1);
      } else if (kind === 'craft') {
        ctx.fillRect(x + 2, y + 2, 2, 5); ctx.fillRect(x + 4, y + 5, 4, 2); ctx.fillRect(x + 6, y + 2, 1, 4);
      } else if (kind === 'cook') {
        ctx.fillRect(x + 2, y + 5, 5, 2); ctx.fillRect(x + 3, y + 3, 3, 2); ctx.fillRect(x + 4, y + 1, 1, 2);
      } else if (kind === 'gather') {
        ctx.fillRect(x + 2, y + 4, 5, 3); ctx.fillRect(x + 4, y + 2, 1, 3); ctx.fillRect(x + 6, y + 2, 2, 1);
      } else if (kind === 'talk') {
        ctx.fillRect(x + 2, y + 2, 5, 4); ctx.fillRect(x + 3, y + 6, 2, 1); ctx.fillRect(x + 6, y + 6, 1, 1);
      } else if (kind === 'sleep') {
        ctx.fillRect(x + 2, y + 3, 5, 1); ctx.fillRect(x + 4, y + 5, 3, 1); ctx.fillRect(x + 3, y + 7, 4, 1);
      } else if (kind === 'rest') {
        ctx.fillRect(x + 2, y + 3, 5, 1); ctx.fillRect(x + 3, y + 4, 1, 4); ctx.fillRect(x + 6, y + 4, 1, 4);
      } else {
        ctx.fillRect(x + 2, y + 4, 5, 1); ctx.fillRect(x + 5, y + 2, 2, 5); ctx.fillRect(x + 2, y + 6, 2, 1);
      }
      ctx.restore();
    }

    function drawResidentFocus(resident, point, walking) {
      const selected = selectedResident === resident.id;
      const event = resident.activeEvent && resident.activeEvent.day === state?.day ? resident.activeEvent : null;
      const goal = goalText(resident);
      if (!selected && !event && !goal) return;
      const bob = reduceMotion ? 0 : Math.sin(elapsed / 260 + residentPhase(resident.id) * Math.PI * 2) * .8;
      ctx.save();
      if (selected) {
        ctx.globalAlpha = .72;
        ctx.strokeStyle = '#ffe6a0';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(point.x, point.y + 8, walking ? 10 : 8, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        const label = String(resident.name || resident.id || '居民').slice(0, 12);
        const action = String(activityText(resident.activity || resident.action || '')).slice(0, 14);
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const text = action ? `${label} · ${action}` : label;
        const boxWidth = Math.min(142, Math.max(38, ctx.measureText(text).width + 12));
        const boxX = point.x - boxWidth / 2, boxY = point.y - 29 + bob;
        ctx.fillStyle = '#263a2de8';
        ctx.fillRect(boxX, boxY, boxWidth, 14);
        ctx.strokeStyle = '#e8ce86';
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX + .5, boxY + .5, boxWidth - 1, 13);
        ctx.fillStyle = '#fff5d2';
        ctx.fillText(text, point.x, boxY + 7, boxWidth - 8);
      }
      if (goal) {
        const progress = goalProgress(resident);
        const compactGoal = goal.slice(0, 16);
        const progressText = progress === null ? '' : ` ${Math.round(progress)}%`;
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const text = `目标 · ${compactGoal}${progressText}`;
        const boxWidth = Math.min(156, Math.max(52, ctx.measureText(text).width + 10));
        const boxX = point.x - boxWidth / 2, boxY = point.y - (selected ? 45 : 29) + bob;
        ctx.globalAlpha = selected ? .82 : .62;
        ctx.fillStyle = '#39472ee8';
        ctx.fillRect(boxX, boxY, boxWidth, 12);
        ctx.fillStyle = '#f1e4a8';
        ctx.fillText(text, point.x, boxY + 6, boxWidth - 6);
      }
      if (event) {
        const pulse = reduceMotion ? 0 : Math.sin(elapsed / 320 + residentPhase(resident.id) * Math.PI * 2) * 1.5;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#f5cf6c';
        ctx.fillRect(point.x + 7, point.y - 14 + pulse, 3, 3);
        ctx.fillStyle = '#fff2b7';
        ctx.fillRect(point.x + 8, point.y - 17 + pulse, 1, 2);
      }
      ctx.restore();
    }
    function drawActivityVisual(resident, point, walking, blend = 1, forcedActivity = null, forcedAction = null, direction = 'down') {
      if (walking || blend <= 0.001) return;
      const action = forcedAction || activityKey(resident.action);
      const activity = forcedActivity || activityKey(resident.activity || action);
      const phase = reduceMotion ? 0 : elapsed / 360 + residentPhase(resident.id) * Math.PI * 2;
      const pulse = Math.sin(phase) * 0.5 + 0.5;
      const lift = Math.round(pulse * 2);
      const swing = Math.sin(phase * 1.7);
      ctx.save();
      ctx.globalAlpha *= blend;
      // Activity props are authored in a down-facing local frame. Rotate the
      // complete prop pass with the resident so tools, books and work surfaces
      // stay on the leading side for all four facings without changing their
      // cycle phase or introducing direction-dependent timing.
      const activityRotation = { down: 0, left: Math.PI / 2, up: Math.PI, right: -Math.PI / 2 }[direction] || 0;
      if (activityRotation) {
        ctx.translate(point.x, point.y);
        ctx.rotate(activityRotation);
        ctx.translate(-point.x, -point.y);
      }
      ctx.fillStyle = '#f3dc91';
      if (/fish|钓|捕鱼|观察水流|修补渔网/.test(activity)) {
        // Keep the rod, line, float and water all on one slow fishing cycle.
        // The float settles gently between small wave rings, then dips briefly
        // before rising again; no frame-counted state or random burst is used.
        const fishingCycle = (elapsed / 4800 + residentPhase(resident.id)) % 1;
        const rodSway = Math.sin(phase * .72) * 1.5;
        const rodTipX = point.x + 11 + Math.round(rodSway);
        const rodTipY = point.y - 10 - Math.round(lift * .5);
        const castX = point.x + 13 + Math.round(rodSway * 1.4);
        const castY = point.y + 5;
        const bite = Math.max(0, 1 - Math.abs(fishingCycle - .79) / .105);
        ctx.strokeStyle = '#d8e8d2'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(point.x + 5, point.y - 2); ctx.lineTo(rodTipX, rodTipY); ctx.stroke();
        ctx.strokeStyle = '#e7dfbd';
        ctx.beginPath(); ctx.moveTo(rodTipX, rodTipY); ctx.quadraticCurveTo(castX + 2, point.y - 1, castX, castY + bite * 2); ctx.stroke();
        ctx.fillStyle = '#f1c46d'; ctx.fillRect(castX - 1, castY + bite * 2, 3, 2);
        if (!reduceMotion) {
          const ringPhase = (elapsed / 1500 + residentPhase(resident.id)) % 1;
          const ringWidth = 2 + ringPhase * 5;
          const ringAlpha = (1 - ringPhase) * .52;
          ctx.globalAlpha *= ringAlpha;
          ctx.strokeStyle = '#b9e4d1'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(castX, castY + 3, ringWidth, 1 + ringPhase, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha /= ringAlpha || 1;
          if (bite > 0) {
            ctx.fillStyle = '#d9f0dc';
            ctx.fillRect(castX - 3, castY + 2, 1, 1);
            ctx.fillRect(castX + 3, castY + 3, 1, 1);
          }
        }
      } else if (/min(e|ing)|ore|采矿|挖矿/.test(activity)) {
        const pickX = point.x + 8 + Math.round(swing * 2);
        const pickY = point.y - 9 - lift;
        ctx.strokeStyle = '#9b6a48'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(point.x + 4, point.y - 1); ctx.lineTo(pickX, pickY); ctx.stroke();
        ctx.strokeStyle = '#d8e2c0'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pickX - 4, pickY + 1); ctx.lineTo(pickX + 4, pickY - 1); ctx.stroke();
        // Keep a small ore seam beside the miner so the tool has a clear target;
        // its recoil is a continuous function of the same swing phase, not a
        // frame-counted shake that can pop when the animation is interrupted.
        const miningBeat = (phase * 1.7 - Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
        const impactLife = miningBeat / (Math.PI * 2);
        const hit = !reduceMotion && impactLife < .2 ? 1 - impactLife / .2 : 0;
        const oreShift = swing * .3 + Math.sin(impactLife * Math.PI * 5) * hit * 1.1;
        ctx.fillStyle = '#7b7660';
        ctx.fillRect(point.x + 12 + oreShift, point.y - 5, 6, 5);
        ctx.fillRect(point.x + 13 + oreShift, point.y - 7, 3, 2);
        ctx.fillStyle = '#9a9478';
        ctx.fillRect(point.x + 13 + oreShift, point.y - 4, 3, 2);
        ctx.fillStyle = '#88b6a4';
        ctx.fillRect(point.x + 15 + oreShift, point.y - 6, 2, 2);
        ctx.fillRect(point.x - 9, point.y + 1, 3, 3);
        // Time the strike accent and stone chips from one deterministic cycle.
        // The short impact flash lands at the downswing, while the fragments
        // travel on smooth arcs and fade out before the next mining beat.
        if (!reduceMotion) {
          // Start the impact at the positive swing crest, where the pickaxe
          // reaches its forward-most position.
          const beat = miningBeat;
          const impactLife = beat / (Math.PI * 2);
          if (impactLife < .58) {
            const flight = impactLife / .58;
            const fade = 1 - flight;
            ctx.globalAlpha *= fade;
            ctx.fillStyle = '#e7efcf';
            ctx.fillRect(point.x + 13 + flight * 5, point.y - 9 - Math.sin(flight * Math.PI) * 6, 2, 2);
            ctx.fillStyle = '#a8c1a4';
            ctx.fillRect(point.x + 15 + flight * 4, point.y - 4 - Math.sin(flight * Math.PI) * 4, 2, 2);
            ctx.fillRect(point.x + 11 + flight * 3, point.y - 2 - Math.sin(flight * Math.PI) * 3, 1, 1);
            // Fine dust hugs the strike point and settles quickly, contrasting
            // with the larger chips without introducing a frame-counted burst.
            ctx.fillStyle = '#c7b58b';
            for (let mote = 0; mote < 4; mote += 1) {
              const spread = flight * (3 + mote * 1.2);
              const side = mote % 2 ? 1 : -1;
              const rise = Math.sin(flight * Math.PI) * (2 + mote % 3);
              ctx.globalAlpha *= .72;
              ctx.fillRect(point.x + 12 + side * spread, point.y - 3 - rise + mote % 2, 1, 1);
              ctx.globalAlpha /= .72;
            }
            if (flight < .12) {
              ctx.globalAlpha *= 1 - flight / .12;
              ctx.fillStyle = '#fff5ce';
              ctx.fillRect(point.x + 11, point.y - 7, 4, 1);
              ctx.fillRect(point.x + 13, point.y - 9, 1, 4);
              ctx.fillStyle = '#d9c99c';
              ctx.fillRect(point.x + 10, point.y - 1, 2, 1);
              ctx.fillRect(point.x + 14, point.y - 1, 2, 1);
            }
          }
        }
      } else if (/harvest|收获|采收|摘果|摘菜/.test(activity)) {
        // Harvesting uses a calm reach-and-gather loop: the hand dips toward a
        // crop, lifts the produce, then returns to a neutral pose. The pickup
        // accent is phase-based rather than a frame-counted burst, so it stays
        // continuous across refresh rates and activity transitions.
        const harvestCycle = (elapsed / 2800 + residentPhase(resident.id)) % 1;
        const reach = Math.sin(harvestCycle * Math.PI * 2 - Math.PI / 2) * .5 + .5;
        const lift = Math.max(0, Math.sin(harvestCycle * Math.PI * 2 - .25) * 1.5);
        ctx.fillStyle = '#86b95c';
        ctx.fillRect(point.x + 12, point.y + 2, 2, 4);
        ctx.fillRect(point.x + 10, point.y + 3, 2, 2);
        ctx.fillStyle = '#d9bd6e';
        ctx.fillRect(point.x + 11, point.y + 6, 4, 2);
        ctx.fillStyle = '#b77b4f';
        ctx.fillRect(point.x + 5, point.y - 2 - reach * 2, 2, 7);
        ctx.fillStyle = '#d76f62';
        ctx.fillRect(point.x + 7 + reach * 4, point.y + 1 - reach * 3 - lift, 3, 3);
        ctx.fillStyle = '#7ca653';
        ctx.fillRect(point.x + 8 + reach * 4, point.y - reach * 3 - lift, 2, 2);
        if (!reduceMotion && harvestCycle > .62 && harvestCycle < .82) {
          const pickup = (harvestCycle - .62) / .2;
          ctx.globalAlpha *= 1 - pickup;
          ctx.fillStyle = '#fff0b0';
          ctx.fillRect(point.x + 10 + pickup * 3, point.y - 3 - pickup * 5, 1, 1);
          ctx.fillRect(point.x + 13 + pickup * 2, point.y - 1 - pickup * 4, 1, 1);
          ctx.globalAlpha /= 1 - pickup || 1;
        }
      } else if (/gather|forage|采集|采摘/.test(activity)) {
        // Foraging alternates between a low reach and a small pouching motion;
        // the picked berry travels in a short arc on the same continuous cycle.
        // This makes gathering read differently from the larger crop-harvest loop.
        const gatherCycle = (elapsed / 2250 + residentPhase(resident.id)) % 1;
        const reach = Math.max(0, Math.sin(gatherCycle * Math.PI * 2 - Math.PI / 2));
        const collect = Math.max(0, 1 - Math.abs(gatherCycle - .72) / .16);
        const berryX = point.x + 11 - collect * 4;
        const berryY = point.y - 4 - Math.sin(collect * Math.PI) * 4;
        ctx.fillStyle = '#9b6a48';
        ctx.fillRect(point.x + 5, point.y - 2 - reach * 2 - lift * .4, 2, 7);
        ctx.fillStyle = '#d76f62';
        ctx.fillRect(point.x + 7 + reach * 3, point.y - 6 - reach * 2 - lift * .4, 3, 3);
        ctx.fillStyle = '#7ca653';
        ctx.fillRect(point.x + 8 + reach * 3, point.y - 3 - reach * 2 - lift * .4, 2, 3);
        // A leaf-and-berry patch stays visible beside the resident as the hand
        // reaches in, then one berry arcs toward the pouch during the gather beat.
        ctx.fillStyle = '#6d9b51';
        ctx.fillRect(point.x - 8, point.y + 3, 5, 2);
        ctx.fillRect(point.x - 6, point.y + 1, 2, 3);
        ctx.fillStyle = '#e6c875';
        ctx.fillRect(point.x - 8, point.y + 2, 2, 2);
        if (!reduceMotion && collect > 0) {
          ctx.fillStyle = '#d76f62';
          ctx.fillRect(berryX, berryY, 2, 2);
          ctx.fillStyle = '#dce8a1';
          ctx.fillRect(berryX, berryY - 1, 1, 1);
        }
      } else if (/craft|build|制作|合成|建造|修理|打磨|整理工具/.test(activity)) {
        // A small workbench cycle separates measuring, fitting, and fastening.
        // Components glide into place on a stable time phase, then a brief tool
        // tap and a couple of settling flecks make the craft action readable.
        const craftCycle = (elapsed / 3100 + residentPhase(resident.id)) % 1;
        const measure = Math.max(0, 1 - Math.abs(craftCycle - .18) / .16);
        const fit = Math.max(0, 1 - Math.abs(craftCycle - .5) / .19);
        const fasten = Math.max(0, 1 - Math.abs(craftCycle - .78) / .13);
        const partSlide = 5 * (1 - fit);
        const toolLift = measure * 2.5 + fasten * 3;
        const benchX = point.x + 7;
        const benchY = point.y + 5;
        // Bench legs and a wooden top ground the hand-scale assembly.
        ctx.fillStyle = '#70513a';
        ctx.fillRect(benchX - 2, benchY + 2, 2, 4);
        ctx.fillRect(benchX + 8, benchY + 2, 2, 4);
        ctx.fillStyle = '#b77b4f';
        ctx.fillRect(benchX - 4, benchY, 14, 2);
        // Two parts approach the center, then remain joined through the rest
        // of the loop instead of disappearing on a frame boundary.
        ctx.fillStyle = '#d6a45d';
        ctx.fillRect(benchX - 2 + partSlide, benchY - 3, 5, 3);
        ctx.fillStyle = '#e4d198';
        ctx.fillRect(benchX + 3 - partSlide, benchY - 4, 4, 4);
        ctx.fillStyle = '#8a6545';
        ctx.fillRect(benchX + 1, benchY - 2, 2, 2);
        // The arm/tool motion is strongest during fastening, while the slow
        // measuring beat keeps the activity from reading as repeated hammering.
        ctx.fillStyle = '#b77b4f';
        ctx.fillRect(point.x + 5, point.y - 2 - toolLift, 2, 7);
        ctx.strokeStyle = '#9b6a48'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(point.x + 6, point.y - 1 - toolLift);
        ctx.lineTo(point.x + 9 + fasten * 2, benchY - 4 + fasten * 2);
        ctx.stroke();
        ctx.fillStyle = '#d8e2c0';
        ctx.fillRect(point.x + 8 + fasten * 2, benchY - 5 + fasten * 2, 4, 2);
        if (!reduceMotion && fasten > .65) {
          const settle = (fasten - .65) / .35;
          ctx.globalAlpha *= 1 - settle;
          ctx.fillStyle = '#f4df9d';
          ctx.fillRect(benchX + 2 + settle * 3, benchY - 7 - settle * 2, 1, 1);
          ctx.fillRect(benchX + 5 + settle * 2, benchY - 6 - settle * 3, 1, 1);
          ctx.globalAlpha /= 1 - settle || 1;
        }
      } else if (/cook|烘焙|做饭|烹饪|准备明日食材|招待客人|清洁烤炉|喝咖啡|尝试新品|吃点东西/.test(activity)) {
        ctx.fillStyle = '#d6a55a'; ctx.fillRect(point.x + 6, point.y - 2 - lift, 5, 4);
        ctx.fillStyle = '#fff0bd'; ctx.fillRect(point.x + 7, point.y - 5 - lift, 3, 2);
        ctx.fillStyle = '#d8e8d2'; ctx.fillRect(point.x + 10, point.y - 8 - lift, 2, 3);
        // Steam follows the resident's stable activity phase: two staggered
        // wisps rise and dissolve continuously instead of restarting per frame.
        if (!reduceMotion) {
          for (let wisp = 0; wisp < 2; wisp += 1) {
            const steamPhase = (phase / (Math.PI * 2) + wisp * .5) % 1;
            const drift = Math.sin(steamPhase * Math.PI * 2) * 1.5;
            const priorAlpha = ctx.globalAlpha;
            ctx.globalAlpha = priorAlpha * steamAlpha;
            ctx.fillStyle = '#f4f0dc';
            ctx.fillRect(point.x + 11 + drift, point.y - 10 - lift - steamPhase * 5, 1, 2);
            ctx.globalAlpha = priorAlpha;
          }
        }
      } else if (/read|study|阅读|学习|读报|整理书架|查找资料|给人推荐书|备课学习|画画做题|阅读来信/.test(activity)) {
        ctx.fillStyle = '#e7d39a'; ctx.fillRect(point.x + 4, point.y - 3 - lift, 7, 5);
        ctx.fillStyle = '#8a6a4c'; ctx.fillRect(point.x + 7, point.y - 3 - lift, 1, 5);
      } else if (/water|浇水|照料花草/.test(activity)) {
        const pourCycle = (elapsed / 1650 + residentPhase(resident.id)) % 1;
        const pour = Math.sin(pourCycle * Math.PI * 2);
        const canTilt = Math.max(0, pour);
        const streamX = point.x + 12 + canTilt * 2;
        const streamY = point.y + 4 + canTilt * 2;
        ctx.fillStyle = '#79a9b2';
        ctx.save();
        ctx.translate(point.x + 8, point.y - 2 - lift);
        ctx.rotate(-.18 - canTilt * .22);
        ctx.fillRect(-3, -2, 6, 5);
        ctx.fillStyle = '#d0ece4'; ctx.fillRect(2, -1, 2, 1);
        ctx.restore();
        if (!reduceMotion && canTilt > .12) {
          const dropPhase = (pourCycle * 2.6) % 1;
          const dropY = point.y + dropPhase * 5;
          const dropX = streamX + Math.sin(dropPhase * Math.PI * 2) * .6;
          ctx.globalAlpha *= Math.min(1, canTilt * 1.7) * (1 - dropPhase * .24);
          ctx.fillStyle = '#bce9e2';
          ctx.fillRect(dropX, dropY, 1, 2);
          ctx.globalAlpha /= Math.min(1, canTilt * 1.7) * (1 - dropPhase * .24) || 1;
          // Let the landing area darken and widen with the same pour phase;
          // this ties the water effect to the soil instead of leaving the
          // droplets as an isolated blue decoration beside the resident.
          const dampness = Math.max(0, canTilt) * (0.35 + dropPhase * 0.25);
          ctx.globalAlpha *= dampness;
          ctx.fillStyle = '#536f48';
          ctx.fillRect(point.x + 7, point.y + 6, 6, 2);
          ctx.fillStyle = '#8fb79a';
          ctx.fillRect(point.x + 8, point.y + 6, 4, 1);
          ctx.globalAlpha /= dampness || 1;
          const splash = (pourCycle * 1.3) % 1;
          ctx.globalAlpha *= (1 - splash) * canTilt;
          ctx.strokeStyle = '#bce9e2'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(point.x + 9, point.y + 6, 1 + splash * 3, .6 + splash * .8, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha /= ((1 - splash) * canTilt) || 1;
        }
        ctx.fillStyle = '#d0ece4'; ctx.fillRect(point.x + 10, point.y + 3, 2, 1);
      } else if (/^plant:|播种|种植/.test(activity)) {
        // Planting has its own slower, deliberate loop rather than reusing the
        // broad farming prop: prepare a furrow, lower one seed, then pat the
        // soil. The seed arc and hand reach share one time-based cycle.
        const plantCycle = (elapsed / 2550 + residentPhase(resident.id)) % 1;
        const reach = Math.max(0, Math.sin(plantCycle * Math.PI * 2 - Math.PI / 2));
        const seedDrop = Math.max(0, 1 - Math.abs(plantCycle - .56) / .13);
        const seedX = point.x + 10 - seedDrop * 3;
        const seedY = point.y + 6 - seedDrop * 7;
        ctx.fillStyle = '#60472f';
        ctx.fillRect(point.x - 8, point.y + 6, 13, 2);
        ctx.fillStyle = '#8e6b43';
        ctx.fillRect(point.x - 5, point.y + 5, 7, 1);
        ctx.fillStyle = '#b77b4f';
        ctx.fillRect(point.x + 5 + reach * 2, point.y - 1 - reach * 2, 2, 7);
        ctx.fillStyle = '#d8c07c';
        ctx.fillRect(point.x + 7 + reach * 2, point.y + 2 - reach * 2, 2, 2);
        if (plantCycle > .43 && plantCycle < .72) {
          ctx.fillStyle = '#f0d886';
          ctx.fillRect(seedX, seedY, 2, 2);
          ctx.fillStyle = '#d5b965';
          ctx.fillRect(seedX + 2, seedY + 1, 1, 1);
        }
        if (!reduceMotion && plantCycle > .7 && plantCycle < .83) {
          const settle = (plantCycle - .7) / .13;
          ctx.globalAlpha *= 1 - settle;
          ctx.fillStyle = '#cdb47a';
          ctx.fillRect(point.x - 2, point.y + 3 - settle * 3, 1, 1);
          ctx.fillRect(point.x + 2, point.y + 4 - settle * 4, 1, 1);
          ctx.globalAlpha /= 1 - settle || 1;
        }
      } else if (/^till:|翻土|松土/.test(activity)) {
        const tillCycle = (elapsed / 1900 + residentPhase(resident.id)) % 1;
        const strike = Math.max(0, 1 - Math.abs(tillCycle - .62) / .14);
        const recovery = tillCycle > .62 && tillCycle < .86 ? (tillCycle - .62) / .24 : 0;
        const toolX = point.x + 8 + Math.sin(tillCycle * Math.PI * 2) * 2;
        const toolY = point.y - 5 + strike * 5 - recovery * 2;
        ctx.fillStyle = '#745238';
        ctx.fillRect(point.x - 8, point.y + 5, 14, 3);
        // Each impact leaves a short, readable furrow highlight that settles
        // with the same beat as the hoe instead of popping on/off between ticks.
        const furrowAlpha = .22 + strike * .5 + recovery * .18;
        ctx.globalAlpha *= furrowAlpha;
        ctx.fillStyle = '#c59a63';
        ctx.fillRect(point.x - 7, point.y + 6, 4, 1);
        ctx.fillRect(point.x - 1, point.y + 6, 4, 1);
        ctx.globalAlpha /= furrowAlpha || 1;
        ctx.fillStyle = '#b77b4f';
        ctx.fillRect(point.x + 5, point.y - 2, 2, 7);
        ctx.strokeStyle = '#a67a4c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(point.x + 6, point.y - 1); ctx.lineTo(toolX, toolY); ctx.stroke();
        ctx.fillStyle = '#d1d6bf';
        ctx.fillRect(toolX - 2, toolY - 1, 5, 2);
        if (!reduceMotion && strike > .25) {
          ctx.globalAlpha *= strike * .8;
          ctx.fillStyle = '#cfad78';
          ctx.fillRect(point.x + 7 + recovery, point.y + 4 - recovery, 2, 1);
          ctx.fillRect(point.x + 10 + recovery * 1.5, point.y + 6 - recovery, 1, 1);
          ctx.globalAlpha /= strike * .8 || 1;
        }
      } else if (/plant|farm|种|浇|harvest|收/.test(activity)) {
        ctx.fillStyle = '#86b95c'; ctx.fillRect(point.x + 6, point.y - 4 - lift, 2, 5);
        ctx.fillStyle = '#d9bd6e'; ctx.fillRect(point.x + 4, point.y - 1, 6, 2);
        ctx.fillStyle = '#5f4931';
        ctx.fillRect(point.x - 7 + Math.round(swing * 2), point.y - 1 - lift, 2, 6);
        ctx.fillRect(point.x - 9 + Math.round(swing * 2), point.y + 3 - lift, 5, 2);
      } else if (/wood|tree|砍|木/.test(activity)) {
        // Woodcutting has a deliberate wind-up, trunk contact, and recovery.
        // Keep all marks tied to this resident's stable phase so chips never
        // restart on repaint and the impact stays smooth at any refresh rate.
        const chopCycle = (elapsed / 1850 + residentPhase(resident.id)) % 1;
        const windup = Math.max(0, Math.sin(chopCycle * Math.PI * 2 - Math.PI / 2));
        const impact = Math.max(0, 1 - Math.abs(chopCycle - .56) / .13);
        const axeX = point.x + 7 + windup * 4;
        const axeY = point.y - 5 - lift + windup * 2 - impact * 2;
        const trunkX = point.x + 13 + Math.sin(impact * Math.PI) * impact * 1.25;
        const trunkY = point.y + 1;
        const canopyShake = reduceMotion ? 0 : Math.sin(elapsed / 92 + residentPhase(resident.id) * Math.PI * 2) * impact * 1.2;
        ctx.fillStyle = '#b77b4f'; ctx.fillRect(point.x + 5, point.y - 4, 2, 7);
        ctx.fillStyle = '#d8e2c0'; ctx.fillRect(axeX, axeY, 3, 2);
        ctx.fillStyle = '#9a7049'; ctx.fillRect(axeX + 1, axeY + 2, 1, 4);
        // A compact crown gives the repeated trunk strike a readable target;
        // its slight time-based sway is strongest on impact and settles without
        // a frame-counted spring or a discontinuity at the cycle boundary.
        ctx.fillStyle = '#35633d';
        ctx.fillRect(trunkX - 3 + canopyShake, trunkY - 7, 5, 4);
        ctx.fillRect(trunkX - 1 + canopyShake, trunkY - 9, 5, 4);
        ctx.fillStyle = '#61944e';
        ctx.fillRect(trunkX - 2 + canopyShake, trunkY - 8, 4, 3);
        ctx.fillRect(trunkX + 1 + canopyShake, trunkY - 6, 3, 3);
        ctx.fillStyle = '#79543a';
        ctx.fillRect(trunkX, trunkY - 3, 2, 5);
        // A small fresh notch and three curved, fading chips make the strike
        // legible without covering the resident or introducing random bursts.
        if (impact > 0) {
          ctx.globalAlpha *= .7 + impact * .3;
          ctx.fillStyle = '#e6c878';
          ctx.fillRect(trunkX, trunkY + 4, 2, 1);
          ctx.fillStyle = '#f0d994';
          for (let chip = 0; chip < 3; chip += 1) {
            const progress = Math.min(1, impact * 1.35 + chip * .12);
            const side = chip === 1 ? -1 : 1;
            const chipX = trunkX + 1 + side * progress * (2 + chip);
            const chipY = trunkY + 4 - Math.sin(progress * Math.PI) * (2 + chip % 2) + (chip === 2 ? 1 : 0);
            const alpha = ctx.globalAlpha;
            ctx.globalAlpha = alpha * (1 - progress * .55);
            ctx.fillRect(chipX, chipY, 1, 1);
            ctx.globalAlpha = alpha;
          }
          ctx.globalAlpha /= .7 + impact * .3;
        }
        if (!reduceMotion && impact > .82) {
          const glint = (impact - .82) / .18;
          ctx.globalAlpha *= glint;
          ctx.fillStyle = '#fff1bd';
          ctx.fillRect(trunkX + 2, trunkY + 3, 2, 1);
          ctx.globalAlpha /= glint || 1;
        }
      } else if (/talk|chat|聊|conversation|接待居民|和邻居闲聊|找人聊天/.test(activity) || action === 'talk') {
        // Conversation gets a soft turn-taking rhythm: the resident leans in,
        // listens, then gestures while a pair of tiny speech marks trade places.
        // All offsets come from the shared clock and stable resident phase, so
        // refreshes never restart the exchange or create frame-rate drift.
        const talkCycle = (elapsed / 2400 + residentPhase(resident.id)) % 1;
        const listen = Math.max(0, 1 - Math.abs(talkCycle - .27) / .23);
        const speak = Math.max(0, 1 - Math.abs(talkCycle - .73) / .22);
        const nod = Math.sin(talkCycle * Math.PI * 2) * .65;
        const gesture = speak * Math.sin(talkCycle * Math.PI * 4) * 1.5;
        ctx.fillStyle = '#fff1b8';
        ctx.fillRect(point.x + 5, point.y - 12 - lift - nod, 2, 2);
        ctx.fillRect(point.x + 9, point.y - 15 - lift + gesture, 2, 2);
        if (!reduceMotion) {
          const mark = (offset, strength, color) => {
            if (strength <= .01) return;
            const drift = Math.sin(talkCycle * Math.PI * 2 + offset) * 1.5;
            const alpha = ctx.globalAlpha;
            ctx.globalAlpha = alpha * strength;
            ctx.fillStyle = color;
            ctx.fillRect(point.x + 12 + offset * 2 + drift, point.y - 13 - strength * 3, 2, 2);
            ctx.fillRect(point.x + 14 + offset * 2 + drift, point.y - 15 - strength * 3, 1, 1);
            ctx.globalAlpha = alpha;
          };
          mark(0, speak, '#f8e6a2');
          mark(1, listen, '#c9ddce');
        }
      } else if (/clinic|medical|诊|药品|医学笔记|健康巡访/.test(activity)) {
        ctx.fillStyle = '#f2eee0'; ctx.fillRect(point.x + 5, point.y - 6 - lift, 8, 8);
        ctx.fillStyle = '#c9575b'; ctx.fillRect(point.x + 8, point.y - 4 - lift, 2, 5);
        ctx.fillRect(point.x + 6, point.y - 2 - lift, 6, 2);
      } else if (/镇务|规划活动|阅读来信|看公告|读报/.test(activity)) {
        ctx.fillStyle = '#dfcb91'; ctx.fillRect(point.x + 5, point.y - 5 - lift, 8, 7);
        ctx.fillStyle = '#816747'; ctx.fillRect(point.x + 7, point.y - 3 - lift, 4, 1);
        ctx.fillRect(point.x + 7, point.y - 1 - lift, 3, 1);
        ctx.fillStyle = '#b77b4f'; ctx.fillRect(point.x + 11 + Math.round(swing), point.y + 1 - lift, 1, 4);
      } else if (/散步|散心|观察鸟儿|长椅休息|收拾屋子|整理教室/.test(activity)) {
        ctx.fillStyle = '#83b768'; ctx.fillRect(point.x + 7, point.y - 6 - lift, 3, 5);
        ctx.fillStyle = '#d9d58d'; ctx.fillRect(point.x + 6, point.y - 7 - lift, 2, 2);
        ctx.fillRect(point.x + 10, point.y - 5 - lift, 2, 2);
      } else if (/sleep|睡/.test(activity) || action === 'sleep') {
        ctx.fillStyle = '#e8d7a7'; ctx.fillRect(point.x + 5, point.y - 10, 5, 2);
        ctx.fillRect(point.x + 8, point.y - 8, 2, 2);
      } else if (/rest|休|sit|坐/.test(activity) || action === 'rest') {
        ctx.fillStyle = '#d8c78d'; ctx.fillRect(point.x - 5, point.y + 10, 10, 2);
      } else if (action === 'work') {
        ctx.fillRect(point.x + 5, point.y - 2 - lift, 2, 3);
        ctx.fillStyle = '#856444'; ctx.fillRect(point.x + 7 + Math.round(swing), point.y - 1 - lift, 2, 2);
      }
      ctx.restore();
    }
    function tree(x, y, variant = 0) {
      // Keep the entire tree silhouette inside its own 16px terrain cell. The
      // old canopy began two pixels above the cell, so a tree beside a road,
      // fence, or building visibly intruded into that neighboring space even
      // when the map's collision/path tiles were correct.
      const season = String(state?.season || 'spring').toLowerCase();
      const canopy = season === 'autumn'
        ? (variant ? ['#a94f38', '#c7753e', '#d08a45'] : ['#bf6038', '#d9823d', '#de9b4b'])
        : season === 'winter'
          ? (variant ? ['#526d68', '#668179', '#78948a'] : ['#668176', '#7d9789', '#99ab99'])
          : season === 'summer'
            ? (variant ? ['#285c3a', '#367249', '#52854b'] : ['#397548', '#4c8950', '#72a34f'])
            : (variant ? ['#35633d', '#427746', '#52874a'] : ['#427746', '#52874a', '#61944e']);
      const tone = (x / tile * 3 + y / tile * 5 + variant) % canopy[0].length;
      ctx.fillStyle = '#554332'; ctx.fillRect(x + tile / 2 - 2, y + 9, 4, 6);
      ctx.fillStyle = canopy[0][tone]; ctx.fillRect(x + 1, y + 5, 14, 7);
      ctx.fillStyle = canopy[1][tone]; ctx.fillRect(x + 3, y + 2, 10, 7);
      ctx.fillStyle = canopy[2][tone]; ctx.fillRect(x + 6, y + 3, 3, 2);
      if (season === 'winter') {
        ctx.fillStyle = '#dce8df';
        ctx.fillRect(x + 3, y + 3, 4, 1);
        ctx.fillRect(x + 10, y + 6, 3, 1);
      }
    }
    function drawBuildingRoof(buildingData, x, y, w) {
      const id = String(buildingData.id || '');
      const roof = buildingData.roof || '#a65d4d';
      const trim = buildingData.trim || '#ead39a';
      const dark = id === 'clinic' ? '#3f6e6a' : id === 'library' ? '#2e5969' : id === 'townhall' ? '#46516d' : '#493b37';
      const style = ({
        square: 'plaza', cafe: 'awning', library: 'library', market: 'canopy', workshop: 'sawtooth', townhall: 'civic',
        school: 'tower', bakery: 'chimney', clinic: 'hip', homes: 'cottage', park: 'open', river: 'hut',
      })[id] || 'gable';
      // Use stepped bands rather than a single rectangle: at the default zoom
      // the roof silhouette must carry the building identity before a label or
      // tiny sign can be read. Every band stays within the small overhang.
      ctx.fillStyle = dark;
      ctx.fillRect(x - 2, y + 7, w + 4, 3);
      if (style === 'awning' || style === 'canopy') {
        ctx.fillStyle = roof; ctx.fillRect(x - 1, y + 2, w + 2, 6);
        ctx.fillStyle = trim; ctx.fillRect(x + 1, y, w - 2, 3);
        const stripe = style === 'awning' ? '#b75d50' : '#b85d4b';
        ctx.fillStyle = stripe;
        for (let offset = 4; offset < w - 2; offset += 12) ctx.fillRect(x + offset, y + 3, 5, 5);
        ctx.fillStyle = '#f1d27f'; ctx.fillRect(x - 1, y + 8, w + 2, 2);
      } else if (style === 'hip') {
        // A low, clipped hip roof gives the clinic a distinct silhouette while
        // keeping every pixel inside its footprint and clear of nearby paths.
        ctx.fillStyle = roof;
        ctx.fillRect(x + 3, y + 1, Math.max(2, w - 6), 2);
        ctx.fillRect(x + 1, y + 3, Math.max(2, w - 2), 2);
        ctx.fillRect(x, y + 5, w, 3);
        ctx.fillStyle = trim;
        ctx.fillRect(x + 4, y + 2, Math.max(2, w - 8), 1);
        ctx.fillRect(x + 2, y + 4, Math.max(2, w - 4), 1);
        ctx.fillStyle = dark; ctx.fillRect(x + 2, y + 8, w - 4, 2);
      } else if (style === 'plaza') {
        ctx.fillStyle = roof; ctx.fillRect(x, y + 2, w, 6);
        ctx.fillStyle = trim; ctx.fillRect(x + 2, y, w - 4, 3);
        ctx.fillStyle = '#f1d27f'; ctx.fillRect(x + 2, y + 8, w - 4, 2);
        ctx.fillStyle = '#fff0bb'; ctx.fillRect(x + 4, y + 3, 2, 2); ctx.fillRect(x + w - 6, y + 3, 2, 2);
      } else if (style === 'library') {
        // The library uses a cool, stepped clerestory rather than the generic
        // gable: the central skylight and book-blue fascia remain readable at
        // overview scale even when the facade sign is too small to read.
        ctx.fillStyle = roof; ctx.fillRect(x + 1, y + 3, w - 2, 5);
        ctx.fillRect(x + 4, y + 1, w - 8, 3);
        ctx.fillStyle = trim; ctx.fillRect(x + 5, y, w - 10, 2);
        ctx.fillStyle = '#b7d5d0'; ctx.fillRect(x + w / 2 - 5, y + 2, 10, 2);
        ctx.fillStyle = dark; ctx.fillRect(x - 1, y + 8, w + 2, 2);
      } else if (style === 'cottage') {
        // Homes get a compact, warm cottage roof with a centered ridge and
        // two brighter shingle rows; it is intentionally low enough not to
        // invade the fence or the east-bank road around the housing district.
        ctx.fillStyle = roof; ctx.fillRect(x, y + 4, w, 4);
        ctx.fillRect(x + 3, y + 2, w - 6, 3);
        ctx.fillRect(x + 7, y + 1, w - 14, 2);
        ctx.fillStyle = trim; ctx.fillRect(x + 3, y + 5, w - 6, 1);
        ctx.fillStyle = '#f7d995';
        for (let offset = 5; offset < w - 4; offset += 11) ctx.fillRect(x + offset, y + 3, 3, 1);
        ctx.fillStyle = dark; ctx.fillRect(x - 1, y + 8, w + 2, 2);
      } else {
        ctx.fillStyle = roof; ctx.fillRect(x, y + 4, w, 4);
        ctx.fillRect(x + 2, y + 2, Math.max(4, w - 4), 3);
        ctx.fillRect(x + 5, y + 1, Math.max(2, w - 10), 2);
        ctx.fillStyle = trim; ctx.fillRect(x + 3, y + 5, Math.max(2, w - 6), 1);
        ctx.fillStyle = '#ffffff22'; ctx.fillRect(x + 4, y + 2, Math.max(2, w - 8), 1);
        ctx.fillStyle = '#302f2b'; ctx.globalAlpha = .2;
        for (let offset = 4; offset < w - 3; offset += 10) ctx.fillRect(x + offset, y + 7, 5, 1);
        ctx.globalAlpha = 1;
        // Staggered shingle flecks break up broad gables without changing the
        // roof silhouette. Keep the marks to the roof body so they cannot
        // collide with the emblem, fascia, or neighboring road tiles.
        ctx.fillStyle = '#fff0c0'; ctx.globalAlpha = .2;
        for (let row = 0; row < 2; row++) {
          const roofY = y + 3 + row * 3;
          const start = x + 3 + row * 4;
          for (let markX = start; markX < x + w - 3; markX += 9) ctx.fillRect(markX, roofY, 3, 1);
        }
        ctx.globalAlpha = 1;
      }
      if (style === 'sawtooth') {
        ctx.fillStyle = trim;
        for (let offset = 4; offset < w - 5; offset += 10) {
          ctx.fillRect(x + offset, y - 1, 4, 2); ctx.fillRect(x + offset + 3, y, 2, 2);
        }
      } else if (style === 'civic') {
        ctx.fillStyle = dark; ctx.fillRect(x + w / 2 - 7, y - 4, 14, 7);
        ctx.fillStyle = trim; ctx.fillRect(x + w / 2 - 4, y - 6, 8, 2);
        ctx.fillStyle = '#d8c47d'; ctx.fillRect(x + w / 2 - 1, y - 3, 2, 3);
      } else if (style === 'tower') {
        ctx.fillStyle = '#6e5b46'; ctx.fillRect(x + w / 2 - 5, y - 6, 10, 9);
        ctx.fillStyle = '#d9bd68'; ctx.fillRect(x + w / 2 - 3, y - 4, 6, 4);
        ctx.fillStyle = '#b9574d'; ctx.fillRect(x + w / 2 + 5, y - 6, 5, 2);
      } else if (style === 'chimney') {
        ctx.fillStyle = '#6b4035'; ctx.fillRect(x + w - 13, y - 5, 6, 9);
        ctx.fillStyle = '#b67858'; ctx.fillRect(x + w - 14, y - 6, 8, 2);
      } else if (style === 'open') {
        ctx.fillStyle = '#88a966'; ctx.fillRect(x + 3, y + 6, w - 6, 2);
        ctx.fillStyle = '#527346'; ctx.fillRect(x + 5, y + 9, w - 10, 1);
      } else if (style === 'hut') {
        ctx.fillStyle = '#78aeb0'; ctx.fillRect(x + 3, y + 5, w - 6, 2);
        ctx.fillStyle = '#d6eee0'; ctx.fillRect(x + w / 2 - 7, y + 2, 4, 1); ctx.fillRect(x + w / 2 - 3, y + 3, 4, 1); ctx.fillRect(x + w / 2 + 1, y + 2, 4, 1);
      }
    }
    function drawBuildingEmblem(id, centerX, top) {
      const emblem = {
        cafe: ['#6b4939', 'cup'], library: ['#2e5969', 'book'], clinic: ['#c9575b', 'cross'],
        school: ['#a16f2b', 'bell'], workshop: ['#604331', 'saw'], bakery: ['#af5a2f', 'loaf'],
        market: ['#9e3635', 'basket'], townhall: ['#4b5772', 'clock'], homes: ['#804344', 'home'],
        river: ['#38626e', 'fish'], park: ['#4f6c43', 'leaf'], square: ['#8e4938', 'board'],
      }[id];
      if (!emblem) return;
      ctx.fillStyle = '#3d3930'; ctx.fillRect(centerX - 8, top, 16, 11);
      ctx.fillStyle = '#f0d99a'; ctx.fillRect(centerX - 7, top + 1, 14, 9);
      ctx.fillStyle = emblem[0];
      const x = centerX, y = top;
      if (emblem[1] === 'cup') { ctx.fillRect(x - 4, y + 3, 7, 4); ctx.fillRect(x + 3, y + 4, 2, 2); ctx.fillRect(x - 2, y + 2, 3, 1); }
      else if (emblem[1] === 'book') { ctx.fillRect(x - 5, y + 3, 4, 5); ctx.fillRect(x + 1, y + 3, 4, 5); ctx.fillRect(x - 1, y + 4, 2, 4); }
      else if (emblem[1] === 'cross') { ctx.fillRect(x - 1, y + 2, 2, 7); ctx.fillRect(x - 4, y + 4, 8, 2); }
      else if (emblem[1] === 'bell') { ctx.fillRect(x - 4, y + 3, 8, 5); ctx.fillRect(x - 2, y + 2, 4, 1); ctx.fillRect(x - 1, y + 8, 2, 1); }
      else if (emblem[1] === 'saw') { ctx.fillRect(x - 5, y + 6, 10, 2); ctx.fillRect(x - 1, y + 2, 2, 7); ctx.fillRect(x - 4, y + 3, 2, 2); ctx.fillRect(x + 2, y + 3, 2, 2); }
      else if (emblem[1] === 'loaf') { ctx.fillRect(x - 5, y + 4, 10, 4); ctx.fillRect(x - 3, y + 2, 6, 2); ctx.fillRect(x - 2, y + 3, 1, 2); ctx.fillRect(x + 2, y + 3, 1, 2); }
      else if (emblem[1] === 'basket') { ctx.fillRect(x - 5, y + 4, 10, 5); ctx.fillRect(x - 3, y + 2, 6, 2); ctx.fillStyle = '#d8824c'; ctx.fillRect(x - 3, y + 5, 2, 2); ctx.fillRect(x + 1, y + 5, 2, 2); }
      else if (emblem[1] === 'clock') { ctx.fillRect(x - 4, y + 2, 8, 7); ctx.fillStyle = '#f6e6a5'; ctx.fillRect(x - 2, y + 3, 4, 4); ctx.fillStyle = emblem[0]; ctx.fillRect(x - 1, y + 4, 1, 2); ctx.fillRect(x, y + 5, 2, 1); }
      else if (emblem[1] === 'home') { ctx.fillRect(x - 5, y + 5, 10, 4); ctx.fillRect(x - 3, y + 3, 6, 3); ctx.fillRect(x - 1, y + 6, 2, 3); }
      else if (emblem[1] === 'fish') { ctx.fillRect(x - 4, y + 4, 7, 3); ctx.fillRect(x + 3, y + 3, 2, 5); ctx.fillRect(x - 5, y + 3, 2, 2); }
      else if (emblem[1] === 'leaf') { ctx.fillRect(x - 2, y + 2, 4, 6); ctx.fillRect(x - 4, y + 4, 3, 2); ctx.fillRect(x + 1, y + 3, 3, 2); }
      else { ctx.fillRect(x - 4, y + 3, 8, 5); ctx.fillRect(x - 2, y + 1, 4, 2); }
    }
    function building(buildingData) {
      const x = buildingData.x * tile, y = buildingData.y * tile, w = buildingData.w * tile, h = buildingData.h * tile;
      const id = String(buildingData.id || '');
      const doorData = buildingData.door && typeof buildingData.door === 'object' ? buildingData.door : null;
      const facadeWindows = Array.isArray(buildingData.windows) && buildingData.windows.length
        ? buildingData.windows
        : [{ x: buildingData.x + 1, y: buildingData.y + 2 }, { x: buildingData.x + buildingData.w - 2, y: buildingData.y + 2 }];
      // Roof ridges, chimneys, and facade props are decorative only: constrain
      // them to the building footprint so none can overpaint a neighboring lane,
      // bridge approach, or plaza even if a style uses an overhanging pixel.
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.fillStyle = '#604a38'; ctx.fillRect(x + 2, y + 8, w, h);
      ctx.fillStyle = buildingData.wall || '#d4bd83'; ctx.fillRect(x, y + 5, w, h - 5);
      // A one-pixel base course and corner posts stop the facade reading as a
      // single beige slab at the default zoom. Keep these details inside the
      // footprint so they never spill onto the road or the doorstep tile.
      ctx.fillStyle = buildingData.trim || '#ead39a';
      ctx.fillRect(x + 1, y + h - 4, w - 2, 2);
      ctx.fillStyle = '#ffffff22'; ctx.fillRect(x + 2, y + 9, w - 4, 2);
      ctx.fillStyle = buildingData.trim || '#ead39a';
      ctx.fillRect(x + 2, y + 8, 2, h - 13); ctx.fillRect(x + w - 4, y + 8, 2, h - 13);
      drawBuildingRoof(buildingData, x, y, w);
      drawBuildingEmblem(id, Math.round(x + w / 2), y + 1);
      // Windows use the map contract's tile coordinates when supplied, making
      // the facade layout explicit and keeping each building's identity legible.
      // A dark outer frame gives the glass a clear silhouette at overview zoom.
      for (const windowData of facadeWindows) {
        const windowX = Number(windowData.x) * tile;
        const windowY = Number(windowData.y) * tile;
        if (!Number.isFinite(windowX) || !Number.isFinite(windowY)) continue;
        ctx.fillStyle = buildingData.trim || '#594838';
        ctx.fillRect(windowX, windowY, tile, tile);
        ctx.fillStyle = buildingData.windowColor || '#8fb9b7';
        ctx.fillRect(windowX + 2, windowY + 2, tile - 4, tile - 4);
        ctx.fillStyle = '#d9f0d1';
        ctx.fillRect(windowX + 3, windowY + 3, tile - 6, 2);
        ctx.fillRect(windowX + Math.floor(tile / 2) - 1, windowY + 3, 2, tile - 6);
      }
      ctx.fillStyle = doorData?.color || (typeof buildingData.door === 'string' ? buildingData.door : '#644b35');
      if (doorData) {
        ctx.fillRect(doorData.x * tile, doorData.y * tile, tile, tile);
      } else {
        ctx.fillRect(x + w / 2 - 4, y + h - 11, 8, 11);
      }
      // Keep functional facade details inside the footprint. Roof silhouettes and
      // emblems carry the identity; no chimney, sign, or prop may hang over a
      // street tile and read as an unexplained block in the road.
      if (id === 'cafe') {
        ctx.fillStyle = '#f0d17b'; ctx.fillRect(x + 2, y + 9, w - 4, 3);
        ctx.fillStyle = '#b55e50';
        for (let stripe = 4; stripe < w - 3; stripe += 8) ctx.fillRect(x + stripe, y + 9, 4, 3);
      } else if (id === 'library') {
        ctx.fillStyle = '#52704d'; ctx.fillRect(x + 5, y + 12, 7, 7); ctx.fillRect(x + w - 12, y + 12, 7, 7);
        ctx.fillStyle = '#d4a65b'; ctx.fillRect(x + 7, y + 13, 1, 5); ctx.fillRect(x + 10, y + 13, 1, 5);
        ctx.fillRect(x + w - 10, y + 13, 1, 5); ctx.fillRect(x + w - 7, y + 13, 1, 5);
      } else if (id === 'market') {
        ctx.fillStyle = '#9a6b43'; ctx.fillRect(x + 3, y + h - 8, 7, 5); ctx.fillRect(x + w - 10, y + h - 8, 7, 5);
        ctx.fillStyle = '#d8824c'; ctx.fillRect(x + 5, y + h - 7, 2, 2);
        ctx.fillStyle = '#8aae5c'; ctx.fillRect(x + w - 8, y + h - 7, 2, 2);
      } else if (id === 'clinic') {
        ctx.fillStyle = '#f3eee0'; ctx.fillRect(x + w / 2 - 5, y + 11, 10, 8);
        ctx.fillStyle = '#c45d5e'; ctx.fillRect(x + w / 2 - 2, y + 12, 4, 6); ctx.fillRect(x + w / 2 - 5, y + 14, 10, 2);
      } else if (id === 'townhall') {
        ctx.fillStyle = '#e8d6a2'; ctx.fillRect(x + 5, y + 10, 3, h - 13); ctx.fillRect(x + w - 8, y + 10, 3, h - 13);
        ctx.fillStyle = '#9b7650'; ctx.fillRect(x + w / 2 - 5, y + 11, 10, 6);
        ctx.fillStyle = '#f0d27b'; ctx.fillRect(x + w / 2 - 3, y + 12, 6, 3);
      } else if (id === 'homes') {
        ctx.fillStyle = '#d8be7a'; ctx.fillRect(x + 4, y + 21, w - 8, 2);
        ctx.fillStyle = '#55704d'; ctx.fillRect(x + 3, y + h - 4, 3, 3); ctx.fillRect(x + w - 6, y + h - 4, 3, 3);
      } else if (id === 'bakery') {
        // A warm lower display and two bread baskets make the bakery read as a
        // shop even when its roof silhouette is reduced by the overview zoom.
        ctx.fillStyle = '#b86d3e'; ctx.fillRect(x + 3, y + h - 13, w - 6, 4);
        ctx.fillStyle = '#f7d27e'; ctx.fillRect(x + 5, y + h - 12, w - 10, 2);
        ctx.fillStyle = '#d88948'; ctx.fillRect(x + 4, y + h - 7, 5, 3); ctx.fillRect(x + w - 9, y + h - 7, 5, 3);
        ctx.fillStyle = '#ffe2a1'; ctx.fillRect(x + 6, y + h - 7, 2, 2); ctx.fillRect(x + w - 8, y + h - 7, 2, 2);
      } else if (id === 'school') {
        // The school gets a dark chalkboard and a small gold bell below the
        // sign, while all marks stay inside the facade footprint.
        ctx.fillStyle = '#52704d'; ctx.fillRect(x + 3, y + h - 15, 10, 6);
        ctx.fillStyle = '#d9e4b4'; ctx.fillRect(x + 5, y + h - 13, 6, 1); ctx.fillRect(x + 5, y + h - 10, 4, 1);
        ctx.fillStyle = '#c89443'; ctx.fillRect(x + w - 12, y + h - 14, 5, 5); ctx.fillRect(x + w - 11, y + h - 9, 3, 1);
      } else if (id === 'workshop') {
        // Short timber stacks and a saw-tooth workbench give the workshop a
        // craft silhouette without placing props in the adjacent lane.
        ctx.fillStyle = '#765138'; ctx.fillRect(x + 3, y + h - 11, 10, 5); ctx.fillRect(x + w - 13, y + h - 9, 9, 3);
        ctx.fillStyle = '#c78b50'; ctx.fillRect(x + 4, y + h - 10, 8, 2); ctx.fillRect(x + w - 12, y + h - 8, 7, 1);
        ctx.fillStyle = '#e1b56a'; ctx.fillRect(x + 6, y + h - 7, 2, 2); ctx.fillRect(x + 10, y + h - 7, 2, 2);
      } else if (id === 'river') {
        // Fishing rods and a cool storage chest identify the riverside hut;
        // the details are deliberately low on the facade, away from the roof.
        ctx.fillStyle = '#426d73'; ctx.fillRect(x + 3, y + h - 14, 3, 9); ctx.fillRect(x + 7, y + h - 14, 2, 9);
        ctx.fillStyle = '#b8d5c3'; ctx.fillRect(x + 4, y + h - 15, 1, 8); ctx.fillRect(x + 8, y + h - 15, 1, 8);
        ctx.fillStyle = '#7eaa62'; ctx.fillRect(x + w - 13, y + h - 9, 8, 4); ctx.fillStyle = '#d8b36b'; ctx.fillRect(x + w - 11, y + h - 8, 4, 1);
      } else if (id === 'square') {
        // A civic notice board and a pair of posts make the plaza building
        // feel like a public place rather than another residential facade.
        ctx.fillStyle = '#76533b'; ctx.fillRect(x + 3, y + h - 12, w - 6, 6);
        ctx.fillStyle = '#f0d58d'; ctx.fillRect(x + 5, y + h - 10, w - 10, 2);
        ctx.fillStyle = '#8e4938'; ctx.fillRect(x + 4, y + h - 6, 2, 4); ctx.fillRect(x + w - 6, y + h - 6, 2, 4);
      }
      // Put the function-specific fascia on top of every facade accent. In
      // particular, the clinic's red cross and the town hall's columns occupy
      // the same vertical band as the plaque; drawing the sign first made those
      // details punch through the text and turned the sign into an unreadable
      // beige block at overview zoom.
      const signText = String(buildingData.sign || '').trim();
      if (signText) {
        ctx.save();
        ctx.font = '8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const signWidth = Math.max(24, Math.min(Math.max(24, w - 12), Math.ceil(ctx.measureText(signText).width) + 8));
        const signX = Math.round(x + (w - signWidth) / 2);
        const signY = y + 15;
        ctx.fillStyle = buildingData.trim || '#594838';
        ctx.fillRect(signX - 1, signY - 1, signWidth + 2, 11);
        ctx.fillStyle = buildingData.signColor || '#fff0b8';
        ctx.fillRect(signX, signY, signWidth, 9);
        ctx.fillStyle = buildingData.trim || '#594838';
        ctx.fillText(signText, x + w / 2, signY + 4.5, signWidth - 4);
        ctx.restore();
      }
      // Restore the building-footprint clip before drawing the name tag, which
      // intentionally sits just below the facade as a world-space label.
      ctx.restore();
      ctx.fillStyle = '#fff0bb'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(buildingData.name, x + w / 2, y + h + 11);
    }
    function drawPlaceFeatures() {
      const park = anchors.park;
      if (park) {
        const x = park.x * tile, y = park.y * tile;
        ctx.fillStyle = '#73533c'; ctx.fillRect(x - 13, y + 8, 26, 2); ctx.fillRect(x - 11, y + 10, 2, 5); ctx.fillRect(x + 9, y + 10, 2, 5);
        ctx.fillStyle = '#d98a76'; ctx.fillRect(x - 19, y - 5, 3, 3); ctx.fillStyle = '#e6c86e'; ctx.fillRect(x + 16, y - 2, 3, 3);
        ctx.fillStyle = '#78a85a'; ctx.fillRect(x - 17, y - 2, 2, 4); ctx.fillRect(x + 17, y + 1, 2, 4);
      }
      const river = anchors.river;
      if (river) {
        const x = river.x * tile, y = river.y * tile;
        ctx.fillStyle = '#5d412f'; ctx.fillRect(x - 22, y - 3, 24, 5);
        ctx.fillStyle = '#b77d4d'; ctx.fillRect(x - 21, y - 2, 22, 2);
        ctx.fillStyle = '#e0ae63'; for (let post = -18; post < 0; post += 8) ctx.fillRect(x + post, y - 5, 2, 9);
        ctx.fillStyle = '#7eaa62'; ctx.fillRect(x - 27, y - 8, 2, 7); ctx.fillRect(x - 25, y - 10, 2, 9);
      }
    }
    function drawSandboxProps() {
      // The map contract contains optional interaction points in addition to its
      // terrain. Give outdoor affordances a small, cell-contained pixel prop so
      // the sandbox rules are discoverable without turning every point into a
      // floating label or changing the server-owned state.
      const interactables = Array.isArray(map.interactables) ? map.interactables : [];
      const buildings = map.buildings || [];
      const insideBuilding = item => buildings.some(buildingData => item.x >= buildingData.x
        && item.x < buildingData.x + buildingData.w && item.y >= buildingData.y
        && item.y < buildingData.y + buildingData.h);
      const outdoorTypes = new Set(['tree', 'mine', 'fishing', 'gathering', 'crop-plot', 'farm', 'scenic', 'rest', 'storage']);
      for (const item of interactables) {
        if (!item || !outdoorTypes.has(item.type) || !Number.isFinite(item.x) || !Number.isFinite(item.y)) continue;
        if (insideBuilding(item) && !['tree', 'mine'].includes(item.type)) continue;
        const left = item.x * tile, top = item.y * tile;
        if (item.type === 'tree') {
          // Fruit dots make designated orchard trees distinct from scenery trees
          // while staying inside the existing canopy silhouette.
          ctx.fillStyle = '#e8b65f';
          ctx.fillRect(left + 4, top + 6, 2, 2); ctx.fillRect(left + 11, top + 8, 2, 2);
          ctx.fillStyle = '#f5d783'; ctx.fillRect(left + 5, top + 6, 1, 1);
        } else if (item.type === 'mine') {
          ctx.fillStyle = '#5f5b50'; ctx.fillRect(left + 2, top + 8, 12, 6);
          ctx.fillStyle = '#8a8872'; ctx.fillRect(left + 4, top + 5, 6, 4);
          ctx.fillStyle = '#b4c49e'; ctx.fillRect(left + 5, top + 6, 2, 2); ctx.fillRect(left + 10, top + 9, 2, 2);
        } else if (item.type === 'fishing') {
          ctx.fillStyle = '#765239'; ctx.fillRect(left + 3, top + 9, 2, 5);
          ctx.fillStyle = '#c8a76a'; ctx.fillRect(left + 5, top + 11, 5, 2);
          ctx.fillStyle = '#b9e3d0'; ctx.fillRect(left + 11, top + 4, 1, 5); ctx.fillRect(left + 10, top + 8, 3, 1);
        } else if (item.type === 'gathering') {
          ctx.fillStyle = '#4f8649'; ctx.fillRect(left + 7, top + 7, 2, 7);
          ctx.fillStyle = '#a8c86d'; ctx.fillRect(left + 4, top + 8, 4, 2); ctx.fillRect(left + 9, top + 6, 4, 2);
          ctx.fillStyle = '#f0cf73'; ctx.fillRect(left + 5, top + 7, 2, 2);
        } else if (item.type === 'crop-plot' || item.type === 'farm') {
          ctx.fillStyle = '#6d4c35'; ctx.fillRect(left + 2, top + 12, 12, 2);
          ctx.fillStyle = '#d8bc65'; ctx.fillRect(left + 5, top + 8, 2, 2); ctx.fillRect(left + 10, top + 7, 2, 2);
        } else if (item.type === 'scenic') {
          ctx.fillStyle = '#5e6257'; ctx.fillRect(left + 2, top + 9, 12, 5);
          ctx.fillStyle = '#9ca58c'; ctx.fillRect(left + 4, top + 6, 7, 4); ctx.fillRect(left + 6, top + 5, 4, 2);
          ctx.fillStyle = '#d2d8b0'; ctx.fillRect(left + 5, top + 6, 2, 1);
        } else if (item.type === 'rest') {
          ctx.fillStyle = '#64452f'; ctx.fillRect(left + 2, top + 8, 12, 2); ctx.fillRect(left + 3, top + 11, 2, 4); ctx.fillRect(left + 11, top + 11, 2, 4);
          ctx.fillStyle = '#b0784b'; ctx.fillRect(left + 3, top + 9, 10, 1);
        } else if (item.type === 'storage') {
          ctx.fillStyle = '#75482f'; ctx.fillRect(left + 3, top + 7, 10, 7);
          ctx.fillStyle = '#c1874d'; ctx.fillRect(left + 4, top + 8, 8, 2); ctx.fillRect(left + 7, top + 10, 2, 4);
        }
      }
    }
    function drawMarketNotice(now) {
      const inventory = state?.market?.inventory;
      if (!inventory || typeof inventory !== 'object' || !anchors.market) return;
      const available = Object.values(inventory).reduce((total, count) => {
        const amount = Number(count);
        return total + (Number.isFinite(amount) ? Math.max(0, amount) : 0);
      }, 0);
      const market = anchors.market;
      const centerX = market.x * tile;
      const centerY = market.y * tile + 24;
      const ratio = clamp(available / 80, 0, 1);
      const pulse = reduceMotion ? 0 : Math.sin(now / 1100 + 0.7) * 0.5 + 0.5;
      const width = 72, height = 15;
      ctx.save();
      ctx.globalAlpha = 0.78 + pulse * 0.18;
      ctx.fillStyle = '#3b382ee8';
      ctx.fillRect(centerX - width / 2, centerY, width, height);
      ctx.fillStyle = '#e8d6a0';
      ctx.fillRect(centerX - width / 2 + 3, centerY + 3, 7, 7);
      ctx.fillStyle = '#58764c';
      ctx.fillRect(centerX - width / 2 + 5, centerY + 4, 3, 4);
      ctx.fillStyle = '#f5edcf';
      ctx.font = '8px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`集市余货 ${available}`, centerX - width / 2 + 13, centerY + 7.5, width - 16);
      ctx.fillStyle = '#18261d';
      ctx.fillRect(centerX - width / 2 + 3, centerY + height - 2, width - 6, 1);
      ctx.fillStyle = ratio > 0.25 ? '#8ebc71' : '#e2a45f';
      ctx.fillRect(centerX - width / 2 + 3, centerY + height - 2, Math.round((width - 6) * ratio), 1);
      ctx.restore();
    }
    function drawResourceBadges() {
      const resources = state?.resources;
      if (!resources || typeof resources !== 'object') return;
      // Anchor each server-owned count to the matching physical affordance, not
      // the district's generic location marker. This keeps resource feedback
      // legible in the expanded map and lets depleted nodes remain discoverable.
      const interactables = Array.isArray(map.interactables) ? map.interactables : [];
      const targetTypes = {
        wood: ['tree'], fiber: ['gathering', 'tree'], berry: ['gathering', 'tree'],
        fish: ['fishing'], stone: ['mine', 'scenic'], ore: ['mine'],
      };
      const iconFor = id => id.includes('wood') ? '木' : id.includes('fiber') ? '纤'
        : id.includes('berry') ? '果' : id.includes('fish') ? '鱼'
          : id.includes('stone') ? '石' : id.includes('ore') ? '矿' : '物';
      const grouped = new Map(), assigned = new Map();
      for (const [id, resource] of Object.entries(resources)) {
        const [location, ...itemParts] = String(id).split('-');
        const item = itemParts.join('-');
        const remaining = Number(resource?.remaining);
        if (!Number.isFinite(remaining)) continue;
        const allowed = targetTypes[item] || [];
        const candidates = interactables
          .filter(point => point?.location === location && allowed.includes(point.type))
          .sort((a, b) => allowed.indexOf(a.type) - allowed.indexOf(b.type)
            || String(a.id).localeCompare(String(b.id)));
        // Spread multiple resources across matching physical props before
        // falling back to the district anchor; stone should never be shown at
        // a fishing rod when a mine or scenic rock is available.
        const used = assigned.get(`${location}:${item}`) || new Set();
        const target = candidates.find(point => !used.has(point.id)) || candidates[used.size % Math.max(1, candidates.length)] || anchors[location];
        if (target && candidates.includes(target)) used.add(target.id);
        assigned.set(`${location}:${item}`, used);
        if (!target) continue;
        const point = Number.isFinite(target.x) && Number.isFinite(target.y) ? target : anchors[location];
        if (!point) continue;
        const key = `${point.x},${point.y}`;
        if (!grouped.has(key)) grouped.set(key, { point, entries: [] });
        grouped.get(key).entries.push({ id, remaining: Math.max(0, remaining) });
      }
      ctx.save();
      ctx.font = '8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const { point, entries } of grouped.values()) {
        const centerX = point.x * tile + tile / 2;
        const centerY = point.y * tile - 4;
        const visible = entries;
        visible.forEach((entry, index) => {
          const text = `${iconFor(entry.id)}${entry.remaining}`;
          const badgeWidth = 21;
          const column = index % 2, row = Math.floor(index / 2);
          const x = centerX + (visible.length === 1 ? 0 : column ? badgeWidth / 2 + 1 : -badgeWidth / 2 - 1);
          const y = centerY - row * 13;
          ctx.globalAlpha = entry.remaining > 0 ? .9 : .62;
          ctx.fillStyle = entry.remaining > 0 ? '#304b37e8' : '#514b42e8';
          ctx.fillRect(x - badgeWidth / 2, y - 6, badgeWidth, 12);
          ctx.strokeStyle = entry.remaining > 0 ? '#b5d28a' : '#a49a83';
          ctx.lineWidth = 1; ctx.strokeRect(x - badgeWidth / 2 + .5, y - 5.5, badgeWidth - 1, 11);
          ctx.fillStyle = entry.remaining > 0 ? '#f3edc7' : '#d2cbb8';
          ctx.fillText(text, x, y, badgeWidth - 2);
        });
      }
      ctx.restore();
    }
    function drawDistrictPlaque(label, x, y, accent, occupied = []) {
      // Keep district text in screen space: the map can fit all 64×48 tiles at
      // a small scale, but labels should remain readable at the overview zoom.
      const mapScale = Math.min(width / (cols * tile), height / (rows * tile)) * zoom;
      const screenX = width / 2 + camX + (x * tile - cols * tile / 2) * mapScale;
      const screenY = height / 2 + camY + (y * tile - rows * tile / 2) * mapScale;
      ctx.save();
      ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const textWidth = Math.ceil(ctx.measureText(label).width);
      const plaqueWidth = textWidth + 18, plaqueHeight = 22;
      const clampLeft = left => clamp(left, 5, Math.max(5, width - plaqueWidth - 5));
      const clampTop = top => clamp(top, 5, Math.max(5, height - plaqueHeight - 5));
      const stepX = Math.max(24, plaqueWidth + 10), stepY = plaqueHeight + 8;
      const candidates = [];
      for (let top = 5; top <= height - plaqueHeight - 5; top += stepY) {
        for (let left = 5; left <= width - plaqueWidth - 5; left += stepX) {
          const dx = left + plaqueWidth / 2 - screenX;
          const dy = top + plaqueHeight / 2 - screenY;
          candidates.push({ left, top, distance: dx * dx + dy * dy });
        }
      }
      // Include the clamped anchor even when the viewport is too small for a
      // full grid cell; all candidates are still checked against reserved UI.
      candidates.push({
        left: clampLeft(screenX - plaqueWidth / 2),
        top: clampTop(screenY - plaqueHeight / 2),
        distance: 0,
      });
      candidates.sort((a, b) => a.distance - b.distance);
      let placement = null;
      for (const { left, top } of candidates) {
        const overlaps = occupied.some(rect => left < rect.right + 3 && left + plaqueWidth + 3 > rect.left
          && top < rect.bottom + 3 && top + plaqueHeight + 3 > rect.top);
        if (!overlaps) { placement = { left, top }; break; }
      }
      // On a narrow viewport there may be no legal screen-space slot. Omitting
      // one decorative plaque is preferable to covering an important control or
      // another district label; never fall back into an occupied rectangle.
      if (!placement) { ctx.restore(); return; }
      const { left, top } = placement;
      occupied.push({ left, top, right: left + plaqueWidth, bottom: top + plaqueHeight });
      // At overview zoom, collision-free screen-space placement can move a
      // district plaque several grid cells away from its map anchor. A quiet
      // leader keeps the association obvious without making the label itself
      // cover roads, roofs, or fixed controls.
      const edgeX = clamp(screenX, left + 4, left + plaqueWidth - 4);
      const edgeY = clamp(screenY, top + 4, top + plaqueHeight - 4);
      if (Math.abs(edgeX - screenX) + Math.abs(edgeY - screenY) > 12) {
        const leaderEnd = { x: edgeX, y: edgeY };
        const blocked = (a, b, rect) => {
          // A diagonal segment can have a bounding box that overlaps an
          // obstacle even when the actual leader stays clear. Clip the segment
          // against the rectangle instead of treating every such box overlap
          // as a collision; touching an overlay edge remains conservatively
          // blocked to keep the one-pixel stroke off controls and plaques.
          let enter = 0, leave = 1;
          const dx = b.x - a.x, dy = b.y - a.y;
          const clip = (p, q) => {
            if (p === 0) return q >= 0;
            const t = q / p;
            if (p < 0) enter = Math.max(enter, t);
            else leave = Math.min(leave, t);
            return enter <= leave;
          };
          return clip(-dx, a.x - rect.left) && clip(dx, rect.right - a.x)
            && clip(-dy, a.y - rect.top) && clip(dy, rect.bottom - a.y);
        };
        const obstacles = occupied.slice(0, -1);
        const routes = [
          [{ x: screenX, y: screenY }, leaderEnd],
          [{ x: screenX, y: screenY }, { x: screenX, y: edgeY }, leaderEnd],
          [{ x: screenX, y: screenY }, { x: edgeX, y: screenY }, leaderEnd],
        ].map(points => ({
          points,
          length: points.slice(1).reduce((sum, point, index) => sum + Math.hypot(point.x - points[index].x, point.y - points[index].y), 0),
        })).filter(route => route.points.slice(1).every((point, index) => !obstacles.some(rect => blocked(route.points[index], point, rect))))
          .sort((a, b) => a.length - b.length);
        const leader = routes[0];
        if (leader) {
          ctx.beginPath();
          ctx.moveTo(leader.points[0].x, leader.points[0].y);
          for (const point of leader.points.slice(1)) ctx.lineTo(point.x, point.y);
          ctx.strokeStyle = `${accent}b8`;
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = accent;
          ctx.fillRect(Math.round(screenX) - 1, Math.round(screenY) - 1, 3, 3);
        }
      }
      ctx.fillStyle = '#26392de8'; ctx.fillRect(left, top, plaqueWidth, plaqueHeight);
      ctx.fillStyle = accent; ctx.fillRect(left, top, 3, plaqueHeight);
      ctx.fillStyle = '#f8e8b2'; ctx.fillText(label, left + plaqueWidth / 2 + 1, top + plaqueHeight / 2);
      ctx.restore();
    }
    function drawDistrictPlaques() {
      if (!modernLegend) return;
      // Keep labels tied to the map's district contract, while using deliberate
      // clearings for placement so they do not cover roofs, crossings, or paths.
      const placements = {
        'north-meadow': { x: 6.4, y: 2.2, accent: '#83b85d' },
        'village-green': { x: 21.2, y: 24.1, accent: '#d6bd77' },
        'community-garden': { x: 3.6, y: 28.6, accent: '#d7b467' },
        'river-valley': { x: 37.3, y: 45.2, accent: '#78c7db' },
        'east-orchard': { x: 55.8, y: 44.2, accent: '#91b75d' },
      };
      // Reserve fixed screen-space controls/HUD before placing map plaques.
      // These overlays are drawn above the world and otherwise obscure labels
      // at overview zoom, even when the labels are clear of one another.
      const occupied = [
        { left: 0, top: 0, right: 148, bottom: 54, reserved: true }, // reset-camera control
        { left: Math.max(0, width - 310), top: 0, right: width, bottom: 52, reserved: true }, // live scene HUD
        { left: Math.max(0, width - 285), top: Math.max(0, height - 52), right: width, bottom: height, reserved: true }, // map hint
      ];
      for (const district of map.districts || []) {
        const placement = placements[district.id];
        if (placement && district.name) drawDistrictPlaque(district.name, placement.x, placement.y, placement.accent, occupied);
      }
    }
    function drawSceneHud() {
      const events = Array.isArray(state?.events) ? state.events : [];
      const event = events[0];
      const kind = event?.type === 'conversation' ? '相遇' : event?.type === 'speech' ? '居民说' : event?.type === 'move' ? '去往' : '小镇消息';
      const raw = event?.text || event?.name || '';
      const detail = String(raw).replace(/^.*?[：:「“]/, '').replace(/[」”]$/, '').trim();
      const message = detail ? `${kind} · ${detail}` : `天气 · ${state?.weather || '晴'}　自由探索中`;
      ctx.save();
      ctx.font = '11px sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      const maxWidth = Math.max(150, width - 32);
      const barWidth = Math.min(maxWidth, Math.max(174, Math.ceil(ctx.measureText(message).width) + 30));
      const left = width - barWidth - 12, top = 12;
      ctx.fillStyle = '#26392de8'; ctx.fillRect(left, top, barWidth, 24);
      ctx.fillStyle = '#eecb68'; ctx.fillRect(left, top, 4, 24);
      ctx.fillStyle = '#f8e8b2'; ctx.fillRect(left + 11, top + 9, 5, 5);
      ctx.fillStyle = '#fff7d8'; ctx.fillText(message, left + 23, top + 12, barWidth - 29);
      ctx.restore();
      drawOverviewMap();
    }
    function drawOverviewMap() {
      if (!modernLegend) return;
      const { left, top, mapWidth, mapHeight } = overviewBounds();
      const cellW = mapWidth / cols, cellH = mapHeight / rows;
      ctx.save();
      ctx.fillStyle = '#26392de8';
      ctx.fillRect(left - 5, top - 5, mapWidth + 10, mapHeight + 24);
      ctx.fillStyle = '#f8e8b2';
      ctx.font = '9px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('小镇全景 · 点击跳转', left, top + mapHeight + 5);
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const code = canonicalTile(map.tiles?.[y]?.[x]);
          const color = code === 'W' ? '#4f9297' : code === 'B' ? '#a8794c'
            : code === 'D' ? '#b58c5f' : code === 'H' ? '#b67856'
              : code === 'T' ? '#386d48' : code === 'Q' ? '#896744'
                : code === 'A' || code === 'C' ? '#80573c' : code === 'S' ? '#939582' : '#78a85e';
          ctx.fillStyle = color;
          ctx.fillRect(left + x * cellW, top + y * cellH, Math.ceil(cellW), Math.ceil(cellH));
        }
      }
      // Compact resource silhouettes make the overview communicate what each
      // outdoor district is for: woodland canopy, cultivated beds, and quarry
      // stones. Keep marks inside their source tile so roads and residents stay
      // legible at every responsive minimap size.
      const resourcePixel = Math.max(1, Math.min(3, Math.round(Math.min(cellW, cellH) * 0.72)));
      for (const tree of treeTiles) {
        const x = left + (tree.x + 0.5) * cellW, y = top + (tree.y + 0.5) * cellH;
        ctx.fillStyle = '#294d35';
        ctx.fillRect(Math.round(x - resourcePixel), Math.round(y - resourcePixel), resourcePixel * 2, resourcePixel * 2);
        ctx.fillStyle = '#76a85a';
        ctx.fillRect(Math.round(x - resourcePixel / 2), Math.round(y - resourcePixel / 2), resourcePixel, resourcePixel);
      }
      for (const bed of farmTiles) {
        const x = left + bed.x * cellW, y = top + bed.y * cellH;
        ctx.fillStyle = '#76523b';
        ctx.fillRect(Math.floor(x), Math.floor(y), Math.max(1, Math.ceil(cellW)), Math.max(1, Math.ceil(cellH)));
        ctx.fillStyle = '#c49a62';
        ctx.fillRect(Math.floor(x), Math.floor(y + cellH * 0.38), Math.max(1, Math.ceil(cellW)), 1);
      }
      for (const crop of cropTiles) {
        const x = left + (crop.x + 0.5) * cellW, y = top + (crop.y + 0.5) * cellH;
        ctx.fillStyle = '#9fc36d';
        ctx.fillRect(Math.round(x), Math.round(y - 1), Math.max(1, resourcePixel), Math.max(1, resourcePixel));
      }
      for (const mineral of mineralTiles) {
        const x = left + (mineral.x + 0.5) * cellW, y = top + (mineral.y + 0.5) * cellH;
        ctx.fillStyle = '#c5b5a0';
        ctx.fillRect(Math.round(x - 1), Math.round(y - 1), 3, 3);
        ctx.fillStyle = '#e8ddc8';
        ctx.fillRect(Math.round(x), Math.round(y - 1), 1, 1);
      }
      // Roads remain readable in the overview instead of disappearing beneath
      // the terrain colors; use the same route graph as resident navigation.
      ctx.strokeStyle = '#d7bd8b';
      ctx.lineWidth = Math.max(1, Math.min(cellW, cellH) * 0.8);
      ctx.lineCap = 'square';
      for (const segment of pathSegments) {
        ctx.beginPath();
        ctx.moveTo(left + segment.a.x * cellW, top + segment.a.y * cellH);
        ctx.lineTo(left + segment.b.x * cellW, top + segment.b.y * cellH);
        ctx.stroke();
      }
      for (const building of map.buildings || []) {
        const bx = left + building.x * cellW, by = top + building.y * cellH;
        const bw = Math.max(1, building.w * cellW), bh = Math.max(1, building.h * cellH);
        ctx.fillStyle = building.roof || '#d5b978';
        ctx.fillRect(bx, by, bw, bh);
        // A restrained outline and doorway make even tiny landmark footprints
        // distinct from fields and tree canopies at the default overview scale.
        if (bw >= 3 && bh >= 3) {
          ctx.strokeStyle = '#3c4937'; ctx.lineWidth = 1;
          ctx.strokeRect(bx + .5, by + .5, bw - 1, bh - 1);
          ctx.fillStyle = building.door || '#594431';
          ctx.fillRect(bx + bw / 2 - 1, by + bh - Math.max(2, Math.min(4, bh * .28)), 2, Math.max(2, Math.min(4, bh * .28)));
        }
      }
      // Give each destination a compact, distinct landmark silhouette. The
      // overview is too small for facade details, so these high-contrast
      // pixel glyphs preserve functional identity without obscuring resident dots.
      const iconSize = Math.max(3, Math.min(7, Math.floor(Math.min(cellW, cellH) * 4.2)));
      const iconHalf = Math.floor(iconSize / 2);
      for (const building of map.buildings || []) {
        const cx = left + (building.x + building.w / 2) * cellW;
        const cy = top + (building.y + building.h / 2) * cellH;
        const x = Math.round(cx) - iconHalf, y = Math.round(cy) - iconHalf;
        const p = iconSize >= 6 ? 2 : 1;
        const glyphs = {
          square: [[0, 0, 1, 1], [iconHalf, 0, 1, 1], [0, iconHalf, 1, 1], [iconHalf, iconHalf, 1, 1]],
          cafe: [[p, 0, p, p], [0, p, iconSize - p, p], [0, p * 2, iconSize - p, 1], [p, p * 2 + 1, 1, p]],
          library: [[0, 0, p, iconSize], [p, 0, p, iconSize], [p * 2, 0, p, iconSize], [p * 3, 0, p, iconSize]],
          park: [[iconHalf, 0, p, p], [p, p, iconSize - p * 2, p], [p * 2, p * 2, iconSize - p * 4, p], [iconHalf, p * 3, p, p]],
          market: [[0, 0, iconSize, p], [p, p, p, p], [iconSize - p * 2, p, p, p], [0, p * 2, iconSize, p]],
          bakery: [[p, 0, iconSize - p * 2, p], [0, p, iconSize, p], [p, p * 2, iconSize - p * 2, p]],
          clinic: [[iconHalf, 0, p, iconSize], [0, iconHalf, iconSize, p]],
          school: [[0, 0, iconSize, p], [p, p, p, iconSize - p], [iconSize - p * 2, p, p, iconSize - p]],
          workshop: [[0, 0, p, iconSize], [p, iconSize - p, iconSize - p, p], [iconSize - p, 0, p, iconSize]],
          river: [[0, p, p, p], [p * 2, 0, p, p], [p * 3, p, p, p], [p, p * 2, p, p]],
          homes: [[0, p, iconHalf, p], [iconHalf, 0, iconHalf, p], [iconSize - p, p, p, iconSize - p]],
          townhall: [[0, p, iconSize, p], [iconHalf, 0, p, iconSize], [p, iconSize - p, iconSize - p * 2, p]],
        }[building.id] || [[0, 0, iconSize, p], [0, iconSize - p, iconSize, p], [0, 0, p, iconSize], [iconSize - p, 0, p, iconSize]];
        ctx.fillStyle = '#26392de8';
        ctx.fillRect(x - 1, y - 1, iconSize + 2, iconSize + 2);
        ctx.fillStyle = building.signColor || '#fff1a8';
        for (const [dx, dy, w, h] of glyphs) ctx.fillRect(x + dx, y + dy, w, h);
      }
      // Landmark anchors are subtle warm pins, separate from the animated
      // resident dots rendered below, so destinations remain discoverable.
      for (const [id, point] of Object.entries(anchors)) {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
        const px = left + point.x / tile * cellW, py = top + point.y / tile * cellH;
        const hovered = overviewLocationHover === id;
        const selected = selectedLocation === id;
        const pinSize = hovered || selected ? 4 : 3;
        ctx.fillStyle = '#473b2c';
        ctx.fillRect(Math.round(px) - pinSize, Math.round(py) - pinSize, pinSize * 2, pinSize * 2);
        ctx.fillStyle = hovered ? '#fff8d5' : selected ? '#e8bd68' : '#fff1a8';
        ctx.fillRect(Math.round(px) - pinSize + 1, Math.round(py) - pinSize + 1, pinSize * 2 - 2, pinSize * 2 - 2);
        if (hovered || selected) {
          const placeName = String(map.buildingById?.[id]?.name || placeNames[id] || id).slice(0, 12);
          const visitors = (state?.residents || []).filter(resident => {
            if (resident.location !== id) return false;
            const walk = walks.get(resident.id);
            if (walk && elapsed - walk.start < walk.duration) return false;
            const position = walk ? pointAt(walk, 1) : pos(resident.location);
            return Math.hypot(position.x - point.x, position.y - point.y) <= tile * 1.25;
          });
          const visitorNames = visitors.slice(0, 2).map(resident => String(resident.name || resident.id || '居民').slice(0, 6));
          const moreVisitors = visitors.length - visitorNames.length;
          const visitorLabel = visitorNames.length ? ` · ${visitorNames.join('、')}${moreVisitors > 0 ? `等${visitors.length}位` : ''}` : '';
          const label = `${placeName} · ${visitors.length}位${visitorLabel}`;
          ctx.font = '9px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          const labelWidth = Math.ceil(ctx.measureText(label).width) + 8;
          const labelX = clamp(px + 5, left + 2, left + mapWidth - labelWidth - 2);
          const labelY = clamp(py - 7, top + 7, top + mapHeight - 7);
          ctx.fillStyle = '#26392df2'; ctx.fillRect(labelX, labelY - 7, labelWidth, 14);
          ctx.strokeStyle = '#f8e8b2'; ctx.lineWidth = 1; ctx.strokeRect(labelX + .5, labelY - 6.5, labelWidth - 1, 13);
          ctx.fillStyle = '#fff7d8'; ctx.fillText(label, labelX + 4, labelY, labelWidth - 8);
        }
      }
      // Keep the overview useful as a live navigation aid: show each resident's",
      // interpolated world position above the terrain/buildings, not only the
      // destination from the most recent state poll.
      for (const resident of state?.residents || []) {
        const walk = walks.get(resident.id);
        const point = walk
          ? pointAt(walk, clamp((elapsed - walk.start) / walk.duration, 0, 1))
          : pos(resident.location);
        const px = left + point.x / tile * cellW;
        const py = top + point.y / tile * cellH;
        const color = palette[resident.id] || '#f4e8bb';
        const hovered = overviewHover === resident.id;
        const selected = selectedResident === resident.id;
        const markerSize = hovered || selected ? 7 : 5;
        const direction = walk && elapsed - walk.start < walk.duration
          ? pointAt(walk, clamp((elapsed - walk.start) / walk.duration, 0, 1)).dir
          : facing.get(resident.id) || 'down';
        const moving = !!walk && elapsed - walk.start < walk.duration;
        const progress = moving ? clamp((elapsed - walk.start) / walk.duration, 0, 1) : 1;
        const walkPoint = moving ? pointAt(walk, progress) : null;
        const gaitFrame = moving && walkPoint
          ? Math.floor(((walk.distanceOffset || 0) + walkPoint.distance) / gaitFrameDistance) % walkFrames
          : 0;
        const markerX = Math.round(px - markerSize / 2), markerY = Math.round(py - markerSize / 2);
        // Compact directional sprite: head placement follows the actual route
        // heading, while alternating feet are driven by travelled distance.
        ctx.fillStyle = '#26392d';
        ctx.fillRect(markerX - 1, markerY - 1, markerSize + 2, markerSize + 2);
        ctx.fillStyle = color;
        const bodyX = markerX + 1, bodyY = markerY + 2;
        ctx.fillRect(bodyX, bodyY, markerSize - 2, markerSize - 2);
        const head = {
          down: [markerX + Math.floor(markerSize / 3), markerY],
          up: [markerX + Math.floor(markerSize / 3), markerY + markerSize - 2],
          left: [markerX, markerY + Math.floor(markerSize / 3)],
          right: [markerX + markerSize - 2, markerY + Math.floor(markerSize / 3)],
        }[direction] || [markerX + Math.floor(markerSize / 3), markerY];
        ctx.fillStyle = '#e7bd91';
        ctx.fillRect(head[0], head[1], Math.max(2, Math.floor(markerSize / 3)), 2);
        ctx.fillStyle = '#4a392e';
        const legY = markerY + markerSize - 1;
        const legShift = moving && gaitFrame % 2 ? 1 : 0;
        ctx.fillRect(markerX + 1 + legShift, legY, 1, 1);
        ctx.fillRect(markerX + markerSize - 2 - legShift, legY, 1, 1);
        const activeEvent = resident.activeEvent && Number(resident.activeEvent.day) === Number(state?.day);
        if (activeEvent) {
          // The overview compresses each resident to a tiny directional marker;
          // retain active-event visibility there without reusing the larger
          // world-space callout, which would obscure nearby overview labels.
          const pulse = reduceMotion ? 0 : (Math.sin(elapsed / 520 + residentPhase(resident.id) * Math.PI * 2) + 1) * .5;
          const eventX = Math.round(px + markerSize / 2 + 1), eventY = Math.round(py - markerSize / 2 - 2);
          ctx.globalAlpha = .72 + pulse * .28;
          ctx.fillStyle = '#26392d';
          ctx.fillRect(eventX - 2, eventY - 2, 5, 5);
          ctx.fillStyle = '#f3c95e';
          ctx.fillRect(eventX - 1, eventY - 1, 3, 3);
          ctx.fillStyle = '#fff4bd';
          ctx.fillRect(eventX, eventY - 1, 1, 1);
          ctx.globalAlpha = 1;
        }
        if (followedResident === resident.id || hovered || selected) {
          ctx.strokeStyle = hovered ? '#ffffff' : '#fff1a8'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(px, py, hovered ? 6 : 5, 0, Math.PI * 2); ctx.stroke();
        }
        // Give stationary residents a tiny, glanceable activity badge in the
        // overview too; the full label remains available on hover. Moving
        // residents keep their directional gait unobstructed.
        if (!moving) {
          const activity = activityKey(resident.activity || resident.action || '');
          const badge = activity.includes('talk') || activity.includes('chat') ? { color: '#78b8c8', mark: 'talk' }
            : /work|fish|plant|water|harvest|gather|chop|mine|craft|build|repair/.test(activity) ? { color: '#e3a95f', mark: 'work' }
              : /sleep|rest|relax/.test(activity) ? { color: '#9b91c5', mark: 'rest' }
                : /eat|drink|meal/.test(activity) ? { color: '#d78469', mark: 'eat' }
                  : /explor|observe|read|learn/.test(activity) ? { color: '#83b985', mark: 'explore' } : null;
          if (badge) {
            const bx = Math.round(px + 4), by = Math.round(py - 7);
            ctx.fillStyle = '#26392d'; ctx.fillRect(bx - 1, by - 1, 7, 7);
            ctx.fillStyle = badge.color; ctx.fillRect(bx, by, 5, 5);
            ctx.fillStyle = '#26392d';
            if (badge.mark === 'talk') {
              ctx.fillRect(bx + 1, by + 1, 1, 1); ctx.fillRect(bx + 3, by + 1, 1, 1);
              ctx.fillRect(bx + 2, by + 3, 2, 1);
            } else if (badge.mark === 'work') {
              ctx.fillRect(bx + 2, by + 1, 1, 3); ctx.fillRect(bx + 1, by + 2, 3, 1);
            } else if (badge.mark === 'rest') {
              ctx.fillRect(bx + 1, by + 1, 3, 1); ctx.fillRect(bx + 3, by + 2, 1, 1); ctx.fillRect(bx + 1, by + 3, 3, 1);
            } else if (badge.mark === 'eat') {
              ctx.fillRect(bx + 1, by + 1, 3, 1); ctx.fillRect(bx + 2, by + 2, 1, 2);
            } else {
              ctx.fillRect(bx + 1, by + 1, 3, 1); ctx.fillRect(bx + 2, by + 2, 1, 2);
            }
          }
        }
        if (hovered) {
          const name = String(resident.name || resident.id || '居民').slice(0, 10);
          const moving = !!walk && elapsed - walk.start < walk.duration;
          const action = activityText(resident.activity || resident.action || '') || (moving ? '正在路上' : '观察小镇');
          const actionKey = String(action).toLowerCase();
          const destination = walk?.destination;
          const destinationName = map.buildingById?.[destination]?.name || placeNames[destination] || resident.currentLocation || destination || '';
          const actionLabel = moving || actionKey === 'move' ? `前往${destinationName}`
            : ({ talk: '正在聊天', work: '正在工作', rest: '正在休息', sleep: '正在睡觉', wake: '刚刚醒来' }[actionKey] || String(action)).slice(0, 14);
          const label = `${name} · ${actionLabel}`;
          ctx.font = '9px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          const labelWidth = Math.ceil(ctx.measureText(label).width) + 10;
          const labelX = clamp(px + 6, left + 2, left + mapWidth - labelWidth - 2);
          const labelY = clamp(py - 11, top + 12, top + mapHeight - 2);
          ctx.fillStyle = '#26392df2'; ctx.fillRect(labelX, labelY - 8, labelWidth, 16);
          ctx.strokeStyle = '#f8e8b2'; ctx.lineWidth = 1; ctx.strokeRect(labelX + .5, labelY - 7.5, labelWidth - 1, 15);
          ctx.fillStyle = '#fff7d8'; ctx.fillText(label, labelX + 5, labelY, labelWidth - 10);
        }
      }
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * zoom;
      const viewWidth = width / scale, viewHeight = height / scale;
      // A zoomed-out camera can see beyond the world bounds. Keep the viewport
      // indicator inside the overview and show the full map when the viewport
      // covers it, rather than drawing a frame outside the minimap panel.
      const viewLeft = clamp(cols * tile / 2 - camX / scale - viewWidth / 2, 0, cols * tile);
      const viewTop = clamp(rows * tile / 2 - camY / scale - viewHeight / 2, 0, rows * tile);
      const visibleRight = clamp(viewLeft + viewWidth, 0, cols * tile);
      const visibleBottom = clamp(viewTop + viewHeight, 0, rows * tile);
      ctx.strokeStyle = '#fff1a8'; ctx.lineWidth = 1.5;
      ctx.strokeRect(left + viewLeft / tile * cellW, top + viewTop / tile * cellH,
        Math.max(2, (visibleRight - viewLeft) / tile * cellW), Math.max(2, (visibleBottom - viewTop) / tile * cellH));
      ctx.restore();
    }
    const overviewBounds = () => {
      const availableWidth = Math.max(1, width - 24);
      const availableHeight = Math.max(1, height - 42);
      const maxMapWidth = Math.min(availableWidth, availableHeight * cols / rows);
      const mapWidth = Math.min(maxMapWidth, Math.max(Math.min(76, maxMapWidth), width * 0.28));
      const mapHeight = mapWidth * rows / cols;
      // Keep the minimap and its label inside short or narrow canvases.
      const top = Math.max(4, height - mapHeight - 34);
      return { left: Math.min(12, Math.max(0, width - mapWidth)), top, mapWidth, mapHeight };
    };
    const overviewMarkerRadius = (mapWidth, mapHeight, padding = 1) => Math.max(4, Math.min(7, Math.min(mapWidth / cols, mapHeight / rows) * 1.65 + padding));
    const overviewResidentAt = (clientX, clientY) => {
      if (!modernLegend) return null;
      const { left, top, mapWidth, mapHeight } = overviewBounds();
      const hitRadius = overviewMarkerRadius(mapWidth, mapHeight, 2);
      if (clientX < left - hitRadius || clientX > left + mapWidth + hitRadius || clientY < top - hitRadius || clientY > top + mapHeight + 19) return null;
      let nearest = null, nearestDistance = hitRadius * hitRadius;
      for (const resident of state?.residents || []) {
        const walk = walks.get(resident.id);
        const point = walk ? pointAt(walk, clamp((elapsed - walk.start) / walk.duration, 0, 1)) : pos(resident.location);
        const dx = clientX - (left + point.x / tile * mapWidth / cols);
        const dy = clientY - (top + point.y / tile * mapHeight / rows);
        const distance = dx * dx + dy * dy;
        if (distance <= nearestDistance) { nearest = resident; nearestDistance = distance; }
      }
      return nearest;
    };
    const overviewLocationAt = (clientX, clientY) => {
      if (!modernLegend) return null;
      const { left, top, mapWidth, mapHeight } = overviewBounds();
      const hitRadius = overviewMarkerRadius(mapWidth, mapHeight, 2);
      if (clientX < left - hitRadius || clientX > left + mapWidth + hitRadius || clientY < top - hitRadius || clientY > top + mapHeight + hitRadius) return null;
      let nearest = null, nearestDistance = hitRadius * hitRadius;
      for (const [id, point] of Object.entries(anchors)) {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) continue;
        const dx = clientX - (left + point.x / tile * mapWidth / cols);
        const dy = clientY - (top + point.y / tile * mapHeight / rows);
        const distance = dx * dx + dy * dy;
        if (distance <= nearestDistance) { nearest = id; nearestDistance = distance; }
      }
      return nearest;
    };
    const moveOverviewCamera = (clientX, clientY) => {
      const { left, top, mapWidth, mapHeight } = overviewBounds();
      const worldX = clamp((clientX - left) / mapWidth, 0, 1) * cols * tile;
      const worldY = clamp((clientY - top) / mapHeight, 0, 1) * rows * tile;
      autoFollow = false; followedResident = null; panInertia = null;
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * aimZoom;
      aimCamX = (cols * tile / 2 - worldX) * scale;
      aimCamY = (rows * tile / 2 - worldY) * scale;
      if (reduceMotion) { camX = aimCamX; camY = aimCamY; }
      clampCamera();
      draw();
      scheduleFrame();
    };
    function overviewTarget(clientX, clientY) {
      const { left, top, mapWidth, mapHeight } = overviewBounds();
      if (clientX < left - 7 || clientX > left + mapWidth + 7 || clientY < top - 7 || clientY > top + mapHeight + 19) return false;
      const resident = overviewResidentAt(clientX, clientY);
      if (resident) {
        followedResident = resident.id; selectedResident = resident.id; selectedLocation = null; overviewLocationHover = null; autoFollow = true; panInertia = null;
        if (aimZoom < 1.35) aimZoom = 1.35;
        const walk = walks.get(resident.id);
        const point = walk ? pointAt(walk, clamp((elapsed - walk.start) / walk.duration, 0, 1)) : pos(resident.location);
        const scale = Math.min(width / (cols * tile), height / (rows * tile)) * aimZoom;
        aimCamX = (cols * tile / 2 - point.x) * scale;
        aimCamY = (rows * tile / 2 - point.y) * scale;
        clampCamera();
        canvas.dispatchEvent(new CustomEvent('pixel-resident', { detail: resident.id, bubbles: true }));
        scheduleFrame();
        return true;
      }
      const location = overviewLocationAt(clientX, clientY);
      if (location) {
        const point = anchors[location];
        selectedLocation = location; selectedResident = null;
        autoFollow = false; followedResident = null; panInertia = null;
        const scale = Math.min(width / (cols * tile), height / (rows * tile)) * aimZoom;
        aimCamX = (cols * tile / 2 - point.x * tile) * scale;
        aimCamY = (rows * tile / 2 - point.y * tile) * scale;
        clampCamera();
        draw();
        canvas.dispatchEvent(new CustomEvent('pixel-location', { detail: location, bubbles: true }));
        scheduleFrame();
        return true;
      }
      selectedLocation = null; selectedResident = null;
      const worldX = clamp((clientX - left) / mapWidth, 0, 1) * cols * tile;
      const worldY = clamp((clientY - top) / mapHeight, 0, 1) * rows * tile;
      autoFollow = false; followedResident = null; panInertia = null;
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * aimZoom;
      aimCamX = (cols * tile / 2 - worldX) * scale;
      aimCamY = (rows * tile / 2 - worldY) * scale;
      clampCamera(); draw(); scheduleFrame();
      return true;
    }
    function drawClotheslines(now) {
      if (!clotheslines.length) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      const weather = String(state?.weather || '晴');
      const gustScale = weather === '风' ? 1.6 : weather === '雨' || weather === '雪' ? 0.45 : 1;
      const night = tone(state?.gameTime, now).starAlpha;
      ctx.save();
      for (const line of clotheslines) {
        const left = line.x * tile + 2, top = line.y * tile + 7;
        const sway = reduceMotion ? 0 : Math.sin(seconds * 1.25 + line.phase) * gustScale;
        // The small backyard line occupies only its three verified grass tiles;
        // posts and fabric never cross a road, building, or neighboring yard.
        ctx.fillStyle = '#76583b';
        ctx.fillRect(left, top - 3, 1, 9);
        ctx.fillRect(left + tile * 2 - 5, top - 3, 1, 9);
        ctx.fillStyle = '#9b7951';
        ctx.fillRect(left + 1, top - 2, tile * 2 - 6, 1);
        const cloths = [
          { x: left + 4, color: '#e7d9ad', width: 7, height: 5 },
          { x: left + 13, color: '#bdcdd0', width: 6, height: 4 },
          { x: left + 21, color: '#d9a89a', width: 5, height: 5 },
        ];
        for (let index = 0; index < cloths.length; index += 1) {
          const cloth = cloths[index];
          const wave = Math.round(sway * (index % 2 ? -1 : 1));
          ctx.globalAlpha = 0.9 - night * 0.32;
          ctx.fillStyle = '#594a3b';
          ctx.fillRect(cloth.x, top - 1, cloth.width, 1);
          ctx.fillStyle = cloth.color;
          ctx.fillRect(cloth.x + wave, top, cloth.width - 1, cloth.height - 1);
          ctx.fillStyle = '#fff2d1';
          ctx.fillRect(cloth.x + 1 + wave, top + 1, Math.max(1, cloth.width - 3), 1);
          ctx.fillStyle = '#8b7155';
          ctx.fillRect(cloth.x + wave, top + cloth.height - 1, cloth.width - 1, 1);
        }
      }
      ctx.restore();
    }

    function drawHomeWindChimes(now) {
      const homes = (map.buildings || []).filter(item => String(item.id) === 'homes');
      if (!homes.length) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      const windy = String(state?.weather || '') === '风';
      const gust = windy ? 1.65 : 0.72;
      const night = tone(state?.gameTime, now).starAlpha;
      ctx.save();
      for (const home of homes) {
        // Hang a small chime just outside the upper-right eave, clear of the
        // doorway and yard props. Its silhouette is tied to the real footprint.
        const x = (home.x + home.w - 1.15) * tile;
        const y = (home.y + 0.35) * tile;
        const sway = reduceMotion ? 0 : Math.sin(seconds * (windy ? 2.7 : 1.15) + home.x * .31) * gust;
        const tipX = Math.round(x + sway);
        ctx.globalAlpha = .78 - night * .22;
        ctx.fillStyle = '#594a3b';
        ctx.fillRect(Math.round(x), y, 1, 4);
        ctx.fillStyle = '#bd9b61';
        ctx.fillRect(tipX - 2, y + 4, 5, 1);
        ctx.fillRect(tipX - 1, y + 5, 1, 3);
        ctx.fillRect(tipX + 1, y + 5, 1, 2);
        ctx.fillStyle = '#e7d29a';
        ctx.fillRect(tipX - 1, y + 7, 2, 1);
      }
      ctx.restore();
    }

    function drawHomeRainBarrels(now) {
      if (!gardenBeds.length) return;
      const season = String(state?.season || 'spring').toLowerCase();
      const seconds = reduceMotion ? 0 : now / 1000;
      const night = tone(state?.gameTime, now).starAlpha;
      const damp = state?.weather === '雨' || state?.weather === 'rain';
      ctx.save();
      for (const spot of gardenBeds) {
        const left = spot.x * tile, top = spot.y * tile;
        // Small household barrels and herb pots give the residential edge a
        // lived-in scale without turning yards into a second farm zone.
        ctx.fillStyle = '#493b31'; ctx.fillRect(left + 2, top + 8, 12, 6);
        ctx.fillStyle = '#77543b'; ctx.fillRect(left + 3, top + 6, 10, 7);
        ctx.fillStyle = '#b17a4e'; ctx.fillRect(left + 4, top + 7, 8, 1);
        ctx.fillStyle = '#4a3b30'; ctx.fillRect(left + 3, top + 9, 10, 1);
        ctx.fillStyle = damp ? '#86b8bd' : '#ad875a';
        ctx.fillRect(left + 5, top + 6, 6, 1);
        if (damp) {
          // Show a restrained catch-and-overflow cycle only in rain; keep the
          // drops inside this yard cell so they never read as road puddles.
          const dripPhase = (seconds * .8 + spot.phase) % 1;
          ctx.fillStyle = '#a4d3d5';
          ctx.globalAlpha = .35 + .5 * Math.sin(dripPhase * Math.PI);
          ctx.fillRect(left + 11, top + 7 + Math.floor(dripPhase * 4), 1, 2);
          ctx.globalAlpha = 1;
          if (dripPhase > .72) {
            ctx.fillStyle = '#7baeb3';
            ctx.fillRect(left + 10, top + 12, 2, 1);
          }
        }
        const leaf = season === 'winter' ? '#708779' : season === 'autumn' ? '#a66c43' : '#5c8b4b';
        const lift = reduceMotion ? 0 : Math.round(Math.sin(seconds * .75 + spot.phase) * .5);
        ctx.fillStyle = leaf;
        ctx.fillRect(left + 1, top + 5 + lift, 3, 2);
        ctx.fillRect(left + 2, top + 3 + lift, 2, 3);
        ctx.fillRect(left + 12, top + 4 - lift, 3, 2);
        ctx.fillStyle = '#a6bf67';
        ctx.fillRect(left + 2, top + 4 + lift, 2, 1);
        ctx.globalAlpha = 0.68 - night * .28;
        ctx.fillStyle = '#d8d09d'; ctx.fillRect(left + 5, top + 8, 1, 1);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    function drawHomeBirdFeeders(now) {
      if (!gardenBeds.length) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      const hour = Number(String(state?.gameTime || '12:00').split(':')[0]) || 0;
      const daylight = hour >= 6 && hour < 19;
      const night = tone(state?.gameTime, now).starAlpha;
      ctx.save();
      for (const spot of gardenBeds) {
        const left = spot.x * tile, top = spot.y * tile;
        const phase = (seconds * .18 + spot.phase / (Math.PI * 2)) % 1;
        // A compact pole feeder sits at the far corner of the same yard cell as
        // the rain barrel, keeping the little visitor away from the road edge.
        ctx.fillStyle = '#624a36';
        ctx.fillRect(left + 1, top + 3, 1, 4);
        ctx.fillStyle = '#92724b';
        ctx.fillRect(left, top + 2, 6, 3);
        ctx.fillStyle = '#c5a36a';
        ctx.fillRect(left + 1, top + 2, 4, 1);
        ctx.fillStyle = '#594331';
        ctx.fillRect(left + 1, top + 5, 4, 1);
        if (daylight && phase > .52 && phase < .82) {
          const arrive = Math.min(1, (phase - .52) / .08, (.82 - phase) / .08);
          const bob = reduceMotion ? 0 : Math.round(Math.sin(seconds * 7 + spot.phase) * arrive);
          const birdX = left + 1;
          const birdY = top + 1 + bob;
          ctx.globalAlpha = Math.max(.4, 1 - night * .5);
          ctx.fillStyle = '#3d493e';
          ctx.fillRect(birdX, birdY + 1, 4, 3);
          ctx.fillStyle = '#b87548';
          ctx.fillRect(birdX + 1, birdY, 2, 2);
          ctx.fillStyle = '#e3c783';
          ctx.fillRect(birdX + 3, birdY + 1, 2, 1);
          ctx.fillStyle = '#f0dba6';
          ctx.fillRect(birdX + 1, birdY + 1, 1, 1);
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
    }

    function drawHomeYardPinwheels(now) {
      if (!yardSpinners.length) return;
      const motion = reduceMotion ? 0 : now / 1000;
      const night = tone(state?.gameTime, now).starAlpha;
      ctx.save();
      for (const spinner of yardSpinners) {
        const x = spinner.x * tile + 8;
        const y = spinner.y * tile + 8;
        const angle = motion * 2.2 + spinner.phase;
        const breeze = Math.sin(motion * .7 + spinner.phase) * 1.5;
        ctx.globalAlpha = .9 - night * .28;
        ctx.fillStyle = '#684b36';
        ctx.fillRect(x, y + 2, 1, 7);
        ctx.fillStyle = '#9c7448';
        ctx.fillRect(x - 2, y + 8, 5, 1);
        for (let blade = 0; blade < 4; blade += 1) {
          const a = angle + blade * Math.PI / 2;
          const bx = Math.round(x + Math.cos(a) * 3 + breeze * .25);
          const by = Math.round(y + Math.sin(a) * 3);
          ctx.fillStyle = ['#e6a75f', '#87b9a0', '#d98a79', '#a79bd0'][blade];
          ctx.fillRect(bx, by, 2, 2);
        }
        ctx.fillStyle = '#f2df9b';
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.restore();
    }

    function drawBuildingMotion(now) {
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      const raining = String(state?.weather || '') === '雨';
      for (const item of map.buildings || []) {
        const id = String(item.id || '');
        if (['bakery', 'homes'].includes(id)) {
          const x = item.x * tile + item.w * tile - 7, y = item.y * tile - 8;
          for (let puff = 0; puff < 3; puff += 1) {
            const cycle = (seconds * .22 + puff * .31 + item.x * .07) % 1;
            const drift = Math.sin(seconds * .45 + puff) * 2;
            ctx.globalAlpha = (1 - cycle) * .28;
            ctx.fillStyle = '#f0e4c5';
            ctx.fillRect(Math.round(x + drift + cycle * 4), Math.round(y - cycle * 12 - puff * 2), 2 + (puff % 2), 2);
          }
        }
        if (id === 'market') {
          // A few canopy hems lift and settle in a staggered breeze. Keep this
          // motion inside the roof silhouette so it reads as fabric, not debris
          // crossing the neighboring street or hiding the market sign.
          const windy = String(state?.weather || '') === '风';
          const flutter = reduceMotion ? 0 : Math.sin(seconds * (windy ? 3.4 : 1.55) + item.x * .23) * (windy ? 1.5 : .65);
          const canopyX = item.x * tile, canopyY = item.y * tile;
          ctx.globalAlpha = .75;
          ctx.fillStyle = windy ? '#f1bd78' : '#e9a665';
          for (let panel = 0; panel < 3; panel += 1) {
            const px = canopyX + 18 + panel * Math.max(10, (item.w * tile - 36) / 3);
            const lift = Math.round(flutter * (panel % 2 ? -.65 : 1));
            ctx.fillRect(Math.round(px), canopyY + 7 + lift, 5, 1);
            ctx.fillRect(Math.round(px + 1), canopyY + 8 + lift, 3, 1);
          }
          ctx.globalAlpha = 1;
        }
        if (!raining || !['cafe', 'library', 'market', 'bakery', 'clinic', 'school', 'workshop', 'townhall', 'homes'].includes(id)) continue;
        // Rain gathers at two stable eave points and falls in short, staggered
        // cycles. Keep the drops on the building's front edge so this weather
        // response never becomes stray road clutter or covers a resident.
        const edgeY = (item.y + item.h) * tile - 2;
        const dripPoints = [item.x * tile + Math.max(4, item.w * tile * .28), item.x * tile + item.w * tile - Math.max(4, item.w * tile * .28)];
        dripPoints.forEach((dripX, index) => {
          const cycle = (seconds * 1.35 + index * .47 + item.x * .13 + item.y * .07) % 1;
          const fall = cycle * 5;
          ctx.globalAlpha = Math.sin(cycle * Math.PI) * .72;
          ctx.fillStyle = '#b8d9d3';
          ctx.fillRect(Math.round(dripX), Math.round(edgeY + fall), 1, 2);
          if (cycle > .82) {
            ctx.globalAlpha = (cycle - .82) * 1.5;
            ctx.fillRect(Math.round(dripX - 1), edgeY + 4, 3, 1);
          }
        });
      }
      ctx.restore();
    }
    function drawTownClock(now) {
      const buildingData = (map.buildings || []).find(item => item.id === 'townhall');
      if (!buildingData) return;
      const match = String(state?.gameTime || '').match(/(\d{1,2}):(\d{2})/);
      if (!match) return;
      const hour = Number(match[1]) % 12, minute = Number(match[2]);
      if (!Number.isFinite(hour) || !Number.isFinite(minute)) return;
      const x = Math.round((buildingData.x + buildingData.w - .72) * tile);
      const y = Math.round((buildingData.y + .72) * tile);
      const minuteAngle = (minute / 60) * Math.PI * 2 - Math.PI / 2;
      const hourAngle = ((hour + minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;
      const pulse = reduceMotion ? 0 : Math.sin(now / 900) * .12;
      ctx.save();
      ctx.fillStyle = '#3c4b58'; ctx.fillRect(x - 7, y - 7, 14, 14);
      ctx.fillStyle = '#f2dfaa'; ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.fillStyle = '#856b43';
      for (let mark = 0; mark < 4; mark += 1) {
        const angle = mark * Math.PI / 2;
        ctx.fillRect(Math.round(x + Math.cos(angle) * 3), Math.round(y + Math.sin(angle) * 3), 1, 1);
      }
      ctx.strokeStyle = '#526454'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(Math.round(x + Math.cos(hourAngle) * 2.5), Math.round(y + Math.sin(hourAngle) * 2.5)); ctx.stroke();
      ctx.strokeStyle = '#a45243'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(Math.round(x + Math.cos(minuteAngle + pulse) * 4), Math.round(y + Math.sin(minuteAngle + pulse) * 4)); ctx.stroke();
      ctx.fillStyle = '#8c603e'; ctx.fillRect(x, y, 1, 1);
      ctx.restore();
    }
    function renderStaticLayer() {
      if (!staticDirty) return;
      if (!staticCanvas) staticCanvas = document.createElement('canvas');
      const pixelWidth = cols * tile, pixelHeight = rows * tile;
      if (staticCanvas.width !== pixelWidth || staticCanvas.height !== pixelHeight) {
        staticCanvas.width = pixelWidth; staticCanvas.height = pixelHeight;
        staticCtx = staticCanvas.getContext('2d', { alpha: true });
      }
      if (!staticCtx) return;
      const sceneCtx = ctx;
      ctx = staticCtx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, pixelWidth, pixelHeight);
      for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) drawTile(map.tiles?.[y]?.[x] || 'G', x, y);
      for (let i = 0; i < 12; i += 1) {
        const x = (i * 19 + 3) % cols, y = (i * 11 + 8) % rows;
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        // The decorative scatter is only for empty ground. Keep it out of
        // explicit terrain, road corridors, anchors and arbitrary building
        // footprints so a richer map cannot grow a tree through a roof, bridge
        // or named destination when its layout changes.
        if (['W', 'B', 'T'].includes(code) || isHomeLand(x, y) || nearBuilding(x, y)
          || nearAnchor(x, y) || isRoad(x + .5, y + .5) || (x > 14 && x < 30 && y > 3 && y < 24)) continue;
        tree(x * tile, y * tile, i % 3);
      }
      // Render the map's marked bridge tiles as a crossing over the eastern river.
      // Modern maps already contain explicit bridge tiles; only draw the legacy
      // bridge decoration when the map uses the compact 40×28 fallback layout.
      if (!modernLegend) {
        ctx.fillStyle = '#6b5138'; ctx.fillRect(32 * tile, 20 * tile, 4 * tile, 3 * tile);
        ctx.fillStyle = '#d8c28f'; ctx.fillRect(32 * tile + 2, 20 * tile + 3, 4 * tile - 4, 3);
        ctx.fillRect(32 * tile + 2, 23 * tile - 6, 4 * tile - 4, 3);
        for (let x = 32; x < 36; x += 1) {
          ctx.fillStyle = '#8b6947'; ctx.fillRect(x * tile + 3, 20 * tile + 6, 2, 3 * tile - 12);
          ctx.fillRect(x * tile + 11, 20 * tile + 6, 2, 3 * tile - 12);
        }
      }
      for (const [from, to] of roadPaths) {
        const points = route(from, to); if (points.length < 2) continue;
        ctx.lineCap = 'square'; ctx.strokeStyle = '#806a4d'; ctx.lineWidth = tile * .92; ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y); for (const point of points.slice(1)) ctx.lineTo(point.x, point.y); ctx.stroke();
        ctx.strokeStyle = '#cfb987'; ctx.lineWidth = tile * .67; ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y); for (const point of points.slice(1)) ctx.lineTo(point.x, point.y); ctx.stroke();
      }
      if (modernLegend) {
        ctx.lineCap = 'square';
        for (const segment of pathSegments) {
          ctx.strokeStyle = '#806a4d'; ctx.lineWidth = tile * .92; ctx.beginPath(); ctx.moveTo(segment.a.x * tile, segment.a.y * tile); ctx.lineTo(segment.b.x * tile, segment.b.y * tile); ctx.stroke();
          ctx.strokeStyle = '#cfb987'; ctx.lineWidth = tile * .67; ctx.beginPath(); ctx.moveTo(segment.a.x * tile, segment.a.y * tile); ctx.lineTo(segment.b.x * tile, segment.b.y * tile); ctx.stroke();
        }
      }
      // Legacy maps used a small market-edge brush here. The expanded map has
      // explicit farm/building metadata, so never paint this historical strip on
      // top of a modern road, facade, or fence.
      if (!modernLegend) for (let x = 17; x < 27 && x < cols; x += 1) {
        ctx.fillStyle = '#91b75d'; ctx.fillRect(x * tile, Math.min(rows - 1, 25) * tile, tile, 2);
        ctx.fillStyle = '#d6c488';
        ctx.fillRect(x * tile + 4, Math.min(rows - 1, 25) * tile + 3, 2, 8);
        ctx.fillRect(x * tile + 10, Math.min(rows - 1, 25) * tile + 3, 2, 8);
      }
      for (const buildingData of map.buildings || []) building(buildingData);
      drawPlaceFeatures();
      drawSandboxProps();
      // Non-building places still need a readable in-canvas label. Keeping this
      // in the static layer avoids recreating DOM labels every state poll and
      // makes the park/river targets discoverable when the semantic controls are
      // visually clipped for keyboard and screen-reader access.
      const buildingIds = new Set((map.buildings || []).map(item => item.id));
      for (const [id, anchor] of Object.entries(anchors)) {
        if (buildingIds.has(id) || !Object.prototype.hasOwnProperty.call(placeNames, id)) continue;
        const label = placeNames[id];
        const x = anchor.x * tile, y = anchor.y * tile + 12;
        ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const labelWidth = Math.ceil(ctx.measureText(label).width) + 8;
        ctx.fillStyle = '#354a38e8'; ctx.fillRect(x - labelWidth / 2, y - 7, labelWidth, 14);
        ctx.strokeStyle = '#d5c58e'; ctx.lineWidth = 1; ctx.strokeRect(x - labelWidth / 2, y - 7, labelWidth, 14);
        ctx.fillStyle = '#fff8dc'; ctx.fillText(label, x, y + 1);
      }
      ctx = sceneCtx;
      staticDirty = false;
    }
    function renderTerrainLayer(now) {
      const seconds = reduceMotion ? 0 : now / 1000;
      // Explicit trees are cached in the terrain. Repaint each tiny tree patch
      // to clear its prior highlight position, without rebuilding the world.
      for (const {x,y} of treeTiles) {
        const variant = (x + y) % 3;
        const sway = Math.round(Math.sin(seconds * .9 + x * .7 + y * 1.4));
        // Repaint this tiny tree before moving the highlight. Otherwise each
        // previous highlight position remains in the framebuffer as a smear.
        tree(x * tile, y * tile, variant);
        ctx.fillStyle = variant ? '#82a958' : '#9ab968';
        ctx.fillRect(x * tile + 5 + sway, y * tile + 3, 3, 2);
      }
    }
    function tone(gameTime, now = elapsed) {
      const value = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const stops = [[0, [24, 42, 77], .36], [5, [239, 170, 114], .24], [9, [255, 240, 191], 0], [17, [255, 230, 199], .04], [20, [24, 42, 77], .36], [24, [24, 42, 77], .36]];
      let index = stops.findIndex(stop => stop[0] >= value);
      if (index < 1) index = 1;
      const a = stops[index - 1], b = stops[index], t = clamp((value - a[0]) / (b[0] - a[0]), 0, 1);
      const color = `rgb(${a[1].map((channel, i) => Math.round(channel + (b[1][i] - channel) * t)).join(',')})`;
      return { color, alpha: a[2] + (b[2] - a[2]) * t, starAlpha: clamp((a[2] + (b[2] - a[2]) * t) / .36, 0, 1) };
    }
    function drawSunCycle(now = elapsed) {
      // Keep the sun behind the terrain so the time-of-day cue feels like a
      // world light, not a sticker painted over roofs and tree canopies. Its
      // position is sampled from the same eased clock as the tint and shadows,
      // so a server refresh never makes it jump between hourly snapshots.
      const minutes = ((smoothClock(now) % 1440) + 1440) % 1440;
      const progress = clamp((minutes - 300) / 900, 0, 1); // 05:00 → 20:00
      const edgeFade = clamp((minutes - 300) / 105, 0, 1)
        * clamp((1230 - minutes) / 105, 0, 1);
      const daylight = 1 - tone(state?.gameTime, now).starAlpha;
      const weather = String(state?.weather || '晴');
      const weatherVisibility = weather === '雾' ? .42 : weather === '雨' || weather === '雪' ? .58 : .92;
      const visibility = daylight * edgeFade * weatherVisibility;
      if (visibility < .01) return;
      const arc = Math.sin(progress * Math.PI);
      const centerX = tile * (7 + progress * (cols - 14));
      const centerY = tile * (13 - arc * 8);
      const warm = progress < .18 || progress > .82;
      const glow = warm ? '#f4ad68' : '#f7d77d';
      const disc = warm ? '#ffd38a' : '#ffe9a5';
      ctx.save();
      // Nested stepped bands preserve the low-resolution pixel language while
      // keeping the halo subtle enough that map labels and landmarks stay clear.
      ctx.globalAlpha = visibility * .08;
      ctx.fillStyle = glow;
      ctx.fillRect(centerX - 16, centerY - 4, 32, 8);
      ctx.fillRect(centerX - 11, centerY - 10, 22, 20);
      ctx.globalAlpha = visibility * .16;
      ctx.fillRect(centerX - 10, centerY - 10, 20, 20);
      ctx.fillRect(centerX - 13, centerY - 5, 26, 10);
      ctx.globalAlpha = visibility * .94;
      ctx.fillStyle = disc;
      ctx.fillRect(centerX - 6, centerY - 6, 12, 12);
      ctx.fillRect(centerX - 8, centerY - 3, 16, 6);
      ctx.fillStyle = '#fff3bd';
      ctx.fillRect(centerX - 4, centerY - 4, 5, 3);
      ctx.restore();
    }
    function drawMoon(gameTime, now = elapsed) {
      const light = tone(gameTime, now).starAlpha;
      if (light < .01) return;
      const day = Math.max(1, Number(state?.day) || 1);
      const phase = ((day - 1) % 24) / 24;
      const waxing = phase < .5;
      const illumination = (1 - Math.cos(phase * Math.PI * 2)) / 2;
      const centerX = cols * tile - 38, centerY = 31, radius = 8;
      ctx.save();
      ctx.globalAlpha = light * .88;
      // A quiet square halo keeps the small moon legible without obscuring
      // rooftops; the stepped disc below follows a simple 24-day lunar cycle.
      ctx.fillStyle = '#d8e5e7';
      ctx.fillRect(centerX - 1, centerY - 12, 2, 1);
      ctx.fillRect(centerX - 11, centerY - 1, 1, 2);
      ctx.fillRect(centerX + 10, centerY - 1, 1, 2);
      ctx.fillRect(centerX - 1, centerY + 10, 2, 1);
      for (let py = -radius; py <= radius; py += 1) {
        for (let px = -radius; px <= radius; px += 1) {
          const outer = px * px + py * py;
          if (outer > radius * radius) continue;
          const terminator = (1 - illumination) * radius * 2 - radius;
          const lit = illumination >= .98 || illumination <= .02 ? illumination >= .98
            : waxing ? px >= terminator : px <= -terminator;
          ctx.fillStyle = lit ? (outer > 44 ? '#fff1ba' : '#f4e5ad') : '#52647b';
          ctx.fillRect(centerX + px, centerY + py, 1, 1);
        }
      }
      ctx.fillStyle = '#d0c68d';
      ctx.fillRect(centerX - 3, centerY - 2, 2, 1);
      ctx.fillRect(centerX + 2, centerY + 3, 2, 1);
      ctx.restore();
    }
    function drawWindowGlow(gameTime, now = elapsed) {
      const value = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      // Keep windows dim through the day, then fade them in/out over the same
      // dawn and dusk bands as the scene tint rather than switching at an hour.
      const night = value >= 20 || value < 5 ? 1
        : value >= 17 ? clamp((value - 17) / 3, 0, 1)
          : value >= 5 && value < 9 ? 1 - clamp((value - 5) / 4, 0, 1) : 0;
      if (night <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = night * 0.78;
      for (const item of map.buildings || []) {
        const facadeWindows = Array.isArray(item.windows) && item.windows.length
          ? item.windows
          : [{ x: item.x + 1, y: item.y + 2 }, { x: item.x + item.w - 2, y: item.y + 2 }];
        for (const windowData of facadeWindows) {
          const x = Number(windowData.x) * tile, y = Number(windowData.y) * tile;
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
          // Glow the actual facade window cells. Fixed offsets from the building
          // origin landed on roofs/blank walls for buildings whose windows are
          // explicitly positioned elsewhere in the map contract.
          ctx.fillStyle = '#ffd477';
          ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
          ctx.fillStyle = '#fff0b0';
          ctx.fillRect(x + 4, y + 3, 3, 2);

          // Warm light reaches a few ground pixels outside the facade at night.
          // Restrict the spill to walkable cells so it cannot paint over another
          // building, the river, or the bridge, and keep the stepped silhouette
          // crisp at the scene's native pixel scale.
          const cellX = Math.floor(x / tile), cellY = Math.floor(y / tile);
          for (let depth = 1; depth <= 3; depth += 1) {
            const groundY = cellY + depth;
            const spread = depth - 1;
            for (let side = -spread; side <= spread; side += 1) {
              const groundX = cellX + side;
              const ground = canonicalTile(map.tiles?.[groundY]?.[groundX]);
              const insideBuilding = (map.buildings || []).some(item => groundX >= item.x && groundX < item.x + item.w
                && groundY >= item.y && groundY < item.y + item.h);
              if (!['G', 'D', 'S'].includes(ground) || insideBuilding) continue;
              const strength = (1 - (depth - 1) / 4) * (side === 0 ? 1 : .58);
              ctx.globalAlpha = night * .12 * strength;
              ctx.fillStyle = '#ffd477';
              const stripWidth = side === 0 ? 6 : 3;
              ctx.fillRect(groundX * tile + (tile - stripWidth) / 2, groundY * tile + 2, stripWidth, 2);
              ctx.globalAlpha = night * .065 * strength;
              ctx.fillRect(groundX * tile + (tile - stripWidth) / 2 - 1, groundY * tile + 5, stripWidth + 2, 1);
            }
          }
        }
      }
      ctx.restore();
    }
    function followTarget() {
      if (!autoFollow || !followedResident || drag || zoom <= 1.02) return;
      const resident = (state?.residents || []).find(item => item.id === followedResident);
      if (!resident) return;
      const walk = walks.get(resident.id);
      const point = walk ? pointAt(walk, clamp((elapsed - walk.start) / walk.duration, 0, 1)) : pos(resident.location);
      const base = Math.min(width / (cols * tile), height / (rows * tile));
      const scale = base * aimZoom;
      aimCamX = (cols * tile / 2 - point.x) * scale;
      aimCamY = (rows * tile / 2 - point.y) * scale;
      clampCamera();
    }
    function assignResidentSprites() {
      if (!spriteGroups.length || !state?.residents) return;
      const occupied = new Set([...spriteSeeds.values()].map(group => `${group.x}:${group.y}`));
      const ids = state.residents.map(resident => String(resident.id || '')).sort();
      for (const id of ids) {
        if (spriteSeeds.has(id)) continue;
        const seed = residentSeed(id);
        let index = seed % spriteGroups.length;
        for (let attempts = 0; attempts < spriteGroups.length; attempts += 1) {
          const group = spriteGroups[index];
          if (!occupied.has(`${group.x}:${group.y}`)) {
            spriteSeeds.set(id, group);
            occupied.add(`${group.x}:${group.y}`);
            break;
          }
          index = (index + 1) % spriteGroups.length;
        }
      }
    }
    function drawResidentSprite(resident, point, direction, frame) {
      const id = String(resident.id || '');
      const seed = residentSeed(id);
      const group = spriteSeeds.get(id) || (spriteGroups.length ? spriteGroups[seed % spriteGroups.length] : null);
      // A loaded atlas is not necessarily usable: a changed/partial Kenney sheet
      // can contain no complete 4x4 gait blocks. Do not sample an arbitrary atlas
      // cell in that case (it may be transparent or a prop); use the procedural
      // sprite fallback instead so an asset hiccup never makes residents vanish.
      if (charactersReady && characters && characterColumns > 0 && characterRows > 0 && group) {
        const gaitPhase = ((Number(frame) || 0) % 4 + 4) % 4;
        const gait = Math.floor(gaitPhase), nextGait = (gait + 1) % 4;
        const blend = gaitPhase - gait;
        const rowOffset = { down: 0, left: 1, right: 2, up: 3 }[direction] ?? 0;
        const row = group.y + rowOffset;
        const sourceY = row * 17;
        // Blend adjacent atlas poses instead of rounding a distance-synchronised
        // phase. This keeps Kenney's preferred art while preventing a visible
        // foot/arm snap at each gait boundary; the procedural fallback already
        // supports the same fractional phase directly.
        ctx.save();
        const parentAlpha = ctx.globalAlpha;
        const drawGait = (column, alpha) => {
          ctx.globalAlpha = parentAlpha * alpha;
          ctx.drawImage(characters, (group.x + column) * 17, sourceY, 16, 16, -8, -8, 16, 16);
        };
        // Keep the bob continuous with the blended gait phase; rounding it to
        // whole pixels creates a visible one-pixel hop even while the atlas
        // poses themselves crossfade smoothly.
        const bob = Math.sin(gaitPhase * Math.PI / 2) * 0.5 + 0.5;
        // Keep the destination origin fractional. Rounding it here quantizes it
        // to whole canvas pixels and makes slow interpolation visibly stutter.
        ctx.translate(point.x, point.y - 4 + bob);
        ctx.scale(1, 1);
        drawGait(gait, 1 - blend);
        if (blend > 0.001) drawGait(nextGait, blend);
        ctx.restore();
        return;
      }
      if (sprites.drawResident && direction !== 'left' && direction !== 'right') return sprites.drawResident(ctx, resident, point.x, point.y, direction, frame, 1);
      const identity = sprites.residentPalette?.[resident.id] || [palette[resident.id] || '#879', '#443a32'];
      const shirt = identity[0], hair = identity[1] || '#443a32';
      ctx.fillStyle = '#324638'; ctx.fillRect(point.x - 5, point.y + 6, 10, 3);
      ctx.fillStyle = '#4b392e'; const step = frame % 4;
      const stride = step === 1 ? 1 : step === 3 ? -1 : 0;
      const side = direction === 'left' || direction === 'right';
      const facingLeft = direction === 'left';
      const legShift = side ? (facingLeft ? -stride : stride) : stride;
      ctx.fillRect(point.x - 3 + legShift, point.y + 6, 3, 3);
      ctx.fillRect(point.x + 1 - legShift, point.y + 6, 3, 3);
      ctx.fillStyle = shirt;
      if (side) {
        ctx.fillRect(point.x - 3, point.y - 2, 7, 8);
        ctx.fillRect(point.x + (facingLeft ? -5 : 3), point.y - 1 + stride, 2, 5);
      } else {
        ctx.fillRect(point.x - 4, point.y - 2, 8, 8);
        ctx.fillRect(point.x - 6, point.y - 1 - stride, 2, 5);
        ctx.fillRect(point.x + 4, point.y - 1 + stride, 2, 5);
      }
      ctx.fillStyle = '#f0c298';
      ctx.fillRect(side ? point.x - 2 : point.x - 3, point.y - 7, side ? 5 : 6, 5);
      ctx.fillStyle = hair;
      if (direction === 'up') {
        ctx.fillRect(point.x - 4, point.y - 8, 8, 5);
        ctx.fillRect(point.x - 3, point.y - 4, 6, 2);
      } else if (side) {
        ctx.fillRect(facingLeft ? point.x - 3 : point.x + 1, point.y - 8, 5, 3);
        ctx.fillRect(facingLeft ? point.x - 4 : point.x + 3, point.y - 6, 2, 3);
        ctx.fillStyle = '#302b27';
        ctx.fillRect(facingLeft ? point.x - 3 : point.x + 2, point.y - 4, 1, 1);
      } else {
        ctx.fillRect(point.x - 4, point.y - 8, 8, 3);
        ctx.fillStyle = '#302b27';
        ctx.fillRect(point.x - 2, point.y - 4, 1, 1);
        ctx.fillRect(point.x + 1, point.y - 4, 1, 1);
      }
    }
    function measureSafeBubble(text) {
      if (typeof ctx.measureText !== 'function') return { text: '', width: 34, height: 19 };
      ctx.save();
      ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const label = Array.from(String(text || ''));
      const maxTextWidth = 104;
      let visible = '', index = 0;
      while (index < label.length) {
        const next = visible + label[index];
        if (ctx.measureText(next).width > maxTextWidth) { visible += '…'; break; }
        visible = next; index += 1;
      }
      if (index < label.length && !visible.endsWith('…')) visible += '…';
      const textWidth = ctx.measureText(visible).width;
      ctx.restore();
      return { text: visible, width: Math.max(34, Math.min(116, Math.ceil(textWidth) + 12)), height: 23 };
    }
    function drawSafeBubble(layout, px, py) {
      ctx.save();
      ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const left = Math.round(px - layout.width / 2), top = Math.round(py - 30);
      const centerX = Math.round(px);
      ctx.fillStyle = '#fff5cd'; ctx.strokeStyle = '#4b4030'; ctx.lineWidth = 2;
      ctx.fillRect(left, top, layout.width, 19); ctx.strokeRect(left, top, layout.width, 19);
      // The bubble follows subpixel-smoothed residents, but its tiny pointer is
      // a pixel-art shape. Snap that shape and its text anchor to the logical
      // pixel grid so fractional character motion cannot blur the bubble tail.
      ctx.fillStyle = '#fff5cd'; ctx.fillRect(centerX - 3, top + 17, 6, 4);
      ctx.fillStyle = '#423a2d'; ctx.fillText(layout.text, centerX, top + 9);
      ctx.restore();
    }

    function drawResidentGrounding(resident, point, walking, gaitPhase = 0, direction = 'down') {
      // Tie the grounding pulse to traveled distance, not wall-clock time. The
      // contact mark now lands on the same alternating beats as the sprite gait,
      // so walking speed, footfalls, and the animated character stay in phase.
      const pulse = walking ? Math.sin(gaitPhase * Math.PI * 2) * 0.5 + 0.5 : 0;
      const halfWidth = walking ? 5.5 + pulse * 1.5 : 5;
      const y = point.y + 7;
      ctx.save();
      // Keep footing on the ground layer: drawing this before the character
      // prevents a dark stripe from being painted across shoes and activity art.
      ctx.globalAlpha = walking ? 0.24 : 0.19;
      ctx.fillStyle = '#18251d';
      ctx.fillRect(point.x - halfWidth + 1, y, halfWidth * 2 - 2, 1);
      ctx.globalAlpha *= 0.72;
      ctx.fillRect(point.x - halfWidth, y + 1, halfWidth * 2, 1);
      ctx.fillRect(point.x - halfWidth + 2, y - 1, halfWidth * 2 - 4, 1);
      // A nearby street lamp casts a short stepped silhouette away from its
      // source after dusk. Keep it on the ground pass, softly blended with the
      // contact mark, so it adds depth without darkening the resident sprite.
      const night = tone(state?.gameTime, elapsed).starAlpha;
      // At daytime, a compact stepped shadow falls opposite the sun. Its angle
      // follows the smoothed game clock, complementing (not replacing) the
      // existing nearby-lamp shadow after dusk.
      const daylight = 1 - night;
      if (daylight > 0.08) {
        const hour = ((smoothClock(elapsed) % 1440) + 1440) % 1440 / 60;
        const sunAngle = (hour - 6) / 12 * Math.PI;
        const shadowX = Math.round(-Math.cos(sunAngle) * 3);
        const shadowY = Math.round(Math.sin(sunAngle) * 2) + 1;
        const sunStrength = clamp(Math.sin(Math.PI * (hour - 6) / 12), 0, 1);
        ctx.globalAlpha = daylight * (0.035 + sunStrength * 0.075);
        ctx.fillStyle = '#263328';
        ctx.fillRect(point.x + shadowX - 3, y + shadowY, 7, 2);
        ctx.fillRect(point.x + shadowX - 1, y + shadowY - 1, 4, 1);
      }
      if (night > 0.025 && lampTiles.length) {
        let nearest = null;
        let nearestDistance = Infinity;
        for (const lamp of lampTiles) {
          const dx = point.x / tile - lamp.x;
          const dy = point.y / tile - lamp.y;
          const distance = dx * dx + dy * dy;
          if (distance < nearestDistance) { nearest = { dx, dy }; nearestDistance = distance; }
        }
        if (nearest && nearestDistance < 100) {
          const magnitude = Math.max(1, Math.hypot(nearest.dx, nearest.dy));
          const reach = clamp((10 - Math.sqrt(nearestDistance)) / 10, 0, 1);
          const offsetX = Math.round(nearest.dx / magnitude * (2 + reach * 3));
          const offsetY = Math.round(nearest.dy / magnitude * (1 + reach * 2));
          ctx.globalAlpha = night * reach * (walking ? 0.16 : 0.13);
          ctx.fillStyle = '#101c22';
          ctx.fillRect(point.x + offsetX - 4, y + offsetY, 8, 2);
          ctx.fillRect(point.x + offsetX - 2, y + offsetY - 1, 4, 1);
        }
      }
      // Dry packed-earth paths kick up a restrained pair of pixels at each
      // distance-synchronised footfall. The short pulse stays beneath the actor,
      // follows the current heading, and never accumulates stale particles.
      if (walking && !reduceMotion && isRoad(point.x / tile, point.y / tile)
        && !['雨', '雪', '雾'].includes(String(state?.weather || ''))) {
        const beat = ((gaitPhase % 2) + 2) % 2;
        const impact = Math.max(0, 1 - Math.abs(beat - 0.08) / 0.22);
        if (impact > 0) {
          const side = direction === 'left' || direction === 'right' ? 0 : 1;
          const behind = direction === 'left' ? 1 : direction === 'right' ? -1 : 0;
          const originX = point.x + behind * 3;
          const originY = y + side;
          ctx.globalAlpha = impact * 0.34;
          ctx.fillStyle = '#e1c696';
          ctx.fillRect(originX - 2 - impact * 2, originY - 2 - impact * 2, 1, 1);
          ctx.fillRect(originX + 2 + impact * 2, originY - 1 - impact, 1, 1);
          ctx.globalAlpha = impact * 0.19;
          ctx.fillStyle = '#9a7d59';
          ctx.fillRect(originX - 1, originY + 1, 2, 1);
        }
      }
      // Timber crossings get a different contact cue from earth paths: a tiny
      // warm plank glint appears under each landing foot, with no dust puff.
      // Sampling the interpolated ground point keeps it attached through turns
      // and prevents glints on nearby grass or water banks.
      const tileX = Math.floor(point.x / tile), tileY = Math.floor(point.y / tile);
      if (walking && !reduceMotion && canonicalTile(map.tiles?.[tileY]?.[tileX]) === 'B') {
        const beat = ((gaitPhase % 2) + 2) % 2;
        const impact = Math.max(0, 1 - Math.abs(beat - 0.08) / 0.22);
        if (impact > 0) {
          ctx.globalAlpha = impact * 0.52;
          ctx.fillStyle = '#f5d99a';
          ctx.fillRect(point.x + (direction === 'left' ? 2 : direction === 'right' ? -2 : 0) - 1, y - 1, 2, 1);
          ctx.globalAlpha = impact * 0.25;
          ctx.fillStyle = '#d6ad70';
          ctx.fillRect(point.x - 2, y + 1, 4, 1);
        }
      }
      // In rain, a landing on one of the preselected road puddles sends out
      // a tiny splash instead of dry-road dust. Keep it attached to the current
      // tile and gait beat so fast/slow rendering cannot leave stale particles.
      if (walking && !reduceMotion && state?.weather === '雨' && weatherPuddles.length) {
        const puddle = weatherPuddles.find(mark => mark.x === tileX && mark.y === tileY);
        if (puddle) {
          const beat = ((gaitPhase % 2) + 2) % 2;
          const impact = Math.max(0, 1 - Math.abs(beat - 0.08) / 0.28);
          if (impact > 0) {
            const centerX = tileX * tile + 8;
            const centerY = tileY * tile + 10;
            ctx.globalAlpha = impact * 0.38;
            ctx.strokeStyle = '#d3e8dc';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(centerX, centerY, 2 + (1 - impact) * 3, 1 + (1 - impact), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = impact * 0.52;
            ctx.fillStyle = '#e6f3e7';
            const side = direction === 'left' ? -1 : direction === 'right' ? 1 : 0;
            ctx.fillRect(centerX - 3 + side, centerY - 3, 1, 1);
            ctx.fillRect(centerX + 2 + side, centerY - 2, 1, 1);
          }
        }
      }
      ctx.restore();
    }
    function draw(now = performance.now()) {
      state = getState?.() || state; if (!state) return; syncResidentState(); updateBubbles(); assignResidentSprites();
      followTarget();
      const base = Math.min(width / (cols * tile), height / (rows * tile)), scale = base * zoom;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = colors.G; ctx.fillRect(0, 0, width, height);
      ctx.save(); ctx.translate(width / 2 + camX, height / 2 + camY); ctx.scale(scale, scale); ctx.translate(-cols * tile / 2, -rows * tile / 2);
      renderStaticLayer();
      ctx.drawImage(staticCanvas, 0, 0);
      drawSunCycle(now);
      drawSquareBunting(now);
      drawWater(elapsed);
      drawBridgeCurrent(elapsed);
      drawWaterSkimmers(elapsed);
      drawWaterfowl(now);
      drawSeasonalAtmosphere(now, elapsed);
      drawWeatherAtmosphere(now, elapsed);
      drawWeatherGround(now);
      drawCloudShadows(now);
      drawFarmAnimation(elapsed);
      drawFarmlandState();
      drawFlowerMotion(elapsed);
      drawMeadowPollinators(now);
      drawMorningDew(now);
      drawGrassTufts(elapsed);
      drawMeadowSeedFluffs(elapsed);
      drawMeadowSeedHeads(elapsed);
      drawTreeMotion(elapsed);
      drawOrchardBirds(now);
      drawOrchardSquirrels(now);
      drawOrchardGroundFruit(now);
      drawWindowGlow(state.gameTime, now);
      drawAmbient(elapsed);
      drawDaytimeBirds(now);
      drawBakerySmoke(now);
      drawQuarryMinerals(now);
      drawWoodlandFungi(elapsed);
      drawWoodlandFerns(elapsed);
      drawWoodlandBerryShrubs(elapsed);
      drawWoodlandFallenLogs(elapsed);
      drawWoodlandStones(elapsed);
      drawWoodlandLeafLitter(elapsed);
      drawWoodlandTrailMarkers();
      drawWoodlandSunflecks(elapsed);
      drawWoodlandFireflies(now);
      drawMeadowFireflies(now);
      drawWoodlandButterflies(now);
      drawStreetLights(state.gameTime, now);
      drawLampMoths(now);
      drawClotheslines(elapsed);
      drawHomeRainBarrels(elapsed);
      drawHomeWindChimes(elapsed);
      drawHomeBirdFeeders(elapsed);
      drawHomeYardPinwheels(elapsed);
      drawBuildingMotion(elapsed);
      drawTownClock(elapsed);
      drawTownEvents(elapsed);
      drawMarketNotice(now);
      drawResourceBadges();
      const actors = [];
      // Start any newly observed route before the depth/shadow pass. Previously
      // the shadow pass sampled the new location once, then the actor pass began
      // the walk from the old location, making the contact shadow teleport ahead
      // for one frame after each state poll.
      for (const resident of state.residents || []) {
        const old = previous.get(resident.id);
        if (old && old !== resident.location) {
          const activeWalk = walks.get(resident.id);
          if (activeWalk) {
            const progress = clamp((elapsed - activeWalk.start) / activeWalk.duration, 0, 1);
            const currentPoint = pointAt(activeWalk, progress);
            beginMove(resident, old, resident.location, currentPoint, activeWalk, progress);
          } else {
            beginMove(resident, old, resident.location);
          }
        }
        previous.set(resident.id, resident.location);
      }
      // Sort by the residents' interpolated ground position so the lower sprite
      // is drawn in front, just like an overhead 2D game. Stable ID ordering
      // keeps residents at the same depth from flickering across state polls.
      const residents = [...(state.residents || [])].map(resident => {
        const walk = walks.get(resident.id);
        const point = walk
          ? pointAt(walk, clamp((elapsed - walk.start) / walk.duration, 0, 1))
          : pos(resident.location);
        return { resident, depth: point.y };
      }).sort((a, b) => compareResidentDepth(a.depth, a.resident.id, b.depth, b.resident.id));
      // Paint every contact shadow before any actor. Per-resident interleaving
      // let a later resident's ground mark cross over an earlier resident's
      // shoes, props, or activity animation when their depth rows overlapped.
      for (const { resident } of residents) {
        const walk = walks.get(resident.id);
        const progress = walk ? clamp((elapsed - walk.start) / walk.duration, 0, 1) : 1;
        const point = walk ? pointAt(walk, progress) : pos(resident.location);
        const gaitPhase = walk ? (((walk.distanceOffset || 0) + point.distance) / gaitFrameDistance) % walkFrames : 0;
        drawResidentGrounding(resident, point, !!walk && progress < 1, gaitPhase, point.dir || facing.get(resident.id) || 'down');
      }
      for (const { resident } of residents) {
        let point = pos(resident.location), direction = facing.get(resident.id) || 'down', walking = false, settling = 1;
        const walk = walks.get(resident.id);
        if (walk) {
          const progress = clamp((elapsed - walk.start) / walk.duration, 0, 1);
          const at = pointAt(walk, progress);
          point = at; direction = at.dir; walking = progress < 1;
          if (!walking) {
            arrivals.set(resident.id, {
              start: elapsed,
              direction,
              // Keep the fractional distance-synchronised gait phase. Rounding
              // here would rewind the final pose at the exact arrival frame,
              // then crossfade from that older pose into idle.
              frame: (((walk.distanceOffset || 0) + walk.length) / gaitFrameDistance) % walkFrames,
            });
            walks.delete(resident.id); point = pos(resident.location);
          }
        }
        const arrival = arrivals.get(resident.id);
        if (arrival) {
          settling = clamp((elapsed - arrival.start) / arrivalEaseMs, 0, 1);
          direction = arrival.direction || direction;
          if (settling >= 1) arrivals.delete(resident.id);
        }
        const spritePoint = settling < 1 ? { ...point, y: point.y - (1 - settling) * 2 } : point;
        // The shared grounding pass above keeps every contact mark under all
        // resident sprites; do not redraw it here while interleaving actors.
        const frame = walking ? (((walk.distanceOffset || 0) + (point.distance || 0)) / gaitFrameDistance) % walkFrames : 0;
        const priorDirection = facing.get(resident.id) || direction;
        let turn = turns.get(resident.id);
        if (direction !== priorDirection && walking) {
          turn = { from: priorDirection, to: direction, start: elapsed };
          turns.set(resident.id, turn);
        }
        let turnProgress = 1;
        if (turn) {
          turnProgress = clamp((elapsed - turn.start) / turnEaseMs, 0, 1);
          if (turnProgress >= 1) turns.delete(resident.id);
        }
        if (arrival && settling < 1) {
          // Blend the last distance-synchronised gait pose into idle instead of
          // snapping directly to frame zero when the resident reaches a stop.
          ctx.save(); ctx.globalAlpha = 1 - settling;
          drawResidentSprite(resident, spritePoint, direction, arrival.frame);
          ctx.globalAlpha = settling;
          drawResidentSprite(resident, spritePoint, direction, 0);
          ctx.restore();
        } else if (turn && turnProgress < 1) {
          ctx.save(); ctx.globalAlpha = 1 - turnProgress;
          drawResidentSprite(resident, spritePoint, turn.from, frame);
          ctx.globalAlpha = turnProgress;
          drawResidentSprite(resident, spritePoint, turn.to, frame);
          ctx.restore();
        } else drawResidentSprite(resident, spritePoint, direction, frame);
        facing.set(resident.id, direction);
        let activity = activityKey(resident.activity || resident.action);
        const action = activityKey(resident.action);
        let transition = activityTransitions.get(resident.id);
        if (!transition) {
          transition = { target: activity, from: activity, started: elapsed - 240 };
          activityTransitions.set(resident.id, transition);
        } else if (transition.target !== activity) {
          transition = { target: activity, from: transition.target, started: elapsed };
          activityTransitions.set(resident.id, transition);
        }
        const activityProgress = reduceMotion ? 1 : clamp((elapsed - transition.started) / 240, 0, 1);
        const activityEase = activityProgress * activityProgress * (3 - 2 * activityProgress);
        if (transition.from && transition.from !== transition.target && activityProgress < 1) {
          drawActivityVisual(resident, spritePoint, walking, 1 - activityEase, transition.from, action, direction);
        }
        drawActivityVisual(resident, spritePoint, walking, transition.from === transition.target ? 1 : activityEase, transition.target, action, direction);
        if (activityProgress >= 1 && transition.from !== transition.target) {
          transition.from = transition.target;
        }
        drawResidentActivityBadge(resident, spritePoint, walking);
        drawResidentFocus(resident, spritePoint, walking);
        drawResidentStatus(resident, spritePoint);
        actors.push({ resident, point: spritePoint });
      }
      const lighting = tone(state.gameTime, now); // visual clock is eased across state polls
      if (lighting.alpha) { ctx.fillStyle = lighting.color; ctx.globalAlpha = lighting.alpha; ctx.fillRect(0, 0, cols * tile, rows * tile); ctx.globalAlpha = 1; } // preserve the continuous day/night wash
      // Weather haze and precipitation were rendered before residents; avoid a
      // second pass here that painted sharp legacy particles over sprites.

      if (lighting.starAlpha > .01) {
        ctx.save();
        ctx.globalAlpha = lighting.starAlpha;
        ctx.fillStyle = '#ffe8a6';
        for (let i = 0; i < 16; i += 1) {
          const x = (i * 47 + 13) % (cols * tile), y = (i * 29 + 9) % Math.max(1, rows * tile - 42);
          const twinkle = reduceMotion ? .8 : .65 + (Math.sin(elapsed / 1100 + i * 1.73) + 1) * .175;
          ctx.globalAlpha = lighting.starAlpha * twinkle;
          ctx.fillRect(x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2);
        }
        ctx.restore();
      }
      drawMoon(state.gameTime, now);
      drawShootingStar(now);
      drawResidentBreath(now, actors);
      const bubbleBoxes = [];
      const bubbleNow = Date.now();
      for (const { resident, point } of actors) {
        const bubble = bubbles.get(resident.id);
        if (!bubble || bubble.until <= bubbleNow) { if (bubble) bubbles.delete(resident.id); continue; }
        // Several residents can speak from one destination on the same tick.
        // Nudge nearby bubbles into free lanes rather than painting them on top
        // of one another; the resident and the actual dialogue stay unchanged.
        const layout = bubble.layout || measureSafeBubble(bubble.text);
        const candidates = [[0, 0], [-26, -3], [26, -3], [0, -25], [-34, -22], [34, -22], [0, 18]];
        // Selected residents and goal-bearing residents already use the space
        // immediately above their sprite. Lift their first bubble lane clear of
        // those labels; otherwise a fresh line can cover the action/goal text
        // even though nearby speech bubbles are laid out independently.
        if (selectedResident === resident.id || goalText(resident)) candidates.unshift([0, -30]);
        let offset = candidates.find(([dx, dy]) => {
          const left = point.x + dx - layout.width / 2;
          const top = point.y + dy - 38;
          return bubbleBoxes.every(box => left + layout.width + 3 < box.left || left > box.right + 3 || top + layout.height + 3 < box.top || top > box.bottom + 3);
        }) || candidates[0];
        const [dx, dy] = offset;
        const fadeIn = reduceMotion ? 1 : clamp((bubbleNow - bubble.born) / 180, 0, 1);
        const fadeOut = reduceMotion ? 1 : clamp((bubble.until - bubbleNow) / 420, 0, 1);
        // Let a new bubble settle into place as it fades in, rather than only
        // changing opacity. Keep this tied to wall-clock age so it is smooth
        // across refresh cadence and does not depend on the render frame rate.
        const entrance = fadeIn * (2 - fadeIn);
        const lift = (1 - entrance) * 3;
        const left = point.x + dx - layout.width / 2, top = point.y + dy - 38 - lift;
        bubbleBoxes.push({ left, right: left + layout.width, top, bottom: top + layout.height });
        ctx.save();
        ctx.globalAlpha = Math.min(fadeIn, fadeOut);
        drawSafeBubble(layout, point.x + dx, point.y + dy - 8 - lift);
        ctx.restore();
      }
      ctx.restore();
      drawDistrictPlaques();
      drawSceneHud();
      canvas.dataset.phase = phase(state.gameTime);
    }
    function drawResidentBreath(now, actors) {
      const season = String(state?.season || '').toLowerCase();
      const coldAir = season === 'winter' || season === 'snow' || String(state?.weather || '') === '雪';
      if (!coldAir || reduceMotion) return;
      const seconds = now / 1000;
      ctx.save();
      for (const { resident, point } of actors) {
        if (walks.has(resident.id) || resident.action === 'sleep' || resident.action === 'move') continue;
        // Breath is only visible in open-air destinations; indoor routines do
        // not get an implausible plume outside the building facade.
        if ((map.buildings || []).some(building => building.id === resident.location)) continue;
        const phase = (seconds * 0.38 + residentPhase(resident.id) * 5) % 1;
        if (phase > 0.42) continue;
        const progress = phase / 0.42;
        const opacity = Math.sin(Math.PI * progress) * 0.24;
        const rise = progress * 5;
        const side = residentSeed(resident.id) % 2 ? 1 : -1;
        const faceOffset = point.dir === 'left' ? -3 : point.dir === 'right' ? 3 : 0;
        const x = Math.round(point.x + faceOffset + side * (1 + progress * 2));
        const y = Math.round(point.y - 12 - rise);
        ctx.globalAlpha = opacity;
        ctx.fillStyle = '#eff6e9';
        ctx.fillRect(x, y, 2, 2);
        ctx.fillRect(x + side, y - 1, 1, 1);
      }
      ctx.restore();
    }

    function drawShootingStar(now) {
      const night = tone(state?.gameTime, now).starAlpha;
      if (reduceMotion || night < 0.35) return;
      // A rare, short meteor crosses only the open northern sky; its deterministic
      // cycle keeps motion independent of render cadence and state polling.
      const cycle = (now / 1000 + 7.5) % 37;
      const duration = 0.92;
      if (cycle >= duration) return;
      const progress = cycle / duration;
      const eased = progress * progress * (3 - 2 * progress);
      // The upper 30 world pixels remain open sky above the northern roofs.
      // Keep the complete trail in that band so it never reads as a roof impact.
      const x = Math.round((cols * tile + 40) * (1 - eased) - 24);
      const y = Math.round(12 + eased * 16);
      const fade = Math.sin(progress * Math.PI) * night;
      ctx.save();
      ctx.globalAlpha = fade * 0.7;
      ctx.strokeStyle = '#f6e8bd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 17, y - 7);
      ctx.stroke();
      ctx.fillStyle = '#fff9dc';
      ctx.globalAlpha = fade;
      ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.restore();
    }
    function cameraMoving() {
      return !!panInertia || Math.abs(aimZoom - zoom) >= .001 || Math.abs(aimCamX - camX) >= .1 || Math.abs(aimCamY - camY) >= .1;
    }
    function hasLiveBubbles() {
      const now = Date.now();
      for (const [id, bubble] of bubbles) {
        if (bubble.until <= now) bubbles.delete(id);
      }
      return bubbles.size > 0;
    }
    function scheduleFrame() {
      if (!raf && !document.hidden && !reduceMotion && (!state?.paused || cameraMoving() || hasLiveBubbles())) {
        // Camera easing remains interactive while the simulation is paused.
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }
    function frame(now) {
      raf = 0;
      const current = getState?.(); if (current) state = current;
      // Drive all motion from the monotonic RAF timestamp, not a capped per-frame
      // increment. Capping at 50 ms makes residents and ambient animation run
      // slower on 20 Hz devices; a long hidden-tab gap is already excluded by
      // resumeFrame resetting `last` before the loop resumes.
      const delta = last ? Math.max(0, now - last) : 0; last = now;
      if (!state?.paused && !document.hidden && !reduceMotion) elapsed += delta;
      if (!drag && !reduceMotion) {
        if (panInertia) {
          const seconds = delta / 1000;
          // Integrate the exponentially decaying drag velocity over this whole
          // interval instead of applying the starting velocity for every ms.
          // This is frame-rate independent and prevents a delayed frame from
          // turning the remaining inertia into a large camera jump.
          const decayRate = Math.log(1000) / .8;
          const travel = seconds > 0 ? (1 - Math.exp(-decayRate * seconds)) / decayRate : 0;
          camX += panInertia.vx * travel * 60;
          camY += panInertia.vy * travel * 60;
          aimCamX = camX; aimCamY = camY;
          const decay = Math.exp(-decayRate * seconds);
          panInertia.vx *= decay; panInertia.vy *= decay;
          if (Math.hypot(panInertia.vx, panInertia.vy) < .08) panInertia = null;
          clampCamera();
        }
        const blend = 1 - Math.exp(-delta / cameraEaseMs);
        zoom += (aimZoom - zoom) * blend;
        camX += (aimCamX - camX) * blend;
        camY += (aimCamY - camY) * blend;
        if (Math.abs(aimZoom - zoom) < .001) zoom = aimZoom;
        if (Math.abs(aimCamX - camX) < .1) camX = aimCamX;
        if (Math.abs(aimCamY - camY) < .1) camY = aimCamY;
        clampCamera();
      } else if (reduceMotion) { panInertia = null; zoom = aimZoom; camX = aimCamX; camY = aimCamY; }
      draw();
      const hasBubbles = hasLiveBubbles();
      if (!document.hidden && !reduceMotion && (!state?.paused || cameraMoving() || hasBubbles)) raf = requestAnimationFrame(frame);
    }
    const resumeFrame = () => {
      if (document.hidden || reduceMotion) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        return;
      }
      // Pausing the simulation must not strand a camera ease or a dialogue
      // bubble when a hidden tab becomes visible again. `scheduleFrame` keeps
      // the paused loop limited to camera motion and live bubbles.
      last = performance.now();
      scheduleFrame();
    };
    function resetCamera() {
      autoFollow = false; followedResident = null; selectedResident = null; selectedLocation = null; panInertia = null;
      aimZoom = zoom = 1; aimCamX = camX = 0; aimCamY = camY = 0;
      clampCamera(); draw(); scheduleFrame();
    }
    const down = event => {
      if (event.target.closest?.('button')) return;
      const { left, top, mapWidth, mapHeight } = overviewBounds();
      const overviewHitRadius = overviewMarkerRadius(mapWidth, mapHeight, 2);
      const insideOverview = modernLegend && event.offsetX >= left - overviewHitRadius && event.offsetX <= left + mapWidth + overviewHitRadius
        && event.offsetY >= top - overviewHitRadius && event.offsetY <= top + mapHeight + 19;
      if (insideOverview) {
        const resident = overviewResidentAt(event.offsetX, event.offsetY);
        const location = resident ? null : overviewLocationAt(event.offsetX, event.offsetY);
        if (resident || location) {
          drag = { overview: true, id: event.pointerId, moved: false, residentId: resident?.id || null, locationId: location || null, startX: event.offsetX, startY: event.offsetY };
          canvas.setPointerCapture?.(event.pointerId);
          return;
        }
        moveOverviewCamera(event.offsetX, event.offsetY);
        drag = { overview: true, id: event.pointerId, moved: true };
        canvas.setPointerCapture?.(event.pointerId);
        return;
      }
      autoFollow = false; panInertia = null;
      drag = { x: event.clientX, y: event.clientY, cx: camX, cy: camY, id: event.pointerId, moved: false, lastX: event.clientX, lastY: event.clientY, lastTime: performance.now(), vx: 0, vy: 0 };
      canvas.setPointerCapture?.(event.pointerId);
    };
    const move = event => {
      if (drag?.id !== event.pointerId) {
        const resident = overviewResidentAt(event.offsetX, event.offsetY);
        const location = resident ? null : overviewLocationAt(event.offsetX, event.offsetY);
        const nextHover = resident?.id || null;
        if (overviewHover !== nextHover || overviewLocationHover !== location) {
          overviewHover = nextHover; overviewLocationHover = location; draw();
        }
        return;
      }
      if (drag.overview) {
        // A resident marker is a tap target until the pointer actually moves;
        // after a small threshold it becomes a normal minimap drag instead.
        if (drag.residentId && !drag.moved) {
          if (Math.hypot(event.offsetX - drag.startX, event.offsetY - drag.startY) <= 4) return;
          drag.moved = true;
        } else {
          drag.moved = true;
        }
        moveOverviewCamera(event.offsetX, event.offsetY);
        return;
      }
      const now = performance.now(), dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      const stepX = event.clientX - drag.lastX, stepY = event.clientY - drag.lastY, dt = Math.max(1, now - drag.lastTime);
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      // Keep a short, smoothed velocity sample so releasing a drag can carry on
      // naturally instead of stopping at the exact pointer position.
      const sample = Math.min(1, dt / 80);
      drag.vx += (stepX / dt * 16.667 - drag.vx) * sample;
      drag.vy += (stepY / dt * 16.667 - drag.vy) * sample;
      drag.lastX = event.clientX; drag.lastY = event.clientY; drag.lastTime = now;
      camX = drag.cx + dx; camY = drag.cy + dy; aimCamX = camX; aimCamY = camY; clampCamera(); draw();
    };
    const clearOverviewHover = () => {
      if (!overviewHover && !overviewLocationHover) return;
      overviewHover = null; overviewLocationHover = null;
      draw();
    };
    const leave = () => {
      if (drag) return;
      clearOverviewHover();
    };
    const up = event => {
      if (drag?.id !== event.pointerId) return;
      if (drag.moved) suppressClickUntil = performance.now() + 100;
      if (!drag.overview && drag.moved) {
        const speed = Math.hypot(drag.vx, drag.vy);
        if (!reduceMotion && speed > .12) panInertia = { vx: drag.vx, vy: drag.vy };
      }
      drag = null;
      clearOverviewHover();
      scheduleFrame();
    };
    const cancel = event => {
      if (drag?.id !== event.pointerId) return;
      // A cancelled touch/pointer must never become a fling: the browser has
      // already taken over the gesture, so its last velocity is not meaningful.
      drag = null; panInertia = null; suppressClickUntil = performance.now() + 100;
      clearOverviewHover();
    };
    const lostCapture = event => cancel(event);
    const blur = () => {
      if (!drag) return;
      drag = null; panInertia = null; suppressClickUntil = performance.now() + 100;
      clearOverviewHover();
    };
    const click = event => {
      if (performance.now() < suppressClickUntil || event.target.closest?.('button')) return;
      if (overviewTarget(event.offsetX, event.offsetY)) return;
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * zoom;
      const worldX = (event.offsetX - width / 2 - camX) / scale + cols * tile / 2, worldY = (event.offsetY - height / 2 - camY) / scale + rows * tile / 2;
      let nearestResident = null, nearestDistance = Infinity, nearestDepth = -Infinity;
      for (const resident of state?.residents || []) {
        let point = pos(resident.location);
        const walk = walks.get(resident.id);
        if (walk) point = pointAt(walk, clamp((elapsed - walk.start) / walk.duration, 0, 1));
        else {
          // Match the short arrival settle offset used by draw(): during the
          // final idle crossfade, the sprite eases down onto its ground point.
          const arrival = arrivals.get(resident.id);
          if (arrival) {
            const settling = clamp((elapsed - arrival.start) / arrivalEaseMs, 0, 1);
            if (settling < 1) point = { ...point, y: point.y - (1 - settling) * 2 };
          }
        }
        const dx = (worldX - point.x) / (tile * .75), dy = (worldY - point.y) / tile;
        const distance = dx * dx + dy * dy;
        const depth = point.y;
        if (distance <= 1 && (distance < nearestDistance || (distance === nearestDistance && compareResidentDepth(nearestDepth, nearestResident?.id, depth, resident.id) < 0))) {
          nearestResident = resident;
          nearestDistance = distance;
          nearestDepth = depth;
        }
      }
      if (nearestResident) {
        followedResident = nearestResident.id; selectedResident = nearestResident.id; selectedLocation = null; overviewLocationHover = null; autoFollow = true;
        if (aimZoom < 1.35) aimZoom = 1.35;
        const followScale = Math.min(width / (cols * tile), height / (rows * tile)) * aimZoom;
        const point = walks.has(nearestResident.id)
          ? pointAt(walks.get(nearestResident.id), clamp((elapsed - walks.get(nearestResident.id).start) / walks.get(nearestResident.id).duration, 0, 1))
          : pos(nearestResident.location);
        aimCamX = (cols * tile / 2 - point.x) * followScale;
        aimCamY = (rows * tile / 2 - point.y) * followScale;
        clampCamera();
        canvas.dispatchEvent(new CustomEvent('pixel-resident', { detail: nearestResident.id, bubbles: true }));
        scheduleFrame();
        return;
      }
      selectedResident = null;
      const nearestBuilding = (map.buildings || []).find(buildingData => worldX >= buildingData.x * tile - 4 && worldX <= (buildingData.x + buildingData.w) * tile + 4 && worldY >= buildingData.y * tile && worldY <= (buildingData.y + buildingData.h + 1) * tile);
      if (nearestBuilding) { selectedLocation = nearestBuilding.id; canvas.dispatchEvent(new CustomEvent('pixel-location', { detail: nearestBuilding.id, bubbles: true })); draw(); return; }
      // Non-building places such as the park and river still need a Canvas hit target.
      for (const [id, point] of Object.entries(anchors)) if (Math.abs(worldX - point.x * tile) <= tile * 1.5 && Math.abs(worldY - point.y * tile) <= tile * 1.5) { selectedLocation = id; canvas.dispatchEvent(new CustomEvent('pixel-location', { detail: id, bubbles: true })); draw(); return; }
      selectedLocation = null; draw();

    };
    const wheel = event => {
      event.preventDefault();
      const base = Math.min(width / (cols * tile), height / (rows * tile));
      const old = base * aimZoom, nextZoom = clamp(aimZoom * Math.exp(-event.deltaY * .0012), minZoom, maxZoom), next = base * nextZoom;
      const worldX = (event.offsetX - width / 2 - aimCamX) / old, worldY = (event.offsetY - height / 2 - aimCamY) / old;
      aimZoom = nextZoom; aimCamX = event.offsetX - width / 2 - worldX * next; aimCamY = event.offsetY - height / 2 - worldY * next;
      if (reduceMotion) { zoom = aimZoom; camX = aimCamX; camY = aimCamY; }
      clampCamera(); draw(); scheduleFrame();
    };
    const keydown = event => {
      if (event.target.closest?.('button, a, input, select, textarea, [contenteditable="true"]')) return;
      const step = event.shiftKey ? 96 : 48;
      let handled = true;
      const key = event.key.toLowerCase();
      if (event.key === 'ArrowLeft' || key === 'a') aimCamX += step;
      else if (event.key === 'ArrowRight' || key === 'd') aimCamX -= step;
      else if (event.key === 'ArrowUp' || key === 'w') aimCamY += step;
      else if (event.key === 'ArrowDown' || key === 's') aimCamY -= step;
      else if (event.key === '+' || event.key === '=') aimZoom = clamp(aimZoom + zoomStep, minZoom, maxZoom);
      else if (event.key === '-' || event.key === '_') aimZoom = clamp(aimZoom - zoomStep, minZoom, maxZoom);
      else if (event.key === 'Home') { resetCamera(); event.preventDefault(); return; }
      else handled = false;
      if (!handled) return;
      event.preventDefault(); autoFollow = false; followedResident = null; panInertia = null;
      if (reduceMotion) { zoom = aimZoom; camX = aimCamX; camY = aimCamY; }
      clampCamera(); draw(); scheduleFrame();
    };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', leave); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', cancel); canvas.addEventListener('lostpointercapture', lostCapture); window.addEventListener('blur', blur); canvas.addEventListener('click', click); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('keydown', keydown);
    const resetButton = document.querySelector('#map-reset');
    resetButton?.addEventListener('click', resetCamera);
    const motionChanged = event => { reduceMotion = event.matches; if (reduceMotion) { walks.clear(); arrivals.clear(); } draw(); if (!reduceMotion) scheduleFrame(); };
    const refresh = () => { const current = getState?.(); if (current) state = current; draw(); scheduleFrame(); };
    const resizeObserver = typeof window.ResizeObserver === 'function' ? new window.ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);
    if (!resizeObserver) window.addEventListener('resize', resize);
    resize(); scheduleFrame();
    if (reduceMotionQuery?.addEventListener) reduceMotionQuery.addEventListener('change', motionChanged);
    document.addEventListener('visibilitychange', resumeFrame);
    canvas.__pixelSceneRefresh = refresh;
    const cleanup = () => { disposed = true; cancelAnimationFrame(raf); resizeObserver?.disconnect(); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', resumeFrame); resetButton?.removeEventListener('click', resetCamera); if (reduceMotionQuery?.removeEventListener) reduceMotionQuery.removeEventListener('change', motionChanged); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', leave); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', cancel); canvas.removeEventListener('lostpointercapture', lostCapture); window.removeEventListener('blur', blur); canvas.removeEventListener('click', click); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('keydown', keydown); delete canvas.__pixelSceneRefresh; if (canvas.__pixelSceneCleanup === cleanup) delete canvas.__pixelSceneCleanup; };
    canvas.__pixelSceneCleanup = cleanup;
    return cleanup;
  }
  window.PixelScene = { mount, refresh: canvas => canvas?.__pixelSceneRefresh?.() };
})();
