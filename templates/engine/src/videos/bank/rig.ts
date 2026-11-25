// rig.ts: a 2D cut-out skeleton for card characters (2026-11-25). Pure math, no drawing, no imports.
// A Pose is joint data (angles in degrees). solve() turns it into joint positions in the 600 x 1000 card design space
// (soles at y = 975). Drawings (chibi.ts) read the joints; scenes author poses by name, mix them, or run cycles.
//
// Angle convention, per limb, mirrored per side so every preset is symmetric:
//   a = upper bone (upper arm / thigh), degrees from hanging straight down; + = outward (away from the body midline,
//       or FORWARD in a side view), 90 = horizontal, 180 = straight up, negative = across the body / backward.
//   b = lower bone (forearm / shin) bend relative to the upper bone, same sign rule (+ keeps rotating outward/up).
//   la, lb = length scale 0..1.2 to fake depth (a thigh coming toward the lens when sitting reads short).
//   z = layer: -1 behind the torso, 1 over the torso, 2 over the face (facepalm), 0 / undefined = auto.

export type P = [number, number];
export type Hand = "open" | "fist" | "point" | "thumb" | "hold" | "flat" | "peace";
/** to = IK target in the card's body frame (design units): the limb reaches it, stretching up to 1.5x like a rubber hose
 *  when it is out of reach (a/b are then ignored); out = which way the elbow / knee points (1 outward, -1 inward) */
export type Limb = { a: number; b: number; la?: number; lb?: number; z?: -1 | 0 | 1 | 2; to?: P; out?: 1 | -1 };
export type View = "front" | "side" | "back";
export type Pose = {
  /** root: pelvis offset (design units, + = right / down), whole-body roll about the pelvis (deg, + = clockwise) */
  x?: number; y?: number; rot?: number;
  /** squash (+) / stretch (-) about the soles, -0.3..0.3 */
  sq?: number;
  /** spine: torso roll from the hips (deg, + = clockwise), bend = torso toward the lens 0..1 (foreshortens) */
  lean?: number; bend?: number;
  /** head: roll (deg), nod down 0..1 (- = chin up), turn -1..1 (face slides toward screen right) */
  tilt?: number; nod?: number; turn?: number;
  armL?: Limb; armR?: Limb; legL?: Limb; legR?: Limb;
  handL?: Hand; handR?: Hand;
  /** foot angle (deg, + = toes up) */
  footL?: number; footR?: number;
};
export type Bones = { cx: number; hipY: number; hipW: number; shY: number; shW: number; neckY: number; headY: number; upArm: number; foreArm: number; thigh: number; shin: number; sole: number };
export type Joints = {
  pelvis: P; neck: P; head: P; lean: number; tilt: number;
  sh: [P, P]; el: [P, P]; ha: [P, P]; hip: [P, P]; kn: [P, P]; an: [P, P];
  /** world direction of each forearm / shin (radians, canvas convention), for hand and foot drawing */
  haAng: [number, number]; anAng: [number, number];
  z: [number, number];
};

