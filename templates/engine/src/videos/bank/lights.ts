// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
import { GRADES, GRADE_STRENGTH, GradeParams } from "./grade";
export type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  sunWorld?: [number, number, number]; // one key direction for the whole place (local direction TO the sun); overrides the camera-relative az/el
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
/** built-in presets; scene owners add their own with registerLight() from their own module (never edit this file) */
export type LightName = string;
export const LIGHTS: Record<LightName, LightPreset> = {
  // moonlight: a cool, fairly bright key so ink edges and painted facades still read; shadows lifted violet, never black.
  // The warm light of the town comes from emissive windows and lamps (bloom), not from this preset.
  night: {
    az: 35, el: 30,
    lit: [0.72, 0.78, 1.12], shade: [0.2, 0.19, 0.36], lift: [0.05, 0.04, 0.12], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.84, 0.86, 1.04], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.86, 0.86, 1.0],
    blob: [0.5, 0.48, 0.66], actorShadow: false,
    top: "#1a1a48", hor: "#6f63bd", skyCurve: [0.0, 0.5, 0.6], fog: "#5d52a6", fogNear: 30, fogFar: 280, sunDisc: "#fff1cf",
    sunCol: "#c8d2ff", sunI: 1.6, sky: "#5a5ab0", ground: "#2a2440", hemiI: 0.4,
    bias: -0.00025, normalBias: 0.015,
  },
  // the dark stage: one warm bulb straight overhead, everything else falls to a deep plum
  bulb: {
    az: 170, el: 72,
    lit: [1.55, 1.22, 0.8], shade: [0.07, 0.06, 0.12], lift: [0.03, 0.02, 0.06], lambert: 0.45, sideK: 0.8, term: 0.15,
    charTint: [1.0, 0.9, 0.76], charShade: 0.8, charGrad: 0.1, bodyGrad: 0.3, sideTint: [0.8, 0.76, 0.86],
    blob: [0.3, 0.26, 0.36], actorShadow: true,
    top: "#0d0a14", hor: "#151020", skyCurve: [0.0, 0.5, 0.6], fog: "#120e1b", fogNear: 10, fogFar: 46, sunDisc: "#000000",
    sunCol: "#ffd9a0", sunI: 3.0, sky: "#2a2030", ground: "#120e18", hemiI: 0.2,
    bias: -0.0004, normalBias: 0.02,
  },
  // bright warm interior (lab, school, kitchens): ceiling lamps from above-front, soft violet shade, never black
  room: {
    az: 150, el: 58,
    lit: [1.42, 1.3, 1.08], shade: [0.36, 0.33, 0.46], lift: [0.06, 0.05, 0.1], lambert: 0.4, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.95, 0.88], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.86, 0.84, 0.94],
    blob: [0.55, 0.5, 0.62], actorShadow: true,
    top: "#2a2230", hor: "#3a3040", skyCurve: [0.0, 0.5, 0.6], fog: "#3a3040", fogNear: 30, fogFar: 120, sunDisc: "#000000",
    sunCol: "#fff0d8", sunI: 3.2, sky: "#b8a8b0", ground: "#6a5a58", hemiI: 0.45,
    bias: -0.0004, normalBias: 0.02,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  night: {
    sky: { c: ["#7a6cc6", "#5d52ad", "#3e3889", "#272664", "#141640"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1c2a5e", mid: "#22397a", far: "#5a54a6", crest: "#7e86d6", trough: "#10183c", glint: "#ffe2a0", shade: [0.5, 0.5, 0.72] },
    cloud: { lit: "#a59bd8", mid: "#7a70b8", shade: "#4c4588" },
    bounce: [0, 0, 0],
    sat: 1.05,
  },
  bulb: {
    sky: { c: ["#120e1b", "#100c18", "#0e0b15", "#0c0912", "#0a0810"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1c2a5e", mid: "#22397a", far: "#5a54a6", crest: "#7e86d6", trough: "#10183c", glint: "#ffe2a0", shade: [0.5, 0.5, 0.72] },
    cloud: { lit: "#2a2030", mid: "#221a28", shade: "#1a1420" },
    bounce: [0.02, 0.01, 0.0],
    sat: 1.05,
  },
  room: {
    sky: { c: ["#3a3040", "#342a3a", "#2e2534", "#28202e", "#221b28"], e: [0, 3, 8, 16, 40] },
    water: { near: "#1c2a5e", mid: "#22397a", far: "#5a54a6", crest: "#7e86d6", trough: "#10183c", glint: "#ffe2a0", shade: [0.5, 0.5, 0.72] },
    cloud: { lit: "#3a3040", mid: "#30283a", shade: "#262030" },
    bounce: [0.03, 0.02, 0.01],
    sat: 1.06,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
};

/** per-light extras world.ts and cast.ts read: sky = what hangs in the sky dome (sun disc, moon, nothing in a closed
 *  room); contact = linear RGB of the multiply contact blob under standing cards */
export type LightFx = { sky: "sun" | "moon" | "none"; contact: C3 };
export const LIGHT_FX: Record<LightName, LightFx> = {
  night: { sky: "moon", contact: [0.16, 0.15, 0.3] },
  bulb: { sky: "none", contact: [0.1, 0.08, 0.16] },
  golden: { sky: "sun", contact: [0.24, 0.2, 0.33] },
  room: { sky: "none", contact: [0.26, 0.22, 0.32] },
};
/** add a light preset under a new name (call it at the top level of your scene module). Unset parts copy `room`.
 *  grade = colour-grade preset (default: room's) at strength (default: room's). */
export const registerLight = (name: string, o: { preset?: Partial<LightPreset>; look?: Partial<WorldLook>; fx?: Partial<LightFx>; grade?: Partial<GradeParams>; strength?: number }) => {
  LIGHTS[name] = { ...LIGHTS.room, ...o.preset };
  LOOK[name] = { ...LOOK.room, ...o.look };
  LIGHT_FX[name] = { ...LIGHT_FX.room, ...o.fx };
  GRADES[name] = { ...GRADES.room, ...o.grade };
  GRADE_STRENGTH[name] = o.strength ?? GRADE_STRENGTH.room;
};
