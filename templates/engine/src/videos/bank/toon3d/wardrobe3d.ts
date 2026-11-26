// wardrobe3d.ts: the Ricks wardrobe (2026-11-26, Faizal: "improve character small details, not generic. like outfit,
// headware"). Clothes are flat drawings on the bean, as in the reference: `outfitWrap` goes all round the body
// (Design.torsoWrap), `outfitFront` is the flat chest drawing (Design.torsoFront). Anything that hugs the upper body is
// a drawing, so it takes the body's depth push for free; meshes are for silhouette only (hats, hair, sleeves, bags, a skirt).
// Our own outfits: the kinds of detail (stitches, patches, panels, trims) come from the study
// (~/Social/reports/research/2026-11-25-ricksclips-face-acting.md), the combinations are ours. Never rebuild one of
// their characters (e.g. overalls + a plaid patch + a red panelled cap on one figure).
import * as THREE from "three";
import type { Body, Kit, Part, Skirt } from "./toon3d";
import { lighten, mixHex, shadeDefault, deform } from "./toon3d";
import { hairPart, HairExtra, HairSpec } from "./hair3d";

export const WINK = "#241726";
type G = CanvasRenderingContext2D;
/** small drawn details. The reference shows at most about 5 per body: see markCount */
export type Mark = "collar" | "buttons" | "belt" | "pocket" | "pen" | "tie" | "bowtie" | "badge" | "nametag" | "patch" | "zip" | "lanyard" | "logo" | "strings" | "stripes" | "hem"
  /** carried things, drawn round the body so they hold from every side: a shoulder bag on a cross strap, a tool belt with pouches, a backpack */
  | "bag" | "toolbelt" | "backpack";
const ROUND: Mark[] = ["stripes", "hem", "bag", "toolbelt", "backpack"]; // drawn on the wrap only
export type OutfitKind = "shirt" | "overalls" | "apron" | "coat" | "suit" | "hoodie" | "vest" | "hivis" | "dress";
export type Outfit = {
  kind?: OutfitKind;
  /** the garment's own colour (overalls, apron, coat, jacket, hoodie, vest, dress); the shirt under it is Ricks.top */
  color?: string;
  /** tie, badge, stripes, patch, trim, lanyard */
  accent?: string;
  /** cloth sleeves in the body's colour: short = to the elbow, long = to the wrist */
  sleeves?: "short" | "long";
  /** a print all over the body's cloth (the reference has polka-dot and check dresses) */
  pattern?: "dots" | "check";
  /** places the patch, so two workers in the same outfit still differ */
  seed?: number;
};
/** the part of a Ricks spec the wardrobe reads */
export type Worn = { top: string; pants?: string; detail?: Mark[]; outfit?: Outfit };

const GARMENT: Record<OutfitKind, string> = { shirt: "", overalls: "#4a6fa8", apron: "#f1ece2", coat: "#f4f2ee", suit: "#3b4458", hoodie: "#7d8a96", vest: "#5a4a3c", hivis: "#f2d21f", dress: "#b8527a" };
/** kinds whose garment covers the whole body: the bean (and the sleeves) take the garment's colour, the shirt shows in the V */
const FULL: OutfitKind[] = ["coat", "suit", "hoodie", "dress"];
export const garmentColor = (r: Worn) => r.outfit?.color ?? GARMENT[r.outfit?.kind ?? "shirt"];
export const bodyColor = (r: Worn) => (FULL.includes(r.outfit?.kind ?? "shirt") ? garmentColor(r) : r.top);
/** marks on the body, with the ones an outfit brings (strap buttons on overalls) */
export const markCount = (r: Worn) => new Set(r.detail ?? []).size + (r.outfit?.kind === "overalls" ? 1 : 0);
export const needsWrap = (r: Worn) => (r.outfit?.kind ?? "shirt") !== "shirt" || !!r.outfit?.pattern || (r.detail ?? []).some((m) => m === "belt" || ROUND.includes(m));
export const needsFront = (r: Worn) => (r.detail ?? []).some((m) => !ROUND.includes(m)) || r.outfit?.kind === "overalls";
const rnd = (n: number, seed: number) => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };

const ink = (g: G, w: number) => { g.strokeStyle = WINK; g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.setLineDash([]); };
const poly = (g: G, pts: [number, number][], fill?: string, lw = 0.012) => {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { ink(g, lw); g.stroke(); }
};
/** a dashed running stitch along a path, in a light thread colour */
const stitch = (g: G, pts: [number, number][], col: string, close = false) => {
  g.save(); g.strokeStyle = col; g.lineWidth = 0.005; g.lineCap = "butt"; g.setLineDash([0.014, 0.011]);
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); g.stroke(); g.restore();
};

/** clothes all round the body. Frame: x = metres round the body from the front centre (+-C / 2 = the back seam), y = 0
 *  at shoulder height, +y down. Garment edges are 0.012 m ink lines (0.6 of the outline), seams thinner */
