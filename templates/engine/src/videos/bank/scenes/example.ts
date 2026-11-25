// EXAMPLE owner: three shots in one room, the pattern every <owner>.ts follows (shots, camera keys, DOF, people).
//   e1 0-100    wide: the room, a slow push in
//   e2 100-200  two-shot: Bea and Gus face each other, so the cards turn to 3/4 views (Person faceTo, cast.ts viewFor)
//   e3 200-300  close-up on Gus, shot from Bea's side so he reads 3/4: curious, then stunned on frame 240 (a blink covers the swap)
// Replace it with the film's owners and register them in scenes/index.ts.
import { Owner, ShotSpec, Dof, P, dolly, pushK, V3 } from "../kit";
import { Person, sway } from "../cast";
import { BEA, GUS } from "../crew";
import { ROOM, BEA_AT, GUS_AT, buildExample } from "./example_set";

const SWAP = 240;
const face = (at: V3, dy: number): V3 => [at[0], at[1] + dy, at[2]];

const E1 = (f: number) => dolly(P(ROOM, 0.4, 1.7, 4.6), P(ROOM, 0, 1.1, -2.0), pushK(f, 0, 0.0015), { fov: 44 });
const E2 = (f: number) => dolly(P(ROOM, 1.1, 1.35, 3.6), P(ROOM, -0.05, 1.1, -1.4), pushK(f, 100, 0.0012), { fov: 40, roll: 0.02 });
const E3 = (f: number) => dolly(P(GUS_AT, -1.5, 1.35, 1.7), face(GUS_AT, 1.2), pushK(f, 200, 0.0015, f >= SWAP ? 0.006 : 0), { fov: 30 });

const shots: ShotSpec[] = [
  { key: "e1", scene: 1, a: 0, b: 100, light: "room", cams: [{ f: 0, s: E1 }] },
  { key: "e2", scene: 1, a: 100, b: 200, light: "room", cams: [{ f: 100, s: E2 }] },
  { key: "e3", scene: 1, a: 200, b: 300, light: "room", cams: [{ f: 200, s: E3 }] },
];

// sharp world (house rule): wides 0, mediums 2, close-ups 5-6 px
const dof: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 100, cInf: 2, focus: () => face(BEA_AT, 1.4) },
  { f: 200, cInf: 5, focus: () => face(GUS_AT, 1.35) },
];

const people = (_key: string, f: number): Person[] => {
  const t = f / 30;
  return [
    { key: "bea", i: 1, o: BEA, x: BEA_AT[0], y: BEA_AT[1], z: BEA_AT[2], faceTo: [GUS_AT[0], GUS_AT[2]],
      fo: { mode: "stand", expr: f < SWAP ? "smile" : "smug", headTilt: sway(t, 1.5, 1.4), ...(f >= 150 && f < 200 ? { point: 1 as const } : {}) } },
    { key: "gus", i: 2, o: GUS, x: GUS_AT[0], y: GUS_AT[1], z: GUS_AT[2], faceTo: [BEA_AT[0], BEA_AT[2]], swaps: [SWAP / 30],
      fo: { mode: "stand", expr: f < SWAP ? "curious" : "stunned", headTilt: sway(t + 0.7, 1.3, 1.2) } },
  ];
};

export const owner: Owner = { name: "example", shots, dof, tags: {}, people, build: (root) => buildExample(root) };
