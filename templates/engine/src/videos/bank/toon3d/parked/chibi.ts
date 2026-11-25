// Chibi anime card (look test 2026-11-25, after Faizal's refs @KaitlynFlames and @SkyeWei1): big head (~40 % of the
// height) with real hair (back mass, pointed bangs, side locks, shine band), big glossy eyes, small body in real clothes,
// short arms and legs, thin dark line, two-tone cel shade (light from the upper left). Same design space as toon.ts:
// 600 x 1000 units, soles at y = 975. Our own construction; no app assets or other artists' characters.

import { Bones, Hand, Pose, PoseName, View, POSES, cycles, layer, poseOf, rootXf, solve } from "../../rig";

type P = [number, number];
export type ChibiHair = "messy" | "neat" | "long" | "bald-side" | "bob";
export type ChibiExpr = "neutral" | "smile" | "grin" | "smug" | "stern" | "shock" | "sad";
export type Chibi = {
  skin: string; hair: string; hairStyle: ChibiHair; iris: string;
  shirt: string; jacket?: string; tie?: string; pants: string; shoes: string;
  age?: "young" | "adult" | "old"; glasses?: "round" | "square"; hardhat?: string; build?: "slim" | "stout";
  /** baseball cap colour; shorts (bare shins); kid = drawn at 0.8 scale about the soles */
  cap?: string; shorts?: boolean; kid?: boolean;
};
export type ChibiProp = "notepad" | "phone" | "cup" | "box" | "stamp" | "sign";
/** pose = a rig Pose or preset name (rig.ts); view front | side (profile, faces `facing`) | back; lid 0 open .. 1 shut;
 *  facing -1..1 = 3/4 turn of the face in the front view, direction in the side view; prop = held object in the hands.
 *  Legacy flags (wave, akimbo, notepad, walk + phase) map to rig poses. */
export type ChibiOpts = { expr?: ChibiExpr; pose?: Pose | PoseName; view?: View; prop?: ChibiProp; look?: number; lookY?: number; lid?: number; facing?: number;
  wave?: boolean; notepad?: boolean; akimbo?: boolean; walk?: number; phase?: number };

const LINE = "#2a2230";
const hex = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
/** cel shadow: darker and a little cooler (violet), never grey */
export const shadow = (c: string, k = 0.78) => { const [r, g, b] = hex(c); return toHex(r * k, g * k * 0.97, b * k * 1.06 + 6); };
export const light = (c: string, k = 0.35) => { const [r, g, b] = hex(c); return toHex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); };

class Ink {
  constructor(public g: CanvasRenderingContext2D) {}
  path(pts: P[], close = true) { const g = this.g; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); }
  shape(pts: P[], fill: string | null, w = 3.2) { const g = this.g; this.path(pts); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = LINE; g.lineJoin = "round"; g.stroke(); } }
  line(pts: P[], w: number, col = LINE) { const g = this.g; this.path(pts, false); g.lineWidth = w; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); }
  ell(x: number, y: number, rx: number, ry: number, fill: string | null, w = 3.2, rot = 0) { this.shape(ellP(x, y, rx, ry, rot), fill, w); }
  clip(pts: P[], fn: () => void) { const g = this.g; g.save(); this.path(pts); g.clip(); fn(); g.restore(); }
}
const ellP = (x: number, y: number, rx: number, ry: number, rot = 0, n = 40): P[] => {
  const c = Math.cos(rot), s = Math.sin(rot), out: P[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, px = rx * Math.cos(a), py = ry * Math.sin(a); out.push([x + px * c - py * s, y + px * s + py * c]); }
  return out;
};
/** quadratic curve a -> b with control k */
const qc = (a: P, k: P, b: P, n = 10): P[] => { const o: P[] = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * k[0] + t * t * b[0], u * u * a[1] + 2 * u * t * k[1] + t * t * b[1]]); } return o; };

/** the face: round crown, full cheeks, small soft chin. Centre (cx, cy), half-width R */
const facePts = (cx: number, cy: number, R: number, old: boolean): P[] => {
  const pts: P[] = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); pts.push([cx + R * Math.cos(a), cy + R * 0.98 * Math.sin(a)]); } // left -> top -> right
  const jaw = old ? 0.62 : 0.46;
  pts.push(...qc([cx + R, cy], [cx + R * (old ? 1.0 : 0.96), cy + R * 0.6], [cx + R * jaw * 0.55, cy + R * 0.98]).slice(1));
  pts.push(...qc([cx + R * jaw * 0.55, cy + R * 0.98], [cx, cy + R * (old ? 1.1 : 1.2)], [cx - R * jaw * 0.55, cy + R * 0.98]).slice(1));
  pts.push(...qc([cx - R * jaw * 0.55, cy + R * 0.98], [cx - R * (old ? 1.0 : 0.96), cy + R * 0.6], [cx - R, cy]).slice(1));
  return pts;
};

/** pointed lock from root a to tip b, width w at the root, bent by k (+ = bow right) */
const lock = (a: P, b: P, w: number, k = 0): P[] => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const m: P = [(a[0] + b[0]) / 2 + nx * k, (a[1] + b[1]) / 2 + ny * k];
  return [...qc([a[0] - nx * w / 2, a[1] - ny * w / 2], [m[0] - nx * w * 0.3, m[1] - ny * w * 0.3], b, 8), ...qc(b, [m[0] + nx * w * 0.3, m[1] + ny * w * 0.3], [a[0] + nx * w / 2, a[1] + ny * w / 2], 8).slice(1)];
};

