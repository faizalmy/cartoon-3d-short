// face3d.ts: the face engine (2026-11-25). One numeric face state that blends, a library of named emotions (the same
// names as the 2D card kit in toon.ts, so a story's expr works on cards and 3D alike), and per-design styles that draw
// the state. Faces are drawn in head radii: origin = head centre, +y down (the toon3d face-decal contract).
// Glyph swaps (squeeze > <, spiral, heart, star eyes; wave, grit, ":3" mouths) cannot blend: they snap at t = 0.5.
// Everything numeric blends, so neutral -> shock, smile -> laugh or a talk layer over any emotion all move smoothly.

export type EyeGlyph = "" | "squeeze" | "spiral" | "heart" | "star";
export type MouthGlyph = "" | "wave" | "grit" | "cat";
export type FaceState = {
  /** 1 = normal, 0 = closed, up to 1.4 = wide (a shock stare) */
  eyeOpen: number;
  /** shape of a closed eye: +1 happy arc, -1 sad arc, 0 a dash */
  eyeCurve: number;
  /** lower lid up 0..1 (smug, suspicious, squint) */
  lowerLid: number;
  /** pupil size: 1 normal; under ~0.55 the style draws the blank white shock eye */
  pupil: number;
  /** wink: -1 closes the screen-left eye, +1 the screen-right eye (as a happy arc) */
  wink: number;
  eyeGlyph: EyeGlyph;
  /** brows in card units u (1 % of the head width = 0.02 R), + = down; inner / outer end. The R pair is the
   *  screen-right brow (one brow up = curious, baffled, smug) */
  browIn: number; browOut: number; browInR: number; browOutR: number;
  /** mouth: open 0..1, width x (0.3..1.6), curve -1 frown .. +1 smile, skew -1..1 (smirk), teeth 0..1, tongue 0..1 */
  mouthOpen: number; mouthWide: number; mouthCurve: number; mouthSkew: number; teeth: number; tongue: number;
  mouthGlyph: MouthGlyph;
  /** blush 0..1.5 on top of the style's own, tears 0..1 (streams), bags 0..1 (tired), gloom 0..1 (forehead lines) */
  blush: number; tears: number; bags: number; gloom: number;
  look: number; lookY: number;
};
/** FX around the head (billboards, outside the face): 0 = off. sweat is also its slide phase (0..1) */
export type HeadFx = { sweat: number; anger: number; question: number; exclaim: number; sparkle: number; heart: number; zzz: number };
export const FX_KEYS = ["sweat", "anger", "question", "exclaim", "sparkle", "heart", "zzz"] as const;

export const FACE0: FaceState = {
  eyeOpen: 1, eyeCurve: 0, lowerLid: 0, pupil: 1, wink: 0, eyeGlyph: "",
  browIn: 0, browOut: -1, browInR: 0, browOutR: -1,
  mouthOpen: 0, mouthWide: 1, mouthCurve: 0, mouthSkew: 0, teeth: 0, tongue: 0, mouthGlyph: "",
  blush: 0, tears: 0, bags: 0, gloom: 0, look: 0, lookY: 0,
};

// ---- the emotion library: the card kit's eye kinds / mouth kinds / brows, as numbers ----
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral" | "heart" | "star";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick" | "gape"
  | "flat" | "yawn" | "grit" | "toothy" | "cat" | "pout";
