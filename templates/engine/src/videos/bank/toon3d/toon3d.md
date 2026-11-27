# toon3d: 3D characters that read as 2D, for any design

The three files:
- `toon3d.ts` is the engine.
- `poses3d.ts` holds the poses.
- `designs3d.ts` holds the designs: `ricksDesign`, the default. All these files are in `bank/toon3d/`, with `face3d.ts`, `hair3d.ts`, `wardrobe3d.ts`, `acting3d.ts` and `film3d.ts`.

The test sheets are built by `scripts/toon3dsheet.ts`. Each page is the file name plus `?p=`:

| Page | What it shows |
|---|---|
| `?p=turn` | 8-angle turntables |
| `?p=poses` | every preset |
| `?p=designs` | the same poses on the adult, stout and kid builds |
| `?p=loop` | a 64-frame motion loop |
| `?p=walk` | the walk cycle: 8 phases from the side, 3/4, front and back, with the foot slide printed on it. `&b=stout`, `slim`, `kid` or `dress`, `&s=` stride scale, `&z=1` frames the feet, `&v=0..3` gives a 48-frame film grid of one view |
| `?p=move` | a one-shot move (`&m=stumble`, `kneeFall` or `faceplant`) as frame runs from the side and the front, with the per-frame numbers in the page title. `&ts=` picks times, or `&a=` first time, `&n=` frames a row, `&rows=`, `&fps=`. `&v=-90,0` camera angles, `&sp=` walking speed, `&b=` build, `&d=` camera distance |
| `?p=spin` | the 360 check: one character at 24 angles (15 degree steps) from three camera heights (-12, 6, 32 degrees; `&pt=-30,-12,6` picks others). `&set=builds|hair|cuts|hatcuts|hats|outfits|roles|faces&i=N` picks the character. `&m=1` and `&m=2` are the two passes `scripts/spin_check.py` measures. Window 4320,3360 |
| `?p=ricks` | the Ricks Clips build: turntable, four people, 12 poses |
| `?p=ricksdbg` | heads-tall check for the Ricks builds |
| `?p=acting` | face acting: 129 frames of one character, plus self-checks |
| `?p=temper` | the five resting faces across 12 emotions |
| `?p=faces` | the face engine: 24 emotions with their head FX, a blend strip, talk over an emotion, film-size faces. Window 4320,1680 |
| `?p=brows` | brows over the hair: three faces on brown, dark and sandy hair from the front to the side, a high and a low camera and the back. `&cut=` picks the cut. Pass: whole brows everywhere, no step where a brow crosses the hairline, nothing on the back. Window 2880,3360 |
| `?p=wardrobe` | the Ricks wardrobe: `&set=outfits`, `hats`, `hair`, `faces` or `roles`, one row per piece from six angles plus crossArms and sit. `&set=cuts` shows the ten hair cuts, `&set=hatcuts` five cuts under the hats that sit high or open. `&k=2` doubles the cell, `&a=&b=` picks rows, `&c=0,3` picks columns, `&z=2` frames the head, `&e=curious` sets the face |
| `?p=wrapcal` | calibration of `torsoWrap`: front centre, seam at the back, no mirroring |

Build and screenshot a sheet with `scripts/sheet.sh` (it writes the page, bundles `toon3dsheet.ts` and runs headless Chrome with SwiftShader for WebGL; `--disable-gpu` gives a blank canvas):

```bash
scripts/sheet.sh designs 4320,1680 out/toon3d/designs.png
scripts/sheet.sh "walk&v=0" 2880,3360 out/toon3d/walk_side.png 8x6@30   # a frame grid: also writes walk_side.mp4
```

Window sizes (a cell is 360x560): `turn` is 2880x1680, `ricks`, `designs` and `faces` are 4320x1680, `brows` is 2880x3360, `poses` is 3600x3360, `walk` is 2880x2240 (a `&v=` film grid is 2880x3360) and `loop` is 2880x4480. A window taller than about 5600 px hangs headless Chrome: split a long sheet with `&a=&b=`. The loop is a sprite grid of 360x560 cells; slice it into frames and join them with ffmpeg at 16 fps.

## Use

```ts
// paths from a file in bank/ (from scenes/ use "../toon3d/...")
import { buildCharacter, mix3 } from "./toon3d/toon3d";
import { POSES3, cycles3, act3, strideOf, moves3, place3 } from "./toon3d/poses3d";
import { ricksDesign } from "./toon3d/designs3d";

const ch = buildCharacter(ricksDesign({ top: "#3f8f86" }));   // the default; or your own Design
scene.add(ch.root);
// every frame (pure function of the pose):
ch.pose({ ...POSES3.point, expr: "smug", yaw: 30, x: 1.2 });
ch.pose({ ...cycles3.walk((t * 1.1) / strideOf(ch), 1, ch), yaw: 90, x: t * 1.1 }); // walk at 1.1 m/s: the phase is the distance walked / strideOf(ch), so the feet stay planted
ch.pose(act3([[0, "stand"], [0.3, "facepalm", "back"]], t, ch));        // keyed action with a settle
ch.pose(mix3(POSES3.sit, POSES3.cheer, 0.5, ch));                       // blend any two
```

### Cycles

`cycles3` holds the loops (walk, run, idle, wave, talk, cheer, laugh, shiver, nodYes, shakeNo, type) and the one-shot jump.

