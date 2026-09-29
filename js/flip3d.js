import * as THREE from 'three';
import { createStage, LOW_POWER } from './stage.js';
import { produce, PRODUCE } from './produce.js';

// Transparent 3D layer over the real slow-motion wok footage. As the visitor scrolls,
// photoscanned produce is "tossed" up through the frame at different depths, so the
// footage gets real parallax. state.p 0→1 is scrubbed by ScrollTrigger in main.js.
export function initFlip(canvas, state) {
  const { scene, camera, loop } = createStage(canvas, { fov: 38 });
  camera.position.set(0, 0, 10);

  const key = new THREE.DirectionalLight(0xffc48a, 2.4);
  key.position.set(2, -4, 6);            // lit from below, like the flames in the footage
  const fire = new THREE.PointLight(0xff6a1a, 40, 14, 1.4);
  fire.position.set(0, -6, 4);
  scene.add(key, fire, new THREE.DirectionalLight(0x9fb8ff, 0.8), new THREE.HemisphereLight(0xffd9b0, 0x120805, 0.4));

  const pieces = [];
  const N = LOW_POWER ? 6 : 10;
  for (let i = 0; i < N; i++) {
    const m = produce(PRODUCE[i % PRODUCE.length]);
    const x = (i / (N - 1) - 0.5) * 9 + (Math.random() - 0.5) * 1.5;
    m.userData = {
      x0: x, x1: x * 1.35 + (Math.random() - 0.5) * 2,
      z: -3 + Math.random() * 8,                       // some far behind, some almost at the lens
      delay: 0.12 + Math.random() * 0.3,                // staggered launch across the scroll
      span: 0.45 + Math.random() * 0.2,
      apex: 0.5 + Math.random() * 2.5,               // peak height, inside the frame
      spin: new THREE.Vector3(Math.random() * 4, Math.random() * 4, Math.random() * 4),
      scale: 1 + Math.random() * 0.5,
    };
    scene.add(m);
    pieces.push(m);
  }

  loop((dt, t) => {
    const p = state.p;
    for (const m of pieces) {
      const u = m.userData;
      const f = (p - u.delay) / u.span;                  // 0→1 over this piece's flight
      m.visible = f > 0 && f < 1;
      if (!m.visible) continue;
      m.position.set(
        u.x0 + (u.x1 - u.x0) * f,
        -7 + 4 * (u.apex + 7) * f * (1 - f) * 1.1 - f * 2,   // ballistic arc up out of the pan
        u.z,
      );
      m.rotation.set(u.spin.x * f * 3, u.spin.y * f * 3 + t * 0.05, u.spin.z * f * 3);
      m.scale.setScalar(u.scale);
    }
    camera.position.x = state.mx * 0.4;
    camera.lookAt(0, 0, 0);
  });
}
