// Export the film's timeline from the owner modules (no browser): shots, cuts, crossfades, who is on screen, and
// every balance tag's value at its keyframes and per shot. For QA reviewers and short_qa.py.
//   node scripts/export_timeline.mjs [src/videos/bank] > out/qa/timeline.json
// Bundles scenes/index.ts with esbuild for node. A stub `document` lets the canvas-drawing modules load (nothing is
// drawn here; only pure data functions are called).
import { build } from "esbuild";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = path.resolve(process.argv[2] || "src/videos/bank");
const entry = `
import { OWNERS } from ${JSON.stringify(path.join(dir, "scenes/index.ts"))};
import { tagValue, tagDim } from ${JSON.stringify(path.join(dir, "kit.ts"))};
export { OWNERS, tagValue, tagDim };`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bank-tl-"));
const outfile = path.join(tmp, "tl.mjs");
await build({ stdin: { contents: entry, resolveDir: dir, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile,
  logLevel: "error", loader: { ".woff2": "empty", ".png": "empty", ".jpg": "empty" } });

// stub canvas: every method is a no-op, measureText has a width, getImageData has data
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === "measureText" ? () => ({ width: 10 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h), width: w, height: h }) : k === "canvas" ? undefined : () => ctx), set: (t, k, v) => ((t[k] = v), true) });
const canvas = () => ({ width: 300, height: 150, style: {}, getContext: () => ctx, toDataURL: () => "", addEventListener() {} });
globalThis.document = { createElement: canvas, createElementNS: canvas, fonts: { add() {}, load: async () => [] } };
globalThis.window ??= globalThis;
globalThis.FontFace ??= class { load() { return Promise.resolve(this); } };

const { OWNERS, tagValue, tagDim } = await import(outfile);
fs.rmSync(tmp, { recursive: true, force: true });

const shots = [], tags = [];
for (const o of OWNERS) {
  for (const s of o.shots) {
    const mid = Math.floor((s.a + s.b) / 2);
    const onScreen = (f) => { try { return o.people(s.key, f).map((p) => p.key); } catch (e) { return [`ERR ${e.message}`]; } };
    const keys = [...new Set([...onScreen(s.a), ...onScreen(mid), ...onScreen(s.b - 1)])];
    const val = (k, f) => (o.tags[k] ? { v: tagValue(o.tags[k], f), dim: +tagDim(o.tags[k], f).toFixed(2) } : null);
    shots.push({ owner: o.name, key: s.key, scene: s.scene, a: s.a, b: s.b, light: s.light, xfade: s.xfade ?? 0,
      cuts: (s.cams || []).filter((k) => k.cut).map((k) => k.f),
      people: keys.map((k) => ({ key: k, start: val(k, s.a), mid: val(k, mid), end: val(k, s.b - 1) })) });
  }
  for (const [k, d] of Object.entries(o.tags))
    tags.push({ owner: o.name, person: k, keys: d.v.map((x) => ({ from: x.f, lands: x.f + (x.dur ?? 14), v: x.v, shown: tagValue(d, x.f + (x.dur ?? 14)) })), dim: d.dim ?? [], punch: d.punch ?? [] });
}
shots.sort((p, q) => p.a - q.a);
const gaps = [];
for (let i = 1; i < shots.length; i++) if (shots[i].a !== shots[i - 1].b) gaps.push([shots[i - 1].b, shots[i].a]);
// short_qa.py format: shot ids in film order, crossfade windows, planned cuts
const qa = { shots: shots.map((s, i) => ({ id: i + 1, a: s.a, b: s.b })), xfade: shots.filter((s) => s.xfade).map((s) => [s.a - s.xfade / 2, s.a + s.xfade / 2]),
  planned: shots.flatMap((s) => s.cuts.map((f) => [f, f])) };
process.stdout.write(JSON.stringify({ total: shots.at(-1)?.b, gaps, shots, tags, qa }, null, 1) + "\n");
