// CC0 low-poly models (Quaternius via poly.pizza; public/models/LICENSE.md): loaded once before the World is built
// (Bridge.tsx useKit), then instanced by the set builders. Materials become the set's two-tone lam() so the models
// sit in the painted look. Rigged models (the chicken) get a mixer posed per frame with clip time (deterministic).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { lam } from "./build";

export const MODEL_NAMES = ["chicken", "car_a", "car_b", "taxi", "suv", "pickup", "truck", "police"] as const;
export type ModelName = (typeof MODEL_NAMES)[number];
type Src = { scene: THREE.Object3D; clips: THREE.AnimationClip[] };
const SRC: Partial<Record<ModelName, Src>> = {};
let p: Promise<void> | null = null;
export const loadModels = (url: (p: string) => string) => {
  if (!p) {
    const gl = new GLTFLoader();
    p = Promise.all(MODEL_NAMES.map((n) => gl.loadAsync(url(`models/${n}.glb`)).then((g) => { SRC[n] = { scene: g.scene, clips: g.animations }; }).catch(() => undefined))).then(() => undefined);
  }
  return p;
};

export type Inst = { obj: THREE.Group; mixer?: THREE.AnimationMixer; clips: Record<string, THREE.AnimationClip>; pose: (clip: string, t: number) => void };
/** a toon-shaded copy scaled so its longest horizontal side (or height, `byHeight`) is `size` metres, base at y = 0,
 *  centred on x / z. null if the model failed to load. */
export const instance = (name: ModelName, size: number, byHeight = false, recolor: Record<string, string> = {}): Inst | null => {
  const s = SRC[name];
  if (!s) return null;
  const body = skClone(s.scene);
  body.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const conv = (mt: THREE.Material) => {
      const src = mt as THREE.MeshStandardMaterial;
      const hex = recolor[src.name] ?? "#" + (src.color ?? new THREE.Color(1, 1, 1)).getHexString(); // recolor: source material name -> hex
      return lam(`mdl|${name}|${src.name}|${hex}`, () => ({ color: hex, map: src.map ?? null }));
    };
    m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material);
    m.frustumCulled = false; // skinned bounds lag the pose
  });
  const obj = new THREE.Group(); obj.add(body);
  const mixer = s.clips.length ? new THREE.AnimationMixer(body) : undefined;
  const clips = Object.fromEntries(s.clips.map((c) => [c.name.split("|").pop()!, c]));
  const pose = (clip: string, t: number) => {
    if (!mixer || !clips[clip]) return;
    mixer.stopAllAction();
    const a = mixer.clipAction(clips[clip]); a.play(); a.time = t % clips[clip].duration; mixer.update(0);
  };
  if (mixer) pose(Object.keys(clips).includes("Idle") ? "Idle" : Object.keys(clips)[0], 0);
  body.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(body, true), d = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(1e-6, byHeight ? d.y : Math.max(d.x, d.z));
  body.scale.multiplyScalar(k); body.position.set(-c.x * k, -box.min.y * k, -c.z * k);
  return { obj, mixer, clips, pose };
};
