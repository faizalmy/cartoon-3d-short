// designs3d.ts: character designs for toon3d.ts. A design is data (proportions in metres, colours) plus small builders
// (head shape, a face drawing, hair / hats as parts). Any design takes every pose in poses3d.ts.
//   ricksDesign(r)   THE DEFAULT (Faizal 2026-11-25): the Ricks Clips build, round head, 3.5 heads tall, bean torso,
//                    thin ink limbs, lidded deadpan eyes.
// Parked, not in use (Faizal dropped chibi characters 2026-11-25): chibiDesign and stickerDesign in parked/.
// To add a design: copy ricksDesign, change the Body numbers (check: shY + torsoTop sits under the chin, upArm +
// foreArm reaches about the hip, thigh + shin + ankleUp ~= hipY), give it a face style and parts. Nothing in the
// engine or the poses changes.
import * as THREE from "three";
import { Body, Design, Kit, Part, FaceStyle, lighten, shadeDefault } from "./toon3d";
import { hairPart } from "./hair3d";

// ---------------- ricks ----------------
// The Ricks Clips character build, from the measured study (references/reports/characters.md, 38 head fits, 15 body
// crops): a round head a little wider than tall (H/W 0.93, pointed crown, fuller jaw), no neck, a bean torso 0.8 head
// widths wide, thin limbs as ink-dark strokes, ink-dot hands, ~3.5 heads tall. Plum ink heavier on the shadow side, a
// soft lavender crescent on the face, a stronger soft gradient on clothes. Lidded deadpan eyes set close, tapered brows
// high, a short dash mouth. No blush, no catchlights, no nose. A style, not a character: build your own cast with it.
/** resting faces. eyeOpen only goes down: a plus would open the closed happy eyes */
export const TEMPERS = {
  smug: { browInR: -2.5, browOutR: -2.5, mouthSkew: 0.5, mouthCurve: 0.2, lowerLid: 0.15 },
  bored: { eyeOpen: -0.25, browIn: 1, browInR: 1, browOut: 1, browOutR: 1, mouthCurve: -0.1 },
  stern: { browIn: 3, browInR: 3, mouthCurve: -0.3 },
  cheerful: { browIn: -1.5, browInR: -1.5, browOut: -1.5, browOutR: -1.5, mouthCurve: 0.4 },
  nervous: { browIn: -2, browInR: -2, browOut: 1.5, browOutR: 1.5, mouthCurve: -0.15 },
} satisfies Record<string, FaceStyle["bias"]>;
export type Ricks = {
  skin?: string; top: string; pants?: string; shoes?: string; build?: "adult" | "stout" | "kid";
  hair?: { color: string; style?: "short" | "side" };
  hat?: { color: string; kind: "cap" | "beanie" | "bowler" | "hardhat" };
  /** at most a few clothing marks, like the reference (it shows up to ~5 per torso) */
  detail?: ("buttons" | "belt" | "collar")[];
  /** facing-side brow sits higher: a skeptical regular */
  skeptic?: boolean;
  /** the resting face: added to every emotion, so two characters with the same expr still look different */
  temper?: keyof typeof TEMPERS;
};
const RINK = "#241726";
export const mixHex = (a: string, b: string, t: number) => {
  const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)]; return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
