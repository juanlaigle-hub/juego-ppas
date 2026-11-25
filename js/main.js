import * as THREE from 'three';
import { RoomEnvironment } from '../lib/RoomEnvironment.js';
import { buildWorld, makeLabel, HALL } from './world.js';
import { STATIONS, POINTS, ALIM, BIO, fmt } from './tasks.js';
import { buildRecord, summaryText } from './verif.js';

// ───────────────────────── Estado y persistencia ─────────────────────────
const SAVE_KEY = 'ppas-juego-v1';
const SCORES_KEY = 'ppas-puntajes-v1';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* */ } },
};
const MAX = Object.fromEntries(STATIONS.map((s) => [s.id, s.build().reduce((a, st) => a + POINTS[st.type], 0)]));
const MAX_TOTAL = Object.values(MAX).reduce((a, b) => a + b, 0);

let state = { name: '', results: {}, pos: null, finished: false };
const saved = store.get(SAVE_KEY);
if (saved && saved.results) state = { ...state, ...saved };
const save = () => store.set(SAVE_KEY, state);
const total = () => Object.values(state.results).reduce((a, r) => a + r.pts, 0);
const doneCount = () => Object.keys(state.results).length;
const isDone = (id) => !!state.results[id];
const bpmDone = () => isDone('bpm');

// ───────────────────────── Render y escena ─────────────────────────
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9d3df);
scene.fog = new THREE.Fog(0xb9d3df, 60, 160);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
scene.add(new THREE.HemisphereLight(0xffffff, 0x7a8a80, 0.45));
// Luz principal casi cenital (como las luminarias del techo) con sombras suaves
const sun = new THREE.DirectionalLight(0xfff6e8, 2.4);
sun.position.set(4, 40, 6);
sun.target.position.set(0, 0, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 2048 : 4096, isTouch ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 19, bottom: -19, near: 10, far: 60 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
// relleno suave para que las sombras no queden negras
const fill = new THREE.DirectionalLight(0xdfeaff, 0.35);
fill.position.set(-12, 10, -8);
scene.add(fill);

// ── Calidad gráfica (alta: sombras y resolución completa; baja: para PC o celulares lentos) ──
const QKEY = 'ppas-calidad';
let quality = store.get(QKEY) || 'alta';
function applyQuality(q) {
  quality = q;
  store.set(QKEY, q);
  const hi = q === 'alta';
  renderer.setPixelRatio(hi ? Math.min(devicePixelRatio, 2) : 1);
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = hi;
  sun.castShadow = hi;
  scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
  const b = document.getElementById('qualityBtn');
  if (b) b.textContent = `⚙️ Calidad: ${hi ? 'alta' : 'baja'}`;
}

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 400);
const world = buildWorld(scene);
// el entorno da reflejos al acero; en superficies mate lo bajamos para que se noten las sombras
scene.traverse((o) => {
  if (o.isMesh && o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = o.material.metalness > 0.5 ? 1.0 : 0.35;
});

// ───────────────────────── Avatar (para tercera persona y vista aérea) ─────────────────────────
const avatar = new THREE.Group();
{
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const coat = mat(0xf5f7f6);
  const skin = mat(0xd9a77c);
  const pants = mat(0x2c3e66);
  const shoes = mat(0x222222);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.55, 6, 16), coat);
  body.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), skin);
  head.position.y = 1.65;
  const cofia = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffffff));
  cofia.position.y = 1.67;
  const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.02), mat(0x222222));
  eyes.position.set(0, 1.67, -0.145);
  const mkLimb = (r, len, m, x, y) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), m);
    limb.position.y = -len / 2 - r;
    pivot.add(limb);
    avatar.add(pivot);
    return pivot;
  };
  avatar.userData.legL = mkLimb(0.09, 0.55, pants, -0.11, 0.8);
  avatar.userData.legR = mkLimb(0.09, 0.55, pants, 0.11, 0.8);
  avatar.userData.armL = mkLimb(0.07, 0.5, coat, -0.32, 1.42);
  avatar.userData.armR = mkLimb(0.07, 0.5, coat, 0.32, 1.42);
  for (const x of [-0.11, 0.11]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), shoes);
    s.position.set(x, 0.04, -0.04);
    avatar.add(s);
  }
  avatar.add(body, head, cofia, eyes);
  avatar.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // flecha indicadora visible desde la vista aérea
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.6, 3), new THREE.MeshBasicMaterial({ color: 0xf2c230 }));
  arrow.rotation.x = -Math.PI / 2;
  arrow.position.set(0, 4.6, -0.3);
  arrow.visible = false;
  avatar.userData.arrow = arrow;
  avatar.add(arrow);
}
scene.add(avatar);

