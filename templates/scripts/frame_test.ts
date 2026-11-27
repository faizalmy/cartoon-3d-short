// Self-check for frame() in kit.ts. Run from a project that has esbuild:
//   npx esbuild <skill>/templates/scripts/frame_test.ts --bundle --platform=node --format=esm --outfile=/tmp/frame_test.mjs && node /tmp/frame_test.mjs
import { frame, SIZES, Size, V3 } from "../engine/src/videos/bank/kit";
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** screen position, -1..1 across the 9:16 frame */
const proj = (c: { pos: V3; look: V3; fov?: number }, p: V3) => { const d = norm(sub(c.look, c.pos)), r = norm(cross(d, [0, 1, 0])), u = cross(r, d), v = sub(p, c.pos), k = 1 / Math.tan((c.fov! * Math.PI) / 360) / dot(v, d); return [(dot(v, r) * k * 16) / 9, dot(v, u) * k]; };
let bad = 0; const say = (ok: boolean, s: string) => { if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", s); };
const P: V3 = [2, 0, -3], h = 1.75, dist: number[] = [];
for (const size of Object.keys(SIZES) as Size[]) for (const [az, el] of [[0, 0], [35, 8], [-120, 20]]) {
  const [part, fill] = SIZES[size], c = frame([{ p: P, h }], size, { az, el, fov: 44 });
  const top = proj(c, [P[0], h, P[2]]), bot = proj(c, [P[0], h - part * h, P[2]]), got = (top[1] - bot[1]) / 2;
  const wide = size === "ECU" ? 9 : (part * h * Math.cos((el * Math.PI) / 180)) / (0.5 / (0.9 * 9 / 16)), want = Math.min(fill, wide);
  if (!az) dist.push(Math.hypot(...sub(c.pos, c.look)));
  say(Math.abs(got - want) < 0.05 && Math.abs(top[0]) < 0.03 && Math.abs(top[1] + bot[1]) < 0.2, `${size} az ${az} el ${el}: fills ${got.toFixed(2)} (want ${want.toFixed(2)}), centre y ${((top[1] + bot[1]) / 2).toFixed(2)}`);
}
say(dist.every((d, i) => !i || d > dist[i - 1] * 1.15), `each size stands further back than the one before: ${dist.map((d) => d.toFixed(2)).join(" ")}`);
const two = frame([{ p: [0, 0, 0] }, { p: [1.6, 0, -0.5] }], "MS", { az: 20 }), a = proj(two, [-0.25, 1.75, 0]), b = proj(two, [1.85, 1.75, -0.5]);
say(Math.abs(a[0]) <= 0.95 && Math.abs(b[0]) <= 0.95, `two subjects both inside the width: ${a[0].toFixed(2)} ${b[0].toFixed(2)}`);
say(Math.abs(proj(frame([{ p: [0, 0, 0] }], "MS", { sx: 0.4 }), [0, 1.2, 0])[0] - 0.4) < 0.02, "sx 0.4 puts the subject 0.4 right of centre");
say(frame([{ p: [0, 0, 0] }], "WS", { el: -30 }).pos[1] >= 0.12, "a low camera stays above the ground");
process.exit(bad ? 1 : 0);