export const outfitWrap = (r: Worn) => (g: G, B: Body, C: number) => {
  const o = r.outfit ?? {}, d = r.detail ?? [], kind = o.kind ?? "shirt", W = B.torsoW, h = B.shY - B.hipY, top = -B.torsoTop - 0.03, bot = h + 0.06, L = -C / 2 - 0.02, F = C + 0.04;
  const col = garmentColor(r), acc = o.accent ?? "#e8c45a", thread = lighten(col || r.top, 0.55);
  const band = (y0: number, y1: number, c: string) => { g.fillStyle = c; g.fillRect(L, y0, F, y1 - y0); };
  const hline = (y: number, w = 0.012) => { ink(g, w); g.beginPath(); g.moveTo(L, y); g.lineTo(L + F, y); g.stroke(); };
  const vee = (hw: number, y1: number, fill: string) => poly(g, [[-hw, top], [hw, top], [0.02 * W, y1], [-0.02 * W, y1]], fill);
  if (o.pattern) { // the step divides the way round, so the print meets itself on the back seam
    const n = Math.round(C / 0.062), dx = C / n, lt = lighten(bodyColor(r), 0.72); g.fillStyle = lt;
    if (o.pattern === "dots") for (let j = 0, y = top; y < bot; y += dx * 0.8, j++) for (let i = 0; i <= n; i++) { g.beginPath(); g.arc(-C / 2 + (i + (j % 2) * 0.5) * dx, y, 0.012, 0, 7); g.fill(); }
    else { g.globalAlpha = 0.5; for (let i = 0; i <= n; i++) g.fillRect(-C / 2 + i * dx, top, dx * 0.5, bot - top); for (let y = top; y < bot; y += dx) g.fillRect(L, y, F, dx * 0.5); g.globalAlpha = 1; }
  }
  const centre = (y0: number) => { ink(g, 0.009); g.beginPath(); g.moveTo(0, y0); g.lineTo(0, bot); g.stroke(); };
  if (kind === "overalls") { // measured on the reference: trousers from 0.6 of the body down, a wide bib up to the collar bone, big strap and side buttons
    const yw = 0.5 * h, yb = -0.03, dk = mixHex(col, WINK, 0.28);
    band(yw, bot, col); hline(yw);
    for (const s of [-1, 1]) { // straps: up the chest, over the shoulder, down the back
      poly(g, [[s * 0.26 * W, yb + 0.03], [s * 0.5 * W, yb + 0.03], [s * 0.66 * W, top], [s * 0.44 * W, top]], col);
      const xb = s * (C / 2 - 0.42 * W); poly(g, [[xb - 0.1 * W, top], [xb + 0.1 * W, top], [xb + 0.1 * W, yw], [xb - 0.1 * W, yw]], col);
    }
    poly(g, [[-0.52 * W, yb], [0.52 * W, yb], [0.72 * W, yw + 0.01], [-0.72 * W, yw + 0.01]], col); // the bib, wider at the waist
    stitch(g, [[L, yw + 0.022], [L + F, yw + 0.022]], thread); stitch(g, [[-0.44 * W, yb + 0.022], [0.44 * W, yb + 0.022]], thread);
    for (const s of [-1, 1]) { // a side button on the waist line, and two short folds in the trousers
      g.beginPath(); g.arc(s * 1.08 * W, yw + 0.012, 0.075 * W, 0, 7); g.fillStyle = acc; g.fill(); ink(g, 0.0075); g.stroke();
      g.strokeStyle = dk; g.lineWidth = 0.007; for (const x of [0.55, 0.8]) { g.beginPath(); g.moveTo(s * x * W, yw + 0.06); g.quadraticCurveTo(s * (x + 0.06) * W, yw + 0.11, s * (x + 0.02) * W, yw + 0.16); g.stroke(); }
    }
  } else if (kind === "apron") {
    band(0.36 * h, 0.36 * h + 0.022, col); hline(0.36 * h, 0.008); hline(0.36 * h + 0.022, 0.008); // the tie round the waist
    for (const s of [-1, 1]) poly(g, [[s * 0.2 * W, 0.0], [s * 0.3 * W, 0.0], [s * 0.42 * W, top], [s * 0.32 * W, top]], col, 0.009); // neck straps
    poly(g, [[-0.34 * W, -0.01], [0.34 * W, -0.01], [0.6 * W, 0.36 * h], [0.64 * W, bot], [-0.64 * W, bot], [-0.6 * W, 0.36 * h]], col);
    stitch(g, [[-0.27 * W, 0.012], [0.27 * W, 0.012]], mixHex(col, WINK, 0.3));
  } else if (kind === "coat" || kind === "suit") {
    const y1 = (kind === "suit" ? 0.5 : 0.4) * h, hw = 0.32 * W;
    vee(hw, y1, r.top); centre(y1);
    for (const s of [-1, 1]) poly(g, [[s * hw, top], [s * 0.6 * W, top], [s * (kind === "suit" ? 0.5 : 0.42) * W, 0.14 * h], [s * 0.02 * W, y1]], kind === "suit" ? mixHex(col, WINK, 0.22) : col); // lapels
  } else if (kind === "hoodie") {
    const dk = mixHex(col, WINK, 0.2);
    band(top, -0.045, dk); hline(-0.045); band(h - 0.035, bot, dk); hline(h - 0.035); // hood collar, hem rib
    poly(g, [[-0.4 * W, 0.5 * h], [0.4 * W, 0.5 * h], [0.52 * W, 0.8 * h], [-0.52 * W, 0.8 * h]], undefined, 0.01); // the front pocket
  } else if (kind === "vest") {
    band(top, 0.8 * h, col); hline(0.8 * h); vee(0.36 * W, 0.3 * h, r.top); centre(0.3 * h);
    stitch(g, [[L, 0.8 * h - 0.02], [L + F, 0.8 * h - 0.02]], thread);
  } else if (kind === "hivis") {
    band(top, 0.86 * h, col); hline(0.86 * h); vee(0.28 * W, 0.14 * h, r.top);
    for (const y of [0.42, 0.64]) { band(y * h, (y + 0.1) * h, "#e6ebee"); hline(y * h, 0.007); hline((y + 0.1) * h, 0.007); } // reflective bands
    centre(0.14 * h);
  } else if (kind === "dress") {
    band(0.5 * h, 0.5 * h + 0.03, o.accent ?? mixHex(col, WINK, 0.3)); hline(0.5 * h, 0.008); hline(0.5 * h + 0.03, 0.008); // a waistband just above the skirt's rim
  }
  if (d.includes("stripes")) for (let i = 0; i < 4; i++) band((0.1 + i * 0.2) * h, (0.18 + i * 0.2) * h, acc);
  if (d.includes("belt")) { // the belt goes all round; the trousers show below it (the buckle is on the front drawing)
    const y = h - 0.03, bh = W * 0.16; band(y + bh, bot, r.pants ?? "#3d4440"); band(y, y + bh, mixHex(r.pants ?? r.top, WINK, 0.6));
  }
  if (d.includes("hem")) stitch(g, [[L, h - 0.012], [L + F, h - 0.012]], thread);
  const box = (x: number, y: number, w: number, hh: number, fill: string, rr = 0.25) => { g.beginPath(); g.roundRect(x, y, w, hh, Math.min(w, hh) * rr); g.fillStyle = fill; g.fill(); ink(g, 0.01); g.stroke(); };
  const leather = "#8a5a2c";
  if (d.includes("backpack")) { // two straps down the front, the pack on the back (drawn at both ends: the seam runs down the spine)
    for (const s of [-1, 1]) poly(g, [[s * 0.56 * W, top], [s * 0.76 * W, top], [s * 0.82 * W, 0.6 * h], [s * 0.64 * W, 0.6 * h]], mixHex(acc, WINK, 0.25), 0.009);
    for (const x of [-C / 2, C / 2]) { box(x - 0.72 * W, -0.04, 1.44 * W, 0.84 * h, acc, 0.3); box(x - 0.46 * W, 0.4 * h, 0.92 * W, 0.34 * h, mixHex(acc, WINK, 0.14), 0.2); }
  }
  if (d.includes("toolbelt")) { const y = h - 0.075; band(y, y + 0.17 * W, leather); hline(y, 0.008); hline(y + 0.17 * W, 0.008);
    for (const x of [-1.05, -0.62, 0.52, 0.95]) box(x * W - 0.13 * W, y + 0.03 * W, 0.26 * W, 0.34 * W, mixHex(leather, WINK, 0.2), 0.18);
    box(-0.1 * W, y + 0.015 * W, 0.2 * W, 0.14 * W, "#c9ccd2", 0.15); }
  if (d.includes("bag")) { // a cross strap from the right shoulder to the left hip, front and back, and the bag on the hip
    const bx = -1.0 * W, by = (kind === "dress" ? 0.2 : 0.66) * h; // above the skirt on a dress, or the skirt hides it
    ink(g, 0.02); g.strokeStyle = mixHex(leather, WINK, 0.25);
    g.beginPath(); g.moveTo(0.5 * W, top); g.lineTo(bx, by); g.stroke(); // front
    for (const off of [0, C]) { g.beginPath(); g.moveTo(bx + off, by); g.lineTo(-C / 2 - 0.5 * W + off, top); g.stroke(); } // back, across the seam
    box(bx - 0.32 * W, by - 0.04 * W, 0.64 * W, 0.5 * W, leather, 0.25); ink(g, 0.008); g.beginPath(); g.moveTo(bx - 0.32 * W, by + 0.14 * W); g.lineTo(bx + 0.32 * W, by + 0.14 * W); g.stroke();
    g.beginPath(); g.arc(bx, by + 0.2 * W, 0.045 * W, 0, 7); g.fillStyle = "#e8c45a"; g.fill(); g.stroke(); }
};

