// The film's timeline, assembled (SHARED, lead-owned: owners never edit it). Every set owner's module in scenes/
// provides its shots, camera keys, DOF, balance tags, set builder and cast (kit.ts Owner); this file concatenates the
// shots by frame (ids 1..n in time order), merges DOF and kicks, and dispatches staging, tags and set updates to the
// owner of the shot. It also keeps the legacy bridge exports world.ts still poses its (unseen) old town from.
import { getInputProps } from "remotion";
import { OWNERS } from "./scenes";
import { FPS, V3, D0, Cam, CamShot, Key, Dof, Owner, ShotSpec, glide, smooth, ROOMS } from "./kit";
import { Stage, CamInfo, drawPeople, tagsOf, Tag } from "./cast";
export { FPS, D0, clamp01, smooth, easeOut, glide, VAULT, BAKERY, TELLER, TOWER, WATCH, FLOOR_Y, ROOMS } from "./kit";
export type { V3, Cam, Dof } from "./kit";

export const HALF = 27; // bridge towers at z = +-27, span 54 m

// ---------------- the chain bridge stays intact all film (world.ts still poses it from this state) ----------------
export const shapeZ = (z: number) => (Math.abs(z) < HALF ? Math.cos((Math.PI * z) / (2 * HALF)) : 0);
export const dropW = (z: number) => smooth((20 - z) / 26);
export const DROP_H = 6.6;
export type BridgeState = { bounce: number; drop: number; snap: number; collapsed: boolean };
export const deckY = (z: number, b: BridgeState) => D0 + b.bounce * shapeZ(z) - b.drop * DROP_H * dropW(z);
export const bridgeState = (_id: number, _t: number): BridgeState => ({ bounce: 0, drop: 0, snap: 0, collapsed: false });
export const front = (_tau: number) => 0;
export const SNAP = 1e9;
/** near-left anchorage of the bridge backstays (bolt intact) */
export const ANCHOR: V3 = [-2.7, D0 + 0.62, -37];
export const snapEnd = (_snap: number): V3 => [ANCHOR[0], ANCHOR[1], ANCHOR[2]];

// ---------------- shots ----------------
export type Light = string;
/** an assembled shot: the owner's ShotSpec plus its film-wide id (1-based, time order) and owner */
export type ShotDef = ShotSpec & { id: number; owner: Owner; tau: (t: number) => number };
export const TOTAL = 300; // the example film's length; a film sets its own (or derives it from its cut list)
export const SHOTS: ShotDef[] = OWNERS.flatMap((o) => o.shots.map((s) => ({ ...s, owner: o, tau: (t: number) => t, id: 0 })))
  .sort((a, b) => a.a - b.a)
  .map((s, i) => ({ ...s, id: i + 1 }));
/** gaps, overlaps and bad ranges in the assembled timeline (Bridge.tsx logs them; empty = clean) */
export const TIMELINE_ISSUES: string[] = [];
SHOTS.forEach((s, i) => {
  const who = `${s.owner.name}:${s.key}`;
  if (s.b <= s.a) TIMELINE_ISSUES.push(`${who} has b <= a`);
  const n = SHOTS[i + 1];
  if (n && n.a !== s.b) TIMELINE_ISSUES.push(`${who} ends ${s.b} but ${n.owner.name}:${n.key} starts ${n.a}`);
  if (!n && s.b < TOTAL) TIMELINE_ISSUES.push(`last shot ${who} ends ${s.b} < TOTAL ${TOTAL}`);
  if (!s.cams.length || s.cams[0].f > s.a) TIMELINE_ISSUES.push(`${who} needs a camera key at or before ${s.a}`);
});
if (SHOTS[0]?.a !== 0) TIMELINE_ISSUES.push("no shot starts at frame 0");
export const FLASH_AT = -100;

