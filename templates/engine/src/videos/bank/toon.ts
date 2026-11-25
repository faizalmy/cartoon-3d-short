// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
/** ink colour; a fable card swaps it to dark brown while it draws (shortcut: module let, reset after each card) */
export const INK0 = "#241726";
export let INK = INK0;
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid" | "rick" | "rc";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build; whiskers?: string;
  /** eye-mask band colour (burglars); vest = waistcoat over the jacket colour (shirt), stripes on it; apron; sleeve
   *  garters; round glasses; tie inside the vest / suit V */
  mask?: string; vest?: string; stripes?: string; apron?: string; garters?: string; glasses?: boolean; tie?: string;
  /** microwave cast: cowlick tuft on the crown (Percy at every age); hairCut = how far the hair comes down the head (0.42);
   *  bow tie in the V; coat = long lab-coat skirt below the torso; shorts (bare shins); braces over the shirt; knee patch;
   *  pipe / cigar at the mouth; rolled sleeves (bare forearms); waistcoat pocket (screen right); double-breasted buttons;
   *  sailor collar colour; neckerchief colour; sleeve = arm colour when the jacket field is the shirt under a vest */
  cowlick?: boolean; hairCut?: number; bowtie?: string; coat?: string; shorts?: boolean; braces?: string; patch?: string;
  pipe?: boolean; cigar?: boolean; rolled?: boolean; pocket?: boolean; dbl?: boolean; collar?: string; neck?: string; sleeve?: string;
  /** bank cast: hair tied up in a top bun; work lanyard (strap colour) with a badge; hoodie (hood down: pocket +
   *  drawstrings); wrist watch band colour on the screen-right wrist */
  bun?: boolean; lanyard?: string; hoodie?: boolean; watch?: string;
  /** headphones resting round the neck (cup colour); dark sunglasses over the eyes */
  headphones?: string; shades?: boolean;
  /** Ricks Clips look (opt-in, 2026-11-15): face set lower with solid eyes, thick brows clear above them and a small filled
   *  mouth; greyer shade on the head; braces drawn over the vest with gold buckles. Pair with build "rick" (big head,
   *  short body) and hat "newsboy" (puffy striped cap, capStripe = stripe colour). neckDots = polka dots on the neckerchief */
  rick?: boolean; capStripe?: string; neckDots?: string;
  /** fixed cast (2026-11-24), own silhouettes: headW / headH scale the bean, jaw = lower exponent (bigger = squarer);
   *  hairdo = signature hair (flame quiff, afro puff, bald comb-over, beehive, bob) worn with hat "hair" (comb: hat null);
   *  eyes "ring" = white eyes with a pupil; ears; freckles; nose button / bulb; beard colour; specs square / cat in specCol;
   *  pencil in the hair; pearls; hat "beanie" (cap = knit colour) with a pom colour */
  headW?: number; headH?: number; jaw?: number; hairdo?: "flame" | "afro" | "comb" | "beehive" | "bob" | "swept" | "part" | "curls";
  eyes?: "ring"; ears?: boolean; freckles?: boolean; nose?: "button" | "bulb"; beard?: string; specs?: "square" | "cat" | "rect"; specCol?: string;
  pencil?: boolean; pearls?: boolean; pom?: string;
  /** jensen card (2026-11-24): hairdo "swept" = full hair combed up and back with volume on top; specs "rect" = thin
   *  wide rectangular frames that clear the brows; moto = the vest drawn as an open zip jacket over the shirt colour
   *  (vest = jacket colour, sleeve = same, jacket = the tee): pointed collar, silver zips, flap pockets, a sheen */
  moto?: boolean;
  /** fable look (LostClips-style, 2026-11-24): dark brown ink, small outlined nose circle, soft cheek blush; pair with stickerize() on the card */
  fable?: boolean;
  /** Ricks Clips v2 (measured on a 2026-11-24 remake test; opt-in, old rick casts unchanged). Pair with build
   *  "rc" and rick: true. rick2 = round head, thin even ink, every limb a plain ink stick with a dot hand and a flick foot, small
   *  solid eyes and slim brows (faceRc). bodyW / bodyH scale the torso. hat "police" = peaked cap (cap colour, black visor, badge
   *  star); badge also pins a star on the chest; waist = belt band with a gold buckle; hairdo "part" (side-parted cap of hair) /
   *  "curls" (mop of curls); stache "bushy" | "curl" restyles the moustache; stubble = dot colour on a bald crown; blush = pink
   *  cheeks; tank = ribbed tank top with the shorts band (pants colour); tattoo = anchor ink on the shoulders (+ the temple in
   *  3/4); numTag = prisoner number patch, with a chest pocket and the placket seam; tie (no vest) = long tie, tieStripe = its
   *  diagonal stripes */
  rick2?: boolean; bodyW?: number; bodyH?: number; badge?: string; waist?: string; stache?: "bushy" | "curl"; stubble?: string;
  blush?: boolean; tank?: boolean; tattoo?: string; numTag?: string; tieStripe?: string;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];
/** Members of Parliament, 1858: frock coats in deep tones, top hats */
export const MP = (v: number): Outfit => ({
  jacket: ["#2f3a55", "#5a2d3a", "#2f4f3e", "#46395a", "#5e4128"][v % 5], pants: "#34303c", boots: INK, hat: "tophat",
  skin: SKINS[v % 4], buttons: "#c9b37a", moustache: v % 3 === 1 ? "#4a3426" : undefined, whiskers: v % 4 === 2 ? "#6b5a4a" : undefined,
});
/** Joseph Bazalgette: dark coat, receding dark hair, the famous moustache and mutton chops */
export const BAZ: Outfit = { jacket: "#3b3546", pants: "#2e2a36", boots: INK, hat: "hair", hair: "#3b2a22", moustache: "#3b2a22", whiskers: "#3b2a22", buttons: "#8d7a5a", build: "stout" };
export const BOATMAN: Outfit = { jacket: "#b5653f", pants: "#4a4458", boots: "#4a3426", hat: "cap", cap: "#4f6b3a", skin: "#f5c9a0" };
export const WORKER = (v: number): Outfit => ({ jacket: ["#7a6a4a", "#5d6b7a", "#8a5a3a"][v % 3], pants: "#3d3a40", boots: "#4a3426", hat: "cap", cap: ["#3f4a5a", "#6b3a2a", "#4a5a3a"][v % 3], skin: SKINS[(v + 1) % 4], belt: null });
export const COOK: Outfit = { jacket: "#c25a7a", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#8a5a34", dress: "#e8d6b0", skin: "#ecd0b6" };

// ---- heist cast: generic cartoon burglars + the town (no national or ethnic markers) ----
/** hood up framing the head, black eye-mask band, dark trousers, light sneakers. A teal, B plum-burgundy and stout */
export const THIEF_A: Outfit = { jacket: "#1f9a92", pants: "#2c2636", boots: "#f2eee6", hat: "hood", mask: "#1b1622", skin: SKIN };
export const THIEF_B: Outfit = { jacket: "#a3365e", pants: "#2c2636", boots: "#f2eee6", hat: "hood", mask: "#1b1622", skin: "#f5c9a0", build: "stout" };
export const BAKER: Outfit = { jacket: "#86b7de", pants: "#4a4458", boots: "#5a3b2a", hat: "toque", apron: "#fbf8f2", skin: "#ecd0b6", belt: null };
export const KEEPER: Outfit = { jacket: "#efe4d0", pants: "#3d3a40", boots: "#4a3426", hat: "cap", cap: "#6b4a34", vest: "#c99a34", stripes: "#8f3a2c",
  moustache: "#4a3020", skin: "#f5c9a0", build: "stout", buttons: "#3d2a20" };
export const BOSS: Outfit = { jacket: "#1f5a3e", pants: "#1d3a2c", boots: INK, hat: "bowler", vest: "#1f5a3e", tie: "#c9a23a", buttons: "#c9b37a", skin: "#ecd0b6" };
export const AGENT: Outfit = { jacket: "#2f3340", pants: "#2a2d38", boots: INK, hat: "bowler", tie: "#b9bfca", buttons: "#8d93a0", glasses: true, skin: "#f5c9a0", belt: null };
export const AGENT2: Outfit = { ...AGENT, skin: "#c99067" };
export const CLERK: Outfit = { jacket: "#f1ece2", pants: "#3b3f52", boots: "#4a3426", hat: "visor", hair: "#5a3b2a", vest: "#4b5f86", garters: "#c0353a",
  glasses: true, tie: "#7a2f3a", buttons: "#d9dde0" };
// ---- microwave cast (Percy Spencer, 1945) ----
const PERCY_HAIR = "#4a2e1c";
/** Percy at the lab: round glasses, cowlick, white shirt with rolled sleeves, dark red tie, brown waistcoat with a pocket */
export const PERCY: Outfit = { jacket: "#f6f2e8", pants: "#6b6e78", boots: "#3a2a22", hat: "hair", hair: PERCY_HAIR, hairCut: 0.33, cowlick: true,
  vest: "#8a5a34", tie: "#9a2632", glasses: true, rolled: true, pocket: true, buttons: "#e2bd72" };
export const KID_PERCY: Outfit = { jacket: "#ece4d2", pants: "#6a5a48", boots: "#3a2a22", hat: "cap", cap: "#7d8a66", hair: PERCY_HAIR, cowlick: true,
  braces: "#9a2632", patch: "#c79a52", build: "kid" };
export const NAVY_PERCY: Outfit = { jacket: "#f6f6f2", pants: "#e8e8e4", boots: INK, hat: "sailor", hair: PERCY_HAIR, cowlick: true, collar: "#2f4a7a", neck: "#1f2c4a" };
export const COWORKER_M: Outfit = { jacket: "#bcd3e6", vest: "#f6f3ea", coat: "#f6f3ea", sleeve: "#f6f3ea", pants: "#4a4458", boots: "#3a2a22", hat: "hair", hair: "#b0762e", hairCut: 0.3,
  moustache: "#8a5a22", bowtie: "#c0353a", glasses: true, skin: "#f5c9a0", buttons: "#c9ccd2" };
export const COWORKER_F: Outfit = { jacket: "#e9c3cc", vest: "#f6f3ea", coat: "#f6f3ea", sleeve: "#f6f3ea", pants: "#7a4a52", boots: "#5a2a30", hat: "roll", hair: "#2e2018", skin: "#ecd0b6", buttons: "#c9ccd2" };
export const PHYSICIST: Outfit = { jacket: "#f1ece2", vest: "#8f7d4e", stripes: "#74653c", sleeve: "#8f7d4e", pants: "#4a4034", boots: "#3a2a22", hat: "hair", hair: "#f4f2ec", hairCut: 0.3,
  bowtie: "#2f6f7a", pipe: true, moustache: "#eeebe2", skin: "#ecd0b6", buttons: "#4a3a22", build: "stout" };
export const ERRAND: Outfit = { jacket: "#5d86b0", pants: "#4a4a5a", shorts: true, boots: "#3a2a22", hat: "cap", cap: "#a8452e", skin: "#f5c9a0", build: "kid" };
export const CHEF: Outfit = { jacket: "#fbf8f2", pants: "#4a4a58", boots: INK, hat: "toque_tall", apron: "#e9e3d4", moustache: "#2a201a", build: "stout", dbl: true, neck: "#c0353a",
  skin: "#f5c9a0", buttons: "#b9bfca", hair: "#2a201a" };
export const CHEF_BARE: Outfit = { ...CHEF, hat: "hair", hairCut: 0.24 };
/** 1940s executive: navy pinstripe suit, slicked grey hair, a cigar */
export const EXEC: Outfit = { jacket: "#f1ece2", vest: "#34425e", stripes: "#51628a", sleeve: "#34425e", pants: "#2c3850", boots: INK, hat: "hair", hair: "#6a6a72", hairCut: 0.27,
  tie: "#c9a23a", cigar: true, build: "stout", skin: "#ecd0b6", buttons: "#c9b37a" };
/** the restaurant owner pricing the Radarange: green suit, bowler, thin moustache */
export const BUYER: Outfit = { jacket: "#f1ece2", vest: "#2a6a4a", sleeve: "#2a6a4a", pants: "#1f4a36", boots: INK, hat: "bowler", tie: "#b8473f", moustache: "#3a2a20", skin: "#f5c9a0", buttons: "#c9b37a" };
export const MODERN_KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "hair", hair: "#2e2018", skin: "#c99067", build: "kid" };

/** townsfolk queueing at counters: coats with top hats / bonnets, every third one a worker cap */
export const CUSTOMER = (v: number): Outfit => (v % 3 === 2 ? WORKER(v) : townsfolk(v));

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** draw with everything OUTSIDE a closed shape as clip (a hood around the face opening) */
  clipOut(pts: P2[], fn: () => void) {
    const g = this.g; g.save(); g.beginPath(); g.rect(-1e5, -1e5, 2e5, 2e5);
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.closePath(); g.clip("evenodd"); fn(); g.restore();
  }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** the bean reshaped by the outfit's headW / headH / jaw (fixed cast) */
export const headOf = (o: Outfit, seed: number, a: number, facing = 0): Blob => {
  const H = headBlob(seed, a, facing);
  // rick2: the reference heads are near-circles (H/W 0.95, no pointed crown, little bulge or tilt)
  if (o.rick2) return { ...H, a: H.a * (o.headW ?? 1), b: a * 0.95 * (o.headH ?? 1), nTop: 2.05, nBot: o.jaw ?? 2.2, egg: -0.04, asym: H.asym * 0.4, rot: H.rot * 0.5 };
  return { ...H, a: H.a * (o.headW ?? 1), b: H.b * (o.headH ?? 1), nBot: o.jaw ?? H.nBot };
};
/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
/** 3/4 view: how far (in u, 1/100 of the head width) the eyes, brows, mouth, nose, specs and beard slide toward the
 *  facing side; head, hair and body stay front (CB view rule 2). Was 7, which read as a stare, not a turn (2026-11-24). */
