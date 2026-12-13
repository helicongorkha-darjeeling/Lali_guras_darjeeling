// His real café and homestay rooms in 3D, built from how they look in photos of the place.
// initRealRooms(canvas, { rooms: ['pink', ...], start: 'pink' }) → { show(id), start, stop, renderAt, current }
import * as THREE from './three.js';
import { rng, canvas2d, srgb, makeGlow, smoothstep, planksTexture } from './lib/kit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const W = 10, D = 8, H = 4.2; // room size: x, z, height

/* ---------- fabric and rug patterns ---------- */
function pattern(kind, a, b, c = '#FFFFFF') {
  const [cv, g] = canvas2d(128, 128);
  g.fillStyle = a;
  g.fillRect(0, 0, 128, 128);
  if (kind === 'stripes') {
    g.fillStyle = b; g.fillRect(0, 40, 128, 14); g.fillRect(0, 92, 128, 8);
    g.fillStyle = c; g.fillRect(0, 58, 128, 6);
  } else if (kind === 'check') {
    g.fillStyle = b;
    for (let i = 0; i < 128; i += 32) { g.globalAlpha = 0.55; g.fillRect(i, 0, 14, 128); g.fillRect(0, i, 128, 14); }
    g.globalAlpha = 1;
  } else if (kind === 'flowers') {
    const r = rng(9);
    for (let i = 0; i < 26; i++) {
      const x = r() * 128, y = r() * 128;
      g.fillStyle = i % 2 ? b : c;
      for (let p = 0; p < 5; p++) { const t = (p / 5) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(t) * 4, y + Math.sin(t) * 4, 3, 0, 7); g.fill(); }
    }
  } else if (kind === 'medallion') {
    for (let k = 0; k < 6; k++) { g.strokeStyle = k % 2 ? b : c; g.lineWidth = 6; g.beginPath(); g.ellipse(64, 64, 58 - k * 9, 40 - k * 6, 0, 0, 7); g.stroke(); }
    g.strokeStyle = b; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120);
  } else if (kind === 'patchwork') {
    const cols = [a, b, c, '#2F55B8', '#F2C230'];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = cols[(x * 3 + y * 2) % cols.length]; g.fillRect(x * 32, y * 32, 32, 32); }
  }
  const t = srgb(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function skyWindowTexture() {
  const [c, g] = canvas2d(128, 96);
  const grd = g.createLinearGradient(0, 0, 0, 96);
  grd.addColorStop(0, '#9FD0FF'); grd.addColorStop(1, '#E8F4FF');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 96);
  g.fillStyle = '#F4F8FF';
  g.beginPath(); g.moveTo(0, 70); g.lineTo(30, 40); g.lineTo(52, 58); g.lineTo(78, 30); g.lineTo(128, 66); g.lineTo(128, 96); g.lineTo(0, 96); g.fill();
  g.fillStyle = '#5E8F5A'; g.fillRect(0, 78, 128, 18);
  g.fillStyle = '#3B2216';
  g.fillRect(0, 0, 128, 5); g.fillRect(0, 91, 128, 5); g.fillRect(0, 0, 5, 96); g.fillRect(123, 0, 5, 96); g.fillRect(61, 0, 6, 96);
  return srgb(c);
}

function mirrorTexture() {
  const [c, g] = canvas2d(64, 128);
  const grd = g.createLinearGradient(0, 0, 64, 128);
  grd.addColorStop(0, '#E9EEF8'); grd.addColorStop(0.5, '#B9C3DA'); grd.addColorStop(1, '#DDE3F0');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 128);
  g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(12, 10, 6, 100);
  return srgb(c);
}

