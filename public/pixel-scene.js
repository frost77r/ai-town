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
  const colors = { G: '#78a95e', D: '#b89a68', W: '#57989a', B: '#8d6845', F: '#7da34e', T: '#397247', f: '#d6c38b', S: '#91a477' };
  const palette = { mei: '#e9a878', jun: '#6d9db1', an: '#a38ab4', bo: '#6da894', qing: '#e2bf69', lin: '#91a77d', wei: '#d87e70', tao: '#64a8b3', yue: '#aa86c0', ke: '#83ae8f', ning: '#a5c277', mo: '#c89867' };
  const placeNames = { square: '广场', cafe: '咖啡馆', library: '图书馆', park: '公园', market: '市场', bakery: '面包房', clinic: '诊所', school: '学校', workshop: '工坊', river: '河岸', homes: '住宅区', townhall: '镇公所' };
  const placeIdByName = new Map(Object.entries(placeNames).map(([id, name]) => [name, id]));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const supportedSpeeds = new Set([1, 2, 4]);
  const simulationSpeed = state => {
    const speed = Number(state?.speed);
    return supportedSpeeds.has(speed) ? speed : 1;
  };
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
    let width = 1, height = 1, dpr = 1, zoom = 1, camX = 0, camY = 0;
    let aimZoom = 1, aimCamX = 0, aimCamY = 0;
    let drag = null, suppressClickUntil = 0, raf = null, last = null, elapsed = 0, visualElapsed = 0, activityElapsed = 0, pendingFrameDelta = 0, state;
    const performanceNow = () => {
      try {
        const now = globalThis.performance?.now?.();
        return Number.isFinite(now) ? Math.max(visualElapsed, now) : visualElapsed;
      } catch {
        return visualElapsed;
      }
    };
    const acceptVisualTime = rawNow => {
      const candidate = Number.isFinite(rawNow) ? rawNow : performanceNow();
      return Math.max(visualElapsed, candidate);
    };
    let panInertia = null;
    let visualClock = null, visualClockTarget = null, visualClockStart = 0, visualClockChangedAt = 0;
    let staticCanvas = null, staticCtx = null, staticDirty = true;
    let disposed = false;
    const reduceMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reduceMotion = !!reduceMotionQuery?.matches;
    let autoFollow = true, followedResident = null, selectedResident = null;
    const previous = new Map(), walks = new Map(), arrivals = new Map(), facing = new Map(), turns = new Map(), bubbles = new Map();
    const drawOrder = [], drawEntryPool = [];
    const travelKeys = new Map();
    const travelRetryAt = new Map();
    const travelRetryAttempts = new Map();
    const routeCache = new Map();
    let followPoint = null;
    const stationCandidatesCache = new Map(), stationAssignments = new Map(), lastVisualPoints = new Map(), stalledTravelPoints = new Map();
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
      ? ({ g: 'G', G: 'G', f: 'G', r: 'D', w: 'W', b: 'B', t: 'F', c: 'F', F: 'f', T: 'T', m: 'S', l: 'L', p: 'S', h: 'G' }[code] || code)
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
        const dx = node.point.x * tile - target.x, dy = node.point.y * tile - target.y;
        const distanceSquared = dx * dx + dy * dy;
        return !best || distanceSquared < best.distanceSquared ? { key, distanceSquared } : best;
      }, null);
      const source = nearest(start), destination = nearest(finish);
      if (!source || !destination) return null;
      // A head index avoids repeated array re-shifting on long expanded maps.
      const queue = [source.key], previousNode = new Map([[source.key, null]]);
      for (let head = 0; head < queue.length && !previousNode.has(destination.key); head += 1) {
        const current = queue[head];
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
    const waterMarks = [], shoreMarks = [], farmTiles = [], treeTiles = [], lampTiles = [];
    for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
      const code = canonicalTile(map.tiles?.[y]?.[x]);
      if (code === 'W' && !isHomeLand(x, y) && (x * 7 + y * 11) % 5 <= 1) {
        waterMarks.push({ x, y, offset: (x * 2 + y) % 4, row: (x + y) % 8, color: (x + y) % 3 ? '#a7d9ca' : '#c1e4d0' });
      }
      if (code === 'W' && !isHomeLand(x, y)) {
        const edges = [[-1, 0, 'left'], [1, 0, 'right'], [0, -1, 'top'], [0, 1, 'bottom']];
        for (const [dx, dy, side] of edges) {
          const adjacent = canonicalTile(map.tiles?.[y + dy]?.[x + dx]);
          if (adjacent !== 'W' && adjacent !== 'B') shoreMarks.push({ x, y, side, phase: (x * 13 + y * 7 + dx * 3 + dy) % 17 });
        }
      }
      if (code === 'F') farmTiles.push({ x, y });
      if (code === 'T') treeTiles.push({ x, y });
      if (['L', 'l'].includes(code)) lampTiles.push({ x, y });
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
    const stationOffsets = [
      [0, 0], [-.68, 0], [.68, 0], [0, -.62], [0, .62],
      [-.52, -.52], [.52, -.52], [-.52, .52], [.52, .52], [-1.05, 0], [1.05, 0],
      [-1.05, -.62], [1.05, -.62], [-1.05, .62], [1.05, .62],
      // If the immediate landmark perimeter is blocked or fully occupied, look
      // one more tile outward for reachable ground instead of stacking actors
      // or falling back onto a building/anchor tile.
      [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2],
      [2, -1], [2, 0], [2, 1], [2, 2], [1, 2],
      [0, 2], [-1, 2], [-2, 2], [-2, 1], [-2, 0], [-2, -1],
    ];
    const stationPointKey = point => `${Math.round(point.x * 10)}:${Math.round(point.y * 10)}`;
    const stationCandidates = location => {
      if (stationCandidatesCache.has(location)) return stationCandidatesCache.get(location);
      const origin = pos(location), originTile = { x: Math.floor(origin.x / tile), y: Math.floor(origin.y / tile) };
      const canRouteFromOrigin = typeof map.tileRouteMotion === 'function'
        && Boolean(map.walkableIndex?.[`${originTile.x},${originTile.y}`]);
      const candidates = [];
      for (const [dx, dy] of stationOffsets) {
        const point = { x: origin.x + dx * tile, y: origin.y + dy * tile };
        const tileX = Math.floor(point.x / tile), tileY = Math.floor(point.y / tile);
        const walkable = map.walkableIndex?.[`${tileX},${tileY}`];
        const insideBuilding = (map.buildings || []).some(item => point.x >= item.x * tile + 2 && point.x <= (item.x + item.w) * tile - 2
          && point.y >= item.y * tile + 2 && point.y <= (item.y + item.h) * tile - 2);
        if (tileX < 0 || tileY < 0 || tileX >= cols || tileY >= rows || !walkable || insideBuilding) continue;
        if (canRouteFromOrigin && !map.tileRouteMotion(originTile, { x: tileX, y: tileY })) continue;
        // Snap to the center of an actual walkable tile. Fractional offsets can
        // otherwise land on water/props despite their anchor tile being clear.
        const station = { x: (tileX + .5) * tile, y: (tileY + .5) * tile };
        if (!candidates.some(existing => Math.hypot(existing.x - station.x, existing.y - station.y) < tile * .45)) candidates.push(station);
      }
      // Legacy maps may not expose a walkability index; retain their anchor
      // behavior rather than making residents disappear from the scene.
      if (!candidates.length) candidates.push(origin);
      stationCandidatesCache.set(location, candidates);
      return candidates;
    };
    function refreshStationAssignments() {
      const active = new Set((state?.residents || []).map(resident => resident.id));
      for (const id of stationAssignments.keys()) if (!active.has(id)) stationAssignments.delete(id);
      const grouped = new Map();
      for (const resident of state?.residents || []) {
        if (!resident.location) continue;
        if (!grouped.has(resident.location)) grouped.set(resident.location, []);
        grouped.get(resident.location).push(resident);
      }
      for (const [location, residents] of grouped) {
        const candidates = stationCandidates(location);
        const occupied = new Set();
        const pending = [];
        const orderedResidents = [...residents].sort((a, b) => {
          const left = String(a.id), right = String(b.id);
          return left < right ? -1 : left > right ? 1 : 0;
        });
        for (const resident of orderedResidents) {
          const current = stationAssignments.get(resident.id);
          const candidate = current && current.location === location
            ? candidates.find(item => stationPointKey(item) === current.key) : null;
          if (candidate && !occupied.has(stationPointKey(candidate))) {
            stationAssignments.set(resident.id, { location, x: candidate.x, y: candidate.y, key: stationPointKey(candidate) });
            occupied.add(stationPointKey(candidate));
          } else pending.push(resident);
        }
        for (const resident of pending) {
          const candidate = candidates.find(item => !occupied.has(stationPointKey(item))) || candidates[occupied.size % candidates.length];
          stationAssignments.set(resident.id, { location, x: candidate.x, y: candidate.y, key: stationPointKey(candidate) });
          occupied.add(stationPointKey(candidate));
        }
      }
    }
    const stationFor = resident => {
      const station = stationAssignments.get(resident?.id);
      return station && station.location === resident?.location ? station : pos(resident?.location);
    };
    function stationForLocation(location, resident) {
      if (resident?.location === location) return stationFor(resident);
      const candidates = stationCandidates(location);
      if (!candidates.length) return pos(location);
      // A state poll can replace the resident's source assignment with the new
      // destination before the route is built. Choose a stable safe source slot
      // instead of restarting from the landmark anchor, which may be inside a
      // building on the expanded map.
      return candidates[residentSeed(resident?.id) % candidates.length];
    }
    function visualPointFor(resident) {
      const walk = walks.get(resident?.id);
      if (walk) return pointAt(walk, motionProgress(walk));
      const arrival = arrivals.get(resident?.id);
      if (arrival) {
        const sample = arrivalSample(arrival);
        return { ...sample.point, dir: arrival.direction || 'down' };
      }
      if (isTraveling(resident)) {
        const stalled = stalledTravelPoints.get(resident?.id);
        if (stalled?.location === resident?.location) return stalled;
      } else stalledTravelPoints.delete(resident?.id);
      return stationFor(resident);
    }
    const fallbackRoute = (from, to) => {
      const a = pos(from), b = pos(to), midX = Math.round((a.x + b.x) / (2 * tile)) * tile;
      return [{ x: a.x, y: a.y }, { x: midX, y: a.y }, { x: midX, y: b.y }, { x: b.x, y: b.y }]
        .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y);
    };
    const roadNeighbors = new Map();
    for (const edge of roadPaths) {
      if (!Array.isArray(edge) || edge.length < 2) continue;
      const [a, b] = edge;
      if (!roadNeighbors.has(a)) roadNeighbors.set(a, new Set());
      if (!roadNeighbors.has(b)) roadNeighbors.set(b, new Set());
      roadNeighbors.get(a).add(b);
      roadNeighbors.get(b).add(a);
    }
    const neighbors = id => [...(roadNeighbors.get(id) || [])];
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
      // PixelMap is static for the lifetime of a mounted scene. Cache the
      // assembled landmark route so speed changes and in-flight recovery do
      // not remap every tile of a long cross-district trip again.
      const key = JSON.stringify([from, to]);
      const cached = routeCache.get(key);
      if (cached) return cached;
      const points = buildRoute(from, to);
      routeCache.set(key, points);
      return points;
    }
    function routeToStation(from, resident) {
      const start = stationForLocation(from, resident);
      const destination = stationFor(resident);
      const startTile = { x: Math.floor(start.x / tile), y: Math.floor(start.y / tile) };
      const destinationTile = { x: Math.floor(destination.x / tile), y: Math.floor(destination.y / tile) };
      if (startTile.x === destinationTile.x && startTile.y === destinationTile.y) {
        return [start, destination].filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y);
      }
      const tileMotion = map.tileRouteMotion?.(startTile, destinationTile);
      if (tileMotion?.steps?.length) {
        return [start,
          ...tileMotion.steps.slice(1).map(step => ({ x: (step.x + .5) * tile, y: (step.y + .5) * tile })),
          destination]
          .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y);
      }
      // Legacy maps do not expose the tile navigator. Preserve their established
      // landmark routing, but never route through a nominal anchor on maps where
      // the collision-aware navigator exists and reports no safe connection.
      if (typeof map.tileRouteMotion === 'function') return [start];
      const points = route(from, resident?.location).map(point => ({ x: point.x, y: point.y }));
      return appendStationApproach(points, resident);
    }
    function routeFromPoint(startPoint, from, to, resident) {
      // Route to the resident's assigned walkable station, not the landmark's
      // nominal anchor: anchors can sit inside a building footprint and are not
      // guaranteed to be valid A* endpoints on expanded maps.
      const destination = stationFor(resident);
      const startTile = { x: Math.floor(startPoint.x / tile), y: Math.floor(startPoint.y / tile) };
      const destinationTile = { x: Math.floor(destination.x / tile), y: Math.floor(destination.y / tile) };
      const tileMotion = map.tileRouteMotion?.(startTile, destinationTile);
      if (tileMotion?.steps?.length) {
        const startTileCenter = { x: (startTile.x + .5) * tile, y: (startTile.y + .5) * tile };
        return appendStationApproach([startPoint,
          ...(startPoint.x !== startTileCenter.x || startPoint.y !== startTileCenter.y
            ? [{ x: startTileCenter.x, y: startPoint.y }] : []),
          startTileCenter,
          ...tileMotion.steps.slice(1).map(step => ({ x: (step.x + .5) * tile, y: (step.y + .5) * tile })),
          destination]
          .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y), resident);
      }
      // Legacy maps have no tile navigator. Keep the old landmark fallback only
      // there; on collision-aware maps, a missing safe connection must not send
      // a resident through an unchecked landmark path.
      if (typeof map.tileRouteMotion === 'function') return [startPoint];
      return appendStationApproach([startPoint, ...route(from, to).slice(1)]
        .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y), resident);
    }
    function appendStationApproach(points, resident) {
      const station = stationFor(resident);
      const end = points.at(-1);
      if (!end) return [{ x: station.x, y: station.y }];
      const fromTile = { x: Math.floor(end.x / tile), y: Math.floor(end.y / tile) };
      const toTile = { x: Math.floor(station.x / tile), y: Math.floor(station.y / tile) };
      const approach = map.tileRouteMotion?.(fromTile, toTile);
      if (approach?.steps?.length) {
        for (const step of approach.steps) {
          const point = { x: (step.x + .5) * tile, y: (step.y + .5) * tile };
          const prior = points.at(-1);
          if (!prior || prior.x !== point.x || prior.y !== point.y) points.push(point);
        }
      }
      return points;
    }
    function buildRoute(from, to) {
      if (!from || !to || from === to) return [pos(from || to)];
      // PixelMap owns the expanded tile-safe route graph. Prefer its composed
      // route so long trips use the same road/bridge traversal as collision,
      // interaction and other map consumers instead of rebuilding a landmark
      // approximation here. Keep the local graph fallbacks for legacy maps.
      const canonical = map.routeMotionByKey?.[`${from}:${to}`];
      if (canonical?.steps?.length) {
        return [pos(from), ...canonical.steps.map(mapPoint), pos(to)]
          .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y);
      }
      const coordinatePath = coordinateRoute(from, to);
      if (coordinatePath) return coordinatePath;
      const bridgePath = (from === 'homes' || to === 'homes') ? bridgeRoute(from, to) : null;
      if (bridgePath) return bridgePath;
      const queue = [from], previousNode = new Map([[from, null]]);
      for (let head = 0; head < queue.length && !previousNode.has(to); head += 1) {
        const current = queue[head];
        for (const next of neighbors(current)) {
          if (!previousNode.has(next)) { previousNode.set(next, current); queue.push(next); }
        }
      }
      if (!previousNode.has(to)) {
        // A legacy landmark graph can be disconnected even though the expanded
        // map still has a safe tile route. Prefer that collision-aware route to
        // the old midpoint fallback so a long trip never cuts through a house
        // or water when a named-road edge is missing.
        const start = pos(from), finish = pos(to);
        const startTile = { x: Math.floor(start.x / tile), y: Math.floor(start.y / tile) };
        const finishTile = { x: Math.floor(finish.x / tile), y: Math.floor(finish.y / tile) };
        const tileMotion = map.tileRouteMotion?.(startTile, finishTile);
        if (tileMotion?.steps?.length) {
          return [start, ...tileMotion.steps.map(step => ({ x: (step.x + .5) * tile, y: (step.y + .5) * tile })), finish]
            .filter((point, index, all) => !index || point.x !== all[index - 1].x || point.y !== all[index - 1].y);
        }
        return fallbackRoute(from, to);
      }
      const ids = [];
      for (let id = to; id; id = previousNode.get(id)) ids.unshift(id);
      return ids.slice(1).reduce((points, id, index) => points.concat(orthogonal(ids[index], id).slice(1)), [pos(ids[0])]);
    }
    function beginMove(resident, from, to, startPoint, activeWalk, progress = 0) {
      arrivals.delete(resident.id);
      turns.delete(resident.id);
      const previousDestination = travelKeys.get(resident.id);
      if (previousDestination && previousDestination !== to) {
        // A genuinely new destination is a fresh routing problem. Do not make
        // it inherit the exponential delay accumulated by the previous trip.
        travelRetryAt.delete(resident.id);
        travelRetryAttempts.delete(resident.id);
      }
      travelKeys.set(resident.id, to);
      if (!startPoint || !Number.isFinite(startPoint.x) || !Number.isFinite(startPoint.y)) startPoint = null;
      if (!startPoint) {
        const prior = lastVisualPoints.get(resident.id);
        if (prior?.location === from) startPoint = prior;
      }
      if (!startPoint) {
        const stalled = stalledTravelPoints.get(resident.id);
        if (stalled?.location === from) startPoint = stalled;
      }
      if (reduceMotion) { walks.delete(resident.id); return; }
      // A changed destination invalidates the old remaining route. Continue from
      // the interpolated position through the safe tile graph instead of making
      // the resident finish the previous trip's endpoint before turning around.
      const points = startPoint
        ? routeFromPoint(startPoint, from, to, resident)
        : routeToStation(from, resident);
      const segments = routeSegments(points);
      const length = segments.length ? segments[segments.length - 1].end : 0;
      if (length <= 0) {
        // No safe route is available from this point. Keep the resident at the
        // last visible position instead of turning the zero-length route into
        // a straight-line arrival through a wall or river. Persist that point
        // for travel-status residents so later frames do not snap to destination.
        walks.delete(resident.id);
        if (isTraveling(resident)) {
          const visiblePoint = startPoint || points[0];
          if (visiblePoint) stalledTravelPoints.set(resident.id, { x: visiblePoint.x, y: visiblePoint.y, location: resident.location });
          travelRetryAt.set(resident.id, elapsed + Math.min(8000, 1500 * (2 ** Math.min(3, travelRetryAttempts.get(resident.id) || 0))));
          travelRetryAttempts.set(resident.id, Math.min(3, (travelRetryAttempts.get(resident.id) || 0) + 1));
        }
        return;
      }
      travelRetryAt.delete(resident.id);
      travelRetryAttempts.delete(resident.id);
      stalledTravelPoints.delete(resident.id);
      const speed = simulationSpeed(state);
      walks.set(resident.id, { points, segments, start: elapsed, duration: Math.max(1, length / (0.09 * speed)), length, speed, destination: to, distanceOffset: activeWalk ? (activeWalk.distanceOffset || 0) + activeWalk.length * easedProgress(progress) : 0 });
    }

    function routeSegments(points) {
      const segments = [];
      let distance = 0;
      for (let i = 1; i < points.length; i += 1) {
        const a = points[i - 1], b = points[i];
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        if (!length) continue;
        const prior = segments.at(-1);
        if (prior) {
          const priorDx = prior.b.x - prior.a.x, priorDy = prior.b.y - prior.a.y;
          const nextDx = b.x - prior.b.x, nextDy = b.y - prior.b.y;
          const cross = priorDx * nextDy - priorDy * nextDx;
          const dot = priorDx * nextDx + priorDy * nextDy;
          if (Math.abs(cross) < 0.001 && dot > 0) {
            prior.b = b;
            prior.length += length;
            prior.end += length;
            distance += length;
            continue;
          }
        }
        segments.push({ a, b, length, start: distance, end: distance + length });
        distance += length;
      }
      return segments;
    }

    const isTraveling = resident => {
      const value = activityKey(resident?.action);
      const status = String(resident?.status || '').toLowerCase();
      return value === 'move' || value === 'travel' || /正在路上|路上|travel/.test(`${value} ${status}`);
    };
    function rememberedTravelOrigin(resident) {
      const destination = resident?.location;
      const history = Array.isArray(resident?.recentActivities) ? resident.recentActivities : [];
      const events = state?.events || [];
      for (let index = events.length - 1; index >= 0; index -= 1) {
        const event = events[index];
        if (event?.type !== 'move' || event.location !== destination || !(event.people || []).includes(resident?.id)) continue;
        const match = String(event.text || '').match(/从(.+?)前往(.+?)(?:。|$)/);
        const origin = match && placeIdByName.get(match[1]);
        if (origin && origin !== destination) return origin;
      }
      for (let index = history.length - 1; index >= 0; index -= 1) {
        const location = history[index]?.location;
        if (location && location !== destination) return location;
      }
      if (resident?.home && resident.home !== destination) return resident.home;
      const candidates = placeIds.filter(id => id !== destination);
      return candidates.length ? candidates[residentSeed(resident?.id) % candidates.length] : null;
    }
    function ensureTravelWalk(resident) {
      if (!isTraveling(resident)) {
        // Keep the completed destination key while the resident remains on the
        // same travel status, but release it once travel ends. Otherwise a later
        // trip to that same place can be mistaken for the already-restored trip.
        travelKeys.delete(resident?.id);
        travelRetryAt.delete(resident?.id);
        travelRetryAttempts.delete(resident?.id);
        return;
      }
      const destination = resident?.location;
      if (!destination) return;
      const activeWalk = walks.get(resident.id);
      if (activeWalk && activeWalk.destination !== destination) {
        // Usually syncResidentWalks catches this first. Keep a local guard as
        // well for an embedding that mutates/replaces state between refreshes:
        // never leave a resident following the old endpoint after the API has
        // already advanced to the next one.
        const progress = motionProgress(activeWalk);
        beginMove(resident, activeWalk.destination, destination, pointAt(activeWalk, progress), activeWalk, progress);
        return;
      }
      if (activeWalk) {
        // A route refresh may recreate the walk map while keeping the same
        // destination. Preserve that in-flight route; only destination changes
        // are allowed to replace it in the draw loop.
        travelKeys.set(resident.id, destination);
        return;
      }
      if (travelKeys.get(resident.id) === destination) {
        // A missing/temporarily disconnected route must not freeze a traveler
        // forever. Retry at a low cadence in case map state or station slots
        // changed since the previous safe-path lookup.
        if (elapsed < (travelRetryAt.get(resident.id) || Infinity)) return;
        travelRetryAt.delete(resident.id);
        const stalled = stalledTravelPoints.get(resident.id);
        if (stalled?.location === destination) {
          // Retry from the last visible safe point. Replaying the inferred
          // landmark origin can keep failing even after the local connection
          // from the resident's actual tile becomes available.
          beginMove(resident, destination, destination, stalled);
          return;
        }
      }
      // A scene can mount after a poll has already changed the API location. Use
      // the resident's last distinct activity location as the visual origin so a
      // "正在路上" resident never appears to have vanished at the destination.
      const origin = rememberedTravelOrigin(resident);
      if (origin && origin !== destination) beginMove(resident, origin, destination);
    }

    function syncResidentWalks() {
      // Resolve API location changes before camera targeting and depth sorting.
      // A completed visual trip may still be waiting for the next heartbeat;
      // its destination key means the resident is already at that endpoint, so
      // do not replay the whole route when the server finally catches up.
      for (const resident of state?.residents || []) {
        const old = previous.get(resident.id);
        const activeWalk = walks.get(resident.id);
        const destination = resident.location;
        if (old && old !== destination
          && activeWalk?.destination !== destination
          && travelKeys.get(resident.id) !== destination) {
          if (activeWalk) {
            const progress = motionProgress(activeWalk);
            beginMove(resident, old, destination, pointAt(activeWalk, progress), activeWalk, progress);
          } else beginMove(resident, old, destination);
        }
        previous.set(resident.id, destination);
      }
    }

    function smoothStep(progress) {
      const value = clamp(progress, 0, 1);
      return value * value * (3 - 2 * value);
    }
    function motionProgress(motion) {
      if (!motion) return 1;
      return clamp((elapsed - motion.start) / Math.max(1, motion.duration || 1), 0, 1);
    }
    function retimeMotion(motion, durationForSpeed, speed) {
      if (!motion || motion.speed === speed) return;
      const progress = motionProgress(motion);
      motion.duration = Math.max(1, durationForSpeed(speed));
      motion.start = elapsed - progress * motion.duration;
      motion.speed = speed;
    }
    function arrivalSample(arrival) {
      const settling = motionProgress(arrival);
      const blend = smoothStep(settling);
      return {
        settling,
        blend,
        point: {
          x: arrival.from.x + (arrival.to.x - arrival.from.x) * blend,
          y: arrival.from.y + (arrival.to.y - arrival.from.y) * blend,
        },
      };
    }
    function easedProgress(progress) {
      // Keep a constant cruise speed for most of the route, then brake smoothly
      // into the destination. The landing curve has a unit slope at cruise entry
      // and reaches zero velocity at arrival, without a startup speed wobble.
      // Reserve only the final 6% of distance for braking so long cross-town
      // walks keep a convincing cruise speed while still arriving at zero speed.
      const cruise = 0.94;
      if (progress <= cruise) return progress;
      const tail = (progress - cruise) / (1 - cruise);
      return cruise + (1 - cruise) * (tail + tail * tail - tail * tail * tail);
    }
    function pointAt(walk, t) {
      const targetDistance = walk.length * easedProgress(t);
      const segments = walk.segments || (walk.segments = routeSegments(walk.points));
      let low = 0, high = segments.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (targetDistance < segments[middle].end) high = middle;
        else low = middle + 1;
      }
      if (targetDistance >= walk.length) low = segments.length - 1;
      const segment = segments[low];
      if (!segment) return { ...walk.points[walk.points.length - 1], dir: 'down', distance: targetDistance };
      const ratio = clamp((targetDistance - segment.start) / segment.length, 0, 1);
      const { a, b } = segment;
      const segmentDirection = Math.abs(b.x - a.x) > Math.abs(b.y - a.y)
        ? (b.x >= a.x ? 'right' : 'left') : (b.y >= a.y ? 'down' : 'up');
      // Begin the facing blend shortly before a corner. The feet still follow
      // the exact road polyline, but the sprite has a few pixels to anticipate
      // the next heading instead of snapping direction at the corner itself.
      // Tying this to world pixels keeps the anticipation duration consistent
      // with the constant-distance gait at every simulation speed.
      const nextSegment = segments[low + 1];
      const nextDirection = nextSegment
        ? (Math.abs(nextSegment.b.x - nextSegment.a.x) > Math.abs(nextSegment.b.y - nextSegment.a.y)
          ? (nextSegment.b.x >= nextSegment.a.x ? 'right' : 'left')
          : (nextSegment.b.y >= nextSegment.a.y ? 'down' : 'up'))
        : segmentDirection;
      const turnLookahead = Math.min(tile * .45, segment.length * .45);
      const turnDistance = segment.end - targetDistance;
      const anticipatingTurn = nextSegment && nextSegment.a.x === segment.b.x && nextSegment.a.y === segment.b.y
        && nextDirection !== segmentDirection
        && turnDistance <= turnLookahead;
      const dir = anticipatingTurn ? nextDirection : segmentDirection;
      return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio, dir, distance: targetDistance, turnDistance: anticipatingTurn ? turnDistance : 0 };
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
      for (const collection of [previous, walks, arrivals, facing, turns, bubbles, spriteSeeds, travelKeys, travelRetryAt, travelRetryAttempts, stationAssignments, lastVisualPoints, stalledTravelPoints]) {
        for (const id of collection.keys()) if (!active.has(id)) collection.delete(id);
      }
    }
    function resize() {
      if (disposed) return;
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
      if (y === 20 || y === 22) {
        ctx.fillStyle = '#4c392c'; ctx.fillRect(left + 1, top + 1, tile - 2, 2);
        ctx.fillStyle = '#d1a16a'; ctx.fillRect(left + 4, top, 2, 4); ctx.fillRect(left + 11, top, 2, 4);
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
      if (code === 'F') {
        ctx.fillStyle = '#78994d'; ctx.fillRect(x * tile, y * tile + 2, tile, 2);
        ctx.fillStyle = '#d7c487'; ctx.fillRect(x * tile + 4, y * tile + 6, 2, 8); ctx.fillRect(x * tile + 11, y * tile + 6, 2, 8);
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
      ctx.save();
      for (const mark of waterMarks) {
        // Ease to a stop at both ends of the round trip; the reflected linear
        // phase had a sharp velocity reversal even though its position was continuous.
        const cycle = (shimmer + mark.offset * 2) % 8;
        const travel = (1 - Math.cos(cycle * Math.PI / 4)) * 2;
        const drift = Math.floor(travel), blend = travel - drift;
        const x = mark.x * tile + 3, y = mark.y * tile + 4 + mark.row;
        ctx.fillStyle = mark.color;
        ctx.globalAlpha = 1 - blend;
        ctx.fillRect(x + drift, y, 4, 1);
        if (blend > 0.001) {
          ctx.globalAlpha = blend;
          ctx.fillRect(x + drift + 1, y, 4, 1);
        }
      }
      // A narrow animated foam line makes the river bank legible even when a
      // tileset is unavailable. Keep it on the water edge instead of repainting
      // the whole terrain layer, so the motion stays cheap at high zoom.
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.globalAlpha = .7;
      ctx.fillStyle = '#d0e3c2';
      for (const mark of shoreMarks) {
        // Crossfade between pixel rows instead of rounding the wave position;
        // the foam keeps a steady brightness while its one-pixel drift stays smooth.
        const wave = Math.sin(seconds * 1.8 + mark.phase);
        const waveOffset = wave + 1;
        const waveStep = Math.floor(waveOffset), waveBlend = waveOffset - waveStep;
        const left = mark.x * tile, top = mark.y * tile;
        const drawFoam = (offset, alpha) => {
          if (alpha <= 0.001) return;
          ctx.globalAlpha = .7 * alpha;
          if (mark.side === 'left') ctx.fillRect(left + 1, top + 3 + offset, 2, 8);
          else if (mark.side === 'right') ctx.fillRect(left + tile - 3, top + 3 + offset, 2, 8);
          else if (mark.side === 'top') ctx.fillRect(left + 3 + offset, top + 1, 8, 2);
          else ctx.fillRect(left + 3 + offset, top + tile - 3, 8, 2);
        };
        drawFoam(waveStep, 1 - waveBlend);
        drawFoam(Math.min(2, waveStep + 1), waveBlend);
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
    function drawTreeMotion(now) {
      if (reduceMotion || !treeTiles.length) return;
      renderTerrainLayer(now);
    }
    function drawWeather(weather, now) {
      const label = String(weather || '');
      const raining = /雨|rain|storm|暴风/i.test(label);
      const snowing = /雪|snow|blizzard/i.test(label);
      if (!raining && !snowing) return;
      const seconds = now / 1000;
      const edgeFade = (x, y) => {
        // Particles wrap to the opposite side of the map. Fade them through a
        // narrow edge band so the modulo reset does not read as a teleport.
        const margin = Math.min(tile * 1.5, cols * tile / 2, rows * tile / 2);
        const distance = Math.min(x, cols * tile - x, y, rows * tile - y);
        const progress = clamp(distance / margin, 0, 1);
        return progress * progress * (3 - 2 * progress);
      };
      ctx.save();
      if (raining) {
        ctx.strokeStyle = 'rgba(205, 226, 225, .58)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 72; i += 1) {
          // Keep particle coordinates continuous between animation frames; integer
          // time buckets made rain jump at a visible ~30/78 Hz cadence.
          const x = (i * 47 + seconds * 93) % (cols * tile);
          const y = (i * 71 + seconds * 234) % (rows * tile);
          ctx.globalAlpha = edgeFade(x, y);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 5); ctx.stroke();
        }
      } else {
        ctx.fillStyle = 'rgba(255, 250, 224, .78)';
        for (let i = 0; i < 42; i += 1) {
          const drift = Math.sin(seconds * .7 + i * 1.9) * 3;
          const x = (i * 83 + drift + cols * tile) % (cols * tile);
          const y = (i * 53 + seconds * (8 + i % 5)) % (rows * tile);
          ctx.globalAlpha = edgeFade(x, y);
          ctx.fillRect(Math.round(x), Math.round(y), i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
        }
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
        ctx.restore();
      }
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
        ctx.globalAlpha = dusk * .85;
        ctx.fillStyle = '#594733'; ctx.fillRect(x * tile, y * tile - 8, 2, 10);
        ctx.fillStyle = '#edc96c'; ctx.fillRect(x * tile - 2, y * tile - 10, 6, 3);
        ctx.globalAlpha = dusk * .13;
        ctx.fillStyle = '#ffd66f'; ctx.fillRect(x * tile - 7, y * tile - 15, 16, 14);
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
    const activityMotionAliases = [
      [/fish|钓|捕鱼|观察水流|修补渔网/, 'fish'],
      [/min(e|ing)|ore|采矿|挖矿/, 'mine'],
      [/gather|forage|采集|采摘/, 'gather'],
      [/harvest|收获|收割/, 'harvest'],
      [/craft|制作|合成|建造|修理|打磨|整理工具/, 'craft'],
      [/cook|烘焙|做饭|烹饪|准备明日食材|招待客人|清洁烤炉|喝咖啡|尝试新品|吃点东西/, 'cook'],
      [/read|study|阅读|学习|读报|整理书架|给人推荐书|备课学习|画画做题|阅读来信/, 'read'],
      [/water|浇水|照料花草/, 'water'],
      [/plant|farm|种/, 'plant'],
      [/wood|tree|砍|木/, 'chop'],
      [/talk|chat|聊|conversation|接待居民|和邻居闲聊|找人聊天/, 'talk'],
      [/rest|休|sit|坐/, 'rest'],
    ];
    function activityMotionFor(activity, action) {
      const activityKey = activity ? String(activity).toLowerCase().trim() : '';
      const actionKey = action ? String(action).toLowerCase().trim() : '';
      let motion = activityKey ? map.activityMotion?.[activityKey] : null;
      if (motion) return motion;
      const activityPrefix = activityKey ? activityKey.split(':', 1)[0] : '';
      motion = activityPrefix ? map.activityMotion?.[activityPrefix] : null;
      if (motion) return motion;
      motion = actionKey ? map.activityMotion?.[actionKey] : null;
      if (motion) return motion;
      const actionPrefix = actionKey ? actionKey.split(':', 1)[0] : '';
      motion = actionPrefix ? map.activityMotion?.[actionPrefix] : null;
      if (motion) return motion;
      for (let i = 0; i < activityMotionAliases.length; i++) {
        const pattern = activityMotionAliases[i][0];
        if (pattern.test(activityKey) || pattern.test(actionKey)) {
          return map.activityMotion?.[activityMotionAliases[i][1]] || map.activityMotion?.default;
        }
      }
      return map.activityMotion?.default;
    }
    function drawActivityVisual(resident, point, walking, forcedActivity = null, forcedAction = null, direction = 'down') {
      if (walking) return;
      const action = forcedAction || activityKey(resident.action);
      const activity = forcedActivity || activityKey(resident.activity || action);
      // Activity strings may carry an item suffix (for example
      // `gather:park-wood:1`) or be human-readable Chinese labels. Resolve both
      // forms to the map's authored cadence so action props and body accents do
      // not silently fall back to the generic idle loop.
      const motion = activityMotionFor(activity, action);
      const loopMsValue = Number(motion?.loopMs);
      const loopMs = Number.isFinite(loopMsValue) && loopMsValue > 0 ? loopMsValue : 900;
      const phase = reduceMotion ? 0 : activityElapsed / loopMs * Math.PI * 2 + residentPhase(resident.id) * Math.PI * 2;
      const pulse = Math.sin(phase) * 0.5 + 0.5;
      const lift = Math.round(pulse * 2);
      // Keep every accent on an integer harmonic of the authored loop. A
      // fractional multiplier (such as 1.7) leaves the swing at a different
      // phase when the loop wraps, producing a tiny but visible prop snap.
      const swing = Math.sin(phase * 2);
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
      ctx.fillStyle = '#554332'; ctx.fillRect(x + tile / 2 - 2, y + tile / 2, 4, 9);
      ctx.fillStyle = variant ? '#35633d' : '#427746'; ctx.fillRect(x + 2, y + 1, 12, 9);
      ctx.fillStyle = variant ? '#52874a' : '#61944e'; ctx.fillRect(x + 4, y - 2, 8, 7);
      ctx.fillStyle = '#82a958'; ctx.fillRect(x + 6, y, 3, 2);
    }
    function building(buildingData) {
      const x = buildingData.x * tile, y = buildingData.y * tile, w = buildingData.w * tile, h = buildingData.h * tile;
      const id = String(buildingData.id || '');
      const doorData = buildingData.door && typeof buildingData.door === 'object' ? buildingData.door : null;
      ctx.fillStyle = '#604a38'; ctx.fillRect(x + 2, y + 8, w, h);
      ctx.fillStyle = buildingData.wall || '#d4bd83'; ctx.fillRect(x, y + 5, w, h - 5);
      ctx.fillStyle = buildingData.roof || '#a65d4d'; ctx.fillRect(x - 3, y, w + 6, 10);
      ctx.fillStyle = '#6b4939'; ctx.fillRect(x - 1, y + 9, w + 2, 2);
      ctx.fillStyle = '#e8d28d'; ctx.fillRect(x + 6, y + 13, 5, 5); ctx.fillRect(x + w - 11, y + 13, 5, 5);
      ctx.fillStyle = '#fff0b1'; ctx.fillRect(x + 7, y + 14, 2, 2); ctx.fillRect(x + w - 10, y + 14, 2, 2);
      ctx.fillStyle = doorData?.color || (typeof buildingData.door === 'string' ? buildingData.door : '#644b35');
      if (doorData) {
        ctx.fillRect(doorData.x * tile, doorData.y * tile, tile, tile);
      } else {
        ctx.fillRect(x + w / 2 - 4, y + h - 11, 8, 11);
      }
      // Small, location-specific silhouettes keep the town readable at a glance.
      // These are deliberately blocky accents, not external image assets.
      if (id === 'bakery') {
        ctx.fillStyle = '#6b4035'; ctx.fillRect(x + w - 11, y - 7, 7, 13);
        ctx.fillStyle = '#b67858'; ctx.fillRect(x + w - 12, y - 8, 9, 2);
        ctx.fillStyle = '#e3b65f'; ctx.fillRect(x + 5, y + 21, 5, 3); ctx.fillRect(x + 12, y + 21, 4, 3);
      } else if (id === 'cafe') {
        ctx.fillStyle = '#f0d17b'; ctx.fillRect(x + 2, y + 9, w - 4, 3);
        ctx.fillStyle = '#b55e50'; for (let stripe = 4; stripe < w - 3; stripe += 8) ctx.fillRect(x + stripe, y + 9, 4, 3);
        ctx.fillStyle = '#795238'; ctx.fillRect(x + 5, y + h - 5, 2, 3); ctx.fillRect(x + 13, y + h - 5, 2, 3);
        ctx.fillRect(x + 4, y + h - 6, 10, 1);
      } else if (id === 'library') {
        ctx.fillStyle = '#52704d'; ctx.fillRect(x + 5, y + 12, 7, 7); ctx.fillRect(x + w - 12, y + 12, 7, 7);
        ctx.fillStyle = '#d4a65b'; ctx.fillRect(x + 7, y + 13, 1, 5); ctx.fillRect(x + 10, y + 13, 1, 5);
        ctx.fillRect(x + w - 10, y + 13, 1, 5); ctx.fillRect(x + w - 7, y + 13, 1, 5);
      } else if (id === 'market') {
        ctx.fillStyle = '#e1bc62'; ctx.fillRect(x + 1, y + 2, 16, 5); ctx.fillRect(x + w - 17, y + 2, 16, 5);
        ctx.fillStyle = '#b85d4b'; ctx.fillRect(x + 5, y + 2, 4, 5); ctx.fillRect(x + w - 13, y + 2, 4, 5);
        ctx.fillStyle = '#9a6b43'; ctx.fillRect(x + 3, y + h - 8, 7, 5); ctx.fillRect(x + w - 10, y + h - 8, 7, 5);
        ctx.fillStyle = '#d8824c'; ctx.fillRect(x + 5, y + h - 7, 2, 2); ctx.fillStyle = '#8aae5c'; ctx.fillRect(x + w - 8, y + h - 7, 2, 2);
      } else if (id === 'clinic') {
        ctx.fillStyle = '#f3eee0'; ctx.fillRect(x + w / 2 - 5, y + 11, 10, 8);
        ctx.fillStyle = '#c45d5e'; ctx.fillRect(x + w / 2 - 2, y + 12, 4, 6); ctx.fillRect(x + w / 2 - 5, y + 14, 10, 2);
      } else if (id === 'school') {
        ctx.fillStyle = '#6e5b46'; ctx.fillRect(x + w / 2 - 5, y - 7, 10, 13);
        ctx.fillStyle = '#d9bd68'; ctx.fillRect(x + w / 2 - 3, y - 4, 6, 5);
        ctx.fillStyle = '#b9574d'; ctx.fillRect(x + w / 2 + 5, y - 8, 5, 2); ctx.fillRect(x + w / 2 + 8, y - 7, 2, 5);
      } else if (id === 'workshop') {
        ctx.fillStyle = '#735038'; for (let tooth = 3; tooth < w - 2; tooth += 8) ctx.fillRect(x + tooth, y - 2, 4, 4);
        ctx.fillStyle = '#a97a4d'; ctx.fillRect(x + 5, y + 20, 12, 2); ctx.fillRect(x + w - 17, y + 19, 8, 3);
        ctx.fillStyle = '#c5a05e'; ctx.fillRect(x + 8, y + 18, 2, 4);
      } else if (id === 'townhall') {
        ctx.fillStyle = '#e8d6a2'; ctx.fillRect(x + 5, y + 10, 3, h - 13); ctx.fillRect(x + w - 8, y + 10, 3, h - 13);
        ctx.fillStyle = '#9b7650'; ctx.fillRect(x + w / 2 - 5, y + 11, 10, 6);
        ctx.fillStyle = '#f0d27b'; ctx.fillRect(x + w / 2 - 3, y + 12, 6, 3);
      } else if (id === 'homes') {
        ctx.fillStyle = '#d8be7a'; ctx.fillRect(x + 4, y + 21, w - 8, 2);
        ctx.fillStyle = '#55704d'; ctx.fillRect(x + 3, y + h - 4, 3, 3); ctx.fillRect(x + w - 6, y + h - 4, 3, 3);
      }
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
    function drawBuildingMotion(now) {
      const seconds = reduceMotion ? 0 : now / 1000;
      ctx.save();
      for (const item of map.buildings || []) {
        if (!['bakery', 'homes'].includes(String(item.id))) continue;
        const x = item.x * tile + item.w * tile - 7, y = item.y * tile - 8;
        for (let puff = 0; puff < 3; puff += 1) {
          const cycle = (seconds * .22 + puff * .31 + item.x * .07) % 1;
          const drift = Math.sin(seconds * .45 + puff) * 2;
          // Fade each puff in from the chimney and out before its loop resets;
          // otherwise the modulo wrap jumps from nearly transparent to opaque.
          const fadeIn = Math.min(1, cycle / .16);
          const fadeOut = Math.min(1, (1 - cycle) / .16);
          const envelope = Math.min(fadeIn, fadeOut);
          ctx.globalAlpha = envelope * (1 - cycle) * .28;
          ctx.fillStyle = '#f0e4c5';
          ctx.fillRect(Math.round(x + drift + cycle * 4), Math.round(y - cycle * 12 - puff * 2), 2 + (puff % 2), 2);
        }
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
      for (let x = 17; x < 27 && x < cols; x += 1) { ctx.fillStyle = '#91b75d'; ctx.fillRect(x * tile, Math.min(rows - 1, 25) * tile, tile, 2); ctx.fillStyle = '#d6c488'; ctx.fillRect(x * tile + 4, Math.min(rows - 1, 25) * tile + 3, 2, 8); ctx.fillRect(x * tile + 10, Math.min(rows - 1, 25) * tile + 3, 2, 8); }
      for (const buildingData of map.buildings || []) building(buildingData);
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
      ctx.globalAlpha = night * 0.78;
      for (const item of map.buildings || []) {
        const x = item.x * tile, y = item.y * tile, w = item.w * tile;
        ctx.fillStyle = '#ffd477';
        ctx.fillRect(x + 6, y + 13, 5, 5);
        ctx.fillRect(x + w - 11, y + 13, 5, 5);
        ctx.fillStyle = '#fff0b0';
        ctx.fillRect(x + 7, y + 14, 2, 2);
        ctx.fillRect(x + w - 10, y + 14, 2, 2);
      }
      ctx.restore();
    }
    function followResident(id) {
      const resident = (state?.residents || []).find(item => item.id === id);
      if (!resident) return false;
      followedResident = resident.id;
      selectedResident = resident.id;
      autoFollow = true;
      if (aimZoom < 1.35) aimZoom = 1.35;
      const walk = walks.get(resident.id);
      const point = walk ? pointAt(walk, motionProgress(walk)) : visualPointFor(resident);
      const followScale = Math.min(width / (cols * tile), height / (rows * tile)) * aimZoom;
      aimCamX = (cols * tile / 2 - point.x) * followScale;
      aimCamY = (rows * tile / 2 - point.y) * followScale;
      clampCamera();
      scheduleFrame();
      return true;
    }
    function followTarget() {
      if (!autoFollow || !followedResident || drag || zoom <= 1.02) return;
      const resident = (state?.residents || []).find(item => item.id === followedResident);
      if (!resident) return;
      const walk = walks.get(resident.id);
      const point = followPoint || (walk ? pointAt(walk, motionProgress(walk)) : visualPointFor(resident));
      const base = Math.min(width / (cols * tile), height / (rows * tile));
      const scale = base * aimZoom;
      aimCamX = (cols * tile / 2 - point.x) * scale;
      aimCamY = (rows * tile / 2 - point.y) * scale;
      clampCamera();
      // Keep the live target tied to the same interpolated position as the
      // resident. The RAF camera easing then closes the small per-frame gap,
      // preserving a smooth acquisition when follow starts and avoiding a
      // visible snap on the first frame after a list selection.
    }
    function drawFollowIndicator() {
      if (!followedResident) return;
      const resident = (state?.residents || []).find(item => item.id === followedResident);
      if (!resident) return;
      const walk = walks.get(resident.id);
      const point = followPoint || (walk ? pointAt(walk, motionProgress(walk)) : visualPointFor(resident));
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * zoom;
      const screenX = width / 2 + camX + (point.x - cols * tile / 2) * scale;
      const screenY = height / 2 + camY + (point.y - rows * tile / 2) * scale;
      const margin = Math.min(18, width * .25, height * .25);
      if (screenX >= margin && screenX <= width - margin && screenY >= margin && screenY <= height - margin) return;
      const dx = screenX - width / 2, dy = screenY - height / 2;
      const factor = Math.min((width / 2 - margin) / Math.max(Math.abs(dx), 1), (height / 2 - margin) / Math.max(Math.abs(dy), 1));
      const x = width / 2 + dx * factor, y = height / 2 + dy * factor;
      const angle = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(x, y); ctx.rotate(angle);
      ctx.fillStyle = '#fff4c8'; ctx.strokeStyle = '#3f513d'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      // A direction-only chevron is hard to distinguish when several residents
      // are moving off-screen. Keep a compact name tag inside the viewport so
      // the existing follow affordance remains attributable on expanded maps.
      const name = String(resident.name || resident.id || '居民');
      ctx.save();
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const nameParts = Array.from(name);
      let label = name;
      while (nameParts.length > 1 && ctx.measureText(label).width > 68) {
        nameParts.pop();
        label = `${nameParts.join('')}…`;
      }
      const labelWidth = Math.min(76, Math.max(34, ctx.measureText(label).width + 12));
      const labelX = clamp(x - Math.cos(angle) * 34, margin + labelWidth / 2, width - margin - labelWidth / 2);
      const labelY = clamp(y - Math.sin(angle) * 34, margin + 10, height - margin - 10);
      ctx.fillStyle = '#fff4c8'; ctx.strokeStyle = '#3f513d'; ctx.lineWidth = 1.5;
      ctx.fillRect(labelX - labelWidth / 2, labelY - 10, labelWidth, 20); ctx.strokeRect(labelX - labelWidth / 2, labelY - 10, labelWidth, 20);
      ctx.fillStyle = '#354737'; ctx.fillText(label, labelX, labelY, labelWidth - 8);
      ctx.restore();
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
    const bubblePlacementCandidates = [[0, 0], [-26, -3], [26, -3], [0, -25], [-34, -22], [34, -22], [0, 18]];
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

    function draw(rawNow = performanceNow(), nextState) {
      if (disposed) return;
      // RAF and direct interaction redraws share this wall-clock phase. Keep it
      // monotonic if an older queued RAF timestamp arrives after a fresh redraw.
      visualElapsed = acceptVisualTime(rawNow);
      const now = visualElapsed;
      // A RAF frame already sampled the host state before integrating movement.
      // Reuse that snapshot instead of calling the provider a second time in the
      // same frame; direct redraw callers still obtain their own fresh snapshot.
      if (nextState !== undefined) {
        if (nextState) state = nextState;
      } else state = getState?.() || state;
      // State providers may synchronously unmount the scene; direct redraws from
      // interactions must honor the same lifecycle boundary as queued RAF frames.
      if (disposed) return;
      if (!state) return; syncResidentState(); refreshStationAssignments(); updateBubbles(); assignResidentSprites();
      syncResidentWalks();
      for (const resident of state.residents || []) ensureTravelWalk(resident);
      const base = Math.min(width / (cols * tile), height / (rows * tile)), scale = base * zoom;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = colors.G; ctx.fillRect(0, 0, width, height);
      ctx.save(); ctx.translate(width / 2 + camX, height / 2 + camY); ctx.scale(scale, scale); ctx.translate(-cols * tile / 2, -rows * tile / 2);
      renderStaticLayer();
      ctx.drawImage(staticCanvas, 0, 0);
      drawWater(visualElapsed);
      drawFarmAnimation(visualElapsed);
      drawTreeMotion(visualElapsed);
      drawWindowGlow(state.gameTime, now);
      drawAmbient(visualElapsed);
      drawStreetLights(state.gameTime, now);
      drawBuildingMotion(visualElapsed);
      drawTownEvents(visualElapsed);
      const actors = [];
      // Sort by the residents' interpolated ground position so the lower sprite
      // is drawn in front, just like an overhead 2D game. Stable ID ordering
      // keeps residents at the same depth from flickering across state polls.
      drawOrder.length = 0;
      let entryIndex = 0;
      const currentSpeed = simulationSpeed(state);
      for (const resident of state.residents || []) {
        const old = previous.get(resident.id);
        let walk = walks.get(resident.id);
        if (old && old !== resident.location) {
          if (walk) {
            const progress = motionProgress(walk);
            const currentPoint = pointAt(walk, progress);
            beginMove(resident, old, resident.location, currentPoint, walk, progress);
          } else {
            beginMove(resident, old, resident.location);
          }
          walk = walks.get(resident.id);
        }
        previous.set(resident.id, resident.location);
        if (walk) retimeMotion(walk, speed => walk.length / (0.09 * speed), currentSpeed);
        const walkProgress = walk ? motionProgress(walk) : 1;
        let point = walk
          ? pointAt(walk, walkProgress)
          : stationFor(resident);
        // Promote a completed route before sorting so the first arrival sample
        // drives depth order, drawing, and camera follow in the same frame.
        if (walk && walkProgress >= 1) {
          arrivals.set(resident.id, {
            start: elapsed,
            duration: 220 / currentSpeed,
            speed: currentSpeed,
            direction: point.dir || facing.get(resident.id) || 'down',
            from: { x: point.x, y: point.y },
            to: stationFor(resident),
            frame: Math.floor(((walk.distanceOffset || 0) + walk.length) / 5) % 4,
          });
          walks.delete(resident.id);
          walk = null;
        }
        // Keep the camera's target on the same short landing blend that the
        // sprite uses after a route ends, rather than chasing the stale station
        // point for one extra arrival transition.
        const arrival = !walk && arrivals.get(resident.id);
        let sampledArrivalSample = null;
        if (arrival) {
          retimeMotion(arrival, speed => 220 / speed, currentSpeed);
          sampledArrivalSample = arrivalSample(arrival);
          point = sampledArrivalSample.point;
        } else if (!walk) point = visualPointFor(resident);
        let entry = drawEntryPool[entryIndex];
        if (!entry) drawEntryPool[entryIndex] = entry = { resident: null, idKey: '', depth: 0, point: null, walkProgress: 1, arrivalSample: null };
        if (entry.resident !== resident) entry.idKey = String(resident.id);
        entry.resident = resident;
        entry.point = point;
        entry.walkProgress = walkProgress;
        entry.arrival = arrival || null;
        entry.arrivalSample = sampledArrivalSample;
        entry.settling = arrival ? sampledArrivalSample?.settling ?? 0 : 1;
        entry.depth = point.y;
        drawOrder.push(entry);
        entryIndex += 1;
      }
      const followedEntry = followedResident && drawOrder.find(entry => entry.resident.id === followedResident);
      followPoint = followedEntry?.point || null;
      drawOrder.sort((a, b) => a.depth - b.depth
        || (a.idKey < b.idKey ? -1 : a.idKey > b.idKey ? 1 : 0));
      for (const { resident, point: orderedPoint, walkProgress = 1, arrival: sampledArrival, settling: sampledSettling, arrivalSample: sampledLanding } of drawOrder) {
        const old = previous.get(resident.id);
        previous.set(resident.id, resident.location);
        let point = orderedPoint || stationFor(resident);
        let direction = facing.get(resident.id) || 'down', walking = false, settling = 1;
        const walk = walks.get(resident.id);
        if (walk) {
          const progress = walkProgress;
          // The depth-sort pass already sampled this exact walk for the current
          // frame. Reuse it for drawing and gait distance instead of repeating
          // the route binary search; speed retiming above preserves progress, so
          // the cached point remains valid across a 1x/2x/4x toggle.
          const at = orderedPoint || pointAt(walk, progress);
          point = at; direction = at.dir; walking = progress < 1;
        }
        const arrival = sampledArrival || arrivals.get(resident.id);
        if (arrival) {
          if (sampledArrival) {
            settling = sampledLanding?.settling ?? sampledSettling;
            point = sampledLanding?.point || point;
          } else {
            const sampled = arrivalSample(arrival);
            settling = sampled.settling;
            point = sampled.point;
          }
          direction = arrival.direction || direction;
          if (settling >= 1) arrivals.delete(resident.id);
        }
        const landingBlend = sampledLanding?.blend ?? smoothStep(settling);
        const spritePoint = settling < 1 ? { ...point, y: point.y - (1 - landingBlend) * 2 } : point;
        // Keep the last distance-sampled gait pose through the short landing
        // brake. Resetting straight to frame 0 as soon as the route ends makes
        // the feet pop while the body is still settling into the station.
        const frame = walking
          ? Math.floor(((walk.distanceOffset || 0) + (point.distance || 0)) / 5) % 4
          : settling < 1 && arrival ? arrival.frame || 0 : 0;
        const priorDirection = facing.get(resident.id) || direction;
        // A turn blend only belongs to an active route. Arrivals and idle
        // residents must not retain a completed corner transition until a later
        // trip happens to overwrite it.
        if (!walking) turns.delete(resident.id);
        let turn = turns.get(resident.id);
        if (direction !== priorDirection && walking) {
          const turnDistance = Math.max(0, point.turnDistance || 0);
          if (turnDistance <= 0) {
            // If a long frame lands exactly on/past the corner before the
            // lookahead could start, do not invent a post-corner fade window.
            turn = null;
            turns.delete(resident.id);
          } else {
            turn = { from: priorDirection, to: direction, startDistance: point.distance || 0, distance: turnDistance };
            turns.set(resident.id, turn);
          }
        }
        let turnProgress = 1;
        if (turn) {
          // Measure the blend by the route distance actually travelled, not
          // wall-clock time. This remains aligned through braking at arrival,
          // dropped frames, and speed changes without separately retiming turns.
          turnProgress = clamp(((point.distance || 0) - turn.startDistance) / Math.max(1, turn.distance), 0, 1);
          if (turnProgress >= 1) turns.delete(resident.id);
        }
        if (arrival && settling < 1) {
          // Match the pose crossfade to the eased landing position. Linear alpha
          // changes are most noticeable at the exact frames when the sprite is
          // braking into and settling at the station.
          const arrivalBlend = landingBlend;
          ctx.save(); ctx.globalAlpha = 1 - arrivalBlend;
          drawResidentSprite(resident, spritePoint, direction, arrival.frame);
          ctx.globalAlpha = arrivalBlend;
          drawResidentSprite(resident, spritePoint, direction, 0);
          ctx.restore();
        } else if (turn && turnProgress < 1) {
          // Ease the sprite crossfade at both ends so the distance-based corner
          // lookahead does not introduce a visible opacity pop on its first frame.
          const turnBlend = turnProgress * turnProgress * (3 - 2 * turnProgress);
          ctx.save(); ctx.globalAlpha = 1 - turnBlend;
          drawResidentSprite(resident, spritePoint, turn.from, frame);
          ctx.globalAlpha = turnBlend;
          drawResidentSprite(resident, spritePoint, turn.to, frame);
          ctx.restore();
        } else drawResidentSprite(resident, spritePoint, direction, frame);
        facing.set(resident.id, direction);
        lastVisualPoints.set(resident.id, { x: spritePoint.x, y: spritePoint.y, location: resident.location });
        drawActivityVisual(resident, spritePoint, walking, null, null, direction);
        drawResidentFocus(resident, spritePoint, walking);
        actors.push({ resident, point: spritePoint });
      }
      if (followedResident) {
        followPoint = actors.find(actor => actor.resident.id === followedResident)?.point || followPoint;
        followTarget();
      }
      const lighting = tone(state.gameTime, now); // visual clock is eased across state polls
      if (lighting.alpha) { ctx.fillStyle = lighting.color; ctx.globalAlpha = lighting.alpha; ctx.fillRect(0, 0, cols * tile, rows * tile); ctx.globalAlpha = 1; } // preserve the continuous day/night wash
      drawWeather(state.weather, visualElapsed); // weather particles use the wall-time visual clock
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
        const candidates = bubblePlacementCandidates;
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
      drawFollowIndicator();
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
      if (!disposed && raf === null && !document.hidden && !reduceMotion && (!state?.paused || cameraMoving() || hasLiveBubbles())) {
        // Camera easing remains interactive while the simulation is paused.
        last = Math.max(visualElapsed, performanceNow());
        raf = requestAnimationFrame(frame);
      }
    }
    function frame(rawNow) {
      raf = null;
      if (disposed) return;
      const current = getState?.(); if (current) state = current;
      // State providers are supplied by the host page and may synchronously
      // unmount this scene. Re-check after calling out so the in-flight frame
      // cannot draw into a detached canvas or schedule another RAF afterward.
      if (disposed) return;
      // Keep the RAF path subject to the same finite, monotonic wall-clock
      // guard as direct redraws. A malformed timestamp must not poison the
      // visual phase or make the next simulation delta become NaN.
      const now = acceptVisualTime(rawNow);
      visualElapsed = now;
      // Keep a stalled frame from moving a resident by more than about one and
      // a half tiles, including at 4x. The wider slice lets ordinary 30fps
      // frames keep pace at every simulation speed instead of building an
      // endless backlog; longer hitches are still replayed in bounded slices.
      const speed = simulationSpeed(state);
      const maxFrameDelta = Math.min(100, (tile * 1.5) / (0.09 * speed));
      const rawDelta = last === null ? 0 : Math.max(0, now - last); last = now;
      // Two individually finite clock readings can still overflow when
      // subtracting opposite extremes. Treat that discontinuity as a fresh
      // baseline rather than letting an infinite backlog keep the RAF alive.
      const frameDelta = Number.isFinite(rawDelta) ? rawDelta : 0;
      // Camera gestures and easing run on wall time even while the world is
      // paused. Simulation time can be sliced or frozen independently without
      // leaving a paused camera halfway through its transition.
      const cameraDelta = Math.min(frameDelta, 100);
      // Limit the movement slice per frame, but never discard an ordinary hitch
      // backlog: a fixed queue cap makes simulated time run slower after sustained
      // load. If otherwise-finite extreme deltas overflow the queue, drop that
      // corrupted backlog instead of leaving it permanently stuck at Infinity.
      const accumulatedFrameDelta = pendingFrameDelta + frameDelta;
      pendingFrameDelta = Number.isFinite(accumulatedFrameDelta) ? accumulatedFrameDelta : 0;
      const delta = Math.min(pendingFrameDelta, maxFrameDelta);
      const remainingFrameDelta = pendingFrameDelta - delta;
      // At extreme finite magnitudes, subtracting a normal frame slice can
      // round back to the unchanged backlog (for example 1e308 - 100). Drop
      // that unprocessable discontinuity instead of replaying forever.
      pendingFrameDelta = remainingFrameDelta < pendingFrameDelta ? remainingFrameDelta : 0;
      if (!state?.paused && !document.hidden && !reduceMotion) {
        elapsed += delta;
        activityElapsed += delta * speed;
      } else pendingFrameDelta = 0;
      if (!drag && !reduceMotion) {
        if (panInertia) {
          const seconds = cameraDelta / 1000;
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
        // Scale the chase more closely with simulated travel speed: the prior
        // square-root response let the 4x resident outrun the camera by roughly
        // twice the 1x steady-state distance. Keep a small damping floor so the
        // tighter high-speed follow still eases instead of snapping each frame.
        const followedWalk = followedResident && walks.get(followedResident);
        const followedArrival = followedResident && arrivals.get(followedResident);
        const followSpeed = followedWalk?.speed || followedArrival?.speed || 1;
        const followingMotion = autoFollow && Boolean(followedWalk || followedArrival);
        const cameraEase = followingMotion ? Math.max(20, 55 / Math.pow(followSpeed, .75)) : 85;
        const blend = 1 - Math.exp(-cameraDelta / cameraEase);
        zoom += (aimZoom - zoom) * blend;
        camX += (aimCamX - camX) * blend;
        camY += (aimCamY - camY) * blend;
        if (Math.abs(aimZoom - zoom) < .001) zoom = aimZoom;
        if (Math.abs(aimCamX - camX) < .1) camX = aimCamX;
        if (Math.abs(aimCamY - camY) < .1) camY = aimCamY;
        clampCamera();
      } else if (reduceMotion) { panInertia = null; zoom = aimZoom; camX = aimCamX; camY = aimCamY; }
      draw(now, state);
      // Drawing may call host-provided sprite hooks. If one of those hooks
      // synchronously tears down the scene, do not enqueue a fresh RAF after
      // cleanup has already cancelled the previous frame.
      if (disposed) return;
      const hasBubbles = hasLiveBubbles();
      if (!document.hidden && !reduceMotion && (!state?.paused || cameraMoving() || hasBubbles)) raf = requestAnimationFrame(frame);
    }
    const resumeFrame = () => {
      if (raf !== null && (document.hidden || reduceMotion)) cancelAnimationFrame(raf);
      if (document.hidden || reduceMotion) {
        raf = null;
        // A queued hitch backlog predates the suspension; replaying it after a
        // long hidden-tab interval would make the first visible frames sprint.
        // The simulation clock is intentionally frozen while no RAF is running.
        pendingFrameDelta = 0;
        return;
      }
      // Pausing the simulation must not strand a camera ease or a dialogue
      // bubble when a hidden tab becomes visible again. `scheduleFrame` keeps
      // the paused loop limited to camera motion and live bubbles.
      last = Math.max(visualElapsed, performanceNow());
      scheduleFrame();
    };
    function resetCamera() {
      autoFollow = false; followedResident = null; panInertia = null;
      aimZoom = zoom = 1; aimCamX = camX = 0; aimCamY = camY = 0;
      clampCamera(); draw(); scheduleFrame();
    }
    const down = event => {
      if (event.target.closest?.('button')) return;
      autoFollow = false; panInertia = null;
      drag = { x: event.clientX, y: event.clientY, cx: camX, cy: camY, id: event.pointerId, moved: false, lastX: event.clientX, lastY: event.clientY, lastTime: performanceNow(), vx: 0, vy: 0 };
      canvas.setPointerCapture?.(event.pointerId);
    };
    const move = event => {
      if (drag?.id !== event.pointerId) return;
      const now = performanceNow(), dx = event.clientX - drag.x, dy = event.clientY - drag.y;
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
        suppressClickUntil = performanceNow() + 100;
        const speed = Math.hypot(drag.vx, drag.vy);
        if (!reduceMotion && speed > .12) panInertia = { vx: drag.vx, vy: drag.vy };
      }
      drag = null; scheduleFrame();
    };
    const cancel = event => {
      if (drag?.id !== event.pointerId) return;
      // A cancelled touch/pointer must never become a fling: the browser has
      // already taken over the gesture, so its last velocity is not meaningful.
      drag = null; panInertia = null; suppressClickUntil = performanceNow() + 100;
    };
    const lostCapture = event => cancel(event);
    const blur = () => {
      if (!drag) return;
      drag = null; panInertia = null; suppressClickUntil = performanceNow() + 100;
    };
    const click = event => {
      if (performanceNow() < suppressClickUntil || event.target.closest?.('button')) return;
      const scale = Math.min(width / (cols * tile), height / (rows * tile)) * zoom;
      const worldX = (event.offsetX - width / 2 - camX) / scale + cols * tile / 2, worldY = (event.offsetY - height / 2 - camY) / scale + rows * tile / 2;
      for (const resident of state?.residents || []) { let point = visualPointFor(resident); const walk = walks.get(resident.id); if (walk) point = pointAt(walk, motionProgress(walk)); if (Math.abs(worldX - point.x) < tile * .75 && Math.abs(worldY - point.y) < tile) { followedResident = resident.id; selectedResident = resident.id; autoFollow = true; if (aimZoom < 1.35) aimZoom = 1.35; const followScale = Math.min(width / (cols * tile), height / (rows * tile)) * aimZoom; aimCamX = (cols * tile / 2 - point.x) * followScale; aimCamY = (rows * tile / 2 - point.y) * followScale; clampCamera(); canvas.dispatchEvent(new CustomEvent('pixel-resident', { detail: resident.id, bubbles: true })); scheduleFrame(); return; } }
      selectedResident = null;
      for (const buildingData of map.buildings || []) if (worldX >= buildingData.x * tile - 4 && worldX <= (buildingData.x + buildingData.w) * tile + 4 && worldY >= buildingData.y * tile && worldY <= (buildingData.y + buildingData.h + 1) * tile) { canvas.dispatchEvent(new CustomEvent('pixel-location', { detail: buildingData.id, bubbles: true })); return; }
      // Non-building places such as the park and river still need a Canvas hit target.
      for (const [id, point] of Object.entries(anchors)) if (Math.abs(worldX - point.x * tile) <= tile * 1.5 && Math.abs(worldY - point.y * tile) <= tile * 1.5) { canvas.dispatchEvent(new CustomEvent('pixel-location', { detail: id, bubbles: true })); return; }
    };
    const wheel = event => {
      event.preventDefault();
      const base = Math.min(width / (cols * tile), height / (rows * tile));
      // Wheel devices report pixels, lines, or pages. Normalize before applying
      // the exponential zoom so equivalent gestures have comparable speed.
      const wheelPixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
      const old = base * aimZoom, nextZoom = clamp(aimZoom * Math.exp(-wheelPixels * .0012), .75, 2.5), next = base * nextZoom;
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
      else if (event.key === '+' || event.key === '=') aimZoom = clamp(aimZoom * 1.2, .75, 2.5);
      else if (event.key === '-' || event.key === '_') aimZoom = clamp(aimZoom / 1.2, .75, 2.5);
      else if (event.key === 'Home') { resetCamera(); event.preventDefault(); return; }
      else handled = false;
      if (!handled) return;
      event.preventDefault(); autoFollow = false; followedResident = null; panInertia = null;
      if (reduceMotion) { zoom = aimZoom; camX = aimCamX; camY = aimCamY; }
      clampCamera(); draw(); scheduleFrame();
    };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', cancel); canvas.addEventListener('lostpointercapture', lostCapture); window.addEventListener('blur', blur); canvas.addEventListener('click', click); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('keydown', keydown);
    const resetButton = document.querySelector('#map-reset');
    resetButton?.addEventListener('click', resetCamera);
    const motionChanged = event => {
      reduceMotion = event.matches;
      if (reduceMotion) {
        walks.clear(); arrivals.clear();
        // Treat in-flight trips as visually completed while motion is reduced.
        // Keep their destination keys when motion is re-enabled so residents do
        // not replay an old route from its origin after a preference toggle.
        for (const resident of state?.residents || []) {
          if (isTraveling(resident) && resident.location) travelKeys.set(resident.id, resident.location);
        }
      }
      draw();
      if (!reduceMotion) scheduleFrame();
    };
    const refresh = () => { const current = getState?.(); if (current) state = current; draw(); scheduleFrame(); };
    const follow = residentId => followResident(residentId);
    const resizeObserver = typeof window.ResizeObserver === 'function' ? new window.ResizeObserver(resize) : null;
    resizeObserver?.observe(canvas);
    if (!resizeObserver) window.addEventListener('resize', resize);
    resize(); scheduleFrame();
    if (reduceMotionQuery?.addEventListener) reduceMotionQuery.addEventListener('change', motionChanged);
    document.addEventListener('visibilitychange', resumeFrame);
    canvas.__pixelSceneRefresh = refresh;
    canvas.__pixelSceneFollow = follow;
    const cleanup = () => { disposed = true; if (raf !== null) cancelAnimationFrame(raf); resizeObserver?.disconnect(); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', resumeFrame); resetButton?.removeEventListener('click', resetCamera); if (reduceMotionQuery?.removeEventListener) reduceMotionQuery.removeEventListener('change', motionChanged); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', cancel); canvas.removeEventListener('lostpointercapture', lostCapture); window.removeEventListener('blur', blur); canvas.removeEventListener('click', click); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('keydown', keydown); delete canvas.__pixelSceneRefresh; delete canvas.__pixelSceneFollow; if (canvas.__pixelSceneCleanup === cleanup) delete canvas.__pixelSceneCleanup; };
    canvas.__pixelSceneCleanup = cleanup;
    return cleanup;
  }
  window.PixelScene = { mount, refresh: canvas => canvas?.__pixelSceneRefresh?.(), follow: (canvas, residentId) => canvas?.__pixelSceneFollow?.(residentId) };
})();
