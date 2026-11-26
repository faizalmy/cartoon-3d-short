# House rules and additions (Faizal's, on top of the core skill)

Everything here was added after the original skill. On 2026-11-24 the parts this file used to copy from SKILL.md (intro and house rules, pipeline, final look values, look targets, look-match loop, gotchas, readability traps) were merged into SKILL.md, so read SKILL.md first; this file keeps only the additions: the character kit, acting and camera, long form, look A and look B, the V1.2 lessons, the texture pass and the life layer.

Since 2026-11-26 those merged parts live in their own files (`references/pipeline.md`, `look-values.md`, `look-match-loop.md`, `gotchas.md`); SKILL.md keeps the rules and points to them.

**Contents:** Characters; Long form; Reference look A; World look B; V1.2 lessons; Life layer; World animation; Lessons from the 2026-11-24 remake test.

## Characters: the flat-card kit (toon.ts in `templates/engine/`, the newest; bridge toon.ts is older)
- **Outfit fields** (type `Outfit`): jacket, pants, boots, skin, build (adult | stout | kid), hat (hair, cap, visor =
  green eyeshade, bowler, tophat, roll, bonnet, hood, sailor, shako, toque...), cap colour, hair, hairCut (how far the
  hair comes down: 0.34 keeps the brows on skin, 0.42 hides them), cowlick, bun, moustache, whiskers, glasses, shades,
  vest + sleeve (shirt colour in `jacket`), stripes, tie, bowtie, dbl, buttons, apron, coat, braces, rolled, neck,
  collar, hoodie, lanyard, headphones, watch, mask, sash, rifle.
- **One file per cast:** put a video's outfits in `src/videos/<v>/casts/<video>.ts`, never append them to toon.ts
  (toon.ts is the engine). Example: `templates/engine/src/videos/bank/crew.ts` (the fixed crew; same
  shape). The data-centers cast file is archived at `~/Social/_archive/2026-11-24/skills/cartoon-3d-short-engine-film-scenes/casts/`.
- **Expressions** (`Expr`, built from eye/brow/mouth parts in the `FACE` table, no new drawing needed): neutral, stern,
  grin, laugh, whistle, nervous, shock, relief, relief_open, dazed, pained, smile, smile_closed, lick, disgust, curious,
  baffled, deadpan, yawn, tired, appalled, squint, stunned, delighted, proud, asleep, hopeful, betrayed, hungry,
  resigned, sad, panic, smug, sheepish, determined, blissful, suspicious, awe, grimace, furious.
  Brow offsets: + = down; sad = inner brow up (-) outer down (+); angry = inner down. Add a new one as a FACE row.
- **Emotion FX on the head** (FrontOpts): `fume` 0..1 floods the face purple, steam puffs above 0.5 (anger);
  `sweat` 0..1 = a drop sliding down the temple (pass a loop phase). Also cards: fxSweat, fxSteam, fxSpin (dizzy).
  Gotcha: the sweat drop draws whenever `sweat` is defined, even at 0. For no sweat leave it `undefined`, never 0.
- **Poses** (FrontOpts): mode stand | stroll (front walk, pass `phase`) | march | sit (+ `dangle` seat height in head
  heights) | fall; point (1 / -1, pointY), handUp, wave (-1..1: pass `Math.sin(t * 9)`, never a growing value),
  shrug, akimbo, pockets, prop + reach (phone, egg, coin, book...), bow, nod, lookY, look, facing, headTilt.
  Seated characters can point, wave and raise a hand (fixed 2026-11-13).
