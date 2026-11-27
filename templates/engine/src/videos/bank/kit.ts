// The shared toolkit every scene module builds on (SHARED, lead-owned: scene owners import it, never edit it).
// Pure helpers only: timeline constants, the room origins, camera keys, tag keyframes and the Owner contract.
// It imports nothing at run time, so any module can use it without import cycles.
import type * as THREE from "three";
import type { Person, Stage, CamInfo } from "./cast";

export const FPS = 30;
export const D0 = 6.0; // the old town's ground level (m)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
/** reference camera ease: symmetric smootherstep */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
/** smooth 0..1 between frames a and b */
export const sm = (f: number, a: number, b: number) => smooth((f - a) / (b - a));

// ---------------- rooms ----------------
/** room floors sit 0.5 m above the town's ground level so the terrain never pokes through */
export const FLOOR_Y = D0 + 0.5;
/** one closed room per set, ~300 m apart (origin = centre of the floor; build toward -z for the back wall, the camera
 *  side is +z). The street owner has two rooms (street + train). */
export const ROOMS: Record<"example", V3> = {
  example: [0, FLOOR_Y, -320], // the example owner's room (scenes/example_set.ts)
  // a film adds one origin per set, ~300 m apart, e.g. office: [300, FLOOR_Y, -320]; outdoor sets further out
};
/** a point relative to a room origin: dy = metres above that room's floor */
export const P = (o: V3, dx: number, dy: number, dz: number): V3 => [o[0] + dx, o[1] + dy, o[2] + dz];

// ---------------- legacy town lots (build.ts still carves these; nothing is staged there) ----------------
export const VAULT: V3 = [-21, D0, -54];
export const BAKERY: V3 = [-48, D0, -36.5];
export const TELLER: V3 = [24, D0, -36.5];
export const TOWER: V3 = [44, D0, 66];
export const WATCH: V3 = [-5.75, D0 + 4.55, 74.5];

// ---------------- camera ----------------
// Grammar: every move is a symmetric smootherstep glide of 18-40 f; a reframe bigger than about half a frame width or
// 40 % zoom is a hard cut on its key frame. Holds push in 0.15-0.35 %/f, ~0.6 %/f on punch words. Rolls 0.02-0.04 rad.
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type CamShot = Partial<Cam> & { pos: V3; look: V3 };
/** camera key: from frame f the camera glides (dur f, default 24) or cuts to s(f). fov = three.js vertical degrees (the frame is 9:16, so the horizontal field is far narrower). */
export type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => CamShot };
/** push-in factor since f0: the subject grows ~rate per frame; `punch` raises it (with 8 f soft edges) for the first n frames */
export const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** dolly push: camera slides toward the look point by factor k */
export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): CamShot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** zoom push (camera stays put): tan(fov/2) shrinks by k */
export const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): CamShot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
/** shot sizes for frame(): [the part of the subject framed, from the top of the head down, as a share of its height; the share of the frame height that part fills] */
export type Size = "ECU" | "CU" | "MCU" | "MS" | "FS" | "WS" | "EWS";
// worked out for a 3.5-head character (head 0.5 m of 1.75) in 9:16: frame heights of about 0.3, 1.0, 1.3, 1.55 and 2.4 m, then the place
export const SIZES: Record<Size, [number, number]> = { ECU: [0.14, 0.8], CU: [0.29, 0.5], MCU: [0.45, 0.6], MS: [0.62, 0.7], FS: [1, 0.72], WS: [1, 0.36], EWS: [1, 0.15] };
/** a subject for frame(): the feet point, the height in metres (a 3.5-head adult stands 1.75; sitting on the floor about 1.0) and the width */
export type Subj = { p: V3; h?: number; w?: number };
/** frame subjects by shot size instead of typing a camera position (2026-11-27; the idea is from an outside kit, the code is ours).
 *  The camera sits az degrees round from +z (0 = in front, looking -z; + = toward +x) and el degrees up, at the distance that makes the
 *  framed part fill its share of the frame. sx / sy place the subject on screen (-1..1 of the half frame, + = right / up); push grows it
 *  (1.1 = 10 % bigger). Several subjects: the box of their framed parts is fitted, in height and in the 9:16 width (an ECU of one subject
 *  skips the width fit: it crops the head on purpose). The camera never goes lower than 0.12 m above the first subject's feet. Call it inside a key's
 *  s(f) with the subjects' positions at f, so the camera follows them: s: (f) => frame([{ p: at("dave", f) }], "MS", { az: 30, el: 6 }). */
