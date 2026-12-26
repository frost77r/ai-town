import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const locationLayout = {
  square: [2, 2], cafe: [5, 1], library: [8, 1], park: [1, 5], market: [5, 4],
  bakery: [8, 4], clinic: [1, 8], school: [4, 7], workshop: [7, 7], river: [10, 6],
  homes: [10, 9], townhall: [5, 10],
};
const locationAssets = {
  square: 'square-fountain.glb', cafe: 'cafe.glb', library: 'library.glb', park: 'park-pavilion.glb',
  market: 'market.glb', bakery: 'bakery.glb', clinic: 'clinic.glb', school: 'school.glb',
  workshop: 'workshop.glb', river: 'riverside-pier.glb', homes: 'residential-area.glb', 'townhall': 'town-hall.glb',
};
const residentColors = { mei: 0xe9a878, jun: 0x6d9db1, an: 0xa38ab4, bo: 0x6da894, qing: 0xe2bf69, lin: 0x91a77d, wei: 0xd87e70, tao: 0x64a8b3, yue: 0xaa86c0, ke: 0x83ae8f, ning: 0xa5c277, mo: 0xc89867 };
const residentHairColors = { mei: 0x49342e, jun: 0x41352c, an: 0x473c43, bo: 0x423931, qing: 0x51433d, lin: 0x3d4234, wei: 0x55413a, tao: 0x34454b, yue: 0x493742, ke: 0x544038, ning: 0x4a4232, mo: 0x42332a };
const edges = [['square', 'cafe'], ['cafe', 'library'], ['park', 'market'], ['market', 'bakery'], ['clinic', 'school'], ['school', 'workshop'], ['workshop', 'river'], ['river', 'homes'], ['square', 'market'], ['market', 'school'], ['cafe', 'market'], ['bakery', 'river'], ['market', 'townhall'], ['park', 'clinic'], ['bakery', 'workshop']];
const locationScales = {
  square: 0.31, cafe: 0.32, library: 0.3, park: 0.31, market: 0.31, bakery: 0.32,
  clinic: 0.31, school: 0.28, workshop: 0.31, river: 0.29, homes: 0.3, townhall: 0.27,
};
const activityAnchors = Object.fromEntries(Object.keys(locationLayout).map((id) => {
  const origin = scenePoint(id);
  const neighbors = edges.flatMap(([from, to]) => from === id ? [to] : to === id ? [from] : []);
  if (id === 'river') return [id, [-1.4, 0]];
  const direction = neighbors.reduce((sum, neighbor) => sum.add(scenePoint(neighbor).sub(origin)), new THREE.Vector3());
  if (direction.lengthSq() === 0) return [id, [0, 0]];
  direction.normalize().multiplyScalar(0.9);
  return [id, [direction.x, direction.z]];
}));
const residentSlots = {
  mei: [-0.65, 0.2], jun: [0.65, 0.2], an: [-0.65, -0.25], bo: [0.65, -0.25],
  qing: [-0.95, 0.55], lin: [0.95, 0.55], wei: [-0.95, -0.6], tao: [0.95, -0.6],
  yue: [-1.3, 0], ke: [1.3, 0], ning: [0, 0.8], mo: [0, -0.85],
};

let state = null;
let scene, camera, renderer, controls, world, clock, raf = null;
let visualTime = 0;
let residentVisualTime = 0;
const residentSpeedMultipliers = Object.freeze([1, 2, 4]);
const cameraDampingAt60Hz = 0.05;
let ready = false;
let rendering = false;
let currentPhase = '';
let lightingVisualMinutes = null;
let lastLightingTime = null;
let targetLightingMinutes = 720;
let lastShadowMinutes = null;
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let reduceMotion = motionPreference.matches;
const lowPowerDevice = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
  || (navigator.deviceMemory && navigator.deviceMemory <= 4);
const renderPixelRatio = lowPowerDevice ? 1 : 1.5;
const shadowMapSize = lowPowerDevice ? 512 : 1024;
let overlayTargets = [];
let lastCompassAngle = NaN;
let resizeObserver = null;
let residentShadowMesh = null;
let residentShadowsDirty = false;
const residentShadowActiveIds = new Set();
let lastCanvasWidth = 0;
let lastCanvasHeight = 0;
let lastRendererPixelRatio = 0;
let pointerDown = null;
let pointerMoved = false;
let pointerSequence = 0;
const projectedPosition = new THREE.Vector3();
const compassNorth = new THREE.Vector3(0, 0, -1);
const cameraRight = new THREE.Vector3();
const cameraUp = new THREE.Vector3();
const residentTarget = new THREE.Vector3();
const residentRouteTarget = new THREE.Vector3();
const instanceTransform = new THREE.Object3D();
const residentShadowSlots = new Map();
const residentShadowXs = new Float32Array(12);
const residentShadowZs = new Float32Array(12);
const residentShadowScales = new Float32Array(12);
const residentShadowFreeSlots = [];
const residents = new Map();
const locations = new Map();
const interactiveObjects = new Set();
const fallbackWindowMaterial = new THREE.MeshStandardMaterial({ color: 0xf1d58e, emissive: 0xf1b85e, emissiveIntensity: 0.08, roughness: 0.65 });
const streetlampMaterial = new THREE.MeshStandardMaterial({ color: 0xe9c978, emissive: 0xffb84c, emissiveIntensity: 0.04, roughness: 0.42 });
const loadingLocations = new Set();
const loadingResidents = new Set();
const failedLocations = new Set();
const streetlampLights = [];
const loader = new GLTFLoader();
const weatherParticles = new THREE.Group();
let weatherParticlesObject = null;
const weatherParticleCount = lowPowerDevice ? 96 : 180;
const waterRipples = new THREE.Group();
let waterRipplesObject = null;
const waterRippleMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.48, depthWrite: false, toneMapped: false });
const waterRippleBright = new THREE.Color(0xb9eee0);
const waterRippleDim = new THREE.Color(0x5ba5ad);
const waterRippleColor = new THREE.Color();
const waterRippleSlots = [];
const weatherBasePositions = new Float32Array(weatherParticleCount * 3);
let weatherElapsed = 0;
let weatherOpacity = 0;
let currentWeather = null;
let weatherSnowBlend = 0;
let weatherSnowTarget = 0;
const weatherTargetColor = new THREE.Color(0xe8f2ff);
let weatherTargetSize = 0.11;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const lights = {};
const lightingColors = {
  sunNight: new THREE.Color(0x9baed4), sunMorning: new THREE.Color(0xffdfaa), sunDay: new THREE.Color(0xfff2d0), sunDusk: new THREE.Color(0xffa77c),
  nightSky: new THREE.Color(0x1b2940), morningSky: new THREE.Color(0xb5cbb8), daySky: new THREE.Color(0x9fb99b), duskSky: new THREE.Color(0xb99587),
  duskHemisphere: new THREE.Color(0xe0b4a0), nightHemisphere: new THREE.Color(0x8799c2), dayHemisphere: new THREE.Color(0xd8ebff),
  nightGround: new THREE.Color(0x29394a), dayGround: new THREE.Color(0x526b46), duskGround: new THREE.Color(0x735b52),
};
const lightingColorScratch = { sun: new THREE.Color(), hemisphere: new THREE.Color(), ground: new THREE.Color(), sky: new THREE.Color() };