- **Views from the camera angle (2026-11-24, CB view rules):** give a Person `heading` (world yaw, 0 = +z) or `faceTo: [x, z]`
  (who they talk to) and `viewFor()` in cast.ts picks the drawing every frame: under 25 deg front, 25-70 deg 3/4 (the front
  card with eyes, brows, mouth, nose, specs and beard slid `TURN` = 13u toward the facing side, eyes looking that way;
  head, hair and body stay front), 70-115 deg profile (standing only; a sitter stays 3/4). No back drawing yet: facing
  away shows the profile. Without heading/faceTo the card faces the lens as before. A glide that crosses a band swaps
  the drawing, so put the crossing on an expression swap (a blink covers it) or keep the glide inside one band.
  The side view now wears the dress colour like the front (Pearl's profile was orange).
- **Framing:** an adult card is 2.16 m design height. Aim a face close-up at ~1.55 m (the eyes), fov ~30, ~1.6 m out;
  1.85 m shows only hair. Wide lineups in a small room need fov 70-80 and the people inside the walls (check
  `lineup()` width: 1 m apart). Measure crowns with `crownOf()` for builds other than adult.
- **What a card cannot do:** lie down, be half under a duvet, turn side-on in a close-up. Sit it on the bed edge, or
  put a 3D prop in front of it.
  A toon3d character can do all of these. Use one when the story needs it (only on request; see SKILL.md variants and
  `templates/engine/src/videos/bank/toon3d/toon3d.md`).
- **Reference look for the cast** (the user's reference Shorts channel, private study, never copy its characters):
  plain WHITE heads (`HEAD_WHITE`), role shown by the HAT (cap, bowler, official hat), not by skin; strong readable
  emotion (gritted teeth, sweat drop, purple anger face + steam); thick dark brows; big close-ups that fill the frame,
  low angles, the lead mid-action with the danger already in the first frame. A white head needs a hat or cap that is
  NOT white (a white cap vanishes into the head).
- **Ricks Clips look in toon.ts (opt-in, 2026-11-15)**: set `rick: true`, `build: "rick"` and usually `hat: "newsboy"`.
  Old casts are unchanged without these fields.
  - `build: "rick"`: head bigger than the torso, ~2.6 head heights tall (theirs ~2.5; adult is ~3.8).
  - `rick: true`: face 8u lower, eyes 1.2x, short flat arched brows clear above the eyes, dash/flat mouths become a
    small filled lens, greyer shade on the head, `braces` drawn over the vest with gold buckles.
  - `hat: "newsboy"`: puffy cap wider than the head, 13 tapered stripe panels (`cap` + `capStripe`), top button, striped
    band; `hair` shows as chunks at the temples under it.
  - `neckDots`: polka dots on the neckerchief.
  - Test character: Wren (`reports/research/2026-11-15-ricksclips-character-compare/sheet.ts.txt`):
    `{ jacket/vest "#e3a93a", pocket, braces "#3a2a22", hat "newsboy", cap "#2c4a7e", capStripe "#e9eef4", hair "#7a4a2a",
    neck "#c0353a", neckDots "#f4f1ea", buttons "#f4f1ea", skin HEAD_WHITE, build "rick", rick }`.
  - Still open: the side view (`bodySide`/`faceSide`) has no rick or newsboy branch; check it before a profile shot.
- **Idle micro-moves on every visible character** (Higgsfield workflow, 2026-11-15), on top of blinks and `sway()`. Keep
  them small, and give each character its own phase offset (seed with `i`) so a crowd never moves in sync:
  - breathing: torso/head lift ~1 % of card height, ~0.25 Hz (one breath per ~4 s);
  - shoulder bob: ~0.5 % on alternating sides, slower than the breath;
  - eye twitch: a 2-3 f glance shift of the pupils (`look`) every ~2-4 s, away from the blinks.
  A character with no motion for 12 f or more reads as a freeze in QA.
- Test every new outfit or face in a lineup still and a close-up still before using it in a scene.

### Crew card look (the house look for Bug in the Machine; folded in from the LostClips "fable" study, 2026-11-24)
Roster and emotion sheet: `references/cast/README.md`. In code it is still the `fable: true` outfit flag.
- `fable: true` gives dark brown ink #2f1f08 (not plum), ~7-8 px at 1080 wide on a head ~350 px wide, a small outlined
  nose circle in skin colour, a soft pink blush low on the cheek, and skin in the #f2c4a0 range with a soft gradient
  shade (lighter on top).
- **Sticker ring:** cream #fff2d9 to #fffbea, ~6-7 px at 1080, drawn OUTSIDE the ink around the whole card silhouette
  (head, body, hat, held props): `stickerize()` in toon.ts, applied by `ringed()` in cast.ts to any `fable` outfit.
  The ring pops cards off dark sets with no rim light.
- Faces sit 3/4 to one side when a character faces someone (`faceTo` + `viewFor()` in cast.ts).
- Every card casts a real shadow on the floor and walls.

### Burned-in captions (only in a film that burns them, such as the finance Shorts test; normal films use closed captions)
- 1-3 words at a time, hard swap on each word group from words.json (no fade, no pop), the spoken words exactly.
- White heavy rounded sans, thin dark outline plus a tight dark shadow, centred at ~70-75 % of frame height (Ricks Clips
  sits at ~70 %), cap height ~45 px at 1080 wide. When a close-up puts a mouth there, move up to ~62 %. Shouted lines in caps.

### Acting and camera (Ricks Clips grammar, proven on the Mo short 2026-11-14)
The user asked for "detailed animation and camera like the reference". Draft v1 had one static push-in framing per cut and
frozen cards, and it was rejected for that.
- **Word beats.** Run `mlx_whisper` with word timestamps on the scratch voice. The cut-list script writes `WORDS` and
  `wf(key, word)` into `cuts.ts`, where each beat lands 2 f before the word. Every action and camera move keys off `wf`.
- **Card rig** (cast.ts `Person`): `swaps` = expression-change times (a blink covers each); `roll` makes a fall (card
  rotates about the soles, lift y by sin(roll) x 0.14); `art` takes any other lit card, such as animals.
- **Camera plan per cut.** Each cut has:
  - Eased moves (side / up / fwd / pan / tilt / fov / roll, 18-60 f).
  - Push punches on key words (0.6 %/f for about 30 f).
  - Snap zooms on shocks.
  - 7 f kicks on impacts.
  - Crane pull-backs on reveals.
  - A cut with no plan gets one automatic truck plus a roll.
- **Gotchas:**
  - A fallen card is wider than a portrait frame. Pull back, pan and roll the camera about 17° so the body lies on a
    diagonal.
  - Keep crowd rows out of the camera's near field.
  - Thin the steam in close views so it never fogs a face.
- **CC0 3D props and animals** (`templates/engine/src/videos/bank/models.ts`): use Quaternius models from poly.pizza (CC0).
  - Get a model's direct `static.poly.pizza/<uuid>.glb` link by `curl`ing its model page.
  - Save the files to `public/models/` with a LICENSE.md listing each file and its page.
  - Load them in Bridge.tsx `useKit` with `loadModels(staticFile)`.
  - `instance(name, size, byHeight)` converts materials to the two-tone `lam()`, scales the model and puts it on the
    ground.
  - `pose(clip, t)` poses rigged clips per frame. Known clips: the chicken has Walk, Idle and Bite_Front (a peck).
  - Proven on the Mo short: a 0.17 m tall chicken, cars 4.2 m long in the painted parking stalls.
  - Check placement with a top-down thumb still: `PROPS='{"thumb":{id,room,pos:[0,60,z],look:[0,0,z-0.1]}}'`.

## Long form (landscape, `templates/engine/`)
Proven on a 9.5 min landscape video (2560x1440 final). Copy `templates/engine/` to a new project folder, symlink
`node_modules` to an existing Remotion project with the same versions, rename the composition in `src/Root.tsx`,
`scripts/draft.sh` and `scripts/bridge-stills.mjs`.
- **Owners, not one story.ts:** each set is a module `scenes/<owner>.ts` (shots, cameras, DOF, people) +
  `<owner>_set.ts` (room, anchors, lights, builder) + optional `<owner>_art.ts` (Pen drawings). List them in
  `scenes/index.ts` `OWNERS`; `story.ts` `TOTAL` = last frame. Rooms are far apart in `kit.ts` `ROOMS`. Rules in
  `OWNERS.md`. Camera keys `{f, s, cut?, dur?}` with `dolly`, `pushK`, `P`; lights via `registerLight`.
- Landscape port: ink, lens blur, card rim and bloom pixel sizes scale with the SHORT side / 1080; the sight-line
  culler aspect is 16/9; fov is vertical, so author every camera fresh.
- Draft: `scripts/draft.sh out/draft/x.mp4 a-b` (960x540, ~0.13 s/frame). QA: `export_timeline.mjs`,
  `qa_sheets.py`, `qa_briefs.py`; join parts with `draft_join.py` (a plain concat dropped 29 frames).
- Final 2K: `SCALE=1.3333333333333333 CRF=18` (2560x1440); splice stills at the same scale. -14 LUFS, peak -1 dBFS.
- Never merge into main while draft parts are rendering.

## Reference look A: bright, warm-vs-blue, sharp, painted (measured 2026-11-13 on the user's reference Shorts channel) (on request only since 2026-11-24; look B is the default)
(For the newer real-render world, see "World look B" below: the user moved to it the same day.)
Run `python3 templates/scripts/look_metrics.py <stills>` (all six numbers). Measured on frames normalised to a 480 px short side (`reports/research/2026-11-13-ricksclips-brightness.md` in the social desk
has the method). Check every set against these with full-size stills (scale 1): the draft renders at half size and
always measures soft.
| | Reference | Our first hook (fail) | Target |
|---|---|---|---|
| Frame mean brightness | 36-50 % (night too) | 10-25 % | >= 35 % every shot |
| Darkest 5 % (max channel) | 22-31 % | 5-16 % | >= 18 %; shadows coloured, never black |
| Warm share (red/orange/yellow/pink of coloured px) | 62-65 % | 2 % | ~50-65 % warm vs ~30 % blue |
| Laplacian variance | ~880-920 | 120-310 | >= 700 on sets with detail |
| Edge pixels (gradient > 25) | ~11 % | 2-3 % | >= 10 % |
| Soft 32 px tiles (max gradient < 20) | 26-30 % | 61-73 % | <= 35 % |
- **Bright night:** night is a blue-violet cast with a moon or lamp in frame, never darkness. A bright grade
  (`ky` black point ~0.16, light vignette `[0.12, 0.5]`) plus lifted `shade`/`lift` in the light preset.
- **Warm vs blue in every frame:** warm sets (terracotta, brick, sand, ochre, warm wood, plum darks) against a blue
  sky, night, screen or the one hero object (racks, a door, the sea). One accent at most. No teal, cyan or grey-green.
- **Sharp world:**
  - DOF: wides and dolly-down-the-aisle shots 0, mediums 2, close-ups 5-6 (the old 9-16 px values read soft next to
    the reference). Never blur the near midground the eye travels through.
  - `CrispEffect` (lensblur.ts, in Bridge.tsx after the lens blur, amount 0.8): a light unsharp mask with its
    overshoot clamped to the local range, so ink lines are crisp without halos. Toggle with `post.crisp`.
  - Detail at three scales on every surface the camera sees: big shapes, mid props (signs, cables, vents, labels),
    small clutter (pebbles, screws, tiles, stitching). A flat painted wall or plain duvet reads soft even when in
    focus (the reference fills every ground with gravel, planks, rugs, brick).
  - Texture features must be big enough on screen (>= 3 px at 1080); finer noise turns to mush or moire.

## World look B: a REAL 3D render behind flat cards (user direction 2026-11-13: "ours should world real 3D render also")
The user's newer reference Short (private study, `references/looks/realrender/`: 11 frames, `sheet.jpg`, `three.jpg`) keeps
the same flat ink-card characters but puts them in a world that reads as a real game-engine render. The user chose this
for the data-centers film after seeing ours side by side. Since 2026-11-24 this is the DEFAULT world look (Faizal: "follow Ricks Clips";
Ricks Clips itself switched to it on 11-15). Look A, painted, is used only when a film asks for it. Characters do NOT change: the fixed crew's flat cards, brown ink, blush, white heads.

**Measured** (`look_metrics.py`, 5 frames of the reference vs our painted sets):
| | Reference (real render) | Ours (painted, flat) | Target for look B |
|---|---|---|---|
| Laplacian variance | 1200-2200 | 300-900 | >= 1200 on wides, >= 700 on close-ups |
| Edge pixels | 14-26 % | 5-11 % | >= 14 % |
| Soft 32 px tiles | 1-20 % | 20-50 % | <= 20 % |
| Frame mean | 26-44 % | 40-70 % | 30-50 % (darker: detail comes from light, not brightness) |
| Darkest 5 % | 11-16 % | 18-58 % | 10-18 %: deep shadows inside the set, never pure black; corners stay light (Faizal 2026-11-24) |
| Warm / blue | varies by scene | | keep the film's warm-set vs blue-machine idea |

**The six things that make it read as real, most important first, and how to build each in this engine:**
1. **Real materials (biggest gap).** Stone bricks with depth, wood grain, metal sheen, rope, fabric. Ours were flat
   fills plus painted lines.
   - `build.ts lam()` is the one door every set material goes through: make it build `MeshStandardMaterial`
     (`MeshPhysicalMaterial` for lacquer or glass) instead of `twoTone(MeshLambertMaterial)`.
   - Per texture, derive a normal map (Sobel of the albedo luminance, strength 1-2) and a roughness map (inverted
     luminance plus noise). For plain `col()` fills, give a material class (plaster, painted metal, tile, wood,
     fabric, rubber) with a tileable noise normal map. Features must land >= 3 px at 1080.
   - Glossy where real things are glossy: rack doors, floor tiles, counters, bezels (roughness 0.2-0.4); metals
     metalness 0.6-1. Glossy needs an environment map (item 2) or it reads as plastic.
   - Bevel every box edge (`RoundedBoxGeometry`, 1-3 cm): edge highlights are half of what makes a render read real.
2. **Real light and shadow.** A key with hard cast shadows, local lamps that light nearby surfaces with falloff,
   dark corners, light shafts through openings.
   - `shade.ts twoTone` overwrites direct light with a sun-only term and zeroes indirect: local lights do NOTHING
     under it. Look B drops twoTone for world materials.
   - Key: the preset sun (`DirectionalLight`, PCFSoft shadows, 4096 map, tuned bias). Fill: low hemisphere (0.2-0.4)
     plus a PMREM environment (`RoomEnvironment` or a painted equirect) for soft fill and reflections.
   - Every lamp the set shows becomes a real `PointLight`/`SpotLight` (physical decay 2) at its glowing fixture;
     2-4 shadow casters per shot at most. Delete the `pool()` fake-light decals they replace, or surfaces get lit twice.
   - Emissive fixtures, LEDs and screens stay `MeshBasic`/emissive above 1.0 so bloom picks them up.
   - Ambient occlusion: N8AO (installed) in the composer before tone mapping, radius ~0.5-1 m, intensity 2-3: the
     dark corners and contact shadows the reference has under every object.
   - Light shafts only where a source exists (window, doorway, lamp): additive cone meshes with a soft edge, or a
     god-ray pass, with dust motes inside.
3. **No black outlines on the world.** Only the characters keep their ink. Turn the world `InkPass` off (`post.ink`);
   the cards draw their own plum outline (NOINK layer). Separate objects with light, shadow and DOF instead of lines.
4. **Dense small geometry.** Thousands of grass blades, spoked wheels, coiled rope, roof tiles in the reference.
   `InstancedMesh` for clutter (cables, screws, vents, tiles, alpha grass cards), real geometry where the camera gets
   near (bevelled tiles, spokes, cable bundles); detail at three scales.
5. **Depth behind the action.** Outdoors: a real sky (gradient plus a cloud layer or a painted equirect), haze
   (`FogExp2` matched to the horizon), layered distant hills or a skyline. Indoors: windows show a lit exterior; the
   far end of a room falls into haze or darkness.
6. **Weather and particles.** Rain streaks, sparks, smoke, steam, dust in light, wet surfaces that reflect. All
   deterministic from the frame (instanced, seeded), never `Math.random()` per frame. What moves in each shot, and the
   fx card per impact: section "World animation".

**Hitting the sharpness score (lapVar 1200-2200), tested 2026-11-13 on the data-centers look round 2:**
- How it is measured: `look_metrics.py` shrinks the frame to a 480 px short side, then takes the variance of a 3x3
  Laplacian on 8-bit grey. So only contrast at ~2-3 px at 1080 counts, and the score grows with contrast SQUARED:
  a dark or low-contrast frame scores low even when it is in focus.
- The engine `CrispEffect` (`lensblur.ts`) works at 1 texel and clamps overshoot to 12 % of the local range. The
  downscale averages it away: raising its amount 0.8 to 1.4 moved nothing. Sharpening must work at ~2 px (at 1080;
  scale with short side / 1080).
- Unsharp mask on the round-2 stills (PIL `UnsharpMask(radius, percent, threshold 2)`, 1920x1080):
  | Frame | As is | r1 150 % | r1.5 150 % | r2 80 % | r3 50 % | levels 1 % + r1.5 150 % |
  |---|---|---|---|---|---|---|
  | hall door 420 | 616 | 1220 | 1793 | 1386 | 1181 | 3366 |
  | dark rack 3180 (mean 24 %) | 145 | 197 | 279 | 249 | 234 | 375 |
  | engineers 10650 | 633 | 1010 | 1359 | 1134 | 1017 | 1509 |
  | kebab wide 3990 | 772 | 1408 | 1887 | 1513 | 1318 | 2076 |
  | kebab counter 4360 | 1818 | 2694 | 3206 | 2850 | 2625 | 3374 |
- Lessons:
  1. **Light and contrast first.** Sharpening cannot add detail a frame does not have (but see lesson 5 first). Light the surfaces the
     camera sees and give them small high-contrast features: LED rows, labels, grilles, dark grout between bright
     bricks. DOF 0 on wides, no haze in the near and mid ground.
  2. **Then a world-only sharpen.** In Python, about r2 px at 80 % roughly doubles the score, but on the whole frame
     it puts white halos around the card ink outlines (seen on Dave's head). So the engine sharpens the world only
     (built 2026-11-13 in the data-centers look sandbox `src/videos/bank_dc_look/`):
     - `InkPass` renders a card mask `cardRT`: the NOINK layer (cards, sky, sprites) with its own materials,
       depth-tested against the world-only depth it already has (the target shares `rt.depthTexture`).
     - `WorldSharpen` (`lensblur.ts`, replaces `CrispEffect` in the REAL look, same slot after the lens blur): a 7x7
       gaussian unsharp mask, sigma 2 px at 1080, on sqrt(colour). Card pixels pass through, and card samples
       never enter a world pixel's blur, so no halo. Debug view: `PROPS='{"post":{"sharp":{"debug":1}}}'` (red =
       masked).
     - Do not mask with the composer's main depth texture: it read empty (all far) in that EffectPass.
     - The card-mask render shares the ink pass's world depth and writes card depth into it, so it must run AFTER
       the ink edge mask, and only when `ink.wantCards` is set. Run before it, the world ink drew lines across
       every character's face (caught on the port to main, 2026-11-13).
     - Converting a whole film (data-centers, 2026-11-13): one brief file in the project (`REALRENDER.md`: tools,
       scan and model ids, targets, rules, "done means"), then one agent per set group in its own full copy of
       main (`src/videos/bank_rr_<group>/` + `src/sandboxes/rr_<group>/`), each owning only its set files plus
       the Dof values of its owners. Merge = copy those files after checking main's copies were untouched since
       the copy (`cmp` against a backup). 4 agents converted 9 sets in about 45 min.
     - Never put a scan on a `col()` material: `col()` caches by hex film-wide, so the scan leaks into every set
       using that colour. Give each scanned surface its own `lam("<set>_<part>")` key.
     - `Dof.sharpAll` skips the card mask for shots with no characters; it only matters for sets on the card
       layer (the painted globe), and sharpening flat paint rings halos (lesson 6).
     - Poly Haven `metal_trash_can` ships two cans 1 m apart plus loose lids: `loadPBR` keeps only the clean can.
       Check every CC0 model's node list before placing it.
     - Phone and UI inserts: a scanned duvet or desk under a close lens plus a high sharpen turns into crunchy grain
       behind the screen. Keep the scan coarse there.
     - Porting the look to a whole film: REAL drops the world ink and the 1-texel crisp everywhere, so a set
       that was never converted (no scans, no lamps) gets SOFTER, not more real (data-centers port: 22 of 31
       check frames under 1200, phone, board and vault inserts 40-170). Convert each set (scans, lamps, props,
       `Dof.sharp`) before turning REAL on for it, and measure every owner, not just the test sets.
     - The engine amount must be about 3x the Python one: it runs before tone mapping and the cards (a big part
       of the score) stay unsharpened. Default 2.4; per shot via `Dof.sharp` in the owner's dof table.
     - Result on the round-2 stills (amount 2.4, c5f at 0.4): hall door 616 to 2093, engineers 633 to 1249,
       kebab wide 772 to 1905, kebab counter 1818 to 1781. Same render time.
     - The dark rack close-up (c3l, frame 3180) stayed at 367 under any sharpen. Its cause was depth of field, not
       light: with `post.lens:false` it measured 6454 (a busy shutter scan). Kept: cInf 3 plus `sharp: 0.8` with
       the hall strip lamps raised 38 to 55 cd = 1195, mean 24 to 27 % (engineers 29 to 31 %, 1614). Before the
       lamp change, cInf 2 + sharp 0.6 gave ~1780 and cInf 3 + sharp 0.8 gave ~860.
  3. **Never stack levels and sharpening.** It overshoots to 3300+ and looks crunchy. Above 2200 is as wrong as below
     1200.
  4. **Frames already at target get no extra sharpen.** 4360 was 1818 as is and sharpening pushes it past 2600.
     Measure each set, then tune its amount.
  5. **Diagnose a low score before fixing it.** Render the frame once with `PROPS='{"post":{"lens":false}}'`. If
     the score jumps, the DOF is eating the detail: lower that shot's cInf (busy textured close-ups want 1-2, not
     5-6). If it stays low, the frame needs light and detail.
  6. **Never sharpen flat painted art.** A painted globe at sharp 4 (via `Dof.sharpAll`, which skips the card mask)
     went 320 to 907 but rang bright halos round every shape and dot. Flat paint needs real detail (a real texture
     or model), not a sharpen. Plain evidence cards and phone screens are inserts: >= 700 is enough there.
  7. **Every painted plane with text goes on the card layer.** An `unlit()` sign, card or screen built as a plain
     Mesh is NOT masked, so the world sharpen rings a white halo round it and greys its letters (the cork-board
     cards, 2026-11-13). Wrap it in `noink()`. Find the cause with `post.crisp:false` (not bloom: turning bloom off
     hid the halo too and pointed the wrong way). Engine fix: `noInkFallback(root, REAL)` (ink.ts, every frame) puts
     every MeshBasicMaterial with a map on NOINK in the REAL look. Scores drop where halos were inflating them
     (screens 1024 to 716, kebab 1361 to 1100); that is the halo leaving, keep it. Where a painted plane IS the set
     (the Maersk map), set `sharpAll` on those shots (no people) to sharpen it again.
  8. **Painted art you cannot sharpen, replace with real data.** The globe became a real Earth: NASA Blue Marble
     (5400x2700 colour + elevation, public domain, `public/nasa/`) in a ShaderMaterial (`earthMat()` in pbr.ts):
     moonlight diffuse, bump from the elevation gradient, no sea glint (any highlight blooms into a soft smudge).
     A smooth sphere in space still scores 260-650; that is fine for a globe. Round stars on a deep gradient replace
     the square painted ones. Cork: packed angular granules in close tones over a mid-dark gap tone (high-contrast
     round blobs read as polka dots); measure, since gap tone moves the wide shot 2738 to 2067.
- Untested ideas (check before you rely on them): max texture anisotropy plus a mipmap LOD bias of about -0.5 for
  oblique floors and walls, and a smaller bloom radius.

**Grade and tone:** keep the Neutral tone map and a light grade; let contrast be real (floor ~10-15 %). Faces, signs
and screens must still read: give characters a soft key from the camera side if the set light leaves a face dark.

**Workflow:** prove it on two sets in a look sandbox first (`scripts/sandbox.sh look`, then restore its
`scenes/index.ts` from main), render BEFORE and AFTER stills of the same frames at scale 1, make a labelled compare
sheet plus metrics, show the user, then port the engine change to main and re-check every owner (owners that relied
on twoTone colours, `pool()` light or painted shading need a pass). Real shadows and AO cost render time: measure
seconds per frame on a draft before committing a full-film render.

## V1.2 lessons (outside skill, public material, adopted 2026-11-19)
Source and evidence: `references/outside/cb-v1.2-public.md`. These are additions. Where one meets an older rule, its scope is spelled out in the item.
- **Story: a hero and a mocker.** Pitch three researched true stories and the user picks one. Each one has a hero who does
  the odd thing and a mocker who laughs at it ("Paint won't stop a truck, buddy"). The mocker's line sits in the hook or the
  setting, and the callback twist pays it off on the mocker. This fits our beat formula: the mocker is the setting's foil.
- **Voice runs long → rewrite the script.** Never cut words out of the take to fit the time. A small `fit.py` atempo
  re-fit after picture lock (ratios 0.8-1.2) is still fine.
- **Creative pass before the shot plan.** One acted gag per beat (a physical bit, not a line) and one signature shot per
  film. Write both into plan.json notes, so the plan checks see them.
- **Hook first (gate).** Build the first ~10 s fully (world, cast, camera, voice) and pass the Opus verifier side by side
  against reference frames before any other scene is built. This is a verifier gate, not a user stop ("just do it" still
  holds). He needed five tries on his hook; budget for rounds.
- **Hardest effect and hero prop first, alone.** Build and test the star effect (a fire, a shadow that turns into an
  animal) and any held prop in a sandbox still before the sets.
- **One hero colour.** Only the hero wears the strong colour (e.g. red); extras and props stay off that hue. Check the
  limbs and hands against the costume in the lineup still: dark arms on a dark coat vanish.
- **Body and size fit.** Before a scene with a car, chair, bed or doorway, check one still that the card fits the 3D prop
  (head clear of the roof, seat at hip height).
- **Light and frame.** Every light has a visible source in or just off the frame (window, lamp, fire, sun); no dark corners
  (a light edge falloff is fine, grade vig about [0.3, 0.35]; Faizal 2026-11-24). Every shot moves something in the world (section "World animation", plan_lint 12); `FOREGROUND` stays ~1/3 of shots (measured).
- **Camera: one flowing take per place** (full move book: `references/camera-moves.md`). Inside one place, glide instead of cutting. To change place inside one time,
  fly through something (a hole, a window, a door) where the set allows it; `XFADE` stays for time jumps and for place changes with no fly-through path. Push into a
  named thing within 0.5 s of its word (plan_lint check 1 plus 3). In-story dialogue: the camera favours whoever speaks.
  His targets (claims): ≤0.4 hops per 10 s, ~96 % of named things shown on the word. Our ≤25 px/f peak at 720p stays.
- **Sound.** A sound on every action, an ambience bed per place, one music theme that follows the story and enters on a
  story moment (the fire is lit), not at frame 0. Adopted as the user rule on 2026-11-24 (see User rules); plan_lint 11.
- **Lean agents (token rules).** 97 % of his tokens went into re-reading. So:
  - each sub-agent gets only its owner's sections of this file plus its brief, never the whole file (58 KB);
  - a fresh agent per fix round, briefed with a ≤150-word handover note, once an owner's agent has run long (many
    rounds or hours); for a quick next round the Look-match loop's SendMessage resume is still fine;
  - numbers before pictures: run plan_lint, cam_speed, short_qa and look_metrics first, and look at images only once the
    numbers pass;
  - lock the camera plan first, then build each part in one go (his "lean way", claimed ~25-30 % fewer tokens).
