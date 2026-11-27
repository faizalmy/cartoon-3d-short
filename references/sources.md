# Sources, study material and dated notes

Where the look and the rules came from. Read this when a rule's reason matters, when two sources disagree, or before
studying a reference again. Nothing here is a step to follow: the steps are in `SKILL.md` and `references/pipeline.md`.

Paths that start with `~/Social/` or `~/Sites/` are the author's own folders. They are background reading; the skill
works without them.

Contents: the proven example, the primary reference, extra references, the world and camera reference, background notes (dated).

## The proven example
Proven example: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound of the bridge short: the folder was not kept; its synthesized sound code is archived (`~/Social/_archive/2026-11-24/skills/cartoon-3d-short-unused/templates/audio/`).
- Style research: `references/`.

## The primary reference
**Primary reference: Ricks Clips** (https://www.youtube.com/@RicksClips3000/shorts, Faizal 2026-11-24).
- `references/STYLE_BIBLE.md`, `references/reports/*.md` and `references/looks/frames|sheets/` measure its 20 newest Shorts as of 2026-10-30 (the video ids match the channel).
- Newer re-measures of the same channel: `~/Social/reports/research/2026-11-13-ricksclips-research.md` (format, hooks), `2026-11-13-ricksclips-brightness.md`, `2026-11-15-ricksclips-character-compare.md`, `references/reports/2026-11-14-ricksclips-music-sfx.md`, and `2026-11-24-ricksclips-style-channels.md` (who else makes this look).

The order when sources disagree, and the private-study rules, are in `SKILL.md` "User rules".

## Extra references (same private-study rules)
- Base workflow lessons: watch at 30 fps, measure instead of judging, few hard cuts with ~23 f glides, light follows the story, violet shadows and no pure black, painted textures, check stills before rendering, split agents by owned files.
- `references/outside/higgsfield-sanjii-workflow.md`: the Higgsfield blog version of this workflow (2026-11-11). It generates the characters, textures, props, background, voice and music in Higgsfield, and Claude builds the scene in code. Its "new here" list is options; its "conflicts" list says where our rules win.
- `references/outside/Lq6LL0zBb1w_transcript.md`: a second workflow video (2026-11-13). Its six look fixes are already in this skill. New lessons (free Kokoro scratch voice, Short plus long from one build, fresh chat per video) live in `shorts-remake`.
- `references/outside/22bcsjYrqQc_transcript.md`: a third workflow video (2026-11-18), Claude + Blender. New: checks on the plan before any render (only 3 of ~42 named; not built), say the key word while the camera lands, light turns with the story, one feeling per line, browser-then-Blender polish as an option. Its "characters freeze, no blinks while talking, key word on a still camera" claims were measured false on 7 reference shorts (2026-11-18), but their written skill turned out narrower (blinks kept, camera creeps on the word) and agrees with ours: our blinks, idle moves and creeping holds stay.
- `references/outside/ricksclips-skill-v1.1.md`: the same maker's full skill files, read 2026-11-18. Source of the plan_lint check list (named noun on screen within 0.5 s, camera resting on key nouns, first face by 1.5 s, framing bands), the 3/4 card view, and the lean one-gate pipeline. Checks 1-4 and 7 built as `templates/scripts/plan_lint.mjs` (1-3 and 7 on 2026-11-18, 4 on 2026-11-19; required gate: see User rules).
- `references/outside/cb-v1.2-public.md`: the same maker's V1.2 (2026-11-19), from his public sales post and five YouTube how-tos (transcripts beside it), not the paid files. Its adopted lessons are the "V1.2 lessons" section of house-rules.md; its not-built checks and conflicts are listed there.
- `references/remake.md` + `templates/remake/`: rebuilding one reference Short shot for shot as a private test of this skill (first run 2026-11-24). Calibration, the frozen scorecard, reading the reference (transitions, words, captions, beats), the camera solve, per-word voice fit, per-shot grade fit, chunked drafts and the checklist (`check.py`). Several engine fixes in this skill came from it.
- `references/looks/vs1z/`: a Ricks Clips Short the workflow video names (VS1Z_Q-Klt8). 24 frames (`VS1Z_Q-Klt8_frames/`) and a contact sheet. It shows a painterly castle-town variant: thin outlines, dense painted detail, light changing per beat.

## World and camera reference
- **World and camera reference (2026-11-24, Faizal's pick):** `~/Social/reports/research/2026-11-24-xsw-style.md`, a 2M-view Short. One hero set rebuilt in place as the story changes it; the time of day as the story arc (noon problem, golden fix, sunset end); low wide lens with big foreground objects; top-down for layout changes; a table-model insert for the plan; numbers on in-world boards. Read it at the shot-plan step with camera-moves.md. Its light lessons from the Pearl test (low sun `term`, side-front sun on facades, glossy flares from the env sun, warm only where the sun hits) are in `references/workflow/light-pass.md` "Golden low sun"; check colour with `templates/scripts/warm_cool.py`.
- **Directing references (2026-11-26):** nine public video essays on film directing, read for what a director decides
  before a camera move (the intent of a shot, steering the eye without a cut, the long take, movement and the cut,
  gags and the frame edge, the tall frame). Rules, links and our one test shot: `references/directing.md`. Full
  research notes, the reading order and the leads not yet read: `~/Social/reports/research/2026-11-26-camera-direction.md`.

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
  - **2026-11-26, Faizal asked:** the world rendered in Blender EEVEE with our three.js characters on top. One 10 s test shot works; method, numbers and limits in `references/blender-world.md`. Still a test, not the default.
  - **2026-11-27, Faizal: "make Blender the default".** The Blender EEVEE world is the default for new films (SKILL.md "Style variants").
  - **2026-11-27, Faizal: "get code and characters from the kit if improvements".** Tried: the kit's flat characters over our Blender world on four remake frames, beside ours (`~/Social/reports/research/2026-11-27-animated-shorts-kit.md` "Trial"). Result: the kit's rig is not an improvement (cards cannot turn, climb or lie down); what read better was three things: every face paper white (ours draws tan skins from the seed), the face staying white in shade, and a line 1.7x ours (about 7.3 % of the head width, above our own reference measure of 4.3 %, judged at 540 px without anti-aliasing). `ricksDesign` with those three closed most of the gap. Faizal then said "Yes, change default": `ricksDesign` now has white skin for every role unless the role sets one, a face shade of [0.985, 0.975, 0.995] and `ink: 0.046` (`designs3d.ts`; the new pass matches the approved trial pass). Taken into plan_lint 14: the headroom and feet warnings. Not built: the 40 % speed peak (not verified either way: our rough frame-difference measure on 10 reference Shorts cannot tell 40 % from 50 %, so `glide` is unchanged); no kit code or characters are in this repo.
  - **2026-11-27, Faizal: "Yes, build gaze".** `lookAt`, `restGaze`, `autoGaze` in `toon3d/acting3d.ts` (characters-3d.md "Gaze"). Still not built from the kit report: face tint share (see the line above), shadow area.
  - **2026-11-27, Faizal: "Yes, build them"** (after the outside animated-shorts kit was read, `~/Social/reports/research/2026-11-27-animated-shorts-kit.md`). Built from its ideas, in our own code and numbers: `frame()` in `kit.ts` (camera by subject and shot size) and plan_lint check 14 FRAME (head cut by the frame edge). Not built: its hidden-subject check (plan_lint cannot see the Blender world), gaze, move shape.
  - **2026-11-27, Faizal: "remove old. use blender".** Done for the outdoor test shot (the three.js room is out of its set file). The three.js world code in the engine template is untouched until he says to remove that too.
  - **What Blender did better:** warm practical light with real falloff, and the fire warming nearby cards and floor. A three.js port of that was started 2026-11-24 in `~/Sites/freelance/youtube/knox10-test`.
  - **Gotcha, if Blender is used anyway:** the GPU device is not saved in the .blend file. Without a `gpu.py` setup it falls back to CPU at about 150 s per frame.
  - Notes: `~/Sites/freelance/youtube/knox10-blender/NOTES.md`.
