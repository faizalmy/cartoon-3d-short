# Remaking a reference Short shot for shot

Use when the user asks to rebuild a specific video as close to the original as possible, or to test this skill against one. A remake of someone else's video is **private study**: never upload, post or send it, and never carry its story, lines, characters or shots into a published film. What the skill keeps from a remake is rules, numbers and tools. First run: a 65 s Ricks Clips Short, 2026-11-24 (record and numbers: `~/Social/memory/decisions/2026-11-24-rc-rebuild-test.md`; the project sits outside the social desk, under `~/Sites/freelance/youtube/`).

Tools: `templates/remake/` (each has its usage in its first lines).

## 1. What "the same" can mean (decide before building)

- **Calibrate first** (`score.py --calibrate --ref REF --other ANOTHER_SHORT`). This reference against itself one frame late scored SSIM 0.84 and dE 2.3; re-encoded at crf 35, 0.99; another Short by the same maker (the floor), 0.18 and 39.8. The camera never stops, so a pixel 99 % is out of reach by construction. Report where the rebuild lands between the floor and the one-frame-late control, never a redefined number.
- **SSIM at 90x160 rewards flat areas.** Grey placeholder boxes scored about 0.45 on this Short; finished, correct sets scored 0.22 to 0.32, because detail that is a few pixels off costs more than a blank wall. Read dE and the side-by-side sheets first.
- **Freeze a scorecard before the first render.** It holds the picture numbers plus a pass/fail checklist: length within 2 f; each transition within 3 f and of the same type; per-segment dE <= 15; captions (same words, within 1 f, same height); narration >= 95 % of word starts within 3 f; story beats on screen at their words; look (`color_gate.py` p50 and S50) within 0.08 per segment. `check.py` measures all of it on a finished draft.

## 2. Read the reference before anything is built

1. **Transitions:** `transitions.py` lists candidates and writes strips; read the strips and write `segments.json` by hand (`id, a, b, in: dissolve | cut | flight, xin`). ffmpeg scene detection found 4 of this Short's 16 transitions: it had 1 hard cut, 12 dissolves of 6 to 12 f, and 3 continuous camera flights (the camera carried from one place into the next). `transitions.py` found 14 of the 16; flights need the eye.
2. **Words:** `mlx_whisper` (large-v3-turbo, `--word-timestamps True`) on the reference audio gives `words.json`.
3. **Captions** (when the reference burns them in): `caption_ocr.py` gives the change frames and the text. Captions here showed 1 to 4 f off their spoken word, so time ours to the reference's change frames, not to the words. Measure the style on a clean frame (font, size, outline, centre height).
4. **Beats:** contact sheets every 0.5 s, then `beats.md` (frame, word, what is on screen). Check every row against the reference frame itself: two of 30 first-draft rows named something the reference did not show at that frame.

## 3. Building

- **Owners per place, one builder each** (the owners engine, `templates/engine/`). Give builders the FINAL cast before they frame: stub cards stood 1.51 m against the finished 1.90 to 1.95 m, and every builder had to re-frame.
- **Places joined by a camera flight need a contract.** Set anchors (one set built physically behind another's door) and hand-off keys (pos, look, fov at one frame) that both owners use. Check each hand-off in BOTH owners' stills before the builders start. A hand-off pose must be a hold, not the end of a glide: glide keys never land exactly on the key.
- **Every owner's `update()` runs on every frame** (key `""` while another owner's shot is on screen), so a set seen through another owner's shot is posed by frame. This is in the engine since 2026-11-24.
- **Camera:** solve poses with `pnp.py` from 6+ reference points (room, door or table corners). Ricks Clips zooms inside a shot (fov 40 to 26), so keys need fov ramps, not only dolly. Lenses can be far wider than usual (one wide room solved at about 100 degrees); with a lens that wide, cards lean at the frame edges, so roll each card toward the centre.
- **Cast scale lives in the cast file**, not in each owner: two owners staged the same person at 0.8 and 1.0.
- **Look B gotchas found:**
  - unmapped greys come out as steel (`realStd` / `surf()`): give them a rough non-metal material;
  - the shared `room` preset carries the night grade, so register a day preset per owner;
  - small point lights leak through walls;
  - there is no day-exterior preset (the default carries a plum fog);
  - `cam.far` 1500 caps aerial height;
  - a prop above a card's head is clipped by the card canvas (`rollerAt` stops at y 55), so a long pole or a raised sign needs its own card;
  - the walking (profile) view drops a card's details.
- Each round: stills, then `score_stills.py --sheet`, then look at the sheet.

## 4. Voice, captions, sound