- **Not adopted:** burned-in captions, a tone tag per clause, a dead-still body after the settle, Fish Audio. Renting
  RunPod GPUs for Blender (~$1.50 a film) costs money: ask Faizal first.

### Texture pass (REAL look, outdoor), from the bomber test 2026-11-19
- Outdoor places register `skyEnv()`: metal and paint reflect that place's own sky, never the grey studio room.
  A matte-looking world under a blue sky is the first sign it is missing.
- Material keys carry a class: `_paint` (clearcoat painted metal), `_alu` (sky-mirror skin). A map without a class is matte.
- Every metal map gets seams with a lit lip, round raised rivets, chips, streaks and scratches. Ground gets pebbles.
  Tyres get tread. Details and numbers: references/workflow/texture-pass.md (the engine code is in templates/engine).
- Check at full width beside a CB frame (look_gate.py on 10 frames) before showing anyone.
- Work in the order of references/workflow/look-flow.md. A whole-frame tweak (more panel lines, more contrast) is not a fix: round 3 of the bomber test proved it.
- Light pass (flow step 5): one fixed `sunWorld` per place, picked with the `dbgScan` sun scan so the cast stands in sun; every Actor's shadow twin casts a full-figure shadow; a weak `skyEnv` with a per-material reflection gain on metal; blue shadows and a warm key through the grade split tone. Measure with templates/scripts/light_gate.py. Rules, bands and numbers: references/workflow/light-pass.md.
- Scene craft (senior-animator pass, 19 Nov): plan one hero set rebuilt in place by default (more places only when the story needs them, Faizal 2026-11-24) with a colour script; put facts on in-world signs, counters and boards; bring the hero object back in every place; use mass props for gags; give shots a framing foreground and an angle ladder; add practical lights at night; one effect per beat; check value steps, tangents, look room, line of action and eyelines. Rules, CB frame notes and gaps: references/workflow/scene-craft.md.

