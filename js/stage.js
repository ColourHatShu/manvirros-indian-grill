import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const LOW_POWER = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
export const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;

// One canvas + renderer per section. Rendering pauses while the canvas is off-screen,
// so three scenes on one page cost roughly one scene at a time.
export function createStage(canvas, { fov = 35, bloom = 0, bg = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW_POWER, alpha: bg === null, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, LOW_POWER ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  if (bg !== null) scene.background = new THREE.Color(bg);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);

  let composer = null;
  if (bloom && !LOW_POWER) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), bloom, 0.6, 0.82));
    composer.addPass(new OutputPass());
  }

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '100px' }).observe(canvas);

  const clock = new THREE.Clock();
  const loop = (update) => {
    // compile shaders up front so a scene doesn't flash black the first time it scrolls in
    update(0, 0);
    renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : renderer.compile(scene, camera);
    let frame = 0;
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      // off-screen: still draw ~1 frame a second, so shaders/textures for models that
      // stream in later are compiled and uploaded before the section scrolls into view
      if (!visible && frame++ % 60) return;
      update(dt, clock.elapsedTime);
      composer ? composer.render() : renderer.render(scene, camera);
    });
  };

  return { renderer, scene, camera, loop };
}
