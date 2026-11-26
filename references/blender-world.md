# Blender world: the set in EEVEE, our characters on top (test, 2026-11-26)

Faizal's ask (2026-11-26): "world only in blender", rendered with EEVEE. The set is built and rendered in Blender; the
3D toon characters, the faces, the camera plan and every check stay in the three.js engine. The two pictures are joined
per frame. **State: a working test, not the default.** One 10 s shot was built this way. Look B in three.js stays the
default until Faizal picks.

Read this when a film (or a shot) should use a Blender-rendered world. Files: `templates/blender/`.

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

## Not done

- No same-set three.js version was built, so "Blender looks better" is not shown by this test. The reference frame
  itself shows nothing that needs Blender: its edge is set detail and camera.
- Only the maker judged the result. No critic, no viewer.
- Full-size render time, depth of field and motion blur in the join are untested.