// ───────────────────────── Estaciones ─────────────────────────
const stationViz = {};
for (const st of STATIONS) {
  const [x, z] = st.pos;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.75, 40),
    new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  g.add(ring);
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2),
    new THREE.MeshStandardMaterial({ color: 0xf2c230, emissive: 0xb07d00, emissiveIntensity: 0.6 })
  );
  gem.position.y = 2.25;
  g.add(gem);
  const label = makeLabel([st.name, st.zone], { scale: 2.6 });
  label.position.y = 2.8;
  g.add(label);
  stationViz[st.id] = { g, ring, gem, label };
}
function refreshStations() {
  for (const st of STATIONS) {
    const v = stationViz[st.id];
    const done = isDone(st.id);
    const locked = !st.first && !bpmDone();
    const col = done ? 0x2e9e5b : locked ? 0x9aa5a0 : 0xf2c230;
    v.ring.material.color.setHex(col);
    v.gem.material.color.setHex(col);
    v.gem.material.emissive.setHex(done ? 0x0e5a2c : locked ? 0x333333 : 0xb07d00);
    const r = state.results[st.id];
    v.label.userData.redraw(
      [done ? `✓ ${st.name}` : st.name, done ? `${r.pts}/${MAX[st.id]} pts` : locked ? 'Primero: BPM en el vestuario' : st.zone],
      done ? 'rgba(25,90,55,0.9)' : 'rgba(20,45,35,0.88)',
      done ? '#7be3a4' : locked ? '#9aa5a0' : '#f2c230'
    );
  }
}

// ───────────────────────── Jugador y cámaras ─────────────────────────
const player = { x: 0, z: 12.5, yaw: 0, pitch: 0, r: 0.3, walk: 0, bodyYaw: 0 };
if (state.pos) Object.assign(player, state.pos);
player.bodyYaw = player.yaw;
const EYE = 1.62;
const CAMS = ['Ojos', 'Tercera persona', 'Vista aérea'];
let camMode = 0;
let camSmoothed = false;
const keys = {};
let playing = false; // true cuando el jugador tiene el control
let modalOpen = false;

function setCam(m) {
  // al salir de la vista aérea, la mirada queda hacia donde mira el muñeco
  if (camMode === 2 && m !== 2) { player.yaw = player.bodyYaw; player.pitch = 0; }
  camMode = m;
  camSmoothed = false;
  document.getElementById('camName').textContent = CAMS[camMode];
  avatar.visible = camMode !== 0;
  avatar.userData.arrow.visible = camMode === 2;
  world.ceilingGroup.visible = camMode !== 2;
  document.getElementById('crosshair').classList.toggle('hidden', camMode !== 0);
  camera.fov = camMode === 2 ? 50 : 70;
  camera.updateProjectionMatrix();
}
function cycleCam() {
  setCam((camMode + 1) % 3);
  toast(`Cámara: ${CAMS[camMode]}`);
}
setCam(0);

function blocked(x, z) {
  const r = player.r;
  if (x < HALL.minX - 30 || x > HALL.maxX + 30 || z < HALL.minZ - 30 || z > HALL.maxZ + 30) return true;
  for (const c of world.colliders) if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
  return false;
}
function move(dx, dz) {
  if (!blocked(player.x + dx, player.z)) player.x += dx;
  if (!blocked(player.x, player.z + dz)) player.z += dz;
}

const ray = new THREE.Raycaster();
const tmpV = new THREE.Vector3();
// obstáculos para la cámara en tercera persona: paredes y equipos sólidos (no piso, techo ni vidrios)
const camObstacles = [];
world.root.traverse((o) => {
  if (o.isMesh && o.castShadow && !o.isInstancedMesh) camObstacles.push(o);
});
camObstacles.push(...world.wallMeshes);
const camTarget = new THREE.Vector3();
function updateCamera(dt = 0.016) {
  const head = new THREE.Vector3(player.x, EYE, player.z);
  if (camMode === 0) {
    camera.position.copy(head);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  } else if (camMode === 1) {
    // detrás y por encima de la persona; el mouse vertical cambia la altura
    const elev = THREE.MathUtils.clamp(0.35 - player.pitch * 0.8, 0.05, 1.2);
    const dist = 3.4;
    const dir = new THREE.Vector3(Math.sin(player.yaw) * Math.cos(elev), Math.sin(elev), Math.cos(player.yaw) * Math.cos(elev));
    const pivot = new THREE.Vector3(player.x, 1.75, player.z);
    ray.set(pivot, dir);
    ray.far = dist;
    const hit = ray.intersectObjects(camObstacles, false)[0];
    const d = hit ? Math.max(0.35, hit.distance - 0.3) : dist;
    camTarget.copy(pivot).addScaledVector(dir, d);
    camTarget.y = Math.min(camTarget.y, HALL.h - 0.3);
    if (player.z < HALL.maxZ) {
      camTarget.x = THREE.MathUtils.clamp(camTarget.x, HALL.minX + 0.3, HALL.maxX - 0.3);
      camTarget.z = THREE.MathUtils.clamp(camTarget.z, HALL.minZ + 0.3, HALL.maxZ - 0.3);
    }
    // si un obstáculo acerca la cámara, se acerca al instante; si se aleja, lo hace suave
    const curD = camera.position.distanceTo(pivot);
    if (!camSmoothed || d < curD - 0.05) camera.position.copy(camTarget);
    else camera.position.lerp(camTarget, 1 - Math.exp(-dt * 10));
    camSmoothed = true;
    // muy cerca de la cabeza, ocultamos el muñeco para no ver "por dentro"
    avatar.visible = camera.position.distanceTo(pivot) > 0.8;
    tmpV.set(player.x, 1.5, player.z);
    camera.lookAt(tmpV);
  } else {
    // vista aérea: por encima del predio, siguiendo suavemente a la persona
    const tx = THREE.MathUtils.lerp(0, player.x, 0.45);
    const tz = THREE.MathUtils.lerp(0, player.z, 0.45);
    camera.position.set(tx, 34, tz + 16);
    camera.lookAt(tx, 0, tz + 0.5);
  }
}