const TURN = 13;
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "disgust"
  | "curious" | "baffled" | "deadpan" | "yawn" | "tired" | "appalled" | "squint" | "stunned" | "delighted" | "proud" | "asleep"
  | "hopeful" | "betrayed" | "hungry" | "resigned" | "sad" | "panic" | "smug" | "sheepish" | "determined" | "blissful" | "suspicious" | "awe" | "grimace" | "furious"
  | "yell" | "alarmed" | "grit" | "fury" | "evil";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick" | "gape" | "flat" | "yawn"
  | "grit" | "toothy";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK; browF?: [number, number]; bags?: boolean }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  disgust: { eye: ["squeeze", "squeeze"], brow: [4, -2], mouth: "wave" },
  // microwave cast: one brow up = curious / baffled (browF = the screen-right brow)
  curious: { eye: ["dot", "dot"], brow: [1, -2], browF: [-5, -9], mouth: "smirk" },
  baffled: { eye: ["small", "small"], brow: [2, 0], browF: [-6, -9], mouth: "wave" },
  deadpan: { eye: ["lid", "lid"], brow: [1, 1], mouth: "flat" },
  yawn: { eye: ["dash", "dash"], brow: [-6, -1], mouth: "yawn" },
  tired: { eye: ["slit", "slit"], brow: [-3, 3], mouth: "frown", bags: true },
  appalled: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "gape" },
  squint: { eye: ["slit", "slit"], brow: [4, -1], mouth: "dash" },
  stunned: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "flat" },
  delighted: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "laugh" },
  proud: { eye: ["happy", "happy"], brow: [-4, -2], mouth: "smileWide" },
  asleep: { eye: ["dash", "dash"], brow: [2, 2], mouth: "o", bags: true },
  // data-centers set (parts only, no new drawing): sad = inner brow UP (-), outer down (+); angry = inner down
  hopeful: { eye: ["dot", "dot"], brow: [-5, -2], mouth: "smile" },
  betrayed: { eye: ["small", "small"], brow: [-6, 3], mouth: "frown" },
  hungry: { eye: ["dot", "dot"], brow: [-4, 0], mouth: "lick" },
  resigned: { eye: ["lid", "lid"], brow: [-2, 3], mouth: "flat", bags: true },
  sad: { eye: ["small", "small"], brow: [-6, 4], mouth: "frown" },
  panic: { eye: ["shock", "shock"], brow: [-8, -1], mouth: "teeth" },
  smug: { eye: ["lid", "lid"], brow: [1, -3], browF: [-4, -8], mouth: "smirk" },
  sheepish: { eye: ["happy", "happy"], brow: [-4, 2], mouth: "wave" },
  determined: { eye: ["lid", "lid"], brow: [5, -1], mouth: "flat" },
  blissful: { eye: ["squeeze", "squeeze"], brow: [-3, -1], mouth: "smileWide" },
  suspicious: { eye: ["slit", "slit"], brow: [4, -1], browF: [-4, -8], mouth: "flat" },
  awe: { eye: ["dot", "dot"], brow: [-7, -5], mouth: "o" },
  grimace: { eye: ["small", "small"], brow: [-5, 2], mouth: "teeth" },
  furious: { eye: ["lid", "lid"], brow: [7, -3], mouth: "teeth" },
  // Ricks railroad short (2026-11-24): shouting boss (pair with fume), wide-eyed alarm (pair with sweat)
  yell: { eye: ["lid", "lid"], brow: [7, -3], mouth: "gape" },
  alarmed: { eye: ["shock", "shock"], brow: [-6, 3], mouth: "wave" },
  // 2026-11-24 remake test: straining (eyes screwed shut, gritted teeth), wide-eyed fury (gritted teeth), evil toothy grin
  grit: { eye: ["squeeze", "squeeze"], brow: [6, -2], mouth: "grit" },
  fury: { eye: ["shock", "shock"], brow: [7, -3], mouth: "grit" },
  evil: { eye: ["lid", "lid"], brow: [7, -4], mouth: "toothy" },
};
/** rick2 only: the reference's closed-eye smile is arched lids, not the >< squeeze the shared blissful row draws */
const RC_FACE: Partial<Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK; browF?: [number, number] }>> = {
  blissful: { eye: ["happy", "happy"], brow: [-4, -3], mouth: "smile" },
  // the reference smug (scientist 330 / 1640, kid 1420): both brows slanting in, half lids, a small smirk
  smug: { eye: ["lid", "lid"], brow: [4, -2], mouth: "smirk", browF: undefined },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

/** set by headFront for a cast member with ring eyes (shortcut: module flag instead of threading it through faceFront) */
let EYE_RING = false;
const HANDR = 5.5;
const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string, lookY = 0) => {
  const lx = x + look * 3 * u, lw = 3.8 * u, ly = lookY * 3 * u;
  if (EYE_RING && (kind === "dot" || kind === "small" || kind === "lid" || kind === "slit")) { // white eye, ink rim, pupil; lid kinds drop a skin lid over the top
    p.ell(x, ey, 8 * u, 9 * u, WHITE, 0); p.dot(x + look * 3.5 * u, ey + 1.5 * u + ly, kind === "small" ? 3 * u : 3.6 * u);
    if (kind === "lid" || kind === "slit") { const lidY = ey + (kind === "lid" ? -1 : 2.5) * u; p.ell(x, lidY, 8.6 * u, kind === "lid" ? 9.6 * u : 11.6 * u, skin, 0, 180, 360); p.stroke([[x - 8 * u, lidY], [x + 8 * u, lidY]], 2.4 * u); }
    p.ell(x, ey, 8 * u, 9 * u, null, 2.4 * u); return;
  }
  switch (kind) {
    case "dot": p.ell(lx, ey + ly, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey + ly, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u + ly * 1.6, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
    case "flat": p.stroke([[mx - 8 * u * k, my], [mx + 8 * u * k, my]], mw); break;
    case "gape": p.ell(mx, my + 7 * u, 12 * u * k, 10 * u, MOUTH, 0, 180, 360); p.ell(mx, my + 7 * u, 12 * u * k, 10 * u, null, 3 * u, 180, 360); p.stroke([[mx - 12 * u * k, my + 7 * u], [mx + 12 * u * k, my + 7 * u]], 3 * u); break;
    case "yawn": p.ell(mx, my + 4 * u, 10 * u * k, 14 * u, MOUTH, 3.2 * u); p.ell(mx, my + 11 * u, 6 * u * k, 5 * u, TONGUE, 0); break;
    case "grit": { // gritted teeth: a white rounded box with the bite line and tooth gaps
      const w = 10 * u * k, h = 6.5 * u, box = rrect(mx - w, my - h, mx + w, my + h, 2.6 * u);
      p.poly(box, WHITE, 0);
      p.clip(box, () => { p.stroke([[mx - w, my], [mx + w, my]], 1.6 * u); for (const j of [-0.5, 0, 0.5]) p.stroke([[mx + j * w, my - h], [mx + j * w, my + h]], 1.4 * u); });
      p.poly(box, null, 2.6 * u);
      break;
    }
    case "toothy": { // wide evil grin: a dark crescent, the top teeth showing
      const w = 15 * u * k, sh = [...curve([mx - w, my - 4 * u], [mx, my - 1.5 * u], [mx + w, my - 4 * u], 12), ...curve([mx + w, my - 4 * u], [mx, my + 9 * u], [mx - w, my - 4 * u], 14)];
      p.poly(sh, MOUTH, 0);
      p.clip(sh, () => {
        p.poly([[mx - w, my - 7 * u], [mx + w, my - 7 * u], [mx + w, my + 2.5 * u], [mx - w, my + 2.5 * u]], WHITE, 0);
        for (let j = -3; j <= 3; j++) p.stroke([[mx + (j * w) / 4, my - 7 * u], [mx + (j * w) / 4, my + 2.5 * u]], 1.2 * u);
        p.stroke([[mx - w, my + 2.5 * u], [mx + w, my + 2.5 * u]], 1.4 * u);
      });
      p.poly(sh, null, 2.6 * u);
      break;
    }
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy0: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false, whiskers?: string, lookY = 0, nod = 0, rick = false) => {
  // rick: features 8u lower, eyes 1.2x, brows thicker and 5u higher, dash / flat mouths become a small filled lens
  const u0 = W / 100, F = FACE[expr], fx = cx + TURN * u0 * facing, cy = cy0 + nod * 9 * u0 + (rick ? 8 * u0 : 0), u = rick ? 1.2 * u0 : u0;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin, lookY);
    if (F.bags) p.arc(x, ey + 5 * u, 8 * u, 4 * u, 20, 160, 1.6 * u, "#b98a8a");
    const [dI, dO] = side > 0 && F.browF ? F.browF : F.brow, by = ey - (rick ? 16 : brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else if (rick) p.arc(x + side * u, by + 2 * u + ((dI + dO) / 2) * u, 8.5 * u, 2 * u, 200 - side * (dO - dI) * 2, 340 - side * (dO - dI) * 2, 5 * u); // short, nearly flat arched brow
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + (TURN + 1) * u * facing, my = cy + (rick ? 17 : 20) * u;
  if (whiskers) for (const s of [-1, 1]) p.ell(cx + s * 35 * u + 3 * u * facing, cy + 27 * u, 9 * u, 15 * u, whiskers, 2.2 * u, 0, 360, -s * 22);
  if (rick && (F.mouth === "dash" || F.mouth === "flat")) p.ell(mx, my, 5.5 * u, 2.6 * u, INK, 0);
  else mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** set while a rick2 card draws: limbs become plain ink sticks, feet a short flick (shortcut: module flag, like INK) */
let RC = false;
/** six-point badge star (police cap, chest) */
const star = (p: Pen, x: number, y: number, r: number, col: string, ol: number) => {
  const pts: P2[] = [];
  for (let i = 0; i < 12; i++) { const a = rad(-90 + i * 30), k = i % 2 ? 0.5 : 1; pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]); }
  p.poly(pts, col, ol);
};
/** centred text that follows the Pen rotation (fillText ignores p.rot). A Person flip mirrors it: stage text props with `hand`, not flip */
const textAt = (p: Pen, s: string, x: number, y: number, size: number, col: string, ang = 0) => {
  const g = p.g, [X, Y] = p.P(x, y);
  g.save(); g.translate(X, Y); g.rotate((p.rot ? p.rot[0] : 0) + ang);
  g.font = `bold ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col;
  g.fillText(s, 0, 0.06 * size); g.restore();
};
/** Ricks Clips v2 face (rick2), measured at u = 1 % of the head width: eyes +-15u on the centre line, small solid eyes (lid line
 *  14u), slim tapered brows 15u up (only stern / angry ones show under a peaked cap or curls), mouth 18u down, a bushy or curled
 *  moustache, round glasses as white lenses with the pupils inside; rage > 0.4 turns lidded eyes red */
const faceRc = (p: Pen, o: Outfit, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, skin: string,
  lookY: number, nod: number, rage: number) => {
  const u = W / 100, F = { ...FACE[expr], ...RC_FACE[expr] }, fx = cx + TURN * u * facing, ey = cy + nod * 9 * u + u;
  const glass = !!o.glasses, cap = o.hat === "police", curls = o.hairdo === "curls";
  for (const side of [-1, 1]) {
    const x = fx + side * 15 * u, lx = x + look * 2.5 * u, ly = lookY * 2.5 * u;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    if (glass) p.ell(x, ey, 9.5 * u, 9.5 * u, WHITE, 0);
    const pupil = glass && (kind === "dot" || kind === "small" || kind === "shock" || kind === "shockHalf");
    if (rage > 0.4 && (kind === "lid" || kind === "dot" || kind === "small" || kind === "slit")) { // red rage eye: white almond, red iris, heavy lid
      const al = ellPts(x, ey + 0.5 * u, 6.5 * u, 4.4 * u);
      p.poly(al, "#fbeef0", 0);
      p.clip(al, () => { p.ell(lx, ey + u, 3.6 * u, 3.6 * u, mix("#f2a0a8", "#d0203a", clamp((rage - 0.4) / 0.4, 0, 1)), 0); p.dot(lx, ey + u, 1.6 * u); });
      p.poly(al, null, 2 * u);
      p.stroke([[x - 7.5 * u, ey - 3.2 * u], [x + 7.5 * u, ey - 2.6 * u]], 3 * u);
    } else if (pupil) p.dot(lx, ey + ly, 2.7 * u);
    else switch (kind) {
      case "dot": p.ell(lx, ey + ly, 4.2 * u, 5.4 * u, INK, 0); break;
      case "small": p.ell(lx, ey + ly, 3.4 * u, 4.4 * u, INK, 0); break;
      case "lid": p.ell(lx, ey - 0.5 * u, 5 * u, 5.5 * u, INK, 0, 0, 180); p.stroke([[x - 7 * u, ey - 0.5 * u], [x + 7 * u, ey - 0.5 * u]], 3 * u); break;
      case "slit": p.ell(lx, ey, 5 * u, 2.4 * u, INK, 0, 0, 180); p.stroke([[x - 7 * u, ey], [x + 7 * u, ey]], 3 * u); break;
      case "happy": p.arc(x, ey + 3 * u, 6.5 * u, 5 * u, 195, 345, 3 * u); break;
      case "dash": p.stroke([[x - 6.5 * u, ey], [x + 6.5 * u, ey]], 3 * u); break;
      case "squeeze": p.stroke([[x + 5 * u * side, ey - 4 * u], [x - 5 * u * side, ey], [x + 5 * u * side, ey + 4 * u]], 3 * u); break;
      case "shock": case "shockHalf":
        p.ell(x, ey, 7.5 * u, 7.5 * u, WHITE, 2.4 * u); p.dot(lx - side * 0.8 * u, ey + 0.8 * u + ly, 2.5 * u);
        if (kind === "shockHalf") { p.ell(x, ey, 7.5 * u, 7.5 * u, skin, 0, 180, 360); p.stroke([[x - 7.5 * u, ey], [x + 7.5 * u, ey]], 2.4 * u); }
        break;
      default: { const s: P2[] = []; for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.45 * u, ey + Math.sin(t * 0.9) * t * 0.45 * u]); p.stroke(s, 2 * u); }
    }
    if (glass) { // the lens rim on top, an arm back to the ear
      if (kind === "shockHalf") { p.ell(x, ey, 9.5 * u, 9.5 * u, skin, 0, 180, 360); p.stroke([[x - 9.5 * u, ey], [x + 9.5 * u, ey]], 2.2 * u); }
      p.ell(x, ey, 9.5 * u, 9.5 * u, null, 2.4 * u);
      p.stroke([[x + side * 9.5 * u, ey - 1.5 * u], [x + side * 20 * u, ey - 3.5 * u]], 2 * u);
    }
    const [dI, dO] = side > 0 && F.browF ? F.browF : F.brow;
    if ((cap && dI < 1) || (curls && dI < 3)) continue; // calm brows hide under the visor / the curls
    const by = ey - (cap ? 11 : glass ? 14.5 : 13.5) * u, a: P2 = [x - side * 7 * u, by + dI * 0.75 * u], b: P2 = [x + side * 8 * u, by + dO * 0.75 * u];
    const c = curve(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2 * u], b, 12);
    p.stroke(c, 3.3 * u); p.stroke(c.slice(2, 9), 4.6 * u);
  }
  if (glass) p.stroke([[fx - 5.5 * u, ey - 1.5 * u], [fx + 5.5 * u, ey - 1.5 * u]], 2 * u);
  const mx = cx + (TURN + 1) * u * facing, my = ey + 18 * u;
  if (F.mouth === "dash" || F.mouth === "flat") p.ell(mx, my, 4.6 * u, 2.3 * u, INK, 0);
  else mouth(p, F.mouth, mx, my, 0.85 * u);
  if (o.moustache && o.stache === "curl") for (const s of [-1, 1]) { // thin handlebar with curled tips
    const c = [...curve([mx + s * u, my - 8 * u], [mx + s * 8 * u, my - 6 * u], [mx + s * 12.5 * u, my - 9 * u], 10), ...curve([mx + s * 12.5 * u, my - 9 * u], [mx + s * 14 * u, my - 11.5 * u], [mx + s * 11 * u, my - 11.5 * u], 6)];
    p.stroke(c, 2.6 * u, o.moustache);
  } else if (o.moustache) { // bushy: a broad block with a lumpy lower edge, sitting on the top lip
    const w = 14 * u, t = my - 9 * u, sh: P2[] = [...curve([mx - w, t + 3 * u], [mx, t - 1.5 * u], [mx + w, t + 3 * u], 10)];
    for (let i = 0; i <= 10; i++) { const xx = mx + w - (2 * w * i) / 10; sh.push([xx, t + 6.5 * u + (i % 2 ? 1.6 * u : 0) - Math.abs(xx - mx) * 0.08]); }
    p.poly(sh, o.moustache, 1.8 * u);
  }
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false, whiskers?: string) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  if (whiskers) p.ell(hx + 4 * u, hy + 26 * u, 10 * u, 15 * u, whiskers, 2.2 * u, 0, 360, 20);
  const kind = eyeKind(F.eye[1], lid), ek = RC ? 0.68 : 1; // rick2: the measured small eye and slim brow
  eye(p, kind, ex, ey, u * ek, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u * (RC ? 0.8 : 1), [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u * ek, 9 * u * ek, 3 * u, 200, 340, 4 * u * ek);
  else taper(p, [ex + 8 * u, by + dI * u * ek], [ex - 7 * u, by - u + dO * u * ek], 5 * u * (RC ? 0.8 : 1), 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** black bowler: dome on a curled brim, base centre (x, y), dome half-width rx. Shared by BOSS and the "coin with a boss" */
const bowler = (p: Pen, x: number, y: number, rx: number, ow: number, deg: number, light: number) => {
  const col = "#221d27", dome = ellPts(x, y, rx, rx * 0.8, 180, 360, deg);
  p.shadedFill(dome, col, "#141117", light, rx, 0.4);
  p.clip(dome, () => p.band(rotPts([[x - rx * 1.2, y - rx * 0.16], [x + rx * 1.2, y - rx * 0.16]], rad(deg), x, y), "#4a4152", rx * 0.17, 0));
  p.poly(dome, null, ow);
  p.arc(x - rx * 0.35, y - rx * 0.52, rx * 0.22, rx * 0.12, 200, 290, ow * 0.5, "#5a5162"); // felt sheen
  p.ell(x, y + rx * 0.03, rx * 1.3, rx * 0.15, "#1a161e", ow, 0, 360, deg);
};
/** hood up around the head: outer blob minus the face opening, a dark inner lip, ink on both edges. Drawn after the head
 *  (and its mask band) so its rim covers the band ends; the face goes on top. */
const hoodRing = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, ow: number, facing: number, side: boolean) => {
  const u = H.a / 50, col = o.jacket;
  const outer = blobPts(cx - (side ? 5 : 0) * u, hc - 0.05 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, nTop: 1.9, nBot: 2.4, egg: 0.06, asym: 0, seed: H.seed + 4 });
  const hole = side ? ellPts(cx + 25 * u, hc + 10 * u, 29 * u, 0.76 * H.b, 0, 360, -6) : ellPts(cx + 3 * u * facing, hc + 9 * u, 0.85 * H.a, 0.83 * H.b);
  p.clipOut(hole, () => {
    p.shadedFill(outer, col, mul(col, SH_CLOTH), light, H.a * 1.17, 0.35);
    p.clip(outer, () => p.stroke([...hole, hole[0]], 9 * u, mul(col, [0.55, 0.55, 0.62])));
    p.poly(outer, null, ow);
  });
  p.clip(outer, () => p.poly(hole, null, ow * 0.75));
};
/** burglar eye-mask: a dark band clipped to the head with skin eye-holes the face library draws into */
const maskBand = (p: Pen, o: Outfit, hp: P2[], cx: number, hc: number, u: number, facing: number, side: boolean, skin: string) => {
  if (!o.mask) return;
  const xs = side ? [cx + 27 * u] : [-1, 1].map((s) => cx + TURN * u * facing + s * 13 * u);
  p.clip(hp, () => {
    p.poly([[cx - 80 * u, hc - 11 * u], [cx + (side ? 41 : 80) * u, hc - 11 * u], [cx + (side ? 41 : 80) * u, hc + 10 * u], [cx - 80 * u, hc + 10 * u]], o.mask!, 0);
    for (const x of xs) p.ell(x, hc, 12 * u, 9 * u, skin, 0);
  });
};
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hairdo === "afro" || o.hairdo === "bob" || o.hairdo === "beehive") { // signature hair mass behind the head
    const col = o.hair!, sx = side ? -12 * (H.a / 50) : 0, u = H.a / 50;
    const [bcx, bcy, ba, bb, nz] = o.hairdo === "afro" ? [cx + sx, hc - 0.3 * H.b, 1.34 * H.a, 1.12 * H.b, 0.03]
      : o.hairdo === "bob" ? [cx + sx, hc + 0.14 * H.b, 1.13 * H.a, 1.12 * H.b, 0.008] : [cx + sx * 0.5, hc - 1.22 * H.b, 0.74 * H.a, 0.82 * H.b, 0.008];
    const pts = blobPts(bcx, bcy, { ...H, a: ba, b: bb, asym: 0, egg: o.hairdo === "beehive" ? 0.12 : 0, nTop: 2, nBot: o.hairdo === "bob" ? 3.4 : 2, noise: nz, seed: H.seed + 5 });
    p.shadedFill(pts, col, mul(col, SH_FELT), light, ba);
    if (o.hairdo === "afro") for (let i = 0; i < 16; i++) { // curl texture
      const t = rnd(H.seed, 40 + i) * Math.PI * 2, r = 0.25 + 0.65 * rnd(H.seed, 60 + i);
      p.arc(bcx + Math.cos(t) * r * ba, bcy + Math.sin(t) * r * bb, 7 * u, 5 * u, 200, 330, 1.3 * u, shade(col, 0.72));
    }
    if (o.hairdo === "beehive") for (let i = 0; i < 3; i++) p.arc(bcx + (i - 1) * 4 * u, bcy - (i - 1) * 0.28 * bb, (0.55 - 0.12 * i) * ba, 0.16 * bb, 190, 350, 1.5 * u, shade(col, 0.75));
    p.inkRing(pts, ow * 0.9, thick);
    if (o.pencil && !side) { // a pencil pushed into the hair
      const a: P2 = [bcx + 0.62 * ba, bcy - 0.35 * bb], b: P2 = [bcx + 1.02 * ba, bcy - 0.7 * bb];
      p.band([a, b], "#f2c240", 6 * u, 1.6 * u, "butt"); p.band([lerp2(a, b, 0.86), b], "#e88a9a", 6 * u, 1.6 * u, "butt");
    }
  }
  if (o.hat === "roll") { // 1940s set hair: a curled bob behind the head, wider at the jaw
    const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc + 0.1 * H.b, { ...H, a: H.a * 1.2, b: H.b * 1.08, asym: 0, egg: 0.14, nBot: 2.6, seed: H.seed + 3 });
    p.shadedFill(bb, o.hair!, mul(o.hair!, SH_FELT), light, H.a * 1.2);
    p.inkRing(bb, ow * 0.85, thick);
    return;
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

/** Percy's cowlick: one curl standing up off the crown (same at every age, also poking over a cap) */
const cowlick = (p: Pen, col: string, cx: number, crown: number, u: number, side: boolean, R: (pts: P2[]) => P2[]) => {
  const x = cx + (side ? -8 : 5) * u;
  const c = R(curve([x - 3 * u, crown + 7 * u], [x - 5 * u, crown - 15 * u], [x + 13 * u, crown - 21 * u], 12));
  p.stroke(c, 10.5 * u, INK); p.stroke(c, 6 * u, col);
  const c2 = R(curve([x + 5 * u, crown + 7 * u], [x + 8 * u, crown - 4 * u], [x + 17 * u, crown - 8 * u], 8));
  p.stroke(c2, 8.5 * u, INK); p.stroke(c2, 4.4 * u, col);
};
const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "newsboy") { // puffy newsboy cap wider than the head: radiating stripes, top button, brim band
    const col = o.cap ?? "#2f4f86", st = o.capStripe ?? "#eef2f6", yb = crown + 0.22 * HH, wb = 0.6 * W, ht = 0.42 * HH;
    if (o.hair && !side) p.clip(hp, () => { for (const s of [-1, 1]) { // hair chunks at the temples, under the band
      const hx = cx + s * H.a;
      p.poly(R([[hx - s * 0.36 * W, yb], [hx + s * 0.05 * W, yb], [hx + s * 0.05 * W, yb + 0.26 * HH], [hx - s * 0.12 * W, yb + 0.2 * HH]]), o.hair!, 0);
    } });
    const dome = R(ellPts(cx, yb, wb, ht, 180, 360));
    p.shadedFill(dome, col, mul(col, SH_FELT), light, wb, 0.35);
    p.clip(dome, () => { for (let i = -6; i <= 6; i++) { // tapered panels: half the gap at the crown and at the rim
      const t0 = 4 * u, b0 = wb / 6.5, xt = cx + i * t0, xb = cx + i * b0;
      p.poly(R([[xt - t0 / 4, yb - ht * 1.05], [xt + t0 / 4, yb - ht * 1.05], [xb + b0 / 4, yb + 2 * u], [xb - b0 / 4, yb + 2 * u]]), st, 0);
    } });
    p.poly(dome, null, ow);
    const [tx, ty] = R([[cx, yb - ht]])[0];
    p.ell(tx, ty + 2 * u, 4.5 * u, 3 * u, st, 1.6 * u);
    const band = R([[cx - wb * 0.97, yb - 2 * u], [cx + wb * 0.97, yb - 2 * u], [cx + wb * 0.9, yb + 0.075 * HH], [cx - wb * 0.9, yb + 0.075 * HH]]);
    p.shadedFill(band, col, mul(col, SH_FELT), light, wb, 0.35);
    p.clip(band, () => p.stroke(R([[cx - wb, yb + 0.035 * HH], [cx + wb, yb + 0.035 * HH]]), 2.4 * u, st));
    p.poly(band, null, ow);
  } else if (o.hat === "cap" || o.hat === "hair" || o.hat === "visor" || o.hat === "roll") {
    const hairy = o.hat !== "cap";
    const cut = crown + (o.hat === "cap" ? 0.3 : o.hat === "roll" ? 0.3 : o.hairCut ?? 0.42) * HH;
    if (o.cowlick && !hairy) cowlick(p, o.hair!, cx, crown, u, side, R);
    const keep = (x: number, y: number) => y < cut || (side && hairy && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (hairy) { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (hairy && o.hat !== "roll") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.cowlick && hairy) cowlick(p, col, cx, crown, u, side, R);
    if (o.bun && hairy) { // hair tied up: a round bun sitting on the crown with a band
      const [bx2, by2] = R([[cx + (side ? -10 : 2) * u, crown - 0.07 * HH]])[0];
      p.ell(bx2, by2, 0.17 * W, 0.135 * HH, col, ow, 0, 360, (a * 180) / Math.PI);
      p.arc(bx2 - 3 * u, by2 - 2 * u, 0.09 * W, 0.07 * HH, 200, 300, 1.8 * u, shade(col, 1.35));
      const [ux, uy] = R([[cx + (side ? -10 : 2) * u, crown + 0.03 * HH]])[0];
      p.ell(ux, uy, 0.07 * W, 0.03 * HH, "#2f5d50", 1.4 * u, 0, 360, (a * 180) / Math.PI);
    }
    if (o.hat === "roll") for (const sd of [-1, 1]) { // two victory rolls on the crown
      const [rx, ry] = R([[cx + sd * 0.2 * W, crown + 0.1 * HH]])[0];
      p.ell(rx, ry, 0.19 * W, 0.15 * HH, col, ow * 0.8, 0, 360, sd * 18);
      p.arc(rx + sd * 2 * u, ry + 1 * u, 0.09 * W, 0.07 * HH, 30, 330, 1.6 * u, shade(col, 1.9));
    }
    if (o.hat === "visor") { // green eyeshade: a band round the brow and a wide stiff brim (opaque: cards are alpha-cut)
      const vy = hc - 26 * u, V = "#3f9a5c";
      const vis = side ? R([[cx + 10 * u, vy - 15 * u], [cx + 76 * u, vy + 3 * u], [cx + 70 * u, vy + 8 * u], [cx + 10 * u, vy]])
        : R([[cx - 56 * u, vy], [cx + 56 * u, vy], [cx + 45 * u, vy - 17 * u], [cx - 45 * u, vy - 17 * u]]);
      p.gradFill(vis, V, mul(V, SH_FELT), light);
      p.poly(vis, null, ow * 0.8);
      p.stroke(side ? R([[cx - 42 * u, vy - 10 * u], [cx + 12 * u, vy - 10 * u]]) : R([[cx - 47 * u, vy - 17 * u], [cx + 47 * u, vy - 17 * u]]), 3 * u, "#2c6e43");
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "sailor") { // white "dixie cup": a low dome inside an upturned flared brim
    const yb = crown + 0.22 * HH, C = "#fbfbf6", sx = side ? 4 * u : 0;
    if (o.cowlick) cowlick(p, o.hair!, cx + sx, crown - 0.08 * HH, u, side, R);
    const dome = R(ellPts(cx + sx, yb - 0.15 * HH, 0.37 * W, 0.2 * HH, 180, 360));
    p.shadedFill(dome, C, mul(C, SH_CLOTH), light, 0.37 * W, 0.4); p.poly(dome, null, ow * 0.85);
    const band = R([[cx + sx - 0.45 * W, yb - 0.2 * HH], [cx + sx + 0.45 * W, yb - 0.2 * HH], [cx + sx + 0.38 * W, yb + 2 * u], [cx + sx - 0.38 * W, yb + 2 * u]]);
    p.gradFill(band, C, mul(C, SH_CLOTH), light); p.poly(band, null, ow * 0.85);
    p.stroke(R([[cx + sx - 0.3 * W, yb - 0.1 * HH], [cx + sx + 0.3 * W, yb - 0.1 * HH]]), 1.3 * u, "#cfd3dc");
  } else if (o.hat === "toque_tall") { // chef's toque: tall pleated cylinder, puffed crown, on a band
    const yb = crown + 0.2 * HH, C = "#fbf8f2", sx = side ? 4 * u : 0, top = yb - 0.86 * HH;
    const puffs: [number, number, number][] = [[-0.22, 0, 0.2], [0.22, 0, 0.2], [0, -0.06, 0.24]];
    for (const [dx, dy, r] of puffs) { const [px, py] = R([[cx + sx + dx * W, top + dy * HH]])[0]; p.ell(px, py, r * W, r * W * 0.8, null, ow * 2); }
    const body = R([[cx + sx - 0.3 * W, yb - 0.1 * HH], [cx + sx + 0.3 * W, yb - 0.1 * HH], [cx + sx + 0.38 * W, top], [cx + sx - 0.38 * W, top]]);
    p.gradFill(body, C, mul(C, SH_CLOTH), light); p.poly(body, null, ow);
    for (const [dx, dy, r] of puffs) { const [px, py] = R([[cx + sx + dx * W, top + dy * HH]])[0]; p.ell(px, py, r * W, r * W * 0.8, C, 0); }
    for (const dx of [-0.17, -0.03, 0.12]) p.stroke(R([[cx + sx + dx * W, top + 0.12 * HH], [cx + sx + dx * 0.85 * W, yb - 0.16 * HH]]), 1.5 * u, "#d8d0c2");
    const band = R([[cx + sx - 0.33 * W, yb - 0.13 * HH], [cx + sx + 0.33 * W, yb - 0.13 * HH], [cx + sx + 0.35 * W, yb + 2 * u], [cx + sx - 0.35 * W, yb + 2 * u]]);
    p.gradFill(band, "#ece6da", mul("#ece6da", SH_CLOTH), light); p.poly(band, null, ow * 0.8);
  } else if (o.hat === "bowler") {
    const [bx, by] = R([[cx + (side ? 4 * u : 0), crown + 0.17 * HH]])[0];
    bowler(p, bx, by, 0.42 * W, ow, (a * 180) / Math.PI, light);
  } else if (o.hat === "toque") { // baker's puffed white cap on a band
    const yb = crown + 0.2 * HH, C = "#fbf8f2", sx = side ? 4 * u : 0;
    const puffs: [number, number, number][] = [[-0.19, -0.2, 0.19], [0.19, -0.2, 0.19], [0, -0.3, 0.23]];
    for (const [dx, dy, r] of puffs) { const [px, py] = R([[cx + sx + dx * W, yb + dy * HH]])[0]; p.ell(px, py, r * W, r * W * 0.9, null, ow * 2); }
    for (const [dx, dy, r] of puffs) { const [px, py] = R([[cx + sx + dx * W, yb + dy * HH]])[0]; p.ell(px, py, r * W, r * W * 0.9, C, 0); }
    const band = R([[cx + sx - 0.36 * W, yb - 0.13 * HH], [cx + sx + 0.36 * W, yb - 0.13 * HH], [cx + sx + 0.37 * W, yb + 2 * u], [cx + sx - 0.37 * W, yb + 2 * u]]);
    p.gradFill(band, "#ece6da", mul("#ece6da", SH_CLOTH), light);
    p.poly(band, null, ow * 0.8);
    for (const dx of [-0.16, 0.05]) p.stroke(R([[cx + sx + dx * W, yb - 0.3 * HH], [cx + sx + (dx + 0.03) * W, yb - 0.16 * HH]]), 1.4 * u, "#d8d0c2");
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "beanie") { // knit beanie pulled low, ribbed band, optional pompom
    const cut = crown + 0.36 * HH, col = o.cap!, sx = side ? -3 * u : 0;
    if (o.pom) { const [px, py] = R([[cx + sx, cut - 0.5 * HH]])[0]; p.ell(px, py, 0.15 * W, 0.13 * HH, o.pom, ow * 0.85); }
    const dome = R(ellPts(cx + sx, cut, 0.53 * W, 0.44 * HH, 180, 360));
    p.shadedFill(dome, col, mul(col, SH_FELT), light, 0.53 * W, 0.4); p.poly(dome, null, ow);
    for (const dx of [-0.3, -0.15, 0, 0.15, 0.3]) p.stroke(R([[cx + sx + dx * W, cut - 0.08 * HH], [cx + sx + dx * 1.15 * W, cut - 0.33 * HH]]), 1.5 * u, shade(col, 0.72));
    const band = R([[cx + sx - 0.55 * W, cut - 0.11 * HH], [cx + sx + 0.55 * W, cut - 0.11 * HH], [cx + sx + 0.56 * W, cut + 0.03 * HH], [cx + sx - 0.56 * W, cut + 0.03 * HH]]);
    p.gradFill(band, shade(col, 0.88), mul(col, SH_FELT), light); p.poly(band, null, ow * 0.85);
    for (let i = -5; i <= 5; i++) p.stroke(R([[cx + sx + i * 0.095 * W, cut - 0.09 * HH], [cx + sx + i * 0.095 * W, cut + 0.01 * HH]]), 1.2 * u, shade(col, 0.7));
  } else if (o.hat === "police") { // peaked police cap (2026-11-24 remake test): a flat crown wider than the head over a band,
    // a black visor across the brow (sticking out to the front in profile), a gold six-point star and gold piping on the crown top
    const col = o.cap ?? "#27324d", gold = o.badge ?? "#e8c03a", V = "#14161f", yb = crown + 0.25 * HH, sx = side ? -5 * u : 0, ow2 = o.rick2 ? 3.2 * u : ow;
    const cyc = crown + 0.075 * HH, cw = 0.555 * W, ch = 0.19 * HH;
    const band = R([[cx + sx - 0.49 * W, cyc], [cx + sx + 0.49 * W, cyc], [cx + sx + 0.48 * W, yb + 0.02 * HH], [cx + sx - 0.48 * W, yb + 0.02 * HH]]);
    p.gradFill(band, shade(col, 0.82), mul(col, SH_FELT), light); p.poly(band, null, ow2);
    const top = R(blobPts(cx + sx, cyc, { a: cw, b: ch, nTop: 2.3, nBot: 3, egg: 0, asym: 0, rot: 0, noise: 0.004, seed: seed + 31 }));
    p.shadedFill(top, col, mul(col, SH_FELT), light, cw, 0.4);
    p.clip(top, () => {
      p.stroke(R(ellPts(cx + sx, cyc + 0.012 * HH, cw - 2.5 * u, ch - 2.5 * u, 200, 340)), 1.5 * u, mix(gold, col, 0.3)); // piping
      p.stroke(R(ellPts(cx + sx - 0.12 * W, cyc - 0.02 * HH, 0.3 * W, 0.12 * HH, 205, 260)), 3 * u, mix(col, "#ffffff", 0.2)); // sheen
    });
    p.poly(top, null, ow2);
    if (side) { // visor wedge out front, star on the front of the crown
      p.poly(R([[cx + 0.28 * W, yb - 0.05 * HH], [cx + 0.68 * W, yb + 0.03 * HH], [cx + 0.64 * W, yb + 0.075 * HH], [cx + 0.24 * W, yb + 0.03 * HH]]), V, ow2 * 0.8);
      const [bx, by] = R([[cx + 0.36 * W, cyc + 0.02 * HH]])[0]; star(p, bx, by, 5.5 * u, gold, 0.9 * u);
    } else {
      const f = facing * 7 * u, vis = R([...curve([cx - 0.5 * W + Math.min(0, f), yb - 0.035 * HH], [cx + f * 0.5, yb - 0.05 * HH], [cx + 0.5 * W + Math.max(0, f), yb - 0.035 * HH], 12),
        ...curve([cx + 0.5 * W + Math.max(0, f), yb - 0.01 * HH], [cx + f, yb + 0.12 * HH], [cx - 0.5 * W + Math.min(0, f), yb - 0.01 * HH], 14)]);
      p.gradFill(vis, "#262a36", V, light); p.poly(vis, null, ow2 * 0.8);
      const [bx, by] = R([[cx + 4 * u * facing, cyc + 0.02 * HH]])[0]; star(p, bx, by, 6 * u, gold, 0.9 * u);
    }
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

/** rick2 hair (2026-11-24 remake test). part: a cap of hair over the top quarter of the head, the
 *  hairline sweeping lower on the screen-left temple, a darker part line, a sheen streak and one strand standing up.
 *  curls (prisoner, frames 1420 / 1500 / 1540): a scalloped mop wider than the head down to the eyes, inner curl strokes and
 *  pale sheen on the top bumps. In profile both sit back on the head */
const rcHair = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = (o.rick2 ? 3.4 : 4.25) * u, col = o.hair ?? "#5a3a26";
  const R = (pts: P2[]) => rotPts(pts, H.rot, cx, hc);
  if (o.hairdo === "part") {
    const cut = (x: number) => {
      const t = clamp((x - cx) / H.a, -1, 1);
      return crown + (side ? 0.22 + 0.3 * clamp(-t, 0, 1) ** 1.5 : 0.26 + 0.03 * (1 - t * t) - 0.1 * t) * HH;
    };
    const hp = blobPts(cx, hc, { ...H, rot: 0 }), arc = hp.filter(([x, y]) => y < cut(x)).map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    const [xr] = arc[arc.length - 1], [xl] = arc[0], line: P2[] = [];
    for (let i = 0; i <= 16; i++) { const x = xr + ((xl - xr) * i) / 16; line.push([x, cut(x) + 1.5 * u]); }
    const shape = R([...arc, ...line]);
    p.shadedFill(shape, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.clip(shape, () => {
      p.stroke(R(curve([cx - 0.4 * W, crown + 0.2 * HH], [cx - 0.02 * W, crown + 0.03 * HH], [cx + 0.36 * W, crown + 0.12 * HH], 14)), 3.2 * u, mix(col, "#ffffff", 0.24));
    });
    p.stroke(R(arc), ow); // ink on the outer edge only: the reference hairline is a bare colour edge
    p.stroke(R(curve([cx - 0.06 * W + (side ? -0.1 * W : 0), crown + 0.015 * HH], [cx - 0.04 * W, crown - 0.06 * HH], [cx + 0.03 * W, crown - 0.1 * HH], 8)), 1.6 * u); // the strand
    return;
  }
  // curls: outer scallops from temple to temple over the top, hanging scallops along the hairline
  const hx = cx + (side ? -8 * u : 0), cy = crown + 0.24 * HH, rx = 0.54 * W, ry = 0.37 * HH, pts: P2[] = [];
  for (let i = 0; i <= 90; i++) {
    const s = i / 90, th = rad(150 + 240 * s), k = 1 + 0.075 * Math.abs(Math.sin(9 * Math.PI * s));
    pts.push([hx + Math.cos(th) * rx * k, cy + Math.sin(th) * ry * k]);
  }
  const [xr, yr] = pts[pts.length - 1], [xl, yl] = pts[0];
  for (let i = 1; i < 50; i++) {
    const s = i / 50, x = xr + (xl - xr) * s, t = (x - hx) / rx;
    pts.push([x, yr + (yl - yr) * s - 0.07 * HH * (1 - t * t) + 0.06 * HH * Math.abs(Math.sin(5 * Math.PI * s))]);
  }
  const shape = R(pts);
  p.shadedFill(shape, col, mul(col, SH_FELT), light, rx, 0.35);
  p.clip(shape, () => {
    for (const [k, n, t0, t1] of [[0.74, 8, 165, 375], [0.38, 4, 200, 340]] as const) for (let i = 0; i < n; i++) { // curls: C strokes on two rings
      const th = rad(t0 + ((t1 - t0) * (i + 0.5)) / n), x = hx + Math.cos(th) * rx * k, y = cy + Math.sin(th) * ry * k + (k < 0.5 ? 0.06 * HH : 0);
      p.stroke(R(ellPts(x, y, 5.5 * u, 4.6 * u, 140, 390, 0, 14)), 1.6 * u, shade(col, 0.6));
    }
    for (let i = 0; i < 5; i++) { // pale sheen on the top bumps
      const th = rad(205 + i * 32), x = hx + Math.cos(th) * rx * 0.86, y = cy + Math.sin(th) * ry * 0.86;
      p.stroke(R(ellPts(x, y, 5.5 * u, 3.5 * u, 200, 320, 0, 10)), 2 * u, "#d6c7ec");
    }
  });
  p.poly(shape, null, ow);
};
/** signature hair on top of the head (fixed cast): the flame quiff and the bald comb-over */
const hairdoOn = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, side: boolean) => {
  if (o.hairdo === "part" || o.hairdo === "curls") { rcHair(p, o, H, cx, hc, light, side); return; }
  if (o.hairdo !== "flame" && o.hairdo !== "comb" && o.hairdo !== "swept") return;
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u, col = o.hair!;
  const R = (pts: P2[]) => rotPts(pts, H.rot, cx, hc), sx = side ? -6 * u : 0;
  if (o.hairdo === "swept") { // full hair combed up and back (worn with hat null): a tall rounded mass, a clean hairline above a
    // clear forehead, combed strands rising off it; in profile it runs from the forehead over the top and down to the nape
    const at = (k: number[][]) => R(k.map(([x, y]) => [cx + sx + x * W, crown + y * HH] as P2));
    const soft = (q: P2[]) => { let s = q; for (let n = 0; n < 2; n++) s = [s[0], ...s.slice(0, -1).flatMap((a, i) => [lerp2(a, s[i + 1], 0.25), lerp2(a, s[i + 1], 0.75)]), s[s.length - 1]]; return s; };
    const top = soft(at(side
      ? [[0.34, 0.1], [0.41, -0.05], [0.37, -0.2], [0.23, -0.31], [0.08, -0.34], [-0.04, -0.3], [-0.2, -0.29], [-0.37, -0.18], [-0.5, 0.0], [-0.54, 0.2], [-0.52, 0.4], [-0.44, 0.56]]
      : [[0.47, 0.34], [0.52, 0.16], [0.53, 0.0], [0.47, -0.15], [0.36, -0.25], [0.26, -0.29], [0.16, -0.35], [0.05, -0.31], [-0.04, -0.34], [-0.15, -0.29], [-0.26, -0.27], [-0.38, -0.19], [-0.47, -0.07], [-0.52, 0.1], [-0.47, 0.34]]));
    const line = soft(at(side // hairline, from the end of the top edge back to its start
      ? [[-0.44, 0.56], [-0.26, 0.56], [-0.16, 0.46], [-0.12, 0.36], [0.0, 0.3], [0.16, 0.3], [0.26, 0.2], [0.34, 0.1]]
      : [[-0.47, 0.34], [-0.43, 0.2], [-0.36, 0.1], [-0.22, 0.06], [-0.06, 0.07], [0.04, 0.09], [0.14, 0.06], [0.3, 0.06], [0.38, 0.1], [0.43, 0.2], [0.47, 0.34]]));
    const shape = [...top, ...line];
    p.shadedFill(shape, col, mul(col, SH_FELT), light, 0.5 * W, 0.35); p.poly(shape, null, ow);
    const strands = side
      ? [[[0.3, 0.06], [0.1, -0.12], [-0.22, -0.14]], [[0.22, 0.2], [0.0, 0.0], [-0.36, 0.0]], [[0.08, 0.3], [-0.18, 0.16], [-0.44, 0.22]]]
      : [[[-0.3, 0.1], [-0.36, -0.06], [-0.42, -0.13]], [[-0.12, 0.08], [-0.14, -0.13], [-0.2, -0.25]], [[0.06, 0.1], [0.1, -0.15], [0.12, -0.3]], [[0.22, 0.08], [0.28, -0.12], [0.3, -0.24]], [[0.37, 0.13], [0.44, -0.02], [0.46, -0.1]]];
    for (const [a, k, b] of strands) p.stroke(curve(...(at([a, k, b]) as [P2, P2, P2]), 10), 1.6 * u, shade(col, 0.72));
    const [h0, hk, h1] = at(side ? [[0.16, -0.2], [-0.02, -0.25], [-0.22, -0.21]] : [[-0.2, -0.2], [0, -0.25], [0.22, -0.22]]);
    p.stroke(curve(h0, hk, h1, 10), 2.4 * u, shade(col, 1.12)); // silver sheen along the top
    return;
  }
  if (o.hairdo === "flame") { // three swept spikes rising off the crown
    const k: P2[] = [[-0.4, 0.2], [-0.36, 0.02], [-0.3, -0.18], [-0.22, -0.36], [-0.12, -0.12], [-0.02, -0.5], [0.08, -0.16], [0.24, -0.4], [0.3, -0.1], [0.38, 0.04], [0.41, 0.2]];
    const pts = R(k.map(([x, y]) => [cx + sx + x * W, crown + 0.1 * HH + y * HH] as P2));
    const cutY = crown + 0.3 * HH, base = R([[cx + sx + 0.41 * W, cutY], [cx + sx - 0.41 * W, cutY]]);
    const shape = [...pts, ...base];
    p.shadedFill(shape, col, mul(col, SH_FELT), light, 0.45 * W, 0.35); p.poly(shape, null, ow);
    p.stroke(R([[cx + sx - 0.05 * W, crown + 0.05 * HH], [cx + sx - 0.01 * W, crown - 0.22 * HH]]), 1.6 * u, shade(col, 0.7));
    p.stroke(R([[cx + sx + 0.16 * W, crown + 0.08 * HH], [cx + sx + 0.21 * W, crown - 0.14 * HH]]), 1.6 * u, shade(col, 0.7));
  } else { // bald dome: three combed strands and two side tufts
    for (const [dx, lift] of [[-0.12, 0.05], [0, 0.07], [0.12, 0.05]] as const) {
      const c = R(curve([cx + sx - 0.36 * W, crown + 0.3 * HH], [cx + sx + dx * W, crown - lift * HH], [cx + sx + 0.38 * W, crown + 0.26 * HH], 14));
      p.stroke(c, 5 * u, INK); p.stroke(c, 2.6 * u, col);
    }
    for (const sd of [-1, 1]) { // side tufts: three short combed flicks above each ear
      if (side && sd > 0) continue;
      for (let i = 0; i < 3; i++) {
        const y0 = hc - (0.32 - i * 0.13) * H.b, c = R([[cx + sd * 0.47 * W, y0], [cx + sd * 0.55 * W, y0 + 0.05 * H.b]]);
        p.stroke(c, 5.4 * u, INK); p.stroke(c, 2.8 * u, col);
      }
    }
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | ["hammer", number] | "cup" | "drink" | "hanky" | "curtain" | "suitcase" | "plans" | "spray"
  | "sack" | "coin" | "handful" | "telescope" | "magnifier" | "poster" | "ladle" | "banknotes" | "loaf" | "hourglass"
  | "bag" | "bagTorn" | "egg" | "palm" | "wallet" | "bills" | "notepad" | "tube" | "book" | "spool" | "coffee" | "card"
  | "phone" | "phoneEar" | "box"
  /** stopwatch raised beside the head (dial = hand sweep 0..1), paint swatch card (label: swatchText) held up beside the
   *  head (default the screen-left hand), paint roller on a long pole (hold 0 = pole up, 1 = down to screen left), knitting
   *  needles at the chest with the scarf's first stripes (work = needle jiggle phase) */
  | "stopwatch" | "swatch" | "roller" | "knit";
/** heist props: two-handed (both arms in front), one-handed (the facing side's hand, default screen-right), at the face */
const TWO: Prop[] = ["sack", "poster", "loaf", "notepad", "tube", "book", "spool", "box"];
const ONE: Prop[] = ["coin", "handful", "banknotes", "hourglass", "ladle", "wallet", "bills"];
/** held out on one arm that swings from low / by the face (reach 0) to arm's length at screen right (reach 1) */
const REACH: Prop[] = ["bag", "bagTorn", "egg", "coffee", "card", "phone"];
const FACE2: Prop[] = ["telescope", "magnifier", "phoneEar"];
const CHEST: Prop[] = ["icecream", "cup", "curtain", "plans", "spray"];

/** the build with the outfit's torso scale (bodyW / bodyH) applied, so crownOf, bodyFront and bodySide all agree */
const buildOf = (o: Outfit) => {
  const B = BUILD[o.build ?? "adult"];
  return o.bodyW || o.bodyH ? { ...B, tw: B.tw * (o.bodyW ?? 1), torso: B.torso * (o.bodyH ?? 1) } : B;
};
const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
  /** Ricks Clips proportions: head bigger than the torso, ~2.6 head heights tall (measured 2026-11-15) */
  rick: { a: 140, torso: 0.78, legs: 0.85, tw: 0.66 },
  /** Ricks Clips v2 (measured on level frames of a 2026-11-24 remake test): capsule torso 0.9 HH x 0.58 W, legs 1.35 HH, ~3.25 head heights */
  rc: { a: 140, torso: 0.9, legs: 1.35, tw: 0.58 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall"; look?: number; blink?: boolean | number; lift?: number;
  /** wave = hand up beside the head, swing -1..1 (pass Math.sin(t * 9), never a growing value) */
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number;
  /** hand raised straight up over the head (a vote, "me!"): the screen-right arm */
  handUp?: boolean;
  /** fume 0..1: face floods purple, steam puffs above 0.5 (anger); sweat 0..1: a drop sliding down the temple (loop phase) */
  fume?: number; sweat?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  /** cholera germs peeking over the cup rim (cup / drink): size 0..1, the first one's extra growth 0..1, wobble 0..1 */
  germs?: number; germBig?: number; germWob?: number;
  /** arm straight out to screen right, pointing (-1 = to screen left); pointY lowers (+) / raises (-) the hand, in u */
  point?: boolean | -1 | 1; pointY?: number;
  /** hands on hips / hands in the trouser pockets */
  akimbo?: boolean; pockets?: boolean;
  /** bag, egg: 0 = bag hanging low / egg up beside the face, 1 = held at arm's length to screen right. bulge = bag swelling */
  reach?: number; bulge?: number;
  /** candy bar poking out of the waistcoat pocket, melt 0 (firm) .. 1 (sagging); goo 0..1 = melted chocolate running out
   *  and down; drip = loop phase of the falling drops; gooHand = the screen-right hand lifted, strings of goo on it */
  candy?: number; goo?: number; drip?: number; gooHand?: boolean;
  /** sit: seat height in head heights, legs hang to the floor */
  dangle?: number;
  /** lean in toward the lens 0..1: the torso foreshortens and the head comes down */
  bow?: number;
  /** eyes up (-) / down (+); nod = the face slides down the head (looking down); mess = egg in the face 0..1 (drips run);
   *  kernel = a popcorn kernel stuck on one lens; puff = pipe smoke ring 0..1 */
  lookY?: number; nod?: number; mess?: number; kernel?: boolean; puff?: number;
  /** two-hand props: work = jiggle phase of the hands; lit = tube glow 0..1; page = book page turning 0..1; hold = raise 0..1;
   *  wallet: open 0..1; palm: bills lying on it (0-2) */
  work?: number; lit?: number; page?: number; hold?: number; open?: number; bills?: number;
  /** which hand holds a one-hand prop / the palm (default: the facing side) */
  hand?: -1 | 1;
  /** size of the sack as it empties */
  sackK?: number;
  /** both palms up (with prop null) */
  shrug?: boolean;
  /** hourglass: sand run through 0..1 */
  sand?: number;
  /** the screen-right forearm comes up across the chest, wrist out (showing off a watch) 0..1 */
  wristUp?: number;
  /** rick2 rage 0..1: a dark wash over the top of the head, red veins spreading down from the crown, red eyes above 0.4 */
  rage?: number;
  /** stopwatch: the hand's sweep round the 30-minute dial, 0..1 (0.5 = 15 minutes) */
  dial?: number;
  /** prop "swatch": the label printed under the colour chip (none by default) */
  swatchText?: string;
  /** both arms up in a strongman flex (elbows out level with the shoulders, fists beside the head) */
  flex?: boolean;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (RC) { p.stroke([lerp2(a, b, 0.19), lerp2(a, b, 0.62)], w * 0.6, INK); return; } // rick2: no shoe, the leg ends in a small flick
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

/** a tiny germ face (r = radius) for cup rims */
const miniGerm = (p: Pen, x: number, y: number, r: number, wob: number) => {
  const pts: P2[] = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, k = 1 + 0.12 * Math.sin(a * 5 + wob * 6); pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * 0.86 * k]); }
  p.poly(pts, "#84b83a", Math.max(1.2, r * 0.12));
  for (const sd of [-1, 1]) { p.ell(x + sd * r * 0.34, y - r * 0.08, r * 0.2, r * 0.24, "#ffffff", r * 0.06); p.dot(x + sd * r * 0.3, y - r * 0.02, r * 0.09); }
};
const cupGerms = (p: Pen, x: number, y: number, u: number, g: number, big: number, wob: number) => {
  if (g <= 0) return;
  for (let i = 0; i < 3; i++) {
    const r = (i === 0 ? 5.5 + 4 * big : 4.2) * u * g, dx = (i - 1) * 7 * u;
    miniGerm(p, x + dx, y - r * 0.55 - (i === 0 ? 5 * big * u : 0) + Math.sin(wob * 6.28 + i * 2) * 0.8 * u, r, (wob + i * 0.3) % 1);
  }
};
/** hand at the face (x, y = face centre; eyes at y, mouth at y + 20u): a forearm comes up from below the chin to a
 *  hand pinching a patterned kerchief at the nose, or tipping a tin cup at the lips (never over an eye) */
const faceProp = (p: Pen, prop: "hanky" | "drink", armCol: string, x: number, y: number, u: number, germs = 0, wob = 0) => {
  const hand: P2 = prop === "hanky" ? [x + 4 * u, y + 12 * u] : [x + 26 * u, y + 38 * u]; // hanky hand on the nose, clear of the eyes (at y, x ± 13u)
  p.stroke([[x + 40 * u, y + 66 * u], hand], 5.2 * u, armCol);
  if (prop === "hanky") {
    const cloth: P2[] = [[x - 9 * u, y + 7 * u], [x + 17 * u, y + 5 * u], [x + 23 * u, y + 30 * u], [x + 9 * u, y + 46 * u], [x - 6 * u, y + 31 * u]];
    p.poly(cloth, "#dbe6f2", 2.2 * u); // pale blue: cream vanished into the skin
    p.stroke([[x - 7 * u, y + 28 * u], [x + 9 * u, y + 42 * u], [x + 21 * u, y + 28 * u]], 2.4 * u, "#b8473f");
    for (const [dx, dy] of [[0, 16], [10, 22], [4, 30], [14, 13]]) p.ell(x + dx * u, y + dy * u, 1.8 * u, 1.8 * u, "#b8473f", 0);
  } else {
    p.poly([[x + 4 * u, y + 15 * u], [x + 24 * u, y + 9 * u], [x + 32 * u, y + 34 * u], [x + 14 * u, y + 41 * u]], "#9aa3ab", 2 * u);
    p.ell(x + 14 * u, y + 12 * u, 10.5 * u, 3.2 * u, "#6b5a36", 1.6 * u, 0, 360, -16);
    cupGerms(p, x + 16 * u, y + 13 * u, u * 0.8, germs, 0, wob); // riding the rim into his mouth
  }
  p.dot(hand[0], hand[1], 5.5 * u);
};

/** front head: skin, mask band, hood ring or hat, face, glasses. (cx, hc) = head centre */
/** extras on a front head: vertical look, nod (face slides down the head), egg in the face, a popcorn kernel on a lens */
type HeadX = { lookY?: number; nod?: number; mess?: number; kernel?: boolean; puff?: number; fume?: number; sweat?: number; rage?: number };
/** plain white cartoon head (the reference look: role shown by the hat, not the skin) */
export const HEAD_WHITE = "#f6f3ee";
/** a popcorn kernel: puffy white-yellow flower with an ink rim, centre (x, y), radius r, variant v */
export const kernelAt = (p: Pen, x: number, y: number, r: number, v = 0, ol = r * 0.16) => {
  const lobes: [number, number, number][] = [[-0.42, 0.1, 0.55], [0.4, 0.18, 0.5], [0.05, -0.42, 0.56], [-0.1, 0.42, 0.42], [0.36, -0.2, 0.4]];
  const a = v * 1.3, c = Math.cos(a), sn = Math.sin(a);
  const L = lobes.map(([dx, dy, k]) => [x + (dx * c - dy * sn) * r, y + (dx * sn + dy * c) * r, k * r] as const);
  for (const [lx, ly, lr] of L) p.ell(lx, ly, lr + ol, lr + ol, INK, 0);
  for (const [lx, ly, lr] of L) p.ell(lx, ly, lr, lr, "#fff6dc", 0);
  p.ell(x - 0.1 * r, y + 0.05 * r, 0.3 * r, 0.26 * r, "#f4c95a", 0);
  p.arc(x + 0.25 * r, y - 0.3 * r, 0.25 * r, 0.2 * r, 200, 300, ol * 0.7, "#e6a43a");
};
/** small anchor tattoo (s = height) */
const anchor = (p: Pen, x: number, y: number, s: number, col: string, w: number) => {
  p.arc(x, y - 0.4 * s, 0.12 * s, 0.12 * s, 0, 360, w, col);
  p.stroke([[x, y - 0.28 * s], [x, y + 0.42 * s]], w, col);
  p.stroke([[x - 0.26 * s, y - 0.14 * s], [x + 0.26 * s, y - 0.14 * s]], w, col);
  p.arc(x, y + 0.04 * s, 0.36 * s, 0.38 * s, 15, 165, w, col);
  for (const sd of [-1, 1]) p.stroke([[x + sd * 0.35 * s, y + 0.14 * s], [x + sd * 0.44 * s, y + 0.02 * s]], w, col);
};
/** rick2 marks on the head skin, clipped to it and under the ink: stubble dots and a grey tint over a bald crown, pink blush, an
 *  anchor tattoo on the far temple in 3/4, and rage k (a dark wash down from the crown, hatching, red veins that grow with k) */
const rcHead = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, u: number, facing: number, seed: number, rage: number) => {
  const HH = 2 * H.b, crown = hc - H.b, fx = cx + TURN * u * facing, g = p.g;
  const wash = (col: string, a0: number, y1: number) => {
    const [x0, ya] = p.P(cx, crown), [x1, yb] = p.P(cx, y1), gr = g.createLinearGradient(x0, ya, x1, yb);
    gr.addColorStop(0, `rgba(${col},${a0})`); gr.addColorStop(1, `rgba(${col},0)`);
    p.path(hp, true); g.fillStyle = gr; g.fill();
  };
  p.clip(hp, () => {
    if (o.stubble) {
      wash("120,108,124", 0.16, crown + 0.4 * HH);
      for (let i = 0; i < 70; i++) {
        const x = cx + (2 * rnd(seed, 200 + i) - 1) * 0.92 * H.a, y = crown + rnd(seed, 300 + i) ** 1.3 * 0.36 * HH;
        p.dot(x, y, 0.75 * u, o.stubble);
      }
    }
    if (o.blush) for (const sd of [-1, 1]) p.ell(fx + sd * 21 * u, hc + 12 * u, 6.5 * u, 3.6 * u, "rgba(238,128,150,0.5)", 0);
    if (o.tattoo && facing) anchor(p, cx - facing * 0.6 * H.a, hc - 0.28 * H.b, 10 * u, o.tattoo, 1.5 * u);
    const k = clamp(rage, 0, 1);
    if (k > 0) {
      wash("34,26,40", 0.62 * k, hc + 0.12 * HH);
      for (let i = 0; i < 18; i++) { // hatching across the shadow edge
        const x = cx + (2 * rnd(seed, 400 + i) - 1) * 0.75 * H.a, y = hc - 0.2 * HH + rnd(seed, 420 + i) * 0.2 * HH;
        p.stroke([[x - 2.5 * u, y + 3 * u], [x + 2.5 * u, y - 3 * u]], 1.1 * u, `rgba(30,24,36,${0.4 * k})`);
      }
      for (let j = 0; j < 4; j++) { // veins: jagged red lines from the crown rim toward the brow, longer as k grows, one fork each
        const a0 = rad(-160 + j * 42 + 10 * (rnd(seed, 500 + j) - 0.5)), q: P2[] = [[cx + Math.cos(a0) * H.a, hc + Math.sin(a0) * H.b]];
        let ang = Math.atan2(hc + 0.1 * H.b - q[0][1], cx - q[0][0]);
        for (let s = 0; s < 6; s++) {
          ang += rad(64 * (rnd(seed, 520 + j * 9 + s) - 0.5));
          const l = 6.5 * u * k, [x, y] = q[q.length - 1];
          q.push([x + Math.cos(ang) * l, y + Math.sin(ang) * l]);
        }
        const fork: P2[] = [q[2], [q[2][0] + Math.cos(ang + 1.1) * 9 * u * k, q[2][1] + Math.sin(ang + 1.1) * 9 * u * k]];
        for (const v of [q, fork]) { p.stroke(v, 3 * u, "#5a0c18"); p.stroke(v, 1.5 * u, "#ec2a44"); }
      }
    }
  });
};
const headFront = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, facing: number, seed: number, expr: Expr, look: number, lid: number, X: HeadX = {}) => {
  const W = 2 * H.a, u = W / 100, thick = thickAngle(light), ow = (o.rick2 ? 3.6 : 5) * u, fume = clamp(X.fume ?? 0, 0, 1);
  const skin = fume ? mix(o.skin ?? SKIN, "#8a4fb4", fume) : o.skin ?? SKIN; // fume: the face floods purple with anger
  hatBehind(p, o, H, cx, hc, light, thick, ow, false);
  if (o.ears) for (const sd of [-1, 1]) { // ears stick out past the bean
    const ex = cx + sd * 0.95 * H.a, ey = hc + 0.1 * H.b;
    p.ell(ex, ey, 0.2 * H.a, 0.25 * H.b, skin, ow * 0.85); p.arc(ex + sd * 2 * u, ey, 0.09 * H.a, 0.13 * H.b, sd > 0 ? 300 : 120, sd > 0 ? 420 : 240, 1.6 * u, mul(skin, [0.8, 0.7, 0.7]));
  }
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, skin, mul(skin, o.rick ? [0.84, 0.84, 0.89] : SH_SKIN), light, H.a);
  if (o.rick2) rcHead(p, o, hp, H, cx, hc, u, facing, seed, X.rage ?? 0);
  p.inkRing(hp, ow, thick, o.rick2 ? 0.2 : 0.45);
  maskBand(p, o, hp, cx, hc, u, facing, false, skin);
  if (o.hat === "hood") hoodRing(p, o, H, cx, hc, light, ow, facing, false);
  else hatOn(p, o, hp, H, cx, hc, light, seed, facing, false);
  hairdoOn(p, o, H, cx, hc, light, false);
  if (o.beard) { // beard over the jaw, mouth drawn on top
    const lo = hp.filter(([, y]) => y > hc + 0.12 * H.b).map(([x, y]) => [cx + (x - cx) * 1.05, hc + (y - hc) * 1.06] as P2);
    const fx2 = cx + TURN * u * facing, top = hc + 0.3 * H.b;
    const bd: P2[] = [...lo, [fx2 - 0.42 * H.a, top], [fx2 - 0.2 * H.a, top + 8 * u], [fx2, top + 4 * u], [fx2 + 0.2 * H.a, top + 8 * u], [fx2 + 0.42 * H.a, top]];
    p.shadedFill(bd, o.beard, mul(o.beard, SH_FELT), light, H.a, 0.35); p.poly(bd, null, ow * 0.85);
    for (let i = 0; i < 7; i++) { const t = rnd(seed, 80 + i); p.stroke([[cx + (t - 0.5) * 1.4 * H.a, hc + 0.62 * H.b + rnd(seed, 90 + i) * 0.25 * H.b], [cx + (t - 0.5) * 1.3 * H.a, hc + 0.75 * H.b + rnd(seed, 90 + i) * 0.25 * H.b]], 1.4 * u, shade(o.beard, 0.7)); }
  }
  EYE_RING = o.eyes === "ring";
  const brim = !!o.hat && !["hair", "bonnet", "cap", "hood", "visor"].includes(o.hat);
  const nod = X.nod ?? 0, fy = hc + nod * 9 * u;
  if (o.rick2) faceRc(p, o, cx, hc, W, expr, facing, look, lid, skin, X.lookY ?? 0, nod, X.rage ?? 0);
  else faceFront(p, cx, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", o.whiskers, X.lookY ?? 0, nod, !!o.rick);
  EYE_RING = false;
  { const fx3 = cx + TURN * u * facing, ny = fy + (o.rick ? 13 : 9) * u;
    if (o.freckles) for (const sd of [-1, 1]) for (const [dx, dy] of [[12, 0], [18, 4], [23, -1]] as const) p.dot(fx3 + sd * dx * u, ny + 2 * u + dy * u, 1.6 * u, mul(skin, [0.72, 0.55, 0.45]));
    if (o.nose === "button") p.ell(fx3 + 2 * u * facing, ny, 5 * u, 4 * u, mul(skin, [0.95, 0.85, 0.8]), 2 * u);
    if (o.nose === "bulb") p.ell(fx3 + 3 * u * facing, ny - 2 * u, 9.5 * u, 7 * u, mix(skin, "#d86a5a", 0.45), 2.4 * u);
    if (o.fable) { // soft blush low on the cheeks, then the small outlined nose circle toward the facing edge
      for (const sd of [-1, 1]) p.ell(fx3 + sd * 25 * u - facing * 3 * u, ny + 4 * u, 8 * u, 4.5 * u, "rgba(240,110,120,0.35)", 0);
      if (!o.nose) p.ell(fx3 + 9 * u * facing, ny - 1 * u, 5 * u, 5 * u, mix(skin, "#e08878", 0.2), 2 * u);
    }
  }
  if (o.specs) { // statement frames, thick rims
    const fx = cx + TURN * u * facing, sc = o.specCol ?? INK, gy = fy + (o.rick ? 9.6 : 0) * u;
    for (const sd of [-1, 1]) {
      const ex = fx + sd * 15 * u;
      const thin = o.specs === "rect", rim: P2[] = thin ? rrect(ex - 12 * u, gy - 7.5 * u, ex + 12 * u, gy + 7 * u, 2.5 * u)
        : o.specs === "square" ? rrect(ex - 12 * u, gy - 10 * u, ex + 12 * u, gy + 10 * u, 3 * u)
        : [[ex - sd * 12 * u, gy - 6 * u], [ex + sd * 4 * u, gy - 8 * u], [ex + sd * 15 * u, gy - 14 * u], [ex + sd * 12 * u, gy + 5 * u], [ex, gy + 9 * u], [ex - sd * 10 * u, gy + 6 * u]];
      if (!thin) { p.poly(rim, null, 6 * u); p.poly(rim, null, 3.6 * u); }
      p.g.strokeStyle = sc; p.path(rim, true); p.g.lineWidth = (thin ? 2 : 3.6) * u; p.g.lineJoin = "round"; p.g.stroke(); // thin: one wire line, no ink ring
      if (thin && sd !== facing) p.stroke([[ex + sd * 12 * u, gy - 4 * u], [ex + sd * 16 * u, gy - 4.5 * u]], 1.8 * u, sc); // arm stub (the far one hides in 3/4)
    }
    p.stroke([[fx - 3 * u, gy - 3 * u], [fx + 3 * u, gy - 3 * u]], (o.specs === "rect" ? 1.8 : 3) * u, sc);
    // the fable nose sits under the bridge (and slides under the near lens in 3/4): with thin frames draw it again on top,
    // so it reads as the nose in front of the glasses, not a third eye
    if (o.specs === "rect" && o.fable && !o.nose) p.ell(fx + 9 * u * facing, fy + 8 * u, 5 * u, 5 * u, mix(skin, "#e08878", 0.2), 2 * u);
  }
  if (o.pearls) for (let i = -5; i <= 5; i++) p.ell(cx + i * 8.5 * u, hc + 1.04 * H.b - Math.abs(i) * 0.9 * u, 4.2 * u, 4.2 * u, "#f8f4ea", 1.3 * u);
  if (o.shades) { // dark sunglasses: two filled lenses and a bar, a white glint
    const fx = cx + TURN * u * facing;
    for (const sd of [-1, 1]) { p.ell(fx + sd * 14 * u, fy - 1 * u, 13 * u, 10 * u, "#1f1c26", 2.4 * u); p.arc(fx + sd * 14 * u - 4 * u, fy - 4 * u, 5 * u, 4 * u, 200, 260, 2 * u, "#e8f2ff"); p.stroke([[fx + sd * 26 * u, fy - 2 * u], [fx + sd * 36 * u, fy - 5 * u]], 2.2 * u); }
    p.stroke([[fx - 2 * u, fy - 3 * u], [fx + 2 * u, fy - 3 * u]], 2.6 * u);
  }
  if (o.glasses && !o.rick2) { // round wire glasses, big enough to read on a phone (rick2: faceRc draws them)
    const fx = cx + TURN * u * facing;
    for (const sd of [-1, 1]) { p.ell(fx + sd * 13.5 * u, fy, 11.5 * u, 10.5 * u, null, 2.6 * u); p.stroke([[fx + sd * 25 * u, fy - 1 * u], [fx + sd * 36 * u, fy - 4 * u]], 2 * u); }
    p.stroke([[fx - 2.5 * u, fy - 2 * u], [fx + 2.5 * u, fy - 2 * u]], 2.4 * u);
  }
  if (fume > 0.5) for (const sd of [-1, 1]) { // steam puffs off both sides of the crown
    const k = (fume - 0.5) * 2, px = cx + sd * (H.a + 6 * u), py = hc - H.b - 4 * u - 8 * u * k;
    for (const [dx, dy, r] of [[0, 0, 9], [sd * 9, -5, 7], [sd * -6, -8, 6]] as const) p.ell(px + dx * u, py + dy * u, r * u * k, r * u * k, "#f4f1ea", 2.2 * u);
  }
  if (X.sweat !== undefined) { // one sweat drop at the temple, sliding down (sweat = 0..1 loop phase)
    const sx = cx + 0.78 * H.a * (facing === -1 ? -1 : 1), sy = hc - 0.42 * H.b + 14 * u * X.sweat, r = 5.5 * u;
    p.poly([[sx, sy - 2.4 * r], ...Array.from({ length: 13 }, (_, i) => { const b = Math.PI * (i / 12); return [sx + Math.cos(b) * r, sy + Math.sin(b) * r] as P2; })], "#9fd4ff", 2.2 * u);
  }
  const mx = cx + (TURN + 1) * u * facing, my = fy + 20 * u, ms = facing || 1;
  if (o.pipe) { // briar pipe at the corner of the mouth
    const b: P2 = [mx + ms * 27 * u, my + 9 * u];
    p.band([[mx + ms * 7 * u, my + 1 * u], [b[0] - ms * 4 * u, b[1] + 3 * u]], "#3a2a22", 3 * u, 1.2 * u, "round");
    p.poly([[b[0] - 7 * u, b[1] - 9 * u], [b[0] + 7 * u, b[1] - 9 * u], [b[0] + 6 * u, b[1] + 6 * u], [b[0] - 6 * u, b[1] + 6 * u]], "#7a4426", 2 * u);
    p.ell(b[0], b[1] - 9 * u, 7 * u, 2.2 * u, "#2a1a14", 1.4 * u);
    if (X.puff !== undefined) { const k = X.puff; p.ell(b[0] + ms * 3 * u, b[1] - (16 + 22 * k) * u, (4 + 5 * k) * u, (4 + 5 * k) * u, null, 2 * u * (1 - k) + 0.6 * u); }
  }
  if (o.cigar) {
    const a: P2 = [mx + ms * 7 * u, my + 1 * u], b: P2 = [mx + ms * 30 * u, my + 6 * u];
    p.band([a, b], "#7a4a2a", 6.5 * u, 1.6 * u, "butt");
    p.band([lerp2(a, b, 0.82), b], "#b9b2a8", 6.5 * u, 0, "butt");
    p.dot(b[0], b[1], 2.6 * u, "#ff8a3c");
  }
  if (X.kernel) kernelAt(p, cx + TURN * u * facing + 14.5 * u, fy - 1 * u, 10 * u, 2);
  if (X.mess) eggMess(p, cx, hc, H, u, X.mess, facing);
};
/** raw egg in the face: white running off the crown and down the cheeks, a yolk over one lens, half a shell as a hat.
 *  k 0..1 = how far the drips have run */
const eggMess = (p: Pen, cx: number, hc: number, H: Blob, u: number, k: number, facing: number) => {
  const W1 = "#fdfcf4", top = hc - H.b, fx = cx + TURN * u * facing;
  const drip = (x: number, y0: number, len: number, w: number) => {
    const pts: P2[] = [[x - w, y0], [x + w, y0], [x + w * 0.8, y0 + len * 0.7]];
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; pts.push([x + Math.cos(a) * w * 1.15, y0 + len + Math.sin(a) * w * 1.3]); }
    pts.push([x - w * 0.8, y0 + len * 0.7]);
    p.poly(pts, W1, 2 * u);
    p.poly([[x - w + u, y0 - 2 * u], [x + w - u, y0 - 2 * u], [x + w - u, y0 + 4 * u], [x - w + u, y0 + 4 * u]], W1, 0);
  };
  // the white: a cap of slime over the crown with long drips
  const cap: P2[] = ellPts(cx, top + 0.3 * H.b, 0.93 * H.a, 0.42 * H.b, 180, 360);
  for (const [dx, len, w] of [[-0.82, 62, 6], [-0.5, 28, 5], [0.42, 22, 5], [0.86, 74, 6.5], [0.1, 14, 4]] as const)
    drip(cx + dx * H.a * 0.95, top + 0.3 * H.b - 2 * u, (0.35 + 0.65 * k) * len * u, w * u);
  p.poly(cap, W1, 2.2 * u);
  // the yolk slides down over the screen-right lens
  const yx = fx + 14 * u, yy = hc - 6 * u + 16 * u * k;
  drip(yx - 1 * u, yy - 12 * u, (10 + 14 * k) * u, 9 * u);
  p.ell(yx, yy, 13 * u, 11.5 * u, "#ffb92e", 2.4 * u);
  p.arc(yx - 2 * u, yy - 2 * u, 7 * u, 6 * u, 200, 280, 2.4 * u, "#ffe08a");
  // half a shell sitting on the crown, jagged edge down
  const sy = top + 0.1 * H.b, shell: P2[] = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI + (i / 20) * Math.PI; shell.push([cx - 6 * u + Math.cos(a) * 30 * u, sy + Math.sin(a) * 30 * u]); }
  for (let i = 0; i <= 6; i++) shell.push([cx - 6 * u + 30 * u - i * 10 * u, sy + (i % 2 ? 9 : 0) * u]);
  p.poly(rotPts(shell, rad(-14), cx, sy), "#f6ead2", 2.6 * u);
  p.arc(cx - 16 * u, sy - 14 * u, 9 * u, 7 * u, 200, 280, 2 * u, "#ffffff");
};

// ---------------- heist props ----------------
export type CoinKind = "gold" | "green" | "blue";
/** face, rim, sheen */
const COIN: Record<CoinKind, [string, string, string]> = {
  gold: ["#ffd23f", "#d9921c", "#fff3b0"], green: ["#5fd08f", "#2c9560", "#c9f5d9"], blue: ["#7ab4f7", "#3b6fc6", "#d6e8ff"],
};
/** non-text emblems: gold star, green diamond, blue hexagon */
const emblem = (p: Pen, kind: CoinKind, x: number, y: number, r: number, col: string) => {
  const pts: P2[] = [];
  const n = kind === "gold" ? 10 : kind === "green" ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2, rr = kind === "gold" && i % 2 ? r * 0.45 : r;
    pts.push([x + Math.cos(a) * rr * (kind === "green" ? 0.75 : 1), y + Math.sin(a) * rr]);
  }
  p.poly(pts, col, 0);
};
/** a coin seen face-on (held up, painted on a sack) */
const coinFace = (p: Pen, x: number, y: number, r: number, ol: number, kind: CoinKind = "gold") => {
  const [f, rim, hi] = COIN[kind];
  p.ell(x, y, r, r, rim, ol);
  p.ell(x, y, r * 0.78, r * 0.78, f, 0);
  emblem(p, kind, x, y, r * 0.45, rim);
  p.arc(x, y, r * 0.62, r * 0.62, 200, 255, r * 0.12, hi);
};
/** a coin lying flat (heaps): rim edge under a face ellipse */
const coinFlat = (p: Pen, x: number, y: number, r: number, ol: number) => {
  p.ell(x, y + r * 0.16, r, r * 0.42, "#c98a1a", ol);
  p.ell(x, y, r, r * 0.42, "#ffd84a", ol * 0.7);
  p.arc(x - r * 0.1, y - r * 0.04, r * 0.55, r * 0.2, 200, 260, r * 0.1, "#fff3b0");
};
/** a small heap of flat coins centred at (x, y) = heap base, width w */
const coinHeap = (p: Pen, x: number, y: number, w: number, r: number, ol: number, seed = 3) => {
  const rows = [[5, 0], [4, -0.32], [3, -0.6], [1, -0.85]] as const;
  for (let ri = 0; ri < rows.length; ri++) {
    const [n, dy] = rows[ri];
    for (let i = 0; i < n; i++) {
      const fx = n === 1 ? 0 : (i / (n - 1) - 0.5) * (n / 5) * 2;
      coinFlat(p, x + fx * w * 0.42 + (rnd(seed, ri * 9 + i) - 0.5) * r * 0.5, y + dy * w * 0.38 - r * 0.2, r, ol);
    }
  }
};
/** 4-point sparkle (glitter) */
export const sparkle = (p: Pen, x: number, y: number, r: number, col: string, ol = 0) => {
  const pts: P2[] = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, k = i % 4 === 0 ? 1 : i % 2 ? 0.22 : 0.3; pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]); }
  p.poly(pts, col, ol);
};
const GLIT = ["#ffe38a", "#ffb3d9", "#9fe8ff"];
/** WANTED poster, no letters: torn parchment, two hooded + masked mugshots, glitter around them, a row of reward coins */
const posterArt = (p: Pen, x0: number, y0: number, x1: number, y1: number, u: number) => {
  const w = x1 - x0, h = y1 - y0, sheet: P2[] = [[x0, y0], [x1, y0], [x1, y1 - 4 * u]];
  for (let i = 1; i < 12; i++) sheet.push([x1 - (w * i) / 12, y1 - (i % 2 ? 0 : 5 * u) - 2 * u * rnd(7, i)]);
  sheet.push([x0, y1 - 3 * u]);
  p.poly(sheet, "#f3e2b4", 2.6 * u);
  const inner = rrect(x0 + 5 * u, y0 + 5 * u, x1 - 5 * u, y1 - 13 * u, 2 * u);
  p.poly(inner, null, 1.4 * u);
  p.clip(inner, () => {
    const g = p.g;
    for (const [k, o, sd] of [[0.29, THIEF_A, 3], [0.71, THIEF_B, 6]] as const) {
      const [X, Y] = p.P(x0 + k * w, y0 + 0.47 * h), s = (0.3 * w) / (2 * 1.17 * 118);
      g.save(); g.translate(X, Y); g.scale(s, s);
      const q = new Pen(g);
      q.ell(0, 175, 165, 95, o.jacket, 10, 180, 360); // hoodie shoulders
      headFront(q, o, headBlob(sd, 118, 0), 0, 0, DEF_LIGHT, 0, sd, "stern", 0, 0);
      g.restore();
    }
  });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, x = x0 + w * (0.5 + 0.43 * Math.cos(a)), y = y0 + h * (0.42 + 0.3 * Math.sin(a));
    sparkle(p, x, y, (5 + 3 * (i % 3)) * u, GLIT[i % 3], 0.9 * u);
  }
  for (const k of [0.32, 0.5, 0.68]) coinFace(p, x0 + k * w, y1 - 20 * u, 6.5 * u, 1.4 * u);
  for (const k of [0.1, 0.9]) p.dot(x0 + k * w, y0 + 6 * u, 3.2 * u, "#c0353a");
};
/** one-hand props; the hand is at (hx, hy), s = which side (+1 screen right) */
const heldProp = (p: Pen, prop: Prop, hx: number, hy: number, u: number, s: number, sand: number) => {
  if (prop === "coin") coinFace(p, hx + s * 2 * u, hy - 15 * u, 14 * u, 2.6 * u);
  else if (prop === "handful") { coinHeap(p, hx, hy - 5 * u, 26 * u, 6.5 * u, 1.6 * u); }
  else if (prop === "banknotes") {
    for (let k = 0; k < 5; k++) {
      const a = rad(s * (-34 + k * 15)), R = (pts: P2[]) => rotPts(pts, a, hx, hy);
      const note = R([[hx - 11 * u, hy + 3 * u], [hx + 11 * u, hy + 3 * u], [hx + 11 * u, hy - 44 * u], [hx - 11 * u, hy - 44 * u]]);
      p.poly(note, "#a9da8e", 1.8 * u);
      p.poly(R([[hx - 7.5 * u, hy - 1 * u], [hx + 7.5 * u, hy - 1 * u], [hx + 7.5 * u, hy - 40 * u], [hx - 7.5 * u, hy - 40 * u]]), null, 1 * u);
      const [ox, oy] = R([[hx, hy - 24 * u]])[0];
      p.ell(ox, oy, 5 * u, 7 * u, "#6fae5c", 0, 0, 360, (a * 180) / Math.PI);
    }
    for (let i = 0; i < 6; i++) sparkle(p, hx + s * (-26 + 11 * i) * u, hy - (22 + 16 * rnd(4, i)) * u, (3.5 + 2.5 * (i % 2)) * u, GLIT[i % 3], 0.7 * u);
  } else if (prop === "hourglass") {
    const top = hy - 40 * u, k = clamp(sand, 0, 1), G = "#e3f2f6", SA = "#e8b84a";
    for (const x of [hx - 11 * u, hx + 11 * u]) p.stroke([[x, top + 3 * u], [x, hy - 4 * u]], 2.4 * u, "#7a4b2a");
    const up = ellPts(hx, hy - 29 * u, 8.5 * u, 9.5 * u), lo = ellPts(hx, hy - 13 * u, 8.5 * u, 9.5 * u);
    for (const b of [up, lo]) p.poly(b, G, 1.8 * u);
    p.clip(up, () => p.poly(rrect(hx - 10 * u, hy - 29 * u + 18 * u * k - 9 * u, hx + 10 * u, hy - 19 * u, 0.1), SA, 0));
    p.clip(lo, () => p.ell(hx, hy - 3.5 * u, 9 * u, 11 * u * k + 0.5 * u, SA, 0, 180, 360));
    if (k > 0 && k < 1) p.stroke([[hx, hy - 21 * u], [hx, hy - 6 * u]], 1.3 * u, SA);
    for (const b of [up, lo]) p.poly(b, null, 1.8 * u);
    for (const y of [top, hy - 4 * u]) p.poly(rrect(hx - 14 * u, y - 2 * u, hx + 14 * u, y + 3 * u, 1.5 * u), "#9a6236", 1.6 * u);
  } else if (prop === "ladle") {
    const b0: P2 = [hx - s * 3 * u, hy + 12 * u], h1: P2 = [hx + s * 15 * u, hy - 50 * u], bc: P2 = [h1[0] + s * 17 * u, h1[1] + 5 * u];
    p.ell(bc[0], bc[1], 20 * u, 5 * u, "#5d666e", 1.8 * u); // inside of the bowl
    coinHeap(p, bc[0], bc[1] + 1 * u, 30 * u, 5.5 * u, 1.4 * u, 5);
    p.ell(bc[0], bc[1], 20 * u, 15 * u, "#b8c0c8", 2.2 * u, 0, 180);
    p.band([b0, h1], "#a3abb3", 4.5 * u, 1.6 * u, "round");
  }
};
/** telescope / magnifier at the front eye (needs facing; default +1). Drawn with the head: the arm comes up from the
 *  shoulder S outside the cheek, so nothing crosses the mouth. Telescope: brass, three tapering draws with rings, a pale
 *  lens at the far end, pointing out to the facing side (never at the lens). Magnifier: the eye behind it at 2x. */
const faceTool = (p: Pen, prop: Prop, o: Outfit, S: P2, f: number, hc: number, u: number, armCol: string, tcx: number, Ta: number,
  chin: number, HH: number, expr: Expr, lid: number, look: number, skin: string) => {
  const EX = 300 + 20 * u * f;
  if (prop === "phoneEar") { // phone pressed to the ear on the facing side, elbow out
    const ear: P2 = [300 + f * 44 * u, hc + 6 * u], hand: P2 = [ear[0] + f * 4 * u, ear[1] + 14 * u];
    p.stroke(curve(S, [tcx + f * (1.35 * Ta + 18 * u), chin + 0.22 * HH], hand), 5.2 * u, armCol);
    p.poly(rotPts(rrect(ear[0] - 6 * u, ear[1] - 22 * u, ear[0] + 6 * u, ear[1] + 10 * u, 3 * u), rad(f * 12), ear[0], ear[1]), "#26232c", 2 * u);
    p.dot(hand[0], hand[1], 5.5 * u);
    return;
  }
  if (prop === "telescope") {
    const a = rad(-8), d: P2 = [f * Math.cos(a), Math.sin(a)], E0: P2 = [EX + 8 * u * f, hc - 1 * u];
    const at = (t: number): P2 => [E0[0] + d[0] * t * u, E0[1] + d[1] * t * u];
    const hand: P2 = [at(50)[0], at(50)[1] + 9 * u];
    p.stroke(curve(S, [tcx + f * (1.2 * Ta + 18 * u), chin - 0.02 * HH], hand), 5.2 * u, armCol);
    const segs: [number, number, number, string][] = [[0, 20, 5, "#a87a2a"], [18, 42, 6.8, "#d6a23c"], [40, 74, 8.8, "#ecbf55"]];
    for (const [t0, t1, r, c] of segs) p.band([at(t0), at(t1)], c, 2 * r * u, 1.8 * u, "butt");
    for (const [t, r] of [[0, 5], [19, 6.8], [41, 8.8], [73, 8.8]] as const) { // rings at the joints and ends
      const [x, y] = at(t), nx = -d[1], ny = d[0];
      p.stroke([[x + nx * (r + 1.5) * u * f, y + ny * (r + 1.5) * u * f], [x - nx * (r + 1.5) * u * f, y - ny * (r + 1.5) * u * f]], 3.2 * u, INK);
    }
    const [lx, ly] = at(75);
    p.ell(lx, ly, 3.2 * u, 8.5 * u, "#bfe3f0", 1.6 * u, 0, 360, -8 * f);
    p.dot(hand[0], hand[1], 5.5 * u);
  } else {
    const L: P2 = [EX + 2 * u * f, hc - 1 * u], R = 21 * u, dir: P2 = [f * Math.cos(rad(55)), Math.sin(rad(55))];
    const h0: P2 = [L[0] + dir[0] * (R + 3 * u), L[1] + dir[1] * (R + 3 * u)], h1: P2 = [L[0] + dir[0] * (R + 30 * u), L[1] + dir[1] * (R + 30 * u)];
    const hand: P2 = [L[0] + dir[0] * (R + 20 * u), L[1] + dir[1] * (R + 20 * u)];
    p.stroke(curve(S, [tcx + f * (1.2 * Ta + 22 * u), chin + 0.22 * HH], hand), 5.2 * u, armCol);
    p.band([h0, h1], "#7a4b2a", 6 * u, 1.6 * u, "round");
    p.ell(L[0], L[1], R + 3 * u, R + 3 * u, "#3d3a40", 2.4 * u);
    const lens = ellPts(L[0], L[1], R, R);
    p.clip(lens, () => { // what the glass shows: the cheek, the mask, the eye, all twice the size around the lens centre
      const m = (x: number, y: number): P2 => [L[0] + 2 * (x - L[0]), L[1] + 2 * (y - L[1])];
      p.poly(lens, shade(skin, 0.98), 0);
      const [ex, ey] = m(EX, hc);
      if (o.mask) { p.poly(rrect(L[0] - 2 * R, ey - 22 * u, L[0] + 2 * R, ey + 20 * u, 0.1), o.mask, 0); p.ell(ex, ey, 24 * u, 18 * u, skin, 0); }
      eye(p, eyeKind(FACE[expr].eye[1], lid), ex, ey, 2 * u, f, look, skin);
      if (o.glasses) p.ell(ex, ey, 20 * u, 18 * u, null, 4.4 * u);
      p.poly(lens, "rgba(190,230,248,0.22)", 0);
      p.arc(L[0], L[1], R * 0.72, R * 0.72, 200, 245, 2.6 * u, "#ffffff");
    });
    p.poly(lens, null, 1.6 * u);
    p.dot(hand[0], hand[1], 5.5 * u);
  }
};
/** two-hand props between the hands; centre (cx, cy) */
const twoProp = (p: Pen, prop: Prop, cx: number, cy: number, u: number, light: number) => {
  if (prop === "sack") {
    const B: Blob = { a: 62 * u, b: 52 * u, nTop: 2.1, nBot: 2.7, egg: 0.16, asym: 0, rot: 0, noise: 0.012, seed: 21 };
    const top = cy - 52 * u;
    const neck: P2[] = [[cx - 11 * u, top + 6 * u], [cx + 11 * u, top + 6 * u], [cx + 17 * u, top - 10 * u], [cx - 17 * u, top - 10 * u]];
    coinHeap(p, cx, top - 6 * u, 40 * u, 7 * u, 1.6 * u, 9); // spilling out of the mouth
    p.gradFill(neck, "#cfa66b", mul("#cfa66b", SH_CLOTH), light); p.poly(neck, null, 2.2 * u);
    const sp = blobPts(cx, cy, B);
    p.gradFill(sp, "#cfa66b", mul("#cfa66b", SH_CLOTH), light);
    p.clip(sp, () => { for (const dx of [-30, 26]) p.stroke([[cx + dx * u, cy - 40 * u], [cx + dx * 1.2 * u, cy + 40 * u]], 1.4 * u, "#a8814c"); });
    p.inkRing(sp, 4.5 * u, thickAngle(light));
    p.band([[cx - 13 * u, top + 3 * u], [cx + 13 * u, top + 3 * u]], "#8a5a34", 4 * u, 1.4 * u, "round");
    coinFace(p, cx + 4 * u, cy + 6 * u, 17 * u, 2.4 * u);
  } else if (prop === "poster") posterArt(p, cx - 62 * u, cy, cx + 62 * u, cy + 90 * u, u);
  else if (prop === "loaf") {
    p.ell(cx, cy, 52 * u, 16 * u, "#d38c44", 2.6 * u, 0, 360, -8);
    p.arc(cx - 6 * u, cy - 2 * u, 40 * u, 9 * u, 200, 330, 3 * u, "#e9ac62");
    for (const dx of [-30, -12, 6, 24]) { const y = cy - 2 * u - dx * 0.14 * u; p.stroke([[(cx + dx * u) - 4 * u, y + 5 * u], [cx + dx * u + 5 * u, y - 6 * u]], 3 * u, "#f6d08e"); }
  }
};

const GOO = "#5c3018", GOO_HI = "#9a6238";
/** centre of the waistcoat pocket's top edge */
const pocketAt = (tcx: number, chin: number, Ta: number, HH: number): P2 => [tcx + 0.5 * Ta, chin + 0.6 * HH];
/** the candy bar in the pocket and what becomes of it. (px, py) = centre of the pocket's top edge, pw = half width.
 *  candy = melt 0..1 of the bar that sticks out; goo 0..1: a blob wells over the pocket lip, three runs creep down the
 *  waistcoat, then strings stretch off the hem to the floor and drops fall (drip = loop phase) into a small puddle */
const pocketGoo = (p: Pen, [px, py]: P2, pw: number, u: number, HH: number, torsoBot: number, sole: number, candy: number | undefined, goo: number, drip: number) => {
  const g = clamp(goo, 0, 1);
  if (candy !== undefined && g < 0.55) { // wrapped bar: red wrapper, foil end, no lettering
    const m = clamp(candy, 0, 1), h = (38 - 15 * m) * u, w = 0.92 * pw, a = rad(-8 + 30 * m);
    const R = (pts: P2[]) => rotPts(pts, a, px, py);
    p.poly(R([[px - w, py + 2 * u], [px + w, py + 2 * u], [px + w * (1 + 0.25 * m), py - h], [px - w * (1 - 0.1 * m), py - h]]), "#d8452e", 1.8 * u);
    p.poly(R([[px - w * (1 - 0.1 * m), py - h], [px + w * (1 + 0.25 * m), py - h], [px + w, py - h - 7 * u], [px, py - h - 3.5 * u], [px - w * 0.8, py - h - 8 * u]]), "#d9dde0", 1.6 * u);
    p.stroke(R([[px - w * 0.5, py - h * 0.45], [px + w * 0.6, py - h * 0.45]]), 4.5 * u, "#ffd98a");
  }
  if (g <= 0) return;
  const blob = (pts: P2[], w: number) => { p.stroke(pts, w + 2.6 * u, INK); p.stroke(pts, w, GOO); };
  // runs down the waistcoat from the pocket lip
  const runs: [number, number, number][] = [[-0.55, 0.55, 5], [0.1, 1.0, 6.5], [0.7, 0.72, 4.6]];
  const hem = torsoBot + 2 * u;
  for (const [dx, k, w] of runs) {
    const x = px + dx * pw, len = Math.min(hem - py, (hem - py + 6 * u) * k * smooth01(g * 1.5));
    if (len > 2 * u) { blob([[x, py], [x + 0.6 * u, py + len * 0.5], [x, py + len]], w * u); p.dot(x, py + len, w * 0.72 * u, GOO); }
  }
  // the blob welling over the lip: a low lumpy mound, wider than the pocket
  const r = (3.5 + 4.5 * smooth01(g * 2.2)) * u;
  const mound = blobPts(px - 0.5 * u, py - r * 0.25, { a: pw * 1.08 + r * 0.3, b: r, nTop: 2.0, nBot: 2.6, egg: 0.1, asym: 0.05, rot: -0.08, noise: 0.045, seed: 17 }, 40);
  p.poly(mound, GOO, 2 * u);
  p.arc(px - 3 * u, py - r * 0.3, pw * 0.55, r * 0.5, 205, 285, 1.6 * u, GOO_HI);
  // off the hem: a string stretching to the floor, drops, a puddle
  const s = smooth01((g - 0.5) / 0.4);
  if (s > 0) {
    // a short thin string off the hem with a bead on its end, then loose drops falling to a small puddle
    const x = px + 0.1 * pw, y1 = hem + (sole - hem) * 0.16 * s, str = curve([x, hem - 3 * u], [x + 2.2 * u, (hem + y1) / 2], [x + 0.5 * u, y1], 8);
    p.stroke(str, 3.6 * u, INK); p.stroke(str, 1.5 * u, GOO);
    p.ell(x + 0.5 * u, y1, 2.8 * u, 4 * u, GOO, 1.6 * u);
    for (const [dx2, o2] of [[0.1, 0], [0.75, 0.5]] as const) { // drops
      const t = (drip + o2) % 1, yy = y1 + 6 * u + (sole - 8 * u - y1) * t * t;
      p.ell(px + dx2 * pw, yy, 2.6 * u, 3.8 * u, GOO, 1.6 * u);
    }
    const pr = (4 + 9 * s) * u;
    p.ell(x + 2 * u, sole - 1 * u, pr, pr * 0.26, GOO, 1.8 * u);
    p.arc(x - 2 * u, sole - 2.2 * u, pr * 0.5, pr * 0.12, 200, 290, 1.4 * u, GOO_HI);
  }
  void HH;
};
/** a green banknote with no numerals: scroll border, an oval, two rosettes. (x, y) = centre, w = half width, a = angle */
export const billAt = (p: Pen, x: number, y: number, w: number, a = 0, ol = w * 0.11) => {
  const h = w * 0.48, R = (pts: P2[]) => rotPts(pts, a, x, y), deg = (a * 180) / Math.PI;
  p.poly(R(rrect(x - w, y - h, x + w, y + h, h * 0.18)), "#9ed488", ol);
  p.poly(R(rrect(x - w * 0.86, y - h * 0.72, x + w * 0.86, y + h * 0.72, h * 0.14)), null, ol * 0.55);
  p.ell(x, y, w * 0.3, h * 0.56, "#5fa95a", ol * 0.6, 0, 360, deg);
  p.ell(x, y, w * 0.16, h * 0.3, "#c9ecb6", 0, 0, 360, deg);
  for (const s of [-1, 1]) { const [rx, ry] = R([[x + s * w * 0.62, y]])[0]; p.ell(rx, ry, h * 0.24, h * 0.24, "#5fa95a", ol * 0.5); p.dot(rx, ry, h * 0.09, "#c9ecb6"); }
};
/** leather wallet held open like a book: open 0 (shut) .. 1 (gaping, bare lining, nothing in it) */
export const walletAt = (p: Pen, x: number, y: number, u: number, open: number) => {
  const k = clamp(open, 0, 1), w = 15 * u, h = 12 * u, L = "#7a4a2a";
  if (k < 0.15) { p.poly(rrect(x - w, y - h, x + w, y + h, 3 * u), L, 2.2 * u); p.stroke([[x - w + 3 * u, y - h + 4 * u], [x + w - 3 * u, y - h + 4 * u]], 1.4 * u, "#5a3018"); return; }
  for (const s of [-1, 1]) { // two flaps hinged on the centre, bare dark lining
    const tip = w * (0.5 + 1.1 * k);
    const fl: P2[] = [[x, y - h], [x + s * tip, y - h - 5 * u * k], [x + s * tip, y + h - 5 * u * k], [x, y + h]];
    p.poly(fl, L, 2.2 * u);
    p.poly([[x + s * 2 * u, y - h + 4 * u], [x + s * (tip - 3 * u), y - h - 5 * u * k + 4 * u], [x + s * (tip - 3 * u), y + h - 5 * u * k - 3 * u], [x + s * 2 * u, y + h - 3 * u]], "#2a1a14", 1.2 * u);
  }
  p.stroke([[x, y - h], [x, y + h]], 2 * u);
};
/** a red-and-white striped paper popcorn bag gripped by its folded top at (hx, hy), hanging below the fist.
 *  bulge 0..1 swells it; torn = burst open down one side with a few kernels left in it */
/** takeaway coffee: white paper cup, kraft sleeve, dark lid, held from below at (hx, hy) */
export const coffeeAt = (p: Pen, hx: number, hy: number, u: number) => {
  p.poly([[hx - 11 * u, hy - 34 * u], [hx + 11 * u, hy - 34 * u], [hx + 8 * u, hy + 2 * u], [hx - 8 * u, hy + 2 * u]], "#fbf8f1", 2 * u);
  p.poly([[hx - 10.2 * u, hy - 24 * u], [hx + 10.2 * u, hy - 24 * u], [hx + 9 * u, hy - 10 * u], [hx - 9 * u, hy - 10 * u]], "#c08a52", 1.6 * u);
  p.poly(rrect(hx - 13 * u, hy - 40 * u, hx + 13 * u, hy - 33 * u, 2.5 * u), "#3a2e34", 1.8 * u);
};
/** top of the head (hair, bun, cowlick) for a front drawing, design space: y, and dx = the head's visual centre
 *  relative to the card centre (the blob bulges ~4.5 % of its width toward the facing side). cast.ts hangs the
 *  balance tags here. */
export const crownOf = (o: Outfit, fo: FrontOpts, seed: number) => {
  const Bd = buildOf(o), H = headOf(o, seed, Bd.a, fo.facing ?? 0), HH = 2 * H.b;
  const torsoBot = fo.mode === "sit" ? 975 - (fo.dangle || 0.2) * HH : 975 - Bd.legs * HH;
  return { y: torsoBot - Bd.torso * HH - HH - (o.hairdo === "beehive" ? 0.62 * HH : o.hairdo === "flame" ? 0.42 * HH : o.hairdo === "swept" ? 0.35 * HH : o.hairdo === "afro" ? 0.24 * HH : o.hat === "beanie" && o.pom ? 0.3 * HH : o.bun ? 0.2 * HH : o.cowlick ? 0.2 * HH : o.hat === "police" ? 0.12 * HH : o.hairdo === "curls" ? 0.14 * HH : o.hairdo === "part" ? 0.06 * HH : 0), dx: (fo.facing ?? 0) * 0.09 * H.a };
};
const bagAt = (p: Pen, hx: number, hy: number, u: number, torn: boolean, bulge: number) => {
  const K = "#fbf4e2", RED = "#d8452e", b = clamp(bulge, 0, 1), w = (15 + 8 * b) * u, top = hy + 5 * u, bot = hy + (48 + 4 * b) * u;
  p.poly([[hx - 8 * u, hy - 9 * u], [hx + 1 * u, hy - 12 * u], [hx + 9 * u, hy - 8 * u], [hx + 6 * u, top], [hx - 6 * u, top]], K, 2 * u); // folded top above the fist
  const body: P2[] = torn
    ? [[hx - 6 * u, top], [hx + 6 * u, top], [hx + w, top + 12 * u], [hx + w + 7 * u, bot - 18 * u], [hx + w - 3 * u, bot - 11 * u], [hx + w + 4 * u, bot - 2 * u], [hx + 6 * u, bot - 8 * u], [hx + 1 * u, bot + 3 * u], [hx - 6 * u, bot - 6 * u], [hx - w - 2 * u, bot], [hx - w, top + 12 * u]]
    : [...curve([hx - 6 * u, top], [hx - w - 4 * u * b, (top + bot) / 2], [hx - w * 0.92, bot], 8), ...curve([hx + w * 0.92, bot], [hx + w + 4 * u * b, (top + bot) / 2], [hx + 6 * u, top], 8)];
  p.poly(body, K, 0);
  p.clip(body, () => { for (const k of [-0.62, 0, 0.62]) p.poly([[hx + k * 8 * u - 2 * u, top], [hx + k * 8 * u + 2 * u, top], [hx + k * w * 1.5 + 4 * u, bot + 4 * u], [hx + k * w * 1.5 - 4 * u, bot + 4 * u]], RED, 0); });
  p.poly(body, null, 2.4 * u);
  if (!torn && b > 0.3) for (const [dx, dy] of [[-8, 26], [7, 20], [0, 37]]) p.arc(hx + dx * u, top + dy * u, 5 * u, 4 * u, 200, 340, 1.6 * u); // kernels pushing the paper out
  if (torn) for (const [dx, dy, v] of [[-4, 38, 0], [8, 34, 1]]) kernelAt(p, hx + dx * u, top + dy * u, 6 * u, v);
};
/** the microwave's two-hand props, centre (cx, cy) between the hands */
const twoProp2 = (p: Pen, prop: Prop, cx: number, cy: number, u: number, X: { work: number; lit: number; page: number; hold: number }) => {
  if (prop === "box") { // cardboard moving box carried against the belly, flaps up
    p.poly([[cx - 40 * u, cy - 14 * u], [cx - 52 * u, cy - 30 * u], [cx - 34 * u, cy - 26 * u]], "#b98a52", 2 * u);
    p.poly([[cx + 40 * u, cy - 14 * u], [cx + 52 * u, cy - 30 * u], [cx + 34 * u, cy - 26 * u]], "#b98a52", 2 * u);
    p.poly(rrect(cx - 42 * u, cy - 16 * u, cx + 42 * u, cy + 30 * u, 2 * u), "#c99a62", 2.4 * u);
    p.stroke([[cx - 42 * u, cy - 4 * u], [cx + 42 * u, cy - 4 * u]], 1.4 * u, "#8a6238");
    p.poly(rrect(cx - 12 * u, cy + 6 * u, cx + 12 * u, cy + 18 * u, 1.5 * u), "#f4f1ea", 1.4 * u);
    return;
  }
  if (prop === "tube") { // radar tube: a finned copper block with a glass bulb on top and two pins
    const lit = clamp(X.lit, 0, 1), top = cy - 34 * u;
    for (const s of [-1, 1]) p.stroke([[cx + s * 9 * u, cy + 8 * u], [cx + s * 11 * u, cy + 18 * u]], 2.6 * u);
    p.poly(rrect(cx - 19 * u, cy - 12 * u, cx + 19 * u, cy + 9 * u, 3 * u), "#c9783a", 2.2 * u);
    for (const dy of [-6, -1, 4]) p.stroke([[cx - 23 * u, cy + dy * u], [cx + 23 * u, cy + dy * u]], 3.4 * u), p.stroke([[cx - 22 * u, cy + dy * u], [cx + 22 * u, cy + dy * u]], 1.5 * u, "#e9a560");
    const bulb = ellPts(cx, top + 12 * u, 13 * u, 15 * u);
    p.poly(bulb, mix("#cfe6ee", "#ffd76a", lit), 2.2 * u);
    p.stroke([[cx - 4 * u, top + 22 * u], [cx - 4 * u, top + 9 * u], [cx, top + 5 * u], [cx + 4 * u, top + 9 * u], [cx + 4 * u, top + 22 * u]], 1.8 * u, lit > 0.3 ? "#ff8a2c" : "#6b7a86");
    p.arc(cx - 4 * u, top + 8 * u, 7 * u, 8 * u, 200, 270, 1.8 * u, "#ffffff");
    if (lit > 0.3) for (let i = 0; i < 7; i++) { const a = rad(-180 + i * 30), r0 = 19 * u, r1 = (25 + 6 * lit) * u; p.stroke([[cx + r0 * Math.cos(a), top + 12 * u + r0 * Math.sin(a)], [cx + r1 * Math.cos(a), top + 12 * u + r1 * Math.sin(a)]], 2.4 * u, "#ffb347"); }
  } else if (prop === "book") { // a thick textbook held open toward the reader: we see the covers, the page block, a page turning
    const w = 44 * u, h = 30 * u, top = cy - h * 0.6, C = "#8f3a3a";
    p.poly([[cx - w, top + 4 * u], [cx, top - 3 * u], [cx + w, top + 4 * u], [cx + w, top + 9 * u], [cx, top + 3 * u], [cx - w, top + 9 * u]], "#f3ecd8", 1.8 * u); // page block along the top
    for (const s of [-1, 1]) {
      const cover: P2[] = [[cx, top + 3 * u], [cx + s * w, top + 9 * u], [cx + s * (w - 2 * u), top + h + 7 * u], [cx, top + h + 2 * u]];
      p.poly(cover, s > 0 ? C : shade(C, 0.86), 2.2 * u);
      p.poly([[cx + s * 10 * u, top + 12 * u], [cx + s * (w - 9 * u), top + 15 * u], [cx + s * (w - 10 * u), top + h - 1 * u], [cx + s * 10 * u, top + h - 4 * u]], null, 1.2 * u);
    }
    p.stroke([[cx, top + 3 * u], [cx, top + h + 2 * u]], 3 * u, "#5e2424");
    const k = clamp(X.page, 0, 1);
    if (k > 0.02 && k < 0.98) { // the turning leaf arcs over the top from the right hand to the left
      const a = Math.PI * k, tip: P2 = [cx + Math.cos(a) * w * 0.95, top + 1 * u - Math.sin(a) * 26 * u];
      const leaf = curve([cx, top], [cx + Math.cos(a) * w * 0.5, top - Math.sin(a) * 20 * u - 3 * u], tip, 8);
      p.poly([...leaf, [tip[0], tip[1] + 5 * u], [cx, top + 4 * u]], "#fffaf0", 1.6 * u);
    }
  } else if (prop === "spool") { // a big wooden thread spool carried on its side: two flanges, a wound body
    const w = 36 * u, r = 31 * u;
    p.ell(cx - w, cy, 8 * u, r, "#8a5c38", 2.2 * u);
    p.poly(rrect(cx - w, cy - r * 0.5, cx + w, cy + r * 0.5, 3 * u), "#e9dcb8", 2.2 * u);
    for (let i = -5; i <= 5; i++) p.stroke([[cx + i * 6 * u + 3 * u, cy - r * 0.47], [cx + i * 6 * u - 2 * u, cy + r * 0.47]], 1.3 * u, "#bfae82");
    p.ell(cx + w, cy, 8 * u, r, "#a8744a", 2.2 * u); p.ell(cx + w, cy, 2.6 * u, r * 0.3, "#5e3c26", 0);
    p.stroke([[cx + w - 4 * u, cy + r * 0.5], [cx + w + 2 * u, cy + r * 1.2], [cx + w - 3 * u, cy + r * 1.5]], 1.3 * u, "#e9dcb8"); // a loose end of thread
  } else if (prop === "notepad") { // pad in the screen-left hand, pencil scribbling in the right
    const px = cx - 22 * u, py = cy - 6 * u;
    p.poly(rotPts(rrect(px - 17 * u, py - 22 * u, px + 17 * u, py + 20 * u, 2 * u), rad(-10), px, py), "#fbf6e6", 2 * u);
    p.band(rotPts([[px - 15 * u, py - 21 * u], [px + 15 * u, py - 21 * u]], rad(-10), px, py), "#6b7a86", 4 * u, 1 * u);
    const n = Math.floor(X.work * 3) % 4; // scribbled lines pile up (no letters: plain wavy strokes)
    for (let i = 0; i <= n; i++) { const ly = py - 12 * u + i * 7 * u; p.stroke(rotPts([[px - 11 * u, ly], [px - 4 * u, ly - 1.5 * u], [px + 3 * u, ly + 1 * u], [px + 10 * u - (i === n ? 8 * u : 0), ly]], rad(-10), px, py), 1.5 * u, "#5a6a86"); }
    const j = 2.5 * u * Math.sin(Math.PI * 2 * X.work), hx = cx + 26 * u + j, hy = cy - 4 * u + Math.abs(j);
    p.band([[hx + 9 * u, hy - 20 * u], [hx - 12 * u, hy + 8 * u]], "#e8b84a", 3.6 * u, 1.3 * u, "round");
    p.dot(hx - 12 * u, hy + 8 * u, 2 * u);
  }
};
const lumaOf = (c: string) => { const n = parseInt(c.slice(1), 16); return 0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255); };
/** stick limb: dark single stroke for dark cloth; pale cloth (white shirts, sailor whites, bare skin) gets an ink rim so it
 *  reads against bright walls */
const limb = (p: Pen, pts: P2[], w: number, base: string, dark: string, u: number) => {
  if (RC) { p.stroke(pts, w * 0.8, INK); return; } // rick2: every limb is a plain ink stick (~4u), whatever the cloth
  if (lumaOf(base) > 165) { p.stroke(pts, w + 2.6 * u, INK); p.stroke(pts, w - 0.6 * u, mix(base, INK, 0.08)); }
  else p.stroke(pts, w, dark);
};

// ---------------- work props (stopwatch, swatch, roller, knitting), 2026-11-24 ----------------
/** silver stopwatch, centre (x, y), case radius r: loop and stem on top, white 30-minute dial (first 15 minutes tinted pink),
 *  numbers 30 / 5 / 10 ... 25, the hand swept round by dial 0..1 */
export const stopwatchAt = (p: Pen, x: number, y: number, r: number, dial: number, u: number) => {
  const SIL = "#c9d0d9", SIL_D = "#7c8592", loop = ellPts(x, y - 1.27 * r, 0.42 * r, 0.36 * r, 180, 360, 0, 20);
  p.stroke(loop, 0.17 * r + 2.6 * u); p.stroke(loop, 0.17 * r, SIL);
  p.poly(rrect(x - 0.14 * r, y - 1.2 * r, x + 0.14 * r, y - 0.9 * r, 0.05 * r), SIL, 1.4 * u);
  const cs = ellPts(x, y, r, r), [gx, gy] = p.P(x - 0.35 * r, y - 0.4 * r), gr = p.g.createRadialGradient(gx, gy, 0, gx, gy, 1.5 * r);
  gr.addColorStop(0, "#f4f6f9"); gr.addColorStop(0.55, SIL); gr.addColorStop(1, SIL_D);
  p.path(cs, true); p.g.fillStyle = gr; p.g.fill(); p.poly(cs, null, 2 * u);
  const dr = 0.8 * r, face = ellPts(x, y, dr, dr);
  p.poly(face, "#fbfbfd", 0);
  p.clip(face, () => p.poly([[x, y - dr], [x + dr, y - dr], [x + dr, y + dr], [x, y + dr]], "rgba(240,150,190,0.2)", 0));
  for (let i = 0; i < 60; i++) {
    const a = rad(-90 + i * 6), big = i % 10 === 0, r0 = dr * (big ? 0.8 : 0.88);
    p.stroke([[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * dr * 0.95, y + Math.sin(a) * dr * 0.95]], (big ? 0.9 : 0.5) * u, "#8d929c");
  }
  [30, 5, 10, 15, 20, 25].forEach((n, i) => { const a = rad(-90 + i * 60); textAt(p, String(n), x + Math.cos(a) * dr * 0.62, y + Math.sin(a) * dr * 0.62, 0.22 * r, i >= 1 && i <= 3 ? "#e0608e" : "#a3a8b2"); });
  const ha = rad(-90 + 360 * dial), [c, s] = [Math.cos(ha), Math.sin(ha)];
  p.stroke([[x - c * 0.14 * r, y - s * 0.14 * r], [x + c * 0.68 * r, y + s * 0.68 * r]], 0.06 * r, "#3a3442");
  p.dot(x, y, 0.085 * r, "#e0285a");
  p.poly(face, null, 1.2 * u);
  p.arc(x - 0.08 * r, y - 0.08 * r, 0.62 * r, 0.62 * r, 200, 245, 0.05 * r, "rgba(255,255,255,0.85)"); // glass glint
};
/** paint swatch card: white card, the colour chip on top, an optional label under it; centre (cx, cy), size w x h */
const swatchAt = (p: Pen, cx: number, cy: number, w: number, h: number, u: number, label = "") => {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, m = 0.06 * w;
  p.poly(rrect(x0, y0, x1, y1, 1.5 * u), "#f8f4f6", 1.6 * u);
  const sq = rrect(x0 + m, y0 + m, x1 - m, y0 + 0.76 * h, 0.8 * u);
  p.gradFill(sq, "#f3a4c7", "#eb86b5", rad(-90));
  p.poly([[x0 + m, y0 + m], [x1 - m, y0 + m], [x1 - m, y0 + m + 0.045 * h], [x0 + m, y0 + m + 0.045 * h]], "rgba(255,255,255,0.32)", 0);
  if (label) textAt(p, label, cx, y0 + 0.88 * h, 0.13 * h, "#2c2530");
};
/** paint roller on a long pole held at hand h, pole pointing along canvas angle a; the pole stops short of the card edge */
const rollerAt = (p: Pen, h: P2, a: number, HH: number, u: number) => {
  const d: P2 = [Math.cos(a), Math.sin(a)], lim = (v: number, lo: number, hi: number, dv: number) => (dv > 1e-6 ? (hi - v) / dv : dv < -1e-6 ? (lo - v) / dv : Infinity);
  const L = Math.min(1.55 * HH, lim(h[0], 55, 545, d[0]), lim(h[1], 55, 950, d[1]));
  const e: P2 = [h[0] + d[0] * L, h[1] + d[1] * L], b: P2 = [h[0] - d[0] * 16 * u, h[1] - d[1] * 16 * u], n: P2 = [-d[1], d[0]];
  p.band([b, e], "#a9b0ba", 3.2 * u, 1.3 * u, "round");
  p.band([b, [h[0] + d[0] * 9 * u, h[1] + d[1] * 9 * u]], "#2a2a33", 4.4 * u, 1 * u, "round"); // grip
  const c: P2 = [e[0] + d[0] * 5 * u, e[1] + d[1] * 5 * u], PAINT = "#d81b7a";
  p.band([[c[0] - n[0] * 14 * u, c[1] - n[1] * 14 * u], [c[0] + n[0] * 14 * u, c[1] + n[1] * 14 * u]], PAINT, 11 * u, 1.6 * u, "round");
  p.stroke([[c[0] - n[0] * 11 * u - d[0] * 2.5 * u, c[1] - n[1] * 11 * u - d[1] * 2.5 * u], [c[0] + n[0] * 11 * u - d[0] * 2.5 * u, c[1] + n[1] * 11 * u - d[1] * 2.5 * u]], 2 * u, mix(PAINT, "#ffffff", 0.35));
};
/** knitting at the chest (y = needle line): the scarf's first pink / white stripes hanging from the needles, then two yellow
 *  needles with pink ball ends crossing in the middle; work = jiggle phase. The long scarf is the set's prop */
const knitAt = (p: Pen, tcx: number, y: number, Ta: number, torsoBot: number, HH: number, u: number, work: number) => {
  const sw = 0.55 * Ta, sx = tcx + 0.1 * Ta, bot = torsoBot + 0.3 * HH, jig = 1.5 * u * Math.sin(Math.PI * 2 * work);
  const strip: P2[] = [[sx - sw / 2, y], [sx + sw / 2, y], [sx + sw / 2 + 2 * u, bot], [sx - sw / 2 + 2 * u, bot]];
  p.poly(strip, "#f7d4e3", 0);
  p.clip(strip, () => {
    for (let yy = y + 0.04 * HH; yy < bot; yy += 0.15 * HH) p.poly([[sx - sw, yy], [sx + sw, yy], [sx + sw, yy + 0.075 * HH], [sx - sw, yy + 0.075 * HH]], "#ea5c9e", 0);
    for (let yy = y + 2 * u; yy < bot; yy += 3 * u) { // knit rows: little v's
      const v: P2[] = []; for (let i = 0, xx = sx - sw; xx < sx + sw; i++, xx += 2.2 * u) v.push([xx, yy + (i % 2 ? 1.3 * u : 0)]);
      p.stroke(v, 0.7 * u, "rgba(120,30,70,0.25)");
    }
  });
  p.poly(strip, null, 1.4 * u);
  for (const s of [-1, 1]) {
    const a: P2 = [tcx + s * (1.5 * Ta + 6 * u), y + 3 * u + s * jig], b: P2 = [tcx - s * 0.2 * Ta, y - 4 * u + (s > 0 ? 2 * u : 0) - s * jig];
    p.band([a, b], "#f2d03c", 3 * u, 1.2 * u, "round");
    p.ell(a[0], a[1], 4.6 * u, 4.6 * u, "#ef6aa8", 1.2 * u);
  }
};
/** rick2 clothing marks, drawn clipped to the front torso: tank top (armholes, ribs, shorts band, shoulder anchors), guard
 *  uniform (placket, pocket flaps, chest star, belt with gold buckle), prisoner jumpsuit (number patch, pocket, placket, buttons),
 *  and the long striped tie */
const rcCloth = (p: Pen, o: Outfit, tcx: number, chin: number, torsoBot: number, Ta: number, HH: number, u: number, facing: number) => {
  const vx = tcx + 2 * u * facing, seam = shade(o.jacket, 0.72);
  if (o.tank) {
    for (let x = tcx - 1.1 * Ta; x <= tcx + 1.1 * Ta; x += 4.5 * u) p.stroke([[x, chin + 0.4 * HH], [x, torsoBot - 0.14 * HH]], 0.9 * u, mix(o.jacket, "#6e6a88", 0.35));
    for (const s of [-1, 1]) p.stroke(curve([tcx + s * 0.4 * Ta, chin - 0.12 * HH], [tcx + s * 0.62 * Ta, chin + 0.16 * HH], [tcx + s * 1.02 * Ta, chin + 0.34 * HH], 12), 1.5 * u, "#9a96aa");
    const sh: P2[] = [[tcx - 1.3 * Ta, torsoBot - 0.15 * HH], [tcx + 1.3 * Ta, torsoBot - 0.15 * HH], [tcx + 1.3 * Ta, torsoBot + 0.2 * HH], [tcx - 1.3 * Ta, torsoBot + 0.2 * HH]];
    p.poly(sh, o.pants, 0); p.stroke([[tcx - 1.3 * Ta, torsoBot - 0.15 * HH], [tcx + 1.3 * Ta, torsoBot - 0.15 * HH]], 1.8 * u);
  }
  if (o.tattoo) for (const s of [-1, 1]) {
    anchor(p, tcx + s * 0.62 * Ta, chin + 0.1 * HH, 10 * u, o.tattoo, 1.4 * u);
    if (s < 0) p.dot(tcx - 0.62 * Ta - 4 * u, chin + 0.07 * HH, 2 * u, "#d8283c"); // a red heart-dot beside the left anchor
  }
  if (o.badge && !o.tank) { // guard shirt
    p.stroke([[vx, chin - 0.05 * HH], [vx + u, torsoBot]], 1.5 * u, seam);
    for (const s of [-1, 1]) p.stroke([[tcx + s * 0.2 * Ta, chin + 0.24 * HH], [tcx + s * 0.72 * Ta, chin + 0.22 * HH]], 1.3 * u, seam);
    star(p, tcx - 0.45 * Ta, chin + 0.15 * HH, 4.8 * u, o.badge, 0.8 * u);
  }
  if (o.numTag) { // prisoner: placket seam, chest pocket (screen right), number patch (screen left)
    p.stroke([[vx + 2 * u, chin - 0.05 * HH], [vx + 3 * u, torsoBot]], 1.4 * u, seam);
    p.stroke([[tcx + 0.22 * Ta, chin + 0.1 * HH], [tcx + 0.22 * Ta, chin + 0.3 * HH], [tcx + 0.74 * Ta, chin + 0.3 * HH]], 1.3 * u, seam);
    p.stroke([[tcx + 0.2 * Ta, chin + 0.14 * HH], [tcx + 0.76 * Ta, chin + 0.14 * HH]], 1.3 * u, seam);
    const nx = tcx - 0.36 * Ta + 2 * u * facing, ny = chin + 0.34 * HH, w = 10 * u, h = 5 * u;
    p.poly(rotPts(rrect(nx - w, ny - h, nx + w, ny + h, 1 * u), rad(-3), nx, ny), "#f6f3ef", 1.1 * u);
    textAt(p, o.numTag, nx, ny, 7 * u, INK, rad(-3));
  }
  if (o.buttons && (o.numTag || o.badge)) for (let i = 0; i < 5; i++) {
    const y = chin + 0.1 * HH + i * ((torsoBot - chin - 0.2 * HH) / 4), bx = vx + (o.numTag ? 2.5 : 0) * u;
    p.dot(bx, y, 2.6 * u, INK); p.dot(bx, y, 1.8 * u, o.buttons);
  }
  if (o.waist) { // belt band near the bottom, gold buckle
    const y0 = torsoBot - 0.21 * HH, y1 = torsoBot - 0.12 * HH, by = (y0 + y1) / 2;
    p.poly([[tcx - 1.3 * Ta, y0], [tcx + 1.3 * Ta, y0], [tcx + 1.3 * Ta, y1], [tcx - 1.3 * Ta, y1]], o.waist, 0);
    p.poly(rrect(vx - 4.5 * u, by - 4 * u, vx + 4.5 * u, by + 4 * u, 1 * u), o.badge ?? "#e8c03a", 1 * u);
    p.poly(rrect(vx - 1.8 * u, by - 2 * u, vx + 1.8 * u, by + 2 * u, 0.6 * u), o.waist, 0);
  }
  if (o.tie && !o.vest) { // long tie from under the chin, widening, pointed, diagonal stripes rising to the right
    const ty = chin - 0.04 * HH, kb = chin + 0.08 * HH, tb = torsoBot - 0.17 * HH, kw = 0.17 * Ta, bw = 0.38 * Ta;
    const blade: P2[] = [[vx - kw * 0.8, kb], [vx + kw * 0.8, kb], [vx + bw, tb - 0.12 * HH], [vx, tb], [vx - bw, tb - 0.12 * HH]];
    p.poly(blade, o.tie, 0);
    if (o.tieStripe) p.clip(blade, () => { for (let i = 0; i < 6; i++) { const y = kb + 0.07 * HH + i * 0.12 * HH; p.stroke([[vx - bw, y + 0.04 * HH], [vx + bw, y - 0.05 * HH]], 2.6 * u, o.tieStripe!); } });
    p.poly(blade, null, 1.6 * u);
    p.poly([[vx - kw, ty], [vx + kw, ty], [vx + kw * 0.8, kb], [vx - kw * 0.8, kb]], shade(o.tie, 0.92), 1.6 * u);
  }
};
export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave, handUp = false, point = false, sackK = 1,
    light = DEF_LIGHT, facing = 0, seed = 1, germs = 0, germBig = 0, germWob = 0, shrug = false, sand = 0.4,
    pointY = 0, akimbo = false, pockets = false, reach = 0, bulge = 0, candy, goo = 0, drip = 0, gooHand = false, dangle = 0, bow = 0,
    work = 0, lit = 0, page = 0, hold = 0, open = 0, bills = 0, wristUp = 0 } = opts;
  INK = o.fable ? "#2f1f08" : INK0; RC = !!o.rick2;
  const Bd0 = buildOf(o), Bd = bow ? { ...Bd0, torso: Bd0.torso * (1 - 0.4 * bow), legs: Bd0.legs * (1 - 0.08 * bow) } : Bd0;
  const skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink), ps = point === -1 ? -1 : 1;
  const H = headOf(o, seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - (dangle || 0.2) * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = (o.rick2 ? 3.6 : 5) * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.sleeve ?? o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  const bare = mix(skin, "#c98a6a", 0.35);
  /** a leg: dark single stroke, or an inked light stroke for pale trousers; bare shins under shorts; a knee patch */
  const leg = (pts: P2[], side: number) => {
    limb(p, pts, legW, o.pants, legCol, u);
    const n = pts.length;
    if (o.shorts) limb(p, pts.slice(Math.floor(n * 0.45)), legW * 0.92, bare, bare, u);
    if (o.patch && side < 0) { const [x, y] = pts[Math.floor(n * 0.5)]; p.poly(rotPts(rrect(x - 5.5 * u, y - 6 * u, x + 5.5 * u, y + 6 * u, 1.5 * u), rad(12), x, y), o.patch, 1.5 * u); }
  };
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit" && dangle) { // on a seat: thighs come toward the lens (short), shins hang to the floor
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 27 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 24 * u, sole - 4 * u];
      leg([h, lerp2(h, k, 0.5), k, lerp2(k, f, 0.33), lerp2(k, f, 0.66), f], side);
      footStroke(p, [f[0] - side * 3 * u, f[1]], [f[0] + side * 13 * u, f[1] + 0.5 * u], footW, footCol);
    }
  } else if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      leg(curve([hx, hipY], k, [fx, fy]), side);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: o.rick2 ? 2.4 : 2.2, nBot: 2.6, egg: o.rick2 ? 0.02 : o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean; noDot?: boolean };
  const arms: Arm[] = [];
  const sitArm = (side: number) => arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  const hs = opts.hand ?? (facing === -1 ? -1 : 1), upright = mode !== "fall";
  let faceArm: P2 | null = null; // shoulder of the arm that holds a face prop (drawn with the head)
  /** y of the two-hand props' centre (notepad, tube, book, spool) */
  const twoY = prop === "tube" ? chin + (0.44 - 0.58 * hold) * HH : prop === "book" ? chin + 0.5 * HH : prop === "spool" ? torsoBot - 0.3 * HH : chin + 0.5 * HH;
  /** the tube shown off: it leaves the chest for a spot beside the head on the screen-right hand (never across the face) */
  const twoX = tcx + (prop === "tube" ? hold * (1.25 * T.a + 30 * u) : 0);
  if (upright && opts.flex && !prop) for (const side of [-1, 1]) { // strongman flex: upper arms out level, fists up beside the head
    const S = sh(side);
    arms.push({ pts: [S, [tcx + side * (T.a + 30 * u), S[1] - 0.04 * HH], [tcx + side * (T.a + 24 * u), hc - 0.05 * HH]], front: false });
  }
  else if (upright && shrug && !prop) for (const side of [-1, 1]) { // palms up: elbows tucked low, forearms out and up
    const S = sh(side); S[1] -= 5 * u;
    arms.push({ pts: [S, [tcx + side * (1.12 * T.a + 6 * u), S[1] + 0.42 * HH], [tcx + side * (1.25 * T.a + 30 * u), S[1] + 0.1 * HH]], front: false });
  }
  else if (upright && akimbo && !prop) for (const side of [-1, 1]) { // hands on hips, elbows out
    const S = sh(side);
    arms.push({ pts: [S, [tcx + side * (1.3 * T.a + 22 * u), S[1] + 0.46 * HH], [tcx + side * 0.86 * T.a, torsoBot - 0.24 * HH]], front: true });
  }
  else if (upright && pockets && !prop && !gooHand) for (const side of [-1, 1]) { // hands in the trouser pockets
    const S = sh(side);
    arms.push({ pts: [S, [tcx + side * (1.2 * T.a + 12 * u), S[1] + 0.52 * HH], [tcx + side * 0.78 * T.a, torsoBot + 0.02 * HH]], front: false, noDot: true });
  }
  else if (upright && gooHand) { // the pocket-side hand comes up, sticky
    const S = sh(1);
    arms.push({ pts: mode === "sit" ? hang(-1, 0) : hang(-1, 0), front: false });
    arms.push({ pts: [S, [tcx + 1.2 * T.a + 16 * u, S[1] + 0.44 * HH], [tcx + 1.05 * T.a + 20 * u, S[1] + 0.02 * HH]], front: true });
  }
  else if (upright && wristUp > 0 && !REACH.includes(prop)) { // forearm up across the chest, wrist toward the lens
    const S = sh(1), k = clamp(wristUp, 0, 1), low = hang(1, 0);
    arms.push({ pts: hang(-1, 0), front: false });
    arms.push({ pts: [S, lerp2(low[1], [tcx + 1.25 * T.a + 6 * u, S[1] + 0.5 * HH], k), lerp2(low[2], [tcx + 0.35 * T.a, S[1] + 0.3 * HH], k)], front: true });
  }
  else if (upright && REACH.includes(prop)) {
    const S = sh(1), k = clamp(reach, 0, 1), low = hang(1, 0);
    const e0: P2 = prop === "egg" ? [tcx + 1.2 * T.a + 12 * u, S[1] + 0.42 * HH] : low[1], h0: P2 = prop === "egg" ? [tcx + 1.12 * T.a + 22 * u, S[1] - 0.02 * HH] : low[2];
    const e1: P2 = [tcx + 1.35 * T.a + 16 * u, S[1] + 0.08 * HH + pointY * 0.4 * u], h1: P2 = [tcx + 1.9 * T.a + 26 * u, S[1] - 0.1 * HH + pointY * u];
    arms.push({ pts: hang(-1, 0), front: false });
    arms.push({ pts: [S, lerp2(e0, e1, k), lerp2(h0, h1, k)], front: true });
  }
  else if (upright && prop === "palm") { // the facing-side hand held out flat, palm up
    const S = sh(hs);
    arms.push({ pts: hang(-hs, 0), front: false });
    arms.push({ pts: [S, [tcx + hs * (1.15 * T.a + 8 * u), S[1] + 0.5 * HH], [tcx + hs * (1.3 * T.a + 22 * u), S[1] + 0.4 * HH]], front: true, noDot: true });
  }
  else if (upright && TWO.includes(prop)) for (const side of [-1, 1]) {
    const S = sh(side), el: P2 = [tcx + side * (prop === "sack" ? 70 * u : 1.15 * T.a + 10 * u), S[1] + 0.42 * HH];
    const jig = prop === "tube" ? 3 * u * Math.sin(two * work + (side > 0 ? 1.7 : 0)) : prop === "notepad" && side > 0 ? 2.5 * u * Math.sin(two * work) : 0;
    const hd: P2 = prop === "sack" ? [tcx + side * 48 * u, torsoBot - 0.18 * HH - 18 * u] : prop === "poster" ? [tcx + side * 58 * u, chin + 0.1 * HH + 24 * u]
      : prop === "tube" ? (side > 0 ? [twoX + (30 - 24 * hold) * u + jig, twoY + (8 + 6 * hold) * u - jig * 0.5] : lerp2([tcx - 30 * u + jig, twoY + 8 * u - jig * 0.5], hang(-1, 0)[2], hold)) : prop === "book" ? [tcx + side * 47 * u, twoY + 16 * u]
      : prop === "spool" ? [tcx + side * 46 * u, twoY + 4 * u] : prop === "notepad" ? [tcx + side * 26 * u + jig, twoY + (side > 0 ? -4 * u + Math.abs(jig) : 8 * u)]
      : [tcx + side * 40 * u, chin + 0.45 * HH + 8 * u];
    arms.push({ pts: [S, el, hd], front: true });
  }
  else if (upright && ONE.includes(prop)) {
    arms.push({ pts: hang(-hs, 0), front: false });
    const S = sh(hs), lad = prop === "ladle";
    const hd: P2 = [tcx + hs * (lad ? T.a + 10 * u : 0.55 * T.a), S[1] + (prop === "coin" ? 0.32 : prop === "banknotes" ? 0.42 : 0.5) * HH];
    arms.push({ pts: [S, [tcx + hs * (1.12 * T.a + (lad ? 14 : 6) * u), S[1] + 0.5 * HH], hd], front: true });
  }
  else if (upright && FACE2.includes(prop)) { arms.push({ pts: hang(-(facing || 1), 0), front: false }); faceArm = sh(facing || 1); }
  else if (upright && (prop === "stopwatch" || prop === "swatch" || prop === "roller")) { // work props: one working arm, the other hangs
    const s = prop === "swatch" ? opts.hand ?? -1 : prop === "roller" ? 1 : hs, S = sh(s);
    arms.push({ pts: mode === "sit" ? [sh(-s), [tcx - s * (1.1 * T.a + 6 * u), sh(-s)[1] + 0.4 * HH], [tcx - s * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]] : hang(-s, 0), front: false });
    const k = clamp(hold, 0, 1), hd: P2 = prop === "stopwatch" ? [300 + s * (H.a + 12 * u), hc + 0.55 * H.b]
      : prop === "swatch" ? [300 + s * (0.76 * W - 0.26 * W + 5 * u), hc + 0.3 * W] : lerp2([tcx + 0.6 * T.a, chin - 0.05 * HH], [tcx + 0.1 * T.a, chin + 0.45 * HH], k);
    const el: P2 = prop === "roller" ? [tcx + (1.15 * T.a + 14 * u), S[1] + (0.3 + 0.1 * k) * HH] : [tcx + s * (1.15 * T.a + (prop === "swatch" ? 26 : 16) * u), S[1] + 0.38 * HH];
    arms.push({ pts: [S, el, hd], front: true });
  }
  else if (upright && prop === "knit") for (const side of [-1, 1]) { // both hands at the chest working two needles
    const S = sh(side), jig = 2.5 * u * Math.sin(two * work + (side > 0 ? 1.7 : 0));
    arms.push({ pts: [S, [tcx + side * (T.a + 6 * u), S[1] + 0.42 * HH], [tcx + side * 0.5 * T.a + jig, chin + 0.5 * HH - Math.abs(jig) * 0.6]], front: true });
  }
  else if (mode === "sit" && !prop && !point && !handUp && wave === undefined) for (const side of [-1, 1]) sitArm(side); // seated point / handUp / wave fall through to the else
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    if (mode === "sit") sitArm(-1); else arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (point) {
      if (ps < 0) arms[arms.length - 1] = { pts: hang(1, 0), front: false }; // the other arm hangs; this one points left
      const S = sh(ps);
      arms.push({ pts: [S, [tcx + ps * (1.35 * T.a + 16 * u), S[1] + 0.04 * HH + pointY * 0.4 * u], [tcx + ps * (1.9 * T.a + 26 * u), S[1] - 0.04 * HH + pointY * u]], front: false });
    } else if (handUp) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.25 * T.a + 12 * u, S[1] - (o.rick2 ? 0.45 : 0.55) * HH], [tcx + 1.2 * T.a + 14 * u, S[1] - (o.rick2 ? 1.1 : 1.5) * HH]], front: false }); // rick2: long torso + legs, keep the hand on the card
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (CHEST.includes(prop)) {
      const S = sh(1), up = prop === "spray" ? 0.25 * HH : 0;
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH - up / 2], [tcx + 0.5 * T.a + (prop === "spray" ? 14 * u : 0), S[1] + 0.4 * HH - up]], front: true });
    } else if (prop === "hanky" || prop === "drink") {
      // hand up at the face; the hand + cloth / cup are drawn over the face (faceProp)
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.2 * T.a + 8 * u, S[1] + 0.25 * HH], [300 + 40 * u + (TURN + 1) * u * facing, hc + 66 * u]], front: true }); // faceProp draws the forearm on up
    } else if (prop === "suitcase") {
      arms.push({ pts: hang(1, 0), front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  const watchArm = o.watch && arms.length ? arms.reduce((m, a) => (a.pts[2][0] > m.pts[2][0] ? a : m), arms[0]) : null;
  const drawArm = (a: Arm, dot = true) => {
    const c = curve(a.pts[0], a.pts[1], a.pts[2]);
    limb(p, c, 5.2 * u, o.sleeve ?? o.jacket, armCol, u);
    if (a === watchArm) { // gold band + face just above the hand
      const [x0, y0] = c[8], [x1, y1] = c[9], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l;
      p.stroke([[x0 - nx * 7.5 * u, y0 - ny * 7.5 * u], [x0 + nx * 7.5 * u, y0 + ny * 7.5 * u]], 7.5 * u, INK);
      p.stroke([[x0 - nx * 6 * u, y0 - ny * 6 * u], [x0 + nx * 6 * u, y0 + ny * 6 * u]], 4.6 * u, o.watch!);
      p.ell(x0, y0, 5.6 * u, 5.6 * u, o.watch!, 1.8 * u); p.ell(x0, y0, 3.3 * u, 3.3 * u, "#fbf7ec", 0);
    }
    if (o.rolled) { // sleeves rolled to the elbow: bare forearm, a cuff line at the roll
      limb(p, c.slice(5), 4.6 * u, bare, bare, u);
      p.dot(c[5][0], c[5][1], 4.6 * u, INK); p.dot(c[5][0], c[5][1], 3.2 * u, mix(o.sleeve ?? o.jacket, INK, 0.12));
    }
    if (a.noDot) return;
    if (o.garters) { // sleeve garter across the upper arm
      const [x0, y0] = c[2], [x1, y1] = c[4], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, m = c[3];
      const g2: P2[] = [[m[0] - nx * 6 * u, m[1] - ny * 6 * u], [m[0] + nx * 6 * u, m[1] + ny * 6 * u]];
      p.stroke(g2, 5.4 * u, INK); p.stroke(g2, 3.2 * u, o.garters);
    }
    if (dot) p.dot(a.pts[2][0], a.pts[2][1], HANDR * u);
  };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    if (o.coat && mode !== "fall") { // lab coat: the skirt hangs below the torso to the knee, open down the front
      const y0 = torsoBot - 0.3 * HH, y1 = torsoBot + (mode === "sit" ? 0.12 : 0.62) * HH;
      const sk: P2[] = [[tcx - 0.9 * T.a, y0], [tcx + 0.9 * T.a, y0], [tcx + 1.0 * T.a, y1], [tcx + 3 * u, y1 - 3 * u], [tcx, y0 + 0.3 * HH], [tcx - 3 * u, y1 - 3 * u], [tcx - 1.0 * T.a, y1]];
      p.gradFill(sk, o.coat, mul(o.coat, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    }
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.braces && !o.rick) for (const s of [-1, 1]) p.band([[tcx + s * 0.46 * T.a, chin - 0.1 * HH], [tcx + s * 0.52 * T.a, torsoBot + 0.1 * HH]], o.braces, 4.6 * u, 1.5 * u);
      if (o.collar) { // sailor: a dark V collar with a knotted neckerchief
        const vb = chin + 0.5 * HH;
        for (const s of [-1, 1]) p.band([[tcx + s * 0.95 * T.a, chin - 0.12 * HH], [tcx, vb]], o.collar, 8 * u, 1.6 * u);
        if (o.neck) p.poly([[tcx - 6 * u, vb - 4 * u], [tcx + 6 * u, vb - 4 * u], [tcx + 9 * u, vb + 16 * u], [tcx, vb + 10 * u], [tcx - 9 * u, vb + 16 * u]], o.neck, 1.6 * u);
      }
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.vest && o.moto) { // open zip jacket over a crew tee: a tee strip down the middle, pointed collar, silver zips, flap pockets, a sheen
        const vt = chin - 0.3 * HH, bot = torsoBot + 0.3 * HH, vx = tcx + 2 * u * facing, g0 = 0.2 * T.a, g1 = 0.3 * T.a, zip = "#c9ccd4", lip = mix(o.vest, "#f2eee6", 0.16), gloss = mix(o.vest, "#ffffff", 0.42);
        p.arc(vx, chin + 0.01 * HH, 0.2 * T.a, 0.06 * HH, 10, 170, 2.6 * u, mix(o.jacket, "#f2eee6", 0.14)); // crew neck rib
        for (const s of [-1, 1]) {
          const panel: P2[] = [[tcx + s * 1.4 * T.a, vt], [vx + s * g0, vt], [vx + s * g1, bot], [tcx + s * 1.4 * T.a, bot]];
          p.gradFill(panel, o.vest, mul(o.vest, SH_CLOTH), light); p.poly(panel, null, 1.8 * u);
          p.stroke(curve([vx + s * 0.48 * T.a, chin + 0.2 * HH], [vx + s * 0.6 * T.a, chin + 0.5 * HH], [vx + s * 0.52 * T.a, torsoBot - 0.08 * HH], 10), 3 * u, mix(o.vest, "#ffffff", 0.26)); // leather sheen
          p.stroke(curve([vx + s * 0.78 * T.a, chin + 0.06 * HH], [vx + s * 1.02 * T.a, chin + 0.1 * HH], [vx + s * 1.18 * T.a, chin + 0.24 * HH], 8), 2.6 * u, gloss); // shoulder shine
          p.stroke([[vx + s * (g0 + 3.5 * u), chin + 0.1 * HH], [vx + s * (g1 + 3.5 * u), torsoBot + 0.05 * HH]], 1.8 * u, zip);
          const px = vx + s * 0.66 * T.a, py = chin + 0.32 * HH, pw = 0.22 * T.a;
          p.poly([[px - pw, py], [px + pw, py], [px + pw * 0.9, py + 0.08 * HH], [px, py + 0.11 * HH], [px - pw * 0.9, py + 0.08 * HH]], lip, 1.6 * u);
          p.dot(px, py + 0.075 * HH, 2.6 * u, INK); p.dot(px, py + 0.075 * HH, 1.7 * u, zip);
          const cl: P2[] = [[vx + s * 0.28 * T.a, chin - 0.12 * HH], [vx + s * 0.98 * T.a, chin - 0.04 * HH], [vx + s * (g0 + 0.12 * T.a), chin + 0.32 * HH], [vx + s * g0, chin + 0.05 * HH]];
          p.gradFill(cl, lip, mul(o.vest, SH_CLOTH), light); p.poly(cl, null, 1.8 * u);
        }
      } else if (o.vest) { // waistcoat: everything but a V at the neck, optional stripes, tie in the V
        const vb = chin + 0.42 * HH, vt = chin - 0.3 * HH, vx = tcx + 2 * u * facing;
        const vp: P2[] = [[tcx - 1.4 * T.a, vt], [vx - 0.3 * T.a, vt], [vx, vb], [vx + 0.3 * T.a, vt], [tcx + 1.4 * T.a, vt], [tcx + 1.4 * T.a, torsoBot + 0.3 * HH], [tcx - 1.4 * T.a, torsoBot + 0.3 * HH]];
        if (o.tie) p.poly([[vx - 4 * u, chin + 2 * u], [vx + 4 * u, chin + 2 * u], [vx + 6 * u, vb - 4 * u], [vx, vb + 6 * u], [vx - 6 * u, vb - 4 * u]], o.tie, 1.6 * u);
        p.gradFill(vp, o.vest, mul(o.vest, SH_CLOTH), light);
        if (o.stripes) p.clip(vp, () => { for (let i = -7; i <= 7; i++) p.stroke([[tcx + i * 8 * u, vt], [tcx + i * 8 * u, torsoBot + 0.3 * HH]], 2.6 * u, o.stripes!); });
        p.poly(vp, null, 1.8 * u);
        if (o.pocket) { // waistcoat pocket on the screen-right side (the side toward the magnetron)
          const [px, py] = pocketAt(tcx, chin, T.a, HH), pw = 0.27 * T.a, ph = 0.1 * HH;
          p.poly([[px - pw, py], [px + pw, py], [px + pw * 0.9, py + 2 * ph], [px - pw * 0.9, py + 2 * ph]], shade(o.vest, 0.9), 1.6 * u);
          p.stroke([[px - pw - u, py], [px + pw + u, py]], 2.6 * u);
        }
      }
      if (o.braces && o.rick) for (const s of [-1, 1]) { // braces over the vest, gold buckle near the waist
        const a: P2 = [tcx + s * 0.6 * T.a, chin - 0.1 * HH], b: P2 = [tcx + s * 0.64 * T.a, torsoBot + 0.1 * HH], k = lerp2(a, b, 0.78);
        p.band([a, b], o.braces, 5 * u, 1.5 * u);
        p.poly([[k[0] - 4 * u, k[1] - 4 * u], [k[0] + 4 * u, k[1] - 4 * u], [k[0] + 4 * u, k[1] + 4 * u], [k[0] - 4 * u, k[1] + 4 * u]], "#e2b84a", 1.4 * u);
      }
      if (o.bowtie) {
        const bx = tcx + 2 * u * facing, by = chin + 6.5 * u;
        for (const s of [-1, 1]) p.poly([[bx, by], [bx + s * 13 * u, by - 7 * u], [bx + s * 13 * u, by + 7 * u]], o.bowtie, 1.6 * u);
        p.dot(bx, by, 3.6 * u, INK); p.dot(bx, by, 2.4 * u, shade(o.bowtie, 0.8));
      }
      if (o.neck && !o.collar) { // knotted neckerchief (chef)
        const bx = tcx + 2 * u * facing, by = chin + 3 * u;
        const nk: P2[] = [[bx - 15 * u, by - 3 * u], [bx + 15 * u, by - 3 * u], [bx + 7 * u, by + 7 * u], [bx + 10 * u, by + 19 * u], [bx, by + 12 * u], [bx - 8 * u, by + 18 * u], [bx - 6 * u, by + 7 * u]];
        p.poly(nk, o.neck, 1.6 * u);
        if (o.neckDots) p.clip(nk, () => { for (const [dx, dy] of [[-9, 0], [0, 1], [9, 0], [-3, 7], [5, 8], [1, 14], [8, 14]]) p.dot(bx + dx * u, by + dy * u, 1.5 * u, o.neckDots); });
      }
      if (o.hat === "hood" || o.hoodie) { // hoodie: kangaroo pocket + light drawstrings
        const py = torsoBot - 0.42 * HH;
        p.poly([[tcx - 0.5 * T.a, py], [tcx + 0.5 * T.a, py], [tcx + 0.72 * T.a, torsoBot - 0.04 * HH], [tcx - 0.72 * T.a, torsoBot - 0.04 * HH]], shade(o.jacket, 0.88), 1.8 * u);
        for (const sd of [-1, 1]) { p.stroke([[tcx + sd * 9 * u, chin - 0.02 * HH], [tcx + sd * 10 * u, chin + 0.28 * HH]], 2.2 * u, "#f2eee6"); p.dot(tcx + sd * 10 * u, chin + 0.29 * HH, 2.2 * u, "#f2eee6"); }
      }
      if (o.lanyard) { // work lanyard: a strap round the neck down to a badge on the chest
        const by = chin + 0.5 * HH, bx = tcx - 0.28 * T.a;
        for (const sd of [-1, 1]) p.band([[tcx + sd * 0.42 * T.a, chin - 0.06 * HH], [bx + sd * 3 * u, by - 10 * u]], o.lanyard, 3.4 * u, 1.2 * u);
        p.poly(rrect(bx - 11 * u, by - 10 * u, bx + 11 * u, by + 16 * u, 2.5 * u), "#f6f4ee", 1.8 * u);
        p.poly(rrect(bx - 8 * u, by - 6 * u, bx + 8 * u, by + 2 * u, 1.5 * u), "#4c86b8", 0);
        p.stroke([[bx - 7 * u, by + 9 * u], [bx + 7 * u, by + 9 * u]], 1.6 * u, "#8a8f9a");
      }
      if (o.rick2) rcCloth(p, o, tcx, chin, torsoBot, T.a, HH, u, facing);
      for (let i = 0; i < (o.hat === "hood" || o.hoodie || o.moto || o.rick2 ? 0 : 4); i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        for (const bx of o.dbl ? [tcx - 0.34 * T.a, tcx + 0.34 * T.a] : [tcx + 2 * u * facing]) {
          if (o.bowtie && i === 0) continue;
          p.dot(bx, y, 2.2 * u + 0.8 * u, INK); p.dot(bx, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
        }
      }
    });
    if (o.apron) { // bib apron over the torso and down to the thighs
      const top = chin + 0.16 * HH, waist = torsoBot - 0.42 * HH, bot = torsoBot + 0.45 * HH;
      const ap: P2[] = [[tcx - 0.42 * T.a, top], [tcx + 0.42 * T.a, top], [tcx + 0.5 * T.a, waist], [tcx + 0.98 * T.a, waist + 0.1 * HH], [tcx + 0.92 * T.a, bot],
        [tcx - 0.92 * T.a, bot], [tcx - 0.98 * T.a, waist + 0.1 * HH], [tcx - 0.5 * T.a, waist]];
      for (const sd of [-1, 1]) p.stroke([[tcx + sd * 0.38 * T.a, top + 2 * u], [tcx + sd * 0.22 * T.a, chin - 0.05 * HH]], 2.6 * u, "#d8d0c2");
      p.gradFill(ap, o.apron, mul(o.apron, SH_CLOTH), light);
      p.poly(ap, null, 2.2 * u);
      p.poly(rrect(tcx - 0.42 * T.a, waist + 0.22 * HH, tcx + 0.42 * T.a, waist + 0.42 * HH, 2 * u), null, 1.4 * u);
      p.dot(tcx - 0.3 * T.a, waist + 6 * u, 2 * u, "#d8d0c2");
    }
    if (o.headphones) { // resting round the neck: a band under the chin, a cup on each collarbone
      const band = curve([tcx - 0.55 * T.a, chin + 0.02 * HH], [tcx, chin + 0.2 * HH], [tcx + 0.55 * T.a, chin + 0.02 * HH], 12);
      p.stroke(band, 6.4 * u, INK); p.stroke(band, 3.6 * u, "#2c2a34");
      for (const sd of [-1, 1]) p.ell(tcx + sd * 0.55 * T.a, chin + 0.04 * HH, 9 * u, 12 * u, o.headphones, 2.2 * u, 0, 360, sd * 20);
    }
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick, o.rick2 ? 0.2 : 0.45);
    if (o.pocket && (candy !== undefined || goo > 0)) pocketGoo(p, pocketAt(tcx, chin, T.a, HH), 0.27 * T.a, u, HH, torsoBot, sole, candy, goo, drip);
  }
  // in front of the body: hands holding props
  const work1 = arms.find((a) => a.front);
  if (upright && work1 && prop === "swatch") { const s = opts.hand ?? -1; swatchAt(p, 300 + s * 0.76 * W, hc - 0.03 * W, 0.52 * W, 0.68 * W, u, opts.swatchText); }
  if (upright && work1 && prop === "roller") rollerAt(p, work1.pts[2], rad(-105 - 95 * clamp(hold, 0, 1)), HH, u);
  for (const a of arms) if (a.front && !TWO.includes(prop) && prop !== "knit") {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "stopwatch") { const r = 0.17 * W; stopwatchAt(p, hx, hy - 0.85 * r, r, opts.dial ?? 0, u); p.dot(hx, hy, HANDR * u); }
    else if (prop === "cup") {
      p.poly([[hx - 11 * u, hy - 16 * u], [hx + 11 * u, hy - 16 * u], [hx + 9 * u, hy + 6 * u], [hx - 9 * u, hy + 6 * u]], "#9aa3ab", 2 * u);
      p.ell(hx, hy - 16 * u, 11 * u, 3.5 * u, "#6b5a36", 1.6 * u);
      cupGerms(p, hx, hy - 16 * u, u, germs, germBig, germWob);
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "curtain") {
      const c = "#e7e1f0", pts: P2[] = [[hx - 26 * u, hy - 6 * u], [hx + 26 * u, hy - 6 * u]];
      for (let i = 0; i <= 8; i++) pts.push([hx + 26 * u - i * 6.5 * u, hy + 0.9 * HH + (i % 2 ? 7 : -3) * u]);
      p.poly(pts, c, 2.2 * u);
      for (const dx of [-14, 2, 18]) p.stroke([[hx + dx * u, hy + 0.3 * HH], [hx + dx * u, hy + 0.8 * HH]], 1.4 * u, "#c9c1d8");
      for (const [dx, dy] of [[-18, 1.05], [6, 1.12], [20, 1.0]]) p.ell(hx + dx * u, hy + dy * HH, 3 * u, 4.5 * u, "#8fc4e8", 1.2 * u);
      p.dot(hx, hy - 6 * u, HANDR * u);
    } else if (prop === "plans") {
      p.band([[hx - 40 * u, hy + 4 * u], [hx + 40 * u, hy - 6 * u]], "#5b86c4", 13 * u, 2 * u, "round");
      p.ell(hx + 40 * u, hy - 6 * u, 4 * u, 6.5 * u, "#e9e2cf", 1.6 * u, 0, 360, -8);
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "spray") {
      p.poly([[hx - 8 * u, hy - 26 * u], [hx + 8 * u, hy - 26 * u], [hx + 8 * u, hy + 8 * u], [hx - 8 * u, hy + 8 * u]], "#3e8c94", 2 * u); // teal: a pink can vanished on the cook's pink scarf
      p.poly([[hx - 4 * u, hy - 34 * u], [hx + 6 * u, hy - 34 * u], [hx + 6 * u, hy - 26 * u], [hx - 4 * u, hy - 26 * u]], "#f4f1ea", 1.6 * u);
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "suitcase") {
      p.poly([[hx - 26 * u, hy + 4 * u], [hx + 26 * u, hy + 4 * u], [hx + 26 * u, hy + 40 * u], [hx - 26 * u, hy + 40 * u]], "#8a5a34", 2.4 * u);
      p.stroke([[hx - 26 * u, hy + 22 * u], [hx + 26 * u, hy + 22 * u]], 1.4 * u);
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "wallet") {
      walletAt(p, hx, hy - 4 * u, u, open);
      p.dot(hx, hy + 8 * u, HANDR * u);
    } else if (prop === "bills") {
      for (const k of [0, 1]) billAt(p, hx + hs * (4 + 6 * k) * u, hy - 20 * u, 15 * u, rad(hs * (-14 + 24 * k)));
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "coffee") {
      coffeeAt(p, hx, hy, u);
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "phone") { // held up, screen to the lens
      p.poly(rrect(hx - 10 * u, hy - 36 * u, hx + 10 * u, hy + 2 * u, 3.5 * u), "#26232c", 2 * u);
      p.poly(rrect(hx - 7 * u, hy - 32 * u, hx + 7 * u, hy - 3 * u, 2 * u), "#9fd4f0", 0);
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "card") {
      p.poly(rrect(hx - 2 * u, hy - 15 * u, hx + 22 * u, hy + 1 * u, 2.5 * u), "#2f6fb0", 2 * u);
      p.stroke([[hx + 1 * u, hy - 10 * u], [hx + 19 * u, hy - 10 * u]], 2.6 * u, "#e8c45a");
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "bag" || prop === "bagTorn") {
      bagAt(p, hx, hy, u, prop === "bagTorn", bulge);
      p.dot(hx, hy, HANDR * u);
    } else if (prop === "egg") {
      p.ell(hx + 1 * u, hy - 15 * u, 8.5 * u, 11 * u, "#fbf3e2", 2.2 * u);
      p.arc(hx - 1 * u, hy - 17 * u, 5 * u, 7 * u, 190, 260, 1.8 * u, "#ffffff");
      p.dot(hx - 3 * u, hy - 3 * u, 4.6 * u); p.dot(hx + 5 * u, hy - 3 * u, 4.6 * u); // finger and thumb pinch it from below
    } else if (prop === "palm") {
      const s = hs; // flat mitten hand, palm up, thumb on the near edge
      const hand: P2[] = [[hx - s * 6 * u, hy - 4 * u], [hx + s * 20 * u, hy - 5 * u], [hx + s * 25 * u, hy - 1 * u], [hx + s * 20 * u, hy + 4 * u], [hx - s * 6 * u, hy + 4 * u]];
      p.poly(hand, skin, 2.2 * u);
      p.stroke([[hx - s * 2 * u, hy - 4 * u], [hx + s * 3 * u, hy - 10 * u]], 4.4 * u, INK); p.stroke([[hx - s * 2 * u, hy - 4 * u], [hx + s * 3 * u, hy - 10 * u]], 2 * u, skin);
      for (let k = 0; k < Math.min(2, bills); k++) billAt(p, hx + s * (11 + 3 * k) * u, hy - (7 + 5 * k) * u, 17 * u, rad(s * (-8 + 15 * k)));
    } else if (ONE.includes(prop)) {
      heldProp(p, prop, hx, hy, u, hs, sand);
      p.dot(hx, hy, HANDR * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, HANDR * u);
    }
  }
  if (prop === "knit" && upright) { // arms, then the needles and the scarf's first stripes, then the hands gripping the needles
    for (const a of arms) drawArm(a, false);
    knitAt(p, tcx, chin + 0.5 * HH, T.a, torsoBot, HH, u, work);
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], HANDR * u);
  }
  if (gooHand && upright) { // melted chocolate on the lifted fingers, strings stretching back down to the pocket
    const [hx, hy] = arms[arms.length - 1].pts[2], [px, py] = pocketAt(tcx, chin, T.a, HH);
    for (const dx of [-5, 2, 8]) { const c2 = curve([hx + dx * u, hy + 2 * u], [(hx + px) / 2 + dx * 1.6 * u, (hy + py) / 2 + 9 * u], [px + dx * 0.6 * u, py + 2 * u], 10); p.stroke(c2, 3.2 * u, INK); p.stroke(c2, 1.6 * u, GOO); }
    p.ell(hx + 1 * u, hy + 1 * u, 9 * u, 8 * u, GOO, 2 * u);
    for (const [dx, l] of [[-6, 9], [1, 14], [7, 7]]) { p.stroke([[hx + dx * u, hy + 4 * u], [hx + dx * u, hy + (6 + l) * u]], 5.4 * u, INK); p.stroke([[hx + dx * u, hy + 4 * u], [hx + dx * u, hy + (6 + l) * u]], 3 * u, GOO); }
    p.arc(hx - 1 * u, hy - 1 * u, 5 * u, 4 * u, 200, 290, 1.6 * u, GOO_HI);
  }
  if (TWO.includes(prop) && upright && prop !== "sack" && prop !== "poster" && prop !== "loaf") { // microwave two-hand props
    for (const a of arms) drawArm(a, false);
    twoProp2(p, prop, twoX, twoY, u, { work, lit, page, hold });
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], HANDR * u);
  } else if (TWO.includes(prop) && upright) { // arms, then the prop once, then the gripping hands on top
    for (const a of arms) drawArm(a, false);
    twoProp(p, prop, tcx, prop === "sack" ? torsoBot - 0.18 * HH : prop === "poster" ? chin + 0.1 * HH : chin + 0.45 * HH, u * sackK, light);
    if (prop === "sack") for (const a of arms) p.stroke(curve(a.pts[1], lerp2(a.pts[1], a.pts[2], 0.5), a.pts[2]), 5.2 * u, armCol); // hugging forearms over the sack
    for (const a of arms) p.dot(a.pts[2][0], a.pts[2][1], HANDR * u);
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, HANDR * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  headFront(p, o, H, 300, hc, light, facing, seed, expr, look, lid, { lookY: opts.lookY, nod: opts.nod, mess: opts.mess, kernel: opts.kernel, puff: opts.puff, fume: opts.fume, sweat: opts.sweat, rage: opts.rage });
  if (faceArm) faceTool(p, prop, o, faceArm, facing || 1, hc, u, armCol, tcx, T.a, chin, HH, expr, lid, look, skin);
  if (prop === "hanky" || prop === "drink") faceProp(p, prop, armCol, 300 + (TURN + 1) * u * facing, hc, u, germs, germWob);
  p.rot = null; INK = INK0; RC = false;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push" | "run"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
  /** push mode: walk (march legs driven by phase) instead of a fixed braced stance, e.g. behind a wheelbarrow */
  walk?: boolean;
  /** a paper bag in the near hand (the errand boy) */
  carry?: "bag";
  /** extra forward lean in degrees (storming off) */
  lean?: number;
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  INK = o.fable ? "#2f1f08" : INK0; RC = !!o.rick2;
  const Bd = buildOf(o), skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headOf(o, seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = (o.rick2 ? 3.6 : 5) * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march" || (mode === "push" && opts.walk)) {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
    if (mode === "push") lean = 14 * pose + 2 * Math.cos(2 * two * phase);
  } else if (mode === "run") {
    // run: each foot planted 32 % of the cycle, so both feet are off the ground twice per cycle (.32-.5, .82-1);
    // heel kicks up behind early in the swing; hip lowest mid-stance, highest mid-flight; ~10 deg forward lean
    const S = 520 * stride, L = legLen, SF = 0.32, reach = 0.3 * S;
    const ft = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < SF) { const sg = c / SF; return { x: reach - 2 * reach * sg, h: 0, stance: true, s: sg }; }
      const sg = (c - SF) / (1 - SF);
      return { x: -reach + 2 * reach * (sg - Math.sin(2 * Math.PI * sg) / (2 * Math.PI)), h: 0.55 * L * Math.sin(Math.PI * sg) ** 0.8 * (1 - 0.25 * sg), stance: false, s: sg };
    };
    const nL = ft(0), fL = ft(0.5), st = nL.stance ? nL : fL.stance ? fL : null;
    const hEnd = Math.sqrt(Math.max(1, (0.985 * L) ** 2 - reach * reach));
    if (st) hipY = ankY - (hEnd - 0.03 * L * Math.sin(Math.PI * st.s));
    else { const c = (((phase % 0.5) + 0.5) % 0.5), fl = clamp((c - SF) / (0.5 - SF), 0, 1); hipY = ankY - (hEnd + 0.1 * L * Math.sin(Math.PI * fl)); }
    for (const [Lg, nr] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + Lg.x, ankY - Lg.h], pitch: Lg.stance ? 0 : rad(50 * Math.sin(Math.PI * Lg.s) * (1 - 1.4 * Lg.s)), near: nr });
    lean = 14 + 1.5 * Math.cos(2 * two * phase);
    nearFwd = clamp(nL.x / reach, -1, 1);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  lean += opts.lean ?? 0;
  const bareS = mix(skin, "#c98a6a", 0.35);
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    limb(p, [hp0, knee, L.ank], 5.8 * u, L.near ? o.pants : shade(o.pants, 0.86), L.near ? nearCol : farCol, u);
    if (o.shorts) limb(p, [lerp2(hp0, knee, 0.85), knee, L.ank], 5.2 * u, L.near ? bareS : shade(bareS, 0.9), bareS, u);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W * (o.bodyW ?? 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sleeve = o.sleeve ?? o.jacket, body = o.vest ?? o.dress ?? o.jacket; // the dress, as the front view draws it (Pearl's side was orange)
  const armCol = mix(sleeve, INK, 0.5), farArm = mix(sleeve, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  const bentArm = (ang: number): [P2, P2, P2] => { // pumping arm, elbow ~85 deg
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.48, S[1] + Math.cos(ang) * aLen * 0.48], a2 = ang + rad(85);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.42, e[1] + Math.cos(a2) * aLen * 0.42]];
  };
  if (mode === "run") { near = bentArm(-rad(50) * nearFwd); far = bentArm(rad(50) * nearFwd); }
  else if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (far) { limb(p, curve(far[0], far[1], far[2]), 5.2 * u, shade(sleeve, 0.86), farArm, u); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, body, mul(body, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (o.moto && o.vest) {
      p.poly([[tcx + 0.86 * T.a, chin - 0.3 * HH], [tcx + 1.5 * T.a, chin - 0.3 * HH], [tcx + 1.5 * T.a, torsoBot + 0.3 * HH], [tcx + 0.92 * T.a, torsoBot + 0.3 * HH]], o.jacket, 1.8 * u);
      p.stroke([[tcx + 0.8 * T.a, chin + 0.1 * HH], [tcx + 0.86 * T.a, torsoBot + 0.05 * HH]], 1.8 * u, "#c9ccd4");
      p.poly([[tcx + 0.2 * T.a, chin - 0.1 * HH], [tcx + 0.9 * T.a, chin - 0.06 * HH], [tcx + 0.7 * T.a, chin + 0.3 * HH], [tcx + 0.35 * T.a, chin + 0.08 * HH]], mix(o.vest, "#f2eee6", 0.16), 1.8 * u);
    }
    if (!o.dress && o.hat !== "hood" && !o.moto && (!o.rick2 || o.buttons)) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick, o.rick2 ? 0.2 : 0.45);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.apron) p.clip(tp, () => p.poly([[tcx + 0.1 * T.a, chin + 0.2 * HH], [tcx + 1.4 * T.a, chin + 0.2 * HH], [tcx + 1.4 * T.a, torsoBot + 0.3 * HH], [tcx - 0.1 * T.a, torsoBot + 0.3 * HH]], o.apron!, 1.8 * u));
  if (o.apron) p.inkRing(tp, ow, thick);
  { const c = curve(near[0], near[1], near[2]); limb(p, c, 5.2 * u, sleeve, armCol, u); if (o.rolled) limb(p, c.slice(5), 4.6 * u, bareS, bareS, u); }
  if (opts.carry === "bag") bagAt(p, near[2][0], near[2][1], u, false, 0.5);
  p.dot(near[2][0], near[2][1], 5.5 * u);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  maskBand(p, o, hp, hx, hc, u, 1, true, skin);
  if (o.hat === "hood") hoodRing(p, o, H, hx, hc, light, ow, 1, true);
  else hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  hairdoOn(p, o, H, hx, hc, light, true);
  if (o.ears) { const ex = hx - 0.34 * H.a, ey = hc + 0.1 * H.b; p.ell(ex, ey, 0.17 * H.a, 0.24 * H.b, skin, ow * 0.85); p.arc(ex, ey, 0.08 * H.a, 0.13 * H.b, 120, 240, 1.6 * u, mul(skin, [0.8, 0.7, 0.7])); }
  if (o.beard) { // side beard: the jaw below the cheek, from the ear to the chin
    const lo = hp.filter(([x, y]) => y > hc + 0.15 * H.b && x > hx - 0.35 * H.a).map(([x, y]) => [hx + (x - hx) * 1.05, hc + (y - hc) * 1.06] as P2);
    lo.sort((a2, b2) => a2[0] - b2[0]);
    const bd: P2[] = [...lo, [hx + 0.62 * H.a, hc + 0.32 * H.b], [hx + 0.25 * H.a, hc + 0.42 * H.b], [hx - 0.1 * H.a, hc + 0.1 * H.b]];
    p.shadedFill(bd, o.beard, mul(o.beard, SH_FELT), light, H.a, 0.35); p.poly(bd, null, ow * 0.85);
  }
  const brim = !!o.hat && !["hair", "bonnet", "cap", "hood", "visor"].includes(o.hat);
  EYE_RING = o.eyes === "ring";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout", o.whiskers);
  EYE_RING = false;
  if (o.freckles) for (const [dx, dy] of [[22, 10], [28, 14], [33, 9]] as const) p.dot(hx + dx * u, hc + dy * u, 1.6 * u, mul(skin, [0.72, 0.55, 0.45]));
  if (o.nose === "bulb") p.ell(hx + 47 * u, hc + 6 * u, 9 * u, 7 * u, mix(skin, "#d86a5a", 0.45), 2.4 * u);
  if (o.specs) { // one lens in profile plus the arm back to the ear
    const ex = hx + 29 * u, sc = o.specCol ?? INK;
    const thin = o.specs === "rect", rim: P2[] = thin ? rrect(ex - 10 * u, hc - 7 * u, ex + 10 * u, hc + 6.5 * u, 2.5 * u)
      : o.specs === "square" ? rrect(ex - 11 * u, hc - 10 * u, ex + 11 * u, hc + 10 * u, 3 * u)
      : [[ex - 11 * u, hc - 6 * u], [ex + 4 * u, hc - 8 * u], [ex + 14 * u, hc - 13 * u], [ex + 11 * u, hc + 5 * u], [ex, hc + 9 * u], [ex - 9 * u, hc + 6 * u]];
    if (!thin) p.poly(rim, null, 6 * u);
    p.g.strokeStyle = sc; p.path(rim, true); p.g.lineWidth = (thin ? 2 : 3.6) * u; p.g.lineJoin = "round"; p.g.stroke();
    p.stroke([[ex - (thin ? 10 : 11) * u, hc - 3 * u], [hx - 22 * u, hc - 6 * u]], (thin ? 1.8 : 3.2) * u, sc);
  }
  if (o.pearls) for (let i = 0; i <= 6; i++) p.ell(hx - 10 * u + i * 8 * u, hc + 1.02 * H.b - (i > 3 ? (i - 3) * 2 : 0) * u, 4 * u, 4 * u, "#f8f4ea", 1.3 * u);
  p.rot = null; INK = INK0; RC = false;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230, disc = true) => {
  const c = 250, e = 1 - (1 - t) ** 3, rb = disc ? r0 * 0.5 : r0; // disc = false: rays start at r0 (around a ring, not spokes)
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    const w = disc ? 0.18 : 0.07;
    p.poly([[c + rb * Math.cos(a + w), c + rb * Math.sin(a + w)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + rb * Math.cos(a - w), c + rb * Math.sin(a - w)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (disc && t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};


// ---------------- Great Stink effects ----------------
/** a curling wisp of stink (soft card): green-yellow ribbon, t = 0..1 life */
export const fxStink = (p: Pen, seed: number, t: number) => {
  const g = p.g, a = Math.min(1, t * 4) * Math.min(1, (1 - t) * 3);
  g.save();
  for (let i = 0; i < 9; i++) {
    const v = i / 8, x = 200 + 70 * Math.sin(v * 5 + seed * 2.1 + t * 5) * (0.3 + v), y = 540 - v * 470, r = 46 + 40 * v;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(178,190,96,${0.55 * a * (1 - 0.5 * v)})`); gr.addColorStop(0.6, `rgba(150,168,80,${0.3 * a * (1 - 0.5 * v)})`); gr.addColorStop(1, "rgba(150,168,80,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  g.restore();
};
/** the cholera critter: a lumpy green blob with angry brows and little feet; mood 0 sneaky, 1 popped (burst) */
export const fxGerm = (p: Pen, wob: number, pop = 0) => {
  if (pop > 0) { fxBurst(p, pop, "#c6e070", 9, 30, 230); return; }
  const pts: P2[] = [];
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, r = 150 + 18 * Math.sin(a * 5 + wob * 6) + 10 * Math.sin(a * 3 - wob * 4); pts.push([250 + Math.cos(a) * r, 250 + Math.sin(a) * r * 0.86]); }
  for (const s of [-1, 1]) p.stroke([[250 + s * 70, 360], [250 + s * 95, 430 + 10 * Math.sin(wob * 9 + s)]], 14);
  p.poly(pts, "#84b83a", 12);
  p.ell(215, 205, 60, 46, "#9ccc4e", 0);
  for (const s of [-1, 1]) {
    p.ell(250 + s * 52, 240, 26, 30, "#ffffff", 8); p.dot(250 + s * 46, 248, 11);
    p.stroke([[250 + s * 92, 196], [250 + s * 22, 216]], 13);
  }
  p.stroke([[205, 312], [232, 300], [262, 312], [292, 300]], 9);
};
/** the stink cloud ("miasma"): a green-grey cloud with a face; mood 0 nasty, 1 innocent */
export const fxMiasma = (p: Pen, mood: number) => {
  const blobs: [number, number, number][] = [[250, 300, 150], [130, 330, 95], [380, 320, 105], [190, 220, 100], [320, 215, 95]];
  for (const [x, y, r] of blobs) p.ell(x, y, r, r * 0.85, null, 18);
  for (const [x, y, r] of blobs) p.ell(x, y, r, r * 0.85, "#a9b58a", 0);
  p.ell(220, 250, 120, 60, "#c3cda6", 0);
  for (const s of [-1, 1]) {
    if (mood > 0.5) p.arc(250 + s * 55, 300, 22, 16, 200, 340, 9);
    else { p.ell(250 + s * 55, 300, 20, 22, "#ffffff", 7); p.dot(250 + s * 50, 306, 9); p.stroke([[250 + s * 88, 262], [250 + s * 25, 280]], 11); }
  }
  if (mood > 0.5) p.arc(250, 355, 34, 18, 20, 160, 8); else p.stroke([[214, 372], [238, 360], [262, 372], [286, 360]], 9);
};
/** splash ring where an outfall stream hits the water (560x140 card), t = 0..1 loop */
export const fxSludge = (p: Pen, t: number) => {
  const ph = t * Math.PI * 2;
  for (let k = 0; k < 8; k++) p.ell(60 + k * 63, 80 + 9 * Math.sin(k * 2 + ph * 2), 40 - Math.abs(k - 3.5) * 4, 20, k % 2 ? "#8a7a48" : "#a6965e", 7);
};
/** a flat patch of floating scum on the water */
export const fxScum = (p: Pen, seed: number) => {
  const pts: P2[] = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = 0.8 + 0.18 * Math.sin(a * 4 + seed) + 0.1 * Math.sin(a * 7 + seed * 3); pts.push([256 + Math.cos(a) * 220 * r, 256 + Math.sin(a) * 200 * r]); }
  p.poly(pts, "#57502c", 0);
  for (let i = 0; i < 6; i++) p.ell(160 + 40 * i, 200 + 30 * Math.sin(i * 2 + seed), 22, 12, "#7b7240", 0);
};
/** a bubble rising and popping, t = 0..1 */
export const fxBubble = (p: Pen, t: number) => {
  if (t < 0.7) { const r = 40 + 70 * (t / 0.7); p.ell(150, 220 - r, r, r * 0.9, "#7d7244", 8); p.arc(150 - r * 0.35, 220 - r * 1.3, r * 0.3, r * 0.2, 200, 300, 6, "#c8c08a"); }
  else { const u = (t - 0.7) / 0.3; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.ell(150 + Math.cos(a) * 110 * u, 150 + Math.sin(a) * 90 * u, 14 * (1 - u) + 4, 14 * (1 - u) + 4, "#a6995c", 4); } }
};
export const fxBucket = (p: Pen) => {
  p.poly([[60, 60], [240, 60], [215, 280], [85, 280]], "#8d949c", 10);
  p.ell(150, 60, 90, 22, "#dbe9f2", 9);
  for (const [x, y] of [[120, 52], [175, 64], [150, 46]]) p.ell(x, y, 12, 8, "#ffffff", 4);
  p.arc(150, 70, 100, 90, 200, 340, 7);
};
/** spray mist puff, t = 0..1 */
export const fxMist = (p: Pen, t: number) => {
  const g = p.g; g.save(); g.globalAlpha = 0.75 * (1 - t);
  for (let i = 0; i < 9; i++) { const a = -0.5 + (i / 8) * 1.0; g.fillStyle = "#fbe7f0"; g.beginPath(); g.arc(60 + Math.cos(a) * 300 * t + 40, 150 + Math.sin(a) * 180 * t, 24 + 50 * t, 0, 7); g.fill(); }
  g.restore();
};
/** warm lantern glow (soft) */
export const fxGlow = (p: Pen) => {
  const g = p.g, gr = g.createRadialGradient(128, 128, 4, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,214,140,.9)"); gr.addColorStop(0.25, "rgba(255,180,90,.35)"); gr.addColorStop(1, "rgba(255,160,80,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
};
export const fxLamp = (p: Pen) => {
  p.poly([[70, 60], [130, 60], [140, 190], [60, 190]], "#ffd98a", 9);
  p.poly([[60, 40], [140, 40], [120, 60], [80, 60]], "#3d3a40", 8);
  p.poly([[55, 190], [145, 190], [140, 210], [60, 210]], "#3d3a40", 8);
};
/** rubber duck, side view facing screen-left */
export const fxDuck = (p: Pen) => {
  p.ell(260, 300, 170, 110, "#ffd23a", 14);
  p.ell(150, 170, 92, 88, "#ffd23a", 14);
  p.poly([[70, 168], [8, 190], [70, 206]], "#f08a2c", 10);
  p.dot(140, 150, 14);
  p.arc(270, 280, 90, 50, 200, 320, 12, "#e5b21f");
};


// ---------------- heist effects (unlit cards, transparent background, no text) ----------------
const smooth01 = (x: number) => { const v = clamp(x, 0, 1); return v * v * (3 - 2 * v); };
/** thick coin on a 300 x 300 canvas (centre 150, 150; 150, 182 with a hat). spin 0..1 turns it edge-on at .5 and back to
 *  face-on at 1 (the rim band stays, so it never vanishes). hat = a tiny bowler on top: "some coins have a boss" */
export const fxCoin = (p: Pen, kind: CoinKind, spin: number, hat = false) => {
  const [face, rim, hi] = COIN[kind], g = p.g, R = hat ? 104 : 118, cy = hat ? 182 : 150;
  const c = Math.cos(Math.PI * spin), cs = Math.max(0.06, Math.abs(c)), d = 10 + 24 * Math.abs(Math.sin(Math.PI * spin));
  const fx = 150 + d / 2, bx = 150 - d / 2;
  p.ell(bx, cy, R * cs, R, rim, 8);
  p.poly([[bx, cy - R], [fx, cy - R], [fx, cy + R], [bx, cy + R]], rim, 0);
  p.stroke([[bx, cy - R], [fx, cy - R]], 8); p.stroke([[bx, cy + R], [fx, cy + R]], 8);
  for (let k = 1; k < 6; k++) { const x = bx + (d * k) / 6; if (d > 18) p.stroke([[x, cy - R + 14], [x, cy + R - 14]], 2.5, mul(rim, [0.8, 0.8, 0.8])); }
  g.save(); g.translate(fx, cy); g.scale(cs, 1);
  const q = new Pen(g);
  q.ell(0, 0, R, R, rim, 8);
  q.ell(0, 0, R * 0.8, R * 0.8, face, 0);
  q.ell(0, 0, R * 0.8, R * 0.8, null, 3);
  emblem(q, kind, 0, 0, R * 0.46, rim);
  q.arc(0, 0, R * 0.64, R * 0.64, 200, 250, 9, hi);
  if (hat) bowler(q, 0, -R * 0.88, R * 0.44, 6, -10, DEF_LIGHT);
  g.restore();
};
/** chunky padlock on a 300 x 380 canvas: the shackle hovers open, slams shut at t ~.5 (impact ticks), then frost
 *  crystals and icicles spread over it to t = 1 */
export const fxPadlock = (p: Pen, t: number) => {
  const lift = 62 * (1 - smooth01((t - 0.38) / 0.12)), fr = smooth01((t - 0.52) / 0.4);
  const steel = mix("#6c7a92", "#bfe2ff", 0.45 * fr);
  const sh: P2[] = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI + (i / 20) * Math.PI; sh.push([150 + 58 * Math.cos(a), 120 - lift + 62 * Math.sin(a)]); }
  p.line([[92, 200], [92, 120 - lift], ...sh, [208, 120 - lift], [208, lift > 4 ? 150 - lift : 200]], "#aeb8c6", 22);
  p.poly(rrect(52, 168, 248, 348, 28), steel, 10);
  p.poly(rrect(74, 186, 226, 330, 18), mix(steel, "#ffffff", 0.18), 0);
  p.ell(150, 238, 17, 17, INK, 0); p.poly([[140, 244], [160, 244], [166, 292], [134, 292]], INK, 0);
  if (t > 0.49 && t < 0.64) for (const a of [-150, -120, -60, -30]) {
    const b = rad(a), r0 = 120 + 30 * (t - 0.49) / 0.15;
    p.stroke([[150 + r0 * Math.cos(b), 160 + r0 * Math.sin(b) * 0.8], [150 + (r0 + 34) * Math.cos(b), 160 + (r0 + 34) * Math.sin(b) * 0.8]], 9);
  }
  if (fr > 0.01) {
    p.arc(150, 176, 92, 10, 180, 360, 7 * fr + 1, "#eefaff"); // frost crust on the shoulders
    for (let i = 0; i < 6; i++) { // icicles
      const x = 76 + i * 30, l = (14 + 16 * rnd(3, i)) * fr;
      p.poly([[x - 6, 340], [x + 6, 340], [x + 1, 342 + l], [x - 1, 342 + l]], "#eefaff", 2.5);
    }
    const flakes: [number, number, number][] = [[96, 210, 0], [204, 300, 0.2], [118, 312, 0.35], [196, 206, 0.5], [60, 270, 0.6], [240, 250, 0.75]];
    for (const [x, y, d0] of flakes) {
      const k = smooth01((fr - d0) / 0.3); if (k <= 0) continue;
      const r = 22 * k;
      for (let j = 0; j < 3; j++) { const a = rad(j * 60 + 15); const seg: P2[] = [[x - r * Math.cos(a), y - r * Math.sin(a)], [x + r * Math.cos(a), y + r * Math.sin(a)]]; p.stroke(seg, 9); p.stroke(seg, 4.5, "#eefaff"); }
    }
  }
};
/** pocket stopwatch on a 300 x 360 canvas: loop + crown on top, tick marks (no numbers), red hand sweeping one turn over t */
export const fxWatch = (p: Pen, t: number) => {
  p.ell(150, 40, 22, 20, null, 9);
  p.poly(rrect(134, 56, 166, 86, 6), "#d9a441", 7);
  p.poly(rrect(218, 92, 244, 112, 5), "#d9a441", 6);
  p.ell(150, 210, 122, 122, "#e8b84a", 10);
  p.ell(150, 210, 100, 100, "#fbf7ec", 6);
  for (let i = 0; i < 12; i++) { const a = rad(i * 30 - 90), r0 = i % 3 ? 84 : 76; p.stroke([[150 + r0 * Math.cos(a), 210 + r0 * Math.sin(a)], [150 + 92 * Math.cos(a), 210 + 92 * Math.sin(a)]], i % 3 ? 4 : 7); }
  const a = rad(-90 + 360 * t);
  p.line([[150 - 14 * Math.cos(a), 210 - 14 * Math.sin(a)], [150 + 80 * Math.cos(a), 210 + 80 * Math.sin(a)]], "#d23a3a", 7, true);
  p.dot(150, 210, 11);
};
/** pink piggy-bank wallet (facing right) on a 420 x 320 canvas, coin slot on top; shake 0..1 = one decaying rattle
 *  (rest at 0 and 1) */
