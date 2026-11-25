# Scene craft: what a senior animator checks beyond light and texture (2026-11-19)

Two sources, both read 19 Nov:
- **Craft research:** layout, staging and colour practice from Frozenbyte's level-art wiki, Toon Boom multiplane
  docs, Pixar on Inside Out and Toy Story 4 (ASC), CG Wire layout notes, iAnimate, Animation Mentor and others. The
  source URLs are listed at the end.
- **CB's channel:** four of his top Shorts, sampled every 2 s (NLG6hT9FNBQ bombers 502k views, DwOteBMloV4 gold
  rush 34k, WSPEK0vsTig road lines 31k, JifZRfT6Ldw tower spear 29k), plus the transcripts of his QQwxwtVToOM
  workflow video and mr miro's WTqUoZt4k8g analysis of Ricks Clips.

Where the general craft advice and CB's measured style disagree, CB's numbers win for this style. Two examples:
blogs say "change the shot every 2-4 s", but CB's median shot is 17.5 s with a camera that keeps travelling; blogs
say "50 mm or longer for characters", but CB uses a wide lens (about 73° tall) set close.

## What CB's films do that a single-place test misses (seen in the frames)
1. **2-4 kinds of light per film; one hero set rebuilt in place by default** (Faizal 2026-11-24: more places only when the story needs them; the bomber film below used several). The bomber film has an airfield by day, under the wing, a hangar
   with a hit board, the airfield at night, a mess room and a dusk ending. The tower film has a rooftop in a storm,
   a church, a sunny square and a vineyard in rain. A test with one place and one noon light cannot look like his
   films, whatever the materials. (He says so himself: his own first film used 2 places and 1 light.)
2. **The light or the weather turns when the story turns.** Night and empty mugs carry the loss in the bomber film.
   Rain and lightning arrive with the tower's trouble. A sunny square carries the mockery. Plan this as a colour
   script: one small frame per beat, each with its temperature and its saturation.
3. **Facts live inside the world, not on overlays.** Counters on the wall (000 → 082 → 328 → 489), a chalk board
   ("OUT 12 BACK"), street signs (OAK ST, 25 MPH), price tags and a scale. The hit board turns into the story's
   chart: red dots pile up on the plane drawing until the pattern is the answer.
4. **One hero object returns in every place.** The bomber, the shovel, the white road line, the tower. Each place
   shows it from a new side or in a new state.
5. **Mass props for the gag and the feeling.** A mountain of shovels, a wall of red price tags, rows of empty mugs.
   Repetition is the joke, or the grief.
6. **A ladder of shot sizes and odd angles.** An establishing wide, a top-down road map, a worm's-eye up the
   tower, a POV through the truck windshield and over the dashboard, a macro insert of the prop (bottle, scale,
   shovel tip), and a big face close-up only at the peak. Every film uses at least four of these.
7. **A foreground layer in most shots.** Shovels, cones, the wing, a lamp or a chandelier sit close to the lens,
   often soft. Three planes: a framing foreground, the acting midground, a vista behind.
8. **Practical lights you can see.** Hanging lamps, lanterns, chandeliers, street lamps, headlights, a glowing
   bottle. Night scenes are blue-purple with warm windows (complementary), never dim grey.
9. **Effects carry the beats.** Lightning, rain, steam, sparks, motes and glints. One effect per beat, timed to its
   word.
10. **Background life.** Crowds, passers-by and birds in wide shots, so a place never looks staged for one person.

## Craft rules to apply per shot (from the research, translated to our engine)
**Staging (9:16)**
- Compose for vertical. Push into depth instead of panning sideways. Avoid two characters side by side at the
  same size; stack them in depth instead.
- Faces sit between y ≈ 0.26 and 0.57 of the frame height, above the caption band (only when caption words are burned in; normal films use closed captions). The bottom third holds ground,
  props and the caption.
- Look room: leave open space on the side a character faces or moves toward.
- Kill tangents. No edge of one shape grazes another's edge or the frame edge, and no figure is cropped at a joint
  (knee, elbow, neck).

**Readability**
- Value before hue. In greyscale, the head and the hero prop must stand a clear value step off what sits right
  behind them. The ink outline helps but is not enough on its own.
- The highest contrast and sharpest edges go on the focal point only. Two equal hot spots make the eye bounce.
- The fill test: a pose filled solid black still reads. Keep air between arms and body.

**Value and colour**
- Block each beat's frame in 2-3 values (notan) before colour.
- Saturation is a budget: peak saturation on the hook frame and the payoff, quieter between.
- Atmospheric depth: far planes get lighter, cooler, less saturated and lower in contrast. Keep the front plane's
  values strongest.

