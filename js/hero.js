// The hero: Darjeeling's hills at night, Lali Guras glowing on the ridge.
import * as THREE from './three.js';
import {
  rng, canvas2d, srgb, makeGlow, glowTexture, textTexture, makeLantern, catenary, makeStringLights,
  makePrayerFlags, makeRhodoTree, makePetals, makeRidge, makeTwinkles, rgb, smoothstep,
} from './lib/kit.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;

// Where the restaurant stands, and how the ground rolls around it.
const SITE = V(12, 0, -12);
function groundH(x, z) {
  const d = Math.hypot(x - SITE.x, (z - SITE.z) * 1.1);
  let h = lerp(-28, 6, smoothstep(44, 7, d));
  h += 6 * Math.exp(-(((z + 16) / 16) ** 2)) * smoothstep(14, 70, x);            // ridge running off right
  h += 30 * Math.exp(-((((x + 6) / 30) ** 2) + (((z - 36) / 14) ** 2)));         // the slope we stand on
  const n = 0.8 * Math.sin(x * 0.35) * Math.cos(z * 0.28) + 0.45 * Math.sin(x * 0.9 + z * 0.6);
  return h + n * smoothstep(5, 14, d);
}

function skyTexture() {
  const [c, g] = canvas2d(4, 512);
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#03061A');
  grd.addColorStop(0.3, '#0A1038');
  grd.addColorStop(0.52, '#18225A');
  grd.addColorStop(0.66, '#2A3574');
  grd.addColorStop(0.84, '#3A3E7C');
  grd.addColorStop(1, '#4A3E72');
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 512);
  return srgb(c);
}

function moonTexture() {
  const [c, g] = canvas2d(128, 128);
  const grd = g.createRadialGradient(54, 52, 6, 64, 64, 60);
  grd.addColorStop(0, '#FFFFFF');
  grd.addColorStop(0.8, '#E9ECFF');
  grd.addColorStop(1, '#C9D0F2');
  g.fillStyle = grd;
  g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(150,160,205,.28)';
  [[44, 50, 12], [76, 42, 8], [70, 78, 14], [42, 84, 7], [88, 66, 6]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
  return srgb(c);
}

function mistTexture(rand) {
  const [c, g] = canvas2d(512, 128);
  for (let i = 0; i < 30; i++) {
    const x = rand() * 512, y = 64 + (rand() - 0.5) * 36, r = 26 + rand() * 60;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,.34)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 128);
  }
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createLinearGradient(0, 0, 512, 0);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(0.2, 'rgba(0,0,0,1)');
  fade.addColorStop(0.8, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 512, 128);
  return srgb(c);
}

function windowTexture(kind) {
  const [c, g] = canvas2d(128, 128);
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, '#FFA640');
  grd.addColorStop(1, '#FFE3A6');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const lamp = g.createRadialGradient(64, 34, 2, 64, 34, 58);
  lamp.addColorStop(0, 'rgba(255,255,240,.9)');
  lamp.addColorStop(1, 'rgba(255,255,240,0)');
  g.fillStyle = lamp;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#3A2016';
  if (kind === 'shop') {
    // two people at a table, seen through the glass
    g.beginPath(); g.arc(34, 74, 11, 0, 7); g.fill();
    g.fillRect(20, 84, 28, 44);
    g.beginPath(); g.arc(96, 78, 10, 0, 7); g.fill();
    g.fillRect(83, 87, 26, 41);
    g.fillRect(40, 100, 50, 6);
  }
  if (kind === 'door') {
    g.fillStyle = 'rgba(120,30,30,.55)';
    g.fillRect(8, 8, 112, 34); // curtain
  }
  g.fillStyle = '#2B1810';
  const f = kind === 'door' ? 10 : 8;
  g.fillRect(0, 0, 128, f); g.fillRect(0, 128 - f, 128, f); g.fillRect(0, 0, f, 128); g.fillRect(128 - f, 0, f, 128);
  if (kind === 'window') { g.fillRect(60, 0, 8, 128); g.fillRect(0, 58, 128, 7); }
  if (kind === 'shop') { g.fillRect(61, 0, 6, 128); }
  return srgb(c);
}