const EYE: Record<EyeK, Partial<FaceState>> = {
  dot: {}, small: { eyeOpen: 0.85, pupil: 0.8 }, lid: { eyeOpen: 0.6 }, slit: { eyeOpen: 0.32, lowerLid: 0.25 },
  happy: { eyeOpen: 0, eyeCurve: 1 }, dash: { eyeOpen: 0, eyeCurve: 0 }, squeeze: { eyeOpen: 0, eyeGlyph: "squeeze" },
  shock: { eyeOpen: 1.35, pupil: 0.35 }, shockHalf: { eyeOpen: 0.85, pupil: 0.35 }, spiral: { eyeGlyph: "spiral" },
  heart: { eyeGlyph: "heart" }, star: { eyeGlyph: "star" },
};
const MOUTH: Record<MouthK, Partial<FaceState>> = {
  dash: { mouthWide: 0.7 }, flat: { mouthWide: 0.9 }, frown: { mouthCurve: -0.8, mouthWide: 0.8 },
  smirk: { mouthCurve: 0.35, mouthSkew: 0.8, mouthWide: 0.75 }, smile: { mouthCurve: 0.8, mouthWide: 0.85 }, smileWide: { mouthCurve: 1, mouthWide: 1.2 },
  grin: { mouthOpen: 0.45, mouthCurve: 0.55, mouthWide: 1.1, teeth: 1 }, laugh: { mouthOpen: 1, mouthCurve: 0.45, mouthWide: 1.2, tongue: 1 },
  o: { mouthOpen: 0.4, mouthWide: 0.38 }, O: { mouthOpen: 0.9, mouthWide: 0.55 }, wave: { mouthGlyph: "wave", mouthWide: 0.9 },
  teeth: { mouthOpen: 0.35, mouthCurve: -0.3, mouthWide: 1.1, teeth: 1 }, lick: { mouthCurve: 0.6, mouthWide: 0.85, mouthOpen: 0.12, tongue: 1 },
  gape: { mouthOpen: 0.8, mouthWide: 1.1, mouthCurve: -0.5 }, yawn: { mouthOpen: 1, mouthWide: 0.6, mouthCurve: -0.2 },
  grit: { mouthGlyph: "grit", mouthWide: 1.1 }, toothy: { mouthOpen: 0.3, mouthCurve: 0.9, mouthWide: 1.3, teeth: 1 },
  cat: { mouthGlyph: "cat", mouthWide: 0.6 }, pout: { mouthOpen: 0.15, mouthWide: 0.3, mouthCurve: -0.3 },
};
type Row = { eye: EyeK; brow: [number, number]; mouth: MouthK; browF?: [number, number]; x?: Partial<FaceState>; fx?: Partial<HeadFx> };
const T: Record<string, Row> = {
  // the card kit's 45 (toon.ts FACE), same names, same brows
  neutral: { eye: "dot", brow: [0, -1], mouth: "dash" } /* the card kit draws its rest eye as "lid": here eyeOpen 1 IS each style's rest eye */, stern: { eye: "lid", brow: [3, -2], mouth: "frown" },
  grin: { eye: "happy", brow: [-3, -3], mouth: "grin" }, laugh: { eye: "squeeze", brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: "dash", brow: [-2, -4], mouth: "o" }, nervous: { eye: "small", brow: [-3, 2], mouth: "wave", fx: { sweat: 0.4 } },
  shock: { eye: "shock", brow: [-7, -6], mouth: "O", fx: { exclaim: 1 } }, relief: { eye: "happy", brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: "happy", brow: [-2, 1], mouth: "grin" }, dazed: { eye: "spiral", brow: [-3, 2], mouth: "wave" },
  pained: { eye: "squeeze", brow: [-3, 2], mouth: "teeth" }, smile: { eye: "dot", brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: "happy", brow: [0, -1], mouth: "smile" }, lick: { eye: "dot", brow: [0, -1], mouth: "lick" },
  disgust: { eye: "squeeze", brow: [4, -2], mouth: "wave", x: { lowerLid: 0.4 } },
  curious: { eye: "dot", brow: [1, -2], browF: [-5, -9], mouth: "smirk" }, baffled: { eye: "small", brow: [2, 0], browF: [-6, -9], mouth: "wave", fx: { question: 1 } },
  deadpan: { eye: "lid", brow: [1, 1], mouth: "flat" }, yawn: { eye: "dash", brow: [-6, -1], mouth: "yawn" },
  tired: { eye: "slit", brow: [-3, 3], mouth: "frown", x: { bags: 1 } }, appalled: { eye: "shock", brow: [-7, -6], mouth: "gape" },
  squint: { eye: "slit", brow: [4, -1], mouth: "dash" }, stunned: { eye: "shock", brow: [-7, -6], mouth: "flat" },
  delighted: { eye: "shock", brow: [-7, -6], mouth: "laugh", fx: { sparkle: 1 } }, proud: { eye: "happy", brow: [-4, -2], mouth: "smileWide" },
  asleep: { eye: "dash", brow: [2, 2], mouth: "o", x: { bags: 0.6 }, fx: { zzz: 1 } },
  hopeful: { eye: "dot", brow: [-5, -2], mouth: "smile" }, betrayed: { eye: "small", brow: [-6, 3], mouth: "frown" },
  hungry: { eye: "dot", brow: [-4, 0], mouth: "lick" }, resigned: { eye: "lid", brow: [-2, 3], mouth: "flat", x: { bags: 0.7 } },
  sad: { eye: "small", brow: [-6, 4], mouth: "frown" }, panic: { eye: "shock", brow: [-8, -1], mouth: "teeth", fx: { sweat: 0.5 } },
  smug: { eye: "lid", brow: [1, -3], browF: [-4, -8], mouth: "smirk", x: { lowerLid: 0.25 } }, sheepish: { eye: "happy", brow: [-4, 2], mouth: "wave", x: { blush: 0.8 } },
  determined: { eye: "lid", brow: [5, -1], mouth: "flat" }, blissful: { eye: "squeeze", brow: [-3, -1], mouth: "smileWide" },
  suspicious: { eye: "slit", brow: [4, -1], browF: [-4, -8], mouth: "flat" }, awe: { eye: "dot", brow: [-7, -5], mouth: "o", fx: { sparkle: 0.7 } },
  grimace: { eye: "small", brow: [-5, 2], mouth: "teeth" }, furious: { eye: "lid", brow: [7, -3], mouth: "teeth", fx: { anger: 1 } },
  yell: { eye: "lid", brow: [7, -3], mouth: "gape", fx: { anger: 1 } }, alarmed: { eye: "shock", brow: [-6, 3], mouth: "wave", fx: { sweat: 0.4 } },
  grit: { eye: "squeeze", brow: [6, -2], mouth: "grit" }, fury: { eye: "shock", brow: [7, -3], mouth: "grit", fx: { anger: 1 } },
  evil: { eye: "lid", brow: [7, -4], mouth: "toothy" },
  // 3D additions (emotions the cards fake with FX cards)
  happy: { eye: "dot", brow: [-3, -2], mouth: "smileWide" }, joy: { eye: "happy", brow: [-5, -4], mouth: "laugh", fx: { sparkle: 0.8 } },
  angry: { eye: "lid", brow: [7, -3], mouth: "frown", fx: { anger: 1 } }, scared: { eye: "shock", brow: [-7, 3], mouth: "wave", fx: { sweat: 0.6 } },
  confused: { eye: "dot", brow: [2, 0], browF: [-6, -9], mouth: "wave", fx: { question: 1 } },
  cry: { eye: "small", brow: [-7, 4], mouth: "frown", x: { tears: 1 } }, sob: { eye: "squeeze", brow: [-7, 4], mouth: "gape", x: { tears: 1 } },
  embarrassed: { eye: "small", brow: [-4, 2], mouth: "wave", x: { blush: 1.5 }, fx: { sweat: 0.3 } },
  love: { eye: "heart", brow: [-4, -3], mouth: "smileWide", x: { blush: 1 }, fx: { heart: 1 } },
  starstruck: { eye: "star", brow: [-6, -5], mouth: "laugh", fx: { sparkle: 1 } },
  wink: { eye: "dot", brow: [-2, -2], mouth: "smirk", x: { wink: 1 } }, pout: { eye: "small", brow: [3, -1], mouth: "pout", x: { blush: 0.6 } },
  gloomy: { eye: "lid", brow: [-4, 4], mouth: "frown", x: { gloom: 1 } }, sleepy: { eye: "slit", brow: [-2, 2], mouth: "flat", x: { bags: 0.5 }, fx: { zzz: 0.6 } },
  cheeky: { eye: "lid", brow: [-2, -3], mouth: "cat" },
};
/** every named emotion: face state + its default head FX */
export const EMOTIONS: Record<string, { face: Partial<FaceState>; fx: Partial<HeadFx> }> = Object.fromEntries(Object.entries(T).map(([n, r]) => {
  const [bi, bo] = r.brow, [fi, fo] = r.browF ?? r.brow;
  return [n, { face: { ...EYE[r.eye], ...MOUTH[r.mouth], browIn: bi, browOut: bo, browInR: fi, browOutR: fo, ...(r.x ?? {}) }, fx: r.fx ?? {} }];
}));

