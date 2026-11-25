// REAL look (look-dev 2026-11-13): the world as a physically lit 3D render, the cast stays flat ink cards.
// One switch, REAL (inputProps `{ look: { real: false } }` turns it off for A/B stills). Under REAL:
//   - every world material is MeshStandardMaterial (lam(), toLambert(), realMat()); twoTone() is a no-op (shade.ts)
//   - surface detail: painted maps double as bump maps (luminance -> height), every surface gets a world-space
//     micro-normal + albedo mottling + roughness variation (DETAIL shader patch), roughness/metalness by key/colour
//   - real local lamps (lamp(): SpotLights pointing down) replace the painted pool() decals (hidden under REAL)
//   - the sun/hemi come from the light preset (rig()), scene.environment = a PMREM RoomEnvironment for reflections
//   - post: N8AO first, world ink off (Bridge.tsx)
// Character cards are Lambert with their own outgoingLight (cardshade.ts): no env, no local lights, unchanged.
import * as THREE from "three";
import { getInputProps } from "remotion";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { LightPreset } from "./lights";
import { GRADES } from "./grade";
import { ROOMS } from "./kit";

export const REAL = (getInputProps() as { look?: { real?: boolean } }).look?.real !== false; // look B (real render) is the default, following Ricks Clips since 11-15 (Faizal 2026-11-24); inputProps { look: { real: false } } gives the painted look A

/** rig gains: sun and hemi in "albedo multiples" (pi-scaled to three's physical units), env = scene.environmentIntensity */
export const RIG = { sun: 0.22, hemi: 0.15, env: 0.24 };

// ---------------- surface detail ----------------
const NOISE = /* glsl */ `
varying vec3 vWP;
uniform float uMot; uniform float uGrain;
float pbrH( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float pbrN( vec3 x ) {
  vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( pbrH( i ), pbrH( i + vec3( 1, 0, 0 ) ), f.x ), mix( pbrH( i + vec3( 0, 1, 0 ) ), pbrH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
              mix( mix( pbrH( i + vec3( 0, 0, 1 ) ), pbrH( i + vec3( 1, 0, 1 ) ), f.x ), mix( pbrH( i + vec3( 0, 1, 1 ) ), pbrH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}`;
const VERT = /* glsl */ `
{ vec4 wp_ = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
  wp_ = instanceMatrix * wp_;
  #endif
  vWP = ( modelMatrix * wp_ ).xyz; }`;
// micro-normal from a world-space height (three's own derivative bump maths), faded with distance so it never shimmers
const BUMP = /* glsl */ `
{ float fade = 1.0 - smoothstep( 6.0, 22.0, length( vViewPosition ) );
  float hh = uGrain * fade * ( pbrN( vWP * 140.0 ) * 0.35 + pbrN( vWP * 47.0 ) * 0.4 + pbrN( vWP * 11.0 ) * 0.25 );
  vec3 sp = -vViewPosition, dpx = dFdx( sp ), dpy = dFdy( sp );
  vec3 R1 = cross( dpy, normal ), R2 = cross( normal, dpx );
  float det = dot( dpx, R1 ) * faceDirection;
  vec3 grad = sign( det ) * ( dFdx( hh ) * R1 + dFdy( hh ) * R2 );
  normal = normalize( abs( det ) * normal - grad ); }`;
const MOT = /* glsl */ `
diffuseColor.rgb *= 1.0 + uMot * ( pbrN( vWP * 1.3 ) * 0.55 + pbrN( vWP * 4.7 ) * 0.3 + pbrN( vWP * 23.0 ) * 0.15 - 0.5 );`;
const RGH = /* glsl */ `
roughnessFactor = clamp( roughnessFactor * ( 0.75 + 0.5 * pbrN( vWP * 3.1 + 7.0 ) ), 0.06, 1.0 );`;