function scenePoint(id) {
  const [x, y] = locationLayout[id] || [5, 5];
  return new THREE.Vector3((x - 5) * 3.1, 0, (y - 5) * 2.25);
}
function setMapPoint(target, id) {
  const [x, y] = locationLayout[id] || [5, 5];
  return target.set((x - 5) * 3.1, 0.08, (y - 5) * 2.25);
}
const residentRouteCache = new Map();
function residentRoute(from, to) {
  if (!from || !to || from === to) return [];
  const key = `${from}:${to}`;
  if (residentRouteCache.has(key)) return residentRouteCache.get(key);
  const queue = [from];
  const previous = new Map([[from, null]]);
  for (let head = 0; head < queue.length && !previous.has(to); head += 1) {
    const current = queue[head];
    for (const [edgeFrom, edgeTo] of edges) {
      const next = edgeFrom === current ? edgeTo : edgeTo === current ? edgeFrom : null;
      if (next && !previous.has(next)) {
        previous.set(next, current);
        queue.push(next);
      }
    }
  }
  if (!previous.has(to)) {
    residentRouteCache.set(key, []);
    return [];
  }
  const ids = [];
  for (let id = to; id; id = previous.get(id)) ids.unshift(id);
  // Keep only transit landmarks here. The final destination remains the
  // arrival target below so its braking tail is preserved instead of treating
  // the destination as a cruise waypoint.
  const route = ids.slice(1, -1).map(id => scenePoint(id).setY(0.08));
  residentRouteCache.set(key, route);
  return route;
}
function phase(time) {
  const match = String(time || '').match(/(\d{2}):(\d{2})/);
  const minutes = Number(match?.[1] ?? 12) * 60 + Number(match?.[2] ?? 0);
  return phaseForMinutes(minutes);
}
function phaseForMinutes(minutes) {
  const hour = (minutes / 60) % 24;
  return hour >= 5 && hour < 9 ? 'morning' : hour >= 9 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night';
}
function activityValue(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth >= 3) return value;
  for (const field of ['key', 'id', 'type', 'activity', 'action', 'name', 'label', 'text']) {
    const candidate = value[field];
    if (candidate == null || candidate === '') continue;
    const resolved = typeof candidate === 'object' ? activityValue(candidate, depth + 1) : candidate;
    if (resolved != null && resolved !== '') return resolved;
  }
  return '';
}
function activityKey(value) {
  return String(activityValue(value) ?? '').toLowerCase().trim();
}
const ACTIVITY_WORK_NAMES = ['work', 'working'];
const ACTIVITY_TALK_NAMES = ['talk', 'talking', 'chat', 'conversation'];
const ACTIVITY_REST_NAMES = ['rest', 'resting'];
const ACTIVITY_SLEEP_NAMES = ['sleep', 'sleeping'];
function activityMatches(value, names) {
  const key = activityKey(value);
  for (const name of names) {
    if (key === name || key.startsWith(`${name}:`) || key.startsWith(`${name}-`) || key.startsWith(`${name} `)) return true;
  }
  return false;
}
function makeMaterial(color, roughness = 0.9) { return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 }); }
function addGround() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 31), makeMaterial(0x78966b));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; ground.name = 'town-ground'; ground.receiveShadow = true; world.add(ground);
  const roadMaterial = makeMaterial(0xcdbb91);
  const roadShoulderMaterial = makeMaterial(0xa99a76);
  const roadGeometry = new THREE.BoxGeometry(1, 0.06, 1.25);
  const roadShoulderGeometry = new THREE.BoxGeometry(1, 0.035, 1.5);
  const roadStoneMaterial = makeMaterial(0xb9a984, 0.96);
  const roadStones = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.018, 0.16), roadStoneMaterial, edges.length * 4);
  roadStones.name = 'town-road-stone-inlays';
  const roadShoulders = new THREE.InstancedMesh(roadShoulderGeometry, roadShoulderMaterial, edges.length);
  const roads = new THREE.InstancedMesh(roadGeometry, roadMaterial, edges.length);
  roadShoulders.name = 'town-road-shoulders';
  roads.name = 'town-roads';
  edges.forEach(([from, to], index) => {
    const a = scenePoint(from); const b = scenePoint(to); const mid = a.clone().add(b).multiplyScalar(0.5);
    const angle = Math.atan2(a.z - b.z, b.x - a.x);
    instanceTransform.position.set(mid.x, -0.025, mid.z);
    instanceTransform.rotation.set(0, angle, 0);
    instanceTransform.scale.set(a.distanceTo(b), 1, 1);
    instanceTransform.updateMatrix(); roadShoulders.setMatrixAt(index, instanceTransform.matrix);
    instanceTransform.position.y = 0.01;
    instanceTransform.updateMatrix(); roads.setMatrixAt(index, instanceTransform.matrix);
    const dx = b.x - a.x; const dz = b.z - a.z; const length = Math.hypot(dx, dz);
    const forwardX = dx / length; const forwardZ = dz / length;
    const sideX = -forwardZ; const sideZ = forwardX;
    for (let stone = 0; stone < 4; stone++) {
      const along = (stone < 2 ? -1 : 1) * Math.min(0.28, length * 0.18);
      const side = stone % 2 === 0 ? -0.34 : 0.34;
      instanceTransform.position.set(mid.x + forwardX * along + sideX * side, 0.051, mid.z + forwardZ * along + sideZ * side);
      instanceTransform.rotation.set(0, angle, 0);
      instanceTransform.scale.set(1, 1, 1);
      instanceTransform.updateMatrix(); roadStones.setMatrixAt(index * 4 + stone, instanceTransform.matrix);
    }
  });
  roadShoulders.instanceMatrix.needsUpdate = true;
  roads.instanceMatrix.needsUpdate = true;
  roadStones.instanceMatrix.needsUpdate = true;
  world.add(roadShoulders, roads, roadStones);
  const forecourtColors = {
    square: 0xb7cbb7, cafe: 0xd9b98b, library: 0xc1c9a7, park: 0x9fba8d,
    market: 0xe0bf79, bakery: 0xd8a27d, clinic: 0xdab4a0, school: 0xe0cb91,
    workshop: 0xb99a79, river: 0x9fc4c0, homes: 0xa6bb91, townhall: 0xc2c5a3,
  };
  const forecourtMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.02, vertexColors: true });
  const forecourts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.86, 0.86, 0.035, 12), forecourtMaterial, Object.keys(locationLayout).length);
  forecourts.name = 'location-forecourts';
  Object.keys(locationLayout).forEach((id, index) => {
    const point = scenePoint(id);
    instanceTransform.position.set(point.x, -0.005, point.z);
    instanceTransform.rotation.set(0, 0, 0);
    instanceTransform.scale.set(1, 1, 1);
    instanceTransform.updateMatrix(); forecourts.setMatrixAt(index, instanceTransform.matrix);
    forecourts.setColorAt(index, new THREE.Color(forecourtColors[id] || 0xd7c89f));
  });
  forecourts.instanceMatrix.needsUpdate = true;
  if (forecourts.instanceColor) forecourts.instanceColor.needsUpdate = true;
  forecourts.receiveShadow = true;
  world.add(forecourts);
  const entryThresholdMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.02, vertexColors: true });
  const entryThresholds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.025, 0.24), entryThresholdMaterial, Object.keys(locationLayout).length);
  entryThresholds.name = 'location-entry-thresholds';
  Object.keys(locationLayout).forEach((id, index) => {
    const point = scenePoint(id);
    const [anchorX, anchorZ] = activityAnchors[id] || [0, 0];
    const anchorLength = Math.hypot(anchorX, anchorZ) || 1;
    const directionX = anchorX / anchorLength;
    const directionZ = anchorZ / anchorLength;
    instanceTransform.position.set(point.x + directionX * 0.58, 0.025, point.z + directionZ * 0.58);
    instanceTransform.rotation.set(0, Math.atan2(directionX, directionZ), 0);
    instanceTransform.scale.set(1, 1, 1);
    instanceTransform.updateMatrix();
    entryThresholds.setMatrixAt(index, instanceTransform.matrix);
    const thresholdColor = new THREE.Color(forecourtColors[id] || 0xd7c89f).multiplyScalar(0.82);
    entryThresholds.setColorAt(index, thresholdColor);
  });
  entryThresholds.instanceMatrix.needsUpdate = true;
  if (entryThresholds.instanceColor) entryThresholds.instanceColor.needsUpdate = true;
  entryThresholds.receiveShadow = true;
  world.add(entryThresholds);
  const squarePavingMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, vertexColors: true });
  const squarePavingTiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.025, 0.16), squarePavingMaterial, 10);
  squarePavingTiles.name = 'square-civic-paving-tiles';
  const squareCenter = scenePoint('square');
  const squarePavingColors = [0xb2c2b2, 0xc5c6a8, 0xa7bab0, 0xd0c6a5];
  const pavingSlotStep = Math.PI * 2 / 12;
  const civicApproachAngle = Math.atan2(activityAnchors.square[1], activityAnchors.square[0]);
  const civicApproachSlot = Math.round((civicApproachAngle + Math.PI / 2) / pavingSlotStep) % 12;
  const civicOppositeSlot = (civicApproachSlot + 6) % 12;
  let squareTileIndex = 0;
  for (let slot = 0; slot < 12; slot++) {
    // Keep both road-facing sides open so the civic ring does not read as a barrier.
    if (slot === civicApproachSlot || slot === civicOppositeSlot) continue;
    const angle = -Math.PI / 2 + slot * pavingSlotStep;
    instanceTransform.position.set(squareCenter.x + Math.cos(angle) * 1.06, 0.035, squareCenter.z + Math.sin(angle) * 1.06);
    instanceTransform.rotation.set(0, angle + Math.PI / 2, 0);
    instanceTransform.scale.set(0.92 + (slot % 3) * 0.08, 1, 0.9 + (slot % 2) * 0.08);
    instanceTransform.updateMatrix();
    squarePavingTiles.setMatrixAt(squareTileIndex, instanceTransform.matrix);
    squarePavingTiles.setColorAt(squareTileIndex, new THREE.Color(squarePavingColors[slot % squarePavingColors.length]));
    squareTileIndex++;
  }
  squarePavingTiles.instanceMatrix.needsUpdate = true;
  if (squarePavingTiles.instanceColor) squarePavingTiles.instanceColor.needsUpdate = true;
  squarePavingTiles.receiveShadow = true;
  world.add(squarePavingTiles);
  // Trace the pixel map's west-bank bends and carry the channel to the eastern town edge.
  const riverGeometry = new THREE.BufferGeometry();
  const riverRows = [
    [-15.5, 17.2], [-8.7, 15.2], [-3.0, 17.2], [2.3, 15.1],
    [7.4, 17.2], [13.9, 16.2], [15.5, 16.2],
  ];
  const riverVertices = [];
  const riverIndices = [];
  for (const [z, westX] of riverRows) riverVertices.push(westX, 0, z, 21.2, 0, z);
  for (let row = 0; row < riverRows.length - 1; row++) {
    const west = row * 2;
    riverIndices.push(west, west + 2, west + 1, west + 1, west + 2, west + 3);
  }
  riverGeometry.setAttribute('position', new THREE.Float32BufferAttribute(riverVertices, 3));
  riverGeometry.setIndex(riverIndices);
  riverGeometry.computeVertexNormals();
  const river = new THREE.Mesh(riverGeometry, makeMaterial(0x5ba5ad, 0.55));
  river.position.y = -0.02; river.name = 'river'; world.add(river);
  addWaterRipples();

}
function addWaterRipples() {
  const geometry = new THREE.RingGeometry(0.16, 0.23, 8);
  geometry.rotateX(-Math.PI / 2);
  const ripplePositions = [
    [17.4, -13.1], [19.6, -11.0], [18.1, -7.0], [20.0, -4.1],
    [17.3, -1.0], [19.5, 1.4], [18.0, 4.8], [20.1, 7.1],
    [17.4, 9.9], [19.6, 12.4], [18.3, 15.0], [20.0, 15.8],
  ];
  const ripples = new THREE.InstancedMesh(geometry, waterRippleMaterial, ripplePositions.length);
  ripples.name = 'river-ripples';
  ripples.frustumCulled = false;
  waterRipplesObject = ripples;
  ripples.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ripplePositions.length * 3), 3);
  ripplePositions.forEach(([x, z], index) => {
    instanceTransform.position.set(x, 0.012, z);
    instanceTransform.rotation.set(0, 0, 0);
    instanceTransform.scale.set(1, 1, 0.55);
    instanceTransform.updateMatrix();
    ripples.setMatrixAt(index, instanceTransform.matrix);
    waterRippleColor.copy(waterRippleDim).lerp(waterRippleBright, 0.45 + (index % 3) * 0.15);
    ripples.setColorAt(index, waterRippleColor);
    waterRippleSlots.push({ x, z, phase: (index * 0.37) % 1 });
  });
  ripples.instanceMatrix.needsUpdate = true;
  ripples.instanceColor.needsUpdate = true;
  waterRipples.add(ripples);
  world.add(waterRipples);
  const waterHighlightMaterial = new THREE.MeshBasicMaterial({ color: 0xd5f5df, transparent: true, opacity: 0.26, depthWrite: false, toneMapped: false });
  const waterHighlights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.72, 0.014, 0.045), waterHighlightMaterial, 11);
  waterHighlights.name = 'river-water-glints';
  waterHighlights.frustumCulled = false;
  const highlightPositions = [
    [18.2, -12.0], [19.7, -9.6], [17.7, -7.2], [20.0, -4.5],
    [18.4, -1.1], [19.8, 1.0], [17.9, 4.9], [20.2, 7.4],
    [18.3, 10.4], [19.7, 13.1], [18.8, 14.7],
  ];
  highlightPositions.forEach(([x, z], index) => {
    instanceTransform.position.set(x, 0.018, z);
    instanceTransform.rotation.set(0, (index % 3 - 1) * 0.06, 0);
    instanceTransform.scale.set(0.7 + (index % 4) * 0.16, 1, 0.8 + (index % 2) * 0.25);
    instanceTransform.updateMatrix();
    waterHighlights.setMatrixAt(index, instanceTransform.matrix);
  });
  waterHighlights.instanceMatrix.needsUpdate = true;
  world.add(waterHighlights);
}
function updateWaterRipples() {
  if (!waterRipples.visible || !clock || state?.paused || reduceMotion) return;
  const ripples = waterRipplesObject;
  if (!ripples) return;
  const elapsed = visualTime * 0.42;
  for (let index = 0; index < waterRippleSlots.length; index++) {
    const slot = waterRippleSlots[index];
    const progress = (elapsed + slot.phase) % 1;
    const scale = 1.45 - Math.cos(progress * Math.PI * 2) * 0.85;
    instanceTransform.position.set(slot.x, 0.012, slot.z);
    instanceTransform.rotation.set(0, 0, 0);
    instanceTransform.scale.set(scale, 1, scale * 0.55);
    instanceTransform.updateMatrix();
    ripples.setMatrixAt(index, instanceTransform.matrix);
    waterRippleColor.copy(waterRippleDim).lerp(waterRippleBright, (1 - Math.cos(progress * Math.PI * 2)) * 0.4);
    ripples.setColorAt(index, waterRippleColor);
  }
  ripples.instanceMatrix.needsUpdate = true;
  ripples.instanceColor.needsUpdate = true;
}
function addLights() {
  lights.hemisphere = new THREE.HemisphereLight(0xd8ebff, 0x526b46, 1.15); world.add(lights.hemisphere);
  const sun = new THREE.DirectionalLight(0xfff2d0, 2.0); sun.position.set(-12, 18, 10); sun.castShadow = true; sun.shadow.mapSize.set(shadowMapSize, shadowMapSize); sun.shadow.camera.left = -20; sun.shadow.camera.right = 20; sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16; sun.shadow.camera.near = 1; sun.shadow.camera.far = 50; sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0005; sun.name = 'sun'; lights.sun = sun; world.add(sun);
  const moon = new THREE.DirectionalLight(0x8aa4d5, 0); moon.position.set(8, 13, -7); moon.name = 'moon'; lights.moon = moon; world.add(moon);
}
function addProps() {
  const treePositions = [
    [-19, -12, 1.0, 0.2], [-5, -13, 0.82, 1.1], [19, -12, 0.9, 2.3], [13, -13, 0.78, 0.7],
    [20, -4, 0.92, 2.8], [-19, 12, 1.08, 1.7], [-8, 13, 0.72, 1.3], [3, 13, 0.86, 2.0],
  ];
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.23, 1.3, 6), makeMaterial(0x765239), treePositions.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.15, 0), makeMaterial(0x4e814e), treePositions.length);
  trunks.name = 'town-tree-trunks'; crowns.name = 'town-tree-crowns';
  trunks.castShadow = true; trunks.receiveShadow = true; crowns.castShadow = true; crowns.receiveShadow = true;
  const foliageColors = [0x4e814e, 0x59894f, 0x477747, 0x628d52, 0x527d49, 0x6a9054, 0x59894f, 0x477747];
  treePositions.forEach(([x, z, crownScale, rotation], index) => {
    instanceTransform.position.set(x, 0.65, z); instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix(); trunks.setMatrixAt(index, instanceTransform.matrix);
    instanceTransform.position.set(x, 1.85, z); instanceTransform.rotation.set(0, rotation, 0); instanceTransform.scale.set(crownScale, crownScale * (index % 2 ? 0.94 : 1.04), crownScale); instanceTransform.updateMatrix(); crowns.setMatrixAt(index, instanceTransform.matrix);
    crowns.setColorAt(index, new THREE.Color(foliageColors[index]));
  });
  trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true; world.add(trunks, crowns);
  const canopyAccentMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, vertexColors: true });
  const canopyAccents = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.66, 0), canopyAccentMaterial, treePositions.length * 2);
  canopyAccents.name = 'town-tree-canopy-clusters';
  const canopyAccentColors = [0x59894f, 0x477747, 0x628d52, 0x527d49, 0x6a9054, 0x59894f, 0x477747, 0x628d52];
  treePositions.forEach(([x, z, crownScale, rotation], index) => {
    for (let cluster = 0; cluster < 2; cluster++) {
      const angle = rotation + cluster * Math.PI;
      const offset = crownScale * 0.48;
      instanceTransform.position.set(x + Math.cos(angle) * offset, 2.22 + (cluster ? 0.12 : -0.04), z + Math.sin(angle) * offset);
      instanceTransform.rotation.set(0, rotation + cluster * 0.7, 0);
      instanceTransform.scale.set(crownScale * 0.72, crownScale * (cluster ? 0.58 : 0.66), crownScale * 0.72);
      instanceTransform.updateMatrix();
      canopyAccents.setMatrixAt(index * 2 + cluster, instanceTransform.matrix);
      canopyAccents.setColorAt(index * 2 + cluster, new THREE.Color(canopyAccentColors[index]));
    }
  });
  canopyAccents.instanceMatrix.needsUpdate = true;
  if (canopyAccents.instanceColor) canopyAccents.instanceColor.needsUpdate = true;
  canopyAccents.castShadow = true;
  canopyAccents.receiveShadow = true;
  world.add(canopyAccents);
  const treeBaseMaterial = makeMaterial(0x6f8259, 0.98);
  const treeBaseRings = new THREE.InstancedMesh(new THREE.CircleGeometry(0.92, 8), treeBaseMaterial, treePositions.length);
  treeBaseRings.name = 'town-tree-base-rings';
  treePositions.forEach(([x, z, crownScale, rotation], index) => {
    instanceTransform.position.set(x, -0.061, z);
    instanceTransform.rotation.set(-Math.PI / 2, rotation, 0);
    instanceTransform.scale.set(crownScale * 0.95, crownScale * (index % 2 ? 0.82 : 0.9), 1);
    instanceTransform.updateMatrix();
    treeBaseRings.setMatrixAt(index, instanceTransform.matrix);
  });
  treeBaseRings.instanceMatrix.needsUpdate = true;
  treeBaseRings.receiveShadow = true;
  world.add(treeBaseRings);
  const shrubMaterial = makeMaterial(0x668653);
  const shrubPositions = [[-13.8, -7.3], [-12.6, -7.3], [-11.4, -7.3], [-13.8, 0.4], [-13.8, 1.7]];
  const shrubs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.48, 0), shrubMaterial, shrubPositions.length);
  shrubs.name = 'town-shrubs';
  shrubPositions.forEach(([x, z], index) => {
    instanceTransform.position.set(x, 0.42, z);
    instanceTransform.rotation.set(0, 0, 0);
    instanceTransform.scale.set(1.15, 0.8, 0.9);
    instanceTransform.updateMatrix();
    shrubs.setMatrixAt(index, instanceTransform.matrix);
  });
  shrubs.instanceMatrix.needsUpdate = true;
  world.add(shrubs);
  const shrubGroundMaterial = makeMaterial(0x71845b, 0.98);
  const shrubGrounding = new THREE.InstancedMesh(new THREE.CircleGeometry(0.54, 8), shrubGroundMaterial, shrubPositions.length);
  shrubGrounding.name = 'town-shrub-grounding-pads';
  shrubPositions.forEach(([x, z], index) => {
    instanceTransform.position.set(x, -0.061, z);
    instanceTransform.rotation.set(-Math.PI / 2, index % 2 ? 0.16 : -0.12, 0);
    instanceTransform.scale.set(1.15 + (index % 3) * 0.08, 0.72 + (index % 2) * 0.08, 1);
    instanceTransform.updateMatrix();
    shrubGrounding.setMatrixAt(index, instanceTransform.matrix);
  });
  shrubGrounding.instanceMatrix.needsUpdate = true;
  shrubGrounding.receiveShadow = true;
  const shrubClusterMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, vertexColors: true });
  const shrubClusters = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 0), shrubClusterMaterial, shrubPositions.length * 2);
  shrubClusters.name = 'town-shrub-leaf-clusters';
  const shrubClusterColors = [0x5b7f4c, 0x739354, 0x4f7648, 0x668b50, 0x7a9958];
  shrubPositions.forEach(([x, z], index) => {
    for (let cluster = 0; cluster < 2; cluster++) {
      const side = cluster ? 1 : -1;
      instanceTransform.position.set(x + side * (0.18 + (index % 2) * 0.035), 0.61 + (cluster ? 0.08 : -0.03), z + (cluster ? 0.12 : -0.1));
      instanceTransform.rotation.set(0, index * 0.37 + cluster * 0.8, 0);
      instanceTransform.scale.set(0.82 + (index % 3) * 0.08, 0.7 + (cluster ? 0.08 : 0), 0.78 + (index % 2) * 0.1);
      instanceTransform.updateMatrix();
      shrubClusters.setMatrixAt(index * 2 + cluster, instanceTransform.matrix);
      shrubClusters.setColorAt(index * 2 + cluster, new THREE.Color(shrubClusterColors[(index + cluster) % shrubClusterColors.length]));
    }
  });
  shrubClusters.instanceMatrix.needsUpdate = true;
  if (shrubClusters.instanceColor) shrubClusters.instanceColor.needsUpdate = true;
  shrubClusters.castShadow = true;
  shrubClusters.receiveShadow = true;
  world.add(shrubGrounding, shrubClusters);
  const flowerStemMaterial = makeMaterial(0x58734d);
  const flowerStems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.035, 0.22, 4), flowerStemMaterial, 12);
  const flowerHeads = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.14, 5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, vertexColors: true }), 12);
  const flowerLeaves = new THREE.InstancedMesh(new THREE.ConeGeometry(0.055, 0.18, 4), makeMaterial(0x6f9258), 24);
  const flowerBeds = new THREE.InstancedMesh(new THREE.BoxGeometry(2.95, 0.045, 0.42), makeMaterial(0x806449), 2);
  const flowerBedEdgeMaterial = makeMaterial(0x6f5137);
  const flowerBedEdges = new THREE.InstancedMesh(new THREE.BoxGeometry(2.82, 0.07, 0.055), flowerBedEdgeMaterial, 4);
  const flowerBedPosts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), flowerBedEdgeMaterial, 8);
  flowerStems.name = 'park-flower-stems';
  flowerHeads.name = 'park-flower-heads';
  flowerLeaves.name = 'park-flower-leaves';
  flowerBeds.name = 'park-flower-beds';
  flowerBedEdges.name = 'park-flower-bed-edges';
  flowerBedPosts.name = 'park-flower-bed-posts';
  [[-12.65, -1.43, 1.08], [-12.35, 1.82, 1.28]].forEach(([x, z, width], index) => {
    instanceTransform.position.set(x, -0.045, z);
    instanceTransform.rotation.set(0, index ? 0.015 : -0.015, 0);
    instanceTransform.scale.set(width, 1, 1);
    instanceTransform.updateMatrix();
    flowerBeds.setMatrixAt(index, instanceTransform.matrix);
    for (const [edgeIndex, edgeZ] of [-0.23, 0.23].entries()) {
      const edgeSlot = index * 2 + edgeIndex;
      instanceTransform.position.set(x, 0.055, z + edgeZ);
      instanceTransform.rotation.set(0, index ? 0.015 : -0.015, 0);
      instanceTransform.scale.set(width, 1, 1);
      instanceTransform.updateMatrix();
      flowerBedEdges.setMatrixAt(edgeSlot, instanceTransform.matrix);
      for (const [postIndex, postX] of [-1.41, 1.41].entries()) {
        const postSlot = edgeSlot * 2 + postIndex;
        instanceTransform.position.set(x + postX * width, 0.095, z + edgeZ);
        instanceTransform.rotation.set(0, 0, 0);
        instanceTransform.scale.set(1, 1, 1);
        instanceTransform.updateMatrix();
        flowerBedPosts.setMatrixAt(postSlot, instanceTransform.matrix);
      }
    }
  });
  const flowerPositions = [
    [-14.15, -1.35], [-13.55, -1.52], [-12.95, -1.35], [-12.35, -1.52],
    [-11.75, -1.35], [-11.15, -1.52], [-14.15, 1.72], [-13.55, 1.9],
    [-12.95, 1.72], [-11.75, 1.9], [-11.15, 1.72], [-10.55, 1.9],
  ];
  const flowerColors = [0xf2c1a5, 0xe9a8aa, 0xf0d37c, 0xc8a8d8, 0xf2c1a5, 0xe9a8aa, 0xf0d37c, 0xc8a8d8, 0xe9a8aa, 0xf0d37c, 0xc8a8d8, 0xf2c1a5];
  flowerPositions.forEach(([x, z], index) => {
    instanceTransform.position.set(x, 0.08, z);
    instanceTransform.rotation.set(0, 0, 0);
    instanceTransform.scale.set(1, 0.82 + (index % 3) * 0.12, 1);
    instanceTransform.updateMatrix();
    flowerStems.setMatrixAt(index, instanceTransform.matrix);
    instanceTransform.position.y = 0.24;
    instanceTransform.scale.set(0.82 + (index % 2) * 0.12, 0.82 + (index % 3) * 0.08, 0.82 + (index % 2) * 0.12);
    instanceTransform.updateMatrix();
    flowerHeads.setMatrixAt(index, instanceTransform.matrix);
    flowerHeads.setColorAt(index, new THREE.Color(flowerColors[index]));
    for (let side = -1; side <= 1; side += 2) {
      const leafIndex = index * 2 + (side === 1 ? 1 : 0);
      instanceTransform.position.set(x + side * 0.075, 0.13 + (index % 2) * 0.025, z + side * 0.035);
      instanceTransform.rotation.set(0, 0, side * 0.9 + (index % 3) * 0.18);
      instanceTransform.scale.set(0.72, 0.72 + (index % 3) * 0.12, 1);
      instanceTransform.updateMatrix();
      flowerLeaves.setMatrixAt(leafIndex, instanceTransform.matrix);
    }
  });
  flowerStems.instanceMatrix.needsUpdate = true;
  flowerHeads.instanceMatrix.needsUpdate = true;
  flowerHeads.instanceColor.needsUpdate = true;
  flowerLeaves.instanceMatrix.needsUpdate = true;
  flowerBeds.instanceMatrix.needsUpdate = true;
  flowerBedEdges.instanceMatrix.needsUpdate = true;
  flowerBedPosts.instanceMatrix.needsUpdate = true;
  flowerStems.castShadow = flowerHeads.castShadow = flowerLeaves.castShadow = true;
  flowerBeds.receiveShadow = true;
  flowerBedEdges.castShadow = flowerBedPosts.castShadow = true;
  flowerBedEdges.receiveShadow = flowerBedPosts.receiveShadow = true;
  world.add(flowerBeds, flowerStems, flowerHeads, flowerLeaves, flowerBedEdges, flowerBedPosts);
  const parkPath = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.27, 0.3, 0.045, 6), makeMaterial(0xb2a486), 5);
  parkPath.name = 'park-entrance-pavers';
  [[-13.15, 0.62, -0.08], [-12.5, 0.56, 0.06], [-11.85, 0.48, -0.04], [-11.2, 0.38, 0.08], [-10.55, 0.3, -0.06]].forEach(([x, z, rotation], index) => {
    instanceTransform.position.set(x, 0.018, z);
    instanceTransform.rotation.set(0, rotation, 0);
    instanceTransform.scale.set(1.05 + (index % 2) * 0.12, 1, 0.82 + (index % 3) * 0.08);
    instanceTransform.updateMatrix();
    parkPath.setMatrixAt(index, instanceTransform.matrix);
  });
  parkPath.instanceMatrix.needsUpdate = true;
  parkPath.receiveShadow = true;
  world.add(parkPath);
  const wood = makeMaterial(0x805a39); const iron = makeMaterial(0x4a514d);
  const benchPositions = [[-12.2, 0.2], [-10.4, 1.0], [-1.4, 2.2]];
  const benchGroundMaterial = makeMaterial(0x81795d, 0.98);
  const benchGrounding = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.92, 0.92, 0.022, 8), benchGroundMaterial, benchPositions.length);
  benchGrounding.name = 'park-bench-grounding-pads';
  benchPositions.forEach(([x, z], index) => {
    instanceTransform.position.set(x, 0.012, z);
    instanceTransform.rotation.set(0, index % 2 ? 0.12 : -0.08, 0);
    instanceTransform.scale.set(1.2, 1, 0.52);
    instanceTransform.updateMatrix();
    benchGrounding.setMatrixAt(index, instanceTransform.matrix);
  });
  benchGrounding.instanceMatrix.needsUpdate = true;
  benchGrounding.receiveShadow = true;
  world.add(benchGrounding);
  const benchSeat = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.16, 0.56), wood, benchPositions.length);
  const benchBack = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.58, 0.14), wood, benchPositions.length);
  const benchLegs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.42, 0.56, 0.12), iron, benchPositions.length);
  const benchArmSupports = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.32, 0.09), iron, benchPositions.length * 2);
  const benchArmrests = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.09, 0.48), iron, benchPositions.length * 2);
  const benchSeatSlats = new THREE.InstancedMesh(new THREE.BoxGeometry(1.72, 0.035, 0.045), makeMaterial(0x9a7049), benchPositions.length * 2);
  const benchBackSlats = new THREE.InstancedMesh(new THREE.BoxGeometry(1.72, 0.19, 0.035), makeMaterial(0x966b45), benchPositions.length * 2);
  benchSeat.name = 'park-bench-seats'; benchBack.name = 'park-bench-backs'; benchLegs.name = 'park-bench-legs';
  benchSeatSlats.name = 'park-bench-seat-slats'; benchBackSlats.name = 'park-bench-back-slats';
  benchPositions.forEach(([x, z], index) => {
    for (const [mesh, y, offsetZ] of [[benchSeat, 0.7, 0], [benchBack, 1.02, -0.22], [benchLegs, 0.34, 0]]) {
      instanceTransform.position.set(x, y, z + offsetZ); instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix(); mesh.setMatrixAt(index, instanceTransform.matrix);
    }
    for (let arm = 0; arm < 2; arm++) {
      const armIndex = index * 2 + arm;
      const armX = x + (arm ? 0.76 : -0.76);
      instanceTransform.position.set(armX, 0.82, z); instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix(); benchArmSupports.setMatrixAt(armIndex, instanceTransform.matrix);
      instanceTransform.position.set(armX, 0.96, z); instanceTransform.updateMatrix(); benchArmrests.setMatrixAt(armIndex, instanceTransform.matrix);
    }
    for (let slat = 0; slat < 2; slat++) {
      const slatIndex = index * 2 + slat;
      instanceTransform.position.set(x, 0.786, z + (slat ? 0.13 : -0.13)); instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix(); benchSeatSlats.setMatrixAt(slatIndex, instanceTransform.matrix);
      instanceTransform.position.set(x, 0.91 + slat * 0.22, z - 0.302); instanceTransform.updateMatrix(); benchBackSlats.setMatrixAt(slatIndex, instanceTransform.matrix);
    }
  });
  benchSeat.instanceMatrix.needsUpdate = true; benchBack.instanceMatrix.needsUpdate = true; benchLegs.instanceMatrix.needsUpdate = true;
  benchArmSupports.instanceMatrix.needsUpdate = true; benchArmrests.instanceMatrix.needsUpdate = true;
  benchSeatSlats.instanceMatrix.needsUpdate = true; benchBackSlats.instanceMatrix.needsUpdate = true;
  benchSeat.castShadow = benchBack.castShadow = benchLegs.castShadow = true;
  benchArmSupports.castShadow = benchArmrests.castShadow = true;
  benchSeatSlats.castShadow = benchBackSlats.castShadow = true;
  benchSeat.receiveShadow = benchBack.receiveShadow = benchLegs.receiveShadow = true;
  world.add(benchSeat, benchBack, benchLegs, benchArmSupports, benchArmrests, benchSeatSlats, benchBackSlats);
  const lampMetal = makeMaterial(0x414a48);
  const lampPositions = [[-10.5, -8.7], [-4.2, -3.2], [7.1, 1.5], [5.8, 8.6], [13.4, 6.5]];
  const lampPoles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 3.3, 6), lampMetal, lampPositions.length);
  const lampHeads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.38, 0.52), streetlampMaterial, lampPositions.length);
  const lampCaps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.64, 0.08, 0.64), lampMetal, lampPositions.length);
  const lampBases = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.23, 0.08, 8), lampMetal, lampPositions.length);
  const lampFootingMaterial = makeMaterial(0xb6aa8c, 0.96);
  const lampFootings = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.38, 0.42, 0.035, 8), lampFootingMaterial, lampPositions.length);
  lampFootings.name = 'streetlamp-stone-footings';
  lampPoles.name = 'streetlamp-poles'; lampHeads.name = 'streetlamp-heads'; lampCaps.name = 'streetlamp-caps'; lampBases.name = 'streetlamp-bases';
  lampPositions.forEach(([x, z], index) => {
    instanceTransform.position.set(x, 0.018, z); instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix(); lampFootings.setMatrixAt(index, instanceTransform.matrix);
    for (const [mesh, y] of [[lampPoles, 1.65], [lampHeads, 3.38], [lampCaps, 3.59], [lampBases, 0.04]]) {
      instanceTransform.position.set(x, y, z); instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix(); mesh.setMatrixAt(index, instanceTransform.matrix);
    }
  });
  lampFootings.instanceMatrix.needsUpdate = true;
  lampFootings.receiveShadow = true;
  lampPoles.instanceMatrix.needsUpdate = true; lampHeads.instanceMatrix.needsUpdate = true; lampCaps.instanceMatrix.needsUpdate = true; lampBases.instanceMatrix.needsUpdate = true;
  lampPoles.castShadow = lampHeads.castShadow = lampCaps.castShadow = lampBases.castShadow = true;
  lampBases.receiveShadow = true;
  world.add(lampFootings, lampPoles, lampHeads, lampCaps, lampBases);
  lampPositions.forEach(([x, z], index) => {
    const lampLight = new THREE.PointLight(0xffc36b, 0, 5.4, 2);
    lampLight.position.set(x, 2.75, z);
    lampLight.name = `streetlamp-light-${index + 1}`;
    streetlampLights.push(lampLight);
    world.add(lampLight);
  });
  const bridgeCenter = new THREE.Vector3(18.15, 0, 2.3);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 1.7), makeMaterial(0x9a6c43));
  deck.position.set(bridgeCenter.x, 0.12, bridgeCenter.z); deck.name = 'bridge-deck'; deck.castShadow = true; deck.receiveShadow = true; world.add(deck);
  const underbeamMaterial = makeMaterial(0x785236);
  const bridgeUnderbeams = new THREE.InstancedMesh(new THREE.BoxGeometry(5.45, 0.2, 0.2), underbeamMaterial, 2);
  bridgeUnderbeams.name = 'bridge-underbeams';
  for (const [index, side] of [-1, 1].entries()) {
    instanceTransform.position.set(bridgeCenter.x, -0.015, bridgeCenter.z + side * 0.62);
    instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix();
    bridgeUnderbeams.setMatrixAt(index, instanceTransform.matrix);
  }
  bridgeUnderbeams.instanceMatrix.needsUpdate = true;
  bridgeUnderbeams.castShadow = true;
  world.add(bridgeUnderbeams);
  const bridgePierMaterial = makeMaterial(0x664a35);
  const bridgePiers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.34, 0.78), bridgePierMaterial, 2);
  bridgePiers.name = 'bridge-piers';
  [17.0, 19.3].forEach((x, index) => {
    instanceTransform.position.set(x, 0.02, bridgeCenter.z);
    instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix();
    bridgePiers.setMatrixAt(index, instanceTransform.matrix);
  });
  bridgePiers.instanceMatrix.needsUpdate = true;
  bridgePiers.castShadow = true;
  bridgePiers.receiveShadow = true;
  world.add(bridgePiers);
  const bridgePierFootingMaterial = makeMaterial(0x756f5a, 0.96);
  const bridgePierFootings = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.12, 1.04), bridgePierFootingMaterial, 2);
  bridgePierFootings.name = 'bridge-pier-footings';
  [17.0, 19.3].forEach((x, index) => {
    instanceTransform.position.set(x, -0.018, bridgeCenter.z);
    instanceTransform.rotation.set(0, 0, 0);
    instanceTransform.scale.set(1, 1, 1);
    instanceTransform.updateMatrix();
    bridgePierFootings.setMatrixAt(index, instanceTransform.matrix);
  });
  bridgePierFootings.instanceMatrix.needsUpdate = true;
  bridgePierFootings.receiveShadow = true;
  world.add(bridgePierFootings);
  const bridgeFastenerMaterial = makeMaterial(0x664a35);
  const bridgeFasteners = new THREE.InstancedMesh(new THREE.BoxGeometry(0.055, 0.025, 0.055), bridgeFastenerMaterial, 16);
  bridgeFasteners.name = 'bridge-deck-fasteners';
  let fastenerIndex = 0;
  for (let board = 0; board < 8; board++) {
    const z = bridgeCenter.z - 0.72 + board * 0.205;
    for (const x of [15.48, 20.82]) {
      instanceTransform.position.set(x, 0.268, z);
      instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix();
      bridgeFasteners.setMatrixAt(fastenerIndex++, instanceTransform.matrix);
    }
  }
  bridgeFasteners.instanceMatrix.needsUpdate = true;
  bridgeFasteners.receiveShadow = true;
  world.add(bridgeFasteners);
  const bridgeEndCapMaterial = makeMaterial(0x6f4b32);
  const bridgeEndCaps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.09, 1.58), bridgeEndCapMaterial, 2);
  bridgeEndCaps.name = 'bridge-deck-end-caps';
  [15.42, 20.88].forEach((x, index) => {
    instanceTransform.position.set(x, 0.22, bridgeCenter.z);
    instanceTransform.rotation.set(0, 0, 0);
    instanceTransform.scale.set(1, 1, 1);
    instanceTransform.updateMatrix();
    bridgeEndCaps.setMatrixAt(index, instanceTransform.matrix);
  });
  bridgeEndCaps.instanceMatrix.needsUpdate = true;
  bridgeEndCaps.castShadow = true;
  bridgeEndCaps.receiveShadow = true;
  world.add(bridgeEndCaps);
  const bridgeBraceMaterial = makeMaterial(0x725039);
  const bridgeBraces = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.13, 0.92), bridgeBraceMaterial, 4);
  bridgeBraces.name = 'bridge-braces';
  [17.0, 19.3].forEach((x, pierIndex) => {
    for (const [sideIndex, side] of [-1, 1].entries()) {
      instanceTransform.position.set(x, -0.012, bridgeCenter.z + side * 0.28);
      instanceTransform.rotation.set(side * 0.2, 0, 0);
      instanceTransform.scale.set(1, 1, 1);
      instanceTransform.updateMatrix();
      bridgeBraces.setMatrixAt(pierIndex * 2 + sideIndex, instanceTransform.matrix);
    }
  });
  bridgeBraces.instanceMatrix.needsUpdate = true;
  bridgeBraces.castShadow = true;
  bridgeBraces.receiveShadow = true;
  world.add(bridgeBraces);
  const boardMaterial = makeMaterial(0xb17c4c);
  const bridgeBoards = new THREE.InstancedMesh(new THREE.BoxGeometry(5.68, 0.035, 0.16), boardMaterial, 8);
  bridgeBoards.name = 'bridge-deck-boards';
  for (let index = 0; index < 8; index++) {
    instanceTransform.position.set(bridgeCenter.x, 0.238, bridgeCenter.z - 0.72 + index * 0.205);
    instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix();
    bridgeBoards.setMatrixAt(index, instanceTransform.matrix);
  }
  bridgeBoards.instanceMatrix.needsUpdate = true; bridgeBoards.receiveShadow = true; world.add(bridgeBoards);
  const railMaterial = makeMaterial(0x714b31);
  const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(5.8, 0.12, 0.13), railMaterial, 2);
  rails.name = 'bridge-rails';
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.66, 0.16), railMaterial, 6);
  posts.name = 'bridge-posts';
  let postIndex = 0;
  for (const side of [-1, 1]) {
    instanceTransform.position.set(bridgeCenter.x, 0.67, bridgeCenter.z + side * 0.76);
    instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix(); rails.setMatrixAt(side === -1 ? 0 : 1, instanceTransform.matrix);
    for (const offset of [-1.55, 0, 1.55]) {
      instanceTransform.position.set(bridgeCenter.x + offset, 0.45, bridgeCenter.z + side * 0.76);
      instanceTransform.updateMatrix(); posts.setMatrixAt(postIndex++, instanceTransform.matrix);
    }
  }
  rails.instanceMatrix.needsUpdate = true; posts.instanceMatrix.needsUpdate = true;
  rails.castShadow = posts.castShadow = true; rails.receiveShadow = posts.receiveShadow = true; world.add(rails, posts);
  const bridgePostCapMaterial = makeMaterial(0x9a7049);
  const bridgePostCaps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), bridgePostCapMaterial, 6);
  bridgePostCaps.name = 'bridge-post-caps';
  let postCapIndex = 0;
  for (const side of [-1, 1]) {
    for (const offset of [-1.55, 0, 1.55]) {
      instanceTransform.position.set(bridgeCenter.x + offset, 0.82, bridgeCenter.z + side * 0.76);
      instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix();
      bridgePostCaps.setMatrixAt(postCapIndex++, instanceTransform.matrix);
    }
  }
  bridgePostCaps.instanceMatrix.needsUpdate = true;
  bridgePostCaps.castShadow = true;
  bridgePostCaps.receiveShadow = true;
  world.add(bridgePostCaps);
  const landingMaterial = makeMaterial(0x8a6240);
  const landings = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.08, 1.7), landingMaterial, 2);
  landings.name = 'bridge-landings';
  [bridgeCenter.x - 3.45, bridgeCenter.x + 3.45].forEach((x, index) => {
    instanceTransform.position.set(x, 0.04, bridgeCenter.z); instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1, 1, 1); instanceTransform.updateMatrix(); landings.setMatrixAt(index, instanceTransform.matrix);
  });
  landings.instanceMatrix.needsUpdate = true; world.add(landings);
  const landingBoardMaterial = makeMaterial(0xa87348);
  const landingBoards = new THREE.InstancedMesh(new THREE.BoxGeometry(1.02, 0.035, 0.16), landingBoardMaterial, 8);
  landingBoards.name = 'bridge-landing-boards';
  let landingBoardIndex = 0;
  for (const x of [bridgeCenter.x - 3.45, bridgeCenter.x + 3.45]) {
    for (let board = 0; board < 4; board++) {
      instanceTransform.position.set(x, 0.102, bridgeCenter.z - 0.48 + board * 0.32);
      instanceTransform.rotation.set(0, 0, 0);
      instanceTransform.scale.set(1, 1, 1);
      instanceTransform.updateMatrix();
      landingBoards.setMatrixAt(landingBoardIndex++, instanceTransform.matrix);
    }
  }
  landingBoards.instanceMatrix.needsUpdate = true;
  landingBoards.castShadow = true;
  landingBoards.receiveShadow = true;
  world.add(landingBoards);
  const reedMaterial = makeMaterial(0x71885a);
  const reeds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.76, 5), reedMaterial, 15);
  reeds.name = 'riverbank-reeds';
  const reedClumps = [[15.2, -11.5], [15.4, -6.0], [15.9, -2.0], [15.3, 5.1], [15.7, 10.8]];
  let reedIndex = 0;
  reedClumps.forEach(([x, z], clumpIndex) => {
    for (let blade = 0; blade < 3; blade++) {
      const angle = (blade / 3) * Math.PI * 2 + clumpIndex * 0.41;
      instanceTransform.position.set(x + Math.cos(angle) * 0.13, 0.34, z + Math.sin(angle) * 0.13);
      instanceTransform.rotation.set(0, angle, (blade - 1) * 0.12);
      instanceTransform.scale.set(0.72 + blade * 0.08, 0.78 + ((clumpIndex + blade) % 2) * 0.18, 0.72 + blade * 0.08);
      instanceTransform.updateMatrix();
      reeds.setMatrixAt(reedIndex++, instanceTransform.matrix);
    }
  });
  reeds.instanceMatrix.needsUpdate = true;
  world.add(reeds);
  const bankStone = makeMaterial(0x8f927d);
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.54, 0), bankStone, 4);
  stones.name = 'riverbank-stones';
  [[15.45, -4.0, 1], [15.4, 6.1, 0.8], [19.0, -6.8, 0.9], [19.05, 8.0, 1.1]].forEach(([x, z, scale], index) => {
    instanceTransform.position.set(x, 0.18, z); instanceTransform.rotation.set(0, 0, 0); instanceTransform.scale.set(1.5 * scale, 0.62 * scale, 0.8 * scale); instanceTransform.updateMatrix(); stones.setMatrixAt(index, instanceTransform.matrix);
  });
  stones.instanceMatrix.needsUpdate = true; world.add(stones);
  const shorelinePebbleMaterial = makeMaterial(0xa29b80, 0.98);
  const shorelinePebbles = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.3, 0), shorelinePebbleMaterial, 6);
  shorelinePebbles.name = 'riverbank-shoreline-pebbles';
  [[15.15, -13.1, 0.76], [14.95, -7.2, 0.62], [15.05, -0.2, 0.72], [15.0, 8.8, 0.68], [15.3, 12.4, 0.58], [15.15, 14.6, 0.64]].forEach(([x, z, scale], index) => {
    instanceTransform.position.set(x, 0.035, z);
    instanceTransform.rotation.set(0, index * 0.43, 0);
    instanceTransform.scale.set(1.25 * scale, 0.22 * scale, 0.76 * scale);
    instanceTransform.updateMatrix();
    shorelinePebbles.setMatrixAt(index, instanceTransform.matrix);
  });
  shorelinePebbles.instanceMatrix.needsUpdate = true;
  shorelinePebbles.receiveShadow = true;
  world.add(shorelinePebbles);
  const shorelineMaterial = makeMaterial(0x6f684f);
  const shorelineEdges = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.045, 1), shorelineMaterial, 6);
  shorelineEdges.name = 'riverbank-shoreline-edges';
  const shallowsMaterial = makeMaterial(0x76afb0, 0.68);
  const shorelineShallows = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.018, 1), shallowsMaterial, 6);
  shorelineShallows.name = 'riverbank-shallow-water-rim';
  const shorelineSegments = [
    [[17.2, -15.5], [15.2, -8.7]],
    [[15.2, -8.7], [17.2, -3.0]],
    [[17.2, -3.0], [15.1, 2.3]],
    [[15.1, 2.3], [17.2, 7.4]],
    [[17.2, 7.4], [16.2, 13.9]],
    [[16.2, 13.9], [16.2, 15.5]],
  ];
  shorelineSegments.forEach(([from, to], index) => {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const length = Math.hypot(dx, dz);
    const westNormalX = -Math.abs(dz) / length;
    const westNormalZ = dx * Math.sign(dz || 1) / length;
    instanceTransform.position.set((from[0] + to[0]) * 0.5 + westNormalX * 0.17, 0.006, (from[1] + to[1]) * 0.5 + westNormalZ * 0.17);
    instanceTransform.rotation.set(0, Math.atan2(dx, dz), 0);
    instanceTransform.scale.set(1, 1, length);
    instanceTransform.updateMatrix();
    shorelineEdges.setMatrixAt(index, instanceTransform.matrix);
    instanceTransform.position.set((from[0] + to[0]) * 0.5 - westNormalX * 0.18, -0.006, (from[1] + to[1]) * 0.5 - westNormalZ * 0.18);
    instanceTransform.scale.set(1, 1, length);
    instanceTransform.updateMatrix();
    shorelineShallows.setMatrixAt(index, instanceTransform.matrix);
  });
  shorelineEdges.instanceMatrix.needsUpdate = true;
  shorelineEdges.receiveShadow = true;
  shorelineShallows.instanceMatrix.needsUpdate = true;
  const shorelineGrassPositions = [
    [14.85, -13.0], [14.55, -10.5], [14.8, -7.7], [14.65, -5.0],
    [14.9, -2.2], [14.55, 0.55], [14.75, 3.15], [14.65, 5.85],
    [14.85, 8.35], [14.6, 10.8], [14.9, 13.2], [15.05, 14.65],
  ];
  const shorelineGrassMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, vertexColors: true });
  const shorelineGrass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.06, 0.34, 4), shorelineGrassMaterial, shorelineGrassPositions.length);
  shorelineGrass.name = 'riverbank-grass-tufts';
  const grassColors = [0x6c9258, 0x789d5b, 0x5e8551, 0x83a761];
  shorelineGrassPositions.forEach(([x, z], index) => {
    instanceTransform.position.set(x, 0.18, z);
    instanceTransform.rotation.set(0, (index % 3) * 0.34, (index % 2 ? -1 : 1) * 0.1);
    instanceTransform.scale.set(0.8 + (index % 3) * 0.12, 0.85 + (index % 4) * 0.08, 0.8 + (index % 2) * 0.1);
    instanceTransform.updateMatrix();
    shorelineGrass.setMatrixAt(index, instanceTransform.matrix);
    shorelineGrass.setColorAt(index, new THREE.Color(grassColors[index % grassColors.length]));
  });
  shorelineGrass.instanceMatrix.needsUpdate = true;
  shorelineGrass.instanceColor.needsUpdate = true;
  shorelineGrass.castShadow = true;
  world.add(shorelineEdges, shorelineShallows, shorelineGrass);
}
function setSceneStatus(text, error = false) {
  const status = document.querySelector('#scene-status'); if (!status) return;
  status.textContent = text; status.classList.toggle('error', error); status.hidden = !text;
}
function updateLoadingStatus() {
  const total = (state?.locations?.length || 0) + (state?.residents?.length || 0);
  const loaded = locations.size + residents.size;
  if (!ready || !total || loaded < total) {
    if (ready && total) setSceneStatus(`正在载入小镇模型… ${Math.min(100, Math.round(loaded / total * 100))}%`);
    return;
  }
  setSceneStatus('');
}
function useModel(gltf, target, scale = 1) {
  const model = gltf.scene;
  model.scale.setScalar(scale); model.traverse((node) => { if (node.isMesh) { node.castShadow = target.kind === 'location'; node.receiveShadow = true; node.userData.clickTarget = target; } });
  return model;
}
function disposeObjectTree(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((node) => {
    if (!node.isMesh) return;
    if (node.geometry) geometries.add(node.geometry);
    const nodeMaterials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of nodeMaterials) {
      if (!material || material === fallbackWindowMaterial || material === streetlampMaterial) continue;
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  });
  for (const texture of textures) texture.dispose();
  for (const material of materials) material.dispose();
  for (const geometry of geometries) geometry.dispose();
}
function removeStaleAssets() {
  const locationIds = new Set((state?.locations || []).map(({ id }) => id));
  for (const [id, model] of locations) {
    if (locationIds.has(id)) continue;
    world.remove(model); interactiveObjects.delete(model); locations.delete(id); disposeObjectTree(model);
  }
  const residentIds = new Set((state?.residents || []).map(({ id }) => id));
  for (const [id, model] of residents) {
    if (residentIds.has(id)) continue;
    world.remove(model); interactiveObjects.delete(model); residents.delete(id); removeResidentShadow(id); disposeObjectTree(model);
  }
}
function createFallbackLocation(location) {
  const group = new THREE.Group();
  const palette = { square: 0x8bb9b5, cafe: 0xc77c62, library: 0x66836a, park: 0x71936a, market: 0xd6ae59, bakery: 0xb97955, clinic: 0xc87867, school: 0xd6ad62, workshop: 0x9a7657, river: 0x75aaa9, homes: 0x778b6c, townhall: 0x7d8a72 };
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.35, 2.35), makeMaterial(palette[location.id] || 0x788d76));
  base.position.y = 0.68; group.add(base);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.8, 4), makeMaterial(0x514a3d));
  roof.rotation.y = Math.PI / 4; roof.position.y = 1.75; group.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.08), makeMaterial(0x5a4535));
  door.position.set(0, 0.42, 1.2); group.add(door);
  for (const x of [-0.95, 0.95]) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.08), fallbackWindowMaterial);
    window.position.set(x, 0.9, 1.2); group.add(window);
  }
  group.traverse((node) => {
    if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
  });
  group.userData.clickTarget = { kind: 'location', id: location.id };
  return group;
}
function updateResidentShadowSlot(id, model, scale = 1) {
  if (!residentShadowMesh) return;
  let slot = residentShadowSlots.get(id);
  if (slot === undefined) {
    slot = residentShadowFreeSlots.pop();
    if (slot === undefined) return;
    residentShadowSlots.set(id, slot);
  }
  const x = model.position.x;
  const z = model.position.z;
  if (Math.abs(residentShadowXs[slot] - x) < 1e-4
    && Math.abs(residentShadowZs[slot] - z) < 1e-4
    && Math.abs(residentShadowScales[slot] - scale) < 1e-4) return;
  residentShadowXs[slot] = x;
  residentShadowZs[slot] = z;
  residentShadowScales[slot] = scale;
  instanceTransform.position.set(x, 0, z);
  instanceTransform.scale.set(scale, 1, scale * 0.72);
  instanceTransform.rotation.set(0, 0, 0);
  instanceTransform.updateMatrix();
  residentShadowMesh.setMatrixAt(slot, instanceTransform.matrix);
  residentShadowsDirty = true;
}
function hideResidentShadowSlot(slot) {
  if (!residentShadowMesh || slot === undefined) return;
  residentShadowXs[slot] = 0;
  residentShadowZs[slot] = 0;
  residentShadowScales[slot] = 0;
  instanceTransform.position.set(0, -10, 0);
  instanceTransform.scale.set(0, 0, 0);
  instanceTransform.rotation.set(0, 0, 0);
  instanceTransform.updateMatrix();
  residentShadowMesh.setMatrixAt(slot, instanceTransform.matrix);
  residentShadowsDirty = true;
}
function removeResidentShadow(id) {
  const slot = residentShadowSlots.get(id);
  if (slot === undefined) return;
  residentShadowSlots.delete(id);
  residentShadowFreeSlots.push(slot);
  hideResidentShadowSlot(slot);
}
function addResidentShadows() {
  const geometry = new THREE.CircleGeometry(0.42, 12);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ color: 0x26352d, transparent: true, opacity: 0.24, depthWrite: false, toneMapped: false });
  residentShadowMesh = new THREE.InstancedMesh(geometry, material, 12);
  residentShadowMesh.name = 'resident-ground-shadows';
  residentShadowMesh.position.y = 0.012;
  residentShadowMesh.frustumCulled = false;
  world.add(residentShadowMesh);
  for (let index = 0; index < residentShadowMesh.count; index++) {
    residentShadowFreeSlots.push(index);
    hideResidentShadowSlot(index);
  }
}
function updateResidentShadows(visualDelta = 1 / 60) {
  if (!residentShadowMesh) return;
  residentShadowActiveIds.clear();
  // Keep the ground footprint in step with visible pose transitions after a
  // delayed frame, while bounding a single-frame catch-up for stability.
  const shadowBlendStep = reduceMotion || state?.paused ? 1
    : 1 - Math.exp(-Math.min(Math.max(visualDelta, 0), 0.25) * 10);
  for (const def of state?.residents || []) {
    residentShadowActiveIds.add(def.id);
    const model = residents.get(def.id);
    if (!model) continue;
    const gaitBlend = THREE.MathUtils.clamp(model.userData.gaitBlend || 0, 0, 1);
    const speedBlend = THREE.MathUtils.clamp((model.userData.actualMoveSpeed ?? model.userData.moveSpeed ?? 0) / 2.6, 0, 1);
    // Keep the shadow tied to measured motion through the arrival tail; a stale
    // server-side "move" label must not keep an idle resident's shadow enlarged.
    const motionBlend = Math.max(gaitBlend, speedBlend);
    // Reuse the same smoothed sleep pose as the body animation so the shadow
    // settles into the sleeping footprint instead of snapping on an action label.
    const sleepBlend = THREE.MathUtils.clamp(model.userData.sleepBlend || 0, 0, 1);
    const movingShadowScale = 0.94 + motionBlend * 0.14;
    const targetScale = THREE.MathUtils.lerp(movingShadowScale, 0.72, sleepBlend);
    const currentScale = model.userData.shadowScale ?? targetScale;
    const shadowScale = currentScale + (targetScale - currentScale) * shadowBlendStep;
    model.userData.shadowScale = Math.abs(shadowScale - targetScale) < 0.001 ? targetScale : shadowScale;
    updateResidentShadowSlot(def.id, model, model.userData.shadowScale);
  }
}
function flushResidentShadows() {
  if (!residentShadowMesh || !residentShadowsDirty) return;
  residentShadowMesh.instanceMatrix.needsUpdate = true;
  residentShadowsDirty = false;
}
function hideUnusedResidentShadows() {
  if (!residentShadowMesh) return;
  for (const [id, slot] of residentShadowSlots) {
    if (!residentShadowActiveIds.has(id)) {
      residentShadowSlots.delete(id);
      residentShadowFreeSlots.push(slot);
      hideResidentShadowSlot(slot);
    }
  }
}
function placeLocationModel(location, model) {
  model.position.copy(scenePoint(location.id)); model.position.y = 0; model.userData.clickTarget = { kind: 'location', id: location.id };
  world.add(model); locations.set(location.id, model); interactiveObjects.add(model);
  if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
}
async function loadLocation(location) {
  try {
    const gltf = await loader.loadAsync(`/models/${locationAssets[location.id]}`);
    if (!state?.locations?.some(({ id }) => id === location.id)) {
      disposeObjectTree(gltf.scene);
      return;
    }
    placeLocationModel(location, useModel(gltf, { kind: 'location', id: location.id }, 1.25));
  } catch (error) {
    console.warn(`地点模型加载失败，使用兼容模型：${location.id}`, error);
    if (state?.locations?.some(({ id }) => id === location.id)) placeLocationModel(location, createFallbackLocation(location));
  }
}
function createFallbackResident(id) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.55, 4, 8), makeMaterial(residentColors[id] || 0x829879)); body.position.y = 0.7; body.name = 'body';
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), makeMaterial(0xf0c298)); head.position.y = 1.35; head.name = 'head';
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.235, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.48), makeMaterial(residentHairColors[id] || 0x493c35)); hair.position.y = 1.43; hair.name = 'hair';
  const parts = { body, head, hair };
  group.add(body, head, hair);
  for (const side of [-1, 1]) {
    const left = side < 0;
    const leg = new THREE.Group(); leg.position.set(side * 0.1, 0.4, 0); leg.name = `${left ? 'left' : 'right'}_leg`;
    const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.12), makeMaterial(0x49372e));
    legMesh.position.y = -0.19; leg.add(legMesh);
    const arm = new THREE.Group(); arm.position.set(side * 0.29, 0.94, 0); arm.name = `${left ? 'left' : 'right'}_arm`;
    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 3, 6), makeMaterial(residentColors[id] || 0x829879));
    armMesh.position.y = -0.19; arm.add(armMesh);
    group.add(leg, arm); parts[leg.name] = leg; parts[arm.name] = arm;
  }
  group.userData.parts = parts;
  return group;
}
async function loadResident(def) {
  let model;
  try { model = useModel(await loader.loadAsync(`/models/resident-${def.id}.glb`), { kind: 'resident', id: def.id }, 0.85); }
  catch { model = createFallbackResident(def.id); }
  if (!state?.residents?.some(({ id }) => id === def.id)) {
    disposeObjectTree(model);
    return;
  }
  model.position.copy(scenePoint(def.location)); model.position.y = 0.08; model.userData.baseY = model.position.y; model.userData.targetLocation = def.location; model.userData.idlePhase = [...def.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) * 0.73 % (Math.PI * 2); model.userData.clickTarget = { kind: 'resident', id: def.id };
  const parts = {}; model.traverse((node) => { if (node.name) parts[node.name.toLowerCase()] = node; });
  model.userData.parts = parts; world.add(model); residents.set(def.id, model); interactiveObjects.add(model); updateResidentShadows();
}
function addWeather() {
  const geometry = new THREE.BufferGeometry(); const points = [];
  for (let i = 0; i < weatherParticleCount; i++) points.push((Math.random() - 0.5) * 38, Math.random() * 12, (Math.random() - 0.5) * 26);
  weatherBasePositions.set(points);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const positions = geometry.attributes.position;
  positions.setUsage(THREE.DynamicDrawUsage);
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += 0.4; // Include the small snow drift so edge particles remain visible.
  const material = new THREE.PointsMaterial({ color: 0xe8f2ff, size: 0.11, transparent: true, opacity: 0.8, depthWrite: false });
  weatherParticlesObject = new THREE.Points(geometry, material);
  weatherParticlesObject.visible = false;
  weatherParticles.add(weatherParticlesObject); world.add(weatherParticles);
}
function updateWeather(delta = 1 / 60) {
  if (!state) return;
  const weather = state.weather;
  const isPrecipitating = weather === '雨' || weather === '雪';
  if (weather !== currentWeather) {
    currentWeather = weather;
    const particles = weatherParticlesObject;
    if (particles) {
      const snow = weather === '雪';
      weatherSnowTarget = snow ? 1 : 0;
      weatherTargetColor.set(snow ? 0xffffff : 0xb8d8ec);
      weatherTargetSize = snow ? 0.16 : 0.07;
    }
  }
  const particles = weatherParticlesObject;
  if (!particles) return;
  if (reduceMotion || state.paused) {
    weatherOpacity = isPrecipitating ? 1 : 0;
    weatherSnowBlend = weatherSnowTarget;
    particles.material.color.copy(weatherTargetColor);
    particles.material.size = weatherTargetSize;
  } else {
    const targetOpacity = isPrecipitating ? 1 : 0;
    weatherOpacity += (targetOpacity - weatherOpacity) * (1 - Math.exp(-Math.max(delta, 0) * 2.8));
    if (Math.abs(targetOpacity - weatherOpacity) < 0.002) weatherOpacity = targetOpacity;
    const styleBlend = 1 - Math.exp(-Math.max(delta, 0) * 8);
    weatherSnowBlend += (weatherSnowTarget - weatherSnowBlend) * styleBlend;
    if (Math.abs(weatherSnowTarget - weatherSnowBlend) < 0.002) weatherSnowBlend = weatherSnowTarget;
    particles.material.color.lerp(weatherTargetColor, styleBlend);
    particles.material.size += (weatherTargetSize - particles.material.size) * styleBlend;
  }
  particles.visible = weatherOpacity > 0.002;
  particles.material.opacity = 0.8 * weatherOpacity;
  if (!particles.visible || state.paused || reduceMotion) return;
  const positions = particles.geometry.attributes.position;
  const snowBlend = weatherSnowBlend;
  const fallSpeed = THREE.MathUtils.lerp(5.2, 1.2, snowBlend);
  // Accumulate the fall phase independently from the style blend so rain-to-snow
  // transitions change speed without re-evaluating every particle from a new
  // absolute slope and making the whole layer jump.
  weatherElapsed = (weatherElapsed + Math.max(delta, 0) * fallSpeed) % 12;
  for (let i = 0; i < positions.count; i++) {
    const offset = i * 3;
    const drift = Math.sin(visualTime * 0.7 + i) * 0.3 * snowBlend;
    positions.array[offset] = weatherBasePositions[offset] + drift;
    const fall = (weatherBasePositions[offset + 1] - weatherElapsed) % 12;
    positions.array[offset + 1] = (fall + 12) % 12;
    positions.array[offset + 2] = weatherBasePositions[offset + 2] + Math.cos(visualTime * 0.6 + i) * 0.22 * snowBlend;
  }
  positions.needsUpdate = true;
}
function updateLighting(delta = 1 / 60) {
  const time = String(state?.gameTime || '12:00');
  if (time !== lastLightingTime) {
    lastLightingTime = time;
    const match = time.match(/(\d{2}):(\d{2})/);
    targetLightingMinutes = Number(match?.[1] || 12) * 60 + Number(match?.[2] || 0);
  }
  const targetMinutes = targetLightingMinutes;
  if (lightingVisualMinutes === null) lightingVisualMinutes = targetMinutes;
  if (reduceMotion || state?.paused) lightingVisualMinutes = targetMinutes;
  else {
    let distance = targetMinutes - lightingVisualMinutes;
    if (distance > 720) distance -= 1440;
    if (distance < -720) distance += 1440;
    lightingVisualMinutes += distance * (1 - Math.exp(-Math.max(delta, 0) * 4.5));
    if (Math.abs(distance) < 0.02) lightingVisualMinutes = targetMinutes;
  }
  lightingVisualMinutes = (lightingVisualMinutes + 1440) % 1440;
  const minutes = lightingVisualMinutes;
  const p = phaseForMinutes(minutes);
  const phaseChanged = p !== currentPhase;
  currentPhase = p;
  const sun = lights.sun; const moon = lights.moon;
  const night = p === 'night'; const dusk = p === 'dusk'; const morning = p === 'morning';
  const dawnBlend = morning ? THREE.MathUtils.smoothstep(minutes, 5 * 60, 9 * 60) : 1;
  const dawnDayBlend = morning ? THREE.MathUtils.smoothstep(minutes, 7 * 60, 9 * 60) : 0;
  const duskBlend = dusk ? THREE.MathUtils.smoothstep(minutes, 17 * 60, 20 * 60) : 0;
  const duskWarmth = THREE.MathUtils.smoothstep(duskBlend, 0, 0.55);
  const duskNight = THREE.MathUtils.smoothstep(duskBlend, 0.45, 1);
  const daylightProgress = THREE.MathUtils.clamp((minutes - 5 * 60) / (15 * 60), 0, 1);
  const solarElevation = Math.sin(daylightProgress * Math.PI);
  const solarAzimuth = (minutes / (24 * 60)) * Math.PI * 2 - Math.PI / 2;
  sun.position.set(Math.cos(solarAzimuth) * 24, Math.max(4, 4 + solarElevation * 20), Math.sin(solarAzimuth) * 24);
  moon.position.set(-sun.position.x * 0.7, 13, -sun.position.z * 0.7);
  const sunIntensity = morning ? THREE.MathUtils.lerp(0.12, 2.4, dawnBlend)
    : dusk ? THREE.MathUtils.lerp(2.4, 0.12, duskBlend) : night ? 0.12 : 2.4;
  sun.intensity = sunIntensity;
  if (residentShadowMesh) residentShadowMesh.material.opacity = 0.08 + sunIntensity * 0.07;
  const sunColor = lightingColorScratch.sun;
  sun.color.copy(morning ? sunColor.copy(lightingColors.sunNight).lerp(lightingColors.sunMorning, dawnBlend).lerp(lightingColors.sunDay, dawnDayBlend)
    : dusk ? sunColor.copy(lightingColors.sunDay).lerp(lightingColors.sunDusk, duskWarmth).lerp(lightingColors.sunNight, duskNight)
      : night ? lightingColors.sunNight : lightingColors.sunDay);
  moon.intensity = morning ? THREE.MathUtils.lerp(0.62, 0, dawnBlend)
    : dusk ? THREE.MathUtils.lerp(0, 0.62, duskBlend) : night ? 0.62 : 0;
  lights.hemisphere.intensity = morning ? THREE.MathUtils.lerp(0.48, 1.15, dawnBlend)
    : dusk ? THREE.MathUtils.lerp(1.15, 0.48, duskBlend) : night ? 0.48 : 1.15;
  const hemisphereColor = lightingColorScratch.hemisphere;
  lights.hemisphere.color.copy(morning ? hemisphereColor.copy(lightingColors.nightHemisphere).lerp(lightingColors.dayHemisphere, dawnBlend)
    : dusk ? hemisphereColor.copy(lightingColors.dayHemisphere).lerp(lightingColors.duskHemisphere, duskWarmth).lerp(lightingColors.nightHemisphere, duskNight) : night ? lightingColors.nightHemisphere : lightingColors.dayHemisphere);
  const groundColor = lightingColorScratch.ground;
  lights.hemisphere.groundColor.copy(morning ? groundColor.copy(lightingColors.nightGround).lerp(lightingColors.dayGround, dawnBlend)
    : dusk ? groundColor.copy(lightingColors.dayGround).lerp(lightingColors.duskGround, duskWarmth).lerp(lightingColors.nightGround, duskNight)
      : night ? lightingColors.nightGround : lightingColors.dayGround);
  fallbackWindowMaterial.emissiveIntensity = morning ? THREE.MathUtils.lerp(1.25, 0.04, dawnBlend)
    : dusk ? THREE.MathUtils.lerp(0.04, 1.25, duskBlend) : night ? 1.25 : 0.04;
  streetlampMaterial.emissiveIntensity = morning ? THREE.MathUtils.lerp(0.85, 0.04, dawnBlend)
    : dusk ? THREE.MathUtils.lerp(0.04, 0.85, duskBlend) : night ? 0.85 : 0.04;
  const streetlampGlow = morning ? THREE.MathUtils.lerp(0.72, 0, dawnBlend)
    : dusk ? THREE.MathUtils.lerp(0, 0.72, duskBlend) : night ? 0.72 : 0;
  streetlampLights.forEach((light) => { light.intensity = streetlampGlow; });
  const skyColor = lightingColorScratch.sky;
  scene.fog.color.copy(morning ? skyColor.copy(lightingColors.nightSky).lerp(lightingColors.morningSky, dawnBlend).lerp(lightingColors.daySky, dawnDayBlend)
    : dusk ? skyColor.copy(lightingColors.daySky).lerp(lightingColors.duskSky, duskWarmth).lerp(lightingColors.nightSky, duskNight)
      : night ? lightingColors.nightSky : lightingColors.daySky);
  scene.background.copy(scene.fog.color);
  if (phaseChanged) document.querySelector('#map')?.setAttribute('data-scene-phase', p);
  if (renderer?.shadowMap) {
    const shadowDistance = lastShadowMinutes === null ? Infinity : Math.abs(minutes - lastShadowMinutes);
    const wrappedDistance = Math.min(shadowDistance, 1440 - shadowDistance);
    if (wrappedDistance >= 0.5 || phaseChanged) {
      renderer.shadowMap.needsUpdate = true;
      lastShadowMinutes = minutes;
    }
  }
}
function updateResidents(delta = 1 / 60, visualDelta = delta) {
  const now = residentVisualTime;
  const paused = state?.paused === true;
  const directPosition = reduceMotion;
  const requestedSpeed = Number(state?.speed);
  const speedMultiplier = residentSpeedMultipliers.includes(requestedSpeed) ? requestedSpeed : 1;
  const cruiseSpeed = 2.6 * speedMultiplier;
  const turnRateStep = Math.min(Math.max(visualDelta, 0), 0.25);
  const routeTarget = residentRouteTarget;
  for (const def of state?.residents || []) {
    const model = residents.get(def.id); if (!model) continue;
    const finalTarget = setMapPoint(residentTarget, def.location);
    const targetChanged = model.userData.targetLocation !== def.location;
    if (targetChanged) {
      const previousLocation = model.userData.targetLocation;
      model.userData.targetLocation = def.location;
      model.userData.routeWaypoints = directPosition || paused
        ? [] : residentRoute(previousLocation, def.location);
      model.userData.routeIndex = 0;
      if (directPosition || paused) {
        model.position.copy(finalTarget);
        model.position.y = model.userData.baseY ?? 0.08;
        model.userData.moveSpeed = 0;
        model.userData.gaitBlend = 0;
        model.userData.facingYaw = undefined;
        model.userData.moveDirectionX = undefined;
        model.userData.moveDirectionZ = undefined;
      }
    }
    const waypoints = model.userData.routeWaypoints || [];
    let routeIndex = model.userData.routeIndex || 0;
    // Consume a road node only after reaching it. The heading can anticipate the
    // following leg below, but the feet remain on the authored polyline instead
    // of cutting diagonally across a corner at 4x.
    while (routeIndex < waypoints.length
      && Math.hypot(waypoints[routeIndex].x - model.position.x, waypoints[routeIndex].z - model.position.z) <= 0.04) routeIndex += 1;
    model.userData.routeIndex = routeIndex;
    const waypoint = waypoints[routeIndex];
    const target = waypoint || finalTarget;
    routeTarget.copy(target);
    const dx = routeTarget.x - model.position.x, dz = routeTarget.z - model.position.z;
    const distance = Math.hypot(dx, dz);
    const arrivalEaseTime = waypoint ? 0 : 0.34;
    const brakingDistance = cruiseSpeed * arrivalEaseTime;
    const arrivalRatio = waypoint ? 1 : THREE.MathUtils.clamp(distance / brakingDistance, 0, 1);
    const desiredSpeed = waypoint ? cruiseSpeed : cruiseSpeed * THREE.MathUtils.smoothstep(arrivalRatio, 0, 1);
    const settleDistance = 0.006;
    const settling = !waypoint && !directPosition && !paused && distance <= settleDistance;
    if (directPosition || paused) model.userData.moveSpeed = 0;
    else if (settling) {
      // Close the final small gap instead of zeroing speed before travel;
      // this keeps overlays and shadows on the exact same location anchor.
      model.position.x = target.x;
      model.position.z = target.z;
      model.userData.moveSpeed = 0;
    } else {
      // Cruise at the authored speed immediately. Acceleration made short
      // server-to-server trips visibly slower than long ones; only the arrival
      // buffer below is allowed to reduce speed.
      model.userData.moveSpeed = desiredSpeed;
    }
    const desiredX = distance > 1e-5 ? dx / distance : 0;
    const desiredZ = distance > 1e-5 ? dz / distance : 0;
    let headingX = desiredX;
    let headingZ = desiredZ;
    if (waypoint && distance > 1e-5 && !directPosition && !paused) {
      // Start turning the body before the node, while keeping actual movement
      // on the current leg. This gives a readable turn without corner cutting.
      const nextTarget = waypoints[routeIndex + 1] || finalTarget;
      const nextDx = nextTarget.x - waypoint.x, nextDz = nextTarget.z - waypoint.z;
      const nextLength = Math.hypot(nextDx, nextDz);
      const anticipation = Math.min(Math.max(0.12, cruiseSpeed * 0.16), Math.max(0.04, nextLength * 0.45));
      const turnBlend = THREE.MathUtils.smoothstep(1 - distance / anticipation, 0, 1);
      if (nextLength > 1e-5 && turnBlend > 0) {
        headingX = desiredX * (1 - turnBlend) + (nextDx / nextLength) * turnBlend;
        headingZ = desiredZ * (1 - turnBlend) + (nextDz / nextLength) * turnBlend;
        const headingLength = Math.hypot(headingX, headingZ) || 1;
        headingX /= headingLength;
        headingZ /= headingLength;
      }
    }
    if (distance > 1e-5 && !directPosition && !paused) {
      // Smooth the visual heading, but do not use it as a movement vector: a
      // sharp corner must not lose forward progress while the body is turning.
      const currentX = model.userData.moveDirectionX ?? headingX;
      const currentZ = model.userData.moveDirectionZ ?? headingZ;
      const currentYaw = Math.atan2(currentX, currentZ);
      const desiredYaw = Math.atan2(headingX, headingZ);
      const yawDelta = Math.atan2(Math.sin(desiredYaw - currentYaw), Math.cos(desiredYaw - currentYaw));
      const maxTravelTurn = 8 * turnRateStep;
      const travelYaw = currentYaw + THREE.MathUtils.clamp(yawDelta, -maxTravelTurn, maxTravelTurn);
      model.userData.moveDirectionX = Math.sin(travelYaw);
      model.userData.moveDirectionZ = Math.cos(travelYaw);
    } else if (distance > 1e-5) {
      model.userData.moveDirectionX = desiredX;
      model.userData.moveDirectionZ = desiredZ;
    }
    const moveDirectionX = model.userData.moveDirectionX ?? headingX;
    const moveDirectionZ = model.userData.moveDirectionZ ?? headingZ;
    let travel = 0;
    if (distance > 1e-5 && directPosition) {
      model.position.x = target.x;
      model.position.z = target.z;
      travel = distance;
    } else if (distance > 1e-5 && !paused && !settling) {
      // Spend frame time, rather than only distance, on consecutive road legs.
      // Re-evaluate the final leg after every corner so a low-frame-rate tick
      // cannot enter the arrival tail at the previous cruise speed.
      let remainingTime = Math.max(delta, 0);
      let cursorX = model.position.x;
      let cursorZ = model.position.z;
      let cursorIndex = routeIndex;
      while (remainingTime > 1e-6) {
        const next = waypoints[cursorIndex] || finalTarget;
        const stepX = next.x - cursorX, stepZ = next.z - cursorZ;
        const stepDistance = Math.hypot(stepX, stepZ);
        if (stepDistance <= 1e-6) {
          if (cursorIndex < waypoints.length) {
            cursorIndex += 1;
            continue;
          }
          model.userData.moveSpeed = 0;
          break;
        }
        const segmentSpeed = cursorIndex < waypoints.length
          ? cruiseSpeed
          : cruiseSpeed * THREE.MathUtils.smoothstep(stepDistance / brakingDistance, 0, 1);
        if (segmentSpeed <= 1e-5) break;
        // The arrival speed depends on remaining distance. Re-sample it at a
        // fixed visual cadence during long frames so braking does not run at
        // the speed measured only at the start of the hitch.
        const segmentTime = cursorIndex < waypoints.length
          ? remainingTime
          : stepDistance > brakingDistance
            // Cruise is constant outside the arrival envelope. Advance directly
            // to its boundary instead of spending one 60 Hz sample per frame
            // of a long foreground hitch; keep fine resampling only while braking.
            ? Math.min(remainingTime, (stepDistance - brakingDistance) / cruiseSpeed)
            : Math.min(remainingTime, 1 / 60);
        const step = Math.min(stepDistance, segmentSpeed * segmentTime);
        cursorX += stepX / stepDistance * step;
        cursorZ += stepZ / stepDistance * step;
        remainingTime -= step / segmentSpeed;
        travel += step;
        if (step >= stepDistance - 1e-6) {
          cursorX = next.x;
          cursorZ = next.z;
          if (cursorIndex < waypoints.length) {
            cursorIndex += 1;
            continue;
          }
          model.userData.moveSpeed = 0;
          break;
        }
        // A partial final-leg slice has consumed only one visual substep. Keep
        // spending the remaining frame budget at the newly sampled speed so a
        // long frame cannot leave a resident artificially behind near arrival.
        continue;
      }
      model.position.x = cursorX;
      model.position.z = cursorZ;
      model.userData.routeIndex = cursorIndex;
    }
    const actualSpeed = directPosition || paused || delta <= 1e-5 ? 0 : travel / delta;
    model.userData.actualMoveSpeed = actualSpeed;
    if (distance > 1e-5 && travel >= distance && !waypoint) {
      // Land exactly on the anchor so floating-point residue cannot keep the
      // arrival tail or overlay projections microscopically alive.
      model.position.x = target.x;
      model.position.z = target.z;
      model.userData.moveSpeed = 0;
    }
    const walking = travel > 1e-5;
    if (distance > 1e-5) {
      // Keep the body turning with the smoothed travel heading even when a
      // sharp reversal temporarily leaves no forward projection to travel.
      model.userData.facingYaw = Math.atan2(moveDirectionX, moveDirectionZ);
      if (walking) model.userData.walkDistance = (model.userData.walkDistance || 0) + travel;
    } else if (!directPosition && !paused && distance <= settleDistance) {
      const anchor = activityAnchors[def.location];
      if (anchor) model.userData.facingYaw = Math.atan2(anchor[0], anchor[1]);
    }
    if (walking || model.userData.facingYaw !== undefined) {
      const targetYaw = model.userData.facingYaw ?? model.rotation.y;
      const yawDelta = Math.atan2(Math.sin(targetYaw - model.rotation.y), Math.cos(targetYaw - model.rotation.y));
      const maxBodyTurn = 8 * turnRateStep;
      model.rotation.y += directPosition || paused
        ? yawDelta
        : THREE.MathUtils.clamp(yawDelta, -maxBodyTurn, maxBodyTurn);
    }
    const parts = model.userData.parts || {};
    const activity = def.activity;
    const action = def.action;
    const working = activityMatches(activity, ACTIVITY_WORK_NAMES) || activityMatches(action, ACTIVITY_WORK_NAMES);
    const talking = activityMatches(activity, ACTIVITY_TALK_NAMES) || activityMatches(action, ACTIVITY_TALK_NAMES);
    const resting = activityMatches(activity, ACTIVITY_REST_NAMES) || activityMatches(action, ACTIVITY_REST_NAMES);
    const sleeping = activityMatches(activity, ACTIVITY_SLEEP_NAMES) || activityMatches(action, ACTIVITY_SLEEP_NAMES);
    const activityBlendStep = directPosition || paused ? 1 : 1 - Math.exp(-turnRateStep * 9);
    const workBlend = (model.userData.workBlend || 0)
      + ((working ? 1 : 0) - (model.userData.workBlend || 0)) * activityBlendStep;
    const talkBlend = (model.userData.talkBlend || 0)
      + ((talking ? 1 : 0) - (model.userData.talkBlend || 0)) * activityBlendStep;
    const restBlend = (model.userData.restBlend || 0)
      + ((resting ? 1 : 0) - (model.userData.restBlend || 0)) * activityBlendStep;
    const sleepBlend = (model.userData.sleepBlend || 0)
      + ((sleeping ? 1 : 0) - (model.userData.sleepBlend || 0)) * activityBlendStep;
    model.userData.workBlend = workBlend;
    model.userData.talkBlend = talkBlend;
    model.userData.restBlend = restBlend;
    model.userData.sleepBlend = sleepBlend;
    const activityTotal = workBlend + talkBlend + restBlend + sleepBlend;
    const activityScale = activityTotal > 1 ? 1 / activityTotal : 1;
    const workPoseActivity = workBlend * activityScale;
    const talkPoseActivity = talkBlend * activityScale;
    const restPoseActivity = restBlend * activityScale;
    const sleepPoseActivity = sleepBlend * activityScale;
    // Scale gait intensity from the smoothed velocity rather than the binary
    // "moved this frame" flag, so braking residents do not keep full strides
    // while their feet barely advance.
    const gaitTarget = directPosition || paused
      ? 0
      : THREE.MathUtils.clamp(actualSpeed / cruiseSpeed, 0, 1);
    const gaitBlendRate = gaitTarget > (model.userData.gaitBlend || 0) ? 18 : 7;
    const gaitBlend = directPosition || paused ? 0
      : (model.userData.gaitBlend || 0) + (gaitTarget - (model.userData.gaitBlend || 0)) * (1 - Math.exp(-turnRateStep * gaitBlendRate));
    model.userData.gaitBlend = gaitBlend;
    const idlePhase = model.userData.idlePhase || 0;
    const walkWave = Math.sin((model.userData.walkDistance || 0) * 9 + idlePhase);
    const walkSwing = walkWave * 0.35 * gaitBlend;
    const idleWave = directPosition || paused ? 0 : Math.sin(now * 2.5 + idlePhase);
    const activityMotionGate = 1 - gaitBlend;
    const workPoseBlend = workPoseActivity * activityMotionGate;
    const talkPoseBlend = talkPoseActivity * activityMotionGate;
    const restPoseBlend = restPoseActivity * activityMotionGate;
    const sleepPoseBlend = sleepPoseActivity * activityMotionGate;
    const restBreath = directPosition || paused ? 0
      : Math.sin(now * 1.8 + idlePhase) * 0.012 * (restPoseBlend + sleepPoseBlend * 0.65);
    const swing = walkSwing + idleWave * 0.08 * (1 - gaitBlend);
    const talkLoop = !directPosition && !paused
      ? Math.sin(now * 2.1 + idlePhase * 1.17) * 0.035 * talkPoseBlend : 0;
    const workLoop = !directPosition && !paused
      ? Math.sin(now * 3.2 + idlePhase) * 0.12 * workPoseBlend : 0;
    const armSwing = (swing * (0.6 + workPoseBlend * 0.4) + talkLoop) * (1 - sleepPoseBlend);
    const baseY = model.userData.baseY ?? 0.08;
    model.position.y = baseY - sleepPoseBlend * 0.055
      + Math.abs(walkWave) * 0.035 * gaitBlend * (1 - sleepPoseBlend)
      + idleWave * 0.012 * (1 - gaitBlend) * (1 - sleepPoseBlend)
      + restBreath;
    const walkingLegs = walking || gaitBlend > 1e-3;
    if (parts.left_leg) parts.left_leg.rotation.x = walkingLegs ? walkSwing * (1 - sleepPoseBlend) : 0;
    if (parts.right_leg) parts.right_leg.rotation.x = walkingLegs ? -walkSwing * (1 - sleepPoseBlend) : 0;
    if (parts.left_arm) parts.left_arm.rotation.z = -0.35 * workPoseBlend * (1 - sleepPoseBlend) + armSwing + workLoop * (1 - sleepPoseBlend) + 0.12 * sleepPoseBlend;
    if (parts.right_arm) parts.right_arm.rotation.z = 0.35 * workPoseBlend * (1 - sleepPoseBlend) - armSwing - workLoop * (1 - sleepPoseBlend) - 0.12 * sleepPoseBlend;
    if (parts.head) {
      parts.head.rotation.x = (!directPosition && !paused ? Math.sin(now * 2.8 + idlePhase) * 0.06 * talkPoseBlend : 0) * (1 - sleepPoseBlend)
        - 0.04 * restPoseBlend - 0.08 * sleepPoseBlend;
    }
  }
  updateResidentShadows(visualDelta);
  flushResidentShadows();
}
function projectOverlays() {
  if (!camera || !renderer) return;
  camera.updateMatrixWorld();
  cameraRight.setFromMatrixColumn(camera.matrixWorld, 0);
  cameraUp.setFromMatrixColumn(camera.matrixWorld, 1);
  cameraRight.y = 0;
  cameraUp.y = 0;
  if (cameraRight.lengthSq() < 1e-6 || cameraUp.lengthSq() < 1e-6) return;
  cameraRight.normalize();
  cameraUp.normalize();
  const angle = Math.atan2(compassNorth.dot(cameraRight), compassNorth.dot(cameraUp));
  if (Math.abs(angle - lastCompassAngle) > 0.002) {
    lastCompassAngle = angle;
    const compass = document.querySelector('.map-compass');
    if (compass) compass.style.setProperty('--north-angle', `${angle}rad`);
  }
  for (const { element, object, height } of overlayTargets) {
    projectedPosition.copy(object.position);
    projectedPosition.y += height;
    projectedPosition.project(camera);
    const visible = projectedPosition.z >= -1 && projectedPosition.z <= 1 && Math.abs(projectedPosition.x) <= 1.08 && Math.abs(projectedPosition.y) <= 1.08;
    if (element.hidden !== !visible) element.hidden = !visible;
    if (!visible) continue;
    const x = `${(projectedPosition.x + 1) * 50}%`;
    const y = `${(1 - projectedPosition.y) * 50}%`;
    if (element.style.getPropertyValue('--x') !== x) element.style.setProperty('--x', x);
    if (element.style.getPropertyValue('--y') !== y) element.style.setProperty('--y', y);
  }
}
function refreshOverlayTargets() {
  overlayTargets = [
    ...document.querySelectorAll('#places [data-location]'),
    ...document.querySelectorAll('#map-residents [data-resident]'),
  ].flatMap((element) => {
    const isResident = element.hasAttribute('data-resident');
    const object = isResident ? residents.get(element.dataset.resident) : locations.get(element.dataset.location);
    return object ? [{ element, object, height: isResident ? 1.8 : 0 }] : [];
  });
}
function resolveClick(event) {
  if (!renderer || !camera) return;
  const rect = renderer.domElement.getBoundingClientRect(); pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([...interactiveObjects], true);
  let target = null;
  for (const { object } of hits) {
    let hitObject = object;
    while (hitObject && !hitObject.userData.clickTarget) hitObject = hitObject.parent;
    if (hitObject?.userData?.clickTarget) { target = hitObject.userData.clickTarget; break; }
  }
  if (!target) return;
  const element = document.querySelector(`[data-${target.kind === 'resident' ? 'resident' : 'location'}="${CSS.escape(target.id)}"]`); element?.click();
}
function render() {
  raf = null;
  if (!renderer || !scene || document.hidden) return;
  const clockDelta = clock.getDelta();
  const rawDelta = Number.isFinite(clockDelta) ? Math.max(clockDelta, 0) : 0;
  // Preserve the full foreground frame budget for resident movement. The route
  // consumer spends it across road legs and re-samples the arrival tail, while
  // hidden-tab time is discarded by onVisibilityChange before rendering resumes.
  // Capping this budget made residents permanently lose distance after any
  // foreground hitch, even though visual animation time already used rawDelta.
  const delta = rawDelta;
  if (!state?.paused && !reduceMotion) {
    visualTime += rawDelta;
    residentVisualTime += delta;
  }
  updateLighting(rawDelta); updateWeather(rawDelta); updateWaterRipples(); updateResidents(delta, rawDelta);
  const controlsDelta = Math.max(1 / 240, Math.min(rawDelta, 0.25));
  if (controls) controls.dampingFactor = 1 - (1 - cameraDampingAt60Hz) ** (controlsDelta * 60);
  const controlsChanged = controls?.update(controlsDelta) || false;
  projectOverlays(); renderer.render(scene, camera);
  // Do not keep a 60fps loop alive while the API state is still loading; camera
  // damping and direct input can still request another frame when needed.
  // Do not enqueue a second frame when OrbitControls emitted `change` during
  // this render's damping update. The listener may already have scheduled the
  // next frame while `raf` was temporarily cleared at the callback entrance.
  if (raf === null) {
    raf = state && !state.paused && !reduceMotion
      ? requestAnimationFrame(render)
      : (controlsChanged ? requestAnimationFrame(render) : null);
  }
}
function resetCamera() {
  if (!camera || !controls) return;
  controls.reset();
  camera.updateProjectionMatrix();
  onControlChange();
}
function onControlChange() {
  if (ready && raf === null && !document.hidden) raf = requestAnimationFrame(render);
}
function onPointerDown(event) {
  pointerSequence++;
  pointerDown = { x: event.clientX, y: event.clientY, pointerId: event.pointerId, sequence: pointerSequence };
  pointerMoved = false;
  event.currentTarget.setPointerCapture?.(event.pointerId);
}
function onPointerMove(event) {
  if (!pointerDown || pointerDown.pointerId !== event.pointerId) return;
  if (Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 6) pointerMoved = true;
}
function onPointerUp(event) {
  if (pointerDown?.pointerId !== event.pointerId) return;
  const endedSequence = pointerDown.sequence;
  const dragged = pointerMoved;
  if (event.type === 'pointercancel') pointerMoved = false;
  else if (dragged) {
    event.preventDefault();
    // Clear suppression when a drag ends outside the canvas and no click follows.
    setTimeout(() => {
      if (pointerSequence === endedSequence && !pointerDown) pointerMoved = false;
    }, 0);
  }
  pointerDown = null;
}
function onCanvasClick(event) {
  if (pointerMoved) { pointerMoved = false; return; }
  resolveClick(event);
}
async function init() {
  const canvas = document.querySelector('#town-scene'); if (!canvas) return;
  if (!window.WebGLRenderingContext) { canvas.classList.add('scene-failed'); setSceneStatus('当前设备不支持 WebGL，已切换为兼容地图。', true); return; }
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPowerDevice, alpha: false }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fb99b); scene.fog = new THREE.Fog(0x9fb99b, 26, 60); world = new THREE.Group(); scene.add(world); clock = new THREE.Clock();
    camera = new THREE.PerspectiveCamera(38, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 100); camera.position.set(18, 24, 25); camera.lookAt(0, 0, 0);
    controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.zoomToCursor = true; controls.minDistance = 12; controls.maxDistance = 48; controls.maxPolarAngle = Math.PI / 2.15; controls.target.set(0, 0, 0); controls.update(); controls.saveState(); controls.listenToKeyEvents(canvas); controls.addEventListener('change', onControlChange);
    addGround(); addLights(); addProps(); addResidentShadows(); addWeather(); canvas.addEventListener('pointerdown', onPointerDown); canvas.addEventListener('pointermove', onPointerMove); canvas.addEventListener('pointerup', onPointerUp); canvas.addEventListener('pointercancel', onPointerUp); canvas.addEventListener('click', onCanvasClick); const resetButton = document.querySelector('#map-reset'); if (resetButton) { resetButton.hidden = false; resetButton.addEventListener('click', resetCamera); } window.addEventListener('resize', resize); if (window.ResizeObserver) { resizeObserver = new ResizeObserver(resize); resizeObserver.observe(canvas.parentElement); } resize(); motionPreference.addEventListener('change', onMotionPreferenceChange); ready = true; canvas.classList.add('scene-ready'); document.querySelector('#town-canvas')?.classList.add('scene-fallback-hidden'); window.__townSceneReady = true; window.dispatchEvent(new CustomEvent('town-scene-ready'));
    state = window.__townState || state; if (state) await loadStateAssets();
    // Asset loading happens before the first visible frame; discard that wait so
    // idle/activity loops start at a stable phase instead of jumping on startup.
    clock?.getDelta();
    render();
  } catch (error) { canvas.classList.add('scene-failed'); console.error('Three.js 场景初始化失败', error); setSceneStatus('三维场景不可用，已切换为兼容地图。', true); }
}
async function loadStateAssets() {
  if (!state || !ready) return;
  removeStaleAssets();
  updateLoadingStatus();
  const locationsToLoad = (state.locations || []).filter((location) =>
    locationAssets[location.id] && !locations.has(location.id) && !loadingLocations.has(location.id) && !failedLocations.has(location.id));
  const residentsToLoad = (state.residents || []).filter((resident) =>
    !residents.has(resident.id) && !loadingResidents.has(resident.id));
  await Promise.all([
    ...locationsToLoad.map(async (location) => {
      loadingLocations.add(location.id);
      try { await loadLocation(location); }
      catch (error) { failedLocations.add(location.id); console.warn(`地点模型加载失败：${location.id}`, error); }
      finally { loadingLocations.delete(location.id); updateLoadingStatus(); }
    }),
    ...residentsToLoad.map(async (resident) => {
      loadingResidents.add(resident.id);
      try { await loadResident(resident); }
      catch (error) { console.warn(`居民模型加载失败：${resident.id}`, error); }
      finally { loadingResidents.delete(resident.id); updateLoadingStatus(); }
    }),
  ]);
  hideUnusedResidentShadows();
  refreshOverlayTargets();
  updateLoadingStatus();
  if (state.paused) { flushResidentShadows(); projectOverlays(); renderer.render(scene, camera); }
}
function onMotionPreferenceChange(event) {
  reduceMotion = event.matches;
  if (reduceMotion && state && !state.paused) updateResidents();
  if (ready && raf === null && !document.hidden) render();
}
function resize() {
  if (!renderer || !camera) return;
  const canvas = renderer.domElement;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width <= 0 || height <= 0) return;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, renderPixelRatio);
  const sizeChanged = width !== lastCanvasWidth || height !== lastCanvasHeight;
  const pixelRatioChanged = pixelRatio !== lastRendererPixelRatio;
  if (!sizeChanged && !pixelRatioChanged) return;
  lastCanvasWidth = width;
  lastCanvasHeight = height;
  if (pixelRatioChanged) {
    lastRendererPixelRatio = pixelRatio;
    renderer.setPixelRatio(pixelRatio);
  }
  camera.aspect = width / height;
  const baseAspect = 1.48;
  const baseHalfFov = THREE.MathUtils.degToRad(38 / 2);
  camera.fov = THREE.MathUtils.clamp(
    THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(baseHalfFov) * baseAspect / camera.aspect)),
    38,
    62,
  );
  camera.updateProjectionMatrix();
  if (sizeChanged) renderer.setSize(width, height, false);
  if (raf === null && !document.hidden) { projectOverlays(); renderer.render(scene, camera); }
}
function onVisibilityChange() {
  if (document.hidden) { if (raf !== null) cancelAnimationFrame(raf); raf = null; return; }
  // Discard time spent in a background tab so the capped next frame cannot jump.
  clock?.getDelta();
  if (ready && raf === null) render();
}
document.addEventListener('visibilitychange', onVisibilityChange);
window.addEventListener('pagehide', () => { if (raf !== null) cancelAnimationFrame(raf); raf = null; });
window.addEventListener('pageshow', onVisibilityChange);
window.TownScene = { update(nextState) { if (state?.paused && !nextState?.paused) clock?.getDelta(); state = nextState; if (ready) { loadStateAssets(); if (!state.paused && raf === null && !document.hidden) render(); else if (state.paused && raf !== null) { cancelAnimationFrame(raf); raf = null; render(); } } }, init };
window.addEventListener('town-state', (event) => window.TownScene.update(event.detail));
init();