export const mulHex = (c: string, m: [number, number, number]) => mixHex(c, c, 0).replace(/[0-9a-f]{2}/g, (v, i) => Math.min(255, Math.round(parseInt(v, 16) * m[(i - 1) / 2])).toString(16).padStart(2, "0"));
const ricksBody = (build: Ricks["build"]): Body => {
  // adult: head 0.5 m tall (W 0.538), chin -> torso bottom 1.1 HH, legs 1.4 HH, total 3.5 HH = 1.75 m
  const bean = (r0: number) => (t: number) => t < r0 ? Math.sqrt(Math.max(0, 1 - ((r0 - t) / r0) ** 2)) : (1 - 0.42 * ((t - r0) / (1 - r0)) ** 1.8) * (t < 0.9 ? 1 : Math.cos(((t - 0.9) / 0.1) * Math.PI * 0.42));
  if (build === "kid") return { headR: 0.258, headY: 1.13, neckY: 0.85, neckR: 0, shY: 0.8, shW: 0.185, hipY: 0.51, hipW: 0.06, torsoW: 0.185, torsoD: 0.15, torsoTop: 0.13,
    upArm: 0.15, foreArm: 0.14, thigh: 0.235, shin: 0.232, ankleUp: 0.035, armR: 0.017, legR: 0.019, handR: 0.036, footL: 0.09, torsoShape: bean(0.42) };
  const stout = build === "stout";
  return { headR: 0.269, headY: 1.5, neckY: 1.2, neckR: 0, shY: 1.12, shW: stout ? 0.245 : 0.215, /* arms hang at the torso's sides, as drawn in the reference (shW = torsoW: wider leaves a gap at the shoulder, narrower shows arm stubs) */ hipY: 0.73, hipW: 0.07, torsoW: stout ? 0.245 : 0.215, torsoD: stout ? 0.2 : 0.17,
    torsoTop: 0.18, upArm: 0.2, foreArm: 0.19, thigh: 0.35, shin: 0.348, ankleUp: 0.04, armR: 0.018, legR: 0.02, handR: 0.038, footL: 0.1, torsoShape: bean(stout ? 0.4 : 0.36) };
};
/** hair shell and low hats: base edges sit about 30 % down the head, like the reference */
const ricksParts = (r: Ricks): Part[] => {
  const parts: Part[] = [];
  if (r.hair && !(r.hat && r.hat.kind !== "bowler")) // short hair; "side" sweeps the hairline down on one side
    parts.push(hairPart({ color: r.hair.color, shade: 0.72, cap: { cover: 0.62, hairline: 0.72, arch: 0.18, bangs: 0, part: r.hair.style === "side" ? 1 : 0, volume: 1.05, wide: 1, sideY: 0.15, napeY: -0.45 } }));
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
/** the Ricks face as a face-engine style. Measured layout: eyes at +-0.26 R on the centre line (a dark half disc under a
 *  lid line), tapered brows 0.40 R above, a short ink mouth 0.40 R below and a little toward screen right; no blush */
const ricksStyle = (r: Ricks): FaceStyle => ({
  ink: RINK, skin: r.skin ?? "#fbf8f4",
  eye: { kind: "lidded", x: 0.26, y: 0, rx: 0.1, ry: 0.15, lash: 0.058, shockR: 0.21, lid: 1.75 },
  brow: { x0: 0.1, x1: 0.43, y: -0.41, w: 0.05, taper: true },
  mouth: { x: 0.06, y: 0.4, w: 0.31, h: 0.26, lw: 0.08, inside: "#5a1e28", tongue: "#e86e78", grow: 0.35 },
  bias: r.temper ? TEMPERS[r.temper] : r.skeptic ? { browInR: -2.5, browOutR: -2.5 } : undefined,
});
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
    colors: { skin, top: r.top, sleeve: RINK, pants: RINK, /* limbs are drawn ink lines: no outline on top, so they stay thin */ shoes: r.shoes ?? RINK, hand: RINK, line: RINK },
    // face/skin (k 0.88): a faint lavender crescent; clothes: a much stronger fall-off, as measured
    shadeOf: (hex, k) => k >= 0.85 ? mulHex(hex, [0.93, 0.9, 0.97]) : mulHex(hex, [0.64, 0.6, 0.7]),
    soft: 0.28, inkBias: 0.35, ink: 0.02, inkWorld: true, bodyBack: 0.26, // measured on QlDPMzGmYac: a smooth line 3 % of the head width on the lit side, 6 % on the shadow side
    head: { ears: false, deform: (p, R) => {
      const h = Math.hypot(p.x, p.z), th = Math.atan2(p.y, h), n = p.y > 0 ? 1.75 : 2.3;
      const rr = (Math.abs(Math.cos(th)) ** n + Math.abs(Math.sin(th)) ** n) ** (-1 / n); // superellipse: pointed crown, full jaw
      const wide = rr * (1 + 0.12 * (p.y / R)); // narrower toward the chin
      p.x *= wide; p.z *= wide * 0.92; p.y *= rr * 0.93;
    } },
    face: { bounds: [-1.0, 1.0, -1.0, 0.95], style: ricksStyle(r) },
    // feet: short round-capped ink strokes pointing forward (the reference draws them 0.15-0.25 head widths long)
    shoe: (k) => { const L = k.B.footL, geo = new THREE.CapsuleGeometry(L * 0.2, L * 0.6, 6, 12); geo.rotateX(Math.PI / 2);
      return k.inked(geo, k.toon(r.shoes ?? RINK, 0.7), [0, -0.1 * L, 0.3 * L]); },
    torsoFront: r.detail?.length ? ricksFront(r) : undefined,
    parts: ricksParts(r),
  };
};