/** flat marks on the chest. Frame: origin = shoulder centre, x in metres across the front, +y down */
export const outfitFront = (r: Worn) => (g: G, B: Body) => {
  const o = r.outfit ?? {}, d = r.detail ?? [], kind = o.kind ?? "shirt", W = B.torsoW, h = B.shY - B.hipY, seed = o.seed ?? 0;
  const body = bodyColor(r), acc = o.accent ?? "#e8c45a", lw = W * 0.035;
  ink(g, lw);
  const chin = -(B.headY - B.headR * 0.93 - B.shY); // the collar tucks under the chin
  if (d.includes("collar")) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * W * 0.04, chin + W * 0.2); g.lineTo(s * W * 0.5, chin - W * 0.02); g.lineTo(s * W * 0.46, chin + W * 0.3); g.closePath(); g.fillStyle = lighten(r.top, 0.7); g.fill(); g.stroke(); }
  if (d.includes("tie")) { poly(g, [[-0.07 * W, chin + 0.16 * W], [0.07 * W, chin + 0.16 * W], [0.05 * W, chin + 0.3 * W], [-0.05 * W, chin + 0.3 * W]], acc, lw);
    poly(g, [[-0.05 * W, chin + 0.3 * W], [0.05 * W, chin + 0.3 * W], [0.12 * W, 0.5 * h], [0, 0.6 * h], [-0.12 * W, 0.5 * h]], acc, lw); }
  if (d.includes("bowtie")) { for (const s of [-1, 1]) poly(g, [[0, chin + 0.25 * W], [s * 0.24 * W, chin + 0.14 * W], [s * 0.24 * W, chin + 0.36 * W]], acc, lw); g.beginPath(); g.arc(0, chin + 0.25 * W, 0.045 * W, 0, 7); g.fillStyle = acc; g.fill(); ink(g, lw); g.stroke(); }
  if (d.includes("zip")) { ink(g, lw); g.beginPath(); g.moveTo(0, chin + 0.18 * W); g.lineTo(0, h + 0.03); g.stroke(); poly(g, [[-0.035 * W, chin + 0.2 * W], [0.035 * W, chin + 0.2 * W], [0.035 * W, chin + 0.36 * W], [-0.035 * W, chin + 0.36 * W]], "#c9ccd2", lw * 0.8); }
  if (d.includes("strings")) for (const s of [-1, 1]) { ink(g, lw); g.beginPath(); g.moveTo(s * 0.1 * W, chin + 0.12 * W); g.lineTo(s * 0.13 * W, chin + 0.5 * W); g.stroke(); g.beginPath(); g.arc(s * 0.13 * W, chin + 0.53 * W, 0.03 * W, 0, 7); g.fillStyle = lighten(body, 0.6); g.fill(); g.stroke(); }
  if (d.includes("buttons")) {
    if (kind === "coat" || kind === "suit") for (const yy of [0.55, 0.75]) { g.beginPath(); g.arc(0.14 * W, yy * h, W * 0.05, 0, 7); g.fillStyle = mixHex(body, WINK, 0.35); g.fill(); ink(g, lw); g.stroke(); }
    else for (const yy of [0.3, 0.6, 0.9]) { g.beginPath(); g.arc(0, chin + W * (0.45 + yy), W * 0.05, 0, 7); g.fillStyle = lighten(r.top, 0.6); g.fill(); ink(g, lw); g.stroke(); }
  }
  if (kind === "overalls") for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 0.38 * W, 0.012, 0.085 * W, 0, 7); g.fillStyle = acc; g.fill(); ink(g, lw); g.stroke(); } // strap buttons
  if (d.includes("pocket")) {
    const bib = kind === "overalls" || kind === "apron", x0 = bib ? (kind === "apron" ? -0.2 : -0.42) * W : 0.24 * W, y0 = bib ? (kind === "apron" ? 0.5 : 0.17) * h : chin + 0.56 * W, w = bib ? 0.4 * W : 0.34 * W, hh = bib ? 0.24 * W : 0.3 * W;
    poly(g, [[x0, y0], [x0 + w, y0], [x0 + w, y0 + hh * 0.8], [x0 + w / 2, y0 + hh], [x0, y0 + hh * 0.8]], undefined, lw);
    stitch(g, [[x0 + 0.03 * W, y0 + 0.045 * W], [x0 + w - 0.03 * W, y0 + 0.045 * W]], lighten(bib ? garmentColor(r) : body, 0.55));
    if (d.includes("pen")) { ink(g, lw * 1.5); g.strokeStyle = acc; g.beginPath(); g.moveTo(x0 + w * 0.7, y0 + 0.02 * W); g.lineTo(x0 + w * 0.7, y0 - 0.14 * W); g.stroke(); }
  }
  const tagX = -0.42 * W, tagY = chin + 0.62 * W;
  if (d.includes("badge")) poly(g, [[tagX - 0.12 * W, tagY - 0.1 * W], [tagX, tagY - 0.14 * W], [tagX + 0.12 * W, tagY - 0.1 * W], [tagX + 0.1 * W, tagY + 0.07 * W], [tagX, tagY + 0.15 * W], [tagX - 0.1 * W, tagY + 0.07 * W]], acc, lw);
  if (d.includes("nametag")) { const x = d.includes("badge") ? 0.42 * W : tagX, y = d.includes("badge") && d.includes("pocket") ? tagY - 0.22 * W : tagY;
    poly(g, [[x - 0.16 * W, y - 0.07 * W], [x + 0.16 * W, y - 0.07 * W], [x + 0.16 * W, y + 0.07 * W], [x - 0.16 * W, y + 0.07 * W]], "#fbf8f1", lw * 0.8);
    ink(g, lw * 0.6); g.beginPath(); g.moveTo(x - 0.1 * W, y - 0.01 * W); g.lineTo(x + 0.1 * W, y - 0.01 * W); g.moveTo(x - 0.1 * W, y + 0.03 * W); g.lineTo(x + 0.04 * W, y + 0.03 * W); g.stroke(); }
  if (d.includes("lanyard")) { ink(g, lw * 1.2); g.strokeStyle = acc; g.beginPath(); g.moveTo(-0.22 * W, chin + 0.02 * W); g.lineTo(0, 0.42 * h); g.lineTo(0.22 * W, chin + 0.02 * W); g.stroke();
    poly(g, [[-0.09 * W, 0.42 * h], [0.09 * W, 0.42 * h], [0.09 * W, 0.42 * h + 0.24 * W], [-0.09 * W, 0.42 * h + 0.24 * W]], "#fbf8f1", lw * 0.8); ink(g, lw * 0.6); g.beginPath(); g.moveTo(-0.05 * W, 0.42 * h + 0.16 * W); g.lineTo(0.05 * W, 0.42 * h + 0.16 * W); g.stroke(); }
  if (d.includes("logo")) { g.beginPath(); g.arc(0, 0.3 * h, 0.2 * W, 0, 7); g.fillStyle = acc; g.fill(); ink(g, lw); g.stroke(); g.beginPath(); g.arc(0.05 * W, 0.28 * h, 0.08 * W, 0, 7); g.fillStyle = lighten(acc, 0.6); g.fill(); }
  if (d.includes("patch")) { // a mended square with a running stitch round it, placed by the seed
    const px = (rnd(1, seed) - 0.5) * 0.7 * W, py = (0.66 + 0.2 * rnd(2, seed)) * h, s = 0.11 * W, a = (rnd(3, seed) - 0.5) * 0.5, pc = mixHex(lighten(kind === "overalls" ? garmentColor(r) : body, 0.3), acc, 0.25);
    g.save(); g.translate(px, py); g.rotate(a); poly(g, [[-s, -s], [s, -s], [s, s], [-s, s]], pc, lw * 0.8); stitch(g, [[-s * 0.72, -s * 0.72], [s * 0.72, -s * 0.72], [s * 0.72, s * 0.72], [-s * 0.72, s * 0.72]], lighten(pc, 0.6), true); g.restore(); }
  if (d.includes("belt")) { const y = h - 0.03; g.fillStyle = "#e8c45a"; g.fillRect(-W * 0.09, y + W * 0.01, W * 0.18, W * 0.14); }
};