// ───────────────────────── Entrada (teclado y mouse) ─────────────────────────
addEventListener('keydown', (e) => {
  if (modalOpen || !playing) {
    if (e.code === 'Enter' && !document.getElementById('task').classList.contains('hidden')) {
      const next = document.getElementById('tNext');
      const chk = document.getElementById('tCheck');
      if (!next.classList.contains('hidden')) next.click();
      else if (!chk.classList.contains('hidden') && document.activeElement?.tagName === 'INPUT') chk.click();
    }
    return;
  }
  keys[e.code] = true;
  if (e.code === 'KeyE') tryInteract();
  if (e.code === 'KeyC') cycleCam();
  if (e.code === 'KeyT') toggleObjectives();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

canvas.addEventListener('click', () => {
  if (isTouch || modalOpen) return;
  if (document.pointerLockElement !== canvas) {
    if (playing || !document.getElementById('pause').classList.contains('hidden')) lock();
  } else tryInteract();
});
function lock() {
  if (isTouch) { resume(); return; }
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  } catch { /* */ }
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) {
    resume();
  } else if (playing && !modalOpen) {
    pause();
  }
});
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas || !playing || camMode === 2) return;
  player.yaw -= e.movementX * 0.0022;
  player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0022, -1.45, 1.45);
});

function resume() {
  hide('pause'); hide('start');
  show('hud');
  if (isTouch) show('touch');
  playing = true;
}
function pause() {
  playing = false;
  for (const k in keys) keys[k] = false;
  if (!modalOpen) show('pause');
}

// ───────────────────────── Táctil ─────────────────────────
const joy = { x: 0, y: 0, id: null };
if (isTouch) {
  const jEl = document.getElementById('joy');
  const knob = document.getElementById('knob');
  const setKnob = (x, y) => { knob.style.transform = `translate(${x * 40}px, ${y * 40}px)`; };
  jEl.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; jEl.setPointerCapture(e.pointerId); jmove(e); });
  const jmove = (e) => {
    if (e.pointerId !== joy.id) return;
    const r = jEl.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    joy.x = x; joy.y = y; setKnob(x, y);
  };
  jEl.addEventListener('pointermove', jmove);
  const jend = (e) => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; setKnob(0, 0); } };
  jEl.addEventListener('pointerup', jend);
  jEl.addEventListener('pointercancel', jend);
  // mirar arrastrando sobre el lienzo
  let look = null;
  canvas.addEventListener('pointerdown', (e) => { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointermove', (e) => {
    if (!look || e.pointerId !== look.id || !playing || camMode === 2) return;
    player.yaw -= (e.clientX - look.x) * 0.005;
    player.pitch = THREE.MathUtils.clamp(player.pitch - (e.clientY - look.y) * 0.005, -1.45, 1.45);
    look.x = e.clientX; look.y = e.clientY;
  });
  canvas.addEventListener('pointerup', () => { look = null; });
  document.getElementById('tUse').addEventListener('click', tryInteract);
  document.getElementById('tCam').addEventListener('click', cycleCam);
  document.getElementById('tMenu').addEventListener('click', () => { pause(); hide('touch'); });
}