// scanned PBR surface (Poly Haven CC0, public/pbr): box-projected by world position + world normal, so a texture tile
// is `scale` metres whatever the mesh UVs. Albedo = material colour x (scan / scan mean) at `det` (a flat fill takes
// the scan's detail in its own palette colour; a painted map keeps its drawing and gains grime), roughness + AO from
// the ARM map, the scan's normal added on top of any bump.
const SURF_PARS = /* glsl */ `
#ifdef USE_SURF
uniform sampler2D tSD; uniform sampler2D tSN; uniform sampler2D tSA;
uniform float uSS; uniform float uSDet; uniform float uSN; uniform float uSR; uniform float uSAO; uniform vec3 uSMean;
varying vec3 vWN;
vec2 sUV; vec3 sT; vec3 sB;
#endif`;
const SURF_UV = /* glsl */ `
#ifdef USE_SURF
{ vec3 n = normalize( vWN ) * ( gl_FrontFacing ? 1.0 : -1.0 ), a = abs( n );
  if ( a.y >= a.x && a.y >= a.z ) { float s = sign( n.y ); sUV = vec2( vWP.x, -s * vWP.z ); sT = vec3( 1, 0, 0 ); sB = vec3( 0, 0, -s ); }
  else if ( a.x >= a.z ) { float s = sign( n.x ); sUV = vec2( -s * vWP.z, vWP.y ); sT = vec3( 0, 0, -s ); sB = vec3( 0, 1, 0 ); }
  else { float s = sign( n.z ); sUV = vec2( s * vWP.x, vWP.y ); sT = vec3( s, 0, 0 ); sB = vec3( 0, 1, 0 ); }
  sUV /= uSS;
  vec3 arm = texture2D( tSA, sUV ).rgb;
  diffuseColor.rgb *= mix( vec3( 1.0 ), texture2D( tSD, sUV ).rgb * uSMean, uSDet ) * mix( 1.0, arm.r, uSAO ); }
#else
` + MOT + `
#endif`;
const SURF_RGH = /* glsl */ `
#ifdef USE_SURF
roughnessFactor = clamp( texture2D( tSA, sUV ).g * uSR, 0.04, 1.0 );
#else
` + RGH + `
#endif`;
const SURF_NRM = /* glsl */ `
#ifdef USE_SURF
{ vec3 tn = texture2D( tSN, sUV ).xyz * 2.0 - 1.0;
  normal = normalize( normal + uSN * ( viewMatrix * vec4( sT * tn.x + sB * tn.y, 0.0 ) ).xyz ); }
#else
` + BUMP + `
#endif`;
const SURF_VERT = /* glsl */ `
#ifdef USE_SURF
{ vec3 wn_ = objectNormal;
  #ifdef USE_INSTANCING
  wn_ = mat3( instanceMatrix ) * wn_;
  #endif
  vWN = normalize( mat3( modelMatrix ) * wn_ ); }
#endif`;

type Surf = { id: string; scale: number; det: number; n: number; r: number; ao: number };
const detail = (m: THREE.MeshStandardMaterial, mot: number, grain: number) => {
  m.onBeforeCompile = (sh) => {
    const sf = m.userData.surf as Surf | undefined;
    sh.uniforms.uMot = { value: mot }; sh.uniforms.uGrain = { value: grain };
    let pre = "";
    if (sf) {
      const t = SCANS.get(sf.id)!;
      pre = "#define USE_SURF\n";
      Object.assign(sh.uniforms, { tSD: { value: t.d }, tSN: { value: t.n }, tSA: { value: t.a }, uSS: { value: sf.scale }, uSDet: { value: sf.det },
        uSN: { value: sf.n }, uSR: { value: sf.r }, uSAO: { value: sf.ao }, uSMean: { value: t.inv } });
    }
    sh.vertexShader = pre + sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;\n#ifdef USE_SURF\nvarying vec3 vWN;\n#endif")
      .replace("#include <project_vertex>", "#include <project_vertex>\n" + VERT + SURF_VERT);
    sh.fragmentShader = pre + sh.fragmentShader.replace("#include <common>", "#include <common>\n" + NOISE + SURF_PARS)
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + SURF_UV)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n" + SURF_RGH)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + SURF_NRM);
  };
  m.customProgramCacheKey = () => "pbrDetail2" + (m.userData.surf ? "s" : "");
  return m;
};

