// Camera speed per frame for the whole film (no browser): projects three points along each frame's view ray (0.5x,
// 1x, 3x the look distance) through this frame's and the previous frame's camera, and reports the largest screen
// motion in px at a 720 px short side (reference: median move peak ~14 px/f, p75 25). Per shot: max, p90.
//   node scripts/cam_speed.mjs [src/videos/bank] > out/qa/cam_speed.json
import { build } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const dir = path.resolve(process.argv[2] || "src/videos/bank");
const entry = `export { SHOTS, camAt, TOTAL } from ${JSON.stringify(path.join(dir, process.env.STORY || "story.ts"))};`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bank-cs-")), outfile = path.join(tmp, "cs.mjs");
await build({ stdin: { contents: entry, resolveDir: dir, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile,
  logLevel: "error", loader: { ".woff2": "empty", ".png": "empty", ".jpg": "empty" } });
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === "measureText" ? () => ({ width: 10 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h), width: w, height: h }) : k === "canvas" ? undefined : () => ctx), set: (t, k, v) => ((t[k] = v), true) });
const canvas = () => ({ width: 300, height: 150, style: {}, getContext: () => ctx, toDataURL: () => "", addEventListener() {}, setAttribute() {}, removeAttribute() {}, appendChild() {} });
globalThis.document = { createElement: canvas, createElementNS: canvas, fonts: { add() {}, load: async () => [] } };
globalThis.window ??= globalThis; globalThis.FontFace ??= class { load() { return Promise.resolve(this); } };
const { SHOTS, camAt } = await import(outfile);
fs.rmSync(tmp, { recursive: true, force: true });
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const proj = (c, p) => { // screen px at 720 short side (y down), 16:9
  const fw = norm(sub(c.look, c.pos)), r = norm(cross(fw, [0, 1, 0])), up = cross(r, fw), d = sub(p, c.pos), z = dot(d, fw);
  const k = 360 / Math.tan((c.fov * Math.PI) / 360) / z; return [dot(d, r) * k, -dot(d, up) * k];
};
const out = [];
for (const s of SHOTS) {
  const v = [];
  for (let f = s.a + 1; f < s.b; f++) {
    const c0 = camAt(s.id, f - 1), c1 = camAt(s.id, f), fw = sub(c1.look, c1.pos);
    let m = 0;
    for (const k of [0.5, 1, 3]) { const p = [c1.pos[0] + fw[0] * k, c1.pos[1] + fw[1] * k, c1.pos[2] + fw[2] * k], a = proj(c0, p), b = proj(c1, p); m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); }
    v.push(m);
  }
  const srt = [...v].sort((a, b) => a - b), p = (q) => +(srt[Math.floor(q * (srt.length - 1))] ?? 0).toFixed(1);
  out.push({ key: s.key, owner: s.owner.name, a: s.a, b: s.b, max: p(1), p90: p(0.9), med: p(0.5), still: +(v.filter((x) => x < 0.3).length / Math.max(1, v.length)).toFixed(2) });
}
console.log(JSON.stringify(out));
