// designs3d.ts: character designs for toon3d.ts. A design is data (proportions in metres, colours) plus small builders
// (head shape, a face drawing, hair / hats as parts). Any design takes every pose in poses3d.ts.
//   ricksDesign(r)   THE DEFAULT (Faizal 2026-11-25): the Ricks Clips build, round head, 3.5 heads tall, capsule torso,
//                    thin ink limbs, lidded deadpan eyes.
// The chibi and sticker designs were removed 2026-11-26 (Faizal dropped them 2026-11-25); they are in git history.
// To add a design: copy ricksDesign, change the Body numbers (check: shY + torsoTop sits under the chin, upArm +
// foreArm reaches about the hip, thigh + shin + ankleUp ~= hipY), give it a face style and parts. Nothing in the
// engine or the poses changes.
import * as THREE from "three";
import { Body, Design, Kit, Part, FaceStyle, lighten, shadeDefault, mixHex, mulHex } from "./toon3d";
import { Mark, Outfit, Hat, Hair, FaceExtras, HeadWear, bodyColor, needsWrap, needsFront, outfitWrap, outfitFront, dressSkirt, sleevesOf, hatPart, ricksHair, headWearPart, browY, faceUnder, faceOver, HAIR_CUTS } from "./wardrobe3d";

// ---------------- ricks ----------------
// The Ricks Clips character build, from the measured study (references/reports/characters.md, 38 head fits, 15 body
// crops): a round head a little wider than tall (H/W 0.93, pointed crown, fuller jaw), no neck, a capsule torso 0.8 head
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
  skin?: string; top: string; pants?: string; shoes?: string; build?: "adult" | "stout" | "slim" | "kid";
  /** hair = a style (the back: 9) and a cut (the front: 10), and 16 hats (wardrobe3d.ts). Hair shows below a hat; the brows drop under one */
  hair?: Hair;
  hat?: Hat;
  /** drawn on the face: glasses, a moustache (4 kinds), a beard or a goatee (in the hair colour) */
  face?: FaceExtras;
  /** worn on the head: a headset with a mic, earrings */
  wear?: HeadWear[];
  /** at most a few clothing marks, like the reference (it shows up to ~5 per torso): wardrobe3d.ts markCount */
  detail?: Mark[];
  /** the outfit's shape, colour and sleeves (wardrobe3d.ts); default = a plain shirt in `top` */
  outfit?: Outfit;
  /** facing-side brow sits higher: a skeptical regular */
  skeptic?: boolean;
  /** the resting face: added to every emotion, so two characters with the same expr still look different */
  temper?: keyof typeof TEMPERS;
};
const RINK = "#241726";
export { mixHex, mulHex };
const ricksBody = (build: Ricks["build"]): Body => {
  // adult: head 0.5 m tall (W 0.538), chin -> torso bottom 1.1 HH, legs 1.4 HH, total 3.5 HH = 1.75 m
  // the body is a capsule, measured on QlDPMzGmYac (2026-11-26): a flat bottom with round corners (not an oval: Faizal 2026-11-26; measured 0.6 x its half width tall), widest low,
  // 18 % narrower by the chin (taper and shoulder together), then a round shoulder that ends inside the head. It was an egg (42 % narrower at the top) before.
  const capsule = (r0: number) => (t: number) => { const u = Math.max(0, (t - 0.45) / 0.55), v = Math.max(0, (t - 0.84) / 0.16);
    return (t < r0 ? Math.max(0, 1 - ((r0 - t) / r0) ** 2.6) ** (1 / 2.6) : 1) * (1 - 0.14 * u * u) * Math.sqrt(1 - 0.72 * v * v); };
  if (build === "kid") return { headR: 0.258, headY: 1.13, neckY: 0.85, neckR: 0, shY: 0.8, shW: 0.185, hipY: 0.51, hipW: 0.06, torsoW: 0.185, torsoD: 0.15, torsoTop: 0.13,
    upArm: 0.15, foreArm: 0.14, thigh: 0.235, shin: 0.232, ankleUp: 0.035, armR: 0.017, legR: 0.019, handR: 0.036, footL: 0.09, torsoShape: capsule(0.25) };
  const stout = build === "stout", slim = build === "slim";
  return { headR: 0.269, headY: 1.5, neckY: 1.2, neckR: 0, shY: 1.12, shW: stout ? 0.245 : slim ? 0.165 : 0.215, /* arms hang at the torso's sides, as drawn in the reference (shW = torsoW: wider leaves a gap at the shoulder, narrower shows arm stubs) */ hipY: 0.73, hipW: 0.07, torsoW: stout ? 0.245 : slim ? 0.165 : 0.215, torsoD: stout ? 0.2 : slim ? 0.14 : 0.17,
    torsoTop: 0.18, upArm: 0.2, foreArm: 0.19, thigh: 0.35, shin: 0.348, ankleUp: 0.04, armR: 0.018, legR: 0.02, handR: 0.038, footL: 0.1, torsoShape: capsule(stout ? 0.24 : slim ? 0.17 : 0.21) };
};
/** hair, hat and things worn on the head (wardrobe3d.ts) */
const ricksParts = (r: Ricks): Part[] => {
  const parts: Part[] = [];
  if (r.hair) parts.push(ricksHair(r.hair, r.hat));
  if (r.hat) parts.push(hatPart(r.hat));
  if (r.wear?.length) parts.push(headWearPart(r.wear));
  return parts;
};
/** the Ricks face as a face-engine style. Measured layout: eyes at +-0.26 R on the centre line (a dark half disc under a
 *  lid line), tapered brows 0.40 R above, a short ink mouth 0.40 R below and a little toward screen right; no blush */
