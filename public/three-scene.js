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
// Building source files use metre-like units; fit each footprint to the pixel map's
// 3.1 x 2.25 map grid instead of applying one scale that makes civic landmarks overlap.
const locationScales = {
  square: 0.31, cafe: 0.32, library: 0.3, park: 0.31, market: 0.31, bakery: 0.32,
  clinic: 0.31, school: 0.28, workshop: 0.31, river: 0.29, homes: 0.3, townhall: 0.27,
};
const edges = [['square', 'cafe'], ['cafe', 'library'], ['park', 'market'], ['market', 'bakery'], ['clinic', 'school'], ['school', 'workshop'], ['workshop', 'river'], ['river', 'homes'], ['square', 'market'], ['market', 'school'], ['cafe', 'market'], ['bakery', 'river'], ['market', 'townhall'], ['park', 'clinic'], ['bakery', 'workshop']];
// Activity anchors follow the connected road network, placing residents toward public paths.
const activityAnchors = Object.fromEntries(Object.keys(locationLayout).map((id) => {
  const origin = scenePoint(id);
  const neighbors = edges.flatMap(([from, to]) => from === id ? [to] : to === id ? [from] : []);
  // The river location is a pier, not a point in the channel: keep residents on the west-bank approach.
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
const residentColors = { mei: 0xe9a878, jun: 0x6d9db1, an: 0xa38ab4, bo: 0x6da894, qing: 0xe2bf69, lin: 0x91a77d, wei: 0xd87e70, tao: 0x64a8b3, yue: 0xaa86c0, ke: 0x83ae8f, ning: 0xa5c277, mo: 0xc89867 };

let state = null;
let scene, camera, renderer, controls, world, clock, raf = 0;
let ready = false;
let currentPhase = '';
const residents = new Map();
const locations = new Map();
const loader = new GLTFLoader();
const weatherParticles = new THREE.Group();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function scenePoint(id) {
  const [x, y] = locationLayout[id] || [5, 5];
  return new THREE.Vector3((x - 5) * 3.1, 0, (y - 5) * 2.25);
}
// Resident state locations use the same canonical town layout as buildings and roads.
function mapPoint(id, residentId) {
  const point = scenePoint(id);
  const [anchorX, anchorZ] = activityAnchors[id] || [0, 0];
  const [slotX, slotZ] = residentSlots[residentId] || [0, 0];
  return point.add(new THREE.Vector3(anchorX + slotX * 0.35, 0, anchorZ + slotZ * 0.35));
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
  const forecourtMaterial = makeMaterial(0xd9c9a5);
  // Fill the inset between each street-facing activity anchor and the road edge.
  // This makes the shared resident/building frontage visibly walkable without extending roads through footprints.
  for (const id of Object.keys(locationLayout)) {
    const center = scenePoint(id);
    const [anchorX, anchorZ] = activityAnchors[id] || [0, 0];
    const anchor = center.clone().add(new THREE.Vector3(anchorX, 0, anchorZ));
    const outward = new THREE.Vector3(anchorX, 0, anchorZ);
    if (outward.lengthSq() === 0) continue;
    outward.normalize();
    const path = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.045, 1.35), forecourtMaterial);
    path.position.copy(anchor).addScaledVector(outward, 0.675);
    path.position.y = -0.005;
    path.rotation.y = Math.atan2(outward.x, outward.z);
    path.name = `location-forecourt-${id}`;
    world.add(path);
  }
  const roadPoint = (id) => {
    const point = scenePoint(id);
    const [anchorX, anchorZ] = activityAnchors[id] || [0, 0];
    return point.add(new THREE.Vector3(anchorX, 0, anchorZ));
  };
  for (const [from, to] of edges) {
    // Route each road to the same street-facing activity anchors used by residents
    // and building fronts; the river anchor remains safely on the west bank.
    const start = roadPoint(from); const end = roadPoint(to);
    const direction = end.clone().sub(start).normalize();
    // Stop at the building forecourts rather than laying road slabs through GLB footprints.
    const forecourtInset = 1.35;
    const a = start.clone().addScaledVector(direction, forecourtInset);
    const b = end.clone().addScaledVector(direction, -forecourtInset);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const length = a.distanceTo(b); const road = new THREE.Mesh(new THREE.BoxGeometry(length, 0.06, 1.05), roadMaterial);
    road.position.set(mid.x, 0, mid.z); road.rotation.y = Math.atan2(a.z - b.z, b.x - a.x); road.name = `road-${from}-${to}`; world.add(road);
  }
  // Trace the pixel map's west-bank bends and carry the channel to the eastern town edge.
  // The crossing stays at the river location's Z coordinate, where the channel is narrowest.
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
}
function addLights() {
  world.add(new THREE.HemisphereLight(0xd8ebff, 0x526b46, 1.6));
  const sun = new THREE.DirectionalLight(0xfff2d0, 2.4); sun.position.set(-12, 18, 10); sun.castShadow = false; sun.name = 'sun'; world.add(sun);
  const moon = new THREE.DirectionalLight(0x8aa4d5, 0); moon.position.set(8, 13, -7); moon.name = 'moon'; world.add(moon);
}
function addProps() {
  const bark = makeMaterial(0x765239); const leaf = makeMaterial(0x4e814e);
  const treeSites = [
    [-19, -12, 1.0], [-5, -13, 0.82], [11.8, -12, 0.9], [13.8, -13.6, 0.78],
    [12.0, -4, 0.92], [-19, 12, 1.08], [-8, 13, 0.72], [3, 13, 0.86],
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
  const flowerBed = makeMaterial(0x526f48);
  const petals = [makeMaterial(0xe9c874), makeMaterial(0xd77f70), makeMaterial(0xe8e1cb)];
  // Small planted beds enrich the park edge without entering its road-facing approach.
  for (const [x, z] of [[-14.1, -1.7], [-13.0, -3.0], [-11.8, -3.4]]) {
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.12, 8), flowerBed);
    bed.position.set(x, 0.02, z); bed.name = 'park-flower-bed'; world.add(bed);
    for (let index = 0; index < 5; index++) {
      const angle = index * Math.PI * 2 / 5;
      const flower = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), petals[index % petals.length]);
      flower.position.set(x + Math.cos(angle) * 0.42, 0.2, z + Math.sin(angle) * 0.42);
      flower.name = 'park-flower'; world.add(flower);
    }
  }
  const wood = makeMaterial(0x805a39); const iron = makeMaterial(0x4a514d);
  // Build the park benches from readable slats, supports, and armrests instead of solid blocks.
  for (const [x, z] of [[-12.2, 0.2], [-10.4, 1.0], [-15.8, -1.8]]) {
    for (let index = 0; index < 4; index++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 0.11), wood);
      slat.position.set(x, 0.78, z - 0.22 + index * 0.145); slat.name = 'park-bench-seat-slat'; world.add(slat);
    }
    for (let index = 0; index < 3; index++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 0.1), wood);
      slat.position.set(x, 1.0 + index * 0.17, z - 0.34); slat.name = 'park-bench-back-slat'; world.add(slat);
    }
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.12), iron);
      leg.position.set(x + side * 0.68, 0.4, z + 0.02); leg.name = 'park-bench-leg'; world.add(leg);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.62), wood);
      arm.position.set(x + side * 0.78, 0.98, z - 0.08); arm.name = 'park-bench-armrest'; world.add(arm);
    }
  }
  const lampMetal = makeMaterial(0x414a48); const lampGlass = makeMaterial(0xe9c978);
  for (const [x, z] of [[-10.5, -8.7], [-4.2, -3.2], [7.1, 1.5], [5.8, 8.6], [13.4, 6.5]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.3, 6), lampMetal);
    pole.position.set(x, 1.65, z); pole.name = 'streetlamp-pole';
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.38, 0.52), lampGlass);
    head.position.set(x, 3.38, z); head.name = 'streetlamp-head';
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.24, 4), lampMetal);
    cap.position.set(x, 3.69, z); cap.rotation.y = Math.PI / 4; cap.name = 'streetlamp-cap';
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.18, 6), lampMetal);
    base.position.set(x, 0.09, z); base.name = 'streetlamp-base'; world.add(pole, head, cap, base);
  }
  // The river runs north-south; deck boards and rails span east-west across its banks.
  const bridgeCenter = new THREE.Vector3(18.15, 0, 2.3);
  const bridgeWidth = 6.1; const bridgeDepth = 1.7;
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
  // Reeds sit on quiet west-bank stretches, clear of the pier, homes, and bridge approaches.
  const reedStem = makeMaterial(0x827744); const reedHead = makeMaterial(0xb5a56a);
  for (const [x, z, count] of [[14.8, -11.6, 4], [14.85, -6.1, 3], [15.2, 11.1, 4], [15.3, 13.2, 3]]) {
    for (let index = 0; index < count; index++) {
      const offset = (index - (count - 1) / 2) * 0.28;
      const height = 0.72 + (index % 3) * 0.16;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, height, 5), reedStem);
      stem.position.set(x + offset, height / 2, z + (index % 2) * 0.18); stem.name = 'river-reed-stem'; world.add(stem);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 5, 4), reedHead);
      head.position.set(stem.position.x, height + 0.02, stem.position.z); head.scale.y = 1.8; head.name = 'river-reed-head'; world.add(head);
    }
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
  const model = useModel(gltf, { kind: 'location', id: location.id }, locationScales[location.id] || 0.7);
  model.position.copy(scenePoint(location.id)); model.position.y = 0;
  // Sculta entrances face source -Y, which exports to Three.js +Z under the
  // documented Z-up to Y-up conversion. Turn the frontage toward the activity anchor.
  const [frontX, frontZ] = activityAnchors[location.id] || [0, 0];
  if (frontX !== 0 || frontZ !== 0) model.rotation.y = Math.atan2(frontX, frontZ);
  model.userData.clickTarget = { kind: 'location', id: location.id };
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
  for (const def of state?.residents || []) {
    const model = residents.get(def.id); if (!model) continue;
    const target = mapPoint(def.location, def.id); target.y = 0.08;
    model.position.lerp(target, state.paused ? 1 : 0.16);
    const parts = model.userData.parts || {}; const walking = def.action === 'move'; const working = def.action === 'work';
    const t = clock.getElapsedTime(); const swing = state.paused || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.sin(t * (walking ? 8 : 2.5)) * (walking ? 0.35 : 0.08);
    if (parts.left_leg) parts.left_leg.rotation.x = swing; if (parts.right_leg) parts.right_leg.rotation.x = -swing;
    if (parts.left_arm) parts.left_arm.rotation.z = working ? -0.35 + swing : swing * 0.6;
    if (parts.right_arm) parts.right_arm.rotation.z = working ? 0.35 - swing : -swing * 0.6;
    model.rotation.y += ((model.position.x < target.x ? Math.PI / 2 : -Math.PI / 2) - model.rotation.y) * 0.08;
  }
}
function projectOverlays() {
  if (!camera || !renderer) return;
  const rect = renderer.domElement.getBoundingClientRect();
  const project = (element, position) => {
    const point = position.clone().project(camera);
    element.style.setProperty('--x', `${(point.x + 1) * 50}%`);
    element.style.setProperty('--y', `${(1 - point.y) * 50}%`);
  };
  for (const element of document.querySelectorAll('#places [data-location]')) {
    const model = locations.get(element.dataset.location);
    if (model) project(element, model.position.clone().add(new THREE.Vector3(0, 0, 0)));
  }
  for (const element of document.querySelectorAll('#map-residents [data-resident]')) {
    const model = residents.get(element.dataset.resident);
    if (model) project(element, model.position.clone().add(new THREE.Vector3(0, 1.8, 0)));
  }
}
function resolveClick(event) {
  if (!renderer || !camera) return;
  const rect = renderer.domElement.getBoundingClientRect(); pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(world.children, true)[0]; const target = hit?.object?.userData?.clickTarget;
  if (!target) return;
  const element = document.querySelector(`[data-${target.kind === 'resident' ? 'resident' : 'location'}="${CSS.escape(target.id)}"]`); element?.click();
}
function render() { if (!renderer || !scene || document.hidden) { raf = 0; return; } updateLighting(); updateWeather(); updateResidents(); controls?.update(); renderer.render(scene, camera); raf = state?.paused ? 0 : requestAnimationFrame(render); }
async function init() {
  const canvas = document.querySelector('#town-scene'); if (!canvas) return;
  if (!window.WebGLRenderingContext) { setSceneStatus('当前设备不支持 WebGL，已切换为兼容地图。', true); return; }
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fb99b); scene.fog = new THREE.Fog(0x9fb99b, 26, 60); world = new THREE.Group(); scene.add(world); clock = new THREE.Clock();
    camera = new THREE.PerspectiveCamera(38, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 100); camera.position.set(18, 24, 25); camera.lookAt(0, 0, 0);
    controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.minDistance = 12; controls.maxDistance = 48; controls.maxPolarAngle = Math.PI / 2.15; controls.target.set(0, 0, 0);
    addGround(); addLights(); addProps(); addWeather(); canvas.addEventListener('click', resolveClick); window.addEventListener('resize', resize); ready = true;
    setSceneStatus(''); canvas.classList.add('scene-ready'); document.querySelector('#town-canvas')?.classList.add('scene-fallback-hidden');
    state = window.__townState || state; if (state) await loadStateAssets(); render();
  } catch (error) { console.error('Three.js 场景初始化失败', error); setSceneStatus('三维场景不可用，已切换为兼容地图。', true); }
}
async function loadStateAssets() {
  if (!state || !ready) return;
  await Promise.all((state.locations || []).map((location) => locations.has(location.id) || !locationAssets[location.id] ? null : loadLocation(location).catch(() => null)));
  await Promise.all((state.residents || []).map((resident) => residents.has(resident.id) ? null : loadResident(resident).catch(() => null)));
}
function resize() { if (!renderer || !camera) return; const canvas = renderer.domElement; const width = canvas.clientWidth; const height = Math.max(1, canvas.clientHeight); camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false); }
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