- **Scratch voice:** fit per word (`fit_words.py`). Per line (`fit.py`), 29 % of words landed within 3 f; per word, 97.5 %.
- **Captions** are burned in only when the reference burns them. In ASS, floor each start to the centisecond: rounding 1.2667 s up to 1.27 shows the caption a frame late.
- **Beds made of voices** (walla, crowds) sit about 30 dB under the narration, not the usual 26. At 26, whisper misheard two phrases on the mix.
- `sfx_mix.py` takes frame numbers in the music plan's `"from"` when the project has no `cuts.ts` (the owners engine has none).

## 5. Draft, score, fix

- **Render the draft in chunks, muted.** Run `--muted` when the composition's `<Audio>` file is not in `public/` (the render died at frame 1 on the 404). Speed is about 0.11 s a frame at 540x960 on the M2 Pro when nothing else renders, so a 65 s draft takes under 4 min (about 20 min with other jobs running). A few warm-up frames overstated it more than tenfold: time a whole chunk. Cut chunks outside crossfade windows and use a new prefix for each scored round.
- **Score:** `score.py` (per segment), then `check.py` (the checklist, with the `.strips.jpg` and `.beats.jpg` sheets for the eye).
- **Colour:** `grade_fit.py` plus `grade_fit.ts` give one grade per shot (tone power, saturation, Cb/Cr tint), fitted by simulating the grade shader on a draft's frames: the lowest colour dE with the look held within 0.05. That is a scene-level grade. Never fit colour per frame: that redefines the score. Matching only p50 and S50 is not enough: on the first run it passed the look in 11 of 13 segments while overall dE rose from 20.0 to 21.6, because the hue was still off. Hold the look with the checklist's own measure (`grade_fit.py` does: color_gate with its ink mask); an unmasked hold read every shot within 0.05 while single shots sat up to 0.09 (p50) and 0.24 (S50) off on the checklist's measure. Switching kept the look at 12 of 13 segments, cut the closest pass's p50 gap from 0.079 to 0.049 and moved dE from 19.23 to 19.15. A segment that holds two shots has its look median on the shot boundary, where one frame can flip it: check the per-shot numbers before blaming the grade.
- **Fix order:**
  1. the grade, which moves every frame;
  2. transition timing (a dissolve's measured centre sat about 2 f before its designed `a`);
  3. beats that miss;
  4. hand-offs and cast scale.

## 6. Results of the first run (2026-11-24/25)

Four drafts of a 65 s Short. Checklist items passed: 3 of 7 at best (draft 2), 2 of 7 for the others. Best picture (draft 4): SSIM 0.268 and dE 19.15, against a floor of 0.18 / 39.8 and a one-frame-late ceiling of 0.84 / 2.3. Draft 4's checklist:
- length exact;
- narration 95.8 % within 3 f;
- segment starts 11 of 12 within 3 f (10 measured, one by eye; 1720 fails); inner transitions apart, 1556 fails;
- look 12 of 13 segments;
- beats 29 of 30;
- segment dE <= 15 in 2 of 13;
- captions 94.0 % of the 116 groups the reader found in the reference (97.4 % on draft 2 with the same file: reader noise).

The detectors and the caption thresholds were written after the scorecard froze: freeze the instruments too, or say which came later.

What moved the numbers:
- the per-shot grade with tint (dE 21.6 to 19.2, look 2 to 12 of 13);
- caption starts taken from the reference (within 1 f: 44 % to 94-96 %);
- dissolve centres and hand-off frames moved to the reference's measured frames.

What did not move: SSIM stays near 0.27 because framing, set dressing and character poses differ by a few pixels everywhere. Reaching the one-frame-late control would need pixel-exact cameras, sets and acting on every frame.

## 7. Remake with the Blender world: the checklist (second test, 2026-11-27)

The first 10 s of another reference Short, beat for beat, world in Blender EEVEE, a 3D toon character on top.
Templates: `templates/remake/blender_remake_example.py` (the world and its events) and
`templates/remake/blender_remake_staging.ts.txt` (the character and the camera). Both rebuild a reference's own gag:
they are a private test, never a film. Results and gaps: `references/blender-world.md` "Remake test".

**"Replicate" means their beats, not our own story in their look.** The first try built an own story; it tested
nothing, because no frame of it could be held against a frame of theirs.

Do these in order. Each one was skipped or done late in the test, and cost a re-render.

1. **Transcribe the reference first** (`mlx_whisper`, word times). The words say what each move is for, and each
   move lands 0 to 3 frames before its word.
2. **Cut the reference into 30 fps runs** cropped on the character (`fps=30,select=...,crop=...,tile=`). Write the
   beats as a frame list: pose changes, world events, camera landings.
3. **Stage the set from their frame**: where the character stands against the hero object, which way the road
   runs, what is short grass and what is tall. Move the hero object rather than bend the camera around it.
4. **Key the world events in the Blender script on the same frame numbers** (grow = scale one parent empty, height
   before width; a vehicle on location and rotation keys; loose parts and dust puffs on keys).
5. **Key the character**: `at()` for position and yaw, then the pose chain, one `mix3` per beat with a 2 to 4 frame
   snap and a follow-through term. Rules: `references/characters-3d.md` "Acting like the reference".
6. **Check stills before any full render**: a dozen frames, world pass + character + foreground pass composited,
   stacked under the same reference frames. Fix facing, framing and scale here.
7. **Full render, then stack ours beside theirs** (`hstack`, their audio) and tile the pairs: every frame for the
   fast first second, every 2nd to 6th after. Read the pairs. A 4 fps sheet of our clip alone proves nothing.
8. **Write down what still differs** and stop when a pass changes nothing a viewer would see.

Checks that caught real faults: which way the character faces (render the character alone, big, on a flat colour);
a prop seen edge-on (a wheel must face the lens); the character cut by the frame edge in the wide; an aerial with no
horizon; dust as solid balls (alpha 0.22, more and smaller). Not scored with `check.py` yet: judged on the stacked
pairs by the maker only.

### Longer remakes: several beats, several characters (third test, 20 s, 2026-11-27)

Seconds 10 to 20 of the same reference: five beats, three new characters, a sign that counts, a lit arrow sign, a
day-to-night change, three more cars, a truck and a chair. Templates: `templates/remake/blender_remake_b_example.py`
(exec'd by the first script) and the second half of `blender_remake_staging.ts.txt`. What the longer build added:

- **One shot per beat, cut where the reference dissolves.** plan_lint 14 lists subjects per shot, so a character who
  is parked off-set for most of one long shot would fail it. The reference joins these beats with 3 to 4 frame
  dissolves; the Blender pass has one camera per frame, so ours are hard cuts. Say so in the report.
- **Key every camera with `frame()` and run plan_lint 14 before the first still.** It found three faults with no
  render at all: the pull-back that left the ladder worker cut at the edge, the fly-down that grazed the head, and a
  `push` that cut the ladder worker again. Each fix was one more subject in the key or a looser `push`.
- **One `lead` per frame for the foreground pass.** `cam_export.mjs` takes one `CHR`; export `at("lead", f)` from the set
  file and let it pick the nearest character of each beat. Only the lead is hidden by nearer things, so stage the
  others clear of anything in front of them, and give a cab real openings where the driver shows (no glass mesh).
- **Stills without a full render: `templates/blender/hybrid_still.sh 300,340,372,...`** composites the world, the
  foreground and both character passes for a list of frames (13 frames in about 4 minutes; the full 600 take about
  25). Every layout fix in this test was made on stills.
- **Night is five keys moving together:** the sun's energy and colour, the sky strength, the haze colour in every
  ground material (keep the sockets in a list when the materials are built), and the clouds' own glow. Miss one and
  it shines in the dark. First try was black (sun 0.22, sky 0.16); the reference's night is dusk (sun 0.9, sky 0.5).
  The characters are not lit by Blender: `hybrid_join.sh NIGHT="<from> <to>"` dims and cools them after the matte.
- **The Blender frame is the film frame + 1.** The camera is keyed at row + 1, so a prop hidden "at the cut" in film
  frames goes one frame early: the old shot shows one frame of the new shot's props (seen at all three cuts, and the
  last night frame in daylight). The template adds `OFF = 1` in every key helper. Check the frame before and after
  each cut on the first render.
- **A prop keyed in two places drifts between them.** The wreck hidden at one cut and shown again at a later one rose
  out of the ground through the shots between. Key "still hidden" on the frame before it comes back.
- **Walk speed:** distance over frames before picking a cycle. 4.2 m in 22 frames is a sprint (5.7 m/s); a walk is
  about 1.8 m in 22 frames.
- **An open door hides who climbs out.** The foreground pass puts it over the character; swing it edge-on to the lens.
- **Never key "until the end" with `len(K)`.** The first half's wreck had a last key at the clip's last frame; when the
  clip grew from 300 to 600 frames it crept back into the last shot. End a prop on a fixed frame and move it away on
  the next one.
- **Signs are Blender text objects** (`text()` in the template: upright, centred, facing a film yaw). A number that
  flips is two text objects squashed in and out on their height.
- **Stack against the reference after the first full render and read the shot sizes.** Beats and timing matched on
  the first render; three shots stood much further back than theirs (the night wide, the truck side view, the arrow).
  A 6 m truck cannot be both whole and large in 9:16: the reference lets the bed run out of frame, so frame the cab
  (`w: 4.4`), not the truck. A `push` on the arrow shot cut the ladder worker and plan_lint 14 refused it.
- **A sign under a tree crown hides its top.** The plate that drops onto the panel landed in the leaves; land it on
  the panel face.
- **A raised or seated character needs a `sit` range** in `plan.json` "frame" (the ladder: head at 3.1 m; the cab: 2.3 m),
  and a `y` in the pose; `at()` only gives the ground point.

