# toon3d: 3D characters that read as 2D, for any design

The three files:
- `toon3d.ts` is the engine.
- `poses3d.ts` holds the poses.
- `designs3d.ts` holds the designs: `ricksDesign`, the default. All these files are in `bank/toon3d/`; parked designs are in `bank/toon3d/parked/`.

The test sheets are built by `scripts/toon3dsheet.ts`. Each page is the file name plus `?p=`:

| Page | What it shows |
|---|---|
| `?p=turn` | 8-angle turntables |
| `?p=poses` | every preset |
| `?p=designs` | the same poses on the adult, stout and kid builds |
| `?p=loop` | a 64-frame motion loop |
| `?p=ricks` | the Ricks Clips build: turntable, four people, 12 poses |
| `?p=ricksdbg` | heads-tall check for the Ricks builds |
| `?p=acting` | face acting: 129 frames of one character, plus self-checks |
| `?p=temper` | the five resting faces across 12 emotions |
| `?p=faces` | the face engine: 24 emotions on two styles, a blend strip, talk over an emotion, film-size faces |
| `?p=sticker` | PARKED: the sticker-chibi build (not in use) |
| `?p=wardrobe` | the Ricks wardrobe: `&set=outfits`, `hats`, `hair`, `faces` or `roles`, one row per piece from six angles plus crossArms and sit. `&k=2` doubles the cell, `&a=&b=` picks rows, `&c=0,3` picks columns, `&z=2` frames the head |
| `?p=wrapcal` | calibration of `torsoWrap`: front centre, seam at the back, no mirroring |
| `?p=hair` | the hair engine: 12 hairstyles from the front and back, and one style through 12 poses (hanging, sway, lift) |

Build and screenshot the sheets from the project root (headless Chrome needs SwiftShader for WebGL; `--disable-gpu` gives a blank canvas):

```bash
mkdir -p out/toon3d && echo '<html><body style="margin:0"><script src="sheet.js"></script></body></html>' > out/toon3d/index.html
node_modules/.bin/esbuild scripts/toon3dsheet.ts --bundle --format=iife --outfile=out/toon3d/sheet.js
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --allow-file-access-from-files --user-data-dir=/private/tmp/claude-501/chrome-3d --window-size=4320,2240 --virtual-time-budget=30000 --screenshot=out/toon3d/designs.png "file://$PWD/out/toon3d/index.html?p=designs"
```

Window sizes: `turn` is 2880x1680, `poses` is 3600x3360 and `loop` is 2880x4480. The loop is a sprite grid of 360x560 cells; slice it into frames and join them with ffmpeg at 16 fps.

## Use

```ts
// paths from a file in bank/ (from scenes/ use "../toon3d/...")
import { buildCharacter, mix3 } from "./toon3d/toon3d";
import { POSES3, cycles3, act3 } from "./toon3d/poses3d";
import { ricksDesign } from "./toon3d/designs3d";

const ch = buildCharacter(ricksDesign({ top: "#3f8f86" }));   // the default; or your own Design
scene.add(ch.root);
// every frame (pure function of the pose):
ch.pose({ ...POSES3.point, expr: "smug", yaw: 30, x: 1.2 });
ch.pose({ ...cycles3.walk(t / 0.75), yaw: 90, x: t * 1.2 });            // walk: move the root ~1.2 m per cycle
ch.pose(act3([[0, "stand"], [0.3, "facepalm", "back"]], t, ch));        // keyed action with a settle
ch.pose(mix3(POSES3.sit, POSES3.cheer, 0.5, ch));                       // blend any two
```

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
  - extras: `blush`, `tears`, `bags`, `gloom`, `look`, `lookY`.
- **Blending:** `mix3` blends whole faces; the number fields lerp. Glyph swaps snap at 0.5: squeeze, spiral, heart and star eyes, and wave, grit and ":3" mouths.
- **Layering:** `layer3` merges `face` and `fx`, so `layer3({ expr: "sad" }, { face: cycles3.talk(ph).face })` talks while sad.
- **Head FX:** `fx: { sweat, anger, question, exclaim, sparkle, heart, zzz }` (0 = off; sweat is also its slide phase). These are camera-facing sprites around the head. Emotions bring their own: shock adds "!", furious adds the anger mark, confused adds "?".
- **A design's face:** `face: { style }` with a `FaceStyle`:
  - eye kind: `anime`, `lidded` or `dot`, with layout and iris colour;
  - brow: taper or arc;
  - mouth: size, line colour, and `grow` as it opens;
  - optional always-on blush;
  - `bias` for a quirk.

  The old `face: { draw }` path still works; chibi uses it.

## The hair engine (`hair3d.ts`)

One data spec builds any hairstyle on any head, sized by the head radius. Add it as a part: `parts: [hairPart(spec)]`.

```ts
hairPart({ color: "#6b3f2a", tips: "#e8875a",
  cap: { hairline: 0.3, bangs: 4, depth: 0.24, part: 0 },   // forehead height, bang points, how far they drop, side part -1..1
  sides: { len: 0.9 },                                      // curtains past the cheeks
  back: "bob",                                              // short | bob | long (backLen sets the long length)
  extras: [{ kind: "curl" }, { kind: "ponytail", len: 2 }] })
```

