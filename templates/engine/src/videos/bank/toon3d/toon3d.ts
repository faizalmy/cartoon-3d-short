// toon3d.ts: a generic 3D character that reads as 2D (2026-11-25). Any design: give buildCharacter() a Design
// (proportions, colours, head shape, a face drawing, hair / hats / props as parts) and it builds a rigged model that
// takes every pose in poses3d.ts. Look: flat fill + ONE hard shadow step (no highlight), an ink outline from an inverted
// hull at a constant on-screen width, limbs as soft bent tubes rebuilt per pose (rubber hose), the face drawn on a
// canvas and wrapped on the head from the front. Faces +z, soles at y = 0, metres. Pure function of the pose: any frame
// renders the same in any render chunk.
//
// Poses are proportion-free: limb angles are the same on any body, IK targets are landmark-relative
// (["head", x, y, z] in head radii, ["chest" | "hip", ...] in torso half-widths) and every pose is grounded (its lowest
// point touches y = 0; Pose3.y lifts it, for jumps). So one pose library drives a chibi, a bean or a tall adult.
import * as THREE from "three";
import { FaceState, HeadFx, FaceStyle, resolveFace, resolveFx, mixFace, mixFx, faceKey, drawFace as paintFace, FX_KEYS, FX_SPOT, drawFx } from "./face3d";
export type { FaceState, HeadFx, FaceStyle } from "./face3d";

const D2R = Math.PI / 180;
/** width of every drawn texture (face, clothes front). face.px overrides the face only; the clothes front always uses this. A close-up head is ~900 px wide on a 1080 frame, so 768 and 1024 went soft */
export const DRAW_PX = 2048;
export type V3 = [number, number, number];
export type Hand = "open" | "fist" | "point" | "thumb" | "hold" | "flat" | "peace";
export type Landmark = "head" | "chest" | "hip" | "root";
/** an IK target: root-space metres, or a landmark + offset in that landmark's unit (head radius / torso half-width / hip height) */
export type Target = V3 | [Landmark, number, number, number];
/** a limb by joint angles (deg) or by an IK target.
 *  raise: 0 hanging down .. 90 horizontal .. 180 straight up, toward az: 0 = out to the side, 90 = forward,
 *  -90 = backward, 180 = across the body. bend: elbow / knee fold 0..160. roll: which way it folds, 0 = toward the
 *  limb's front (arms curl up in front), 90 = inward, 180 = backward (knees). to = reach this target (angles solved),
 *  pole = where the elbow / knee points, stretch = rubber-hose length scale (IK stretches up to 1.5x when out of reach). */
export type Limb3 = { raise?: number; az?: number; bend?: number; roll?: number; to?: Target; pole?: V3; stretch?: number };
export type Pose3 = {
  /** root: x / z offset (m), y = lift above the ground (m; absolute offset when ground is false), yaw (deg),
   *  pitch (deg, - = falls on its back, pivot at the hips), roll (deg, sideways), squash (+) / stretch (-) */
  x?: number; y?: number; z?: number; yaw?: number; pitch?: number; roll?: number; sq?: number; ground?: boolean;
  /** spine (deg): lean forward (+), side bend (+ = toward its right / screen left from the front), twist */
  lean?: number; side?: number; twist?: number;
  /** head (deg): nod down (+), tilt (+ = clockwise from the front), turn */
  nod?: number; tilt?: number; turn?: number;
  armL?: Limb3; armR?: Limb3; legL?: Limb3; legR?: Limb3;
  handL?: Hand; handR?: Hand;
  /** foot pitch (deg, + = toes up) */
  footL?: number; footR?: number;
  /** hair: sway -1..1 (side to side), lift 0..1 (jumps, wind, a spin) */
  hairSway?: number; hairLift?: number;
  /** face (passed to the design's face drawing): expression name, lids 0..1, eyes left/right and up/down -1..1 */
  expr?: string; lid?: number; look?: number; lookY?: number;
  /** face engine (designs with a face style): any FaceState field over the expr preset; head FX around the head */
  face?: Partial<FaceState>; fx?: Partial<HeadFx>;
  /** a held prop by name (default kit below, or the design's own props) */
  prop?: string;
};

/** proportions in metres. Arms hang from (±shW, shY), legs from (±hipW, hipY); the torso spans hipY..shY + torsoTop */
export type Body = {
  headR: number; headY: number; neckY: number; neckR: number;
  shY: number; shW: number; hipY: number; hipW: number;
  torsoW: number; torsoD: number; torsoTop: number;
  upArm: number; foreArm: number; thigh: number; shin: number; ankleUp: number;
  armR: number; legR: number; handR: number; footL: number;
  /** torso radius multiplier along its height (0 = hips, 1 = top); default: a soft barrel rounding into the shoulders */
  torsoShape?: (t: number) => number;
  /** sleeves widen toward the wrist: radius x sleeveFlare at the cuff (1 = straight, the default), from sleeveFrom along the arm (0.5) */
  sleeveFlare?: number; sleeveFrom?: number;
};
/** a long skirt or robe that follows the legs (sit, kneel, walk). Heights in metres: waist above the hip joint, hem above the
 *  ground when standing; flare = hem radius. tex draws the cloth (u around from the back, v from waist to hem; front = u 0.5) */
export type Skirt = { color: string; waist: number; hem: number; flare: number; depth?: number; tex?: (g: CanvasRenderingContext2D, w: number, h: number) => void };
export type Kit = {
  D: Design; B: Body; R: number;
  toon: (hex: string, k?: number) => THREE.Material;
  /** solid = false keeps a piece out of the ground scan (hair strands that swing, capes) */
  inked: (geo: THREE.BufferGeometry, mat: THREE.Material, pos?: V3, scl?: V3, ink?: boolean, solid?: boolean) => THREE.Group;
  deform: (geo: THREE.BufferGeometry, f: (p: THREE.Vector3) => void) => THREE.BufferGeometry;
  /** a toon material with a drawing on it (hat panels, seams, a bag's flap): the canvas is w x h px, filled with hex
   *  first, and maps to the geometry's own UVs (u across, v = 0 at the canvas bottom) */
  painted: (hex: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w?: number, h?: number, k?: number) => THREE.Material;
  SPH: THREE.SphereGeometry;
};
export type Socket = "head" | "neck" | "chest" | "pelvis" | "handL" | "handR" | "root";
/** update (optional) runs every pose, after the spine and head are placed: hair that hangs and sways, anything that
 *  follows the pose. It must be a pure function of the pose (renders run out of order) */
