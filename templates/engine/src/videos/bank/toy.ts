// Clay toy characters: real rounded 3D bodies in a matte clay / soft vinyl finish (Phong, low sheen, a fine thumbprint
// bump), posed through a small joint hierarchy. They take the world's real lights and cast real shadows; the ink pass
// outlines them like every other mesh. Character faces +z, feet at y = 0, about 1.62 m tall (toy proportions: big head).
import * as THREE from "three";
import { ctex } from "./paint";

// ---------------- material ----------------
/** fine clay texture: soft thumb-press dents and grain (bump only) */
const clayBump = () => ctex("clayBump", 512, 512, (g, r) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 220; i++) { // thumb presses: soft shallow dents
    const x = r() * 512, y = r() * 512, rr = 10 + r() * 26, gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(60,60,60,${0.18 + r() * 0.15})`); gr.addColorStop(1, "rgba(128,128,128,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? "rgba(150,150,150,0.25)" : "rgba(100,100,100,0.25)"; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
});
const mats = new Map<string, THREE.MeshPhongMaterial>();
/** clay of one colour: matte, a faint warm sheen, a fine bump */
export const clay = (hex: string, sheen = 0.06) => {
  const k = hex + sheen;
  let m = mats.get(k);
  if (!m) {
    const bump = clayBump(); bump.repeat.set(3, 3);
    m = new THREE.MeshPhongMaterial({ color: hex, specular: new THREE.Color(sheen, sheen * 0.95, sheen * 0.9), shininess: 14, bumpMap: bump, bumpScale: 0.6 });
    mats.set(k, m);
  }
  return m;
};
const gloss = (hex: string) => { const k = "gloss" + hex; let m = mats.get(k); if (!m) { m = new THREE.MeshPhongMaterial({ color: hex, specular: "#ffffff", shininess: 90 }); mats.set(k, m); } return m; };

// ---------------- geometry helpers ----------------
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; return m;
};
const SPH = new THREE.SphereGeometry(1, 40, 28);
/** a capsule hanging DOWN from its pivot (length l between the sphere centres) */
const limb = (r: number, l: number, mat: THREE.Material, r2 = r) => {
  const g = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.CapsuleGeometry((r + r2) / 2, l, 10, 24), mat); cap.position.y = -l / 2; cap.castShadow = cap.receiveShadow = true;
  g.add(cap); return g;
};
const joint = (parent: THREE.Object3D, x: number, y: number, z: number) => { const j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; };
/** an arc mouth: a thin torus segment (smile when up = 1, frown when -1) */
const arc = (r: number, tube: number, ang: number, mat: THREE.Material) => {
  const g = new THREE.TorusGeometry(r, tube, 10, 28, ang); g.rotateZ(-Math.PI / 2 - ang / 2); return new THREE.Mesh(g, mat);
};

export type Expr = "neutral" | "smile" | "proud" | "betrayed" | "hungry" | "resigned" | "shock";
export type Pose = {
  lean?: number; twist?: number;                               // torso pitch (+ = forward), yaw
  head?: [number, number, number];                             // yaw, pitch (+ = look down), tilt
  armL?: [number, number, number]; armR?: [number, number, number]; // shoulder: forward swing, out from body, upper-arm twist
  elbowL?: number; elbowR?: number;                            // elbow bend (+ = bend forward)
  legL?: [number, number]; legR?: [number, number];            // hip swing forward, knee bend
  expr?: Expr; blink?: number; lookX?: number; lookY?: number; // eyes: 0..1 closed; pupils -1..1
};
export type Toy = { root: THREE.Group; pose: (p: Pose) => void; hand: THREE.Object3D };

/** Dave: soft everyman. Mustard hoodie, dark jeans, white trainers, brown mop of hair, warm skin. */
export const buildDave = (): Toy => {
  const skin = clay("#e8b08e"), hood = clay("#d9a03a"), hoodD = clay("#b98426"), jeans = clay("#3f4f6e"), shoe = clay("#f2eee6"), sole = clay("#c95a3c");
  const hair = clay("#5a3a28"), brow = clay("#3e2618"), mouthM = clay("#3a1616"), eyeM = gloss("#16131a"), white = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const root = new THREE.Group();
  const hips = joint(root, 0, 0.7, 0);
  // ---- legs ----
  const leg = (side: number) => {
    const hip = joint(hips, side * 0.11, -0.02, 0);
    const thigh = limb(0.095, 0.24, jeans, 0.085); hip.add(thigh);
    const knee = joint(hip, 0, -0.33, 0);
    knee.add(limb(0.085, 0.22, jeans, 0.075));
    const ankle = joint(knee, 0, -0.31, 0);
    ankle.add(mesh(SPH, shoe, 0, -0.03, 0.06, 0.1, 0.075, 0.16));
    ankle.add(mesh(SPH, sole, 0, -0.075, 0.06, 0.104, 0.03, 0.165));
    return { hip, knee };
  };
  const L = leg(1), R = leg(-1);
  hips.add(mesh(SPH, jeans, 0, 0.0, 0, 0.21, 0.13, 0.15));
  // ---- torso: a soft hoodie bean ----
  const chest = joint(hips, 0, 0.04, 0);
  chest.add(mesh(SPH, hood, 0, 0.27, 0, 0.25, 0.33, 0.19));
  chest.add(mesh(SPH, hoodD, 0, 0.04, 0.005, 0.235, 0.09, 0.18)); // waistband
  chest.add(mesh(SPH, hoodD, 0, 0.17, 0.155, 0.15, 0.08, 0.04)); // front pocket
  chest.add(mesh(new THREE.TorusGeometry(0.13, 0.055, 12, 30), hoodD, 0, 0.55, -0.02, 1.05, 0.75, 1.2).rotateX(Math.PI / 2.3) as unknown as THREE.Mesh); // hood collar
  for (const s of [-1, 1]) { const c = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 8), clay("#f2eee6"), s * 0.05, 0.45, 0.17); c.rotation.x = 0.25; chest.add(c); } // drawstrings
  // ---- head ----
  const neck = joint(chest, 0, 0.58, 0.01);
  neck.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 16), skin, 0, 0.02, 0));
  const head = joint(neck, 0, 0.2, 0.02);
  head.add(mesh(SPH, skin, 0, 0, 0, 0.215, 0.205, 0.195));
  for (const s of [-1, 1]) head.add(mesh(SPH, skin, s * 0.205, -0.01, -0.01, 0.04, 0.055, 0.03)); // ears
  head.add(mesh(SPH, skin, 0, -0.025, 0.195, 0.034, 0.03, 0.03)); // nose
  // hair: a mop of lumps, fringe to one side
  for (const [x, y, z, sx, sy, sz] of [[0, 0.12, -0.02, 0.22, 0.13, 0.2], [-0.09, 0.17, 0.04, 0.12, 0.08, 0.12], [0.06, 0.18, 0.05, 0.13, 0.07, 0.11], [0.16, 0.07, 0.03, 0.07, 0.1, 0.1], [-0.17, 0.06, -0.01, 0.06, 0.1, 0.12], [0, 0.05, -0.12, 0.2, 0.14, 0.12], [0.12, 0.16, 0.1, 0.07, 0.045, 0.05]] as const)
    head.add(mesh(SPH, hair, x, y, z, sx, sy, sz));
  // eyes: glossy black ovals with a catchlight; lids are skin caps that drop for blinks
  const eyes: { e: THREE.Mesh; lid: THREE.Mesh; hi: THREE.Mesh }[] = [];
  for (const s of [-1, 1]) {
    const e = mesh(SPH, eyeM, s * 0.075, 0.015, 0.175, 0.032, 0.045, 0.02); head.add(e);
    const hi = new THREE.Mesh(SPH, white); hi.scale.setScalar(0.009); hi.position.set(s * 0.075 + 0.01, 0.03, 0.196); head.add(hi);
    const lid = mesh(SPH, skin, s * 0.075, 0.05, 0.18, 0.04, 0.03, 0.024); head.add(lid);
    eyes.push({ e, lid, hi });
  }
  const brows = [-1, 1].map((s) => { const b = mesh(new THREE.CapsuleGeometry(0.012, 0.05, 6, 12), brow, s * 0.078, 0.08, 0.186); b.rotation.z = Math.PI / 2; head.add(b); return b; });
  // mouths (one visible at a time)
  const mouths: Record<string, THREE.Object3D> = {
    smile: arc(0.05, 0.011, 2.0, mouthM), frown: arc(0.045, 0.011, 1.6, mouthM),
    flat: mesh(new THREE.CapsuleGeometry(0.01, 0.06, 6, 12), mouthM), open: mesh(SPH, mouthM, 0, 0, 0, 0.032, 0.04, 0.015),
    wobble: arc(0.03, 0.01, 2.6, mouthM),
  };
  mouths.flat.rotation.z = Math.PI / 2; mouths.frown.rotation.z += Math.PI;
  for (const m of Object.values(mouths)) { m.position.set(0, -0.09, 0.203); (m as THREE.Mesh).castShadow = false; head.add(m); }
  mouths.smile.position.y = -0.065; mouths.wobble.position.y = -0.08;
  // ---- arms (sleeves, mitten hands) ----
  const arm = (side: number) => {
    const sh = joint(chest, side * 0.25, 0.48, 0);
    chest.add(mesh(SPH, hood, side * 0.22, 0.47, 0, 0.09, 0.09, 0.09)); // shoulder ball
    sh.add(limb(0.07, 0.2, hood, 0.065));
    const el = joint(sh, 0, -0.27, 0);
    el.add(limb(0.065, 0.17, hood, 0.06));
    el.add(mesh(new THREE.TorusGeometry(0.055, 0.02, 10, 20), hoodD, 0, -0.235, 0).rotateX(Math.PI / 2) as unknown as THREE.Mesh); // cuff
    const hand = joint(el, 0, -0.29, 0);
    hand.add(mesh(SPH, skin, 0, -0.01, 0, 0.055, 0.065, 0.045));
    hand.add(mesh(SPH, skin, side * -0.04, 0.0, 0.03, 0.022, 0.035, 0.022)); // thumb
    return { sh, el, hand };
  };
  const AL = arm(1), AR = arm(-1);

  const pose = (p: Pose) => {
    chest.rotation.set(p.lean ?? 0, p.twist ?? 0, 0);
    const [hy, hp, ht] = p.head ?? [0, 0, 0]; head.rotation.set(hp, hy, ht);
    const setArm = (a: typeof AL, v: [number, number, number] | undefined, elb: number | undefined, side: number) => {
      const [fw, out, tw] = v ?? [0.1, 0.18, 0];
      a.sh.rotation.set(-fw, tw * side, side * out); a.el.rotation.set(-(elb ?? 0.15), 0, 0);
    };
    setArm(AL, p.armL, p.elbowL, 1); setArm(AR, p.armR, p.elbowR, -1);
    const setLeg = (l: typeof L, v: [number, number] | undefined) => { const [sw, kn] = v ?? [0, 0]; l.hip.rotation.set(-sw, 0, 0); l.knee.rotation.set(kn, 0, 0); };
    setLeg(L, p.legL); setLeg(R, p.legR);
    // face
    const e = p.expr ?? "neutral";
    const mouth = { neutral: "flat", smile: "smile", proud: "smile", betrayed: "wobble", hungry: "open", resigned: "frown", shock: "open" }[e];
    for (const [k, m] of Object.entries(mouths)) m.visible = k === mouth;
    mouths.open.scale.set(e === "shock" ? 0.04 : 0.036, e === "shock" ? 0.045 : 0.026, 0.015);
    const browY = { neutral: 0.08, smile: 0.085, proud: 0.088, betrayed: 0.09, hungry: 0.085, resigned: 0.07, shock: 0.1 }[e];
    const browR = { neutral: 0, smile: 0.1, proud: -0.15, betrayed: 0.35, hungry: 0.25, resigned: -0.1, shock: 0.1 }[e];
    brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = browY; b.rotation.z = Math.PI / 2 + s * browR; });
    const lid = Math.max(p.blink ?? 0, e === "resigned" ? 0.45 : e === "proud" ? 0.3 : 0);
    const lx = (p.lookX ?? 0) * 0.012, ly = (p.lookY ?? 0) * 0.01;
    eyes.forEach(({ e: eye, lid: l, hi }, i) => {
      const s = i ? 1 : -1;
      eye.position.set(s * 0.075 + lx, 0.015 + ly, 0.175); hi.position.set(s * 0.075 + lx + 0.01, 0.03 + ly, 0.196);
      eye.scale.set(0.032, e === "shock" ? 0.052 : 0.045, 0.02);
      l.position.y = 0.075 - lid * 0.06; l.scale.set(0.042, 0.02 + lid * 0.03, 0.026); l.visible = lid > 0.02; hi.visible = lid < 0.6;
    });
  };
  pose({});
  return { root, pose, hand: AR.hand };
};