/** a short bell skirt for the dress (the engine's leg-following skirt), 0.45 head heights long as in the reference. The waist sits where the body is full width, so the skirt's top rim hugs it */
export const dressSkirt = (r: Worn, B: Body): Skirt => ({ color: garmentColor(r), waist: (B.shY - B.hipY) * 0.42, hem: B.hipY * 0.66, flare: B.torsoW * 1.45 });
export const sleevesOf = (r: Worn) => (r.outfit?.sleeves ? { color: bodyColor(r), len: r.outfit.sleeves === "short" ? 0.5 : 0.93 } : undefined);

// ---------------- headwear ----------------
// Hats sit low, like the reference (they cover the top 25-40 % of the head), and the brows drop under them
// (references/reports/characters.md: "under any brimmed hat the brows drop"): BROW_UNDER_HAT. Every hat's front edge
// stays at or above HAT_Y, so the brows always show (checked on the wardrobe page).
export type HatKind = "cap" | "beanie" | "bowler" | "hardhat" | "chef" | "police" | "tophat" | "crown" | "bucket" | "sunhat" | "mortarboard" | "headband" | "party" | "beret" | "visor" | "cowboy";
export type Hat = { color: string; kind: HatKind; /** band, pompom, tassel, jewels, badge */ accent?: string; /** a drawn badge on the front (cap) */ badge?: boolean };
/** lowest point of each hat over the face, in head radii above the head centre */
export const HAT_EDGE: Record<HatKind, number> = { cap: 0.38, beanie: 0.38, bowler: 0.42, hardhat: 0.38, chef: 0.41, police: 0.4, tophat: 0.42, crown: 0.5, bucket: 0.42, sunhat: 0.42, mortarboard: 0.44, headband: 0.5, party: 0.7, beret: 0.46, visor: 0.4, cowboy: 0.42 };
/** hats that sit on top of the head: the brows keep their normal height */
const HIGH: HatKind[] = ["party", "crown", "beret", "headband"];
/** open on top: the hair stays whole under them */
const OPEN: HatKind[] = ["headband", "visor"];
export const BROW_Y = -0.41, BROW_UNDER_HAT = -0.27;
export const browY = (hat?: Hat) => (hat && !HIGH.includes(hat.kind) ? BROW_UNDER_HAT : BROW_Y);
// texture seams sit at the back: u = 0.5 is the front, canvas x runs toward screen right
const dome = (r: number) => new THREE.SphereGeometry(r, 40, 18, -Math.PI / 2, Math.PI * 2, 0, Math.PI / 2);
// welded: a cylinder's rim is a hard edge, and a bold ink hull splits on hard edges into stray lines
const cyl = (rt: number, rb: number, h: number) => deform(new THREE.CylinderGeometry(rt, rb, h, 40, 1, false, Math.PI), () => {});
// a thin brim as a flattened ball: a flat cylinder has hard edges, and a bold ink hull splits on them into stray lines
const disc = (r: number, h: number) => { const s = new THREE.SphereGeometry(1, 40, 12, Math.PI); s.scale(r, h / 2, r); s.computeVertexNormals(); return s; };
const vlines = (g: G, w: number, h: number, n: number, lw: number, col: string, x0 = 0) => { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash([]); for (let i = 0; i < n; i++) { const x = ((i + x0) / n) * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } };

export const hatPart = (hat: Hat): Part => ({ socket: "head", build: (k: Kit) => {
  const R = k.R, g = new THREE.Group(), c = hat.color, m = k.toon(c, 0.72), dk = shadeDefault(c, 0.85), acc = hat.accent ?? mixHex(c, WINK, 0.5), Y = HAT_EDGE[hat.kind] * R;
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], scl?: [number, number, number]) => { const o = k.inked(geo, mat, pos, scl); g.add(o); return o; };
  const brim = (len: number, col: string) => add(disc(R * 0.72, R * 0.07), k.toon(col, 0.72), [0, Y + R * 0.02, R * 0.72], [1, 1, len]); // a peak: its back half hides inside the hat
  // an ink line round a hat edge that sits on the head, or where two hat pieces meet. A hull only outlines a silhouette, so these edges had no
  // line at all (a white chef hat melted into a pale forehead; the underside of a brim against the hair). r, y in metres from the head centre; z, sz follow the piece's own offset and squash
  const lineM = k.toon(k.D.colors.line ?? "#241726", 1);
  const line = (r: number, y: number, z = 0, sz = 1, on: THREE.Object3D = g) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, R * 0.035, 6, 56), lineM); t.rotation.x = Math.PI / 2; t.position.set(0, y, z); t.scale.set(1, sz, 1); on.add(t); };
  const kind = hat.kind;
  if (kind === "cap") { // six panels with stitched seams, a button on top
    const pm = k.painted(c, (q, w, h) => { vlines(q, w, h, 6, 5, WINK, 0.5); q.save(); q.setLineDash([12, 9]); vlines(q, w, h, 6, 3, lighten(c, 0.6), 0.5 - 0.09); vlines(q, w, h, 6, 3, lighten(c, 0.6), 0.5 + 0.09); q.strokeStyle = lighten(c, 0.6); q.lineWidth = 3; q.setLineDash([12, 9]); q.beginPath(); q.moveTo(0, h - 22); q.lineTo(w, h - 22); q.stroke(); q.restore();
      if (hat.badge) { q.fillStyle = hat.accent ?? "#f3efe4"; q.strokeStyle = WINK; q.lineWidth = 5; q.setLineDash([]); q.beginPath(); q.roundRect(w / 2 - 62, h - 190, 124, 96, 18); q.fill(); q.stroke(); } }, 1024, 512, 0.72);
    add(dome(R * 1.07), pm, [0, Y, -R * 0.02], [1, 0.72, 0.98]); add(k.SPH, k.toon(dk, 0.72), [0, Y + R * 0.775, -R * 0.02], [R * 0.07, R * 0.045, R * 0.07]); brim(1.1, dk); line(R * 1.07, Y, -R * 0.02, 0.98);
  } else if (kind === "beanie") { // a ribbed band, a pompom when it has an accent
    add(dome(R * 1.08), m, [0, Y + R * 0.08, -R * 0.02], [1, 0.9, 0.98]);
    add(cyl(R * 1.1, R * 1.1, R * 0.2), k.painted(dk, (q, w, h) => vlines(q, w, h, 28, 4, mixHex(dk, WINK, 0.45)), 1024, 96, 0.72), [0, Y + R * 0.1, -R * 0.02], [1, 1, 0.97]);
    if (hat.accent) add(k.SPH, k.toon(hat.accent, 0.72), [0, Y + R * 1.08, -R * 0.02], [R * 0.2, R * 0.2, R * 0.2]);
    line(R * 1.1, Y, -R * 0.02, 0.97); line(R * 1.1, Y + R * 0.2, -R * 0.02, 0.97);
  } else if (kind === "bowler") {
    add(dome(R * 0.96), m, [0, Y + R * 0.02, 0], [1, 0.8, 1]); add(disc(R * 1.17, R * 0.08), m, [0, Y + R * 0.035, 0]); add(cyl(R * 0.95, R * 0.975, R * 0.12), k.toon(acc, 0.72), [0, Y + R * 0.13, 0]); line(R * 0.975, Y + R * 0.07); line(R * 0.95, Y + R * 0.19); line(R * 0.965, Y - R * 0.005);
  } else if (kind === "hardhat") { // a ridge stripe front to back
    add(dome(R * 1.12), k.painted(c, (q, w, h) => { q.fillStyle = dk; for (const u of [0, 0.5, 1]) q.fillRect(u * w - 34, 0, 68, h); q.strokeStyle = mixHex(c, WINK, 0.5); q.lineWidth = 4; for (const u of [0, 0.5, 1]) for (const s of [-34, 34]) { q.beginPath(); q.moveTo(u * w + s, 0); q.lineTo(u * w + s, h); q.stroke(); } }, 1024, 512, 0.72), [0, Y, -R * 0.02], [1, 0.86, 0.98]);
    add(disc(R * 1.3, R * 0.07), m, [0, Y, R * 0.06], [1, 1, 0.95]); line(R * 1.12, Y + R * 0.03, -R * 0.02, 0.98);
  } else if (kind === "chef") { // a pleated band under a puffed top
    add(cyl(R * 1.0, R * 1.0, R * 0.36), k.painted(c, (q, w, h) => vlines(q, w, h, 22, 3, mixHex(c, WINK, 0.28)), 1024, 128, 0.8), [0, Y + R * 0.18, 0]);
    add(k.SPH, k.toon(c, 0.8), [0, Y + R * 0.58, 0], [R * 1.28, R * 0.44, R * 1.22]); line(R, Y); line(R, Y + R * 0.36);
  } else if (kind === "police") { // a band, a wide flat top, a dark peak and a badge
    add(cyl(R * 1.08, R * 1.08, R * 0.2), k.toon(mixHex(c, WINK, 0.35), 0.72), [0, Y + R * 0.1, 0]); add(cyl(R * 1.36, R * 1.08, R * 0.46), m, [0, Y + R * 0.42, 0]); // the top clears the crown of the head
    line(R * 1.08, Y); line(R * 1.08, Y + R * 0.2); brim(0.95, "#23202b"); add(k.SPH, k.toon(hat.accent ?? "#e8c45a", 0.8), [0, Y + R * 0.38, R * 1.17], [R * 0.13, R * 0.15, R * 0.04]);
  } else if (kind === "tophat") {
    add(cyl(R * 0.99, R * 0.94, R * 0.95), m, [0, Y + R * 0.475, 0]); add(disc(R * 1.24, R * 0.08), m, [0, Y + R * 0.035, 0]); add(cyl(R * 0.965, R * 0.955, R * 0.16), k.toon(acc, 0.72), [0, Y + R * 0.15, 0]); line(R * 0.955, Y + R * 0.07); line(R * 0.965, Y + R * 0.23); line(R * 0.995, Y - R * 0.005);
  } else if (kind === "crown") { // every other point of the rim rises
    const geo = k.deform(new THREE.CylinderGeometry(R * 1.02, R * 0.96, R * 0.34, 20, 1, false, Math.PI), (p) => { if (p.y > 0 && Math.hypot(p.x, p.z) > R * 0.5 && Math.round((Math.atan2(p.x, p.z) / (Math.PI * 2)) * 20 + 40) % 2) p.y += R * 0.22; });
    add(geo, m, [0, Y + R * 0.17, 0]); line(R * 0.96, Y); for (const a of [-0.6, 0, 0.6]) add(k.SPH, k.toon(hat.accent ?? "#c0353a", 0.8), [Math.sin(a) * R * 0.98, Y + R * 0.12, Math.cos(a) * R * 0.98], [R * 0.07, R * 0.07, R * 0.05]);
  } else if (kind === "bucket") { // a sloped brim with stitched rings
    add(dome(R * 1.03), m, [0, Y + R * 0.08, 0], [1, 0.78, 1]);
    add(cyl(R * 1.05, R * 1.45, R * 0.2), k.painted(c, (q, w, h) => { q.strokeStyle = lighten(c, 0.6); q.lineWidth = 3; q.setLineDash([12, 9]); for (const y of [0.3, 0.6, 0.88]) { q.beginPath(); q.moveTo(0, y * h); q.lineTo(w, y * h); q.stroke(); } }, 1024, 128, 0.72), [0, Y, 0]); line(R * 1.05, Y + R * 0.1); line(R * 1.45, Y - R * 0.1); // the brim is an open cone: its rim gets a drawn line
  } else if (kind === "sunhat") {
    add(dome(R * 0.97), m, [0, Y + R * 0.02, 0], [1, 0.8, 1]); add(disc(R * 1.6, R * 0.07), m, [0, Y + R * 0.025, 0]); add(cyl(R * 0.98, R * 0.98, R * 0.12), k.toon(acc, 0.72), [0, Y + R * 0.11, 0]); line(R * 0.98, Y + R * 0.05); line(R * 0.98, Y + R * 0.17); line(R * 0.975, Y - R * 0.01);
  } else if (kind === "mortarboard") {
    add(dome(R * 1.03), m, [0, Y, 0], [1, 0.6, 1]); line(R * 1.03, Y); const board = add(deform(new THREE.BoxGeometry(R * 1.9, R * 0.07, R * 1.9), () => {}), m, [0, Y + R * 0.62, 0]); board.rotation.y = Math.PI / 4; // a skull cap up over the crown, the board on top
    const gold = k.toon(hat.accent ?? "#e8c45a", 0.8); add(k.SPH, gold, [0, Y + R * 0.67, 0], [R * 0.07, R * 0.04, R * 0.07]); add(new THREE.CylinderGeometry(R * 0.022, R * 0.022, R * 0.5, 8), gold, [R * 0.9, Y + R * 0.37, R * 0.9]); add(k.SPH, gold, [R * 0.9, Y + R * 0.1, R * 0.9], [R * 0.05, R * 0.09, R * 0.05]);
  } else if (kind === "headband") {
    const t = add(new THREE.TorusGeometry(R * 0.99, R * 0.075, 12, 48), m, [0, Y + R * 0.12, -R * 0.06], [1.02, 1, 1]); t.rotation.x = Math.PI / 2 - 0.22;
  } else if (kind === "party") {
    const cone = add(new THREE.CylinderGeometry(R * 0.02, R * 0.5, R * 0.95, 28, 1, false, Math.PI), k.painted(c, (q, w, h) => { q.fillStyle = hat.accent ?? lighten(c, 0.6); for (let i = 0; i < 4; i++) q.fillRect(0, (0.12 + i * 0.24) * h, w, 0.1 * h); }, 256, 256, 0.72), [-R * 0.12, R * 1.18, 0]); cone.rotation.z = 0.14; line(R * 0.5, -R * 0.475, 0, 1, cone);
    add(k.SPH, k.toon(hat.accent ?? lighten(c, 0.6), 0.8), [-R * 0.19, R * 1.67, 0], [R * 0.1, R * 0.1, R * 0.1]);
  } else if (kind === "beret") {
    const b = add(k.SPH, m, [R * 0.14, Y + R * 0.36, 0], [R * 1.12, R * 0.34, R * 1.1]); b.rotation.z = -0.2; add(new THREE.CylinderGeometry(R * 0.025, R * 0.025, R * 0.14, 8), k.toon(dk, 0.72), [R * 0.2, Y + R * 0.7, 0]);
  } else if (kind === "visor") {
    add(cyl(R * 1.08, R * 1.1, R * 0.16), m, [0, Y + R * 0.1, -R * 0.02], [1, 1, 0.97]); brim(1.45, dk); line(R * 1.1, Y + R * 0.02, -R * 0.02, 0.97); line(R * 1.08, Y + R * 0.18, -R * 0.02, 0.97);
  } else { // cowboy: the brim curls up at the sides
    add(dome(R * 0.88), m, [0, Y + R * 0.04, 0], [1, 1, 1.05]);
    { const b = k.deform(disc(R * 1.75, R * 0.07), (p) => { p.y += R * 0.34 * (p.x / (R * 1.75)) ** 2; p.z *= 0.86; }); b.computeVertexNormals(); add(b, m, [0, Y + R * 0.04, 0]); }
    add(cyl(R * 0.89, R * 0.89, R * 0.1), k.toon(acc, 0.72), [0, Y + R * 0.13, 0], [1, 1, 1.05]); line(R * 0.89, Y + R * 0.08, 0, 1.05); line(R * 0.89, Y + R * 0.18, 0, 1.05); line(R * 0.885, Y + R * 0.005, 0, 1.05);
  }
  return g;
} });

