// Small shared toolkit for the two 3D scenes: textures drawn on canvas, glows,
// lanterns, string lights, prayer flags, rhododendron trees, falling petals, ridges.
import * as THREE from '../three.js';

const TAU = Math.PI * 2;

/** Seeded random numbers so the scene looks the same on every visit. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

export function srgb(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

let glowTex;
export function glowTexture() {
  if (glowTex) return glowTex;
  const [c, g] = canvas2d(128, 128);
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.22, 'rgba(255,255,255,.6)');
  grd.addColorStop(0.55, 'rgba(255,255,255,.14)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  glowTex = srgb(c);
  return glowTex;
}

/** An additive halo sprite: the cheap stand-in for bloom. */
export function makeGlow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity, depthWrite: false,
    blending: THREE.AdditiveBlending, fog: false,
  }));
  s.scale.set(size, size, 1);
  return s;
}

/** Draw text on a canvas texture; redraws once web fonts arrive. */
export function textTexture(draw, w = 1024, h = 256, fontQuery = '64px "Rozha One"') {
  const [c, g] = canvas2d(w, h);
  draw(g, w, h);
  const tex = srgb(c);
  if (document.fonts && document.fonts.load) {
    document.fonts.load(fontQuery).then(() => { g.clearRect(0, 0, w, h); draw(g, w, h); tex.needsUpdate = true; }).catch(() => {});
  }
  return tex;
}

/** A paper lantern with its own glow. */
export function makeLantern(color = '#FF6A3D', size = 0.5, glowSize = 4) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(size, 14, 10),
    new THREE.MeshBasicMaterial({ color }),
  );
  body.scale.y = 1.15;
  const capMat = new THREE.MeshBasicMaterial({ color: '#2A160E' });
  const capGeo = new THREE.CylinderGeometry(size * 0.45, size * 0.45, size * 0.18, 10);
  const top = new THREE.Mesh(capGeo, capMat); top.position.y = size * 1.12;
  const bottom = new THREE.Mesh(capGeo, capMat); bottom.position.y = -size * 1.12;
  const glow = makeGlow(color, glowSize, 0.85);
  group.add(body, top, bottom, glow);
  group.userData.glow = glow;
  return group;
}

/** Points along a sagging string between a and b. */
export function catenary(a, b, sag, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = new THREE.Vector3().lerpVectors(a, b, t);
    p.y -= Math.sin(Math.PI * t) * sag;
    pts.push(p);
  }
  return pts;
}

/** Warm bulbs strung along a list of points, as one instanced mesh plus a few halos. */
export function makeStringLights(points, { color = '#FFD27A', radius = 0.07, glowEvery = 2, glowSize = 0.9 } = {}) {
  const group = new THREE.Group();
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(radius, 6, 4),
    new THREE.MeshBasicMaterial({ color }),
    points.length,
  );
  const m = new THREE.Matrix4();
  points.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); bulbs.setMatrixAt(i, m); });
  group.add(bulbs);
  points.forEach((p, i) => {
    if (i % glowEvery) return;
    const g = makeGlow(color, glowSize, 0.55);
    g.position.copy(p);
    group.add(g);
  });
  // the wire
  const wire = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: '#1A1020' }),
  );
  group.add(wire);
  return group;
}

const FLAG_COLORS = ['#2F6FD6', '#F2F2F2', '#D8283A', '#2E9C5A', '#F4C430']; // sky, air, fire, water, earth