// ---------------- scanned textures + models (Poly Haven CC0, public/pbr, see CREDITS.md) ----------------
type Scan = { d: THREE.Texture; n: THREE.Texture; a: THREE.Texture; inv: THREE.Vector3 };
const SCANS = new Map<string, Scan>();
const MODELS = new Map<string, THREE.Object3D>();
let EARTH: { color: THREE.Texture; elev: THREE.Texture } | null = null;
/** the real Earth for the globe, moonlit: NASA colour, relief from the elevation map, a cool glint on the sea.
 *  Unlit by the scene (its own fixed moon direction in world space), so it reads the same in every space shot.
 *  null unless REAL (the painted globe stays). */
export const earthMat = () => {
  if (!REAL || !EARTH) return null;
  return new THREE.ShaderMaterial({
    uniforms: { tCol: { value: EARTH.color }, tElev: { value: EARTH.elev }, uL: { value: new THREE.Vector3(-0.45, 0.5, 0.75).normalize() },
      uTexel: { value: new THREE.Vector2(1 / 5400, 1 / 2700) }, uRelief: { value: 2.2 }, uGain: { value: 1.0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vWP;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tCol; uniform sampler2D tElev; uniform vec3 uL; uniform vec2 uTexel; uniform float uRelief; uniform float uGain;
      varying vec2 vUv; varying vec3 vN; varying vec3 vWP;
      void main(){
        vec3 col = texture2D(tCol, vUv).rgb;
        float e = texture2D(tElev, vUv).r;
        float ex = texture2D(tElev, vUv + vec2(uTexel.x, 0.0)).r - texture2D(tElev, vUv - vec2(uTexel.x, 0.0)).r;
        float ey = texture2D(tElev, vUv - vec2(0.0, uTexel.y)).r - texture2D(tElev, vUv + vec2(0.0, uTexel.y)).r;
        vec3 n = normalize(vN), east = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-5)), north = cross(n, east);
        vec3 nb = normalize(n - uRelief * (ex * east + ey * north));
        float sea = 1.0 - smoothstep(0.004, 0.03, e) * step(col.b, col.r * 1.25 + 0.02);
        float dif = max(dot(nb, uL), 0.0);
        vec3 V = normalize(cameraPosition - vWP), H = normalize(uL + V);
        float spec = 0.0 * sea; // no glint: any highlight on the sea blooms into a soft smudge
        vec3 moon = vec3(0.62, 0.7, 0.98);
        vec3 lit = col * (0.34 + 0.95 * dif) * moon + spec * vec3(0.55, 0.68, 0.95) * 0.7;
        gl_FragColor = vec4(lit * uGain, 1.0);
      }`,
  });
};
/** the sets in use (each ~4.7 MB on disk, 3 x 2K maps on the GPU): keep this list short */
export const SCAN_IDS = ["concrete_block_wall", "grey_tiles", "long_white_tiles", "painted_metal_shutter", "painted_plaster_wall", "ceiling_interior", "white_plaster_02", "blue_metal_plate", "metal_plate_02", "plastered_wall_04",
  "laminate_floor_02", "brown_planks_05", "granite_tile",
  // whole-film conversion (2026-11-13): homes, street, port, airport, hospital, vault, office
  "wood_floor", "wood_table", "asphalt_02", "red_brick_03", "container_side", "terrazzo_tiles", "linoleum_brown", "concrete_floor_02", "dirty_carpet"];
export const MODEL_IDS = ["cardboard_box_01", "plastic_crate_01", "metal_trash_can", "potted_plant_01",
  "metal_office_desk", "desk_lamp_arm_01", "street_lamp_01", "fire_hydrant", "wooden_crate_01", "book_encyclopedia_set_01"];
const meanInv = (img: HTMLImageElement | ImageBitmap) => {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d")!; g.drawImage(img as CanvasImageSource, 0, 0, 32, 32);
  const px = g.getImageData(0, 0, 32, 32).data, lin = (v: number) => { const c = v / 255; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }, m = [0, 0, 0];
  for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) m[k] += lin(px[i + k]);
  return new THREE.Vector3(...m.map((v) => 1024 / Math.max(v, 1e-3)));
};
/** load every scan and model once (World is built after this resolves: Bridge.tsx useKit) */
export const loadPBR = async (url: (p: string) => string) => {
  if (!REAL) return;
  const tl = new THREE.TextureLoader(), missing: string[] = [];
  // a missing file is skipped (logged below) so a project without public/pbr or public/nasa still renders, just without scans
  const tex = (p: string, srgb: boolean) => tl.loadAsync(url(p)).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t;
  }).catch(() => { missing.push(p); return null; });
  await Promise.all(SCAN_IDS.map(async (id) => {
    const b = `pbr/textures/${id}/${id}_`;
    const [d, n, a] = await Promise.all([tex(b + "diff_2k.jpg", true), tex(b + "nor_gl_2k.jpg", false), tex(b + "arm_2k.jpg", false)]);
    if (d && n && a) SCANS.set(id, { d, n, a, inv: meanInv(d.image) });
  }));
  // the real Earth for the globe (NASA Blue Marble + GEBCO elevation, public domain: public/nasa/CREDITS.md)
  const [ec, ee] = await Promise.all([tex("nasa/earth_color.jpg", true), tex("nasa/earth_elev.jpg", false)]);
  if (ec && ee) { ec.wrapT = ee.wrapT = THREE.ClampToEdgeWrapping; ec.anisotropy = ee.anisotropy = 16; EARTH = { color: ec, elev: ee }; }
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const gl = new GLTFLoader();
  await Promise.all(MODEL_IDS.map(async (id) => {
    const g = await gl.loadAsync(url(`pbr/models/${id}/${id}_1k.gltf`)).catch(() => { missing.push(`pbr/models/${id}`); return null; });
    if (!g) return;
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
    // the Poly Haven bin ships two variants side by side plus loose lids: keep the clean can and its handles, centred
    if (id === "metal_trash_can") {
      const keep = new Set(["metal_trash_can", "metal_trash_can_handle_left", "metal_trash_can_handle_right"]);
      [...g.scene.children].forEach((c) => (keep.has(c.name) ? (c.position.x -= 0.5) : g.scene.remove(c)));
    }
    MODELS.set(id, g.scene);
  }));
  if (missing.length) console.error(`look B: ${missing.length} asset files missing (link public/pbr and public/nasa, SKILL.md step 4):`, missing.slice(0, 6).join(", "));
};
/** give a world material a scanned surface (REAL only; mutates the shared material: every user of it gets the scan).
 *  scale = metres per texture tile; det = how much of the scan's albedo (1 flat fills, ~.3-.5 over a painted map). */
export const surface = <T extends THREE.Material>(mat: T, id: string, o: Partial<Omit<Surf, "id">> & { tint?: string } = {}) => {
  const m = mat as unknown as THREE.MeshStandardMaterial;
  if (!REAL || !m.isMeshStandardMaterial || !SCANS.has(id)) return mat;
  if (o.tint) { m.map = null; m.bumpMap = null; m.color.set(o.tint); } // the scan replaces a painted map, in the palette colour
  m.userData.surf = { id, scale: 2, det: 1, n: 1, r: 1, ao: 0.6, ...o };
  m.bumpMap = m.map && o.det !== undefined && o.det < 1 ? m.bumpMap : null; // a flat fill drops the painted-sheen bump
  m.needsUpdate = true;
  return mat;
};
/** place a CC0 model (REAL only): world position, yaw, uniform scale */
export const prop = (parent: THREE.Object3D, id: string, x: number, y: number, z: number, ry = 0, k = 1) => {
  const src = MODELS.get(id);
  if (!REAL || !src) return null;
  const o = src.clone(); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(k); parent.add(o);
  return o;
};

/** surface class by material key and colour: [roughness, metalness, mottle, grain (m), bump from map (m)] */
const surf = (key: string, c: THREE.Color, hasMap: boolean): [number, number, number, number, number] => {
  const k = key.toLowerCase(), hsl = c.getHSL({ h: 0, s: 0, l: 0 });
  if (/_paint/.test(k)) return [0.42, 0.3, 0.1, 0.0005, 0.003]; // painted metal (olive drab, car paint): sheen + clearcoat below
  if (/_alu/.test(k)) return [0.3, 0.8, 0.08, 0.0004, 0.003]; // bare or silver-doped aluminium skin: mirrors the sky
  if (/steel|iron|chrome|metal|alu|chain|bolt|hood|tray|reader/.test(k)) return [0.34, 0.85, 0.06, 0.0004, 0.002];
  if (/glass/.test(k)) return [0.08, 0, 0, 0, 0];
  if (/rackfront|rack/.test(k)) return [0.36, 0.5, 0.06, 0.0005, 0.008];
  if (/tile|floor|counter|lobby|perf|pave/.test(k)) return [0.26, 0, 0.22, 0.0012, 0.005];
  if (/wood|beam|bark|duck|ledge/.test(k)) return [0.62, 0, 0.12, 0.0012, 0.004];
  if (!hasMap && hsl.s < 0.13 && hsl.l > 0.12 && hsl.l < 0.82) return [0.36, 0.8, 0.06, 0.0004, 0]; // greys read as steel
  if (hasMap) return [0.62, 0, 0.2, 0.0016, 0.006];
  if (hsl.s > 0.45 || hsl.l > 0.75) return [0.42, 0, 0.1, 0.0007, 0]; // saturated or near-white fills: painted / plastic, smooth
  return [0.72, 0, 0.3, 0.0024, 0]; // plaster, board, fabric
};

const cache = new Map<string, THREE.MeshStandardMaterial>();
/** metal and painted metal keep a strong sky reflection while matte surfaces get only a weak sky fill (so the sun's
 *  shadows stay hard): these materials carry their own envMap at gain x the scene env intensity (applyEnv, per frame) */
const REFL = new Map<THREE.MeshStandardMaterial, number>();
export const applyEnv = (tex: THREE.Texture, i: number) => REFL.forEach((g, m) => {
  if (m.envMap !== tex) { m.envMap = tex; m.needsUpdate = true; }
  m.envMapIntensity = i * g;
});
/** the REAL replacement for a Lambert parameter bag (also used for raw Lambert/Phong owners create themselves) */
export const realStd = (key: string, p: THREE.MeshLambertMaterialParameters & THREE.MeshPhongMaterialParameters) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const { specular, shininess, reflectivity, combine, specularMap, bumpMap, bumpScale, ...q } = p as Record<string, unknown> & typeof p;
  void specular; void shininess; void reflectivity; void combine; void specularMap;
  const m = /_paint/.test(key) // painted metal gets a clear lacquer coat: the sky streak on top of a coloured base
    ? Object.assign(new THREE.MeshPhysicalMaterial(q as THREE.MeshPhysicalMaterialParameters), { clearcoat: 0.4, clearcoatRoughness: 0.22 }) /* colour pass: 0.55 mirrored grey sky over the whole olive skin */
    : new THREE.MeshStandardMaterial(q as THREE.MeshStandardMaterialParameters);
  const [r, mt, mot, grain, bmp] = surf(key, m.color, !!m.map);
  m.roughness = r; m.metalness = mt;
  // weak emissive was a painted sheen for twoTone (brass, copper, glass): real light and the env do that now
  if (m.emissiveIntensity <= 0.5) m.emissive.set(0);
  if (bumpMap) { m.bumpMap = bumpMap as THREE.Texture; m.bumpScale = (bumpScale as number) ?? 1; }
  else if (m.map && bmp) { m.bumpMap = m.map; m.bumpScale = bmp; }
  detail(m, mot, grain);
  const g = /_alu|chrome/.test(key) ? 2.4   : /_paint/.test(key) ? 1.4 : mt > 0.5 ? 2.0 : 0; // reflection gain over the place's sky
  if (g) REFL.set(m, g);
  cache.set(key, m);
  return m;
};
let raw = 0;
/** drop-in for `new THREE.MeshLambertMaterial(p)` in set code: Standard under REAL, plain Lambert otherwise */
export const realMat = (p: THREE.MeshLambertMaterialParameters, key = "raw" + raw++) =>
  (REAL ? realStd(key, p) : new THREE.MeshLambertMaterial(p)) as unknown as THREE.MeshLambertMaterial;

// ---------------- light rig ----------------
const cv = new THREE.Color();
/** sun + hemi from the preset's two-tone colours (lit / shade are linear albedo multipliers) */
export const rig = (L: LightPreset, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight) => {
  const lit = cv.setRGB(...L.lit), m = Math.max(lit.r, lit.g, lit.b);
  sun.color.setRGB(lit.r / m, lit.g / m, lit.b / m); sun.intensity = Math.PI * m * RIG.sun;
  const s = L.shade, n = Math.max(...s);
  hemi.color.setRGB(s[0] / n, s[1] / n, s[2] / n); hemi.groundColor.copy(hemi.color).multiplyScalar(0.55);
  hemi.intensity = Math.PI * n * RIG.hemi;
};

let envTex: THREE.Texture | null = null;
/** outdoor places: reflections come from the place's own sky (gradient, sun, clouds, ground below) at intensity i,
 *  not the grey studio room. Without it, outdoor metal and paint mirror an indoor room and read matte (bomber test). */
export type SkyEnv = { top: string; hor: string; ground: string; sun: string; cloud: string; i: number; sunI?: number };
const SKY_ENVS = new Map<string, SkyEnv>();
export const skyEnv = (light: string, o: SkyEnv) => void SKY_ENVS.set(light, o);
const skyTex = new Map<string, THREE.Texture>();
const skyScene = (o: SkyEnv, sun: THREE.Vector3) => {
  const lin = (h: string) => new THREE.Color(h); // working space = linear
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: lin(o.top) }, uHor: { value: lin(o.hor) }, uGnd: { value: lin(o.ground) }, uSun: { value: lin(o.sun) },
      uCl: { value: lin(o.cloud) }, uDir: { value: sun.clone().normalize() }, uSI: { value: o.sunI ?? 24 } },
    vertexShader: `varying vec3 vD; void main() { vD = normalize( position ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uTop, uHor, uGnd, uSun, uCl, uDir; uniform float uSI;
      float h( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
      float n( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
        return mix( mix( mix( h( i ), h( i + vec3( 1, 0, 0 ) ), f.x ), mix( h( i + vec3( 0, 1, 0 ) ), h( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                    mix( mix( h( i + vec3( 0, 0, 1 ) ), h( i + vec3( 1, 0, 1 ) ), f.x ), mix( h( i + vec3( 0, 1, 1 ) ), h( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
      void main() { vec3 d = normalize( vD ); float y = d.y;
        vec3 c = y > 0.0 ? mix( uHor, uTop, pow( y, 0.55 ) ) : mix( uHor * 0.9, uGnd, smoothstep( 0.0, 0.25, -y ) );
        float cl = smoothstep( 0.52, 0.72, n( d * 5.0 ) * 0.65 + n( d * 13.0 ) * 0.35 ) * smoothstep( 0.02, 0.12, y ) * ( 1.0 - smoothstep( 0.45, 0.8, y ) );
        c = mix( c, uCl * 1.4, cl );
        float s = max( dot( d, uDir ), 0.0 );
        c += uSun * ( uSI * pow( s, 900.0 ) + 0.6 * pow( s, 12.0 ) );
        gl_FragColor = vec4( c, 1.0 ); }`,
  });
  const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), m));
  return sc;
};
/** the scene environment for a shot: its place's sky if the light registered one (sun at the shot's sun direction), else the room */
export const envFor = (gl: THREE.WebGLRenderer, light?: string, sun?: THREE.Vector3, shot = 0): { tex: THREE.Texture; i: number } => {
  const o = light ? SKY_ENVS.get(light) : undefined;
  if (o && sun) {
    const k = light + "|" + shot;
    let t = skyTex.get(k);
    if (!t) { const pm = new THREE.PMREMGenerator(gl); t = pm.fromScene(skyScene(o, sun), 0).texture; pm.dispose(); skyTex.set(k, t); }
    return { tex: t, i: o.i };
  }
  if (!envTex) { const pm = new THREE.PMREMGenerator(gl); envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
  return { tex: envTex, i: RIG.env };
};

// ---------------- local lamps ----------------
type Lamp = { l: THREE.Light; room: number; p: THREE.Vector3; noShadow?: boolean };
const LAMPS: Lamp[] = [];
const MAX_SHADOWS = 3;
const ORIGINS = Object.values(ROOMS).map((r) => new THREE.Vector3(...r));
/** index of the room (kit.ts ROOMS origin) nearest to p: lamps light only their own room */
const roomOf = (p: THREE.Vector3) => { let bi = 0; ORIGINS.forEach((o, i) => { if (o.distanceTo(p) < ORIGINS[bi].distanceTo(p)) bi = i; }); return bi; };
/** a real ceiling lamp at world (x, y, z) shining down: candela, colour, cone half-angle, range. Under REAL it hides the
 *  painted pool() decal it replaces (pass it as `fake`); sets without lamp() keep their pools. No-op unless REAL. */
export const lamp = (parent: THREE.Object3D, x: number, y: number, z: number, hex: string, cd: number, angle = 1.15, dist = 9, fake?: THREE.Object3D) => {
  if (!REAL) return null;
  if (fake) fake.visible = false;
  const l = new THREE.SpotLight(hex, cd, dist, angle, 0.85, 2);
  l.position.set(x, y, z); l.target.position.set(x, y - 1, z);
  l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; l.shadow.camera.near = 0.1;
  parent.add(l, l.target);
  LAMPS.push({ l, room: roomOf(l.position), p: l.position.clone() });
  return l;
};
/** a real small light (a glowing fixture: spit heater, fridge, bug zapper) at world p, no shadow; hides `fake` glow */
export const bulb = (parent: THREE.Object3D, p: THREE.Vector3, hex: string, cd: number, dist = 3, fake?: THREE.Object3D) => {
  if (!REAL) return null;
  if (fake) fake.visible = false;
  const l = new THREE.PointLight(hex, cd, dist, 2);
  l.position.copy(p); parent.add(l);
  LAMPS.push({ l, room: roomOf(p), p: p.clone(), noShadow: true });
  return l;
};
/** per frame: only the camera's room has its lamps on; its 3 lamps nearest to `focus` cast shadows */
export const updateLamps = (cam: THREE.Vector3, focus: THREE.Vector3) => {
  const room = roomOf(cam);
  const on = LAMPS.filter((a) => (a.l.visible = a.room === room) && !a.noShadow);
  on.sort((a, b) => a.p.distanceTo(focus) - b.p.distanceTo(focus));
  on.forEach((a, i) => (a.l.castShadow = i < MAX_SHADOWS));
};

/** opt-in per light preset (call after registerLight in a set converted to lamps): the "bright night" lifted black
 *  point drops to a real floor, since the lamps now make the contrast. Unconverted presets keep their grade. */
export const realGrade = (name: string) => {
  if (!REAL) return;
  const ky = GRADES[name].ky;
  GRADES[name] = { ...GRADES[name], ky: [0.045, 0.15, 0.33, ...ky.slice(3)] };
};