function signTexture() {
  return textTexture((g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#B01B31');
    grd.addColorStop(1, '#6F0E1E');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#FFB547';
    g.lineWidth = 7;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.font = '112px "Rozha One", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = 'rgba(255,205,130,.95)';
    g.shadowBlur = 26;
    g.fillStyle = '#FFF1D2';
    g.fillText('LALI GURAS', w / 2, h / 2 + 8);
  }, 1024, 180, '112px "Rozha One"');
}


function menuBoardTexture() {
  // the white board with a red header that hangs at his door
  return textTexture((g, w, h) => {
    g.fillStyle = '#F4F1EA';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#C8202F';
    g.fillRect(0, 0, w, h * 0.22);
    g.fillStyle = '#FFFFFF';
    g.font = '58px "Rozha One", Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('LALI', w / 2, h * 0.075);
    g.fillText('GURAS', w / 2, h * 0.16);
    g.fillStyle = '#1F2A55';
    g.fillRect(16, h * 0.25, w - 32, 10);
    g.fillStyle = 'rgba(30,34,60,.75)';
    for (let col = 0; col < 2; col++) {
      for (let r = 0; r < 14; r++) {
        const x = 22 + col * (w / 2), y = h * 0.3 + r * h * 0.048;
        g.fillRect(x, y, (w / 2 - 44) * (0.5 + ((r * 7 + col * 3) % 5) / 10), 7);
      }
    }
  }, 256, 448, '58px "Rozha One"');
}

