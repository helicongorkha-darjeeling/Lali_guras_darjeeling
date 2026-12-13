// The "new look" room: a cut-away café diorama with every idea in place.
// Tap an idea and the camera walks over to it; drag to look around.
import * as THREE from './three.js';
import { rng, canvas2d, srgb, makeGlow, textTexture, makeLantern, smoothstep } from './lib/kit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Camera spots for each idea id: where to stand, where to look, what to light up.
const SPOTS = {
  overview: { p: V(10.5, 8.6, 12.5), t: V(-0.6, 1.7, -1.2) },
  lanterns: { p: V(6.2, 3.0, 6.8), t: V(-0.6, 3.9, -0.8), glow: V(-0.6, 3.95, -0.6), size: 7 },
  mural: { p: V(-0.8, 2.9, 1.9), t: V(-0.8, 2.95, -5), glow: V(-0.8, 3.0, -4.6), size: 9 },
  counter: { p: V(-1.2, 3.0, 3.4), t: V(-6.4, 2.0, -0.6), glow: V(-6.2, 2.0, -0.6), size: 6 },
  cozy: { p: V(1.2, 2.6, 1.4), t: V(4.7, 1.2, -4.0), glow: V(4.7, 1.3, -4.0), size: 6 },
  board: { p: V(3.8, 3.0, 0.4), t: V(4.8, 3.1, -5), glow: V(4.8, 3.1, -4.7), size: 4.5 },
  sign: { p: V(-2.2, 3.8, 3.0), t: V(-6.8, 4.4, -0.6), glow: V(-6.5, 4.45, -0.6), size: 5 },
};

function planks() {
  const [c, g] = canvas2d(512, 512);
  const r = rng(3);
  for (let y = 0; y < 512; y += 32) {
    for (let x = -(y * 7 % 160); x < 512; x += 160 + Math.floor(r() * 120)) {
      const l = 40 + Math.floor(r() * 14);
      g.fillStyle = `hsl(24, 42%, ${l * 0.62}%)`;
      g.fillRect(x, y, 300, 30);
      g.fillStyle = 'rgba(40,18,10,.9)';
      g.fillRect(x, y, 2, 32);
    }
    g.fillStyle = 'rgba(40,18,10,.9)';
    g.fillRect(0, y + 30, 512, 2);
  }
  const t = srgb(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.2, 1.6);
  return t;
}