// ---------------- hair ----------------
// A head of hair is a STYLE (the back and what is tied up: short, bob, long, bun, tails) and a CUT (what you see from the
// front: the hairline, the piece beside the face, the shape on top, the lines drawn on it). The reference tells its
// people apart by the front. Its hair comes down to brow level and lies flat on the head; the brows are drawn over it
// (hair3d.ts draws them again on the hair), so a hairline here may cross a brow but never an eye (HAIR_EYE_CLEAR).
export type HairStyle = "short" | "side" | "bob" | "long" | "bun" | "ponytail" | "pigtails" | "buns" | "spiky";
/** the order is fixed: a seed picks a cut by its place in this list */
export const HAIR_CUTS = ["plain", "sweep", "part", "fringe", "curtains", "crop", "quiff", "tousled", "curly", "tuft"] as const;
export type HairCut = (typeof HAIR_CUTS)[number];
/** spec = any hair engine field, laid over the built style (plain data): a hairline, raised shapes or strand lines of your own */
export type Hair = { color: string; style?: HairStyle; cut?: HairCut; spec?: Partial<HairSpec> };
type Line = [number, number][];
/** the lower edge from the temple round to the nape (50..180 degrees), by name */
const SIDE = {
  short: [[50, 0.16], [62, -0.02], [72, -0.14], [84, -0.17], [96, -0.1], [110, -0.2], [130, -0.34], [150, -0.45], [180, -0.47]], // a smooth piece in front of the ear
  high: [[50, 0.3], [66, 0.2], [86, 0.12], [106, 0.0], [130, -0.2], [155, -0.32], [180, -0.34]], // nothing beside the face: the hair ends over the ear
  jag: [[50, 0.02], [57, -0.2], [64, -0.05], [72, -0.26], [80, -0.1], [88, -0.24], [100, -0.14], [113, -0.32], [124, -0.3], [150, -0.5], [164, -0.42], [180, -0.5]], // teeth (the reference: "3 scallops on the lower edge")
  long: [[50, -0.12], [59, -0.42], [72, -0.5], [86, -0.4], [102, -0.42], [130, -0.5], [180, -0.55]], // pieces down to the jaw
  curl: [[50, 0.22], [60, 0.08], [70, 0.16], [82, 0.0], [94, 0.07], [108, -0.1], [125, -0.05], [145, -0.24], [165, -0.2], [180, -0.28]], // scallops round the head
  bob: [[50, -0.4], [62, -0.52], [80, -0.5], [105, -0.62], [140, -0.78], [180, -0.8]],
} satisfies Record<string, Line>;
type Stroke = { at: [number, number][]; w?: number; /** a lighter band of the hair colour, not an ink line */ sheen?: boolean };
type Cut = { /** the front hairline: [degrees from the front centre, height in R] from -46 to 46 */ line: Line; round: number;
  /** the piece beside the face: [screen left, screen right] */ sides: [keyof typeof SIDE, keyof typeof SIDE];
  bumps?: [number, number, number, number, number?][]; lean?: [number, number]; over?: number; hug?: number; volume?: number; strokes?: Stroke[] };
const curls = (): [number, number, number, number][] => Array.from({ length: 26 }, (_, i) => [((i * 137.5 + 180) % 360) - 180, (Math.asin(1 - ((i + 0.5) / 26) * 1.2) * 180) / Math.PI, 23, 0.25]);
const swirl = ([yw, pt]: number[]): Stroke => ({ at: Array.from({ length: 9 }, (_, i) => { const a = 2.6 - i * 0.62, r = 10 - i * 0.55; return [yw + Math.cos(a) * r, pt + Math.sin(a) * r * 0.8] as [number, number]; }), w: 0.045 }); // most of a turn, winding in
const CUTS: Record<HairCut, Cut> = {
  // combed back: a soft arch, one sheen band, one strand
  plain: { line: [[-46, 0.28], [-36, 0.48], [0, 0.56], [36, 0.48], [46, 0.28]], round: 6, sides: ["short", "short"],
    strokes: [{ at: [[-58, 52], [-28, 66], [14, 68], [50, 52]], w: 0.13, sheen: true }, { at: [[-22, 46], [-27, 64], [-42, 80]], w: 0.06 }] },
  // a diagonal sweep that covers a third of the forehead on one side, down past the brow
  sweep: { line: [[-46, 0.36], [-40, 0.6], [-32, 0.74], [-10, 0.6], [12, 0.47], [30, 0.36], [42, 0.24], [46, 0.14]], round: 3, sides: ["high", "long"],
    strokes: [{ at: [[-30, 58], [-4, 58], [22, 46], [40, 30]], w: 0.13, sheen: true }, { at: [[-36, 54], [-39, 70], [-62, 84]], w: 0.06 }] },
  // a side part: a notch, the light side short, the heavy side lower
  part: { line: [[-46, 0.3], [-38, 0.5], [-31, 0.78], [-25, 0.5], [0, 0.53], [34, 0.42], [46, 0.2]], round: 2, sides: ["short", "short"],
    strokes: [{ at: [[-31, 60], [-34, 74], [-56, 86], [-125, 80]], w: 0.06 }, { at: [[-12, 60], [18, 60], [46, 46]], w: 0.13, sheen: true }] },
  // a shag: big teeth hanging over the forehead, heavier on one side, a jagged piece beside the face
  fringe: { line: [[-46, 0.2], [-40, 0.34], [-33, 0.52], [-25, 0.33], [-15, 0.57], [-6, 0.36], [4, 0.58], [14, 0.4], [24, 0.6], [33, 0.44], [41, 0.56], [46, 0.3]], round: 1.5, sides: ["jag", "jag"], volume: 1.1,
    bumps: [[-50, 56, 22, 0.13], [-12, 72, 22, 0.15], [34, 62, 22, 0.13], [-100, 58, 22, 0.11], [96, 56, 22, 0.11], [170, 66, 24, 0.12]], lean: [-0.3, 0.1],
    strokes: [{ at: [[-15, 37], [-11, 56]], w: 0.055 }, { at: [[4, 38], [9, 58]], w: 0.055 }, { at: [[24, 39], [31, 57]], w: 0.055 }] },
  // a centre part, two curtains down beside the face
  curtains: { line: [[-46, 0.12], [-38, 0.32], [-14, 0.6], [0, 0.82], [14, 0.6], [38, 0.32], [46, 0.12]], round: 3, sides: ["long", "long"],
    strokes: [{ at: [[0, 62], [0, 89], [180, 70]], w: 0.06 }, { at: [[-50, 34], [-30, 56], [-10, 70]], w: 0.12, sheen: true }, { at: [[50, 34], [30, 56], [10, 70]], w: 0.12, sheen: true }] },
  // a flat cap of hair: a level edge with one notch, nothing beside the face
  crop: { line: [[-46, 0.5], [-21, 0.52], [-14, 0.68], [-7, 0.52], [46, 0.5]], round: 1.5, sides: ["high", "high"],
    strokes: [{ at: [[-56, 56], [0, 70], [56, 56]], w: 0.13, sheen: true }] },
  // a block standing over the forehead, the temples cut back, comb lines front to back
  quiff: { line: [[-46, 0.38], [-38, 0.5], [-26, 0.66], [-8, 0.57], [10, 0.56], [28, 0.64], [38, 0.5], [46, 0.38]], round: 4, sides: ["high", "high"],
    bumps: [[0, 60, 38, 0.24, -1]], lean: [0, 0.14], over: 0.35,
    strokes: [{ at: [[-20, 38], [-22, 62], [-27, 84]], w: 0.05 }, { at: [[0, 38], [0, 64], [0, 86]], w: 0.05 }, { at: [[20, 38], [22, 62], [27, 84]], w: 0.05 }] },
  // a smooth cap with a wavy top and a wavy hairline
  tousled: { line: [[-46, 0.36], [-38, 0.5], [-28, 0.59], [-18, 0.5], [-6, 0.61], [6, 0.5], [17, 0.59], [28, 0.5], [38, 0.55], [46, 0.38]], round: 4, sides: ["high", "high"],
    bumps: [[-62, 60, 21, 0.14], [-22, 74, 21, 0.17], [20, 72, 21, 0.15], [60, 58, 21, 0.14], [-98, 68, 21, 0.12], [102, 66, 21, 0.12], [180, 70, 23, 0.12], [-142, 60, 21, 0.12], [142, 60, 21, 0.12]],
    strokes: [{ at: [[-6, 40], [-2, 56]], w: 0.055 }, { at: [[17, 40], [22, 54]], w: 0.055 }] },
  // a cloud of curls, wider than the head, hanging over the hairline, with swirl lines
  curly: { line: [[-46, 0.3], [-38, 0.5], [-28, 0.44], [-18, 0.54], [-9, 0.46], [0, 0.56], [9, 0.46], [18, 0.54], [28, 0.44], [38, 0.5], [46, 0.3]], round: 5, sides: ["curl", "curl"],
    bumps: curls(), over: 0.6, hug: 0.12, strokes: curls().filter(([yw, pt]) => Math.abs(yw) < 100 && pt > 28).map(swirl) },
  // a tuft on the crown, long pieces beside the face
  tuft: { line: [[-46, 0.24], [-36, 0.46], [0, 0.62], [36, 0.46], [46, 0.24]], round: 4, sides: ["long", "long"],
    strokes: [{ at: [[-56, 50], [-20, 68], [20, 68], [56, 50]], w: 0.13, sheen: true }] },
};
/** the lowest the hairline may sit over the eyes (R, from -30 to 30 degrees): a shock eye tops out at 0.23 R and the
 *  ink line under the hair is 0.07 R deep (wardrobe_check holds every cut to it). Brows are drawn over the hair */
