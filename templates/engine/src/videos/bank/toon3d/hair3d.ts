// hair3d.ts: the hair engine (2026-11-25). One data spec builds any hairstyle on any toon3d head, sized by the head
// radius: a cap over the skull with a hairline cut into bang points, side curtains, a back length, and extras
// (ponytail, twintails, buns, top bun, braid, side locks, a curl, an ahoge, spikes) with accent tips.
// Hanging pieces (tails, braids, long backs, side locks) fall toward world-down from the head's own rotation, so hair
// hangs right when the character nods, lies or falls, and they sway / lift with the hairSway / hairLift pose channels.
// Everything is a pure function of the pose (no springs carried between frames: renders run out of order). Hanging
// pieces stay out of the ground scan.
import * as THREE from "three";
import type { Kit, Part, Pose3 } from "./toon3d";

export type HairExtra =
  | { kind: "ponytail"; at?: number; len?: number; thick?: number }
  | { kind: "twintails"; len?: number; thick?: number }
  | { kind: "buns"; size?: number }
  | { kind: "bun"; size?: number }
  | { kind: "braid"; len?: number; side?: -1 | 1 }
  | { kind: "sidelock"; side: -1 | 1; len?: number }
  | { kind: "curl"; size?: number; thick?: number } | { kind: "ahoge"; size?: number }
  | { kind: "spikes"; count?: number; len?: number };
export type HairSpec = {
  color: string; tips?: string; shade?: number;
  /** the cap: cover = how far down it reaches (fraction of the sphere, 0.55 short .. 0.75 bob); hairline = forehead
   *  height (R); arch = how fast the hairline rises toward the temples; bangs = number of bang points (0 = a straight
   *  fringe); depth = how far the points drop; part = -1..1 sweeps the hairline down on one side; volume = shell size */
  cap?: { cover?: number; hairline?: number; arch?: number; bangs?: number; depth?: number; part?: number; volume?: number; wide?: number;
    /** under a hat: the shell above this height (R) tucks inside the skull, so no hair or hair outline pokes through the hat */
    top?: number;
    /** how low the hair reaches beside the face (sideY) and at the back of the neck (napeY), in R; defaults follow back */
    sideY?: number; napeY?: number };
  /** side curtains down past the cheeks: len = how far below the head centre (R) */
  sides?: { len?: number; width?: number;
    /** flare = the ends kick outward by this much (R) and taper to a point (0 = straight, the default) */
    flare?: number };
  /** the back: short (the cap only), bob (the cap reaches low), long (a sheet down the back) */
  back?: "short" | "bob" | "long"; backLen?: number;
  extras?: HairExtra[];
  /** decorative lighter spots painted on the cap (a sticker-style mark, not light): [yaw deg, pitch deg up, radius in R] */
  spots?: { color: string; at: [number, number, number][] };
};

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** a tapered, flattened strand along a curve (head-local or pivot-local points) */
const strandGeo = (pts: THREE.Vector3[], r0: number, taper: number, flat: number, from = 0, to = 1) => {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal"), n = 24, rs = 10;
  const sc = from === 0 && to === 1 ? curve : new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => curve.getPointAt(from + ((to - from) * i) / 12)), false, "centripetal"); // the [from, to] part (tips)
  const geo = new THREE.TubeGeometry(sc, n, r0, rs, false), pa = geo.attributes.position, fr = sc.computeFrenetFrames(n, false), c = v(0, 0, 0), q = v(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    const uu = from + (to - from) * (i / n), f = Math.max(0.12, 1 - taper * Math.pow(uu, 1.3)); sc.getPointAt(i / n, c);
    for (let j = 0; j <= rs; j++) { const ix = i * (rs + 1) + j; q.fromBufferAttribute(pa, ix).sub(c);
      const b = fr.binormals[i], db = q.dot(b); q.addScaledVector(b, db * (flat - 1)).multiplyScalar(f).add(c); pa.setXYZ(ix, q.x, q.y, q.z); }
  }
  geo.computeVertexNormals(); return geo;
};
type Hang = { pivot: THREE.Group; rest: THREE.Vector3; hang: number; sway: number };

