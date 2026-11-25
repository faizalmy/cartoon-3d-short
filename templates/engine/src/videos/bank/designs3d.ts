// designs3d.ts: character designs for toon3d.ts. A design is data (proportions in metres, colours) plus small builders
// (head shape, a face drawing, hair / hats as parts). Any design takes every pose in poses3d.ts.
//   chibiDesign(c)          the immigrants film cast: head ~40 % of the height, the 2D chibi face (chibi.ts)
//   chibiDesign(c, "tall")  the same outfit, face and hair on a 7-head adult
//   beanDesign(b)           a bean: tall bean head, no neck, stick limbs, dot hands, ink-dot face
//   ricksDesign(r)          the Ricks Clips build: round head, 3.5 heads tall, bean torso, thin ink limbs, lidded deadpan eyes
//   stickerDesign(s)        sticker chibi: 2.5 heads, wide soft-square head, big lashed eyes set low, flat blush, heavy violet ink
// To add a design: copy one of these, change the Body numbers (check: shY + torsoTop sits under the chin, upArm +
// foreArm reaches about the hip, thigh + shin + ankleUp ~= hipY), give it a face drawing and parts. Nothing in the
// engine or the poses changes.
import * as THREE from "three";
import { Body, Design, Kit, Part, Pose3, Hand, defaultHands, lighten, shadeDefault } from "./toon3d";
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

// ---------------- sticker ----------------
// A sticker-chibi build, from a private style study of hand-drawn sticker chibis (reports/research 2026-11-25): about
// 2.5 heads to the hair top, a wide soft-square head with full cheeks and a small round chin, big eyes set LOW and wide
// (heavy upper lash with a flick, coloured iris, two highlights, no lower line), big flat blush ovals with red ticks,
// no nose, a tiny red mouth that opens huge, broad hair wedges with one signature piece (a curl, buns or spikes) and
// accent tips, a heavy dark-violet line and near-flat fills. Characters are our own: a style, not a cast.
export type Sticker = {
  skin?: string; hair: string; tips?: string; eye: string; top: string; accent?: string; pants: string; shoes?: string;
  style: "bob" | "spiky" | "buns"; curl?: boolean;
  /** full = the complete figure, 4.5 heads (default); sticker = the 2.5-head crop look */
  build?: "full" | "sticker";
  /** robe = tunic with bell sleeves, dark cuffs, a scarf drape, a sash and a long A-line skirt with a button line;
   *  suit = jacket with lapels and a tie over trousers */
  outfit?: "robe" | "suit";
  skirt?: string; cuffs?: string; sash?: string; tie?: string;
};
const SINK = "#1d062e";
// sloped, narrow shoulders: the torso rounds off early into the neck
const slope = (t: number) => (1.04 - 0.1 * t) * (t < 0.7 ? 1 : Math.cos(((t - 0.7) / 0.3) * Math.PI * 0.42));
const stickerBody = (build: Sticker["build"], robe: boolean): Body => build === "sticker"
  ? { headR: 0.33, headY: 1.35, neckY: 1.03, neckR: 0.03, shY: 0.98, shW: 0.16, hipY: 0.63, hipW: 0.075, torsoW: 0.17, torsoD: 0.13, torsoTop: 0.04,
      upArm: 0.18, foreArm: 0.17, thigh: 0.28, shin: 0.28, ankleUp: 0.07, armR: 0.05, legR: 0.055, handR: 0.05, footL: 0.12, torsoShape: slope, sleeveFlare: robe ? 1.7 : 1.1, sleeveFrom: 0.4 }
  // full figure: hair top 1.70 m, head with hair ~0.38 m = 4.5 heads; chin to sash one head; hands at the upper thigh
  : { headR: 0.185, headY: 1.5, neckY: 1.28, neckR: 0.028, shY: 1.25, shW: 0.115, hipY: 0.86, hipW: 0.065, torsoW: 0.125, torsoD: 0.095, torsoTop: 0.05,
      upArm: 0.255, foreArm: 0.245, thigh: 0.39, shin: 0.39, ankleUp: 0.08, armR: 0.034, legR: 0.04, handR: 0.042, footL: 0.1, torsoShape: slope,
      sleeveFlare: robe ? 2.1 : 1.15, sleeveFrom: 0.45 };
