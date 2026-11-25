// poses3d.ts: the shared pose library for toon3d characters (any design). Presets come from the Ricks Clips pose study
// (~/Social/reports/research/2026-11-25-ricksclips-poses.md). Limb angles are the same on every body; IK targets are
// landmark-relative; every pose is grounded by the engine, so Pose3.y here only ever means a lift (jumps, runs).
import { Character, Limb3, Pose3, V3, mix3, ease3 } from "./toon3d";

export type Key3 = [number, Pose3 | PoseName3, (keyof typeof ease3)?];
/** keyed action: [time s, pose or preset, ease into it]. e.g. act3([[0, "stand"], [0.4, "facepalm", "back"]], t, ch) */
export const act3 = (keys: Key3[], t: number, ch?: Character): Pose3 => {
  const P = (k: Key3) => (typeof k[1] === "string" ? POSES3[k[1]] : k[1]);
  if (t <= keys[0][0]) return P(keys[0]);
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const u = Math.max(0, Math.min(1, (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
    return mix3(P(keys[i - 1]), P(keys[i]), ease3[keys[i][2] ?? "inOut"](u), ch);
  }
  return P(keys[keys.length - 1]);
};

// ---------------- presets (from the Ricks Clips pose study, reports/research/2026-11-25-ricksclips-poses.md) ----------------
// Targets are written as metres on the reference chibi (1.8 m, head radius 0.324 at 1.458, shoulders 1.028, torso
// half-width 0.207, hips 0.616) and T() turns each into the nearest landmark, so they scale to any body:
// above 1.15 m -> "head" (head radii), 0.75..1.15 -> "chest" (torso half-widths from the shoulder centre), lower -> "hip".
const R0 = 0.324, HY0 = 1.458, SH0 = 1.028, TW0 = 0.207, HIP0 = 0.616;
const A = (raise: number, az = 0, bend = 12, roll = 20, extra: Partial<Limb3> = {}): Limb3 => ({ raise, az, bend, roll, ...extra });
/** a leg: same as A but the knee folds backward by default */
const G = (raise: number, az = 0, bend = 2, roll = 180, extra: Partial<Limb3> = {}): Limb3 => ({ raise, az, bend, roll, ...extra });
const T = (x: number, y: number, z: number, pole?: V3): Limb3 => ({ pole, to:
  y > 1.15 ? ["head", x / R0, (y - HY0) / R0, z / R0] : y >= 0.75 ? ["chest", x / TW0, (y - SH0) / TW0, z / TW0] : ["hip", x / TW0, (y - HIP0) / TW0, z / TW0] });
export const POSES3 = {
  stand: {},
  // ---- arms ----
  wave: { armR: A(150, 10, 40, 90), handR: "open", tilt: -5 },
  handUp: { armR: A(172, 0, 6), handR: "open" },
  point: { armR: A(88, 30, 0), handR: "point", turn: 15 },
  pointFwd: { armR: A(85, 85, 0), handR: "point", lean: 4 },
  pointUp: { armR: A(160, 30, 10), handR: "point", nod: -15 },
  akimbo: { armL: T(-0.2, 0.62, 0.02, [-1, 0, -0.3]), armR: T(0.2, 0.62, 0.02, [1, 0, -0.3]), handL: "fist", handR: "fist" },
  pockets: { armL: T(-0.15, 0.52, 0.06, [-1, 0, -0.5]), armR: T(0.15, 0.52, 0.06, [1, 0, -0.5]), handL: "fist", handR: "fist" },
  crossArms: { armL: T(0.12, 0.92, 0.2, [-1, -0.3, 0.2]), armR: T(-0.12, 0.9, 0.22, [1, -0.3, 0.2]), handL: "fist", handR: "fist" },
  shrug: { armL: A(35, 30, 90, 0), armR: A(35, 30, 90, 0), handL: "flat", handR: "flat", tilt: 10, sq: -0.03 },
  cheer: { armL: A(160, 0, 20, 90), armR: A(160, 0, 20, 90), handL: "fist", handR: "fist", nod: -15, sq: -0.05 },
  flex: { armL: A(90, 0, 120, 90), armR: A(90, 0, 120, 90), handL: "fist", handR: "fist", sq: 0.03 },
  facepalm: { armR: T(0.03, 1.5, 0.32, [1, -0.5, 0]), handR: "flat", nod: 18, lean: 6 },
  headInHands: { armL: T(-0.17, 1.32, 0.24), armR: T(0.17, 1.32, 0.24), handL: "flat", handR: "flat", nod: 20, lean: 10 },
  handsOnHead: { armL: T(-0.22, 1.74, 0.05, [-1, 0.2, -0.3]), armR: T(0.22, 1.74, 0.05, [1, 0.2, -0.3]), handL: "flat", handR: "flat" },
  think: { armR: T(0.05, 1.2, 0.27, [1, -1, 0]), armL: T(0.06, 0.92, 0.22, [-1, -0.5, 0]), handR: "fist", handL: "fist", tilt: 10, turn: 15, nod: -8 },
  salute: { armR: T(0.2, 1.62, 0.27, [1, 0.3, 0]), handR: "flat", lean: -3 },
  clap: { armL: T(-0.015, 1.0, 0.3, [-1, -0.6, 0]), armR: T(0.015, 1.0, 0.3, [1, -0.6, 0]), handL: "flat", handR: "flat" },
  thumbsUp: { armR: A(40, 70, 100, 30), handR: "thumb", tilt: -8 },
  peace: { armR: A(150, 20, 60, 90), handR: "peace", tilt: -10 },
  hold: { armL: T(-0.08, 0.92, 0.26), armR: T(0.08, 0.92, 0.26), handL: "hold", handR: "hold" },
  holdOne: { armR: T(0.14, 0.95, 0.24), handR: "hold" },
  holdUp: { armL: T(-0.16, 1.95, 0.08), armR: T(0.16, 1.95, 0.08), handL: "hold", handR: "hold", nod: -15 },
  carry: { armL: T(-0.19, 0.86, 0.22), armR: T(0.19, 0.86, 0.22), handL: "hold", handR: "hold", lean: -4, sq: 0.03 },
  phone: { armR: T(0.04, 1.02, 0.28), handR: "hold", nod: 22 },
  phoneEar: { armR: T(0.31, 1.42, 0.06, [1, -1, 0]), handR: "hold", tilt: 12 },
  drink: { armR: T(0.02, 1.3, 0.33, [1, -1, 0]), handR: "hold", nod: -18 },
  type: { armL: T(-0.12, 0.8, 0.36), armR: T(0.12, 0.8, 0.36), handL: "flat", handR: "flat", nod: 15, lean: 8 },
  reachOut: { armR: A(85, 70, 0), handR: "open", lean: 10 },
  hug: { armL: A(80, 70, 70, 90), armR: A(80, 70, 70, 90), handL: "open", handR: "open" },
  punch: { armR: A(88, 88, 0), armL: T(-0.08, 1.05, 0.25), handR: "fist", handL: "fist", twist: -20, lean: 8 },
  armsOut: { armL: A(92, 0, 0), armR: A(92, 0, 0), handL: "open", handR: "open" },
  stop: { armR: A(80, 80, 80, 90), handR: "flat", lean: -5 },
  stamp: { armR: T(0.08, 0.88, 0.38), handR: "hold", lean: 14, nod: 15, prop: "stamp" },
  // ---- body ----
  bow: { lean: 40, nod: 15 },
  slump: { lean: 18, nod: 25, tilt: 8, sq: 0.04, armL: A(4, 0, 0), armR: A(4, 0, 0) },
  proud: { nod: -15, sq: -0.04, armL: T(-0.2, 0.62, 0.02, [-1, 0, -0.3]), armR: T(0.2, 0.62, 0.02, [1, 0, -0.3]), handL: "fist", handR: "fist" },
  scared: { sq: 0.1, nod: 10, armL: T(-0.05, 1.12, 0.26), armR: T(0.05, 1.12, 0.26), handL: "fist", handR: "fist", legL: G(8, 0, 10), legR: G(8, 0, 10) },
  crouch: { legL: G(80, 70, 140), legR: G(80, 70, 140), lean: 22, armL: A(40, 80, 50), armR: A(40, 80, 50) },
  kneel: { legL: G(90, 90, 90), legR: G(0, 0, 90, 180), lean: 5 },
  sit: { legL: G(90, 85, 90), legR: G(90, 85, 90), armL: T(-0.15, 0.62, 0.3), armR: T(0.15, 0.62, 0.3) },
  sitFloor: { legL: G(88, 60, 30), legR: G(88, 60, 30), lean: -10, armL: A(30, -50, 10), armR: A(30, -50, 10), handL: "flat", handR: "flat" },
  drive: { legL: G(85, 85, 70), legR: G(85, 85, 70), armL: T(-0.16, 1.02, 0.38), armR: T(0.16, 1.02, 0.38), handL: "fist", handR: "fist", lean: -6 },
  jumpUp: { sq: -0.12, armL: A(165, 0, 10), armR: A(165, 0, 10), legL: G(10, -90, 20), legR: G(10, -90, 20), footL: -30, footR: -30, nod: -15 },
  tuck: { legL: G(95, 90, 130), legR: G(95, 90, 130), armL: A(110, 20, 40), armR: A(110, 20, 40), sq: 0.05 },
  land: { sq: 0.14, legL: G(50, 80, 90), legR: G(50, 80, 90), armL: A(70, 30, 10), armR: A(70, 30, 10), lean: 14 },
  fallBack: { pitch: -35, armL: A(150, 30, 20), armR: A(150, 30, 20), legL: G(50, 90, 30), legR: G(20, 90, 10), nod: -20, expr: "shock" },
  trip: { pitch: 40, armL: A(140, 60, 20), armR: A(140, 60, 20), legL: G(40, -90, 30), legR: G(20, 90, 50), nod: -10, expr: "shock" },
  lie: { pitch: -90, armL: A(15, 0, 0), armR: A(15, 0, 0) },
  lieFront: { pitch: 90, armL: A(170, 0, 0), armR: A(170, 0, 0) },
  tiptoe: { footL: -35, footR: -35, armL: A(60, 60, 110, 90), armR: A(60, 60, 110, 90), lean: 8, nod: -10 },
  peek: { side: 28, lean: 10, tilt: 18, armR: A(60, 70, 60), handR: "flat" },
  dance: { side: -12, tilt: 12, armL: A(150, 0, 40, 90), armR: A(70, 80, 90, 90), legL: G(20, 0, 10), legR: G(30, 80, 60), sq: 0.03 },
  push: { lean: 26, armL: A(85, 85, 15), armR: A(85, 85, 15), handL: "flat", handR: "flat", legL: G(25, -90, 5), legR: G(20, 90, 25) },
  pull: { lean: -22, armL: A(80, 85, 0), armR: A(80, 85, 0), handL: "fist", handR: "fist", legL: G(25, 90, 10), legR: G(20, -90, 10) },
  kick: { lean: -14, legR: G(85, 90, 0), legL: G(0, 0, 5), armL: A(40, -90, 20), armR: A(50, 60, 30) },
  climb: { lean: 10, armR: A(165, 80, 20), armL: A(120, 80, 40), legR: G(70, 90, 100), legL: G(10, -90, 20) },
  workSurface: { lean: 18, nod: 25, armL: T(-0.14, 0.86, 0.38), armR: T(0.14, 0.86, 0.38), handL: "flat", handR: "flat" },
} satisfies Record<string, Pose3>;
export type PoseName3 = keyof typeof POSES3;

// ---------------- cycles (phase 0..1 loops; jump is a one-shot 0..1) ----------------
const sn = (t: number) => Math.sin(t * 2 * Math.PI), cs = (t: number) => Math.cos(t * 2 * Math.PI);
export const cycles3 = {
  /** walk forward (+z in its own frame); stride 1 = normal. Move the root ~0.9 m per cycle at stride 1 */
  walk: (ph: number, k = 1): Pose3 => ({ lean: 4 * k, tilt: -2 * k * sn(ph), twist: -6 * k * sn(ph),
    legL: G(26 * k * Math.abs(sn(ph)), sn(ph) > 0 ? 90 : -90, 32 * k * Math.max(0, -cs(ph)) + 4, 180),
    legR: G(26 * k * Math.abs(sn(ph)), sn(ph) < 0 ? 90 : -90, 32 * k * Math.max(0, cs(ph)) + 4, 180),
    armL: A(10 + 22 * k * Math.abs(sn(ph)), sn(ph) < 0 ? 90 : -90, 20, 0), armR: A(10 + 22 * k * Math.abs(sn(ph)), sn(ph) > 0 ? 90 : -90, 20, 0) }),
  run: (ph: number): Pose3 => ({ y: 0.05 * Math.abs(sn(ph)), lean: 16, nod: -6, twist: -12 * sn(ph),
    legL: G(50 * Math.abs(sn(ph)), sn(ph) > 0 ? 90 : -90, 90 * Math.max(0, -cs(ph)) + 20, 180),
    legR: G(50 * Math.abs(sn(ph)), sn(ph) < 0 ? 90 : -90, 90 * Math.max(0, cs(ph)) + 20, 180),
    armL: A(40 * Math.abs(sn(ph)) + 10, sn(ph) < 0 ? 90 : -90, 95, 0), armR: A(40 * Math.abs(sn(ph)) + 10, sn(ph) > 0 ? 90 : -90, 95, 0), handL: "fist", handR: "fist" }),
  idle: (ph: number): Pose3 => ({ sq: 0.012 * sn(ph), side: 1.5 * sn(ph * 0.5), tilt: 2 * sn(ph * 0.5 + 0.2), turn: 3 * sn(ph * 0.25) }),
  wave: (ph: number): Pose3 => ({ armR: A(150, 10, 40 + 30 * sn(ph), 90), handR: "open", tilt: -5 }),
  talk: (ph: number): Pose3 => ({ armL: A(30 + 15 * Math.max(0, sn(ph)), 60, 80, 90), armR: A(30 + 15 * Math.max(0, -sn(ph)), 60, 80, 90), handL: "flat", handR: "flat", tilt: 4 * sn(ph), nod: -4 * sn(ph * 2),
    face: { mouthOpen: 0.12 + 0.3 * Math.abs(sn(ph * 3)) } }), // the mouth flaps over any emotion (layer3 merges face)
  cheer: (ph: number): Pose3 => ({ ...POSES3.cheer, y: 0.12 * Math.abs(sn(ph)), armL: A(160 + 10 * sn(ph * 2), 0, 20, 90), armR: A(160 - 10 * sn(ph * 2), 0, 20, 90) }),
  laugh: (ph: number): Pose3 => ({ lean: 10 + 8 * Math.abs(sn(ph * 2)), nod: -10 + 10 * Math.abs(sn(ph * 2)), sq: 0.03 * sn(ph * 2), armL: T(-0.1, 0.8, 0.22), armR: T(0.1, 0.8, 0.22), handL: "fist", handR: "fist", expr: "grin" }),
  shiver: (ph: number): Pose3 => ({ ...POSES3.scared, x: 0.006 * sn(ph * 6) }),
  nodYes: (ph: number): Pose3 => ({ nod: 18 * Math.max(0, sn(ph * 2)) }),
  shakeNo: (ph: number): Pose3 => ({ turn: 30 * sn(ph * 2) }),
  type: (ph: number): Pose3 => ({ ...POSES3.type, armL: T(-0.12, 0.8 + 0.03 * Math.max(0, sn(ph * 2)), 0.36), armR: T(0.12, 0.8 + 0.03 * Math.max(0, -sn(ph * 2)), 0.36) }),
  jump: (t: number, ch?: Character): Pose3 => {
    const p = act3([[0, "stand"], [0.18, "crouch", "out"], [0.32, "jumpUp", "out"], [0.6, "tuck"], [0.8, "jumpUp"], [0.88, "land", "in"], [1, "stand", "back"]], t, ch);
    return { ...p, y: (t > 0.3 && t < 0.86 ? 0.6 * Math.sin(((t - 0.3) / 0.56) * Math.PI) : 0) };
  },
};