const R = Math.PI / 180;
const rot = (p: P, o: P, a: number): P => { const c = Math.cos(a), s = Math.sin(a), dx = p[0] - o[0], dy = p[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };
/** direction of a bone at `deg` from straight down, outward for side s (-1 screen-left, 1 screen-right) */
const dir = (deg: number, s: number): P => [s * Math.sin(deg * R), Math.cos(deg * R)];
const add = (p: P, d: P, l: number): P => [p[0] + d[0] * l, p[1] + d[1] * l];

export const REST: Required<Omit<Pose, "handL" | "handR">> & { handL: Hand; handR: Hand } = {
  x: 0, y: 0, rot: 0, sq: 0, lean: 0, bend: 0, tilt: 0, nod: 0, turn: 0,
  armL: { a: 8, b: -4 }, armR: { a: 8, b: -4 }, legL: { a: 3, b: -3 }, legR: { a: 3, b: -3 },
  handL: "open", handR: "open", footL: 0, footR: 0,
};

const ikLimb = (root: P, to: P, l1: number, l2: number, d: number, lean: number, out: number, keep: Limb): Limb => {
  const dx = to[0] - root[0], dy = to[1] - root[1], D = Math.max(1, Math.hypot(dx, dy));
  const k = Math.min(1.5, Math.max(1, D / (l1 + l2 - 0.5))), L1 = l1 * k, L2 = l2 * k, dd = Math.min(D, L1 + L2 - 0.5);
  const A = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd))));
  const C = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - dd * dd) / (2 * L1 * L2))));
  const tgt = d * (Math.atan2(dx, dy) + lean) / R; // the bone's screen angle is d * a - lean (see dir + rot)
  return { ...keep, a: tgt + out * A / R, b: -out * (180 - C / R), la: k, lb: k, to: undefined };
};
const frame = (B: Bones, pose: Pose, view: View, facing: 1 | -1) => {
  const P0: P = [B.cx, B.hipY], lean = (pose.lean ?? 0) * R, bend = pose.bend ?? 0, sideV = view === "side";
  const sgn = (s: number) => (sideV ? facing : view === "back" ? -s : s);
  const shOff = (s: number) => (sideV ? s * 6 : s * B.shW), hipOff = (s: number) => (sideV ? s * 8 : s * B.hipW);
  const torsoLen = (B.hipY - B.shY) * (1 - 0.35 * bend);
  const shoulder = (s: number) => rot([B.cx + shOff(s), B.hipY - torsoLen + 20], P0, lean);
  const hipJ = (s: number): P => [B.cx + hipOff(s), B.hipY - 10];
  return { P0, lean, sgn, torsoLen, shoulder, hipJ };
};
/** turn every IK limb (`to`) into plain angles, so poses mix smoothly */
export const resolve = (B: Bones, pose: Pose, view: View = "front", facing: 1 | -1 = 1): Pose => {
  const F = frame(B, pose, view, facing); let o: Pose | null = null;
  (["armL", "armR", "legL", "legR"] as const).forEach((k) => {
    const lm = pose[k]; if (!lm?.to) return;
    const s = k.endsWith("L") ? -1 : 1, arm = k.startsWith("arm"), d = F.sgn(s);
    o = o ?? { ...pose };
    o[k] = ikLimb(arm ? F.shoulder(s) : F.hipJ(s), lm.to, arm ? B.upArm : B.thigh, arm ? B.foreArm : B.shin, d, arm ? F.lean : 0, lm.out ?? 1, lm);
  });
  return o ?? pose;
};
/** pose -> joint positions in the body's own frame (root x/y/rot/sq are canvas transforms; see rootXf) */
export const solve = (B: Bones, pose0: Pose, view: View = "front", facing: 1 | -1 = 1): Joints => {
  const pose = resolve(B, pose0, view, facing);
  const P0: P = [B.cx, B.hipY], lean = (pose.lean ?? 0) * R, bend = pose.bend ?? 0;
  const sideV = view === "side";
  // side view: both limbs sit on the body axis and swing in the facing direction; arm/leg L = far, R = near
  const sgn = (s: number) => (sideV ? facing : view === "back" ? -s : s);
  const shOff = (s: number) => (sideV ? s * 6 : s * B.shW), hipOff = (s: number) => (sideV ? s * 8 : s * B.hipW);
  const torsoLen = (B.hipY - B.shY) * (1 - 0.35 * bend);
  const sh: P[] = [], el: P[] = [], ha: P[] = [], hip: P[] = [], kn: P[] = [], an: P[] = [], haAng: number[] = [], anAng: number[] = [], z: number[] = [];
  const neck = rot([B.cx, B.hipY - (B.hipY - B.neckY) * (torsoLen / (B.hipY - B.shY))], P0, lean);
  const head = rot([B.cx, B.hipY - (B.hipY - B.headY) * (torsoLen / (B.hipY - B.shY)) + 40 * (pose.nod ?? 0)], P0, lean);
  [-1, 1].forEach((s, i) => {
    const arm = (s < 0 ? pose.armL : pose.armR) ?? REST.armL, leg = (s < 0 ? pose.legL : pose.legR) ?? REST.legL, d = sgn(s);
    // arm: the shoulder rides the torso (lean), the bones point in screen space offset by the lean
    const S = rot([B.cx + shOff(s), B.hipY - torsoLen + 20], P0, lean);
    const ua = arm.a, fa = arm.a + arm.b;
    const E = add(S, rot(dir(ua, d), [0, 0], lean), B.upArm * (arm.la ?? 1));
    const fdir = rot(dir(fa, d), [0, 0], lean);
    const H = add(E, fdir, B.foreArm * (arm.lb ?? 1));
    sh.push(S); el.push(E); ha.push(H); haAng.push(Math.atan2(fdir[1], fdir[0]));
    // auto layer: a hand reaching across the chest or raised in front draws over the torso; side view: near arm over
    const across = Math.abs(H[0] - B.cx) < B.shW * 0.9 && H[1] < B.hipY + 10 && H[1] > B.shY - 40;
    z.push(arm.z ?? (sideV ? (s > 0 ? 1 : -1) : view === "back" ? -1 : across || fa < -20 ? 1 : -1));
    // leg: hips do not lean
    const Hp: P = [B.cx + hipOff(s), B.hipY - 10];
    const K = add(Hp, dir(leg.a, d), B.thigh * (leg.la ?? 1));
    const sdir = dir(leg.a + leg.b, d);
    const A = add(K, sdir, B.shin * (leg.lb ?? 1));
    hip.push(Hp); kn.push(K); an.push(A); anAng.push(Math.atan2(sdir[1], sdir[0]));
  });
  return { pelvis: P0, neck, head, lean, tilt: (pose.tilt ?? 0) * R, sh: sh as [P, P], el: el as [P, P], ha: ha as [P, P], hip: hip as [P, P], kn: kn as [P, P], an: an as [P, P], haAng: haAng as [number, number], anAng: anAng as [number, number], z: z as [number, number] };
};