**Set dressing**
- Detail density follows the focal point: dense around the action, quiet rest areas elsewhere.
- No even spacing of same-size props; scatter in clusters.
- Every prop belongs to the place's history (wear, labels, use). A known-size object (door, barrel, cart) sits near
  each character as a scale cue.

**Camera**
- Every move has a reason: follow action, reveal something, or carry feeling. The camera starts a few frames after
  the subject moves, never before.
- Perfect spline glides read as CG: give travels the engine's travel roll, orbits and reframes. No operator wobble or hand-held float (Faizal 2026-11-24).
- Keep one side of the action line per exchange (180° rule). Hold screen direction for a journey: if the bombers
  fly out left to right, they come home right to left.
- Change the move style at the act turn (calm glide for the setup, a different move for the twist).
- Depth of field: mild on wide shots. Strong blur on a high wide angle makes the town read as a miniature.

**Acting on cards**
- One clear line of action through the body. No twinned (mirrored) poses between two characters.
- Gaze goes into open frame space, or at the other character in dialogue.
- Feet touch the ground exactly, with a contact blob under them. The full-figure shadow comes from the shadow twin
  (light-pass.md), never from the turned card.
- Cards stay clear of walls and props, so they never clip into them.

## Gaps in our skill and the bomber test (19 Nov)
| gap | where it shows | owner step |
|---|---|---|
| one place, one light | bomber10 test: airfield noon only | plan: places and colour script |
| no colour script | nothing in the skill | plan |
| no weather or lightning kit | rain exists; lightning, storm sky, steam missing | effects |
| facts as overlays | numbers rarely live on in-world signs or counters | set |
| no foreground layer rule | close-ups have no framing foreground | camera step 4 |
| angles stay at eye level | no worm's-eye, top-down or POV shots in the test | camera step 4 |
| no practical lights indoors at night | lights.ts has no lamp or lantern presets | light |
| line of action, eyelines, tangents | never written down | acting and layout |

