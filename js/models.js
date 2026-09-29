// Procedural 3D models — no external model files, everything is built from geometry
// so the site loads fast and nothing can 404.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const V2 = (x, y) => new THREE.Vector2(x, y);

// ---------- textures ----------
function canvasTex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function softDot() {
  return canvasTex(64, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.35, 'rgba(255,255,255,.45)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, s, s);
  });
}

// Butter-chicken surface: tomato-orange base, a cream swirl, cilantro flecks.
function curryTex() {
  return canvasTex(512, (g, s) => {
    const c = s / 2;
    const base = g.createRadialGradient(c, c, 20, c, c, c);
    base.addColorStop(0, '#d8622a');
    base.addColorStop(0.7, '#c24a1c');
    base.addColorStop(1, '#8e2f10');
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    // oil sheen blobs
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(255,${150 + Math.random() * 60 | 0},40,${Math.random() * 0.18})`;
      g.beginPath();
      g.arc(Math.random() * s, Math.random() * s, 4 + Math.random() * 22, 0, 7);
      g.fill();
    }
    // cream spiral
    g.strokeStyle = 'rgba(255,240,215,.85)';
    g.lineCap = 'round';
    g.lineWidth = 9;
    g.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.05) {
      const r = 8 + a * 13;
      const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
      a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
    // cilantro
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * 7, r = Math.random() * c * 0.85;
      g.fillStyle = Math.random() > 0.5 ? '#3f7a2a' : '#5c9a36';
      g.save();
      g.translate(c + Math.cos(a) * r, c + Math.sin(a) * r);
      g.rotate(Math.random() * 7);
      g.beginPath();
      g.ellipse(0, 0, 6, 3, 0, 0, 7);
      g.fill();
      g.restore();
    }
  });
}

// Naan: golden dough, blistered char spots, butter gloss.
function naanTex() {
  return canvasTex(512, (g, s) => {
    g.fillStyle = '#e9c07a';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 3 + Math.random() * 26;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const dark = Math.random() > 0.55;
      gr.addColorStop(0, dark ? 'rgba(70,32,10,.85)' : 'rgba(190,120,50,.5)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(255,236,170,${Math.random() * 0.25})`;
      g.beginPath();
      g.arc(Math.random() * s, Math.random() * s, 10 + Math.random() * 30, 0, 7);
      g.fill();
    }
    // garlic + cilantro flecks
    for (let i = 0; i < 60; i++) {
      g.fillStyle = Math.random() > 0.4 ? '#4c8a2e' : '#f6edd2';
      g.fillRect(Math.random() * s, Math.random() * s, 4, 3);
    }
  });
}

function clayTex() {
  return canvasTex(512, (g, s) => {
    g.fillStyle = '#9c4a28';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,200,160' : '40,15,5'},${Math.random() * 0.12})`;
      g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 6, 2);
    }
    // hand-drawn rope bands like a traditional tandoor
    g.strokeStyle = 'rgba(60,20,8,.5)';
    g.lineWidth = 6;
    for (const y of [s * 0.22, s * 0.5, s * 0.78]) {
      g.beginPath();
      for (let x = 0; x <= s; x += 16) g.lineTo(x, y + Math.sin(x * 0.12) * 5);
      g.stroke();
    }
  });
}

// ---------- materials ----------
export const mats = {
  copper: () => new THREE.MeshStandardMaterial({ color: 0xc8703f, metalness: 1, roughness: 0.28 }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.32 }),
  steel: () => new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 1, roughness: 0.2 }),
};

