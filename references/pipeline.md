# Pipeline, step by step

The full text of each pipeline step. `SKILL.md` lists the steps in one line each: read the matching step here before
you start it. Step numbers are the same in both files, so "Pipeline step 4" means step 4 below.

Contents: 1 topic and facts, 2 script, 3 voice, 4 shot plan and the plan_lint gate, 5 world, 6 characters, 7 post,
8 sound, 9 look checks, 10 final render and QA, 11 deliver, re-voicing without a re-render.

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
   - The FINAL voice comes last (see "Picture first, voice last" in SKILL.md "User rules"). ElevenLabs eleven_v4 rejects prompts over 5,000 characters: split the
     script at a scene break, voice the parts, join them, and get word times from eleven_scribe_v1 (free).
4. **Shot plan** in `story.ts`: copy `templates/engine/` (the current engine every film since 2026-11-13 is built on: owner modules per set, the fixed crew, front, 3/4 and side card views, the draft and QA scripts) into a new project, or sandbox the newest finished project. `templates/bridge/` is the original bridge short's source: read it for the look values in `references/look-values.md`. The engine also carries `sunWorld`, the sun-facing shadow twin, and look B (`pbr.ts`, the default; `{ look: { real: false } }` gives look A). Look B needs the scanned textures, models and Earth maps: link them into the new project with `ln -s ~/Sites/freelance/youtube/datacenters-long/public/pbr public/pbr` and the same for `public/nasa`. Without them it still renders, without scans, and logs "look B: N asset files missing".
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
     - 13 DIRECT: every shot has an "intent" line in plan.json (the one thing the viewer must get, 20 words or fewer)
       and the film a "camera_idea". A report only, never a block. Rules: `references/directing.md`.
   - **Life layer:** `story.ts` adds a slow orbit and one reframe to every shot. Per shot: `arc: 0` locks it off,
     `reframe: <frame>` centres the reframe on a beat, `reframe: false` turns it off (`references/directing.md`).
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
   - Or 3D toon characters (SKILL.md "Style variants", `references/characters-3d.md`): `bank/toon3d/` (`toon3d.ts` + `poses3d.ts` + `designs3d.ts`), mounted per `toon3d/toon3d.md`.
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
    - Fix anything it finds. QA does NOT catch mount glitches (see `references/gotchas.md` "Mount glitches"): check them separately.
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
