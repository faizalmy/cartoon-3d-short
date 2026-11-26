// hair3d.ts: the hair engine (2026-11-25, one hairline path since 2026-11-26). One data spec builds any hairstyle on
// any toon3d head, sized by the head radius: a cap over the skull with a free hairline all round the head (cap.edge),
// raised shapes on it (cap.bumps: a quiff, curls, a tousled crown), lines drawn on it (strokes: strands, a sheen band),
// side curtains, a back length, and extras (ponytail, twintails, buns, top bun, braid, side locks, spikes, a top tuft).
// Hanging pieces (tails, braids, long backs, side locks) fall toward world-down from the head's own rotation, so hair
// hangs right when the character nods, lies or falls, and they sway / lift with the hairSway / hairLift pose channels.
// Everything is a pure function of the pose (no springs carried between frames: renders run out of order). Hanging
// pieces stay out of the ground scan.
import * as THREE from "three";
import type { Kit, Part, Pose3 } from "./toon3d";
import { closedShell, deform, lighten } from "./toon3d";
import { resolveFace, drawBrows, browKey } from "./face3d";

export type HairExtra =
  | { kind: "ponytail"; at?: number; len?: number; thick?: number }
  | { kind: "twintails"; len?: number; thick?: number }
  | { kind: "buns"; size?: number }
  | { kind: "bun"; size?: number }
  | { kind: "braid"; len?: number; side?: -1 | 1 }
  | { kind: "sidelock"; side: -1 | 1; len?: number }
  | { kind: "spikes"; count?: number; len?: number }
  /** a teardrop standing on the crown: size 1 = 0.7 R tall; lean = tilt to the side (rad) */
  | { kind: "tuft"; size?: number; lean?: number };
export type HairSpec = {
  color: string; shade?: number;
  /** the cap: volume = shell size (1 = the skull), wide = sideways stretch */
  cap?: { volume?: number; wide?: number;
    /** under a hat: the shell above this height (R) tucks inside the skull, so no hair or hair outline pokes through the hat */
    top?: number;
    /** the hairline all round: points [degrees round the head (0 = front centre, 90 = the side, 180 = the back),
     *  height in R], joined by straight lines. Give only 0..180 and the line is mirrored. round = degrees of corner
     *  rounding (0 = sharp teeth). Default: a plain short cut */
    edge?: [number, number][]; round?: number;
    /** raised shapes on the cap: [yaw deg, pitch deg up, radius deg, height in R, sharp (0 = a round lump, 1 = a
     *  point, -1 = a flat-topped block)]. Overlapping shapes do not add up (the highest wins), so many small ones read as lumps. lean pushes
     *  every raised point [sideways, forward] by this much per unit of height (a swept quiff, tufts that lean).
     *  Ignored under a hat (top). over = how much of a raised shape stays at the hairline itself (0 = none, the
     *  default: the edge lies on the skull; 1 = all: curls that hang over the forehead) */
    bumps?: [number, number, number, number, number?][]; lean?: [number, number]; over?: number;
    /** the hair lies flat on the skull at its hairline (as the reference draws it: hair has no thickness at its edge)
     *  and rises to its full size over this many R above it (default 0.3) */
    hug?: number };
  /** side curtains down past the cheeks: len = how far below the head centre (R) */
  sides?: { len?: number; width?: number;
    /** flare = the ends kick outward by this much (R) and taper to a point (0 = straight, the default) */
    flare?: number };
  /** the back: short (the cap only), bob (the cap reaches low), long (strands round the back of the head) */
  back?: "short" | "bob" | "long"; backLen?: number;
  extras?: HairExtra[];
  /** lines drawn on the cap (it follows the raised shapes): at = [yaw deg, pitch deg up] points, w = width in R
   *  (default 0.07), color = default the ink line (a lighter hair colour makes a sheen band). The ends taper */
  strokes?: { at: [number, number][]; w?: number; color?: string }[];
};

