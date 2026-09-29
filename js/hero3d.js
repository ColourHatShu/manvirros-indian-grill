import * as THREE from 'three';
import { createStage, LOW_POWER } from './stage.js';
import { makeKarahi, simmer, makeRisers, rise } from './models.js';
import { produce, PRODUCE } from './produce.js';

// state.intro 0→1 (spices burst out on load), state.scroll 0→1 (hero scrolled away),
// state.mx/my -1..1 (pointer) — all written by main.js.
export function initHero(canvas, state) {
  const { scene, camera, loop } = createStage(canvas, { fov: 32, bloom: 0.35, bg: 0x0e0907 });
  scene.fog = new THREE.Fog(0x0e0907, 9, 22);

  const key = new THREE.SpotLight(0xffc48a, 70, 30, 0.5, 0.6, 1.4);
  key.position.set(4, 8, 5);
  const rim = new THREE.DirectionalLight(0x7aa2ff, 1.4);
  rim.position.set(-6, 3, -5);
  const under = new THREE.PointLight(0xff6a1f, 18, 9, 1.5);
  under.position.set(0, -1.5, 2.5);
  scene.add(key, rim, under, new THREE.HemisphereLight(0xffd9b0, 0x1a0c06, 0.35));

  const anchor = new THREE.Group();
  scene.add(anchor);
  const karahi = makeKarahi();
  karahi.rotation.x = 0.28;
  anchor.add(karahi);

  // brass-plated plinth ring the karahi floats above, plus its soft glow
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.02, 128), new THREE.MeshBasicMaterial({ color: 0xffa94d, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2 + 0.28;
  halo.position.y = -1.1;
  anchor.add(halo);

  const steam = makeRisers({ count: LOW_POWER ? 30 : 60, color: 0xfff1e2, size: 2.2, spread: 1.6, height: 3.2, opacity: 0.06 });
  steam.position.y = 0.2;
  anchor.add(steam);

  // photoscanned produce orbits in a loose shell; each remembers its home so scroll can push it outward
  const spices = [];
  const N = LOW_POWER ? 10 : 16;
  for (let i = 0; i < N; i++) {
    const m = produce(PRODUCE[i % PRODUCE.length]);
    const phi = Math.acos(1 - 2 * ((i + 0.5) / N)), theta = i * 2.39996;
    const r = 2.9 + Math.random() * 1.2;
    // squash the shell front-to-back so nothing drifts right up to the lens
    const home = new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * r * 1.3, Math.cos(phi) * r * 0.65 + 0.4, Math.sin(phi) * Math.sin(theta) * r * 0.6);
    m.userData = { home, spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.7), phase: Math.random() * 7 };
    m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    m.userData.scale = 0.85 + Math.random() * 0.3;
    anchor.add(m);
    spices.push(m);
  }

  const cam = new THREE.Vector3();
  const place = () => {
    const wide = innerWidth > 900;
    anchor.position.set(wide ? 1.9 : 0, wide ? -0.1 : -0.9, 0);
    anchor.scale.setScalar(wide ? 1 : 0.72);
  };
  addEventListener('resize', place);
  place();

  loop((dt, t) => {
    const intro = state.intro, sc = state.scroll;
    simmer(karahi.userData.curry, t);
    rise(steam, dt, t);
    steam.material.opacity = 0.06 * (1 - sc);

    karahi.rotation.y = t * 0.12 + sc * 2.2;
    karahi.rotation.x = 0.28 + sc * 0.5;
    karahi.position.y = Math.sin(t * 0.9) * 0.06 - (1 - intro) * 0.6;
    halo.material.opacity = 0.55 * intro * (0.75 + Math.sin(t * 2) * 0.25);
    under.intensity = 16 + Math.sin(t * 7) * 1.5 + Math.sin(t * 13) * 1;

    const spread = intro * (1 + sc * 1.6);
    for (const m of spices) {
      const { home, spin, phase, scale } = m.userData;
      m.position.copy(home).multiplyScalar(spread);
      m.position.y += Math.sin(t * 0.8 + phase) * 0.18;
      m.rotation.x += spin.x * dt;
      m.rotation.y += spin.y * dt;
      m.rotation.z += spin.z * dt;
      m.scale.setScalar(scale * Math.min(1, intro * 1.3));
    }
    anchor.rotation.y = Math.sin(t * 0.15) * 0.15 + sc * 0.6;

    cam.set(state.mx * 0.8, 1.9 - state.my * 0.5 + sc * 1.2, 9.5 - sc * 2.5);
    // time-based easing (frame-rate independent); dt 0 = the priming frame, so snap into place
    camera.position.lerp(cam, dt === 0 ? 1 : 1 - Math.exp(-dt * 3));
    camera.lookAt(anchor.position.x * 0.55, anchor.position.y * 0.6 + 0.1, 0);
  });
}
