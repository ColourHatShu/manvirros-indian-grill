// Photoscanned produce from Poly Haven (CC0 — free for any use, no attribution required).
// Loaded straight from Poly Haven's CDN at 1k texture resolution (~0.5–1 MB each).
// For production, download these into /assets and point BASE at your own host.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const BASE = 'https://dl.polyhaven.org/file/ph-assets/Models';

// id → which resolution folder the mesh .bin lives in (Poly Haven stores it per-asset)
const ASSETS = {
  yellow_onion: '8k',
  food_ginger_01: '8k',
  food_lime_01: '8k',
  lemon: '4k',
  food_pomegranate_01: '8k',
};

// Target size (largest dimension, in scene units) — keeps real-life proportions between items
const SIZE = { yellow_onion: 0.95, food_ginger_01: 1.05, food_lime_01: 0.6, lemon: 0.72, food_pomegranate_01: 0.95 };

const cache = new Map();

function load(id) {
  if (cache.has(id)) return cache.get(id);
  // the .gltf references "<id>.bin" and "textures/<file>" relatively, but the CDN keeps
  // them in other folders — rewrite each request to where it actually lives
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => {
    const file = url.split('/').pop();
    if (file.endsWith('.bin')) return `${BASE}/gltf/${ASSETS[id]}/${id}/${file}`;
    if (file.endsWith('.jpg') || file.endsWith('.png')) return `${BASE}/jpg/1k/${id}/${file}`;
    return url;
  });
  const p = new GLTFLoader(manager).loadAsync(`${BASE}/gltf/1k/${id}/${id}_1k.gltf`).then((gltf) => {
    const model = gltf.scene;
    // normalise: centre on origin and scale to SIZE
    const box = new THREE.Box3().setFromObject(model);
    const dim = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    model.position.sub(centre);
    const wrap = new THREE.Group();
    wrap.add(model);
    wrap.scale.setScalar(SIZE[id] / Math.max(dim.x, dim.y, dim.z));
    model.traverse((o) => {
      if (o.isMesh) o.material.envMapIntensity = 1.2;
    });
    return wrap;
  });
  cache.set(id, p);
  return p;
}

export const PRODUCE = Object.keys(ASSETS);

// Returns an empty group right away; the scanned model pops in when it arrives,
// so scenes never wait on the network to start animating.
export function produce(id) {
  const g = new THREE.Group();
  load(id).then((m) => g.add(m.clone())).catch((e) => console.warn('produce model failed:', id, e));
  return g;
}