/** canvas transform for the root: offset, roll about the pelvis, squash about the soles. Call inside g.save() */
export const rootXf = (g: CanvasRenderingContext2D, B: Bones, pose: Pose) => {
  const sq = pose.sq ?? 0;
  g.translate(pose.x ?? 0, pose.y ?? 0);
  if (pose.rot) { g.translate(B.cx, B.hipY); g.rotate(pose.rot * R); g.translate(-B.cx, -B.hipY); }
  if (sq) { g.translate(B.cx, B.sole); g.scale(1 + sq * 0.6, 1 - sq); g.translate(-B.cx, -B.sole); }
};

/** 2-bone IK as a pose edit: the limb reaches `target` (body frame); bendOut = which way the elbow / knee points */
export const reach = (pose: Pose, limb: "armL" | "armR" | "legL" | "legR", target: P, bendOut: 1 | -1 = 1): Pose =>
  ({ ...pose, [limb]: { ...(pose[limb] ?? { a: 0, b: 0 }), to: target, out: bendOut } });

// ---------- mixing and easing ----------
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixLimb = (a: Limb | undefined, b: Limb | undefined, t: number, rest: Limb): Limb => {
  const A = a ?? rest, Bb = b ?? rest;
  return { a: lerp(A.a, Bb.a, t), b: lerp(A.b, Bb.b, t), la: lerp(A.la ?? 1, Bb.la ?? 1, t), lb: lerp(A.lb ?? 1, Bb.lb ?? 1, t), z: (t < 0.5 ? A.z : Bb.z) };
};
/** blend two poses; t may overshoot (>1) for a spring settle */
export const mixPose = (a0: Pose, b0: Pose, t: number, B?: Bones, view: View = "front", facing: 1 | -1 = 1): Pose => {
  const a = B ? resolve(B, a0, view, facing) : a0, b = B ? resolve(B, b0, view, facing) : b0, o: any = {};
  for (const k of ["x", "y", "rot", "sq", "lean", "bend", "tilt", "nod", "turn", "footL", "footR"] as const) o[k] = lerp((a as any)[k] ?? 0, (b as any)[k] ?? 0, t);
  for (const k of ["armL", "armR", "legL", "legR"] as const) o[k] = mixLimb(a[k], b[k], t, (REST as any)[k]);
  o.handL = t < 0.5 ? a.handL : b.handL; o.handR = t < 0.5 ? a.handR : b.handR;
  return o;
};
/** stack: later poses override only the fields they set (arms from one pose, legs from another) */
export const layer = (...ps: (Pose | undefined)[]): Pose => Object.assign({}, ...ps.filter(Boolean));
/** mirror left <-> right (for "the other hand") */
export const mirror = (p: Pose): Pose => ({ ...p, lean: -(p.lean ?? 0), tilt: -(p.tilt ?? 0), rot: -(p.rot ?? 0), turn: -(p.turn ?? 0), x: -(p.x ?? 0),
  armL: p.armR, armR: p.armL, legL: p.legR, legR: p.legL, handL: p.handR, handR: p.handL, footL: p.footR, footR: p.footL });