// ───────────────────────── UI helpers ─────────────────────────
const $ = (id) => document.getElementById(id);
function show(id) { $(id).classList.remove('hidden'); }
function hide(id) { $(id).classList.add('hidden'); }
let toastT;
function toast(msg, warn = false) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.toggle('warn', warn);
  show('toast');
  clearTimeout(toastT);
  toastT = setTimeout(() => hide('toast'), 2600);
}
function careerTags(st) {
  return st.careers.map((c) => `<span class="tag ${c === ALIM ? 'alim' : 'bio'}">${c}</span>`).join('');
}
function toggleObjectives() {
  const o = $('objectives');
  if (innerWidth <= 760 || isTouch || innerHeight <= 520) o.classList.toggle('open');
  else o.classList.toggle('collapsed');
}
$('objToggle').addEventListener('click', toggleObjectives);

function refreshHUD() {
  $('hudName').textContent = state.name || 'Estudiante';
  $('hudScore').textContent = total();
  $('hudMax').textContent = MAX_TOTAL;
  $('hudDone').textContent = doneCount();
  $('hudTotal').textContent = STATIONS.length;
  $('hudBar').style.width = `${(total() / MAX_TOTAL) * 100}%`;
  $('objList').innerHTML = STATIONS.map((st) => {
    const r = state.results[st.id];
    const locked = !st.first && !bpmDone();
    const icon = r ? '✅' : locked ? '🔒' : '🟡';
    const car = st.careers.map((c) => (c === ALIM ? '🍎' : '🧬')).join('');
    return `<li class="${r ? 'done' : ''}"><span class="st">${icon}</span><div>${st.name} ${car}<div class="z">${st.zone}</div></div><span class="pts">${r ? r.pts : '–'}/${MAX[st.id]}</span></li>`;
  }).join('');
  refreshStations();
}

// ───────────────────────── Minimapa ─────────────────────────
const mm = $('minimap');
const mctx = mm.getContext('2d');
function drawMinimap() {
  const W = mm.width;
  const H = mm.height;
  const pad = 8;
  const sx = (W - pad * 2) / 40;
  const sz = (H - pad * 2) / 30;
  const X = (x) => pad + (x + 20) * sx;
  const Z = (z) => pad + (z + 15) * sz;
  mctx.clearRect(0, 0, W, H);
  mctx.fillStyle = '#e9efec';
  mctx.fillRect(X(-20), Z(-15), 40 * sx, 30 * sz);
  mctx.strokeStyle = '#2f6e5b';
  mctx.lineWidth = 2.5;
  for (const [x1, z1, x2, z2] of world.walls2d) {
    mctx.beginPath();
    mctx.moveTo(X(x1), Z(z1));
    mctx.lineTo(X(x2), Z(z2));
    mctx.stroke();
  }
  for (const st of STATIONS) {
    const done = isDone(st.id);
    const locked = !st.first && !bpmDone();
    mctx.fillStyle = done ? '#2e9e5b' : locked ? '#9aa5a0' : '#e0a800';
    mctx.beginPath();
    mctx.arc(X(st.pos[0]), Z(st.pos[1]), 4, 0, Math.PI * 2);
    mctx.fill();
  }
  // jugador
  mctx.save();
  mctx.translate(X(player.x), Z(player.z));
  mctx.rotate(-player.bodyYaw);
  mctx.fillStyle = '#c0392b';
  mctx.beginPath();
  mctx.moveTo(0, -7);
  mctx.lineTo(5, 5);
  mctx.lineTo(-5, 5);
  mctx.closePath();
  mctx.fill();
  mctx.restore();
}

// ───────────────────────── Interacción ─────────────────────────
let nearest = null;
function findNearest() {
  let best = null;
  let bd = 2.4;
  for (const st of STATIONS) {
    const d = Math.hypot(player.x - st.pos[0], player.z - st.pos[1]);
    if (d < bd) { bd = d; best = st; }
  }
  return best;
}
function tryInteract() {
  if (!playing || modalOpen || !nearest) return;
  if (!nearest.first && !bpmDone()) {
    toast('Primero tenés que cumplir las BPM en el vestuario 🧤', true);
    return;
  }
  openTask(nearest);
}

