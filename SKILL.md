---
name: cartoon-3d-short
description: Make a ~55-70 s vertical cartoon story short in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, free CC0 sound effects on every action, ambience beds and little-played CC BY music), rendered with three.js inside Remotion, matched to the Ricks Clips Shorts (youtube.com/@RicksClips3000, the primary reference). Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill". Also covers the fixed Bug in the Machine crew (sticker-ringed bean cards, "sticker style").
---

# Cartoon 3D story short (three.js + Remotion)

Proven example: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound of the bridge short: the folder was not kept; its synthesized sound code is archived (`~/Social/_archive/2026-11-24/skills/cartoon-3d-short-unused/templates/audio/`).
- Style research: `references/`.

**Primary reference: Ricks Clips** (https://www.youtube.com/@RicksClips3000/shorts, Faizal 2026-11-24).
- `references/STYLE_BIBLE.md`, `references/reports/*.md` and `references/looks/frames|sheets/` measure its 20 newest Shorts as of 2026-10-30 (the video ids match the channel).
- Newer re-measures of the same channel: `~/Social/reports/research/2026-11-13-ricksclips-research.md` (format, hooks), `2026-11-13-ricksclips-brightness.md`, `2026-11-15-ricksclips-character-compare.md`, `references/reports/2026-11-14-ricksclips-music-sfx.md`, and `2026-11-24-ricksclips-style-channels.md` (who else makes this look).
- Order when sources disagree: Faizal's own picks (sound every action, crew ink and blush, no burned-in captions, one hero set) > the newest Ricks Clips measurement > the 10-30 study > other channels (LostClips for the fable variant, Knox, xsw, workflow videos).
- Before a new film, check the channel's newest Shorts (`yt-dlp --flat-playlist -J <url>`) for any change in format or look.
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

Extra references (same private-study rules):
- Base workflow lessons: watch at 30 fps, measure instead of judging, few hard cuts with ~23 f glides, light follows the story, violet shadows and no pure black, painted textures, check stills before rendering, split agents by owned files.
- `references/outside/higgsfield-sanjii-workflow.md`: the Higgsfield blog version of this workflow (2026-11-11). It generates the characters, textures, props, background, voice and music in Higgsfield, and Claude builds the scene in code. Its "new here" list is options; its "conflicts" list says where our rules win.
- `references/outside/Lq6LL0zBb1w_transcript.md`: a second workflow video (2026-11-13). Its six look fixes are already in this skill. New lessons (free Kokoro scratch voice, Short plus long from one build, fresh chat per video) live in `shorts-remake`.
- `references/outside/22bcsjYrqQc_transcript.md`: a third workflow video (2026-11-18), Claude + Blender. New: checks on the plan before any render (only 3 of ~42 named; not built), say the key word while the camera lands, light turns with the story, one feeling per line, browser-then-Blender polish as an option. Its "characters freeze, no blinks while talking, key word on a still camera" claims were measured false on 7 reference shorts (2026-11-18), but their written skill turned out narrower (blinks kept, camera creeps on the word) and agrees with ours: our blinks, idle moves and creeping holds stay.
- `references/outside/ricksclips-skill-v1.1.md`: the same maker's full skill files, read 2026-11-18. Source of the plan_lint check list (named noun on screen within 0.5 s, camera resting on key nouns, first face by 1.5 s, framing bands), the 3/4 card view, and the lean one-gate pipeline. Checks 1-4 and 7 built as `templates/scripts/plan_lint.mjs` (1-3 and 7 on 2026-11-18, 4 on 2026-11-19; required gate: see User rules).
- `references/outside/cb-v1.2-public.md`: the same maker's V1.2 (2026-11-19), from his public sales post and five YouTube how-tos (transcripts beside it), not the paid files. Its adopted lessons are the "V1.2 lessons" section of house-rules.md; its not-built checks and conflicts are listed there.
- `references/remake.md` + `templates/remake/`: rebuilding one reference Short shot for shot as a private test of this skill (first run 2026-11-24). Calibration, the frozen scorecard, reading the reference (transitions, words, captions, beats), the camera solve, per-word voice fit, per-shot grade fit, chunked drafts and the checklist (`check.py`). Several engine fixes in this skill came from it.
- `references/looks/vs1z/`: a Ricks Clips Short the workflow video names (VS1Z_Q-Klt8). 24 frames (`VS1Z_Q-Klt8_frames/`) and a contact sheet. It shows a painterly castle-town variant: thin outlines, dense painted detail, light changing per beat.

User rules that apply:
- plan_lint gate (2026-11-18): `plan_lint.mjs` must exit 0 before any stills, draft or final render (Pipeline step 4).
- No captions or labels burned into the picture. Captions go on as YouTube closed captions instead: at publish, write an English SRT from the final voice word times (one segment per cue, split to 42 characters or fewer) and upload it in Studio > Languages > Upload manual > With timing, then Publish. Never skip this (2026-11-15).
- English only.
- Voice: one steady tone.
- Jokes are researched real facts.
- Standard mix: `templates/scripts/sfx_mix.py` (music 20 dB under the voice, ambience beds 26 dB under, hits matched 14 dB under, -14 LUFS). The bridge short's synthesized mix used music +3 dB, SFX -6 dB.
- Sound (Faizal, 2026-11-24: "Sound every action", replacing the sparse Ricks Clips rule of 2026-11-14): a sound on every
  action (each gag, hit, pop, slap, spray, door, landing), an ambience bed per place (looped cue with `dur`, low), and one
  music theme that enters on a story moment, not at frame 0 (music plan `from` = a later cut). Kept from the measured
  reference (`references/reports/2026-11-14-ricksclips-music-sfx.md`): the whimsical bed (marimba, glockenspiel,
  pizzicato, ~100-115 BPM) about 20 dB under the voice, no ducking, outro swell, no whooshes on cuts. Free sources only
  (`templates/scripts/sfx_fetch.py` CC0, `fma_scout.py`), reused through the shared sound library (`sound_library.py`, `~/Sites/freelance/youtube/_sound-library/`). plan_lint check 11 SOUND checks it for the actions and places listed in plan.json "sound" (it cannot see an action left off the list).
- World animation (Faizal, 2026-11-24: "not just character-animation. the world also"): every shot moves at least one
  world element inside the shot (traffic deep in frame, passers-by, birds, clouds, steam, curtains, light sweeps,
  liquids), every action gets an fx card, characters act with the body on their lines, not only a face swap. Rules,
  per-place list and impact-to-card table: house-rules.md "World animation". plan_lint check 12 WORLD checks plan.json
  "alive" and "sound.fx".
- Final export 2K vertical: 1440x2560, `--scale 1.3333`.
- Opus max verifies every check.
- Save after every step.
- "Just do it" once the script is approved.
- **Picture first, voice last.** Build and approve the picture against a FREE scratch voice; make the paid final voice only after the user approves the picture AND says yes to the credits. Then fit it to the picture (`templates/scripts/fit.py`).
- **Flat ink cards are the house style.** A clay/toy 3D character was tried (2026-11-13) and rejected. The flat style is `toon.ts` (bean heads). toon2 was removed 2026-11-15 (archive: `~/Social/_archive/2026-11-15/`). Do not propose another character style unless asked. Exception, on Faizal's own ask (2026-11-25): the 3D toon characters in the variants below. They are flat and inked, not clay.

## Style variants
- **World look B, real render (default since 2026-11-24, Faizal: "follow Ricks Clips"):** the world is a physically lit 3D
  render with no ink lines; the cards keep their ink. Ricks Clips switched to this on 11-15 (`~/Social/reports/research/2026-11-24-ricksclips-latest.md`).
  Engine: `pbr.ts`, on unless inputProps `{ look: { real: false } }`. Details: house-rules.md "World look B".
- **Look A, painted (on request):** the bridge short's painted world with ink lines, `{ look: { real: false } }`. The
  "Final look values" section and the look-A targets below describe it.
- **Fixed crew (Bug in the Machine, 2026-11-24):** six recurring bean cards in the crew card look (brown ink, nose circle,
  blush, cream sticker ring; house-rules.md "Crew card look"), in `templates/engine/src/videos/bank/crew.ts`. The roster, 18-emotion sheet and limits are in
  `references/cast/README.md`. Use the crew for Bug in the Machine Shorts unless the story needs period costume.
- **3D toon characters (toon3d, 2026-11-25, Faizal: "3d that looks like 2d, not facing front only", "make the script
  generic"):** real 3D models that read as 2D, with flat fill, one hard shadow step, an ink hull outline and a face drawn on the head.
  - **They turn to any angle** and can lie down, sit, kneel, fall and act from any camera.
  - **Engine:** `templates/engine/src/videos/bank/toon3d/toon3d.ts` (all 3D character files are in `bank/toon3d/`). Poses: `poses3d.ts` (about 60 presets plus cycles: walk, run, jump, wave, talk; `act3` keyed actions).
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
    - **Stacked cards (`bodyBack: 0.26`):** the top of the torso sits 0.26 m further back in depth only (graded in over its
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
  - **How-to:** `toon3d.md` covers use, adding a design, mounting in a film, and what card tools do not apply. Test sheet: `scripts/toon3dsheet.ts`.
  - **Pose source:** `~/Social/reports/research/2026-11-25-ricksclips-poses.md`. Ricks Clips itself uses flat cards that face the camera with drawn 3/4 heads.
  - **When to use:** on request; when used, `ricksDesign` is the default. The first film is the US immigrants story (Ricks cast; the chibi cast was dropped 2026-11-25). The bean cards (`toon.ts`, crew) stay the default until he says otherwise.
- The old "fable" variant (LostClips: nameless fable script, lamp-lit sets, whip-pan cutting, label cards) was folded into
  core on 2026-11-24: its built card look is the crew look above, and its caption spec is house-rules.md "Burned-in
  captions". The unbuilt rest is archived at `~/Social/_archive/2026-11-24/skills/cartoon-3d-short-unused/references/variants/fable.md`; use it only if Faizal asks for that style.

## Read before planning
- `references/house-rules.md`: required. The character kit, acting and camera grammar, long form, look A and look B, the V1.2 lessons, the texture pass, the life layer and world animation.
- **World and camera reference (2026-11-24, Faizal's pick):** `~/Social/reports/research/2026-11-24-xsw-style.md`, a 2M-view Short. One hero set rebuilt in place as the story changes it; the time of day as the story arc (noon problem, golden fix, sunset end); low wide lens with big foreground objects; top-down for layout changes; a table-model insert for the plan; numbers on in-world boards. Read it at the shot-plan step with camera-moves.md. Its light lessons from the Pearl test (low sun `term`, side-front sun on facades, glossy flares from the env sun, warm only where the sun hits) are in `references/workflow/light-pass.md` "Golden low sun"; check colour with `templates/scripts/warm_cool.py`.
- **Camera moves:** `references/camera-moves.md` (2026-11-19): 27 moves picked by story beat, action type and a film-wide camera idea, plus the don'ts and the reference numbers. Read it at the shot-plan step.
- **Look flow (read before any look or texture work):** references/workflow/look-flow.md. The order is: hero object alone -> materials -> set -> camera check -> light -> post -> separate checker. Gate each object with templates/scripts/crop_gate.py against a reference crop. Never tune the whole frame by eye. Light: references/workflow/light-pass.md and templates/scripts/light_gate.py. Colour (bright like Ricks Clips): light-pass.md "Colour pass" and templates/scripts/color_gate.py. Places, staging and acting: references/workflow/scene-craft.md.

## Pipeline
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
   - A topic that works: a real thing people have seen but never understood, with a hidden reason behind it.
   - A used topic is fine; a used angle is not. Before writing, name our angle and who it speaks to (curious and
     explaining, or talking to one exact person). Rules and the mute test: references/workflow/scene-craft.md "Make it ours".
   - Title: a few words that open a question the viewer needs answered ("Why ...", "How a ..."). Never reuse another
     channel's title, and never pair a borrowed title with a borrowed frame layout.
   - Check the style channel (and its rivals) never told this story. The first bridge topic (time slows in danger) was dropped because one of the 20 reference shorts already had it at 5.7 M views.
2. **Script** (~3.7 words/s, 55-70 s). Beat formula from the bridge short:
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
3. **Voice.** Picture first, final voice last. Scratch voice (free) for timing: `say -v Daniel -r 150 -f script.txt -o v.aiff`, convert to wav, then word times with
   `mlx_whisper` (large-v3-turbo, `--word-timestamps True`) into `words.json` (frame = s x 30). Kokoro also works.
   - Put them in the project's `voice/` folder and copy the wav to `public/voice.wav`.
   - Hand-fix the word timings. Everything is timed to words.json, so keep a `W`/`EV` table of key word frames per scene.
   - The FINAL voice comes last (see "Picture first, voice last" above). ElevenLabs eleven_v4 rejects prompts over 5,000 characters: split the
     script at a scene break, voice the parts, join them, and get word times from eleven_scribe_v1 (free).
4. **Shot plan** in `story.ts`: copy `templates/engine/` (the current engine every film since 2026-11-13 is built on: owner modules per set, the fixed crew, front, 3/4 and side card views, the draft and QA scripts) into a new project, or sandbox the newest finished project. `templates/bridge/` is the original bridge short's source: read it for the look values below. The engine also carries `sunWorld`, the sun-facing shadow twin, and look B (`pbr.ts`, the default; `{ look: { real: false } }` gives look A). Look B needs the scanned textures, models and Earth maps: link them into the new project with `ln -s ~/Sites/freelance/youtube/datacenters-long/public/pbr public/pbr` and the same for `public/nasa`. Without them it still renders, without scans, and logs "look B: N asset files missing".
   - `SHOTS`: id, a/b frames, light day/golden, crowd mode, `tau` story time.
   - `XFADE`: crossfades at place/time changes.
   - `FLASH_AT`: a white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
   - **Required gate (Faizal, 2026-11-18):** no stills, draft or final render until plan_lint exits 0. Write `plan.json` beside
     story.ts (example `templates/plan_example.json`), then run `node <skill>/templates/scripts/plan_lint.mjs src/videos/<name>`
     from the project root. Exit 1 on a FAIL: fix the plan or the shots, or tag the word `skip: why`. Re-run after shot changes.
     - 1 NAMED, 2 SENT: named things on screen at their word; every sentence shows one of them.
     - 3 REST, 4 FACE: camera at rest on named words; a face by 1.5 s, no 6 s gap. Reports only, never a block.
     - 7 SAME: no more than 3 shots in a row with the same subject and framing.
     - 8 PATH: the camera never flies through set geometry (built in node from the owners' sets).
     - 9 BODY: no set part through the visible part of a body (FAIL); no body seen through fence gaps, no face blocked (WARN).
     - 10 SAFE: no card over 60 deg to the lens, from a yaw or a steep camera (FAIL).
     - 11 SOUND: every action in plan.json "sound" has a cue within 3 f and every place shot sits on its ambience bed (FAIL);
       music at frame 0 or a whoosh (WARN). Run it again after `sfx_cues_<film>.py`.
     - 12 WORLD: every shot lists a moving world element in plan.json "alive" and every sound action names its fx card
       in "sound.fx" (FAIL; `skip: why` allowed). It reads the plan only: check the draft that each listed thing moves.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing; the sun is one fixed `sunWorld` direction per outdoor place (light-pass.md), camera-relative `az`/`el` only for rooms and old films.
6. **Characters.**
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library.
   - `cast.ts`: camera-facing billboards, crowds, effect cards, blinks, walk cycles. All billboards go on the `NOINK` layer.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
   - Or 3D toon characters (variant above): `bank/toon3d/` (`toon3d.ts` + `poses3d.ts` + `designs3d.ts`), mounted per `toon3d/toon3d.md`.
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound.** Free sources only (house rule "Sound every action", 2026-11-24). The bridge short's old synthesized pipeline is archived at `~/Social/_archive/2026-11-24/skills/cartoon-3d-short-unused/templates/audio/`.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md.
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
   - Pipeline, all in `templates/scripts/`: `sfx_fetch.py` (Freesound CC0; copies from the shared library `~/Sites/freelance/youtube/_sound-library/` first and adds every new download to it, so copy `sound_library.py` beside it; library README and CREDITS.txt there) and `fma_scout.py` (music) → `sfx_cues_example.py` copied as `scripts/sfx_cues_<film>.py` (a cue per action, an `amb_<place>` bed per place) → plan_lint 11 SOUND → `sfx_mix.py` (beds 26 dB under the voice, music 20 dB under, no ducking). Copy these from the template, never from an older project: older `sfx_mix.py` copies drop every `amb_*` bed.
9. **Look checks.** Run `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5`.
   - **Stop-frame check before EVERY full render (draft or final):** three stills per shot (start, middle, end frame) and look at each one. It catches a camera inside a wall, props blocking faces and empty frames before a render costs minutes. (Higgsfield workflow, 2026-11-15.)
   - Set `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `python scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Send them to an Opus max verifier: 1-3 images, a ≤200-word verdict.
10. **Final render.**
    - `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333`
    - Mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets.
    - Fix anything it finds. QA does NOT catch mount glitches (see Gotchas): check them separately.
    - **Glitch sweep.** Tile every crossfade window (xfade start -8 to +4) and every hard cut ±3 frames into a contact
      sheet and look at it. On a re-render, also diff every frame against the last good cut at 90x160 (mean abs diff
      > ~10 on a whole frame = glitch; a local content change stays < 8). Re-render bad frames as 2K PNG stills
      (`FMT=png node scripts/bridge-stills.mjs out/<name>/patch/p_ <frames> 1.3333333333333333`) and splice them in
      with `templates/engine/scripts/splice.py` (raw-frame pipe, x264 crf 16), then remux the audio.
    - **Deep Opus audit (never skip).** Every-6th-frame sheets with frame numbers burned in
      (`select=not(mod(n\,6)),drawtext=...,tile=8x5`) + SCRIPT.md + words.json to a fresh Opus max agent: score
      readability / staging / story match / render, numbered MUST/NICE defects with frames. Fix the MUSTs.
    - **Transcript check.** Speech-to-text on the final MIX (not the voice stem), diffed word by word against the
      script: proves every word survives the music and SFX. No ear check is possible here, so say so to the user.
    - **Sound-cue check.** Every SFX time in the audio script must match a frame where the picture does the thing
      (read cast.ts timings), and the sfx stem must show an onset at that frame.
11. **Deliver.** SendUserFile the final mp4 (a 1080x1920 ~24 MB copy too: phone/web viewers get files ≤ 30 MB only),
    update memory, write notes.

**Re-voicing without a re-render.** To swap narrators after picture lock, generate the new take with timestamps and
run `templates/scripts/fit.py` from the voice folder: it fits each script line of the new take onto the old take's line
spans (pitch-safe atempo, keep ratios ~0.8-1.2) and anchors the picture-locked hit words (KICKS/GAVEL-type cues) so
they land on the same frame. Then re-run the sound script and remux. Do not anchor a word whose segment would be
squeezed below ~0.8x.

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
These are the bridge short's look values (`templates/bridge/`). Carry them into a new film built on `templates/engine/`: the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`; the bridge used a camera-relative sun frozen per shot. New outdoor places set `sunWorld`, see light-pass.md):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): the bridge short used cInf px at 1080: hook/river CU 15-16, close-ups 12-14,
  MS 10-12, park 7, golden sway 5, wides/aerials 0. New films (Faizal 2026-11-24): close-ups 5-6, MS 2, wides 0, on chosen beats only. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726 (the bridge cast; new films use the fixed crew: brown ink and blush, `crew.ts`), eyes .26 W apart, no blush,
  14 expressions (the engine kit has 40); adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from Ricks Clips; see references/reports/)
- **World look B (the default), Ricks Clips from 11-15, day frames, measured 2026-11-24 (`~/Social/reports/research/2026-11-24-ricksclips-latest.md`):**
  - No ink lines on the world; card ink unchanged.
  - Day median luma ~.52-.54, shadow floor p5 ~.16. Saturation S50 ~.23, lit chroma C50 ~14 / C90 ~46, colourfulness M ~51
    (`color_gate.py`). Darks near neutral (dark a* ~+3, shadow b* ~+2), not rose and not violet-blue.
  - Sharp: lapVar ~1250, edge ~14 %, soft tiles ~18 % (`look_metrics.py` look B targets: >= 1200 wides, >= 14 %, <= 20 %).
  - Night and dark scenes are common (day share per Short 6-82 %); light changes with the story.
- The ink and colour values below are look A (painted, the 10-30 study). Depth, camera and character values apply to both looks.
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF only on chosen beats, about 7 % of frames (Ricks Clips re-measure; the 10-30 study read about 1/3), cInf CU 5-6 px, MS 2 px at 1080, focus on the eyes. Establishing and wide shots stay sharp (Faizal 2026-11-24).
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No eye highlights. Faces at brightness ~.93. (Ricks Clips faces have no blush; our fixed crew has it, Faizal 2026-11-24.)
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (how the bridge look was reached; reuse for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `references/reports/CONTEXT.md`. Reports are the source of truth for every agent after.
   - Download the ORIGINAL-language audio. YouTube served a German dub first: list formats with `yt-dlp -F` and pick the original track (e.g. `-f "bv*+ba[language^=en]"`) before transcribing.
   - Look at every frame at 30 fps (contact sheets of 60 frames = 2 s). Sampling a few frames misses the micro moves that make the style.
   - Cross-check the tools, and your own notes, against measured frames. Phase correlation called the camera still in ~80 % of frames. It moves in ~65 %: slow push-ins sit below its threshold. The "egg-shaped heads" note was also wrong: 38 measured heads were rounder than ours.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh Opus max agent: side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
   - **Hard fails** (any one fails the frame, whatever the scores): a face cut by the frame, a limb through a prop or another body, a prop that no visible hand holds, an empty background, a caption over a face (only in a film with burned-in captions).
   - **Keep the record:** each round's sheets and verdict in `out/<name>/_review/round_<n>/`, plus one `out/<name>/_review/scores.md` table (round × area). Fix the weakest area first. Done when every area is 8+ or Faizal says stop.
   - Only the verifier stills need full size; every other check stays at 0.5. (mr miro, 2026-11-23)
5. **Plateau rule.** If an area's score has not moved for 3 rounds, stop tweaking numbers: write in `scores.md` why the approach is stuck and what changes. Before the next render, do a director pass: put our characters and props beside the reference frames, list every object and detail they have that we don't, and fix all of it in one go. For faces stuck on "looks off", measure eye size, eye spacing and mouth height against a target face image instead of nudging. (mr miro, 2026-11-23)
6. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- **macOS render setup:** `source scripts/env.sh` (copied from `templates/engine/scripts/env.sh`) before stills or renders. Without `CHROME` set,
  bridge-stills.mjs dies with `spawn ... errno -88`. env.sh also points `REMOTION_TMP`/`TMPDIR` at a big folder.
- 404 errors for Kenney `.glb` files are harmless when the kit is not installed; bridge-stills filters them.
- Chrome "not connected" while Remotion renders: relaunch Chrome with its profile after the render.
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` (~1.3 GB) into the temp folder (`remotion-webpack-bundle-*`) and
  never deletes it. 60+ GB filled a system drive once and a render died with ENOSPC. Keep `REMOTION_TMP` on a big
  folder (env.sh). When a project is finished and nothing is rendering, ask before deleting its
  `remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders there.
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders run ~4 fps (≈10 min for 67 s). Stills at 0.5 take 3-8 s each after a ~40 s bundle.
- **Mount glitches.** With system Chrome + `--gl angle`, a full render shows 1-5 frames of tiled garbage or a flat
  wall texture whenever a shot's canvas mounts: at crossfade starts (often 3-8 f BEFORE the shot's first frame) and at
  hard cuts. Some are identical on every render (at mounts), others land at random mid-shot (one stink render had
  ~250). Recipe that worked: render twice (A, B); every frame where A and B differ, plus every frame in each dissolve
  window (shot start -14..+14) and each cut window (±4), gets a PNG still; splice the stills into A. Stills render
  clean. Then re-check the dissolve/cut windows on one contact sheet: an A/B diff cannot see glitches both renders share.
- **Shared light globals.** `TONE` / `CHAR` (shade.ts) are module globals. During a dissolve both layers run update()
  before either canvas draws, so the outgoing shot snaps to the incoming shot's light on its first frame (visible on
  day <-> golden dissolves). Re-apply each World's light in `scene.onBeforeRender` (World.applyTone).
- **Per-context GPU state (look B).** Each dissolve layer is its own canvas and WebGL context. A module-level cache of a
  GPU texture (the PMREM `envFor()` env map) built in the first context is empty in the second, so the incoming shot
  rendered ~35 % dark through every dissolve and snapped bright on its first solo frame (found 2026-11-14 on the
  data-centers film: all four reviewers flagged it). Cache GPU objects per renderer (`WeakMap<WebGLRenderer, ...>`).
  The `LAMPS` list in pbr.ts is shared too: re-apply `updateLamps()` from `applyTone()`. Check any dissolve by mean
  colour per frame: the last mix frame must sit within a few levels of the next frame.
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

- **Things the critic misread in the Pearl test (2026-11-24):** rows of small white rime spheres on a bed rim read
  as bread rolls (keep rime to a fine crust, radius ~1-2 cm); a fine high-contrast frost texture read as TV static
  (coarser repeat, lower contrast); a boxy orange sprinkler sled read as a bench (green plastic, smaller rime); a gapped
  board fence showed a character's legs as red stripes (close-board it; plan_lint 9 BODY now warns on this).
- **Water FX from a closed form:** an oscillating sprinkler throws perpendicular to its bar, so put the sled at the
  end of the bed with the bar across it, or the arcs land on the lawn. Drops are thin streaks along their velocity
  (cylinders, MeshBasic, opacity ~0.5, NOINK), one continuous string per nozzle, and they vanish when they reach the
  ice or bed surface instead of passing through it. Never white balls: they read as snow.
- **Hide, then pop:** a character who appears over a fence is staged below it and rises with an ease-out-back over
  ~8 frames (`gusDy` in pearl-test `scenes/pearl.ts`), timed after the camera clears the fence top. While hidden,
  plan_lint counts nothing (only visible bodies are checked).

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
- **A pour or gush drawn as a camera-facing card in front of its pipe reads as a block standing in front of it**
  (flat top cut mid-hole, no link to the lip; the user caught it on the outfall). Liquid that leaves a source must be
  3D and touch it: a level filling the mouth plus a tube/ribbon arcing from the lip into the water, with a scrolling
  flow texture; keep only the splash as a card. A yawed card near a tube also slices into it: test at the real camera.
- **Hand-at-face props** (cup, hanky) need a visible forearm to the hand and must clear the eyes (eyes at head
  centre, mouth +20u): a cup drawn at eye height read as an eye patch, a white rectangle over nose + mouth read as a
  surgical mask. Tip the cup at the lips; pinch a coloured, draped kerchief at the nose.
- Story props must show the line: "germs hiding in the drinking water" needs the germs IN the cup (draw them on the
  card's cup), not floating beside it; a burst around a pipe mouth needs its rays outside the rim (spokes inside read
  as a wagon wheel); a bathroom toilet needs bowl + seat + lid + cistern chain (a box + disc read as a drum).
- Aerial shots over coloured water: day fog greys it out at 30+ m height; thin the fog for those frames.
- A flat `MeshBasicMaterial` is not tone-mapped like lit cards: match its colour by sampling the rendered frame, not
  the hex of the card next to it.

## Background notes (dated)
Outside how-tos and tests that shaped the rules above; read when a rule's reason matters.
- How-to videos by other makers about the same reference: `references/outside/` (pointers in the intro above).
  Earlier: `22bcsjYrqQc_transcript.md` (2026-11-18): plan checks before render (to-do), browser-then-Blender polish (option).
  Their conflicts with our rules are listed there; our rules won when measured (2026-11-18).
  Also `ricksclips-skill-v1.1.md` (2026-11-18): the maker's full skill read as data; its checks 1-4 and 7 are built as `templates/scripts/plan_lint.mjs` (2026-11-18), a required gate before any render.
  Newest: `cb-v1.2-public.md` (2026-11-19), the maker's V1.2 from public sources only: a mocker in every story, hook-first gate, one flowing take per place, lean agent rules. Rules in house-rules "V1.2 lessons"; plan_lint check 4 (face by 1.5 s, no 6 s gap, a report) needs `"faces"` in plan.json.
  Also `~/Social/reports/research/2026-11-23-mrmiro-gta6-shorts.md` (2026-11-23): another maker's GTA-style how-to. Adopted: hard fails, score table, 8+ bar and the plateau rule (Look-match loop steps 4-5). Not adopted: burned-in captions.

- **Knox frames** (`references/looks/knox/`, 2026-11-24): measured World look B reference (diorama interiors, one colour temperature per scene, darker frames, 15-30 props, practical lights, gold 3D counters). Read its README and give the critic these frames for any real-render interior. Its "Test build" notes (2026-11-24) cover framing a room in 9:16, seating cards in chairs and the practical-light values.

- **Blender vs three.js (2026-11-24):** Two versions of the same Knox living room were built and scored by blind critics.
  - **Scores:** three.js won or tied every area (colour 6/5, textures 7/6, characters 5/4, composition 5/4, set density 7/6; lighting and depth 5/5). It had 0 hard fails against Blender's 3.
  - **Render time:** Blender Cycles takes about 30 s per frame on the M2 Pro, roughly 15 h per 60 s Short.
  - **Decision:** stay on three.js. Do not propose Blender again unless Faizal asks.
  - **What Blender did better:** warm practical light with real falloff, and the fire warming nearby cards and floor. A three.js port of that was started 2026-11-24 in `~/Sites/freelance/youtube/knox10-test`.
  - **Gotcha, if Blender is used anyway:** the GPU device is not saved in the .blend file. Without a `gpu.py` setup it falls back to CPU at about 150 s per frame.
  - Notes: `~/Sites/freelance/youtube/knox10-blender/NOTES.md`.
