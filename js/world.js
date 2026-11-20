// Construcción procedural de la Planta Piloto (todo con geometrías simples).
import * as THREE from 'three';

// Dimensiones del edificio (metros). Origen en el centro de la nave.
export const HALL = { minX: -20, maxX: 20, minZ: -15, maxZ: 15, h: 5.2 };

const M = {};
function mats() {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
  M.wall = std(0xeef0ec, { roughness: 0.9 });
  M.wallBase = std(0x2f6e5b, { roughness: 0.8 });
  M.ceiling = std(0xdfe3e2, { roughness: 1 });
  M.steel = std(0xcfd5da, { metalness: 0.85, roughness: 0.28 });
  M.steelDark = std(0x8d969e, { metalness: 0.8, roughness: 0.35 });
  M.paintBlue = std(0x2f5f9e, { roughness: 0.5 });
  M.paintGreen = std(0x3c8d5a, { roughness: 0.5 });
  M.paintYellow = std(0xe6b422, { roughness: 0.5 });
  M.paintRed = std(0xb33a2e, { roughness: 0.5 });
  M.white = std(0xf7f7f5, { roughness: 0.5 });
  M.black = std(0x24282b, { roughness: 0.6 });
  M.wood = std(0xa77a4a, { roughness: 0.85 });
  M.bench = std(0x30363a, { roughness: 0.4 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe8f0, roughness: 0.05, metalness: 0, transmission: 0.0, transparent: true, opacity: 0.25 });
  M.screen = new THREE.MeshStandardMaterial({ color: 0x1a3d2b, emissive: 0x22aa66, emissiveIntensity: 0.6 });
  M.light = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2 });
  M.apple = std(0xc0392b, { roughness: 0.45 });
  M.appleG = std(0x8bc34a, { roughness: 0.45 });
  M.sack = std(0xd9c49a, { roughness: 1 });
  M.lentil = std(0x8a6a3a, { roughness: 1 });
  M.orujo = std(0x7a4b22, { roughness: 1 });
  M.cider = new THREE.MeshStandardMaterial({ color: 0xf0b33c, transparent: true, opacity: 0.85, roughness: 0.1 });
  M.liquid = new THREE.MeshStandardMaterial({ color: 0xd6a85a, transparent: true, opacity: 0.8, roughness: 0.1 });
  M.agar = std(0xf3dca0, { roughness: 0.3 });
  M.rubber = std(0x1b1b1b, { roughness: 0.9 });
  M.package = std(0x2e7d32, { roughness: 0.5 });
  M.grass = std(0x8c9a5b, { roughness: 1 });
  M.poplar = std(0x4f7a32, { roughness: 1 });
  M.trunk = std(0x6b5236, { roughness: 1 });
  M.stripe = std(0xf2c230, { roughness: 0.7 });
  M.coat = std(0xffffff, { roughness: 0.9 });
  M.slice = std(0xf2d48a, { roughness: 0.8 });
}

function floorTexture() {
  const c = document.createElement('canvas');
  const N = 1024;
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = '#a3b4aa';
  g.fillRect(0, 0, N, N);
  // manchas suaves del piso epoxi
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * N;
    const y = Math.random() * N;
    const r = 40 + Math.random() * 140;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${Math.random() < 0.5 ? '255,255,255' : '60,80,70'},0.035)`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.06})`;
    g.fillRect(Math.random() * N, Math.random() * N, 1.5, 1.5);
  }
  // juntas cada 1 m (la textura cubre 2 m x 2 m)
  g.strokeStyle = 'rgba(40,60,50,0.28)';
  g.lineWidth = 3;
  g.strokeRect(0, 0, N, N);
  g.beginPath();
  g.moveTo(N / 2, 0); g.lineTo(N / 2, N);
  g.moveTo(0, N / 2); g.lineTo(N, N / 2);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(20, 15);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