// ---------- karahi (copper wok with handles) + curry ----------
export function makeKarahi({ withCurry = true } = {}) {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push(V2(0.02 + Math.sin(t * Math.PI * 0.5) * 1.55, -0.7 + (1 - Math.cos(t * Math.PI * 0.5)) * 0.95));
  }
  pts.push(V2(1.62, 0.28), V2(1.66, 0.3), V2(1.6, 0.3)); // rolled lip
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), mats.copper());
  shell.material.side = THREE.DoubleSide;
  g.add(shell);

  // hammered brass ring near the rim
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.035, 12, 96), mats.brass());
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.29;
  g.add(ring);

  // two loop handles
  for (const s of [-1, 1]) {
    // half-torus lies flat (arc toward +z), pivot turns it to face outward on each side
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 14, 32, Math.PI), mats.brass());
    h.rotation.x = Math.PI / 2;
    const pivot = new THREE.Group();
    pivot.add(h);
    pivot.rotation.y = s * Math.PI / 2;
    pivot.position.set(s * 1.5, 0.24, 0);
    g.add(pivot);
  }

  let curry = null;
  if (withCurry) {
    const geo = new THREE.CircleGeometry(1.46, 96, 0, Math.PI * 2);
    geo.rotateX(-Math.PI / 2);
    curry = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: curryTex(), roughness: 0.22, metalness: 0.05,
    }));
    curry.position.y = 0.06;
    curry.userData.base = geo.attributes.position.array.slice();
    g.add(curry);

    // chunks of tikka resting in the sauce
    const chunkMat = new THREE.MeshStandardMaterial({ color: 0xc5602a, roughness: 0.6 });
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(roundedChunk(), chunkMat);
      const a = Math.random() * Math.PI * 2, r = 0.2 + Math.random() * 0.95;
      m.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r);
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      m.scale.setScalar(0.16 + Math.random() * 0.06);
      g.add(m);
    }
  }
  g.userData.curry = curry;
  return g;
}

// ripple the curry surface — call every frame
export function simmer(curry, t) {
  if (!curry) return;
  const p = curry.geometry.attributes.position, b = curry.userData.base;
  for (let i = 0; i < p.count; i++) {
    const x = b[i * 3], z = b[i * 3 + 2];
    const d = Math.hypot(x, z);
    p.array[i * 3 + 1] = Math.sin(d * 7 - t * 2.2) * 0.012 * (1.5 - d) + Math.sin(x * 4 + t * 1.3) * Math.cos(z * 3 - t) * 0.01;
  }
  p.needsUpdate = true;
  curry.geometry.computeVertexNormals();
}

// lumpy seared chunk of tikka / paneer
export function roundedChunk() {
  // Icosahedron is non-indexed; merge so displaced normals come out smooth, not faceted
  let geo = new THREE.IcosahedronGeometry(1, 4);
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo);
  const p = geo.attributes.position;
  const seed = Math.random() * 10;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const n = 1 + 0.18 * Math.sin(v.x * 3 + seed) * Math.cos(v.y * 4 + seed) + 0.08 * Math.sin(v.z * 7);
    v.multiplyScalar(n);
    v.x *= 1.25; // slightly boxy, like a cut
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// ---------- spices ----------
export function makeChili() {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    pts.push(V2(Math.max(0.005, Math.sin(Math.pow(t, 0.55) * Math.PI) * 0.12 * (1 - t * 0.35)), t * 1.3));
  }
  const geo = new THREE.LatheGeometry(pts, 20);
  // bend around a centre of curvature at (R, 0): the pod curls like a real dried chili
  const p = geo.attributes.position, R = 1.4;
  for (let i = 0; i < p.count; i++) {
    const th = p.getY(i) / R, x = p.getX(i);
    p.setXY(i, R - (R - x) * Math.cos(th), (R - x) * Math.sin(th));
  }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xc8161d, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 })));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.22, 10), new THREE.MeshStandardMaterial({ color: 0x3f6b22, roughness: 0.7 }));
  // the stem sits at the bent tip, aligned with the curve's tangent
  const th = 1.3 / R, tip = (d) => [R - (R) * Math.cos(th) + Math.sin(th) * d, R * Math.sin(th) + Math.cos(th) * d];
  stem.position.set(...tip(0.1), 0);
  stem.rotation.z = -th;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), stem.material);
  cap.position.set(...tip(-0.02), 0);
  cap.rotation.z = -th;
  g.add(stem, cap);
  g.children.forEach(c => { c.position.x -= 0.3; c.position.y -= 0.6; });
  return g;
}