const EYES: Record<ChibiExpr, { open: number; brow: number; mouth: string; lids?: "smile" | "half" }> = {
  neutral: { open: 1, brow: 0, mouth: "small" }, smile: { open: 1, brow: -2, mouth: "smile" }, grin: { open: 0, brow: -4, mouth: "grin", lids: "smile" },
  smug: { open: 0.55, brow: 6, mouth: "smirk", lids: "half" }, stern: { open: 0.75, brow: 10, mouth: "flat", lids: "half" },
  shock: { open: 1.25, brow: -10, mouth: "o" }, sad: { open: 0.9, brow: -8, mouth: "frown" },
};

/** the face features (eyes, lashes, brows, glasses, nose, blush, mouth) in the 600 x 1000 card space, head centre
 *  (300, 300), half-width 150, no skin, hair or outline: drawn on the 2D card and as the 3D head's face texture.
 *  fc = 3/4 turn (-1..1) slides the features, nodY moves them down (+). */
export const drawChibiFace = (g: CanvasRenderingContext2D, c: Chibi, o: ChibiOpts = {}, fc = 0, nodY = 0) => {
  const p = new Ink(g), E = EYES[o.expr ?? "neutral"], old = c.age === "old", cx = 300, hcy = 300, fdx = fc * 26;
  // ---------- eyes ----------
  const lidv = o.lid ?? 0, shut = lidv >= 0.75, halfLid = !shut && lidv >= 0.4;
  const ey = hcy + 44 + nodY, ex = 66, eh = (old ? 52 : 74) * E.open, ew = old ? 42 : 50, look = (o.look ?? 0) * 8;
  for (const s of [-1, 1]) {
    const x = cx + fdx + s * ex * (1 - 0.12 * fc * s);
    if (shut && E.lids !== "smile") { p.line(qc([x - ew * 0.85, ey - 2], [x, ey + 12], [x + ew * 0.85, ey - 6]), 7); p.line([[x + s * ew * 0.85, ey - (s > 0 ? 6 : 2)], [x + s * (ew * 0.85 + 10), ey - 12]], 5); continue; }
    if (E.lids === "smile" || E.open === 0) { p.line(qc([x - ew * 0.8, ey + 6], [x, ey - 20], [x + ew * 0.8, ey + 6]), 6); continue; }
    const top = ey - eh * 0.62, bot = ey + eh * 0.5;
    const eye: P[] = [...qc([x - ew, ey - 2], [x - ew * 0.2, top - 10], [x + ew, ey - 8]), ...qc([x + ew, ey - 8], [x + ew * 0.6, bot + 8], [x - ew * 0.6, bot]).slice(1), ...qc([x - ew * 0.6, bot], [x - ew, bot - 4], [x - ew, ey - 2]).slice(1)];
    p.shape(eye, "#fdfbf8", 0);
    p.clip(eye, () => {
      const ix = x + look - s * 2, iy = ey + 2;
      const gr = g.createLinearGradient(0, iy - eh * 0.6, 0, iy + eh * 0.6); gr.addColorStop(0, shadow(c.iris, 0.55)); gr.addColorStop(0.55, c.iris); gr.addColorStop(1, light(c.iris, 0.35));
      p.ell(ix, iy, ew * 0.72, eh * 0.66, null, 0); g.fillStyle = gr; g.fill();
      p.ell(ix, iy - 2, ew * 0.36, eh * 0.38, shadow(c.iris, 0.35), 0);
      p.ell(ix - ew * 0.28, iy - eh * 0.28, ew * 0.2, eh * 0.18, "#ffffff", 0); // big catchlight
      p.ell(ix + ew * 0.3, iy + eh * 0.26, ew * 0.1, eh * 0.08, "#ffffff", 0);
      if (E.lids === "half" || halfLid) p.shape([[x - ew - 4, top - 20], [x + ew + 4, top - 20], [x + ew + 4, ey - eh * 0.12], [x - ew - 4, ey - eh * 0.02]], c.skin, 0);
    });
    // upper lash: thick, with a flick at the outer corner
    const hl = E.lids === "half" || halfLid;
    const lashY = hl ? ey - eh * 0.07 : 0;
    const lw = old ? 7 : 9; const lash = hl ? [[x - ew, lashY + 2], [x + ew, lashY - 4]] as P[] : qc([x - ew, ey - 2], [x - ew * 0.2, top - 10], [x + ew, ey - 8]);
    p.line(lash, lw);
    const oc: P = s > 0 ? lash[lash.length - 1] : lash[0];
    p.line([oc, [oc[0] + s * 12, oc[1] - 8]], 5);
    p.line(qc([x - ew * 0.5, bot + 2], [x, bot + 6], [x + ew * 0.5, bot + 1], 6), 2.4, shadow(c.skin, 0.6));
    if (old) p.line([[x + s * (ew + 6), ey + 8], [x + s * (ew + 16), ey + 12]], 2.4, shadow(c.skin, 0.62)); // crow's foot
    // brow (drawn over the bangs, like the references)
    const by = ey - (old ? 52 : 70) - 8;
    p.line([[x - s * ew * 0.6, by + E.brow * 0.6], [x + s * ew * 0.7, by - E.brow * 0.4 - 4]], old ? 7 : 5, shadow(c.hair, 0.6));
  }
  if (c.glasses) for (const s of [-1, 1]) {
    const x = cx + fdx + s * ex * (1 - 0.12 * fc * s);
    if (c.glasses === "round") p.ell(x, ey, ew + 6, ew + 4, null, 4);
    else p.shape([[x - ew - 6, ey - 26], [x + ew + 6, ey - 26], [x + ew + 4, ey + 24], [x - ew - 4, ey + 24]], null, 4);
    if (s > 0) p.line([[cx + fdx - ex * (1 + 0.12 * fc) + ew + 6, ey - 4], [cx + fdx + ex * (1 - 0.12 * fc) - ew - 6, ey - 4]], 4);
  }
  // nose, blush, mouth
  p.line([[cx + fdx * 1.2 + 6, ey + 50], [cx + fdx * 1.2 + 9, ey + 56]], 3, shadow(c.skin, 0.6));
  if (!old) for (const s of [-1, 1]) {
    g.save(); g.globalAlpha = 0.45; p.ell(cx + fdx + s * 92, ey + 50, 24, 10, "#f08a8a", 0); g.restore();
    for (let i = 0; i < 3; i++) p.line([[cx + fdx + s * (82 + i * 9), ey + 44], [cx + fdx + s * (77 + i * 9), ey + 55]], 2, "#e0707a");
  }
  const my = ey + 76;
  const M = E.mouth;
  g.save(); g.translate(fdx * 1.1, 0);
  if (M === "small") p.line(qc([cx - 10, my], [cx, my + 5], [cx + 10, my]), 3.4);
  else if (M === "smile") p.line(qc([cx - 18, my - 4], [cx, my + 10], [cx + 18, my - 4]), 3.6);
  else if (M === "grin") { p.shape([...qc([cx - 26, my - 6], [cx, my - 2], [cx + 26, my - 6]), ...qc([cx + 26, my - 6], [cx, my + 34], [cx - 26, my - 6]).slice(1)], "#8a2a3a", 3); p.shape(ellP(cx, my + 14, 12, 7), "#e86e78", 0); }
  else if (M === "smirk") p.line(qc([cx - 14, my + 2], [cx + 6, my + 4], [cx + 20, my - 8]), 3.6);
  else if (M === "flat") p.line([[cx - 14, my + 2], [cx + 14, my + 2]], 3.6);
  else if (M === "o") p.shape(ellP(cx, my + 6, 12, 16), "#8a2a3a", 3);
  else if (M === "frown") p.line(qc([cx - 16, my + 6], [cx, my - 6], [cx + 16, my + 6]), 3.6);
  g.restore();
};

