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
  const colors = { G: '#78a95e', D: '#b89a68', W: '#57989a', B: '#8d6845', F: '#7da34e', Q: '#9a6848', C: '#71984c', T: '#397247', f: '#d6c38b', S: '#91a477' };
  const palette = { mei: '#e9a878', jun: '#6d9db1', an: '#a38ab4', bo: '#6da894', qing: '#e2bf69', lin: '#91a77d', wei: '#d87e70', tao: '#64a8b3', yue: '#aa86c0', ke: '#83ae8f', ning: '#a5c277', mo: '#c89867' };
  const placeNames = { square: '广场', cafe: '咖啡馆', library: '图书馆', park: '公园', market: '市场', bakery: '面包房', clinic: '诊所', school: '学校', workshop: '工坊', river: '河岸', homes: '住宅区', townhall: '镇公所' };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  // Keep ambient/action phases stable per resident instead of deriving them
  // from the length of an ID. The latter made equally named IDs animate in
  // lockstep; a deterministic hash gives each resident a distinct rhythm.
  const residentSeed = id => [...String(id || '')].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
  const residentPhase = id => (residentSeed(id) % 997) / 997;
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
    const START_ZOOM = 1.3;
    let width = 1, height = 1, dpr = 1, zoom = START_ZOOM, camX = 0, camY = 0;
    let aimZoom = START_ZOOM, aimCamX = 0, aimCamY = 0;
    let drag = null, suppressClickUntil = 0, raf = 0, last = 0, elapsed = 0, state;
    let panInertia = null;
    let visualClock = null, visualClockTarget = null, visualClockStart = 0, visualClockChangedAt = 0;
    let staticCanvas = null, staticCtx = null, staticDirty = true;
    let disposed = false;
    const reduceMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reduceMotion = !!reduceMotionQuery?.matches;
    let autoFollow = true, followedResident = null, selectedResident = null, lastLocatedResident = null;
    let hoverHit = null;
    const previous = new Map(), walks = new Map(), arrivals = new Map(), facing = new Map(), turns = new Map(), bubbles = new Map();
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
      ? ({ g: 'G', G: 'G', f: 'G', r: 'D', w: 'W', b: 'B', t: 'Q', c: 'C', F: 'f', T: 'T', m: 'S', l: 'L', p: 'S', h: 'G' }[code] || code)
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
    const waterMarks = [], shoreMarks = [], bankPebbles = [], waterweedMarks = [], bridgeWakeMarks = [], shoreReedMarks = [], farmTiles = [], tilledTiles = [], cropTiles = [], flowerTiles = [], treeTiles = [], lampTiles = [], lampReflections = [], dewMarks = [], grassBreezeMarks = [], fireflyMarks = [], rainPuddleMarks = [], mistMarks = [], meadowShadeMarks = [], cloudShadeMarks = [], goldenHourMarks = [], seasonalGroundMarks = [];
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
      const rawCode = map.tiles?.[y]?.[x];
      const code = canonicalTile(rawCode);
      if (rawCode === 'f' && modernLegend) flowerTiles.push({ x, y, seed: (x * 17 + y * 29) % 7 });
      if (['g', 'G'].includes(code) && !isHomeLand(x, y) && !nearBuilding(x, y)
        && !nearAnchor(x, y) && !isRoad(x + .5, y + .5) && (x * 31 + y * 19 + x * y * 7) % 41 === 0) {
        dewMarks.push({ x, y, side: (x + y) % 2 });
      }
      // A small number of clear meadow tiles get a wind-swept grass tuft;
      // isolate these from paths and landmarks so the animation stays decorative.
      if (['g', 'G'].includes(code) && !isHomeLand(x, y) && !nearBuilding(x, y)
        && !nearAnchor(x, y) && !isRoad(x + .5, y + .5)
        && (x * 23 + y * 41 + x * y * 3) % 53 === 0) {
        grassBreezeMarks.push({ x, y, phase: (x * 7 + y * 13) % 17 });
      }
      // Small broken ground patches receive a soft cloud shadow, never crossing
      // a path, landmark, building, or resident destination. Fixed anchors keep
      // this depth cue from flickering while the cloud layer drifts overhead.
      if (['g', 'G'].includes(code) && !isHomeLand(x, y) && !nearBuilding(x, y)
        && !nearAnchor(x, y) && !isRoad(x + .5, y + .5)
        && (x * 19 + y * 37 + x * y * 5) % 47 === 0) {
        cloudShadeMarks.push({ x, y, phase: (x * 11 + y * 7) % 31 });
      }
      if (code === 'W' && !isHomeLand(x, y) && (x * 7 + y * 11) % 5 <= 1) {
        waterMarks.push({ x, y, offset: (x * 2 + y) % 4, row: (x + y) % 8, color: (x + y) % 3 ? '#a7d9ca' : '#c1e4d0', glint: (x * 5 + y * 3) % 4 === 0 });
      }
      if (code === 'W' && !isHomeLand(x, y)
        && (x * 23 + y * 17 + x * y * 5) % 37 === 0) {
        const hasBridgeNeighbor = [[-1, 0], [1, 0], [0, -1], [0, 1]]
          .some(([dx, dy]) => canonicalTile(map.tiles?.[y + dy]?.[x + dx]) === 'B');
        if (!hasBridgeNeighbor) waterweedMarks.push({ x, y, bend: (x * 3 + y) % 3 });
      }
      // A few water cells beside a bridge carry short downstream wake marks.
      // They are deterministic and stay inset from the bank, adding a sense of
      // current without covering the bridge deck or changing its walkable tiles.
      if (code === 'W' && !isHomeLand(x, y)) {
        const bridgeSides = [[-1, 0, 'left'], [1, 0, 'right'], [0, -1, 'top'], [0, 1, 'bottom']]
          .filter(([dx, dy]) => canonicalTile(map.tiles?.[y + dy]?.[x + dx]) === 'B');
        if (bridgeSides.length && (x * 13 + y * 19) % 3 === 0) {
          bridgeWakeMarks.push({ x, y, side: bridgeSides[0][2], phase: (x * 5 + y * 7) % 11 });
        }
      }
      if (code === 'W' && !isHomeLand(x, y)) {
        const edges = [[-1, 0, 'left'], [1, 0, 'right'], [0, -1, 'top'], [0, 1, 'bottom']];
        for (const [dx, dy, side] of edges) {
          const adjacent = canonicalTile(map.tiles?.[y + dy]?.[x + dx]);
          if (adjacent !== 'W' && adjacent !== 'B') {
            const shore = { x, y, side, phase: (x * 13 + y * 7 + dx * 3 + dy) % 17 };
            shoreMarks.push(shore);
            // Sparse, fixed-size pebble clusters sit just beyond the water lip.
            // Skip bridges and landmarks so this remains a decorative-only layer.
            if ((x * 17 + y * 29 + dx * 5 + dy * 11) % 7 === 0
              && !nearBuilding(x + dx, y + dy) && !nearAnchor(x + dx, y + dy)) {
              bankPebbles.push({ ...shore, tint: (x + y) % 3 });
            }
          }
        }
      }
      // Uppercase F means a fence in the modern legend, but was the legacy
      // farm code. Keep the old fallback animated while giving modern tilled
      // soil and interaction-only crops their own visual layers.
      if (code === 'Q') tilledTiles.push({ x, y });
      if (code === 'C') cropTiles.push({ x, y });
      if (code === 'F' && !modernLegend) farmTiles.push({ x, y });
      if (code === 'T') treeTiles.push({ x, y });
      // Seed a few stable firefly paths in walkable meadow only. These are
      // decorative screen-space pixels, never map entities or hit targets.
      if (['g', 'G'].includes(code) && !isHomeLand(x, y) && !nearBuilding(x, y)
        && !nearAnchor(x, y) && !isRoad(x + .5, y + .5)
        && (x * 37 + y * 23 + x * y * 3) % 43 === 0) {
        fireflyMarks.push({ x, y, seed: (x * 11 + y * 17) % 29 });
      }
      if (['L', 'l'].includes(code)) lampTiles.push({ x, y });
      if (code === 'W' && !isHomeLand(x, y)) {
        const bankLamp = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => ['L', 'l'].includes(canonicalTile(map.tiles?.[y + dy]?.[x + dx])));
        if (bankLamp && (x * 11 + y * 7) % 2 === 0) lampReflections.push({ x, y, phase: (x * 3 + y * 5) % 6 });
      }
      // Fixed sparse wet-ground flecks appear only on open grass in rain; keep
      // them clear of roads, landmarks, doors, and building footprints.
      if (['g', 'G'].includes(code) && !isHomeLand(x, y) && !nearBuilding(x, y)
        && !nearAnchor(x, y) && !isRoad(x + .5, y + .5)
        && (x * 19 + y * 31 + x * y * 5) % 29 === 0) {
        rainPuddleMarks.push({ x, y, phase: (x * 7 + y * 11) % 13 });
      }
      // A few open-bank grass cells hold dawn mist; keep the marks away from
      // paths, doors, landmarks and all traversable interaction targets.
      if (['g', 'G'].includes(code) && !isHomeLand(x, y) && !nearBuilding(x, y)
        && !nearAnchor(x, y) && !isRoad(x + .5, y + .5)
        && [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => canonicalTile(map.tiles?.[y + dy]?.[x + dx]) === 'W')
        && (x * 17 + y * 29) % 3 === 0) {
        mistMarks.push({ x, y, phase: (x * 13 + y * 7) % 19 });
      }
      if (['g', 'G'].includes(code) && !isHomeLand(x, y) && !nearBuilding(x, y)
        && !nearAnchor(x, y) && !isRoad(x + .5, y + .5)
        && [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => canonicalTile(map.tiles?.[y + dy]?.[x + dx]) === 'W')
        && (x * 19 + y * 31) % 4 === 0) {
        shoreReedMarks.push({ x, y, seed: (x * 7 + y * 13) % 5 });
      }
      // A few clear meadow cells catch low-angle dawn/sunset light; keep these
      // fixed marks away from paths, landmarks, and building footprints.
      if (['g', 'G'].includes(code) && !isHomeLand(x, y) && !nearBuilding(x, y)
        && !nearAnchor(x, y) && !isRoad(x + .5, y + .5)
        && (x * 23 + y * 31 + x * y * 7) % 17 === 0) {
        goldenHourMarks.push({ x, y, phase: (x * 7 + y * 13) % 23 });
      }
      // Seasonal accents live on open meadow cells only. Stable anchors keep a
      // season change from creating flicker, while the tiny marks remain clear
      // of routes, doors, landmarks, and every interactive map footprint.
      if (['g', 'G'].includes(code) && !isHomeLand(x, y) && !nearBuilding(x, y)
        && !nearAnchor(x, y) && !isRoad(x + .5, y + .5)
        && (x * 29 + y * 17 + x * y * 3) % 29 === 0) {
        seasonalGroundMarks.push({ x, y, phase: (x * 5 + y * 11) % 19 });
      }
    }
    const canopyShadeMarks = [];
    for (const treeMark of treeTiles) {
      for (const [dx, dy, seed] of [[-1, 1, 3], [1, 1, 7], [0, 2, 11]]) {
        const x = treeMark.x + dx, y = treeMark.y + dy;
        if (!['g', 'G'].includes(canonicalTile(map.tiles?.[y]?.[x])) || isHomeLand(x, y)
          || nearBuilding(x, y) || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
        if ((x * 13 + y * 17 + seed) % 3 === 0) canopyShadeMarks.push({ x, y, seed });
      }
    }
    const tileAtlas = { G: [5, 0], D: [6, 0], W: [0, 0], B: [8, 0], F: [5, 1], Q: [5, 1], C: [5, 1], f: [8, 0], S: [7, 0], T: [5, 0] };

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
      walks.set(resident.id, { points, start: elapsed, duration: Math.max(1, length / 0.09), length, destination: to, distanceOffset: activeWalk ? (activeWalk.distanceOffset || 0) + activeWalk.length * easedProgress(progress) : 0 });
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
      for (const collection of [previous, walks, arrivals, facing, turns, bubbles, spriteSeeds]) {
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
      // Short, staggered grain marks keep the plank surface from reading as a
      // flat strip. They stay inside the deck and avoid the brighter crossbars.
      ctx.fillStyle = '#d2a06a';
      ctx.globalAlpha = .48;
      ctx.fillRect(left + 6, top + 5, 3, 1);
      ctx.fillRect(left + 7, top + 10, 2, 1);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#49372b';
      ctx.fillRect(left + 5, top + 3, 1, 1);
      ctx.fillRect(left + 10, top + 12, 1, 1);
      const aboveBridge = canonicalTile(map.tiles?.[y - 1]?.[x]) === 'B';
      const belowBridge = canonicalTile(map.tiles?.[y + 1]?.[x]) === 'B';
      // Build a low rail along each exposed long edge of every marked crossing.
      // Looking at neighboring bridge tiles keeps all map-defined crossings
      // consistent instead of hard-coding one legacy bridge's row numbers.
      if (!aboveBridge) {
        ctx.fillStyle = '#4c392c'; ctx.fillRect(left + 1, top + 1, tile - 2, 2);
        ctx.fillStyle = '#d1a16a'; ctx.fillRect(left + 4, top, 2, 4); ctx.fillRect(left + 11, top, 2, 4);
      }
      if (!belowBridge) {
        ctx.fillStyle = '#4c392c'; ctx.fillRect(left + 1, top + tile - 3, tile - 2, 2);
        ctx.fillStyle = '#d1a16a'; ctx.fillRect(left + 4, top + tile - 4, 2, 4); ctx.fillRect(left + 11, top + tile - 4, 2, 4);
      }
      // Dark end-caps and tiny iron nail heads make each timber crossing read as
      // a built bridge rather than a flat brown band. Only exposed bridge edges
      // receive the marks; they stay inside the authored deck and do not alter
      // collision, route, or landmark hit geometry.
      const leftBridge = canonicalTile(map.tiles?.[y]?.[x - 1]) === 'B';
      const rightBridge = canonicalTile(map.tiles?.[y]?.[x + 1]) === 'B';
      if (!leftBridge) {
        ctx.fillStyle = '#4a3628'; ctx.fillRect(left + 1, top + 4, 2, tile - 8);
        ctx.fillStyle = '#d1a16a'; ctx.fillRect(left + 3, top + 5, 1, 2); ctx.fillRect(left + 3, top + 10, 1, 2);
      }
      if (!rightBridge) {
        ctx.fillStyle = '#4a3628'; ctx.fillRect(left + tile - 3, top + 4, 2, tile - 8);
        ctx.fillStyle = '#d1a16a'; ctx.fillRect(left + tile - 4, top + 5, 1, 2); ctx.fillRect(left + tile - 4, top + 10, 1, 2);
      }
      // Two restrained nail heads vary by tile coordinate so the deck keeps a
      // hand-built rhythm without becoming a noisy checkerboard.
      ctx.fillStyle = '#e0b575';
      if ((x + y) % 3 !== 1) ctx.fillRect(left + 5 + (x % 2), top + 6, 1, 1);
      if ((x * 3 + y) % 4 === 0) ctx.fillRect(left + 10, top + 11, 1, 1);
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
      // Plaza stones get a few staggered grout joints and worn highlights. The
      // pattern stays inside each stone tile so aprons remain continuous and
      // no route, collision cell, or interaction target changes.
      if (code === 'S' && (x * 13 + y * 7) % 3 !== 0) {
        const seam = (x + y) % 2;
        ctx.save();
        ctx.globalAlpha = .22;
        ctx.fillStyle = '#625a4c';
        ctx.fillRect(x * tile + 2 + seam * 6, y * tile + 3, 1, 5);
        ctx.fillRect(x * tile + 8 - seam * 3, y * tile + 10, 5, 1);
        ctx.globalAlpha = .2;
        ctx.fillStyle = '#e4d4a2';
        ctx.fillRect(x * tile + 4, y * tile + 5 + seam * 4, 2, 1);
        ctx.restore();
      }
      // Sparse, inset worn-stone flecks give the road network a readable
      // foot-worn texture without widening paths or changing their collision.
      if (code === 'D' && (x * 19 + y * 31) % 7 === 0) {
        const seed = (x * 11 + y * 23) % 4;
        ctx.fillStyle = seed % 2 ? '#d1b681' : '#8f7957';
        ctx.fillRect(x * tile + 4 + seed, y * tile + 4 + (seed % 2) * 5, 2, 1);
        if (seed === 0 || seed === 3) {
          ctx.fillStyle = '#c5ad7b';
          ctx.fillRect(x * tile + 10, y * tile + 10 - seed, 1, 1);
        }
      }
      // A short, worn threshold ties packed-earth paths into marked bridges.
      // Keep it on the road tile and on the side that touches the deck, so it
      // clarifies the crossing entrance without covering the bridge or widening
      // the walkable route / interaction footprint.
      if (code === 'D') {
        const left = x * tile, top = y * tile;
        const touchesBridge = [
          ['left', canonicalTile(map.tiles?.[y]?.[x - 1])],
          ['right', canonicalTile(map.tiles?.[y]?.[x + 1])],
          ['top', canonicalTile(map.tiles?.[y - 1]?.[x])],
          ['bottom', canonicalTile(map.tiles?.[y + 1]?.[x])],
        ].filter(([, neighbor]) => neighbor === 'B').map(([side]) => side);
        if (touchesBridge.length) {
          ctx.save();
          ctx.globalAlpha = .62;
          ctx.fillStyle = '#72583b';
          for (const side of touchesBridge) {
            if (side === 'left') ctx.fillRect(left + 1, top + 5, 2, 6);
            else if (side === 'right') ctx.fillRect(left + tile - 3, top + 5, 2, 6);
            else if (side === 'top') ctx.fillRect(left + 5, top + 1, 6, 2);
            else ctx.fillRect(left + 5, top + tile - 3, 6, 2);
          }
          ctx.globalAlpha = .42;
          ctx.fillStyle = '#c49a61';
          for (const side of touchesBridge) {
            if (side === 'left') ctx.fillRect(left + 1, top + 6, 1, 4);
            else if (side === 'right') ctx.fillRect(left + tile - 2, top + 6, 1, 4);
            else if (side === 'top') ctx.fillRect(left + 6, top + 1, 4, 1);
            else ctx.fillRect(left + 6, top + tile - 2, 4, 1);
          }
          ctx.restore();
        }
      }
      // A broken, inset verge line marks where packed earth meets meadow. Only
      // draw on road edges facing ordinary grass; bridge, building, and landmark
      // silhouettes stay untouched and the road tile remains fully walkable.
      if (code === 'D') {
        const left = x * tile, top = y * tile;
        const edgeSeed = (x * 17 + y * 31) % 5;
        ctx.save();
        ctx.globalAlpha = .34;
        ctx.fillStyle = '#556b43';
        if (['g', 'G'].includes(canonicalTile(map.tiles?.[y - 1]?.[x])) && edgeSeed < 3) ctx.fillRect(left + 2 + edgeSeed * 3, top + 1, 4, 1);
        if (['g', 'G'].includes(canonicalTile(map.tiles?.[y + 1]?.[x])) && edgeSeed > 1) ctx.fillRect(left + 3 + edgeSeed, top + tile - 2, 4, 1);
        if (['g', 'G'].includes(canonicalTile(map.tiles?.[y]?.[x - 1])) && edgeSeed % 2 === 0) ctx.fillRect(left + 1, top + 3 + edgeSeed, 1, 4);
        if (['g', 'G'].includes(canonicalTile(map.tiles?.[y]?.[x + 1])) && edgeSeed % 2 === 1) ctx.fillRect(left + tile - 2, top + 2 + edgeSeed, 1, 4);
        ctx.restore();
      }
      // Occasional low meadow tufts add foreground texture without changing
      // tile semantics. Keep their pixels inset and stable so paths, props,
      // resident movement, and hit targets remain visually unobstructed.
      if (code === 'G' && (x * 29 + y * 17) % 13 === 0) {
        const seed = (x * 7 + y * 11) % 3;
        const left = x * tile + 3 + seed * 3;
        const top = y * tile + 9 + (seed % 2);
        ctx.fillStyle = seed === 2 ? '#496f42' : '#557f49';
        ctx.fillRect(left, top, 1, 3);
        ctx.fillRect(left + 3, top - 2, 1, 4);
        ctx.fillStyle = seed === 1 ? '#b4c978' : '#a5bd68';
        ctx.fillRect(left + 1, top + 1, 2, 1);
        // A rare seed head breaks up the repeated tuft silhouette while
        // remaining a single, non-interactive pixel inside its grass tile.
        if ((x * 13 + y * 19) % 5 === 0) {
          ctx.fillStyle = seed === 2 ? '#d4bd78' : '#c9c878';
          ctx.fillRect(left + 3, top - 3, 1, 1);
        }
      }
      if (code === 'F') {
        // A low, broken rail ties adjacent fence cells into one readable line;
        // keep it inset so gates and neighboring road tiles remain visually open.
        ctx.save();
        ctx.globalAlpha = .72;
        ctx.fillStyle = '#4d623f';
        ctx.fillRect(x * tile + 2, y * tile + 4, tile - 4, 2);
        ctx.fillRect(x * tile + 2, y * tile + 11, tile - 4, 1);
        ctx.globalAlpha = .5;
        ctx.fillStyle = '#b4b878';
        ctx.fillRect(x * tile + 3, y * tile + 5, tile - 6, 1);
        ctx.restore();
        // Darkened post feet and small caps give the garden/home boundaries a
        // grounded, hand-built rhythm without changing their tile footprint.
        ctx.fillStyle = '#52673f';
        ctx.fillRect(x * tile + 3, y * tile + 13, 2, 1);
        ctx.fillRect(x * tile + 11, y * tile + 13, 2, 1);
        ctx.fillStyle = '#d9c98c';
        ctx.fillRect(x * tile + 4, y * tile + 5, 2, 1);
        ctx.fillRect(x * tile + 11, y * tile + 5, 2, 1);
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
    function drawWater(now) {
      const shimmer = reduceMotion ? 0 : now / 1000 * 3;
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const moonlight = hour >= 20 || hour < 5 ? 1
        : hour >= 18 ? clamp((hour - 18) / 2, 0, 1)
          : hour >= 5 && hour < 7 ? 1 - clamp((hour - 5) / 2, 0, 1) : 0;
      const dawnGlow = hour >= 5.5 && hour < 8 ? Math.sin(clamp((hour - 5.5) / 2.5, 0, 1) * Math.PI) : 0;
      const sunsetGlow = hour >= 16 && hour < 19.5 ? Math.sin(clamp((hour - 16) / 3.5, 0, 1) * Math.PI) : 0;
      const warmGlow = Math.max(dawnGlow, sunsetGlow);
      ctx.save();
      for (const mark of waterMarks) {
        const phase = (shimmer + mark.offset) % 4;
        const drift = Math.floor(phase), blend = phase - drift;
        const x = mark.x * tile + 3, y = mark.y * tile + 4 + mark.row;
        ctx.fillStyle = mark.color;
        ctx.globalAlpha = 1 - blend;
        ctx.fillRect(x + drift, y, 4, 1);
        if (mark.glint) {
          ctx.globalAlpha = (1 - blend) * .42;
          ctx.fillStyle = '#e7f3d5';
          ctx.fillRect(x + drift + 1, y - 1, 2, 1);
        }
        if (blend > 0.001) {
          ctx.globalAlpha = blend;
          ctx.fillStyle = mark.color;
          ctx.fillRect(x + ((drift + 1) % 4), y, 4, 1);
        }
      }
      // Small, low-contrast riverbed stones sit just below the surface along
      // selected shallow edges. Their inset placement preserves the bank seam;
      // later glints and reflections remain visually above them.
      const riverbedTint = moonlight > .01 ? '#789a91' : warmGlow > .01 ? '#9a9673' : '#587f79';
      ctx.fillStyle = riverbedTint;
      for (const mark of shoreMarks) {
        if ((mark.x * 31 + mark.y * 17 + mark.phase) % 7 !== 0) continue;
        const left = mark.x * tile, top = mark.y * tile;
        ctx.globalAlpha = moonlight > .01 ? .2 : warmGlow > .01 ? .24 : .28;
        if (mark.side === 'left') {
          ctx.fillRect(left + 5, top + 5 + mark.phase % 5, 3, 1);
          ctx.fillRect(left + 7, top + 6 + mark.phase % 5, 2, 1);
        } else if (mark.side === 'right') {
          ctx.fillRect(left + tile - 8, top + 5 + mark.phase % 5, 3, 1);
          ctx.fillRect(left + tile - 9, top + 6 + mark.phase % 5, 2, 1);
        } else if (mark.side === 'top') {
          ctx.fillRect(left + 5 + mark.phase % 5, top + 5, 3, 1);
          ctx.fillRect(left + 6 + mark.phase % 5, top + 6, 2, 1);
        } else {
          ctx.fillRect(left + 5 + mark.phase % 5, top + tile - 8, 3, 1);
          ctx.fillRect(left + 6 + mark.phase % 5, top + tile - 7, 2, 1);
        }
      }
      // A few submerged reed-like strokes add depth to broad water interiors.
      // Keep them sparse, inset, and away from bridge tiles; shimmer is subtle
      // and deterministic so the river remains calm rather than visually noisy.
      for (const mark of waterweedMarks) {
        const left = mark.x * tile, top = mark.y * tile;
        const sway = reduceMotion ? 0 : Math.round(Math.sin(now / 1100 + mark.bend) * 1);
        ctx.globalAlpha = moonlight > .01 ? .28 : warmGlow > .01 ? .35 : .3;
        ctx.fillStyle = moonlight > .01 ? '#719b91' : '#668c75';
        ctx.fillRect(left + 5 + sway, top + 7, 1, 4);
        ctx.fillRect(left + 6 + sway, top + 8, 2, 1);
        ctx.fillRect(left + 9 - sway, top + 5, 1, 5);
        ctx.fillRect(left + 8 - sway, top + 6, 2, 1);
      }
      // Short wakes gather beside bridge abutments where the current narrows.
      // Drift is phase-locked per cell so the marks feel alive without flicker.
      for (const mark of bridgeWakeMarks) {
        const left = mark.x * tile, top = mark.y * tile;
        const drift = reduceMotion ? 0 : Math.floor((now / 420 + mark.phase) % 4);
        ctx.globalAlpha = .18 + (reduceMotion ? .05 : .08 * (1 + Math.sin(now / 620 + mark.phase)));
        ctx.fillStyle = '#c3e6d2';
        if (mark.side === 'top') {
          ctx.fillRect(left + 3 + drift, top + 2, 4, 1);
          ctx.fillRect(left + 8 - drift % 2, top + 5, 3, 1);
        } else if (mark.side === 'bottom') {
          ctx.fillRect(left + 4 + drift, top + tile - 3, 4, 1);
          ctx.fillRect(left + 8 - drift % 2, top + tile - 6, 3, 1);
        } else if (mark.side === 'left') {
          ctx.fillRect(left + 2, top + 3 + drift, 1, 4);
          ctx.fillRect(left + 5, top + 8 - drift % 2, 1, 3);
        } else {
          ctx.fillRect(left + tile - 3, top + 4 + drift, 1, 4);
          ctx.fillRect(left + tile - 6, top + 8 - drift % 2, 1, 3);
        }
      }
      if (warmGlow > .01) {
        ctx.fillStyle = '#e8a968';
        for (const mark of waterMarks) {
          if ((mark.row * 3 + mark.offset) % 4 !== 0) continue;
          const left = mark.x * tile, top = mark.y * tile;
          const shimmerPhase = reduceMotion ? .5 : Math.sin(now / 900 + mark.row) * .5 + .5;
          ctx.globalAlpha = warmGlow * (.08 + shimmerPhase * .11);
          ctx.fillRect(left + 4 + Math.round(shimmerPhase * 3), top + 8 + mark.row % 3, 5, 1);
        }
      }
      for (const mark of lampReflections) {
        const left = mark.x * tile, top = mark.y * tile;
        const pulse = reduceMotion ? .5 : Math.sin(now / 780 + mark.phase) * .5 + .5;
        const glint = moonlight * (.55 + pulse * .45);
        ctx.globalAlpha = .14 + pulse * .12 + glint * .12;
        ctx.fillStyle = '#f1cf79';
        ctx.fillRect(left + 5 + Math.round(pulse * 2), top + 4, 3, 1);
        ctx.globalAlpha = .08 + pulse * .08 + glint * .09;
        ctx.fillStyle = moonlight > .01 ? '#c7e6e3' : '#f1cf79';
        ctx.fillRect(left + 7 - Math.round(pulse), top + 7, 2, 1);
      }
      if (moonlight > .01) {
        ctx.fillStyle = '#d6eee8';
        for (const mark of waterMarks) {
          if ((mark.row + mark.offset) % 3 !== 0) continue;
          const left = mark.x * tile, top = mark.y * tile;
          const phase = (shimmer * .38 + mark.offset + mark.row) % 4;
          const drift = Math.floor(phase);
          ctx.globalAlpha = moonlight * (.12 + (phase - drift) * .1);
          ctx.fillRect(left + 3 + drift, top + 10 + mark.row % 3, 3, 1);
        }
        // Sparse broken moon-path flecks give the river a second, cooler
        // highlight scale without turning the whole surface into a stripe.
        for (const mark of waterMarks) {
          if ((mark.x * 13 + mark.y * 7 + mark.row) % 11 !== 0) continue;
          const left = mark.x * tile, top = mark.y * tile;
          const phase = reduceMotion ? .5 : Math.sin(now / 1250 + mark.row * .8 + mark.offset) * .5 + .5;
          ctx.globalAlpha = moonlight * (.08 + phase * .16);
          ctx.fillStyle = '#eef3d2';
          const offset = Math.round(phase * 4);
          ctx.fillRect(left + 5 + offset, top + 5 + mark.row % 4, 2, 1);
          if (phase > .82) {
            ctx.globalAlpha *= .65;
            ctx.fillRect(left + 7 + offset, top + 6 + mark.row % 4, 1, 1);
          }
        }
      }
      // A translucent shallow-water shelf softens the hard land/water seam.
      // Keep it inside the water tile so paths, bridge planks, and bank props
      // retain their existing silhouettes; sparse segments avoid a solid stripe.
      const shallowWarmth = warmGlow * .18;
      for (const mark of shoreMarks) {
        if ((mark.x * 23 + mark.y * 11 + mark.phase) % 3 === 0) continue;
        const left = mark.x * tile, top = mark.y * tile;
        const lap = reduceMotion ? 0 : Math.round(Math.sin(now / 720 + mark.phase) * 1);
        const lapGlow = reduceMotion ? .08 : .05 + (Math.sin(now / 720 + mark.phase) + 1) * .035;
        ctx.globalAlpha = .24 + shallowWarmth;
        ctx.fillStyle = shallowWarmth > .03 ? '#9ebc91' : '#8db7a7';
        if (mark.side === 'left') ctx.fillRect(left + 2, top + 3 + mark.phase % 5, 2, 5);
        else if (mark.side === 'right') ctx.fillRect(left + tile - 4, top + 3 + mark.phase % 5, 2, 5);
        else if (mark.side === 'top') ctx.fillRect(left + 3 + mark.phase % 5, top + 2, 5, 2);
        else ctx.fillRect(left + 3 + mark.phase % 5, top + tile - 4, 5, 2);
        // A few moving, one-pixel waterline glints suggest a soft lap against
        // the bank. Keep them inside water and off bridge tiles so navigation
        // geometry and the authored shoreline stay unchanged.
        if ((mark.phase + mark.x + mark.y) % 4 === 0) {
          ctx.globalAlpha = lapGlow;
          ctx.fillStyle = warmGlow > .01 ? '#f0d39a' : moonlight > .01 ? '#d1e6dc' : '#d7eee0';
          if (mark.side === 'left') ctx.fillRect(left + 1 + lap, top + 5 + mark.phase % 4, 1, 2);
          else if (mark.side === 'right') ctx.fillRect(left + tile - 2 - lap, top + 5 + mark.phase % 4, 1, 2);
          else if (mark.side === 'top') ctx.fillRect(left + 5 + mark.phase % 4, top + 1 + lap, 2, 1);
          else ctx.fillRect(left + 5 + mark.phase % 4, top + tile - 2 - lap, 2, 1);
        }
      }
      // A muted inner-bank contour adds depth between the grass and water. It
      // stays one pixel inside the water tile, leaving bridge tiles untouched.
      ctx.globalAlpha = .48;
      ctx.fillStyle = '#3f7775';
      for (const mark of shoreMarks) {
        const left = mark.x * tile, top = mark.y * tile;
        if (mark.side === 'left') ctx.fillRect(left + 1, top + 2, 1, 12);
        else if (mark.side === 'right') ctx.fillRect(left + tile - 2, top + 2, 1, 12);
        else if (mark.side === 'top') ctx.fillRect(left + 2, top + 1, 12, 1);
        else ctx.fillRect(left + 2, top + tile - 2, 12, 1);
      }
      // A few warm, low-contrast stones break up long stretches of uniform
      // shoreline. Each cluster straddles the grass edge without altering tiles.
      const pebbleColors = ['#b7a77a', '#d0bd8b', '#8d9870'];
      ctx.globalAlpha = .72;
      for (const mark of bankPebbles) {
        const left = mark.x * tile, top = mark.y * tile;
        ctx.fillStyle = pebbleColors[mark.tint];
        if (mark.side === 'left') {
          ctx.fillRect(left - 2, top + 5, 2, 2); ctx.fillRect(left - 4, top + 8, 2, 1);
        } else if (mark.side === 'right') {
          ctx.fillRect(left + tile, top + 6, 2, 2); ctx.fillRect(left + tile + 2, top + 9, 2, 1);
        } else if (mark.side === 'top') {
          ctx.fillRect(left + 5, top - 2, 2, 2); ctx.fillRect(left + 9, top - 4, 2, 2);
        } else {
          ctx.fillRect(left + 6, top + tile, 2, 2); ctx.fillRect(left + 10, top + tile + 2, 2, 1);
        }
      }
      // Sparse riverbank sedges give the shore a soft, readable transition.
      // Place them only on ordinary grass, away from routes and destinations;
      // the tiny wind shift is decorative and respects reduced-motion settings.
      const breeze = reduceMotion ? 0 : Math.round(Math.sin(now / 850) * 1.25);
      ctx.globalAlpha = .72;
      for (const mark of shoreMarks) {
        if ((mark.x * 19 + mark.y * 13 + mark.phase) % 5 !== 0) continue;
        const dx = mark.side === 'left' ? -1 : mark.side === 'right' ? 1 : 0;
        const dy = mark.side === 'top' ? -1 : mark.side === 'bottom' ? 1 : 0;
        const bankX = mark.x + dx, bankY = mark.y + dy;
        const bankCode = canonicalTile(map.tiles?.[bankY]?.[bankX]);
        if (!['g', 'G'].includes(bankCode) || isRoad(bankX + .5, bankY + .5)
          || nearBuilding(bankX, bankY) || nearAnchor(bankX, bankY) || isHomeLand(bankX, bankY)) continue;
        const left = bankX * tile, top = bankY * tile;
        ctx.fillStyle = '#587b4d';
        if (mark.side === 'left' || mark.side === 'right') {
          const edge = mark.side === 'left' ? tile - 4 : 2;
          ctx.fillRect(left + edge, top + 6, 1, 5);
          ctx.fillRect(left + edge + breeze, top + 5, 1, 3);
          ctx.fillStyle = '#a0a967';
          ctx.fillRect(left + edge + 1 + breeze, top + 7, 1, 3);
        } else {
          const edge = mark.side === 'top' ? tile - 4 : 2;
          ctx.fillRect(left + 6, top + edge, 1, 5);
          ctx.fillRect(left + 5, top + edge + breeze, 1, 3);
          ctx.fillStyle = '#a0a967';
          ctx.fillRect(left + 7, top + edge + 1 + breeze, 1, 3);
        }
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
        if (mark.side === 'left') ctx.fillRect(left + 2, top + 4 + wave, 2, 8);
        else if (mark.side === 'right') ctx.fillRect(left + tile - 4, top + 4 + wave, 2, 8);
        else if (mark.side === 'top') ctx.fillRect(left + 4 + wave, top + 2, 8, 2);
        else ctx.fillRect(left + 4 + wave, top + tile - 4, 8, 2);
      }
      ctx.restore();
    }
    function drawGrassBreeze(now = elapsed) {
      if (!grassBreezeMarks.length) return;
      ctx.save();
      for (const mark of grassBreezeMarks) {
        const sway = reduceMotion ? 0 : Math.round(Math.sin(now / 720 + mark.phase) * 1.2);
        const x = mark.x * tile, y = mark.y * tile;
        ctx.globalAlpha = .68;
        ctx.fillStyle = '#557a4b';
        ctx.fillRect(x + 5, y + 9, 1, 4);
        ctx.fillRect(x + 8, y + 10, 1, 3);
        ctx.fillStyle = '#92a965';
        ctx.fillRect(x + 4 + sway, y + 8, 3, 1);
        ctx.fillRect(x + 7 + sway, y + 9, 3, 1);
        // A tiny detached glint trails the tuft's bend, suggesting a soft gust
        // across the clearing without expanding the grass tile's visual bounds.
        ctx.globalAlpha = .34;
        ctx.fillStyle = '#cbd48d';
        ctx.fillRect(x + 10 + sway, y + 8 + (sway > 0 ? 1 : 0), 1, 1);
        ctx.globalAlpha = .42;
        ctx.fillStyle = '#c5c887';
        ctx.fillRect(x + 6 + sway, y + 7, 1, 1);
      }
      ctx.restore();
    }
    function drawMeadowShade(now = elapsed) {
      if (!meadowShadeMarks.length) return;
      ctx.save();
      for (const mark of meadowShadeMarks) {
        const pulse = reduceMotion ? 0 : Math.sin(now / 1900 + mark.phase) * .025;
        const x = mark.x * tile, y = mark.y * tile;
        ctx.globalAlpha = .12 + pulse;
        ctx.fillStyle = '#405d3d';
        ctx.fillRect(x + 2, y + 12, 4, 1);
        ctx.fillRect(x + 4, y + 11, 5, 1);
        ctx.fillRect(x + 7, y + 12, 3, 1);
        ctx.globalAlpha = .08 + pulse;
        ctx.fillStyle = '#b3bd79';
        ctx.fillRect(x + 3, y + 10, 2, 1);
      }
      ctx.restore();
    }
    function drawCanopyShadows(now = elapsed) {
      if (!canopyShadeMarks.length) return;
      ctx.save();
      for (const mark of canopyShadeMarks) {
        const x = mark.x * tile, y = mark.y * tile;
        const dapple = reduceMotion ? 0 : Math.sin(now / 2400 + mark.seed) * .025;
        ctx.globalAlpha = .12 + dapple;
        ctx.fillStyle = '#344a36';
        ctx.fillRect(x + 2, y + 2, 5, 2);
        ctx.fillRect(x + 8, y + 5, 4, 2);
        ctx.fillRect(x + 4, y + 10, 6, 1);
        ctx.globalAlpha = .08 + dapple * .5;
        ctx.fillStyle = '#bac27d';
        ctx.fillRect(x + 5 + (mark.seed % 3), y + 4, 2, 1);
      }
      ctx.restore();
    }
    function drawFlowerLayer(now = elapsed) {
      if (!flowerTiles.length) return;
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const night = hour >= 20 || hour < 5;
      const breeze = reduceMotion ? 0 : Math.round(Math.sin(now / 950) * .7);
      ctx.save();
      for (const { x, y, seed } of flowerTiles) {
        const left = x * tile, top = y * tile;
        // Preserve authored flower tiles, but keep the bloom compact and clear
        // of structures, paths, and landmarks so decoration never masks access.
        if (nearBuilding(x, y) || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
        const stemX = left + 7 + seed % 3;
        const bloomY = top + 7 + seed % 3;
        ctx.globalAlpha = night ? .68 : .9;
        ctx.fillStyle = night ? '#729363' : '#557a46';
        ctx.fillRect(stemX, bloomY + 2, 1, 4);
        ctx.fillRect(stemX - 2, bloomY + 4, 2, 1);
        ctx.fillStyle = night ? '#c6b87c' : ['#f0d98a', '#e5a3a0', '#d8e4b2'][seed % 3];
        ctx.fillRect(stemX - 1 + breeze, bloomY, 3, 2);
        ctx.fillStyle = night ? '#e8d89c' : '#fff0c1';
        ctx.fillRect(stemX + breeze, bloomY, 1, 1);
      }
      ctx.restore();
    }
    function drawShoreReeds(now = elapsed) {
      if (!shoreReedMarks.length) return;
      const sway = reduceMotion ? 0 : Math.round(Math.sin(now / 780) * 1);
      ctx.save();
      for (const { x, y, seed } of shoreReedMarks) {
        const left = x * tile, top = y * tile;
        // Two short reed blades and a muted base tuft sit on open bank grass;
        // their stable sparse placement stays clear of roads and all landmarks.
        ctx.globalAlpha = .76;
        ctx.fillStyle = '#557445';
        ctx.fillRect(left + 5, top + 8, 1, 6);
        ctx.fillRect(left + 9, top + 9, 1, 5);
        ctx.fillStyle = '#789354';
        ctx.fillRect(left + 4 + sway, top + 7 + seed % 2, 3, 1);
        ctx.fillRect(left + 9 - sway, top + 8, 3, 1);
        ctx.fillStyle = '#a5a866';
        ctx.fillRect(left + 6 + sway, top + 6, 1, 1);
        ctx.fillRect(left + 10 - sway, top + 7, 1, 1);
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
      for (const { x, y } of tilledTiles) {
        const phase = seconds * .8 + x * .47 + y * .91;
        const glint = Math.round((Math.sin(phase) + 1) * .5);
        ctx.fillStyle = '#6f4936';
        ctx.fillRect(x * tile + 2, y * tile + 5, tile - 4, 2);
        ctx.fillRect(x * tile + 2, y * tile + 10, tile - 4, 2);
        ctx.fillStyle = '#b47a51';
        ctx.fillRect(x * tile + 4 + glint, y * tile + 6, 2, 1);
        ctx.fillRect(x * tile + 10 - glint, y * tile + 11, 2, 1);
      }
      // Crop tiles are distinct from the tilled soil they grow in. Draw a small
      // two-stage sprout over their static atlas cell so a mature row remains
      // readable without turning the interaction-only crop into a walkable tile.
      for (const { x, y } of cropTiles) {
        const phase = seconds * 1.4 + x * .63 + y * 1.17;
        const sway = Math.round(Math.sin(phase) * .7);
        ctx.fillStyle = '#4d7d43';
        ctx.fillRect(x * tile + 7, y * tile + 7, 2, 6);
        ctx.fillStyle = '#82ad52';
        ctx.fillRect(x * tile + 4 + sway, y * tile + 7, 4, 2);
        ctx.fillRect(x * tile + 9 + sway, y * tile + 5, 3, 2);
        if ((x + y) % 3 === 0) {
          ctx.fillStyle = '#e5c96f';
          ctx.fillRect(x * tile + 10 + sway, y * tile + 4, 2, 2);
        }
      }
      ctx.restore();
    }
    function drawTreeMotion(now) {
      if (reduceMotion || !treeTiles.length) return;
      renderTerrainLayer(now);
    }
    function drawWeather(weather, now) {
      const label = String(weather || '');
      const raining = /雨|rain|storm|暴风/i.test(label);
      const snowing = /雪|snow|blizzard/i.test(label);
      if (!raining && !snowing) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      if (raining) {
        ctx.strokeStyle = 'rgba(205, 226, 225, .58)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 72; i += 1) {
          // Keep particle coordinates continuous between animation frames; integer
          // time buckets made rain jump at a visible ~30/78 Hz cadence.
          const x = (i * 47 + seconds * 93) % (cols * tile);
          const y = (i * 71 + seconds * 234) % (rows * tile);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 5); ctx.stroke();
        }
        // A few soft impact pixels make rain read against the river as well as
        // against the sky-colored streaks. Fixed water marks keep splashes out
        // of paths, entrances, and resident hit targets.
        ctx.fillStyle = 'rgba(218, 240, 232, .56)';
        for (let i = 0; i < waterMarks.length; i += 7) {
          const mark = waterMarks[i];
          const cycle = (seconds * 1.8 + mark.offset * .23 + i * .071) % 1;
          if (cycle > .22) continue;
          const x = mark.x * tile + 8, y = mark.y * tile + 8;
          const width = cycle < .1 ? 3 : 5;
          ctx.fillRect(Math.round(x - width / 2), Math.round(y), width, 1);
          if (cycle < .055) ctx.fillRect(Math.round(x), Math.round(y - 1), 1, 1);
        }
        // Rain darkens occasional open-grass patches and leaves a cool, broken
        // highlight. Static tile anchors prevent the wet sheen from flickering
        // across paths, building entrances, or resident interaction targets.
        for (const mark of rainPuddleMarks) {
          const x = mark.x * tile, y = mark.y * tile;
          const pulse = reduceMotion ? .5 : Math.sin(seconds * .8 + mark.phase) * .5 + .5;
          ctx.globalAlpha = .07 + pulse * .035;
          ctx.fillStyle = '#315e55';
          ctx.fillRect(x + 4, y + 10, 8, 2);
          ctx.globalAlpha = .06 + pulse * .05;
          ctx.fillStyle = '#c3ded1';
          ctx.fillRect(x + 6 + Math.round(pulse * 2), y + 10, 3, 1);
          if (mark.phase % 3 === 0) ctx.fillRect(x + 10 - Math.round(pulse), y + 8, 1, 1);
        }
        // Eaves shed a few rain drops onto the ground beside each building.
        // Fixed roof-edge anchors and short, low-opacity drops add weather depth
        // without covering doors, road approaches, silhouettes, or hit targets.
        for (const item of map.buildings || []) {
          const eaves = [
            { x: (item.x + 1) * tile + 2, y: (item.y + item.h) * tile + 1, phase: 0 },
            { x: (item.x + item.w - 1) * tile - 2, y: (item.y + item.h) * tile + 1, phase: .47 },
          ];
          for (let index = 0; index < eaves.length; index += 1) {
            const eave = eaves[index];
            const cycle = (seconds * 1.35 + eave.phase + index * .19) % 1;
            const dropY = eave.y + Math.round(cycle * 6);
            ctx.globalAlpha = .22 + (1 - cycle) * .22;
            ctx.fillStyle = '#b9e1dc';
            ctx.fillRect(eave.x, dropY, 1, 2);
            if (cycle > .82) {
              ctx.globalAlpha = .2 * (1 - cycle) / .18;
              ctx.fillRect(eave.x - 1, eave.y + 7, 3, 1);
            }
          }
        }
      } else {
        ctx.fillStyle = 'rgba(255, 250, 224, .78)';
        for (let i = 0; i < 42; i += 1) {
          const drift = Math.sin(seconds * .7 + i * 1.9) * 3;
          const x = (i * 83 + drift + cols * tile) % (cols * tile);
          const y = (i * 53 + seconds * (8 + i % 5)) % (rows * tile);
          ctx.fillRect(Math.round(x), Math.round(y), i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
        }
      }
      ctx.restore();
    }
    function drawCloudShadows(now = elapsed) {
      if (!cloudShadeMarks.length) return;
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const daylight = hour >= 6 && hour < 19
        ? Math.sin(Math.PI * clamp((hour - 6) / 13, 0, 1)) : 0;
      if (daylight < .03) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      ctx.fillStyle = '#294638';
      for (const mark of cloudShadeMarks) {
        const drift = reduceMotion ? 0 : Math.sin(seconds * .16 + mark.phase) * 2;
        const pulse = .035 + (Math.sin(seconds * .11 + mark.phase * .7) * .5 + .5) * .025;
        ctx.globalAlpha = daylight * pulse;
        const left = mark.x * tile + 3 + Math.round(drift);
        const top = mark.y * tile + 10;
        ctx.fillRect(left, top, 5, 2);
        ctx.fillRect(left + 3, top - 1, 4, 1);
        ctx.fillRect(left + 7, top, 3, 1);
      }
      ctx.restore();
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
      // A few distant bird silhouettes add a separate sky-depth cue. Keep them
      // tiny, slow, and above the main town landmarks; reduced motion freezes
      // their drift without changing any map entities or interaction geometry.
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const daylight = hour >= 6 && hour < 19 ? 1 : 0;
      if (daylight) {
        ctx.globalAlpha = .22;
        ctx.fillStyle = '#465b49';
        for (let i = 0; i < 3; i += 1) {
          const travel = reduceMotion ? i * 37 : seconds * (5 + i * .7) + i * 97;
          const x = (travel % (cols * tile + 24)) - 12;
          const y = 28 + i * 13 + Math.sin(seconds * .35 + i * 2) * (reduceMotion ? 0 : 2);
          const px = Math.round(x), py = Math.round(y);
          ctx.fillRect(px, py, 3, 1);
          ctx.fillRect(px + 3, py + 1, 2, 1);
          ctx.fillRect(px + 5, py, 3, 1);
        }
      }
      ctx.restore();

      const fountain = anchors.square;
      if (fountain) {
        const x = fountain.x * tile, y = fountain.y * tile - 4;
        const pulse = reduceMotion ? 0 : Math.sin(seconds * 3.2) * .5 + .5;
        ctx.save();
        // Ground the square fountain with a compact stepped stone plinth and
        // offset contact shadow. Keep the footprint within its existing basin.
        ctx.fillStyle = '#354735'; ctx.globalAlpha = .2; ctx.fillRect(x - 14, y + 8, 28, 3);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#6c7166'; ctx.fillRect(x - 14, y - 4, 28, 13);
        ctx.fillStyle = '#a3a58d'; ctx.fillRect(x - 12, y - 3, 24, 10);
        ctx.fillStyle = '#d3d0ad'; ctx.fillRect(x - 9, y - 2, 18, 1);
        ctx.fillStyle = '#777d70'; ctx.fillRect(x - 11, y + 6, 22, 2);
        ctx.fillStyle = '#75b6b5'; ctx.fillRect(x - 7, y + 1, 14, 3);
        // Tiny broken highlights travel across the existing basin as fountain
        // ripples; keep them inside the plinth so the water reads as moving,
        // without changing its footprint or the square's interaction targets.
        ctx.fillStyle = '#c3e3cf';
        ctx.globalAlpha = reduceMotion ? .48 : .28 + pulse * .24;
        const rippleOffset = reduceMotion ? 0 : Math.round((seconds * 8) % 4);
        ctx.fillRect(x - 5 + rippleOffset, y + 2, 3, 1);
        ctx.fillRect(x + 2 - rippleOffset, y + 3, 3, 1);
        ctx.fillStyle = '#d5eee0';
        ctx.globalAlpha = 1;
        ctx.fillRect(x - 1, y - 8 - Math.round(pulse * 2), 2, 5);
        ctx.fillRect(x - 5, y - 5 - Math.round(pulse), 2, 3);
        ctx.fillRect(x + 3, y - 5 - Math.round(pulse), 2, 3);
        ctx.restore();
      }
    }
    function drawGoldenHourGround(now = elapsed) {
      if (!goldenHourMarks.length) return;
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const dawn = hour >= 5 && hour < 9 ? Math.sin(clamp((hour - 5) / 4, 0, 1) * Math.PI) : 0;
      const dusk = hour >= 16 && hour < 20 ? Math.sin(clamp((hour - 16) / 4, 0, 1) * Math.PI) : 0;
      const warmth = Math.max(dawn, dusk);
      if (warmth <= .01) return;
      ctx.save();
      ctx.fillStyle = '#f3c879';
      for (const mark of goldenHourMarks) {
        const left = mark.x * tile, top = mark.y * tile;
        const pulse = reduceMotion ? .5 : .5 + .5 * Math.sin(now / 1900 + mark.phase);
        ctx.globalAlpha = warmth * (.12 + pulse * .11);
        // Broken, inset flecks suggest low sun catching the meadow without
        // tinting complete tiles or obscuring routes and scene silhouettes.
        ctx.fillRect(left + 4 + mark.phase % 4, top + 5 + mark.phase % 3, 3, 1);
        if ((mark.phase % 3) === 0) ctx.fillRect(left + 10, top + 10, 2, 1);
      }
      ctx.restore();
    }

    function drawSeasonalGround(now = elapsed) {
      if (!seasonalGroundMarks.length) return;
      const season = String(state?.season || '').toLowerCase();
      if (!['spring', 'summer', 'autumn', 'winter', '春', '夏', '秋', '冬'].includes(season)) return;
      const normalized = ({ 春: 'spring', 夏: 'summer', 秋: 'autumn', 冬: 'winter' })[season] || season;
      const pulse = reduceMotion ? .5 : .5 + .5 * Math.sin(now / 1800);
      ctx.save();
      for (const mark of seasonalGroundMarks) {
        const left = mark.x * tile, top = mark.y * tile;
        const sway = reduceMotion ? 0 : Math.round(Math.sin(now / 1250 + mark.phase) * .6);
        if (normalized === 'spring') {
          ctx.globalAlpha = .42 + pulse * .12;
          ctx.fillStyle = '#6d9854';
          ctx.fillRect(left + 7, top + 8, 1, 4);
          ctx.fillStyle = mark.phase % 2 ? '#e3a0a8' : '#f0c783';
          ctx.fillRect(left + 5 + sway, top + 7, 3, 2);
          ctx.fillStyle = '#fff0bd'; ctx.fillRect(left + 6 + sway, top + 7, 1, 1);
        } else if (normalized === 'summer') {
          ctx.globalAlpha = .28 + pulse * .1;
          ctx.fillStyle = '#d0cf78';
          ctx.fillRect(left + 4 + sway, top + 6, 1, 5);
          ctx.fillRect(left + 9 - sway, top + 7, 1, 4);
          ctx.fillStyle = '#96b85b';
          ctx.fillRect(left + 3 + sway, top + 7, 3, 1);
          ctx.fillRect(left + 8 - sway, top + 8, 3, 1);
        } else if (normalized === 'autumn') {
          ctx.globalAlpha = .48 + pulse * .1;
          ctx.fillStyle = mark.phase % 3 === 0 ? '#d48151' : '#c39a56';
          ctx.fillRect(left + 4 + sway, top + 10, 3, 2);
          ctx.fillRect(left + 9 - sway, top + 7, 2, 2);
          ctx.fillStyle = '#e0b36a'; ctx.fillRect(left + 6 + sway, top + 9, 1, 1);
          // A loose leaf drifts only within its reserved meadow tile, so it
          // adds seasonal motion without crossing paths or interactive targets.
          const drift = reduceMotion ? 0 : Math.floor((now / 145) % 8);
          ctx.globalAlpha = .38 + pulse * .12;
          ctx.fillStyle = mark.phase % 2 ? '#c97c4b' : '#e0ad59';
          ctx.fillRect(left + 3 + (mark.phase % 5) + drift % 3, top + 3 + (drift + mark.phase) % 9, 2, 1);
        } else {
          ctx.globalAlpha = .32 + pulse * .08;
          ctx.fillStyle = '#dce8d6';
          ctx.fillRect(left + 3, top + 11, 5, 1);
          ctx.fillRect(left + 8, top + 9, 4, 1);
          ctx.fillStyle = '#f4f2d9'; ctx.fillRect(left + 5, top + 10, 2, 1);
          // Cold glints meander gently over clear meadow cells; they remain
          // clipped to each cell and become still under reduced-motion settings.
          const drift = reduceMotion ? 0 : Math.floor((now / 230) % 10);
          ctx.globalAlpha = .3 + pulse * .14;
          ctx.fillStyle = '#f8f5de';
          ctx.fillRect(left + 2 + (drift + mark.phase) % 12, top + 2 + (mark.phase % 9), 1, 1);
        }
      }
      ctx.restore();
    }

    function drawSeasonalCanopy(now = elapsed) {
      if (!treeTiles.length) return;
      const season = String(state?.season || '').toLowerCase();
      if (!['spring', 'autumn', 'winter', '春', '秋', '冬'].includes(season)) return;
      const normalized = ({ 春: 'spring', 秋: 'autumn', 冬: 'winter' })[season] || season;
      const pulse = reduceMotion ? .5 : .5 + .5 * Math.sin(now / 2100);
      ctx.save();
      for (const { x, y } of treeTiles) {
        const seed = (x * 17 + y * 31) % 5;
        if (seed > 2) continue;
        const left = x * tile, top = y * tile;
        ctx.globalAlpha = normalized === 'winter' ? .24 + pulse * .08 : .32 + pulse * .1;
        ctx.fillStyle = normalized === 'spring'
          ? (seed % 2 ? '#f0b2b0' : '#f5d28c')
          : normalized === 'autumn'
            ? (seed % 2 ? '#d58a50' : '#d7ad62')
            : '#d7e7df';
        // Tiny crown flecks add seasonal read without changing tree silhouettes,
        // collision, or the neighboring tile where residents may walk.
        ctx.fillRect(left + 4 + seed, top + 1 + seed % 2, 2, 1);
        ctx.fillRect(left + 9 - seed % 2, top + 5, 1, 1);
        // A restrained inner-rim tint gives the existing crown a layered edge
        // in side light; keep every pixel strictly inside the canopy tile.
        const rim = normalized === 'spring'
          ? (seed % 2 ? '#8eaa63' : '#a9bd70')
          : normalized === 'autumn'
            ? (seed % 2 ? '#9a603d' : '#b77a43')
            : '#8da99f';
        ctx.globalAlpha = normalized === 'winter' ? .2 : .27;
        ctx.fillStyle = rim;
        ctx.fillRect(left + 3, top + 10, 4 + seed % 2, 1);
        ctx.fillRect(left + 9, top + 9 + seed % 2, 3, 1);
      }
      ctx.restore();
    }

    function drawMorningDew(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const morning = hour >= 5 ? 1 - clamp((hour - 5) / 4, 0, 1) : hour < 3 ? 0 : clamp((hour - 3) / 2, 0, 1);
      if (morning <= .01 || !dewMarks.length) return;
      ctx.save();
      for (const mark of dewMarks) {
        const x = mark.x * tile + (mark.side ? 10 : 4);
        const y = mark.y * tile + (mark.side ? 7 : 11);
        const pulse = reduceMotion ? .5 : Math.sin(now / 1050 + mark.x * .71 + mark.y * .53) * .5 + .5;
        ctx.globalAlpha = morning * (.28 + pulse * .22);
        ctx.fillStyle = '#a9c9a0';
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.globalAlpha = morning * (.48 + pulse * .34);
        ctx.fillStyle = '#e3e9bb';
        ctx.fillRect(x, y, 1, 1);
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
        const phase = reduceMotion ? 0 : Math.sin(now / 1250 + x * .71 + y * .43) * .035;
        const glow = dusk * (.85 + phase);
        ctx.globalAlpha = glow;
        // Give each lamp a small stepped foot and a side arm so its warm pool
        // reads as light cast by a fixture, not a floating rectangle. These
        // marks stay inside the existing decorative tile and never affect hits.
        ctx.fillStyle = '#594733'; ctx.fillRect(x * tile - 1, y * tile + 7, 5, 2);
        ctx.fillStyle = '#796044'; ctx.fillRect(x * tile, y * tile + 6, 3, 1);
        ctx.fillStyle = '#594733'; ctx.fillRect(x * tile, y * tile - 8, 2, 10);
        ctx.fillRect(x * tile + 1, y * tile - 9, 4, 1);
        ctx.fillStyle = '#edc96c'; ctx.fillRect(x * tile - 2, y * tile - 11, 7, 3);
        ctx.fillStyle = '#fff0ad'; ctx.fillRect(x * tile, y * tile - 10, 2, 1);
        ctx.globalAlpha = dusk * (.13 + phase * .4);
        ctx.fillStyle = '#ffd66f'; ctx.fillRect(x * tile - 7, y * tile - 15, 16, 14);
        // A stepped pool at the lamp's feet connects the lantern to the path;
        // keep it low-contrast so nearby sprites and terrain remain readable.
        ctx.globalAlpha = dusk * (.11 + phase * .35);
        ctx.fillStyle = '#f1c96f';
        ctx.fillRect(x * tile - 4, y * tile + 8, 10, 2);
        ctx.globalAlpha = dusk * (.07 + phase * .25);
        ctx.fillRect(x * tile - 7, y * tile + 10, 16, 2);
        // A couple of broken amber flecks carry the lamp spill onto nearby
        // walkable ground. Keep them on clear grass or road and away from
        // doors, landmarks, and home plots so light never muddies navigation.
        const spillTiles = [[x - 1, y], [x + 1, y], [x, y + 1]];
        for (let index = 0; index < spillTiles.length; index += 1) {
          const [spillX, spillY] = spillTiles[index];
          const spillCode = canonicalTile(map.tiles?.[spillY]?.[spillX]);
          if (!['D', 'g', 'G'].includes(spillCode) || isHomeLand(spillX, spillY)
            || nearBuilding(spillX, spillY) || nearAnchor(spillX, spillY)) continue;
          if ((spillX * 11 + spillY * 7 + index) % 2 !== 0) continue;
          ctx.globalAlpha = dusk * (.09 + phase * .12);
          ctx.fillStyle = '#f1c96f';
          ctx.fillRect(spillX * tile + 5 + index, spillY * tile + 8, 3, 1);
          ctx.fillRect(spillX * tile + 8 + index, spillY * tile + 9, 2, 1);
        }
      }
      ctx.restore();
    }
    function drawFireflies(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const night = hour >= 18 ? clamp((hour - 18) / 2, 0, 1)
        : hour < 5 ? 1 : hour < 7 ? 1 - clamp((hour - 5) / 2, 0, 1) : 0;
      if (night <= .01) return;
      ctx.save();
      for (let i = 0; i < 10; i += 1) {
        const x = 4 + (i * 17 + 5) % Math.max(1, cols - 8);
        const y = 3 + (i * 11 + 7) % Math.max(1, rows - 6);
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        if (!['g', 'G'].includes(code) || isHomeLand(x, y) || nearBuilding(x, y)
          || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
        const phase = i * 1.91;
        const pulse = reduceMotion ? .7 : .45 + (Math.sin(now / (680 + i % 3 * 170) + phase) + 1) * .275;
        const px = x * tile + 5 + (i * 7) % 7;
        const py = y * tile + 4 + (i * 5) % 7;
        ctx.globalAlpha = night * pulse * .2;
        ctx.fillStyle = '#cde98a';
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.globalAlpha = night * pulse * .8;
        ctx.fillRect(px, py, 1, 1);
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
    function drawActivityVisual(resident, point, walking, forcedActivity = null, forcedAction = null, direction = 'down') {
      if (walking) return;
      const action = forcedAction || activityKey(resident.action);
      const activity = forcedActivity || activityKey(resident.activity || action);
      const phase = reduceMotion ? 0 : elapsed / 360 + residentPhase(resident.id) * Math.PI * 2;
      const pulse = Math.sin(phase) * 0.5 + 0.5;
      const lift = Math.round(pulse * 2);
      const swing = Math.sin(phase * 1.7);
      ctx.save();
      // Action props are authored from the resident's right hand. Mirror the
      // complete prop pass for left-facing residents so fishing rods, tools and
      // held items stay on the visible leading side instead of pointing behind
      // the character. This keeps the motion phase untouched and therefore does
      // not introduce a direction-dependent speed or timing jump.
      if (direction === 'left') {
        ctx.translate(point.x, 0);
        ctx.scale(-1, 1);
        ctx.translate(-point.x, 0);
      }
      ctx.fillStyle = '#f3dc91';
      if (/fish|钓|捕鱼|观察水流|修补渔网/.test(activity)) {
        const rodTipX = point.x + 11 + Math.round(swing * 2);
        const rodTipY = point.y - 10 - lift;
        ctx.strokeStyle = '#d8e8d2'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(point.x + 5, point.y - 2); ctx.lineTo(rodTipX, rodTipY); ctx.stroke();
        ctx.fillStyle = '#f1c46d'; ctx.fillRect(rodTipX - 1, rodTipY, 3, 2);
        ctx.fillStyle = '#b9e4d1'; ctx.fillRect(point.x + 10 + Math.round(swing * 2), point.y + 2 + Math.round(pulse * 2), 3, 1);
      } else if (/min(e|ing)|ore|采矿|挖矿/.test(activity)) {
        const pickX = point.x + 8 + Math.round(swing * 2);
        const pickY = point.y - 9 - lift;
        ctx.strokeStyle = '#9b6a48'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(point.x + 4, point.y - 1); ctx.lineTo(pickX, pickY); ctx.stroke();
        ctx.strokeStyle = '#d8e2c0'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pickX - 4, pickY + 1); ctx.lineTo(pickX + 4, pickY - 1); ctx.stroke();
        ctx.fillStyle = '#88b6a4'; ctx.fillRect(point.x - 9, point.y + 1, 3, 3);
      } else if (/gather|forage|采集|采摘|harvest|收/.test(activity)) {
        ctx.fillStyle = '#9b6a48'; ctx.fillRect(point.x + 5, point.y - 2 - lift, 2, 7);
        ctx.fillStyle = '#d76f62'; ctx.fillRect(point.x + 7 + Math.round(swing), point.y - 6 - lift, 3, 3);
        ctx.fillStyle = '#7ca653'; ctx.fillRect(point.x + 8, point.y - 3 - lift, 2, 3);
        ctx.fillStyle = '#e6c875'; ctx.fillRect(point.x - 8, point.y + 3, 5, 2);
      } else if (/craft|build|制作|合成|建造|修理|打磨|整理工具/.test(activity)) {
        ctx.fillStyle = '#b77b4f'; ctx.fillRect(point.x + 6, point.y - 4 - lift, 2, 8);
        ctx.fillStyle = '#d6a45d'; ctx.fillRect(point.x + 8 + Math.round(swing), point.y - 6 - lift, 5, 4);
        ctx.fillStyle = '#e4d198'; ctx.fillRect(point.x + 9 + Math.round(swing), point.y - 5 - lift, 2, 2);
      } else if (/cook|烘焙|做饭|烹饪|准备明日食材|招待客人|清洁烤炉|喝咖啡|尝试新品|吃点东西/.test(activity)) {
        ctx.fillStyle = '#d6a55a'; ctx.fillRect(point.x + 6, point.y - 2 - lift, 5, 4);
        ctx.fillStyle = '#fff0bd'; ctx.fillRect(point.x + 7, point.y - 5 - lift, 3, 2);
        ctx.fillStyle = '#d8e8d2'; ctx.fillRect(point.x + 10, point.y - 8 - lift, 2, 3);
      } else if (/read|study|阅读|学习|读报|整理书架|查找资料|给人推荐书|备课学习|画画做题|阅读来信/.test(activity)) {
        ctx.fillStyle = '#e7d39a'; ctx.fillRect(point.x + 4, point.y - 3 - lift, 7, 5);
        ctx.fillStyle = '#8a6a4c'; ctx.fillRect(point.x + 7, point.y - 3 - lift, 1, 5);
      } else if (/water|浇水|照料花草/.test(activity)) {
        ctx.fillStyle = '#79a9b2'; ctx.fillRect(point.x + 5, point.y - 3 - lift, 5, 4);
        ctx.fillStyle = '#d0ece4'; ctx.fillRect(point.x + 10, point.y - 1 - lift, 3, 1);
        ctx.fillRect(point.x + 12, point.y + 1 - lift, 2, 1);
      } else if (/plant|farm|种|浇|harvest|收/.test(activity)) {
        ctx.fillStyle = '#86b95c'; ctx.fillRect(point.x + 6, point.y - 4 - lift, 2, 5);
        ctx.fillStyle = '#d9bd6e'; ctx.fillRect(point.x + 4, point.y - 1, 6, 2);
        ctx.fillStyle = '#5f4931';
        ctx.fillRect(point.x - 7 + Math.round(swing * 2), point.y - 1 - lift, 2, 6);
        ctx.fillRect(point.x - 9 + Math.round(swing * 2), point.y + 3 - lift, 5, 2);
      } else if (/wood|tree|砍|木/.test(activity)) {
        const axeX = point.x + 7 + Math.round(swing * 3);
        const axeY = point.y - 5 - lift;
        ctx.fillStyle = '#b77b4f'; ctx.fillRect(point.x + 5, point.y - 4, 2, 7);
        ctx.fillStyle = '#d8e2c0'; ctx.fillRect(axeX, axeY, 3, 2);
        ctx.fillStyle = '#9a7049'; ctx.fillRect(axeX + 1, axeY + 2, 1, 4);
      } else if (/talk|chat|聊|conversation|接待居民|和邻居闲聊|找人聊天/.test(activity) || action === 'talk') {
        ctx.fillStyle = '#fff1b8'; ctx.fillRect(point.x + 5, point.y - 12 - lift, 2, 2);
        ctx.fillRect(point.x + 9, point.y - 15 - lift, 2, 2);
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
      // A compact ground shadow anchors the trunk without changing its tile hitbox.
      ctx.fillStyle = '#4b6841'; ctx.fillRect(x + 3, y + 12, 10, 2);
      ctx.fillStyle = '#554332'; ctx.fillRect(x + tile / 2 - 2, y + tile / 2, 4, 9);
      ctx.fillStyle = '#806044'; ctx.fillRect(x + tile / 2 - 1, y + tile / 2 + 1, 1, 6);
      // A few inset bark pixels add a vertical grain cue while staying wholly
      // within the existing trunk, so neither its silhouette nor tile footprint changes.
      ctx.fillStyle = variant % 2 ? '#392f29' : '#46352b';
      ctx.fillRect(x + tile / 2 - 2, y + tile / 2 + 2, 1, 2);
      ctx.fillRect(x + tile / 2 + 1, y + tile / 2 + 6, 1, 2);
      ctx.fillStyle = '#9a704b';
      ctx.fillRect(x + tile / 2 - 1, y + tile / 2 + 3, 1, 2);
      // Two muted root pixels bridge the trunk into its ground shadow, without
      // widening the canopy or changing the tree tile's collision footprint.
      ctx.fillStyle = '#554332';
      ctx.fillRect(x + 4, y + 12, 2, 1); ctx.fillRect(x + 10, y + 12, 2, 1);
      // A few moss flecks settle at the shaded trunk foot, entirely inside the
      // tree tile and below the canopy so the established silhouette stays crisp.
      ctx.fillStyle = variant === 2 ? '#78904f' : '#6e8950';
      ctx.fillRect(x + 6, y + 13, 2, 1);
      if (variant !== 1) ctx.fillRect(x + 9, y + 14, 1, 1);
      ctx.fillStyle = variant ? '#8a9a58' : '#839653';
      ctx.fillRect(x + 7 + (variant % 2), y + 14, 1, 1);
      ctx.fillStyle = variant ? '#35633d' : '#427746'; ctx.fillRect(x + 2, y + 1, 12, 9);
      // Offset side clusters break the square canopy into a stepped pixel crown;
      // the darker lower band still keeps the trunk and foliage readable.
      ctx.fillStyle = variant ? '#2e5738' : '#385f3d';
      ctx.fillRect(x + 1, y + 4, 3, 4); ctx.fillRect(x + 12, y + 3, 3, 5);
      ctx.fillStyle = variant ? '#52874a' : '#61944e'; ctx.fillRect(x + 4, y - 2, 8, 7);
      ctx.fillStyle = variant ? '#447b45' : '#568849';
      ctx.fillRect(x + 3, y + 2, 2, 3); ctx.fillRect(x + 11, y + 1, 2, 4);
      ctx.fillStyle = '#82a958'; ctx.fillRect(x + 6, y, 3, 2);
      ctx.fillStyle = '#6d9b50'; ctx.fillRect(x + 3, y + 5, 2, 2);
      // Small, deterministic leaf clusters break up the broad canopy fills.
      // Keep them inside the existing crown so the tree's footprint and hitbox
      // remain exactly the same; variants give the scattered map trees distinct
      // foliage without adding another tree or changing the layout.
      const clusters = variant % 2
        ? [[5, 3], [10, 5], [7, 7]]
        : [[4, 6], [9, 3], [11, 7]];
      for (const [leafX, leafY] of clusters) {
        ctx.fillStyle = variant === 2 ? '#75a253' : '#78a456';
        ctx.fillRect(x + leafX, y + leafY, 2, 1);
        ctx.fillStyle = variant === 1 ? '#a0b967' : '#91b35f';
        ctx.fillRect(x + leafX + (leafY % 2), y + leafY - 1, 1, 1);
      }
    }
    function drawBuildingShadow(buildingData) {
      const x = buildingData.x * tile, y = buildingData.y * tile;
      const w = buildingData.w * tile, h = buildingData.h * tile;
      // A stepped, low-opacity footprint shadow anchors buildings to the ground
      // while keeping the crisp pixel-art edges and all existing hit targets.
      ctx.save();
      ctx.fillStyle = '#263b31';
      ctx.globalAlpha = .2;
      ctx.fillRect(x + 3, y + 5, w, h);
      ctx.globalAlpha = .12;
      ctx.fillRect(x + 7, y + h + 2, Math.max(0, w - 2), 3);
      ctx.fillRect(x + w + 2, y + 9, 3, Math.max(0, h - 4));
      ctx.restore();
    }
    function building(buildingData) {
      const x = buildingData.x * tile, y = buildingData.y * tile, w = buildingData.w * tile, h = buildingData.h * tile;
      const id = String(buildingData.id || '');
      const doorData = buildingData.door && typeof buildingData.door === 'object' ? buildingData.door : null;
      ctx.fillStyle = '#604a38'; ctx.fillRect(x + 2, y + 8, w, h);
      ctx.fillStyle = buildingData.wall || '#d4bd83'; ctx.fillRect(x, y + 5, w, h - 5);
      // A compact foundation lip separates walls from grass while keeping the
      // footprint/collision identical. The inset highlights give broad walls a
      // little masonry depth without competing with their location-specific art.
      ctx.fillStyle = '#a88c61'; ctx.fillRect(x + 1, y + h - 3, w - 2, 2);
      // Short offset joints and a few pale stone faces articulate the exposed
      // foundation course. Keep the marks in the existing bottom wall band;
      // doors, footprint, collision, and landmark hit geometry stay unchanged.
      ctx.save();
      ctx.globalAlpha = .34;
      ctx.fillStyle = '#725b43';
      for (let jointX = x + 9; jointX < x + w - 5; jointX += 13) {
        ctx.fillRect(jointX, y + h - 3, 1, 2);
        if (jointX + 6 < x + w - 2) ctx.fillRect(jointX + 6, y + h - 2, 1, 1);
      }
      ctx.globalAlpha = .28;
      ctx.fillStyle = '#e0c997';
      for (let faceX = x + 4; faceX < x + w - 7; faceX += 17) {
        if ((Math.floor(faceX / tile) + Math.floor(y / tile)) % 2 === 0) {
          ctx.fillRect(faceX, y + h - 3, 3, 1);
        }
      }
      ctx.restore();
      ctx.fillStyle = '#ead39a'; ctx.fillRect(x + 2, y + 12, 2, Math.max(3, h - 20));
      ctx.fillStyle = '#c8ae78'; ctx.fillRect(x + w - 4, y + 12, 2, Math.max(3, h - 20));
      ctx.fillStyle = buildingData.roof || '#a65d4d'; ctx.fillRect(x - 3, y, w + 6, 10);
      // A broken, darker drip edge gives the roof a layered fascia instead of
      // one uninterrupted stripe. Keep it within the established roof band.
      ctx.save();
      ctx.globalAlpha = .24;
      ctx.fillStyle = '#482e2a';
      ctx.fillRect(x + 3, y + 8, Math.max(0, w - 6), 1);
      const fasciaSeed = [...id].reduce((sum, char) => (sum + char.charCodeAt(0)) % 5, 0);
      ctx.globalAlpha = .3;
      ctx.fillStyle = '#d39a62';
      for (let fasciaX = x + 6 + fasciaSeed; fasciaX < x + w - 4; fasciaX += 17) {
        ctx.fillRect(fasciaX, y + 8, 3, 1);
      }
      ctx.restore();
      // A restrained ridge highlight and end caps give the flat roof a clearer
      // top plane at town-view scale without extending its established outline.
      ctx.fillStyle = '#f0c78a'; ctx.globalAlpha = .32;
      ctx.fillRect(x + 2, y + 1, Math.max(0, w - 4), 1);
      ctx.fillStyle = '#4d302d'; ctx.globalAlpha = .25;
      ctx.fillRect(x - 2, y + 8, 2, 2); ctx.fillRect(x + w, y + 8, 2, 2);
      ctx.globalAlpha = 1;
      // Short, low-contrast roof courses break up broad flat roofs without
      // changing the silhouette, click target, or façade details below. A
      // staggered, softer return-light row makes the texture read as roofing
      // rather than isolated scratches at the default town-view scale.
      const roofCourse = id.length % 3;
      ctx.fillStyle = '#512f2d'; ctx.globalAlpha = .2;
      for (let courseX = 3 + roofCourse * 5; courseX < w - 4; courseX += 12) {
        ctx.fillRect(x + courseX, y + 4, 5, 1);
      }
      ctx.fillStyle = '#fff0c0'; ctx.globalAlpha = .13;
      for (let courseX = 8 + roofCourse * 5; courseX < w - 5; courseX += 12) {
        ctx.fillRect(x + courseX, y + 6, 3, 1);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = .13; ctx.fillRect(x, y + 2, w, 1); ctx.globalAlpha = 1;
      ctx.fillStyle = '#734a3b'; ctx.fillRect(x - 2, y + 7, w + 4, 2);
      ctx.fillStyle = '#6b4939'; ctx.fillRect(x - 1, y + 9, w + 2, 2);
      // Subtle staggered wall courses keep the broad modern-map façades from
      // reading as flat color blocks. They stay inside the existing wall band,
      // sit beneath windows and the door, and never alter building hit targets.
      const facadeSeed = [...id].reduce((sum, char) => (sum * 17 + char.charCodeAt(0)) % 19, 3);
      ctx.save();
      ctx.globalAlpha = .16;
      ctx.fillStyle = '#795d45';
      for (let courseY = 17 + facadeSeed % 4; courseY < h - 7; courseY += 9) {
        ctx.fillRect(x + 4, y + courseY, Math.max(0, w - 8), 1);
        const joint = 7 + (facadeSeed + courseY) % 11;
        ctx.globalAlpha = .11;
        for (let jointX = x + joint; jointX < x + w - 4; jointX += 14) {
          ctx.fillRect(jointX, y + courseY + 1, 1, 3);
        }
        ctx.globalAlpha = .16;
      }
      ctx.restore();
      // Slim corner pilasters add a readable façade frame to broad wall planes.
      // Keep both strips inside the building footprint and away from windows,
      // door approaches, roads, and the location-specific silhouettes below.
      ctx.save();
      ctx.globalAlpha = .2;
      ctx.fillStyle = '#6f543f';
      for (const edgeX of [x + 4, x + w - 6]) {
        ctx.fillRect(edgeX, y + 14, 2, Math.max(0, h - 22));
      }
      ctx.globalAlpha = .19;
      ctx.fillStyle = '#f1d69a';
      ctx.fillRect(x + 6, y + 15, 1, Math.max(0, h - 24));
      ctx.fillRect(x + w - 5, y + 15, 1, Math.max(0, h - 24));
      ctx.restore();
      // A narrow rainwater downpipe carries the roof edge to the foundation.
      // Keep it inset against the outer wall, outside window/door apertures, so
      // it adds a practical façade detail without changing the footprint or hits.
      // A fine eaves gutter visually joins the roof drip edge to the existing
      // downpipe. Its shallow trough and sparse supports stay inside the wall
      // footprint, above every window and clear of the building's interaction area.
      const gutterY = y + 11;
      const gutterLeft = x + 4;
      const gutterRight = x + w - 4;
      if (gutterRight > gutterLeft + 8) {
        ctx.fillStyle = '#70543e';
        ctx.fillRect(gutterLeft, gutterY, gutterRight - gutterLeft, 1);
        ctx.fillStyle = '#d1ad75';
        ctx.globalAlpha = .62;
        ctx.fillRect(gutterLeft + 1, gutterY - 1, gutterRight - gutterLeft - 2, 1);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#806044';
        for (let supportX = gutterLeft + 7; supportX < gutterRight - 3; supportX += 22) {
          ctx.fillRect(supportX, gutterY + 1, 1, 2);
        }
      }
      const drainX = x + w - 3;
      const drainTop = y + 12;
      const drainBottom = y + h - 6;
      if (drainBottom > drainTop + 4) {
        ctx.fillStyle = '#6f5943';
        ctx.fillRect(drainX, drainTop, 2, drainBottom - drainTop);
        ctx.fillStyle = '#c6a875';
        ctx.fillRect(drainX, drainTop + 1, 1, drainBottom - drainTop - 2);
        ctx.fillStyle = '#8c6949';
        ctx.fillRect(drainX - 1, drainTop + 3, 4, 1);
        ctx.fillRect(drainX - 1, drainBottom - 2, 4, 1);
        ctx.fillRect(drainX - 2, drainBottom, 3, 1);
      }
      // A two-pixel doorstep catches the light at the entry without spilling
      // into the adjacent route or changing the metadata-defined door position.
      const stepX = doorData ? doorData.x * tile : x + w / 2 - 4;
      const stepY = doorData ? doorData.y * tile + tile : y + h;
      ctx.fillStyle = '#b18e62'; ctx.fillRect(stepX - 2, stepY - 1, tile + 4, 2);
      ctx.fillStyle = '#e2c88e'; ctx.fillRect(stepX, stepY - 1, tile, 1);
      const windowTiles = Array.isArray(buildingData.windows) && buildingData.windows.length
        ? buildingData.windows
        : [{ x: buildingData.x + 1, y: buildingData.y + 1 }, { x: buildingData.x + buildingData.w - 2, y: buildingData.y + 1 }];
      for (const [windowIndex, windowTile] of windowTiles.entries()) {
        const wx = Number(windowTile.x) * tile + 3, wy = Number(windowTile.y) * tile + 4;
        // Narrow dark casing and a projecting sill give every window a readable
        // frame at the default zoom. Tiny paired shutters vary by building and
        // window without changing the building silhouette or pointer target.
        ctx.fillStyle = '#77543e'; ctx.fillRect(wx - 1, wy - 1, tile - 4, 8);
        ctx.fillStyle = '#a17a50'; ctx.fillRect(wx - 2, wy + 1, 2, 5);
        ctx.fillRect(wx + tile - 6, wy + 1, 2, 5);
        ctx.fillStyle = '#8a6245'; ctx.fillRect(wx - 2, wy + 7, tile - 2, 2);
        ctx.fillStyle = '#e8d28d'; ctx.fillRect(wx, wy, tile - 6, 6);
        ctx.fillStyle = '#fff0b1'; ctx.fillRect(wx + 1, wy + 1, 2, 2);
        // A fine wooden crossbar gives the broad panes a hand-built sash and
        // keeps each window legible against its warm wall at town-view scale.
        // It remains entirely within the existing pane and does not affect hits.
        ctx.fillStyle = '#98734e'; ctx.globalAlpha = .72;
        ctx.fillRect(wx + Math.floor((tile - 6) / 2), wy, 1, 6);
        ctx.fillRect(wx, wy + 3, tile - 6, 1);
        ctx.globalAlpha = 1;
        if ((facadeSeed + windowIndex) % 2 === 0) {
          ctx.fillStyle = '#92704e';
          ctx.fillRect(wx - 2, wy + 2, 2, 3);
          ctx.fillRect(wx + tile - 6, wy + 2, 2, 3);
        }
      }
      // Small window boxes give the café and clinic a lived-in foreground detail.
      // Keep the planters inside the authored wall band, under existing windows,
      // and away from doors so they never alter collision, access, or hit geometry.
      if (['cafe', 'clinic'].includes(id)) {
        const flowerColor = id === 'cafe' ? '#d98b78' : '#e2c477';
        const leafColor = id === 'cafe' ? '#719957' : '#638d5d';
        for (const windowTile of windowTiles) {
          const wx = Number(windowTile.x) * tile + 3;
          const wy = Number(windowTile.y) * tile + 4;
          const boxY = wy + 9;
          if (boxY + 3 > y + h) continue;
          ctx.fillStyle = '#694b39';
          ctx.fillRect(wx - 1, boxY, tile - 4, 2);
          ctx.fillStyle = '#b27a4f';
          ctx.fillRect(wx, boxY + 2, tile - 6, 1);
          ctx.fillStyle = leafColor;
          ctx.fillRect(wx + 2, boxY - 2, 2, 2);
          ctx.fillRect(wx + 7, boxY - 2, 2, 2);
          ctx.fillStyle = flowerColor;
          ctx.fillRect(wx + 1, boxY - 3, 2, 2);
          ctx.fillRect(wx + 7, boxY - 3, 2, 2);
          ctx.fillStyle = '#f6e5ad';
          ctx.fillRect(wx + 2, boxY - 3, 1, 1);
        }
      }
      ctx.fillStyle = doorData?.color || (typeof buildingData.door === 'string' ? buildingData.door : '#644b35');
      if (doorData) {
        ctx.fillRect(doorData.x * tile, doorData.y * tile, tile, tile);
      } else {
        ctx.fillRect(x + w / 2 - 4, y + h - 11, 8, 11);
      }
      // A compact wall sconce marks the entry without changing the door
      // footprint or projecting into its approach; its warm glow is night-only.
      const doorY = doorData ? doorData.y * tile : y + h - 11;
      const sconceX = stepX - 5;
      ctx.fillStyle = '#71513a';
      ctx.fillRect(sconceX, doorY + 1, 2, 5);
      ctx.fillStyle = '#8d6a43';
      ctx.fillRect(sconceX - 1, doorY, 4, 2);
      // Short foundation blocks and a tiny door glint give each façade a grounded
      // masonry rhythm. Keep them inside the existing footprint and leave the
      // metadata-defined entrance visually clear; these pixels do not affect hits.
      ctx.save();
      ctx.globalAlpha = .42;
      ctx.fillStyle = '#765a43';
      const baseY = y + h - 4;
      const doorLeft = doorData ? doorData.x * tile : x + w / 2 - 4;
      const doorRight = doorData ? doorLeft + tile : doorLeft + 8;
      for (let blockX = x + 3; blockX < x + w - 3; blockX += 12) {
        const blockWidth = Math.min(7, x + w - 3 - blockX);
        if (blockX + blockWidth > doorLeft - 1 && blockX < doorRight + 1) continue;
        ctx.fillRect(blockX, baseY, blockWidth, 2);
      }
      ctx.globalAlpha = .65;
      ctx.fillStyle = '#f2d795';
      if (doorData) {
        ctx.fillRect(doorLeft + 2, doorData.y * tile + 1, tile - 4, 1);
        ctx.fillRect(doorLeft + 11, doorData.y * tile + 7, 1, 1);
      } else {
        ctx.fillRect(doorLeft + 2, y + h - 10, 4, 1);
        ctx.fillRect(doorLeft + 6, y + h - 7, 1, 1);
      }
      ctx.restore();
      // A few muted moss pixels settle into the outer foundation joints on
      // selected buildings. They stay on the masonry band, skip the doorway,
      // and add age at town scale without changing the footprint or hit target.
      if (['library', 'homes', 'workshop'].includes(id)) {
        ctx.save();
        ctx.globalAlpha = .38;
        ctx.fillStyle = '#71885a';
        const mossY = y + h - 3;
        const mossSpots = [x + 7, x + Math.floor(w * .38), x + w - 10];
        for (const mossX of mossSpots) {
          if (mossX + 2 > doorLeft - 2 && mossX < doorRight + 2) continue;
          ctx.fillRect(mossX, mossY, 2, 1);
          ctx.fillStyle = '#9baa68';
          ctx.fillRect(mossX + 1, mossY - 1, 1, 1);
          ctx.fillStyle = '#71885a';
        }
        ctx.restore();
      }
      // Small, location-specific silhouettes keep the town readable at a glance.
      // These are deliberately blocky accents, not external image assets.
      if (id === 'bakery') {
        ctx.fillStyle = '#6b4035'; ctx.fillRect(x + w - 11, y - 7, 7, 13);
        ctx.fillStyle = '#b67858'; ctx.fillRect(x + w - 12, y - 8, 9, 2);
        // A few inset brick joints make the chimney read as masonry while
        // remaining inside its existing silhouette and decorative footprint.
        ctx.fillStyle = '#4f302d'; ctx.globalAlpha = .42;
        ctx.fillRect(x + w - 10, y - 4, 5, 1);
        ctx.fillRect(x + w - 8, y, 4, 1);
        ctx.fillRect(x + w - 10, y + 4, 5, 1);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#e3b65f'; ctx.fillRect(x + 5, y + 21, 5, 3); ctx.fillRect(x + 12, y + 21, 4, 3);
      } else if (id === 'cafe') {
        ctx.fillStyle = '#f0d17b'; ctx.fillRect(x + 2, y + 9, w - 4, 3);
        ctx.fillStyle = '#b55e50'; for (let stripe = 4; stripe < w - 3; stripe += 8) ctx.fillRect(x + stripe, y + 9, 4, 3);
        ctx.fillStyle = '#795238'; ctx.fillRect(x + 5, y + h - 5, 2, 3); ctx.fillRect(x + 13, y + h - 5, 2, 3);
        ctx.fillRect(x + 4, y + h - 6, 12, 1);
        // Tiny cup and saucer highlights make the outdoor café table legible at
        // town scale. Keep every pixel within the existing table footprint.
        ctx.fillStyle = '#d8bd83'; ctx.fillRect(x + 7, y + h - 7, 5, 1);
        ctx.fillStyle = '#f1e2b8'; ctx.fillRect(x + 8, y + h - 9, 3, 2);
        ctx.fillStyle = '#a75f4b'; ctx.fillRect(x + 9, y + h - 9, 1, 1);
      } else if (id === 'library') {
        ctx.fillStyle = '#52704d'; ctx.fillRect(x + 5, y + 12, 7, 7); ctx.fillRect(x + w - 12, y + 12, 7, 7);
        ctx.fillStyle = '#d4a65b'; ctx.fillRect(x + 7, y + 13, 1, 5); ctx.fillRect(x + 10, y + 13, 1, 5);
        ctx.fillRect(x + w - 10, y + 13, 1, 5); ctx.fillRect(x + w - 7, y + 13, 1, 5);
        // A few uneven book spines make the lower library bays read as shelves,
        // while staying inside the existing façade panels and away from the door.
        ctx.fillStyle = '#3f5b45';
        ctx.fillRect(x + 6, y + 18, 5, 1); ctx.fillRect(x + w - 11, y + 18, 5, 1);
        ctx.fillStyle = '#d48a62';
        ctx.fillRect(x + 6, y + 14, 1, 4); ctx.fillRect(x + 9, y + 15, 1, 3);
        ctx.fillStyle = '#e2c06a';
        ctx.fillRect(x + 8, y + 14, 1, 4); ctx.fillRect(x + w - 10, y + 15, 1, 3);
        ctx.fillStyle = '#8eb38a';
        ctx.fillRect(x + w - 8, y + 14, 1, 4); ctx.fillRect(x + w - 6, y + 13, 1, 5);
      } else if (id === 'market') {
        ctx.fillStyle = '#e1bc62'; ctx.fillRect(x + 1, y + 2, 16, 5); ctx.fillRect(x + w - 17, y + 2, 16, 5);
        ctx.fillStyle = '#b85d4b'; ctx.fillRect(x + 5, y + 2, 4, 5); ctx.fillRect(x + w - 13, y + 2, 4, 5);
        ctx.fillStyle = '#9a6b43'; ctx.fillRect(x + 3, y + h - 8, 7, 5); ctx.fillRect(x + w - 10, y + h - 8, 7, 5);
        ctx.fillStyle = '#d8824c'; ctx.fillRect(x + 5, y + h - 7, 2, 2); ctx.fillStyle = '#8aae5c'; ctx.fillRect(x + w - 8, y + h - 7, 2, 2);
        // Layer a few distinct produce colors above the existing market crates;
        // keep the display in the stall frontage, clear of the central approach.
        ctx.fillStyle = '#6f914f';
        ctx.fillRect(x + 4, y + h - 9, 2, 2); ctx.fillRect(x + 9, y + h - 9, 2, 2);
        ctx.fillRect(x + w - 11, y + h - 9, 2, 2); ctx.fillRect(x + w - 6, y + h - 9, 2, 2);
        ctx.fillStyle = '#d7a24f';
        ctx.fillRect(x + 6, y + h - 10, 2, 2); ctx.fillRect(x + w - 9, y + h - 10, 2, 2);
        ctx.fillStyle = '#b85d4b';
        ctx.fillRect(x + 9, y + h - 11, 2, 2); ctx.fillRect(x + w - 12, y + h - 11, 2, 2);
        ctx.fillStyle = '#f0d27b';
        ctx.fillRect(x + 7, y + h - 10, 1, 1); ctx.fillRect(x + w - 10, y + h - 10, 1, 1);
        // Small chalk price boards hang beneath the awnings, giving each stall
        // a distinct shopfront cue without spilling into the central approach.
        ctx.fillStyle = '#5b4935';
        ctx.fillRect(x + 5, y + 8, 7, 5); ctx.fillRect(x + w - 12, y + 8, 7, 5);
        ctx.fillStyle = '#d9c78f';
        ctx.fillRect(x + 7, y + 9, 3, 1); ctx.fillRect(x + 8, y + 11, 2, 1);
        ctx.fillRect(x + w - 10, y + 9, 3, 1); ctx.fillRect(x + w - 9, y + 11, 2, 1);
      } else if (id === 'clinic') {
        ctx.fillStyle = '#f3eee0'; ctx.fillRect(x + w / 2 - 5, y + 11, 10, 8);
        ctx.fillStyle = '#c45d5e'; ctx.fillRect(x + w / 2 - 2, y + 12, 4, 6); ctx.fillRect(x + w / 2 - 5, y + 14, 10, 2);
      } else if (id === 'school') {
        ctx.fillStyle = '#6e5b46'; ctx.fillRect(x + w / 2 - 5, y - 7, 10, 13);
        ctx.fillStyle = '#d9bd68'; ctx.fillRect(x + w / 2 - 3, y - 4, 6, 5);
        ctx.fillStyle = '#b9574d'; ctx.fillRect(x + w / 2 + 5, y - 8, 5, 2); ctx.fillRect(x + w / 2 + 8, y - 7, 2, 5);
        // Two small noticeboards make the school frontage feel used without
        // touching the central doorway or adding any interactive geometry.
        const boardY = y + h - 8;
        const boardXs = [x + 4, x + w - 10];
        for (const boardX of boardXs) {
          if (boardX + 6 > doorLeft - 2 && boardX < doorRight + 2) continue;
          ctx.fillStyle = '#604b38'; ctx.fillRect(boardX, boardY, 6, 4);
          ctx.fillStyle = '#d8c384'; ctx.fillRect(boardX + 1, boardY + 1, 4, 1);
          ctx.fillStyle = '#eadca8'; ctx.fillRect(boardX + 2, boardY + 2, 2, 1);
        }
      } else if (id === 'workshop') {
        ctx.fillStyle = '#735038'; for (let tooth = 3; tooth < w - 2; tooth += 8) ctx.fillRect(x + tooth, y - 2, 4, 4);
        ctx.fillStyle = '#a97a4d'; ctx.fillRect(x + 5, y + 20, 12, 2); ctx.fillRect(x + w - 17, y + 19, 8, 3);
        ctx.fillStyle = '#c5a05e'; ctx.fillRect(x + 8, y + 18, 2, 4);
        // Fresh-cut plank ends and a few curled shavings add a readable craft
        // cue to the workbench, contained on the facade and clear of windows.
        ctx.fillStyle = '#704b35'; ctx.fillRect(x + w - 16, y + 18, 6, 1);
        ctx.fillStyle = '#e0b878'; ctx.fillRect(x + w - 15, y + 19, 1, 2); ctx.fillRect(x + w - 12, y + 19, 1, 2); ctx.fillRect(x + w - 10, y + 19, 1, 2);
        ctx.fillStyle = '#d8b66f'; ctx.fillRect(x + 20, y + 23, 2, 1); ctx.fillRect(x + 24, y + 22, 3, 1); ctx.fillRect(x + 29, y + 24, 2, 1);
        ctx.fillStyle = '#f0d395'; ctx.fillRect(x + 22, y + 21, 1, 1); ctx.fillRect(x + 28, y + 22, 1, 1);
      } else if (id === 'townhall') {
        // A compact civic clock makes the town hall readable at a glance. Keep
        // the face on the upper façade, clear of the entrance and hit footprint.
        ctx.fillStyle = '#725844'; ctx.fillRect(x + w / 2 - 4, y + 3, 8, 8);
        ctx.fillStyle = '#f2dfaa'; ctx.fillRect(x + w / 2 - 3, y + 4, 6, 6);
        ctx.fillStyle = '#8b6045'; ctx.fillRect(x + w / 2, y + 5, 1, 3); ctx.fillRect(x + w / 2, y + 7, 2, 1);
        ctx.fillStyle = '#e8d6a2'; ctx.fillRect(x + 5, y + 10, 3, h - 13); ctx.fillRect(x + w - 8, y + 10, 3, h - 13);
        ctx.fillStyle = '#9b7650'; ctx.fillRect(x + w / 2 - 5, y + 11, 10, 6);
        ctx.fillStyle = '#f0d27b'; ctx.fillRect(x + w / 2 - 3, y + 12, 6, 3);
      } else if (id === 'homes') {
        ctx.fillStyle = '#d8be7a'; ctx.fillRect(x + 4, y + 21, w - 8, 2);
        ctx.fillStyle = '#55704d'; ctx.fillRect(x + 3, y + h - 4, 3, 3); ctx.fillRect(x + w - 6, y + h - 4, 3, 3);
        // A small mailbox beside the residential entry adds a lived-in cue.
        // Keep it on the façade and to the right of the door so the approach,
        // building footprint, hit target, and resident routing remain unchanged.
        const mailboxX = x + w - 9;
        const mailboxY = y + h - 13;
        ctx.fillStyle = '#604a36'; ctx.fillRect(mailboxX + 2, mailboxY + 5, 2, 5);
        ctx.fillStyle = '#537c76'; ctx.fillRect(mailboxX, mailboxY, 6, 5);
        ctx.fillStyle = '#8eb5a1'; ctx.fillRect(mailboxX + 1, mailboxY + 1, 4, 1);
        ctx.fillStyle = '#e3c87d'; ctx.fillRect(mailboxX + 4, mailboxY + 2, 1, 1);
      } else if (id === 'river') {
        // A folded fishing net and two buoys hang on the waterside wall. The
        // accents stay within the authored façade, away from the door and its
        // access lane, so they add a readable trade cue without new geometry.
        const netX = x + w - 21;
        const netY = y + h - 20;
        ctx.fillStyle = '#604a38'; ctx.fillRect(netX, netY, 1, 11); ctx.fillRect(netX + 10, netY, 1, 11);
        ctx.fillStyle = '#c5b477';
        ctx.fillRect(netX + 2, netY + 2, 7, 1); ctx.fillRect(netX + 1, netY + 5, 9, 1); ctx.fillRect(netX + 3, netY + 8, 5, 1);
        ctx.fillStyle = '#8d7651';
        ctx.fillRect(netX + 3, netY + 3, 1, 2); ctx.fillRect(netX + 7, netY + 3, 1, 2);
        ctx.fillStyle = '#d77659'; ctx.fillRect(x + w - 8, y + h - 17, 3, 3);
        ctx.fillStyle = '#f0c26e'; ctx.fillRect(x + w - 5, y + h - 13, 3, 3);
      }
      ctx.fillStyle = '#fff0bb'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(buildingData.name, x + w / 2, y + h + 11);
    }
    function drawPlaceFeatures() {
      const park = anchors.park;
      if (park) {
        const x = park.x * tile, y = park.y * tile;
        ctx.fillStyle = '#73533c'; ctx.fillRect(x - 13, y + 8, 26, 2); ctx.fillRect(x - 11, y + 10, 2, 5); ctx.fillRect(x + 9, y + 10, 2, 5);
        // A short slatted back and squared arm ends clarify the bench silhouette
        // at town scale while staying inside the same decorative park footprint.
        ctx.fillStyle = '#694a35'; ctx.fillRect(x - 11, y + 3, 22, 2);
        ctx.fillRect(x - 13, y + 4, 2, 5); ctx.fillRect(x + 11, y + 4, 2, 5);
        ctx.fillStyle = '#c19361'; ctx.fillRect(x - 9, y + 3, 7, 1); ctx.fillRect(x + 3, y + 3, 6, 1);
        ctx.fillStyle = '#8b6242'; ctx.fillRect(x - 10, y + 6, 20, 1);
        // A restrained seat highlight and foot shadow make the park bench read
        // as a raised furnishing without spilling into its nearby path tiles.
        ctx.fillStyle = '#3f4d36'; ctx.globalAlpha = .32; ctx.fillRect(x - 12, y + 15, 24, 1); ctx.globalAlpha = 1;
        ctx.fillStyle = '#ad8053'; ctx.fillRect(x - 11, y + 7, 22, 1);
        ctx.fillStyle = '#d2a36a'; ctx.fillRect(x - 8, y + 8, 5, 1); ctx.fillRect(x + 3, y + 8, 5, 1);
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
    function drawParkPetals(now = elapsed) {
      const season = String(state?.season || '').toLowerCase();
      if (!['spring', '春'].includes(season)) return;
      const park = anchors.park;
      if (!park) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      // Sparse blossom petals drift only through the open park clearing. Their
      // small fixed orbit keeps them decorative: no collision, hit target, or
      // resident route is added, and reduced-motion users get a still accent.
      for (let i = 0; i < 7; i += 1) {
        const seed = i * 7.31;
        const x = park.x * tile + Math.sin(seed + seconds * .32) * 23 + Math.sin(seed * .7) * 5;
        const y = (park.y + 1) * tile + Math.cos(seed * 1.3 + seconds * .24) * 15;
        const alpha = .34 + (Math.sin(seed + seconds * .8) + 1) * .12;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = i % 3 === 0 ? '#f4d2c6' : '#f1c3bf';
        ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
        ctx.fillStyle = '#fff0d5';
        ctx.fillRect(Math.round(x) + 1, Math.round(y), 1, 1);
      }
      ctx.restore();
    }
    function drawBuildingMotion(now) {
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      for (const item of map.buildings || []) {
        if (!['bakery', 'homes'].includes(String(item.id))) continue;
        const x = item.x * tile + item.w * tile - 7, y = item.y * tile - 8;
        for (let puff = 0; puff < 3; puff += 1) {
          const cycle = (seconds * .22 + puff * .31 + item.x * .07) % 1;
          const drift = Math.sin(seconds * .45 + puff) * 2;
          ctx.globalAlpha = (1 - cycle) * .28;
          ctx.fillStyle = '#f0e4c5';
          ctx.fillRect(Math.round(x + drift + cycle * 4), Math.round(y - cycle * 12 - puff * 2), 2 + (puff % 2), 2);
        }
      }
      // The school flag gets a restrained two-pixel flutter at its existing
      // pole. Keep the cloth within its authored roof ornament and freeze it
      // when reduced motion is requested; no hitbox or scene geometry changes.
      const school = (map.buildings || []).find(item => String(item.id) === 'school');
      if (school) {
        const x = school.x * tile + school.w * tile / 2 + 5;
        const y = school.y * tile - 8;
        const wave = reduceMotion ? 0 : Math.round(Math.sin(seconds * 1.35 + school.x) * 1);
        ctx.globalAlpha = .9;
        ctx.fillStyle = wave ? '#d7a45d' : '#b9574d';
        ctx.fillRect(x, y + wave, 5, 2);
        ctx.fillStyle = '#f0d27b';
        ctx.fillRect(x + 1, y + wave, 2, 1);
      }
      // The town-hall clock keeps a tiny, readable hand cadence tied to the
      // smoothed simulation clock. It stays inside the authored six-pixel face,
      // so the civic landmark gains a living time cue without changing its
      // silhouette, collision footprint, or location hit target.
      const townhall = (map.buildings || []).find(item => String(item.id) === 'townhall');
      if (townhall) {
        const centerX = townhall.x * tile + townhall.w * tile / 2;
        const centerY = townhall.y * tile + 6;
        const minutes = ((smoothClock(now) % 60) + 60) % 60;
        const hourHand = Math.floor((((smoothClock(now) / 60) % 12 + 12) % 12) / 3);
        const minuteHand = Math.floor(minutes / 15);
        const handDirections = [[0, -2], [2, 0], [0, 2], [-2, 0]];
        const [hourDx, hourDy] = handDirections[hourHand];
        const [minuteDx, minuteDy] = handDirections[minuteHand];
        ctx.globalAlpha = .9;
        ctx.fillStyle = '#8b6045';
        ctx.fillRect(centerX, centerY, 1, 1);
        ctx.fillRect(centerX + Math.round(hourDx * .5), centerY + Math.round(hourDy * .5), 1, 1);
        ctx.fillRect(centerX + minuteDx, centerY + minuteDy, 1, 1);
      }
      ctx.restore();
    }
    function drawMarketAwning(now = elapsed) {
      const market = (map.buildings || []).find(item => item.id === 'market');
      if (!market) return;
      const x = market.x * tile, y = market.y * tile, w = market.w * tile;
      const stalls = [x + 1, x + w - 17];
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      // The market's two cloth awnings get a tiny, phase-shifted lower edge.
      // Keep the motion inside the authored roof band so it reads as fabric,
      // never as a new prop or an expanded location hit target.
      for (const [stallIndex, left] of stalls.entries()) {
        for (let stripe = 0; stripe < 2; stripe += 1) {
          const phase = stallIndex * .9 + stripe * 1.7;
          const sway = reduceMotion ? 0 : Math.round(Math.sin(seconds * 1.35 + phase) * .6);
          const stripeX = left + 4 + stripe * 8;
          ctx.globalAlpha = .3;
          ctx.fillStyle = stripe ? '#8e3e3a' : '#f1d17b';
          ctx.fillRect(stripeX, y + 7 + sway, 4, 1);
          ctx.globalAlpha = .2;
          ctx.fillStyle = '#fff0b0';
          ctx.fillRect(stripeX + 1, y + 8 + sway, 2, 1);
        }
        const tasselSway = reduceMotion ? 0 : Math.round(Math.sin(seconds * 1.1 + stallIndex * 1.8) * .7);
        ctx.globalAlpha = .48;
        ctx.fillStyle = '#d4a45c';
        ctx.fillRect(left + 3 + tasselSway, y + 8, 1, 2);
        ctx.fillRect(left + 13 + tasselSway, y + 8, 1, 2);
      }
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
      // Broken, low-contrast contour pixels give the large meadow clearings a
      // little elevation rhythm at town-view scale. They stay inside ordinary
      // grass cells and never cover paths, structures, landmarks, or water.
      ctx.save();
      ctx.globalAlpha = .11;
      for (let y = 2; y < rows - 2; y += 1) {
        for (let x = 2; x < cols - 2; x += 1) {
          const code = canonicalTile(map.tiles?.[y]?.[x]);
          if (!['g', 'G'].includes(code) || isHomeLand(x, y) || nearBuilding(x, y)
            || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
          const grassNeighbors = [[-1, 0], [1, 0], [0, -1], [0, 1]]
            .filter(([dx, dy]) => ['g', 'G'].includes(canonicalTile(map.tiles?.[y + dy]?.[x + dx]))).length;
          const seed = (x * 43 + y * 71 + x * y * 5) % 47;
          if (grassNeighbors < 3 || seed > 1) continue;
          const left = x * tile, top = y * tile;
          ctx.fillStyle = seed === 0 ? '#456d47' : '#b5c77e';
          if ((x + y) % 2 === 0) {
            ctx.fillRect(left + 3, top + 11, 5, 1);
            ctx.fillRect(left + 7, top + 10, 3, 1);
          } else {
            ctx.fillRect(left + 5, top + 12, 5, 1);
            ctx.fillRect(left + 8, top + 11, 2, 1);
          }
        }
      }
      ctx.restore();
      for (let y = 2; y < rows - 2; y += 1) {
        for (let x = 2; x < cols - 2; x += 1) {
          const seed = (x * 47 + y * 83 + x * y * 13) % 97;
          if (seed > 5 || nearBuilding(x, y) || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
          const code = canonicalTile(map.tiles?.[y]?.[x]);
          if (!['g', 'G'].includes(code) || isHomeLand(x, y)) continue;
          const left = x * tile, top = y * tile;
          // Small meadow tufts and occasional clover add a quiet foreground
          // texture without changing tile semantics, walkability, or hit targets.
          ctx.fillStyle = '#64844d';
          ctx.fillRect(left + 3 + seed % 5, top + 10, 3, 1);
          ctx.fillRect(left + 5 + seed % 4, top + 8, 1, 2);
          if (seed % 3 === 0) {
            ctx.fillStyle = seed % 2 ? '#e8d78b' : '#d99586';
            ctx.fillRect(left + 10, top + 4 + seed % 4, 2, 2);
            ctx.fillStyle = '#789651';
            ctx.fillRect(left + 10, top + 6 + seed % 4, 1, 2);
          }
        }
      }
      // Sparse bank reeds and pebbles soften the transition between grass and
      // river. Restrict them to ordinary grass beside water, keeping crossings,
      // roads, destinations, and all collision/interaction tiles unchanged.
      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          const code = canonicalTile(map.tiles?.[y]?.[x]);
          if (!['g', 'G'].includes(code) || isHomeLand(x, y) || nearBuilding(x, y)
            || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
          const bank = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => canonicalTile(map.tiles?.[y + dy]?.[x + dx]) === 'W');
          const seed = (x * 37 + y * 61 + x * y * 3) % 17;
          if (!bank || seed > 2) continue;
          const left = x * tile, top = y * tile;
          if (seed === 0) {
            ctx.fillStyle = '#547443';
            ctx.fillRect(left + 5, top + 6, 1, 6);
            ctx.fillStyle = '#829a55';
            ctx.fillRect(left + 3, top + 5, 2, 1);
            ctx.fillRect(left + 6, top + 3, 1, 3);
          } else {
            ctx.fillStyle = seed === 1 ? '#b9aa7c' : '#8f9b78';
            ctx.fillRect(left + 6, top + 10, 3, 2);
            ctx.fillStyle = '#d2c69a';
            ctx.fillRect(left + 7, top + 10, 1, 1);
          }
        }
      }
      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          const code = canonicalTile(map.tiles?.[y]?.[x]);
          // A few tiny meadow flowers soften broad grass fields. Restrict them
          // to open grass so paths, landmarks, crops, buildings, and water stay clear.
          if (!['g', 'G'].includes(code) || isHomeLand(x, y) || nearBuilding(x, y)
            || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
          const seed = (x * 29 + y * 47 + x * y * 5) % 43;
          if (seed > 2) continue;
          const left = x * tile, top = y * tile;
          ctx.fillStyle = '#527348';
          ctx.fillRect(left + 7, top + 10, 2, 1);
          ctx.fillRect(left + 8, top + 9, 1, 1);
          ctx.fillStyle = ['#e8d39a', '#d9a7a0', '#d7dfaa'][seed];
          ctx.fillRect(left + 7, top + 8, 2, 2);
          ctx.fillStyle = '#f3e4b8';
          ctx.fillRect(left + 8, top + 8, 1, 1);
        }
      }
      // Tiny fallen-leaf flecks gather on the grass immediately beneath tree
      // canopies. Keep the marks sparse and outside paths, landmarks, and roofs;
      // they are baked into the static layer and never become collision targets.
      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          const code = canonicalTile(map.tiles?.[y]?.[x]);
          if (!['g', 'G'].includes(code) || isHomeLand(x, y) || nearBuilding(x, y)
            || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
          const underTree = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1]]
            .some(([dx, dy]) => canonicalTile(map.tiles?.[y + dy]?.[x + dx]) === 'T');
          const seed = (x * 31 + y * 53 + x * y * 3) % 11;
          if (!underTree || seed > 1) continue;
          const left = x * tile, top = y * tile;
          ctx.fillStyle = seed === 0 ? '#a7854f' : '#c0a263';
          ctx.fillRect(left + 5 + seed, top + 10, 2, 1);
          ctx.fillRect(left + 9, top + 12 - seed, 1, 2);
        }
      }
      // Rare tiny mushrooms add a woodland-scale accent beneath tree canopies.
      // Keep them on clear grass away from paths, doors, roofs and landmarks;
      // they are static pixels, not harvestable entities or collision targets.
      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          const code = canonicalTile(map.tiles?.[y]?.[x]);
          if (!['g', 'G'].includes(code) || isHomeLand(x, y) || nearBuilding(x, y)
            || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
          const underTree = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1]]
            .some(([dx, dy]) => canonicalTile(map.tiles?.[y + dy]?.[x + dx]) === 'T');
          const seed = (x * 43 + y * 37 + x * y * 11) % 47;
          if (!underTree || seed > 1) continue;
          const left = x * tile, top = y * tile;
          ctx.fillStyle = '#e0c78b';
          ctx.fillRect(left + 5 + seed, top + 10, 3, 1);
          ctx.fillStyle = seed === 0 ? '#b97867' : '#d6b36d';
          ctx.fillRect(left + 6 + seed, top + 8, 2, 2);
          ctx.fillStyle = '#f0d7a0';
          ctx.fillRect(left + 6 + seed, top + 8, 1, 1);
        }
      }
      for (let i = 0; i < 12; i += 1) {
        const x = (i * 19 + 3) % cols, y = (i * 11 + 8) % rows;
        const code = canonicalTile(map.tiles?.[y]?.[x]);
        // The decorative scatter is only for empty ground. Keep it out of
        // explicit terrain, road corridors, anchors and arbitrary building
        // footprints so a richer map cannot grow a tree through a roof, bridge
        // or named destination when its layout changes.
        if (['W', 'B', 'T', 'Q', 'C'].includes(code) || isHomeLand(x, y) || nearBuilding(x, y)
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
      // A few deterministic paving joints break up broad road strokes. Keep
      // them inset from the road edge and low-contrast so intersections remain
      // legible and no terrain, collision, or interaction semantics change.
      const roadDetails = modernLegend
        ? pathSegments.map(segment => [segment.a, segment.b])
        : roadPaths.map(([from, to]) => route(from, to).map(point => ({ x: point.x / tile, y: point.y / tile })));
      ctx.fillStyle = '#a88e66';
      ctx.globalAlpha = .42;
      for (const points of roadDetails) {
        for (let i = 1; i < points.length; i += 1) {
          const a = points[i - 1], b = points[i];
          const length = Math.hypot(b.x - a.x, b.y - a.y);
          const count = Math.floor(length / 3);
          for (let mark = 1; mark < count; mark += 3) {
            const t = mark / count;
            const px = Math.round((a.x + (b.x - a.x) * t) * tile);
            const py = Math.round((a.y + (b.y - a.y) * t) * tile);
            const seed = (Math.round(a.x * 17 + b.y * 31 + mark * 7) % 3 + 3) % 3;
            if (Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)) ctx.fillRect(px, py + seed - 1, 2, 1);
            else ctx.fillRect(px + seed - 1, py, 1, 2);
          }
          // A few worn, offset stone flecks give the packed-earth route a subtle
          // footfall rhythm. Keep them within the existing road stroke so they
          // cannot obscure adjacent grass, landmarks, or interaction targets.
          const horizontal = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
          const wearCount = Math.floor(length / 4);
          ctx.fillStyle = '#d5c195';
          ctx.globalAlpha = .19;
          for (let mark = 2; mark < wearCount; mark += 5) {
            const t = mark / wearCount;
            const px = Math.round((a.x + (b.x - a.x) * t) * tile);
            const py = Math.round((a.y + (b.y - a.y) * t) * tile);
            const seed = (Math.round(a.x * 13 + b.x * 7 + mark * 11) % 5 + 5) % 5 - 2;
            if (horizontal) ctx.fillRect(px, py + seed, 2, 1);
            else ctx.fillRect(px + seed, py, 1, 2);
          }
          ctx.fillStyle = '#a88e66';
          ctx.globalAlpha = .42;
        }
      }
      ctx.globalAlpha = 1;
      // Let a sparse fringe of grass pixels soften the road-to-meadow seam.
      // Keep it outside the road stroke and away from destination hit areas.
      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          if (!['g', 'G'].includes(canonicalTile(map.tiles?.[y]?.[x]))
            || nearBuilding(x, y) || nearAnchor(x, y)) continue;
          const touchingRoad = [[1, 0], [-1, 0], [0, 1], [0, -1]]
            .find(([dx, dy]) => isRoad(x + dx * .55 + .5, y + dy * .55 + .5));
          if (!touchingRoad || (x * 19 + y * 23) % 5 !== 0) continue;
          const [dx, dy] = touchingRoad;
          const px = x * tile + tile / 2 - dx * (tile / 2 - 3);
          const py = y * tile + tile / 2 - dy * (tile / 2 - 3);
          ctx.fillStyle = '#557a46';
          if (dx) {
            ctx.fillRect(px - 1, py - 2, 2, 4);
            ctx.fillStyle = '#91ad5d'; ctx.fillRect(px + (dx > 0 ? 1 : -2), py - 1, 1, 2);
          } else {
            ctx.fillRect(px - 2, py - 1, 4, 2);
            ctx.fillStyle = '#91ad5d'; ctx.fillRect(px - 1, py + (dy > 0 ? 1 : -2), 2, 1);
          }
        }
      }
      for (let x = 17; x < 27 && x < cols; x += 1) { ctx.fillStyle = '#91b75d'; ctx.fillRect(x * tile, Math.min(rows - 1, 25) * tile, tile, 2); ctx.fillStyle = '#d6c488'; ctx.fillRect(x * tile + 4, Math.min(rows - 1, 25) * tile + 3, 2, 8); ctx.fillRect(x * tile + 10, Math.min(rows - 1, 25) * tile + 3, 2, 8); }
      for (const buildingData of map.buildings || []) {
        drawBuildingShadow(buildingData);
        building(buildingData);
      }
      drawPlaceFeatures();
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
    function drawCanopyLight(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      // Warm low-angle light grazes the tree crowns at dawn and dusk; the
      // highlight stays inside the existing canopy silhouette and never changes
      // terrain, collision, or hover geometry.
      const morning = hour >= 5 && hour < 9 ? 1 - Math.abs(hour - 7) / 2 : 0;
      const evening = hour >= 16 && hour < 20 ? 1 - Math.abs(hour - 18) / 2 : 0;
      const glow = Math.max(0, morning, evening);
      if (glow <= .02 || !treeTiles.length) return;
      ctx.save();
      ctx.fillStyle = morning >= evening ? '#f5d99a' : '#f4b878';
      ctx.globalAlpha = glow * .34;
      for (const { x, y } of treeTiles) {
        const side = morning >= evening ? 1 : -1;
        const variant = (x + y) % 3;
        // Restrict the tint to the upper outer canopy pixels, away from trunk,
        // ground shadow, and the moving dapple layer.
        ctx.fillRect(x * tile + (side > 0 ? 11 : 3), y * tile + 2 + variant % 2, 2, 2);
        ctx.fillRect(x * tile + (side > 0 ? 9 : 5), y * tile - 1, 2, 1);
      }
      ctx.restore();
    }
    function drawMoonlitCanopy(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const night = hour >= 19 ? clamp((hour - 19) / 2, 0, 1)
        : hour < 5 ? 1 : hour < 7 ? 1 - clamp((hour - 5) / 2, 0, 1) : 0;
      if (night <= .02 || !treeTiles.length) return;
      // A few cool rim pixels clarify canopy shape under the existing night tint;
      // keep every mark within the crown and deterministic so it adds no new motion.
      ctx.save();
      ctx.fillStyle = '#b4d5cb';
      ctx.globalAlpha = night * .38;
      for (const { x, y } of treeTiles) {
        const seed = (x * 23 + y * 11) % 7;
        if (seed > 3) continue;
        const px = x * tile + 4 + seed * 2;
        ctx.fillRect(px, y * tile - 1 + (seed % 2), 2, 1);
        if (seed === 1 || seed === 3) ctx.fillRect(px + 2, y * tile + 1, 1, 1);
      }
      ctx.restore();
    }
    function drawTreeShadows(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      // Longest at the low sun, shortest at midday. Shadows fall away from the
      // sun: west in the morning, east in the afternoon, and slightly north or
      // south as the sun crosses the horizon. Reduce-motion keeps dawn lighting.
      const lowSun = hour < 6 ? 1
        : hour < 12 ? 1 - clamp((hour - 6) / 6, 0, 1)
          : hour < 18 ? clamp((hour - 12) / 6, 0, 1) : 1;
      const length = reduceMotion ? 1 : 1 + Math.round(lowSun * 2);
      const shadowDx = hour < 12 ? -1 : 1;
      const shadowDy = hour < 10 ? 1 : hour < 14 ? 0 : -1;
      const alpha = .055 + lowSun * .09;
      ctx.save();
      ctx.fillStyle = '#354735';
      ctx.globalAlpha = alpha;
      for (const { x, y } of treeTiles) {
        for (let step = 1; step <= length; step += 1) {
          const shadowX = x + shadowDx * step;
          const shadowY = y + shadowDy * Math.ceil(step / 2);
          const code = canonicalTile(map.tiles?.[shadowY]?.[shadowX]);
          if (!['g', 'G'].includes(code) || isHomeLand(shadowX, shadowY)
            || nearBuilding(shadowX, shadowY) || nearAnchor(shadowX, shadowY)
            || isRoad(shadowX + .5, shadowY + .5)) continue;
          const left = shadowX * tile, top = shadowY * tile;
          // Break the cast mark into a soft, stepped canopy silhouette instead
          // of a single hard bar. All pixels stay inside the same grass cell.
          ctx.globalAlpha = alpha * .5;
          ctx.fillRect(left + 3, top + 9, tile - 6, 2);
          ctx.globalAlpha = alpha;
          ctx.fillRect(left + 1, top + 11, tile - 4, 2);
          ctx.globalAlpha = alpha * .38;
          ctx.fillRect(left + 5, top + 13, tile - 8, 1);
        }
      }
      ctx.restore();
    }
    function drawBuildingSunShadows(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      // Long low-angle light gives larger buildings a soft cast shadow at dawn
      // and dusk. Keep the mark on open grass only: paths, doors, landmarks and
      // all collision/interaction geometry remain untouched.
      const lowSun = hour >= 5 && hour < 6 ? hour - 5
        : hour >= 6 && hour < 9 ? 1 - clamp((hour - 6) / 3, 0, 1)
          : hour >= 16 && hour < 19 ? clamp((hour - 16) / 3, 0, 1)
            : hour >= 19 && hour < 20 ? 1 - clamp(hour - 19, 0, 1) : 0;
      if (lowSun <= .02) return;
      const direction = hour < 12 ? -1 : 1;
      const length = reduceMotion ? 1 : 1 + Math.round(lowSun * 2);
      ctx.save();
      ctx.fillStyle = '#354735';
      ctx.globalAlpha = .035 + lowSun * .055;
      for (const buildingData of map.buildings || []) {
        const edgeX = direction < 0 ? buildingData.x - 1 : buildingData.x + buildingData.w;
        for (let y = buildingData.y + 1; y < buildingData.y + buildingData.h; y += 2) {
          for (let step = 0; step < length; step += 1) {
            const x = edgeX + direction * step;
            const code = canonicalTile(map.tiles?.[y]?.[x]);
            if (!['g', 'G'].includes(code) || isHomeLand(x, y)
              || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
            ctx.fillRect(x * tile + 2, y * tile + 12, tile - 4, 2);
          }
        }
      }
      ctx.restore();
    }
    function drawBuildingWindowSpill(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const night = hour >= 19 ? clamp((hour - 19) / 2, 0, 1)
        : hour < 5 ? 1 : hour < 7 ? 1 - clamp((hour - 5) / 2, 0, 1) : 0;
      if (night <= .02) return;
      ctx.save();
      ctx.fillStyle = '#f0c778';
      ctx.globalAlpha = night * .09;
      for (const buildingData of map.buildings || []) {
        const doorData = buildingData.door && typeof buildingData.door === 'object' ? buildingData.door : null;
        const doorX = doorData ? Number(doorData.x) * tile : (Number(buildingData.x) + Number(buildingData.w) / 2) * tile - 4;
        const doorY = doorData ? Number(doorData.y) * tile : (Number(buildingData.y) + Number(buildingData.h)) * tile - 11;
        // A tiny amber pixel bloom ties the façade sconce to the established
        // night-lighting pass; it stays on the wall and never expands hit areas.
        ctx.fillStyle = '#ffd277';
        ctx.globalAlpha = night * .2;
        ctx.fillRect(doorX - 7, doorY + 2, 3, 3);
        ctx.globalAlpha = night * .07;
        ctx.fillRect(doorX - 9, doorY + 1, 7, 5);
        ctx.globalAlpha = night * .09;
        const windows = Array.isArray(buildingData.windows) && buildingData.windows.length
          ? buildingData.windows
          : [{ x: buildingData.x + 1, y: buildingData.y + 1 }, { x: buildingData.x + buildingData.w - 2, y: buildingData.y + 1 }];
        for (const windowTile of windows) {
          const wx = Number(windowTile.x), wy = Number(windowTile.y);
          if (!Number.isFinite(wx) || !Number.isFinite(wy)) continue;
          // A two-tile warm spill suggests interior life, but is painted only
          // onto clear grass and never across paths, entrances, or other places.
          for (const [dx, dy, width] of [[0, 1, 5], [0, 2, 3]]) {
            const x = wx + Math.floor(width / 2), y = wy + dy;
            const code = canonicalTile(map.tiles?.[y]?.[x]);
            if (!['g', 'G'].includes(code) || isHomeLand(x, y) || nearBuilding(x, y)
              || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
            ctx.fillRect(x * tile + 5, y * tile + 8, width, 1);
          }
        }
      }
      ctx.restore();
    }
    function drawWindowGroundPools(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const night = hour >= 19 ? clamp((hour - 19) / 2, 0, 1)
        : hour < 5 ? 1 : hour < 7 ? 1 - clamp((hour - 5) / 2, 0, 1) : 0;
      if (night <= .02) return;
      ctx.save();
      for (const buildingData of map.buildings || []) {
        const windows = Array.isArray(buildingData.windows) && buildingData.windows.length
          ? buildingData.windows
          : [{ x: buildingData.x + 1, y: buildingData.y + 1 }, { x: buildingData.x + buildingData.w - 2, y: buildingData.y + 1 }];
        for (const windowTile of windows) {
          const wx = Number(windowTile.x), wy = Number(windowTile.y);
          if (!Number.isFinite(wx) || !Number.isFinite(wy)) continue;
          // Warm light lands on only the first clear grass cell below each
          // window; keep roads, door approaches, and landmark targets legible.
          const x = wx + 1, y = wy + 3;
          if (!['g', 'G'].includes(canonicalTile(map.tiles?.[y]?.[x])) || isHomeLand(x, y)
            || nearBuilding(x, y) || nearAnchor(x, y) || isRoad(x + .5, y + .5)) continue;
          const pulse = reduceMotion ? .5 : .5 + .5 * Math.sin(now / 1600 + wx * .7 + wy);
          ctx.globalAlpha = night * (.045 + pulse * .035);
          ctx.fillStyle = '#f2c46c';
          const left = x * tile;
          ctx.fillRect(left + 5, y * tile + 11, 7, 1);
          ctx.globalAlpha *= .65;
          ctx.fillStyle = '#ffe6a2';
          ctx.fillRect(left + 8, y * tile + 12, 2, 1);
        }
      }
      ctx.restore();
    }
    function drawTreeDapple(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      // Sunlit canopy flecks peak around midday and fade cleanly at dusk. Keep
      // them on open grass just beyond each tree so the effect never paints over
      // roads, landmarks, water, buildings, or the tree's own sprite.
      const daylight = hour >= 7 && hour < 19
        ? Math.sin(Math.PI * (hour - 7) / 12) : 0;
      if (daylight < .03) return;
      const drift = reduceMotion ? 0 : Math.floor(now / 760) % 2;
      ctx.save();
      ctx.fillStyle = '#e5e5a0';
      ctx.globalAlpha = daylight * .12;
      for (const { x, y } of treeTiles) {
        const seed = (x * 17 + y * 31) % 4;
        const dx = x + (seed % 2 ? 1 : -1);
        const dy = y + (seed > 1 ? 1 : 0);
        const code = canonicalTile(map.tiles?.[dy]?.[dx]);
        if (!['g', 'G'].includes(code) || isHomeLand(dx, dy) || nearBuilding(dx, dy)
          || nearAnchor(dx, dy) || isRoad(dx + .5, dy + .5)) continue;
        ctx.fillRect(dx * tile + 4 + drift + seed % 3, dy * tile + 8, 2, 1);
        if (daylight > .55 && seed % 2 === 0) {
          ctx.fillRect(dx * tile + 9 - drift, dy * tile + 5 + seed % 2, 1, 1);
        }
      }
      ctx.restore();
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
        ctx.fillRect(x * tile + 5 + sway, y * tile - 1, 3, 2);
      }
    }
    function drawMorningMist(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const dawn = hour >= 4.5 && hour < 9
        ? Math.sin(clamp((hour - 4.5) / 4.5, 0, 1) * Math.PI) : 0;
      if (dawn <= .02 || !mistMarks.length) return;
      const drift = reduceMotion ? 0 : Math.sin(now / 4200) * 2;
      ctx.save();
      ctx.fillStyle = '#e1eee0';
      for (const mark of mistMarks) {
        const x = mark.x * tile, y = mark.y * tile;
        const wave = reduceMotion ? .5 : .5 + .5 * Math.sin(now / 1450 + mark.phase);
        ctx.globalAlpha = dawn * (.045 + wave * .055);
        // Low broken strips sit just above the bank, reading as thin mist rather
        // than a fog overlay; their tiny drift never obscures actors or controls.
        ctx.fillRect(Math.round(x + 2 + drift), y + 3, 6, 1);
        ctx.fillRect(Math.round(x + 7 - drift * .5), y + 5, 4, 1);
      }
      ctx.restore();
    }
    function drawFireflies(now = elapsed) {
      const hour = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      const night = hour >= 19 ? clamp((hour - 19) / 2, 0, 1)
        : hour < 5 ? 1 : hour < 7 ? 1 - clamp((hour - 5) / 2, 0, 1) : 0;
      if (night <= .01 || !fireflyMarks.length) return;
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      for (const mark of fireflyMarks) {
        const pulse = reduceMotion ? .45 : .5 + .5 * Math.sin(seconds * 1.35 + mark.seed);
        if (pulse < .3) continue;
        const drift = reduceMotion ? 0 : Math.sin(seconds * .42 + mark.seed) * 2;
        const x = mark.x * tile + 5 + (mark.seed % 5) + drift;
        const y = mark.y * tile + 6 + (mark.seed % 7);
        ctx.globalAlpha = night * (.25 + pulse * .55);
        ctx.fillStyle = mark.seed % 3 ? '#f4e78b' : '#bde9a2';
        ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
        if (pulse > .78) {
          ctx.globalAlpha = night * .12;
          ctx.fillRect(Math.round(x) - 2, Math.round(y) - 1, 6, 4);
        }
      }
      ctx.restore();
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
    function drawWindowGlow(gameTime, now = elapsed) {
      const value = ((smoothClock(now) % 1440) + 1440) % 1440 / 60;
      // Keep windows dim through the day, then fade them in/out over the same
      // dawn and dusk bands as the scene tint rather than switching at an hour.
      const night = value >= 20 || value < 5 ? 1
        : value >= 17 ? clamp((value - 17) / 3, 0, 1)
          : value >= 5 && value < 9 ? 1 - clamp((value - 5) / 4, 0, 1) : 0;
      if (night <= 0.01) return;
      ctx.save();
      for (const item of map.buildings || []) {
        const windows = Array.isArray(item.windows) && item.windows.length
          ? item.windows
          : [{ x: item.x + 1, y: item.y + 1 }, { x: item.x + item.w - 2, y: item.y + 1 }];
        for (const windowTile of windows) {
          const wx = Number(windowTile.x) * tile + 3, wy = Number(windowTile.y) * tile + 4;
          const pulse = reduceMotion ? 0 : Math.sin(now / 1700 + Number(windowTile.x) * .83 + Number(windowTile.y) * .57) * .035;
          const windowAlpha = night * (.78 + pulse);
          // A one-pixel warm spill ties the lit window into the wall without
          // obscuring the building silhouette or changing its click target.
          ctx.globalAlpha = windowAlpha * .22;
          ctx.fillStyle = '#ffcf75';
          ctx.fillRect(wx - 1, wy - 1, tile - 4, 8);
          ctx.globalAlpha = windowAlpha;
          ctx.fillStyle = '#ffd477';
          ctx.fillRect(wx, wy, tile - 6, 6);
          // A tiny stepped spill below the sill ties the warm window to the
          // façade without creating a broad halo over nearby labels or targets.
          ctx.globalAlpha = windowAlpha * .16;
          ctx.fillStyle = '#ffbd63';
          ctx.fillRect(wx + 1, wy + 7, tile - 8, 2);
          ctx.globalAlpha = windowAlpha;
          ctx.fillStyle = '#fff0b0'; ctx.fillRect(wx + 1, wy + 1, 2, 2);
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
        const gait = ((frame % 4) + 4) % 4;
        const rowOffset = { down: 0, left: 1, right: 2, up: 3 }[direction] ?? 0;
        const row = group.y + rowOffset;
        const column = group.x + gait;
        const sourceX = column * 17, sourceY = row * 17;
        // Four distance-synchronised poses keep the feet moving with the route
        // instead of applying an unrelated frame-rate-driven bob.
        const bob = gait === 1 || gait === 3 ? 1 : 0;
        ctx.save();
        // The atlas sprites have no reliable contact shadow. A tiny stepped
        // shadow anchors every resident to the ground and keeps the feet
        // readable over both bright grass and paved paths.
        ctx.fillStyle = '#344336';
        ctx.globalAlpha = .24;
        ctx.fillRect(Math.round(point.x) - 5, Math.round(point.y) + 5, 10, 2);
        ctx.fillStyle = '#344336';
        ctx.globalAlpha = .12;
        ctx.fillRect(Math.round(point.x) - 7, Math.round(point.y) + 6, 14, 1);
        ctx.globalAlpha = 1;
        ctx.translate(Math.round(point.x), Math.round(point.y - 4 + bob));
        ctx.scale(1, 1);
        ctx.drawImage(characters, sourceX, sourceY, 16, 16, -8, -8, 16, 16);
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
      ctx.fillStyle = '#fff5cd'; ctx.strokeStyle = '#4b4030'; ctx.lineWidth = 2;
      ctx.fillRect(left, top, layout.width, 19); ctx.strokeRect(left, top, layout.width, 19);
      ctx.fillStyle = '#fff5cd'; ctx.fillRect(px - 3, top + 17, 6, 4);
      ctx.fillStyle = '#423a2d'; ctx.fillText(layout.text, px, top + 9);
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
      drawTreeShadows(elapsed);
      drawCloudShadows(elapsed);
      drawBuildingSunShadows(elapsed);
      drawBuildingWindowSpill(elapsed);
      drawWindowGroundPools(elapsed);
      drawTreeDapple(elapsed);
      drawCanopyLight(elapsed);
      drawSeasonalCanopy(elapsed);
      drawGoldenHourGround(elapsed);
      drawSeasonalGround(elapsed);
      drawMoonlitCanopy(elapsed);
      drawMorningDew(elapsed);
      drawMorningMist(elapsed);
      drawFireflies(elapsed);
      drawWater(elapsed);
      drawCanopyShadows(elapsed);
      drawMeadowShade(elapsed);
      drawGrassBreeze(elapsed);
      drawFlowerLayer(elapsed);
      drawShoreReeds(elapsed);
      drawFarmAnimation(elapsed);
      drawTreeMotion(elapsed);
      drawWindowGlow(state.gameTime, now);
      drawAmbient(elapsed);
      drawStreetLights(state.gameTime, now);
      drawBuildingMotion(elapsed);
      drawParkPetals(elapsed);
      drawMarketAwning(elapsed);
      drawTownEvents(elapsed);
      const actors = [];
      // Sort by the residents' interpolated ground position so the lower sprite
      // is drawn in front, just like an overhead 2D game. Stable ID ordering
      // keeps residents at the same depth from flickering across state polls.
      const residents = [...(state.residents || [])].map(resident => {
        const walk = walks.get(resident.id);
        const point = walk
          ? pointAt(walk, clamp((elapsed - walk.start) / walk.duration, 0, 1))
          : pos(resident.location);
        return { resident, depth: point.y };
      }).sort((a, b) => a.depth - b.depth || String(a.resident.id).localeCompare(String(b.resident.id)));
      for (const { resident } of residents) {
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
              frame: Math.floor(((walk.distanceOffset || 0) + walk.length) / 5) % 4,
            });
            walks.delete(resident.id); point = pos(resident.location);
          }
        }
        const arrival = arrivals.get(resident.id);
        if (arrival) {
          settling = clamp((elapsed - arrival.start) / 220, 0, 1);
          direction = arrival.direction || direction;
          if (settling >= 1) arrivals.delete(resident.id);
        }
        const spritePoint = settling < 1 ? { ...point, y: point.y - (1 - settling) * 2 } : point;
        // A compact stepped ground shadow keeps residents visually grounded over
        // roads, grass and water-side tiles. It follows the interpolated feet,
        // but never changes the walk grid or the resident's hit target.
        ctx.save();
        const hour = ((smoothClock(elapsed) % 1440) + 1440) % 1440 / 60;
        const night = hour >= 20 || hour < 5 ? 1
          : hour < 7 ? 1 - clamp((hour - 5) / 2, 0, 1)
            : hour >= 18 ? clamp((hour - 18) / 2, 0, 1) : 0;
        // Low morning/evening light stretches the contact shadow away from the
        // sun; noon keeps it compact. The offset follows the clock but remains
        // deliberately small so it reads as grounding, not a second sprite.
        const lowSun = Math.max(
          hour >= 5 && hour < 12 ? 1 - clamp((hour - 5) / 7, 0, 1) : 0,
          hour >= 12 && hour < 20 ? clamp((hour - 12) / 8, 0, 1) : 0,
        );
        const shadowX = hour < 12 ? -Math.round(lowSun * 3) : Math.round(lowSun * 3);
        const shadowY = hour < 10 ? Math.round(lowSun * 2) : hour >= 14 ? -Math.round(lowSun * 2) : 0;
        const shadowLeft = Math.round(spritePoint.x - 4 + shadowX);
        const shadowTop = Math.round(spritePoint.y + 4 + shadowY);
        ctx.globalAlpha = .19 + night * .09;
        ctx.fillStyle = night > .55 ? '#283d45' : '#352f28';
        ctx.fillRect(shadowLeft, shadowTop, 8, 1);
        ctx.fillRect(shadowLeft - 2, shadowTop + 1, 12, 2);
        ctx.fillRect(shadowLeft, shadowTop + 3, 8, 1);
        // A restrained cool edge separates feet from dark grass at night without
        // changing the shadow footprint or the resident's interpolated position.
        if (night > .15) {
          ctx.globalAlpha = night * .12;
          ctx.fillStyle = '#a7c9c1';
          ctx.fillRect(shadowLeft + 1, shadowTop + 4, 6, 1);
        }
        ctx.restore();
        const frame = walking ? Math.floor(((walk.distanceOffset || 0) + (point.distance || 0)) / 5) % 4 : 0;
        const priorDirection = facing.get(resident.id) || direction;
        let turn = turns.get(resident.id);
        if (direction !== priorDirection && walking) {
          turn = { from: priorDirection, to: direction, start: elapsed };
          turns.set(resident.id, turn);
        }
        let turnProgress = 1;
        if (turn) {
          turnProgress = clamp((elapsed - turn.start) / 110, 0, 1);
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
        drawActivityVisual(resident, spritePoint, walking, null, null, direction);
        drawResidentFocus(resident, spritePoint, walking);
        actors.push({ resident, point: spritePoint });
      }
      drawHoverTarget();
      const lighting = tone(state.gameTime, now); // visual clock is eased across state polls
      if (lighting.alpha) { ctx.fillStyle = lighting.color; ctx.globalAlpha = lighting.alpha; ctx.fillRect(0, 0, cols * tile, rows * tile); ctx.globalAlpha = 1; } // preserve the continuous day/night wash
      drawFireflies(now);
      drawWeather(state.weather, elapsed); // weather particles remain on the animation clock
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
      ctx.restore(); canvas.dataset.phase = phase(state.gameTime);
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
        const blend = 1 - Math.exp(-delta / 85);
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
    function updateZoomLabel(value = aimZoom) {
      const label = document.querySelector('#map-zoom-label');
      if (label) label.textContent = `视野 ${Math.round(value * 100)}%`;
    }
    function setMapActionStatus(message) {
      const status = document.querySelector('#map-action-status');
      if (!status) return;
      status.textContent = message;
      clearTimeout(setMapActionStatus.timer);
      setMapActionStatus.timer = setTimeout(() => { status.textContent = ''; }, 2200);
    }
    function releaseResidentFollow() {
      // A manual map selection is an explicit camera decision. Stop following a
      // previously selected resident before opening another location, otherwise
      // the next animation frame can pull the camera away from the clicked place.
      autoFollow = false;
      followedResident = null;
      selectedResident = null;
      panInertia = null;
    }
    function resetCamera() {
      releaseResidentFollow();
      aimZoom = zoom = START_ZOOM; aimCamX = camX = 0; aimCamY = camY = 0;
      clampCamera(); updateZoomLabel(); setMapActionStatus('已重置地图视角'); draw(); scheduleFrame();
    }
    function zoomBy(factor) {
      aimZoom = clamp(aimZoom * factor, .75, 2.5);
      if (reduceMotion) { zoom = aimZoom; camX = aimCamX; camY = aimCamY; }
      clampCamera(); updateZoomLabel(); setMapActionStatus(`地图缩放至 ${Math.round(aimZoom * 100)}%`); draw(); scheduleFrame();
    }
    function residentPoint(resident) {
      const walk = walks.get(resident.id);
      return walk ? pointAt(walk, clamp((elapsed - walk.start) / walk.duration, 0, 1)) : pos(resident.location);
    }
    function locateResident() {
      const residents = state?.residents || [];
      if (!residents.length) { setMapActionStatus('暂无可定位居民'); return false; }
      const awake = residents.filter(item => item.action !== 'sleep');
      // Keep the locator useful at night: when everyone is asleep, cycle through
      // all residents instead of leaving the map button with no effect.
      const candidates = awake.length ? awake : residents;
      // Repeated presses walk through each candidate instead of trapping the
      // locator on the first entry in the API's stable list.
      const current = candidates.findIndex(item => item.id === lastLocatedResident);
      const resident = candidates[(current + 1) % candidates.length];
      if (!resident) return false;
      lastLocatedResident = resident.id;
      const point = residentPoint(resident);
      followedResident = resident.id; selectedResident = resident.id; autoFollow = true; panInertia = null;
      aimZoom = Math.max(aimZoom, 1.35);
      const followScale = Math.min(width / (cols * tile), height / (rows * tile)) * aimZoom;
      aimCamX = (cols * tile / 2 - point.x) * followScale;
      aimCamY = (rows * tile / 2 - point.y) * followScale;
      clampCamera(); draw(); scheduleFrame();
      setMapActionStatus(`正在定位：${resident.name || '居民'}`);
      return true;
    }
    const hitResident = (worldX, worldY) => {
      // Keep resident targets comfortably tappable even when the map is zoomed
      // out: thresholds are world-space, so convert minimum screen-space radii
      // back through the current camera scale before comparing.
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * zoom;
      const hitX = Math.max(tile * .95, 14 / Math.max(.001, scale));
      const hitY = Math.max(tile * 1.4, 18 / Math.max(.001, scale));
      return (state?.residents || []).reduce((best, resident) => {
        const point = residentPoint(resident), dx = Math.abs(worldX - point.x), dy = Math.abs(worldY - point.y);
        if (dx >= hitX || dy >= hitY) return best;
        const distance = (dx / hitX) ** 2 + (dy / hitY) ** 2;
        return !best || distance < best.distance ? { resident, distance } : best;
      }, null)?.resident;
    };
    const hitBuilding = (worldX, worldY) => {
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * zoom;
      // Add a small screen-space halo for taps without expanding buildings so
      // far that adjacent landmarks become ambiguous.
      const halo = 5 / Math.max(.001, scale);
      return (map.buildings || []).find(item => worldX >= item.x * tile - 4 - halo
        && worldX <= (item.x + item.w) * tile + 4 + halo && worldY >= item.y * tile - 10 - halo
        && worldY <= (item.y + item.h + 1) * tile + halo);
    };
    const hitPlace = (worldX, worldY) => Object.entries(anchors).find(([, point]) => Math.abs(worldX - point.x * tile) <= tile * 1.5
      && Math.abs(worldY - point.y * tile) <= tile * 1.5);
    function drawHoverTarget() {
      if (!hoverHit || drag) return;
      let point = hoverHit.point;
      let label = hoverHit.label;
      ctx.save();
      ctx.globalAlpha = .82;
      ctx.strokeStyle = '#ffe29a';
      ctx.fillStyle = '#263a2dcc';
      ctx.lineWidth = 1;
      if (hoverHit.type === 'resident') {
        const resident = (state?.residents || []).find(item => item.id === hoverHit.id);
        if (!resident) { ctx.restore(); return; }
        point = residentPoint(resident);
        label = resident.name || '居民';
        ctx.beginPath(); ctx.ellipse(point.x, point.y + 3, 9, 11, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (hoverHit.type === 'building') {
        const buildingData = (map.buildings || []).find(item => item.id === hoverHit.id);
        if (!buildingData) { ctx.restore(); return; }
        point = { x: (buildingData.x + buildingData.w / 2) * tile, y: (buildingData.y + buildingData.h / 2) * tile };
        label = buildingData.name || '地点';
        ctx.strokeRect(buildingData.x * tile - 2, buildingData.y * tile - 3, buildingData.w * tile + 4, buildingData.h * tile + 6);
      } else if (hoverHit.type === 'place') {
        const anchor = anchors[hoverHit.id];
        if (!anchor) { ctx.restore(); return; }
        point = { x: anchor.x * tile, y: anchor.y * tile };
        label = placeNames[hoverHit.id] || hoverHit.id;
        ctx.beginPath(); ctx.arc(point.x, point.y, 11, 0, Math.PI * 2); ctx.stroke();
      }
      if (point && label) {
        ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const width = Math.min(116, Math.max(34, Math.ceil(ctx.measureText(label).width) + 10));
        const top = point.y - (hoverHit.type === 'resident' ? 24 : 18);
        ctx.fillStyle = '#263a2de8'; ctx.fillRect(point.x - width / 2, top - 6, width, 12);
        ctx.strokeStyle = '#f1d47c'; ctx.strokeRect(point.x - width / 2 + .5, top - 5.5, width - 1, 11);
        ctx.fillStyle = '#fff2b5'; ctx.fillText(label, point.x, top);
      }
      ctx.restore();
    }
    const updateHover = event => {
      const { x: worldX, y: worldY } = worldPoint(event);
      const resident = hitResident(worldX, worldY);
      if (resident) {
        hoverHit = { type: 'resident', id: resident.id };
        return resident;
      }
      const building = hitBuilding(worldX, worldY);
      if (building) {
        hoverHit = { type: 'building', id: building.id };
        return building;
      }
      const place = hitPlace(worldX, worldY);
      hoverHit = place ? { type: 'place', id: place[0] } : null;
      return place;
    };
    const canvasPoint = event => {
      const rect = canvas.getBoundingClientRect();
      return { x: (event.clientX - rect.left) * width / Math.max(1, rect.width),
        y: (event.clientY - rect.top) * height / Math.max(1, rect.height) };
    };
    const worldPoint = event => {
      const { x, y } = canvasPoint(event);
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * zoom;
      return { x: (x - width / 2 - camX) / scale + cols * tile / 2,
        y: (y - height / 2 - camY) / scale + rows * tile / 2 };
    };
    const down = event => {
      if (event.target.closest?.('button')) return;
      // Only the primary pointer should own the camera gesture. Without this,
      // right-click or a second touch can replace the active drag and make the
      // map appear to ignore the original pointer until it is released.
      if (event.button !== 0 || event.isPrimary === false) return;
      autoFollow = false; panInertia = null;
      hoverHit = null;
      canvas.style.cursor = 'grabbing';
      drag = { x: event.clientX, y: event.clientY, cx: camX, cy: camY, id: event.pointerId, moved: false, lastX: event.clientX, lastY: event.clientY, lastTime: performance.now(), vx: 0, vy: 0 };
      canvas.setPointerCapture?.(event.pointerId);
    };
    const move = event => {
      if (drag?.id !== event.pointerId) {
        const hit = updateHover(event);
        canvas.style.cursor = hit ? 'pointer' : 'grab';
        draw();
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
    const up = event => {
      if (drag?.id !== event.pointerId) return;
      if (drag.moved) {
        suppressClickUntil = performance.now() + 100;
        const speed = Math.hypot(drag.vx, drag.vy);
        if (!reduceMotion && speed > .12) panInertia = { vx: drag.vx, vy: drag.vy };
        setMapActionStatus('地图已平移');
      }
      drag = null; canvas.style.cursor = 'grab'; scheduleFrame();
    };
    const cancel = event => {
      if (drag?.id !== event.pointerId) return;
      // A cancelled touch/pointer must never become a fling: the browser has
      // already taken over the gesture, so its last velocity is not meaningful.
      drag = null; panInertia = null; suppressClickUntil = performance.now() + 100; canvas.style.cursor = 'grab';
    };
    const lostCapture = event => cancel(event);
    const blur = () => {
      if (!drag) return;
      drag = null; panInertia = null; suppressClickUntil = performance.now() + 100; canvas.style.cursor = 'grab';
    };
    const click = event => {
      if (performance.now() < suppressClickUntil || event.target.closest?.('button')) return;
      const { x: worldX, y: worldY } = worldPoint(event);
      const resident = hitResident(worldX, worldY);
      if (resident) {
        const point = residentPoint(resident);
        followedResident = resident.id; selectedResident = resident.id; lastLocatedResident = resident.id; autoFollow = true;
        if (aimZoom < 1.35) aimZoom = 1.35;
        const followScale = Math.min(width / (cols * tile), height / (rows * tile)) * aimZoom;
        aimCamX = (cols * tile / 2 - point.x) * followScale;
        aimCamY = (rows * tile / 2 - point.y) * followScale;
        clampCamera(); canvas.dispatchEvent(new CustomEvent('pixel-resident', { detail: resident.id, bubbles: true })); setMapActionStatus(`已选中居民：${resident.name || '居民'}`); scheduleFrame(); return;
      }
      selectedResident = null;
      const building = hitBuilding(worldX, worldY);
      if (building) {
        releaseResidentFollow();
        canvas.dispatchEvent(new CustomEvent('pixel-location', { detail: building.id, bubbles: true }));
        setMapActionStatus(`已选中地点：${building.name || '建筑'}`);
        draw(); scheduleFrame();
        return;
      }
      const place = hitPlace(worldX, worldY);
      if (place) {
        releaseResidentFollow();
        canvas.dispatchEvent(new CustomEvent('pixel-location', { detail: place[0], bubbles: true }));
        setMapActionStatus(`已选中地点：${placeNames[place[0]] || place[0]}`);
        draw(); scheduleFrame();
        return;
      }
      releaseResidentFollow();
      draw(); scheduleFrame();
    };
    const wheel = event => {
      event.preventDefault();
      const pointer = canvasPoint(event);
      // WheelEvent.deltaY is pixels on most mice, but line/page units on
      // keyboard-like and some touchpad inputs. Normalize before applying the
      // exponential zoom so one notch feels consistent across devices.
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
      const base = Math.min(width / (cols * tile), height / (rows * tile));
      const old = base * aimZoom, nextZoom = clamp(aimZoom * Math.exp(-clamp(delta, -1200, 1200) * .0012), .75, 2.5), next = base * nextZoom;
      const worldX = (pointer.x - width / 2 - aimCamX) / old, worldY = (pointer.y - height / 2 - aimCamY) / old;
      aimZoom = nextZoom; aimCamX = pointer.x - width / 2 - worldX * next; aimCamY = pointer.y - height / 2 - worldY * next;
      if (reduceMotion) { zoom = aimZoom; camX = aimCamX; camY = aimCamY; }
      clampCamera(); updateZoomLabel(); setMapActionStatus(`滚轮缩放至 ${Math.round(aimZoom * 100)}%`); draw(); scheduleFrame();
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
      else if (event.key === '+' || event.key === '=') aimZoom = clamp(aimZoom * 1.2, .75, 2.5);
      else if (event.key === '-' || event.key === '_') aimZoom = clamp(aimZoom / 1.2, .75, 2.5);
      else if (event.key === 'Home') { resetCamera(); event.preventDefault(); return; }
      else handled = false;
      if (!handled) return;
      event.preventDefault(); autoFollow = false; followedResident = null; panInertia = null;
      if (reduceMotion) { zoom = aimZoom; camX = aimCamX; camY = aimCamY; }
      updateZoomLabel();
      clampCamera();
      setMapActionStatus(key === '+' || key === '=' ? `地图缩放至 ${Math.round(aimZoom * 100)}%` : key === '-' || key === '_' ? `地图缩放至 ${Math.round(aimZoom * 100)}%` : '地图视角已移动');
      draw(); scheduleFrame();
    };
    const leave = () => { if (drag) return; if (!hoverHit) return; hoverHit = null; canvas.style.cursor = 'grab'; draw(); };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', leave); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', cancel); canvas.addEventListener('lostpointercapture', lostCapture); window.addEventListener('blur', blur); canvas.addEventListener('click', click); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('keydown', keydown);
    const resetButton = document.querySelector('#map-reset');
    const zoomOutButton = document.querySelector('#map-zoom-out');
    const locateButton = document.querySelector('#map-locate');
    const zoomInButton = document.querySelector('#map-zoom-in');
    resetButton?.addEventListener('click', resetCamera);
    const zoomOut = () => zoomBy(1 / 1.2);
    const zoomIn = () => zoomBy(1.2);
    const locate = locateResident;
    zoomOutButton?.addEventListener('click', zoomOut);
    zoomInButton?.addEventListener('click', zoomIn);
    locateButton?.addEventListener('click', locate);
    const motionChanged = event => { reduceMotion = event.matches; if (reduceMotion) { walks.clear(); arrivals.clear(); } draw(); if (!reduceMotion) scheduleFrame(); };
    const refresh = () => { const current = getState?.(); if (current) state = current; draw(); scheduleFrame(); };
    const resizeObserver = typeof window.ResizeObserver === 'function' ? new window.ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);
    if (!resizeObserver) window.addEventListener('resize', resize);
    resize(); scheduleFrame();
    if (reduceMotionQuery?.addEventListener) reduceMotionQuery.addEventListener('change', motionChanged);
    document.addEventListener('visibilitychange', resumeFrame);
    canvas.__pixelSceneRefresh = refresh;
    const cleanup = () => { disposed = true; cancelAnimationFrame(raf); resizeObserver?.disconnect(); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', resumeFrame); resetButton?.removeEventListener('click', resetCamera); zoomOutButton?.removeEventListener('click', zoomOut); locateButton?.removeEventListener('click', locate); zoomInButton?.removeEventListener('click', zoomIn); if (reduceMotionQuery?.removeEventListener) reduceMotionQuery.removeEventListener('change', motionChanged); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', leave); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', cancel); canvas.removeEventListener('lostpointercapture', lostCapture); window.removeEventListener('blur', blur); canvas.removeEventListener('click', click); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('keydown', keydown); delete canvas.__pixelSceneRefresh; if (canvas.__pixelSceneCleanup === cleanup) delete canvas.__pixelSceneCleanup; };
    canvas.__pixelSceneCleanup = cleanup;
    return cleanup;
  }
  window.PixelScene = { mount, refresh: canvas => canvas?.__pixelSceneRefresh?.() };
})();