export type Part = { socket: Socket; build: (k: Kit) => THREE.Object3D; update?: (o: THREE.Object3D, p: Pose3, k: Kit) => void };
export type Design = {
  name: string;
  body: Body;
  colors: { skin: string; top: string; sleeve?: string; pants: string; shoes: string; line?: string; hand?: string };
  /** shadow step colour from a fill (default: darker and a little violet, like the 2D cards) */
  shadeOf?: (hex: string, k: number) => string;
  /** head: deform the sphere (head-local, radius R) into the design's skull; ears on / off */
  head?: { deform?: (p: THREE.Vector3, R: number) => void; ears?: boolean };
  /** the face, drawn on a canvas: origin = head centre, 1 unit = head radius, +y DOWN; bounds = [x0, x1, y0, y1] in
   *  head radii (y up) of the patch it covers. px = face canvas width (default DRAW_PX; lower it only for far background crowds). key = cache key of a pose's face (redraws only when it changes) */
  face?: { draw?: (g: CanvasRenderingContext2D, p: Pose3) => void; style?: FaceStyle; bounds?: [number, number, number, number]; px?: number; key?: (p: Pose3) => string };
  /** head FX sprites (sweat, anger, ?, !, sparkles, hearts, zzz). Default: on for a face style; emotions bring their own */
  headFx?: boolean;
  /** clothes drawn on the torso front: origin = shoulder centre, 1 unit = 1 m, +y DOWN */
  torsoFront?: (g: CanvasRenderingContext2D, B: Body) => void;
  /** clothes drawn all round the torso (belt, trousers, straps, stripes, a coat's edge), so they hold from the side and
   *  the back. Same frame as torsoFront, but x runs round the body: 0 = front centre, +x toward screen right, +-C / 2 =
   *  the back seam (C = the waist's circumference in metres). The canvas starts filled with the top colour; a band must
   *  meet itself across the seam. The wrap pinches toward the top of the bean: keep chest marks on torsoFront */
  torsoWrap?: (g: CanvasRenderingContext2D, B: Body, C: number) => void;
  /** shorts: the shins are skin */
  shorts?: boolean;
  parts?: Part[];
  hands?: Partial<Record<Hand, (k: Kit, s: number) => THREE.Object3D>>;
  shoe?: (k: Kit, s: number) => THREE.Object3D;
  props?: Record<string, PropDef>;
  /** ink width (screen fraction of distance); default 0.0026 */
  ink?: number;
  /** ink weight toward the shadow side: width x (1 + inkBias x cos), 0 = even (default). Ricks-style ~0.45 */
  inkBias?: number;
  /** true = `ink` is a width in metres on the model (a drawn line that scales with the character, for bold lines);
   *  default = a share of the distance, so the line keeps one width on screen */
  inkWorld?: boolean;
  /** stacked-card layering: the top of the torso sits this many metres further back in depth only (the picture does not
   *  move), graded in over the upper half of the torso only, so the head keeps its full outline under the chin. Put the
   *  shoulders on the torso's edge (shW = torsoW): further in, hanging arms show as stubs over the shirt; further out, a raised arm floats off the body. The
   *  inner edge of the head's outline sits ~0.1 m behind the head centre, so it needs about torso depth + 0.1. Never
   *  push the legs or the whole torso: a pushed part sinks behind any floor, seat or desk edge it touches */
  bodyBack?: number;
  /** soft shade edge (0 = one hard step, the default); ~0.2-0.4 gives a soft crescent */
  soft?: number;
  skirt?: Skirt;
  /** cloth sleeves over the ink arms: len = share of the arm from the shoulder (0.5 = to the elbow, 1 = to the wrist), r = radius in metres */
  sleeves?: { color: string; len: number; r?: number };
};
/** a held prop: built once; placed at the screen-right hand, or between both hands when two = true */
export type PropDef = { build: (k: Kit) => THREE.Object3D; two?: boolean; dz?: number };