export const chibiBones = (c: Chibi): Bones => {
  const stout = c.build === "stout";
  return { cx: 300, hipY: 700, hipW: stout ? 40 : 34, shY: 479, shW: (stout ? 118 : 96) - 8, neckY: 459, headY: 300, upArm: 100, foreArm: 92, thigh: 128, shin: 120, sole: 975 };
};

/** the pose a ChibiOpts asks for: legacy flags first, then the explicit pose on top */
export const chibiPose = (o: ChibiOpts): Pose => layer(
  o.walk ? cycles.walk(o.phase ?? 0, o.walk) : undefined,
  o.wave ? POSES.wave : undefined, o.akimbo ? POSES.akimbo : undefined, o.notepad ? POSES.hold : undefined,
  poseOf(o.pose),
);

export const drawChibi = (g: CanvasRenderingContext2D, c: Chibi, o: ChibiOpts = {}) => {
  const p = new Ink(g), expr = o.expr ?? "neutral", E = EYES[expr], old = c.age === "old", stout = c.build === "stout";
  const cx = 300, sole = 975, B = chibiBones(c);
  // ---------- proportions: head ~40 % of the height ----------
  const R = 150, hcy = 300, chinY = hcy + R * 1.1;
  const neckY = chinY - 6, shY = chinY + 14, hipY = 700;
  const tw = stout ? 118 : 96; // half shoulder width
  const pose = chibiPose(o), view: View = o.view ?? "front", fcg: 1 | -1 = (o.facing ?? 0) < 0 ? -1 : 1;
  const prop: ChibiProp | undefined = o.prop ?? (o.notepad ? "notepad" : undefined);
  const J = solve(B, pose, view, fcg);
  const fc = view === "front" ? (o.facing ?? 0) + (pose.turn ?? 0) * 0.6 : 0, fdx = fc * 26;
  const nodY = 22 * (pose.nod ?? 0) + 10 * (o.lookY ?? 0);
  g.save();
  if (c.kid) { g.translate(cx, sole); g.scale(0.8, 0.8); g.translate(-cx, -sole); }
  rootXf(g, B, pose);
  const sleeve = c.jacket ?? c.shirt;
  // which limb is the far one (drawn darker): front = screen-right side in shade; side = the L limbs are far
  const far = (i: number) => (view === "side" ? i === 0 : view === "back" ? i === 0 : i === 1);
  // ---------- legs ----------
  const leg = (i: number) => {
    const H = J.hip[i], K = J.kn[i], A = J.an[i], s = i ? 1 : -1, dk = far(i);
    const pc = dk ? shadow(c.pants) : c.pants;
    if (c.shorts) {
      const mid: P = [(H[0] + K[0]) / 2 * 0.4 + K[0] * 0.6, (H[1] + K[1]) / 2 * 0.4 + K[1] * 0.6];
      p.line([K, A], 40, LINE); p.line([K, A], 34, dk ? shadow(c.skin, 0.9) : c.skin);
      p.line([H, mid], 62, LINE); p.line([H, mid], 56, pc);
    } else { p.line([H, K, A], 58, LINE); p.line([H, K, A], 52, pc); }
    // shoe: below the ankle, toes out (front) or forward (side), turned by the shin and the foot angle
    const fa = (s < 0 ? pose.footL : pose.footR) ?? 0;
    const shin = J.anAng[i] - Math.PI / 2;
    g.save(); g.translate(A[0], A[1]);
    if (view === "side") { g.scale(fcg, 1); g.rotate(shin * fcg - fa * Math.PI / 180); p.shape([[-24, -10], [26, -10], [56, 18], [50, 34], [-24, 34]], dk ? shadow(c.shoes) : c.shoes, 3.2); }
    else { g.rotate(shin * 0.6 - s * fa * Math.PI / 360); const sd = view === "back" ? -s : s;
      p.shape([[-30, -6], [30 + sd * 10, -6], [36 + sd * 12, 26], [-34 + sd * 4, 34]], dk ? shadow(c.shoes) : c.shoes, 3.2); }
    g.restore();
  };
  // ---------- arms ----------
  const handAt = (i: number) => {
    const [hx, hy] = J.ha[i], a = J.haAng[i], hs: Hand = (i ? pose.handR : pose.handL) ?? "open", sk = far(i) ? shadow(c.skin, 0.9) : c.skin, s = i ? 1 : -1;
    g.save(); g.translate(hx, hy); g.rotate(a - Math.PI / 2);
    if (hs === "flat") p.ell(0, 10, 15, 24, sk, 3);
    else if (hs === "open") { p.ell(0, 8, 18, 21, sk, 3); p.ell(-s * 14, 0, 7, 11, sk, 2.6, -s * 0.5); }
    else { p.ell(0, 6, 18, 18, sk, 3);
      if (hs === "point") { p.line([[0, 14], [0, 46]], 15, LINE); p.line([[0, 14], [0, 46]], 10, sk); }
      if (hs === "peace") for (const d of [-1, 1]) { p.line([[d * 5, 12], [d * 14, 44]], 13, LINE); p.line([[d * 5, 12], [d * 14, 44]], 8, sk); }
      if (hs === "thumb") { g.rotate(-(a - Math.PI / 2)); p.line([[0, -6], [0, -34]], 15, LINE); p.line([[0, -6], [0, -34]], 10, sk); } }
    g.restore();
  };
  const arm = (i: number) => {
    const pts = [J.sh[i], J.el[i], J.ha[i]];
    p.line(pts, 44, LINE); p.line(pts, 38, far(i) ? shadow(sleeve) : sleeve);
    handAt(i);
  };
  const legOrder = view === "side" ? [0, 1] : [1, 0];
  legOrder.forEach(leg);
  [0, 1].filter((i) => J.z[i] < 1).sort((a) => (far(a) ? -1 : 1)).forEach(arm);
  // ---------- torso (rides the spine: lean about the pelvis, bend foreshortens) ----------
  g.save();
  g.translate(B.cx, B.hipY); g.rotate(J.lean); g.scale(1, 1 - 0.35 * (pose.bend ?? 0)); g.translate(-B.cx, -B.hipY);
  const tws = view === "side" ? tw * 0.66 : tw, tcx = view === "side" ? cx + fcg * 6 : cx;
  const torso: P[] = [[tcx - tws, shY + 8], ...qc([tcx - tws, shY + 8], [tcx - tws - 6, hipY - 60], [tcx - tws + 8, hipY + 8]).slice(1), [tcx + tws - 8, hipY + 8], ...qc([tcx + tws - 8, hipY + 8], [tcx + tws + 6 + (view === "side" ? fcg * 14 : 0), hipY - 60], [tcx + tws, shY + 8]).slice(1), [tcx, shY - 6]];
  p.shape(torso, c.jacket ?? c.shirt);
  p.clip(torso, () => { // cel shade on the far side + the belt shade
    const fs = view === "side" ? -fcg : 1;
    p.shape([[tcx + fs * tws * 0.35, shY - 20], [tcx + fs * (tws + 40), shY - 20], [tcx + fs * (tws + 40), hipY + 20], [tcx + fs * tws * 0.2, hipY + 20]], shadow(c.jacket ?? c.shirt), 0);
    p.shape([[tcx - tws - 10, hipY - 26], [tcx + tws + 10, hipY - 26], [tcx + tws + 10, hipY + 20], [tcx - tws - 10, hipY + 20]], shadow(c.jacket ?? c.shirt, 0.7), 0);
  });
  p.shape(torso, null);
  if (view === "back") p.line([[cx, shY + 30], [cx, hipY - 30]], 2.6, shadow(c.jacket ?? c.shirt, 0.6));
  else if (view === "side") { if (c.jacket) p.line(qc([tcx + fcg * (tws - 10), shY + 14], [tcx + fcg * (tws - 4), shY + 120], [tcx + fcg * (tws - 14), hipY - 6]), 3, shadow(c.jacket, 0.6)); }
  else if (c.jacket) {
    const V: P[] = [[cx - 42, shY], [cx, shY + 110], [cx + 42, shY]];
    p.shape(V, c.shirt, 2.6);
    if (c.tie) p.shape([[cx - 9, shY + 4], [cx + 9, shY + 4], [cx + 13, shY + 84], [cx, shY + 102], [cx - 13, shY + 84]], c.tie, 2.4);
    for (const s of [-1, 1]) p.shape([[cx + s * 42, shY], [cx + s * 6, shY + 106], [cx + s * 30, shY + 70], [cx + s * 62, shY + 10]], s > 0 ? shadow(c.jacket) : light(c.jacket, 0.1), 2.6);
    p.ell(cx + 10, shY + 140, 5, 5, light(c.jacket, 0.5), 2); p.ell(cx + 10, shY + 175, 5, 5, light(c.jacket, 0.5), 2);
  } else {
    p.shape([[cx - 38, shY - 2], [cx, shY + 34], [cx + 38, shY - 2], [cx + 30, shY + 14], [cx, shY + 46], [cx - 30, shY + 14]], light(c.shirt, 0.25), 2.6); // collar
  }
  g.restore();
  // ---------- arms over the torso, then the held prop ----------
  [0, 1].filter((i) => J.z[i] === 1).forEach(arm);
  const drawProp = () => {
    if (!prop) return;
    const L0 = J.ha[0], R0 = J.ha[1], m: P = [(L0[0] + R0[0]) / 2, (L0[1] + R0[1]) / 2];
    if (prop === "notepad") {
      g.save(); g.translate(L0[0] + 30, L0[1] - 30); g.rotate(-0.12);
      p.shape([[-40, -46], [36, -52], [42, 44], [-34, 50]], "#fbf6e8", 3); p.shape([[-40, -46], [36, -52], [36, -38], [-40, -32]], "#5a7ab0", 2.4);
      for (let k = 0; k < 3; k++) p.line([[-28, -14 + k * 16], [-4, -18 + k * 16], [22, -16 + k * 16]], 2.4, "#6a7a96");
      g.restore();
      p.line([[R0[0] + 2, R0[1] - 30], [R0[0] - 24, R0[1] + 14]], 9, LINE); p.line([[R0[0] + 2, R0[1] - 30], [R0[0] - 24, R0[1] + 14]], 5, "#e8b84a");
      handAt(0); handAt(1);
    } else if (prop === "phone") { const h = J.ha[1]; g.save(); g.translate(h[0], h[1] - 20); g.rotate(J.haAng[1] - Math.PI / 2 + Math.PI);
      p.shape([[-17, -30], [17, -30], [17, 30], [-17, 30]], "#2a2a36", 3); g.restore(); handAt(1); }
    else if (prop === "cup") { const h = J.ha[1]; p.shape([[h[0] - 22, h[1] - 44], [h[0] + 22, h[1] - 44], [h[0] + 18, h[1] + 8], [h[0] - 18, h[1] + 8]], "#f4efe6", 3); handAt(1); }
    else if (prop === "box") { p.shape([[m[0] - 90, m[1] - 120], [m[0] + 90, m[1] - 120], [m[0] + 90, m[1] + 30], [m[0] - 90, m[1] + 30]], "#c89a5a", 3.4);
      p.line([[m[0] - 90, m[1] - 70], [m[0] + 90, m[1] - 70]], 3, shadow("#c89a5a", 0.7)); handAt(0); handAt(1); }
    else if (prop === "stamp") { const h = J.ha[1]; p.shape([[h[0] - 10, h[1] - 50], [h[0] + 10, h[1] - 50], [h[0] + 10, h[1]], [h[0] - 10, h[1]]], "#6a3a2a", 3);
      p.shape([[h[0] - 26, h[1] + 4], [h[0] + 26, h[1] + 4], [h[0] + 26, h[1] + 24], [h[0] - 26, h[1] + 24]], "#3a3a44", 3); handAt(1); }
    else if (prop === "sign") { p.line([[m[0], m[1] + 60], [m[0], m[1] - 200]], 14, "#8a6a4a");
      p.shape([[m[0] - 110, m[1] - 330], [m[0] + 110, m[1] - 330], [m[0] + 110, m[1] - 190], [m[0] - 110, m[1] - 190]], "#f6f1e4", 3.4); handAt(0); handAt(1); }
  };
  if (view !== "back") drawProp();
  // ---------- head: rides the spine, then its own tilt about the neck ----------
  g.save();
  g.translate(J.neck[0], J.neck[1]); g.rotate(J.lean + J.tilt); g.translate(-cx, -neckY);
  p.shape([[cx - 26, neckY - 30], [cx + 26, neckY - 30], [cx + 24, shY + 6], [cx - 24, shY + 6]], shadow(c.skin, 0.86), 3);
  if (view === "front") headFront(); else if (view === "back") headBack(); else headSide();
  g.restore();
  [0, 1].filter((i) => J.z[i] === 2).forEach(arm);
  if (view === "back") drawProp();
  g.restore();

  function hats(dir: number) {
    if (c.hardhat) { // hard hat: dome + brim + ridge
      const hh = c.hardhat;
      const dome: P[] = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); dome.push([cx + R * 1.02 * Math.cos(a), hcy - R * 0.45 + R * 0.78 * Math.sin(a)]); }
      p.shape(dome, hh, 3.4);
      p.clip(dome, () => p.shape(ellP(cx + R * 0.7, hcy - R * 0.7, R * 0.5, R * 0.9), shadow(hh), 0));
      p.shape(dome, null, 3.4);
      p.shape([[cx - R * 1.18 + dir * 10, hcy - R * 0.5], [cx + R * 1.18 + dir * 10, hcy - R * 0.5], [cx + R * 1.1 + dir * 14, hcy - R * 0.36], [cx - R * 1.1 + dir * 6, hcy - R * 0.36]], shadow(hh, 0.88), 3.4);
      p.shape([[cx - 14, hcy - R * 1.22], [cx + 14, hcy - R * 1.22], [cx + 16, hcy - R * 0.5], [cx - 16, hcy - R * 0.5]], light(hh, 0.25), 3);
    } else if (c.cap) { // baseball cap: a low dome, a button, the brim out toward the facing side
      const hc2 = c.cap, dome: P[] = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); dome.push([cx + R * 1.04 * Math.cos(a), hcy - R * 0.4 + R * 0.72 * Math.sin(a)]); }
      p.shape(dome, hc2, 3.4);
      p.clip(dome, () => p.shape(ellP(cx + R * 0.75, hcy - R * 0.6, R * 0.5, R * 0.9), shadow(hc2), 0));
      p.shape(dome, null, 3.4);
      if (dir !== 9) { const bs = dir === 0 ? 1 : dir, bw = Math.abs(dir) === 1 && view === "side" ? 1.7 : 1;
        p.shape([[cx - R * 0.9 + bs * 20, hcy - R * 0.44], [cx + bs * R * 0.9 * bw + bs * 60, hcy - R * 0.44], [cx + bs * R * 0.86 * bw + bs * 70, hcy - R * 0.3], [cx - R * 0.86 + bs * 20, hcy - R * 0.32]].map(([x, y]) => [view === "side" ? cx + (x - cx) : x, y] as P), shadow(hc2, 0.85), 3.4); }
      p.ell(cx, hcy - R * 1.1, 10, 7, light(hc2, 0.3), 2.6);
    }
  }

  function headBack() {
    const w = R * 1.1, top = hcy - R * 1.12;
    p.shape(facePts(cx, hcy, R, old), c.skin);
    for (const s of [-1, 1]) p.ell(cx + s * R * 0.98, hcy + 20, 16, 26, shadow(c.skin, 0.9), 3);
    if (c.hairStyle === "bald-side") { p.shape([...qc([cx - R, hcy - 10], [cx, hcy + R * 0.7], [cx + R, hcy - 10]), [cx + R * 0.9, hcy + R * 0.5], [cx - R * 0.9, hcy + R * 0.5]], c.hair); }
    else {
      const bot = c.hairStyle === "long" ? shY + 150 : c.hairStyle === "bob" ? hcy + R * 0.95 : hcy + R * 0.75;
      const pts: P[] = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); pts.push([cx + w * Math.cos(a), hcy - 10 + (hcy - 10 - top) * Math.sin(a)]); }
      pts.push(...qc([cx + w * 0.98, hcy], [cx + w * 0.9, bot], [cx, bot + 20]).slice(1), ...qc([cx, bot + 20], [cx - w * 0.9, bot], [cx - w * 0.98, hcy]).slice(1));
      p.shape(pts, c.hair);
      for (let k = -2; k <= 2; k++) p.line(qc([cx + k * 30, hcy - R * 0.8], [cx + k * 38, hcy], [cx + k * 44, bot - 6]), 3, shadow(c.hair, 0.75));
    }
    hats(9);
  }

  function headSide() {
    const f = fcg, hcol = c.hair, top = hcy - R * 1.12, st = c.hairStyle;
    // hair back mass sits behind the skull on the back side
    if (st !== "bald-side") { const bot = st === "long" ? shY + 150 : st === "bob" ? hcy + R * 0.95 : hcy + R * 0.5;
      p.shape([[cx - f * R * 0.2, top + 10], ...qc([cx - f * R * 0.3, top], [cx - f * R * 1.3, hcy - R * 0.4], [cx - f * R * 1.02, bot]).slice(1), [cx - f * R * 0.3, bot - 10]], shadow(hcol, 0.82)); }
    // skull + face silhouette: round crown, the cheek and small chin forward
    const face: P[] = [];
    for (let i = 0; i <= 28; i++) { const a = Math.PI * (0.5 + i / 28 * 1.5); face.push([cx - f * 8 + f * R * 0.98 * Math.cos(a) * -1, hcy + R * 0.96 * Math.sin(a)]); }
    face.push(...qc([cx - f * 8 + f * R * 0.98, hcy], [cx + f * R * 1.04, hcy + R * 0.6], [cx + f * R * 0.62, hcy + R * 1.0]).slice(1),
      ...qc([cx + f * R * 0.62, hcy + R * 1.0], [cx + f * R * 0.4, hcy + R * 1.18], [cx - f * R * 0.05, hcy + R * 0.98]).slice(1));
    p.shape(face, c.skin);
    p.clip(face, () => p.shape(ellP(cx - f * R * 0.5, hcy + 50, R * 0.5, R * 0.9), shadow(c.skin, 0.92), 0));
    p.shape(face, null);
    p.ell(cx - f * R * 0.2, hcy + 34, 18, 28, shadow(c.skin, 0.94), 3); // ear
    // one eye toward the front, narrower; brow, nose tick, mouth at the front edge
    const ey = hcy + 44 + nodY, x = cx + f * R * 0.6, ew = (old ? 42 : 50) * 0.62, eh = (old ? 52 : 74) * E.open;
    const shut = (o.lid ?? 0) >= 0.75;
    if (shut || E.lids === "smile" || E.open === 0) p.line(qc([x - ew, ey + 4], [x, ey + (shut && E.lids !== "smile" ? 12 : -16)], [x + ew, ey + 2]), 6);
    else {
      const eye: P[] = [...qc([x - ew, ey - 4], [x, ey - eh * 0.62 - 8], [x + ew, ey - 6]), ...qc([x + ew, ey - 6], [x + ew * 0.4, ey + eh * 0.5 + 6], [x - ew, ey + eh * 0.4]).slice(1)];
      p.shape(eye, "#fdfbf8", 0);
      p.clip(eye, () => { const ix = x + f * 6; p.ell(ix, ey + 2, ew * 0.7, eh * 0.64, c.iris, 0); p.ell(ix, ey, ew * 0.34, eh * 0.36, shadow(c.iris, 0.35), 0); p.ell(ix - 8, ey - eh * 0.26, ew * 0.22, eh * 0.16, "#ffffff", 0);
        if (E.lids === "half" || (o.lid ?? 0) >= 0.4) p.shape([[x - ew - 4, ey - eh], [x + ew + 4, ey - eh], [x + ew + 4, ey - eh * 0.1], [x - ew - 4, ey - eh * 0.05]], c.skin, 0); });
      p.line(qc([x - ew, ey - 4], [x, ey - eh * 0.62 - 8], [x + ew, ey - 6]), old ? 7 : 9);
      p.line([[x + f * ew, ey - 6], [x + f * (ew + 10), ey - 14]], 5);
    }
    p.line([[x - f * ew * 0.6, ey - (old ? 52 : 70) - 8 + E.brow * 0.6], [x + f * ew * 0.8, ey - (old ? 52 : 70) - 12 - E.brow * 0.4]], old ? 7 : 5, shadow(hcol, 0.6));
    if (c.glasses) { if (c.glasses === "round") p.ell(x, ey, ew + 8, ew + 6, null, 4); else p.shape([[x - ew - 8, ey - 24], [x + ew + 6, ey - 24], [x + ew + 4, ey + 22], [x - ew - 6, ey + 22]], null, 4);
      p.line([[x - f * (ew + 8), ey - 6], [cx - f * R * 0.2, ey - 14]], 4); }
    if (!old) { g.save(); g.globalAlpha = 0.45; p.ell(x - f * 10, ey + 48, 20, 9, "#f08a8a", 0); g.restore(); }
    const my = ey + 76, mx = cx + f * R * 0.72;
    if (E.mouth === "grin" || E.mouth === "o") p.shape(ellP(mx, my + 6, 10, E.mouth === "o" ? 14 : 10), "#8a2a3a", 3);
    else p.line(qc([mx - f * 16, my + (E.mouth === "frown" ? 6 : -2)], [mx - f * 6, my + (E.mouth === "smile" || E.mouth === "smirk" ? 8 : E.mouth === "frown" ? -4 : 3)], [mx + f * 4, my]), 3.4);
    // hair: crown cap + bangs swept forward + a side lock in front of the ear
    if (st === "bald-side") { p.shape(lock([cx - f * R * 0.1, hcy - R * 0.3], [cx - f * R * 0.3, hcy + R * 0.3], 70, f * 10), hcol); }
    else {
      const capP: P[] = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); capP.push([cx - f * 6 + R * 1.06 * Math.cos(a), hcy - 8 + (hcy - 8 - top) * Math.sin(a)]); }
      capP.push([cx + f * R * 0.9, hcy - 30], [cx - f * R * 1.04, hcy + 20]);
      p.shape(capP, hcol);
      for (let k = 0; k < 4; k++) p.shape(lock([cx + f * (R * 0.1 + k * 30), hcy - R * 0.85], [cx + f * (R * 0.6 + k * 26), hcy - R * (st === "neat" ? 0.45 : 0.35) + k * 8], 50, f * 10), hcol, 3);
      p.shape(lock([cx - f * R * 0.05, hcy - R * 0.5], [cx + f * R * 0.05, st === "long" || st === "bob" ? hcy + R * 0.9 : hcy + R * 0.3], 52, f * 8), hcol, 3);
      if (st === "messy" && !c.hardhat && !c.cap) p.shape(lock([cx - f * 30, top + 30], [cx - f * 120, top - 20], 40, -f * 10), hcol, 3);
      if (!c.hardhat) { const [hr, hg, hb2] = hex(hcol), shine = hr + hg + hb2 < 180 ? "#5a6a8e" : light(hcol, 0.5);
        g.save(); g.globalAlpha = 0.6; p.line(qc([cx - f * R * 0.5, hcy - R * 0.72], [cx, hcy - R * 0.92], [cx + f * R * 0.4, hcy - R * 0.8]), 11, shine); g.restore(); }
    }
    hats(f);
  }

  function headFront() {
    // ---------- hair back mass ----------
    const hairBack = (): P[] => {
      const st = c.hairStyle, top = hcy - R * 1.12, w = R * (st === "long" ? 1.2 : st === "bob" ? 1.18 : 1.1);
      const bot = st === "long" ? shY + 150 : st === "bob" ? hcy + R * 0.95 : hcy + R * 0.25;
      if (st === "bald-side") return [];
      const pts: P[] = [];
      for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); pts.push([cx + w * Math.cos(a), hcy - 10 + (hcy - 10 - top) * Math.sin(a)]); }
      pts.push([cx + w * 0.98, bot], [cx - w * 0.98, bot]);
      return pts;
    };
    const hb = hairBack();
    if (hb.length) p.shape(hb, shadow(c.hair, 0.82));
    // ---------- face ----------
    const fp = facePts(cx, hcy, R, old);
    p.shape(fp, c.skin);
    p.clip(fp, () => { // cast shadow of the bangs + far-side cheek shade
      p.shape(ellP(cx + R * 0.95, hcy + 40, R * 0.38, R * 0.9), shadow(c.skin, 0.92), 0);
      if (c.hairStyle !== "bald-side") p.shape([[cx - R, hcy - R * 0.55], ...qc([cx - R, hcy - R * 0.36], [cx, hcy - R * 0.1], [cx + R, hcy - R * 0.36]), [cx + R, hcy - R * 0.55]], shadow(c.skin, 0.88), 0);
    });
    p.shape(fp, null);
    drawChibiFace(g, c, o, fc, nodY);
    // ---------- bangs + side locks + shine ----------
    const st = c.hairStyle, hcol = c.hair, top = hcy - R * 1.12;
    if (st === "bald-side") { // receding: a side band of hair over the ears, bare crown with a comb-over
      for (const s of [-1, 1]) p.shape(lock([cx + s * R * 0.82, hcy - R * 0.25], [cx + s * R * 1.0, hcy + R * 0.35], 46, s * 8), hcol);
      for (let i = 0; i < 4; i++) p.line(qc([cx - R * 0.6, hcy - R * 0.8 + i * 12], [cx, hcy - R * 1.02 + i * 10], [cx + R * 0.6, hcy - R * 0.72 + i * 12]), 6, shadow(hcol, 0.85));
    } else {
      const roots: P[] = [];
      const n = st === "neat" ? 7 : 9;
      for (let i = 0; i < n; i++) { const t = i / (n - 1), a = Math.PI * (1.08 + 0.84 * t); roots.push([cx + R * 0.95 * Math.cos(a), hcy - 12 + (hcy - 12 - top) * Math.sin(a) * 0.98]); }
      // cap of hair over the crown
      const cap: P[] = [];
      for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); cap.push([cx + R * 1.08 * Math.cos(a), hcy - 8 + (hcy - 8 - top) * Math.sin(a)]); }
      cap.push([cx + R * 1.02, hcy - 20], [cx - R * 1.02, hcy - 20]);
      p.shape(cap, hcol);
      const tipY = st === "neat" ? hcy - R * 0.5 : hcy - R * 0.4;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), sx = cx + (t - 0.5) * R * 1.9, jitter = st === "messy" ? ((i * 37) % 5 - 2) * 9 : 0;
        const tip: P = [sx + (t - 0.5) * 30 + (st === "neat" ? 20 : 0), tipY + jitter + Math.abs(t - 0.5) * 50];
        p.shape(lock([cx + (t - 0.5) * R * 1.4, hcy - R * 0.9], tip, st === "neat" ? 62 : 52, (t - 0.5) * 20), hcol, 3);
      }
      for (const s of [-1, 1]) p.shape(lock([cx + s * R * 0.92, hcy - R * 0.5], [cx + s * R * 0.98, st === "long" || st === "bob" ? hcy + R * 0.9 : hcy + R * 0.35], 56, s * 10), hcol, 3);
      if (st === "messy" && !c.hardhat && !c.cap) for (const s of [-1, 1]) p.shape(lock([cx + s * 40, top + 30], [cx + s * 110, top - 30], 40, s * 10), hcol, 3); // cowlick spikes
      // shine band ("angel ring")
      const [hr, hg, hb2] = hex(hcol), dark = hr + hg + hb2 < 180, shine = dark ? "#5a6a8e" : light(hcol, 0.5);
      if (!c.hardhat) { g.save(); g.globalAlpha = 0.6;
        for (let i = 0; i < 3; i++) { const t0 = 0.08 + i * 0.27, a0 = Math.PI * (1.18 + 0.64 * t0), a1 = a0 + 0.34;
          const r0 = R * 0.84, y0 = hcy - 8;
          p.line([[cx + r0 * Math.cos(a0), y0 + (y0 - top) * 0.86 * Math.sin(a0)], [cx + r0 * 0.97 * Math.cos(a1), y0 + (y0 - top) * 0.83 * Math.sin(a1)]], 11, shine); }
        g.restore(); }
      void roots;
    }
    hats(fc >= 0 ? (fc > 0.2 ? 1 : 0) : -1);
  }
};
