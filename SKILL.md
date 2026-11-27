---
name: cartoon-3d-short
description: Make a ~55-70 s vertical cartoon story short in the "2D characters in a colourful 3D world" style: flat ink-outlined cartoon characters (bean-head cards, the fixed crew, or 3D toon models that read as 2D) in a bright 3D world with depth-of-field backgrounds, gliding cameras, voice narration, free CC0 sound effects on every action, ambience beds and little-played CC BY music, rendered with three.js inside Remotion and matched to the Ricks Clips Shorts (youtube.com/@RicksClips3000, the primary reference). Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill". Also covers the fixed Bug in the Machine crew (sticker-ringed bean cards, "sticker style"), the 3D toon characters (toon3d, ricksDesign, wardrobe, poses, walk cycles) and any work on this skill's engine, look or checks.
---

# Cartoon 3D story short (Blender world + three.js characters, in Remotion)

A 55-70 s vertical story short: flat inked cartoon characters in a bright 3D world, with narration, music and a sound
on every action. The world renders in Blender EEVEE and the characters in three.js inside Remotion, all on your own machine. Proven on **The Bridge That
Fell for a Song** (67 s, 1080x1920, 30 fps).

This file holds what must always be in mind: the rules, the choices, the pipeline in one line per step, and where to
read next. The detail lives in `references/`. Read the file a row names **before** you do that kind of work: the
rules in it were each paid for with a failed render or a rejected shot.

## Where to read next

| Before you ... | Read |
|---|---|
| plan any film | `references/house-rules.md` (required): the character kit, acting and camera grammar, long form, look A and look B, world animation |
| start a pipeline step | that step in `references/pipeline.md` (same step numbers as below) |
| plan shots | `references/directing.md` first (what the shot is for, who the viewer watches), then `references/camera-moves.md`, `references/workflow/scene-craft.md` |
| design, dress or animate a 3D toon character | `references/characters-3d.md`, then `templates/engine/src/videos/bank/toon3d/toon3d.md` |
| use the fixed crew | `references/cast/README.md` |
| touch light, colour, ink, lens or texture | `references/workflow/look-flow.md`, then `references/look-values.md` ("Final look values", "Look targets") and `references/workflow/light-pass.md` |
| match a reference look with several agents | `references/look-match-loop.md` |
| render for the first time, or a render fails or glitches | `references/gotchas.md` "Gotchas" |
| design a prop or stage a shot | `references/gotchas.md` "Readability traps" |
| rebuild one reference Short as a private test | `references/remake.md`, `templates/remake/`; with the Blender world: `references/blender-world.md` "Remake test" |
| need the reason behind a rule, or two sources disagree | `references/sources.md` (sources, study material, "Background notes") |
| write the script | `references/STYLE_BIBLE.md` |

Folders: `references/reports/` holds the measured studies (numbers, not opinions), `references/looks/` the reference
frames (private study only), `references/outside/` other makers' workflows read as data, `templates/engine/` the
engine every new film copies, `templates/scripts/` the gates and the sound tools, `templates/bridge/` the first film's source.

## User rules

These apply to every film. They are the owner's standing decisions, so they win over any reference. First, the rules about the reference itself:
- Order when sources disagree: Faizal's own picks (sound every action, crew ink and blush, no burned-in captions, one hero set) > the newest Ricks Clips measurement > the 10-30 study > other channels (LostClips for the fable variant, Knox, xsw, workflow videos).
- Before a new film, check the channel's newest Shorts (`yt-dlp --flat-playlist -J <url>`) for any change in format or look.
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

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
- **Do not propose, unless asked:** another character style, the chibi and sticker designs (removed 2026-11-26, in git history), the old fable
  variant, Blender Cycles or Blender for the characters (the world in Blender EEVEE is the default, see below),
  voice-driven lip sync, or captions burned into the picture.