export const HAIR_EYE_CLEAR = 0.3;
/** the hairline all round for a cut and a style (wardrobe_check reads it). Under a low hat: a plain front (above the hat's edge, so the forehead is bare)
 *  and a jagged piece at the temple. No bangs there: a low hat leaves 0.06 R between its edge and the brows, and a hairline that touches a brow swallows it
 *  (both are the ink colour; tried 2026-11-26) */
export const hairEdge = (cut: HairCut, st: HairStyle, under = false): { edge: Line; round: number } => {
  const c = CUTS[under ? "plain" : cut], low = st === "bob" || st === "long", [l, r] = low ? ["bob", "bob"] as const : under ? ["jag", "jag"] as const : c.sides;
  return { edge: [...SIDE[l].map(([d, y]) => [-d, y] as [number, number]).filter((e) => e[0] > -180).reverse(), ...c.line, ...SIDE[r]], round: c.round };
};
/** the Ricks hair on the hair engine. Under a hat the shell hugs the skull and keeps a plain front, so hair shows only
 *  below the hat (the temple piece and the nape); with any hat the cut loses what stands up (a tuft, a quiff, curls) */
export const ricksHair = (h: Hair, hat?: Hat): Part => {
  const st = h.style ?? "short", cut = h.cut ?? (st === "side" ? "part" : "plain"), under = !!hat && !HIGH.includes(hat.kind) && !OPEN.includes(hat.kind), c = CUTS[cut], top = hat ? undefined : c;
  const extras: HairExtra[] = under ? (st === "ponytail" ? [{ kind: "ponytail" }] : st === "pigtails" ? [{ kind: "twintails" }] : [])
    : st === "bun" ? [{ kind: "bun" }] : st === "ponytail" ? [{ kind: "ponytail" }] : st === "pigtails" ? [{ kind: "twintails" }] : st === "buns" ? [{ kind: "buns" }] : st === "spiky" ? [{ kind: "spikes" }] : [];
  if (cut === "tuft" && !hat && st !== "bun" && st !== "spiky") extras.push({ kind: "tuft" });
  const spec: HairSpec = { color: h.color, shade: 0.83, back: st === "long" ? "long" : st === "bob" ? "bob" : "short", extras,
    strokes: under ? undefined : c.strokes?.map((k) => ({ at: k.at, w: k.w, color: k.sheen ? lighten(h.color, 0.26) : undefined })),
    cap: { volume: under ? 1.02 : (c.volume ?? 1.09), wide: 1, top: under ? HAT_EDGE[hat!.kind] + 0.04 : undefined, ...hairEdge(cut, st, under), bumps: top?.bumps, lean: top?.lean, over: top?.over, hug: under ? undefined : c.hug } };
  return hairPart(h.spec ? { ...spec, ...h.spec, cap: { ...spec.cap, ...h.spec.cap } } : spec);
};

// ---------------- face extras ----------------
/** moustache: true = a short neat one, curl = a thin line that curls up at the ends; beard: true = a full beard with a rough lower edge, patch = a small
 *  one under the lip; stubble = dots on a bare scalp (for a character with no hair; it shows from the front and 3/4) */