export function makeStarAnise() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x6b3518, roughness: 0.85 });
  const seedMat = new THREE.MeshStandardMaterial({ color: 0xa8773d, roughness: 0.4 });
  for (let i = 0; i < 8; i++) {
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), mat);
    pod.scale.set(1.9, 0.5, 0.75);
    const a = (i / 8) * Math.PI * 2;
    pod.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
    pod.rotation.y = -a;
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), seedMat);
    seed.position.set(Math.cos(a) * 0.36, 0.08, Math.sin(a) * 0.36);
    seed.scale.set(1.4, 0.7, 1);
    g.add(pod, seed);
  }
  return g;
}

export function makeCardamom() {
  const geo = new THREE.SphereGeometry(0.16, 18, 14);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const ang = Math.atan2(v.z, v.x);
    const ridge = 1 + Math.abs(Math.sin(ang * 1.5)) * 0.12;
    p.setXYZ(i, v.x * ridge, v.y * 2.1 * (1 - 0.15 * Math.max(0, v.y / 0.16)), v.z * ridge);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x86a650, roughness: 0.75 }));
}

export function makeCinnamon() {
  // rolled bark: an open spiral extruded along the stick
  const shape = new THREE.Shape();
  const turns = 1.6, steps = 60;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * turns * Math.PI * 2, r = 0.05 + (i / steps) * 0.1;
    i === 0 ? shape.moveTo(Math.cos(a) * r, Math.sin(a) * r) : shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  for (let i = steps; i >= 0; i--) {
    const a = (i / steps) * turns * Math.PI * 2, r = 0.05 + (i / steps) * 0.1 - 0.025;
    shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: false, curveSegments: 4 });
  geo.center();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x7a3d1c, roughness: 0.9 }));
}

export function makePeppercorn() {
  let geo = new THREE.IcosahedronGeometry(0.07, 2);
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    v.multiplyScalar(1 + (Math.random() - 0.5) * 0.12);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.8 }));
}

export function makeBayLeaf() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.6);
  s.quadraticCurveTo(0.26, -0.1, 0, 0.6);
  s.quadraticCurveTo(-0.26, -0.1, 0, -0.6);
  const geo = new THREE.ShapeGeometry(s, 16);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.5 - p.getY(i) * p.getY(i) * 0.15);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6f7a36, roughness: 0.6, side: THREE.DoubleSide }));
}

export function makeSpice(kind) {
  return { chili: makeChili, anise: makeStarAnise, cardamom: makeCardamom, cinnamon: makeCinnamon, pepper: makePeppercorn, bay: makeBayLeaf }[kind]();
}

// ---------- naan ----------
let _naanTex;
export function makeNaan() {
  _naanTex ||= naanTex();
  const s = new THREE.Shape();
  s.moveTo(0, -1.1);
  s.bezierCurveTo(0.95, -0.9, 0.85, 0.75, 0, 1.05);
  s.bezierCurveTo(-0.85, 0.75, -0.95, -0.9, 0, -1.1);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.06, bevelSegments: 4, curveSegments: 40 });
  // puffy bubbles + gentle droop
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const bump = Math.max(0, Math.sin(x * 6.3) * Math.sin(y * 5.1)) * 0.06;
    p.setZ(i, z + (z > 0.02 ? bump : -bump * 0.4) - (x * x) * 0.12);
  }
  geo.computeVertexNormals();
  // planar UVs
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * 0.45 + 0.5, p.getY(i) * 0.45 + 0.5);
  geo.center();
  return new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: _naanTex, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.5 }));
}

