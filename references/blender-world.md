# Blender world: the set in EEVEE, our characters on top (default for new films since 2026-11-27)

Faizal's ask (2026-11-26): "world only in blender", rendered with EEVEE. The set is built and rendered in Blender; the
3D toon characters, the faces, the camera plan and every check stay in the three.js engine. The two pictures are joined
per frame. **State: the default world for new films** (Faizal, 2026-11-27: "make Blender the default"). Proven on two 10 s shots
only; the "Not done" list at the end is what a first full film must still prove. The three.js world stays in the engine
until that film is finished.

Read this before the shot-plan step of any new film. Files: `templates/blender/`.

## How it works

1. **Camera out.** `node scripts/cam_export.mjs <first> <end> [room]` writes `blender/cam.json`: pos, look and fov per
   frame, in metres from the room origin. It reads `camAt`, so the life layer's orbit is in it.
2. **World in Blender.** A Python build script (`cell_example.py`) makes the set, keys the camera from `cam.json` and
   renders EEVEE frames. Film (x right, y up, z to the camera) maps to Blender (x, -z, y). Set the camera to
   `sensor_fit = "VERTICAL"` and `angle_y = fov`: the film's fov is vertical.
3. **Characters alone.** Mark each character group `userData.keep = true` in the owner's build, then render the film
   twice with `--props '{"matte":"#000000", ...}'` and `"#ffffff"` (PNG sequence, post passes off: ao, ink, lens,
   bloom, grade, crisp). Everything not kept is hidden, the sky and ground too.
4. **Join.** `bash hybrid_join.sh <blender frames> <black pass> <white pass> <first film frame> out.mp4`. The alpha is
   the difference of the two passes, so soft ink edges stay soft. White comes out of the tone map as 240, not 255: the
   script scales for it.

Run Blender by full path (`/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P ...`): two
versions are installed. Built on Blender 5.2.1.

## Check the two line up first

Before building a set, draw a 1 m cube at the room origin in both renderers (`REG=1` in the example script, a
`THREE.LineSegments` box in the owner) and overlay three stills: first, middle, last frame. In the test the cubes sat
on each other across the whole move. Do this again for every new room origin.

## Measured (M2 Pro, 540x960, 16 samples)

| Pass | Time |
|---|---|
| EEVEE world, 300 frames | 196 to 278 s (0.65 to 0.93 s a frame) |
| Characters, two passes of 300 frames | about 52 s |
| A 60 s Short at this size | about 25 to 35 min (full size not timed) |

Cycles took about 30 s a frame on the Knox room; EEVEE at 1080x1920 took 3.9 s there.

## What Blender gives

- Light that falls off and bounces: a lamp or a glowing pit lights the floor, the bed and the walls with no extra work.
- Soft shadows from area lights, and a sun patch with the window bars in it.
- Real geometry is cheap to cut: the pit is a boolean hole in the floor slab, with a concrete rim and dirt walls.

## What it costs

- **The character is not lit by the room.** The join script can tint the character from a frame on (a warm tint when
  the pit glows), which is a cheat, not light. Tint mids and highs only: a shadow tint lifts the black backdrop and
  colours the whole frame.
- **Shadows need stand-ins.** Spheres and rods where the character stands, `visible_camera = False`, cast the floor
  shadow. Key them when the pose changes a lot (a crouch).
- **Nothing passes in front of a character yet.** The join has no depth test. Keep set pieces behind the characters,
  or add a Blender depth pass first.
- **plan_lint checks 8 PATH and 9 BODY do not see a Blender set.** Check camera-in-wall and set-through-body on stills.
- **EEVEE's haze did not make a sun beam.** Draw the beam: a prism from the window along the light direction, an
  emission and transparent mix (about 0.3), `surface_render_method = "BLENDED"`, backface culling on so only one
  layer shows, `visible_shadow = False`.
- **Two files for one shot.** A change of staging means editing the film and the Blender script, then re-exporting the camera.

## Matching a reference look (what worked)

- **Measure colours, do not judge them.** Sample the reference frame (wall, band, floor, furniture) and our render at
  the same surfaces, then move the albedo. First pass by eye was far off: blue too strong, floor too pink.
- **Exposure first.** With soft area lights and a world fill the first render was about 1.3 stops over. Fix
  `view_settings.exposure` before touching colours. View transform: Khronos PBR Neutral (AgX washes toon colours out).
- **A wide lens close to the corner** (fov 62, camera above head height looking down) gives the leaning walls of the reference.
- **Wide hats hide the face from that camera.** Use a hatless character for high cameras (`references/directing.md`).
- **Block walls** are a brick texture on world position with soft joints; **floor wear** is a stretched noise that
  darkens the paint in streaks. Both are in `cell_example.py` (`mat(..., blocks=, scuff=)`).

