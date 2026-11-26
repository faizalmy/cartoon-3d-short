// film3d.ts: put a toon3d character into a film set (2026-11-26, from the first film test: toon3d.md "In a film").
import * as THREE from "three";
import { NOINK } from "../ink";
import { buildCharacter, Design } from "./toon3d";

/** Build a character under `parent`. Move and turn `g` (pose() resets ch.root's own position and yaw every call).
 *  Call ready() every frame after ch.pose(): three.js layers are not inherited and a pose can add meshes, so each mesh
 *  goes on the NOINK layer here (no second outline from the world ink pass, no world sharpen over the drawings), and
 *  each solid mesh casts a shadow (not the ink hull, which is the body pushed out, and not the transparent decals). */
export const mount3 = (parent: THREE.Object3D, D: Design) => {
  const ch = buildCharacter(D), g = new THREE.Group(); g.add(ch.root); parent.add(g);
  const ready = () => g.traverse((o) => { o.layers.set(NOINK); const m = o as THREE.Mesh, mt = m.material as THREE.Material | undefined;
    if (m.isMesh && mt && !Array.isArray(mt) && mt.side !== THREE.BackSide && !mt.transparent) m.castShadow = true; });
  return { ch, g, ready };
};
