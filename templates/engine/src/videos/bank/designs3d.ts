// designs3d.ts: character designs for toon3d.ts. A design is data (proportions in metres, colours) plus small builders
// (head shape, a face drawing, hair / hats as parts). Any design takes every pose in poses3d.ts.
//   chibiDesign(c)          the immigrants film cast: head ~40 % of the height, the 2D chibi face (chibi.ts)
//   chibiDesign(c, "tall")  the same outfit, face and hair on a 7-head adult
//   beanDesign(b)           a bean: tall bean head, no neck, stick limbs, dot hands, ink-dot face
//   ricksDesign(r)          the Ricks Clips build: round head, 3.5 heads tall, bean torso, thin ink limbs, lidded deadpan eyes
// To add a design: copy one of these, change the Body numbers (check: shY + torsoTop sits under the chin, upArm +
// foreArm reaches about the hip, thigh + shin + ankleUp ~= hipY), give it a face drawing and parts. Nothing in the
// engine or the poses changes.
import * as THREE from "three";
import { Body, Design, Kit, Part, Pose3, lighten, shadeDefault } from "./toon3d";
import { Chibi, ChibiExpr, drawChibiFace } from "./chibi";

const SU = 0.00216; // the 2D card's design unit in metres (1000 units = 2.16 m)
const LINE = "#2a2230";

// ---------------- chibi ----------------
const chibiBody = (c: Chibi, build: "chibi" | "tall"): Body => {
  const stout = c.build === "stout";
  if (build === "tall") return { headR: 0.118, headY: 1.62, neckY: 1.47, neckR: 0.042, shY: 1.42, shW: stout ? 0.2 : 0.18, hipY: 0.93, hipW: stout ? 0.1 : 0.085,
    torsoW: stout ? 0.22 : 0.19, torsoD: stout ? 0.15 : 0.12, torsoTop: 0.05, upArm: 0.29, foreArm: 0.27, thigh: 0.44, shin: 0.42, ankleUp: 0.06,
    armR: 0.04, legR: 0.058, handR: 0.045, footL: 0.12 };
  const TW = (stout ? 118 : 96) * SU;
  return { headR: 150 * SU, headY: (975 - 300) * SU, neckY: (975 - 459) * SU, neckR: 26 * SU, shY: (975 - 499) * SU, shW: TW - 8 * SU,
    hipY: (975 - 690) * SU, hipW: (stout ? 40 : 34) * SU, torsoW: TW, torsoD: TW * 0.66, torsoTop: 40 * SU,
    upArm: 100 * SU, foreArm: 96 * SU, thigh: 128 * SU, shin: 124 * SU, ankleUp: 34 * SU, armR: 19 * SU, legR: 26 * SU, handR: 0.04, footL: 0.11 };
};