// ---------- tandoor (clay oven) ----------
export function makeTandoor() {
  const g = new THREE.Group();
  const outer = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    outer.push(V2(1.25 + Math.sin(t * Math.PI) * 0.35 - t * 0.35, t * 2.6));
  }
  outer.push(V2(0.72, 2.66), V2(0.62, 2.6));
  const clay = new THREE.MeshStandardMaterial({ map: clayTex(), roughness: 0.95 });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(outer, 80), clay));

  // glowing inner wall — emissive gradient via vertex colours
  const inner = [];
  for (let i = 0; i <= 20; i++) inner.push(V2(0.6 + Math.sin((i / 20) * Math.PI) * 0.25, 2.6 - (i / 20) * 2.2));
  const ig = new THREE.LatheGeometry(inner, 64);
  const cols = [], p = ig.attributes.position, c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const depth = 1 - (p.getY(i) - 0.4) / 2.2;
    c.setRGB(1, 0.35 + depth * 0.25, 0.05).multiplyScalar(0.25 + depth * 1.4);
    cols.push(c.r, c.g, c.b);
  }
  ig.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const innerMesh = new THREE.Mesh(ig, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
  g.add(innerMesh);

  // coal bed
  const coalMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
  for (let i = 0; i < 26; i++) {
    const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + Math.random() * 0.07), coalMat.clone());
    const a = Math.random() * 7, r = Math.random() * 0.55;
    coal.position.set(Math.cos(a) * r, 0.45 + Math.random() * 0.08, Math.sin(a) * r);
    coal.material.color.setHSL(0.05 + Math.random() * 0.04, 1, 0.45 + Math.random() * 0.2);
    g.add(coal);
  }

  // steel skewers of tikka leaning out of the mouth
  const chunkMat = new THREE.MeshStandardMaterial({ color: 0xb8471d, roughness: 0.55 });
  const pepperMat = new THREE.MeshStandardMaterial({ color: 0x3d8a2d, roughness: 0.4 });
  const onionMat = new THREE.MeshStandardMaterial({ color: 0xe9d2c0, roughness: 0.5 });
  const skewers = new THREE.Group();
  for (let k = 0; k < 3; k++) {
    const sk = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.4, 8), mats.steel());
    sk.add(rod);
    for (let j = 0; j < 5; j++) {
      const m = new THREE.Mesh(j % 2 ? new THREE.BoxGeometry(0.2, 0.06, 0.2) : roundedChunk(), j % 2 ? (j === 3 ? onionMat : pepperMat) : chunkMat);
      if (!(j % 2)) m.scale.setScalar(0.13);
      m.position.y = 0.4 + j * 0.22;
      m.rotation.y = j;
      sk.add(m);
    }
    const a = (k / 3) * Math.PI * 2 + 0.4;
    sk.position.set(Math.cos(a) * 0.3, 1.9, Math.sin(a) * 0.3);
    sk.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22);
    skewers.add(sk);
  }
  g.add(skewers);

  const glow = new THREE.PointLight(0xff7a2a, 30, 8, 1.6);
  glow.position.set(0, 1.6, 0);
  g.add(glow);
  g.userData = { glow, inner: innerMesh };
  return g;
}

// ---------- particles ----------
// Rising, fading points — steam (soft white) or embers (hot orange, additive).
export function makeRisers({ count, color, size, spread, height, additive, opacity }) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 1] = Math.random() * height;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, map: softDot(), transparent: true, opacity, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true,
  }));
  pts.userData = { seed, spread, height, speed: additive ? 1.1 : 0.35 };
  return pts;
}

export function rise(pts, dt, t) {
  const { seed, spread, height, speed } = pts.userData;
  const p = pts.geometry.attributes.position.array;
  for (let i = 0; i < seed.length; i++) {
    p[i * 3 + 1] += dt * speed * (0.5 + seed[i]);
    p[i * 3] += Math.sin(t * 1.3 + seed[i] * 20) * dt * 0.12;
    if (p[i * 3 + 1] > height) {
      p[i * 3 + 1] = 0;
      p[i * 3] = (Math.random() - 0.5) * spread;
      p[i * 3 + 2] = (Math.random() - 0.5) * spread;
    }
  }
  pts.geometry.attributes.position.needsUpdate = true;
}