/** A line of prayer flags. Call update(t) to let them flutter. */
export function makePrayerFlags(a, b, { count = 18, sag = 1.2, w = 0.55, h = 0.7 } = {}) {
  const group = new THREE.Group();
  const line = catenary(a, b, sag, count + 1);
  group.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(line),
    new THREE.LineBasicMaterial({ color: '#2A2238' }),
  ));
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, -h / 2, 0); // hang from the top edge
  const dir = new THREE.Vector3().subVectors(b, a).setY(0).normalize();
  const yaw = Math.atan2(dir.x, dir.z) - Math.PI / 2;
  const flags = [];
  for (let i = 1; i <= count; i++) {
    const mat = new THREE.MeshLambertMaterial({ color: FLAG_COLORS[(i - 1) % 5], side: THREE.DoubleSide });
    const f = new THREE.Mesh(geo, mat);
    f.position.copy(line[i]);
    f.rotation.y = yaw;
    f.userData.phase = i * 0.7;
    flags.push(f);
    group.add(f);
  }
  group.userData.update = (t, strength = 1) => {
    for (const f of flags) {
      const ph = f.userData.phase;
      f.rotation.x = (Math.sin(t * 2.3 + ph) * 0.32 + 0.18) * strength;
      f.rotation.z = Math.sin(t * 1.7 + ph * 1.3) * 0.08 * strength;
    }
  };
  return group;
}

/** A rhododendron tree: dark leafy canopy dotted with red blooms (instanced). */
export function makeRhodoTree(rand, { scale = 1, blooms = 46, bloomColor = '#E0243F' } = {}) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.28, 2.2, 6),
    new THREE.MeshLambertMaterial({ color: '#3A2A26' }),
  );
  trunk.position.y = 1.1;
  tree.add(trunk);
  const leafMat = new THREE.MeshLambertMaterial({ color: '#1E3B2E', flatShading: true });
  const blobs = [];
  const nBlobs = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < nBlobs; i++) {
    const r = 0.9 + rand() * 0.7;
    const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    const a = rand() * TAU;
    blob.position.set(Math.cos(a) * (0.4 + rand() * 0.8), 2.4 + rand() * 1.3, Math.sin(a) * (0.4 + rand() * 0.8));
    blobs.push({ c: blob.position.clone(), r });
    tree.add(blob);
  }
  const flowers = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.2, 0),
    new THREE.MeshLambertMaterial({ color: bloomColor, emissive: '#4A0612', flatShading: true }),
    blooms,
  );
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  for (let i = 0; i < blooms; i++) {
    const b = blobs[i % blobs.length];
    const v = new THREE.Vector3(rand() - 0.5, rand() * 0.9 - 0.15, rand() - 0.5).normalize();
    const p = b.c.clone().addScaledVector(v, b.r * 0.98);
    s.setScalar(0.8 + rand() * 0.7);
    q.setFromAxisAngle(v, rand() * TAU);
    m.compose(p, q, s);
    flowers.setMatrixAt(i, m);
  }
  tree.add(flowers);
  tree.scale.setScalar(scale);
  return tree;
}

let petalTex;
function petalTexture() {
  if (petalTex) return petalTex;
  const [c, g] = canvas2d(64, 64);
  const grd = g.createRadialGradient(28, 36, 2, 32, 32, 30);
  grd.addColorStop(0, '#FF8FA0');
  grd.addColorStop(0.55, '#F0364F');
  grd.addColorStop(1, '#B3132B');
  g.fillStyle = grd;
  g.beginPath();
  g.moveTo(32, 60);
  g.bezierCurveTo(6, 44, 8, 10, 32, 4);
  g.bezierCurveTo(56, 10, 58, 44, 32, 60);
  g.fill();
  petalTex = srgb(c);
  return petalTex;
}

/**
 * Falling rhododendron petals. Motion is a pure function of time, so any
 * frame can be rendered on its own. Call update(t).
 */