// ---------------- materials ----------------
/** toward the key light, world space. A film sets this from its sun every frame */
export const SUN = new THREE.Vector3(-0.55, 0.65, 0.55).normalize();
const sunU = { value: SUN };
// How much more than `bodyBack` the torso top is pushed, by view (measured 2026-11-26 with scripts/spin_check.py):
// - a camera below the body sees the chest further in front of the head's lower outline (the ray climbs through it), so the line under the head went
//   missing: 0.26 m holds at eye level, 12 deg below needs ~0.45. The push grows with how far the body's up axis leans away from the lens, up to 15 deg
//   (x1.9). No further: a pushed part sinks behind whatever stands close behind it, and at 0.5 m that starts to be a wall.
// - only for an upright body: a lying one seen from its feet would get the same term and sink into the floor it lies on.
// - from the side the torso is as deep as it is wide: +22 % there, or the line under the head breaks in the middle.
const PUSH_K = "(1.0 + 3.5 * min(0.26, max(0.0, -normalize(modelViewMatrix[1].xyz).z)) * max(0.0, normalize(modelMatrix[1].xyz).y)) * (1.0 + 0.22 * abs(normalize(modelViewMatrix[0].xyz).z))";
const toonVS = /* glsl */ `
varying vec3 vN; varying vec2 vUv; uniform float uPush; uniform vec2 uPushY;
void main() { vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  if (uPush != 0.0) { vec4 pn = projectionMatrix * vec4(mv.xy, mv.z - uPush * ${PUSH_K} * smoothstep(uPushY.x, uPushY.y, position.y), 1.0); gl_Position.z = pn.z / pn.w * gl_Position.w; } } // depth only: the picture does not move`;
const toonFS = /* glsl */ `
uniform vec3 uBase; uniform vec3 uShade; uniform vec3 uSun; uniform sampler2D uMap; uniform float uUseMap; uniform float uSoft;
varying vec3 vN; varying vec2 vUv;
void main() {
  float l = dot(normalize(vN), uSun);
  float k = uSoft > 0.0 ? smoothstep(-uSoft, uSoft, l - 0.05) : step(0.05, l); // one hard step (or a soft edge), no highlight
  vec3 col = mix(uShade, uBase, k);
  float a = 1.0;
  if (uUseMap > 0.5) { vec4 t = texture2D(uMap, vUv); a = t.a; col = uUseMap > 1.5 ? t.rgb : mix(t.rgb * (uShade / max(uBase, vec3(0.02))), t.rgb, k); }
  if (a < 0.02) discard;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;
const hex2 = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
/** default shadow step: darker and a little cooler (violet), never grey */
export const shadeDefault = (c: string, k = 0.78) => { const [r, g, b] = hex2(c); return toHex(r * k, g * k * 0.97, b * k * 1.06 + 6); };
export const mixHex = (a: string, b: string, t: number) => { const x = hex2(a), y = hex2(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
export const mulHex = (c: string, m: [number, number, number]) => { const [r, g, b] = hex2(c); return toHex(r * m[0], g * m[1], b * m[2]); };
export const lighten = (c: string, k = 0.35) => { const [r, g, b] = hex2(c); return toHex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };
const mats = new Map<string, THREE.Material>();
const toonMat = (hex: string, shade: string, soft = 0, push = 0, py: [number, number] = [0, 1]) => {
  const key = hex + shade + soft + "|" + push + py; let m = mats.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({ vertexShader: toonVS, fragmentShader: toonFS,
      uniforms: { uBase: { value: new THREE.Color(hex) }, uShade: { value: new THREE.Color(shade) }, uSun: sunU, uMap: { value: null }, uUseMap: { value: 0 }, uSoft: { value: soft }, uPush: { value: push }, uPushY: { value: new THREE.Vector2(...py) } } });
    mats.set(key, m);
  }
  return m;
};
/** a drawn decal over a toon surface of colour `under`; shaded = false keeps the drawing's own colours (faces) */
const decalMat = (tex: THREE.Texture, under: string, shade: string, shaded: boolean, soft = 0, push = 0, py: [number, number] = [0, 1]) => new THREE.ShaderMaterial({ vertexShader: toonVS, fragmentShader: toonFS, transparent: true,
  polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6, // no slope factor: at the rim it pushed the decal through the ink line (white slivers)
  uniforms: { uBase: { value: new THREE.Color(under) }, uShade: { value: new THREE.Color(shade) }, uSun: sunU, uMap: { value: tex }, uUseMap: { value: shaded ? 1 : 2 }, uSoft: { value: soft }, uPush: { value: push }, uPushY: { value: new THREE.Vector2(...py) } } });
/** ink outline: back faces pushed out along the normal by a constant on-screen width */
const hullMats = new Map<string, THREE.ShaderMaterial>();
const hullMat = (col: string, w: number, bias = 0, world = false, push = 0, py: [number, number] = [0, 1]) => {
  const key = col + w + "|" + bias + "|" + world + push + py; let m = hullMats.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uW: { value: w }, uCol: { value: new THREE.Color(col) }, uBias: { value: bias }, uWorld: { value: world ? 1 : 0 }, uPush: { value: push }, uPushY: { value: new THREE.Vector2(...py) }, uSun: sunU },
      vertexShader: /* glsl */ `uniform float uW; uniform float uBias; uniform float uWorld; uniform float uPush; uniform vec2 uPushY; uniform vec3 uSun;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal);
          vec2 away = -normalize((viewMatrix * vec4(uSun, 0.0)).xy + vec2(1e-4)); // thick on the side away from the light
          float f = 1.0 + uBias * dot(normalize(n.xy + vec2(1e-4)), away);
          mv.xyz += n * uW * f * mix(max(-mv.z, 0.5), 1.0, uWorld); gl_Position = projectionMatrix * mv;
          if (uPush != 0.0) { vec4 pn = projectionMatrix * vec4(mv.xy, mv.z - uPush * ${PUSH_K} * smoothstep(uPushY.x, uPushY.y, position.y), 1.0); gl_Position.z = pn.z / pn.w * gl_Position.w; } }`,
      fragmentShader: /* glsl */ `uniform vec3 uCol; void main() { gl_FragColor = vec4(uCol, 1.0);
      #include <colorspace_fragment>
      }` });
    hullMats.set(key, m);
  }
  return m;
};

// ---------------- geometry helpers ----------------
export const SPH = new THREE.SphereGeometry(1, 36, 24);
/** give vertices that share a place one shared normal. A sphere or lathe has a seam of doubled vertices; after
 *  computeVertexNormals the two sides point apart, and the ink hull (pushed out along the normal) cracks open there */
const weldNormals = (geo: THREE.BufferGeometry) => {
  const p = geo.attributes.position, n = geo.attributes.normal, sum = new Map<string, number[]>(), key = (i: number) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) ?? sum.set(k, [0, 0, 0]).get(k)!; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); }
  for (let i = 0; i < p.count; i++) { const s = sum.get(key(i))!, l = Math.hypot(s[0], s[1], s[2]) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
  return geo;
};
/** an ink hull is a shell seen from inside: where the shell is open (a hair cap ends at the hairline, a strand is an open tube), a ray that leaves
 *  through the opening meets no far side, and the outline lifts off the piece as a loose arc (seen from behind and above, 2026-11-26). This returns a
 *  copy with every open edge loop closed by a fan: to `apex` when given (a point inside the body), else to the loop's own middle (a flat cap, good
 *  for the fill too: an open strand end shows as a dark hole). The fan reuses the edge's own vertices, so it moves out with the hull and leaves no
 *  crack. Edges are matched by position, so a UV seam is not an opening. Normals are the caller's job (deform(geo, () => {}) recomputes and welds) */
export const closedShell = (geo: THREE.BufferGeometry, apex?: THREE.Vector3) => {
  const P = geo.attributes.position, ix = geo.index!, key = (i: number) => `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`;
  const once = new Map<string, [number, number] | null>();
  for (let i = 0; i < ix.count; i += 3) for (let e = 0; e < 3; e++) { const a = ix.getX(i + e), b = ix.getX(i + (e + 1) % 3), ka = key(a), kb = key(b); if (ka === kb) continue;
    const k = ka < kb ? ka + "|" + kb : kb + "|" + ka; once.set(k, once.has(k) ? null : [a, b]); }
  const open = [...once.values()].filter((e): e is [number, number] => !!e), up = new Map<string, string>();
  const find = (k: string): string => { let r = k; while (up.has(r) && up.get(r) !== r) r = up.get(r)!; return r; };
  for (const [a, b] of open) { const ra = find(key(a)), rb = find(key(b)); up.set(ra, rb); up.set(rb, rb); }
  const loops = new Map<string, [number, number][]>(); for (const e of open) { const r = find(key(e[0])); (loops.get(r) ?? loops.set(r, []).get(r)!).push(e); }
  const caps = [...loops.values()], g = new THREE.BufferGeometry(), n = P.count, idx = Array.from(ix.array as ArrayLike<number>);
  caps.forEach((L, c) => L.forEach(([a, b]) => idx.push(b, a, n + c)));
  for (const [name, at] of Object.entries(geo.attributes)) { const arr = new Float32Array(at.array.length + at.itemSize * caps.length); arr.set(at.array as ArrayLike<number>);
    caps.forEach((L, c) => { if (name === "normal") arr.set([0, -1, 0], (n + c) * 3);
      if (name === "position") { const m = apex ?? L.reduce((q, [a]) => q.add(new THREE.Vector3().fromBufferAttribute(P, a)), new THREE.Vector3()).divideScalar(L.length); arr.set([m.x, m.y, m.z], (n + c) * 3); } });
    g.setAttribute(name, new THREE.BufferAttribute(arr, at.itemSize)); }
  g.setIndex(idx); return g;
};
export const deform = (geo: THREE.BufferGeometry, f: (p: THREE.Vector3) => void) => {
  const p = geo.attributes.position, t = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { t.fromBufferAttribute(p, i); f(t); p.setXYZ(i, t.x, t.y, t.z); }
  geo.computeVertexNormals(); return weldNormals(geo);
};
const setGeo = (g: THREE.Group, geo: THREE.BufferGeometry) => { g.children.forEach((c) => { const m = c as THREE.Mesh; if (m.geometry !== geo) { if (m.geometry && m.geometry !== SPH) m.geometry.dispose(); m.geometry = geo; } }); };
const v3 = (a: V3) => new THREE.Vector3(...a);
/** keep only the triangles facing +z (a decal patch), planar UVs from the front over [x0, x1] x [y0, y1] */
const frontPatch = (src: THREE.BufferGeometry, x0: number, x1: number, y0: number, y1: number, minNz = 0.08, grow = 1.004) => {
  const g = src.index ? src.toNonIndexed() : src.clone(), p = g.attributes.position, n = g.attributes.normal;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    let ok = true; for (let k = 0; k < 3; k++) if (n.getZ(i + k) < minNz) ok = false;
    if (!ok) continue;
    for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      pos.push(x * grow, y * grow, z * grow); nor.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k)); uv.push((x - x0) / (x1 - x0), (y - y0) / (y1 - y0)); }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return o;
};

// ---------------- limb math ----------------
/** direction + front frame of an upper bone for (raise, az) on side s (-1 = screen-left in the front view, +1 right) */
const boneFrame = (raise: number, az: number, s: number) => {
  const hz = new THREE.Vector3(s * Math.cos(az * D2R), 0, Math.sin(az * D2R));
  const axis = new THREE.Vector3(0, -1, 0).cross(hz).normalize();
  const q = new THREE.Quaternion().setFromAxisAngle(axis, raise * D2R);
  return { d: new THREE.Vector3(0, -1, 0).applyQuaternion(q), f: new THREE.Vector3(0, 0, 1).applyQuaternion(q), n: new THREE.Vector3(-s, 0, 0).applyQuaternion(q) };
};
const limbDirs = (L: Limb3, s: number) => {
  const { d, f, n } = boneFrame(L.raise ?? 0, L.az ?? 0, s), r = (L.roll ?? 0) * D2R, b = (L.bend ?? 0) * D2R;
  const bd = f.clone().multiplyScalar(Math.cos(r)).addScaledVector(n, Math.sin(r));
  return { d, d2: d.clone().multiplyScalar(Math.cos(b)).addScaledVector(bd, Math.sin(b)).normalize() };
};
/** bone directions -> limb angles (inverse of limbDirs), so IK limbs blend with angle ones */
const anglesOf = (d: THREE.Vector3, d2: THREE.Vector3, s: number, keepAz = 0): Limb3 => {
  const raise = Math.acos(THREE.MathUtils.clamp(-d.y, -1, 1)) / D2R;
  const az = Math.hypot(d.x, d.z) > 1e-3 ? Math.atan2(d.z, s * d.x) / D2R : keepAz;
  const { f, n } = boneFrame(raise, az, s), bperp = d2.clone().addScaledVector(d, -d2.dot(d));
  return { raise, az, bend: Math.acos(THREE.MathUtils.clamp(d.dot(d2), -1, 1)) / D2R, roll: bperp.lengthSq() > 1e-8 ? Math.atan2(bperp.dot(n), bperp.dot(f)) / D2R : 0 };
};
/** 2-bone IK in one space: root -> target with a pole; stretches up to 1.5x when out of reach */
const ik = (root: THREE.Vector3, tgt: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) => {
  const dv = tgt.clone().sub(root), D = Math.max(1e-4, dv.length()), st = Math.min(1.5, Math.max(1, D / ((l1 + l2) * 0.999)));
  const L1 = l1 * st, L2 = l2 * st, dd = Math.min(D, (L1 + L2) * 0.999), u = dv.normalize();
  const A = Math.acos(THREE.MathUtils.clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));
  let w = pole.clone().addScaledVector(u, -pole.dot(u)); if (w.lengthSq() < 1e-8) w = new THREE.Vector3(0, 0, 1).addScaledVector(u, -u.z); w.normalize();
  const E = root.clone().addScaledVector(u, L1 * Math.cos(A)).addScaledVector(w, L1 * Math.sin(A));
  return { d: E.clone().sub(root).normalize(), d2: root.clone().addScaledVector(u, dd).sub(E).normalize(), st };
};
export const REST_ARM: Limb3 = { raise: 10, az: 0, bend: 12, roll: 20 };
export const REST_LEG: Limb3 = { raise: 2, az: 0, bend: 2, roll: 180 };

export type Character = {
  design: Design;
  root: THREE.Group;
  /** apply a pose (any frame, any order) */
  pose: (p: Pose3) => void;
  /** IK limbs -> plain angles for this body (mix3 / act3 use it so IK and angle poses blend) */
  fk: (p: Pose3) => Pose3;
  /** world-space joints after pose(), for checks, props and camera aims */
  joints: () => Record<"handL" | "handR" | "footL" | "footR" | "head" | "chest", THREE.Vector3>;
  /** sockets to hang extra things on (a prop the scene owns, an fx card) */
  sockets: Record<Socket, THREE.Object3D>;
};

// ---------------- default kit: hands, shoe, props ----------------
export const defaultHands: Record<Hand, (k: Kit, s: number) => THREE.Object3D> = {
  open: (k, s) => { const h = k.B.handR, sk = k.toon(k.D.colors.hand ?? k.D.colors.skin, 0.88), g = new THREE.Group();
    g.add(k.inked(SPH, sk, [0, -0.3 * h, 0], [h, 1.17 * h, 0.75 * h])); g.add(k.inked(SPH, sk, [-s * 0.75 * h, -0.05 * h, 0.45 * h], [0.35 * h, 0.6 * h, 0.35 * h])); return g; },
  fist: (k) => k.inked(SPH, k.toon(k.D.colors.hand ?? k.D.colors.skin, 0.88), [0, -0.25 * k.B.handR, 0], [k.B.handR, k.B.handR, 0.95 * k.B.handR]),
  hold: (k) => k.inked(SPH, k.toon(k.D.colors.hand ?? k.D.colors.skin, 0.88), [0, -0.25 * k.B.handR, 0], [k.B.handR, 1.05 * k.B.handR, k.B.handR]),
  flat: (k) => k.inked(SPH, k.toon(k.D.colors.hand ?? k.D.colors.skin, 0.88), [0, -0.55 * k.B.handR, 0], [0.85 * k.B.handR, 1.4 * k.B.handR, 0.5 * k.B.handR]),
  point: (k) => { const h = k.B.handR, sk = k.toon(k.D.colors.hand ?? k.D.colors.skin, 0.88), g = new THREE.Group();
    g.add(k.inked(SPH, sk, [0, -0.25 * h, 0], [0.95 * h, 0.95 * h, 0.9 * h])); g.add(k.inked(new THREE.CapsuleGeometry(0.28 * h, 1.25 * h, 4, 10), sk, [0, -1.5 * h, 0])); return g; },
  thumb: (k, s) => { const h = k.B.handR, sk = k.toon(k.D.colors.hand ?? k.D.colors.skin, 0.88), g = new THREE.Group();
    g.add(k.inked(SPH, sk, [0, -0.25 * h, 0], [0.95 * h, 0.95 * h, 0.9 * h])); g.add(k.inked(new THREE.CapsuleGeometry(0.28 * h, 0.9 * h, 4, 10), sk, [-s * 0.88 * h, 0, 0])); return g; },
  peace: (k) => { const h = k.B.handR, sk = k.toon(k.D.colors.hand ?? k.D.colors.skin, 0.88), g = new THREE.Group();
    g.add(k.inked(SPH, sk, [0, -0.25 * h, 0], [0.95 * h, 0.95 * h, 0.9 * h]));
    for (const d of [-1, 1]) { const f = k.inked(new THREE.CapsuleGeometry(0.25 * h, 1.25 * h, 4, 10), sk, [d * 0.3 * h, -1.5 * h, 0]); f.rotation.z = d * 0.25; g.add(f); } return g; },
};
const defaultShoe = (k: Kit) => {
  const geo = deform(new THREE.SphereGeometry(1, 24, 16), (p) => { if (p.y < -0.2) p.y = -0.2 - (p.y + 0.2) * 0.2; });
  const L = k.B.footL; return k.inked(geo, k.toon(k.D.colors.shoes, 0.7), [0, -0.16 * L, 0.32 * L], [0.56 * L, 0.45 * L, L]);
};
const box = (k: Kit, w: number, h: number, d: number, col: string, pos?: V3) => k.inked(new THREE.BoxGeometry(w, h, d), k.toon(col, 0.8), pos);
export const PROPS: Record<string, PropDef> = {
  notepad: { two: true, build: (k) => { const g = new THREE.Group(); g.add(box(k, 0.15, 0.2, 0.012, "#fbf6e8")); g.add(box(k, 0.15, 0.03, 0.016, "#5a7ab0", [0, 0.09, 0])); return g; } },
  phone: { build: (k) => { const g = box(k, 0.07, 0.13, 0.012, "#2a2a36"); g.rotation.x = -0.4; return g; } },
  cup: { build: (k) => k.inked(new THREE.CylinderGeometry(0.04, 0.034, 0.1, 18), k.toon("#f4efe6", 0.8)) },
  box: { two: true, dz: 0.05, build: (k) => { const g = new THREE.Group(); g.add(box(k, 0.42, 0.32, 0.3, "#c89a5a")); g.add(box(k, 0.425, 0.03, 0.305, shadeDefault("#c89a5a", 0.8), [0, 0.1, 0])); return g; } },
  stamp: { build: (k) => { const g = new THREE.Group(); g.add(k.inked(new THREE.CylinderGeometry(0.018, 0.022, 0.1, 12), k.toon("#6a3a2a", 0.8), [0, 0.05, 0])); g.add(box(k, 0.1, 0.035, 0.07, "#3a3a44", [0, -0.01, 0])); return g; } },
  sign: { two: true, build: (k) => { const g = new THREE.Group(); g.add(k.inked(new THREE.CylinderGeometry(0.014, 0.014, 0.9, 10), k.toon("#8a6a4a", 0.8), [0, 0.2, 0])); g.add(box(k, 0.5, 0.32, 0.02, "#f6f1e4", [0, 0.6, 0])); return g; } },
};

// ---------------- the builder ----------------
export const buildCharacter = (D: Design): Character => {
  const B = D.body, R = B.headR, line = D.colors.line ?? "#2a2230", shadeOf = D.shadeOf ?? shadeDefault, inkW = D.ink ?? 0.0026, soft = D.soft ?? 0, bias = D.inkBias ?? 0, world = !!D.inkWorld;
  const toon = (hex: string, k = 0.78) => toonMat(hex, shadeOf(hex, k), soft);
  const lineCol = new THREE.Color(line);
  const inked = (geo: THREE.BufferGeometry, mat: THREE.Material, pos?: V3, scl?: V3, ink = true, solid = true) => {
    const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.userData.solid = solid;
    // a part already filled with the line colour (ink hands, ink shoes) needs no hull: a thick one only saws into what it touches
    const isLine = (mat as any).uniforms?.uBase?.value?.equals?.(lineCol);
    g.add(m); if (ink && !isLine) g.add(new THREE.Mesh(geo, hullMat(line, inkW, bias, world)));
    if (pos) g.position.set(...pos); if (scl) g.scale.set(...scl);
    return g;
  };
  const painted: Kit["painted"] = (hex, draw, w = 1024, h = 512, k = 0.78) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = hex; g.fillRect(0, 0, w, h); draw(g, w, h);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
    return Object.assign(decalMat(tex, hex, shadeOf(hex, k), true, soft), { transparent: false, polygonOffset: false });
  };
  const K: Kit = { D, B, R, toon, inked, deform, painted, SPH };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);   // body: pitch / roll / squash about the hips
  const pelvis = new THREE.Group(); body.add(pelvis);                         // origin = hip height
  const chest = new THREE.Group(); pelvis.add(chest);                         // spine pivot at the hips
  const skin = toon(D.colors.skin, 0.88), top = toon(D.colors.top), sleeve = toon(D.colors.sleeve ?? D.colors.top), pantsM = toon(D.colors.pants);

  // ---- torso: a lathe from the hips to the shoulders, squashed front to back ----
  const shape = B.torsoShape ?? ((t: number) => (0.93 + 0.07 * Math.sin(t * Math.PI)) * (t < 0.85 ? 1 : Math.cos(((t - 0.85) / 0.15) * Math.PI * 0.42)));
  const tBot = -0.03, tTop = B.shY + B.torsoTop - B.hipY, prof: THREE.Vector2[] = [new THREE.Vector2(0.001, tBot - 0.004)];
  for (let i = 0; i <= 32; i++) { const t = (i / 32) ** 1.5; /* more rings near the bottom, so a round bottom has no cone tip */ prof.push(new THREE.Vector2(Math.max(B.torsoW * shape(t), 0.008), tBot + t * (tTop - tBot))); }
  prof.push(new THREE.Vector2(0.001, tTop + 0.008));
  const back = D.bodyBack ?? 0, backY: [number, number] = [tBot + 0.5 * (tTop - tBot), tBot + 0.8 * (tTop - tBot)], torsoM = back ? toonMat(D.colors.top, shadeOf(D.colors.top, 0.78), soft, back, backY) : top;
  // the lathe starts at the back (phi = PI), so the texture seam is on the spine; v is set from the height (the profile has two extra pole points)
  const torsoGeo = new THREE.LatheGeometry(prof, 40, Math.PI); torsoGeo.scale(1, 1, B.torsoD / B.torsoW); torsoGeo.computeVertexNormals(); weldNormals(torsoGeo);
  { const tp = torsoGeo.attributes.position, tu = torsoGeo.attributes.uv; for (let i = 0; i < tp.count; i++) tu.setY(i, Math.max(0, Math.min(1, (tp.getY(i) - tBot) / (tTop - tBot)))); }
  let torsoBase: THREE.Material = torsoM;
  if (D.torsoWrap) {
    const C = 2 * Math.PI * Math.sqrt((B.torsoW ** 2 + B.torsoD ** 2) / 2), c = document.createElement("canvas"); c.width = DRAW_PX; c.height = Math.round(DRAW_PX * (tTop - tBot) / C);
    const g = c.getContext("2d")!, k = c.width / C; g.fillStyle = D.colors.top; g.fillRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, k, c.width / 2, (tTop - (B.shY - B.hipY)) * k); D.torsoWrap(g, B, C);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
    torsoBase = Object.assign(decalMat(tex, D.colors.top, shadeOf(D.colors.top, 0.78), true, soft, back, backY), { transparent: false, polygonOffset: false });
  }
  const torsoG = inked(torsoGeo, torsoBase); chest.add(torsoG);
  if (back && torsoG.children[1]) (torsoG.children[1] as THREE.Mesh).material = hullMat(line, inkW, bias, world, back, backY);
  if (D.torsoFront) {
    const c = document.createElement("canvas"); c.width = DRAW_PX; c.height = Math.round(DRAW_PX * (tTop - tBot) / (2 * B.torsoW));
    const g = c.getContext("2d")!, k = c.width / (2 * B.torsoW);
    g.setTransform(k, 0, 0, k, c.width / 2, (tTop - (B.shY - B.hipY)) * k); D.torsoFront(g, B);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
    chest.add(new THREE.Mesh(frontPatch(torsoGeo, -B.torsoW, B.torsoW, tBot, tTop, 0.05), decalMat(tex, D.colors.top, shadeOf(D.colors.top, 0.78), true, soft, back, backY)));
  }
  // ---- neck + head (pivot at the neck) ----
  const neck = new THREE.Group(); neck.position.y = B.neckY - B.hipY; chest.add(neck);
  const neckLen = Math.max(0.02, B.headY - R * 0.9 - B.neckY + 0.04);
  if (B.neckR > 0) neck.add(inked(new THREE.CylinderGeometry(B.neckR, B.neckR, neckLen + 0.04, 16), skin, [0, neckLen / 2 - 0.01, 0]));
  const head = new THREE.Group(); head.position.y = B.headY - B.neckY; neck.add(head);
  const headGeo = deform(new THREE.SphereGeometry(R, 48, 36), (p) => D.head?.deform?.(p, R));
  head.add(inked(headGeo, skin));
  if (D.head?.ears !== false) for (const s of [-1, 1]) head.add(inked(SPH, skin, [s * R * 0.97, -0.08 * R, -0.05 * R], [0.11 * R, 0.17 * R, 0.08 * R]));
  // face texture
  let drawFace = (_p: Pose3) => {};
  if (D.face) {
    const [x0, x1, y0, y1] = D.face.bounds ?? [-1.06, 1.06, -1.3, 0.85], cv = document.createElement("canvas"), px = D.face.px ?? DRAW_PX;
    cv.width = px; cv.height = Math.round(px * (y1 - y0) / (x1 - x0));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
    head.add(new THREE.Mesh(frontPatch(headGeo, x0 * R, x1 * R, y0 * R, y1 * R, 0.12, 1.0), decalMat(tex, D.colors.skin, shadeOf(D.colors.skin, 0.88), false)));
    const FS = D.face.style, draw = FS ? (g: CanvasRenderingContext2D, p: Pose3) => paintFace(g, FS, resolveFace(p)) : D.face.draw!;
    const keyOf = D.face.key ?? (FS ? (p: Pose3) => faceKey(resolveFace(p)) : (p: Pose3) => [p.expr, p.lid, p.look, p.lookY].map((x) => (typeof x === "number" ? Math.round(x * 20) / 20 : x)).join("|"));
    let last: string | null = null;
    drawFace = (p) => {
      const key = keyOf(p); if (key === last) return; last = key;
      const g = cv.getContext("2d")!, k = cv.width / (x1 - x0);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.setTransform(k, 0, 0, k, -x0 * k, y1 * k); draw(g, p); tex.needsUpdate = true;
    };
  }
  // ---- head FX: camera-facing sprites around the head (not solid: they never touch the ground scan) ----
  const useFx = D.headFx ?? !!D.face?.style, fxSprites: Partial<Record<keyof HeadFx, THREE.Sprite>> = {};
  const placeFx = (p: Pose3) => {
    if (!useFx) return;
    const fx = resolveFx(p);
    for (const k of FX_KEYS) {
      const v = fx[k]; let sp = fxSprites[k];
      if (v <= 0.01) { if (sp) sp.visible = false; continue; }
      if (!sp) { const c = document.createElement("canvas"); c.width = c.height = 512; drawFx(k, c.getContext("2d")!, line);
        const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
        sp = fxSprites[k] = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); head.add(sp); }
      const S = FX_SPOT[k], pop = 0.6 + 0.4 * Math.min(1, v);
      sp.visible = true; sp.position.set(S.x * R, S.y * R - (k === "sweat" ? (v % 1) * 0.35 * R : 0), S.z * R); sp.scale.setScalar(S.size * R * (k === "sweat" ? 1 : pop));
    }
  };
  // ---- limbs, hands, feet ----
  const tube = (m: THREE.Material) => inked(new THREE.BufferGeometry(), m);
  const arms = [tube(sleeve), tube(sleeve)], legs = [tube(pantsM), tube(pantsM)], shins = D.shorts ? [tube(skin), tube(skin)] : [];
  // a round cap on each shoulder: the arm tube is open-ended, and its flat end shows where the arm starts beside the body
  const armCaps = [0, 1].map(() => inked(new THREE.SphereGeometry(B.armR, 12, 8), sleeve));
  const SL = D.sleeves, slR = SL?.r ?? B.armR * 1.25, slM = SL ? toon(SL.color) : top;
  const sleeveT = SL ? [tube(slM), tube(slM)] : [], sleeveCaps = SL ? [0, 1].map(() => inked(new THREE.SphereGeometry(slR, 14, 10), slM)) : [];
  sleeveT.forEach((a) => chest.add(a)); sleeveCaps.forEach((c) => chest.add(c));
  arms.forEach((a) => chest.add(a)); armCaps.forEach((c) => chest.add(c)); legs.forEach((l) => pelvis.add(l)); shins.forEach((l) => pelvis.add(l));
  const hands = [new THREE.Group(), new THREE.Group()], feet = [new THREE.Group(), new THREE.Group()];
  hands.forEach((h) => chest.add(h)); feet.forEach((f, i) => { pelvis.add(f); f.add((D.shoe ?? defaultShoe)(K, i ? 1 : -1)); });
  const handKit = { ...defaultHands, ...(D.hands ?? {}) }, handShape = ["", ""];
  /** widen a tube toward its end (bell sleeves): scales each ring's offset from the curve */
  const flare = (geo: THREE.TubeGeometry, curve: THREE.Curve<THREE.Vector3>, k: number, from: number) => {
    if (k === 1) return geo;
    const pa = geo.attributes.position, n = geo.parameters.tubularSegments, r = geo.parameters.radialSegments, c = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { const u = i / n, f = 1 + (k - 1) * Math.pow(Math.max(0, (u - from) / (1 - from)), 1.6); curve.getPointAt(u, c);
      for (let j = 0; j <= r; j++) { const ix = i * (r + 1) + j; q.fromBufferAttribute(pa, ix).sub(c).multiplyScalar(f).add(c); pa.setXYZ(ix, q.x, q.y, q.z); } }
    geo.computeVertexNormals(); return geo;
  };
  // ---- skirt: a swept surface around the two legs, same topology every pose ----
  const SK = D.skirt, SM = 16, SN = 40;
  let skirtGeo: THREE.BufferGeometry | null = null;
  let hemGeo: THREE.BufferGeometry | null = null; const HEM = 6;
  if (SK) {
    skirtGeo = new THREE.BufferGeometry(); const idx: number[] = [], uv: number[] = [];
    for (let i = 0; i <= SM; i++) for (let j = 0; j <= SN; j++) uv.push(j / SN, 1 - i / SM);
    for (let i = 0; i < SM; i++) for (let j = 0; j < SN; j++) { const a = i * (SN + 1) + j, b = a + SN + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    skirtGeo.setIndex(idx); skirtGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((SM + 1) * (SN + 1) * 3), 3)); skirtGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    let mat: THREE.Material = toon(SK.color);
    if (SK.tex) { const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d")!; g.fillStyle = SK.color; g.fillRect(0, 0, 512, 512); SK.tex(g, 512, 512);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
      mat = new THREE.ShaderMaterial({ vertexShader: toonVS, fragmentShader: toonFS, uniforms: { uBase: { value: new THREE.Color(SK.color) }, uShade: { value: new THREE.Color(shadeOf(SK.color, 0.78)) }, uSun: sunU, uMap: { value: tx }, uUseMap: { value: 1 }, uSoft: { value: soft } } }); }
    pelvis.add(inked(skirtGeo, mat));
    // a lining: without it the open hem of a short skirt shows the ink hull's far wall (a black hole when seated)
    pelvis.add(new THREE.Mesh(skirtGeo, new THREE.MeshBasicMaterial({ color: shadeOf(SK.color, 0.6), side: THREE.BackSide })));
    // an ink line along the hem: the hem is an open edge, not a silhouette, so the hull leaves it bare (and its cut ends showed as spikes at the corners)
    hemGeo = new THREE.BufferGeometry(); const hi: number[] = [];
    for (let j = 0; j < SN; j++) for (let q = 0; q < HEM; q++) { const a0 = j * HEM + q, a1 = j * HEM + (q + 1) % HEM, b0 = a0 + HEM, b1 = a1 + HEM; hi.push(a0, b0, a1, b0, b1, a1); }
    hemGeo.setIndex(hi); for (const nm of ["position", "normal"]) hemGeo.setAttribute(nm, new THREE.Float32BufferAttribute(new Float32Array((SN + 1) * HEM * 3), 3));
    const hem = new THREE.Mesh(hemGeo, toon(line, 1)); hem.frustumCulled = false; pelvis.add(hem);
  }
  /** rebuild the skirt from the hip, knee and ankle of each leg (pelvis space) */
  const placeSkirt = (legPts: THREE.Vector3[][]) => {
    if (!SK || !skirtGeo) return;
    const pa = skirtGeo.attributes.position as THREE.BufferAttribute, len = B.hipY + SK.waist - SK.hem, wR = B.torsoW * 1.08, depth = SK.depth ?? 0.85;
    const at = (pts: THREE.Vector3[], sArc: number) => { // a point sArc metres down a leg polyline (above the hip: straight up)
      if (sArc <= 0) return pts[0].clone().add(new THREE.Vector3(0, -sArc, 0));
      for (let k = 0; k < pts.length - 1; k++) { const d = pts[k].distanceTo(pts[k + 1]); if (sArc <= d || k === pts.length - 2) return pts[k].clone().lerp(pts[k + 1], Math.min(1, sArc / d)); sArc -= d; }
      return pts[pts.length - 1].clone();
    };
    const C: THREE.Vector3[] = [], A: THREE.Vector3[] = [], HS: number[] = [];
    for (let i = 0; i <= SM; i++) { const sArc = -SK.waist + (i / SM) * len, l = at(legPts[0], sArc), r = at(legPts[1], sArc);
      C.push(l.clone().add(r).multiplyScalar(0.5)); A.push(l.clone().sub(r)); }
    const t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, -1, 0);
    for (let i = 0; i <= SM; i++) {
      t.copy(C[Math.min(SM, i + 1)]).sub(C[Math.max(0, i - 1)]); if (t.lengthSq() < 1e-8) t.copy(up); t.normalize();
      t.lerp(up, i < 3 ? 0.8 : 0.45).normalize(); // cloth hangs: rings lean toward vertical, so a seated skirt drapes over the knees
      a.copy(A[i]).addScaledVector(t, -A[i].dot(t)); const half = a.length() / 2; if (half < 1e-4) a.set(1, 0, 0); else a.normalize();
      b.crossVectors(a, t).normalize(); if (b.z < 0 && Math.abs(b.z) > 0.2) { b.negate(); a.negate(); }
      const v = i / SM, base = wR + (SK.flare - wR) * Math.pow(v, 0.85), ra = Math.max(base, half + B.legR * 1.8), rb = Math.max(base * depth, B.legR * 2.2);
      for (let j = 0; j <= SN; j++) { const th = (j / SN) * Math.PI * 2; // j = 0 at the back, SN/2 at the front (b points forward)
        P.copy(C[i]).addScaledVector(a, Math.sin(th) * ra).addScaledVector(b, -Math.cos(th) * rb);
        pa.setXYZ(i * (SN + 1) + j, P.x, P.y, P.z); }
      if (i === SM && hemGeo) { const hp = hemGeo.attributes.position as THREE.BufferAttribute, hn = hemGeo.attributes.normal as THREE.BufferAttribute, hr = world ? inkW * 0.6 : 0.012, o = new THREE.Vector3(); // centred half a line outside the hem, so it also covers the cut end of the skirt's hull
        for (let j = 0; j <= SN; j++) { const th = (j / SN) * Math.PI * 2; o.set(0, 0, 0).addScaledVector(a, Math.sin(th) * ra).addScaledVector(b, -Math.cos(th) * rb); P.copy(C[i]).add(o); o.normalize(); P.addScaledVector(o, hr * 0.8);
          for (let q = 0; q < HEM; q++) { const f = (q / HEM) * Math.PI * 2; const nx = o.x * Math.cos(f) + t.x * Math.sin(f), ny = o.y * Math.cos(f) + t.y * Math.sin(f), nz = o.z * Math.cos(f) + t.z * Math.sin(f);
            hp.setXYZ(j * HEM + q, P.x + nx * hr, P.y + ny * hr, P.z + nz * hr); hn.setXYZ(j * HEM + q, nx, ny, nz); } }
        hp.needsUpdate = hn.needsUpdate = true; }
    }
    pa.needsUpdate = true; skirtGeo.computeVertexNormals(); skirtGeo.computeBoundingSphere();
  };
  // ---- parts (hair, hats, accessories) on sockets ----
  const sockets: Record<Socket, THREE.Object3D> = { root, head, neck, chest, pelvis, handL: hands[0], handR: hands[1] };
  const partObjs: [Part, THREE.Object3D][] = [];
  for (const pt of D.parts ?? []) { const o = pt.build(K); sockets[pt.socket].add(o); partObjs.push([pt, o]); }
  // ---- props ----
  const propGrp = new THREE.Group(); chest.add(propGrp);
  const propKit = { ...PROPS, ...(D.props ?? {}) }; let propKey = "";

  const shoulder = (s: number) => new THREE.Vector3(s * B.shW, B.shY - B.hipY, 0);
  const hipJ = (s: number) => new THREE.Vector3(s * B.hipW, 0, 0);
  const KEYS = [["armL", "legL"], ["armR", "legR"]] as const;
  const placeSpine = (p: Pose3) => {
    root.position.set(p.x ?? 0, p.ground === false ? p.y ?? 0 : 0, p.z ?? 0); root.rotation.set(0, (p.yaw ?? 0) * D2R, 0);
    const sq = p.sq ?? 0;
    body.position.set(0, B.hipY, 0); body.rotation.set((p.pitch ?? 0) * D2R, 0, -(p.roll ?? 0) * D2R); body.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    chest.rotation.set((p.lean ?? 0) * D2R, (p.twist ?? 0) * D2R, -(p.side ?? 0) * D2R, "YXZ");
    neck.rotation.set((p.nod ?? 0) * D2R * 0.25, (p.turn ?? 0) * D2R * 0.3, -(p.tilt ?? 0) * D2R * 0.4, "YXZ");
    head.rotation.set((p.nod ?? 0) * D2R * 0.4, (p.turn ?? 0) * D2R * 0.7, -(p.tilt ?? 0) * D2R * 0.6, "YXZ");
    root.updateMatrixWorld(true);
  };
  /** a target in world space */
  const targetW = (t: Target) => {
    if (typeof t[0] === "number") return root.localToWorld(v3(t as V3));
    const [lm, x, y, z] = t as [Landmark, number, number, number];
    if (lm === "head") return head.localToWorld(new THREE.Vector3(x * R, y * R, z * R));
    if (lm === "chest") return chest.localToWorld(new THREE.Vector3(x * B.torsoW, B.shY - B.hipY + y * B.torsoW, z * B.torsoW));
    if (lm === "hip") return pelvis.localToWorld(new THREE.Vector3(x * B.torsoW, y * B.torsoW, z * B.torsoW));
    return root.localToWorld(new THREE.Vector3(x * B.hipY, y * B.hipY, z * B.hipY));
  };
  const chains = (p: Pose3) => {
    placeSpine(p);
    return [-1, 1].map((s, i) => {
      const out = {} as Record<"arm" | "leg", { d: THREE.Vector3; d2: THREE.Vector3; st: number }>;
      for (const part of ["arm", "leg"] as const) {
        const key = KEYS[i][part === "arm" ? 0 : 1], L: Limb3 = { ...(part === "arm" ? REST_ARM : REST_LEG), ...(p[key] ?? {}) };
        const space = part === "arm" ? chest : pelvis, j = part === "arm" ? shoulder(s) : hipJ(s);
        const l1 = part === "arm" ? B.upArm : B.thigh, l2 = part === "arm" ? B.foreArm : B.shin;
        if (L.to) {
          const t = space.worldToLocal(targetW(L.to));
          const pole = L.pole ? v3(L.pole).multiply(new THREE.Vector3(1, 1, 1)) : part === "arm" ? new THREE.Vector3(s * 0.6, -0.7, -0.4) : new THREE.Vector3(0, 0, 1);
          out[part] = ik(j, t, l1, l2, pole);
        } else out[part] = { ...limbDirs(L, s), st: L.stretch ?? 1 };
      }
      return out;
    });
  };
  const tmp = new THREE.Vector3(), inv = new THREE.Matrix4();
  /** lowest point of the solid body in root space (vertex scan, every 3rd vertex) */
  const lowest = () => {
    root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert(); let min = Infinity;
    body.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh || !m.userData.solid || isProp(m)) return;
      const pa = m.geometry.attributes.position; if (!pa) return;
      const M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
      for (let i = 0; i < pa.count; i += 3) { tmp.fromBufferAttribute(pa, i).applyMatrix4(M); if (tmp.y < min) min = tmp.y; }
    });
    return min;
  };
  const isProp = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q === propGrp) return true; return false; };

  const pose = (p: Pose3) => {
    const ch = chains(p), legPts: THREE.Vector3[][] = [[], []];
    [-1, 1].forEach((s, i) => {
      const { arm, leg } = ch[i];
      const S = shoulder(s), E = S.clone().addScaledVector(arm.d, B.upArm * arm.st), H = E.clone().addScaledVector(arm.d2, B.foreArm * arm.st);
      const armCurve = new THREE.CatmullRomCurve3([S.clone().addScaledVector(arm.d, -B.armR * 0.6), S, E, H], false, "centripetal");
      armCaps[i].position.copy(S).addScaledVector(arm.d, -B.armR * 0.6);
      if (SL) { // the sleeve follows the first part of the arm curve (its knots sit at u = 1/3 shoulder, 2/3 elbow, 1 wrist)
        const uEnd = 1 / 3 + Math.min(1, SL.len) * (2 / 3), pts = Array.from({ length: 13 }, (_, j) => armCurve.getPoint((uEnd * j) / 12));
        setGeo(sleeveT[i], new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 18, slR, 12, false)); sleeveCaps[i].position.copy(pts[0]);
      }
      setGeo(arms[i], flare(new THREE.TubeGeometry(armCurve, 28, B.armR, 12, false), armCurve, B.sleeveFlare ?? 1, B.sleeveFrom ?? 0.5));
      const hs: Hand = (i ? p.handR : p.handL) ?? "open";
      if (handShape[i] !== hs) { hands[i].clear(); hands[i].add(handKit[hs](K, s)); handShape[i] = hs; }
      hands[i].position.copy(H); hands[i].quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), arm.d2);
      const Hp = hipJ(s), Kn = Hp.clone().addScaledVector(leg.d, B.thigh * leg.st), A = Kn.clone().addScaledVector(leg.d2, B.shin * leg.st), H0 = Hp.clone().add(new THREE.Vector3(0, 0.04, 0));
      if (D.shorts) {
        setGeo(legs[i], new THREE.TubeGeometry(new THREE.CatmullRomCurve3([H0, Hp, Kn.clone().lerp(Hp, 0.15), Kn.clone().addScaledVector(leg.d2, 0.03)], false, "centripetal"), 16, B.legR * 1.12, 12, false));
        setGeo(shins[i], new THREE.TubeGeometry(new THREE.CatmullRomCurve3([Kn.clone().lerp(Hp, 0.2), Kn, A], false, "centripetal"), 16, B.legR * 0.7, 12, false));
      } else setGeo(legs[i], new THREE.TubeGeometry(new THREE.CatmullRomCurve3([H0, Hp, Kn, A], false, "centripetal"), 28, B.legR, 12, false));
      const fa = ((i ? p.footR : p.footL) ?? 0) * D2R, shinPitch = Math.atan2(-leg.d2.z, -leg.d2.y);
      feet[i].position.copy(A).add(new THREE.Vector3(0, -B.ankleUp * 0.35, 0)); feet[i].rotation.set(-shinPitch * 0.7 - fa, s * 0.12, 0, "YXZ");
      legPts[i] = [Hp, Kn, A];
    });
    placeSkirt(legPts);
    // prop
    if ((p.prop ?? "") !== propKey) { propKey = p.prop ?? ""; propGrp.clear(); const def = p.prop ? propKit[p.prop] : undefined; if (def) propGrp.add(def.build(K)); }
    if (p.prop && propKit[p.prop]) {
      const def = propKit[p.prop], HL = hands[0].position, HR = hands[1].position;
      propGrp.position.copy(def.two ? HL.clone().add(HR).multiplyScalar(0.5) : HR); propGrp.position.z += def.dz ?? 0.025;
    }
    drawFace(p); placeFx(p);
    root.updateMatrixWorld(true); for (const [pt, o] of partObjs) pt.update?.(o, p, K);
    // ground: the lowest solid point touches y = 0, then the lift
    if (p.ground !== false) { root.position.y = 0; root.position.y = (p.y ?? 0) - lowest(); }
  };
  const fk = (p: Pose3): Pose3 => {
    if (![p.armL, p.armR, p.legL, p.legR].some((L) => L?.to)) return p;
    const ch = chains(p), o: Pose3 = { ...p };
    [-1, 1].forEach((s, i) => { for (const part of ["arm", "leg"] as const) { const key = KEYS[i][part === "arm" ? 0 : 1], L = p[key];
      if (L?.to) o[key] = { ...anglesOf(ch[i][part].d, ch[i][part].d2, s, L.az ?? 0), stretch: ch[i][part].st }; } });
    return o;
  };
  const joints = () => { root.updateMatrixWorld(true); const w = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
    return { handL: w(hands[0]), handR: w(hands[1]), footL: w(feet[0]), footR: w(feet[1]), head: w(head), chest: w(neck) }; };
  pose({});
  return { design: D, root, pose, fk, joints, sockets };
};

// ---------------- mixing ----------------
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const NUM = ["x", "y", "z", "yaw", "pitch", "roll", "sq", "lean", "side", "twist", "nod", "tilt", "turn", "footL", "footR", "lid", "look", "lookY", "hairSway", "hairLift"] as const;
/** blend two poses (t may overshoot past 1 for a settle). Pass the character so IK limbs blend as angles */
export const mix3 = (a0: Pose3, b0: Pose3, t: number, ch?: Character): Pose3 => {
  const a = ch ? ch.fk(a0) : a0, b = ch ? ch.fk(b0) : b0, o: Pose3 = {};
  for (const k of NUM) if (a[k] !== undefined || b[k] !== undefined) (o as any)[k] = lerp(a[k] ?? 0, b[k] ?? 0, t);
  for (const k of ["armL", "armR", "legL", "legR"] as const) {
    const R0 = k.startsWith("arm") ? REST_ARM : REST_LEG, A = { ...R0, ...(a[k] ?? {}) }, Bm = { ...R0, ...(b[k] ?? {}) };
    if (A.to && Bm.to && A.to.length === Bm.to.length && A.to[0] === Bm.to[0]) { o[k] = { ...Bm, to: A.to.map((x, i) => (typeof x === "number" ? lerp(x, Bm.to![i] as number, t) : x)) as Target }; continue; }
    if (A.to || Bm.to) { o[k] = t < 0.5 ? A : Bm; continue; } // shortcut: IK vs angles without a character snaps at 0.5; pass ch to blend
    o[k] = { raise: lerp(A.raise!, Bm.raise!, t), az: lerp(A.az!, Bm.az!, t), bend: lerp(A.bend!, Bm.bend!, t), roll: lerp(A.roll!, Bm.roll!, t), stretch: lerp(A.stretch ?? 1, Bm.stretch ?? 1, t) };
  }
  for (const k of ["handL", "handR", "expr", "prop", "ground"] as const) (o as any)[k] = t < 0.5 ? a[k] : b[k];
  // the face engine: whole face states blend (glyphs snap at 0.5); marked so the lid / look fields are not applied twice
  if (a.expr || b.expr || a.face || b.face || a.fx || b.fx) { o.face = { ...mixFace(resolveFace(a), resolveFace(b), t), __mixed: true } as any; o.fx = mixFx(resolveFx(a), resolveFx(b), t); }
  return o;
};
/** stack poses: later ones override only the fields they set */
export const layer3 = (...ps: (Pose3 | undefined)[]): Pose3 => {
  const o: Pose3 = Object.assign({}, ...ps.filter(Boolean)), f = ps.filter((p) => p?.face), x = ps.filter((p) => p?.fx);
  if (f.length > 1) o.face = Object.assign({}, ...f.map((p) => p!.face)); // a talk layer adds its mouth, it does not wipe the emotion
  if (x.length > 1) o.fx = Object.assign({}, ...x.map((p) => p!.fx));
  return o;
};
export const ease3 = {
  inOut: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  out: (t: number) => 1 - (1 - t) ** 3,
  in: (t: number) => t * t * t,
  lin: (t: number) => t,
  /** a thing that drops: slow off the mark, fastest at the end (gravity) */
  fall: (t: number) => t * t,
  /** overshoot then settle: acting beats */
  back: (t: number) => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
};