/** the height (R) of a free hairline at an angle round the head: straight lines between the points, corners rounded over +-round degrees */
export const edgeAt = (edge: [number, number][], round: number, deg: number): number => {
  const pts = (edge.some((e) => e[0] < 0) ? edge : [...edge.filter((e) => e[0] > 0 && e[0] < 180).map((e) => [-e[0], e[1]] as [number, number]), ...edge]).slice().sort((a, b) => a[0] - b[0]);
  const lin = (d: number) => { d = ((((d + 180) % 360) + 360) % 360) - 180; const n = pts.length;
    for (let i = 0; i <= n; i++) { const a = i ? pts[i - 1] : [pts[n - 1][0] - 360, pts[n - 1][1]], b = i < n ? pts[i] : [pts[0][0] + 360, pts[0][1]];
      if (d <= b[0]) return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]); }
    return pts[n - 1][1]; };
  if (!round) return lin(deg);
  let y = 0; for (let i = -2; i <= 2; i++) y += lin(deg + (i * round) / 2); return y / 5;
};

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** a tapered, flattened strand along a curve (head-local or pivot-local points) */
const strandGeo = (pts: THREE.Vector3[], r0: number, taper: number, flat: number, belly = false) => {
  const sc = new THREE.CatmullRomCurve3(pts, false, "centripetal"), n = 24, rs = 10;
  const geo = new THREE.TubeGeometry(sc, n, r0, rs, false), pa = geo.attributes.position, fr = sc.computeFrenetFrames(n, false), c = v(0, 0, 0), q = v(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    // belly: a tail, narrow at the tie, full a third of the way down, then to a point. An even tube from behind read as a trunk
    const t = i / n, f = belly ? Math.max(0.1, (0.6 + 0.5 * Math.sin(Math.PI * Math.pow(t, 0.7))) * (1 - t * t * t)) : Math.max(0.12, 1 - taper * Math.pow(t, 1.3)); sc.getPointAt(t, c);
    for (let j = 0; j <= rs; j++) { const ix = i * (rs + 1) + j; q.fromBufferAttribute(pa, ix).sub(c);
      const b = fr.binormals[i], db = q.dot(b); q.addScaledVector(b, db * (flat - 1)).multiplyScalar(f).add(c); pa.setXYZ(ix, q.x, q.y, q.z); }
  }
  // both ends capped: an open end is a dark hole, and its hull throws loose lines. Normals are welded along the seam first and kept as they are (straight out
  // from the strand), so the hull does not rise over the capped root: that drew a hard line across the back of the head where long strands start
  return closedShell(deform(geo, () => {}));
};
type Hang = { pivot: THREE.Group; rest: THREE.Vector3; hang: number; sway: number };