export function makePetals(rand, count, box) {
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.26, 0.2),
    new THREE.MeshBasicMaterial({ map: petalTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.04 }),
    count,
  );
  const tint = new THREE.Color();
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const p = {
      x: box.x0 + rand() * (box.x1 - box.x0),
      z: box.z0 + rand() * (box.z1 - box.z0),
      top: box.y1 - rand() * 2,
      v: 0.55 + rand() * 0.7,
      off: rand() * 100,
      sway: 0.5 + rand() * 1.2,
      w: 0.6 + rand() * 1.1,
      ph: rand() * TAU,
      axis: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
      spin: 1 + rand() * 2.5,
      s: 0.7 + rand() * 0.8,
    };
    p.life = (p.top - box.y0) / p.v;
    seeds.push(p);
    tint.setHSL(0.985 - rand() * 0.03, 0.75, 0.55 + rand() * 0.2);
    mesh.setColorAt(i, tint);
  }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  mesh.userData.update = (t, wind = 0.45) => {
    seeds.forEach((p, i) => {
      const tau = (t + p.off) % p.life;
      pos.set(
        p.x + wind * tau + Math.sin(tau * p.w + p.ph) * p.sway,
        p.top - p.v * tau,
        p.z + Math.cos(tau * p.w * 0.8 + p.ph) * p.sway * 0.6,
      );
      q.setFromAxisAngle(p.axis, tau * p.spin);
      sc.setScalar(p.s);
      m.compose(pos, q, sc);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * A mountain ridge drawn as a flat silhouette with vertex colours:
 * rows for the crest, the snowline and the base.
 */
export function makeRidge({ x0, x1, segments, z, base, height, top, mid = top, bottom, snow = null, snowLine = Infinity, fog = true, shade = 0 }) {
  const pos = [];
  const col = [];
  const idx = [];
  const cTop = new THREE.Color(top);
  const cMid = new THREE.Color(mid);
  const cBot = new THREE.Color(bottom);
  const cSnow = snow ? new THREE.Color(snow) : null;
  const c = new THREE.Color();
  const step = (x1 - x0) / segments;
  const ys = Array.from({ length: segments + 1 }, (_, i) => height(x0 + step * i));
  // a smoothed crest, so the snowline never dives down at a single sharp column
  const R = 5;
  const smooth = ys.map((_, i) => {
    let s = 0, n = 0;
    for (let j = Math.max(0, i - R); j <= Math.min(segments, i + R); j++) { s += ys[j]; n++; }
    return s / n;
  });
  for (let i = 0; i <= segments; i++) {
    const x = x0 + step * i;
    const y = ys[i];
    const ySm = smooth[i];
    const k = cSnow ? smoothstep(snowLine - 14, snowLine + 34, ySm) : 0;
    const capDepth = Math.max(2, (ySm - base) * 0.12) + k * Math.min(50, Math.max(0, ySm - snowLine + 14) * 0.75);
    const yMid = Math.min(y - 1.5, ySm - capDepth);
    pos.push(x, y, z, x, yMid, z, x, base, z);
    // slopes facing the moon (left) catch more light
    const slope = (ys[Math.min(segments, i + 1)] - ys[Math.max(0, i - 1)]) / (2 * step);
    const lightK = shade ? Math.min(1.12, Math.max(0.68, 0.9 + slope * shade)) : 1;
    c.copy(cTop);
    if (k) c.lerp(cSnow, k);
    c.multiplyScalar(lightK);
    col.push(c.r, c.g, c.b);
    c.copy(cTop);
    if (k) c.lerp(cSnow, k * 0.35);
    c.lerp(cMid, 0.55).multiplyScalar(0.5 + lightK * 0.5);
    col.push(c.r, c.g, c.b);
    col.push(cBot.r, cBot.g, cBot.b);
    if (i < segments) {
      const a = i * 3;
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog }));
  mesh.userData.height = height;
  return mesh;
}

/** Twinkling points (stars, town lights). Colours are given as sRGB hex. */
export function makeTwinkles(positions, colors, sizes, { twinkle = 0.6, speed = 1 } = {}) {
  const n = positions.length / 3;
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i++) phase[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uTwinkle: { value: twinkle }, uSpeed: { value: speed } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSize; attribute float aPhase;
      uniform float uTime; uniform float uPR; uniform float uTwinkle; uniform float uSpeed;
      varying vec3 vColor; varying float vA;
      void main() {
        float tw = 1.0 - uTwinkle * 0.5 * (1.0 + sin(uTime * uSpeed * (0.7 + abs(aPhase)) + aPhase * 6.2831));
        vColor = aColor; vA = tw;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPR * (0.7 + 0.3 * tw);
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor, a * a * vA);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

/** Hex string to [r,g,b] in 0..1 (sRGB, for the twinkle shader). */
export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Warm wooden floorboards. */
export function planksTexture() {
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