function makeRestaurant() {
  const b = new THREE.Group();
  const wall = new THREE.MeshLambertMaterial({ color: '#D8C6A8' });
  const trim = new THREE.MeshLambertMaterial({ color: '#4E2A22' });
  const stone = new THREE.MeshLambertMaterial({ color: '#3B4058' });
  const roof = new THREE.MeshLambertMaterial({ color: '#B3192F', flatShading: true });
  const lit = (tex) => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    b.add(m);
    return m;
  };
  const pane = (w, h, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    b.add(m);
    return m;
  };

  box(8.6, 0.7, 6.6, stone, 0, 0.35, 0);
  box(8, 6.2, 6, wall, 0, 3.7, 0);
  box(8.2, 0.22, 6.2, trim, 0, 4.2, 0);
  box(8.24, 0.2, 6.24, trim, 0, 6.82, 0);

  // gable ends and two red tin roof slabs
  const gable = new THREE.Shape();
  gable.moveTo(-4, 0); gable.lineTo(0, 2.5); gable.lineTo(4, 0); gable.lineTo(-4, 0);
  const gableGeo = new THREE.ShapeGeometry(gable);
  for (const z of [3.0, -3.0]) {
    const gm = new THREE.Mesh(gableGeo, wall);
    gm.position.set(0, 6.9, z);
    if (z < 0) gm.rotation.y = Math.PI;
    b.add(gm);
  }
  const slope = Math.atan2(2.5, 4);
  const slabLen = Math.hypot(4, 2.5) + 0.9;
  for (const side of [-1, 1]) {
    const s = box(slabLen, 0.2, 7.2, roof, side * 2.15, 8.2, 0);
    s.rotation.z = -side * slope;
  }
  box(0.25, 0.25, 7.3, trim, 0, 9.42, 0); // ridge cap

  // windows, door, attic light
  const winTex = windowTexture('window');
  const winMat = lit(winTex);
  pane(2.8, 1.9, lit(windowTexture('shop')), -1.7, 2.05, 3.02);
  pane(1.25, 2.35, lit(windowTexture('door')), 2.3, 1.82, 3.02);
  for (const x of [-2.7, 0, 2.7]) { pane(1.15, 1.35, winMat, x, 5.45, 3.02); box(1.45, 0.12, 0.3, trim, x, 4.72, 3.1); }
  for (const z of [-1.5, 1.5]) pane(1.15, 1.35, winMat, 4.02, 5.45, z, Math.PI / 2);
  pane(1.7, 1.35, winMat, 4.02, 2.1, 0, Math.PI / 2);
  const attic = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), new THREE.MeshBasicMaterial({ color: '#FFC064', toneMapped: false }));
  attic.position.set(0, 7.75, 3.03);
  b.add(attic);
  box(1.8, 0.35, 0.9, stone, 2.3, 0.18, 3.7); // step

  // the backlit sign
  const signMat = lit(signTexture());
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.95, 0.16), [trim, trim, trim, trim, signMat, trim]);
  sign.position.set(0, 3.58, 3.12);
  b.add(sign);

  // the real menu board at the door, on its post
  const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 0.08), [trim, trim, trim, trim, new THREE.MeshLambertMaterial({ map: menuBoardTexture() }), trim]);
  boardMesh.position.set(4.85, 2.7, 3.4);
  boardMesh.rotation.y = -0.22;
  b.add(boardMesh);
  box(0.14, 4.0, 0.14, trim, 4.85, 2.0, 3.3);

  // chimney
  box(0.6, 1.7, 0.6, stone, 2.6, 8.4, -1.3);

  // glows
  const glows = [];
  const glow = (color, size, op, x, y, z, sx = 1) => {
    const g = makeGlow(color, size, op);
    g.scale.x *= sx;
    g.position.set(x, y, z);
    g.userData.base = op;
    b.add(g);
    glows.push(g);
    return g;
  };
  glow('#FFB047', 7, 0.55, -1.7, 2.1, 3.4);
  glow('#FFB047', 5, 0.5, 2.3, 1.9, 3.4);
  for (const x of [-2.7, 0, 2.7]) glow('#FFB45A', 3.6, 0.42, x, 5.45, 3.3);
  for (const z of [-1.5, 1.5]) glow('#FFB45A', 3.4, 0.38, 4.3, 5.45, z);
  glow('#FFB45A', 3.6, 0.4, 4.3, 2.1, 0);
  glow('#FF6A52', 4.2, 0.55, 0, 3.6, 3.4, 2.4);
  glow('#FFC064', 2.2, 0.5, 0, 7.75, 3.2);

  const lantern = makeLantern('#FF5B3A', 0.3, 3.2);
  lantern.position.set(3.45, 2.95, 3.5);
  b.add(lantern);
  box(0.06, 0.5, 0.06, trim, 3.45, 3.5, 3.5);

  // fairy lights along the front roof edges, plus a swag under the eaves
  const edge = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3().lerpVectors(a, c, i / n));
  const edgePts = [...edge(V(-4.5, 6.95, 3.62), V(0, 9.5, 3.62), 11), ...edge(V(0, 9.5, 3.62), V(4.5, 6.95, 3.62), 11).slice(1)];
  b.add(makeStringLights(edgePts, { color: '#FFD27A', glowEvery: 2, glowSize: 1.0 }));
  const swag = [...catenary(V(-4.1, 6.6, 3.3), V(0, 6.6, 3.3), 0.55, 9), ...catenary(V(0, 6.6, 3.3), V(4.1, 6.6, 3.3), 0.55, 9).slice(1)];
  b.add(makeStringLights(swag, { color: '#FFC870', radius: 0.06, glowEvery: 3, glowSize: 0.8 }));

  b.userData = { glows, lantern, chimneyTop: V(2.6, 9.35, -1.3) };
  return b;
}