/* ---------- what each room looks like ---------- */
const ROOMS = {
  cafe: { wall: '#6E58C6', side: '#6E58C6', curtain: '#F5C431', kind: 'cafe' },
  lounge: { wall: '#7A62C8', side: '#7A62C8', curtain: '#F4EFE6', kind: 'lounge' },
  pink: { wall: '#EC6FA6', side: '#33B5A5', curtain: '#F7A8C8', quilt: ['stripes', '#F2C230', '#2F55B8', '#D8285A'], pillow: '#C8202F', rug: ['flowers', '#7A3FA0', '#F2C230', '#F7A8C8'], kind: 'bed' },
  blue: { wall: '#3F78D0', side: '#3F78D0', curtain: '#9CCAF2', quilt: ['check', '#F4F1F6', '#C8202F'], pillow: '#C8202F', rug: ['medallion', '#2B2F55', '#9CCAF2', '#F2C230'], kind: 'bed' },
  green: { wall: '#A3C85A', side: '#A3C85A', curtain: '#E8679E', quilt: ['patchwork', '#D9413A', '#F2C230', '#FFFFFF'], pillow: '#C8202F', rug: ['flowers', '#E8A33A', '#C8202F', '#FFFFFF'], kind: 'bed' },
  cream: { wall: '#EFE4D0', side: '#EFE4D0', curtain: '#4FA3E0', quilt: ['flowers', '#D8285A', '#F2C230', '#FFFFFF'], pillow: '#C8202F', rug: ['medallion', '#C0532E', '#F2C230', '#2B2F55'], kind: 'bed', mirror: true },
};