export const frame = (subs: Subj[], size: Size, o: { az?: number; el?: number; fov?: number; sx?: number; sy?: number; push?: number; roll?: number } = {}): CamShot => {
  const [part, fill] = SIZES[size], fov = o.fov ?? 40, T = Math.tan((fov * Math.PI) / 360), az = ((o.az ?? 0) * Math.PI) / 180, el = ((o.el ?? 0) * Math.PI) / 180;
  const dir: V3 = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)]; // from the subject to the camera
  const right: V3 = [Math.cos(az), 0, -Math.sin(az)], up: V3 = [-Math.sin(az) * Math.sin(el), Math.cos(el), -Math.cos(az) * Math.sin(el)];
  const C = subs[0].p, dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const s of subs) { const h = s.h ?? 1.75, w = (s.w ?? 0.5) / 2;
    for (const y of [h, h - part * h]) for (const k of [-w, w]) { const d: V3 = [s.p[0] - C[0] + right[0] * k, s.p[1] - C[1] + y, s.p[2] - C[2] + right[2] * k], x = dot(d, right), yy = dot(d, up), zz = dot(d, dir);
      z0 = Math.min(z0, zz); z1 = Math.max(z1, zz); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); } }
  const fitW = size === "ECU" && subs.length === 1 ? 0 : (x1 - x0) / (2 * T * (9 / 16) * 0.9);
  const d = Math.max((y1 - y0) / (2 * T * fill), fitW) / (o.push ?? 1);
  const cx = (x0 + x1) / 2 - (o.sx ?? 0) * d * T * (9 / 16), cy = (y0 + y1) / 2 - (o.sy ?? 0) * d * T;
  const cz = (z0 + z1) / 2; // aim at the middle of the framed part in depth too, or a raised camera sits too close
  const look: V3 = [C[0] + right[0] * cx + up[0] * cy + dir[0] * cz, C[1] + up[1] * cy + dir[1] * cz, C[2] + right[2] * cx + up[2] * cy + dir[2] * cz];
  return { pos: [look[0] + dir[0] * d, Math.max(look[1] + dir[1] * d, C[1] + 0.12), look[2] + dir[2] * d], look, fov, roll: o.roll ?? 0 };
};
/** placeholder framing: a slow push on the room's line-up from 5 m back */
export const holdCam = (o: V3, a: number): Key[] => [{ f: a, s: (f) => dolly(P(o, 0, 1.6, 5), P(o, 0, 1.25, -1), pushK(f, a, 0.0012), { fov: 40 }) }];
/** a placeholder shot of room o: [a, b) in light, the holdCam framing, an 8 f crossfade in (place/time change) */
export const holdShot = (key: string, scene: number, a: number, b: number, light: string, o: V3, xfade = 8): ShotSpec => ({ key, scene, a, b, light, cams: holdCam(o, a), xfade });

// ---------------- lens ----------------
/** cInf = blur-disc radius in px (1080 short side) for things at infinity; 0 = all sharp. focus = world point (else look).
 *  Frames are absolute film frames; the lead merges every owner's list by frame. */
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3; /** look B world sharpen for this shot (default 2.4; lower on already-busy close-ups) */ sharp?: number; /** sharpen the card layer too (globe, cork board): only for shots with no characters (their ink would halo) */ sharpAll?: boolean };

// ---------------- balance tags ----------------
/** v = keyframes {f, v, dur?}: from frame f the value ticks from the previous value to v over dur frames (default 14),
 *  ending exactly on v. dim = keyframes {f, d} (0 = full, 1 = gone), eased over 8 f. punch = frames where the tag pops.
 *  All frames are absolute film frames. */