## Life layer: constant camera + acting (user ask 2026-11-14, "detailed animation and camera like Ricks Clips")
Our draft held one framing ~4.3 s per shot with a 0.1 %/f creep (93 % of frames still); the reference arcs round the
subject every shot and reframes every ~2 s. The data-centers film fixes it engine-wide in `story.ts`, no owner edits.
**In the engine template since 2026-11-26** (the camera half only: `life()`; before that a new film got no orbit and
no reframe). In the template a flat insert opts out per shot with `arc: 0, reframe: false`, and `reframe: <frame>`
centres the reframe on a beat or a word (default: mid shot). The card acting half (`act()`, `talkAt`) is still only in
the data-centers film. What to decide before any move: `references/directing.md`.
- `life()` in `camAt`: orbit about the look point on world Y across the whole shot (background sweep ~7 px/f at 720p,
  max 18 deg, mostly linear so it moves through cuts, sign alternates per shot, fades out on steep top-down cameras),
  plus a small crane, plus ONE 23 f glide reframe in shots >= 90 f peaking on a content word near the middle (push in
  on wides, ease out on close-ups; dist measured at the shot's mid frame so render chunks agree). Flat-insert owners
  (phone, board, world) are off. `ShotSpec.arc` (deg, 0 = off) and `reframe: false` opt a shot out (c8g door glass).
- `act()` in `stage()`: nearest card only (extras stay still). Each authored change (expr, prop, point, hands, look)
  gets 2 f anticipation, ~6 deg head / 2 deg body overshoot settling in ~12 f, and a blink across the swap. With a
  second card near, the lead glances at it once mid-shot when its look is unset (an explicit `look: 0` is kept).
- `FrontOpts.talk` 0-3 + `cast.ts talkAt(f, seed)`: mouth flaps for cards that speak in-story. Never on narration.
- Check: `scripts/cam_speed.mjs` (px/f per shot, `STORY=` to compare a copy), then stills at u = 0 and u = 1 of every
  hand-framed shot (the orbit pushes edge characters out of frame). Render cost rose to ~0.63 s/frame at draft size.

## World animation (Faizal 2026-11-24, "not just character-animation. the world also")
Ricks Clips moves the world in nearly every frame (sea, rain, pouring liquid, splashes, smoke, light shafts) and marks
every impact with a flat 2D effect sprite. The Jensen x GTA draft 5 froze the street and the office, used no fx card and
acted mostly with face swaps. Not measured as a share of frames yet (the reference sheets are stills about 1 s apart);
the target is the rule below. Decision: `~/Social/memory/decisions/2026-11-24-animate-the-world.md`.
- **Every shot moves at least one world element inside the shot.** A cut, a crossfade or the life-layer
  orbit moves the picture, not the world: they do not count.
- **Traffic runs deep in frame** (far down the street, behind the subject). Never a sideways crosser in the foreground
  that wipes the character.
- **Every impact or action beat gets an fx card** on the action's frame. The list is plan.json "sound" actions: each
  one names its card.
- **Act with the body on the line**: a lean, an arm, a step or a prop move, not only a face swap. The `act()` overshoot
  and blink ride on top of a pose change, never replace it.
- **Use what exists first**: the fx cards in `toon.ts` (placed per frame with `card()` from `cast.ts`), the `world.ts`
  chimney smoke and the river shader. The `world.ts` clouds do NOT drift (they only turn to the lens): give them a
  per-frame drift before listing them as alive. Draw a new card only when none fits.
- **Deterministic from the frame**: every position, phase and spawn is a function of `f`, seeded per element. Never
  `Math.random()` or a clock, so render chunks agree.

What can move, per place (pick at least one per shot):
| Place | Moving world elements |
|---|---|
| Street, day | cars and buses far down the street, passers-by on the far pavement, pigeons lifting off, clouds drifting, a flag or awning in the wind, a blinking shop sign |
| Office | people passing behind glass, monitor pictures, a ceiling fan, steam off a cup (`fxSteam`), light sweeping through blinds |
| Living room, bedroom | TV picture and its light flicker, fire, a curtain in a draught, steam off a mug, the window sky changing |
| Kitchen | steam, a pot bubbling (`fxBubble`), a dripping tap, a fridge light |
| Sea, river, harbour | waves, spray, gulls, a rocking boat, rain |
| Night outdoors | rain streaks, a flickering street lamp, moths at a lamp, drifting fog, windows lighting up |
| Phone or screen insert | the screen content moves (scroll, game, typing); if nothing can, `skip: why` |

Impact to card (read the card's comment in `toon.ts` before using it):
| Beat | Card |
|---|---|
| slam, landing, fall, door | `fxPuff` dust; `fxStars` or `fxSpin` on a head hit |
| hit, pop, reveal, a win | `fxBurst`, `fxPop`, `fxGlitter` |
| throw, dash, exit in a hurry | `fxWhoosh` speed lines |
| splash, spill, a pour landing | `fxSplash`, `fxRing` (top-down) |
| buzz, vibrate, strain, creak | `fxCreak` ticks; `fxAlarm` rings for a ringing phone or alarm |
| panic, effort | `fxSweat` |
| hot, cooking, smell | `fxSteam`, `fxHeat`, `fxStink` |
| money | `fxCoin`, `fxBill`, `fxMoth` (empty wallet) |
| music | `fxNote` |

**plan.json and the check.** `"alive": { "<shot key>": ["traffic far", "clouds"] }` lists world elements only (not cast
ids from "faces"); an insert with nothing to move takes `["skip: why"]`. `"sound": { "fx": { "<action as written in
actions>": "fxPuff" } }` names one card (or a list) per action; `"skip: why"` for a sound with nothing to see.
plan_lint check 12 WORLD fails on a shot with no "alive" entry, an action with no fx, or a name `toon.ts` does not
export, and warns when "alive" lists a character (a shot that lists only characters counts as frozen). It reads the plan, not the picture (it only warns when a named
card is never used in the film's code): in the draft, check each shot and see each listed element move.

## Lessons from the 2026-11-24 remake test (apply to every film)

Method and tools: `references/remake.md`. What carries over to an ordinary film:
- **Give builders the final cast before they frame.** Stub cards (1.51 m) against the finished cards (1.90 to 1.95 m) forced every builder to re-frame. A person's scale lives in the cast file, never per owner.
- **A camera flight between two owners' sets needs a written hand-off:** the anchors (one set built behind the other's door) and the camera pose at the hand-off frame (pos, look, fov), checked in both owners' stills before work starts. End the outgoing move on a hold, not a glide: glide keys never land exactly.
- **Every owner's set `update()` runs on every frame** (key `""` when another owner is on screen). Pose by frame when the key is empty, so your set is right when it shows through someone else's door.
- **Look B materials:** give every grey a rough non-metal material (unmapped greys render as steel), register a day light preset per owner (the shared `room` preset carries the night grade), and expect small point lights to leak through walls.
- **Voice-made beds** (crowd walla) sit about 30 dB under the narration, not 26: at 26 whisper misheard two phrases on the mix.
- **Draft renders:** chunk them outside crossfade windows, and render `--muted` when the voice is muxed afterwards. Speed is about 0.11 s a frame at 540x960 on the M2 Pro when nothing else renders (a 65 s draft in under 4 min; about 20 min with other jobs running). Time a whole chunk: a few warm-up frames overstate it more than tenfold.
