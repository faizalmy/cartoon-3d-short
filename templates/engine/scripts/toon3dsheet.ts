// toon3d test sheet (cartoon-3d-short skill, 2026-11-25). All on ricksDesign, the default:
// ?p=ricks (turntable, cast, 12 poses) | ?p=turn (turntables) | ?p=poses (every preset at 3/4) | ?p=loop (64-frame motion grid) | ?p=walk (walk cycle, 4 views, foot slide) | ?p=move (stumble, knee fall, faceplant: side and front frame runs) | ?p=spin (360 check: 24 angles x 3 camera heights) | ?p=designs (adult, stout, kid)
// ?p=faces (emotions) | ?p=ricksdbg (heads tall). Parked pages (chibi and sticker, not in use): ?p=sticker | ?p=stickerdbg | ?p=hair
import * as THREE from "three";
import { buildCharacter, Character, Pose3, mix3, layer3 } from "../src/videos/bank/toon3d/toon3d";
import { POSES3, PoseName3, cycles3, act3, strideOf, moves3, place3 } from "../src/videos/bank/toon3d/poses3d";
import { ricksDesign, Ricks, TEMPERS, ROLES, Role, roleRicks } from "../src/videos/bank/toon3d/designs3d";
import { perform, chatter, blink, eyes, MOUTHS } from "../src/videos/bank/toon3d/acting3d";
import { resolveFace } from "../src/videos/bank/toon3d/face3d";
import { stickerDesign, Sticker } from "../src/videos/bank/toon3d/parked/designs_parked";

const OFFICIAL: Ricks = { top: "#3f8f86", pants: "#3d4440", hair: { color: "#5a3b2a", style: "side" }, detail: ["collar", "buttons"], skeptic: true };
const WORKER: Ricks = { skin: "#f5c9a0", top: "#c9473f", pants: "#34405a", hat: { color: "#f2c240", kind: "hardhat" }, detail: ["belt"] };
const NOTE: Ricks = { top: "#e2b23c", pants: "#4a3f36", build: "stout", hat: { color: "#3a3440", kind: "bowler" }, detail: ["buttons"] };

// ?k=3 renders every cell 3x bigger (1080x1680: film size) to judge sharpness; the acting page takes ?a=&b= to render a frame range
const Q = new URLSearchParams(location.search), K = +(Q.get("k") ?? 1), CW = 360 * K, CH = 560 * K;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
r.setPixelRatio(1); r.setSize(CW, CH); r.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color("#c9dbe6");
const cam = new THREE.PerspectiveCamera(26, CW / CH, 0.1, 50);
const blob = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.14 }));
blob.rotation.x = -Math.PI / 2; blob.position.y = 0.002; blob.scale.set(1, 0.7, 1); scene.add(blob);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: "#b9c9a6" })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const chars = new Map<string, Character>();
const show = (key: string, make: () => Character) => { let k = chars.get(key); if (!k) { k = make(); chars.set(key, k); } scene.children.filter((o) => o.userData.ch).forEach((o) => scene.remove(o)); k.root.userData.ch = 1; scene.add(k.root); return k; };
const ch = (c: Ricks) => show(JSON.stringify(c), () => buildCharacter(ricksDesign(c)));
const BASE: Ricks = { top: "#3f8f86", hair: { color: "#5a3b2a" }, detail: ["collar", "buttons"] };
const HATS: [string, string, string?][] = [["cap", "#2f6f8f", "#f3efe4"], ["beanie", "#c9473f", "#f3efe4"], ["bowler", "#3a3440"], ["hardhat", "#f2c240"], ["chef", "#fbf9f4"], ["police", "#2a3a5c"], ["tophat", "#2a2630", "#b83a3a"], ["crown", "#e8c45a"],
  ["bucket", "#8a9a5a"], ["sunhat", "#e6cf9a", "#c9473f"], ["mortarboard", "#2a2630"], ["headband", "#d8433c"], ["party", "#3f6fd0", "#f2c240"], ["beret", "#7a2f3a"], ["visor", "#f3efe4"], ["cowboy", "#9a6a3c", "#3a2a22"]];