export type TagKey = { f: number; v: number; dur?: number };
export type TagDef = { v: TagKey[]; dim?: { f: number; d: number }[]; punch?: number[] };
/** a change that ENDS on its word frame (SHOTLIST: "a change ticks and ends on its word") */
export const tick = (word: number, v: number, dur = 14): TagKey => ({ f: word - dur, v, dur });
/** a value already in place before a scene starts (no tick on screen): set it at any frame between scenes */
export const set = (f: number, v: number): TagKey => ({ f, v, dur: 1 });
const easeT = (u: number) => 1 - (1 - clamp01(u)) ** 3;
/** the balance shown at frame f (whole dollars; a change ticks and lands exactly on the target) */
export const tagValue = (d: TagDef, f: number) => {
  let v = d.v[0].v;
  for (let i = 1; i < d.v.length; i++) {
    const k = d.v[i];
    if (f < k.f) break;
    const u = (f - k.f) / (k.dur ?? 14), dv = k.v - v;
    // big changes roll with an ease-out; small ones (a coffee) step one unit at a time, landing on the last frame
    v = u >= 1 ? k.v : Math.abs(dv) <= 50 ? v + Math.trunc(dv * clamp01(u)) : Math.round(v + dv * easeT(u));
  }
  return v;
};
export const tagDim = (d: TagDef, f: number) => {
  const ks = d.dim ?? [{ f: 0, d: 0 }];
  let v = ks[0].d;
  for (let i = 1; i < ks.length; i++) { if (f < ks[i].f) break; v = v + (ks[i].d - v) * smooth((f - ks[i].f) / 8); }
  return v;
};
/** pop scale: +22 % at the punch frame, settling over ~10 f with one small overshoot */
export const tagPunch = (d: TagDef, f: number) => {
  let k = 0;
  for (const p of d.punch ?? []) { const x = f - (p - 2); if (x >= 0 && x < 16) k = Math.max(k, Math.sin((x / 16) * Math.PI) * Math.exp(-x / 7) * 1.4); }
  return 1 + 0.22 * Math.min(1, k);
};

// ---------------- the owner contract ----------------
export type SetUpdate = (key: string, f: number, cam: THREE.PerspectiveCamera) => void;
/** one shot: absolute frames [a, b), a light preset name (built-in or registerLight()), camera keys (absolute frames).
 *  key = unique inside its owner. xfade = frames of crossfade INTO this shot (8 at place/time changes, else none). */
export type ShotSpec = { key: string; scene: number; a: number; b: number; light: string; cams: Key[]; xfade?: number; sunAz?: number; sunEl?: number;
  /** life layer (story.ts life()): arc = the slow orbit across the whole shot in degrees (0 = locked off; default from the shot's length).
   *  reframe = the frame the one mid-shot reframe is centred on, a beat or a word (default: mid shot; false = none) */
  arc?: number; reframe?: number | false };
/** everything one set owner provides. The lead's story.ts concatenates every owner's shots (sorted by frame), merges
 *  DOF and kicks, calls every build() once and dispatches people/props/update to the owner of the current shot. */
export type Owner = {
  name: string;
  shots: ShotSpec[];
  dof: Dof[];
  /** balance tags by person key (the `key` of the Person records people() returns) */
  tags: Record<string, TagDef>;
  /** impact kicks [seconds, strength]: 7-frame camera shakes */
  kicks?: [number, number][];
  /** build the set(s) into root once (world space: use your ROOMS origin). Each crossfade layer has its own world, so
   *  keep per-build state in the closure you return: it poses your animated set pieces for your shot `key` at frame f
   *  (pure function of key + f; called only while one of your shots is on screen). */
  build: (root: THREE.Object3D) => SetUpdate | void;
  /** everyone with a face in shot `key` at frame f: where they stand and what they do (pure) */
  people: (key: string, f: number) => Person[];
  /** extra unlit cards (inserts, phone screens, effects) drawn with the Pen API into out.fx */
  props?: (key: string, f: number, out: Stage, cam: CamInfo) => void;
};
