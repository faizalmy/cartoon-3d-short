// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
// SHARED (lead-owned): scene owners import Person, card(), lineup(), sway() and the rest; they never edit this file.
import { Pen, bodyFront, bodySide, fxShadow, fxContact, crownOf, Outfit, FrontOpts, SideOpts, stickerize } from "./toon";
import { FPS, V3, clamp01, TagDef, tagValue, tagDim, tagPunch } from "./kit";
import { LIGHT_FX, LightName } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; twin: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = Math.min(rt ? rt.width : r.domElement.width, rt ? rt.height : r.domElement.height) / 1080; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    // shadow pass: an invisible twin turned to face the sun casts the full-figure shadow (the camera-facing card is
    // edge-on to a side sun and would cast only a sliver). Draws nothing (colorWrite off), only fills the shadow map.
    // DoubleSide: a FrontSide material puts only BACK faces in the shadow map, and the twin faces the sun
    // three r169 WebGLShadowMap copies map/alphaTest from the OBJECT's material onto the depth material, so the twin's own
    // material must carry the card texture + alphaTest, or every card throws a rectangle (pearl test, 2026-11-24)
    this.twin = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    this.twin.customDepthMaterial = this.dmat; this.twin.castShadow = true; this.twin.receiveShadow = false; this.twin.visible = false;
    this.twin.rotation.order = "YXZ"; this.twin.layers.mask = this.mesh.layers.mask; parent.add(this.twin);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; (this.twin.material as THREE.MeshBasicMaterial).map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** quantise (fewer distinct drawings = fewer canvases) */
export const q = (v: number, n = 120) => Math.round(v * n) / n;
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: LightName = "night";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
export const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = {};
/** fable outfits (the fixed crew, crew.ts): the cream sticker ring around the whole card, 8 design units wide */
export const ringed = (o: Outfit, draw: (p: Pen) => void) => !o.fable ? draw : (p: Pen) => {
  const src = p.g.canvas as HTMLCanvasElement, c = document.createElement("canvas"), m = p.g.getTransform();
  c.width = src.width; c.height = src.height;
  const g2 = c.getContext("2d")!; g2.setTransform(m); draw(new Pen(g2));
  const g = p.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(stickerize(c, 8 * m.a), 0, 0); g.restore();
};
export const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1, flip = false): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = (view.side && view.mirror) || flip, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: ringed(who.o, (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2))),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "night") { // moon shadows: soft tail away from the moon (cards cast no real shadow at night)
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf((LIGHT_FX[LNAME] ?? LIGHT_FX.room).contact, k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- crowd by shot ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
const front0 = { side: false, mirror: false };

/** a figure facing the lens (yaw billboard) with contact blob */
export const stand = (out: Stage, cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, t: number, scale = 1) => {
  out.places.push(person(cam, { i, o, okey }, x, y, z, front0, { mode: "stand", blink: lidAt(t, i), ...fo }, {}, scale));
  if (fo.mode !== "sit" || fo.dangle) blob(out, x, y, z, scale);
};
/** a figure moving along (dx, dz), drawn side-on (run / push / march) */
export const mover = (out: Stage, cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, dx: number, dz: number, so: SideOpts, t: number) => {
  const v = viewOf(cam, x, z, dx, dz);
  out.places.push(person(cam, { i, o, okey }, x, y, z, { side: true, mirror: v.mirror }, {}, { blink: lidAt(t, i), ...so }));
  blob(out, x, y, z);
};
/** unlit effect card */
export const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra });
/** short headshake: headTilt oscillating for `dur` s from t0 */
export const shake = (t: number, t0: number, dur = 0.8) => (t >= t0 && t < t0 + dur ? q(9 * Math.sin((t - t0) * 22) * (1 - (t - t0) / dur), 4) : 0);