/** the full face of a pose: emotion preset, then explicit face fields, then the legacy lid / look fields */
export const resolveFace = (p: { expr?: string; face?: Partial<FaceState>; lid?: number; look?: number; lookY?: number }): FaceState => {
  if ((p.face as any)?.__mixed) return { ...FACE0, ...p.face } as FaceState; // already a whole blended face (mix3)
  const e = EMOTIONS[p.expr ?? "neutral"] ?? EMOTIONS.neutral, f = { ...FACE0, ...e.face, ...(p.face ?? {}) };
  if (p.lid) f.eyeOpen *= 1 - Math.min(1, p.lid);
  if (p.look !== undefined) f.look = p.look; if (p.lookY !== undefined) f.lookY = p.lookY;
  return f;
};
export const resolveFx = (p: { expr?: string; fx?: Partial<HeadFx> }): HeadFx => {
  const e = EMOTIONS[p.expr ?? "neutral"] ?? EMOTIONS.neutral, o = {} as HeadFx;
  for (const k of FX_KEYS) o[k] = p.fx?.[k] ?? e.fx[k] ?? 0;
  return o;
};
/** blend two faces: numbers lerp, glyphs snap at 0.5 */
export const mixFace = (a: FaceState, b: FaceState, t: number): FaceState => {
  const o = {} as any;
  for (const k of Object.keys(FACE0) as (keyof FaceState)[]) { const x = a[k], y = b[k]; o[k] = typeof x === "number" ? x + ((y as number) - x) * t : t < 0.5 ? x : y; }
  return o;
};
export const mixFx = (a: HeadFx, b: HeadFx, t: number): HeadFx => { const o = {} as HeadFx; for (const k of FX_KEYS) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
export const faceKey = (f: FaceState) => (Object.keys(FACE0) as (keyof FaceState)[]).map((k) => f[k]).map((v) => (typeof v === "number" ? Math.round(v * 40) / 40 : v)).join("|");

// ---- styles ----
export type FaceStyle = {
  ink: string; skin: string;
  /** eyes: anime = white + coloured iris + lash; lidded = a dark half disc under a lid line (deadpan); dot = ink ovals */
  eye: { kind: "anime" | "lidded" | "dot"; x: number; y: number; rx: number; ry: number; iris?: string; lash?: number; shockR?: number;
    /** lidded eye: the lid line's half length in eye widths (default 1.28) */ lid?: number };
  brow: { x0: number; x1: number; y: number; w: number; taper?: boolean; arc?: boolean };
  /** w = width at mouthWide 1; grows by (1 + mouthOpen x grow) as it opens (sticker mouths are tiny at rest, huge open) */
  mouth: { x: number; y: number; w: number; h: number; line?: string; lw: number; inside: string; tongue: string; grow?: number };
  /** added to every face of this design (a quirk, e.g. one brow always higher) */
  bias?: Partial<Record<"browIn" | "browOut" | "browInR" | "browOutR" | "mouthSkew" | "mouthCurve" | "eyeOpen" | "lowerLid", number>>;
  /** a blush the style always has (sticker); state.blush adds on top */
  blush?: { x: number; y: number; rx: number; ry: number; color: string; ticks?: string; always?: boolean };
  /** fixed drawings of this character on the face canvas: under = below the features (a beard), over = on top (glasses, a moustache) */
  under?: (g: CanvasRenderingContext2D) => void; over?: (g: CanvasRenderingContext2D) => void;
};
const U = 0.02; // one card unit in head radii
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** draw a face state in a style (origin head centre, 1 = head radius, +y down) */
export const drawFace = (g: CanvasRenderingContext2D, S: FaceStyle, f0: FaceState) => {
  const f = { ...f0 }; for (const [k, v] of Object.entries(S.bias ?? {})) (f as any)[k] += v;
  g.lineCap = g.lineJoin = "round";
  const ink = S.ink, E = S.eye;
  // blush and cheek marks first, under everything
  const bl = (S.blush?.always ? 1 : 0) + f.blush;
  if (bl > 0.02) {
    const B = S.blush ?? { x: E.x * 1.3, y: E.y + 0.28, rx: 0.17, ry: 0.1, color: "#f0a4b0" };
    g.save(); g.globalAlpha = clamp01(bl); g.fillStyle = B.color;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * B.x, B.y, B.rx * (0.85 + 0.15 * Math.min(bl, 1.5)), B.ry, 0, 0, 7); g.fill(); }
    if (B.ticks && bl > 0.5) { g.strokeStyle = B.ticks; g.lineWidth = 0.022; for (const s of [-1, 1]) for (const d of [-0.07, 0, 0.07]) { g.beginPath(); g.moveTo(s * B.x + d + 0.025, B.y - 0.03); g.lineTo(s * B.x + d - 0.015, B.y + 0.03); g.stroke(); } }
    g.restore();
  }
  if (f.gloom > 0.02) { g.save(); g.globalAlpha = 0.55 * clamp01(f.gloom); g.strokeStyle = ink; g.lineWidth = 0.03; // forehead gloom lines
    for (let i = 0; i < 6; i++) { const x = -0.45 + i * 0.18; g.beginPath(); g.moveTo(x, -0.85); g.lineTo(x, -0.85 + 0.35 * clamp01(f.gloom) * (0.7 + 0.3 * ((i * 37) % 5) / 4)); g.stroke(); } g.restore(); }
  if (S.under) { g.save(); S.under(g); g.restore(); }
  for (const s of [-1, 1]) eye(g, S, f, s);
  for (const s of [-1, 1]) brow(g, S, f, s);
  mouth(g, S, f);
  if (S.over) { g.save(); S.over(g); g.restore(); }
};