/** build the hair as a head part; the update hook hangs and sways the loose pieces */
export const hairPart = (H: HairSpec): Part => ({
  socket: "head",
  build: (k: Kit) => {
    const R = k.R, g = new THREE.Group(), sh = H.shade ?? 0.78, hm = k.toon(H.color, sh), tip = H.tips ? k.toon(H.tips, sh) : hm, hangs: Hang[] = [];
    const longish = H.back === "bob" || H.back === "long";
    const C = { cover: 0.62, hairline: 0.3, arch: 0.3, bangs: 4, depth: 0.24, part: 0, volume: 1.07, wide: 1.04, sideY: longish ? -0.5 : 0.1, napeY: longish ? -0.8 : -0.55, ...(H.cap ?? {}) };
    const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // ---- the cap ----
    // the shell reaches low all round; its lower edge runs from the front hairline (bang points) past the side (sideY)
    // to the nape (napeY), so the back of the head is always covered. cover only bounds the sphere
    const shell = k.deform(new THREE.SphereGeometry(R * C.volume, 48, 36, 0, Math.PI * 2, 0, Math.PI * Math.max(C.cover, 0.9)), (p) => {
      const fz = p.z / (R * C.volume), ax = Math.abs(p.x) / R;
      const per = C.bangs > 0 ? 1.6 / C.bangs : 1, ph = Math.atan2(p.x, p.z) / per + 0.5, f = C.bangs > 0 ? Math.abs(ph - Math.floor(ph) - 0.5) * 2 : 0;
      let front = R * (C.hairline + C.arch * ax * ax + C.depth * f ** 1.5);
      if (C.part) front -= R * 0.2 * Math.abs(C.part) * Math.max(0, -Math.sign(C.part) * p.x / R);
      const side = R * (C.napeY + (C.sideY - C.napeY) * sm(-0.5, 0.0, fz)), minY = side + (front - side) * sm(0.05, 0.4, fz);
      // below the hairline the shell is a flat flap; tuck it inside the skull, or its outline shows as a second line beside the head's
      if (p.y < minY) { p.y = minY + (p.y - minY) * 0.1; p.x *= 0.94; p.z *= 0.94; }
      if (C.top !== undefined && p.y > R * C.top) p.multiplyScalar(0.7);
      p.x *= C.wide; p.z *= 0.93;
    });
    g.add(k.inked(shell, hm));
    // ---- side curtains (static: they sit on the cheeks) ----
    if (H.sides) for (const s of [-1, 1]) {
      const L = H.sides.len ?? 0.6, w = H.sides.width ?? 0.27, fl = H.sides.flare ?? 0, tp = fl ? 0.8 : 0.2;
      const pts = fl ? [v(s * 0.9 * R, 0.4 * R, 0.02 * R), v(s * 1.02 * R, -0.1 * R, 0.08 * R), v(s * 1.04 * R, -L * 0.75 * R, 0.1 * R), v(s * (1.04 + fl) * R, -L * R, 0.08 * R)]
        : [v(s * 0.9 * R, 0.4 * R, 0.02 * R), v(s * 1.0 * R, 0, 0.06 * R), v(s * 0.99 * R, -L * R, 0.08 * R)];
      g.add(k.inked(strandGeo(pts, w * R, tp, 0.55), hm));
      if (H.tips) g.add(k.inked(strandGeo(pts, w * R * 1.04, tp, 0.57, fl ? 0.62 : 0.78, 1), tip));
    }
    // a hanging piece: built along +rest from its pivot, rotated each pose
    const hanging = (at: THREE.Vector3, rest: THREE.Vector3, build: (grp: THREE.Group) => void, hang: number, sway = 1) => {
      const pivot = new THREE.Group(); pivot.position.copy(at); build(pivot); g.add(pivot); hangs.push({ pivot, rest: rest.clone().normalize(), hang, sway });
    };
    const tail = (len: number, thick: number, bend: number) => [v(0, 0, 0), v(0, -0.25 * len * R, -bend * R), v(0, -0.65 * len * R, -bend * 1.3 * R), v(0, -len * R, -bend * 1.1 * R)];
    // ---- back ----
    if (H.back === "long") for (const [x, lenK, sw] of [[-0.48, 0.92, 0.8], [0, 1, 0.6], [0.48, 0.95, 0.8]] as const) // three tapered strands, not one slab
      hanging(v(x * R, 0.15 * R, -0.72 * R), v(x * 0.25, -1, -0.15), (grp) => {
        const L = (H.backLen ?? 2.4) * lenK, pts = [v(0, 0.15 * R, 0), v(x * 0.15 * R, -0.5 * R, -0.14 * R), v(x * 0.1 * R, -L * R, -0.1 * R)];
        grp.add(k.inked(strandGeo(pts, 0.42 * R, 0.55, 0.45), hm, undefined, undefined, true, false));
        if (H.tips) grp.add(k.inked(strandGeo(pts, 0.44 * R, 0.55, 0.47, 0.8, 1), tip, undefined, undefined, true, false));
      }, 0.6, sw);
    for (const e of H.extras ?? []) {
      if (e.kind === "ponytail" || e.kind === "twintails") {
        const tw = e.kind === "twintails", len = e.len ?? (tw ? 2.0 : 2.2), th = e.thick ?? 0.24;
        for (const s of tw ? [-1, 1] : [0]) {
          const at = tw ? v(s * 0.86 * R, 0.42 * R, -0.3 * R) : v(0, ((e as { at?: number }).at ?? 0.5) * R, -0.98 * R);
          hanging(at, tw ? v(s * 0.45, -1, -0.15) : v(0, -1, -0.35), (grp) => {
            const pts = tail(len, th, tw ? 0.12 : 0.35).map((p) => tw ? p.applyAxisAngle(v(0, 0, 1), s * 0.42) : p);
            grp.add(k.inked(strandGeo(pts, th * R, 0.65, 0.78), hm, undefined, undefined, true, false));
            if (H.tips) grp.add(k.inked(strandGeo(pts, th * R * 1.04, 0.65, 0.8, 0.72, 1), tip, undefined, undefined, true, false));
            const tie = k.inked(new THREE.TorusGeometry(th * R * 0.82, th * R * 0.28, 8, 20), k.toon(H.tips ?? "#e8507a", 0.8), [0, -0.02 * R, 0], undefined, true, false);
            tie.rotation.x = Math.PI / 2; grp.add(tie);
          }, 0.85);
        }
      } else if (e.kind === "braid") {
        const s = e.side ?? 0, len = e.len ?? 2.0;
        hanging(s ? v(s * 0.8 * R, 0, 0.15 * R) : v(0, 0.3 * R, -0.95 * R), s ? v(s * 0.15, -1, 0.25) : v(0, -1, -0.3), (grp) => {
          const pts = s ? [v(0, 0, 0), v(0, -0.5 * len * R, 0.1 * R), v(0, -len * R, 0.12 * R)] : tail(len, 0.2, 0.3), curve = new THREE.CatmullRomCurve3(pts);
          for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, r = R * (0.2 - 0.08 * u), p = curve.getPointAt(u);
            grp.add(k.inked(new THREE.SphereGeometry(r, 14, 10), i === 8 && H.tips ? tip : hm, [p.x, p.y, p.z], [1.15, 0.85, 0.9], true, false)); }
        }, 0.8);
      } else if (e.kind === "sidelock") {
        const L = e.len ?? 1.3;
        hanging(v(e.side * 0.72 * R, 0.25 * R, 0.62 * R), v(e.side * 0.05, -1, 0.1), (grp) => {
          const pts = [v(0, 0, 0), v(0.04 * e.side * R, -0.5 * L * R, 0.06 * R), v(0, -L * R, 0.04 * R)];
          grp.add(k.inked(strandGeo(pts, 0.12 * R, 0.6, 0.5), hm, undefined, undefined, true, false));
          if (H.tips) grp.add(k.inked(strandGeo(pts, 0.125 * R, 0.6, 0.52, 0.75, 1), tip, undefined, undefined, true, false));
        }, 0.5, 0.7);
      } else if (e.kind === "buns" || e.kind === "bun") {
        const sz = e.size ?? (e.kind === "bun" ? 0.42 : 0.36);
        for (const s of e.kind === "bun" ? [0] : [-1, 1]) {
          const at: [number, number, number] = e.kind === "bun" ? [0, 1.02 * R, -0.3 * R] : [s * 0.72 * R, 0.78 * R, -0.15 * R];
          g.add(k.inked(new THREE.SphereGeometry(R * sz, 24, 16), hm, at));
          if (H.tips) { const ring = k.inked(new THREE.TorusGeometry(R * sz * 0.83, R * 0.06, 8, 24), tip, [at[0] * 0.92, at[1] - sz * 0.45 * R, at[2]]); ring.rotation.set(Math.PI / 2 - 0.3, 0, s * 0.5); g.add(ring); }
        }
      } else if (e.kind === "spikes") {
        const n = e.count ?? 5, L = e.len ?? 0.7;
        for (let i = 0; i < n; i++) {
          const a = -1.1 + (2.2 * i) / Math.max(1, n - 1), back = i % 2 ? -0.55 : -0.1, sp = new THREE.ConeGeometry(R * 0.22, R * L, 4, 1); sp.scale(1, 1, 0.55);
          const b = k.inked(sp, hm, [Math.sin(a) * 0.62 * R, (0.92 - 0.2 * Math.abs(a)) * R, back * R]); b.rotation.set(back * 1.2, 0, -a * 0.75); g.add(b);
          if (H.tips) { const tp = new THREE.ConeGeometry(R * 0.11, R * L * 0.42, 4, 1); tp.scale(1, 1, 0.55); b.add(k.inked(tp, tip, [0, R * L * 0.32, 0])); }
        }
      } else if (e.kind === "curl") {
        const z = e.size ?? 1, pts = [v(0, R * 1.0, -R * 0.05), v(R * 0.04 * z, R * (1 + 0.25 * z), -R * 0.05)];
        for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI * 1.7, r0 = R * z * (0.2 - 0.1 * (i / 16)); pts.push(v(R * 0.22 * z - Math.cos(a) * r0, R * (1 + 0.42 * z) + Math.sin(a) * r0, -R * 0.05)); }
        g.add(k.inked(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, R * (e.thick ?? 0.04), 8, false), tip, undefined, undefined, true, false));
      } else if (e.kind === "ahoge") {
        const z = e.size ?? 1, pts = [v(0, 1.0 * R, 0), v(0.05 * z * R, (1 + 0.35 * z) * R, 0.12 * R), v(0.25 * z * R, (1 + 0.48 * z) * R, 0.25 * R), v(0.38 * z * R, (1 + 0.32 * z) * R, 0.3 * R)];
        g.add(k.inked(strandGeo(pts, 0.07 * z * R, 0.85, 0.6), hm, undefined, undefined, true, false));
      }
    }
    if (H.spots) { const sm2 = k.toon(H.spots.color, 1), zAx = v(0, 0, 1);
      for (const [yw, pt, r] of H.spots.at) { const a = (yw * Math.PI) / 180, b = (pt * Math.PI) / 180, n = v(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)), rv = R * C.volume * 1.005;
        const d = k.inked(k.SPH, sm2, [n.x * rv * C.wide, n.y * rv, n.z * rv * 0.93], [r * R, r * R, 0.012 * R], false, false); d.quaternion.setFromUnitVectors(zAx, n); g.add(d); } }
    g.userData.hangs = hangs;
    return g;
  },
  update: (o: THREE.Object3D, p: Pose3) => {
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
