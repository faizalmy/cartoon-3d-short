// "The Bridge That Fell for a Song": our original 67 s short in the flat-characters-in-a-3D-toon-world style.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per shot from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size, so stills at --scale 0.5 and the 1440x2560 final match.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import { loadModels } from "./models";
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect, CrispEffect, WorldSharpen } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
// @ts-expect-error n8ao ships no types
import { N8AOPostPass } from "n8ao";
import { REAL, envFor, loadPBR, applyEnv } from "./pbr";
import { LIGHTS } from "./lights";
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt, camAt, tagsAt, TIMELINE_ISSUES, THUMB } from "./story";

export const BRIDGE_FRAMES = TOTAL;
if (TIMELINE_ISSUES.length) console.error("bank timeline:", TIMELINE_ISSUES.join("; "));
/** the narration plays in the Studio and in renders; inputProps `{ voice: false }` mutes it (stills never load audio) */
/** Blender world (references/blender-world.md): inputProps `{ matte: "#000000" }` draws only the groups marked `userData.keep` on a flat backdrop */
const MATTE = (getInputProps() as { matte?: string }).matte;
const voiceOn = () => (getInputProps() as { voice?: boolean }).voice !== false;

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ao: boolean; ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean; crisp: boolean };
const toggles = (): PostToggles => ({ ao: REAL, ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, crisp: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only (depth.md 6.4). Its MIP chain always starts at 540x960 (half of 1080x1920),
 *  whatever the output size, so the glow keeps the same size relative to the frame (e-fold ~30 px at 1080p,
 *  ~1.5 % of the frame height) at 540, 1080 and 1440 widths. ADD blend: HDR-safe (SCREEN darkens values > 1). */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.8, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => { const k = 1080 / Math.max(1, Math.min(w, h)); setSize(Math.round(w * k), Math.round(h * k)); }; // short side 1080 (landscape port)
  return b;
};

/** WorldSharpen strength (inputProps `{ post: { sharp: { amount, sigma } } }`); sigma in px at a 1080 short side */
const sharpOpts = () => ({ amount: 2.4, sigma: 2, debug: 0, ...((getInputProps() as { post?: { sharp?: { amount?: number; sigma?: number; debug?: number } } }).post?.sharp ?? {}) });

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bridge kit", { timeoutInMilliseconds: 120000 }));
  // REAL look: the scanned textures and CC0 models load before the World is built (pbr.ts)
  useEffect(() => { Promise.all([loadKit(), loadPBR(staticFile), loadModels(staticFile)]).then(([k]) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    // REAL look: a thin warm-dark silhouette line only (no creases, no folds), ~1.5 px at 1080 (pbr.ts)
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, REAL ? { color: "#2b1a1f", strength: 0.85, widthNear: 2.6, widthFar: 1.7, creaseScale: 0.001, concaveGain: 0, angleLo: 89, angleHi: 90 } : {}),
    ao: (() => { // REAL look: screen-space AO in metres (small radius so it grounds props without greying the cards' faces)
      const p = new N8AOPostPass(scene, camera, 1080, 1920);
      Object.assign(p.configuration, { aoRadius: 0.7, distanceFalloff: 0.5, intensity: 3.6, aoSamples: 16, denoiseSamples: 8, denoiseRadius: 10, gammaCorrection: false, color: new THREE.Color("#2a1622") });
      return p;
    })(),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    // REAL: unsharp mask at camera scale on the world only (cards masked; tune with inputProps post.sharp); painted look: 1-texel crisp
    crisp: REAL ? new WorldSharpen(sharpOpts().amount, sharpOpts().sigma) : new CrispEffect(0.8),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.night, GRADE_STRENGTH.night),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }), // film grain, OFF by default (inputProps post.grain): the reference measures no grain and it quadruples the file size
  }), [camera, scene]);
  useEffect(() => () => (fx.ink as { dispose?: () => void }).dispose?.(), [fx]);
  useMemo(() => { if (fx.crisp instanceof WorldSharpen) { fx.crisp.cards = on.ink ? fx.ink.cardRT.texture : null; fx.ink.wantCards = on.ink; fx.crisp.debug = sharpOpts().debug; } }, [fx, on]);
  useEffect(() => { scene.onBeforeRender = () => world.applyTone(); }, [scene, world]); // own light per dissolve layer
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ao ? <primitive object={fx.ao} dispose={null} /> : <></>}
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : <></>}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : <></>}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : <></>}
      {on.crisp ? <primitive object={fx.crisp} dispose={null} /> : <></>}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : <></>}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : <></>}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : <></>}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  if (MATTE) { scene.background = new THREE.Color(MATTE); scene.fog = null; // sky, ground and clouds are meshes too: hide all but the kept groups
    world.root.traverse((o) => { if (!((o as THREE.Mesh).isMesh || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints)) return; let k = false; for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.keep) k = true; if (!k) o.visible = false; }); }
  { const k = (getInputProps() as { dbgSunK?: number }).dbgSunK; if (k !== undefined) (world as unknown as { sun: THREE.DirectionalLight }).sun.intensity *= k; } // debug: scale the sun
  if ((getInputProps() as { dbgScan?: boolean }).dbgScan) { // debug: lit share of the ground around the cast per sun direction
    const rc = new THREE.Raycaster(); rc.layers.enableAll(); const casters: THREE.Object3D[] = []; const cast: THREE.Vector3[] = [];
    scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return; if ((m.material as THREE.Material).colorWrite === false) cast.push(m.getWorldPosition(new THREE.Vector3())); else if (m.castShadow) casters.push(m); });
    const o0 = new THREE.Vector3(900, 6.5, 900), rows: string[] = [];
    for (const el of [24, 34]) for (let az = 0; az < 360; az += 45) {
      const d = new THREE.Vector3(Math.cos(az * Math.PI / 180) * Math.cos(el * Math.PI / 180), Math.sin(el * Math.PI / 180), Math.sin(az * Math.PI / 180) * Math.cos(el * Math.PI / 180));
      let lit = 0, n = 0; for (let x = -5; x <= 2; x += 1.75) for (let z = 2; z <= 8; z += 2) { rc.set(o0.clone().add(new THREE.Vector3(x, 0.05, z)), d); n++; if (!rc.intersectObjects(casters, false).length) lit++; }
      const cl = cast.filter((p) => { rc.set(p.clone().setY(p.y + 0.3), d); return !rc.intersectObjects(casters, false).length; }).length;
      rows.push(`el ${el} az ${az} dir ${d.toArray().map((v) => v.toFixed(2)).join(",")} ground ${(100 * lit / n).toFixed(0)}% cast ${cl}/${cast.length}`);
    }
    if (cast.length && casters.length > 3) console.error("DBGSCAN\n" + rows.join("\n"));
  }

  noInkFallback(world.root, REAL); // REAL: painted planes join the card layer (no sharpen halos)
  // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  if (fx.crisp instanceof WorldSharpen) { fx.crisp.amount = d.sharp ?? sharpOpts().amount; const mask = on.ink && !d.sharpAll; fx.crisp.cards = mask ? fx.ink.cardRT.texture : null; fx.ink.wantCards = mask; }
  gradeFor(fx.grade, SHOTS[id - 1].light);
  if (REAL) { const e = envFor(gl, SHOTS[id - 1].light, world.shotSun(id, SHOTS[id - 1], LIGHTS[SHOTS[id - 1].light]), id); scene.environment = e.tex; scene.environmentIntensity = e.i; applyEnv(e.tex, e.i); } // REAL: reflections (a place's sky outdoors, the room inside)
  fx.grain.seed = f; // deterministic per frame
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size (R3F clamps dpr to >= 1 by default) */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
// ---------------- balance tags: the number over every head ----------------
// Drawn as a 2D SVG overlay AFTER the 3D + post chain, so lens blur, bloom, tone mapping and the grade never soften or
// tint them. Anchors come from cast.ts tagsAt() (crown of each drawing), projected through the shot camera with the
// same math world.ts uses (position, lookAt with up = Y, rotateZ(roll), vertical fov, 16:9). Composition pixels.
const TAG_FONT = '"Arial Rounded MT Bold", "Helvetica Rounded", "Helvetica Neue", Arial, sans-serif';
const TAG_GREEN = "#2fae5a", TAG_RED = "#e0453a", TAG_INK = "#241726";
const CW = 1080, CH = 1920;
const money = (v: number) => (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString("en-US");
const tagCam = new THREE.PerspectiveCamera(40, CW / CH, 0.2, 1500), tv = new THREE.Vector3(), tfw = new THREE.Vector3();
type TagBox = { key: string; text: string; x: number; y: number; size: number; op: number; neg: boolean; box: [number, number, number, number]; depth: number };
/** pure: the laid-out tags of shot `id` at frame f (exported for checks) */
export const layoutTags = (id: number, f: number): TagBox[] => {
  const c = camAt(id, f);
  tagCam.fov = c.fov; tagCam.aspect = CW / CH; tagCam.near = 0.2; tagCam.far = 1500;
  tagCam.position.set(...c.pos); tagCam.up.set(0, 1, 0); tagCam.lookAt(...c.look); tagCam.rotateZ(c.roll);
  tagCam.updateProjectionMatrix(); tagCam.updateMatrixWorld();
  tagCam.getWorldDirection(tfw);
  const k = CH / 2 / Math.tan((c.fov * Math.PI) / 360), M = 22; // px per metre at depth 1; frame margin
  const out: TagBox[] = [];
  for (const g of tagsAt(id, f)) {
    if (g.dim >= 0.99) continue;
    tv.set(...g.pos);
    const depth = tv.clone().sub(tagCam.position).dot(tfw);
    if (depth < 0.3) continue;
    tv.project(tagCam);
    const ppm = k / depth, sx = ((tv.x + 1) / 2) * CW + g.dx * ppm, sy = ((1 - tv.y) / 2) * CH;
    // ~20 cm tall numerals in the world, clamped so far ones stay readable and near ones never swamp the face
    const size = Math.min(84, Math.max(36, 0.2 * ppm)) * g.pop * (1 - 0.18 * g.dim);
    const gap = Math.min(22, Math.max(7, 0.07 * ppm));
    const text = money(g.value), w = text.length * 0.6 * size, cap = 0.74 * size;
    if (sx < 0 || sx > CW || sy < cap * 0.5 || sy > CH) continue; // the head itself is out of frame
    const bob = Math.sin(f * 0.11 + g.key.length * 1.7) * 0.025 * size;
    const x = Math.min(CW - M - w / 2, Math.max(M + w / 2, sx));
    const y = Math.max(M + cap, sy - gap) + bob; // baseline
    out.push({ key: g.key, text, x, y, size, op: 1 - g.dim, neg: g.value < 0, box: [x - w / 2, y - cap, x + w / 2, y + 0.1 * size], depth });
  }
  // a nearer tag wins where two overlap (the farther head is behind someone): drop the farther one
  out.sort((a, b) => a.depth - b.depth);
  const kept: TagBox[] = [];
  for (const t of out) {
    const hit = kept.some((o) => {
      const ix = Math.min(o.box[2], t.box[2]) - Math.max(o.box[0], t.box[0]), iy = Math.min(o.box[3], t.box[3]) - Math.max(o.box[1], t.box[1]);
      return ix > 0 && iy > 0 && ix * iy > 0.2 * (t.box[2] - t.box[0]) * (t.box[3] - t.box[1]);
    });
    if (!hit) kept.push(t);
  }
  return kept;
};
const Tags: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const tags = THUMB?.notags ? [] : layoutTags(id, f);
  return (
    <svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} style={{ position: "absolute", inset: 0 }}>
      {tags.map((t) => (
        <text key={t.key} x={t.x} y={t.y} textAnchor="middle" fontSize={t.size} fontFamily={TAG_FONT} fontWeight={700} fill={t.neg ? TAG_RED : TAG_GREEN}
          stroke={TAG_INK} strokeWidth={t.size * 0.17} strokeLinejoin="round" paintOrder="stroke" opacity={t.op}
          style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "0.01em" }}>{t.text}</text>
      ))}
    </svg>
  );
};

const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
    <Tags id={id} />
  </AbsoluteFill>
);

export const BridgeShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#1d1830" }}>
      {voiceOn() ? <Audio src={staticFile("voice.wav")} /> : null}
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
    </AbsoluteFill>
  );
};