/** hair and hats for the chibi outfits, sized by the head radius (so they fit any build) */
const chibiHair = (c: Chibi): Part => ({ socket: "head", build: (k: Kit) => {
  const R = k.R, g = new THREE.Group(), hairM = k.toon(c.hair, 0.8), st = c.hairStyle, hatted = !!(c.hardhat || c.cap);
  if (st !== "bald-side") {
    const long = st === "long" || st === "bob";
    const shell = k.deform(new THREE.SphereGeometry(R * 1.07, 48, 30, 0, Math.PI * 2, 0, Math.PI * (long ? 0.78 : 0.68)), (p) => {
      const fz = p.z / (R * 1.07);
      if (fz > 0) { const minY = R * (0.22 + 0.2 * fz * fz); if (p.y < minY) p.y = minY + (p.y - minY) * 0.15; }
      p.z *= 0.95;
    });
    g.add(k.inked(shell, hairM));
    const n = st === "neat" ? 6 : 8; // bangs: pointed locks over the forehead, tips above the brows
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5, a = t * 1.6, lock = new THREE.ConeGeometry(R * (st === "neat" ? 0.26 : 0.22), R * 0.72, 4, 1); lock.scale(1, 1, 0.35); lock.rotateX(Math.PI);
      const b = k.inked(lock, hairM, [Math.sin(a) * R * 0.98, R * 0.62 - Math.abs(t) * R * 0.25 + (st === "messy" ? ((i * 37) % 5 - 2) * 0.03 * R : 0), Math.cos(a) * R * 0.9]);
      b.rotation.set(-0.35, a, st === "neat" ? -0.35 : -t * 0.6); g.add(b);
    }
    for (const s of [-1, 1]) { const lk = new THREE.ConeGeometry(R * 0.2, R * (long ? 1.5 : 0.95), 5, 1); lk.scale(1, 1, 0.45); lk.rotateX(Math.PI);
      const b = k.inked(lk, hairM, [s * R * 0.93, -R * (long ? 0.35 : 0.08), R * 0.12]); b.rotation.z = s * 0.12; g.add(b); }
    if (st === "messy" && !hatted) for (const [x, z, rz] of [[-0.35, -0.1, 0.5], [0.3, 0.05, -0.6], [0, -0.45, 0.1]]) {
      const sp = new THREE.ConeGeometry(R * 0.16, R * 0.5, 4, 1); sp.scale(1, 1, 0.5);
      const b = k.inked(sp, hairM, [x * R, R * 1.05, z * R]); b.rotation.set(-z, 0, rz); g.add(b); }
    if (long) { const back = new THREE.CapsuleGeometry(R * 0.85, R * (st === "long" ? 1.2 : 0.4), 8, 24); back.scale(1, 1, 0.45);
      g.add(k.inked(back, hairM, [0, -R * (st === "long" ? 0.85 : 0.45), -R * 0.55])); }
  } else g.add(k.inked(new THREE.SphereGeometry(R * 1.05, 40, 16, Math.PI * 0.9, Math.PI * 1.2, Math.PI * 0.36, Math.PI * 0.3), hairM, [0, 0, -R * 0.02], [1, 1, 0.94]));
  if (c.hardhat) {
    const hm = k.toon(c.hardhat, 0.8), dome = new THREE.SphereGeometry(R * 1.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    g.add(k.inked(dome, hm, [0, R * 0.32, -R * 0.02], [1, 0.92, 0.95]));
    g.add(k.inked(new THREE.CylinderGeometry(R * 1.38, R * 1.38, R * 0.07, 40), hm, [0, R * 0.32, R * 0.06], [1, 1, 0.95]));
    g.add(k.inked(dome, k.toon(lighten(c.hardhat, 0.2)), [0, R * 0.33, -R * 0.02], [0.14, 0.95, 0.98], false));
  } else if (c.cap) {
    const cm = k.toon(c.cap, 0.8), dome = new THREE.SphereGeometry(R * 1.16, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    g.add(k.inked(dome, cm, [0, R * 0.38, -R * 0.02], [1, 0.8, 1]));
    const brim = new THREE.CylinderGeometry(R * 0.75, R * 0.75, R * 0.06, 32, 1, false, -Math.PI / 2, Math.PI); brim.scale(1, 1, 1.15);
    g.add(k.inked(brim, k.toon(shadeDefault(c.cap, 0.88)), [0, R * 0.4, R * 0.75]));
  }
  return g;
} });

/** jacket front (lapels, shirt V, tie, buttons) or a collar; drawn in card design units from the shoulder centre */
const chibiFront = (c: Chibi) => (g: CanvasRenderingContext2D, B: Body) => {
  const s0 = B.torsoW / (96 * SU); g.scale(SU * s0, SU * s0); // card units, scaled to this torso
  const poly = (pts: [number, number][], fill: string) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); };
  g.lineJoin = "round"; g.strokeStyle = LINE; g.lineWidth = 2.6;
  const ny = -10;
  if (c.jacket) {
    poly([[-42, ny], [0, ny + 110], [42, ny]], c.shirt);
    if (c.tie) poly([[-9, ny + 4], [9, ny + 4], [13, ny + 84], [0, ny + 102], [-13, ny + 84]], c.tie);
    for (const s of [-1, 1]) poly([[s * 42, ny], [s * 6, ny + 106], [s * 30, ny + 70], [s * 62, ny + 10]], s > 0 ? shadeDefault(c.jacket) : lighten(c.jacket, 0.1));
    for (const yy of [140, 175]) { g.beginPath(); g.arc(10, ny + yy, 5, 0, 7); g.fillStyle = lighten(c.jacket, 0.5); g.fill(); g.stroke(); }
  } else poly([[-38, ny - 2], [0, ny + 34], [38, ny - 2], [30, ny + 14], [0, ny + 46], [-30, ny + 14]], lighten(c.shirt, 0.25));
  const belt = (B.shY - B.hipY) / (SU * s0);
  g.fillStyle = shadeDefault(c.jacket ?? c.shirt, 0.7); g.fillRect(-200, belt - 26, 400, 40);
};

