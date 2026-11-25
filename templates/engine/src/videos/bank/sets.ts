// Shared set helpers (SHARED, lead-owned: scene owners import these, never edit this file). Batch geometry helpers in a
// local frame P, inward-facing room shell pieces, a few shared materials, the empty placeholder room and the hill sink.
// Each set lives in its owner's scenes/<owner>_set.ts. World text (menus, screens, signs) is unlit: use unlit().
import * as THREE from "three";
import { Batch, quad, lam, V } from "./build";
import { NOINK } from "./ink";
import { softDisc } from "./paint";
import { V3 } from "./kit";

// ---------------- helpers ----------------
export const Q = new THREE.Quaternion(), E = new THREE.Euler();
export const M = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), Q.clone().setFromEuler(E.set(rx, ry, rz, "YXZ")), V(sx, sy, sz));
export const UB = new THREE.BoxGeometry(1, 1, 1);
/** axis box in the frame P (local coords) */
export const bx = (b: Batch, mat: THREE.Material, P: THREE.Matrix4, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  b.add(UB, mat, P.clone().multiply(M((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, 0, x1 - x0, y1 - y0, z1 - z0)));
/** cylinder between two local points */
export const cylAB = (b: Batch, mat: THREE.Material, P: THREE.Matrix4, a: THREE.Vector3, c: THREE.Vector3, r: number, seg = 10) => {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(c), seg);
  const m = new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.clone().sub(a).normalize()), V(1, 1, 1));
  b.add(g, mat, P.clone().multiply(m));
};
/** upright cylinder standing on (x, y, z) */
export const cyl = (b: Batch, mat: THREE.Material, P: THREE.Matrix4, x: number, y: number, z: number, r: number, h: number, seg = 18, rTop = r) =>
  b.add(new THREE.CylinderGeometry(rTop, r, h, seg), mat, P.clone().multiply(M(x, y + h / 2, z)));
export const ball = (b: Batch, mat: THREE.Material, P: THREE.Matrix4, x: number, y: number, z: number, r: number, sx = 1, sy = 1, sz = 1) =>
  b.add(new THREE.SphereGeometry(r, 18, 12), mat, P.clone().multiply(M(x, y, z, 0, 0, 0, sx, sy, sz)));
