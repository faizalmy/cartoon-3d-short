# 3D toon characters (toon3d): the standard and the decisions behind it

Read this before you design, dress or animate a 3D toon character. It holds the standard build, its measured sizes
and the owner's decisions. The how-to (API, pose fields, cycles, sheets, mounting in a film) is
`templates/engine/src/videos/bank/toon3d/toon3d.md`, beside the code. Where the two state the same value, the code
and `toon3d.md` win.

Three things to know before any shot with these characters (each is explained in `toon3d.md`):
- **Mount with `mount3()`** (`film3d.ts`) and call `ready()` every frame, or the character has no shadow and floats.
- **Cycle phases are turns, not radians**, and the walk is driven by distance: `cycles3.walk(dist / strideOf(ch), 1, ch)`.
- **A true side view has no face.** In a side walk, turn the head about 50 degrees to the lens.

## The variant (moved from SKILL.md "Style variants")
- **3D toon characters (toon3d, 2026-11-25, Faizal: "3d that looks like 2d, not facing front only", "make the script
  generic"):** real 3D models that read as 2D, with flat fill, one hard shadow step, an ink hull outline and a face drawn on the head.
  - **They turn to any angle** and can lie down, sit, kneel, fall and act from any camera.
  - **Engine:** `templates/engine/src/videos/bank/toon3d/toon3d.ts` (all 3D character files are in `bank/toon3d/`). Poses: `poses3d.ts` (about 60 presets plus cycles: walk, run, jump, wave, talk; `act3` keyed actions; `moves3` one-shot moves: stumble and save, down on one knee, faceplant).
  - **Movement rule (Faizal, 2026-11-26: "if it moves like a stiff puppet, viewers scroll away"):** a trip, fall or catch is never an `act3` blend of whole poses. Use a `moves3` move, or build a new one the same way (one track per body part, feet planted in the world, a settle at the end), and judge it on frame runs from the side and the front (`?p=move`). How-to and the measured timings: `toon3d.md` "Moves".
  - **Designs:** `designs3d.ts` has **ricks** (`ricksDesign`, the default and the only design in use). Any design is data only.
  - **Standard design: Ricks Clips build (`ricksDesign`, 2026-11-25, Faizal: "make Ricks Clips characters run about 3.5 heads tall as standard"; "merge ricksDesign as standard"; it replaced `beanDesign`):** use it for every toon3d character unless a film asks for another design.
    Built from the measured study (`references/reports/characters.md`). **Standard: adults 3.5 heads tall** (head 0.5 m,
    1.75 m standing; measured 3.52 on the `?p=ricksdbg` page); stout adults the same height with a wider torso; kids 2.85
    heads (2.84 measured; reference 2.7-3.0); `slim` adults 0.6 head widths wide. Round head H/W 0.93 with a pointed crown and full jaw, no neck, a capsule torso
    0.8 head widths wide (straight sides, a flat bottom with round corners, not an oval or an egg: Faizal 2026-11-26), ink-dark stroke limbs, ink-dot hands, round stroke feet. Lidded deadpan eyes 0.26 R off centre,
    tapered brows high, a short tilted dash mouth; no blush, no catchlights, no nose. Plum ink #241726 heavier on the
    shadow side (`inkBias`), faces that stay paper white in shade (only a trace of lavender; every role's skin is white unless the role sets one, Faizal 2026-11-27) and a stronger soft fall-off on clothes (`soft`). Wardrobe
    (`wardrobe3d.ts`, 2026-11-26): 9 outfits drawn round the body, prints, 19 marks (at most 5 per body), 16 low hats, 9
    hairstyles times 10 front cuts (2026-11-26), glasses, moustaches, beards and stubble, things worn on the head (headset, earrings, a pencil in a bun, sunglasses pushed up), carried bags, and 16 role presets (`roleRicks("builder", seed)`). No cloth sleeves:
    arms are always ink strokes. How-to and rules: `toon3d.md` "The wardrobe". Sheets: `?p=ricks`, `?p=wardrobe`. Any new 3D character meant to match Ricks Clips uses this build unless asked otherwise.
  - **Drawn-card look of the Ricks build (2026-11-26, measured on a reference Short; study in
    `~/Social/reports/research/2026-11-25-ricksclips-face-acting.md` "Character study"):**
    - **Line:** bold and smooth, never lumpy. Set in metres on the model (`ink`, `inkWorld`), so it scales with the
      character. About 7.3 % of the head width on the lit side (`ink: 0.046`, `inkBias: 0.22`): 1.7x the line measured on the
      reference's hero (4.3 % lit, 6 % shadow side, 2026-11-26), chosen by eye on 2026-11-27 against a flat-card kit at 540 px
      (Faizal: "Yes, change default"). If it reads too heavy at full size, 0.027 is the measured value.
    - **Limbs and hands are drawn ink lines:** pure ink colour, so they take no outline (a part filled with the line colour
      gets no hull). Arm radius 0.018 m, leg 0.02 m, hand dot 0.038 m (Faizal: "make the leg and hand bolder").
    - **Stacked cards (`bodyBack: 0.26`, up to 1.9 times more from a low camera and 22 % more from the side, set by the shader):** the top of the torso sits 0.26 m further back in depth only (graded in over its
      upper half), so the head keeps its full outline under the chin (Faizal: "ricksclips chin have outline"). Never push
      the legs or the whole torso: they sink behind the floor or a seat. Shoulders sit on the torso's edge (`shW` = `torsoW`).
    - **Hair down to the brows, brows on top (2026-11-26, from 24 reference heads looked at and six of them read under a ruler by eye, plus or minus 0.1 R: `~/Social/reports/research/2026-11-26-ricksclips-hair.md`):** the hairline sits at or just above the resting brows (the ten cuts run from 0.41 to 0.68 R over the eyes and up to 0.79 R at a parting; the brows rest at 0.41 R; the self-check keeps it at 0.3 R or more over the eyes) and the hair lies flat on the head at its edge. The brows are drawn again on top of the hair, so they always show, on a raised brow too. This replaced the first rule (a clear forehead with the hairline at 0.72 R), which made every head read bald-fronted. Eyes are tall ovals (0.1 R by 0.15 R) under a long lid line.
    - **Sharp:** every design draws its face and clothes front at 2048 px by default (`DRAW_PX` in `toon3d.ts`; Faizal 2026-11-26). Judge sharpness only at film size (`&k=3` on a sheet page).
    - **No seam cracks:** `deform` welds the normals of doubled seam vertices; without it the outline splits along the sphere seam.
  - **Face acting (`acting3d.ts`, 2026-11-26; Faizal: "character does not talk, narrator is talking. just animate", "it keep
    animate, not still"):** the narrator talks and characters only act, so nothing reads the voice. `perform({ f, beats,
    mouths, eyes, seed })` gives one frame of face: emotions swap in one frame with a 2-frame blink just before, random
    blinks, a mouth that takes a new shape every 2 frames inside the `mouths` spans, eye moves (roll, glance, dart) and a
    head that holds one small angle per expression and only drifts slowly (2026-11-26, Faizal: "head wobble is too much"; the old constant 5 deg wobble is gone). Resting face per character: `temper` (smug, bored, stern, cheerful, nervous). Never build
    voice-driven lip sync. Sheets `?p=acting`, `?p=temper`. Not built: listener reactions, body beats.
  - **Removed (Faizal 2026-11-25: "i want to drop chibi characters", "drop it"; 2026-11-26: "remove old engine"):** `chibiDesign` and
    `stickerDesign` (the @spirited_smile sticker build), their face code, their sheet pages and the old card rig they used are
    gone from the engine. They are in git history (last in commit `19fcc50`, under `bank/toon3d/parked/` and `bank/rig.ts`). Do
    not offer or rebuild them unless Faizal asks. Their studies stay filed: `~/Social/reports/research/2026-11-25-spirited-smile-style.md`,
    `2026-11-25-anime-animators.md`.
  - **Face engine (`face3d.ts`, 2026-11-25, Faizal: "face engine is important for emotions"):** one numeric face state
    drawn by a per-design style. There are 60 named emotions: the card kit's 45 plus 3D extras. Faces blend in `mix3`, and
    `acting3d.ts` moves the mouth, eyes and head over any emotion. Head FX (sweat, anger mark, ?, !, sparkles, hearts, zzz) are sprites
    around the head. Ricks uses it. Sheet `?p=faces`.
  - **Hair engine (`hair3d.ts`, 2026-11-25):** one `HairSpec` builds any hairstyle on any head: a cap with a free
    hairline all round the head (`cap.edge`) that lies flat on the skull at its edge, raised shapes on it (`cap.bumps`: a quiff,
    curls, tufts), drawn lines (`strokes`: strands, a sheen band), an ink line along the hairline, side curtains, a short, bob or
    long back, and extras (ponytail, twintails, buns, top bun, braid, side locks, spikes, a top tuft). The brows are drawn again
    over the hair. The Ricks build uses it as 9 styles (the back) times 10 cuts (the front, `hair.cut`), each cut with its own
    hairline, side piece and drawn lines. Hanging pieces fall toward world-down from the
    head's rotation and move with the `hairSway` / `hairLift` pose channels. Sheets `?p=wardrobe&set=cuts`, `&set=hair`, `&set=hatcuts` and `?p=brows`.
  - **How-to:** `toon3d.md` covers use, adding a design, mounting in a film, and what card tools do not apply. `film3d.ts` (`mount3`) puts a character in a set: no-ink layer, cast shadows; film-tested 2026-11-26. Test sheet: `scripts/toon3dsheet.ts`.
  - **Pose source:** `~/Social/reports/research/2026-11-25-ricksclips-poses.md`. Ricks Clips itself uses flat cards that face the camera with drawn 3/4 heads.
  - **When to use:** on request; when used, `ricksDesign` is the default. The first film is the US immigrants story (Ricks cast; the chibi cast was dropped 2026-11-25). The bean cards (`toon.ts`, crew) stay the default until he says otherwise.

## Acting like the reference: measured rules (2026-11-27)

From reading one reference Short and our own clips side by side at 30 fps, plus its transcript. The test, the frame
numbers and what is still missing: `references/blender-world.md` ("Acting against the reference", "Remake test").

- **Check acting at 30 fps, never on a 4 fps sheet.** Cut our clip and the reference into frame runs of the same
  length, cropped on the character, and read them side by side before saying the motion matches.
- **Every move acts out a narrated word and lands 0 to 3 frames before it.** Write the line and get its word frames
  before keying any pose. A clip with no line has nothing to time to.
- **A pose change takes 2 to 4 frames; a rise or a fall takes 8 to 12.** Then the pose keeps going for 10 to 16
  frames (rocks back, settles). A snap followed by a frozen hold reads as dead; an 8 to 14 frame ease reads as floating.
- **The body bends 40 to 55 degrees and the head stays level**, so the face reads. The head takes 65 % of `nod`
  (neck 0.25 + head 0.4), so a level head needs `nod = -lean / 0.65`.
- **Stage a bend in 3/4 view** (yaw about 40 to 55 from the lens). Facing the lens a forward bend foreshortens to
  nothing; in full profile the face is one eye on the edge of the head.
- **The face changes two to four times inside one held pose**, and the eyes look at the thing (`eyes.gaze`).
- **`perform()` first in `layer3`**, or the pose's head angles are lost (toon3d.md).
- **Legs must be seen.** Tall grass or a low frame edge over the legs turns a walk into a glide.
- **A wide hat hides the face** when the body bends or the camera is high. Use a hatless role for those shots.

## Gaze: where a head looks with nothing scripted (2026-11-27)

A face held dead front reads as a card, not a person. Three helpers in `toon3d/acting3d.ts`, layered LAST (after
`perform()` and the body pose; a later layer wins). Leave gaze off while a move owns the head (a fall, a deep bend):

```ts
const [x, z, yaw] = CAST.dave.at(f), me = { p: [x, 1.5, z], yaw };            // own head point and body yaw
layer3(body, perform({ f, beats }), autoGaze(me, [headOf("sara", f)], { seed: 4, f }));   // the nearest partner, else rest
layer3(body, perform({ f, beats }), lookAt(me, signPoint, { f, seed: 4 }));               // a scripted look at a thing
```

- **`restGaze(seed, f)`**: no one near. A three-quarter turn of 12 to 20 degrees and a 4 to 8 degree tilt, one side
  per seed, with the slow `alive` drift on top.
- **`autoGaze(me, others, { reach })`**: looks at the nearest other head within `reach` (4 m), else rests. It eases
  between the two over the last metre, so a partner walking off does not snap the head.
- **`lookAt(me, point)`**: head and eyes to a world point: a prop, a sign, an event. The head takes 80 % of the turn
  up to 55 degrees, the eyes the next 25; a target behind the body gets the head as far as it goes. `k` fades it in.
- **The lens is a target only when the character speaks to the viewer** (`lookAt(me, camAt(...).pos)`). Otherwise
  faces look at each other or at the thing the line is about.
- All points are in one space (the set's own coordinates work). Head height: 1.5 m standing, add the pose's `y`.
- Checked: `templates/scripts/gaze_test.ts` (8 of 8: turn sign, up, behind, yaw, rest, reach, nearest, ease) and on
  stills of the remake cast (a worker on a ladder looks down at the other, who looks up at the sign, then rests).
- Not done: it does not turn the body, it switches partner in one frame when the nearest changes, and it was not
  run through a full render. The idea (rest at three-quarter, look at the nearest within 4 m) is from the outside
  kit's notes (`~/Social/reports/research/2026-11-27-animated-shorts-kit.md`); the code and numbers are ours.