/** build the hair as a head part; the update hook hangs and sways the loose pieces */
export const hairPart = (H: HairSpec): Part => ({
  socket: "head",
  build: (k: Kit) => {
    const R = k.R, g = new THREE.Group(), sh = H.shade ?? 0.78, hm = k.toon(H.color, sh), hangs: Hang[] = [];
    const C = { volume: 1.07, wide: 1.04, edge: [[0, 0.5], [45, 0.4], [60, 0], [120, -0.3], [180, -0.5]] as [number, number][], round: 4, ...(H.cap ?? {}) };
    const SEG = 96; // the hairline has teeth: fine columns keep their points
    const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // ---- the cap ----
    // The hairline is an open edge ON the shell: every vertex below it moves onto the hairline curve itself, so the
    // edge is a smooth line. (A tucked flap made the edge follow the mesh rows: a cracked stair-step at film size.)
    const RV = R * C.volume;
    const edgeY = (lon: number) => Math.max(-RV * 0.98, Math.min(RV * 0.985, R * edgeAt(C.edge, C.round, (lon * 180) / Math.PI)));
    // raised shapes: each vertex above the hairline moves out by the highest shape over it, fading to nothing at the hairline (the edge stays on the skull)
    const dirOf = (yw: number, pt: number) => { const a = (yw * Math.PI) / 180, b = (pt * Math.PI) / 180; return v(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); };
    const B = C.top === undefined ? (C.bumps ?? []).map(([yw, pt, rad, h, sharp = 0]) => ({ n: dirOf(yw, pt), rad: (rad * Math.PI) / 180, h, sharp })) : [], nn = v(0, 0, 0);
    const raise = (p: THREE.Vector3, y: number) => { if (!B.length) return; nn.copy(p).normalize(); let L = 0;
      for (const b of B) { const a = nn.angleTo(b.n) / b.rad; if (a < 2.4) L = Math.max(L, b.h * (b.sharp < 0 ? 1 - sm(0.8, 1.2, a) : (1 - b.sharp) * Math.exp(-a * a) + b.sharp * Math.max(0, 1 - a))); }
      L *= Math.max(C.over ?? 0, sm(y, y + 0.22 * R, p.y)); if (L <= 0) return;
      p.multiplyScalar(1 + (L * R) / RV); if (C.lean) { p.x += C.lean[0] * L * R; p.z += C.lean[1] * L * R; } };
    // the skull under the hair: the point of the head's own shape at a longitude and a height
    const hd = k.D.head?.deform, skinAt = (lon: number, y: number, out: THREE.Vector3) => { let a = -1.5, b = 1.5;
      for (let i = 0; i < 18; i++) { const th = (a + b) / 2; out.set(R * Math.cos(th) * Math.sin(lon), R * Math.sin(th), R * Math.cos(th) * Math.cos(lon)); hd?.(out, R); if (out.y < y) a = th; else b = th; }
      return out; };
    // a point of the RV sphere to its place on the hair (y = the hairline height of its column): the squash, then pulled onto the skull near the
    // hairline, then what the raised shapes add. A lip standing off the skin hid the brows from the side and read as a helmet
    // How far a point is from the hairline is measured across the columns too: beside a steep piece of hairline (a tooth, a temple) a point is
    // close to it even when its own column's edge is far below. Measured straight down only, the shell made a cliff there, seen as a hole from the side
    const HUG = (C.hug ?? 0.3) * R, s0 = v(0, 0, 0), d0 = v(0, 0, 0), DL = (Math.PI * 2) / SEG, eMemo = new Map<number, number>();
    const eAt = (lon: number) => { const key = Math.round(lon / (DL / 4)); let y = eMemo.get(key); if (y === undefined) { y = edgeY(key * (DL / 4)); eMemo.set(key, y); } return y; };
    const place = (p: THREE.Vector3, y: number, lift = 1) => {
      const lon = Math.atan2(p.x, p.z), py = p.y, rh = Math.hypot(p.x, p.z); let dist = Math.max(0, py - y);
      for (let j = -6; j <= 6; j++) if (j) dist = Math.min(dist, Math.hypot(j * DL * rh, Math.max(0, py - eAt(lon + j * DL))));
      const t = sm(0, HUG, dist); d0.copy(p); raise(d0, y); d0.sub(p);
      p.multiplyScalar(lift); p.x *= C.wide; p.z *= 0.93;
      if (t < 1) p.lerpVectors(skinAt(lon, py, s0).multiplyScalar(1.016 * lift), p, t);
      p.x += d0.x * C.wide; p.y += d0.y; p.z += d0.z * 0.93;
      if (C.top !== undefined && py > R * C.top) p.multiplyScalar(0.7);
    };
    const shell = k.deform(new THREE.SphereGeometry(RV, SEG, 54, 0, Math.PI * 2, 0, Math.PI * 0.9), (p) => {
      const lon = Math.round(Math.atan2(p.x, p.z) * 1e5) / 1e5, y = edgeY(lon);
      if (p.y < y) { const rh = Math.sqrt(RV * RV - y * y); p.set(rh * Math.sin(lon), y, rh * Math.cos(lon)); }
      place(p, y);
    });
    { // drop the triangles that collapsed onto the hairline
      const ix = shell.index!, P = shell.attributes.position, keep: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(P, ix.getX(i)); b.fromBufferAttribute(P, ix.getX(i + 1)); c.fromBufferAttribute(P, ix.getX(i + 2));
        if (b.sub(a).cross(c.sub(a)).length() > 1e-5 * R * R) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); }
      shell.setIndex(keep);
    }
    // the cap is open at the hairline: close its ink hull down to the head centre, or the outline lifts off the hair as a loose arc from behind
    { const cap = k.inked(shell, hm), hull = cap.children[1] as THREE.Mesh | undefined; if (hull) hull.geometry = closedShell(shell, v(0, 0, 0)); g.add(cap); }
    const edgeTris: number[] = []; // the hairline stroke's triangles: the brow layer covers them too
    { // an ink line along the hairline (the reference outlines hair against the skin): a stroke centred on the hair's own edge, just under it, so its upper
      // half hides under the hair and 0.07 R shows below. One quad a segment plus a disc at every point: quads that shared their offset points twisted at
      // sharp teeth and left holes. No stroke where the hairline is under a hat (the shell is shrunk there): a piece there is a stray sliver
      const N = SEG * 2, hw = 0.07 * R, pos: number[] = [], idx: number[] = [], ys: number[] = [], P: THREE.Vector3[] = [], n = v(0, 0, 0), a = v(0, 0, 0), e1 = v(0, 0, 0), e2 = v(0, 0, 0);
      for (let i = 0; i <= N; i++) { const lon = -Math.PI + (i / N) * Math.PI * 2, y = edgeY(lon), rh = Math.sqrt(RV * RV - y * y), c = v(rh * Math.sin(lon), y, rh * Math.cos(lon)); place(c, y, 0.992); ys.push(y); P.push(c); }
      const shown = (y: number) => C.top === undefined || y + 0.02 * R < R * C.top;
      const tri = (p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3) => { const k0 = pos.length / 3; pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
        if (n.subVectors(p1, p0).cross(a.subVectors(p2, p0)).dot(p0) < 0) idx.push(k0, k0 + 2, k0 + 1); else idx.push(k0, k0 + 1, k0 + 2); }; // wound to face out
      for (let i = 0; i < N; i++) { if (!shown(ys[i]) || !shown(ys[i + 1])) continue;
        const c = P[i], d = P[i + 1]; e1.subVectors(d, c); if (e1.lengthSq() < 1e-12) continue; e1.normalize(); e2.crossVectors(e1, c).normalize();
        const o = e2.clone().multiplyScalar(hw); tri(c.clone().add(o), c.clone().sub(o), d.clone().sub(o)); tri(c.clone().add(o), d.clone().sub(o), d.clone().add(o));
        for (let m = 0; m < 8; m++) { const a0 = (m / 8) * Math.PI * 2, a1 = ((m + 1) / 8) * Math.PI * 2;
          tri(c, c.clone().addScaledVector(e1, Math.cos(a0) * hw).addScaledVector(e2, Math.sin(a0) * hw), c.clone().addScaledVector(e1, Math.cos(a1) * hw).addScaledVector(e2, Math.sin(a1) * hw)); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.setIndex(idx); geo.computeVertexNormals();
      if (idx.length) g.add(k.inked(geo, k.toon(k.D.colors.line ?? "#241726", 1), undefined, undefined, false, false));
      for (const q of idx) edgeTris.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]);
    }
    // ---- brows over the hair: the brows are drawn again on the shell's own front and on the hairline stroke, so a brow that lifts past the hairline lies on the
    // hair and the hairline can sit at brow level (the reference draws the face last). Under a high or open hat too (it keeps the cut's hairline)
    const FS = k.D.face?.style;
    if (FS) {
      const [x0, x1, y0, y1] = k.D.face!.bounds ?? [-1.06, 1.06, -1.3, 0.85], pos: number[] = [], uv: number[] = [];
      // the shell's front and the hairline stroke: a brow that crosses the hairline is drawn over the ink line too, with its light rim, or the line swallows it
      for (const [A, sc] of [[shell.toNonIndexed().attributes.position.array, 1.008], [edgeTris, 1.01]] as [ArrayLike<number>, number][]) for (let i = 0; i < A.length; i += 9) {
        let ok = true; for (let j = 0; j < 9; j += 3) { const x = A[i + j], y = A[i + j + 1], z = A[i + j + 2]; // not the part tucked inside the skull under a hat: its steep rim showed pieces of brow at the hat's edge
          if (z < 0.2 * R || Math.abs(x) > 0.75 * R || y < 0.05 * R || Math.hypot(x, y, z) < 0.85 * R) ok = false; }
        if (ok) for (let j = 0; j < 9; j += 3) { const x = A[i + j], y = A[i + j + 1]; pos.push(x * sc, y * sc, A[i + j + 2] * sc); uv.push((x / R - x0) / (x1 - x0), (y / R - y0) / (y1 - y0)); }
      }
      const cv = document.createElement("canvas"); cv.width = 1024; cv.height = Math.round((1024 * (y1 - y0)) / (x1 - x0));
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }));
      g.add(m); g.userData.brows = { cv, tex, FS, x0, x1, y1, rim: lighten(H.color, 0.2), last: "" };
    }
    // ---- lines drawn on the cap: a ribbon just over the surface, tapered at both ends ----
    for (const st of H.strokes ?? []) {
      const M = 10 * (st.at.length - 1), hw = ((st.w ?? 0.07) * R) / 2, P: THREE.Vector3[] = [], pos: number[] = [], idx: number[] = [], t = v(0, 0, 0);
      for (let j = 0; j <= M; j++) { const u = (j / M) * (st.at.length - 1), i = Math.min(st.at.length - 2, Math.floor(u)), f = u - i, a = st.at[i], b = st.at[i + 1];
        const p = dirOf(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f).multiplyScalar(RV); place(p, edgeY(Math.atan2(p.x, p.z)), 1.006); P.push(p); }
      for (let j = 0; j <= M; j++) { t.subVectors(P[Math.min(M, j + 1)], P[Math.max(0, j - 1)]).cross(P[j]).normalize(); const w = hw * Math.max(0.12, Math.sin((Math.PI * j) / M) ** 0.6);
        pos.push(P[j].x - t.x * w, P[j].y - t.y * w, P[j].z - t.z * w, P[j].x + t.x * w, P[j].y + t.y * w, P[j].z + t.z * w); }
      for (let j = 0; j < M; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 3, j * 2, j * 2 + 3, j * 2 + 2);
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.setIndex(idx); geo.computeVertexNormals();
      g.add(k.inked(geo, k.toon(st.color ?? k.D.colors.line ?? "#241726", 1), undefined, undefined, false, false));
    }
    // ---- side curtains (static: they sit on the cheeks) ----
    if (H.sides) for (const s of [-1, 1]) {
      const L = H.sides.len ?? 0.6, w = H.sides.width ?? 0.27, fl = H.sides.flare ?? 0, tp = fl ? 0.8 : 0.2;
      const pts = fl ? [v(s * 0.9 * R, 0.4 * R, 0.02 * R), v(s * 1.02 * R, -0.1 * R, 0.08 * R), v(s * 1.04 * R, -L * 0.75 * R, 0.1 * R), v(s * (1.04 + fl) * R, -L * R, 0.08 * R)]
        : [v(s * 0.9 * R, 0.4 * R, 0.02 * R), v(s * 1.0 * R, 0, 0.06 * R), v(s * 0.99 * R, -L * R, 0.08 * R)];
      g.add(k.inked(strandGeo(pts, w * R, tp, 0.55), hm));
    }
    // a hanging piece: built along +rest from its pivot, rotated each pose
    const hanging = (at: THREE.Vector3, rest: THREE.Vector3, build: (grp: THREE.Group) => void, hang: number, sway = 1) => {
      const pivot = new THREE.Group(); pivot.position.copy(at); build(pivot); g.add(pivot); hangs.push({ pivot, rest: rest.clone().normalize(), hang, sway });
    };
    const tail = (len: number, thick: number, bend: number) => [v(0, 0, 0), v(0, -0.25 * len * R, -bend * R), v(0, -0.65 * len * R, -bend * 1.3 * R), v(0, -len * R, -bend * 1.1 * R)];
    // ---- back ----
    // long: three tapered strands on an arc round the back of the head, each turned to lie along it and rooted deep inside the cap. In a flat row
    // they read as a board from 3/4 behind, and their roots stood out of the cap as a hard line across the head
    if (H.back === "long") for (const [deg, lenK, sw] of [[-52, 0.92, 0.8], [0, 1, 0.6], [52, 0.95, 0.8]] as const) {
      const a = (deg * Math.PI) / 180, ox = Math.sin(a), oz = -Math.cos(a);
      hanging(v(ox * 0.6 * R, 0.2 * R, oz * 0.6 * R), v(ox * 0.15, -1, oz * 0.15), (grp) => {
        const L = (H.backLen ?? 2.4) * lenK, pts = [v(0, 0.1 * R, 0.25 * R), v(0, -0.5 * R, -0.24 * R), v(0, -L * R, -0.44 * R)]; // the tips stand off the back: at -0.2 they sank into the torso and their ends looked torn
        const m = k.inked(strandGeo(pts, 0.42 * R, 0.55, 0.45), hm, undefined, undefined, true, false); m.rotation.y = -a; grp.add(m);
      }, 0.6, sw);
    }
    for (const e of H.extras ?? []) {
      if (e.kind === "ponytail" || e.kind === "twintails") {
        const tw = e.kind === "twintails", len = e.len ?? (tw ? 1.7 : 1.8), th = e.thick ?? 0.3;
        for (const s of tw ? [-1, 1] : [0]) {
          const at = tw ? v(s * 0.86 * R, 0.42 * R, -0.3 * R) : v(0, ((e as { at?: number }).at ?? 0.5) * R, -0.98 * R);
          hanging(at, tw ? v(s * 0.45, -1, -0.15) : v(0, -1, -0.35), (grp) => {
            const pts = tail(len, th, tw ? 0.12 : 0.35).map((p) => tw ? p.applyAxisAngle(v(0, 0, 1), s * 0.42) : p);
            grp.add(k.inked(strandGeo(pts, th * R, 0.65, 0.78, true), hm, undefined, undefined, true, false));
            const tie = k.inked(new THREE.TorusGeometry(th * R * 0.56, th * R * 0.2, 8, 20), k.toon("#e8507a", 0.8), [0, -0.02 * R, 0], undefined, true, false);
            tie.rotation.x = Math.PI / 2; grp.add(tie);
          }, 0.85);
        }
      } else if (e.kind === "braid") {
        const s = e.side ?? 0, len = e.len ?? 2.0;
        hanging(s ? v(s * 0.8 * R, 0, 0.15 * R) : v(0, 0.3 * R, -0.95 * R), s ? v(s * 0.15, -1, 0.25) : v(0, -1, -0.3), (grp) => {
          const pts = s ? [v(0, 0, 0), v(0, -0.5 * len * R, 0.1 * R), v(0, -len * R, 0.12 * R)] : tail(len, 0.2, 0.3), curve = new THREE.CatmullRomCurve3(pts);
          for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, r = R * (0.2 - 0.08 * u), p = curve.getPointAt(u);
            grp.add(k.inked(new THREE.SphereGeometry(r, 14, 10), hm, [p.x, p.y, p.z], [1.15, 0.85, 0.9], true, false)); }
        }, 0.8);
      } else if (e.kind === "sidelock") {
        const L = e.len ?? 1.3;
        hanging(v(e.side * 0.72 * R, 0.25 * R, 0.62 * R), v(e.side * 0.05, -1, 0.1), (grp) => {
          const pts = [v(0, 0, 0), v(0.04 * e.side * R, -0.5 * L * R, 0.06 * R), v(0, -L * R, 0.04 * R)];
          grp.add(k.inked(strandGeo(pts, 0.12 * R, 0.6, 0.5), hm, undefined, undefined, true, false));
        }, 0.5, 0.7);
      } else if (e.kind === "buns" || e.kind === "bun") {
        const sz = e.size ?? (e.kind === "bun" ? 0.42 : 0.36);
        for (const s of e.kind === "bun" ? [0] : [-1, 1]) {
          const at: [number, number, number] = e.kind === "bun" ? [0, 1.02 * R, -0.3 * R] : [s * 0.72 * R, 0.78 * R, -0.15 * R];
          g.add(k.inked(new THREE.SphereGeometry(R * sz, 24, 16), hm, at));
        }
      } else if (e.kind === "spikes") {
        const n = e.count ?? 5, L = e.len ?? 0.7;
        for (let i = 0; i < n; i++) {
          const a = -1.1 + (2.2 * i) / Math.max(1, n - 1), back = i % 2 ? -0.55 : -0.1, sp = new THREE.ConeGeometry(R * 0.22, R * L, 4, 1); sp.scale(1, 1, 0.55);
          const b = k.inked(sp, hm, [Math.sin(a) * 0.62 * R, (0.92 - 0.2 * Math.abs(a)) * R, back * R]); b.rotation.set(back * 1.2, 0, -a * 0.75); g.add(b);
        }
      } else if (e.kind === "tuft") { // not solid: a pose that rests on the crown must not lift the body by the tuft
        const z = (e.size ?? 1) * R, prof = [[0, -0.08], [0.1, -0.02], [0.18, 0.1], [0.21, 0.24], [0.17, 0.4], [0.09, 0.54], [0.03, 0.64], [0, 0.7]].map(([r, y]) => new THREE.Vector2(r * z, y * z));
        const geo = new THREE.LatheGeometry(prof, 20); geo.scale(1, 1, 0.8);
        const b = k.inked(geo, hm, [0, RV * 0.97, -0.04 * R], undefined, true, false); b.rotation.set(-0.12, 0, -(e.lean ?? 0.14)); g.add(b);
      }
    }
    g.userData.hangs = hangs;
    return g;
  },
  update: (o: THREE.Object3D, p: Pose3) => {
    const br = o.userData.brows;
    if (br) { const f = resolveFace(p), key = browKey(br.FS, f);
      if (key !== br.last) { br.last = key; const c = br.cv.getContext("2d")!, s = br.cv.width / (br.x1 - br.x0);
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, br.cv.width, br.cv.height); c.setTransform(s, 0, 0, s, -br.x0 * s, br.y1 * s); drawBrows(c, br.FS, f, br.rim); br.tex.needsUpdate = true; } }
    const hangs = o.userData.hangs as Hang[]; if (!hangs?.length) return;
    const q = new THREE.Quaternion(); o.getWorldQuaternion(q); q.invert();
    const down = v(0, -1, 0).applyQuaternion(q), sway = p.hairSway ?? 0, lift = p.hairLift ?? 0, d = v(0, 0, 0), fwd = v(0, 0, 1);
    for (const h of hangs) {
      d.copy(h.rest).lerp(down, h.hang).normalize();
      if (sway) d.applyAxisAngle(fwd, sway * 0.5 * h.sway).normalize();
      if (lift) d.lerp(v(Math.sign(h.rest.x) * 0.6, 0.5, -0.6).normalize(), Math.min(1, lift) * 0.7).normalize();
      h.pivot.quaternion.setFromUnitVectors(h.rest, d);
    }
  },
});
