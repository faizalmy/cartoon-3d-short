// plan_lint: picture-plan checks before a render (no browser). Reads the film's story.ts (SHOTS, camAt), the voice word
// files, and a hand-written sidecar plan.json beside story.ts. Checks (from the 2026-11-18 outside-skill study):
//   1 NAMED   every thing the voice names is on screen within +-15 f (0.5 s) of its word        FAIL on any miss
//   2 SENT    each sentence shows one of its named things while it is spoken                   FAIL under 90 %
//   3 REST    camera speed in the 6 f before each named word (px/f, cam_speed scale)           WARN only, report
//   4 FACE    a face by 1.5 s (only when the range starts at the first shot), never 6 s without one   WARN only (needs "faces")
//   7 SAME    no more than 3 shots in a row with the same subject and the same framing size    FAIL
//   8 PATH    the camera never passes through set geometry (FAIL) or comes within 0.2 m of it (WARN); needs
//             scenes/index.ts exporting OWNERS (each owner's build() is run in node, cards and effects excluded)
//   9 BODY    no set part through a character's body (FAIL); a body seen through gaps (fence slats) or a face blocked
//             by the set (WARN). Needs OWNERS; uses crownOf from toon.ts beside story.ts for the figure height
//   10 SAFE   no card turned more than 60 deg from the lens (FAIL; over 50 WARN): a yaw away or a steep camera
//   11 SOUND  every action in plan.json "sound" has a cue within +-3 f, every place shot sits on its ambience bed (FAIL);
//             music entering at frame 0, shots with no place, whoosh cues (WARN). Reads out/audio/cues.json
//   12 WORLD  every shot names a moving world element in "alive", every sound action its fx card in "sound.fx", every
//             fx name is a toon.ts export (FAIL); "alive" naming a character, an fx card no film .ts uses (WARN).
//             Absent keys count as empty
//   13 DIRECT every shot has an "intent" line (20 words or fewer) and the film a "camera_idea"   WARN only, report
//   14 FRAME  the subject's head is whole inside the frame (CROP) and the lens is 0.5 m or more from it (CAMFACE): FAIL on a
//             run of 3 frames or more; a head under 2 % of the frame height is a WARN. Needs plan.json "frame" and a set file
//             that exports at(key, f, dy) (the character's world position). It does not see what hides a subject
// Run from the project root (esbuild resolves from there):
//   node <skill>/templates/scripts/plan_lint.mjs [src/videos/bank]        exit 1 on any FAIL
// plan.json (paths relative to the project root; labels like cuts.ts W: lowercased, punctuation stripped, '#k' for the
// k-th time in that word file):
//   { "words": { "3": "voice/final3/s3_words.json" },       word files [{w, s, e, f?}]; f missing = round(s * 30)
//     "shows": { "c3h": ["fridge"] },                       per shot key: thing ids on screen, subject first
//     "faces": ["dave", "truthseeker"],                    optional: thing ids that are characters (check 4 skips without it)
//     "named": { "3:fridge": "fridge", "3:argument": "skip: an idea, the thread shows it" },
//     "alive": { "c3h": ["fridge light", "steam"], "c3d": ["skip: phone insert, still"] },   per shot key (check 12)
//     "intent": { "c3h": "The fridge is the only other thing awake." }, "camera_idea": "the watcher",   (check 13)
//     "frame": { "from": "scenes/example_set.ts", "subjects": { "c3h": ["dave"], "c3l": "skip: no one in it" },   (check 14)
//                "height": { "dave": 1.75 }, "sit": { "dave": [[412, 520, 1.0]] } },   height in m; sit = [from f, to f, height]
//     "sound": { "actions": ["3:hits", "3:slams", 412],               optional (check 11 skips without it)
//                "fx": { "3:hits": "fxBurst", "3:slams": ["fxPuff", "fxStars"], "412": "skip: off screen" },   (check 12)
//                "places": { "amb_bedroom": ["c3b", "c3g"], "amb_server_hall": ["c3l"] },
//                "cues": "out/audio/cues.json", "music": "assets/music/plan.json" } }
import { createRequire } from "node:module";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const FPS = 30, NEAR = 15, REST_F = 6, REST_PX = 2, SENT_MIN = 0.9, RUN_MAX = 3, FACE_BY = 45, FACE_GAP = 180;
const dir = path.resolve(process.argv[2] || "src/videos/bank");
const plan = JSON.parse(fs.readFileSync(path.resolve(dir, process.env.PLAN || "plan.json"), "utf8"));

// ---- load story.ts the way cam_speed.mjs does (browser globals stubbed) ----
const { build } = createRequire(path.join(process.cwd(), "x.js"))("esbuild");
const ownersTs = path.join(dir, "scenes", "index.ts"), hasOwners = fs.existsSync(ownersTs) && process.env.NO_PATH !== "1";
const hasAt = !!plan.frame?.from && /export (const|function) at\b/.test(fs.readFileSync(path.join(dir, plan.frame.from), "utf8")); // a set file without it must not break the bundle
const entry = `export { SHOTS, camAt } from ${JSON.stringify(path.join(dir, process.env.STORY || "story.ts"))};` +
  (hasOwners ? `\nexport { OWNERS } from ${JSON.stringify(ownersTs)};\nexport * as THREE from "three";` : "") +
  (hasOwners && fs.existsSync(path.join(dir, "toon.ts")) ? `\nexport { crownOf } from ${JSON.stringify(path.join(dir, "toon.ts"))};` : "") +
  (hasAt ? `\nexport { at as subjectAt } from ${JSON.stringify(path.join(dir, plan.frame.from))};` : "");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "plan-lint-")), outfile = path.join(tmp, "pl.mjs");