/** the shot on screen at f (the last one that has started: a gap holds the previous shot) */
export const shotAt = (f: number) => { let s = SHOTS[0]; for (const x of SHOTS) if (x.a <= f) s = x; return s; };
/** layers to draw at frame f: base shot, plus the next shot fading in during its crossfade (centred on its start) */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = s.xfade;
    if (x && s.id > 1 && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: CamShot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const KICKS: [number, number][] = OWNERS.flatMap((o) => o.kicks ?? []);
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
/** thumbnail stills only: inputProps `{ thumb: { id, room, pos, look, fov?, roll?, notags? } }` replaces shot id's camera
 *  (pos/look relative to ROOMS[room]) and can hide the number tags; the film never sets it */
type Thumb = { id: number; room: keyof typeof ROOMS; pos: V3; look: V3; fov?: number; roll?: number; notags?: boolean };
export const THUMB = (getInputProps() as { thumb?: Thumb }).thumb;
const add = (r: V3, v: V3): V3 => [r[0] + v[0], r[1] + v[1], r[2] + v[2]];
// ---------------- life layer: the camera never holds one setup (house-rules.md "Life layer") ----------------
// On top of every owner's keys: (1) a slow orbit about the look point (world Y) across the whole shot, so the set slides
// behind the subject, its sign alternating shot to shot; (2) in shots of 90 f or more, one 23 f glide reframe (push in on
// wides, ease out on close-ups) centred on ShotSpec.reframe, a beat or word frame (default: mid shot). A locked-off shot or
// a flat insert (phone UI, board, map) opts out with `arc: 0, reframe: false`.
const reframes = new Map<number, { f0: number; k: number } | null>();
const reframeOf = (s: ShotDef) => {
  if (!reframes.has(s.id)) {
    const len = s.b - s.a, mid = Math.round(s.a + len / 2), m = run(s.cams, mid);
    const dist = Math.hypot(m.pos[0] - m.look[0], m.pos[1] - m.look[1], m.pos[2] - m.look[2]); // fixed per shot: every render chunk agrees
    reframes.set(s.id, len < 90 || s.reframe === false ? null : { f0: (s.reframe ?? mid) - 11, k: dist < 2.6 ? 0.07 : -0.1 });
  }
  return reframes.get(s.id)!;
};
/** px per frame budget for the orbit at 720 short side (reference median move ~14, p75 25): background sweep ~7 px/f */
const ARC_PX = 7, ARC_MAX = 18;
const life = (s: ShotDef, f: number, c: Cam): Cam => {
  const len = s.b - s.a, u = (f - s.a) / len;
  const d: V3 = [c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]], dist = Math.hypot(...d) || 1;
  const steep = Math.abs(d[1]) / dist; // a top-down map spins instead of sliding: fade the orbit out above ~35 degrees down
  const pxRad = 360 / Math.tan((c.fov * Math.PI) / 360);
  const deg = (s.arc ?? Math.min(ARC_MAX, ((ARC_PX * len) / pxRad) * (180 / Math.PI))) * Math.max(0, Math.min(1, (0.9 - steep) / 0.35));
  const sg = s.id % 2 ? 1 : -1, e = 0.5 * (u - 0.5) + 0.5 * (smooth(u) - 0.5); // mostly linear: moving through the cuts
  const th = sg * deg * e * (Math.PI / 180), co = Math.cos(th), si = Math.sin(th);
  const rf = reframeOf(s), k = rf ? 1 + rf.k * glide((f - rf.f0) / 23) : 1;
  const dy = d[1] + sg * 0.025 * dist * (u - 0.5) * (deg > 0 ? 1 : 0); // a little crane with the orbit
  return { ...c, pos: [c.look[0] + (d[0] * co - d[2] * si) * k, c.look[1] + dy * k, c.look[2] + (d[0] * si + d[2] * co) * k] };
};
export const camAt = (id: number, f: number): Cam => {
  if (THUMB && THUMB.id === id) { const r = ROOMS[THUMB.room]; return { pos: add(r, THUMB.pos), look: add(r, THUMB.look), fov: THUMB.fov ?? 34, roll: THUMB.roll ?? 0 }; }
  const c = life(SHOTS[id - 1], f, run(SHOTS[id - 1].cams, f)), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens: depth of field ----------------
export const DOF: Dof[] = OWNERS.flatMap((o) => o.dof).sort((a, b) => a.f - b.f);
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus, sharp: d.sharp, sharpAll: d.sharpAll };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

/** near framing objects (Kenney kit not installed: none) */
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];

// ---------------- staging: dispatch to the shot's owner ----------------
/** everything with a face (plus the owner's prop cards) in shot `id` at time t */
export const stage = (id: number, t: number, _b: BridgeState, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], f = Math.round(t * FPS);
  drawPeople(out, cam, s.owner.people(s.key, f), t, s.light);
  s.owner.props?.(s.key, f, out, cam);
  return out;
};
/** the balance tags of shot `id` at frame f (crown anchors + value/dim/pop) */
export const tagsAt = (id: number, f: number): Tag[] => { const s = SHOTS[id - 1]; return tagsOf(s.owner.people(s.key, f), s.owner.tags, f); };
