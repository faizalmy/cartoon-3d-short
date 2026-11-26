// acting3d.ts: face acting for toon3d characters (2026-11-25). A mouth that keeps changing, blinks, eye moves
// and a head that never stops. No voice data: the narrator talks, the characters only act. Rules come from two Ricks Clips Shorts read frame by frame
// (~/Social/reports/research/2026-11-25-ricksclips-face-acting.md): faces swap in one frame (no blend), a blink is
// 2 frames and often sits right before a change, mouth shapes last about 2 frames, the head always moves a little.
// Everything goes through Pose3.face, so it also works on top of a mix3 / act3 pose (lid / look are dropped there).
import { Pose3 } from "./toon3d";
import { FaceState, EMOTIONS } from "./face3d";

type Mouth = Pick<FaceState, "mouthOpen" | "mouthWide" | "mouthCurve" | "mouthSkew" | "teeth" | "tongue" | "mouthGlyph">;
// every shape sets every mouth field, so it fully replaces the emotion's mouth (a glyph mouth would win otherwise)
const m = (mouthOpen: number, mouthWide: number, teeth = 0, tongue = 0): Mouth => ({ mouthOpen, mouthWide, teeth, tongue, mouthCurve: 0, mouthSkew: 0, mouthGlyph: "" });
export const MOUTHS = { shut: m(0, 0.7), o: m(0.6, 0.45), oo: m(1, 0.55), ee: m(0.5, 1.2, 1), ah: m(0.95, 1.05, 1, 1), con: m(0.32, 0.9, 1) };
type Shape = keyof typeof MOUTHS;

const rnd = (n: number, seed: number) => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
const SHAPES = ["o", "ah", "con", "ee", "shut", "oo"] as const;
/** a mouth that keeps changing with no voice (the narrator talks, the characters only act): a new shape every `hold`
 *  frames (2 in the reference), never the same one twice in a row, each a slightly different size */
export const chatter = (f: number, seed = 0, hold = 2): Mouth => {
  const i = Math.floor(f / hold), k = 2 * Math.floor(rnd(i, seed + 3) * 3) + (i & 1), s = MOUTHS[SHAPES[k]]; // odd / even slots alternate, so no repeat
  return { ...s, mouthOpen: s.mouthOpen * (0.75 + 0.5 * rnd(i, seed + 11)) };
};

/** is the eye shut at frame f? Random blinks every 0.5..2.3 s (at 30 fps), plus one that ends on each frame in `at`
 *  (put expression changes there: the reference blinks right before a change) */
export const blink = (f: number, o: { seed?: number; len?: number; at?: number[] } = {}): boolean => {
  const len = o.len ?? 2, seed = o.seed ?? 0;
  if ((o.at ?? []).some((a) => f >= a - len && f < a)) return true;
  if ((o.at ?? []).some((a) => f >= a && f < a + 6)) return false; // no random blink chained onto a forced one
  for (let t = 8 + rnd(0, seed) * 30, n = 1; t <= f; t += 15 + rnd(n++, seed) * 55) if (f < t + len) return true;
  return false;
};

// shortcut: the ring-eye travel numbers fit the Ricks style (shockR 0.21); another style needs its own, or a style field
const ring = (gx: number, gy: number): Partial<FaceState> => ({ eyeOpen: 1, pupil: 0.45, look: gx * 2.6, lookY: gy * 4.5 });
/** eye moves on the white ring eye, u = 0..1 through the move. gx / gy = -1..1 inside the ring */
export const eyes = {
  gaze: ring,
  /** up and over, side to side: the eye-roll */
  roll: (u: number, dir = 1) => ring(-dir * Math.cos(u * Math.PI), -Math.sin(u * Math.PI)),
  /** a hard look to one side, held */
  glance: (_u: number, dir = 1) => ring(dir, 0),
  /** left, right, left: nervous eyes, a new side every third of the move */
  dart: (u: number) => ring(Math.floor(u * 6) % 2 ? 0.9 : -0.9, 0.1),
};

/** a slow, small head drift (degrees) so a held face is not a still picture. Kept small on purpose: the reference
 *  head HOLDS one angle per expression and only drifts (2026-11-26: the old 5 deg, 1-3 Hz version read as a wobble) */
export const alive = (f: number, seed = 0): Pose3 => ({
  tilt: 1 * Math.sin(f * 0.07 + seed), nod: 0.6 * Math.sin(f * 0.09 + seed * 1.3), turn: 1.5 * Math.sin(f * 0.05 + seed * 0.7),
  sq: 0.004 * Math.sin(f * 0.4 + seed),
});
/** the head angle a beat holds: a new small tilt and turn per expression, reached in 5 frames */
const held = (beats: [number, string][], f: number, seed: number): [number, number] => {
  const i = Math.max(0, beats.filter((b) => b[0] <= f).length - 1), at = (j: number): [number, number] => [(rnd(j, seed + 21) - 0.5) * 9, (rnd(j, seed + 22) - 0.5) * 9];
  const c = at(i), p = i ? at(i - 1) : c, u = Math.min(1, (f - beats[i][0]) / 5), k = u * u * (3 - 2 * u);
  return [p[0] + (c[0] - p[0]) * k, p[1] + (c[1] - p[1]) * k];
};

export type EyeMove = [from: number, to: number, move: (u: number) => Partial<FaceState>];
/** one character's face for frame f: the emotion of the latest beat (a hard swap), a blink before each swap, random
 *  blinks, eye moves, a moving mouth inside the `mouths` frame spans and a head that holds one angle per beat with a slow drift. Layer it over a body pose: layer3(body, perform({...})).
 *  It sets tilt / nod / turn / sq, so put head angles of your own in a layer after it */
export const perform = (o: { f: number; beats?: [number, string][]; mouths?: [number, number][]; eyes?: EyeMove[]; seed?: number; hold?: number; blinkLen?: number }): Pose3 => {
  const { f, seed = 0 } = o, beats = o.beats ?? [[0, "neutral"]];
  const expr = (beats.filter((b) => b[0] <= f).pop() ?? beats[0])[1];
  // the emotion goes in as face fields too: expr alone is ignored when the body pose carries a blended face (mix3 / act3)
  const face: Partial<FaceState> = { ...(EMOTIONS[expr] ?? EMOTIONS.neutral).face };
  for (const [a, b, move] of o.eyes ?? []) if (f >= a && f < b) Object.assign(face, move((f - a) / (b - a)));
  if (blink(f, { seed, len: o.blinkLen, at: beats.slice(1).map((b) => b[0]) })) face.eyeOpen = 0;
  const mouth = (o.mouths ?? []).some(([a, b]) => f >= a && f < b) ? chatter(f, seed, o.hold) : undefined, h = alive(f, seed), [ht, hu] = held(beats, f, seed);
  if (!mouth && !face.mouthGlyph) { // a held mouth still moves: a small new width and curve every 4 frames
    const w = rnd(Math.floor(f / 4), seed + 7) - 0.5;
    face.mouthWide = (face.mouthWide ?? 1) * (1 + 0.16 * w); face.mouthCurve = (face.mouthCurve ?? 0) + 0.16 * w;
  }
  return { ...h, tilt: h.tilt! + ht, turn: h.turn! + hu, nod: h.nod! + (mouth ? 1.2 * mouth.mouthOpen : 0), expr, face: { ...face, ...(mouth ?? {}) } }; // the head dips on big mouths
};