/** hands with drawn-style fingers (open, flat), mittens for the rest, all with a dark cuff band reaching into the sleeve */
const stickerHands = (cuff?: string): Partial<Record<Hand, (k: Kit, s: number) => THREE.Object3D>> => {
  const fingers = (k: Kit, s: number, spread: number) => { const h = k.B.handR, sk = k.toon(k.D.colors.hand ?? k.D.colors.skin, 0.88), g = new THREE.Group();
    g.add(k.inked(SPHERE, sk, [0, -0.4 * h, 0], [0.95 * h, 0.85 * h, 0.5 * h]));
    for (let f = 0; f < 4; f++) { const x = (f - 1.5) * 0.42 * h, c = k.inked(new THREE.CapsuleGeometry(0.19 * h, (f === 0 || f === 3 ? 0.5 : 0.68) * h, 4, 8), sk, [x * (1 + spread), -1.2 * h + Math.abs(f - 1.5) * 0.12 * h, 0]);
      c.rotation.z = (f - 1.5) * spread * 0.35; g.add(c); }
    const th = k.inked(new THREE.CapsuleGeometry(0.2 * h, 0.5 * h, 4, 8), sk, [-s * 0.95 * h, -0.5 * h, 0.15 * h]); th.rotation.z = -s * 0.9; g.add(th);
    return g; };
  const withCuff = (f: (k: Kit, s: number) => THREE.Object3D) => (k: Kit, s: number) => { const g = new THREE.Group(); g.add(f(k, s));
    if (cuff) g.add(k.inked(new THREE.CylinderGeometry(k.B.handR * 0.78, k.B.handR * 0.86, k.B.handR * 1.3, 16), k.toon(cuff, 0.8), [0, k.B.handR * 0.45, 0]));
    return g; };
  const out: Partial<Record<Hand, (k: Kit, s: number) => THREE.Object3D>> = {};
  for (const n of Object.keys(defaultHands) as Hand[]) out[n] = withCuff(n === "open" ? (k, s) => fingers(k, s, 0.25) : n === "flat" ? (k, s) => fingers(k, s, 0) : defaultHands[n]);
  return out;
};
const SPHERE = new THREE.SphereGeometry(1, 24, 16);
const stickerHair = (s: Sticker): Part => ({ socket: "head", build: (k) => {
  const R = k.R, g = new THREE.Group(), hm = k.toon(s.hair, 0.8), tip = s.tips ? k.toon(s.tips, 0.8) : hm;
  const long = s.style === "bob";
  // the shell: covers crown, sides and back; the face opening sits under a forehead line
  const shell = k.deform(new THREE.SphereGeometry(R * 1.08, 48, 30, 0, Math.PI * 2, 0, Math.PI * (long ? 0.72 : 0.58)), (p) => {
    const fz = p.z / (R * 1.08), ax = Math.abs(p.x) / R;
    if (fz > 0.2) { // the hairline is cut into broad bang points (a few wide locks, never many thin ones)
      const per = s.style === "spiky" ? 0.34 : 0.46, ph = Math.atan2(p.x, p.z) / per + 0.5, f = Math.abs(ph - Math.floor(ph) - 0.5) * 2; // 0 at a lock tip, 1 between
      const minY = R * (0.2 + 0.3 * ax * ax + 0.24 * f ** 1.5); if (p.y < minY) p.y = minY + (p.y - minY) * 0.1; }
    p.x *= 1.06; p.z *= 0.92;
  });
  g.add(k.inked(shell, hm));
  if (long) for (const sd of [-1, 1]) { // bob side curtains down past the cheeks, ends in the accent colour
    const c = new THREE.CapsuleGeometry(R * 0.26, R * 0.75, 6, 16); c.scale(1, 1, 0.55);
    const b = k.inked(c, hm, [sd * R * 0.98, -R * 0.12, R * 0.05]); b.rotation.z = sd * 0.1; g.add(b);
    g.add(k.inked(new THREE.SphereGeometry(R * 0.27, 20, 12), tip, [sd * R * 1.0, -R * 0.56, R * 0.05], [1, 0.7, 0.58]));
  }
  if (s.style === "spiky") for (const [x, y, z, rz, rx] of [[-0.55, 0.85, -0.1, 0.7, 0], [0, 1.05, -0.15, 0, -0.2], [0.55, 0.85, -0.1, -0.7, 0], [-0.3, 0.6, -0.75, 0.35, -0.9], [0.3, 0.6, -0.75, -0.35, -0.9]]) {
    const sp = new THREE.ConeGeometry(R * 0.22, R * 0.7, 4, 1); sp.scale(1, 1, 0.55);
    const b = k.inked(sp, hm, [x * R, y * R, z * R]); b.rotation.set(rx, 0, rz); g.add(b);
    if (s.tips) { const tp = new THREE.ConeGeometry(R * 0.11, R * 0.3, 4, 1); tp.scale(1, 1, 0.55); const c = k.inked(tp, tip, [0, R * 0.22, 0]); b.add(c); }
  }
  if (s.style === "buns") for (const sd of [-1, 1]) {
    g.add(k.inked(new THREE.SphereGeometry(R * 0.36, 24, 16), hm, [sd * R * 0.72, R * 0.78, -R * 0.15]));
    if (s.tips) { const ring = k.inked(new THREE.TorusGeometry(R * 0.3, R * 0.06, 8, 24), tip, [sd * R * 0.66, R * 0.62, -R * 0.12]); ring.rotation.set(Math.PI / 2 - 0.3, 0, sd * 0.5); g.add(ring); }
  }
  if (s.curl) { // the signature curl antenna: a stem up from the crown, then a shrinking loop
    const pts: THREE.Vector3[] = [new THREE.Vector3(0, R * 1.0, -R * 0.05), new THREE.Vector3(R * 0.04, R * 1.25, -R * 0.05)];
    for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI * 1.7, r0 = R * (0.2 - 0.1 * (i / 16)); pts.push(new THREE.Vector3(R * 0.22 + Math.cos(a) * r0 * -1, R * 1.42 + Math.sin(a) * r0, -R * 0.05)); }
    g.add(k.inked(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, R * 0.04, 8, false), tip));
  }
  return g;
} });
/** the face in head radii (origin head centre, +y down): eyes low and wide, blush outside them, a tiny red mouth */
const stickerFace = (s: Sticker) => (g: CanvasRenderingContext2D, p: Pose3) => {
  const e = p.expr ?? "neutral", lid = p.lid ?? 0, lx = (p.look ?? 0) * 0.04, ly = (p.lookY ?? 0) * 0.03;
  g.lineCap = g.lineJoin = "round";
  // blush first, under everything: big flat ovals and three red ticks
  for (const sd of [-1, 1]) {
    g.fillStyle = "#eeacb9"; g.beginPath(); g.ellipse(sd * 0.5, 0.36, 0.2, 0.13, 0, 0, 7); g.fill();
    g.strokeStyle = "#d9475e"; g.lineWidth = 0.022; for (const d of [-0.07, 0, 0.07]) { g.beginPath(); g.moveTo(sd * 0.5 + d + 0.025, 0.33); g.lineTo(sd * 0.5 + d - 0.015, 0.39); g.stroke(); }
  }
  g.strokeStyle = g.fillStyle = SINK;
  const brow: Record<string, number> = { stern: 0.07, smug: 0.02, sad: -0.07, nervous: -0.07, shock: -0.1, grin: -0.04, laugh: -0.05 };
  for (const sd of [-1, 1]) {
    const x = sd * 0.38, y = 0.12;
    g.lineWidth = 0.065;
    if (e === "grin" || (e === "smile" && lid > 0.5)) { g.beginPath(); g.arc(x, y + 0.08, 0.15, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    else if (e === "laugh") { g.beginPath(); g.moveTo(x - sd * 0.15, y - 0.11); g.lineTo(x + sd * 0.07, y); g.lineTo(x - sd * 0.15, y + 0.11); g.stroke(); }
    else if (lid > 0.8) { g.beginPath(); g.moveTo(x - 0.17, y + 0.02); g.quadraticCurveTo(x, y + 0.08, x + 0.17, y + 0.02); g.stroke(); }
    else if (e === "shock") { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, y - 0.02, 0.2, 0.26, 0, 0, 7); g.fill(); g.lineWidth = 0.05; g.stroke();
      g.fillStyle = SINK; g.beginPath(); g.arc(x + lx, y + ly, 0.045, 0, 7); g.fill(); }
    else { // the big eye: white, coloured iris with a dark top band, pupil, two highlights, heavy upper lash with a flick
      const half = e === "smug" || e === "stern" ? 0.45 : e === "sad" ? 0.3 : 0, open = Math.max(half, lid);
      g.save(); g.beginPath(); g.ellipse(x, y, 0.19, 0.21, 0, 0, 7); g.clip();
      g.fillStyle = "#ffffff"; g.fillRect(x - 0.3, y - 0.3, 0.6, 0.6);
      const ix = x + lx, iy = y + 0.03 + ly;
      g.fillStyle = s.eye; g.beginPath(); g.ellipse(ix, iy, 0.15, 0.18, 0, 0, 7); g.fill();
      g.fillStyle = mixHex(s.eye, SINK, 0.45); g.beginPath(); g.ellipse(ix, iy - 0.12, 0.16, 0.12, 0, 0, 7); g.fill();
      g.fillStyle = mixHex(s.eye, SINK, 0.75); g.beginPath(); g.ellipse(ix, iy + 0.01, 0.06, 0.08, 0, 0, 7); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(ix - 0.05, iy - 0.06, 0.055, 0, 7); g.fill(); g.beginPath(); g.arc(ix + 0.06, iy + 0.07, 0.022, 0, 7); g.fill();
      if (open > 0) { g.fillStyle = s.skin ?? "#f7e8e1"; g.fillRect(x - 0.3, y - 0.3, 0.6, 0.09 + 0.42 * open); } // the lid comes down from the top
      g.restore();
      const top = y - 0.21 + 0.42 * open;
      g.lineWidth = 0.065; g.beginPath();
      if (open > 0) { g.moveTo(x - 0.2, top); g.quadraticCurveTo(x, top - 0.03, x + 0.2, top); } else g.ellipse(x, y, 0.19, 0.21, 0, Math.PI * 1.08, Math.PI * 1.94);
      g.stroke();
      g.beginPath(); g.moveTo(x + sd * 0.17, top + (open > 0 ? 0 : 0.06)); g.lineTo(x + sd * 0.27, top - 0.05); g.lineTo(x + sd * 0.15, top + (open > 0 ? 0.03 : 0.1)); g.closePath(); g.fill();
    }
    const b = brow[e] ?? 0; g.lineWidth = 0.035; g.beginPath(); // thin short brows, high (they may hide under the bangs)
    g.moveTo(sd * 0.27, -0.24 + b); g.quadraticCurveTo(sd * 0.36, -0.29 + b * 0.3, sd * 0.45, -0.27 - b * 0.4); g.stroke();
  }
  const mx = 0, my = 0.42, red = "#c23b4e";
  if (e === "grin" || e === "laugh" || e === "shock") { // the mouth opens huge
    const w = e === "laugh" ? 0.2 : e === "shock" ? 0.12 : 0.17, h = e === "shock" ? 0.26 : e === "laugh" ? 0.3 : 0.22;
    g.beginPath(); if (e === "shock") g.ellipse(mx, my + 0.12, w, h * 0.55, 0, 0, 7);
    else { g.moveTo(mx - w, my); g.lineTo(mx + w, my); g.quadraticCurveTo(mx + w, my + h, mx, my + h); g.quadraticCurveTo(mx - w, my + h, mx - w, my); g.closePath(); }
    g.fillStyle = "#6e1f33"; g.fill(); g.save(); g.clip(); g.fillStyle = "#df5e96"; g.beginPath(); g.ellipse(mx, my + h * 0.95, w * 0.65, h * 0.4, 0, 0, 7); g.fill(); g.restore();
    g.lineWidth = 0.035; g.strokeStyle = SINK; g.stroke();
  } else {
    g.strokeStyle = red; g.lineWidth = 0.032; g.beginPath();
    if (e === "smile") g.arc(mx, my - 0.06, 0.08, Math.PI * 0.2, Math.PI * 0.8);
    else if (e === "smug") { for (const sd of [-1, 1]) { g.moveTo(mx, my); g.arc(mx + sd * 0.04, my, 0.04, Math.PI, 0, sd < 0); } } // ":3"
    else if (e === "sad" || e === "nervous") { g.moveTo(mx - 0.07, my + 0.02); g.quadraticCurveTo(mx - 0.03, my - 0.02, mx, my + 0.01); g.quadraticCurveTo(mx + 0.03, my + 0.04, mx + 0.07, my); }
    else if (e === "stern") g.arc(mx, my + 0.07, 0.06, Math.PI * 1.25, Math.PI * 1.75);
    else { g.moveTo(mx - 0.04, my); g.lineTo(mx + 0.04, my); }
    g.stroke();
  }
};
export const stickerDesign = (s: Sticker): Design => {
  const skin = s.skin ?? "#f7e8e1", accent = s.accent ?? s.tips ?? s.hair, robe = (s.outfit ?? "robe") === "robe", build = s.build ?? "full";
  const skirtCol = s.skirt ?? mixHex(s.top, s.pants, 0.55), sash = s.sash ?? mixHex(skirtCol, SINK, 0.45), body = stickerBody(build, robe);
  return {
    name: `sticker-${build}-${robe ? "robe" : "suit"}`, body,
    colors: { skin, top: s.top, pants: s.pants, shoes: s.shoes ?? mixHex(s.pants, SINK, 0.5), line: SINK },
    // near-flat: skin barely shades; cloth and hair take one gentle violet step
    shadeOf: (hex, k) => k >= 0.85 ? mulHex(hex, [0.98, 0.95, 0.97]) : mulHex(hex, [0.84, 0.78, 0.88]),
    ink: 0.0042, inkBias: 0.2,
    head: { ears: false, deform: (p, R) => {
      p.x *= 1.05;
      if (p.y < 0) { const k = -p.y / R; p.x *= 1 - 0.22 * k ** 2.2; p.y *= 0.96; } // full cheeks, small round chin
      p.z *= 0.88;
    } },
    face: { draw: stickerFace(s) },
    hands: stickerHands(robe ? s.cuffs ?? mixHex(accent, SINK, 0.55) : undefined),
    skirt: robe ? { color: skirtCol, waist: build === "full" ? 0.09 : 0.06, hem: build === "full" ? 0.075 : 0.05, flare: build === "full" ? 0.27 : 0.24, depth: 0.8,
      tex: (g, w, h) => { // a sash at the waist, a seam and a button line down the front (u 0.5), a darker hem band
        g.fillStyle = sash; g.fillRect(0, 0, w, h * 0.075); g.fillStyle = mixHex(skirtCol, SINK, 0.2); g.fillRect(0, h * 0.965, w, h * 0.035);
        g.strokeStyle = SINK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h * 0.075); g.lineTo(w, h * 0.075); g.moveTo(w * 0.5, h * 0.075); g.lineTo(w * 0.5, h); g.stroke();
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(w * 0.5 + 12, h * (0.16 + i * 0.13), 6, 0, 7); g.fillStyle = mixHex(skirtCol, SINK, 0.5); g.fill(); }
      } } : undefined,
    torsoFront: (g, B) => {
      g.strokeStyle = SINK; g.lineWidth = B.torsoW * 0.05; g.lineJoin = "round"; const W = B.torsoW, chin = -(B.headY - B.headR * 0.96 - B.shY), waist = B.shY - B.hipY;
      if (robe) { // a scarf drape from the shoulders to a point mid chest, and a centre seam
        g.beginPath(); g.moveTo(0, chin + W * 0.6); g.lineTo(0, waist); g.stroke();
        g.beginPath(); g.moveTo(-W * 0.95, chin - 0.02); g.quadraticCurveTo(-W * 0.7, waist * 0.35, 0, waist * 0.62); g.quadraticCurveTo(W * 0.7, waist * 0.35, W * 0.95, chin - 0.02);
        g.lineTo(W * 0.35, chin - 0.02); g.lineTo(0, chin + W * 0.55); g.lineTo(-W * 0.35, chin - 0.02); g.closePath(); g.fillStyle = accent; g.fill(); g.stroke();
      } else { // suit: shirt V, a tie, lapels, two buttons
        const poly = (pts: [number, number][], fill: string) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); };
        poly([[-W * 0.45, chin], [0, chin + W * 1.4], [W * 0.45, chin]], "#f7f3ee");
        poly([[-W * 0.08, chin + W * 0.1], [W * 0.08, chin + W * 0.1], [W * 0.12, chin + W * 1.0], [0, chin + W * 1.2], [-W * 0.12, chin + W * 1.0]], s.tie ?? accent);
        for (const sd of [-1, 1]) poly([[sd * W * 0.45, chin], [sd * W * 0.06, chin + W * 1.45], [sd * W * 0.32, chin + W * 0.9], [sd * W * 0.75, chin + W * 0.15]], mixHex(s.top, SINK, sd > 0 ? 0.15 : 0));
        for (const yy of [1.75, 2.15]) { g.beginPath(); g.arc(W * 0.1, chin + W * yy, W * 0.05, 0, 7); g.fillStyle = mixHex(s.top, SINK, 0.5); g.fill(); }
      }
    },
    parts: [stickerHair(s)],
  };
};