const SETS: Record<string, [string, Ricks][]> = {
  outfits: [
  ["hi-vis", { skin: "#f5c9a0", top: "#4a5568", outfit: { kind: "hivis", color: "#f2a31f" }, hat: { color: "#f2c240", kind: "hardhat" }, detail: ["nametag"] }],
  ["apron", { top: "#c9473f", outfit: { kind: "apron" }, hair: { color: "#3a2a22" }, detail: ["pocket", "collar"] }],
  ["suit", { top: "#f3f1ec", outfit: { kind: "suit", color: "#3b4458", accent: "#b83a3a" }, hair: { color: "#5a3b2a", style: "side" }, detail: ["collar", "tie", "buttons"] }],
  ["lab coat", { skin: "#e6c3a0", top: "#6fa8c9", outfit: { kind: "coat", accent: "#3b6fd0" }, hair: { color: "#2a2422" }, detail: ["collar", "pocket", "pen", "nametag"] }],
  ["hoodie", { top: "#f3f1ec", outfit: { kind: "hoodie", color: "#6b7f5e" }, hair: { color: "#c9a25a" }, detail: ["strings", "logo"] }],
  ["overalls", { skin: "#ecd0b6", top: "#e8e2d4", outfit: { kind: "overalls", color: "#5a7d5a", accent: "#d9d2c0", seed: 4 }, hair: { color: "#7a4a2a" }, detail: ["pocket", "patch"] }],
  ["vest", { top: "#f3f1ec", outfit: { kind: "vest", color: "#6a3f4a", accent: "#2f6f5f" }, hair: { color: "#8a8a8a", style: "side" }, detail: ["collar", "bowtie", "buttons"] }],
  ["dress", { top: "#f3f1ec", outfit: { kind: "dress", color: "#2f7f8a", pattern: "dots" }, hair: { color: "#3a2a22" }, detail: ["collar", "buttons"] }],
  ["check shirt", { ...BASE, top: "#b8663a", outfit: { pattern: "check" }, detail: ["collar", "belt"] }],
  ["slim suit", { top: "#f3f1ec", build: "slim", outfit: { kind: "suit", color: "#4a6a5a", accent: "#b8663a" }, hair: { color: "#8a8a8a", style: "short" }, detail: ["collar", "tie", "buttons"] }], // not a cream jacket with gold trim over a dark shirt: that is the reference's rival
  ["striped tee", { skin: "#c99a74", top: "#f3f1ec", pants: "#34405a", outfit: { accent: "#c9473f" }, hair: { color: "#1f1a1a" }, detail: ["stripes", "belt"] }],
  ],
  hats: HATS.map(([kind, color, accent]) => [kind, { ...BASE, hat: { kind: kind as any, color, accent, badge: kind === "cap" } }]),
  hair: (["short", "side", "bob", "long", "bun", "ponytail", "pigtails", "buns", "spiky"] as const).map((style) => [style, { ...BASE, hair: { color: "#5a3b2a", style } }]),
  roles: (Object.keys(ROLES) as Role[]).map((role, i) => [role, roleRicks(role, i)]),
  builds: (["adult", "stout", "slim", "kid"] as const).map((b) => [b, { ...BASE, build: b === "adult" ? undefined : b }]),
  faces: [
    ["round glasses", { ...BASE, face: { glasses: "round" } }], ["square glasses", { ...BASE, face: { glasses: "square" } }], ["shades", { ...BASE, face: { glasses: "shades" } }],
    ["moustache", { ...BASE, face: { moustache: true } }], ["beard", { ...BASE, face: { beard: true, moustache: true } }], ["headset", { ...BASE, wear: ["headset"] }],
    ["earrings + bun", { ...BASE, hair: { color: "#3a2a22", style: "bun" }, wear: ["earrings"] }], ["cap + hair + glasses", { ...BASE, hat: { kind: "cap", color: "#2f6f8f" }, face: { glasses: "round" } }], ["beanie + beard", { ...BASE, hat: { kind: "beanie", color: "#5a6a4a" }, face: { beard: true } }],
  ],
};
const DESIGNS: [string, () => Character][] = [["adult", () => buildCharacter(ricksDesign(OFFICIAL))], ["stout", () => buildCharacter(ricksDesign(NOTE))], ["kid", () => buildCharacter(ricksDesign({ skin: "#ecd0b6", top: "#f08a2c", pants: "#3b5b9a", build: "kid", hat: { color: "#e2453c", kind: "beanie" } }))]];
const shoot = (yawDeg: number, pitchDeg = 6, dist = 5.2, ty = 0.95) => {
  const a = yawDeg * Math.PI / 180, e = pitchDeg * Math.PI / 180;
  cam.position.set(Math.sin(a) * Math.cos(e) * dist, ty + Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist); cam.lookAt(0, ty, 0); r.render(scene, cam);
};
const out = document.createElement("canvas"); document.body.appendChild(out); const g = out.getContext("2d")!;
const label = (t: string, x: number, y: number, s = 20) => { g.fillStyle = "#1c2a33"; g.font = `600 ${s}px system-ui`; g.fillText(t, x, y); };
const cell = (x: number, y: number, name?: string) => { g.drawImage(r.domElement, x, y); if (name) label(name, x + 10, y + 26); };
const p = new URLSearchParams(location.search).get("p") ?? "turn";