// =====================================================================================================
// People: each owner's people(key, f) returns Person records (pure: shot + frame); story.ts draws them with drawPeople()
// and hangs each balance tag over the crown of the same drawing with tagsOf(). Every figure is a yaw billboard facing
// the lens, so people at a counter / table / desk are staged BEHIND it.
// =====================================================================================================
/** key = tag key (one per person per owner); i = blink + head-shape seed; (x, y, z) = feet in world metres;
 *  flip = mirror the drawing; refl = a mirrored see-through reflection (window glass); yaw = turn the card away from
 *  the lens by this many radians (a chair spin); scale = size (1 = 2.16 m design height) */
export type Person = { key: string; i: number; o: Outfit; x: number; y: number; z: number; fo: FrontOpts; flip?: boolean; scale?: number; refl?: boolean; yaw?: number;
  /** card roll in radians about the soles (a fall); swaps = expression-change times in seconds (a blink covers each);
   *  art = any other lit card (an animal): its own cache key and drawing in the 600 x 1000 space, no blinks */
  roll?: number; swaps?: number[]; art?: { key: string; draw: (g: CanvasRenderingContext2D) => void };
  /** where the person faces in the world: heading = yaw in radians (0 = +z, PI/2 = +x), or faceTo = a point [x, z] (the
   *  person they talk to). Either one makes the view follow the camera angle (viewFor); without both, the card faces
   *  the lens as before. */
  heading?: number; faceTo?: [number, number] };
/** the view from the camera angle (CB view rules, 2026-11-24): the angle between where the person faces and the lens.
 *  Under 25 deg: front. 25-70: 3/4 = the front drawing with the eyes, brows and mouth slid to the facing side (head,
 *  hair and body stay front). 70-115: profile, standing only (a sitter stays 3/4). Over 115 (facing away): there is no
 *  back drawing yet, so the profile. Thresholds are fixed, so a camera glide that crosses one swaps the drawing: put
 *  the crossing on a swap (a blink covers it) or keep the glide inside one band. */
export const viewFor = (cam: CamInfo, m: Pick<Person, "x" | "z" | "heading" | "faceTo" | "fo">): { side: boolean; mirror: boolean; facing: -1 | 0 | 1 } => {
  let hx: number, hz: number;
  if (m.faceTo) { hx = m.faceTo[0] - m.x; hz = m.faceTo[1] - m.z; } else { hx = Math.sin(m.heading ?? 0); hz = Math.cos(m.heading ?? 0); }
  const hl = Math.hypot(hx, hz) || 1, cx = cam.pos.x - m.x, cz = cam.pos.z - m.z, cl = Math.hypot(cx, cz) || 1;
  const c = (hx * cx + hz * cz) / (hl * cl), s: -1 | 1 = hx * cam.right.x + hz * cam.right.z < 0 ? -1 : 1;
  const standing = !m.fo.mode || m.fo.mode === "stand" || m.fo.mode === "stroll";
  if (c > 0.906) return { side: false, mirror: false, facing: 0 };
  if (c > 0.342 || !standing) return { side: false, mirror: false, facing: s };
  return { side: true, mirror: s < 0, facing: s };
};
/** small idle sway so nobody is a frozen cut-out */
export const sway = (t: number, k = 1, w = 2.1) => q(k * Math.sin(t * w), 2);

/** placeholder staging: everyone in a row facing the lens (at most 1.2 m apart, 7 m wide), 1.5 m behind the room origin */
export const lineup = (o: V3, list: [key: string, i: number, outfit: Outfit, fo?: FrontOpts][], f: number): Person[] =>
  list.map(([key, i, outfit, fo], k) => ({ key, i, o: outfit, x: o[0] + (k - (list.length - 1) / 2) * Math.min(1.2, 7 / Math.max(1, list.length - 1)), y: o[1], z: o[2] - 1.5,
    fo: { mode: "stand", expr: "neutral", headTilt: sway(f / FPS + i, 1.5, 1.7), ...fo } }));

