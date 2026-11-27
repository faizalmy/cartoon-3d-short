// EXAMPLE set (owner: example): a small warm room, the pattern every <owner>_set.ts follows. Replace it with the film's
// own set: build only around your ROOMS origin, prefix every cache key with the owner name, return an update function
// for animated pieces (here the lamp flickers).
import * as THREE from "three";
import { Batch } from "../build";
import { V3, P, ROOMS, SetUpdate } from "../kit";
import { M, bx, cyl, ball, col, glow, placeholderRoom } from "../sets";

export const ROOM: V3 = ROOMS.example;
/** where the two characters stand (floor level) and what sits between them */
export const BEA_AT: V3 = P(ROOM, -0.75, 0, -1.4), GUS_AT: V3 = P(ROOM, 0.75, 0, -1.4);
export const TABLE_AT: V3 = P(ROOM, 0, 0, -3.2);
/** where a cast member stands at frame f, raised by dy: plan_lint 14 FRAME and cam_export.mjs read this. Moving characters return their path here */
export const at = (k: "bea" | "gus", _f: number, dy = 0): V3 => { const p = k === "bea" ? BEA_AT : GUS_AT; return [p[0], p[1] + dy, p[2]]; };

export const buildExample = (root: THREE.Object3D): SetUpdate => {
  placeholderRoom(root, ROOM, { floor: "#9a6e4c", wall: "#d8b48a", back: "#c9946a", ceil: "#e8d2b4" });
  const b = new Batch(), L = M(...ROOM);
  // a table against the back wall, a lamp on it, a window with daylight behind
  bx(b, col("#7a5236"), L, -1.1, 1.1, 0.72, 0.78, -3.7, -2.7);
  for (const [x, z] of [[-1.0, -3.6], [1.0, -3.6], [-1.0, -2.8], [1.0, -2.8]]) bx(b, col("#6a4630"), L, x - 0.04, x + 0.04, 0, 0.72, z - 0.04, z + 0.04);
  cyl(b, col("#3a3440"), L, 0.6, 0.78, -3.3, 0.02, 0.42);
  bx(b, col("#f6efe0"), L, -2.6, -1.4, 1.2, 2.4, -4.98, -4.95); // window frame
  b.build(root);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), glow("#cfe4ff", 1.6));
  pane.position.set(ROOM[0] - 2.0, ROOM[1] + 1.8, ROOM[2] - 4.94); root.add(pane);
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), glow("#ffd9a0", 2.2));
  shade.position.set(ROOM[0] + 0.6, ROOM[1] + 1.26, ROOM[2] - 3.3); root.add(shade);
  const lb = new Batch(); ball(lb, col("#c79a48"), M(...ROOM), 0.6, 0.8, -3.3, 0.07); lb.build(root);
  return (_key, f) => { shade.scale.setScalar(1 + 0.03 * Math.sin(f * 0.9) * Math.sin(f * 0.37)); };
};
