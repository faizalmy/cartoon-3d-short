# Look-match loop

How to match a reference look with several agents: measure, sandbox per owner, merge, verify, repeat. Read this
before any "make it look like X" pass, and before you split look work between agents.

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
