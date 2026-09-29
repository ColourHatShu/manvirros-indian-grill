import * as THREE from 'three';
import { createStage, LOW_POWER } from './stage.js';
import { makeTandoor, makeNaan, makeRisers, rise } from './models.js';

// state.p 0→1 scrubbed across the pinned "tandoor" chapter
export function initTandoor(canvas, state) {
  const { scene, camera, loop } = createStage(canvas, { fov: 30, bloom: 0.7, bg: 0x120a07 });
  scene.fog = new THREE.Fog(0x120a07, 10, 24);

  const key = new THREE.DirectionalLight(0xffd6b0, 1.6);
  key.position.set(5, 7, 6);
  const rim = new THREE.DirectionalLight(0x6f8fff, 1.2);
  rim.position.set(-6, 3, -4);
  scene.add(key, rim, new THREE.HemisphereLight(0xffd0a0, 0x1a0a04, 0.35));

  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0x1c110c, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const tandoor = makeTandoor();
  scene.add(tandoor);

  const embers = makeRisers({ count: LOW_POWER ? 60 : 140, color: 0xff7a22, size: 0.08, spread: 1.1, height: 5, opacity: 1, additive: true });
  embers.position.y = 2.4;
  const smoke = makeRisers({ count: 40, color: 0xcfc3b8, size: 1.4, spread: 1.2, height: 4, opacity: 0.07 });
  smoke.position.y = 2.6;
  scene.add(embers, smoke);

  // naan orbiting the oven, fanned like cards
  const naans = [];
  for (let i = 0; i < 3; i++) {
    const n = makeNaan();
    n.scale.setScalar(0.62);
    n.userData.a = (i / 3) * Math.PI * 2;
    scene.add(n);
    naans.push(n);
  }

  loop((dt, t) => {
    const p = state.p;
    rise(embers, dt, t);
    rise(smoke, dt, t);
    const flicker = 1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 27) * 0.06;
    tandoor.userData.glow.intensity = 30 * flicker * (0.6 + p * 0.8);

    naans.forEach((n, i) => {
      const a = n.userData.a + t * 0.25 + p * 3;
      n.position.set(Math.cos(a) * 2.6, 2.1 + Math.sin(t + i) * 0.2, Math.sin(a) * 2.6);
      n.rotation.set(Math.sin(t * 0.6 + i) * 0.4, -a + Math.PI / 2, 0.3);
    });

    // orbit + crane down into the mouth of the oven as the chapter progresses
    const a = -0.6 + p * Math.PI * 1.1 + state.mx * 0.15;
    const r = (9.5 - p * 3.2) * Math.max(1, 1.2 / camera.aspect);
    camera.position.set(Math.sin(a) * r, 3.2 + p * 3.6, Math.cos(a) * r);
    camera.lookAt(0, 1.6 + p * 0.5, 0);
  });
}
