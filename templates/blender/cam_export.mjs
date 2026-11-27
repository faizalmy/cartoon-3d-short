// Export the film camera for Blender (references/blender-world.md): one row per frame with pos, look, fov. Copy into the project's scripts/ (it needs the project's esbuild).
import { createRequire } from "node:module"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const { build } = createRequire(path.join(process.cwd(), "x.js"))("esbuild");
const dir = path.resolve("src/videos/bank");
const entry = `export { SHOTS, camAt, dofAt, shotAt } from ${JSON.stringify(path.join(dir, "story.ts"))}; export { ROOMS } from ${JSON.stringify(path.join(dir, "kit.ts"))};` + (process.env.CHR_FROM ? ` export { at } from ${JSON.stringify(path.join(dir, process.env.CHR_FROM))};` : "");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "probe-")), outfile = path.join(tmp, "p.mjs");
await build({ stdin: { contents: entry, resolveDir: dir, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile, logLevel: "error", loader: { ".woff2": "empty", ".png": "empty", ".jpg": "empty" } });
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === "measureText" ? () => ({ width: 10 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h), width: w, height: h }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : typeof k === "string" ? () => {} : undefined), set: (t, k, v) => ((t[k] = v), true) });
const canvas = () => ({ width: 300, height: 150, style: {}, getContext: () => ctx, toDataURL: () => "", addEventListener() {}, setAttribute() {}, removeAttribute() {}, appendChild() {} });
globalThis.document = { createElement: canvas, createElementNS: canvas, fonts: { add() {}, load: async () => [] } };
globalThis.window ??= globalThis; globalThis.FontFace ??= class { load() { return Promise.resolve(this); } };
const m = await import(outfile);
const [a, b, room = "example", out = "blender/cam.json"] = process.argv.slice(2);
if (!a || !b) { console.error("usage: node scripts/cam_export.mjs <first frame> <end frame, not included> [room key in kit.ts ROOMS] [out json]"); process.exit(1); }
const R = m.ROOMS[room], rel = (v) => v.map((x, k) => x - R[k]), rows = [];
// camAt, not the raw keys: the life layer's orbit and the kicks are in it. Positions are metres from the room origin
for (let f = +a; f < +b; f++) { const s = m.shotAt(f), c = m.camAt(s.id, f); const row = { f, pos: rel(c.pos), look: rel(c.look), fov: c.fov, roll: c.roll };
  if (process.env.CHR) { const p = m.at(process.env.CHR, f, 1.0), d = c.look.map((v, k) => v - c.pos[k]), L = Math.hypot(...d); row.chr = [p[0] - R[0], p[2] - R[2]]; row.depth = p.reduce((s2, v, k) => s2 + (v - c.pos[k]) * d[k] / L, 0); } // CHR=<cast key> CHR_FROM=scenes/<set>.ts
  rows.push(row); }
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(rows));
console.log(`wrote ${rows.length} frames to ${out} (room ${room})`);
