# Gotchas and readability traps

Every fault here cost a render or a rejected shot once. Read "Gotchas" before the first render of a project and when
a render fails or glitches. Read "Readability traps" before you design any prop or stage any shot, and give the list
to the checker.

Contents: gotchas (render setup, disk, mount glitches, shared light and GPU state, things the critic misread, water
FX, hide then pop, motion and 3D characters), readability traps.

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
- **An ink hull only outlines a silhouette, and only when it is a closed shell (2026-11-26).** An open edge, a piece sitting on another and two pieces meeting get no line from the hull; an open shell throws a loose arc from behind. A spot check at a few angles missed all of it. Run `templates/engine/scripts/spin_check.py` (24 angles x 3 camera heights, every edge measured) after any change to a character, hat, hair or outfit. The fixes and their rules are in `toon3d.md` "The drawn-card look" and "The 360 check".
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

- **Stills cannot judge motion (2026-11-26).** A film test passed five stills while its walk ran about 6 times too
  fast, and its nod, talk and wave too. Before calling any moving shot good, cut 24 or more frames in a row from the
  draft clip onto one sheet and look at them:
  `ffmpeg -i draft.mp4 -vf "select='between(n,20,43)',scale=270:-1,tile=8x3" -frames:v 1 run.jpg`.
- **Cycle phases are turns, not radians.** `cycles3.walk(ph)` and every other cycle take 0..1 for one loop. Passing
  `* 2π` was the cause of the fault above. Drive a walk by distance, `cycles3.walk(dist / strideOf(ch), 1, ch)`, so
  the foot on the ground stays where it landed; a walk timed by the clock slides unless the root moves exactly one
  stride per cycle. Check with the sheet page `?p=walk` (it prints the foot slide).
- **3D toon characters in a set:** mount them with `mount3()` and call `ready()` each frame (`film3d.ts`), or they
  cast no shadow and float. A true side view has no face: turn the head about 50 degrees to the lens.
- **Soft close-ups (open fault, 2026-11-26):** with the AO pass on (the look B default) the lens blur softens whoever
  is in focus by about 2 px, cards too. Cause not found. Until it is, render a close-up with `post: { ao: false }`
  or with the lens off.
- **Re-run plan_lint after every shot edit,** a head turn included. The gate reads the plan and the shots as they
  are now, not as they were when it last passed.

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