- **The cap** covers the skull. Its lower edge runs from the hairline and bang points at the front, down beside the face (`sideY`), to the nape (`napeY`), so the back of the head is never bald. `bangs: 0` is a straight fringe; `volume` and `wide` size the shell.
- **Extras:** `ponytail`, `twintails`, `buns`, `bun` (top), `braid`, `sidelock`, `curl`, `ahoge`, `spikes`. `tips` colours the ends of every hanging piece.
- **Hanging pieces** (tails, braids, long backs, side locks) fall toward world-down from the head's own rotation, so hair hangs right when the character nods, leans, lies or falls.
- **Motion:** the pose channels `hairSway` (−1..1, swing sideways) and `hairLift` (0..1, rises on a jump or a fall) move them. Both blend in `mix3`. They are pure functions of the pose with no springs, so render chunks agree; key them with the action (a turn, a landing).
- **Ricks and sticker use it.** `stickerDesign({ style })` maps its seven styles to specs, or takes `hairSpec` for a custom one.

## The standard design: `ricksDesign` (Ricks Clips, 3.5 heads)

Use `ricksDesign` unless a film asks for another look. It replaced the old `beanDesign` (Faizal, 2026-11-25).

`ricksDesign(r)` matches the measured Ricks Clips characters (`references/reports/characters.md`). Adults stand **3.5 heads tall** (head 0.5 m, 1.75 m), `build: "stout"` is the same height and wider, `build: "slim"` is narrower (0.6 head widths), and `build: "kid"` is 2.85 heads. The body is a capsule: straight sides, a flat bottom with round corners (not an oval, not an egg: Faizal 2026-11-26), round shoulders that end behind the head. Options: `skin`, `top`, `pants`, `shoes`, `hair`, `hat`, `face`, `wear`, `outfit`, `detail` (all in the wardrobe section below) and `skeptic` (the facing-side brow sits higher). Faces: `neutral` (lidded deadpan, the default), `stern`, `smug`, `smile`, `grin`, `laugh`, `sad`, `nervous` and `shock`. Check the height with `?p=ricksdbg`.

## The sticker-chibi build (PARKED, not in use)

Faizal dropped chibi characters on 2026-11-25. `chibiDesign` and `stickerDesign` now live in `parked/designs_parked.ts` (with `parked/chibi.ts`). Import them from there only if he asks for them again. The notes below are kept for that case.

Sticker options added in look pass 2: `ahoge`, `spots` (lighter hair spots, on by default), hair `sides.flare`, `curl`/`ahoge` `size`. `build: "sticker"` (2.5 heads) gets bigger eyes. The last three cells of the sheet's row 2 show the short build.

`stickerDesign(s)` is the complete figure by default: **4.5 heads** to the hair top (check with `?p=stickerdbg`), with a wide soft-square head, big eyes set low with a heavy lash flick, flat blush with red ticks, a tiny red mouth that opens huge and a heavy dark-violet line.
- **Outfit:** `outfit: "robe"` (the default) is a tunic with sloped shoulders, bell sleeves, dark cuffs, a scarf drape, a sash and a long A-line skirt with a button line. `outfit: "suit"` is a jacket with lapels and a tie over trousers.
- **Build:** `build: "sticker"` is the 2.5-head crop look.
- **Options:** `hair`, `tips`, `eye`, `top`, `accent`, `skirt`, `cuffs`, `sash`, `tie`, `pants`, `shoes`, `skin`, `style: "bob" | "spiky" | "buns"` and `curl`.
- **Faces:** `neutral`, `smile`, `grin`, `laugh`, `smug`, `stern`, `sad`, `nervous` and `shock`.
- **Hands:** open and flat hands have fingers.
- **Skirt limit:** a front thigh can poke out of the skirt in kneel and kick.

### Engine: skirts and bell sleeves (any design)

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
4. **`face.draw(g, pose)`:** a 2D canvas drawing in head radii, with the origin at the head centre and +y down. Any 2D face code works; scale it into that unit. The chibi wraps `drawChibiFace` this way. Change `face.bounds` if the face spans more or less of the head.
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

- **Mount:**
  - The owner's set builds the character once: `buildCharacter(design)`.
  - It adds `ch.root` to its group and calls `ch.pose(...)` in `update(f)` from the frame number only, so render chunks agree.
  - The character uses its own materials and outline. Add `ch.root` to the `NOINK` layer when the ink pass is on (look A), or it gets a second outline.
- **Light:** copy the world's sun direction into `SUN` every frame, so the shadow step falls on the side the set is lit from.
- **Card-era tools that do not apply yet:**
  - `viewFor()`: no views needed, the model turns.
  - `crownOf()` and the number tags: use `ch.joints().head` plus the head radius instead.
  - The `act()` overshoot in the life layer: use `act3` with the `back` ease.
  - plan_lint 9 BODY and 10 SAFE: they read cards. Tag shots with a 3D character `skip: toon3d` until the checks learn models.
  - Blinks: pass `lid` from `lidAt()`.