const ricksStyle = (r: Ricks): FaceStyle => ({
  ink: RINK, skin: r.skin ?? "#fbf8f4",
  eye: { kind: "lidded", x: 0.26, y: 0, rx: 0.1, ry: 0.15, lash: 0.058, shockR: 0.21, lid: 1.75 },
  brow: { x0: 0.1, x1: 0.43, y: browY(r.hat), w: 0.05, taper: true },
  mouth: { x: 0.06, y: 0.4, w: 0.31, h: 0.26, lw: 0.08, inside: "#5a1e28", tongue: "#e86e78", grow: 0.35 },
  bias: r.temper ? TEMPERS[r.temper] : r.skeptic ? { browInR: -2.5, browOutR: -2.5 } : undefined,
  under: r.face ? faceUnder(r.face, r.hair?.color ?? "#4a3426") : undefined, over: r.face ? faceOver(r.face, r.hair?.color ?? "#4a3426") : undefined,
});
export const ricksDesign = (r: Ricks): Design => {
  const skin = r.skin ?? "#fbf8f4", pants = r.pants ?? "#3d4440";
  return {
    name: `ricks-${r.build ?? "adult"}`, body: ricksBody(r.build),
    colors: { skin, top: bodyColor(r), sleeve: RINK, pants: RINK, /* limbs are drawn ink lines: no outline on top, so they stay thin */ shoes: r.shoes ?? RINK, hand: RINK, line: RINK },
    // face/skin (k 0.88): stays white in shade, only a trace of lavender (Faizal 2026-11-27, was [0.93, 0.9, 0.97]); hair (k 0.83): a mild one (the reference's hair is close to flat); clothes: a much stronger fall-off, as measured
    shadeOf: (hex, k) => k >= 0.85 ? mulHex(hex, [0.985, 0.975, 0.995]) : k >= 0.81 ? mulHex(hex, [0.82, 0.79, 0.86]) : mulHex(hex, [0.64, 0.6, 0.7]),
    soft: 0.28, inkBias: 0.22, ink: 0.046, inkWorld: true, bodyBack: 0.26, // 1.7x the measured line, chosen by eye against a flat-card kit at 540 px (Faizal 2026-11-27): about 7.3 % of the head width. The line measured on QlDPMzGmYac (2026-11-26, the hero, +-1 px): 4.3 % of the head width on the lit side, 5.3 to 7 % on the shadow side. Ink-coloured limbs get no hull, so this does not thicken them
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
    torsoFront: needsFront(r) ? outfitFront(r) : undefined,
    torsoWrap: needsWrap(r) ? outfitWrap(r) : undefined,
    sleeves: sleevesOf(r),
    skirt: r.outfit?.kind === "dress" ? dressSkirt(r, ricksBody(r.build)) : undefined,
    parts: ricksParts(r),
  };
};