export const I4 = new THREE.Matrix4();
export const col = (hex: string, emis?: string, ei = 1) => lam("set" + hex + (emis ?? "") + ei, () => ({ color: hex, ...(emis ? { emissive: new THREE.Color(emis), emissiveIntensity: ei } : {}) }));
/** self-lit HDR colour (bulbs, lit glass): >1 blooms */
export const glowMats = new Map<string, THREE.MeshBasicMaterial>();
export const glow = (hex: string, k: number) => {
  const key = hex + k;
  let m = glowMats.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) }); glowMats.set(key, m); }
  return m;
};
export const hdr = (hex: string, k: number) => new THREE.Color(hex).multiplyScalar(k);
/** additive soft light (pools, glows): NOINK, no depth write */
export const addMat = (hex: string, k: number, map: THREE.Texture | null = softDisc()) =>
  new THREE.MeshBasicMaterial({ map, color: hdr(hex, k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
export const noink = <T extends THREE.Object3D>(o: T) => { o.layers.set(NOINK); o.traverse((c) => c.layers.set(NOINK)); return o; };
export const FLAT = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), PLANE = new THREE.PlaneGeometry(1, 1);
/** flat additive ellipse on the ground */
export const pool = (parent: THREE.Object3D, x: number, y: number, z: number, rx: number, rz: number, mat: THREE.Material) => {
  const m = noink(new THREE.Mesh(FLAT, mat));
  m.position.set(x, y, z); m.scale.set(rx * 2, 1, rz * 2); m.renderOrder = 2; parent.add(m);
  return m;
};
export const rel = (p: V3, o: V3): V3 => [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
export const lerp = (a: number, c: number, k: number) => a + (c - a) * k;
export const rrShape = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
// inward-facing room shell pieces in the frame P (floor at y = 0, back wall at zb, open toward +z up to zf)
export const wallBack = (b: Batch, P: THREE.Matrix4, mat: THREE.Material, xa: number, xb: number, y0: number, y1: number, z: number, tu = 0, tv = tu) =>
  b.add(quad(V(xa, y0, z), V(xb, y0, z), V(xb, y1, z), V(xa, y1, z), tu ? (xb - xa) / tu : 1, tu ? (y1 - y0) / tv : 1), mat, P);
/** wall at x facing +x (the left wall of a bay) */
export const wallL = (b: Batch, P: THREE.Matrix4, mat: THREE.Material, x: number, zb: number, zf: number, y0: number, y1: number, tu = 0, tv = tu) =>
  b.add(quad(V(x, y0, zf), V(x, y0, zb), V(x, y1, zb), V(x, y1, zf), tu ? (zf - zb) / tu : 1, tu ? (y1 - y0) / tv : 1), mat, P);
/** wall at x facing -x (the right wall of a bay) */
export const wallR = (b: Batch, P: THREE.Matrix4, mat: THREE.Material, x: number, zb: number, zf: number, y0: number, y1: number, tu = 0, tv = tu) =>
  b.add(quad(V(x, y0, zb), V(x, y0, zf), V(x, y1, zf), V(x, y1, zb), tu ? (zf - zb) / tu : 1, tu ? (y1 - y0) / tv : 1), mat, P);
export const floorQ = (b: Batch, P: THREE.Matrix4, mat: THREE.Material, xa: number, xb: number, zb: number, zf: number, tu = 0, tv = tu, y = 0) =>
  b.add(quad(V(xa, y, zf), V(xb, y, zf), V(xb, y, zb), V(xa, y, zb), tu ? (xb - xa) / tu : 1, tu ? (zf - zb) / tv : 1), mat, P);
export const ceilQ = (b: Batch, P: THREE.Matrix4, mat: THREE.Material, xa: number, xb: number, zb: number, zf: number, y: number) =>
  b.add(quad(V(xa, y, zb), V(xb, y, zb), V(xb, y, zf), V(xa, y, zf)), mat, P);

// ---------------- shared materials ----------------
export const wood = () => col("#a47a52"), woodD = () => col("#74553c"), woodL = () => col("#c29a6a");
export const iron = () => col("#474a58"), steel = () => col("#98a2ac"), steelD = () => col("#6a727e");
export const brass = () => col("#c79a48", "#5a3c10", 0.35), copper = () => col("#c47a44", "#5a2a10", 0.25);
export const glassM = () => col("#b8ced4", "#4a5a60", 0.3);
export const brickTU = 1.9, brickTV = 1.2;


/** unlit textured material for world text and screens (stays readable in any light); k > 1 blooms */
export const unlit = (map: THREE.Texture, k = 1) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), fog: false });

/** An empty closed room: floor, ceiling, back wall at z = -5, side walls at x = +-w/2, a wall behind the camera at z = +8.
 *  Placeholder for a set nobody has built yet (the scene's light makes it read as its place). */
export const placeholderRoom = (root: THREE.Object3D, o: V3, c: { floor: string; wall: string; back?: string; ceil?: string }, w = 14, h = 3.6) => {
  const P = M(o[0], o[1], o[2]), b = new Batch(), x0 = -w / 2, x1 = w / 2, zb = -5, zf = 8;
  floorQ(b, P, col(c.floor), x0, x1, zb, zf);
  ceilQ(b, P, col(c.ceil ?? c.wall), x0, x1, zb, zf, h);
  wallBack(b, P, col(c.back ?? c.wall), x0, x1, 0, h, zb);
  wallL(b, P, col(c.wall), x0, zb, zf, 0, h); wallR(b, P, col(c.wall), x1, zb, zf, 0, h);
  b.add(quad(V(x1, 0, zf), V(x0, 0, zf), V(x0, h, zf), V(x1, h, zf)), col(c.wall), P);
  bx(b, col("#4a3a34"), P, x0, x1, 0, 0.1, zb, zb + 0.03); // skirting
  b.build(root, false);
};

/** Push the old town's hills under every room (+-60 x +-45 m around each origin) and the one legacy hill at
 *  (-90, -390) underground, so no terrain pokes into a room or shows through a window. */
export const sinkHills = (root: THREE.Object3D, origins: V3[]) => {
  const hm = lam("hillB", () => ({ color: "#6aa24e" }));
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.material !== hm) return;
    const p = m.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getX(i) + 90) < 252 && Math.abs(p.getZ(i) + 390) < 142) p.setY(i, -60);
      for (const r of origins) if (Math.abs(p.getX(i) - r[0]) < 60 && Math.abs(p.getZ(i) - r[2]) < 45) p.setY(i, Math.min(p.getY(i), r[1] - 3));
    }
    p.needsUpdate = true; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox();
  });
};