## Outdoors: a road, grass and a tree (second test, 2026-11-26)

One 10 s shot: a farmer walks through tall grass to a tree by a road, the camera goes from a close-up to an aerial
and back. Script: `templates/blender/road_example.py`. What the indoor test did not need:

- **Foreground pass (things in front of the character).** Grass in front of the legs and the tree crown seen from
  above must cover the character. Render the Blender scene a second time with `FG=1`: transparent film, RGBA, and
  the camera's far clip keyed every frame to the character's depth along the view axis minus 0.22 m. That pass holds
  only what is nearer than the character; the join lays it on top (`FG=<dir> hybrid_join.sh ...`).
  `cam_export.mjs` writes the depth: `CHR=<cast key> CHR_FROM=scenes/<set>.ts` adds `chr` (x, z) and `depth` per
  frame. The set file must export `at(key, frame, dy)` returning the character's world position (the template's
  `example_set.ts` does). One character only; two at different depths would need a pass each.
  Run order: export the camera with `CHR`, world pass, `FG=1` pass, the two character passes, join with `FG=`.
- **Shadow stand-ins follow the walk.** The same `chr` values key the hidden head, hat and body proxies, so the
  character's shadow moves over the grass. Drop them when the character sits (`SIT`).
- **Grass and leaves are one mesh each, built with numpy.** A blade is two quads (six points), a leaf is one quad;
  `mesh.vertices.add` + `foreach_set`. About 300,000 blades and 140,000 leaves build in seconds and render at the
  speed below. UV v runs root to tip for a dark-to-light ramp, UV u is a random tint per blade.
- **A crown made of round blobs reads as broccoli.** Scatter five smaller leaf clumps around each blob, fill each
  clump through its depth (not only its shell), keep the dark core spheres small (0.36 of the blob) and use long
  narrow leaf quads. Square leaf quads of 0.1 m and up read as confetti.
- **Distance haze is in the ground materials.** EEVEE world haze gave nothing usable. Mix the base colour toward the
  horizon colour by camera distance (`fade()`: Camera Data View Distance into a Map Range).
- **Sky and exposure outdoors.** A plain two-colour ramp on the world, strength 2.2, exposure -0.5, sun 5.0. The
  render comes out brighter than the world colour you type (about 1.5 to 1.9 times here, not the same per channel):
  type a darker colour as a first guess, render one frame, sample, correct. Zenith measured on the reference `5a86bd`, ours after the fix `648abc`.
- **The white level of the matte is still 240 outdoors** (measured again on the white pass). `hybrid_join.sh` takes
  `WHITE=` in case a project's tone map differs: measure one corner pixel, do not assume.
- **World motion** in the shot: clouds drift, the crown sways, a van passes. The grass does not sway yet.
- **Measured** (540x960, 16 samples, M2 Pro, from the render logs): world pass 300 frames in 3 min 21 s (0.67 s a
  frame) while the character render ran beside it; foreground pass 300 frames in 1 min 47 s (0.36 s a frame) alone.
- **Final colours, ours against the reference:** sky top `638abc` / `5a86bd`, horizon `d2d7de` / `cfd1d4`, lit grass
  `a1c541` / `9ec94c`, tan field `d4b562` / `c8ac57`, lit asphalt `818284` / about `8a8a90`.
- **Remove the old three.js room from a Blender-world set** (Faizal, 2026-11-27: "remove old. use blender"). The
  set file then mounts the characters only. Left in, plan_lint check 8 PATH failed (the aerial camera "crossed" a
  room the hybrid never draws); removed, it passes. Check 8 cannot see the Blender set: look at stills for a lens
  inside the tree or the ground.
- **Acting, second pass (2026-11-27, Faizal: "still not same character animation").** Read frame by frame, the
  reference character changes pose in 2 to 4 frames, then holds 7 to 25 frames, bends the whole torso 30 to 45
  degrees, and is thrown or drops in about 10 frames. Our first pass eased every change over 8 to 14 frames and
  stayed upright, so it read as floating. The rework: every change is a 3-frame snap (`s01((l - a) / 3)`), yaw
  turns snap the same way, a small squash on each hit, a trudge with lean 32, and one real travel (a run to the
  tree) so the character stays in the wide frame. Still short of the reference: no props in the hands, no dust or
  hit cards, and a bent-over walk hides the face under a wide hat.
- **The dark lower trunk is the crown's own shadow** (checked by rendering without leaves), not a mesh fault.
- **Weak points, by the maker's eye against the reference:** our clouds are flat discs (theirs are tall with grey
  bases), there is no sun glow in the sky, the bark is a plain colour, and the character leaves the frame for about
  2 s in the wide road framing.