/** reflection card: the drawing at ~55 %, washed cool, mirrored (negative width) */
const ghost = (o: Outfit, fo: FrontOpts) => (p: Pen) => {
  const cv = document.createElement("canvas"); cv.width = p.g.canvas.width; cv.height = p.g.canvas.height;
  const g2 = cv.getContext("2d")!; g2.setTransform(cv.width / 600, 0, 0, cv.height / 1000, 0, 0);
  bodyFront(new Pen(g2), o, fo);
  g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalCompositeOperation = "source-atop"; g2.fillStyle = "rgba(170,205,230,0.35)"; g2.fillRect(0, 0, cv.width, cv.height);
  const g = p.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.6; g.drawImage(cv, 0, 0); g.restore();
};

/** canvases are cached by person key + pose: the outfit joins the key so a costume change always redraws */
const OIDS = new WeakMap<Outfit, string>();
const outfitId = (o: Outfit) => { let v = OIDS.get(o); if (!v) { v = fkey(o); OIDS.set(o, v); } return v; };
/** draw people into out (cards + contact blobs) in the light `light` */
export const drawPeople = (out: Stage, cam: CamInfo, people: Person[], t: number, light: LightName) => {
  LNAME = light;
  findSun(cam, SUN);
  for (const m of people) {
    const fo: FrontOpts = { blink: lidAt(t, m.i, m.swaps), ...m.fo };
    if (m.refl) {
      const sc = m.scale ?? 1, fo2 = { ...fo, light: light2D(cam, true), seed: seedOf(m.i) };
      out.fx.push({ key: `ghost|${m.key}|${outfitId(m.o)}|${fkey(fo2)}`, cw: 900, ch: 1500, draw: ghost(m.o, fo2), x: m.x, y: m.y + (975 - 500) * SU * sc, z: m.z, w: -600 * SU * sc, h: 1000 * SU * sc, soft: true });
      continue;
    }
    const v = m.heading !== undefined || m.faceTo ? viewFor(cam, m) : null;
    if (v && !v.side) { fo.facing = v.facing; if (m.fo.look === undefined) fo.look = 0.7 * v.facing; } // 3/4: eyes follow the turn
    const so: SideOpts = { mode: "stand", expr: fo.expr, blink: fo.blink };
    const pl = person(cam, { i: m.i, o: m.o, okey: m.key + "|" + outfitId(m.o) }, m.x, m.y, m.z, v?.side ? { side: true, mirror: v.mirror } : front0, fo, so, m.scale ?? 1, v?.side ? false : m.flip);
    if (m.art) { const art = m.art; pl.key = `ART|${art.key}`; pl.draw = (p) => art.draw(p.g); }
    if (m.roll) pl.roll = m.roll;
    if (m.yaw) pl.yaw = Math.atan2(cam.pos.x - m.x, cam.pos.z - m.z) + m.yaw;
    out.places.push(pl);
    if (fo.mode !== "sit" || fo.dangle) blob(out, m.x, m.y, m.z, m.scale ?? 1);
  }
};

/** BALANCE TAG anchors: the point just over each person's crown (world metres) plus the value/dim/pop at frame f.
 *  Bridge.tsx projects them through the shot camera and draws the numbers as a 2D overlay after the post chain. */
export type Tag = { key: string; pos: V3; dx: number; value: number; dim: number; pop: number };
export const tagsOf = (people: Person[], tags: Record<string, TagDef>, f: number): Tag[] => people.flatMap((m) => {
  const d = tags[m.key];
  if (!d) return [];
  const sc = m.scale ?? 1, c = crownOf(m.o, m.fo, seedOf(m.i)), crown = (975 - c.y) * SU * sc;
  // dx: metres toward screen right (a flipped card or the mirrored reflection bulges the other way)
  return [{ key: m.key + (m.refl ? "|refl" : ""), pos: [m.x, m.y + crown, m.z] as V3, dx: c.dx * SU * sc * (m.flip || m.refl ? -1 : 1), value: tagValue(d, f), dim: tagDim(d, f), pop: tagPunch(d, f) }];
});
