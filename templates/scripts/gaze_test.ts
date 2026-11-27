// Self-check for lookAt / restGaze / autoGaze in toon3d/acting3d.ts. Run from a project that has esbuild:
//   npx esbuild <skill>/templates/scripts/gaze_test.ts --bundle --platform=node --format=esm --outfile=/tmp/gaze_test.mjs && node /tmp/gaze_test.mjs
import { lookAt, restGaze, autoGaze } from "../engine/src/videos/bank/toon3d/acting3d";
let bad = 0; const say = (ok: boolean, s: string) => { if (!ok) bad++; console.log(ok ? "ok  " : "BAD ", s); };
const me = { p: [0, 1.5, 0] as [number, number, number], yaw: 0 }; // facing +z
const r = lookAt(me, [2, 1.5, 2]), l = lookAt(me, [-2, 1.5, 2]), u = lookAt(me, [0, 4, 2]), b = lookAt(me, [1, 1.5, -3]);
say(r.turn! > 30 && l.turn! < -30 && Math.abs(r.turn! + l.turn!) < 0.01, `a target on +x turns the head + and one on -x turns it - (${r.turn!.toFixed(0)}, ${l.turn!.toFixed(0)})`);
say(u.nod! < -15 && Math.abs(u.turn!) < 1, `a target above lifts the head: nod ${u.nod!.toFixed(0)} (negative = up)`);
say(b.turn! === 55 && b.face!.look === 2.6, "a target behind: the head stops at 55 degrees and the eyes go to their limit");
say(lookAt({ ...me, yaw: 90 }, [2, 1.5, 0]).turn === 0, "body yaw is taken off: a target dead ahead needs no turn");
const rest = restGaze(3); say(Math.abs(rest.turn!) >= 12 && Math.abs(rest.turn!) <= 20 && Math.abs(rest.tilt!) >= 4, `rest is a three-quarter look, never dead front: turn ${rest.turn!.toFixed(0)}, tilt ${rest.tilt!.toFixed(0)}`);
say(autoGaze(me, [[9, 1.5, 0]], { seed: 3 }).turn === rest.turn, "a partner beyond 4 m is ignored");
say(autoGaze(me, [[9, 1.5, 0], [1.5, 1.5, 1.5]], { seed: 3 }).turn! > 30, "the nearest partner inside 4 m is looked at");
const a = autoGaze(me, [[2.5, 1.5, 2.5]], { seed: 3 }).turn!; say(a > Math.min(rest.turn!, 36) && a < Math.max(rest.turn!, 36) + 0.01, "between 3 and 4 m the look eases in");
process.exit(bad ? 1 : 0);