// ---------------- role presets (2026-11-26) ----------------
// Ready-made people in our own outfits. A role fixes the clothes; the seed picks skin, hair and temper, so two builders
// in one shot still differ. Pure data: the same role and seed always give the same spec (scripts/wardrobe_check.ts).
// None of these is the reference's character: never overalls + a plaid patch + a red panelled cap on one figure.
export const ROLES = {
  builder: { top: "#4a5568", outfit: { kind: "hivis", color: "#f2a31f" }, hat: { kind: "hardhat", color: "#f2c240" }, detail: ["nametag", "toolbelt"] },
  chef: { top: "#fbf9f4", outfit: { kind: "apron", color: "#3a3f4a" }, hat: { kind: "chef", color: "#fbf9f4" }, detail: ["collar", "buttons", "pocket"] },
  doctor: { top: "#6fa8c9", outfit: { kind: "coat", accent: "#3b6fd0" }, detail: ["collar", "pocket", "pen", "lanyard"] },
  office: { top: "#f3f1ec", outfit: { kind: "suit", color: "#3b4458", accent: "#b83a3a" }, detail: ["collar", "tie", "buttons"] },
  boss: { top: "#f3f1ec", build: "stout", outfit: { kind: "vest", color: "#5a4a3c", accent: "#2f6f5f" }, hat: { kind: "bowler", color: "#3a3440" }, detail: ["collar", "bowtie", "buttons"], temper: "smug" },
  police: { top: "#2a3a5c", pants: "#1f2a44", hat: { kind: "police", color: "#2a3a5c" }, detail: ["collar", "badge", "buttons", "belt"], temper: "stern" },
  farmer: { top: "#e8e2d4", outfit: { kind: "overalls", color: "#5a7d5a", accent: "#d9d2c0" }, hat: { kind: "sunhat", color: "#e6cf9a", accent: "#8a5a2c" }, detail: ["pocket"] },
  mechanic: { top: "#8a9098", outfit: { kind: "overalls", color: "#3f4f6a", accent: "#c9ccd2" }, hat: { kind: "cap", color: "#3f4f6a" }, detail: ["nametag", "toolbelt"] },
  student: { top: "#f3f1ec", build: "kid", outfit: { kind: "hoodie", color: "#f08a2c" }, detail: ["strings", "backpack"] },
  waiter: { top: "#f3f1ec", build: "slim", outfit: { kind: "vest", color: "#2a2630" }, detail: ["collar", "bowtie", "buttons"] },
  scientist: { top: "#7a9a6a", outfit: { kind: "coat" }, face: { glasses: "round" }, detail: ["collar", "pocket", "pen", "nametag"] },
  teacher: { top: "#b8663a", outfit: { pattern: "check" }, face: { glasses: "square" }, detail: ["collar", "buttons", "belt"] },
  tourist: { top: "#e2b23c", outfit: { accent: "#3f8f86" }, hat: { kind: "bucket", color: "#8a9a5a" }, face: { glasses: "shades" }, detail: ["stripes", "bag"] },
  courier: { top: "#c9473f", outfit: { accent: "#f2c240" }, hat: { kind: "cap", color: "#c9473f", accent: "#f3efe4", badge: true }, detail: ["collar", "logo", "backpack"] },
  shopper: { top: "#f3f1ec", outfit: { kind: "dress", color: "#b8527a", pattern: "dots" }, hair: { color: "#3a2a22", style: "bob" }, detail: ["collar", "bag"] },
  artist: { top: "#f3f1ec", outfit: { kind: "apron", color: "#6a7fa8", accent: "#c9473f" }, hat: { kind: "beret", color: "#7a2f3a" }, detail: ["stripes", "pocket"] },
} satisfies Record<string, Ricks>;
export type Role = keyof typeof ROLES;
const HAIRS = ["#2a2422", "#3a2a22", "#5a3b2a", "#7a4a2a", "#c9a25a", "#8a8a8a", "#a8482f"];
const STYLES = ["short", "side", "bob", "long", "bun", "ponytail", "spiky"] as const;
const pick = <T>(a: readonly T[], n: number, seed: number): T => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return a[Math.floor((x - Math.floor(x)) * a.length)]; };
/** our characters only: red curls with round glasses is one of the reference's own heads (wardrobe_check holds every role and seed to it) */
export const tooClose = (r: Ricks) => r.hair?.cut === "curly" && r.hair.color === "#a8482f" && r.face?.glasses === "round" && !r.hat;
/** a person for a role: `ricksDesign(roleRicks("builder", 3))`. Override any field after it: `{ ...roleRicks("chef"), top: "#..." }` */
export const roleRicks = (role: Role, seed = 0): Ricks => {
  const r: Ricks = ROLES[role], color = pick(HAIRS, 2, seed);
  let cut = r.hair?.cut ?? pick(HAIR_CUTS, 5, seed); // its own pick: the style a seed gives is the same as before the cuts came
  if (tooClose({ ...r, hair: { color, cut } })) cut = "tousled";
  return { ...r, skin: r.skin ?? "#fbf8f4", /* every face paper white unless the role sets a skin (Faizal 2026-11-27; seeded tan skins read muddy at Short size) */ hair: { color, style: r.hair?.style ?? pick(STYLES, 3, seed), cut },
    outfit: r.outfit ? { ...r.outfit, seed } : undefined, temper: r.temper ?? pick(Object.keys(TEMPERS) as (keyof typeof TEMPERS)[], 4, seed) };
};
