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

// ---------------- cycles (phase in turns: 0..1 is one loop, never radians; jump is a one-shot 0..1) ----------------
const sn = (t: number) => Math.sin(t * 2 * Math.PI), cs = (t: number) => Math.cos(t * 2 * Math.PI);
/** metres the root must move in one walk cycle, so the planted foot does not slide: 1.2 hip heights at stride 1
 *  (adult 0.88 m, kid 0.61 m). Drive the walk by distance: cycles3.walk(dist / strideOf(ch)) */
/** the foot pitch that keeps a foot level: the engine tips a foot with its shin, this cancels it (the same knee-forward solve
 *  as the engine's IK). z = ankle ahead of the hip, dy = hip height over the ankle, l1 / l2 = thigh and shin, all in hip heights */
const flat = (z: number, dy: number, l1: number, l2: number) => {
  const d = Math.min(Math.hypot(z, dy), (l1 + l2) * 0.999), th = Math.atan2(z, dy) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return -0.7 * Math.atan2(-(z - l1 * Math.sin(th)), -(l1 * Math.cos(th) - dy)) * 180 / Math.PI;
};
export const strideOf = (ch?: Character, k = 1) => 1.2 * k * (ch?.design.body.hipY ?? 0.73);
export const cycles3 = {
  /** walk forward (+z in its own frame). ph is in turns (0..1 = one cycle, two steps), not radians; k = stride scale;
   *  pass the character for its exact leg length (without it an adult's is assumed).
   *  Feet are IK targets in hip heights from the root: a foot on the ground moves back at exactly the walking speed, so it
   *  stays planted when the root moves strideOf(ch, k) metres per cycle. The hips ride an arc over the standing leg, which
   *  stays almost straight (the engine grounds the lower foot, so the body bobs), and the body rocks over that leg */
  walk: (ph: number, k = 1, ch?: Character): Pose3 => {
    const B = ch?.design.body, r = 0.993 * (B ? (B.thigh + B.shin) / B.hipY : 0.956), w = 1.15 * (B ? B.hipW / B.hipY : 0.096);
    const S = 1.2 * k, D = 0.54, a = 0.5 * D * S; // stride; D = share of the cycle a foot is down; a = how far ahead it lands
    const q = ((((ph - D / 2 + 0.25) % 0.5) + 0.5) % 0.5) - 0.25, h = Math.sqrt(Math.max(0.1, r * r - S * q * S * q)); // hip height over the ankle
    const l1 = B ? B.thigh / B.hipY : 0.479, l2 = B ? B.shin / B.hipY : 0.477;
    const leg = (p: number): [number, number, number] => { p -= Math.floor(p); // p = 0 when this foot lands -> [ankle y, ankle z, foot pitch]
      let z = a - S * p, up = 0, toe = 0;
      if (p >= D) { const u = (p - D) / (1 - D), m = -S * (1 - D), u2 = u * u, u3 = u2 * u; // the swing leaves and lands at the ground's speed, so the foot never snaps
        z = (2 * u3 - 3 * u2 + 1) * -a + (u3 - 2 * u2 + u) * m + (-2 * u3 + 3 * u2) * a + (u3 - u2) * m; up = 0.15 * k * Math.sin(Math.PI * u); toe = -20 * Math.sin(2 * Math.PI * u); } // toes trail after the push, lift before the landing
      return [1 - (h - up), z, toe + flat(z, h - up, l1, l2)]; };
    const arm = (sw: number): Limb3 => ({ raise: Math.hypot(sw, 7), az: Math.atan2(sw, 7) * 180 / Math.PI, bend: 16 + 0.5 * Math.max(0, sw), roll: 10 }); // sw = swing forward (deg); 7 = held a little off the body
    const rock = -3.5 * k * sn(ph - D / 2 + 0.25); // over the standing leg
    const L = leg(ph), R = leg(ph + 0.5);
    return { lean: 3 + 2 * k, twist: -7 * k * cs(ph), roll: rock, tilt: -0.5 * rock, legL: { to: ["root", -w, L[0], L[1]] }, legR: { to: ["root", w, R[0], R[1]] }, footL: L[2], footR: R[2],
      armL: arm(-26 * k * cs(ph)), armR: arm(26 * k * cs(ph)) };
  },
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

// ---------------- moves: one-shots in seconds (a walk in, the trip, the reaction, the settle) ----------------
// act3 moves the whole body on one clock, which reads as a puppet. A move gives every part its own track: the hips drop
// first, the torso follows, the head stays level a beat late and the arms are the last to come to rest. The feet are
// planted in the world while the root travels, so nothing slides. Timing: the fall study of 2026-11-26 (toon3d.md "Moves").
type Ez = keyof typeof ease3;
type Tk = [number, number, Ez?][];
/** a keyed number: [[time s, value, ease into it], ...]; held before the first key and after the last */
const tk = (k: Tk, t: number) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * ease3[k[i][2] ?? "inOut"]((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};
type Lk = [number, [raise: number, az: number, bend: number, roll: number], Ez?][];
/** a keyed limb, as angles */
const lk = (k: Lk, t: number): Limb3 => { const c = (i: number) => tk(k.map(([a, v, e]) => [a, v[i], e]) as Tk, t); return { raise: c(0), az: c(1), bend: c(2), roll: c(3) }; };
const ang = (L?: Limb3): [number, number, number, number] => [L?.raise ?? 10, L?.az ?? 0, L?.bend ?? 12, L?.roll ?? 20];
type Step = [lift: number, land: number, z: number, x: number, h?: number];
/** one foot over the ground (metres, in the move's own frame): it stays put until a step carries it on. Returns [z, x, height] */
const foot = (z0: number, x0: number, steps: Step[], t: number): [number, number, number] => {
  let z = z0, x = x0;
  for (const [a, b, zb, xb, h = 0.06] of steps) {
    if (t <= a) break;
    if (t < b) { const u = (t - a) / (b - a), e = u * u * (3 - 2 * u); return [z + (zb - z) * e, x + (xb - x) * e, h * Math.sin(Math.PI * u)]; }
    z = zb; x = xb;
  }
  return [z, x, 0];
};
/** both legs as IK feet. go = metres the root has travelled (o.gx = metres it has shifted sideways: the pose's own x), H = hip height over the ankles (hip heights), a foot = [z, x, height]
 *  in metres. A foot on the ground (height 0) carries the body: the hips never rise out of its reach. A foot in the air, or one
 *  marked trailing, is lifted until the leg reaches it, toes down, so a leg left behind rides up on its toe and never stretches */
const legs = (ch: Character, go: number, H: number, fL: [number, number, number], fR: [number, number, number], o: { toeL?: number; toeR?: number; trailL?: boolean; trailR?: boolean; gx?: number } = {}): Pose3 => {
  const B = ch.design.body, hy = B.hipY, l1 = B.thigh / hy, l2 = B.shin / hy, r = 0.993 * (l1 + l2), jw = B.hipW / hy;
  const rel = (f: [number, number, number], s: number) => { const z = (f[0] - go) / hy, x = (f[1] - (o.gx ?? 0)) / hy; /* a planted foot stays put when the hips shift sideways too */ return { z, x, up: f[2] / hy, reach: Math.sqrt(Math.max(0.01, r * r - z * z - (x - s * jw) ** 2)) }; };
  const a = rel(fL, -1), b = rel(fR, 1), sup = [a.up <= 0 && !o.trailL, b.up <= 0 && !o.trailR];
  const h = Math.min(H, sup[0] ? a.reach : 9, sup[1] ? b.reach : 9);
  const leg = (f: typeof a, s: number, toe: number): [Limb3, number] => { const up = Math.max(f.up, h - f.reach), tip = up - f.up; // tip = how far the heel had to rise
    return [{ to: ["root", f.x, 1 - h + up, f.z] }, toe - Math.min(70, tip * 260) + flat(f.z, h - up, l1, l2)]; };
  const [legL, footL] = leg(a, -1, o.toeL ?? 0), [legR, footR] = leg(b, 1, o.toeR ?? 0);
  return { legL, legR, footL, footR };
};
/** walk phase of the trip: the left foot has just left the ground behind, low, and catches. The right foot is planted ahead */
const TRIP = 0.6;
const tripAt = (ch: Character) => {
  const hy = ch.design.body.hipY, w = cycles3.walk(TRIP, 1, ch), L = w.legL!.to as [string, number, number, number], R = w.legR!.to as [string, number, number, number];
  const B = ch.design.body, toe = w.footL! - flat(L[3], 1 - L[2], B.thigh / hy, B.shin / hy); // the caught foot's own toe pitch: the walk's footL carries the flat-foot term, which legs() adds again
  return { w, hy, toe, H0: 1 - R[2], zL: L[3] * hy, zR: R[3] * hy, upL: (L[2] - R[2]) * hy, wx: R[1] * hy, stand: 1.75 * ch.design.body.hipW, sc: hy / 0.73 }; // sc: step sizes below are metres on the adult, scaled to the leg
};
const walkIn = (t: number, ch: Character, v: number): Pose3 => ({ ...cycles3.walk(TRIP + (v * t) / strideOf(ch), 1, ch), z: v * t });
/** root travel that leaves at speed v and stops after `end` metres at time T */
const brake = (t: number, v: number, end: number, T: number) => (t >= T ? end : end * (1 - (1 - t / T) ** Math.max(1, (v * T) / end)));
/** a sway that dies out: amp at its first peak, f swings a second, from t0 */
const sway = (t: number, t0: number, amp: number, f = 1.7, damp = 3.2) => (t < t0 ? 0 : amp * Math.exp(-damp * (t - t0)) * Math.sin(2 * Math.PI * f * (t - t0)));

/** One-shot moves. t = seconds from the trip (negative = still walking in), ch = the character, v = walking speed in m/s.
 *  The pose's z is the distance travelled in the character's own frame: put it in the world with place3(pose, yaw, x, z).
 *  Each ends in a pose that holds (standing, on one knee, lying). Faces are left to the acting layer (layer3 an emotion on top) */
export const moves3 = {
  /** stumble and save (1.7 s): the foot catches, the body pitches, two fast catching steps, arms windmill, back upright, settle */
  stumble: (t: number, ch: Character, v = 1.1): Pose3 => {
    if (t < 0) return walkIn(t, ch, v);
    const o = tripAt(ch), w = o.w, D = 0.43 * v, go = brake(t, v, D, 0.85); // each catching step lands about under the chest, which is ahead of the hips while it leans
    const L = foot(o.zL, -o.wx, [[0.09, 0.27, D - 0.07 * o.sc, -o.wx - 0.1 * o.sc, 0.07 * o.sc], [0.52, 0.66, D, -o.stand, 0.04 * o.sc]], t), R = foot(o.zR, o.wx, [[0.3, 0.45, D, o.wx + 0.07 * o.sc, 0.05 * o.sc], [0.84, 0.97, D, o.stand, 0.035 * o.sc]], t);
    if (t < 0.09) L[2] = o.upL * (1 - t / 0.09); // the caught foot is knocked down and held
    const H = tk([[0, o.H0], [0.12, o.H0 - 0.025], [0.33, o.H0 - 0.105, "out"], [0.6, o.H0 - 0.06], [0.98, 0.96]], t);
    const lean = tk([[0, w.lean!], [0.1, 12, "out"], [0.32, 21, "out"], [0.58, 13], [0.92, 0], [1.2, 0]], t) - sway(t, 0.92, 3.5);
    const leanLate = tk([[0, w.lean!], [0.1, 12, "out"], [0.32, 21, "out"], [0.58, 13], [0.92, 0]], t - 0.07) - sway(t - 0.07, 0.92, 3.5), base = tk([[0, w.lean!], [0.9, 0]], t);
    const roll = tk([[0, w.roll!], [0.2, 2], [0.36, -6, "out"], [0.52, 4], [0.75, -1.5], [1.05, 0]], t) + sway(t, 0.9, 2, 1.5, 3.5); // a small side wobble as it settles: from the front the lean is hidden
    const gx = o.sc * tk([[0, 0], [0.36, -0.035], [0.55, 0.02], [0.95, 0]], t);
    return { ...legs(ch, go, H, L, R, { gx, trailL: t < 0.09, toeL: tk([[0, o.toe], [0.07, -25], [0.13, -20], [0.2, 10], [0.27, 0]], t) }), z: go,
      x: gx, lean, roll, tilt: -0.6 * roll, nod: -0.8 * (leanLate - base),
      twist: tk([[0, w.twist!], [0.27, -13, "out"], [0.46, 9], [0.7, -3], [1.0, 0]], t), sq: tk([[0, 0], [0.33, 0.035], [0.6, 0], [0.98, -0.02, "out"], [1.25, 0]], t),
      armL: lk([[0, ang(w.armL)], [0.16, [42, 70, 95, 40], "out"], [0.36, [62, -35, 18, 0], "out"], [0.6, [58, 55, 75, -10]], [0.8, [46, 14, 42, 0]], [1.0, [34, 24, 50, 6]], [1.32, [13, 4, 20, 16]], [1.6, [10, 0, 12, 20]]], t),
      armR: lk([[0, ang(w.armR)], [0.16, [50, 15, 20, 0], "out"], [0.36, [40, 80, 105, 50], "out"], [0.6, [48, -10, 22, 0]], [0.78, [38, 20, 40, 5]], [0.98, [22, 2, 20, 14]], [1.25, [10, 0, 12, 20]]], t),
      hairLift: tk([[0, 0], [0.3, 0.5], [0.95, 0]], t) };
  },
  /** down on one knee (1.8 s): the caught foot stays caught and drags, the free foot hops ahead, the hips sink, the knee lands, the torso rocks and settles */
  kneeFall: (t: number, ch: Character, v = 1.1): Pose3 => {
    if (t < 0) return walkIn(t, ch, v);
    const o = tripAt(ch), w = o.w, B = ch.design.body, zK = o.zL + 0.19 * o.sc, D = zK + 0.985 * B.shin, go = brake(t, v, D, 0.72);
    const L: [number, number, number] = [tk([[0, o.zL], [0.5, zK, "out"]], t), -o.wx - o.sc * tk([[0, 0], [0.5, 0.02]], t), tk([[0, o.upL], [0.09, 0], [0.55, 0], [0.9, 0.035 * o.sc]], t)];
    const R = foot(o.zR, o.wx, [[0.22, 0.42, D + 0.95 * B.thigh, o.wx + 0.06 * o.sc, 0.08 * o.sc]], t);
    const Hk = (B.thigh - 0.012) / o.hy; // hips one thigh over the ground: the knee sits on it
    const H = tk([[0, o.H0], [0.2, o.H0 - 0.05], [0.44, o.H0 - 0.15, "out"], [0.6, o.H0 - 0.19], [0.88, Hk, "fall"], [0.94, Hk - 0.02, "out"], [1.15, Hk]], t);
    const lean = tk([[0, w.lean!], [0.12, 11, "out"], [0.4, 9], [0.6, 12], [0.88, 8], [1.02, 15, "out"], [1.45, 2], [1.8, 4]], t);
    const leanLate = tk([[0, w.lean!], [0.12, 11, "out"], [0.4, 9], [0.6, 12], [0.88, 8], [1.02, 15, "out"], [1.45, 2], [1.8, 4]], t - 0.07);
    const roll = tk([[0, w.roll!], [0.2, 3], [0.44, 5, "out"], [0.7, 2], [0.9, -3], [1.2, 0]], t);
    const fight = tk([[0.25, 0], [0.4, 1], [0.75, 1], [0.92, 0]], t) * Math.sin(2 * Math.PI * 2.6 * (t - 0.25)); // the hang before the knee goes: arms and torso keep working, nothing holds still
    const wob = (L: Limb3, k: number): Limb3 => ({ ...L, raise: L.raise! + 9 * k * fight, az: L.az! + 14 * k * fight });
    const gx = o.sc * tk([[0, 0], [0.44, 0.03], [0.9, -0.01], [1.3, 0]], t);
    return { ...legs(ch, go, H, L, R, { gx, trailL: true, toeL: tk([[0, o.toe], [0.12, 0]], t), toeR: tk([[0.3, 0], [0.4, 12], [0.48, 0]], t) }), z: go,
      x: gx, lean: lean + 2.5 * fight, roll: roll - 2 * fight, tilt: -0.6 * roll, nod: -0.8 * (leanLate - w.lean!) + sway(t, 0.9, 5, 2.2, 5),
      twist: tk([[0, w.twist!], [0.42, 10, "out"], [0.9, 4], [1.3, 0]], t), sq: tk([[0, 0], [0.88, 0], [0.93, 0.05], [1.1, -0.01], [1.3, 0]], t),
      armL: wob(lk([[0, ang(w.armL)], [0.2, [70, 20, 25, -20], "out"], [0.5, [78, 5, 18, -30]], [0.9, [66, 20, 30, -10]], [1.1, [50, 30, 40, 0]], [1.55, [14, 5, 18, 20]], [1.8, [10, 0, 12, 20]]], t), 1),
      armR: wob(lk([[0, ang(w.armR)], [0.24, [64, 30, 30, -10], "out"], [0.55, [74, 10, 22, -25]], [0.94, [60, 25, 34, -10]], [1.2, [40, 30, 45, 0]], [1.65, [12, 5, 16, 20]], [1.8, [10, 0, 12, 20]]], t), -1),
      hairLift: tk([[0, 0], [0.75, 0.6], [1.1, 0]], t) };
  },
  /** faceplant (1.4 s): the foot catches, the body vaults over the planted foot and tips like a plank, faster and faster, the chest
   *  hits, the legs keep going up, then drop */
  faceplant: (t: number, ch: Character, v = 1.1): Pose3 => {
    if (t < 0) return walkIn(t, ch, v);
    const o = tripAt(ch), w = o.w, t1 = Math.max(0.06, o.zR / v), t2 = t1 + 0.33, hy = o.hy; // t1: the hips are over the planted foot and the tip starts; t2: the chest hits
    const armL: Lk = [[0, ang(w.armL)], [t1, [55, 80, 55, 0], "out"], [t2 - 0.06, [100, 82, 22, 0]], [t2 + 0.09, [84, 20, 60, -70], "out"], [t2 + 0.5, [78, 0, 104, -90]]];
    const armR: Lk = [[0, ang(w.armR)], [t1 + 0.03, [62, 84, 45, 0], "out"], [t2 - 0.03, [104, 86, 16, 0]], [t2 + 0.11, [90, 15, 70, -75], "out"], [t2 + 0.55, [72, -6, 112, -90]]];
    const up = (tt: number): Pose3 => ({ ...legs(ch, v * tt, tk([[0, o.H0], [t1, 0.96]], tt), [o.zL, -o.wx, o.upL * Math.max(0, 1 - tt / 0.09)], [o.zR, o.wx, 0], { trailL: true, toeL: tk([[0, o.toe], [0.12, 0]], tt) }), z: v * tt,
      lean: tk([[0, w.lean!], [t1, 11, "out"]], tt), roll: tk([[0, w.roll!], [t1, 1]], tt), twist: tk([[0, w.twist!], [t1, 0]], tt) });
    if (t < t1) return { ...up(t), nod: -4 * (t / t1), armL: lk(armL, t), armR: lk(armR, t) };
    // the tip: the body turns about the planted foot, which stays an IK foot until the chest hits (no slide); the caught leg trails as angles
    const rad = Math.PI / 180, rr = 0.992 * (ch.design.body.thigh + ch.design.body.shin) / hy, th0 = (v / (rr * hy)) / rad; // leaves at the walking speed, then gravity
    const thAt = (tt: number) => (tt < t2 ? th0 * (tt - t1) + ((80 - th0 * 0.33) / 0.33 ** 2) * (tt - t1) ** 2 : tk([[t2, 80], [t2 + 0.16, 81, "out"]], tt)), th = thAt(t); // 81, not 90: the head is wider than the belly, so a body lying flat on both slopes down toward the feet
    const zAt = (tt: number) => o.zR + rr * hy * Math.sin(thAt(Math.min(tt, t2)) * rad) + o.sc * tk([[t2, 0], [t2 + 0.3, 0.07, "out"]], tt); // it skids a little
    const planted = (tt: number) => legs(ch, zAt(tt), rr * Math.cos(thAt(tt) * rad), [zAt(tt), -o.wx, 0.2], [o.zR, o.wx, 0]).legR!;
    const U = up(t1), A = ch.fk(U), k = Math.min(1, (t - t1) / 0.33), kick = (pk: number, at: number) => tk([[t2, 0], [t2 + at, pk, "out"], [t2 + at + 0.45, -1, "fall"], [t2 + at + 0.55, 0]], t);
    const flop = tk([[t2, 0], [t2 + 0.2, -80, "out"]], t); // the feet tip over flat (toes back), or the toes prop the hips up off the floor; 
    const legR = t < t2 ? planted(t) : G(1 - 2.5 * tk([[t2 + 0.6, 0], [t2 + 0.85, 1]], t) + kick(34, 0.3), -90, 2 + 0.5 * kick(34, 0.3));
    return { z: zAt(t), pitch: th, lean: tk([[t1, 11], [t2, 3], [t2 + 0.15, 0]], t), roll: 1 - k, sq: tk([[t2, 0], [t2 + 0.05, 0.09, "out"], [t2 + 0.22, -0.015], [t2 + 0.45, 0]], t),
      nod: tk([[t1, -4], [t2 - 0.05, -32, "out"], [t2 + 0.06, -6], [t2 + 0.4, -4]], t), turn: tk([[t2, 0], [t2 + 0.35, -55]], t),
      legR, footR: flop, footL: t < t2 ? U.footL! * (1 - k) : flop, legL: mix3({ legL: A.legL }, { legL: G(2 - 3.5 * tk([[t2 + 0.5, 0], [t2 + 0.8, 1]], t) + kick(22, 0.24), -90, 14 - 10 * tk([[t2 + 0.3, 0], [t2 + 0.8, 1]], t)) }, k).legL,
      armL: lk(armL, t), armR: lk(armR, t), hairLift: tk([[t1, 0], [t2, 0.8], [t2 + 0.4, 0]], t) };
  },
};
/** put a move in the world: the pose's own x / z (metres in the character's frame) turned by yaw (deg) and added to a start point */
export const place3 = (p: Pose3, yaw: number, x = 0, z = 0): Pose3 => { const a = yaw * Math.PI / 180, px = p.x ?? 0, pz = p.z ?? 0;
  return { ...p, yaw: (p.yaw ?? 0) + yaw, x: x + px * Math.cos(a) + pz * Math.sin(a), z: z - px * Math.sin(a) + pz * Math.cos(a) }; };