export const chibiDesign = (c: Chibi, build: "chibi" | "tall" = "chibi"): Design => ({
  name: `chibi-${build}`,
  body: chibiBody(c, build),
  colors: { skin: c.skin, top: c.jacket ?? c.shirt, pants: c.pants, shoes: c.shoes },
  head: { deform: (p, R) => {
    const old = c.age === "old";
    if (p.y < 0) { const k = -p.y / R, fz = Math.max(0, p.z / R);
      p.x *= 1 - (old ? 0.3 : 0.42) * k ** 1.7; p.y *= 1 + (old ? 0.08 : 0.2) * k * (0.35 + 0.65 * fz); p.z *= 1 - 0.12 * k; }
    p.z *= 0.92;
  } },
  // the 2D chibi face, unchanged: card units with the head centre at (300, 300) and half-width 150
  face: { draw: (g, p: Pose3) => { g.scale(1 / 150, 1 / 150); g.translate(-300, -300);
    drawChibiFace(g, c, { expr: p.expr as ChibiExpr, lid: p.lid, look: p.look, lookY: p.lookY }, 0, 10 * (p.lookY ?? 0)); } },
  torsoFront: chibiFront(c),
  shorts: c.shorts,
  parts: [chibiHair(c)],
});

// ---------------- bean ----------------
export type Bean = { head: string; top: string; limbs?: string; shoes?: string; hat?: { color: string; kind: "cap" | "bowler" } };
/** a bean card in 3D: tall bean head (no neck), small bean body, stick limbs and dot hands in ink, an ink-dot face */
export const beanDesign = (b: Bean): Design => {
  const ink = b.limbs ?? LINE;
  const body: Body = { headR: 0.27, headY: 1.4, neckY: 1.08, neckR: 0, shY: 1.0, shW: 0.13, hipY: 0.56, hipW: 0.065,
    torsoW: 0.16, torsoD: 0.13, torsoTop: 0.06, upArm: 0.2, foreArm: 0.19, thigh: 0.26, shin: 0.25, ankleUp: 0.05,
    armR: 0.017, legR: 0.019, handR: 0.032, footL: 0.085, torsoShape: (t) => 0.62 + 0.38 * Math.sin(Math.min(1, t * 1.1) * Math.PI) };
  const hatPart: Part[] = b.hat ? [{ socket: "head", build: (k) => {
    const g = new THREE.Group(), R = k.R, m = k.toon(b.hat!.color, 0.8);
    if (b.hat!.kind === "bowler") { g.add(k.inked(new THREE.SphereGeometry(R * 0.82, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, R * 0.78, 0], [1, 0.9, 1]));
      g.add(k.inked(new THREE.CylinderGeometry(R * 1.12, R * 1.12, R * 0.06, 32), m, [0, R * 0.8, 0])); }
    else { g.add(k.inked(new THREE.SphereGeometry(R * 1.02, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, R * 0.62, 0], [1, 0.75, 1]));
      const brim = new THREE.CylinderGeometry(R * 0.7, R * 0.7, R * 0.06, 24, 1, false, -Math.PI / 2, Math.PI); g.add(k.inked(brim, k.toon(shadeDefault(b.hat!.color, 0.85)), [0, R * 0.66, R * 0.68])); }
    return g;
  } }] : [];
  return {
    name: "bean", body,
    colors: { skin: b.head, top: b.top, sleeve: ink, pants: ink, shoes: b.shoes ?? ink, hand: ink },
    head: { ears: false, deform: (p, R) => { p.y *= 1.16; if (p.y < 0) p.x *= 1 - 0.08 * (-p.y / R); p.z *= 0.9; } },
    face: { bounds: [-1.0, 1.0, -1.2, 1.0], draw: (g, p) => {
      const e = p.expr ?? "neutral", lid = p.lid ?? 0, lx = (p.look ?? 0) * 0.05, ly = (p.lookY ?? 0) * 0.04;
      g.fillStyle = g.strokeStyle = LINE; g.lineCap = "round"; g.lineWidth = 0.07;
      for (const s of [-1, 1]) {
        const x = s * 0.3 + lx, y = 0.05 + ly;
        if (lid > 0.75 || e === "grin") { g.beginPath(); g.arc(x, y + (e === "grin" ? 0.06 : -0.04), 0.1, e === "grin" ? Math.PI * 1.15 : Math.PI * 0.15, e === "grin" ? Math.PI * 1.85 : Math.PI * 0.85); g.stroke(); }
        else { g.beginPath(); g.ellipse(x, y, 0.085, 0.13 * (e === "shock" ? 1.3 : 1) * (1 - lid * 0.6), 0, 0, 7); g.fill();
          g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x - 0.025, y - 0.05, 0.025, 0, 7); g.fill(); g.fillStyle = LINE; }
        const bk = e === "stern" || e === "smug" ? 0.06 : e === "sad" ? -0.06 : e === "shock" ? -0.08 : 0; // inner brow down (+) / up (-)
        g.lineWidth = 0.075; g.beginPath(); g.moveTo(s * 0.12, -0.2 + bk); g.lineTo(s * 0.42, -0.24 - bk * 0.4); g.stroke(); g.lineWidth = 0.07;
      }
      g.beginPath();
      if (e === "smile" || e === "grin") { g.arc(0, 0.38, 0.15, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
      else if (e === "sad") { g.arc(0, 0.6, 0.14, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
      else if (e === "shock") { g.ellipse(0, 0.5, 0.07, 0.1, 0, 0, 7); g.fill(); }
      else if (e === "smug") { g.moveTo(-0.1, 0.5); g.quadraticCurveTo(0.08, 0.52, 0.17, 0.42); g.stroke(); }
      else { g.moveTo(-0.09, 0.5); g.lineTo(0.09, 0.5); g.stroke(); }
    } },
    parts: hatPart,
  };
};

// ---------------- ricks ----------------
// The Ricks Clips character build, from the measured study (references/reports/characters.md, 38 head fits, 15 body
// crops): a round head a little wider than tall (H/W 0.93, pointed crown, fuller jaw), no neck, a bean torso 0.8 head
// widths wide, thin limbs as ink-dark strokes, ink-dot hands, ~3.5 heads tall. Plum ink heavier on the shadow side, a
// soft lavender crescent on the face, a stronger soft gradient on clothes. Lidded deadpan eyes set close, tapered brows
// high, a short dash mouth. No blush, no catchlights, no nose. A style, not a character: build your own cast with it.
export type Ricks = {
  skin?: string; top: string; pants?: string; shoes?: string; build?: "adult" | "stout" | "kid";
  hair?: { color: string; style?: "short" | "side" };
  hat?: { color: string; kind: "cap" | "beanie" | "bowler" | "hardhat" };
  /** at most a few clothing marks, like the reference (it shows up to ~5 per torso) */
  detail?: ("buttons" | "belt" | "collar")[];
  /** facing-side brow sits higher: a skeptical regular */
  skeptic?: boolean;
};
const RINK = "#241726";
const mixHex = (a: string, b: string, t: number) => {
  const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)]; return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const mulHex = (c: string, m: [number, number, number]) => mixHex(c, c, 0).replace(/[0-9a-f]{2}/g, (v, i) => Math.min(255, Math.round(parseInt(v, 16) * m[(i - 1) / 2])).toString(16).padStart(2, "0"));
const ricksBody = (build: Ricks["build"]): Body => {
  // adult: head 0.5 m tall (W 0.538), chin -> torso bottom 1.1 HH, legs 1.4 HH, total 3.5 HH = 1.75 m
  const bean = (r0: number) => (t: number) => t < r0 ? Math.sqrt(Math.max(0, 1 - ((r0 - t) / r0) ** 2)) : (1 - 0.42 * ((t - r0) / (1 - r0)) ** 1.8) * (t < 0.9 ? 1 : Math.cos(((t - 0.9) / 0.1) * Math.PI * 0.42));
  if (build === "kid") return { headR: 0.258, headY: 1.13, neckY: 0.85, neckR: 0, shY: 0.8, shW: 0.12, hipY: 0.51, hipW: 0.06, torsoW: 0.185, torsoD: 0.15, torsoTop: 0.13,
    upArm: 0.15, foreArm: 0.14, thigh: 0.235, shin: 0.232, ankleUp: 0.035, armR: 0.013, legR: 0.015, handR: 0.028, footL: 0.09, torsoShape: bean(0.42) };
  const stout = build === "stout";
  return { headR: 0.269, headY: 1.5, neckY: 1.2, neckR: 0, shY: 1.12, shW: stout ? 0.17 : 0.15, hipY: 0.73, hipW: 0.07, torsoW: stout ? 0.245 : 0.215, torsoD: stout ? 0.2 : 0.17,
    torsoTop: 0.18, upArm: 0.2, foreArm: 0.19, thigh: 0.35, shin: 0.348, ankleUp: 0.04, armR: 0.0135, legR: 0.0155, handR: 0.03, footL: 0.1, torsoShape: bean(stout ? 0.4 : 0.36) };
};
/** hair shell and low hats: base edges sit about 30 % down the head, like the reference */
const ricksParts = (r: Ricks): Part[] => {
  const parts: Part[] = [];
  if (r.hair && !(r.hat && r.hat.kind !== "bowler")) parts.push({ socket: "head", build: (k) => {
    const R = k.R, side = r.hair!.style === "side";
    const shell = k.deform(new THREE.SphereGeometry(R * 1.05, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), (p) => {
      const fz = p.z / (R * 1.05); // front: hairline above the brows (sweeps lower on one side for "side")
      if (fz > 0) { const minY = R * (0.42 + 0.22 * fz * fz - (side ? 0.18 * Math.max(0, -p.x / R) : 0)); if (p.y < minY) p.y = minY + (p.y - minY) * 0.12; }
      p.y *= 0.95; p.z *= 0.93;
    });
    const g = new THREE.Group(); g.add(k.inked(shell, k.toon(r.hair!.color, 0.72))); return g;
  } });
  if (r.hat) parts.push({ socket: "head", build: (k) => {
    const R = k.R, g = new THREE.Group(), c = r.hat!.color, m = k.toon(c, 0.72), half = (rr: number) => new THREE.SphereGeometry(rr, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2);
    if (r.hat!.kind === "cap") {
      g.add(k.inked(half(R * 1.07), m, [0, R * 0.3, -R * 0.02], [1, 0.72, 0.98]));
      const brim = new THREE.CylinderGeometry(R * 0.72, R * 0.72, R * 0.06, 28, 1, false, -Math.PI / 2, Math.PI); brim.scale(1, 1, 1.1);
      g.add(k.inked(brim, k.toon(shadeDefault(c, 0.85), 0.72), [0, R * 0.32, R * 0.72]));
    } else if (r.hat!.kind === "beanie") {
      g.add(k.inked(half(R * 1.08), m, [0, R * 0.22, -R * 0.02], [1, 0.95, 0.98]));
      g.add(k.inked(new THREE.CylinderGeometry(R * 1.1, R * 1.1, R * 0.28, 36), k.toon(shadeDefault(c, 0.9), 0.72), [0, R * 0.32, -R * 0.02], [1, 1, 0.97]));
    } else if (r.hat!.kind === "hardhat") {
      g.add(k.inked(half(R * 1.12), m, [0, R * 0.3, -R * 0.02], [1, 0.86, 0.98]));
      g.add(k.inked(new THREE.CylinderGeometry(R * 1.3, R * 1.3, R * 0.06, 36), m, [0, R * 0.3, R * 0.06], [1, 1, 0.95]));
    } else {
      g.add(k.inked(half(R * 0.8), m, [0, R * 0.42, 0], [1, 0.95, 1]));
      g.add(k.inked(new THREE.CylinderGeometry(R * 1.15, R * 1.15, R * 0.06, 32), m, [0, R * 0.44, 0]));
      g.add(k.inked(new THREE.CylinderGeometry(R * 0.81, R * 0.81, R * 0.12, 32), k.toon(mixHex(c, RINK, 0.5), 0.72), [0, R * 0.52, 0]));
    }
    return g;
  } });
  return parts;
};
/** the face in head radii (origin head centre, +y down). Measured layout: eyes at +-0.26 R on the centre line,
 *  brows 0.40 R above, mouth 0.40 R below and a little toward screen right */
const ricksFace = (r: Ricks) => (g: CanvasRenderingContext2D, p: Pose3) => {
  const e = p.expr ?? "neutral", lid = p.lid ?? 0, lx = (p.look ?? 0) * 0.06, ly = (p.lookY ?? 0) * 0.05;
  g.fillStyle = g.strokeStyle = RINK; g.lineCap = g.lineJoin = "round";
  const brows: Record<string, [number, number]> = { stern: [0.07, -0.04], smug: [0, -0.03], sad: [-0.06, 0.04], nervous: [-0.06, 0.04], shock: [-0.14, -0.12], grin: [-0.06, -0.06], laugh: [-0.08, -0.08], smile: [0, -0.02] };
  const [bi, bo] = brows[e] ?? [0, -0.02];
  for (const s of [-1, 1]) {
    const x = s * 0.26 + lx, y = ly;
    if (e === "shock") { // white circles nearly touching, small pupils
      g.lineWidth = 0.06; g.fillStyle = "#ffffff"; g.beginPath(); g.arc(s * 0.235, y - 0.02, 0.21, 0, 7); g.fill(); g.stroke();
      g.fillStyle = RINK; g.beginPath(); g.arc(s * 0.235 + lx * 1.4, y - 0.02 + ly, 0.06, 0, 7); g.fill();
    } else if (lid > 0.75 || e === "laugh") { // closed: dash, or a squeezed > <
      g.lineWidth = 0.076; g.beginPath();
      if (e === "laugh") { g.moveTo(x - s * 0.12, y - 0.08); g.lineTo(x + s * 0.06, y); g.lineTo(x - s * 0.12, y + 0.08); } else { g.moveTo(x - 0.15, y); g.lineTo(x + 0.15, y); }
      g.stroke();
    } else if (e === "grin") { g.lineWidth = 0.076; g.beginPath(); g.arc(x, y + 0.06, 0.15, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else if (e === "smile" || e === "nervous") { const sc = e === "nervous" ? 0.8 : 1; g.beginPath(); g.ellipse(x, y, 0.076 * sc, 0.11 * sc * (1 - lid * 0.6), 0, 0, 7); g.fill(); }
    else { // the default deadpan: a lid line over a dark half disc
      const open = 1 - lid * 0.7, top = y - 0.03 + (e === "sad" ? 0.03 : 0);
      g.beginPath(); g.ellipse(x, top, 0.14, 0.12 * open, 0, 0, Math.PI); g.fill();
      g.lineWidth = 0.076; g.beginPath(); g.moveTo(x - 0.18, top - 0.005); g.quadraticCurveTo(x, top - 0.03, x + 0.18, top - 0.005); g.stroke();
    }
    // tapered brow: thick inner end, thin outer end
    const lift = r.skeptic && s > 0 ? -0.05 : 0, yi = -0.4 + bi + lift, yo = -0.42 + bo + lift, xi = s * 0.1, xo = s * 0.43;
    const nx = -(yo - yi), ny = xo - xi, nl = Math.hypot(nx, ny), [ux, uy] = [nx / nl, ny / nl];
    g.beginPath(); g.moveTo(xi + ux * 0.05, yi + uy * 0.05); g.lineTo(xo + ux * 0.025, yo + uy * 0.025); g.lineTo(xo - ux * 0.025, yo - uy * 0.025); g.lineTo(xi - ux * 0.05, yi - uy * 0.05); g.closePath(); g.fill();
    g.beginPath(); g.arc(xi, yi, 0.05, 0, 7); g.arc(xo, yo, 0.025, 0, 7); g.fill();
  }
  const mx = 0.06, my = 0.4; g.lineWidth = 0.08; g.beginPath();
  if (e === "grin" || e === "laugh") { // open D, white teeth band on top
    const w = e === "laugh" ? 0.32 : 0.24, h = e === "laugh" ? 0.22 : 0.16;
    g.moveTo(mx - w, my - 0.02); g.lineTo(mx + w, my - 0.02); g.quadraticCurveTo(mx + w, my + h * 1.3, mx, my + h * 1.3); g.quadraticCurveTo(mx - w, my + h * 1.3, mx - w, my - 0.02); g.closePath();
    g.fillStyle = "#5a1e28"; g.fill(); g.save(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(mx - w, my - 0.02, 2 * w, 0.07);
    if (e === "laugh") { g.fillStyle = "#e86e78"; g.beginPath(); g.ellipse(mx, my + h * 1.25, w * 0.5, h * 0.4, 0, 0, 7); g.fill(); }
    g.restore(); g.stroke();
  } else if (e === "shock") { g.ellipse(mx * 0.5, my + 0.12, 0.17, 0.21, 0, 0, 7); g.fillStyle = "#5a1e28"; g.fill(); g.stroke(); }
  else if (e === "smile" || e === "smug") { g.moveTo(mx - 0.14, my - 0.01); g.quadraticCurveTo(mx, my + (e === "smug" ? 0.04 : 0.09), mx + 0.15, my - (e === "smug" ? 0.06 : 0.01)); g.stroke(); }
  else if (e === "sad" || e === "stern") { g.arc(mx, my + 0.16, 0.13, Math.PI * 1.25, Math.PI * 1.75); g.stroke(); }
  else if (e === "nervous") { g.moveTo(mx - 0.18, my); for (let i = 1; i <= 6; i++) g.lineTo(mx - 0.18 + i * 0.06, my + (i % 2 ? -0.03 : 0.03)); g.stroke(); }
  else { g.moveTo(mx - 0.11, my + 0.012); g.lineTo(mx + 0.11, my - 0.012); g.stroke(); } // neutral: short tilted dash
};
const ricksFront = (r: Ricks) => (g: CanvasRenderingContext2D, B: Body) => {
  const d = r.detail ?? [], W = B.torsoW; g.strokeStyle = RINK; g.lineWidth = W * 0.035; g.lineJoin = "round";
  const chin = -(B.headY - B.headR * 0.93 - B.shY); // the collar tucks under the chin (origin = shoulder centre, +y down)
  if (d.includes("collar")) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * W * 0.04, chin + W * 0.2); g.lineTo(s * W * 0.5, chin - W * 0.02); g.lineTo(s * W * 0.46, chin + W * 0.3); g.closePath(); g.fillStyle = lighten(r.top, 0.7); g.fill(); g.stroke(); }
  if (d.includes("buttons")) for (const yy of [0.3, 0.6, 0.9]) { g.beginPath(); g.arc(0, chin + W * (0.45 + yy), W * 0.05, 0, 7); g.fillStyle = lighten(r.top, 0.6); g.fill(); g.stroke(); }
  if (d.includes("belt")) { const y = B.shY - B.hipY - 0.03; g.fillStyle = mixHex(r.pants ?? r.top, RINK, 0.6); g.fillRect(-W * 1.2, y, W * 2.4, W * 0.16); g.fillStyle = "#e8c45a"; g.fillRect(-W * 0.09, y + W * 0.01, W * 0.18, W * 0.14); }
};
export const ricksDesign = (r: Ricks): Design => {
  const skin = r.skin ?? "#fbf8f4", pants = r.pants ?? "#3d4440";
  return {
    name: `ricks-${r.build ?? "adult"}`, body: ricksBody(r.build),
    colors: { skin, top: r.top, sleeve: mixHex(r.top, RINK, 0.5), pants: mixHex(pants, RINK, 0.55), shoes: r.shoes ?? RINK, hand: RINK, line: RINK },
    // face/skin (k 0.88): a faint lavender crescent; clothes: a much stronger fall-off, as measured
    shadeOf: (hex, k) => k >= 0.85 ? mulHex(hex, [0.93, 0.9, 0.97]) : mulHex(hex, [0.64, 0.6, 0.7]),
    soft: 0.28, inkBias: 0.45, ink: 0.003,
    head: { ears: false, deform: (p, R) => {
      const h = Math.hypot(p.x, p.z), th = Math.atan2(p.y, h), n = p.y > 0 ? 1.75 : 2.3;
      const rr = (Math.abs(Math.cos(th)) ** n + Math.abs(Math.sin(th)) ** n) ** (-1 / n); // superellipse: pointed crown, full jaw
      const wide = rr * (1 + 0.12 * (p.y / R)); // narrower toward the chin
      p.x *= wide; p.z *= wide * 0.92; p.y *= rr * 0.93;
    } },
    face: { bounds: [-1.0, 1.0, -1.0, 0.95], draw: ricksFace(r) },
    // feet: short round-capped ink strokes pointing forward (the reference draws them 0.15-0.25 head widths long)
    shoe: (k) => { const L = k.B.footL, geo = new THREE.CapsuleGeometry(L * 0.2, L * 0.6, 6, 12); geo.rotateX(Math.PI / 2);
      return k.inked(geo, k.toon(r.shoes ?? RINK, 0.7), [0, -0.1 * L, 0.3 * L]); },
    torsoFront: r.detail?.length ? ricksFront(r) : undefined,
    parts: ricksParts(r),
  };
};
