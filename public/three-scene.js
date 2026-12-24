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
const edges = [['square', 'cafe'], ['cafe', 'library'], ['park', 'market'], ['market', 'bakery'], ['clinic', 'school'], ['school', 'workshop'], ['workshop', 'river'], ['river', 'homes'], ['square', 'market'], ['market', 'school'], ['cafe', 'market'], ['bakery', 'river'], ['market', 'townhall'], ['park', 'clinic'], ['bakery', 'workshop']];

let state = null;
let scene, camera, renderer, controls, world, clock, raf = 0;
let ready = false;
let currentPhase = '';
let reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let overlayTargets = [];
let resizeObserver = null;
const projectedPosition = new THREE.Vector3();
const residents = new Map();
const locations = new Map();
const loadingLocations = new Set();
const loadingResidents = new Set();
const failedLocations = new Set();
const loader = new GLTFLoader();
const weatherParticles = new THREE.Group();
const weatherBasePositions = new Float32Array(180 * 3);
let weatherElapsed = 0;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const lights = {};

function scenePoint(id) {
  const [x, y] = locationLayout[id] || [5, 5];
  return new THREE.Vector3((x - 5) * 3.1, 0, (y - 5) * 2.25);
}
// Resident state locations use the same canonical town layout as buildings and roads.
function mapPoint(id) {
  return scenePoint(id);
}
function phase(time) {
  const match = String(time || '').match(/(\d{2}):(\d{2})/);
  const h = Number(match?.[1] || 12);
  return h >= 5 && h < 9 ? 'morning' : h >= 9 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
}
function makeMaterial(color, roughness = 0.9) { return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 }); }
function addGround() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(42, 31), makeMaterial(0x78966b));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; ground.name = 'town-ground'; world.add(ground);
  const roadMaterial = makeMaterial(0xcdbb91);
  for (const [from, to] of edges) {
    const a = scenePoint(from); const b = scenePoint(to); const mid = a.clone().add(b).multiplyScalar(0.5);
    const length = a.distanceTo(b); const road = new THREE.Mesh(new THREE.BoxGeometry(length, 0.06, 1.25), roadMaterial);
    road.position.set(mid.x, 0, mid.z); road.rotation.y = Math.atan2(a.z - b.z, b.x - a.x); road.name = `road-${from}-${to}`; world.add(road);
  }
  // The river follows the pixel map's gentle west-bank bends instead of reading as a straight canal.
  // Its east edge stays near the town boundary; the crossing remains centered on the narrowest reach.
  const riverGeometry = new THREE.BufferGeometry();
  const riverRows = [
    [-15.5, 16.1], [-11.5, 15.8], [-7.5, 16.0], [-3.5, 15.6],
    [0.5, 16.0], [2.2, 15.8], [5.0, 16.2], [9.0, 15.7], [13.0, 16.1], [15.5, 16.3],
  ];
  const riverVertices = [];
  const riverIndices = [];
  for (const [z, westX] of riverRows) riverVertices.push(westX, 0, z, 19.3, 0, z);
  for (let row = 0; row < riverRows.length - 1; row++) {
    const west = row * 2;
    riverIndices.push(west, west + 2, west + 1, west + 1, west + 2, west + 3);
  }
  riverGeometry.setAttribute('position', new THREE.Float32BufferAttribute(riverVertices, 3));
  riverGeometry.setIndex(riverIndices);
  riverGeometry.computeVertexNormals();
  const river = new THREE.Mesh(riverGeometry, makeMaterial(0x5ba5ad, 0.55));
  river.position.y = -0.02; river.name = 'river'; world.add(river);
}
function addLights() {
  world.add(new THREE.HemisphereLight(0xd8ebff, 0x526b46, 1.15));
  const sun = new THREE.DirectionalLight(0xfff2d0, 2.0); sun.position.set(-12, 18, 10); sun.castShadow = false; sun.name = 'sun'; world.add(sun);
  const moon = new THREE.DirectionalLight(0x8aa4d5, 0); moon.position.set(8, 13, -7); moon.name = 'moon'; world.add(moon);
}
function addProps() {
  const bark = makeMaterial(0x765239); const leaf = makeMaterial(0x4e814e);
  const treeSites = [
    [-19, -12, 1.0], [-5, -13, 0.82], [19, -12, 0.9], [13, -13, 0.78],
    [20, -4, 0.92], [-19, 12, 1.08], [-8, 13, 0.72], [3, 13, 0.86],
  ];
  for (const [x, z, scale] of treeSites) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.23 * scale, 1.3 * scale, 6), bark);
    trunk.position.set(x, 0.65 * scale, z); trunk.name = 'tree-trunk';
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15 * scale, 0), leaf);
    crown.position.set(x, 1.85 * scale, z); crown.name = 'tree-canopy'; world.add(trunk, crown);
  }
  // Planted edge beds stay outside the square and main road corridor.
  const shrubMaterial = makeMaterial(0x668653);
  for (const [x, z] of [[-13.8, -7.3], [-12.6, -7.3], [-11.4, -7.3], [-13.8, 0.4], [-13.8, 1.7]]) {
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 0), shrubMaterial);
    shrub.position.set(x, 0.42, z); shrub.scale.set(1.15, 0.8, 0.9); shrub.name = 'town-shrub'; world.add(shrub);
  }
  const wood = makeMaterial(0x805a39); const iron = makeMaterial(0x4a514d);
  for (const [x, z] of [[-12.2, 0.2], [-10.4, 1.0], [-1.4, 2.2]]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.56), wood);
    seat.position.set(x, 0.7, z); seat.name = 'park-bench-seat';
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.58, 0.14), wood);
    back.position.set(x, 1.02, z - 0.22); back.name = 'park-bench-back';
    const legs = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.56, 0.12), iron);
    legs.position.set(x, 0.34, z); legs.name = 'park-bench-legs'; world.add(seat, back, legs);
  }
  const lampMetal = makeMaterial(0x414a48); const lampGlass = makeMaterial(0xe9c978);
  for (const [x, z] of [[-10.5, -8.7], [-4.2, -3.2], [7.1, 1.5], [5.8, 8.6], [13.4, 6.5]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.3, 6), lampMetal);
    pole.position.set(x, 1.65, z); pole.name = 'streetlamp-pole';
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.38, 0.52), lampGlass);
    head.position.set(x, 3.38, z); head.name = 'streetlamp-head'; world.add(pole, head);
  }
  // The river runs north-south; deck boards and rails span east-west across its banks.
  const bridgeCenter = new THREE.Vector3(17.2, 0, 2.2);
  const bridgeWidth = 3.5; const bridgeDepth = 1.7;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeWidth, 0.2, bridgeDepth), makeMaterial(0x9a6c43));
  deck.position.set(bridgeCenter.x, 0.12, bridgeCenter.z); deck.name = 'bridge-deck'; world.add(deck);
  // Narrow transverse boards make the crossing read as timber rather than a single slab.
  const boardMaterial = makeMaterial(0xb17c4c);
  for (let index = 0; index < 8; index++) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(bridgeWidth - 0.12, 0.035, 0.16), boardMaterial);
    board.position.set(bridgeCenter.x, 0.238, bridgeCenter.z - 0.72 + index * 0.205);
    board.name = 'bridge-deck-board'; world.add(board);
  }
  const railMaterial = makeMaterial(0x714b31);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(bridgeWidth, 0.12, 0.13), railMaterial);
    rail.position.set(bridgeCenter.x, 0.67, bridgeCenter.z + side * 0.76); rail.name = 'bridge-rail'; world.add(rail);
    for (const offset of [-1.55, 0, 1.55]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.66, 0.16), railMaterial);
      post.position.set(bridgeCenter.x + offset, 0.45, bridgeCenter.z + side * 0.76); post.name = 'bridge-post'; world.add(post);
    }
  }
  // Landing boards meet the deck edges exactly; the west landing reaches the river location route.
  const landingMaterial = makeMaterial(0x8a6240);
  for (const x of [bridgeCenter.x - bridgeWidth / 2 - 0.55, bridgeCenter.x + bridgeWidth / 2 + 0.55]) {
    const landing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, bridgeDepth), landingMaterial);
    landing.position.set(x, 0.04, bridgeCenter.z); landing.name = 'bridge-landing'; world.add(landing);
  }
  const bankStone = makeMaterial(0x8f927d);
  for (const [x, z, scale] of [[15.45, -4.0, 1], [15.4, 6.1, 0.8], [19.0, -6.8, 0.9], [19.05, 8.0, 1.1]]) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.54 * scale, 0), bankStone);
    rock.position.set(x, 0.18, z); rock.scale.set(1.5, 0.62, 0.8); rock.name = 'riverbank-stone'; world.add(rock);
  }
}
function setSceneStatus(text, error = false) {
  const status = document.querySelector('#scene-status'); if (!status) return;
  status.textContent = text; status.classList.toggle('error', error); status.hidden = !text;
}
function useModel(gltf, target, scale = 1) {
  const model = gltf.scene;
  model.scale.setScalar(scale); model.traverse((node) => { if (node.isMesh) { node.castShadow = false; node.receiveShadow = true; node.userData.clickTarget = target; } });
  return model;
}
async function loadLocation(location) {
  const gltf = await loader.loadAsync(`/models/${locationAssets[location.id]}`);
  const model = useModel(gltf, { kind: 'location', id: location.id }, 1.25);
  model.position.copy(scenePoint(location.id)); model.position.y = 0; model.userData.clickTarget = { kind: 'location', id: location.id };
  world.add(model); locations.set(location.id, model);
}
function createFallbackResident(id) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.55, 4, 8), makeMaterial(residentColors[id] || 0x829879)); body.position.y = 0.7; body.name = 'body';
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 8, 6), makeMaterial(0xf0c298)); head.position.y = 1.35; head.name = 'head'; group.add(body, head);
  for (const side of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.12), makeMaterial(0x49372e)); leg.position.set(side * 0.1, 0.22, 0); leg.name = `${side < 0 ? 'left' : 'right'}_leg`; group.add(leg); }
  group.userData.parts = { body, head, left_leg: group.children[2], right_leg: group.children[3] }; return group;
}
async function loadResident(def) {
  let model;
  try { const gltf = await loader.loadAsync(`/models/resident-${def.id}.glb`); model = useModel(gltf, { kind: 'resident', id: def.id }, 0.85); }
  catch { model = createFallbackResident(def.id); }
  model.position.copy(scenePoint(def.location)); model.position.y = 0.08; model.userData.clickTarget = { kind: 'resident', id: def.id };
  const parts = {}; model.traverse((node) => { if (node.name) parts[node.name.toLowerCase()] = node; });
  model.userData.parts = parts; world.add(model); residents.set(def.id, model);
}
function addWeather() {
  const geometry = new THREE.BufferGeometry(); const points = [];
  for (let i = 0; i < 180; i++) points.push((Math.random() - 0.5) * 38, Math.random() * 12, (Math.random() - 0.5) * 26);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.PointsMaterial({ color: 0xe8f2ff, size: 0.11, transparent: true, opacity: 0.8 });
  weatherParticles.add(new THREE.Points(geometry, material)); weatherParticles.visible = false; world.add(weatherParticles);
}
function updateWeather() {
  if (!state) return;
  const weather = state.weather; weatherParticles.visible = weather === '雨' || weather === '雪';
  const particles = weatherParticles.children[0]; if (particles) { particles.material.color.set(weather === '雨' ? 0xb8d8ec : 0xffffff); particles.material.size = weather === '雨' ? 0.07 : 0.16; }
}
function updateLighting() {
  const p = phase(state?.gameTime); if (p === currentPhase && ready) return; currentPhase = p;
  const sun = world.getObjectByName('sun'); const moon = world.getObjectByName('moon');
  const night = p === 'night'; const dusk = p === 'dusk';
  sun.intensity = night ? 0.35 : dusk ? 0.9 : 2.4; sun.color.set(night ? 0x9baed4 : dusk ? 0xffa77c : 0xfff2d0);
  moon.intensity = night ? 1.15 : dusk ? 0.35 : 0; scene.fog.color.set(night ? 0x1b2940 : dusk ? 0xb99587 : 0x9fb99b); scene.background.set(night ? 0x1b2940 : dusk ? 0xb99587 : 0x9fb99b);
  document.querySelector('#map')?.setAttribute('data-scene-phase', p);
}
function updateResidents() {
  const now = clock.getElapsedTime();
  for (const def of state?.residents || []) {
    const model = residents.get(def.id); if (!model) continue;
    const target = mapPoint(def.location); target.y = 0.08;
    model.position.lerp(target, state.paused || reduceMotion ? 1 : 0.16);
    const parts = model.userData.parts || {}; const walking = def.action === 'move'; const working = def.action === 'work';
    const swing = state.paused || reduceMotion ? 0 : Math.sin(now * (walking ? 8 : 2.5)) * (walking ? 0.35 : 0.08);
    if (parts.left_leg) parts.left_leg.rotation.x = swing; if (parts.right_leg) parts.right_leg.rotation.x = -swing;
    if (parts.left_arm) parts.left_arm.rotation.z = working ? -0.35 + swing : swing * 0.6;
    if (parts.right_arm) parts.right_arm.rotation.z = working ? 0.35 - swing : -swing * 0.6;
    if (walking) {
      const dx = target.x - model.position.x, dz = target.z - model.position.z;
      if (Math.abs(dx) + Math.abs(dz) > 0.02) model.rotation.y = Math.atan2(dx, dz);
    }
  }
}
function projectOverlays() {
  if (!camera || !renderer) return;
  camera.updateMatrixWorld();
  for (const { element, object, height } of overlayTargets) {
    projectedPosition.copy(object.position);
    projectedPosition.y += height;
    projectedPosition.project(camera);
    const visible = projectedPosition.z >= -1 && projectedPosition.z <= 1 && Math.abs(projectedPosition.x) <= 1.08 && Math.abs(projectedPosition.y) <= 1.08;
    element.hidden = !visible;
    if (!visible) continue;
    element.style.setProperty('--x', `${(projectedPosition.x + 1) * 50}%`);
    element.style.setProperty('--y', `${(1 - projectedPosition.y) * 50}%`);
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
function mapPoint(location) {
  return scenePoint(location);
}
function resolveClick(event) {
  if (!renderer || !camera) return;
  const rect = renderer.domElement.getBoundingClientRect(); pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(world.children, true)[0]; const target = hit?.object?.userData?.clickTarget;
  if (!target) return;
  const element = document.querySelector(`[data-${target.kind === 'resident' ? 'resident' : 'location'}="${CSS.escape(target.id)}"]`); element?.click();
}
function render() { if (!renderer || !scene || document.hidden) { raf = 0; return; } updateLighting(); updateWeather(); updateResidents(); controls?.update(); projectOverlays(); renderer.render(scene, camera); raf = state?.paused || reduceMotion ? 0 : requestAnimationFrame(render); }
async function init() {
  const canvas = document.querySelector('#town-scene'); if (!canvas) return;
  if (!window.WebGLRenderingContext) { setSceneStatus('当前设备不支持 WebGL，已切换为兼容地图。', true); return; }
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fb99b); scene.fog = new THREE.Fog(0x9fb99b, 26, 60); world = new THREE.Group(); scene.add(world); clock = new THREE.Clock();
    camera = new THREE.PerspectiveCamera(38, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 100); camera.position.set(18, 24, 25); camera.lookAt(0, 0, 0);
    controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.minDistance = 12; controls.maxDistance = 48; controls.maxPolarAngle = Math.PI / 2.15; controls.target.set(0, 0, 0);
    addGround(); addLights(); addProps(); addWeather(); canvas.addEventListener('click', resolveClick); window.addEventListener('resize', resize); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', onMotionPreferenceChange); ready = true;
    setSceneStatus(''); canvas.classList.add('scene-ready'); document.querySelector('#town-canvas')?.classList.add('scene-fallback-hidden');
    state = window.__townState || state; if (state) await loadStateAssets(); render();
  } catch (error) { console.error('Three.js 场景初始化失败', error); setSceneStatus('三维场景不可用，已切换为兼容地图。', true); }
}
async function loadStateAssets() {
  if (!state || !ready) return;
  const locationsToLoad = (state.locations || []).filter((location) =>
    locationAssets[location.id] && !locations.has(location.id) && !loadingLocations.has(location.id) && !failedLocations.has(location.id));
  const residentsToLoad = (state.residents || []).filter((resident) =>
    !residents.has(resident.id) && !loadingResidents.has(resident.id));
  await Promise.all([
    ...locationsToLoad.map(async (location) => {
      loadingLocations.add(location.id);
      try { await loadLocation(location); }
      catch (error) { failedLocations.add(location.id); console.warn(`地点模型加载失败：${location.id}`, error); }
      finally { loadingLocations.delete(location.id); }
    }),
    ...residentsToLoad.map(async (resident) => {
      loadingResidents.add(resident.id);
      try { await loadResident(resident); }
      catch (error) { console.warn(`居民模型加载失败：${resident.id}`, error); }
      finally { loadingResidents.delete(resident.id); }
    }),
  ]);
  refreshOverlayTargets();
  if (state.paused) { projectOverlays(); renderer.render(scene, camera); }
}
function onMotionPreferenceChange(event) {
  reduceMotion = event.matches;
  if (reduceMotion && state && !state.paused) updateResidents();
  if (ready && !raf && !document.hidden) render();
}
function resize() { if (!renderer || !camera) return; const canvas = renderer.domElement; const width = canvas.clientWidth; const height = Math.max(1, canvas.clientHeight); camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false); if (!raf && !document.hidden) { projectOverlays(); renderer.render(scene, camera); } }
function onVisibilityChange() {
  if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; return; }
  if (ready && !raf) render();
}
document.addEventListener('visibilitychange', onVisibilityChange);
window.addEventListener('pagehide', () => { if (raf) cancelAnimationFrame(raf); raf = 0; });
window.addEventListener('pageshow', onVisibilityChange);
window.TownScene = { update(nextState) { state = nextState; if (ready) { loadStateAssets(); if (!state.paused && !raf && !document.hidden) render(); else if (state.paused && raf) { cancelAnimationFrame(raf); raf = 0; render(); } } }, init };
window.addEventListener('town-state', (event) => window.TownScene.update(event.detail));
init();