function nightView(g, w, h, rand) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0E1440');
  sky.addColorStop(0.7, '#2B3576');
  sky.addColorStop(1, '#3E3D7A');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + rand() * 0.6})`; g.fillRect(rand() * w, rand() * h * 0.45, 1.6, 1.6); }
  const ridge = (y0, amp, fill, seed) => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 - Math.abs(Math.sin(x * 0.011 + seed)) * amp - Math.sin(x * 0.037 + seed) * amp * 0.25);
    g.lineTo(w, h);
    g.fill();
  };
  const snow = g.createLinearGradient(0, h * 0.25, 0, h * 0.6);
  snow.addColorStop(0, '#E6ECFF');
  snow.addColorStop(1, '#55609E');
  ridge(h * 0.6, h * 0.32, snow, 1.2);
  ridge(h * 0.74, h * 0.12, '#1E2758', 0.3);
  ridge(h * 0.88, h * 0.08, '#121838', 2.2);
  for (let i = 0; i < 80; i++) {
    g.fillStyle = rand() > 0.3 ? '#FFC46B' : '#FFE6B0';
    g.fillRect(rand() * w, h * (0.74 + rand() * 0.24), 2, 2);
  }
}

function muralTexture() {
  const [c, g] = canvas2d(1024, 384);
  const rand = rng(11);
  nightView(g, 1024, 384, rand);
  g.fillStyle = '#F4F1FF';
  g.beginPath(); g.arc(840, 70, 26, 0, 7); g.fill();
  // rhododendron branches across the front
  const bloom = (x, y, s) => {
    g.fillStyle = '#1F4A36';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      g.beginPath(); g.ellipse(x + Math.cos(a) * s * 1.5, y + Math.sin(a) * s * 1.1, s * 1.1, s * 0.42, a, 0, 7); g.fill();
    }
    const reds = ['#E0243F', '#C21733', '#FF4D63', '#D81E3A'];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, d = s * 0.65;
      const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d * 0.8;
      g.fillStyle = reds[i % 4];
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        g.beginPath(); g.ellipse(cx + Math.cos(pa) * s * 0.28, cy + Math.sin(pa) * s * 0.28, s * 0.3, s * 0.2, pa, 0, 7); g.fill();
      }
      g.fillStyle = '#FFD891';
      g.beginPath(); g.arc(cx, cy, s * 0.08, 0, 7); g.fill();
    }
  };
  [[90, 330, 46], [240, 352, 38], [420, 338, 50], [610, 356, 40], [790, 334, 48], [960, 350, 42], [330, 300, 30], [700, 300, 30]].forEach(([x, y, s]) => bloom(x, y, s));
  return srgb(c);
}

function windowTexture() {
  const [c, g] = canvas2d(512, 288);
  nightView(g, 512, 288, rng(5));
  g.fillStyle = '#3B2216';
  g.fillRect(0, 0, 512, 14); g.fillRect(0, 274, 512, 14); g.fillRect(0, 0, 14, 288); g.fillRect(498, 0, 14, 288);
  g.fillRect(249, 0, 14, 288);
  return srgb(c);
}

function boardTexture() {
  return textTexture((g, w, h) => {
    g.fillStyle = '#1E2B29';
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.07;
    for (let i = 0; i < 40; i++) { g.fillStyle = '#FFF'; g.fillRect(Math.random() * w, Math.random() * h, 60, 2); }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(245,240,230,.92)';
    g.font = '64px "Rozha One", Georgia, serif';
    g.fillText('Today', 40, 88);
    g.strokeStyle = 'rgba(245,240,230,.7)';
    g.lineWidth = 5;
    g.lineCap = 'round';
    for (let r = 0; r < 4; r++) {
      const y = 150 + r * 52;
      g.beginPath();
      for (let x = 44; x < 330 - r * 30; x += 6) g.lineTo(x, y + Math.sin(x * 0.21 + r) * 4);
      g.stroke();
      g.beginPath(); g.moveTo(400, y); g.lineTo(450, y); g.stroke();
    }
    // a steaming bowl doodle
    g.beginPath(); g.arc(440, 80, 34, 0, Math.PI); g.stroke();
    for (const x of [425, 440, 455]) { g.beginPath(); g.moveTo(x, 66); g.bezierCurveTo(x - 10, 50, x + 10, 40, x, 26); g.stroke(); }
  }, 512, 384, '64px "Rozha One"');
}

function neonTexture() {
  return textTexture((g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '150px "Rozha One", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.shadowColor = '#FF2D55';
    for (const [blur, width, color] of [[40, 16, 'rgba(255,45,85,.55)'], [18, 9, '#FF3D66'], [6, 4, '#FFC2CF']]) {
      g.shadowBlur = blur;
      g.lineWidth = width;
      g.strokeStyle = color;
      g.strokeText('Lali Guras', w / 2, h / 2 + 10);
    }
  }, 1024, 320, '150px "Rozha One"');
}

function dhakaTexture() {
  const [c, g] = canvas2d(256, 256);
  const cols = ['#B3132B', '#F2A33A', '#1C1A22', '#F4EFE6', '#2E7D5B'];
  g.fillStyle = '#1C1A22';
  g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[(row + i) % cols.length];
      const x = i * 32, y = row * 32;
      g.beginPath(); g.moveTo(x + 16, y + 2); g.lineTo(x + 30, y + 16); g.lineTo(x + 16, y + 30); g.lineTo(x + 2, y + 16); g.fill();
      g.fillStyle = cols[(row + i + 2) % cols.length];
      g.beginPath(); g.moveTo(x + 16, y + 9); g.lineTo(x + 23, y + 16); g.lineTo(x + 16, y + 23); g.lineTo(x + 9, y + 16); g.fill();
    }
  }
  return srgb(c);
}

export function initRoom(canvas, ideas, { reducedMotion = false } = {}) {
  const rand = rng(21);
  const lowEnd = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);

  scene.add(new THREE.HemisphereLight('#FFE3BE', '#2A1A24', 0.75));
  const key = new THREE.DirectionalLight('#FFDDB0', 0.9);
  key.position.set(8, 12, 10);
  scene.add(key);
  const warmA = new THREE.PointLight('#FFB060', 26, 16, 1.6);
  warmA.position.set(-1, 3.4, 0);
  const warmB = new THREE.PointLight('#FF9A55', 18, 14, 1.6);
  warmB.position.set(3.4, 3.2, -2);
  scene.add(warmA, warmB);

  const mat = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
  const add = (geo, material, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
    return m;
  };
  const box = (w, h, d, material, x, y, z, ry) => add(new THREE.BoxGeometry(w, h, d), material, x, y, z, ry);
  const cyl = (rt, rb, h, material, x, y, z, seg = 16) => add(new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z);
  const lit = (tex, opts = {}) => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, ...opts });

  // the block: floor, two walls, wainscot
  box(15, 1.3, 11, mat('#1B1530'), 0, -0.95, 0);
  box(14.6, 0.3, 10.6, mat('#FFFFFF', { map: planks() }), 0, -0.15, 0);
  const plaster = mat('#6A58C4'); // his real walls are purple
  box(14.6, 5.6, 0.3, plaster, 0, 2.8, -5.15);
  box(0.3, 5.6, 10.3, plaster, -7.15, 2.8, 0.15);
  const wood = mat('#6B3A28');
  box(14.6, 1.15, 0.12, wood, 0, 0.58, -4.95);
  box(0.12, 1.15, 10.3, wood, -6.95, 0.58, 0.15);
  box(14.6, 0.1, 0.16, mat('#4A2619'), 0, 1.18, -4.93);

  // the rhododendron wall
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), lit(muralTexture()));
  mural.position.set(-0.8, 3.0, -4.98);
  scene.add(mural);

  // today's board
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.65), new THREE.MeshLambertMaterial({ map: boardTexture() }));
  board.position.set(4.8, 3.1, -4.97);
  scene.add(board);
  const frame = mat('#5A3220');
  box(2.4, 0.1, 0.1, frame, 4.8, 3.97, -4.94); box(2.4, 0.1, 0.1, frame, 4.8, 2.23, -4.94);
  box(0.1, 1.85, 0.1, frame, 3.65, 3.1, -4.94); box(0.1, 1.85, 0.1, frame, 5.95, 3.1, -4.94);

  // window onto the valley, counter and stools
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.3), lit(windowTexture()));
  win.position.set(-6.97, 2.95, -0.6);
  win.rotation.y = Math.PI / 2;
  scene.add(win);
  const curtain = mat('#F2C230');
  for (const z of [-3.05, 1.85]) {
    const c = box(0.08, 2.8, 0.75, curtain, -6.9, 2.95, z);
    c.rotation.x = 0.03;
  }
  box(0.12, 0.35, 5.4, curtain, -6.88, 4.3, -0.6);
  box(0.9, 0.12, 4.8, mat('#7A4A2C'), -6.5, 1.55, -0.6);
  for (const z of [-2.4, 1.2]) box(0.5, 0.08, 0.08, frame, -6.75, 1.4, z);
  const seat = mat('#B3192F');
  const metal = mat('#2B2530');
  for (const z of [-2.1, -0.6, 0.9]) {
    cyl(0.3, 0.3, 0.1, seat, -5.6, 1.2, z);
    cyl(0.05, 0.08, 1.15, metal, -5.6, 0.6, z, 8);
  }

  // glowing sign hanging in the window
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.88), lit(neonTexture(), { transparent: true, depthWrite: false }));
  neon.position.set(-6.75, 4.45, -0.6);
  neon.rotation.y = Math.PI / 2;
  scene.add(neon);
  const neonGlow = makeGlow('#FF3D66', 3.4, 0.5);
  neonGlow.scale.set(4.6, 2, 1);
  neonGlow.position.set(-6.6, 4.45, -0.6);
  scene.add(neonGlow);

  // tables, stools, bowls with steam
  const tableTop = mat('#8A5634');
  const cloth = mat('#2F55B8'); // blue tablecloths, like his
  const bowls = [];
  for (const [x, z] of [[-2.2, 1.0], [1.4, -1.4], [3.4, 2.4]]) {
    cyl(0.8, 0.8, 0.08, tableTop, x, 1.0, z);
    cyl(0.84, 0.92, 0.34, cloth, x, 0.9, z);
    cyl(0.07, 0.09, 1.0, metal, x, 0.5, z, 8);
    cyl(0.35, 0.4, 0.05, metal, x, 0.03, z);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + rand();
      cyl(0.26, 0.26, 0.07, seat, x + Math.cos(a) * 1.15, 0.62, z + Math.sin(a) * 1.15);
      cyl(0.04, 0.05, 0.6, metal, x + Math.cos(a) * 1.15, 0.3, z + Math.sin(a) * 1.15, 6);
    }
    const bowl = add(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#F2E6D4'), x + 0.2, 1.25, z);
    bowl.rotation.x = Math.PI;
    bowls.push(bowl.position.clone().add(V(0, 0.05, 0)));
  }
  const steam = [];
  for (const b of bowls) {
    for (let k = 0; k < 3; k++) {
      const s = makeGlow('#FFF4E6', 0.5, 0);
      s.material.blending = THREE.NormalBlending;
      s.userData = { base: b, k: k / 3 };
      scene.add(s);
      steam.push(s);
    }
  }

  // the cozy corner
  const dhaka = new THREE.MeshLambertMaterial({ map: dhakaTexture() });
  box(3.8, 0.5, 1.1, wood, 4.8, 0.45, -4.25);
  box(3.8, 0.18, 1.05, mat('#3B2A4A'), 4.8, 0.78, -4.25);
  for (const [x, r] of [[3.5, 0.12], [4.8, -0.05], [6.1, 0.1]]) {
    const cu = box(1.0, 0.75, 0.25, dhaka, x, 1.25, -4.6);
    cu.rotation.x = -0.18;
    cu.rotation.z = r;
  }
  const blanket = box(0.9, 0.16, 0.7, mat('#C8463A'), 5.9, 0.95, -3.95);
  blanket.rotation.y = 0.3;
  box(1.2, 0.5, 0.8, tableTop, 4.8, 0.25, -2.9);

  // tea tins on shelves, plants
  for (const y of [2.3, 3.2]) box(2.2, 0.08, 0.45, frame, -5.6, y, -4.75);
  const tinCols = ['#B3192F', '#2E6B4F', '#D9A441', '#1F3D7A'];
  for (let i = 0; i < 8; i++) {
    const y = i < 4 ? 2.3 : 3.2;
    cyl(0.14, 0.14, 0.38, mat(tinCols[i % 4]), -6.4 + (i % 4) * 0.52, y + 0.23, -4.75, 10);
  }
  for (const [x, z, s] of [[6.3, 4.0, 1.1], [-6.2, 4.3, 0.9], [6.4, -1.2, 0.8]]) {
    cyl(0.32 * s, 0.24 * s, 0.6 * s, mat('#8C4A2F'), x, 0.3 * s, z, 10);
    for (let k = 0; k < 4; k++) add(new THREE.IcosahedronGeometry(0.4 * s, 0), mat('#2F5E3F', { flatShading: true }), x + (rand() - 0.5) * 0.4 * s, (0.8 + k * 0.28) * s, z + (rand() - 0.5) * 0.4 * s);
  }

  // paper lanterns over the tables and the counter
  const lanterns = [];
  for (const [x, y, z, c] of [[-2.2, 3.8, 1.0, '#FFD9A0'], [1.4, 4.0, -1.4, '#FF5A47'], [3.4, 3.7, 2.4, '#FFB547'], [-4.9, 4.2, -2.4, '#FF5A47'], [-5.7, 4.6, 2.7, '#FFD9A0'], [0.9, 4.5, 0.4, '#FFB547']]) {
    const l = makeLantern(c, 0.34, 3.6);
    l.position.set(x, y, z);
    scene.add(l);
    const wire = box(0.02, 5.8 - y, 0.02, metal, x, y + (5.8 - y) / 2 + 0.3, z);
    wire.material = new THREE.MeshBasicMaterial({ color: '#2B2530' });
    lanterns.push(l);
  }

  // one pulsing halo marks the idea in focus
  const halo = makeGlow('#FFC266', 6, 0);
  scene.add(halo);

  // camera rig
  const base = { p: SPOTS.overview.p.clone(), t: SPOTS.overview.t.clone() };
  const from = { p: V(), t: V() };
  const goal = { p: base.p.clone(), t: base.t.clone() };
  const look = V().copy(base.t);
  let tween = 1, tweenStart = 0;
  let orbit = { az: 0, el: 0 };
  let haloSpot = null;
  const TWEEN_MS = reducedMotion ? 1 : 1300;
  const sph = new THREE.Spherical();
  const off = V();

  function setGoal(spot) {
    from.p.copy(camera.position);
    from.t.copy(look);
    goal.p.copy(spot.p);
    goal.t.copy(spot.t);
    orbit = { az: 0, el: 0 };
    tween = 0;
    tweenStart = performance.now();
  }

  function placeCamera() {
    if (tween < 1) {
      tween = Math.min(1, (performance.now() - tweenStart) / TWEEN_MS);
      const e = smoothstep(0, 1, tween);
      base.p.lerpVectors(from.p, goal.p, e);
      base.t.lerpVectors(from.t, goal.t, e);
    }
    off.subVectors(base.p, base.t);
    sph.setFromVector3(off);
    sph.theta += orbit.az;
    sph.phi = Math.min(1.45, Math.max(0.35, sph.phi + orbit.el));
    off.setFromSpherical(sph);
    camera.position.copy(base.t).add(off);
    look.copy(base.t);
    camera.lookAt(look);
  }

  let lastT = 4;
  function renderAt(t) {
    lastT = t;
    lanterns.forEach((l, i) => { l.userData.glow.material.opacity = reducedMotion ? 0.85 : 0.78 + 0.12 * Math.sin(t * 4.2 + i * 1.7) * Math.sin(t * 1.9 + i); });
    neonGlow.material.opacity = 0.45 + (reducedMotion ? 0 : 0.06 * Math.sin(t * 9));
    for (const s of steam) {
      const age = (t * 0.35 + s.userData.k) % 1;
      s.position.copy(s.userData.base).add(V(Math.sin(age * 6 + s.userData.k * 9) * 0.08, age * 1.1, 0));
      s.scale.setScalar(0.25 + age * 0.6);
      s.material.opacity = 0.32 * (1 - age) * smoothstep(0, 0.15, age);
    }
    if (haloSpot) {
      halo.position.copy(haloSpot.glow);
      halo.scale.setScalar(haloSpot.size);
      halo.material.opacity = 0.28 + (reducedMotion ? 0 : 0.1 * Math.sin(t * 2.4));
    }
    placeCamera();
    renderer.render(scene, camera);
  }

  function resize() {
    const w = canvas.clientWidth || 640, h = canvas.clientHeight || 360;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 56 : 40;
    camera.updateProjectionMatrix();
    if (!api.loopRunning) renderAt(lastT);
  }

  // drag to look around
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: orbit.az, el: orbit.el }; });
  addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    orbit.az = Math.max(-0.7, Math.min(0.7, drag.az - (e.clientX - drag.x) * 0.006));
    orbit.el = Math.max(-0.35, Math.min(0.35, drag.el - (e.clientY - drag.y) * 0.004));
    if (!api.loopRunning) renderAt(lastT);
  });

  let raf = 0;
  const t0 = performance.now() - 4000;
  let tick = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (lowEnd && (++tick & 1)) return;
    renderAt((now - t0) / 1000);
  };

  const api = {
    ready: false,
    loopRunning: false,
    focusIndex: -1,
    renderAt,
    focus(i) {
      const idea = ideas[i];
      const spot = idea && SPOTS[idea.id];
      if (!spot) return;
      api.focusIndex = i;
      haloSpot = spot;
      setGoal(spot);
      if (!api.loopRunning) { tween = 1; base.p.copy(goal.p); base.t.copy(goal.t); renderAt(lastT); }
    },
    start() {
      if (reducedMotion) { renderAt(lastT); return; }
      if (api.loopRunning) return;
      api.loopRunning = true;
      raf = requestAnimationFrame(loop);
    },
    stop() { cancelAnimationFrame(raf); api.loopRunning = false; },
    dispose() { api.stop(); renderer.dispose(); },
    scene, camera,
  };

  new ResizeObserver(resize).observe(canvas);
  camera.position.copy(base.p);
  resize();
  if (document.fonts) document.fonts.ready.then(() => { if (!api.loopRunning) renderAt(lastT); });
  api.ready = true;
  window.__room = api;
  return api;
}
