# Knox frames: World look B reference (private study, 2026-11-24)

Frames from 3 Shorts on one channel, for study only. Never upload, publish or send them. Never copy their scripts, characters or shots. The videos were not kept.
- `b_*`: "What If Humans Aged Backwards?" (980k views) and "The Difference Between Rich And Poor". Flat bean-head cards in real-render diorama sets (World look B).
- `a_*`: an Alexander-in-the-desert Short. Ink-lined, paper-cut desert, close to the painted look A.

The source video is 720p, so lapVar and edge read low next to our 1080p stills. Compare brightness and colour 1:1, but treat sharpness only as a floor.

## Measured (`templates/scripts/look_metrics.py references/looks/knox/*.jpg`)
| Set | Mean | Floor | Warm / blue |
|---|---|---|---|
| Home interiors (living, dusk, bank, oven, classroom, close-up) | 31-49 % | 7-29 % | 85-100 % warm |
| Night exterior, hospital | 42-62 % | 11-36 % | 85-90 % blue |
| Day office, rain street | 47-51 % | 15-18 % | about half and half |
| Golden street, café, autumn house | 32-49 % | 11-28 % | 56-96 % warm |
| Desert (look A) | 49-59 % | 9-12 % | 94-98 % warm |

Our GTA test day shots (2026-11-23) measured mean 61-69 %, floor 36-48 %. They are washed out next to this.

## What makes the look (from the frames)
1. **One colour temperature per scene.** A frame is almost all warm (home, golden) or almost all blue (night, hospital). Only day exteriors mix the two. The temperature changes with the story beat: night is blue, home is warm, work is daylight.
2. **Darker than we think.** Interior mean is 31-49 % with real dark corners (floor 7-29 %). We match the darker interior but keep corners light (Faizal 2026-11-24). The brightness comes from the lit sources, not from the whole frame.
3. **A closed diorama set, framed square-on.** The back wall fills the frame and the camera sits at chest height. The set has 15-30 readable props: a clock, wall frames, a lamp, a fireplace, a rug, plants, shelves. There is always a window or doorway showing an outside scene, so the season and time of day are told by the window.
4. **Visible practical lights:** fireplace, oven, lamps, window light. Each one lights its corner warmly, and that light is what gives the set depth.
5. **Staging.** 1-4 characters stand on the floor in the midground with faces at 35-55 % of the frame height. A hero close-up fills the frame width (`b_closeup`).
6. **Camera.** Held shots creep in or drift sideways slowly. Places change with a crossfade or a motion-blurred whip. The desert Short whips harder, with low wide angles and big prop inserts (`a_insert_prop`).
7. **Story devices.** Big extruded gold 3D numbers count the story (age 100 to 18). Thought bubbles hold icons. Inserts show a key prop (a stamp, a helmet of water). Rain and snow are particles.
8. **They burn in captions. We don't** (house rule; only a film that asks for them, such as the finance Shorts test, burns them).

## Test build: warm dusk living room (2026-11-24, `~/Sites/freelance/youtube/knox10-test`, `scenes/living*.ts`)
One 4 s shot, World look B, scored by two fresh blind critics. Round 1 → 2: colour 5→6, lighting 5→5, textures 4→7, characters 3→5, depth 6→5, composition 5→5, set density 7→7. Measured 32-34 % mean, 15-16 % floor, 93-94 % warm: inside the Knox range from the first full build.
What worked:
- `lam()` keys pick the surface class, so name materials by what they are (`...Wood`, `...Fab`, `brass_alu`). Scans: `wood_floor`, `red_brick_03`, `wood_table`, `granite_tile` via `surface(mat, id, { tint })`.
- Practicals as `bulb()` point lights (table lamp 3.2, floor lamp 3.5, pendant 4, fire 5.5 cd), plus glow spheres and emissive shades. That alone got the warm 93 % and the darker interior.
- A window is just a hole in the back wall with an `unlit()` painted street plane ~1.5 m behind it, plus falling snow points. Leave nothing behind the hole: a stray reveal plane hid the street in the first still.
- Grade for this look: sat ~0.9, ky black point 0.05, light vignette `[0.2, 0.3]`. The first grade (sat 1.2, vig 0.42) read as oversaturated orange with a dark top band.
Pitfalls:
- **Vertical frame vs room height.** A 9:16 frame wide enough for three characters (about 4 m at the back wall) is about 7 m tall, so the ceiling and bare floor eat the top and bottom. Fix with a taller room (3.3 m) full to the top (picture rail, high frames, a pendant lamp), a camera at about 2 m looking down to about 0.7 m, and foreground furniture (a coffee table with a tea set) on the floor band. Tilting further down only adds floor.
- **Seated cards.** Put the card on the chair's FRONT edge (chair-local z +0.42) with `mode: "sit"`, `dangle` 0.7. At the chair centre the legs pass through the chair (hard fail). At 0.9 they perch too high. Knees and shorter shins (the critic's top ask) need a new sit pose in toon.ts.
- No props in seated hands (`prop: "cup"` floated with no hand). Watch gesture arms crossing a neighbour's head (`point` toward the kid did; a shrug didn't).
- A chair in front of the firebox hides the fire while its light still spills: keep the fire in a clear line of sight.
Still open: contact shadows under cards and furniture, warmer head fill near the fire, the sit pose with knees.
Copy check: the set ended up with a fireplace, a landscape painting and a red armchair, the same motifs as `b_living_warm`. The layout, characters and story are ours, but vary those motifs next time.