export const fxPiggy = (p: Pen, shake: number) => {
  const PK = "#f6a6bf", PD = "#e57f9f";
  p.rot = [rad(9 * Math.sin(shake * Math.PI * 6) * (1 - shake)), 210, 280];
  for (const x of [120, 170, 255, 300]) p.poly(rrect(x - 17, 230, x + 17, 290, 9), x === 170 || x === 300 ? PD : PK, 8);
  p.stroke([[66, 168], [40, 150], [44, 128], [62, 136], [52, 156]], 7);
  for (const [x, dx] of [[245, -1], [292, 1]] as const) p.poly([[x - 26, 92], [x + 18, 80], [x + 6 * dx, 40]], PD, 8);
  p.ell(205, 180, 150, 102, PK, 10);
  p.arc(170, 150, 90, 58, 205, 255, 12, "#fbd0dd");
  p.ell(352, 190, 30, 38, PD, 8);
  p.dot(345, 178, 6); p.dot(345, 202, 6);
  p.dot(298, 150, 10);
  p.poly(rrect(170, 82, 236, 96, 7), INK, 0);
  p.rot = null;
};
/** glitter: 9 bright pastel 4-point sparkles on a 400 x 400 canvas twinkling with t (loops seamlessly every 1) */
export const fxGlitter = (p: Pen, seed: number, t: number) => {
  for (let i = 0; i < 9; i++) {
    const x = 60 + 280 * rnd(seed, i * 3), y = 60 + 280 * rnd(seed, i * 3 + 1), r = 22 + 34 * rnd(seed, i * 3 + 2);
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(Math.PI * (2 * t + rnd(seed, i + 40))));
    sparkle(p, x, y, r * tw, GLIT[i % 3], 0);
    sparkle(p, x, y, r * tw * 0.42, "#ffffff", 0);
  }
};
/** coin heap on a 600 x 400 canvas, BOTTOM-CENTRE anchored at (300, 392); size 0..1 scales its width and height */
export const fxPile = (p: Pen, size: number) => {
  const s = Math.max(0.15, Math.min(1, size)), w = 280 * s, h = 330 * s, by = 392, r = 22 + 10 * s;
  const mound: P2[] = [];
  for (let i = 0; i <= 32; i++) { const a = Math.PI + (i / 32) * Math.PI; mound.push([300 + w * Math.cos(a), by + h * Math.sin(a) * (0.92 + 0.08 * Math.sin(i * 2.7))]); }
  p.poly(mound, "#e7ae2e", 9);
  p.clip(mound, () => {
    const rows = Math.ceil(h / (r * 0.62));
    for (let j = rows; j >= 0; j--) {
      const y = by - j * r * 0.62;
      for (let i = -12; i <= 12; i++) {
        const x = 300 + i * r * 1.5 + (j % 2) * r * 0.75 + (rnd(j, i) - 0.5) * r * 0.5;
        if (((x - 300) / w) ** 2 + ((by - y) / h) ** 2 < 1.05) coinFlat(p, x, y, r, 3);
      }
    }
  });
  p.poly(mound, null, 9);
};
/** soft rising steam wisp on a 300 x 500 canvas (use as a soft card); t = 0..1 life */
export const fxSteam = (p: Pen, seed: number, t: number) => {
  const g = p.g, a = Math.min(1, t * 4) * Math.min(1, (1 - t) * 3);
  for (let i = 0; i < 9; i++) {
    const v = i / 8, x = 150 + 45 * Math.sin(v * 5 + seed * 2.1 + t * 5) * (0.3 + v), y = 470 - v * 400 - 40 * t, r = 34 + 34 * v;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,250,244,${(0.6 * a * (1 - 0.6 * v)).toFixed(3)})`); gr.addColorStop(1, "rgba(255,250,244,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
};
/** alarm: two rings of short red rays radiating out of the centre of a 400 x 400 canvas; t = 0..1 loops */
export const fxAlarm = (p: Pen, t: number) => {
  for (let k = 0; k < 2; k++) {
    const v = (t + k * 0.5) % 1, r0 = 70 + 100 * v, r1 = r0 + 26 + 30 * (1 - v);
    for (let i = 0; i < 8; i++) { const a = rad(i * 45 + 22.5 * k); p.line([[200 + r0 * Math.cos(a), 200 + r0 * Math.sin(a)], [200 + r1 * Math.cos(a), 200 + r1 * Math.sin(a)]], "#ff5a3c", 6 + 10 * (1 - v)); }
  }
};
/** three sweat drops flying off up-and-out (place beside a head) on a 220 x 220 canvas; t = 0..1 one burst */
export const fxSweat = (p: Pen, t: number) => {
  for (const [deg, k] of [[-150, 1], [-105, 0.8], [-40, 0.9]] as const) {
    const a = rad(deg), d = 26 + 70 * t * k, x = 110 + Math.cos(a) * d, y = 140 + Math.sin(a) * d + 50 * t * t, r = 15 * (1 - 0.35 * t);
    const back = a + Math.PI, tip: P2 = [x + Math.cos(back) * r * 2, y + Math.sin(back) * r * 2], pts: P2[] = [tip];
    for (let i = 0; i <= 12; i++) { const b = back + Math.PI / 2 + (i / 12) * Math.PI; pts.push([x + Math.cos(b) * r, y + Math.sin(b) * r]); }
    p.poly(pts, "#9fd4ff", 5);
  }
};
/** dizzy stars circling (420 x 210 canvas) */
export const fxSpin = (p: Pen, t: number) => fxStars(p, t);

// ---------------- microwave effects (unlit cards, transparent background, no text) ----------------
/** one popcorn kernel on a 200 x 200 canvas; v = shape variant */
export const fxKernel = (p: Pen, v: number) => kernelAt(p, 100, 100, 62, v, 11);
/** popcorn heaped on the floor, 700 x 300 canvas, BOTTOM-CENTRE anchored (350, 290); n = how many kernels (grows) */
export const fxPopPile = (p: Pen, n: number) => {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, 3), b = rnd(i, 5), row = Math.floor(i / 9);
    const x = 350 + (a - 0.5) * (600 - row * 90), y = 262 - row * 34 - b * 16;
    kernelAt(p, x, y, 30 + 8 * b, i % 5, 6);
  }
};
/** flying egg bits on a 200 x 200 canvas: 0 yolk, 1 white splat, 2 shell shard, 3 shell cap */
export const fxEggBit = (p: Pen, kind: number) => {
  if (kind === 0) { p.ell(100, 104, 62, 56, "#ffb92e", 11); p.arc(92, 94, 34, 30, 200, 280, 10, "#ffe08a"); }
  else if (kind === 1) {
    const pts: P2[] = []; // a gob of white with a tail, no yolk (a ring of lobes round a yolk reads as a daisy)
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, r = 50 + 16 * Math.sin(a * 2 + 0.6) + 9 * Math.sin(a * 3 + 2) + 34 * Math.max(0, Math.cos(a - 2.4)) ** 4; pts.push([108 + Math.cos(a) * r, 96 + Math.sin(a) * r * 0.8]); }
    p.poly(pts, "#fdfcf4", 10); p.arc(100, 88, 26, 20, 200, 280, 8, "#e4e2d6");
  } else if (kind === 2) p.poly([[40, 60], [120, 30], [170, 96], [128, 120], [146, 160], [70, 168], [88, 118]], "#f6ead2", 10);
  else {
    const sh: P2[] = [];
    for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; sh.push([100 + Math.cos(a) * 78, 120 + Math.sin(a) * 82]); }
    for (let i = 0; i <= 6; i++) sh.push([178 - i * 26, 120 + (i % 2 ? 26 : 0)]);
    p.poly(sh, "#f6ead2", 10); p.arc(72, 84, 26, 22, 200, 280, 8, "#ffffff");
  }
};
/** a water drop with a face on a 360 x 400 canvas. mood 0 calm (smiling), 1 shaking (wobbling outline, worried, motion
 *  ticks), 2 frantic (ghost copies either side, eyes screwed shut, mouth wide). w = wobble frame 0..7 */
export const fxDrop = (p: Pen, mood: number, w: number) => {
  const cx = 180, cy = 235, R = 100, ph = (w / 8) * Math.PI * 2, B = "#7cc4f4", L = "#c4e8ff";
  const shape = (dx: number, k: number): P2[] => {
    const pts: P2[] = [];
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2 - Math.PI / 2, wob = mood ? 1 + 0.05 * mood * Math.sin(a * 3 + ph) : 1;
      const tip = Math.max(0, Math.cos(a + Math.PI / 2)) ** 6; // pulled up into a point at the top
      const r = R * k * wob, sk = mood ? 10 * mood * Math.sin(ph) * (0.5 - 0.5 * Math.sin(a)) : 0;
      pts.push([cx + dx + Math.cos(a) * r * (1 - 0.55 * tip) + sk, cy + Math.sin(a) * r * (1 + 0.75 * tip)]);
    }
    return pts;
  };
  if (mood >= 2) { const s = w % 2 ? 1 : -1; p.poly(shape(s * 74, 0.96), L, 4); p.poly(shape(s * 40, 0.98), "#a4d8fa", 4); } // it was just over there: two after-images on one side
  if (mood >= 1) for (const s of [-1, 1]) for (const [dy, r] of [[-50, 26], [10, 34], [70, 26]]) // motion ticks
    p.arc(cx + s * (R + 26 + (mood >= 2 ? 52 : 0)), cy + dy, r * 0.45, r, s > 0 ? -55 : 125, s > 0 ? 55 : 235, 9);
  const sp = shape(0, 1);
  p.poly(sp, B, 11);
  p.clip(sp, () => { p.ell(cx - 34, cy - 40, 30, 46, L, 0, 0, 360, 24); p.ell(cx + 10, cy + 96, 110, 40, "#5aa9e6", 0); });
  p.poly(sp, null, 11);
  const ey = cy + 4, sk = mood ? 10 * mood * Math.sin(ph) * 0.4 : 0;
  for (const s of [-1, 1]) {
    const x = cx + s * 30 + sk;
    if (mood === 0) p.ell(x, ey, 9, 13, INK, 0);
    else if (mood === 1) { p.ell(x, ey, 19, 19, WHITE, 6); p.dot(x + 4 * Math.sin(ph), ey + 3, 7); p.stroke([[x - s * 20, ey - 34], [x + s * 14, ey - 26]], 7); }
    else p.stroke([[x + s * 15, ey - 13], [x - s * 13, ey], [x + s * 15, ey + 13]], 9);
  }
  if (mood === 0) p.arc(cx, ey + 24, 24, 14, 20, 160, 9);
  else if (mood === 1) { const m: P2[] = []; for (let i = 0; i <= 10; i++) m.push([cx - 26 + i * 5.2 + sk, ey + 40 + 5 * Math.sin(i * 1.4 + ph)]); p.stroke(m, 8); }
  else { p.ell(cx + sk, ey + 46, 22, 26, MOUTH, 8); p.ell(cx + sk, ey + 58, 12, 9, TONGUE, 0); }
};
/** one cartoon hand on the pen: mitten of four fingers + thumb, shirt cuff and sleeve; wrist at (x, y), pointing up,
 *  s = +1 thumb on the left, a = tilt (rad) */
const bigHand = (p: Pen, x: number, y: number, s: number, a: number, skin: string, sleeve: string) => {
  const M = (pts: P2[]) => rotPts(pts.map(([px, py]) => [x + s * px, y + py] as P2), a * s, x, y);
  p.poly(M([[-96, 70], [96, 70], [112, 900], [-112, 900]]), sleeve, 12);
  p.poly(M([[-92, -4], [92, -4], [96, 78], [-96, 78]]), "#fbf8f0", 12);
  const th = [...curve([-78, -110], [-128, -150], [-146, -232], 8), ...curve([-146, -232], [-128, -276], [-102, -240], 6), ...curve([-102, -240], [-92, -226], [-82, -236], 4)];
  const hand: P2[] = [[-72, 0], ...th, [-84, -420], ...curve([-84, -420], [-62, -490], [0, -500], 6), ...curve([0, -500], [66, -492], [84, -420], 6), [80, -120], [72, 0]];
  p.poly(M(hand), skin, 13);
  for (const fx of [-42, 0, 42]) p.stroke(M([[fx, -486 + Math.abs(fx) * 0.3], [fx, -330]]), 7);
  p.stroke(M([[-60, -150], [-20, -110]]), 6);
};
/** two big hands rubbing together on a 900 x 1500 canvas (the sleeves run off the bottom): ph = rub loop 0..1 (the hands slide past each other),
 *  rub = motion arcs on, warm 0..1 = palms flush red-orange and heat ticks spring off them */
export const fxHands = (p: Pen, ph: number, rub: boolean, warm: number) => {
  const d = rub ? 62 * Math.sin(ph * Math.PI * 2) : 0, w = clamp(warm, 0, 1);
  const skinA = mix("#f2c9a4", "#ff8f5a", 0.75 * w), skinB = mix(SKIN, "#ffa066", 0.7 * w);
  bigHand(p, 404, 720 + d, 1, -0.1, skinA, "#5a6f96");
  bigHand(p, 496, 720 - d, -1, -0.1, skinB, "#5a6f96");
  if (rub) for (const s of [-1, 1]) for (const [dy, r] of [[-250, 70], [-110, 90], [20, 70]]) // motion arcs outside each hand
    p.arc(450 + s * 300, 520 + dy, r * 0.4, r, s > 0 ? -60 : 120, s > 0 ? 60 : 240, 11);
  if (w > 0.05) for (let i = 0; i < 9; i++) { // heat ticks fanning off the fingertips
    const a = rad(-160 + i * 17.5), r0 = 330, r1 = 330 + 60 * w + 14 * Math.sin(ph * 12 + i);
    p.line([[450 + r0 * Math.cos(a), 470 + r0 * Math.sin(a)], [450 + r1 * Math.cos(a), 470 + r1 * Math.sin(a)]], "#ff7a2c", 9);
  }
};
/** three heat squiggles rising on a 300 x 400 canvas; t = loop 0..1 */
export const fxHeat = (p: Pen, t: number, col = "#ff7a2c") => {
  for (let k = 0; k < 3; k++) {
    const x = 70 + k * 80, y0 = 360 - ((t + k * 0.33) % 1) * 120, pts: P2[] = [];
    for (let i = 0; i <= 14; i++) pts.push([x + 18 * Math.sin(i * 0.9 + t * 6.28 + k), y0 - i * 15]);
    p.line(pts, col, 9);
  }
};
/** a thick closed textbook lying flat, spine to the left: 300 x 110 canvas */
export const fxTome = (p: Pen) => {
  p.poly([[14, 12], [286, 12], [286, 98], [14, 98]], "#b8433c", 9);
  p.poly([[40, 26], [286, 26], [286, 84], [40, 84]], "#f3ead2", 5);
  for (const y of [44, 56, 68]) p.stroke([[52, y], [280, y]], 3, "#cbbf9f");
};
/** the chef's toque on its own (thrown): 300 x 400 canvas */
export const fxToque = (p: Pen) => {
  const C = "#fbf8f2";
  for (const [x, y, r] of [[92, 100, 62], [208, 100, 62], [150, 78, 74]] as const) p.ell(x, y, r + 10, r * 0.82 + 10, INK, 0);
  p.poly([[62, 300], [238, 300], [262, 96], [38, 96]], C, 12);
  for (const [x, y, r] of [[92, 100, 62], [208, 100, 62], [150, 78, 74]] as const) p.ell(x, y, r, r * 0.82, C, 0);
  for (const dx of [-46, 0, 46]) p.stroke([[150 + dx * 1.15, 140], [150 + dx, 286]], 5, "#d8d0c2");
  p.poly([[52, 290], [248, 290], [252, 350], [48, 350]], "#ece6da", 11);
};
/** one banknote on a 400 x 220 canvas (no numerals) */
export const fxBill = (p: Pen) => billAt(p, 200, 110, 176, 0, 11);
/** a banded bundle of banknotes seen from the front on a 400 x 200 canvas */
export const fxBundle = (p: Pen) => {
  p.poly(rrect(24, 60, 376, 184, 10), "#7fbf70", 11);
  for (const y of [84, 104, 124, 144, 164]) p.stroke([[30, y], [370, y]], 4, "#4f8f4a");
  p.poly([[40, 24], [392, 24], [376, 66], [24, 66]], "#a9dc94", 11);
  p.ell(208, 45, 44, 13, "#5fa95a", 5);
  p.poly(rrect(160, 20, 240, 188, 4), "#fbf3d8", 9);
};
/** the moth that flies out of an empty wallet: 300 x 260 canvas, flap 0..1 */
export const fxMoth = (p: Pen, flap: number) => {
  const k = 0.35 + 0.65 * Math.abs(Math.sin(flap * Math.PI)), C = "#b9a489";
  for (const s of [-1, 1]) {
    p.poly([[150, 120], [150 + s * 120 * k, 40], [150 + s * 138 * k, 120], [150 + s * 84 * k, 150]], C, 9);
    p.poly([[150, 140], [150 + s * 92 * k, 168], [150 + s * 70 * k, 226], [150 + s * 14, 196]], shade(C, 0.88), 9);
    p.ell(150 + s * 86 * k, 96, 14 * k + 3, 16, "#6e5a44", 0);
    p.stroke([[150 + s * 8, 86], [150 + s * 30, 44], [150 + s * 44, 40]], 6);
  }
  p.ell(150, 140, 22, 62, "#7a6650", 9);
  for (const s of [-1, 1]) p.dot(150 + s * 9, 100, 5, WHITE);
};
/** the schoolbook on the desk, seen from the front and a little above: 520 x 330 canvas, bottom-centre on the desk top.
 *  open 1 = lying open, 0 = slammed shut (the right half swings over onto the left) */
export const fxBook = (p: Pen, open: number) => {
  const k = clamp(open, 0, 1), C = "#3f6a8f", PG = "#fbf5e2", sx = 260;
  const lines = (x0: number, x1: number, y0: number, sl: number) => { for (let i = 0; i < 5; i++) p.stroke([[x0, y0 + i * 26], [x1 - (i === 4 ? 60 : 0), y0 + i * 26 + sl]], 5, "#b9ae92"); };
  // the left half (cover under a page block)
  p.poly([[sx, 300], [40, 286], [70, 128], [sx, 146]], C, 11);
  p.poly([[sx, 286], [56, 272], [84, 126], [sx, 142]], PG, 8);
  if (k > 0.5) lines(100, sx - 26, 158, 4);
  const a = (1 - k) * Math.PI, c = Math.cos(a), sn = Math.sin(a);
  // the right half swings about the spine
  const tipB: P2 = [sx + c * 220, 286 - Math.abs(c) * 14 * (c > 0 ? 1 : 1) - sn * 170], tipT: P2 = [sx + c * 190, 128 + (1 - Math.abs(c)) * 18 - sn * 150];
  const cover: P2[] = [[sx, 300], tipB, tipT, [sx, 146]];
  if (c > 0) { p.poly(cover, C, 11); p.poly([[sx, 286], [sx + c * 204, tipB[1] - 12], [sx + c * 176, tipT[1] + 2], [sx, 142]], PG, 8); if (k > 0.8) lines(sx + 26, sx + 170, 158, -4); }
  else { p.poly(cover, C, 11); p.poly([[sx + c * 40, 286 + 0], [sx + c * 150, tipB[1] + 6], [sx + c * 130, tipT[1] + 34], [sx + c * 44, 190]], null, 5); }
  p.stroke([[sx, 146], [sx, 300]], 9, "#2c4a66");
};
/** the physicist's delight: a hand holding a pipe comes up into frame, a smoke ring pops off it. 500 x 420 canvas */
export const fxPipeHand = (p: Pen, puff: number) => {
  p.line([[60, 420], [150, 300], [236, 250]], "#6f6240", 44); // tweed sleeve
  p.line([[214, 262], [250, 246]], "#fbf8f0", 46);
  p.ell(292, 232, 46, 40, SKIN, 12);
  p.band([[250, 214], [392, 190]], "#3a2a22", 18, 6, "round");
  p.poly([[372, 108], [452, 108], [444, 214], [380, 214]], "#7a4426", 12);
  p.ell(412, 108, 40, 12, "#2a1a14", 8);
  for (const dx of [-22, 2, 26]) p.ell(286 + dx, 222, 13, 16, SKIN, 9);
  const k = clamp(puff, 0, 1);
  if (k > 0) p.ell(412, 84 - 70 * k, 22 + 26 * k, 14 + 16 * k, null, 12 * (1 - k) + 4);
};
/** speed lines behind someone gone in a hurry: 500 x 200 canvas, t 0..1 fades them */
export const fxWhoosh = (p: Pen, t: number) => {
  for (const [y, x0, x1] of [[40, 60, 420], [100, 20, 470], [160, 90, 400]] as const) p.stroke([[x0 + (x1 - x0) * t * 0.6, y], [x1, y]], 14 * (1 - t) + 3);
};
/** a dinner fork, tines down: 200 x 520 canvas */
export const fxFork = (p: Pen) => {
  p.line([[100, 20], [100, 300]], "#c9ccd2", 22);
  p.poly([[52, 290], [148, 290], [148, 400], [52, 400]], "#c9ccd2", 11);
  for (const x of [58, 86, 114, 142]) p.line([[x, 400], [x, 490]], "#c9ccd2", 12);
};
/** debug marker for contract anchors that the sandbox rooms do not build (never shipped) */
export const fxMark = (p: Pen, col: string) => { p.ell(100, 100, 80, 80, col, 10); p.stroke([[30, 100], [170, 100]], 8); p.stroke([[100, 30], [100, 170]], 8); };
/** a finished radar tube on its own (hopping onto the table): 300 x 360 canvas; lit 0..1 */
export const fxTube = (p: Pen, lit: number) => twoProp2(p, "tube", 150, 240, 5.2, { work: 0, lit, page: 0, hold: 0 });
/** pop! a fat cartoon starburst on a 500 x 500 canvas: t 0..1 grows and thins it; col = fill */
export const fxPop = (p: Pen, t: number, col = "#fff3b0", core = "#ffffff") => {
  const e = 1 - (1 - t) ** 2, n = 22, pts: P2[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.2, r = (i % 2 ? 110 + 30 * rnd(i, 4) : 185 + 50 * rnd(i, 5)) * (0.45 + 0.55 * e); pts.push([250 + r * Math.cos(a), 250 + r * Math.sin(a)]); }
  p.poly(pts, col, 12);
  if (t < 0.7) p.poly(pts.map(([x, y]) => [250 + (x - 250) * 0.5, 250 + (y - 250) * 0.5] as P2), core, 0);
};

// ---- bank cast (the café hook) ----
/** Maddie, 26, barista: coral shirt, green bib apron, auburn hair tied up in a bun */
export const MADDIE: Outfit = { jacket: "#d8674e", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#9a4a2c", hairCut: 0.36, bun: true, apron: "#2f5d50",
  skin: "#f5c9a0", belt: null };
/** Mr. Grant, 38, the manager: charcoal-navy suit, white shirt, red tie, slicked dark hair, gold watch */
export const GRANT: Outfit = { jacket: "#f4f1ea", vest: "#2b3142", sleeve: "#2b3142", pants: "#2b3142", boots: INK, hat: "hair", hair: "#241a16", hairCut: 0.25,
  tie: "#a3283a", buttons: "#2b3142", watch: "#e3ad35", skin: "#ecd0b6" };
/** me, 23, junior developer: muted teal hoodie, jeans, white sneakers, messy hair, red work lanyard */
export const ME: Outfit = { jacket: "#4f7f86", pants: "#3b4f72", boots: "#f2eee6", hat: "hair", hair: "#3a2a20", hairCut: 0.4, cowlick: true, hoodie: true, lanyard: "#c0353a",
  skin: "#ffe2c2", belt: null };
/** café regulars */
export const REG_A: Outfit = { jacket: "#8a6a3a", pants: "#3d3a40", boots: "#4a3426", hat: "cap", cap: "#3f5a7a", hair: "#2a201a", skin: "#c99067", belt: null };
export const REG_B: Outfit = { jacket: "#b8476a", pants: "#2e2a36", boots: INK, hat: "hair", hair: "#e0b45a", hairCut: 0.5, skin: "#ffe2c2", belt: null, glasses: true };
export const REG_C: Outfit = { jacket: "#6a7a3a", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#6a6a72", hairCut: 0.28, moustache: "#6a6a72", skin: "#f5c9a0", build: "stout", belt: null };

/** watch insert (900 x 600): a suit sleeve, shirt cuff and hand coming in from the lower left; turn 0 = watch face on
 *  the far side of the wrist (edge-on), 1 = face turned to the lens; glint 0..1 = a sparkle on the gold bezel */
export const fxWrist = (p: Pen, turn: number, glint: number) => {
  const th = rad(-16 - 10 * turn), c = Math.cos(th), s = Math.sin(th), O: P2 = [470, 330];
  const L = (x: number, y: number): P2 => [O[0] + x * c - y * s, O[1] + x * s + y * c];
  const box = (x0: number, x1: number, y0: number, y1: number) => [L(x0, y0), L(x1, y0), L(x1, y1), L(x0, y1)];
  const deg = (th * 180) / Math.PI, GOLD = "#e8b13a", GOLD_D = "#b27a1e";
  p.poly(box(-760, -40, -84, 84), "#2b3142", 9);                                     // suit sleeve
  p.stroke([L(-300, -40), L(-120, -30)], 4, "#3d4560");                              // a fold
  p.poly(box(-52, 12, -66, 66), "#f4f1ea", 8);                                       // shirt cuff
  p.dot(...L(-20, 30), 7, "#b9bfca");                                                // cufflink
  p.poly(box(8, 120, -52, 52), "#ecd0b6", 8);                                         // wrist
  const kn = L(150, 4); p.ell(kn[0], kn[1], 70, 62, "#ecd0b6", 8, 0, 360, deg);       // fist
  for (const y of [-28, 0, 28]) p.arc(...L(196, y), 14, 10, 280, 440, 5);            // knuckle creases
  const th1 = L(140, -56); p.ell(th1[0], th1[1], 34, 18, "#ecd0b6", 7, 0, 360, deg - 20); // thumb
  p.poly(box(50, 96, -58, 58), GOLD, 7);                                             // bracelet band
  for (const x of [62, 73, 84]) p.stroke([L(x, -54), L(x, 54)], 3, GOLD_D);
  const fy = -54 * (1 - turn), ry = 40 * (0.22 + 0.78 * turn), fc = L(73, fy);
  p.ell(fc[0], fc[1], 46, ry + 6, GOLD, 8, 0, 360, deg);                              // bezel
  p.ell(fc[0], fc[1], 36, ry * 0.8, "#fbf7ec", 4, 0, 360, deg);                       // face
  if (turn > 0.4) {
    const k = clamp((turn - 0.4) / 0.6, 0, 1);
    for (let i = 0; i < 12; i += 3) { const a = rad(i * 30); p.stroke([L(73 + 26 * Math.cos(a), fy + 26 * k * Math.sin(a)), L(73 + 32 * Math.cos(a), fy + 32 * k * Math.sin(a))], 4); }
    p.stroke([fc, L(73 + 18, fy - 6 * k)], 5); p.stroke([fc, L(73 - 4, fy - 26 * k)], 4); p.dot(fc[0], fc[1], 5);
  }
  p.arc(fc[0] - 14, fc[1] - 8, 28, Math.max(4, ry * 0.6), 200, 270, 5, "#ffe7a0");     // painted sheen on the bezel
  if (glint > 0) { // four-point sparkle, grows then shrinks
    const g = Math.sin(Math.PI * clamp(glint, 0, 1)), [gx, gy] = [fc[0] + 34, fc[1] - ry - 4], r1 = 70 * g, r2 = 12 * g;
    const st: P2[] = [];
    for (let i = 0; i < 8; i++) { const a = rad(i * 45 - 90), r = i % 2 ? r2 : r1; st.push([gx + r * Math.cos(a), gy + r * Math.sin(a)]); }
    p.poly(st, "#fffbe8", 4);
  }
};

// ---- the rest of the bank cast (the whole film). FROZEN after the scaffold: scene owners never edit toon.ts ----
/** Grant in the epilogue: same suit, a cheap plastic watch */
export const GRANT_PLASTIC: Outfit = { ...GRANT, watch: "#4fb0d8" };
/** Tyler, my best friend at work: mustard hoodie, headphones round his neck, stout */
export const TYLER: Outfit = { jacket: "#d9a441", pants: "#3b3f52", boots: "#e8e2d6", hat: "hair", hair: "#2a1a12", hairCut: 0.38, hoodie: true, headphones: "#c0353a",
  skin: "#c99067", build: "stout", belt: null };
/** Dad, retired, 60s: shirt under a brown cardigan, glasses, a fishing cap, grey moustache */
export const DAD: Outfit = { jacket: "#ece4d2", vest: "#8a5a3a", sleeve: "#8a5a3a", pants: "#5a5a64", boots: "#4a3426", hat: "cap", cap: "#3f5a7a", hair: "#a9a9b2",
  moustache: "#a9a9b2", glasses: true, skin: "#f5c9a0", buttons: "#e2d6b8", build: "stout" };
/** the CEO, always smiling: light blue shirt, rolled sleeves, grey puffer vest, blond swoop */
export const CEO: Outfit = { jacket: "#dfe8f2", vest: "#4a505c", sleeve: "#dfe8f2", rolled: true, pants: "#3b3f52", boots: "#e8e2d6", hat: "hair", hair: "#c9a26a", hairCut: 0.3,
  cowlick: false, skin: "#ffe2c2", buttons: "#3b3f52", belt: null };
/** Ms. Reed, the investor, 50s: sharp deep-red blazer over a white top, dark bob */
export const REED: Outfit = { jacket: "#f4f1ea", vest: "#8e2a3a", sleeve: "#8e2a3a", pants: "#2a2430", boots: INK, hat: "hair", hair: "#3a2a24", hairCut: 0.4,
  skin: "#c99067", buttons: "#e8c45a", belt: null };
/** the influencer outside the station: shiny magenta bomber, white trousers, sunglasses, bleached hair */
export const INFLUENCER: Outfit = { jacket: "#c0307a", pants: "#f2eee6", boots: "#f2eee6", hat: "hair", hair: "#ecd27a", hairCut: 0.34, cowlick: true, shades: true,
  skin: "#ecd0b6", belt: null };
/** the woman on the train: teal coat, mustard scarf, hair in a bun */
export const TRAIN_WOMAN: Outfit = { jacket: "#3f7a6e", pants: "#2e2a36", boots: "#4a3426", hat: "hair", hairCut: 0.34, bun: true, hair: "#5a3424", neck: "#d9a441", skin: "#ecd0b6", buttons: "#2e2a36" };

/** seeded generic extra (office workers, riders, audience, customers): modern clothes, mixed skin and hair.
 *  Same seed, same person: use one seed per extra across a scene. */
export const extra = (seed: number): Outfit => {
  const r = (k: number) => rnd(seed + 11, k);
  const tops = ["#4f7f86", "#b8476a", "#6a7a3a", "#d8674e", "#3f5a7a", "#8a6a3a", "#e2a83e", "#7a5a9a", "#2f5d50", "#c98a5a", "#5a6a8a", "#a3283a"];
  const hairs = ["#2a1a12", "#3a2a20", "#6a4a2a", "#9a4a2c", "#e0b45a", "#1f1a1a", "#a9a9b2"];
  const o: Outfit = { jacket: tops[Math.floor(r(1) * tops.length)], pants: ["#3b3f52", "#2e2a36", "#3b4f72", "#5a5a64"][Math.floor(r(2) * 4)],
    boots: ["#4a3426", INK, "#e8e2d6"][Math.floor(r(3) * 3)], skin: SKINS[Math.floor(r(4) * 4)], hair: hairs[Math.floor(r(5) * hairs.length)], belt: null };
  const k = r(6);
  if (k < 0.45) Object.assign(o, { hat: "hair", hairCut: 0.26 + 0.12 * r(7) }); // over ~0.4 the hair covers the eyes
  else if (k < 0.7) Object.assign(o, { hat: "hair", hairCut: 0.36 });
  else if (k < 0.85) Object.assign(o, { hat: "hair", hairCut: 0.34, bun: true });
  else Object.assign(o, { hat: "hair", hairCut: 0.3, cowlick: true });
  if (r(9) < 0.25) o.glasses = true;
  if (r(10) < 0.3) Object.assign(o, { vest: o.jacket, sleeve: o.jacket, jacket: "#f1ece2", tie: r(11) < 0.5 ? "#a3283a" : undefined });
  if (r(12) < 0.15) o.build = "stout";
  return o;
};

/** fable sticker ring: a cream band OUTSIDE the ink around the whole card silhouette (alpha dilated by r px).
 *  Works on any card canvas (sheet or three.js texture); the canvas needs r px of clear margin. */
export const stickerize = (card: HTMLCanvasElement, r = 6, col = "#fff2d9") => {
  const out = document.createElement("canvas"); out.width = card.width; out.height = card.height;
  const g = out.getContext("2d")!;
  for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; g.drawImage(card, Math.cos(a) * r, Math.sin(a) * r); }
  g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, out.width, out.height);
  g.globalCompositeOperation = "source-over"; g.drawImage(card, 0, 0);
  return out;
};