function buildRoom(id) {
  const spec = ROOMS[id];
  const g = new THREE.Group();
  const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
  const box = (w, h, d, m, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z); mesh.rotation.y = ry; g.add(mesh); return mesh;
  };
  const cyl = (rt, rb, h, m, x, y, z, seg = 14) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
    mesh.position.set(x, y, z); g.add(mesh); return mesh;
  };
  const plane = (w, h, m, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z); mesh.rotation.y = ry; g.add(mesh); return mesh;
  };
  const wood = lam('#6B3A28');
  const dark = lam('#3A2420');

  // shell: block, floor, two walls, skirting
  box(W + 0.4, 1.0, D + 0.4, lam('#1B1530'), 0, -0.75, 0);
  const floorTex = planksTexture().clone(); floorTex.needsUpdate = true; floorTex.repeat.set(1.6, 1.2);
  box(W + 0.4, 0.25, D + 0.4, lam('#FFFFFF', { map: floorTex }), 0, -0.12, 0);
  box(W + 0.4, H, 0.25, lam(spec.wall), 0, H / 2, -D / 2 - 0.12);
  box(0.25, H, D + 0.15, lam(spec.side), -W / 2 - 0.12, H / 2, 0.07);
  box(W + 0.4, 0.18, 0.06, wood, 0, 0.09, -D / 2 + 0.02);
  box(0.06, 0.18, D, wood, -W / 2 + 0.02, 0.09, 0);

  // window with curtains on the back wall
  const winX = spec.kind === 'bed' ? 2.2 : -1.0;
  plane(2.2, 1.6, new THREE.MeshBasicMaterial({ map: skyWindowTexture() }), winX, 2.4, -D / 2 + 0.01);
  const curtain = lam(spec.curtain);
  box(0.55, 2.3, 0.08, curtain, winX - 1.35, 2.25, -D / 2 + 0.12);
  box(0.55, 2.3, 0.08, curtain, winX + 1.35, 2.25, -D / 2 + 0.12);
  box(3.4, 0.28, 0.1, curtain, winX, 3.4, -D / 2 + 0.14);

  const r = rng(id.length * 31);
  const plant = (x, y, z, s = 1) => {
    cyl(0.2 * s, 0.15 * s, 0.3 * s, lam('#B0603A'), x, y + 0.15 * s, z, 10);
    for (let k = 0; k < 4; k++) {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 * s, 0), lam('#3C8A4C', { flatShading: true }));
      leaf.position.set(x + (r() - 0.5) * 0.3 * s, y + (0.42 + k * 0.12) * s, z + (r() - 0.5) * 0.3 * s);
      g.add(leaf);
    }
  };
  const fairyLights = (y, colors) => {
    const n = 26;
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + 0.4 + (i / (n - 1)) * (W - 0.8);
      const yy = y - Math.sin((i / (n - 1)) * Math.PI * 3) ** 2 * 0.25;
      const c = colors[i % colors.length];
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: c }));
      bulb.position.set(x, yy, -D / 2 + 0.2);
      g.add(bulb);
      if (i % 2 === 0) { const glow = makeGlow(c, 0.7, 0.45); glow.position.copy(bulb.position); g.add(glow); }
    }
  };

  if (spec.kind === 'cafe') {
    // shelves with plants and jars along the side wall
    for (const y of [2.9, 3.55]) {
      box(0.4, 0.08, 6, wood, -W / 2 + 0.25, y, -0.6);
      for (let k = 0; k < 6; k++) {
        const z = -3.2 + k * 1.05;
        if (k % 2) plant(-W / 2 + 0.25, y + 0.04, z, 0.7);
        else cyl(0.12, 0.12, 0.34, lam(['#C8202F', '#F2C230', '#2F55B8'][k % 3]), -W / 2 + 0.25, y + 0.21, z, 10);
      }
    }
    // a cushioned bench along the back, with a colourful quilt
    box(3.6, 0.5, 1.2, wood, -2.9, 0.25, -3.25);
    box(3.6, 0.25, 1.2, lam('#FFFFFF', { map: pattern('patchwork', '#D8285A', '#F2C230', '#FFFFFF') }), -2.9, 0.62, -3.25);
    box(0.9, 0.6, 0.22, lam('#F2C230'), -3.9, 1.0, -3.7);
    box(0.9, 0.6, 0.22, lam('#C8202F'), -2.6, 1.0, -3.7);
    // tables with blue tablecloths and wooden chairs
    const cloth = lam('#2F55B8');
    for (const [x, z] of [[0.2, -1.4], [2.6, -1.4], [0.2, 1.2], [2.6, 1.2]]) {
      box(1.3, 0.05, 1.0, wood, x, 0.98, z);
      box(1.42, 0.32, 1.12, cloth, x, 0.85, z);
      box(1.34, 0.02, 1.04, cloth, x, 1.01, z);
      for (const dz of [-0.85, 0.85]) {
        box(0.5, 0.06, 0.5, wood, x, 0.55, z + dz);
        box(0.5, 0.6, 0.06, wood, x, 0.85, z + dz * 1.28);
        for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) box(0.05, 0.55, 0.05, dark, x + lx, 0.27, z + dz + lz);
      }
      cyl(0.16, 0.12, 0.1, lam('#F4EFE6'), x + 0.2, 1.08, z); // cup or bowl
    }
    // a red cooler at the front
    box(0.9, 1.4, 0.7, lam('#C8202F'), 4.2, 0.7, 2.9);
    box(0.92, 0.12, 0.72, lam('#E8E2D6'), 4.2, 1.44, 2.9);
    box(2.4, 0.02, 1.6, lam('#FFFFFF', { map: pattern('medallion', '#B3192F', '#F2C230', '#2B2F55') }), -2.9, 0.02, -1.6);
    plant(4.3, 0, -3.4, 1.4);
    fairyLights(3.9, ['#FFD27A', '#FF6A8A', '#7CD5FF', '#9CFF8A']);
  } else if (spec.kind === 'lounge') {
    const sofa = lam('#3A3A48');
    box(4.2, 0.5, 1.1, sofa, -1.6, 0.35, -3.3);
    box(4.2, 0.9, 0.3, sofa, -1.6, 0.85, -3.75);
    box(1.1, 0.5, 2.6, sofa, -4.3, 0.35, -1.5);
    box(0.3, 0.9, 2.6, sofa, -4.75, 0.85, -1.5);
    for (const [x, z, c] of [[-3.2, -3.5, '#F2C230'], [-2.0, -3.5, '#E8679E'], [-0.8, -3.5, '#3C8A4C'], [0.2, -3.5, '#F2C230'], [-4.5, -0.8, '#E8679E']]) {
      const cu = box(0.6, 0.55, 0.2, lam(c), x, 0.9, z);
      if (x < -4) cu.rotation.y = Math.PI / 2;
    }
    box(4.6, 0.02, 3.2, lam('#B3192F'), -1.2, 0.02, -0.9);
    box(1.6, 0.08, 0.9, lam('#C8202F'), -1.4, 0.6, -1.1);
    for (const [lx, lz] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) box(0.08, 0.56, 0.08, lam('#8E1426'), -1.4 + lx, 0.28, -1.1 + lz);
    // the big arched mirror on the side wall
    const gold = lam('#D4A43A');
    const mirror = plane(1.4, 2.2, new THREE.MeshLambertMaterial({ map: mirrorTexture() }), -W / 2 + 0.02, 1.9, 1.6, Math.PI / 2);
    mirror.position.x = -W / 2 + 0.03;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 8, 24, Math.PI), gold);
    arc.position.set(-W / 2 + 0.06, 3.0, 1.6); arc.rotation.y = Math.PI / 2; g.add(arc);
    const arcFill = new THREE.Mesh(new THREE.CircleGeometry(0.7, 20, 0, Math.PI), new THREE.MeshLambertMaterial({ map: mirrorTexture() }));
    arcFill.position.set(-W / 2 + 0.03, 3.0, 1.6); arcFill.rotation.y = Math.PI / 2; g.add(arcFill);
    for (const dz of [-0.75, 0.75]) box(0.1, 2.2, 0.12, gold, -W / 2 + 0.06, 1.9, 1.6 + dz);
    box(0.1, 0.12, 1.6, gold, -W / 2 + 0.06, 0.8, 1.6);
    plant(3.8, 0, -3.3, 1.5);
    plant(-4.4, 0, 3.2, 1.2);
    fairyLights(3.95, ['#FFD27A', '#FFF2C4']);
  } else {
    // a bedroom: bed against the back wall, side table and lamp, rug, maybe a mirror
    const quiltTex = pattern(...spec.quilt); quiltTex.repeat.set(2, 2);
    box(3.0, 1.3, 0.18, wood, -1.8, 1.0, -3.8);            // headboard
    box(3.0, 0.45, 3.8, wood, -1.8, 0.32, -1.95);          // frame
    box(2.9, 0.3, 3.7, lam('#FAF7F2'), -1.8, 0.68, -1.95);  // mattress
    box(2.96, 0.12, 2.7, lam('#FFFFFF', { map: quiltTex }), -1.8, 0.88, -1.45); // quilt
    box(2.96, 0.32, 0.06, lam('#FFFFFF', { map: quiltTex }), -1.8, 0.7, -0.08);  // quilt edge
    for (const x of [-2.5, -1.1]) {
      const p = box(1.0, 0.24, 0.55, lam(spec.pillow), x, 0.98, -3.35);
      p.rotation.x = -0.25;
    }
    box(0.7, 0.7, 0.6, wood, 0.25, 0.35, -3.55);
    cyl(0.12, 0.18, 0.12, lam('#D4A43A'), 0.25, 0.76, -3.55);
    cyl(0.03, 0.03, 0.4, dark, 0.25, 0.98, -3.55, 6);
    cyl(0.18, 0.28, 0.32, lam('#FFF1D0', { emissive: '#7A5A20' }), 0.25, 1.3, -3.55);
    const lampGlow = makeGlow('#FFD27A', 1.6, 0.5); lampGlow.position.set(0.25, 1.3, -3.4); g.add(lampGlow);
    const rugTex = pattern(...spec.rug);
    box(3.4, 0.02, 2.2, lam('#FFFFFF', { map: rugTex }), -0.6, 0.02, 0.9);
    box(1.0, 2.4, 0.6, wood, 4.1, 1.2, -3.6);               // a small wardrobe
    box(0.04, 2.2, 0.02, dark, 4.1, 1.2, -3.29);
    if (spec.mirror) {
      const frame = box(1.0, 2.6, 0.12, lam('#8A5634'), -W / 2 + 0.2, 1.4, 1.4);
      frame.rotation.y = Math.PI / 2; frame.rotation.z = 0.06;
      const m = plane(0.8, 2.3, new THREE.MeshLambertMaterial({ map: mirrorTexture() }), -W / 2 + 0.28, 1.4, 1.4, Math.PI / 2);
      m.rotation.z = 0.06;
    }
    plant(4.2, 0, 2.6, 1.2);
    box(2.0, 0.08, 0.35, wood, -W / 2 + 0.2, 2.9, -1.2, Math.PI / 2);   // shelf with little things
    for (let k = 0; k < 4; k++) box(0.22, 0.3, 0.22, lam(['#F2C230', '#C8202F', '#2F55B8', '#3C8A4C'][k]), -W / 2 + 0.22, 3.09, -1.9 + k * 0.45);
  }
  return g;
}