const eye = (g: CanvasRenderingContext2D, S: FaceStyle, f: FaceState, s: number) => {
  const E = S.eye, ink = S.ink, x = s * E.x, y = E.y, lx = f.look * E.rx * 0.3, ly = f.lookY * E.ry * 0.2;
  const winked = (f.wink > 0.5 && s > 0) || (f.wink < -0.5 && s < 0);
  const open = winked ? 0 : f.eyeOpen, curve = winked ? 1 : f.eyeCurve, lw = (E.lash ?? 0.065);
  g.strokeStyle = g.fillStyle = ink; g.lineWidth = lw;
  // bags and tears ride under every kind
  if (f.bags > 0.05) { g.save(); g.globalAlpha = 0.6 * clamp01(f.bags); g.lineWidth = lw * 0.5; g.beginPath(); g.arc(x, y + E.ry * 0.55, E.rx * 0.8, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); g.restore(); }
  if (f.tears > 0.02) { g.save(); g.fillStyle = "#9fd6ef"; g.strokeStyle = ink; g.lineWidth = lw * 0.4; const L = 0.55 * clamp01(f.tears);
    g.beginPath(); g.moveTo(x - E.rx * 0.5, y + E.ry * 0.6); g.lineTo(x - E.rx * 0.6, y + E.ry * 0.6 + L); g.lineTo(x - E.rx * 0.15, y + E.ry * 0.6 + L * 1.05); g.lineTo(x - E.rx * 0.05, y + E.ry * 0.6); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  if (f.eyeGlyph === "squeeze") { g.beginPath(); g.moveTo(x - s * E.rx * 0.9, y - E.ry * 0.55); g.lineTo(x + s * E.rx * 0.4, y); g.lineTo(x - s * E.rx * 0.9, y + E.ry * 0.55); g.stroke(); return; }
  if (f.eyeGlyph === "spiral") { g.lineWidth = lw * 0.7; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * 0.45, r = E.rx * 0.95 * (i / 40); g.lineTo(x + Math.cos(a * s) * r, y + Math.sin(a * s) * r); } g.stroke(); return; }
  if (f.eyeGlyph === "heart") { heart(g, x, y, E.rx * 1.1, "#e8507a", ink, lw * 0.6); return; }
  if (f.eyeGlyph === "star") { star4(g, x, y, E.rx * 1.25, "#ffd23f", ink, lw * 0.6); return; }
  if (open < 0.12) { // a closed eye: arc or dash
    g.beginPath(); g.moveTo(x - E.rx, y + curve * E.ry * 0.2); g.quadraticCurveTo(x, y - curve * E.ry * 0.75, x + E.rx, y + curve * E.ry * 0.2); g.stroke(); return; }
  const shock = f.pupil < 0.55;
  if (shock) { // the blank white stare: wide white, a small ink pupil
    const rx = (E.shockR ?? E.rx * 1.05), ry = rx * (E.kind === "lidded" ? 1 : 1.2) * Math.min(1.2, open);
    g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, y - 0.02, rx, ry, 0, 0, 7); g.fill(); g.lineWidth = lw * 0.8; g.stroke();
    g.fillStyle = ink; g.beginPath(); g.arc(x + lx, y + ly, Math.max(0.03, rx * 0.28 * f.pupil / 0.35 * 0.9), 0, 7); g.fill(); return;
  }
  if (E.kind === "dot") {
    const cut = y + E.ry * (1 - f.lowerLid * 1.6); clipAbove(g, x, cut, f.lowerLid);
    g.beginPath(); g.ellipse(x + lx, y + ly + E.ry * (1 - open) * 0.5, E.rx * Math.sqrt(f.pupil), E.ry * Math.min(1.3, open) * Math.sqrt(f.pupil), 0, 0, 7); g.fill();
    g.restore(); if (f.lowerLid > 0.05) lowLine(g, S, x, cut, E.rx * 1.1, lw);
    return;
  }
  if (E.kind === "lidded") { // the deadpan: a dark half disc under a lid line (open 1); lower = heavier lid; over 1 rounds the top
    const o = Math.min(1, open), top = y - 0.03 + E.ry * (1 - o) * 0.5, h = E.ry * Math.max(0.3, o) * Math.sqrt(f.pupil), cut = top + h * (1 - f.lowerLid);
    clipAbove(g, x, cut, f.lowerLid);
    g.beginPath(); g.ellipse(x + lx * 0.5, top, E.rx, h, 0, 0, Math.PI); g.fill();
    if (open > 1.02) { g.beginPath(); g.ellipse(x + lx * 0.5, top, E.rx, h * Math.min(1, (open - 1) * 3.5), 0, Math.PI, Math.PI * 2); g.fill(); }
    g.restore();
    g.lineWidth = lw * 1.15; g.beginPath(); g.moveTo(x - E.rx * (E.lid ?? 1.28), top - 0.005); g.quadraticCurveTo(x, top - 0.03, x + E.rx * (E.lid ?? 1.28), top - 0.005); g.stroke();
    if (f.lowerLid > 0.05) lowLine(g, S, x, cut, E.rx * 0.9, lw);
    return;
  }
  // anime: white, coloured iris with a dark top band, pupil, two highlights, heavy upper lash with an outer flick
  const lid = 1 - Math.min(1, open), ry = E.ry * Math.max(1, open), lidY = y - ry + 2 * ry * lid, botY = y + ry - 2 * ry * f.lowerLid * 0.6;
  g.save(); g.beginPath(); g.rect(x - 1, lidY, 2, Math.max(0, botY - lidY)); g.clip(); // lids clip the eye (never painted skin boxes)
  g.beginPath(); g.ellipse(x, y, E.rx, ry, 0, 0, 7); g.clip();
  g.fillStyle = "#ffffff"; g.fillRect(x - 1, y - 1, 2, 2);
  const ix = x + lx, iy = y + 0.03 * (ry / 0.21) + ly, iri = E.iris ?? "#6a5aa0", pr = Math.min(1.25, f.pupil);
  g.fillStyle = iri; g.beginPath(); g.ellipse(ix, iy, E.rx * 0.79 * pr, ry * 0.86 * pr, 0, 0, 7); g.fill();
  g.fillStyle = mixH(iri, ink, 0.45); g.beginPath(); g.ellipse(ix, iy - ry * 0.57, E.rx * 0.84 * pr, ry * 0.57, 0, 0, 7); g.fill();
  g.fillStyle = mixH(iri, ink, 0.75); g.beginPath(); g.ellipse(ix, iy + 0.01, E.rx * 0.32 * pr, ry * 0.38 * pr, 0, 0, 7); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.arc(ix - E.rx * 0.26, iy - ry * 0.29, E.rx * 0.29, 0, 7); g.fill(); g.beginPath(); g.arc(ix + E.rx * 0.32, iy + ry * 0.33, E.rx * 0.12, 0, 7); g.fill();
  g.restore();
  if (f.lowerLid > 0.05) lowLine(g, S, x, botY, E.rx * 0.8, lw * 0.6);
  const top = y - ry + 2 * ry * lid;
  g.lineWidth = lw; g.beginPath();
  if (lid > 0.02) { g.moveTo(x - E.rx * 1.05, top); g.quadraticCurveTo(x, top - 0.03, x + E.rx * 1.05, top); } else g.ellipse(x, y, E.rx, ry, 0, Math.PI * 1.08, Math.PI * 1.94);
  g.stroke();
  g.beginPath(); g.moveTo(x + s * E.rx * 0.9, top + (lid > 0.02 ? 0 : ry * 0.28)); g.lineTo(x + s * E.rx * 1.42, top - 0.05); g.lineTo(x + s * E.rx * 0.8, top + (lid > 0.02 ? 0.03 : ry * 0.48)); g.closePath(); g.fill();
};
/** clip the eye to above a lower-lid line (always pushes a save: pair with restore) */
const clipAbove = (g: CanvasRenderingContext2D, x: number, cut: number, on: number) => { g.save(); if (on > 0.05) { g.beginPath(); g.rect(x - 1, -2, 2, cut + 2); g.clip(); } };
const lowLine = (g: CanvasRenderingContext2D, S: FaceStyle, x: number, y: number, w: number, lw: number) => {
  g.save(); g.strokeStyle = S.ink; g.lineWidth = lw * 0.7; g.beginPath(); g.moveTo(x - w, y + 0.01); g.quadraticCurveTo(x, y - 0.015, x + w, y + 0.01); g.stroke(); g.restore();
};
const brow = (g: CanvasRenderingContext2D, S: FaceStyle, f: FaceState, s: number) => {
  const B = S.brow, [bi, bo] = s > 0 ? [f.browInR, f.browOutR] : [f.browIn, f.browOut];
  const xi = s * B.x0, xo = s * B.x1, yi = B.y + bi * U, yo = B.y + bo * U;
  g.fillStyle = g.strokeStyle = S.ink;
  if (B.taper) { // a tapered stroke: thick inner end, thin outer end
    const nx = -(yo - yi), ny = xo - xi, nl = Math.hypot(nx, ny), ux = nx / nl, uy = ny / nl, wi = B.w, wo = B.w * 0.5;
    g.beginPath(); g.moveTo(xi + ux * wi, yi + uy * wi); g.lineTo(xo + ux * wo, yo + uy * wo); g.lineTo(xo - ux * wo, yo - uy * wo); g.lineTo(xi - ux * wi, yi - uy * wi); g.closePath(); g.fill();
    g.beginPath(); g.arc(xi, yi, wi, 0, 7); g.arc(xo, yo, wo, 0, 7); g.fill(); return;
  }
  g.lineWidth = B.w; g.beginPath(); g.moveTo(xi, yi);
  if (B.arc) g.quadraticCurveTo((xi + xo) / 2, Math.min(yi, yo) - 0.05, xo, yo); else g.lineTo(xo, yo);
  g.stroke();
};
const mouth = (g: CanvasRenderingContext2D, S: FaceStyle, f: FaceState) => {
  const M = S.mouth, w = M.w * f.mouthWide * (1 + f.mouthOpen * (M.grow ?? 0.4)), mx = M.x, my = M.y, c = f.mouthCurve, sk = f.mouthSkew, line = M.line ?? S.ink;
  const yl = my - c * 0.05 + sk * 0.035, yr = my - c * 0.05 - sk * 0.035, xl = mx - w / 2, xr = mx + w / 2;
  g.strokeStyle = line; g.fillStyle = line; g.lineWidth = M.lw;
  if (f.mouthGlyph === "wave") { g.beginPath(); g.moveTo(xl, my); for (let i = 1; i <= 6; i++) g.lineTo(xl + (i * w) / 6, my + (i % 2 ? -0.025 : 0.025)); g.stroke(); return; }
  if (f.mouthGlyph === "cat") { g.beginPath(); for (const s of [-1, 1]) { g.moveTo(mx, my); g.arc(mx + s * w * 0.18, my, w * 0.18, Math.PI, 0, s < 0); } g.stroke(); return; }
  if (f.mouthGlyph === "grit") { const h = M.h * 0.28; g.fillStyle = "#ffffff"; g.beginPath(); g.rect(xl, my - h / 2, w, h); g.fill(); g.strokeStyle = S.ink; g.lineWidth = M.lw * 0.9; g.stroke();
    g.beginPath(); g.moveTo(xl, my); g.lineTo(xr, my); for (let i = 1; i < 4; i++) { g.moveTo(xl + (i * w) / 4, my - h / 2); g.lineTo(xl + (i * w) / 4, my + h / 2); } g.lineWidth = M.lw * 0.6; g.stroke(); return; }
  const up = my + c * 0.06; // upper lip control
  if (f.mouthOpen < 0.04) { g.beginPath(); g.moveTo(xl, yl); g.quadraticCurveTo(mx, up, xr, yr); g.stroke();
    if (f.tongue > 0.5) { g.fillStyle = M.tongue; g.beginPath(); g.ellipse(mx + w * 0.22, my + 0.06 + c * 0.03, w * 0.16, 0.07, 0, 0, 7); g.fill(); g.strokeStyle = line; g.lineWidth = M.lw * 0.7; g.stroke(); }
    return; }
  const lo = up + f.mouthOpen * M.h * 2.4; // lower lip control (a D or an O); the curve sits halfway, so depth ~ open x h x 1.2
  const lips = () => { g.beginPath(); g.moveTo(xl, yl); g.quadraticCurveTo(mx, up, xr, yr); g.quadraticCurveTo(mx, lo, xl, yl); g.closePath(); };
  lips(); g.fillStyle = M.inside; g.fill(); g.save(); g.clip();
  if (f.teeth > 0.05) { g.fillStyle = "#ffffff"; g.fillRect(xl - 0.1, Math.min(yl, yr, up) - 0.1, w + 0.2, 0.1 + 0.07 * f.teeth + (up - Math.min(yl, yr)) * 0.6); }
  if (f.tongue > 0.05) { g.fillStyle = M.tongue; g.beginPath(); g.ellipse(mx, (up + lo) / 2 + (lo - up) * 0.32, w * 0.3 * f.tongue, (lo - up) * 0.28, 0, 0, 7); g.fill(); }
  g.restore(); lips(); g.strokeStyle = S.ink; g.lineWidth = Math.max(0.03, M.lw * 0.9); g.stroke(); // re-trace: the tongue path is not the outline
};