export type FaceExtras = { glasses?: "round" | "square" | "shades"; moustache?: boolean | "handlebar" | "walrus" | "brush" | "curl"; beard?: boolean | "goatee" | "patch"; stubble?: boolean };
/** drawings on the face canvas (origin head centre, 1 = head radius, +y down). The Ricks eyes sit at x = +-0.26 */
export const faceUnder = (f: FaceExtras, hair: string) => f.beard || f.stubble ? (g: G) => {
  g.fillStyle = hair;
  if (f.stubble) { g.save(); g.globalAlpha = 0.55; for (let i = 0; i < 150; i++) { const a = ((i * 137.5) % 180) * Math.PI / 180, r = 0.56 + 0.4 * (((i * 61) % 29) / 29), x = Math.cos(a) * r * 0.92, y = -Math.sin(a) * r * 0.9;
    if (y < -0.5) { g.beginPath(); g.arc(x, y, 0.014, 0, 7); g.fill(); } } g.restore(); if (!f.beard) return; }
  g.beginPath();
  if (f.beard === "patch") { g.moveTo(-0.02, 0.56); g.quadraticCurveTo(0.06, 0.53, 0.14, 0.56); g.quadraticCurveTo(0.12, 0.68, 0.06, 0.72); g.quadraticCurveTo(0, 0.68, -0.02, 0.56); g.fill(); return; }
  if (f.beard === "goatee") { g.moveTo(-0.06, 0.62); g.quadraticCurveTo(0.05, 0.58, 0.16, 0.62); g.quadraticCurveTo(0.16, 0.82, 0.05, 0.95); g.quadraticCurveTo(-0.06, 0.82, -0.06, 0.62); g.fill(); return; } // a pointed chin tuft, clear of the mouth: a wide patch reads as an open mouth
  g.moveTo(-0.86, 0.02); g.quadraticCurveTo(-0.5, 0.3, -0.34, 0.26); g.quadraticCurveTo(0, 0.16, 0.34, 0.26); g.quadraticCurveTo(0.5, 0.3, 0.86, 0.02);
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI, r = i % 2 ? 0.93 : 1.0; g.lineTo(Math.cos(a) * 0.9 * r, 0.02 + Math.sin(a) * 1.0 * r); } // a rough lower edge: tufts, not one smooth curve
  g.closePath(); g.fill();
} : undefined;
export const faceOver = (f: FaceExtras, hair: string) => (f.glasses || f.moustache) ? (g: G) => {
  const m = f.moustache; g.fillStyle = hair;
  if (m === "brush") { g.beginPath(); g.moveTo(-0.15, 0.3); g.quadraticCurveTo(-0.16, 0.19, -0.06, 0.19); g.lineTo(0.12, 0.19); g.quadraticCurveTo(0.22, 0.19, 0.21, 0.3); // a toothed lower edge: a plain bar reads as a second mouth
    for (const [x, y] of [[0.15, 0.335], [0.09, 0.3], [0.03, 0.34], [-0.03, 0.3], [-0.09, 0.335], [-0.15, 0.3]]) g.lineTo(x, y); g.fill(); }
  else if (m === "walrus") for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0.03, 0.19); g.quadraticCurveTo(0.03 + s * 0.3, 0.17, 0.03 + s * 0.37, 0.33); g.quadraticCurveTo(0.03 + s * 0.36, 0.43, 0.03 + s * 0.24, 0.4); g.quadraticCurveTo(0.03 + s * 0.1, 0.33, 0.03, 0.35); g.closePath(); g.fill(); }
  else if (m === "curl") { g.save(); g.strokeStyle = hair; g.lineCap = "round"; g.lineWidth = 0.04; // a thin line, each end curled up into a hook
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0.04, 0.26); g.quadraticCurveTo(0.04 + s * 0.16, 0.3, 0.04 + s * 0.28, 0.24); g.quadraticCurveTo(0.04 + s * 0.37, 0.18, 0.04 + s * 0.31, 0.12); g.quadraticCurveTo(0.04 + s * 0.27, 0.1, 0.04 + s * 0.26, 0.15); g.stroke(); } g.restore(); }
  else if (m === "handlebar") { g.save(); g.strokeStyle = hair; g.lineCap = "round"; g.lineJoin = "round"; // two lobes that curl up at the ends
    for (const s of [-1, 1]) { g.lineWidth = 0.085; g.beginPath(); g.moveTo(0.03, 0.27); g.quadraticCurveTo(0.03 + s * 0.2, 0.37, 0.03 + s * 0.33, 0.27); g.stroke();
      g.lineWidth = 0.05; g.beginPath(); g.moveTo(0.03 + s * 0.33, 0.27); g.quadraticCurveTo(0.03 + s * 0.4, 0.21, 0.03 + s * 0.35, 0.15); g.stroke(); } g.restore(); }
  else if (m) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0.22); g.quadraticCurveTo(s * 0.16, 0.2, s * 0.3, 0.3); g.quadraticCurveTo(s * 0.14, 0.32, 0, 0.29); g.closePath(); g.fill(); }
  if (f.glasses) {
    const shades = f.glasses === "shades", r = 0.19, y = 0.01; ink(g, 0.04); g.fillStyle = shades ? WINK : "rgba(255,255,255,0.0)";
    for (const s of [-1, 1]) { g.beginPath(); if (f.glasses === "round") g.arc(s * 0.27, y, r, 0, 7); else g.roundRect(s * 0.27 - r * 1.05, y - r * 0.8, r * 2.1, r * 1.6, 0.05); if (shades) g.fill(); g.stroke();
      g.beginPath(); g.moveTo(s * (0.27 + r), y - 0.03); g.lineTo(s * 0.99, y - 0.08); g.stroke(); }
    g.beginPath(); g.moveTo(-0.27 + r, y - 0.02); g.quadraticCurveTo(0, y - 0.09, 0.27 - r, y - 0.02); g.stroke();
  }
} : undefined;

// ---------------- worn on the head ----------------
/** pencil = through a bun (give the hair the bun style); sunglasses = pushed up onto the hair */
export type HeadWear = "headset" | "earrings" | "pencil" | "sunglasses";
export const headWearPart = (wear: HeadWear[]): Part => ({ socket: "head", build: (k: Kit) => {
  const R = k.R, g = new THREE.Group();
  if (wear.includes("headset")) { // a band over the crown, two ear cups and a mic boom to the mouth
    const dark = k.toon("#2f2c38", 0.72);
    g.add(k.inked(new THREE.TorusGeometry(R * 1.1, R * 0.05, 10, 40, Math.PI), dark));
    for (const s of [-1, 1]) { const cup = k.inked(new THREE.CylinderGeometry(R * 0.2, R * 0.2, R * 0.12, 20), dark, [s * R * 1.08, -R * 0.02, 0]); cup.rotation.z = Math.PI / 2; g.add(cup); }
    const boom = new THREE.CatmullRomCurve3([new THREE.Vector3(-R * 1.1, -R * 0.08, R * 0.05), new THREE.Vector3(-R * 1.0, -R * 0.42, R * 0.5), new THREE.Vector3(-R * 0.5, -R * 0.5, R * 0.95)]);
    g.add(k.inked(new THREE.TubeGeometry(boom, 16, R * 0.028, 8, false), dark)); g.add(k.inked(k.SPH, dark, [-R * 0.5, -R * 0.5, R * 0.95], [R * 0.07, R * 0.07, R * 0.07]));
  }
  if (wear.includes("pencil")) { // a yellow pencil through the bun (hair3d.ts puts a bun at [0, 1.02, -0.3] R, 0.42 R wide), across its top so both ends show, tip up to screen right
    const pg = new THREE.Group(), L = R * 1.5, add = (geo: THREE.BufferGeometry, col: string, y: number) => { const o = k.inked(geo, k.toon(col, 0.8), [0, y, 0], undefined, true, false); pg.add(o); };
    add(new THREE.CylinderGeometry(R * 0.06, R * 0.06, L, 10), "#f2c240", 0); add(new THREE.CylinderGeometry(R * 0.015, R * 0.06, R * 0.16, 10), "#e9d3a8", L / 2 + R * 0.08); add(new THREE.CylinderGeometry(R * 0.064, R * 0.064, R * 0.12, 10), "#e8707e", -L / 2 - R * 0.06);
    pg.position.set(0, R * 1.2, -R * 0.3); pg.rotation.set(0.15, 0, -1.25); g.add(pg); }
  if (wear.includes("sunglasses")) { // two dark lenses and a gold bridge, resting on the hair above the forehead. shortcut: a fixed 1.22 R, so use a flat cut (a quiff, tousled or curly top swallows them); read the hair surface if that pairing is needed
    const at = (yw: number, pt: number, r: number): [number, number, number] => { const a = (yw * Math.PI) / 180, b = (pt * Math.PI) / 180; return [Math.sin(a) * Math.cos(b) * r * R, Math.sin(b) * r * R, Math.cos(a) * Math.cos(b) * r * R * 0.93]; };
    for (const s of [-1, 1]) { const p = at(s * 18, 50, 1.22), o = k.inked(k.SPH, k.toon("#2f2c38", 0.8), p, [R * 0.17, R * 0.13, R * 0.04], true, false); o.lookAt(p[0] * 2, p[1] * 2, p[2] * 2); g.add(o); }
    const p = at(0, 51, 1.23), bar = k.inked(new THREE.CylinderGeometry(R * 0.018, R * 0.018, R * 0.16, 8), k.toon("#e8c45a", 0.8), p, undefined, true, false); bar.rotation.z = Math.PI / 2; g.add(bar); }
  if (wear.includes("earrings")) for (const s of [-1, 1]) g.add(k.inked(k.SPH, k.toon("#e8c45a", 0.8), [s * R * 0.99, -R * 0.42, R * 0.05], [R * 0.06, R * 0.06, R * 0.06]));
  return g;
} });
