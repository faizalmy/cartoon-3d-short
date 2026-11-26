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
    shadow side (`inkBias`), a soft lavender crescent on faces and a stronger soft fall-off on clothes (`soft`). Wardrobe
    (`wardrobe3d.ts`, 2026-11-26): 9 outfits drawn round the body, prints, 19 marks (at most 5 per body), 16 low hats, 9
    hairstyles, glasses and beards, carried bags, and 16 role presets (`roleRicks("builder", seed)`). No cloth sleeves:
    arms are always ink strokes. How-to and rules: `toon3d.md` "The wardrobe". Sheets: `?p=ricks`, `?p=wardrobe`. Any new 3D character meant to match Ricks Clips uses this build unless asked otherwise.
  - **Drawn-card look of the Ricks build (2026-11-26, measured on a reference Short; study in
    `~/Social/reports/research/2026-11-25-ricksclips-face-acting.md` "Character study"):**
    - **Line:** bold and smooth, never lumpy. Set in metres on the model (`ink`, `inkWorld`), so it scales with the
      character. About 4.3 % of the head width on the lit side and 6 % on the shadow side (`ink: 0.027`, `inkBias: 0.22`;
      re-measured 2026-11-26 on the reference's hero, Faizal: "outline need to be bold").
    - **Limbs and hands are drawn ink lines:** pure ink colour, so they take no outline (a part filled with the line colour
      gets no hull). Arm radius 0.018 m, leg 0.02 m, hand dot 0.038 m (Faizal: "make the leg and hand bolder").
    - **Stacked cards (`bodyBack: 0.26`, up to 1.9 times more from a low camera and 22 % more from the side, set by the shader):** the top of the torso sits 0.26 m further back in depth only (graded in over its
      upper half), so the head keeps its full outline under the chin (Faizal: "ricksclips chin have outline"). Never push
      the legs or the whole torso: they sink behind the floor or a seat. Shoulders sit on the torso's edge (`shW` = `torsoW`).
    - **Forehead clear:** hairline at 0.72 R, so the brows always show. Eyes are tall ovals (0.1 R by 0.15 R) under a long lid line.
    - **Sharp:** every design draws its face and clothes front at 2048 px by default (`DRAW_PX` in `toon3d.ts`; Faizal 2026-11-26). Judge sharpness only at film size (`&k=3` on a sheet page).
    - **No seam cracks:** `deform` welds the normals of doubled seam vertices; without it the outline splits along the sphere seam.
  - **Face acting (`acting3d.ts`, 2026-11-26; Faizal: "character does not talk, narrator is talking. just animate", "it keep
    animate, not still"):** the narrator talks and characters only act, so nothing reads the voice. `perform({ f, beats,
    mouths, eyes, seed })` gives one frame of face: emotions swap in one frame with a 2-frame blink just before, random
    blinks, a mouth that takes a new shape every 2 frames inside the `mouths` spans, eye moves (roll, glance, dart) and a
    head that never stops. Resting face per character: `temper` (smug, bored, stern, cheerful, nervous). Never build
    voice-driven lip sync. Sheets `?p=acting`, `?p=temper`. Not built: listener reactions, body beats.
  - **Parked, not in use (Faizal 2026-11-25: "i want to drop chibi characters", "drop it"):** `chibiDesign` and `stickerDesign`
    (the @spirited_smile sticker build) live in `toon3d/parked/` (`designs_parked.ts`, `chibi.ts`). Do not offer or use them
    unless Faizal asks. Their studies stay filed: `~/Social/reports/research/2026-11-25-spirited-smile-style.md`,
    `2026-11-25-anime-animators.md`. Sheets `?p=sticker`, `?p=hair` still build as a check.
  - **Face engine (`face3d.ts`, 2026-11-25, Faizal: "face engine is important for emotions"):** one numeric face state
    drawn by a per-design style. There are 60 named emotions: the card kit's 45 plus 3D extras. Faces blend in `mix3`, and
    `acting3d.ts` moves the mouth, eyes and head over any emotion. Head FX (sweat, anger mark, ?, !, sparkles, hearts, zzz) are sprites
    around the head. Ricks uses it. Sheet `?p=faces`.
  - **Hair engine (`hair3d.ts`, 2026-11-25):** one `HairSpec` builds any hairstyle on any head: a cap whose edge runs
    from the bang points to the nape, side curtains, a short, bob or long back, and extras (ponytail, twintails, buns,
    top bun, braid, side locks, curl, ahoge, spikes) with accent tips. Hanging pieces fall toward world-down from the
    head's rotation and move with the `hairSway` / `hairLift` pose channels. Ricks uses it (the parked sticker build shows the full range on `?p=hair`).
  - **How-to:** `toon3d.md` covers use, adding a design, mounting in a film, and what card tools do not apply. `film3d.ts` (`mount3`) puts a character in a set: no-ink layer, cast shadows; film-tested 2026-11-26. Test sheet: `scripts/toon3dsheet.ts`.
  - **Pose source:** `~/Social/reports/research/2026-11-25-ricksclips-poses.md`. Ricks Clips itself uses flat cards that face the camera with drawn 3/4 heads.
  - **When to use:** on request; when used, `ricksDesign` is the default. The first film is the US immigrants story (Ricks cast; the chibi cast was dropped 2026-11-25). The bean cards (`toon.ts`, crew) stay the default until he says otherwise.