// ───────────────────────── Motor de tareas ─────────────────────────
let T = null; // tarea en curso
function openTask(st) {
  modalOpen = true;
  playing = false;
  for (const k in keys) keys[k] = false;
  if (document.pointerLockElement) document.exitPointerLock();
  hide('touch');
  T = { st, steps: st.build(), i: 0, pts: 0, tries: 0, sel: null, order: null, log: [] };
  $('tZone').textContent = st.zone;
  $('tName').textContent = st.name;
  $('tTags').innerHTML = careerTags(st);
  $('tIntro').textContent = st.intro;
  show('task');
  renderStep();
}
// Reintentos: no en preguntas de 2 o 3 opciones (se acertaría por descarte);
// en opción múltiple de 4 o más el segundo intento vale 30 %; en cálculo, orden y multi, 50 %.
const canRetry = (step) => step.type !== 'choice' || step.options.length >= 4;
const retryPts = (step) => Math.round(POINTS[step.type] * (step.type === 'choice' ? 0.3 : 0.5));
function renderStep() {
  const step = T.steps[T.i];
  T.tries = 0;
  T.sel = step.type === 'multi' ? new Set() : null;
  $('tStep').textContent = `Paso ${T.i + 1} de ${T.steps.length}`;
  $('tPts').textContent = `${T.pts} pts en esta tarea · este paso vale ${POINTS[step.type]}${canRetry(step) ? '' : ' · un solo intento'}`;
  $('tQ').textContent = step.q;
  hide('tFeedback');
  show('tCheck');
  hide('tNext');
  $('tCheck').disabled = false;
  const body = $('tBody');
  body.innerHTML = '';
  if (step.type === 'choice' || step.type === 'multi') {
    step._opts = shuffle(step.options.map((o, idx) => ({ ...o, idx })));
    step._opts.forEach((o) => {
      const b = document.createElement('button');
      b.className = `opt ${step.type === 'multi' ? 'multi' : ''}`;
      b.innerHTML = `<span class="mark"></span><span>${o.t}</span>`;
      b.onclick = () => {
        if (T.locked) return;
        if (step.type === 'choice') {
          T.sel = o;
          body.querySelectorAll('.opt').forEach((x) => x.classList.remove('sel'));
          b.classList.add('sel');
        } else {
          if (T.sel.has(o)) { T.sel.delete(o); b.classList.remove('sel'); } else { T.sel.add(o); b.classList.add('sel'); }
        }
      };
      o.el = b;
      body.appendChild(b);
    });
  } else if (step.type === 'number') {
    body.innerHTML = `<div class="numRow"><input id="numIn" inputmode="decimal" autocomplete="off" placeholder="Tu resultado" /><span class="unit">${step.unit || ''}</span></div><div class="hint">Podés usar coma o punto decimal. Se acepta un pequeño margen por redondeo.</div>`;
    setTimeout(() => $('numIn')?.focus(), 50);
  } else if (step.type === 'order') {
    let arr = shuffle(step.items.slice());
    while (arr.every((x, k) => x === step.items[k])) arr = shuffle(arr);
    T.order = arr;
    renderOrder();
  }
  T.locked = false;
}
function renderOrder() {
  const ul = document.createElement('ul');
  ul.className = 'orderList';
  T.order.forEach((it, k) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="n">${k + 1}</span><span class="t">${it}</span>`;
    const up = document.createElement('button');
    up.textContent = '▲';
    up.disabled = k === 0;
    up.onclick = () => { if (T.locked) return; [T.order[k - 1], T.order[k]] = [T.order[k], T.order[k - 1]]; renderOrder(); };
    const dn = document.createElement('button');
    dn.textContent = '▼';
    dn.disabled = k === T.order.length - 1;
    dn.onclick = () => { if (T.locked) return; [T.order[k + 1], T.order[k]] = [T.order[k], T.order[k + 1]]; renderOrder(); };
    li.append(up, dn);
    ul.appendChild(li);
  });
  $('tBody').innerHTML = '';
  $('tBody').appendChild(ul);
}
function parseNum(s) {
  s = String(s).trim().replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  return s === '' ? NaN : Number(s);
}
function check() {
  const step = T.steps[T.i];
  let ok = false;
  if (step.type === 'choice') {
    if (!T.sel) return toast('Elegí una opción', true);
    ok = T.sel.ok;
  } else if (step.type === 'multi') {
    if (!T.sel.size) return toast('Marcá al menos una opción', true);
    ok = step._opts.every((o) => o.ok === T.sel.has(o));
  } else if (step.type === 'number') {
    const v = parseNum($('numIn').value);
    if (Number.isNaN(v)) return toast('Escribí un número', true);
    const tolAbs = Math.max(Math.abs(step.answer) * step.tol, 0.005);
    ok = Math.abs(v - step.answer) <= tolAbs;
  } else if (step.type === 'order') {
    ok = T.order.every((x, k) => x === step.items[k]);
  }
  T.tries++;
  const fb = $('tFeedback');
  const full = POINTS[step.type];
  if (ok) {
    const got = T.tries === 1 ? full : retryPts(step);
    T.pts += got;
    T.log[T.i] = T.tries;
    fb.className = 'feedback ok';
    fb.innerHTML = `<b>¡Correcto! +${got} pts.</b> ${step.explain}`;
    markAnswer(step, true);
    finishStep();
  } else if (T.tries === 1 && canRetry(step)) {
    fb.className = 'feedback retry';
    fb.innerHTML = `<b>No es correcto.</b> Revisá tu razonamiento y probá de nuevo: si acertás ahora sumás ${retryPts(step)} pts.`;
    if (step.type === 'choice' && T.sel) { T.sel.el.classList.remove('sel'); T.sel.el.classList.add('wrong'); T.sel.el.disabled = true; T.sel = null; }
  } else {
    fb.className = 'feedback bad';
    let ans = '';
    if (step.type === 'number') ans = `La respuesta era <b>${fmt(step.answer, 3)} ${step.unit || ''}</b>. `;
    if (step.type === 'order') ans = `Orden correcto: ${step.items.map((x, k) => `${k + 1}) ${x}`).join(' · ')}. `;
    fb.innerHTML = `<b>Incorrecto, 0 pts.</b> ${ans}${step.explain}`;
    T.log[T.i] = 0;
    markAnswer(step, false);
    finishStep();
  }
  show('tFeedback');
  $('tPts').textContent = `${T.pts} pts en esta tarea`;
}
function markAnswer(step) {
  if (step.type === 'choice' || step.type === 'multi') {
    step._opts.forEach((o) => {
      if (o.ok) o.el.classList.add('right');
      else if (o.el.classList.contains('sel')) o.el.classList.add('wrong');
    });
  }
}
function finishStep() {
  T.locked = true;
  hide('tCheck');
  const last = T.i === T.steps.length - 1;
  $('tNext').textContent = last ? 'Terminar tarea' : 'Siguiente';
  show('tNext');
  setTimeout(() => $('tNext').focus(), 30);
}
function next() {
  if (T.i < T.steps.length - 1) {
    T.i++;
    renderStep();
    return;
  }
  // tarea terminada
  const st = T.st;
  const pts = T.pts;
  const prev = state.results[st.id];
  const improved = !prev || pts > prev.pts;
  if (improved) state.results[st.id] = { pts, at: Date.now(), log: T.log.slice() };
  save();
  closeTask();
  toast(
    prev
      ? improved ? `¡Mejoraste! ${st.name}: ${pts}/${MAX[st.id]} pts` : `Hiciste ${pts} pts; se mantiene tu mejor puntaje (${prev.pts})`
      : `Tarea completada: +${pts} pts`
  );
  refreshHUD();
  if (doneCount() === STATIONS.length && !state.finished) {
    state.finished = true;
    save();
    recordScore();
    setTimeout(showFinal, 900);
  }
}
function closeTask() {
  hide('task');
  modalOpen = false;
  T = null;
  if (isTouch) resume();
  else lock();
  // si el navegador no concede el bloqueo del puntero, mostramos la pausa para retomar con un click
  setTimeout(() => { if (!isTouch && document.pointerLockElement !== canvas && !modalOpen) pause(); }, 300);
}
$('tCheck').onclick = check;
$('tNext').onclick = next;
$('tClose').onclick = () => {
  if (T && T.pts > 0 && !confirmClose()) return;
  closeTask();
};
function confirmClose() {
  // sin diálogos del navegador: segundo click para confirmar
  const b = $('tClose');
  if (b.dataset.armed) return true;
  b.dataset.armed = '1';
  b.textContent = '¿Salir sin guardar?';
  setTimeout(() => { delete b.dataset.armed; b.textContent = '✕'; }, 2500);
  return false;
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ───────────────────────── Final, puntajes y certificado ─────────────────────────
function rank(p) {
  const f = p / MAX_TOTAL;
  if (f >= 0.9) return 'Jefa/e de Planta 🏆';
  if (f >= 0.75) return 'Supervisor/a de Producción';
  if (f >= 0.55) return 'Operario/a calificado/a';
  return 'Pasante en formación';
}
function showFinal() {
  modalOpen = true;
  playing = false;
  if (document.pointerLockElement) document.exitPointerLock();
  hide('touch');
  const p = total();
  $('fTitle').textContent = `¡Recorrido completo, ${state.name || 'colega'}!`;
  $('fText').innerHTML = `Obtuviste <b>${p} de ${MAX_TOTAL} puntos</b> (${Math.round((p / MAX_TOTAL) * 100)} %).<br>Nivel alcanzado: <b>${rank(p)}</b>`;
  $('fBreak').innerHTML = STATIONS.map((st) => `<div><span>${st.name}</span><b>${state.results[st.id]?.pts ?? 0}/${MAX[st.id]}</b></div>`).join('');
  $('fCode').textContent = `Código de verificación: ${currentSummary().code}`;
  show('final');
}
// ── Resultado para el docente ──
function currentSummary() {
  return summaryText(buildRecord(state, STATIONS, MAX), STATIONS, MAX);
}
async function copySummary() {
  const { text } = currentSummary();
  let copied = false;
  try { await navigator.clipboard.writeText(text); copied = true; } catch { /* sin permiso de portapapeles */ }
  // además se descarga como archivo de texto, por si el portapapeles no está disponible
  const a = document.createElement('a');
  a.download = `resultado-ppas-${(state.name || 'estudiante').replace(/\s+/g, '-').toLowerCase()}.txt`;
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(copied ? 'Resultado copiado y descargado. Entregalo a tu docente.' : 'Resultado descargado. Entregalo a tu docente.');
}
$('sumBtn').onclick = copySummary;
$('sumPauseBtn').onclick = copySummary;

function recordScore() {
  const list = store.get(SCORES_KEY) || [];
  list.push({ name: state.name || 'Anónimo', pts: total(), at: Date.now() });
  list.sort((a, b) => b.pts - a.pts);
  store.set(SCORES_KEY, list.slice(0, 10));
}
$('fContinue').onclick = () => { hide('final'); modalOpen = false; if (isTouch) resume(); else lock(); };
$('fAgain').onclick = resetGame;
$('certBtn').onclick = () => {
  const c = document.createElement('canvas');
  c.width = 1600;
  c.height = 1100;
  const g = c.getContext('2d');
  g.fillStyle = '#fbfaf5';
  g.fillRect(0, 0, 1600, 1100);
  g.strokeStyle = '#2f6e5b';
  g.lineWidth = 18;
  g.strokeRect(40, 40, 1520, 1020);
  g.strokeStyle = '#f2c230';
  g.lineWidth = 4;
  g.strokeRect(80, 80, 1440, 940);
  g.fillStyle = '#1d4a3c';
  g.textAlign = 'center';
  g.font = 'bold 40px system-ui, sans-serif';
  g.fillText('PLANTA PILOTO DE ALIMENTOS SOCIALES · UNRN', 800, 200);
  g.font = '28px system-ui, sans-serif';
  g.fillStyle = '#5b6b64';
  g.fillText('Juego educativo · Villa Regina, Río Negro', 800, 250);
  g.fillStyle = '#17221e';
  g.font = 'bold 72px Georgia, serif';
  g.fillText('Certificado de recorrido', 800, 390);
  g.font = '34px system-ui, sans-serif';
  g.fillText('Se certifica que', 800, 480);
  g.font = 'bold 64px Georgia, serif';
  g.fillStyle = '#2f6e5b';
  g.fillText(state.name || 'Estudiante', 800, 570);
  g.font = '32px system-ui, sans-serif';
  g.fillStyle = '#17221e';
  g.fillText(`completó las ${STATIONS.length} tareas de la planta con ${total()} de ${MAX_TOTAL} puntos`, 800, 650);
  g.fillText(`Nivel: ${rank(total()).replace(' 🏆', '')}`, 800, 705);
  g.font = '26px system-ui, sans-serif';
  g.fillStyle = '#5b6b64';
  g.fillText('Ingeniería en Alimentos · Ingeniería en Biotecnología', 800, 790);
  g.fillText(new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }), 800, 840);
  g.font = '22px ui-monospace, monospace';
  g.fillText(`Código de verificación: ${currentSummary().code} · verificable en juanlaigle-hub.github.io/juego-ppas/verificar.html`, 800, 1000);
  g.font = '70px serif';
  g.fillText('🍎🧪', 800, 930);
  const a = document.createElement('a');
  a.download = `certificado-ppas-${(state.name || 'estudiante').replace(/\s+/g, '-').toLowerCase()}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
};
function showScores() {
  const list = store.get(SCORES_KEY) || [];
  $('scoreList').innerHTML = list.length
    ? list.map((s) => `<li><b>${escapeHtml(s.name)}</b> · ${s.pts} pts · ${new Date(s.at).toLocaleDateString('es-AR')}</li>`).join('')
    : '<li>Todavía no hay partidas terminadas en este dispositivo.</li>';
  show('scores');
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
$('scoresBtn').onclick = showScores;
$('scoresClose').onclick = () => hide('scores');
function resetGame() {
  const r = $('resetBtn');
  const fromFinal = !$('final').classList.contains('hidden');
  if (!fromFinal && !r.dataset.armed) {
    r.dataset.armed = '1';
    r.textContent = 'Click de nuevo para borrar el progreso';
    setTimeout(() => { delete r.dataset.armed; r.textContent = 'Reiniciar partida'; }, 3000);
    return;
  }
  const name = state.name;
  state = { name, results: {}, pos: null, finished: false };
  player.x = 0; player.z = 12.5; player.yaw = 0; player.pitch = 0;
  save();
  hide('final'); hide('pause');
  modalOpen = false;
  refreshHUD();
  show('start');
  hide('hud');
  $('resumeNote').classList.add('hidden');
}
$('resetBtn').onclick = resetGame;

// ───────────────────────── Inicio ─────────────────────────
$('nameInput').value = state.name || '';
if (doneCount()) {
  $('resumeNote').textContent = `Tenés una partida en curso: ${doneCount()} de ${STATIONS.length} tareas, ${total()} pts. Continuás donde quedaste.`;
  show('resumeNote');
}
$('startBtn').onclick = () => {
  const n = $('nameInput').value.trim();
  if (!n) { $('nameInput').focus(); $('nameInput').placeholder = 'Escribí tu nombre para el certificado'; return; }
  state.name = n;
  save();
  refreshHUD();
  show('hud');
  if (isTouch) { show('touch'); resume(); } else lock();
  setTimeout(() => {
    if (!bpmDone()) toast('Arrancá por el Vestuario (a tu izquierda) para cumplir las BPM 🧤');
  }, 400);
  // si el puntero no se pudo bloquear, quedamos en pausa con el botón Continuar
  setTimeout(() => { if (!isTouch && document.pointerLockElement !== canvas && !modalOpen) { hide('start'); pause(); } }, 500);
};
$('nameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('startBtn').click(); });
$('resumeBtn').onclick = () => { hide('pause'); lock(); };
$('camPauseBtn').onclick = () => { cycleCam(); };
$('qualityBtn').onclick = () => applyQuality(quality === 'alta' ? 'baja' : 'alta');
applyQuality(quality);

refreshHUD();

// ───────────────────────── Bucle principal ─────────────────────────
const clock = new THREE.Clock();
let saveT = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  let mx = 0;
  let mz = 0;
  if (playing) {
    let f = 0;
    let s = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1;
    if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyD || keys.ArrowRight) s += 1;
    if (keys.KeyA || keys.ArrowLeft) s -= 1;
    if (joy.id !== null) { f -= joy.y; s += joy.x; }
    const len = Math.hypot(f, s);
    if (len > 0.05) {
      if (len > 1) { f /= len; s /= len; }
      const speed = (keys.ShiftLeft || keys.ShiftRight ? 11 : 6.5) * dt;
      if (camMode === 2) {
        // en vista aérea las direcciones son las de la pantalla
        mx = s * speed;
        mz = -f * speed;
      } else {
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        mx = (-sin * f + cos * s) * speed;
        mz = (-cos * f - sin * s) * speed;
      }
      const bx = player.x;
      const bz = player.z;
      move(mx, mz);
      // desplazamiento real (si choca contra algo, no camina en el lugar)
      mx = player.x - bx;
      mz = player.z - bz;
      if (Math.hypot(mx, mz) < 1e-4) { mx = 0; mz = 0; }
    }
    nearest = findNearest();
    const pr = $('prompt');
    if (nearest) {
      const locked = !nearest.first && !bpmDone();
      const done = isDone(nearest.id);
      pr.innerHTML = locked
        ? `🔒 <b>${nearest.name}</b><br>Primero cumplí las BPM en el vestuario`
        : `${isTouch ? 'Tocá <b>Usar</b>' : 'Apretá <b>E</b>'} · ${done ? 'Repetir para mejorar' : 'Comenzar'}: <b>${nearest.name}</b>`;
      show('prompt');
    } else hide('prompt');
    saveT += dt;
    if (saveT > 3) { saveT = 0; state.pos = { x: player.x, z: player.z, yaw: player.yaw }; save(); }
  }
  // avatar
  const moving = Math.hypot(mx, mz) > 0.0001;
  player.walk = moving ? player.walk + dt * 13 : player.walk * 0.85;
  avatar.position.set(player.x, 0, player.z);
  // el cuerpo gira suave hacia donde camina (en primera persona sigue a la mirada)
  if (camMode === 0) player.bodyYaw = player.yaw;
  else if (moving) {
    const target = Math.atan2(-mx, -mz);
    let diff = target - player.bodyYaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    player.bodyYaw += diff * (1 - Math.exp(-dt * 14));
  }
  avatar.rotation.y = player.bodyYaw;
  const sw = moving ? Math.sin(player.walk) * 0.6 : 0;
  avatar.userData.legL.rotation.x = sw;
  avatar.userData.legR.rotation.x = -sw;
  avatar.userData.armL.rotation.x = -sw * 0.8;
  avatar.userData.armR.rotation.x = sw * 0.8;
  // estaciones animadas
  for (const id in stationViz) {
    const v = stationViz[id];
    v.gem.rotation.y = t * 1.6;
    v.gem.position.y = 2.25 + Math.sin(t * 2 + v.g.position.x) * 0.08;
    const s = 1 + Math.sin(t * 3) * 0.04;
    v.ring.scale.set(s, s, s);
  }
  updateCamera(dt);
  renderer.render(scene, camera);
  drawMinimap();
  requestAnimationFrame(frame);
}
frame();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// Para pruebas automáticas
window.__ppas = { resume: () => resume(), player, STATIONS, openTask, setCam, state: () => state, task: () => T, MAX_TOTAL };