## Status (2026-11-25)

- **Built:** the engine, about 60 poses, the cycles, and the default design, ricks (chibi, tall and sticker are parked), the face engine and the hair engine. Tested on the turn, poses, designs, loop, ricks, sticker, faces and hair sheets only.
- **Not yet used in a rendered film:** the first one is the US immigrants film. Expect fixes there to come back here.
- **Known gaps:**
  - Lying face-down needs a camera clear of the head.
  - There is no back-of-head face drawing.
  - Hands are mittens with no fingers on chibi and Ricks (sticker has fingers).
  - Hair sway is pose-driven, not physics: on a high `hairLift` a twintail can stick out flat.
  - The robe skirt lets a thigh poke through in kneel and kick.

## Face acting (`acting3d.ts`, 2026-11-25)

Rules measured from two reference Shorts: `~/Social/reports/research/2026-11-25-ricksclips-face-acting.md`.

The narrator talks; the characters only act, so nothing here reads the voice.

Per frame: `ch.pose(layer3(bodyPose, perform({ f, beats: [[0, "neutral"], [27, "happy"]], mouths: [[8, 24]], eyes: [[92, 100, eyes.roll]], seed: 3 })))`.

- `beats` are `[frame, emotion]`. The face swaps in one frame, with a 2-frame blink just before it.
- `mouths` are `[from, to]` frame spans where the mouth keeps changing (`chatter`: a new shape every 2 frames). Outside them the emotion's own mouth shows, with a small change every 4 frames. Strip the `cycles3.talk` mouth flap (`face: undefined`) when you use the talk arms.
- `blink`, `eyes.roll / glance / dart / gaze` and `alive` (the head that never stops) also work alone. Give each character its own `seed`.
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
- **`hair`**: `{ color, style }`, 9 styles (`short`, `side`, `bob`, `long`, `bun`, `ponytail`, `pigtails`, `buns`, `spiky`). **`face`**: `glasses: "round" | "square" | "shades"`, `moustache`, `beard`. **`wear`**: `headset`, `earrings`.
- **Role presets** (`designs3d.ts`): `ricksDesign(roleRicks("builder", seed))`. 16 roles: builder, chef, doctor, office, boss, police, farmer, mechanic, student, waiter, scientist, teacher, tourist, courier, shopper, artist. The role fixes the clothes; the seed picks skin, hair and temper.
- **Self-check** (no browser): `node_modules/.bin/esbuild scripts/wardrobe_check.ts --bundle --platform=node --log-level=error | node`. It checks: at most 5 marks, the same seed gives the same person, brows clear of every hat, and no preset rebuilds the reference's own character.
- **Hat building rules** (each one fixed a real fault): a thin brim is a flattened ball (`disc`), and every cylinder is welded (`cyl`), because a bold ink hull splits on hard edges into stray lines; a crown must be wider than the skull at its base, or the head shows between brim and crown; a closed hat must rise above the crown of the head.
- **Our characters only.** Never overalls + a plaid patch + a red panelled cap on one figure (their character). Head covers (hijab, turban, headscarf) are not built yet.
- Known limits: a seated short skirt reads as a wide ring; the visor band sinks a little into the hair; hair shows between the points of the crown; outfits are checked standing, crossArms and sit only.

## The drawn-card look (Ricks build, 2026-11-26)

Design fields in `toon3d.ts` that make a 3D model read as a drawn card:

- `inkWorld: true` with `ink` in metres: the line scales with the character. Without it `ink` is a share of the distance and the line keeps one width on screen, which balloons in wide shots when the line is bold.
- `inkBias`: heavier line on the shadow side.
- A part filled with the line colour (ink limbs, ink hands, ink shoes) gets no outline. A bold outline on a thin part turns it into a fat tube and saws into what it touches.
- `bodyBack` (metres): the top of the torso sits further back in depth only; the picture does not move. The push grades in over the upper half of the torso (0.5 to 0.8 of its height), so the head keeps its full outline under the chin. It needs about torso depth + 0.1 m (the inner edge of the head's outline sits about 0.1 m behind the head centre). Never push the legs or the whole torso: a pushed part sinks behind any floor, seat or desk edge it touches. Put the shoulders on the torso's edge (`shW` = `torsoW`): further in, hanging arms show as stubs over the shirt; further out, a raised arm floats off the body.
- `deform` welds the normals of doubled seam vertices. Any new geometry that gets an ink hull after `computeVertexNormals` needs `weldNormals`, or the outline cracks along the seam.
- Known limits: an arm behind the back can show over the torso near its edge, and in 3/4 views the far shoulder shows as a small ink dot on the torso's edge (both come from the depth push); the depth push is not yet tested in a film with lens blur or depth passes; from the side and back the hair edge on the cheek is jagged with thin pale lines (the hair shell's tucked flap crossing the skull; a meridian-snap rewrite on 2026-11-26 flattened the fringe and was reverted).