function makeDhupi(rand, scale) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.4, 5), new THREE.MeshLambertMaterial({ color: '#2B2024' }));
  trunk.position.y = 1.2;
  g.add(trunk);
  const mat = new THREE.MeshLambertMaterial({ color: rand() > 0.5 ? '#1A2B36' : '#172632', flatShading: true });
  for (let i = 0; i < 3; i++) {
    const r = 2.1 - i * 0.55, h = 3.6 - i * 0.4;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat);
    c.position.y = 2.6 + i * 2.1 + h / 2 - 0.6;
    c.rotation.y = rand() * 3;
    g.add(c);
  }
  g.scale.setScalar(scale);
  return g;
}

export function initHero(canvas, { reducedMotion = false } = {}) {
  const rand = rng(7);
  const lowEnd = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, powerPreference: 'high-performance' });
  const pr = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75);
  renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog('#1E2860', 70, 820);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 4000);

  // light
  scene.add(new THREE.HemisphereLight('#4A5AA8', '#080C1E', 0.9));
  const moonLight = new THREE.DirectionalLight('#B4C4FF', 1.3);
  moonLight.position.set(-120, 160, 140);
  scene.add(moonLight);
  const rim = new THREE.DirectionalLight('#7F8FE0', 0.55);
  rim.position.set(40, 60, -200);
  scene.add(rim);

  // sky: stars and the moon
  const nStars = lowEnd ? 500 : 900;
  const sp = [], sc = [], ss = [];
  for (let i = 0; i < nStars; i++) {
    const az = rand() * Math.PI * 2, el = 0.05 + rand() ** 0.8 * 1.45;
    const r = 1800;
    sp.push(Math.cos(az) * Math.cos(el) * r, Math.sin(el) * r + 40, Math.sin(az) * Math.cos(el) * r);
    sc.push(...rgb(rand() > 0.85 ? '#FFE3B8' : rand() > 0.5 ? '#DDE6FF' : '#FFFFFF'));
    ss.push(1.1 + rand() ** 3 * 2.8);
  }
  const stars = makeTwinkles(sp, sc, ss, { twinkle: 0.55, speed: 1.2 });
  scene.add(stars);
  const moonWide = V(-200, 300, -900), moonTall = V(-70, 320, -900);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture(), fog: false, toneMapped: false }));
  moon.scale.set(36, 36, 1);
  const moonHalo = makeGlow('#C9D4FF', 300, 0.4);
  scene.add(moonHalo, moon);

  // mountains, far to near (the Kanchenjunga range sits in the middle)
  const peaks = [[-560, 104, 170], [-430, 130, 140], [-310, 150, 120], [-180, 186, 150], [-80, 220, 110], [8, 204, 90], [92, 180, 100], [210, 150, 130], [330, 132, 120], [450, 108, 140], [600, 90, 170]];
  const farH = (x) => {
    let h = 70 * Math.max(0, 1 - Math.abs(x) / 900);
    for (const [px, ph, pw] of peaks) { const d = Math.abs(x - px) / pw; if (d < 1) h = Math.max(h, ph * (1 - d) ** 1.15); }
    return -20 + h + 7 * Math.sin(x * 0.09) + 4 * Math.sin(x * 0.31 + 1) + 2 * Math.sin(x * 0.77);
  };
  scene.add(makeRidge({ x0: -1300, x1: 1300, segments: 420, z: -760, base: -90, height: farH, top: '#4F5A98', mid: '#2E3874', bottom: '#28316C', snow: '#D3DCF6', snowLine: 100, fog: false, shade: 0.55 }));
  const midAH = (x) => 25 + 28 * Math.sin(x * 0.011 + 1.3) + 16 * Math.sin(x * 0.027 + 0.4) + 6 * Math.sin(x * 0.083);
  const midBH = (x) => 12 + 22 * Math.sin(x * 0.016 + 2.1) + 12 * Math.sin(x * 0.041) + 4 * Math.sin(x * 0.13);
  const nearH = (x) => 2 + 14 * Math.sin(x * 0.021 + 0.7) + 7 * Math.sin(x * 0.057 + 2) + 3 * Math.sin(x * 0.17);
  scene.add(makeRidge({ x0: -1000, x1: 1000, segments: 220, z: -420, base: -100, height: midAH, top: '#2B3572', mid: '#212A5C', bottom: '#1A2250', shade: 0.9 }));
  scene.add(makeRidge({ x0: -700, x1: 700, segments: 200, z: -250, base: -100, height: midBH, top: '#1D2558', mid: '#161D48', bottom: '#11173C' }));
  scene.add(makeRidge({ x0: -500, x1: 500, segments: 200, z: -130, base: -100, height: nearH, top: '#141B42', mid: '#0F1536', bottom: '#0B102C' }));

  // forest tops along the nearer ridges
  const coneGeo = new THREE.ConeGeometry(1, 1, 5);
  coneGeo.translate(0, 0.5, 0);
  const forest = (count, z, hFn, x0, x1, col, size) => {
    const mesh = new THREE.InstancedMesh(coneGeo, new THREE.MeshBasicMaterial({ color: col }), count);
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const x = x0 + rand() * (x1 - x0), s = size * (0.6 + rand() * 0.8);
      m.makeScale(s * 0.32, s, s * 0.32).setPosition(x, hFn(x) - s * 0.25, z + 1);
      mesh.setMatrixAt(i, m);
    }
    scene.add(mesh);
  };
  forest(140, -130, nearH, -420, 420, '#0D1335', 11);
  forest(120, -250, midBH, -600, 600, '#151C46', 13);

  // town lights scattered down the hillsides
  const lp = [], lc = [], ls = [];
  const town = (hFn, z, centers, per, spread, depth, size) => {
    for (const cx of centers) {
      for (let i = 0; i < per; i++) {
        const x = cx + (rand() + rand() + rand() - 1.5) * spread;
        const top = hFn(x);
        lp.push(x, top - 2 - rand() ** 1.4 * depth, z + 2);
        const r = rand();
        lc.push(...rgb(r > 0.9 ? '#CFE0FF' : r > 0.55 ? '#FFE2A6' : '#FFC46B'));
        ls.push(size * (0.6 + rand() * 0.8));
      }
    }
  };
  town(midAH, -420, [-520, -260, -60, 140, 380, 620], lowEnd ? 26 : 44, 70, 55, 2.2);
  town(midBH, -250, [-380, -170, 30, 260, 470], lowEnd ? 30 : 52, 55, 48, 3.0);
  town(nearH, -130, [-220, -90, 160], lowEnd ? 12 : 20, 30, 22, 3.6);
  const lights = makeTwinkles(lp, lc, ls, { twinkle: 0.35, speed: 0.9 });
  scene.add(lights);

  // mist drifting through the valleys
  const mistTex = mistTexture(rand);
  const mists = [[-90, -7, 320, 32, 0.24], [-200, -6, 760, 70, 0.3], [-340, 6, 980, 90, 0.26], [-560, 22, 1400, 120, 0.24]].map(([z, y, w, h, o], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mistTex, color: '#A3B0E6', transparent: true, opacity: o, depthWrite: false, fog: false }));
    m.position.set(0, y, z);
    m.userData.x0 = (rand() - 0.5) * 60;
    m.userData.ph = i * 1.7;
    scene.add(m);
    return m;
  });

  // the hill we stand on
  const groundGeo = new THREE.PlaneGeometry(260, 160, 104, 64);
  groundGeo.rotateX(-Math.PI / 2);
  groundGeo.translate(0, 0, -25);
  const gp = groundGeo.attributes.position;
  const gcol = [];
  const low = new THREE.Color('#0A1024'), high = new THREE.Color('#1E3044'), tmp = new THREE.Color();
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), y = groundH(x, z);
    gp.setY(i, y);
    tmp.copy(low).lerp(high, smoothstep(-26, 8, y));
    gcol.push(tmp.r, tmp.g, tmp.b);
  }
  groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(gcol, 3));
  groundGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(groundGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));

  // Lali Guras
  const house = makeRestaurant();
  house.position.set(SITE.x, groundH(SITE.x, SITE.z) - 0.25, SITE.z);
  house.rotation.y = -0.5;
  scene.add(house);
  house.updateMatrixWorld(true);
  const at = (lx, lz, ly = 0) => {
    const p = house.localToWorld(V(lx, 0, lz));
    p.y = groundH(p.x, p.z) + ly;
    return p;
  };
  const warm = new THREE.PointLight('#FFB25A', 110, 34, 2);
  warm.position.copy(house.localToWorld(V(0, 2.6, 6)));
  scene.add(warm);

  // trees
  for (const [lx, lz, s] of [[-6.5, 4.5, 1.15], [6.8, 4, 0.95], [-9.5, -2.5, 0.9]]) {
    const t = makeRhodoTree(rand, { scale: s, blooms: lowEnd ? 34 : 52 });
    t.position.copy(at(lx, lz, -0.1));
    t.rotation.y = rand() * 6;
    scene.add(t);
  }
  const dhupis = [[-6, -9, 1.2], [-1, -10.5, 1.35], [5, -9.5, 1.1], [9.5, -6, 1.3], [14, -4, 1.0], [19, -9, 1.25], [25, -13, 1.15], [31, -17, 1.2], [-13, -6, 1.0]];
  for (const [lx, lz, s] of dhupis) {
    const t = makeDhupi(rand, s);
    t.position.copy(at(lx, lz, -0.2));
    scene.add(t);
  }
  for (const [x, z, s] of [[-26, 24, 1.3], [-33, 17, 1.5], [-20, -24, 1.1], [-30, -34, 1.2], [-38, -14, 1.3], [40, 6, 1.3], [48, -2, 1.5]]) {
    const t = makeDhupi(rand, s);
    t.position.set(x, groundH(x, z) - 0.3, z);
    scene.add(t);
  }

  // prayer flags from the gable to two bamboo poles
  const poleMat = new THREE.MeshLambertMaterial({ color: '#8A7A5A' });
  const flagLines = [];
  for (const [lx, lz, ht] of [[-10.5, 6.5, 8.5], [10, 7.5, 7.5]]) {
    const base = at(lx, lz, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, ht, 5), poleMat);
    pole.position.copy(base).add(V(0, ht / 2, 0));
    scene.add(pole);
    const flags = makePrayerFlags(house.localToWorld(V(0, 9.45, 3.6)), base.clone().add(V(0, ht - 0.1, 0)), { count: 15, sag: 1.1, w: 0.5, h: 0.62 });
    scene.add(flags);
    flagLines.push(flags);
  }

  // chimney smoke
  const smokeTop = house.localToWorld(house.userData.chimneyTop.clone());
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#AEB8E0', transparent: true, opacity: 0, depthWrite: false }));
    s.userData.k = i / 9;
    scene.add(s);
    return s;
  });

  // falling petals around the house and along the way in
  const petals = makePetals(rand, lowEnd ? 60 : 110, { x0: SITE.x - 22, x1: SITE.x + 16, y0: 2, y1: 22, z0: SITE.z - 8, z1: SITE.z + 34 });
  scene.add(petals);

  // camera: a wide view, a tall (phone) view, and the end of the scroll at the shop window
  const frames = {
    wide: { p: V(-10, 16, 38), t: V(8, 15, -40), fov: 42 },
    tall: { p: V(4, 13.5, 30), t: V(12, 3, -40), fov: 60 },
  };
  const end = { p: house.localToWorld(V(-1.7, 2.3, 5.4)), t: house.localToWorld(V(-1.7, 2.05, 2.9)), fov: 40 };
  const pointer = V(), pointerGoal = V();
  let scroll = 0;
  const base = { p: V(), t: V(), fov: 42 };
  const ctrl = V(), pos = V(), tgt = V();

  function frameFor(aspect) {
    const k = smoothstep(1.25, 0.62, aspect);
    base.p.lerpVectors(frames.wide.p, frames.tall.p, k);
    base.t.lerpVectors(frames.wide.t, frames.tall.t, k);
    base.fov = lerp(frames.wide.fov, frames.tall.fov, k);
    moon.position.lerpVectors(moonWide, moonTall, k);
    moonHalo.position.copy(moon.position).add(V(0, 0, 10));
  }

  function placeCamera(t) {
    const e = smoothstep(0, 1, scroll);
    ctrl.lerpVectors(base.p, end.p, 0.5).add(V(0, 7, 0));
    const a = (1 - e) * (1 - e), b2 = 2 * (1 - e) * e, c = e * e;
    pos.set(0, 0, 0).addScaledVector(base.p, a).addScaledVector(ctrl, b2).addScaledVector(end.p, c);
    tgt.lerpVectors(base.t, end.t, smoothstep(0, 1, e * 1.15));
    const k = (1 - e) * (reducedMotion ? 0 : 1);
    pointer.lerp(pointerGoal, 0.05);
    pos.x += (Math.sin(t * 0.13) * 0.8 + pointer.x * 2.2) * k;
    pos.y += (Math.sin(t * 0.17 + 1) * 0.35 - pointer.y * 1.0) * k;
    camera.position.copy(pos);
    camera.fov = lerp(base.fov, end.fov, e);
    camera.updateProjectionMatrix();
    camera.lookAt(tgt);
  }

  let lastT = 4;
  function renderAt(t) {
    lastT = t;
    stars.material.uniforms.uTime.value = t;
    lights.material.uniforms.uTime.value = t;
    for (const f of flagLines) f.userData.update(t);
    petals.userData.update(t);
    mists.forEach((m) => { m.position.x = m.userData.x0 + Math.sin(t * 0.025 + m.userData.ph) * 40; });
    for (const g of house.userData.glows) g.material.opacity = g.userData.base * (0.94 + 0.06 * Math.sin(t * 3.1 + g.position.x));
    house.userData.lantern.userData.glow.material.opacity = 0.75 + 0.15 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
    for (const s of puffs) {
      const age = (t * 0.22 + s.userData.k) % 1;
      s.position.copy(smokeTop).add(V(age * 2.2, age * 4.5, age * 0.6));
      s.scale.setScalar(0.8 + age * 3);
      s.material.opacity = 0.32 * (1 - age) * smoothstep(0, 0.12, age);
    }
    placeCamera(t);
    renderer.render(scene, camera);
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    frameFor(camera.aspect);
    stars.material.uniforms.uPR.value = pr;
    lights.material.uniforms.uPR.value = pr;
    if (!api.loopRunning) renderAt(lastT);
  }

  let raf = 0;
  const t0 = performance.now() - 4000;
  let tick = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (lowEnd && (++tick & 1)) return; // budget phones: 30 fps is plenty, and kinder to the battery
    renderAt((now - t0) / 1000);
    api.frames++;
  };

  const api = {
    ready: false,
    loopRunning: false,
    frames: 0,
    renderAt,
    start() {
      if (reducedMotion) { renderAt(lastT); return; }
      if (api.loopRunning) return;
      api.loopRunning = true;
      raf = requestAnimationFrame(loop);
    },
    stop() {
      cancelAnimationFrame(raf);
      api.loopRunning = false;
    },
    setScroll(p) {
      scroll = Math.min(1, Math.max(0, p));
      if (!api.loopRunning) renderAt(lastT);
    },
    setPointer(x, y) { pointerGoal.set(x, y, 0); },
    dispose() { api.stop(); renderer.dispose(); },
    scene, camera,
  };

  new ResizeObserver(resize).observe(canvas);
  resize();
  if (document.fonts && reducedMotion) document.fonts.ready.then(() => renderAt(lastT));
  api.ready = true;
  window.__hero = api;
  return api;
}