export function initRealRooms(canvas, { rooms = ['pink'], start = rooms[0], reducedMotion = false, apiName = '__rooms' } = {}) {
  const lowEnd = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 200);
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#5A4A40', 1.1));
  const sun = new THREE.DirectionalLight('#FFF4E0', 1.5);
  sun.position.set(7, 11, 9);
  scene.add(sun, new THREE.AmbientLight('#FFFFFF', 0.25));

  const built = {};
  let current = null;
  const target = V(-0.6, 1.4, -0.8);
  const home = { theta: 0.72, phi: 1.02, radius: 14 };
  const orbit = { theta: home.theta, phi: home.phi };
  let tween = null;
  const sph = new THREE.Spherical();

  function placeCamera() {
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.t0) / tween.ms);
      const e = smoothstep(0, 1, k);
      orbit.theta = tween.from + (home.theta - tween.from) * e;
      if (k >= 1) tween = null;
    }
    const radius = home.radius * (camera.aspect < 1 ? 1.25 : 1);
    sph.set(radius, orbit.phi, orbit.theta);
    camera.position.setFromSpherical(sph).add(target);
    camera.lookAt(target);
  }

  let lastT = 4;
  function renderAt(t) {
    lastT = t;
    placeCamera();
    renderer.render(scene, camera);
  }

  let raf = 0;
  const kick = () => {
    if (raf) return;
    const step = () => {
      raf = 0;
      renderAt(lastT);
      if (tween || drag) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  function show(id) {
    if (!ROOMS[id]) return;
    if (!built[id]) { built[id] = buildRoom(id); scene.add(built[id]); }
    for (const [k, grp] of Object.entries(built)) grp.visible = k === id;
    const changed = current !== null && current !== id;
    current = id;
    api.current = id;
    if (changed && !reducedMotion) { tween = { from: home.theta - 0.5, t0: performance.now(), ms: 900 }; orbit.theta = tween.from; }
    else { orbit.theta = home.theta; orbit.phi = home.phi; }
    kick();
  }

  function resize() {
    const w = canvas.clientWidth || 640, h = canvas.clientHeight || 360;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1 ? 50 : 38;
    camera.updateProjectionMatrix();
    renderAt(lastT);
  }

  // drag to look around
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, theta: orbit.theta, phi: orbit.phi }; tween = null; kick(); });
  addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    orbit.theta = Math.max(home.theta - 0.75, Math.min(home.theta + 0.75, drag.theta - (e.clientX - drag.x) * 0.006));
    orbit.phi = Math.max(0.7, Math.min(1.3, drag.phi - (e.clientY - drag.y) * 0.004));
    kick();
  });

  const api = {
    ready: false,
    current: null,
    loopRunning: false,
    show,
    renderAt,
    start() { kick(); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    dispose() { api.stop(); renderer.dispose(); },
    scene, camera,
  };
  new ResizeObserver(resize).observe(canvas);
  show(start);
  resize();
  api.ready = true;
  window[apiName] = api;
  return api;
}