## Style variants
- **Blender world (default for new films since 2026-11-27, Faizal: "make Blender the default"):** the set is built by a
  Python script and rendered in Blender EEVEE; three.js renders the characters only; ffmpeg joins them per frame.
  Method, scripts and limits: `references/blender-world.md` + `templates/blender/`. Read it before the shot-plan step.
  Proven on two 10 s shots only (a cell, a road), at 540x960 with 3D toon characters. Not yet run: a whole film, full
  size, the flat bean cards. The pipeline steps below still describe the three.js world; where they clash, the
  Blender page wins for the world and the steps win for characters, camera, voice and sound. The three.js world code
  stays in the engine until one full Short is finished in Blender; a film may still ask for it.
- **World look B, the three.js real render (the default from 2026-11-24 to 2026-11-27; now on request, and the look target the Blender world aims at):** the world is a physically lit 3D
  render with no ink lines; the cards keep their ink. Ricks Clips switched to this on 11-15 (`~/Social/reports/research/2026-11-24-ricksclips-latest.md`).
  Engine: `pbr.ts`, on unless inputProps `{ look: { real: false } }`. Details: house-rules.md "World look B".
- **Look A, painted (on request):** the bridge short's painted world with ink lines, `{ look: { real: false } }`. The
  "Final look values" section and the look-A targets in `references/look-values.md` describe it.
- **Fixed crew (Bug in the Machine, 2026-11-24):** six recurring bean cards in the crew card look (brown ink, nose circle,
  blush, cream sticker ring; house-rules.md "Crew card look"), in `templates/engine/src/videos/bank/crew.ts`. The roster, 18-emotion sheet and limits are in
  `references/cast/README.md`. Use the crew for Bug in the Machine Shorts unless the story needs period costume.
- **3D toon characters (toon3d, on request):** real 3D models that read as 2D, with flat fill, one hard shadow step, an
  ink hull outline and a face drawn on the head. They turn to any angle and can sit, kneel, lie, fall and walk from any
  camera. `ricksDesign` is the standard and the only design in use: adults 3.5 heads tall, a capsule torso, ink-line
  limbs, a bold plum outline, with a wardrobe of outfits, hats, hair and 16 role presets. The narrator talks and the
  characters only act: never build voice-driven lip sync. The bean cards (`toon.ts`, crew) stay the default until the
  user says otherwise. The standard, its numbers and the decisions: `references/characters-3d.md`.
- The old "fable" variant (LostClips: nameless fable script, lamp-lit sets, whip-pan cutting, label cards) was folded into
  core on 2026-11-24: its built card look is the crew look above, and its caption spec is house-rules.md "Burned-in
  captions". The unbuilt rest is archived at `~/Social/_archive/2026-11-24/skills/cartoon-3d-short-unused/references/variants/fable.md`; use it only if Faizal asks for that style.

## Read before planning
- `references/house-rules.md`: required. The character kit, acting and camera grammar, long form, look A and look B, the V1.2 lessons, the texture pass, the life layer and world animation.
- **World and camera reference:** one hero set rebuilt in place as the story changes it, the time of day as the story arc, a low wide lens with big foreground objects. Summary and source in `references/sources.md` "World and camera reference"; read it at the shot-plan step with camera-moves.md.
- **Directing:** `references/directing.md` (2026-11-26): ten rules that come before the move. One intent line per shot, a reason for every move, staging before cutting, several framings in one take, where the eye sits at a cut, composing for the tall frame. Also how to steer the engine's life layer per shot (`arc`, `reframe`). Tested on one beat so far.
- **Camera moves:** `references/camera-moves.md` (2026-11-19): 27 moves picked by story beat, action type and a film-wide camera idea, plus the don'ts and the reference numbers. Read it at the shot-plan step.
- **Look flow (read before any look or texture work):** references/workflow/look-flow.md. The order is: hero object alone -> materials -> set -> camera check -> light -> post -> separate checker. Gate each object with templates/scripts/crop_gate.py against a reference crop. Never tune the whole frame by eye. Light: references/workflow/light-pass.md and templates/scripts/light_gate.py. Colour (bright like Ricks Clips): light-pass.md "Colour pass" and templates/scripts/color_gate.py. Places, staging and acting: references/workflow/scene-craft.md.