- **The phase is in turns, never radians.** 0..1 is one loop, so pass `f / framesPerLoop`. Passing `* 2π` runs the loop about 6 times too fast (this happened in the first film test).
- **Walk by distance.** `cycles3.walk(dist / strideOf(ch, k), k, ch)`: the phase is the distance walked divided by the stride, so a foot on the ground stays where it landed. `strideOf` is 1.2 hip heights at `k = 1` (adult 0.88 m, kid 0.61 m a cycle). A phase driven by time alone slides the feet unless the root moves exactly one stride per cycle.
- **The walk's legs are IK targets**, so blending it with another pose needs the character: `mix3(a, b, t, ch)`.
- **Show the face in a side walk.** A true profile has no face to read (there is no nose). Layer a head turn toward the lens after the walk, about 50 degrees: `layer3(walk, { turn: -50 })`. The sign depends on which side the camera is.
- **Check:** the sheet page `?p=walk` shows 8 phases from the side, 3/4, front and back and prints the foot slide over one cycle (0 = planted). Options: `&b=stout|slim|kid|dress`, `&s=` stride scale, `&v=0..3` for a 48-frame film grid of one view.

### Moves (`moves3`, 2026-11-26)

`moves3` holds three one-shot moves: `stumble` (stumble and save, 1.7 s), `kneeFall` (down on one knee, 1.8 s) and `faceplant` (1.4 s). Each is a whole beat: the walk in, the trip, the reaction and the settle. They end in a pose that holds (standing, on one knee, lying).

```ts
const t = (frame - tripFrame) / 30;                              // seconds from the trip; negative = still walking in
ch.pose(place3(moves3.stumble(t, ch, 1.1), yaw, x0, z0));        // 1.1 = walking speed in m/s; x0, z0 = where the trip happens
ch.pose(layer3(place3(moves3.kneeFall(t, ch), yaw, x0, z0), { expr: t > 0 && t < 1 ? "stunned" : "neutral" })); // faces are yours to layer (this line is a sketch: not run)
ch.pose(layer3(perform({ f, seed, beats }), place3(moves3.stumble(t, ch), yaw, x0, z0)));    // with perform(), the acting layer goes FIRST
```
Gaze goes LAST, after the body pose, so no face is dead front: `layer3(perform({...}), body, autoGaze(me, [otherHead], { seed, f }))`, or `lookAt(me, point)` for a scripted look (references/characters-3d.md "Gaze"). Leave it off while a move owns the head (a fall, a deep bend).

- **Why not `act3`.** `act3` blends whole-body poses on one clock, so the torso, head, arms and legs all arrive together. That is the stiff puppet look. A move keeps one keyed track per part: the hips drop first, the torso follows, the head stays level about 0.07 s late, the arms are the last to come to rest.
- **Feet are planted in the world.** The pose's `z` is the distance travelled in the character's own frame, and each foot holds its spot on the ground until a step carries it on. `place3(pose, yaw, x, z)` turns that into world x / z. Do not add your own travel on top. A move that shifts the hips sideways (the pose's `x`) passes that shift to the `legs` helper as `gx`, or the planted feet ride along with the hips.
- **The walk in is part of the move.** For `t < 0` it returns the walk cycle at the phase that reaches the trip at `t = 0` (the left foot has just left the ground and catches), so there is no blend to do.
- **Weight rules used** (keep them when you add a move):
  - A fall speeds up (the `fall` ease, t squared). A catch slows down (the `out` ease). Nothing moves at a constant rate.
  - A catching step lands about under the chest, which is ahead of the hips while the body leans. A step that lands under the hips does not read as a catch.
  - The body does not stop when it hits: the knee lands and the torso rocks forward and back; the chest lands and the legs keep rising for 0.3 s.
  - Arms are never mirrored. In the stumble they swing in turn (one out, the other across the belly, then swapped). In the knee fall both go wide but one leads by 0.04 s and they keep working while the body hangs.
  - Nothing holds still before the settle. If two keys of a track are the same, the part freezes and the eye sees it.
  - A leg left behind rides up on its toe (the `legs` helper lifts a trailing ankle until the leg reaches it). It never stretches.
- **In a film** (tested 2026-11-26 in the look-test sandbox: a stumble from a 3/4 camera and from the front):
  - Park the character outside the set until its shot. Before the trip the move walks backwards for ever, so at frame 0 it is far behind the trip point and walks through everything.
  - With `place3` the mount group stays at the set's origin. Aim the camera and the lens focus at the trip point, not at the group.
  - `perform()` sets `nod`, `tilt` and `sq`. Layered after a move it wipes the move's head track (measured: nod -13.8 degrees at the deepest lean became +1.3). Put it first.
  - A move's end pose holds still. Once it has settled, ease the head back to the acting layer over about 0.5 s (add `perform()`'s `nod` and `tilt` times a ramp), then switch to a standing pose.
  - Lock the camera off for the move. Feet can only be judged against the floor from a still camera.
  - Give the foot something to trip on, and move it when it is kicked.
  - Under a cap, `shock` and `panic` read as happy at film size: the raised brows go under the brim and only wide eyes and an open mouth are left (seen on one character, the courier; the cause is read off the frames, not traced). On the bare head of the faces sheet `shock` reads right. With a hat, `stunned`, then `alarmed`, then `relief` read right.
- **Numbers from the study sheet** (a fall and stumble sheet Faizal shared 2026-11-26, measured cell by cell). The sheet does not mark the trip: about 0.5 s on its clock is our reading, and every "after the trip" time in the sheet column rests on it. Ours are set to these:

| | sheet | ours (adult, 1.1 m/s) |
|---|---|---|
| Stumble: deepest dip of the head | 6 to 8 % of body height, 0.3 s after the trip | 9.5 %, at 0.3 s |
| Stumble: most forward lean | about 14 degrees past rest, at 0.3 s | 16 degrees, at 0.32 s |
| Stumble: upright again | 0.85 s after the trip, one hand still up | 0.92 s, the arm down by 1.3 s |
| Knee fall: knee lands | 0.85 s after the trip, the body 18 % lower | 0.88 s, 24 % lower |
| Knee fall: arms | wide by 0.3 s (span 0.65 body heights), down between 0.85 and 1.5 s | the same times |
| Faceplant: tip to flat | 0.32 s, speeding up (26 degrees at 0.16 s); a curve fitted to two frames | 0.33 s |
| Faceplant: legs after the hit | keep rising for 0.3 s, flat again 0.8 s after | the same times |

- **Check a move on frame runs, not stills**, from the side and from the front:

```bash
scripts/sheet.sh "move&m=stumble&v=-90&a=-0.5&n=12&rows=7" 4320,3920 out/toon3d/stumble_side.png 12x7@30   # 84 frames, also writes the mp4
scripts/sheet.sh "move&m=stumble&ts=-0.1,0.12,0.3,0.5,0.85,1.5,2.8" 2520,1120 out/toon3d/stumble_keys.png   # the sheet's own times, side over front
```

  The ground stripes move with the travel, so a planted foot stays on its stripe. The page title holds one line per frame (travel, root height, head height, each foot's world z and height, each foot's world pitch from -180 to 180, each foot's world x): read it with Chrome's `--dump-dom` and look for a planted foot that moves forward or sideways, or a height or a foot angle that jumps in one frame. Add `&yaw=40` to also measure `place3` against the rig (the title's last entry; it reads about 1e-16 m). The largest foot-angle changes left are fast moves, not jumps: 21 degrees in a frame on the freed foot in the stumble's first catching step (32 on the kid), and 29 as the feet flop over in the frame after the faceplant hits.
- **Limits.** Tuned on the adult build at 1.1 m/s only. Six other cases were run once and read on one side view each, then run again after the last fixes and read on numbers only, not tuned: stumble and knee fall on the kid and at 0.75 m/s, faceplant on the kid and on the stout build at 1.4 m/s. Feet stay planted (at most 0.011 m of slide, forward and sideways together, run again after the sideways fix; the knee fall's caught foot drags on purpose) and the body comes to rest. Lying after the faceplant, the head centre sits 0.25 m up on the kid (head radius 0.26) and 0.31 m on the stout build (radius 0.27, so about 4 cm clear of the ground: the lying angle was fitted to the adult). Nothing slower than 0.75 m/s was run. The trip is always the left foot. The moves assume flat ground. The walk cycle itself is unchanged. `place3` is measured exact against the rig, and the stumble has been run through it in a film render (the sandbox test above). The knee fall and the faceplant have not been in a film render. The faceplant ends lying face-down, which needs a camera clear of the head.

### Pose fields

All angles are in degrees, and the character faces +z.

- **Root:**
  - `x`, `z` move it; `yaw` turns it.
  - `pitch` falls it on its back (−) or front (+), with the pivot at the hips. `roll` tips it sideways.
  - `sq` squashes (+) or stretches (−) the whole body.
- **Spine:** `lean` (forward is +), `side`, `twist`.
- **Head:** `nod`, `tilt`, `turn`.
- **Limbs** (`armL`, `armR`, `legL`, `legR`) take angles:
  - `raise`: 0 hangs down, 90 is horizontal, 180 is straight up.
  - `az`: 0 is out to the side, 90 forward, −90 backward.
  - `bend`: the elbow or knee fold.
  - `roll`: which way it folds. 0 curls to the front (the arm default); 180 folds backward (the knee default).
- **Limbs can instead take `to`**, an IK target. It is either root metres, or a landmark plus an offset:
  - `["head", x, y, z]` in head radii;
  - `["chest", ...]` in torso half-widths, from the shoulder centre;
  - `["hip", ...]` in torso half-widths;
  - `["root", ...]` in hip heights.

  `pole` sets which way the elbow points. Out-of-reach targets stretch the limb up to 1.5×, like a rubber hose.
- **Hands:** `handL` and `handR` take `open`, `fist`, `point`, `thumb`, `hold`, `flat` or `peace`. Feet: `footL` and `footR`.
- **Face:** `expr`, `lid`, `look` and `lookY` are passed to the design's face drawing.
- **Props:** `prop` takes `notepad`, `phone`, `cup`, `box`, `stamp` or `sign`, or any prop the design adds.
- **Grounding:** every pose is grounded. The lowest solid point is put on y = 0, and `y` lifts the body above that (jumps, runs). `ground: false` makes `y` an absolute offset instead.

## The face engine (`face3d.ts`)

Faces are one numeric state, drawn by a per-design style, so emotions blend and stay consistent across designs.

- **Emotions by name:** `expr` takes any name in `EMOTIONS`. These are the card kit's 45 (`toon.ts`: neutral, stern, grin, laugh, panic, smug, furious, and the rest) plus happy, joy, angry, scared, confused, cry, sob, embarrassed, love, starstruck, wink, pout, gloomy, sleepy and cheeky. The same story `expr` works on cards and in 3D.
- **Fine control:** `face: { ... }` overrides any field of the face state:
  - eyes: `eyeOpen` (1 = the style's rest eye, 0 closed, 1.4 wide), `eyeCurve` (the closed-eye arc), `lowerLid`, `pupil` (under 0.55 gives the blank shock stare), `wink`;
  - brows: `browIn`, `browOut`, `browInR` and `browOutR`, in card units, + = down;
  - mouth: `mouthOpen`, `mouthWide`, `mouthCurve`, `mouthSkew`, `teeth`, `tongue`;
    every open mouth shows an upper row of teeth under the top lip once it is open and wide enough (laugh, yell, gape, shock; a narrow "o" has none), with `teeth` 0. `teeth` 1 on a mouth that is not wide open (grin, grimace, the `ee` and `con` talk shapes) fills the mouth with teeth and draws the lines between them; `tongue` 1 puts a tongue on the lower lip, under the teeth (laugh, joy, the `ah` talk shape);
  - extras: `blush`, `tears`, `bags`, `gloom`, `look`, `lookY`.
- **Blending:** `mix3` blends whole faces; the number fields lerp. Glyph swaps snap at 0.5: squeeze, spiral, heart and star eyes, and wave, grit and ":3" mouths.
- **Layering:** `layer3` merges `face` and `fx`, so `layer3({ expr: "sad" }, { face: cycles3.talk(ph).face })` talks while sad.
- **Head FX:** `fx: { sweat, anger, question, exclaim, sparkle, heart, zzz }` (0 = off; sweat is also its slide phase). These are camera-facing sprites around the head. Emotions bring their own: shock adds "!", furious adds the anger mark, confused adds "?".
- **A design's face:** `face: { style }` with a `FaceStyle`:
  - eye kind: `lidded` (a dark half disc under a lid line) or `dot` (ink ovals), with its layout;
  - brow: taper or arc;
  - mouth: size, line colour, and `grow` as it opens;
  - `blush`: where and how the state's blush is drawn;
  - `bias` for a quirk;
  - `under` and `over`: fixed drawings of this character below and above the features (a beard, glasses).

  A design can also give `face: { draw }`, any 2D drawing of its own, instead of a style. Brows over the hair (below) need a style.

## The hair engine (`hair3d.ts`)

One data spec builds any hairstyle on any head, sized by the head radius. Add it as a part: `parts: [hairPart(spec)]`. The Ricks wardrobe writes the spec for you (`hair: { color, style, cut }`, in the wardrobe section); write one by hand only for a new shape.

```ts
hairPart({ color: "#2a2422", shade: 0.83,
  cap: { edge: [[0, 0.56], [36, 0.48], [46, 0.3], [62, -0.02], [84, -0.17], [130, -0.34], [180, -0.47]], round: 4,
         bumps: [[0, 60, 38, 0.24, -1]], lean: [0, 0.14], over: 0.35 },
  strokes: [{ at: [[-26, 58], [-8, 68], [18, 66]], w: 0.05 }],
  back: "short",                                            // short | bob | long (backLen sets the long length)
  extras: [{ kind: "ponytail", len: 2 }] })
```

The reference tells its people apart by the FRONT of the hair: a drawn hairline at brow level, a piece beside the face, a shape on top, a few lines on it. The spec has a field for each. All are plain data.

- **`cap.edge`**: the hairline all round the head, as `[degrees round the head, height in R]` points joined by straight lines (0 = front centre, 90 = the side, 180 = the back). Give only 0..180 and it is mirrored; give negative angles too for a hairline that differs left and right (a sweep, a side part). `round` rounds the corners in degrees (0 = sharp teeth). `edgeAt(edge, round, deg)` reads it back. The back of the head is never bald: the line runs on to the nape.
- **The hair lies flat on the head at its edge** (`cap.hug`, default 0.3 R): the shell sits on the skull at the hairline and rises to its full size (`volume`, `wide`) over that distance. A lip standing off the skin hid the brows from the side and read as a helmet.
- **`cap.bumps`**: raised shapes on the cap, `[yaw, pitch up, radius (all degrees), height in R, sharp]`. `sharp` 0 is a round lump, 1 is a point, -1 is a flat-topped block (a quiff). Where shapes overlap the highest wins, so many small ones read as curls or tufts. `cap.lean` pushes every raised point sideways and forward. The shapes fade to nothing at the hairline unless `cap.over` keeps a share of them there (0 = none, 1 = all: curls that hang over the forehead). They are ignored under a hat.
- **`strokes`**: lines drawn on the cap (strands, a part line, comb lines): `at` is a list of `[yaw, pitch]` points, `w` the width in R (default 0.07), `color` defaults to the ink line. A lighter hair colour and a wide `w` make a sheen band. The lines follow the raised shapes and taper at both ends.
- **The hairline is inked.** A stroke 0.07 R deep, centred on the hair's own edge, follows it all round (per-segment quads plus a disc at every point, so sharp teeth leave no holes). Under a hat it stops at the hat's edge.
- **Brows are drawn over the hair.** When the design's face has a `style`, the brows are drawn a second time on the hair shell's own front and over the hairline's ink line, each pose, with a lighter rim so they read on dark hair and where they cross that line (without it the line swallows a brow: both are the ink colour). So the hairline can sit at brow level and a raised brow lies on the hair, as the reference draws it. Check with `?p=brows`.
- **Keep the eyes clear.** A shock eye tops out at 0.23 R, so over the eyes (-30 to 30 degrees) the hairline stays at 0.3 R or higher (`HAIR_EYE_CLEAR`). `wardrobe_check` holds every Ricks cut to it.
- **`shade`**: the hair's shadow step (0.83 on the Ricks build: a middle band in `shadeOf`, softer than clothes).
- **`sides`**: side curtains down past the cheeks (`len`, `width`, `flare`). **`back`**: `short` (the cap only), `bob` (the cap reaches low) or `long` (three strands on an arc round the back of the head, rooted inside the cap so no line crosses it, `backLen`).
- **Extras:** `ponytail`, `twintails` (tails are narrow at the tie, full a third of the way down, then pointed: `len` 1.8 and 1.7, `thick` 0.3), `buns`, `bun` (top), `braid`, `sidelock`, `spikes`, `tuft` (a teardrop standing on the crown: `size`, `lean`; kept out of the ground scan).
- **Hanging pieces** (tails, braids, long backs, side locks) fall toward world-down from the head's own rotation, so hair hangs right when the character nods, leans, lies or falls.
- **Motion:** the pose channels `hairSway` (−1..1, swing sideways) and `hairLift` (0..1, rises on a jump or a fall) move them. Both blend in `mix3`. They are pure functions of the pose with no springs, so render chunks agree; key them with the action (a turn, a landing).

## The standard design: `ricksDesign` (Ricks Clips, 3.5 heads)

Use `ricksDesign` unless a film asks for another look. It replaced the old `beanDesign` (Faizal, 2026-11-25).

`ricksDesign(r)` matches the measured Ricks Clips characters (`references/reports/characters.md`). Adults stand **3.5 heads tall** (head 0.5 m, 1.75 m), `build: "stout"` is the same height and wider, `build: "slim"` is narrower (0.6 head widths), and `build: "kid"` is 2.85 heads. The body is a capsule: straight sides, a flat bottom with round corners (not an oval, not an egg: Faizal 2026-11-26), round shoulders that end behind the head. Options: `skin`, `top`, `pants`, `shoes`, `hair`, `hat`, `face`, `wear`, `outfit`, `detail` (all in the wardrobe section below) and `skeptic` (the facing-side brow sits higher). Faces: `neutral` (lidded deadpan, the default), `stern`, `smug`, `smile`, `grin`, `laugh`, `sad`, `nervous` and `shock`. Check the height with `?p=ricksdbg`.

## Skirts and bell sleeves (any design)

- `Design.skirt = { color, waist, hem, flare, depth?, tex? }` adds a long skirt or robe. It is a surface swept around both legs and rebuilt every pose, so it swings in a walk and drapes over the knees when seated.
  - `waist` is the top, in metres above the hip joint.
  - `hem` is the hem's height above the ground when standing.
  - `flare` is the hem radius.
  - `tex(g, w, h)` paints the cloth: u runs around from the back (the front is u 0.5), v runs from waist to hem.
- `Body.sleeveFlare` widens the sleeve toward the wrist (e.g. 2.1). `Body.sleeveFrom` sets where the widening starts along the arm (default 0.5).
- `defaultHands` is exported, so a design can wrap the stock hands (e.g. add a cuff) and override only some shapes.

## Add a design

Copy `ricksDesign` and change these:

1. **`body`, the proportions in metres.** Checks:
   - `thigh + shin + ankleUp ≈ hipY`;
   - `upArm + foreArm` reaches about the hip;
   - `shY + torsoTop` sits just under the chin (`headY − headR`);
   - `neckR: 0` removes the neck.

   `torsoShape(t)` shapes the torso along its height (0 at the hips, 1 at the top).
2. **`colors`:**
   - `sleeve` colours the arms (ink-coloured for stick limbs);
   - `hand` colours the hands (an ink dot);
   - `line` is the outline colour.
3. **`head.deform(p, R)`:** reshapes the head sphere into the skull, such as a bean or a pointed chin. Turn the ears off with `ears: false`.
4. **`face.style`** (a `FaceStyle`, as `ricksDesign` does), or **`face.draw(g, pose)`:** a 2D canvas drawing in head radii, with the origin at the head centre and +y down. Any 2D face code works; scale it into that unit. Change `face.bounds` if the face spans more or less of the head.
5. **`torsoFront(g, body)`:** an optional drawing for the clothes front (lapels, tie, logo), in metres from the shoulder centre.
6. **`parts`:** hair, hats and accessories, as `{ socket: "head" | "chest" | ..., build: (kit) => Object3D }`.
   - Build from `kit.inked(geometry, kit.toon(colour))`, so they get the same flat shade and ink.
   - Size them by `kit.R` (the head radius) so they fit any build.
7. **Optional overrides:** `hands`, `shoe`, `props`, `shadeOf` (the shadow colour rule), `ink` (the outline width), `inkBias` (ink heavier on the side away from the light, 0 = even) and `soft` (a soft shade edge instead of one hard step, 0 = hard).

The engine and the poses never change for a new design.

## Look rules (Faizal)

- Flat fill, ONE hard shadow step, no highlight. The ink outline comes from an inverted hull at a constant width on screen.
- Never glossy or clay-like: the 2026-11-13 clay test was rejected.
- Faces are drawn, not modelled. Face features are never shaded.
- `SUN` (toon3d.ts) is the light direction. A film sets it from its sun every frame.

## In a film

Tested in a real film render on 2026-11-26 (look B, eight role presets and one crew card, five shots: `~/Social/reports/research/2026-11-26-wardrobe.md` "Film test").

- **Mount:** `const { ch, g, ready } = mount3(root, design)` (`film3d.ts`) in the owner's set, once.
  - Move and turn `g`. `ch.pose()` resets `ch.root`'s own position and yaw on every call.
  - In `update(f)`: place `g`, call `ch.pose(...)` from the frame number only, then `ready()`.
  - `ready()` puts every mesh on the `NOINK` layer (layers are not inherited, and a pose can add meshes) and makes the solid meshes cast shadows. Without it the character has no shadow and floats.
- **Light:** give the place one key direction, `registerLight("name", { preset: { sunWorld: DIR } })`, and copy the same vector into `SUN` every frame: `SUN.set(...DIR).normalize()`. The shadow step, the thick side of the line and the cast shadow then agree. A camera-relative sun (`az` / `el`) has no vector to copy.
- **Lens blur:** a 3D character is blurred by depth like the set, part by part. A card is one flat plane, so it is sharp all over or soft all over. Put the focus point on the head.
- **Soft close-ups (open fault, 2026-11-26):** with the AO pass on (the look B default) the lens blur softens whoever is in focus by about 2 px, cards too. The cause is not found. Until it is, render a close-up with `post: { ao: false }` or with the lens off.
- **Checked there:** the same frame renders pixel-identical alone and after other frames; the head outline measures 4.2 % (lit side) and 5.3 % (dark side) of the head width with AO and the lens blur off (sheets: 4.3 and 5.8); the chin line holds in a close-up, from a low and a high camera, with two bodies overlapping 0.25 m apart and 0.28 m from a wall.
- **Cost:** with eight characters on screen, about 3.3 s for one 1080x1920 still and 86 s for a 300-frame clip.
- **Card-era tools that do not apply yet:**
  - `viewFor()`: no views needed, the model turns.
  - `crownOf()` and the number tags: use `ch.joints().head` plus the head radius instead.
  - The `act()` overshoot in the life layer: use `act3` with the `back` ease.
  - plan_lint 9 BODY and 10 SAFE read cards only: they pass without looking at a 3D character. Check those shots by eye.
  - Blinks: pass `lid` from `lidAt()`.

## The 360 check (`scripts/spin_check.py`, 2026-11-26)
Turn a character through a full circle and measure every edge, instead of judging a few angles by eye:

```bash
cd templates/engine
python3 scripts/spin_check.py out/spin builds hair cuts hatcuts hats outfits roles faces   # all 89 pieces, 25 to 45 minutes
python3 scripts/spin_check.py out/spin hats:4 hair:3                          # picked rows of a set
```

It renders `?p=spin` twice per character (ink hulls pure green; every part one flat colour) at 24 angles x 3 camera heights and reports, per character and per pair of parts:
- **bare**: an edge with no ink beside it (outer silhouette, or where one part crosses another),
- **thin**: an edge whose line is under 45 % of the character's usual width,
- **gap**: a thin sliver of background inside the figure.

Parts filled with the line colour (ink limbs, hands, shoes, the hairline strip, hat rings) count as a line themselves. It writes a JSON and a marked picture of the worst eight cells (red bare, yellow thin, blue gap) per character. Needs numpy, scipy and pillow. `SPIN_KEEP=1` keeps the two renders, to re-measure without rendering again.

It finds candidates; look at the picture before calling one a fault. Standing pose only: poses are not swept.

**Result of the first sweep (2026-11-26).** Measured on the same 57 of the 65 pieces before and after the fixes (standing pose, 72 views each, pixels summed over all views):

| | before | after |
|---|---|---|
| bare outer silhouette | 119,665 | 3,285 |
| bare join between two colours | 1,727,732 | 473,506 |
| bare join inside one colour | 619,339 | 378,429 |
| thin line | 293,911 | 125,563 |
| gap | 305,710 | 44,059 |

A second pass added an ink ring under five hat brims, counted on top of the table: bowler 21,070 to 1,033 bare, top hat 10,710 to 477, bucket 32,512 to 13,899, sun hat 29,222 to 338, cowboy 11,086 to 159. The checker counts any ink-coloured part as a line, so these rings were also looked at in plain renders from below, eye level and above.

Left as it is (known, not fixed):
- No line where a bun, a tail tie, a beret or a headband meets the hair.
- The other hats against the hair or the head: hard hat, chef, crown, mortarboard, party, visor, cap, beanie, police (8,000 to 36,000 px each).
- Long hair strands against each other, and the dress waist: one colour, so they read as one shape.
- A few pixels where an arm crosses the edge of the body. From a low 3/4 camera the far arm shows through the chest more.
- From more than 15 degrees below, the line under the head thins again.
- A low camera on a character within about 0.5 m of a wall can sink the chest into the wall.
- Small gaps on spiky hair (8,500 px), the cap (3,600) and the mortarboard (3,900).
- The sheen band on the hair has no outline by design; the checker counts its edges as bare (about 4,500 px a head). The tuft has no line where it meets the hair (like the bun). After the hair rebuild of 2026-11-26 (all 74 hair, hat, face and role pieces swept) nothing else got worse, except the headband against the hair (25,400 to 35,300 px: more hair sits under it now).
- From about 12 degrees above, a pale strip shows under the brim of the bowler, top hat, sun hat and cowboy hat. It is forehead skin, not a gap (read in the flat-colour render of the bowler): the brim ring, 4 px of forehead, then a thin dark line on the face. It is in the renders from before the rings too. Where that thin line comes from was not traced.

## Status (2026-11-26)

- **Built:** the engine, about 60 poses, the cycles, three one-shot moves (stumble, knee fall, faceplant), and the default design, ricks (the chibi and sticker designs were removed 2026-11-26; they are in git history), the face engine, the hair engine and the wardrobe. Tested on the sheets and in one film render (above).
- **Not yet used in a published film.** Expect more fixes from the first one. The stumble has been through one film test in the sandbox, which found a sideways foot slide the test sheet had not measured (fixed).
- **Known gaps:**
  - Lying face-down needs a camera clear of the head.
  - There is no back-of-head face drawing.
  - Hands are mittens with no fingers.
  - Hair sway is pose-driven, not physics: on a high `hairLift` a twintail can stick out flat.
  - A long skirt lets a thigh poke through in kneel and kick.

## Face acting (`acting3d.ts`, 2026-11-25)

Rules measured from two reference Shorts: `~/Social/reports/research/2026-11-25-ricksclips-face-acting.md`.

The narrator talks; the characters only act, so nothing here reads the voice.

Per frame: `ch.pose(layer3(perform({ f, beats: [[0, "neutral"], [27, "happy"]], mouths: [[8, 24]], eyes: [[92, 100, eyes.roll]], seed: 3 }), bodyPose))`.
`perform()` goes FIRST: it sets `nod`, `tilt`, `turn` and `sq`, so layered after the body pose it wipes the pose's own head angles (this line had it the wrong way round until 2026-11-27, and a test film lost every head angle to it). If the acting layer must come last, put the pose's nod on again: `layer3(p, perform(...), { nod: p.nod })`.

- `beats` are `[frame, emotion]`. The face swaps in one frame, with a 2-frame blink just before it.
- `mouths` are `[from, to]` frame spans where the mouth keeps changing (`chatter`: a new shape every 2 frames). Outside them the emotion's own mouth shows, with a small change every 4 frames. Strip the `cycles3.talk` mouth flap (`face: undefined`) when you use the talk arms.
- `blink`, `eyes.roll / glance / dart / gaze` and `alive` (a slow head drift of about 1 deg; `perform` adds one held tilt and turn per beat, reached in 5 f. Do not add a constant wobble: the reference head holds its angle through an expression) also work alone. Give each character its own `seed`.
- All of it goes through `Pose3.face`, so it works over `mix3` and `act3` poses (the acting page checks this).
- Resting face: `ricksDesign({ ..., temper: "smug" | "bored" | "stern" | "cheerful" | "nervous" })`.
- Test pages: `?p=acting` (4320x6160, 129 frames, prints "checks ok") and `?p=temper` (4320x3360). Slice the acting grid into frames and join at 30 fps.
- Sharpness: add `&k=3` to any page to render cells at 1080x1680 (film size). The acting page then takes `&a=0&b=16` for a frame range (4 columns, window 4320x6720 per 16 frames). Judge sharpness only at this size; the small sheets are soft because they are small. Every design draws its face and clothes front at 2048 px by default (`DRAW_PX`); `face.px` overrides the face only (the clothes front always uses `DRAW_PX`; FX sprites stay 512 px). Not yet run in a film with many characters: each face is about 16 MB per upload and re-uploads when the expression changes.
- Not built yet: listener reactions and body beats.

## The wardrobe (`wardrobe3d.ts`, 2026-11-26)

Clothes, hats, hair and face extras for the Ricks build. Measured study: `~/Social/reports/research/2026-11-26-wardrobe.md`.

- **Rule: anything that hugs the upper body is a drawing, not a mesh.** A new upper-body mesh shows through at the body's edge (the depth push). Meshes are for silhouette only: hats, hair, a skirt.
- **No cloth sleeves.** The reference draws every arm as a plain ink stroke, whatever the top is. `outfit.sleeves` exists but no preset uses it.
- **`outfit`**: `kind` = `shirt` (default), `overalls`, `apron`, `coat`, `suit`, `hoodie`, `vest`, `hivis`, `dress`; `color` (the garment), `accent`, `pattern: "dots" | "check"`, `seed`. Drawn all round the body by `Design.torsoWrap` (x = metres round the body from the front centre, the seam on the spine).
- **`detail`** (at most 5 marks per body, like the reference): `collar`, `buttons`, `belt`, `pocket`, `pen`, `tie`, `bowtie`, `badge`, `nametag`, `patch`, `zip`, `lanyard`, `logo`, `strings`, `stripes`, `hem`, and three carried things drawn round the body: `bag`, `toolbelt`, `backpack`.
- **`hat`**: 16 kinds (`cap`, `beanie`, `bowler`, `hardhat`, `chef`, `police`, `tophat`, `crown`, `bucket`, `sunhat`, `mortarboard`, `headband`, `party`, `beret`, `visor`, `cowboy`). Hats sit low and the brows drop under them. Under a closed hat the hair above the hat's edge tucks inside the skull (`cap.top` in the hair engine).
- **`hair`**: `{ color, style, cut, spec }`. Any style goes with any cut.
  - `style` is the back and what is tied up, 9 kinds: `short`, `side`, `bob`, `long`, `bun`, `ponytail`, `pigtails`, `buns`, `spiky`.
  - `cut` is what you see from the front, 10 kinds: `plain`, `sweep`, `part`, `fringe`, `curtains`, `crop`, `quiff`, `tousled`, `curly`, `tuft`. Each has its own hairline at brow level, its own piece beside the face (short, cut high, jagged, long or scalloped; the sweep differs left and right) and its own lines on the hair (a sheen band, strands, comb lines, swirls). Quiff (a flat-topped block), tousled, curly (a cloud wider than the head that hangs over the hairline) and tuft also change the outline of the head. With no `cut`, `side` gets `part` and the rest get `plain`.
  - A bob or long style brings its own low side piece, whatever the cut.
  - With any hat on, the cut loses what stands up (the tuft, the quiff, the curls) and its drawn lines. Under a low hat the front is plain, above the hat's edge, with a jagged piece at the temple and the nape showing. There are no bangs under a low hat: it leaves 0.06 R between its edge and the brows, and a hairline that touches a brow swallows it. The hats that sit high or open (headband, visor, beret, crown, party) keep the cut's own hairline (`&set=hatcuts`).
  - `spec` lays any hair engine field over the built style: `hair: { color, cut: "plain", spec: { cap: { bumps: [[0, 60, 30, 0.2]] } } }`.
  - Our characters only: red curls with round glasses is one of the reference's own heads. `roleRicks` never gives it and `wardrobe_check` fails on it.
- **`face`**: `glasses: "round" | "square" | "shades"`, `moustache: true | "handlebar" | "walrus" | "brush" | "curl"`, `beard: true | "goatee" | "patch"` (the full beard has a rough lower edge), `stubble: true` (dots on a bare scalp, for a character with no hair; drawn on the face, so it shows from the front and 3/4 only). **`wear`**: `headset`, `earrings`, `pencil` (through a `bun`), `sunglasses` (pushed up on the hair; they sit at a fixed 1.22 R, so use a flat cut, not quiff, tousled or curly).
- **Role presets** (`designs3d.ts`): `ricksDesign(roleRicks("builder", seed))`. 16 roles: builder, chef, doctor, office, boss, police, farmer, mechanic, student, waiter, scientist, teacher, tourist, courier, shopper, artist. The role fixes the clothes; the seed picks skin, hair (colour, style and cut) and temper. The cut has its own pick, so a seed's style is the same as before the cuts were added.
- **Self-check** (no browser): `node_modules/.bin/esbuild scripts/wardrobe_check.ts --bundle --platform=node --log-level=error | node`. It checks: at most 5 marks, the same seed gives the same person, no clothes line stroked without a width (that painted a body black), brows clear of every hat, every hair cut clear of the eyes, and no preset rebuilds the reference's own character.
- **Hat building rules** (each one fixed a real fault): a thin brim is a flattened ball (`disc`), and every cylinder is welded (`cyl`), because a bold ink hull splits on hard edges into stray lines; a crown must be wider than the skull at its base, or the head shows between brim and crown; a closed hat must rise above the crown of the head.
- **Our characters only.** Never overalls + a plaid patch + a red panelled cap on one figure (their character). Head covers (hijab, turban, headscarf) are not built yet.
- Known limits: a seated short skirt reads as a wide ring; the visor band sinks a little into the hair; hair shows between the points of the crown; outfits are checked standing, crossArms and sit only.

## The drawn-card look (Ricks build, 2026-11-26)

Design fields in `toon3d.ts` that make a 3D model read as a drawn card:

- `inkWorld: true` with `ink` in metres: the line scales with the character. Without it `ink` is a share of the distance and the line keeps one width on screen, which balloons in wide shots when the line is bold.
- `inkBias`: heavier line on the shadow side.
- A part filled with the line colour (ink limbs, ink hands, ink shoes) gets no outline. A bold outline on a thin part turns it into a fat tube and saws into what it touches.
- `bodyBack` (metres): the top of the torso sits further back in depth only; the picture does not move. The push grades in over the upper half of the torso (0.5 to 0.8 of its height), so the head keeps its full outline under the chin. It needs about torso depth + 0.1 m (the inner edge of the head's outline sits about 0.1 m behind the head centre). Never push the legs or the whole torso: a pushed part sinks behind any floor, seat or desk edge it touches. Put the shoulders on the torso's edge (`shW` = `torsoW`): further in, hanging arms show as stubs over the shirt; further out, a raised arm floats off the body.
- **The push grows with the view on its own** (`PUSH_K` in `toon3d.ts`, measured 2026-11-26). A camera below the body sees the chest further in front of the head's lower outline, so a fixed push lost the line under the head: 0.26 m holds at eye level, 12 degrees below needs about 0.45. The push grows with how far the body's up axis leans away from the lens, up to 15 degrees (x1.9), and only for an upright body (a lying one would sink into the floor). From the side it is 22 % more, because the torso is as deep there as it is wide. Limits: from more than 15 degrees below the line under the head thins again, and a low camera on a character standing within about half a metre of a wall can sink the chest into that wall.
- **A hull only outlines a silhouette.** It draws no line along an open edge (a skirt hem), where a piece sits on another (a hat on the head) or where two pieces meet (a hat band on its crown). Those edges need their own ink: the hairline has a strip (`hair3d.ts`), every hat edge a ring (`line()` in `hatPart`), the skirt hem a tube rebuilt each pose (`hemGeo` in `toon3d.ts`). A new piece that sits on the head or body needs the same.
- **A hull must be a closed shell.** Where a piece is open (the hair cap at the hairline, a strand's two ends) a ray leaves through the opening, meets no far side, and the outline lifts off as a loose arc from behind. `closedShell(geo, apex?)` returns a copy with every open edge closed by a fan: give it to the hull only (`hull.geometry = closedShell(shell, centre)`), or to fill and hull when the open end itself shows as a dark hole (strands). Not for a piece whose vertices move each pose (the skirt): the copy would not follow.
- `deform` welds the normals of doubled seam vertices. Any new geometry that gets an ink hull after `computeVertexNormals` needs `weldNormals`, or the outline cracks along the seam.
- Known limits: an arm behind the back can show over the torso near its edge, and in 3/4 views the far shoulder shows as a small ink dot on the torso's edge (both come from the depth push); the depth push held in the film test with lens blur and AO on. The hairline is an open edge on the hair shell with an ink stroke along it (2026-11-26): it replaced the tucked flap, whose edge followed the mesh rows and looked cracked from the side and back at film size. The hair lies flat on the skull at that edge. Under a closed hat the stroke stops at the hat edge.
