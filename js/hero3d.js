import * as THREE from 'three';
import { createStage, LOW_POWER } from './stage.js';
import { produce, PRODUCE } from './produce.js';

// Transparent 3D layer over the hero video: photoscanned produce drifting in a ring
// around the frame. state.intro 0→1 (fly in on load), state.scroll 0→1 (hero scrolled
// away), state.mx/my -1..1 (pointer) — all written by main.js.
export function initHero(canvas, state) {
  const { scene, camera, loop } = createStage(canvas, { fov: 32 });

  // warm key + cool rim so the scans sit in the same light as the fire-lit footage
  const key = new THREE.DirectionalLight(0xffc990, 2.6);
  key.position.set(4, 6, 6);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 1.2);
  rim.position.set(-6, 2, -4);
  const fire = new THREE.PointLight(0xff7a2a, 20, 12, 1.5);
  fire.position.set(0, -3, 3);
  scene.add(key, rim, fire, new THREE.HemisphereLight(0xffe2c4, 0x2a130a, 0.5));

  const anchor = new THREE.Group();
  scene.add(anchor);

  // spread around an ellipse, leaving the centre-left clear for the headline
  const items = [];
  const N = LOW_POWER ? 7 : 11;
  for (let i = 0; i < N; i++) {
    const m = produce(PRODUCE[i % PRODUCE.length]);
    const a = (i / N) * Math.PI * 2 + 0.3;
    const home = new THREE.Vector3(Math.cos(a) * (4.4 + Math.random() * 0.8), Math.sin(a) * (2.2 + Math.random() * 0.5), (Math.random() - 0.3) * 2.2);
    m.userData = {
      home,
      spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.6),
      phase: Math.random() * 7,
      scale: 0.9 + Math.random() * 0.35,
    };
    m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    anchor.add(m);
    items.push(m);
  }

  const place = () => {
    const wide = innerWidth > 900;
    anchor.position.set(wide ? 1.4 : 0, wide ? 0 : 0.6, 0);
    anchor.scale.setScalar(wide ? 1 : 0.62);
  };
  addEventListener('resize', place);
  place();

  const cam = new THREE.Vector3();
  loop((dt, t) => {
    const intro = state.intro, sc = state.scroll;
    fire.intensity = 18 + Math.sin(t * 7) * 2 + Math.sin(t * 13) * 1.2;

    const spread = (0.35 + intro * 0.65) * (1 + sc * 1.4);
    for (const m of items) {
      const { home, spin, phase, scale } = m.userData;
      m.position.copy(home).multiplyScalar(spread);
      m.position.y += Math.sin(t * 0.7 + phase) * 0.15;
      m.rotation.x += spin.x * dt;
      m.rotation.y += spin.y * dt;
      m.rotation.z += spin.z * dt;
      m.scale.setScalar(scale * Math.min(1, intro * 1.2));
    }
    anchor.rotation.z = Math.sin(t * 0.1) * 0.04;

    cam.set(state.mx * 0.7, -state.my * 0.4, 11 - sc * 3);
    camera.position.lerp(cam, dt === 0 ? 1 : 1 - Math.exp(-dt * 3));
    camera.lookAt(anchor.position.x * 0.3, 0, 0);
  });
}
