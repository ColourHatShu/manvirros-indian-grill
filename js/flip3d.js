import * as THREE from 'three';
import { createStage, LOW_POWER } from './stage.js';
import { makeKarahi, simmer, makeNaan, roundedChunk, makeRisers, rise } from './models.js';
import { produce } from './produce.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// Scroll progress → flight progress. The middle stretch is "bullet time":
// lots of scrolling for very little movement, while the camera orbits.
function flight(p) {
  if (p < 0.14) return 0;
  if (p < 0.4) return lerp(0, 0.44, smooth(0.14, 0.4, p) ** 0.8);
  if (p < 0.78) return lerp(0.44, 0.56, (p - 0.4) / 0.38);
  return lerp(0.56, 1, smooth(0.78, 0.97, p));
}

// state.p 0→1 is scrubbed by ScrollTrigger in main.js
export function initFlip(canvas, state) {
  const { scene, camera, loop } = createStage(canvas, { fov: 34, bloom: 0.55, bg: 0x0a0605 });
  scene.fog = new THREE.Fog(0x0a0605, 8, 20);

  const key = new THREE.SpotLight(0xffd2a0, 160, 30, 0.55, 0.5, 1.3);
  key.position.set(3, 9, 4);
  const rim = new THREE.DirectionalLight(0x86a8ff, 1.6);
  rim.position.set(-5, 4, -6);
  const fire = new THREE.PointLight(0xff6a1a, 40, 7, 1.4);
  fire.position.set(0, -0.9, 0);
  scene.add(key, rim, fire, new THREE.HemisphereLight(0xffd9b0, 0x120805, 0.3));

  // --- the stove: a burner ring of flickering flame tongues ---
  const flames = new THREE.Group();
  // each tongue = blue gas core + soft orange outer flame, additive so they glow into each other
  const flameGeo = new THREE.SphereGeometry(0.07, 12, 10);
  flameGeo.translate(0, 0.07, 0);
  flameGeo.scale(1, 4.2, 1);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a22, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  const blueMat = new THREE.MeshBasicMaterial({ color: 0x3f7bff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const f = new THREE.Mesh(flameGeo, flameMat);
    const core = new THREE.Mesh(flameGeo, blueMat);
    core.scale.set(0.6, 0.3, 0.6);
    f.add(core);
    f.position.set(Math.cos(a) * 0.7, -1.4, Math.sin(a) * 0.7);
    f.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);  // lean outward, like a real burner
    f.userData.phase = 0.01 + Math.random() * 7;
    flames.add(f);
  }
  const burner = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.06, 10, 60), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8, roughness: 0.4 }));
  burner.rotation.x = Math.PI / 2;
  burner.position.y = -1.45;
  flames.add(burner);
  scene.add(flames);

  const embers = makeRisers({ count: LOW_POWER ? 40 : 90, color: 0xff8a2a, size: 0.09, spread: 2.2, height: 3.5, opacity: 1, additive: true });
  embers.position.y = -1.3;
  scene.add(embers);

  const karahi = makeKarahi();
  scene.add(karahi);

  // --- everything that flies: [mesh, start, end, apexHeight, spin] ---
  const flyers = [];
  const add = (mesh, start, end, h, spin, scale = 1) => {
    mesh.scale.setScalar(scale);
    mesh.userData.fly = { start, end, h, spin, rot0: mesh.rotation.clone() };
    scene.add(mesh);
    flyers.push(mesh);
  };

  const naan = makeNaan();
  naan.rotation.x = -Math.PI / 2;
  // 1.5 turns on x = lands flat but flipped over; full turn on z so it stays level
  add(naan, new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(0.1, 0.32, 0), 3.4, new THREE.Vector3(Math.PI * 3, 0.6, Math.PI * 2), 0.9);

  const tikkaMat = new THREE.MeshStandardMaterial({ color: 0xc5602a, roughness: 0.5 });
  const paneerMat = new THREE.MeshStandardMaterial({ color: 0xf1dcb4, roughness: 0.7 });
  for (let i = 0; i < (LOW_POWER ? 7 : 12); i++) {
    const a = (i / 12) * Math.PI * 2, r = 0.4 + Math.random() * 0.6;
    const s = new THREE.Vector3(Math.cos(a) * r, 0.12, Math.sin(a) * r);
    const e = new THREE.Vector3(Math.cos(a + 0.4) * r * 0.8, 0.12, Math.sin(a + 0.4) * r * 0.8);
    const spin = new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
    add(new THREE.Mesh(roundedChunk(), i % 4 === 3 ? paneerMat : tikkaMat), s, e, 2 + Math.random() * 2.2, spin, 0.17);
  }
  for (const id of ['food_lime_01', 'food_ginger_01', 'yellow_onion', 'lemon', 'food_pomegranate_01', 'food_lime_01']) {
    const a = Math.random() * Math.PI * 2, r = 1.4 + Math.random() * 1.4;
    const s = new THREE.Vector3(Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5);
    const e = new THREE.Vector3(Math.cos(a) * r * 1.6, -3, Math.sin(a) * r);   // spices fly off and away
    add(produce(id), s, e, 2.6 + Math.random() * 1.8, new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6), 0.7);
  }

  // sauce droplets — instanced for cheap
  const DROPS = LOW_POWER ? 40 : 90;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xd4531f, roughness: 0.1, clearcoat: 1 }), DROPS);
  const dropData = [];
  for (let i = 0; i < DROPS; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 2.6;
    dropData.push({ a, r, h: 1 + Math.random() * 3, s: 0.5 + Math.random() * 1.2 });
  }
  scene.add(drops);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();

  const target = new THREE.Vector3(0, 1.1, 0);
  loop((dt, t) => {
    const p = state.p;
    const f = flight(p);
    simmer(karahi.userData.curry, t);
    rise(embers, dt, t);

    // flames flicker; flare up as the pan is tossed
    const flare = 1 + smooth(0.1, 0.18, p) * (1 - smooth(0.3, 0.5, p)) * 1.2;
    flames.children.forEach((fl, i) => {
      if (!fl.userData.phase) return;
      const k = (0.8 + Math.sin(t * 14 + fl.userData.phase) * 0.2 + Math.sin(t * 23 + i) * 0.1) * flare;
      fl.scale.set(1, k, 1);
    });
    fire.intensity = (32 + Math.sin(t * 17) * 6) * flare;

    // the toss: karahi jerks up and forward, then settles
    const toss = smooth(0.1, 0.16, p) * (1 - smooth(0.16, 0.3, p));
    karahi.position.y = toss * 0.55;
    karahi.rotation.x = -toss * 0.45;
    karahi.userData.curry.visible = f < 0.02 || f > 0.96;   // sauce "leaves" the pan while airborne

    for (const m of flyers) {
      const { start, end, h, spin, rot0 } = m.userData.fly;
      m.position.lerpVectors(start, end, f);
      m.position.y += 4 * h * f * (1 - f);
      m.rotation.set(rot0.x + spin.x * f, rot0.y + spin.y * f, rot0.z + spin.z * f);
    }

    const airborne = f > 0 && f < 1;
    drops.visible = airborne;
    if (airborne) {
      for (let i = 0; i < DROPS; i++) {
        const d = dropData[i];
        const df = Math.min(1, f * d.s);
        v.set(Math.cos(d.a) * d.r * df, 0.2 + 4 * d.h * df * (1 - df) - df * 1.2, Math.sin(d.a) * d.r * df);
        const stretch = 1 + Math.abs(0.5 - df) * 1.6;
        sc.set(1, stretch, 1).multiplyScalar(df >= 1 ? 0 : 1);
        m4.compose(v, q, sc);
        drops.setMatrixAt(i, m4);
      }
      drops.instanceMatrix.needsUpdate = true;
    }

    // camera: push in, orbit a full turn during bullet time, pull back for the landing
    const orbit = smooth(0.34, 0.86, p) * Math.PI * 2;
    const fit = Math.max(1, 1.25 / camera.aspect);   // back off on portrait screens
    const dist = (lerp(8.6, 6.4, smooth(0.05, 0.35, p)) + smooth(0.8, 1, p) * 1.6) * fit;
    const height = lerp(2.4, 3.6, smooth(0.2, 0.45, p)) - smooth(0.45, 0.7, p) * 2.2 + smooth(0.8, 1, p) * 1.4;
    camera.position.set(Math.sin(orbit) * dist + state.mx * 0.3, height, Math.cos(orbit) * dist);
    target.y = lerp(0.3, 2.2, smooth(0.12, 0.4, p)) - smooth(0.8, 0.97, p) * 1.9;
    camera.lookAt(target);
  });
}