export function makeLabel(lines, opts = {}) {
  const { bg = 'rgba(20,45,35,0.88)', fg = '#ffffff', w = 640, h = 160, scale = 3.2, accent = '#f2c230' } = opts;
  const c = document.createElement('canvas');
  const SS = 2; // supermuestreo para texto nítido
  c.width = w * SS;
  c.height = h * SS;
  const g = c.getContext('2d');
  g.scale(SS, SS);
  const draw = (lns, bgc, acc) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = bgc;
    roundRect(g, 4, 4, w - 8, h - 8, 26);
    g.fill();
    g.fillStyle = acc;
    roundRect(g, 4, 4, 18, h - 8, 9);
    g.fill();
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (lns.length === 1) {
      g.font = `bold ${Math.round(h * 0.36)}px system-ui, sans-serif`;
      fitText(g, lns[0], w - 70, h * 0.36);
      g.fillText(lns[0], w / 2 + 6, h / 2 + 2);
    } else {
      g.font = `bold ${Math.round(h * 0.3)}px system-ui, sans-serif`;
      fitText(g, lns[0], w - 70, h * 0.3);
      g.fillText(lns[0], w / 2 + 6, h * 0.36);
      g.font = `${Math.round(h * 0.2)}px system-ui, sans-serif`;
      g.fillStyle = 'rgba(255,255,255,0.85)';
      fitText(g, lns[1], w - 70, h * 0.2);
      g.fillText(lns[1], w / 2 + 6, h * 0.72);
    }
  };
  draw(lines, bg, accent);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(scale, (scale * h) / w, 1);
  s.userData.redraw = (lns, bgc, acc) => {
    draw(lns, bgc, acc);
    tex.needsUpdate = true;
  };
  return s;
}
function fitText(g, text, maxW, size) {
  let s = size;
  while (g.measureText(text).width > maxW && s > 10) {
    s -= 2;
    g.font = g.font.replace(/\d+px/, `${Math.round(s)}px`);
  }
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function buildWorld(scene) {
  mats();
  const colliders = [];
  const walls2d = []; // para el minimapa
  const wallMeshes = []; // para que la cámara en tercera persona no atraviese paredes
  const root = new THREE.Group();
  scene.add(root);

  const box = (w, h, d, x, y, z, mat, parent = root) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const cyl = (rt, rb, h, x, y, z, mat, seg = 40, parent = root) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const collide = (minX, maxX, minZ, maxZ) => colliders.push({ minX, maxX, minZ, maxZ });
  const collideBox = (x, z, w, d, pad = 0.05) => collide(x - w / 2 - pad, x + w / 2 + pad, z - d / 2 - pad, z + d / 2 + pad);

  // ── Piso, techo y exterior ──
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(HALL.maxX - HALL.minX, HALL.maxZ - HALL.minZ),
    new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.35, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), M.ceiling);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = HALL.h;
  root.add(ceil);
  const ceilingGroup = new THREE.Group();
  root.add(ceilingGroup);
  ceilingGroup.add(ceil);
  for (let x = -16; x <= 16; x += 8) for (let z = -11; z <= 11; z += 7.3) box(2.4, 0.06, 0.6, x, HALL.h - 0.04, z, M.light, ceilingGroup);
  // vigas
  for (let x = -15; x <= 15; x += 10) box(0.3, 0.4, 30, x, HALL.h - 0.2, 0, M.steelDark, ceilingGroup);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  root.add(ground);
  // Álamos del Alto Valle (cortina rompevientos)
  for (let i = 0; i < 26; i++) {
    const x = -60 + i * 4.8;
    const z = 40 + (i % 2) * 1.5;
    cyl(0.18, 0.25, 3, x, 1.5, z, M.trunk, 6);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 14, 8), M.poplar);
    cone.position.set(x, 9, z);
    root.add(cone);
  }
  // vereda de acceso
  box(4, 0.04, 20, 0, 0.01, 25, M.wallBase.clone());

  // ── Paredes ──
  const wall = (x1, z1, x2, z2, opts = {}) => {
    const { h = HALL.h, t = 0.3, mat = M.wall, glass = false } = opts;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const horiz = z1 === z2;
    const w = horiz ? len : t;
    const d = horiz ? t : len;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    if (glass) {
      wallMeshes.push(box(w, 1.0, d, cx, 0.5, cz, M.wall));
      wallMeshes.push(box(w, h - 1.0, d, cx, 1.0 + (h - 1.0) / 2, cz, M.glass));
      // montantes
      const n = Math.max(1, Math.round(len / 2));
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        box(horiz ? 0.08 : t + 0.02, h - 1, horiz ? t + 0.02 : 0.08, x1 + (x2 - x1) * f, 1 + (h - 1) / 2, z1 + (z2 - z1) * f, M.steelDark);
      }
    } else {
      wallMeshes.push(box(w, h, d, cx, h / 2, cz, mat));
      box(horiz ? w : t + 0.04, 0.9, horiz ? t + 0.04 : d, cx, 0.45, cz, M.wallBase);
    }
    collide(Math.min(x1, x2) - t / 2, Math.max(x1, x2) + t / 2, Math.min(z1, z2) - t / 2, Math.max(z1, z2) + t / 2);
    walls2d.push([x1, z1, x2, z2]);
  };
  // exteriores
  wall(-20, -15, 20, -15);
  wall(-20, 15, -2, 15);
  wall(2, 15, 20, 15);
  wall(-20, -15, -20, 15);
  wall(20, -15, 20, 15);
  // dintel de la puerta de acceso
  box(4, HALL.h - 3, 0.3, 0, 3 + (HALL.h - 3) / 2, 15, M.wall);
  box(4.4, 0.25, 0.4, 0, 3, 15, M.paintGreen);
  // portón de carga en recepción (dibujado)
  box(0.1, 3.6, 4.2, 19.8, 1.8, 4, M.steelDark);
  for (let y = 0.3; y < 3.6; y += 0.3) box(0.12, 0.04, 4.2, 19.78, y, 4, M.steel);
  // vestuario
  wall(-12, 7, -12, 11);
  wall(-12, 13, -12, 15);
  wall(-20, 7, -12, 7);
  // laboratorio
  wall(-10, -15, -10, -8);
  wall(-10, -6, -10, -4);
  wall(-20, -4, -10, -4, { glass: true });
  // panel sensorial
  wall(12, 9, 12, 11);
  wall(12, 13, 12, 15);
  wall(12, 9, 20, 9);

  // Líneas de seguridad amarillas (pasillo central)
  box(0.12, 0.012, 22, -1.6, 0.006, 3, M.stripe);
  box(0.12, 0.012, 22, 1.6, 0.006, 3, M.stripe);

  // ── Carteles de zona colgantes ──
  const zoneSign = (text, x, z, y = 4.2) => {
    const s = makeLabel([text], { bg: 'rgba(47,110,91,0.95)', accent: '#ffffff', scale: 3.6 });
    s.position.set(x, y, z);
    root.add(s);
  };
  zoneSign('VESTUARIO · BPM', -16, 9.5);
  zoneSign('LABORATORIO', -15, -6);
  zoneSign('PLANTA DE SIDRA', -1.5, -7.5);
  zoneSign('LÍNEA DE SECOS', 13, -7.6);
  zoneSign('DESHIDRATADO', -5, 4.4);
  zoneSign('BIOTECNOLOGÍA · ORUJO', 3, 4.4);
  zoneSign('RECEPCIÓN', 15, 7.4);
  zoneSign('PANEL SENSORIAL', 16, 13.6, 4.0);
  // cartel exterior
  const ext = makeLabel(['Planta Piloto de Alimentos Sociales', 'UNRN · Villa Regina'], { scale: 7, bg: 'rgba(20,45,35,0.95)' });
  ext.position.set(0, 4.3, 15.4);
  root.add(ext);

  // ── Equipos ──
  const legs = (x, z, r, h, parent = root) => {
    for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cyl(0.05, 0.05, h, x + dx * r, h / 2, z + dz * r, M.steel, 8, parent);
  };
  const tank = (x, z, r, h, legH, mat = M.steel) => {
    legs(x, z, r * 0.75, legH + 0.2);
    cyl(r, r, h, x, legH + 0.5 + h / 2, z, mat, 64);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 0.5, 64), mat);
    cone.rotation.x = Math.PI;
    cone.position.set(x, legH + 0.25, z);
    root.add(cone);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    dome.scale.y = 0.35;
    dome.position.set(x, legH + 0.5 + h, z);
    root.add(dome);
    cyl(0.18, 0.18, 0.1, x, legH + 0.5 + h + r * 0.35, z, M.steelDark);
    collideBox(x, z, r * 2, r * 2);
  };
  const tube = (a, b, r, mat) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 32), mat);
    m.position.copy(va).lerp(vb, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    root.add(m);
    return m;
  };

  // VESTUARIO: lockers, lavamanos, perchero con guardapolvos
  for (let i = 0; i < 6; i++) {
    box(0.55, 1.9, 0.5, -19.4, 0.95, 8 + i * 0.6, M.paintBlue);
    box(0.02, 0.3, 0.06, -19.12, 1.2, 8 + i * 0.6, M.steel);
  }
  collide(-19.8, -19.0, 7.6, 11.4);
  box(1.6, 0.85, 0.55, -16, 0.42, 14.5, M.steel);
  cyl(0.25, 0.2, 0.15, -16.4, 0.9, 14.5, M.white);
  cyl(0.25, 0.2, 0.15, -15.6, 0.9, 14.5, M.white);
  box(1.6, 0.8, 0.02, -16, 1.7, 14.83, new THREE.MeshStandardMaterial({ color: 0xbfd6e0, metalness: 0.9, roughness: 0.05 }));
  collide(-16.9, -15.1, 14.1, 15);
  box(2, 0.45, 0.4, -16, 0.23, 10.8, M.wood);
  collideBox(-16, 10.8, 2, 0.4);
  box(2.2, 0.05, 0.05, -13.2, 1.9, 8.2, M.steel);
  for (let i = 0; i < 4; i++) box(0.45, 1.0, 0.12, -14 + i * 0.55, 1.35, 8.2, M.coat);
  collide(-14.4, -12.1, 7.9, 8.5);
  // dispenser de alcohol en gel
  box(0.15, 0.25, 0.1, -12.25, 1.3, 12.6, M.white);

  // LABORATORIO
  // mesada fisicoquímica
  box(4, 0.9, 0.8, -17, 0.45, -13.9, M.white);
  box(4.1, 0.05, 0.85, -17, 0.92, -13.9, M.bench);
  collideBox(-17, -13.9, 4.1, 0.85);
  box(0.25, 0.08, 0.2, -18.2, 1.0, -13.8, M.black); // pHmetro
  box(0.18, 0.12, 0.02, -18.2, 1.06, -13.7, M.screen);
  cyl(0.012, 0.012, 0.3, -18.0, 1.12, -13.8, M.glass.clone());
  cyl(0.02, 0.02, 0.9, -16.5, 1.4, -14.1, M.steelDark, 8); // soporte bureta
  box(0.25, 0.02, 0.18, -16.5, 0.96, -14.1, M.steelDark);
  cyl(0.008, 0.008, 0.6, -16.4, 1.5, -14.0, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }), 8);
  cyl(0.05, 0.07, 0.12, -16.4, 1.0, -14.0, M.cider);
  for (let i = 0; i < 4; i++) cyl(0.04, 0.04, 0.1, -15.6 + i * 0.14, 0.99, -13.7, M.cider);
  // refractómetro y balanza analítica
  box(0.35, 0.3, 0.35, -15.2, 1.1, -14.0, M.white);
  box(0.25, 0.02, 0.2, -15.2, 1.26, -13.95, new THREE.MeshStandardMaterial({ color: 0x88aacc, transparent: true, opacity: 0.4 }));
  // estufa de secado
  box(0.8, 0.9, 0.6, -19.4, 1.4, -11.5, M.white);
  box(0.6, 0.6, 0.02, -19.08, 1.4, -11.5, M.steelDark).rotation.y = Math.PI / 2;
  box(0.8, 0.9, 0.6, -19.4, 0.45, -11.5, M.white);
  collideBox(-19.4, -11.5, 0.8, 0.7);
  // microbiología: cabina de flujo laminar
  box(1.6, 0.9, 0.75, -12.6, 0.45, -14.1, M.white);
  box(1.6, 1.0, 0.75, -12.6, 1.6, -14.2, new THREE.MeshStandardMaterial({ color: 0xe8eef0 }));
  box(1.5, 0.7, 0.02, -12.6, 1.55, -13.8, M.glass);
  box(1.6, 0.4, 0.75, -12.6, 2.3, -14.2, M.white);
  box(1.3, 0.05, 0.4, -12.6, 2.08, -14.1, M.light);
  for (let i = 0; i < 5; i++) cyl(0.045, 0.045, 0.015, -13.1 + i * 0.2, 0.93, -13.9, M.agar, 16);
  collideBox(-12.6, -14.1, 1.7, 0.85);
  // incubadora y microscopio
  box(0.7, 0.8, 0.6, -10.8, 1.3, -14.4, M.white);
  box(0.7, 0.9, 0.6, -10.8, 0.45, -14.4, M.white);
  box(0.4, 0.4, 0.02, -10.8, 1.3, -14.08, M.glass);
  collideBox(-10.8, -14.4, 0.8, 0.7);
  // mesada central
  box(3, 0.9, 1.2, -15, 0.45, -8.5, M.white);
  box(3.1, 0.05, 1.3, -15, 0.92, -8.5, M.bench);
  collideBox(-15, -8.5, 3.1, 1.3);
  const mic = new THREE.Group();
  mic.position.set(-14.5, 0.95, -8.4);
  root.add(mic);
  box(0.25, 0.04, 0.18, 0, 0.02, 0, M.black, mic);
  box(0.06, 0.3, 0.06, 0, 0.17, -0.05, M.black, mic);
  cyl(0.025, 0.025, 0.18, 0, 0.32, 0.02, M.black, 12, mic).rotation.x = 0.5;
  for (let i = 0; i < 3; i++) cyl(0.06, 0.05, 0.16, -15.8 + i * 0.22, 1.03, -8.6, M.glass.clone());

  // PLANTA DE SIDRA: 4 fermentadores + prensa
  for (let i = 0; i < 4; i++) {
    const x = -6.5 + i * 2.7;
    tank(x, -12.8, 0.95, 2.6, 0.6);
    // válvula y visor
    cyl(0.05, 0.05, 0.3, x, 1.0, -11.85, M.steelDark, 8).rotation.x = Math.PI / 2;
    box(0.08, 0.6, 0.04, x + 0.5, 2.3, -11.95, M.cider);
    const tag = makeLabel([`F${i + 1}`, ['Fermentando', 'Fermentando', 'Clarificando', 'Vacío'][i]], { scale: 1.0, w: 320, h: 140, bg: 'rgba(30,30,30,0.85)' });
    tag.position.set(x, 2.0, -11.7);
    root.add(tag);
  }
  // cañería superior
  tube([-6.5, 4.2, -12.8], [2.6, 4.2, -12.8], 0.05, M.steel);
  // prensa hidráulica
  box(1.4, 0.15, 1.4, -6.5, 0.5, -8.6, M.steelDark);
  for (const dx of [-0.6, 0.6]) box(0.12, 2.4, 0.12, -6.5 + dx, 1.2, -8.6, M.paintBlue);
  box(1.4, 0.2, 0.3, -6.5, 2.4, -8.6, M.paintBlue);
  cyl(0.5, 0.5, 0.8, -6.5, 1.0, -8.6, M.wood, 16);
  cyl(0.15, 0.15, 0.6, -6.5, 2.0, -8.6, M.steel, 12);
  collideBox(-6.5, -8.6, 1.5, 1.5);
  // carro CIP
  box(1.2, 0.08, 0.8, 4.0, 0.3, -9.6, M.steelDark);
  for (const [dx, dz] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) {
    const w = cyl(0.1, 0.1, 0.06, 4 + dx, 0.12, -9.6 + dz, M.rubber, 12);
    w.rotation.x = Math.PI / 2;
  }
  cyl(0.35, 0.35, 0.9, 3.75, 0.8, -9.6, M.steel);
  box(0.35, 0.3, 0.3, 4.35, 0.5, -9.6, M.paintBlue); // bomba
  tube([4.35, 0.6, -9.6], [3.6, 0.9, -11.6], 0.035, M.rubber);
  tube([3.6, 0.9, -11.6], [2.6, 1.2, -12.0], 0.035, M.rubber);
  collideBox(4.0, -9.6, 1.3, 0.9);

  // LÍNEA DE SECOS: 6 mezcladoras
  const mixer = (x, z) => {
    legs(x, z, 0.5, 0.8);
    const trough = cyl(0.55, 0.55, 1.8, x, 1.25, z, M.steel, 24);
    trough.rotation.z = Math.PI / 2;
    box(1.8, 0.1, 1.1, x, 1.82, z, M.steel);
    box(1.8, 0.35, 1.1, x, 1.55, z, M.steel);
    box(0.45, 0.45, 0.45, x - 1.15, 1.25, z, M.paintBlue);
    cyl(0.18, 0.18, 0.5, x - 1.6, 1.25, z, M.paintBlue, 16).rotation.z = Math.PI / 2;
    box(0.2, 0.15, 0.2, x, 0.55, z, M.steelDark);
    collideBox(x - 0.25, z, 2.6, 1.2);
  };
  for (let i = 0; i < 3; i++) {
    mixer(8 + i * 2.9, -13.6);
    mixer(8 + i * 2.9, -11.0);
  }
  const mixTag = makeLabel(['6 mezcladoras', 'Batch de producto seco'], { scale: 1.6, w: 420, h: 140 });
  mixTag.position.set(10.9, 3.1, -14.4);
  root.add(mixTag);
  // tornillo elevador hacia el pulmón
  tube([14.6, 0.6, -10.6], [16.6, 4.3, -12.2], 0.16, M.steel);
  box(0.6, 0.5, 0.6, 14.6, 0.5, -10.6, M.steel);
  cyl(0.2, 0.2, 0.3, 16.7, 4.45, -12.25, M.paintBlue);
  collideBox(14.6, -10.6, 0.7, 0.7);
  // pulmón
  legs(17.6, -12.4, 0.75, 2.0);
  cyl(1.0, 1.0, 1.8, 17.6, 3.2, -12.4, M.steel, 32);
  const hop = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.0, 32), M.steel);
  hop.rotation.x = Math.PI;
  hop.position.set(17.6, 1.8, -12.4);
  root.add(hop);
  cyl(0.15, 0.15, 3.0, 17.6, 0.9 - 0.2, -12.4, M.steel, 12).scale.y = 0.4;
  collideBox(17.6, -12.4, 2, 2);
  // tanques dosificadores de aceite presurizados
  for (let i = 0; i < 3; i++) {
    const z = -14.3 + i * 1.0;
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 16), M.paintYellow);
    cap.position.set(19.4, 1.15, z);
    root.add(cap);
    cyl(0.05, 0.05, 0.4, 19.4, 0.2, z, M.steelDark, 8);
    cyl(0.06, 0.06, 0.1, 19.4, 1.9, z, M.black, 10);
  }
  tube([19.1, 1.4, -13.3], [18.5, 2.6, -12.6], 0.03, M.steelDark);
  collide(19.0, 19.85, -14.7, -11.6);
  // envasadora vertical + cinta
  const vx = 17.8;
  const vz = -6.4;
  box(1.4, 1.2, 1.3, vx, 0.6, vz, M.steel);
  box(1.0, 1.6, 0.9, vx, 2.0, vz, M.steel);
  const fun = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.6, 24), M.steel);
  fun.rotation.x = Math.PI;
  fun.position.set(vx, 3.2, vz);
  root.add(fun);
  tube([17.6, 3.6, -11.4], [vx, 3.35, vz - 0.1], 0.1, M.steel);
  box(0.35, 0.3, 0.05, vx - 0.45, 1.9, vz + 0.47, M.screen);
  cyl(0.35, 0.35, 0.2, vx, 2.95, vz + 0.6, M.steelDark, 20).rotation.x = Math.PI / 2; // bobina de film
  box(3.6, 0.08, 0.6, 15.4, 0.85, vz, M.rubber);
  box(3.6, 0.75, 0.05, 15.4, 0.42, vz - 0.3, M.steelDark);
  box(3.6, 0.75, 0.05, 15.4, 0.42, vz + 0.3, M.steelDark);
  for (let i = 0; i < 6; i++) box(0.28, 0.4, 0.12, 13.9 + i * 0.55, 1.09, vz, M.package);
  collide(13.5, 18.6, vz - 0.75, vz + 0.7);
  // cajas de producto terminado
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(0.6, 0.4, 0.4, 12.2 + i * 0.65, 0.2 + j * 0.42, -6.4, M.wood);
  box(2.0, 0.15, 1.2, 12.85, 0.075, -6.4, M.wood);
  collideBox(12.85, -6.4, 2.1, 1.2);

  // DESHIDRATADO: secadero de bandejas + carro
  box(2.2, 2.3, 1.4, -5, 1.15, -0.6, M.steel);
  box(1.8, 1.9, 0.03, -5, 1.15, 0.12, M.glass);
  for (let i = 0; i < 7; i++) {
    box(1.7, 0.03, 1.1, -5, 0.35 + i * 0.27, -0.6, M.steelDark);
    for (let k = 0; k < 6; k++) cyl(0.08, 0.08, 0.02, -5.6 + k * 0.24, 0.37 + i * 0.27, -0.25, M.slice, 10);
  }
  box(0.6, 0.9, 1.0, -6.5, 1.8, -0.6, M.paintBlue); // ventilador/calefactor
  cyl(0.3, 0.3, 0.05, -6.81, 1.8, -0.6, M.black).rotation.z = Math.PI / 2;
  box(0.4, 0.3, 0.05, -3.7, 1.7, 0.12, M.screen);
  collide(-6.85, -3.85, -1.35, 0.2);
  // carro de bandejas
  box(0.9, 1.6, 0.7, -2.6, 0.9, -0.8, M.steelDark).material = M.steel;
  for (let i = 0; i < 5; i++) box(0.85, 0.03, 0.65, -2.6, 0.4 + i * 0.28, -0.8, M.slice);
  collideBox(-2.6, -0.8, 1.0, 0.8);
  // cajones de manzana para cortar
  box(1.6, 0.9, 0.7, -7.2, 0.45, 2.2, M.white);
  box(1.7, 0.05, 0.75, -7.2, 0.92, 2.2, M.bench);
  collideBox(-7.2, 2.2, 1.7, 0.75);

  // BIOTECNOLOGÍA / ORUJO: biorreactor de mesa
  box(3.2, 0.9, 1.0, 3, 0.45, -0.5, M.white);
  box(3.3, 0.05, 1.05, 3, 0.92, -0.5, M.bench);
  collideBox(3, -0.5, 3.3, 1.05);
  cyl(0.28, 0.28, 0.75, 2.6, 1.33, -0.55, M.glass.clone());
  cyl(0.26, 0.26, 0.55, 2.6, 1.24, -0.55, M.liquid);
  cyl(0.3, 0.3, 0.06, 2.6, 1.72, -0.55, M.steel);
  cyl(0.02, 0.02, 0.6, 2.6, 1.6, -0.55, M.steel, 8);
  box(0.6, 0.5, 0.4, 3.6, 1.2, -0.6, M.white);
  box(0.45, 0.25, 0.02, 3.6, 1.28, -0.39, M.screen);
  tube([2.75, 1.75, -0.55], [3.4, 1.6, -0.6], 0.012, M.rubber);
  tube([2.45, 1.75, -0.55], [1.6, 1.4, -0.7], 0.012, M.rubber);
  box(0.2, 0.35, 0.2, 1.6, 1.12, -0.7, M.paintBlue); // bomba peristáltica
  // contenedores de orujo
  for (let i = 0; i < 2; i++) {
    box(1.0, 0.7, 0.8, 0.4 + i * 1.2, 0.35, 2.2, M.paintGreen);
    box(0.9, 0.05, 0.7, 0.4 + i * 1.2, 0.71, 2.2, M.orujo);
  }
  collide(-0.15, 1.65, 1.75, 2.65);
  // barritas
  box(0.8, 0.9, 0.6, 5.5, 0.45, 2.2, M.white);
  for (let i = 0; i < 5; i++) box(0.12, 0.03, 0.04, 5.3 + i * 0.1, 0.92, 2.2, M.orujo);
  collideBox(5.5, 2.2, 0.85, 0.65);

  // RECEPCIÓN: bins de manzanas, bolsas de lentejas, balanza de plataforma
  const apples = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 14, 10), M.apple, 700);
  const applesG = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 14, 10), M.appleG, 350);
  let ai = 0;
  let gi = 0;
  const dm = new THREE.Object3D();
  const bin = (x, z, green) => {
    box(1.1, 0.7, 1.1, x, 0.42, z, M.wood);
    box(1.15, 0.08, 1.15, x, 0.04, z, M.wood);
    for (let k = 0; k < 120; k++) {
      dm.position.set(x - 0.45 + Math.random() * 0.9, 0.78 + Math.random() * 0.08, z - 0.45 + Math.random() * 0.9);
      dm.updateMatrix();
      if (green) {
        if (gi < 350) applesG.setMatrixAt(gi++, dm.matrix);
      } else if (ai < 700) apples.setMatrixAt(ai++, dm.matrix);
    }
    collideBox(x, z, 1.15, 1.15);
  };
  bin(17.6, 1.6, false);
  bin(18.9, 1.6, false);
  bin(17.6, 2.9, true);
  bin(18.9, 2.9, false);
  bin(17.6, 6.4, false);
  bin(18.9, 6.4, true);
  apples.count = ai;
  applesG.count = gi;
  root.add(apples, applesG);
  // pallet de lentejas
  box(1.2, 0.14, 1.0, 11.4, 0.07, 1.3, M.wood);
  for (let l = 0; l < 3; l++)
    for (let k = 0; k < 2; k++) {
      const s = box(0.55, 0.22, 0.9, 11.1 + k * 0.6, 0.26 + l * 0.23, 1.3, M.sack);
      s.scale.set(1, 1, 1);
    }
  collideBox(11.4, 1.3, 1.25, 1.05);
  box(1.2, 0.14, 1.0, 11.4, 0.07, 6.6, M.wood);
  for (let l = 0; l < 2; l++) for (let k = 0; k < 2; k++) box(0.55, 0.22, 0.9, 11.1 + k * 0.6, 0.26 + l * 0.23, 6.6, M.sack);
  collideBox(11.4, 6.6, 1.25, 1.05);
  // balanza de plataforma
  box(1.2, 0.08, 1.2, 14.2, 0.04, 2.6, M.steelDark);
  box(0.08, 1.1, 0.08, 14.2, 0.55, 2.0, M.steelDark);
  box(0.4, 0.3, 0.15, 14.2, 1.2, 2.0, M.white);
  box(0.3, 0.12, 0.02, 14.2, 1.22, 2.08, M.screen);
  // bin sobre balanza
  bin(14.2, 2.6, true);
  // mesa de control con refractómetro
  box(1.2, 0.9, 0.6, 15.8, 0.45, 5.2, M.white);
  box(0.2, 0.06, 0.08, 15.6, 0.93, 5.2, M.black);
  collideBox(15.8, 5.2, 1.25, 0.65);

  // PANEL SENSORIAL: 3 cabinas
  box(0.6, 0.9, 5.4, 19.4, 0.45, 12, M.white);
  box(0.7, 0.05, 5.5, 19.4, 0.92, 12, M.wood);
  for (let i = 0; i < 4; i++) box(0.9, 1.4, 0.05, 19.25, 1.6, 9.6 + i * 1.6, M.white);
  for (let i = 0; i < 3; i++) {
    const zc = 10.4 + i * 1.6;
    box(0.04, 0.3, 0.3, 19.69, 1.4, zc, M.paintRed); // luz roja de cabina
    for (let k = 0; k < 3; k++) cyl(0.03, 0.025, 0.06, 19.3, 0.97, zc - 0.2 + k * 0.2, M.cider, 10);
    box(0.4, 0.45, 0.4, 18.6, 0.23, zc, M.black); // banqueta
  }
  collide(19.0, 19.85, 9.3, 14.7);
  for (let i = 0; i < 3; i++) collideBox(18.6, 10.4 + i * 1.6, 0.4, 0.4);

  // Botiquín / matafuegos (decoración)
  for (const [x, z] of [[-11.8, 2], [11.8, -2], [-19.75, -2], [19.75, -3]]) {
    cyl(0.12, 0.12, 0.55, x, 0.6, z, M.paintRed, 12);
    box(0.25, 0.25, 0.02, x, 1.35, z, M.paintRed);
  }

  // Sombras: todo proyecta y recibe, salvo techo, vidrios, piso exterior y objetos que brillan
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const transparent = m && m.transparent;
    const emissive = m === M.light || m === M.screen;
    o.receiveShadow = !emissive;
    o.castShadow = !transparent && !emissive;
  });
  ceilingGroup.traverse((o) => { o.castShadow = false; });
  ceil.castShadow = false;
  ground.receiveShadow = true;
  floor.castShadow = false;

  return { colliders, walls2d, wallMeshes, ceilingGroup, root };
}