## Acting against the reference, checked at 30 fps (third pass, 2026-11-27)

Faizal: "did you check it frame by frame?" The second pass had been checked at 4 frames a second, which hides motion.
Rule: **cut our clip and the reference into 30 fps runs of the same length, cropped on the character, and read them
side by side before saying the acting matches.** What that and the reference's transcript showed:

- **Every move acts out a narrated word and lands 0 to 3 frames before it.** In the reference "plant" is at 0.30 s
  and the bend lands at 0.27 s; "a tree" at 0.58 s, the look up at 0.55 s. A clip with no line has nothing to time
  to. Write our own line first, make the free scratch voice, take the word frames, then key every pose and every
  camera landing to a word (the `W` comment in the walker's code).
- **The body bends far (40 to 55 degrees) but the head stays level**, so the face reads. In our engine the head
  takes only 65 % of `nod`, so a level head needs `nod = -lean / 0.65`.
- **`perform()` overwrites the pose's head angles.** `layer3(pose, perform(...))` threw away every `nod` in the
  body poses, which is why they looked weak. Put the pose's own nod on again after it: `layer3(p, perform(...), { nod: p.nod })`.
- **Stage a bend in 3/4 view** (yaw about 55 to the lens). Facing the lens, a forward bend foreshortens to nothing.
- **A change takes 3 to 4 frames, then keeps going.** After the snap the reference pose drifts on for 10 to 16
  frames (rocks back, settles). A snap followed by a frozen hold reads as dead: `lean: -10 - 12 * k(107, 16)`.
- **The face changes two to four times inside one held pose**, and the eyes look at the thing (`eyes.gaze`).
- **Tall grass hides the legs**, and a walk with no legs reads as gliding. Cut a trodden path where the character
  walks (blade height x 0.2 in `grass()`); keep tall grass for the foreground and the resting spot.
- **Still short of the reference after this pass:** the character is about a quarter of the frame height where
  theirs is nearly half; the cheer is seen from behind and barely moves; the run happens tiny in the wide shot;
  the hat does not react; no prop in the hands, no dust.

## Remake test: a reference's first 10 s, beat for beat (2026-11-27, private)

Faizal: "replicate to test your skill". An own story in the same look does not test the skill: there is nothing to
hold our frames against. For a test, rebuild the reference's own beats with our character model, privately
(`references/remake.md` rules: never published, never sent on). Files stay in the test project and the research
folder's `private/`, not in this skill.

- **Method that worked:** read the beats off the reference at 30 fps and write them as a frame list (bend 7, tree
  bursts 17, thrown 22 to 34, van hits 108, stands 135 to 148). Key the poses, the world events and the camera
  landings to those frames. Then stack reference and ours frame for frame (`hstack`) and tile the pairs.
- **World events are keyed in the Blender script** on the same frame numbers as the film: the tree grows by
  scaling one parent empty (height first, width 4 frames later, a small overshoot), the van swerves on location
  and rotation keys, a wheel and loose bits fly on keys. The character's throw and sit are in the film.
- **A wheel reads as a wheel only face-on.** Edge-on to the lens it is a black slab: turn its axle toward the
  camera and give it a hub in another colour.
- **Short grass where the action is.** The reference keeps the acting spot mown and the tall grass in front.
- **Disk:** every pass of 300 PNG frames is 100 to 240 MB. Delete old pass folders between runs; a full disk
  stopped one render here.
- **Second pass added** a seed that drops into the hole, dust puffs at the burst, the landing and the crash, hair
  that lifts on the shock, a wider opening frame and an aerial that shows the horizon.
- **Still different:** no cap to lift off the head (our role is hatless), no leaf burst, simpler clouds and crown.
- **The scripts are kept as templates**: `templates/remake/blender_remake_example.py` and `blender_remake_staging.ts.txt`; the checklist is `references/remake.md` section 7.
- **Extended to 20 s the same day** (seconds 10 to 20: five beats, three more characters, night, a truck): what that
  added is in `references/remake.md` "Longer remakes". New tools: `templates/blender/hybrid_still.sh` (composite stills
  for a list of frames) and `hybrid_join.sh NIGHT="<from> <to>"` (dim the characters while the world is dark).

## Not done

- No same-set three.js version was built, so "Blender looks better" is not shown by this test. The reference frame
  itself shows nothing that needs Blender: its edge is set detail and camera.
- Only the maker judged the result. No critic, no viewer.
- Full-size render time, depth of field and motion blur in the join are untested, indoors and outdoors.
- Untested with the flat bean cards. The character is not lit by the Blender world (one shared sun vector only).
- No three.js version of the road was built either. Motion was judged on frame runs by the maker only.