export const ease = {
  inOut: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  out: (t: number) => 1 - (1 - t) ** 3,
  in: (t: number) => t * t * t,
  /** overshoot then settle: acting beats */
  back: (t: number) => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
};
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** a keyed action: [time s, pose or preset name, ease into this key]. Returns the pose at time t (anticipation and
 *  overshoot come from the eases). Example: act([[0, "stand"], [0.3, "crouch"], [0.5, "jumpUp", "out"], [0.9, "land", "back"]], t) */
export type Key = [number, Pose | PoseName, (keyof typeof ease)?];
export const act = (keys: Key[], t: number, B?: Bones, view: View = "front", facing: 1 | -1 = 1): Pose => {
  const P = (k: Key) => (typeof k[1] === "string" ? POSES[k[1]] : k[1]);
  if (t <= keys[0][0]) return P(keys[0]);
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const u = clamp01((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
    return mixPose(P(keys[i - 1]), P(keys[i]), ease[keys[i][2] ?? "inOut"](u), B, view, facing);
  }
  return P(keys[keys.length - 1]);
};

// ---------- presets (front view unless named side*) ----------
const L = (a: number, b: number, extra: Partial<Limb> = {}): Limb => ({ a, b, ...extra });
export const POSES = {
  stand: {},
  // arms
  wave: { armR: L(120, 40), handR: "open", tilt: -4 },
  handUp: { armR: L(170, 5), handR: "open" },
  point: { armR: L(92, 0), handR: "point", turn: 0.5 },
  pointUp: { armR: L(150, 10), handR: "point", nod: -0.4 },
  pointLens: { armR: L(60, 0, { la: 0.45, lb: 0.4, z: 1 }), handR: "point" },
  akimbo: { armL: L(42, -95), armR: L(42, -95), handL: "fist", handR: "fist" },
  pockets: { armL: L(12, -24, { lb: 0.7 }), armR: L(12, -24, { lb: 0.7 }), handL: "fist", handR: "fist" },
  crossArms: { armL: L(18, -118, { z: 1 }), armR: L(18, -112, { z: 1 }), handL: "fist", handR: "fist" },
  shrug: { armL: L(30, 70), armR: L(30, 70), handL: "flat", handR: "flat", tilt: 8, y: -4 },
  cheer: { armL: L(155, 15), armR: L(155, 15), handL: "fist", handR: "fist", sq: -0.06, nod: -0.4 },
  facepalm: { armR: L(0, 0, { to: [318, 345], z: 2, out: 1 }), handR: "flat", nod: 0.5, lean: 3 },
  headInHands: { armL: L(0, 0, { to: [228, 420], z: 2 }), armR: L(0, 0, { to: [372, 420], z: 2 }), handL: "flat", handR: "flat", nod: 0.4 },
  handsOnHead: { armL: L(0, 0, { to: [215, 190], z: 2 }), armR: L(0, 0, { to: [385, 190], z: 2 }), handL: "flat", handR: "flat", nod: 0.1 },
  think: { armR: L(0, 0, { to: [322, 462], z: 2 }), armL: L(15, -110, { z: 1 }), handR: "fist", handL: "fist", tilt: 8, nod: -0.2, turn: 0.4 },
  salute: { armR: L(0, 0, { to: [392, 262], z: 2 }), handR: "flat", lean: -2 },
  clapA: { armL: L(0, 0, { to: [268, 560], z: 1, out: -1 }), armR: L(0, 0, { to: [332, 560], z: 1, out: -1 }), handL: "flat", handR: "flat" },
  clapB: { armL: L(0, 0, { to: [292, 550], z: 1, out: -1 }), armR: L(0, 0, { to: [308, 550], z: 1, out: -1 }), handL: "flat", handR: "flat" },
  thumbsUp: { armR: L(25, -110, { z: 1 }), handR: "thumb", tilt: -6 },
  peace: { armR: L(115, 50), handR: "peace", tilt: -8 },
  hold: { armL: L(14, -88, { z: 1, lb: 0.8 }), armR: L(14, -88, { z: 1, lb: 0.8 }), handL: "hold", handR: "hold" },
  holdUp: { armL: L(0, 0, { to: [240, 150] }), armR: L(0, 0, { to: [360, 150] }), handL: "hold", handR: "hold", nod: -0.3 },
  carry: { armL: L(20, -70, { z: 1 }), armR: L(20, -70, { z: 1 }), handL: "hold", handR: "hold", lean: 0, sq: 0.04 },
  phone: { armR: L(0, 0, { to: [318, 560], z: 1, out: -1 }), handR: "hold", nod: 0.6 },
  phoneEar: { armR: L(0, 0, { to: [436, 350], z: 2 }), handR: "hold", tilt: 10 },
  drink: { armR: L(0, 0, { to: [312, 446], z: 2, out: 1 }), handR: "hold", nod: -0.5, tilt: -6 },
  type: { armL: L(20, -70, { z: 1, lb: 0.7 }), armR: L(20, -70, { z: 1, lb: 0.7 }), handL: "flat", handR: "flat", nod: 0.4 },
  reachOut: { armR: L(80, 8, { la: 0.8, lb: 0.8 }), handR: "open", lean: 6 },
  hug: { armL: L(70, -80, { z: 1 }), armR: L(70, -80, { z: 1 }), handL: "open", handR: "open" },
  punch: { armR: L(90, 0, { la: 0.5, lb: 0.5, z: 1 }), armL: L(30, -130, { z: 1 }), handR: "fist", handL: "fist", lean: 6, sq: 0.05 },
  armsOut: { armL: L(95, 0), armR: L(95, 0), handL: "open", handR: "open" },
  stop: { armR: L(55, 70, { la: 0.6, z: 1 }), handR: "flat", lean: -4 },
  // body
  bow: { bend: 0.7, nod: 0.6, armL: L(4, -6), armR: L(4, -6) },
  slump: { bend: 0.4, nod: 0.6, y: 12, armL: L(2, 0, { la: 1.05 }), armR: L(2, 0, { la: 1.05 }), tilt: 6 },
  proud: { lean: 0, nod: -0.4, sq: -0.04, armL: L(42, -95), armR: L(42, -95), handL: "fist", handR: "fist" },
  scared: { sq: 0.12, nod: 0.2, armL: L(30, -150, { z: 1 }), armR: L(30, -150, { z: 1 }), handL: "fist", handR: "fist", legL: L(8, -16), legR: L(8, -16), y: 6 },
  crouch: { y: 95, sq: 0.06, legL: L(70, -145, { la: 0.85 }), legR: L(70, -145, { la: 0.85 }), armL: L(35, -60, { z: 1 }), armR: L(35, -60, { z: 1 }), bend: 0.2 },
  kneel: { y: 120, legL: L(55, -55, { la: 0.6, lb: 0.5 }), legR: L(4, 0, { la: 0.55, lb: 0.15 }), bend: 0.1 },
  sit: { y: 108, legL: L(6, 0, { la: 0.35 }), legR: L(6, 0, { la: 0.35 }), armL: L(10, -60, { z: 1, lb: 0.8 }), armR: L(10, -60, { z: 1, lb: 0.8 }) },
  sitFloor: { y: 215, legL: L(80, -20, { la: 0.55, lb: 0.6 }), legR: L(80, -20, { la: 0.55, lb: 0.6 }), armL: L(30, 0), armR: L(30, 0), handL: "flat", handR: "flat" },
  jumpUp: { y: -10, sq: -0.15, armL: L(160, 10), armR: L(160, 10), legL: L(10, -8), legR: L(10, -8), footL: -20, footR: -20, nod: -0.3 },
  tuck: { y: -10, legL: L(60, -140, { la: 0.7 }), legR: L(60, -140, { la: 0.7 }), armL: L(110, 30), armR: L(110, 30), sq: 0.05 },
  land: { y: 40, sq: 0.18, legL: L(30, -60), legR: L(30, -60), armL: L(70, 10), armR: L(70, 10), bend: 0.15 },
  fallBack: { rot: -25, armL: L(140, 20), armR: L(140, 20), legL: L(-20, 0), legR: L(30, -20), nod: -0.5, handL: "open", handR: "open" },
  trip: { rot: 30, armL: L(110, 30), armR: L(120, 20), legR: L(-30, 10), legL: L(40, -50), nod: 0.2 },
  lie: { rot: -90, x: 0, armL: L(10, 0), armR: L(10, 0) },
  tiptoe: { y: -14, footL: -30, footR: -30, legL: L(2, -4, { lb: 1.05 }), legR: L(2, -4, { lb: 1.05 }), armL: L(60, -100, { z: 1 }), armR: L(60, -100, { z: 1 }), nod: -0.2 },
  dance: { lean: 10, tilt: 10, armL: L(120, 40), armR: L(40, -110, { z: 1 }), legL: L(25, -10), legR: L(-5, -30), sq: 0.04 },
  // side view (draw with view "side")
  sideStand: {},
  sideRun: { lean: 14, armL: L(-50, -90), armR: L(60, -100), legL: L(-35, -70), legR: L(50, -30) },
  sidePush: { lean: 28, armL: L(78, 4), armR: L(82, 4), legL: L(-30, 0), legR: L(10, -20), handL: "flat", handR: "flat" },
  sidePull: { lean: -22, armL: L(80, 0), armR: L(84, 0), legL: L(30, -10), legR: L(-10, -10), handL: "fist", handR: "fist" },
  sideSit: { y: 108, legL: L(85, -85), legR: L(88, -88), armL: L(20, 60), armR: L(20, 60) },
  sideKick: { lean: -14, legR: L(85, 0), legL: L(-5, 0), armL: L(-40, 0), armR: L(60, 20) },
  sideClimb: { lean: 10, armR: L(160, 10), armL: L(120, 30), legR: L(70, -110), legL: L(-10, -20) },
} satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;
export const poseOf = (p: Pose | PoseName | undefined): Pose => (p === undefined ? {} : typeof p === "string" ? POSES[p] : p);

// ---------- cycles (phase 0..1 loops) ----------
const sn = (t: number) => Math.sin(t * 2 * Math.PI), cs = (t: number) => Math.cos(t * 2 * Math.PI);
export const cycles = {
  /** front walk toward / across the lens: knees lift (thigh foreshortens), arms swing, body bobs */
  walk: (ph: number, k = 1): Pose => {
    const l = Math.max(0, sn(ph)), r = Math.max(0, -sn(ph));
    return { y: -8 * k * Math.abs(sn(ph)), lean: 2 * k * sn(ph), tilt: -2 * k * sn(ph),
      legL: L(3 + 6 * l * k, -3 - 30 * l * k, { la: 1 - 0.3 * l * k }), legR: L(3 + 6 * r * k, -3 - 30 * r * k, { la: 1 - 0.3 * r * k }),
      armL: L(10 + 14 * k * sn(ph), -10 - 10 * l * k), armR: L(10 - 14 * k * sn(ph), -10 - 10 * r * k) };
  },
  march: (ph: number) => { const w = cycles.walk(ph, 1.6); return { ...w, nod: -0.2 }; },
  run: (ph: number): Pose => {
    const l = Math.max(0, sn(ph)), r = Math.max(0, -sn(ph));
    return { y: -22 * Math.abs(sn(ph)) + 6, lean: 3 * sn(ph), bend: 0.1, nod: -0.1,
      legL: L(6 + 10 * l, -6 - 70 * l, { la: 1 - 0.45 * l }), legR: L(6 + 10 * r, -6 - 70 * r, { la: 1 - 0.45 * r }),
      armL: L(20 + 30 * sn(ph), -70, { z: 1 }), armR: L(20 - 30 * sn(ph), -70, { z: 1 }), handL: "fist", handR: "fist" };
  },
  /** side view walk / run (view "side"): legs scissor, arms counter-swing */
  sideWalk: (ph: number, k = 1): Pose => ({ y: -6 * k * Math.abs(sn(ph * 2)) + 2, lean: 3 * k,
    legL: L(28 * k * sn(ph), -22 * k * Math.max(0, -cs(ph))), legR: L(-28 * k * sn(ph), -22 * k * Math.max(0, cs(ph))),
    armL: L(-24 * k * sn(ph), -14), armR: L(24 * k * sn(ph), -14) }),
  sideRun: (ph: number): Pose => ({ y: -20 * Math.abs(sn(ph * 2)) + 8, lean: 16, nod: -0.1,
    legL: L(48 * sn(ph), -80 * Math.max(0, -cs(ph)) - 10), legR: L(-48 * sn(ph), -80 * Math.max(0, cs(ph)) - 10),
    armL: L(-55 * sn(ph), -95), armR: L(55 * sn(ph), -95), handL: "fist", handR: "fist" }),
  /** standing breath + weight shift; layer it under any held pose */
  idle: (ph: number): Pose => ({ sq: 0.012 * sn(ph), y: 1.5 * sn(ph), lean: 1.2 * sn(ph * 0.5), tilt: 1.5 * sn(ph * 0.5 + 0.2) }),
  wave: (ph: number): Pose => ({ armR: L(120 + 8 * sn(ph), 40 + 30 * sn(ph)), handR: "open", tilt: -4 }),
  clap: (ph: number): Pose => mixPose(POSES.clapA, POSES.clapB, (1 + sn(ph)) / 2),
  type: (ph: number): Pose => ({ ...POSES.type, armL: L(20, -70 + 8 * Math.max(0, sn(ph * 2)), { z: 1, lb: 0.7 }), armR: L(20, -70 + 8 * Math.max(0, -sn(ph * 2)), { z: 1, lb: 0.7 }) }),
  cheer: (ph: number): Pose => ({ ...POSES.cheer, y: -30 * Math.abs(sn(ph)), armL: L(150 + 15 * sn(ph * 2), 15), armR: L(150 - 15 * sn(ph * 2), 15) }),
  laugh: (ph: number): Pose => ({ bend: 0.15 + 0.1 * Math.abs(sn(ph * 2)), nod: -0.3 + 0.2 * Math.abs(sn(ph * 2)), sq: 0.03 * sn(ph * 2), armL: L(25, -110, { z: 1 }), armR: L(25, -110, { z: 1 }), handL: "fist", handR: "fist" }),
  cry: (ph: number): Pose => ({ ...POSES.headInHands, sq: 0.02 * sn(ph * 3), y: 2 * sn(ph * 3) }),
  shiver: (ph: number): Pose => ({ ...POSES.scared, x: 2.5 * sn(ph * 6) }),
  nodYes: (ph: number): Pose => ({ nod: 0.35 * Math.max(0, sn(ph * 2)) }),
  shakeNo: (ph: number): Pose => ({ turn: 0.6 * sn(ph * 2) }),
  /** a talker's hands: alternating open-palm beats */
  talk: (ph: number): Pose => ({ armL: L(22 + 12 * Math.max(0, sn(ph)), -80 - 20 * Math.max(0, sn(ph)), { z: 1 }), armR: L(22 + 12 * Math.max(0, -sn(ph)), -80 - 20 * Math.max(0, -sn(ph)), { z: 1 }), handL: "flat", handR: "flat", tilt: 3 * sn(ph) }),
  /** jump arc, t 0..1 once (not a loop): crouch, launch, tuck, land. World height comes from jumpHeight() */
  jump: (t: number): Pose => act([[0, "stand"], [0.18, "crouch", "out"], [0.32, "jumpUp", "out"], [0.6, "tuck"], [0.8, "jumpUp"], [0.88, "land", "in"], [1, "stand", "back"]], t),
};
/** world-space lift (m) for cycles.jump at t, apex h metres */
export const jumpHeight = (t: number, h = 0.6) => (t > 0.3 && t < 0.86 ? h * Math.sin(((t - 0.3) / 0.56) * Math.PI) : 0);

/** every joint and hand inside the card with a margin (design units). Drawings call this in their self-check */
export const inCard = (J: Joints, m = 20, w = 600, h = 1000): string[] => {
  const bad: string[] = [];
  const chk = (n: string, p: P) => { if (p[0] < m || p[0] > w - m || p[1] < m || p[1] > h - m) bad.push(`${n} ${p.map(Math.round)}`); };
  (["sh", "el", "ha", "kn", "an"] as const).forEach((k) => J[k].forEach((p, i) => chk(k + i, p)));
  return bad;
};