await build({ stdin: { contents: entry, resolveDir: dir, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile,
  logLevel: "error", loader: { ".woff2": "empty", ".png": "empty", ".jpg": "empty" } });
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === "measureText" ? () => ({ width: 10 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h), width: w, height: h }) : k === "canvas" ? undefined : () => ctx), set: (t, k, v) => ((t[k] = v), true) });
const canvas = () => ({ width: 300, height: 150, style: {}, getContext: () => ctx, toDataURL: () => "", addEventListener() {}, setAttribute() {}, removeAttribute() {}, appendChild() {} });
globalThis.document = { createElement: canvas, createElementNS: canvas, fonts: { add() {}, load: async () => [] } };
globalThis.window ??= globalThis; globalThis.FontFace ??= class { load() { return Promise.resolve(this); } };
const { SHOTS, camAt, OWNERS, THREE, crownOf, subjectAt } = await import(outfile);
fs.rmSync(tmp, { recursive: true, force: true });

// ---- words, labels, sentences ----
const lab = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
const W = new Map(), sentences = [];
let lo = Infinity, hi = -Infinity;
for (const [sc, file] of Object.entries(plan.words)) {
  const ws = JSON.parse(fs.readFileSync(path.resolve(file), "utf8")), seen = {};
  let cur = [];
  for (const w of ws) {
    const f = w.f ?? Math.round(w.s * FPS), l = lab(w.w);
    if (!l) continue;
    seen[l] = (seen[l] ?? 0) + 1;
    const key = `${sc}:${l}${seen[l] > 1 ? "#" + seen[l] : ""}`;
    const end = f + Math.round((w.e - w.s) * FPS);
    W.set(key, f); cur.push({ key, f, end }); lo = Math.min(lo, f); hi = Math.max(hi, end);
    if (/[.?!]["')\]]*$/.test(w.w)) { sentences.push(cur); cur = []; }
  }
  if (cur.length) sentences.push(cur);
}

// ---- shots in range, with their tags ----
if (lo === Infinity) { lo = SHOTS[0]?.a ?? 0; hi = SHOTS.at(-1)?.b - 1 ?? 0; } // a silent film: every shot is in range
const shots = SHOTS.filter((s) => s.b > lo && s.a <= hi).map((s) => ({ s, key: s.key ?? String(s.id), a0: s.a - Math.floor((s.xfade ?? 0) / 2), shows: plan.shows[s.key ?? String(s.id)] ?? null }));
const shownAt = (thing, f0, f1) => shots.some((x) => x.shows?.includes(thing) && x.a0 <= f1 && x.s.b > f0);
const named = Object.entries(plan.named).map(([k, v]) => ({ k, f: W.get(k), skip: v.startsWith("skip:") ? v.slice(5).trim() : null, thing: v }));
let fails = 0;
const out = (s) => console.log(s);
const bad = named.filter((n) => n.f === undefined);
if (bad.length) { out(`ERROR unknown word labels: ${bad.map((n) => n.k).join(", ")}`); process.exit(2); }
const untagged = shots.filter((x) => !x.shows);
out(`plan_lint ${path.relative(process.cwd(), dir)}: frames ${lo}-${hi}, ${shots.length} shots (${untagged.length} untagged), ${named.length} named, ${sentences.length} sentences`);
if (untagged.length) out(`  untagged shots (count as showing nothing): ${untagged.map((x) => x.key).join(" ")}`);

// 1 NAMED
const live = named.filter((n) => !n.skip);
const miss1 = live.filter((n) => !shownAt(n.thing, n.f - NEAR, n.f + NEAR));
if (miss1.length) fails++;
out(`\n1 NAMED  ${miss1.length ? "FAIL" : "PASS"}  ${live.length - miss1.length}/${live.length} on screen within ${NEAR} f; ${named.length - live.length} skipped with a reason`);
for (const n of miss1) out(`    miss  ${n.k} (f ${n.f}) -> "${n.thing}" not in any shot from ${n.f - NEAR} to ${n.f + NEAR}`);

// 2 SENT
const rows2 = sentences.map((ws) => {
  const f0 = ws[0].f, f1 = ws[ws.length - 1].end, things = live.filter((n) => n.f >= f0 && n.f <= f1).map((n) => n.thing);
  return { text: ws.map((w) => w.key.split(":")[1].replace(/#\d+$/, "")).join(" "), f0, things, ok: things.some((t) => shownAt(t, f0, f1)) };
});
// a silent film (no word files) has no sentences: n/a, not a 0 % fail (jensen-gta-short, 2026-11-24)
const ok2 = rows2.filter((r) => r.ok).length, share = rows2.length ? ok2 / rows2.length : 1;
if (share < SENT_MIN) fails++;
out(`\n2 SENT   ${!rows2.length ? "n/a  (no voice)" : `${share < SENT_MIN ? "FAIL" : "PASS"}  ${ok2}/${rows2.length} sentences (${Math.round(share * 100)} %, need ${SENT_MIN * 100} %)`}`);
for (const r of rows2.filter((r) => !r.ok)) out(`    ${r.things.length ? "not shown" : "untagged "}  f ${r.f0}  "${r.text.slice(0, 70)}"`);

// 3 REST (same metric as cam_speed.mjs: max screen motion of points at 0.5x, 1x, 3x the look distance, 720 px scale)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const proj = (c, p) => { const fw = norm(sub(c.look, c.pos)), r = norm(cross(fw, [0, 1, 0])), up = cross(r, fw), d = sub(p, c.pos), z = dot(d, fw), k = 360 / Math.tan((c.fov * Math.PI) / 360) / z; return [dot(d, r) * k, -dot(d, up) * k]; };
const speed = (id, f) => { const c0 = camAt(id, f - 1), c1 = camAt(id, f), fw = sub(c1.look, c1.pos); let m = 0; for (const k of [0.5, 1, 3]) { const p = [c1.pos[0] + fw[0] * k, c1.pos[1] + fw[1] * k, c1.pos[2] + fw[2] * k], a = proj(c0, p), b = proj(c1, p); m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); } return m; };
const shotOf = (f) => { let s = SHOTS[0]; for (const x of SHOTS) if (x.a <= f) s = x; return s; };
const rows3 = live.map((n) => {
  const v = []; for (let f = n.f - REST_F; f <= n.f; f++) { const s = shotOf(f); if (f > s.a) v.push(speed(s.id, f)); }
  return { n, px: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0 };
});
const srt = rows3.map((r) => r.px).sort((a, b) => a - b), med = srt[Math.floor((srt.length - 1) / 2)] ?? 0;
const rest = rows3.filter((r) => r.px < REST_PX).length;
out(`\n3 REST   ${rest === rows3.length ? "PASS" : "WARN"}  ${rest}/${rows3.length} named words on a resting camera (< ${REST_PX} px/f over the ${REST_F} f before); median ${med.toFixed(1)} px/f`);
for (const r of rows3.filter((r) => r.px >= REST_PX).sort((a, b) => b.px - a.px).slice(0, 8)) out(`    moving  ${r.n.k} (f ${r.n.f})  ${r.px.toFixed(1)} px/f`);

// 4 FACE (from V1.2 of the outside skill, 2026-11-19): spans of the range with no shot showing a face
if (plan.faces) {
  const isFace = (x) => x.shows?.some((t) => plan.faces.includes(t));
  const spans = shots.filter(isFace).map((x) => [Math.max(lo, x.a0), Math.min(hi, x.s.b)]).sort((a, b) => a[0] - b[0]);
  const gaps = []; let at = lo;
  for (const [a, b] of spans) { if (a > at) gaps.push([at, a]); at = Math.max(at, b); }
  if (at < hi) gaps.push([at, hi]);
  const atStart = lo <= SHOTS[0].a + 1, first = spans.length ? spans[0][0] - lo : Infinity, long = gaps.filter(([a, b]) => b - a > FACE_GAP);
  const bad4 = (atStart && first > FACE_BY) || long.length > 0; // a report like check 3: his numbers are not measured by us yet
  out(`\n4 FACE   ${bad4 ? "WARN" : "PASS"}  first face ${atStart ? (first === Infinity ? "never" : `at +${first} f`) + ` (want <= ${FACE_BY})` : "n/a (range starts mid-film)"}; ${long.length} gap(s) over ${FACE_GAP} f`);
  for (const [a, b] of long) out(`    no face  f ${a}-${b} (${b - a} f)`);
} else out(`\n4 FACE   SKIP  add "faces": [character ids] to plan.json`);

// 7 SAME (size from the frame height at the look distance at mid-shot: close < 1.2 m, medium < 3.5 m, else wide)
const sizeOf = (s) => { const c = camAt(s.id, Math.round((s.a + s.b) / 2)), h = 2 * Math.hypot(...sub(c.look, c.pos)) * Math.tan((c.fov * Math.PI) / 360); return h < 1.2 ? "close" : h < 3.5 ? "medium" : "wide"; };
const runs = []; let run = [];
for (const x of shots) {
  const sig = x.shows?.length ? `${x.shows[0]}|${sizeOf(x.s)}` : null;
  if (sig && run.length && run[0].sig === sig) run.push({ x, sig }); else { if (run.length > RUN_MAX) runs.push(run); run = sig ? [{ x, sig }] : []; }
}
if (run.length > RUN_MAX) runs.push(run);
if (runs.length) fails++;
out(`\n7 SAME   ${runs.length ? "FAIL" : "PASS"}  ${runs.length} run(s) of more than ${RUN_MAX} shots with the same subject and size`);
for (const r of runs) out(`    ${r[0].sig.replace("|", " ")}: ${r.map((y) => y.x.key).join(" ")}`);
// 8 PATH (bomber30, 2026-11-19: a glide flew the lens through a nacelle). Builds every owner's set in node, collects
// world triangles of visible meshes into a 1 m grid (triangles over 20 m go to a short list tested every time), then for
// every frame of every shot: does the segment from the last frame's camera to this one cross a triangle (FAIL), and is
// the camera within CLEAR of one (WARN).
if (OWNERS && THREE) {
  const CLEAR = 0.2, CELL = 1, BIG = 20;
  const root = new THREE.Group();
  for (const o of OWNERS) { try { o.build(root); } catch (e) { out(`\n8 PATH   note: ${o.name} build threw in node (${String(e.message ?? e).slice(0, 80)}); its set is skipped`); } }
  root.updateMatrixWorld(true);
  const tris = [], grid = new Map(), big = [], key = (i, j, k) => `${i},${j},${k}`;
  const addTri = (a, b, c, who) => {
    const t = new THREE.Triangle(a.clone(), b.clone(), c.clone()), bb = new THREE.Box3().setFromPoints([a, b, c]), id = tris.push({ t, who }) - 1;
    const sz = bb.getSize(new THREE.Vector3());
    if (Math.max(sz.x, sz.y, sz.z) > BIG) { big.push(id); return; }
    for (let i = Math.floor(bb.min.x / CELL); i <= Math.floor(bb.max.x / CELL); i++) for (let j = Math.floor(bb.min.y / CELL); j <= Math.floor(bb.max.y / CELL); j++)
      for (let k = Math.floor(bb.min.z / CELL); k <= Math.floor(bb.max.z / CELL); k++) { const q = key(i, j, k); const l = grid.get(q); if (l) l.push(id); else grid.set(q, [id]); }
  };
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M4 = new THREE.Matrix4();
  root.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position) return;
    let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) vis = false;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!vis || mat?.colorWrite === false || (mat?.transparent && mat?.depthWrite === false)) return; // decals, glows, shafts
    const pos = m.geometry.attributes.position, idx = m.geometry.index, n = idx ? idx.count : pos.count;
    const mats = m.isInstancedMesh ? Array.from({ length: m.count }, (_, i) => { m.getMatrixAt(i, M4); return new THREE.Matrix4().multiplyMatrices(m.matrixWorld, M4); }) : [m.matrixWorld];
    const who = m.name || mat?.name || `#${mat?.color?.getHexString?.() ?? "?"} mesh`;
    for (const W of mats) for (let i = 0; i + 2 < n; i += 3) {
      const g = (q, v) => v.fromBufferAttribute(pos, idx ? idx.getX(q) : q).applyMatrix4(W);
      addTri(g(i, A), g(i + 1, B), g(i + 2, C), who);
    }
  });
  const near = (lo3, hi3) => { const s = new Set(big);
    for (let i = Math.floor(lo3.x / CELL); i <= Math.floor(hi3.x / CELL); i++) for (let j = Math.floor(lo3.y / CELL); j <= Math.floor(hi3.y / CELL); j++)
      for (let k = Math.floor(lo3.z / CELL); k <= Math.floor(hi3.z / CELL); k++) for (const id of grid.get(key(i, j, k)) ?? []) s.add(id);
    return s; };
  const hits = [], close = [], ray = new THREE.Ray(), cp = new THREE.Vector3(), X = new THREE.Vector3();
  for (const s of SHOTS) {
    let prev = null; const cuts = new Set((s.cams ?? []).filter((k) => k.cut).map((k) => k.f)); // a cut is a jump, not a path
    for (let f = s.a; f < s.b; f++) {
      if (cuts.has(f)) prev = null;
      const p = new THREE.Vector3(...camAt(s.id, f).pos), lo3 = p.clone().subScalar(CLEAR), hi3 = p.clone().addScalar(CLEAR);
      if (prev) { lo3.min(prev); hi3.max(prev); }
      let dmin = Infinity, hit = null;
      for (const id of near(lo3, hi3)) {
        const { t, who } = tris[id];
        t.closestPointToPoint(p, cp); const d = cp.distanceTo(p); if (d < dmin) dmin = d;
        if (prev && !hit) { const L = p.distanceTo(prev); if (L > 1e-6) { ray.set(prev, X.subVectors(p, prev).normalize()); const q = ray.intersectTriangle(t.a, t.b, t.c, false, cp); if (q && q.distanceTo(prev) <= L) hit = `${who} at ${q.toArray().map((v) => v.toFixed(1)).join(", ")}`; } }
      }
      if (hit) hits.push({ k: s.key ?? s.id, f, who: hit }); else if (dmin < CLEAR) close.push({ k: s.key ?? s.id, f, d: dmin });
      prev = p;
    }
  }
  const runsOf = (l) => { const r = []; for (const x of l) { const z = r[r.length - 1]; if (z && z.k === x.k && x.f - z.f1 <= 2) z.f1 = x.f; else r.push({ ...x, f1: x.f }); } return r; };
  if (hits.length) fails++;
  out(`\n8 PATH   ${hits.length ? "FAIL" : close.length ? "WARN" : "PASS"}  ${tris.length} set triangles; ${hits.length} frame(s) where the lens crosses a surface, ${close.length} within ${CLEAR} m`);
  for (const r of runsOf(hits).slice(0, 8)) out(`    through  ${r.k} f ${r.f}${r.f1 > r.f ? "-" + r.f1 : ""}  (${r.who})`);
  for (const r of runsOf(close).slice(0, 8)) out(`    close    ${r.k} f ${r.f}${r.f1 > r.f ? "-" + r.f1 : ""}  (${r.d.toFixed(2)} m)`);

  // 9 BODY and 10 SAFE (2026-11-24, from the CB V1.2 study and the Pearl test, where Gus's legs showed through the gaps
  // of a board fence). Every 3rd frame, every person the shot's owner returns who is in frame. A body is the core of the
  // card: 0.44 m wide (x scale), soles + 0.08 m up to the crown, in the card plane (a yaw billboard facing the lens, plus
  // the person's own yaw).
  //   9:  a set triangle inside the visible part of the body slab (+-0.06 m) = FAIL. Rays from the lens to a 15-column grid on the body: a row
  //       with a visible run between hidden samples = looking through a gap; 4+ such rows = seen through gaps (WARN). A sitter is
  //       tested from 55 % of the figure height up (the seat overlaps the hips by design). Partly visible with
  //       over half the head rows hidden = face blocked (WARN). Fully hidden = staged (behind a fence before a pop-up).
  //   10: the card's angle to the lens (a yaw away, or a steep camera above or below) over 60 deg = FAIL, over 50 = WARN.
  const STEP = 3, BW = 0.22, SLAB = 0.06, COLS = 15, ROW = 0.1;
  const crownH = (m) => { const sc = m.scale ?? 1; // shortcut: the seed formula is copied from cast.ts seedOf; 1.75 m when no toon.ts
    if (!crownOf) return 1.75 * sc; const c = crownOf(m.o, m.fo, ((m.i * 5 + 3) % 7) + 1); return (975 - c.y) * 0.00216 * sc; };
  const segCells = (a, b) => { const s = new Set(big), n = Math.max(1, Math.ceil(a.distanceTo(b) / (CELL / 2))), p = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { p.lerpVectors(a, b, i / n);
      for (const dx of [-0.3, 0.3]) for (const dz of [-0.3, 0.3]) { const q = grid.get(key(Math.floor((p.x + dx) / CELL), Math.floor(p.y / CELL), Math.floor((p.z + dz) / CELL))); if (q) for (const id of q) s.add(id); } }
    return s; };
  const blocked = (from, to) => { const L = from.distanceTo(to) - 0.08; ray.set(from, X.subVectors(to, from).normalize());
    for (const id of segCells(from, to)) { const t = tris[id].t, q = ray.intersectTriangle(t.a, t.b, t.c, false, cp); if (q && q.distanceTo(from) < L) return true; }
    return false; };
  const inside = [], stripes = [], faceHid = [], slivers = [], leans = [], box = new THREE.Box3(), tri = new THREE.Triangle(), inv = new THREE.Matrix4();
  let people = 0;
  for (const s of SHOTS) {
    if (typeof s.owner?.people !== "function") continue;
    for (let f = s.a; f < s.b; f += STEP) {
      const c = camAt(s.id, f), eye = new THREE.Vector3(...c.pos);
      let ppl = []; try { ppl = s.owner.people(s.key, f) ?? []; } catch { continue; }
      for (const m of ppl) {
        if (m.refl || m.art || m.roll) continue;
        const sc = m.scale ?? 1, H = crownH(m), mid = [m.x, m.y + H / 2, m.z], p2 = proj(c, mid), zf = dot(sub(mid, c.pos), norm(sub(c.look, c.pos)));
        if (zf <= 0.1 || Math.abs(p2[0]) > (360 * 9) / 16 + 40 || Math.abs(p2[1]) > 400) continue; // out of frame
        people++;
        const yaw = Math.atan2(c.pos[0] - m.x, c.pos[2] - m.z) + (m.yaw ?? 0), n = [Math.sin(yaw), 0, Math.cos(yaw)], r = [Math.cos(yaw), 0, -Math.sin(yaw)];
        const ang = (Math.acos(Math.max(-1, Math.min(1, dot(n, norm(sub(c.pos, mid)))))) * 180) / Math.PI, who = { k: s.key ?? s.id, f, p: m.key };
        if (ang > 60) slivers.push({ ...who, a: ang }); else if (ang > 50) leans.push({ ...who, a: ang });
        const w = BW * sc;
        // what the lens sees of the body
        const rows = Math.max(3, Math.round((H - 0.08) / ROW)), headFrom = rows - Math.max(2, Math.round(rows * 0.3)), P = new THREE.Vector3();
        let seen = 0, striped = 0, headHid = 0, headN = 0, yVis = Infinity;
        for (let j = 0; j < rows; j++) {
          let island = false, run = 0, hidBefore = false, last = null;
          for (let i = 0; i < COLS; i++) {
            const u = -w + (2 * w * i) / (COLS - 1), y = 0.08 + ((H - 0.08) * (j + 0.5)) / rows;
            P.set(m.x + r[0] * u, m.y + y, m.z + r[2] * u); const hid = blocked(eye, P);
            if (!hid) { seen++; yVis = Math.min(yVis, y); } if (j >= headFrom) { headN++; if (hid) headHid++; }
            if (!hid) run++; else { if (run && hidBefore) island = true; run = 0; hidBefore = true; } last = hid; // a visible run with hidden on both sides
          }
          if (island) striped++;
        }
        if (!seen) continue;
        // a set part through the visible body (from the lowest visible row up): triangles in card-local space vs the slab
        const M = new THREE.Matrix4().makeRotationY(yaw).setPosition(m.x, m.y, m.z); inv.copy(M).invert();
        box.set(new THREE.Vector3(-w, Math.max(m.fo?.mode === "sit" ? 0.55 * H : 0.08, yVis - ROW / 2), -SLAB), new THREE.Vector3(w, H, SLAB)); // a seat overlaps a sitter's hips and back
        const wb = box.clone().applyMatrix4(M); let hit = null;
        for (const id of near(wb.min, wb.max)) { const t = tris[id]; tri.set(t.t.a.clone().applyMatrix4(inv), t.t.b.clone().applyMatrix4(inv), t.t.c.clone().applyMatrix4(inv)); if (box.intersectsTriangle(tri)) { hit = t.who; break; } }
        if (hit) inside.push({ ...who, w: hit });
        if (striped >= 4) stripes.push({ ...who, n: striped }); // 4 rows = 0.4 m of body; leaves in front of legs give 2
        if (headHid > headN / 2) faceHid.push({ ...who, h: headHid / headN });
      }
    }
  }
  const runsP = (l) => { const r = []; for (const x of l) { const z = r.find((y) => y.k === x.k && y.p === x.p && x.f - y.f1 <= STEP); if (z) z.f1 = x.f; else r.push({ ...x, f1: x.f }); } return r; };
  const fr = (x) => `${x.k} f ${x.f}${x.f1 > x.f ? "-" + x.f1 : ""}  ${x.p}`;
  if (inside.length) fails++;
  out(`\n9 BODY   ${inside.length ? "FAIL" : stripes.length || faceHid.length ? "WARN" : "PASS"}  ${people} person-frames (every ${STEP} f): ${inside.length} set part(s) through a body, ${stripes.length} seen through gaps, ${faceHid.length} face(s) blocked`);
  for (const x of runsP(inside).slice(0, 8)) out(`    through  ${fr(x)}  (${x.w})`);
  for (const x of runsP(stripes).slice(0, 8)) out(`    gaps     ${fr(x)}  (${x.n} striped rows)`);
  for (const x of runsP(faceHid).slice(0, 8)) out(`    face     ${fr(x)}  (${Math.round(x.h * 100)} % of the head hidden)`);
  if (slivers.length) fails++;
  out(`\n10 SAFE  ${slivers.length ? "FAIL" : leans.length ? "WARN" : "PASS"}  ${slivers.length} card-frame(s) over 60 deg to the lens, ${leans.length} over 50`);
  for (const x of runsP(slivers).slice(0, 8)) out(`    sliver   ${fr(x)}  (${x.a.toFixed(0)} deg)`);
  for (const x of runsP(leans).slice(0, 8)) out(`    lean     ${fr(x)}  (${x.a.toFixed(0)} deg)`);
} else out(`\n8 PATH   SKIP  needs scenes/index.ts exporting OWNERS`);
// 12 WORLD (Faizal 2026-11-24, "not just character-animation. the world also"; house-rules "World animation"). Runs
// before 11, which throws on a missing cues file. "alive": {shot key: [moving world elements]}, "sound.fx": {action as
// written in actions: card or [cards]}; "skip: why" passes either. Reads the plan only, not the picture.
{
  const alive = plan.alive ?? {}, fxOf = plan.sound?.fx ?? {}, toonTs = path.join(dir, "toon.ts");
  const cards = fs.existsSync(toonTs) ? new Set([...fs.readFileSync(toonTs, "utf8").matchAll(/export const (fx\w+)/g)].map((m) => m[1])) : null;
  const keys = [...new Set(shots.map((x) => x.key))], acts = plan.sound?.actions ?? [], fxs = (a) => [].concat(fxOf[String(a)] ?? []);
  const al = (k) => [].concat(alive[k] ?? []), frozen = keys.filter((k) => !al(k).some((e) => !plan.faces?.includes(e))), skipped = keys.filter((k) => al(k).some((e) => e.startsWith("skip:")));
  const castIn = keys.flatMap((k) => al(k).filter((e) => plan.faces?.includes(e)).map((e) => `${k}:${e}`));
  const noFx = acts.filter((a) => !fxs(a).length), unknown = cards ? acts.flatMap(fxs).filter((v) => !v.startsWith("skip:") && !cards.has(v)) : [];
  // draft 5 had the cards in toon.ts and drew none: warn when a named card appears in no other .ts of the film
  const code = fs.readdirSync(dir, { recursive: true }).filter((f) => /\.tsx?$/.test(f) && path.basename(f) !== "toon.ts").map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
  const unused = [...new Set(acts.flatMap(fxs))].filter((v) => !v.startsWith("skip:") && !unknown.includes(v) && !new RegExp(`\\b${v}\\b`).test(code));
  const f12 = frozen.length || noFx.length || unknown.length;
  out(`\n12 WORLD ${f12 ? "FAIL" : castIn.length || unused.length ? "WARN" : "PASS"}  ${keys.length - frozen.length}/${keys.length} shots with a moving world element (${skipped.length} skipped); ${acts.length - noFx.length}/${acts.length} actions with an fx card${cards ? "" : " (no toon.ts beside story.ts: names not checked)"}`);
  if (frozen.length) out(`  FAIL frozen shots (no world element in "alive"): ${frozen.join(", ")}`);
  if (noFx.length) out(`  FAIL actions with no "sound.fx" card: ${noFx.map((a) => (typeof a === "number" ? a : `${a} (f ${W.get(a)})`)).join(", ")}`);
  if (unknown.length) out(`  FAIL not an fx card in toon.ts: ${unknown.join(", ")}`);
  if (castIn.length) out(`  WARN "alive" lists a character (world elements only): ${castIn.join(", ")}`);
  if (unused.length) out(`  WARN fx card named in the plan but used in no .ts of the film: ${unused.join(", ")}`);
  if (f12) fails++;
}
// 13 DIRECT (2026-11-26, references/directing.md). "intent": {shot key: the one thing the viewer must get}, and a
// film-wide "camera_idea". A report, never a fail: it reads the plan only and cannot tell a good line from a weak one.
{
  const intent = plan.intent ?? {}, keys = [...new Set(shots.map((x) => x.key))], line = (k) => String(intent[k] ?? "").trim();
  const none = keys.filter((k) => !line(k)), long = keys.filter((k) => line(k).split(/\s+/).length > 20), idea = String(plan.camera_idea ?? "").trim();
  out(`\n13 DIRECT ${none.length || long.length || !idea ? "WARN" : "PASS"}  ${keys.length - none.length}/${keys.length} shots with an intent line; camera idea ${idea ? `"${idea}"` : "not set"}`);
  if (none.length) out(`  WARN no "intent" line (the one thing the viewer must get): ${none.join(", ")}`);
  if (long.length) out(`  WARN intent over 20 words (one thing per shot: split it or cut it): ${long.join(", ")}`);
  if (!idea) out(`  WARN no "camera_idea" (camera-moves.md section 3)`);
}
// 14 FRAME (2026-11-27, from the road and remake tests: the character was cut by the frame edge four times, each a re-render).
// plan.json "frame": the subjects of each shot. Per frame the head (a ball of radius height / 7 under the crown) is projected
// through camAt. CROP: any part of it outside the 9:16 frame. CAMFACE: the lens under 0.5 m from it. A run under 3 frames passes,
// and so does a subject entering or leaving (fully out on one side of the run, whole on the other, 12 frames or fewer). It cannot see a wall, a prop or another character in front of the subject.
if (plan.frame && subjectAt) {
  const F = plan.frame, RUN = 3, PASSING = 12, bad = [], tiny = [], never = [], passed = [], tight = [], feet = [], HW = 360 * 9 / 16, keyOf = (s) => s.key ?? String(s.id); let seen = 0;
  for (const [k, list] of Object.entries(F.subjects ?? {})) {
    if (typeof list === "string") continue; // "skip: why"
    if (!SHOTS.some((s) => keyOf(s) === k)) bad.push(`${k}: no shot has this key`);
    for (const s of SHOTS.filter((s) => keyOf(s) === k)) for (const who of list) { // every frame of the shot, not only the voiced range
      // per frame: "" = whole head in frame, CROP = partly out, OUT = fully out, CAMFACE = lens in the face
      const st = [], f0 = s.a; let small = 0, n = 0, top = 0, cutFeet = 0;
      for (let f = s.a; f < s.b; f++) { seen++;
        const h = (F.sit?.[who] ?? []).find((r) => f >= r[0] && f < r[1])?.[2] ?? F.height?.[who] ?? 1.75, R = (F.height?.[who] ?? 1.75) / 7;
        const c = camAt(s.id, f), p = subjectAt(who, f, h - R), z = dot(sub(p, c.pos), norm(sub(c.look, c.pos)));
        const [sx, sy] = z > 0.01 ? proj(c, p) : [9e9, 9e9], r = z > 0.01 ? (R * 360) / Math.tan((c.fov * Math.PI) / 360) / z : 0;
        const now = Math.hypot(...sub(p, c.pos)) < 0.5 ? "CAMFACE" : Math.abs(sx) - r > HW || Math.abs(sy) - r > 360 ? "OUT" : Math.abs(sx) + r > HW || Math.abs(sy) + r > 360 ? "CROP" : "";
        st.push(now); n++; if (!now && 2 * r < 0.02 * 720) small++;
        // soft (from the kit's gates): the head touches the frame top (under 2.5 % of headroom); a figure framed FS or wider (under 90 % of the frame; FS is 72 %, MS 113 %) with its feet below the frame
        if (!now && sy - r < -360 * 0.95) top++;
        if (!now && 7 * r < 0.9 * 720 && !(F.sit?.[who] ?? []).some((q) => f >= q[0] && f < q[1]) && proj(c, subjectAt(who, f, 0))[1] > 360) cutFeet++;
      }
      // a CROP run with the head fully out on one side and whole on the other is the subject entering or leaving (up to PASSING frames): not a fault
      for (let i = 0; i < st.length; ) { if (st[i] !== "CROP" && st[i] !== "CAMFACE") { i++; continue; }
        let j = i; while (j < st.length && st[j] === st[i]) j++;
        const before = i ? st[i - 1] : "EDGE", after = j < st.length ? st[j] : "EDGE"; // a shot edge is unknown, not "out": a shot that opens on a cut head fails
        const passing = st[i] === "CROP" && ((before === "OUT" && after === "") || (before === "" && after === "OUT")) && j - i <= PASSING;
        if (passing) passed.push(`${k} ${who} f ${f0 + i}-${f0 + j - 1}`);
        if (j - i >= RUN && !passing) bad.push(`${k} ${who}: ${st[i]} f ${f0 + i}-${f0 + j - 1} (${j - i} f)`);
        i = j; }
      if (st.every((x) => x === "OUT")) never.push(`${k} ${who}`);
      if (small > n / 2) tiny.push(`${k} ${who} (${small}/${n} f)`);
      if (top > n / 2) tight.push(`${k} ${who} (${top}/${n} f)`); if (cutFeet > n / 2) feet.push(`${k} ${who} (${cutFeet}/${n} f)`);
    }
  }
  const none = [...new Set(SHOTS.map(keyOf))].filter((k) => !(k in (F.subjects ?? {})));
  out(`\n14 FRAME ${bad.length ? "FAIL" : tiny.length || none.length || tight.length || feet.length ? "WARN" : "PASS"}  ${Object.keys(F.subjects ?? {}).length} shots with subjects, ${seen} frames checked; ${bad.length} run(s) of a cut head or a lens in a face`);
  for (const b of bad) out(`  FAIL ${b}`);
  if (tiny.length) out(`  WARN head under 2 % of the frame height for most of the shot: ${tiny.join(", ")}`);
  if (tight.length) out(`  WARN no headroom (head top at the frame edge) for most of the shot: ${tight.join(", ")}`);
  if (feet.length) out(`  WARN feet below the frame on a figure framed FS or wider: ${feet.join(", ")}`);
  if (never.length) out(`  WARN never in frame: ${never.join(", ")}`);
  if (passed.length) out(`  note: enters or leaves the frame (not a fault): ${passed.join(", ")}`);
  if (none.length) out(`  WARN shots with no subjects listed (or "skip: why"): ${none.join(", ")}`);
  if (bad.length) fails++;
} else if (plan.frame) { out(`\n14 FRAME FAIL  ${plan.frame.from} does not export at(key, f, dy)`); fails++; }
else out(`\n14 FRAME SKIP  add "frame": {"from": "scenes/<set>.ts", "subjects": {"<shot>": ["<cast key>"]}} to plan.json (the set file exports at(key, f, dy))`);
// 11 SOUND (Faizal 2026-11-24, "Sound every action"). plan.json "sound": the actions that must make a sound (word
// labels as in "named", or frames), the ambience bed id for each place (a list of shot keys), and optionally the cue and
// music plan paths. FAIL: an action with no one-shot cue within +-3 f; a place shot under 80 % covered by its bed
// (a cue with that id and "dur"; place ids must start with amb_, as sfx_mix.py mixes only those as beds). WARN: no actions
// listed, a shot with no one-shot cue, a shot in no place, music that starts in the first 0.5 s, a whoosh cue.
if (plan.sound) {
  const S = plan.sound, ACT_NEAR = 3, AMB_MIN = 0.8;
  const cues = JSON.parse(fs.readFileSync(path.resolve(S.cues || "out/audio/cues.json"), "utf8"));
  const notAmb = Object.keys(S.places || {}).filter((k) => !k.startsWith("amb_"));
  if (notAmb.length) { out(`ERROR sound place ids must start with amb_ (sfx_mix.py mixes only amb_* as beds): ${notAmb.join(", ")}`); process.exit(2); }
  const isBed = (c) => c.dur && c.id.startsWith("amb_");
  const hits = cues.filter((c) => !isBed(c));
  const acts = (S.actions || []).map((a) => ({ a, f: typeof a === "number" ? a : W.get(a) }));
  const badA = acts.filter((x) => x.f === undefined);
  if (badA.length) { out(`ERROR unknown sound action labels: ${badA.map((x) => x.a).join(", ")}`); process.exit(2); }
  const silent = acts.filter((x) => !hits.some((c) => Math.abs(c.f - x.f) <= ACT_NEAR));
  const shotKey = (x) => x.key, inPlace = new Set(), thin = [];
  for (const [amb, keys] of Object.entries(S.places || {})) for (const k of keys) {
    inPlace.add(k);
    for (const x of shots.filter((x) => shotKey(x) === k)) {
      const a = Math.max(x.s.a, lo), b = Math.min(x.s.b, hi + 1);
      if (b <= a) continue;
      let cov = 0;
      for (let f = a; f < b; f++) cov += cues.some((c) => c.id === amb && c.dur && f >= c.f && f < c.f + c.dur);
      if (cov / (b - a) < AMB_MIN) thin.push(`${k} (${a}-${b}) ${Math.round((100 * cov) / (b - a))} % under ${amb}`);
    }
  }
  const noPlace = [...new Set(shots.map(shotKey))].filter((k) => !inPlace.has(k));
  const mute = shots.filter((x) => !hits.some((c) => c.f >= Math.max(x.s.a, lo) && c.f < Math.min(x.s.b, hi + 1))).map(shotKey);
  let musicNote = "music plan not found";
  const mp = path.resolve(S.music || "assets/music/plan.json");
  if (fs.existsSync(mp)) {
    const m = JSON.parse(fs.readFileSync(mp, "utf8"))[0], cutsTs = path.join(dir, "scenes", "cuts.ts");
    const cutA = fs.existsSync(cutsTs) ? Object.fromEntries([...fs.readFileSync(cutsTs, "utf8").matchAll(/(L\d+): \{ a: (\d+)/g)].map((r) => [r[1], +r[2]])) : {};
    const f0 = cutA[m?.from] ?? SHOTS.find((s) => (s.key ?? String(s.id)) === m?.from)?.a;
    musicNote = f0 === undefined ? `music "from" ${m?.from} is not a cut or shot key` : `music enters at ${m.from} (frame ${f0})`;
    if (f0 === undefined || f0 - lo < NEAR) musicNote = "WARN " + musicNote + (f0 === undefined ? "" : ": starts with the film, enter it on a story moment");
  }
  const whoosh = cues.filter((c) => /whoosh/.test(c.id));
  const perMin = (hits.filter((c) => c.f >= lo && c.f <= hi).length / ((hi - lo + 1) / FPS / 60)).toFixed(1);
  const f11 = silent.length || thin.length;
  out(`\n11 SOUND ${f11 ? "FAIL" : !acts.length || mute.length || noPlace.length || whoosh.length || musicNote.startsWith("WARN") ? "WARN" : "PASS"}  ${acts.length - silent.length}/${acts.length} actions with a sound within ${ACT_NEAR} f; ${perMin} one-shots a minute; ${Object.keys(S.places || {}).length} ambience bed(s); ${musicNote.replace(/^WARN /, "")}`);
  if (!acts.length) out(`  WARN no "actions" listed: list every gag, hit, pop, spray, door and landing (the check only sees what is listed)`);
  for (const x of silent) out(`  FAIL silent action ${x.a} at f ${x.f}`);
  if (mute.length) out(`  WARN shots with no one-shot cue: ${mute.join(", ")}`);
  for (const t of thin) out(`  FAIL thin bed: ${t}`);
  if (noPlace.length) out(`  WARN shots in no place (no ambience): ${noPlace.join(", ")}`);
  if (musicNote.startsWith("WARN")) out(`  ${musicNote}`);
  for (const c of whoosh) out(`  WARN whoosh cue ${c.id} at f ${c.f} (no whooshes on cuts)`);
  if (f11) fails++;
} else out(`\n11 SOUND SKIP  add "sound": {"actions": [...], "places": {"amb_<place>": [shot keys]}} to plan.json`);
out(`\n${fails ? `${fails} check(s) FAIL` : "all hard checks PASS"} (checks 3, 4 and 13 are reports, never a fail)`);
process.exit(fails ? 1 : 0);