if (p === "wardrobe") {
  // one row per piece: six angles and two hard poses. ?set=outfits|hats|hair|faces, ?a=&b= picks the rows (3 rows per window at k=2), ?z=1 frames the upper body, ?z=2 the head, ?set=roles shows the role presets
  const SET = SETS[Q.get("set") ?? "outfits"], Z = Q.get("z") === "1", rows = SET.slice(+(Q.get("a") ?? 0), +(Q.get("b") ?? SET.length));
  const allCols: [string, number, Pose3][] = [["0°", 0, {}], ["45°", 45, {}], ["90°", 90, {}], ["135°", 135, {}], ["180°", 180, {}], ["315°", 315, {}], ["crossArms", 20, POSES3.crossArms], ["sit", 20, POSES3.sit]];
  const cols = allCols.filter((_, i) => !Q.get("c") || Q.get("c")!.split(",").includes(String(i))); // ?c=0,3 keeps only those columns
  out.width = CW * cols.length; out.height = CH * rows.length;
  rows.forEach(([name, spec], ri) => cols.forEach(([cn, yaw, pose], ci) => { const k = ch(spec); k.pose({ expr: "neutral", ...pose }); blob.position.set(0, 0.002, 0);
    if (Q.get("z") === "2") shoot(yaw, 4, 2.7, 1.45); else if (Z) shoot(yaw, 4, 2.7, 1.12); else shoot(yaw); cell(ci * CW, ri * CH, ci ? cn : `${name}: ${cn}`); }));
} else if (p === "wrapcal") {
  // calibration of Design.torsoWrap: red = front centre, blue = shoulder height, "F" right of centre (must read un-mirrored on screen right), green band round the waist, yellow = the back seam
  const yaws = [0, 45, 90, 135, 180, 225, 270, 315]; out.width = CW * 8; out.height = CH;
  const k = show("wrapcal", () => buildCharacter({ ...ricksDesign({ top: "#3f8f86" }), torsoWrap: (g, B, C) => {
    g.fillStyle = "#2f9a4a"; g.fillRect(-C / 2, 0.22, C, 0.04);
    g.fillStyle = "#e8d23a"; g.fillRect(-C / 2, -1, 0.012, 2); g.fillRect(C / 2 - 0.012, -1, 0.012, 2);
    g.fillStyle = "#d8322c"; g.fillRect(-0.004, -1, 0.008, 2); g.fillStyle = "#2c56d8"; g.fillRect(-C / 2, -0.004, C, 0.008);
    g.fillStyle = "#ffffff"; g.font = "700 0.12px system-ui"; g.fillText("F", 0.05, 0.18);
  } }));
  yaws.forEach((y, i) => { k.pose({}); shoot(y, 6, 2.6 , 0.95); cell(i * CW, 0, `${y}°`); });
} else if (p === "turn") {
  const yaws = [0, 45, 90, 135, 180, 225, 270, 315];
  out.width = CW * 8; out.height = CH * 3; g.fillStyle = "#c9dbe6"; g.fillRect(0, 0, out.width, out.height);
  const rows: [Ricks, Pose3][] = [[OFFICIAL, { expr: "smug" }], [WORKER, { ...POSES3.wave, expr: "grin" }], [NOTE, { ...POSES3.hold, prop: "notepad", expr: "smile" }]];
  rows.forEach(([c, pose], ri) => {
    const k = ch(c); k.pose(pose);
    yaws.forEach((yw, i) => { shoot(yw); cell(i * CW, ri * CH, `${yw}°`); });
  });
} else if (p === "poses") {
  const names = Object.keys(POSES3) as PoseName3[], cols = 10, rows = Math.ceil(names.length / cols);
  out.width = CW * cols; out.height = CH * rows; g.fillStyle = "#c9dbe6"; g.fillRect(0, 0, out.width, out.height);
  const k = ch(OFFICIAL);
  names.forEach((n, i) => { k.pose(POSES3[n] as Pose3); shoot(28, 8); cell((i % cols) * CW, Math.floor(i / cols) * CH, n); });
} else if (p === "loop") {
  // 64 frames @ 16 fps = 4 s: walk in toward the lens turning, stop, wave, facepalm, then a jump
  const cols = 8, N = 64; out.width = CW * cols; out.height = CH * (N / cols);
  const k = ch(WORKER);
  for (let f = 0; f < N; f++) {
    const t = f / 16; let pose: Pose3;
    if (t < 1.5) { pose = { ...cycles3.walk((Math.hypot(0.8, 0.3) * t) / strideOf(k), 1, k), yaw: -60 + 40 * t, z: -1.2 + 0.8 * t, x: 0.45 - 0.3 * t }; }
    else if (t < 2.6) { const w = mix3({ yaw: 0, z: 0, x: 0 }, { ...cycles3.wave(t * 1.4), expr: "grin", yaw: 0, z: 0, x: 0 }, Math.min(1, (t - 1.5) / 0.25), k); pose = w; }
    else if (t < 3.2) pose = { ...act3([[2.6, { expr: "grin" }], [2.85, "facepalm", "back"]], t, k), expr: "sad", z: 0, x: 0 };
    else pose = { ...cycles3.jump((t - 3.2) / 0.8, k), expr: "grin" };
    k.pose(pose); blob.position.set(pose.x ?? 0, 0.002, pose.z ?? 0); shoot(20 * Math.sin(t * 0.8), 8, 5.6, 1.0);
    cell((f % cols) * CW, Math.floor(f / cols) * CH);
  }
}
if (p === "walk") {
  // ?p=walk&b=adult|stout|slim|kid|dress (&s=stride scale, &z=1 frames the feet, &v=0..3 for a film grid of one view): 8 phases x side, 3/4, front, back. The ground stripes move one stride per cycle,
  // so a planted foot stays on its stripe. Each row label gives the worst slide of a grounded foot over the cycle (m)
  const b = Q.get("b") ?? "adult", N = 8, views: [string, number][] = [["side", 90], ["3/4", 40], ["front", 0], ["back", 180]];
  const spec: Ricks = b === "dress" ? { top: "#f3f1ec", outfit: { kind: "dress", color: "#2f7f8a", pattern: "dots" }, hair: { color: "#3a2a22", style: "bob" } } : { ...OFFICIAL, build: b === "adult" ? undefined : b as any };
  const k = ch(spec), kk = +(Q.get("s") ?? 1), stride = strideOf(k, kk), stripes = new THREE.Group();
  for (let i = -30; i <= 30; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.03), new THREE.MeshBasicMaterial({ color: i % 5 ? "#9fb08c" : "#6f8a5c" })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.003, i * 0.2); stripes.add(m); }
  scene.add(stripes); blob.visible = false;
  // slide: how far a foot moves over the ground between samples while it is the lower one (root travel added back); 0 = planted
  const M = 96, slide = [0, 0]; let bob = [Infinity, -Infinity], ank = [Infinity, -Infinity]; const run = (i: number) => (k.pose(cycles3.walk(i / M, kk, k)), k.joints());
  for (let i = 0; i < M; i++) { const j0 = run(i), j1 = run(i + 1); bob = [Math.min(bob[0], j0.head.y), Math.max(bob[1], j0.head.y)];
    ([["footL", 0], ["footR", 1]] as const).forEach(([f, n]) => { const o = n ? "footL" : "footR";
      if (j0[f].y <= j0[o].y + 0.003 && j1[f].y <= j1[o].y + 0.003) { slide[n] += Math.abs(j1[f].z - j0[f].z + stride / M); ank = [Math.min(ank[0], j0[f].y), Math.max(ank[1], j0[f].y)]; } }); }
  const note = `${b} walk: ${stride.toFixed(2)} m a cycle, foot slide L ${slide[0].toFixed(3)} R ${slide[1].toFixed(3)} m, head bob ${(bob[1] - bob[0]).toFixed(3)} m, standing ankle height ${ank[0].toFixed(3)}..${ank[1].toFixed(3)} m`;
  const mv = Q.get("v");
  if (mv) { // ?v=0..3: one view as a 48-frame film grid (8 x 6, two cycles at 24 frames each): ffmpeg untile=8x6 at 30 fps
    out.width = CW * 8; out.height = CH * 6;
    for (let f = 0; f < 48; f++) { k.pose(cycles3.walk(f / 24, kk, k)); stripes.position.z = -((f / 24) * stride) % 1; shoot(views[+mv][1], 8, 5.4, 0.95); cell((f % 8) * CW, Math.floor(f / 8) * CH); }
  } else {
    out.width = CW * N; out.height = CH * views.length; g.fillStyle = "#c9dbe6"; g.fillRect(0, 0, out.width, out.height);
    views.forEach(([vn, yaw], r) => { for (let i = 0; i < N; i++) { k.pose(cycles3.walk(i / N, kk, k)); stripes.position.z = -((i / N) * stride) % 0.2; if (Q.get("z")) shoot(yaw, 4, 1.5, 0.2); else shoot(yaw, 6, 5.4, 0.95); cell(i * CW, r * CH, i ? `${i / N}` : vn); } });
  }
  label(note, 10 * K, CH - 14 * K, 20 * K); document.title = note;
}
if (p === "move") {
  // ?p=move&m=stumble|kneeFall|faceplant: a one-shot move as rows of frames, one row set per camera. &v=-90,0 camera yaws (-90 = from its side, facing right; 0 = front).
  // &ts=-0.1,0.12,0.3 picks the times (s from the trip); else &a= first time (-0.4), &n= frames a row (12), &rows= rows a view (1), &fps= (30). &sp= walking speed (1.1), &b= build, &d= camera distance.
  // The ground stripes move with the travel, so a planted foot stays on its stripe. The title carries one line per frame: travel, root height, head height, each foot's world z and height, each foot's world pitch (+ = toes up), each foot's world x.
  const mName = (Q.get("m") ?? "stumble") as keyof typeof moves3, sp = +(Q.get("sp") ?? 1.1), b = Q.get("b") ?? "adult", flat = mName === "faceplant", dist = +(Q.get("d") ?? (flat ? 8.4 : 5.6));
  const k = ch({ ...OFFICIAL, build: b === "adult" ? undefined : b as any }), views = (Q.get("v") ?? "-90,0").split(",").map(Number), cols = +(Q.get("n") ?? 12);
  const ts = Q.get("ts") ? Q.get("ts")!.split(",").map(Number) : Array.from({ length: cols * +(Q.get("rows") ?? 1) }, (_, i) => +(Q.get("a") ?? -0.4) + i / +(Q.get("fps") ?? 30));
  const stripes = new THREE.Group(), per = Math.ceil(ts.length / cols), log: string[] = [], wp = new THREE.Vector3(), wq = new THREE.Quaternion(); let fo: THREE.Object3D[] | undefined, p3err = 0;
  const footAt = (at: THREE.Vector3) => { let hit: THREE.Object3D | undefined; k.root.traverse(o => { if (!hit && o.getWorldPosition(wp).distanceTo(at) < 1e-6) hit = o; }); return hit!; };
  const tip = (o: THREE.Object3D) => { wp.set(0, 0, 1).applyQuaternion(o.getWorldQuaternion(wq)); return (Math.atan2(wp.y, wp.z) * 180 / Math.PI).toFixed(1); }; // world pitch of a foot, + = toes up, -180..180 (past 90 = toes pointing back)
  for (let i = -40; i <= 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.03), new THREE.MeshBasicMaterial({ color: i % 5 ? "#9fb08c" : "#6f8a5c" })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.003, i * 0.2); stripes.add(m); }
  scene.add(stripes); blob.visible = false; out.width = CW * Math.min(cols, ts.length); out.height = CH * per * views.length;
  views.forEach((yaw, vi) => ts.forEach((t, i) => {
    const pose = moves3[mName](t, k, sp), go = pose.z ?? 0, back = 0.5 * Math.sin((pose.pitch ?? 0) * Math.PI / 180); // a lying body is framed around its middle
    if (!vi && Q.get("yaw")) { // &yaw=: place3 against the rig. Joints of the pose turned and moved by hand must equal the joints of place3(pose)
      const th = +Q.get("yaw")! * Math.PI / 180, x0 = 1.3, z0 = -0.7; k.pose(pose); const j0 = Object.values(k.joints()).map(v => v.clone()); k.pose(place3(pose, +Q.get("yaw")!, x0, z0));
      Object.values(k.joints()).forEach((v, n) => { const a = j0[n]; p3err = Math.max(p3err, v.distanceTo(new THREE.Vector3(x0 + a.x * Math.cos(th) + a.z * Math.sin(th), a.y, z0 - a.x * Math.sin(th) + a.z * Math.cos(th)))); }); }
    k.pose({ ...pose, z: -back }); stripes.position.z = -((go + back) % 1);
    if (!vi) { const j = k.joints(), f = (n: number) => n.toFixed(3); log.push(`${t.toFixed(3)} go ${f(go)} rootY ${f(k.root.position.y)} head ${f(j.head.y)} L ${f(j.footL.z + go + back)} ${f(j.footL.y)} R ${f(j.footR.z + go + back)} ${f(j.footR.y)} chest ${f(j.chest.z + back)} tip ${tip((fo ??= [footAt(j.footL), footAt(j.footR)])[0])} ${tip(fo[1])} x ${f(j.footL.x)} ${f(j.footR.x)}`); }
    shoot(yaw, 6, dist, flat ? 0.8 : 0.95); cell((i % cols) * CW, (vi * per + Math.floor(i / cols)) * CH, `${t.toFixed(2)}s`);
  }));
  document.title = log.join("|") + (Q.get("yaw") ? `|place3 max error ${p3err.toExponential(2)} m` : "");
}
if (p === "spin") {
  // the 360 check: ?p=spin&set=builds|hair|hats|outfits|roles|faces&i=N: 24 yaws (15 deg steps) x 3 camera heights, 12 x 6 cells (window 4320,3360 x k); &pt=-30,-12,6 picks other camera heights.
  // &m=1: ink hulls pure green on a key colour (a missing outline is an edge with no green beside it). &m=2: every part one flat colour, hulls and
  // decals hidden (which part an edge belongs to); the title lists colour -> part. scripts/spin_check.py reads the two.
  const [name, spec] = SETS[Q.get("set") ?? "builds"][+(Q.get("i") ?? 0)], M = +(Q.get("m") ?? 0), k = ch(spec), parts: string[] = [];
  if (M) { scene.background = new THREE.Color("#ff00ff"); ground.visible = blob.visible = false; }
  const V = [40, 90, 140, 190, 240], sock = Object.entries(k.sockets), lineHex = new THREE.Color(k.design.colors.line ?? "#2a2230").getHexString();
  const prep = () => M && k.root.traverse((o) => { const m = o as THREE.Mesh, mat = m.material as any; if (o.userData.spin) return; o.userData.spin = 1;
    if ((o as any).isSprite) { o.visible = false; return; } if (!m.isMesh) return;
    if (mat.uniforms?.uW) { if (M === 2) m.visible = false; else { m.material = mat.clone(); (m.material as any).uniforms.uCol.value = new THREE.Color("#00ff00"); } return; }
    if (M !== 2) return; if (mat.transparent) { m.visible = false; return; }
    const n = parts.length, rgb = [V[n % 5], V[Math.floor(n / 5) % 5], V[Math.floor(n / 25) % 5]], col = new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
    const base = (mat.uniforms?.uBase?.value ?? mat.color).getHexString(); let at = "root"; for (let q: THREE.Object3D | null = o; q; q = q.parent) { const h = sock.find((e) => e[1] === q); if (h) { at = h[0]; break; } }
    parts.push(`${rgb.join(",")}=${at}:${base === lineHex ? "ink" : "#" + base}:${m.geometry.type.replace("Geometry", "")}`);
    const c = mat.clone(); if (c.uniforms) { c.uniforms.uBase.value = col; c.uniforms.uShade.value = col.clone(); c.uniforms.uUseMap.value = 0; } else { c.color = col; c.map = null; } m.material = c; });
  const pitches = (Q.get("pt") ?? "-12,6,32").split(",").map(Number); out.width = CW * 12; out.height = CH * 6;
  k.pose({ expr: "neutral" }); prep();
  pitches.forEach((pt, pi) => { for (let i = 0; i < 24; i++) { shoot(i * 15, pt); cell((i % 12) * CW, (pi * 2 + Math.floor(i / 12)) * CH, M ? undefined : `${i ? "" : name + ": "}${i * 15}° / ${pt}°`); } });
  document.title = `${name}|${parts.join("|")}`;
}
if (p === "designs") {
  // the same 12 poses on the three ricks builds (adult, stout, kid)
  const pick: PoseName3[] = ["stand", "wave", "point", "facepalm", "crossArms", "sit", "kneel", "crouch", "fallBack", "kick", "carry", "cheer"];
  out.width = CW * pick.length; out.height = CH * DESIGNS.length; g.fillStyle = "#c9dbe6"; g.fillRect(0, 0, out.width, out.height);
  DESIGNS.forEach(([dn, make], r) => { const k = show(dn, make);
    pick.forEach((n, i) => { k.pose({ ...(POSES3[n] as Pose3), prop: n === "carry" ? "box" : undefined, expr: n === "facepalm" ? "sad" : n === "cheer" ? "grin" : n === "fallBack" ? "shock" : "neutral" });
      blob.position.set(0, 0.002, 0); shoot(28, 8, 5.4, 0.95); cell(i * CW, r * CH, i ? n : `${dn}: ${n}`); }); });
}
if (p === "ricks") {
  // our own cast in the Ricks Clips build: a turntable, four people x three beats, the 12 poses
  const CAST: [string, Ricks][] = [
    ["clerk", { top: "#3f8f86", pants: "#3d4440", hair: { color: "#5a3b2a", style: "side" }, detail: ["collar", "buttons"], skeptic: true }],
    ["courier", { skin: "#f5c9a0", top: "#c9473f", pants: "#34405a", hat: { color: "#2f3e66", kind: "cap" }, detail: ["belt"] }],
    ["boss", { top: "#e2b23c", pants: "#4a3f36", build: "stout", hat: { color: "#3a3440", kind: "bowler" }, detail: ["buttons"] }],
    ["kid", { skin: "#ecd0b6", top: "#f08a2c", pants: "#3b5b9a", build: "kid", hat: { color: "#e2453c", kind: "beanie" } }],
  ];
  const mk = (r: Ricks) => () => buildCharacter(ricksDesign(r));
  const pick: PoseName3[] = ["stand", "wave", "point", "facepalm", "crossArms", "sit", "kneel", "crouch", "fallBack", "kick", "carry", "cheer"];
  const yaws = [0, 30, 60, 90, 135, 180, 225, 270, 315, 330, 345, 20];
  const beats: [PoseName3, string][] = [["stand", "neutral"], ["point", "stern"], ["wave", "grin"]];
  out.width = CW * 12; out.height = CH * 3; g.fillStyle = "#c9dbe6"; g.fillRect(0, 0, out.width, out.height);
  let k = show("r0", mk(CAST[0][1])); k.pose({ expr: "neutral" });
  yaws.forEach((yw, i) => { blob.position.set(0, 0.002, 0); shoot(yw, 6, 5.4, 0.95); cell(i * CW, 0, i ? `${yw}°` : `ricks: ${yw}°`); });
  CAST.forEach(([n, r], ci) => { k = show("r" + ci, mk(r));
    beats.forEach(([pn, ex], bi) => { k.pose({ ...(POSES3[pn] as Pose3), expr: ex }); shoot(24, 6, 5.4, 0.95); cell((ci * 3 + bi) * CW, CH, `${n}: ${ex}`); }); });
  k = show("r0", mk(CAST[0][1]));
  pick.forEach((n, i) => { k.pose({ ...(POSES3[n] as Pose3), prop: n === "carry" ? "box" : undefined, expr: n === "facepalm" ? "sad" : n === "cheer" ? "laugh" : n === "fallBack" ? "shock" : n === "crossArms" ? "smug" : "neutral" });
    shoot(28, 8, 5.4, 0.95); cell(i * CW, 2 * CH, n); });
}
if (p === "sticker") {
  // our own cast in the sticker-chibi build: a turntable, three people x three beats, a face row, the 12 poses
  const CAST: [string, Sticker][] = [
    // one tight colour family per person (terracotta, deep blue, moss), on a warm white page
    ["june", { hair: "#8a3f2c", tips: "#f6b26b", eye: "#c9762e", top: "#f3e3c8", accent: "#e2725b", skirt: "#b5533c", cuffs: "#5a2a22", pants: "#5a2a22", style: "bob", ahoge: true }],
    ["pip", { hair: "#26375e", tips: "#8fd3e8", eye: "#3f8fc9", top: "#3f5fa8", tie: "#8fd3e8", pants: "#26375e", style: "spiky", outfit: "suit" }],
    ["olive", { skin: "#f3dccb", hair: "#3f5a3a", tips: "#cfe08a", eye: "#5a9a4e", top: "#e9edd2", accent: "#cfe08a", skirt: "#6f9460", cuffs: "#2f4a36", pants: "#2f4a36", style: "buns" }],
  ];
  scene.background = new THREE.Color("#fdfbf6"); (ground.material as THREE.MeshBasicMaterial).color.set("#fdfbf6"); const BG = "#fdfbf6";
  const mk = (s: Sticker) => () => buildCharacter(stickerDesign(s));
  const pick: PoseName3[] = ["stand", "wave", "point", "facepalm", "crossArms", "sit", "kneel", "crouch", "fallBack", "kick", "carry", "cheer"];
  const yaws = [0, 30, 60, 90, 135, 180, 225, 270, 315, 330, 345, 20];
  const beats: [PoseName3, string][] = [["stand", "neutral"], ["point", "smug"], ["cheer", "laugh"]];
  const walkF = [0, 0.25, 0.5];
  const faces = ["neutral", "smile", "grin", "laugh", "smug", "stern", "sad", "nervous", "shock"];
  out.width = CW * 12; out.height = CH * 4; g.fillStyle = BG; g.fillRect(0, 0, out.width, out.height);
  let k = show("s0", mk(CAST[0][1])); k.pose({ expr: "neutral" });
  yaws.forEach((yw, i) => { blob.position.set(0, 0.002, 0); shoot(yw, 6, 5.0, 0.85); cell(i * CW, 0, i ? `${yw}°` : `sticker: ${yw}°`); });
  // the 2.5-head crop build of the same character, and a walk, in the last row slots are below
  CAST.forEach(([n, s], ci) => { k = show("s" + ci, mk(s));
    beats.forEach(([pn, ex], bi) => { k.pose({ ...(POSES3[pn] as Pose3), expr: ex }); shoot(24, 6, 5.0, 0.85); cell((ci * 3 + bi) * CW, CH, `${n}: ${ex}`); }); });
  k = show("s0", mk(CAST[0][1]));
  faces.forEach((ex, i) => { k.pose({ expr: ex, turn: i % 2 ? 12 : -8 }); shoot(i % 3 === 2 ? 25 : 8, 4, 2.0, 1.42); cell(i * CW, 2 * CH, ex); });
  // the short build (2.5 heads) of the same three people
  CAST.forEach(([n, s], ci) => { k = show("c" + ci, mk({ ...s, build: "sticker" })); k.pose({ ...(POSES3[(["stand", "wave", "cheer"] as const)[ci]] as Pose3), expr: ["smile", "grin", "laugh"][ci] }); shoot(18, 6, 5.0, 0.85); cell((9 + ci) * CW, CH, `${n}: short build`); });
  k = show("sw", mk(CAST[0][1])); walkF.forEach((f, i) => { k.pose({ ...cycles3.walk(f), yaw: 70 }); shoot(10, 6, 5.0, 0.85); cell((9 + i) * CW, 2 * CH, `walk ${f}`); });
  k = show("s1", mk(CAST[0][1])); // keep the walker out of the next row
  k = show("s0", mk(CAST[0][1]));
  pick.forEach((n, i) => { k.pose({ ...(POSES3[n] as Pose3), prop: n === "carry" ? "box" : undefined, expr: n === "facepalm" ? "sad" : n === "cheer" ? "laugh" : n === "fallBack" ? "shock" : n === "crossArms" ? "smug" : "neutral" });
    shoot(28, 8, 5.0, 0.85); cell(i * CW, 3 * CH, n); });
}
if (p === "hair") {
  // the hair engine: 12 hairstyles at 3/4 and from the back, then hanging and sway on long hair through poses
  const base: Sticker = { hair: "#5b3a6a", tips: "#f2a65a", eye: "#3f7ab5", top: "#e9e2d0", accent: "#3f7ab5", skirt: "#6a8f5a", cuffs: "#3a2f3a", pants: "#4a4a6a", style: "bob" };
  const HS: [string, Partial<Sticker>][] = [["bob", { style: "bob" }], ["spiky", { style: "spiky", hair: "#2e2a4a", tips: "#7fd6c2" }], ["buns", { style: "buns", hair: "#d99a4e", tips: "#f2d27a" }],
    ["ponytail", { style: "ponytail", hair: "#b8452e" }], ["twintails", { style: "twintails", hair: "#3a6ab0", tips: "#a8e0f0" }], ["long", { style: "long", hair: "#1e1c26" }],
    ["braid", { style: "braid", hair: "#c9a24e" }], ["straight fringe", { style: "bob", hair: "#2a2a2a", tips: undefined, hairSpec: { cap: { cover: 0.72, hairline: 0.38, arch: 0.15, bangs: 0, wide: 1.06 } } }],
    ["side part long", { style: "long", hair: "#7a4630", hairSpec: { cap: { cover: 0.62, hairline: 0.3, arch: 0.3, bangs: 3, depth: 0.2, part: 1, wide: 1.06 } } }],
    ["top bun", { style: "bob", hair: "#4a2e24", hairSpec: { back: "short", sides: undefined, extras: [{ kind: "bun" }] } }],
    ["ahoge + locks", { style: "bob", hair: "#e0c060", tips: "#f08a6a", hairSpec: { back: "short", sides: undefined, extras: [{ kind: "ahoge" }, { kind: "sidelock", side: -1 }, { kind: "sidelock", side: 1 }] } }],
    ["curl + twintails", { style: "twintails", hair: "#e67fb0", tips: "#ffffff", curl: true }]];
  out.width = CW * 12; out.height = CH * 3; g.fillStyle = "#c9dbe6"; g.fillRect(0, 0, out.width, out.height);
  HS.forEach(([n, o], i) => { const k = show("h" + i, () => buildCharacter(stickerDesign({ ...base, ...o }))); k.pose({ expr: "smile" });
    shoot(35, 4, 2.4, 1.3); cell(i * CW, 0, n); shoot(160, 6, 2.4, 1.3); cell(i * CW, CH, n + " back"); });
  // hanging: the pieces fall toward world-down from the head's rotation; sway and lift are pose channels
  const k = show("hang", () => buildCharacter(stickerDesign({ ...base, style: "twintails", hair: "#3a6ab0", tips: "#a8e0f0", hairSpec: { back: "long", backLen: 2.0 } })));
  const HP: [string, Pose3][] = [["stand", {}], ["nod 35", { nod: 35 }], ["lean 45", { lean: 45, nod: 10 }], ["tilt 25", { tilt: 25 }], ["sway -1", { hairSway: -1 }], ["sway +1", { hairSway: 1 }],
    ["jump + lift", { ...cycles3.jump(0.5, k), hairLift: 1 }], ["fallBack", POSES3.fallBack as Pose3], ["sit", POSES3.sit as Pose3], ["lie", (POSES3 as any).lie ?? { pitch: -90 }],
    ["walk 0.25", { ...cycles3.walk(0.25), hairSway: Math.sin(0.25 * 2 * Math.PI) * 0.5, yaw: 60 }], ["cheer", { ...(POSES3.cheer as Pose3), expr: "joy" }]];
  HP.forEach(([n, ps], i) => { k.pose({ expr: "smile", ...ps }); shoot(i < 6 ? 30 : 40, 6, 5.0, 0.85); cell(i * CW, 2 * CH, n); });
}
if (p === "faces") {
  // the face engine: 24 emotions with their head FX on two styles, a blend strip, talk over an emotion, film-size faces
  const EM = ["neutral", "happy", "smile", "grin", "laugh", "joy", "smug", "wink", "cheeky", "sad", "cry", "sob",
    "angry", "furious", "shock", "scared", "nervous", "embarrassed", "love", "starstruck", "confused", "sleepy", "disgust", "gloomy"];
  const ST: Sticker = { hair: "#7a4630", tips: "#f08a6a", eye: "#4f9a5e", top: "#e8b84a", accent: "#c75b3a", skirt: "#3f7f86", cuffs: "#4a2a24", pants: "#4a4a6a", style: "bob", curl: true };
  const RK: Ricks = { top: "#3f8f86", pants: "#3d4440", hair: { color: "#5a3b2a", style: "side" }, detail: ["collar", "buttons"] };
  out.width = CW * 12; out.height = CH * 5; g.fillStyle = "#c9dbe6"; g.fillRect(0, 0, out.width, out.height);
  const st = show("fs", () => buildCharacter(stickerDesign(ST)));
  EM.forEach((e, i) => { st.pose({ expr: e, turn: 10 }); shoot(14, 3, 1.75, 1.42); cell((i % 12) * CW, Math.floor(i / 12) * CH, e); });
  const rk = show("fr", () => buildCharacter(ricksDesign(RK)));
  EM.forEach((e, i) => { rk.pose({ expr: e, turn: 10 }); shoot(14, 3, 2.0, 1.52); cell((i % 12) * CW, (2 + Math.floor(i / 12)) * CH, e); });
  // row 5: blend neutral -> shock, talk over grin and over sad, then film-size (a 1080x1920 medium shot at 1/3 scale)
  const st2 = show("fs", () => buildCharacter(stickerDesign(ST)));
  [0, 0.25, 0.5, 0.75, 1].forEach((t, i) => { st2.pose(mix3({ expr: "neutral" }, { expr: "shock" }, t, st2)); shoot(14, 3, 1.75, 1.42); cell(i * CW, 4 * CH, `blend ${t}`); });
  [["grin", 0.1], ["sad", 0.3]].forEach(([e, ph], i) => { st2.pose(layer3({ expr: e as string }, { face: cycles3.talk(ph as number).face })); shoot(14, 3, 1.75, 1.42); cell((5 + i) * CW, 4 * CH, `${e} + talk`); });
  ([["sticker", st2, 0, 1.0], ["sticker 3/4", st2, 35, 1.0], ["ricks", show("fr", () => buildCharacter(ricksDesign(RK))), 0, 1.05], ["ricks 3/4", null, 35, 1.05]] as const).forEach(([n, ch0, yw, ty], i) => {
    const ch1 = ch0 ?? show("fr", () => buildCharacter(ricksDesign(RK))); if (ch0) show(n.startsWith("sticker") ? "fs" : "fr", () => ch0);
    ch1.pose({ expr: i % 2 ? "laugh" : "smug" }); shoot(yw, 4, 3.2, ty); cell((7 + i) * CW, 4 * CH, `${n} film size`); });
}
if (p === "acting") {
  // one character, 129 frames at 30 fps, one cell per frame: slice the grid and join with ffmpeg
  const N = 129, A0 = +(Q.get("a") ?? 0), B0 = Math.min(N, +(Q.get("b") ?? N)), cols = K > 1 ? 4 : 12, k = ch({ ...OFFICIAL, skeptic: false, temper: "smug" });
  out.width = CW * cols; out.height = CH * Math.ceil((B0 - A0 + (K > 1 ? 0 : 1)) / cols); g.fillStyle = "#c9dbe6"; g.fillRect(0, 0, out.width, out.height);
  const beats: [number, string][] = [[0, "neutral"], [27, "happy"], [92, "deadpan"], [100, "suspicious"]];
  for (let f = A0; f < B0; f++) {
    const body = { ...cycles3.talk(f / 26), face: undefined, tilt: undefined, nod: undefined };
    k.pose(layer3(body, perform({ f, beats, mouths: [[8, 24], [30, 62], [104, 126]], seed: 3, eyes: [[92, 100, eyes.roll]] }))); shoot(12, 3, 2.5, 1.34);
    cell(((f - A0) % cols) * CW, Math.floor((f - A0) / cols) * CH);
  }
  // self-check: no chatter outside its span, shapes never repeat, every shape clears the glyph, a blink sits before a beat and survives a blended face
  const bad: string[] = [];
  if (perform({ f: 26, mouths: [[8, 24]] }).face!.mouthOpen !== undefined && perform({ f: 26, mouths: [[8, 24]] }).face!.teeth) bad.push("mouth outside its span");
  if (Object.values(MOUTHS).some((m) => m.mouthGlyph !== "")) bad.push("glyph");
  for (let f = 2; f < 200; f += 2) if (JSON.stringify({ ...chatter(f), mouthOpen: 0 }) === JSON.stringify({ ...chatter(f - 2), mouthOpen: 0 })) bad.push("same shape twice at " + f);
  if (!blink(26, { at: [27] }) || blink(27, { at: [27], seed: 99 }) && !blink(27, { seed: 99 })) bad.push("blink");
  if (resolveFace(layer3(mix3({ expr: "smile" }, { expr: "shock" }, 0.5, k), { face: { eyeOpen: 0 } })).eyeOpen !== 0) bad.push("blink lost on a mixed face");
  if (resolveFace(layer3(mix3({ expr: "smile" }, { expr: "shock" }, 0.5, k), perform({ f: 0, beats: [[0, "sad"]] }))).browOut !== 4) bad.push("beat lost on a mixed face");
  if (blink(27, { seed: 3, at: [27] })) bad.push("blink chained");
  label(bad.length ? "CHECK FAILED: " + bad.join("; ") : "checks ok", (N % cols) * CW + 10, Math.floor(N / cols) * CH + 40);
}
if (p === "temper") { // each resting face across 12 emotions, extremes included
  const EM = ["neutral", "smile", "grin", "laugh", "smug", "sad", "angry", "furious", "shock", "scared", "sleepy", "wink"], TS = [undefined, ...Object.keys(TEMPERS)] as (keyof typeof TEMPERS | undefined)[];
  out.width = CW * 12; out.height = CH * TS.length; g.fillStyle = "#c9dbe6"; g.fillRect(0, 0, out.width, out.height);
  TS.forEach((t, ri) => { const k = ch({ ...OFFICIAL, skeptic: false, temper: t }); EM.forEach((e, i) => { k.pose({ expr: e, turn: 10 }); shoot(14, 3, 2.0, 1.52); cell(i * CW, ri * CH, i ? e : `${t ?? "none"}: ${e}`); }); });
}
if (p === "stickerdbg") { // heads tall = hair top / (hair top - chin)
  const lines = (["full", "sticker"] as const).map((b) => { const k = buildCharacter(stickerDesign({ hair: "#7a4630", eye: "#4f9a5e", top: "#e8b84a", pants: "#4a4a6a", style: "bob", build: b })); k.pose({});
    const R = k.design.body.headR, hy = k.joints().head.y, top = hy + 1.12 * R, chin = hy - 0.9 * R;
    return `${b}: hair top ${top.toFixed(3)} m, chin ${chin.toFixed(3)}, head ${(top - chin).toFixed(3)} m, ${(top / (top - chin)).toFixed(2)} heads`; });
  document.body.innerHTML = "<pre id=o>" + lines.join("\n") + "</pre>";
}
if (p === "ricksdbg") { // head heights: total height / head height (head height = 2 x 0.93 R)
  const lines = (["adult", "stout", "kid"] as const).map((b) => { const k = buildCharacter(ricksDesign({ top: "#3f8f86", build: b })); k.pose({}); k.root.updateMatrixWorld(true);
    const box = new THREE.Box3(); k.root.traverse((o) => { if ((o as THREE.Mesh).userData?.solid) box.expandByObject(o); });
    const HH = 2 * 0.93 * k.design.body.headR; return `${b}: height ${box.max.y.toFixed(3)} m, low ${box.min.y.toFixed(3)}, head ${HH.toFixed(3)} m, ${(box.max.y / HH).toFixed(2)} heads`; });
  document.body.innerHTML = "<pre id=o>" + lines.join("\n") + "</pre>";
}
if (p === "dbg") {
  const k = ch(OFFICIAL), lines: string[] = [];
  for (const n of ["stand", "sit", "crouch", "kneel", "drive", "lie"] as PoseName3[]) { k.pose(POSES3[n] as Pose3); const j = k.joints(); lines.push(`${n}: footL ${j.footL.toArray().map((x) => x.toFixed(3))} head ${j.head.toArray().map((x) => x.toFixed(3))}`); }
  document.body.innerHTML = "<pre id=o>" + lines.join("\n") + "</pre>";
}