## Pipeline

One line per step. Read the full step in `references/pipeline.md` before starting it.

1. **Topic and facts.** One surprising true story with a physical cause and effect. Facts with their sources go at the top of `SCRIPT.md`. Check the reference channel and its rivals never told it.
2. **Script.** About 3.7 words a second, 55-70 s, on the beat formula: hook, setting, action, snap, deadpan double line, explanation, consequence, callback twist.
3. **Voice.** A free scratch voice and its word times (`words.json`) drive all timing. The paid final voice comes last, after the picture is approved and the user says yes to the credits.
4. **Shot plan.** Copy `templates/engine/` into a new project and write `story.ts` and `plan.json`. Give every shot an `intent` line and the film a `camera_idea` in `plan.json` before picking moves (`references/directing.md`; plan_lint check 13 reports what is missing).
   - **Gate:** `node <skill>/templates/scripts/plan_lint.mjs src/videos/<name>` must exit 0 before any stills, draft or final render, and again after every shot edit.
   - **Camera keys by subject:** frame a character with `frame(subjects, size, opts)` (`kit.ts`; sizes and options in `references/camera-moves.md` "Frame by subject and size") instead of typing `pos` and `look`, and list each shot's subjects in `plan.json` "frame" so plan_lint 14 FRAME fails on a head cut by the frame edge (`references/directing.md`).
   - **Look B assets are not in this repo.** Look B needs scanned textures, models and Earth maps: link your own copy to `public/pbr` and `public/nasa` (the author's: `ln -s ~/Sites/freelance/youtube/datacenters-long/public/pbr public/pbr`). Without them it still renders, without scans, and logs "look B: N asset files missing".
5. **World.** Lights, shading, sets, painted textures, sky and fog, one fixed sun direction per outdoor place.
6. **Characters.** Flat cards (`toon.ts`, `cast.ts`, `crew.ts`), or 3D toon characters mounted per `toon3d.md`.
7. **Post.** Ink, lens blur, bloom, tone map, grade. Every pixel-sized value scales with output height / 1920.
8. **Sound.** Free sources only. Lock the picture's timing first, and copy the sound scripts from the template, never from an older project.
9. **Look checks.**
   - **Stop-frame check before every full render:** three stills per shot (start, middle, end), each one looked at.
   - **Motion check on frame runs:** stills cannot show speed or sliding. For every walk, cycle or keyed action, cut 24 or more frames in a row from the draft clip onto one sheet and look at them. (Five stills once passed a walk that ran 6 times too fast.)
   - Side-by-sides against reference frames go to a fresh verifier.
10. **Final render.** 2K (1440x2560, `--scale 1.3333`), mux the audio, then the QA script, the glitch sweep, the deep audit (never skip), the transcript check and the sound-cue check.
11. **Deliver.** Send the final file and a copy under 30 MB, upload the closed captions, write the notes.

## Gotchas

The full lists are in `references/gotchas.md` ("Gotchas" and "Readability traps the verifier caught"). The ones that bite first:
- `source scripts/env.sh` before any still or render, or the stills script dies with `spawn ... errno -88`.
- Keep `REMOTION_TMP` on a big drive: every bundle copies `public/` (about 1.3 GB) and never deletes it.
- A full render can show 1-5 garbage frames where a shot mounts. QA does not catch them: run the glitch sweep.
- Cycle phases are turns (0..1 = one loop), never radians. Times 2 pi runs a loop about 6 times too fast.
- 3D toon characters need `mount3()` and `ready()` (`film3d.ts`), or they cast no shadow and float.

## Reporting

Say what was checked and what was not. No ear check is possible here, so say that the sound was checked by transcript
and by cue times only. Label measured numbers as measured and anything else as not verified.