## Tested on bomber30 (19 Nov): 28 s, 3 places, scratch voice, stills only
Places: airfield by day, Wald's 1943 New York office, airfield at dusk (the light turns on "But"). In-world facts: a
damage tally on a clipboard, a blackboard of holes per square foot with a chalk ring on ENGINE. Mass prop: towers of
report folders, a row of empty bays with their chocks. Plan gate (plan_lint) passed before any still.
Separate checker, against the reference's same kind of place: day 4 -> 5, office 4 -> 4.5, dusk 3 -> 4 (/10) after one
fix round. Final numbers (14 frames per place at 0.5 s, ours / reference's same kind of place):
| place | luma | edge (look_gate) | empty % | lit C* p90 | shadow share |
|---|---|---|---|---|---|
| day | .446 / .466 | .195 / .167 | 8 / 10 | 28 / 41 | .23 / .24 |
| office | .408 / .527 | .109 / .187 | 21 / 4 | 42 / 24 | .25 / .21 |
| dusk | .409 / .426 | .100 / .089 | 35 / 44 | 35 / 61 | .44 / .29 |
The office's edge .109 and empty 21 % put a number on the checker's "bare box": the dressing sat outside the frames.
Day and dusk colour was too grey (C* p90 28 and 35 against 41 and 61). The colour pass (light-pass.md) raised look_gate C* p90 to 38 / 55 / 44 (day / office / dusk); the day repaint (grass foreground, smaller concrete pans) took day to 51-58.

What the rules got right:
- Re-staging the day shots (low wide over sunlit concrete) fixed the day brightness that light tuning never could.
- Measuring each place against the reference's same kind of place (light-pass.md) found the real gaps fast.
- plan_lint's rest report caught 9 named words under a moving camera. Fix: a glide lands 6 f before its word, so
  station f = word frame - dur - 8.
- One accent (the red tie) and in-world facts read on the contact sheet.

What was missing (now rules):
1. **Copy check, every film.** The checker's top finding was our OWN carry-over: ringed holes, light shafts and a
   "HITS" clipboard from the earlier test matched the reference's frames on this same topic. Before the build, list
   the reference's devices for the topic and strike every match from our plan. An up-shot under the wing with a cap at
   the bottom edge is his frame too.
2. **Dress where the lens looks.** The desk, lamp and folder towers existed but no camera saw them, so the checker
   called the office "a bare box". Density follows the FRAME, not the floor plan: place the mass props inside the
   shots' frustums, with one as the foreground layer.
3. **Camera clearance after every set change.** Moving a table put the low laugh camera inside it; a low angle in a
   room sees the ceiling as a dark slab. Re-render every station after a set edit. (To build: a check that warns
   when a camera position is inside or within 0.3 m of a set mesh.)
4. **Rooms need a ceiling that casts no shadow** (separate mesh, castShadow false), or the sky shows above the walls.
5. **Two-shots of cards: not solved.** Cards face the lens, so two side by side look twinned. Spreading the colonels
   17 degrees apart in angle and in depth did NOT fix it (the checker still called them twinned). Untested options: a
   `yaw` offset on one card (cast.ts Person.yaw; past ~60 degrees a card reads as a sliver), different poses and
   heights, or one character in the foreground and soft.
6. **Faces: eyes near 0.40 of frame height, mouths above 0.57** (the caption band starts at 0.62 when caption words are burned in). Aim the look point
   about 0.25 m below the face on mediums. Up-shots under a wing push heads to the bottom edge: avoid them.
7. **Pointing reads only at arm's reach.** Cards point screen left or right; stand the character beside the target
   (within about 0.6 m) and frame the ring, the label and the hand together, tight enough to read at 360 px wide.
8. **Hero objects are seen from every side a later place films.** The nacelles were open tubes from behind (logs),
   then bare cones (missiles). Check the hero from each later camera, not just its hero shots.
9. **Set edges show at the horizon on high wides.** Extend the ground or bury the edge in haze before a high angle.
10. **Light per place, not per film:** interiors need lighter walls and ceilings (albedo) more than stronger lamps,
    warm shadows only slightly warmer than lit areas, and a light edge falloff, never dark corners (grade vig about [0.3, 0.35], light-pass.md; Faizal 2026-11-24). Dusk ground goes magenta fast: push shade
    toward blue, not violet.

Still open on the test (not fixed, for the next film):
- copy risk: the under-wing up-shot with a cap at the bottom edge (f128-158) still matches his frame; never reuse it
- holes spread evenly instead of clustered away from the engines (the story fact)
- the nacelle tails now read as missiles (cones, no cowl detail from behind)
- the ring on ENGINE is small and the pointing hand misses it; Wald cut by the edge on the board push (f308-338)
- the colonels twinned and cut by the edge; the mechanic cut by the edge at the end of dusk
- a dark ceiling slab over the low laugh shot (f608); the set's edge at the dusk horizon (f638-668); toy-like grass cones
- a static last 3 s at dusk
- light: day lit areas cool (b* -4.9 vs +2.7), office shadows warmer than its lit areas (+14.4 vs +11.8), office
  contrast .53 vs .71, dusk shade magenta (a* 23.7 vs 18)
Round 2 (same day): checker day 5, office 5.5 (from 4.5), dusk 4. Fixed: the copy-risk shot (a top-down on the
wing replaces the reference's up-shot), the ring framing, the office dressing (edge .109 -> .147, ref .187), the accent
colour, the hook. Numbers (ours / ref): day lit b* -1.3/+2.7, shadow b* -10.4/-16.2; office contrast .62/.71; dusk
shadow b* -18.9/-23.3. More lessons:
11. **A glide can pass through the set.** The move from the wing-top station down to the chief flew through a nacelle
    (a full-frame blur at f158). **Built (19 Nov): plan_lint check 8 PATH.** It runs every owner's `build()` in node,
    grids the world triangles (decals, glows and invisible meshes skipped), and tests every frame: the segment from the
    last frame's camera crossing a triangle is a FAIL, the camera within 0.2 m of one is a WARN. Hard cuts are skipped
    (a jump is not a path). On bomber30 it found the hit at A1 f160-161 in 2.5 s over 392k triangles; the fix was a
    hard cut on "So". It does not see character cards, effect cards or set pieces that move in `update()`, nor a
    camera parked deep inside a closed volume. Needs `scenes/index.ts` exporting OWNERS; prints SKIP without it.
12. **A bright torn lip on paint reads as a chalk ring**, even with no chalk. On painted skin, use a lip close to the
    paint colour; keep the bright lip for bare aluminium.
13. **`look.sat` did not move measured colour.** Day C* p90 stayed 28 vs 41 and dusk 34 vs 61 after raising sat to
    1.18-1.2. Colour richness has to come from albedo and the grade's saturation, not this knob. The office went the
    other way (46 vs 24): warm wood floor and panelling are the most saturated thing in a lamp-lit room; desaturate
    the albedo, not the grade.
14. **A small `yaw` (0.45 rad) on one of two cards does not cure twinning**; the checker still saw two faces to the
    lens. Next to try: different poses (one turned to the board with a pointing arm toward it, one akimbo), different
    heights, or one in soft foreground.
15. **A bright slab at the dusk horizon survived a bigger ground and closer fog**, so it was not the set's edge.
    Cause not found (likely the low sun's glint on the runway asphalt): find a bright-artefact source with a
    debug render before guessing.
Still open after round 2: twinned colonels, figures cut by frame edges (f308 Wald, f338/f413 a colonel, dusk end),
faces low at f113 and f593, both dusk men staring at the lens at the end, nacelle tail reads as a sawn log, glint 5.6 %
in day, dusk shadow share .45 vs .29, office dim (.406 vs .527).

Not exercised by this test: flow steps 1-3 (crop_gate on hero parts, the MATERIALS sheet, a STORY list and prop
counts for the new office), motion and audio (stills only, scratch voice), and the template engine (the test ran on
the project's own engine; templates/bridge is typechecked, never rendered). The air.ts rewrite dropped the `hero`
close-up cameras (copy back from scenes/air.b10.txt before a step-1 pass). The board figures and the colonels' beat
came from memory: check them against Ellenberg and Wald before any real film.

## Make it ours (mr miro's point, and YouTube's)
Source: mr miro's breakdown of the Ricks Clips channel (WTqUoZt4k8g, transcript read in full 19 Nov). In our words:
- **Why copies die.** YouTube turns what a video looks and sounds like into a short code (Google's semantic-ID research),
  and its newer recommender reads title, description, transcript, audio and frames. Videos about the same thing get
  nearly the same code, so a copy is something YouTube already has. His examples: copies with the same title and the same
  split-screen got 11-12 views; a near-identical arm picture six weeks after a 7.5 M hit got about 800.
- **Same idea is fine, same video is not.** Another channel took the same question in its own world, cast and feeling and
  passed the original (11 M). Two channels answered the same fitness question, one as a bright explaining cartoon, one
  as a dark manga talking to one exact person; both won. Original does not mean a topic nobody has done.
- **The policy.** Since July 2025 YouTube calls mass-produced, repetitive videos inauthentic content, and the whole channel
  can lose monetisation. This also applies to US: films out of this skill must not come out as one template refilled.
  Each film gets its own places, cast, world and angle (scene-craft places, LOOK_BIBLE per film).
- **What the style family shares (fine to share):** simple round-headed characters, detailed worlds, a story with a twist,
  similar light, question titles. **What must be ours:** topics and angle, the world, the jokes, the voice.
- **What a channel like that keeps constant, so it is recognised:** a cast that reads in half a second and stays the same
  film to film, and one calm narrator's sound in every short. Pick ours once and keep it across films (our cast sheet and
  our voice), rather than matching the reference's.
- **The bar is the reference's latest work, not its first.** Its first Short was flat colour on a drawn street; a month
  later it had a full 3D car interior seen from the driver's seat, cars that crumple exactly where they hit, smooth
  character motion and real-life textures. Craft targets that follow: a POV shot inside the hero object, physical
  consequences that land where the story says (a dent, a tear, a crumple at the hit point, never a generic shake), and
  smooth acting.
- **Mute test.** Mute the film and hide the name. Would a viewer still know it is ours? If not, change the world, cast or
  angle before any polish.
- **How to run it (bomber30, 19 Nov):** one contact sheet per film (ours 1 frame/s, the reference 1 frame/2 s), both
  narrations as text (transcribe the reference with mlx_whisper), handed to a FRESH agent with the films labelled A/B and
  no word on which is ours. Ask for: a verdict with confidence, every overlap ranked by damage (frame numbers or quotes),
  what is clearly A's own, and 3-5 concrete changes.
- **Bomber30 FAILED it** (same channel about 90 %, same video remade about 65 %), even after striking CB's devices. The
  device strike list was not enough; what gave it away:
  1. the ending: the same beat (waiting at dusk for planes that never return) in the same pink-purple dusk light;
  2. the cast: a mathematician in round glasses, a dark suit, a red tie and a hat, and a moustached officer in olive;
  3. the opening: a low angle under the green wing with small figures by the main wheel;
  4. a lamp-lit room with a board carrying a bomber outline, and a pendant lamp;
  5. the narration: the same opener phrase ("full of holes"), the same beat order (holes, counting, armour, laugh,
     missing planes, engines), and the same closing idea in close words.
  Lesson: on a topic the reference has already filmed, the copy check must cover beat order, ending, opening shot, cast
  silhouettes and light per beat, not only props and devices. Design those from our angle before building.

## Sources
Craft: wiki.frozenbyte.com (Level Art: Composition), docs.toonboom.com (multiplane staging), blog.cg-wire.com
(animation layout, shape language), theasc.com (Toy Story 4 virtual camera), pluralsight.com (Inside Out camera
structure), ianimate.net (camera in animation), animationmentor.com (staging, solid drawing), studiobinder.com
(180° rule), willkempartschool.com (value compression), provideocoalition.com (fake tilt-shift), reap.video (Shorts
safe zones; a third-party blog, not an official spec). The pacing numbers from blogs were not used: CB's measured
numbers replace them.