// ---- head FX drawings (each on a 256 x 256 canvas, ink outlined) ----
const heart = (g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, ink: string, lw: number) => {
  g.beginPath(); g.moveTo(x, y + r * 0.85); g.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.6, y - r * 1.05, x, y - r * 0.4);
  g.bezierCurveTo(x + r * 0.6, y - r * 1.05, x + r * 1.4, y - r * 0.1, x, y + r * 0.85); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
};
const star4 = (g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, ink: string, lw: number) => {
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, rr = i % 2 ? r * 0.32 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath();
  g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
};
const mixH = (a: string, b: string, t: number) => { const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const [x, y] = [h(a), h(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
/** where each FX sits around the head (head radii, +y UP, +x = the character's left / screen right from the front) and its size */
export const FX_SPOT: Record<keyof HeadFx, { x: number; y: number; z: number; size: number }> = {
  sweat: { x: 1.0, y: 0.45, z: 0.35, size: 0.42 }, anger: { x: 0.78, y: 0.95, z: 0.4, size: 0.55 }, question: { x: 1.05, y: 1.15, z: 0, size: 0.7 },
  exclaim: { x: 0.85, y: 1.25, z: 0, size: 0.7 }, sparkle: { x: 0, y: 0.2, z: 0.3, size: 2.9 }, heart: { x: 0.95, y: 1.05, z: 0.1, size: 0.6 }, zzz: { x: 0.95, y: 1.05, z: 0, size: 0.75 },
};
/** draw one FX on a 256 canvas, in its ink */
export const drawFx = (k: keyof HeadFx, g: CanvasRenderingContext2D, ink: string) => {
  g.setTransform(256, 0, 0, 256, 128, 128); g.lineCap = g.lineJoin = "round"; g.strokeStyle = ink; g.lineWidth = 0.06;
  if (k === "sweat") { g.beginPath(); g.moveTo(0, -0.42); g.bezierCurveTo(0.08, -0.2, 0.3, 0.05, 0.3, 0.17); g.arc(0, 0.17, 0.3, 0, Math.PI); g.bezierCurveTo(-0.3, 0.05, -0.08, -0.2, 0, -0.42); g.closePath();
    g.fillStyle = "#a8dcf5"; g.fill(); g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(-0.12, 0.16, 0.05, 0.09, 0.3, 0, 7); g.fill(); }
  else if (k === "anger") { g.strokeStyle = "#d8304a"; g.lineWidth = 0.085; for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2 + Math.PI / 4); g.beginPath(); g.moveTo(0.1, -0.06); g.quadraticCurveTo(0.12, -0.13, 0.2, -0.13); g.moveTo(0.06, -0.1); g.quadraticCurveTo(0.14, -0.08, 0.13, -0.18); g.stroke(); g.restore(); }
    g.beginPath(); for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); g.moveTo(0.08, 0.08); g.quadraticCurveTo(0.26, 0.1, 0.36, 0.3); g.restore(); } g.stroke(); }
  else if (k === "question") { g.lineWidth = 0.09; g.beginPath(); g.arc(0, -0.15, 0.2, Math.PI * 1.05, Math.PI * 0.45); g.quadraticCurveTo(0, 0.06, 0, 0.18); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(0, 0.36, 0.06, 0, 7); g.fill(); }
  else if (k === "exclaim") { g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(-0.11, -0.42); g.lineTo(0.11, -0.42); g.lineTo(0.05, 0.16); g.lineTo(-0.05, 0.16); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0.32, 0.07, 0, 7); g.fill(); g.stroke(); }
  else if (k === "sparkle") { for (const [x, y, r] of [[-0.36, -0.28, 0.08], [0.38, -0.36, 0.06], [0.42, 0.05, 0.045], [-0.42, 0.06, 0.04]]) star4(g, x, y, r, "#ffe35a", ink, 0.012); }
  else if (k === "heart") { heart(g, 0, 0, 0.3, "#ef5a86", ink, 0.05); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(-0.12, -0.08, 0.05, 0.08, 0.6, 0, 7); g.fill(); }
  else if (k === "zzz") { g.lineWidth = 0.05; for (const [x, y, s] of [[-0.18, 0.18, 0.18], [0.12, -0.08, 0.13], [0.3, -0.3, 0.09]]) { g.beginPath(); g.moveTo(x - s, y - s); g.lineTo(x + s, y - s); g.lineTo(x - s, y + s); g.lineTo(x + s, y + s); g.stroke(); } }
};
