# Light pass (look-flow step 5): sun, shadows and reflections (bomber test, 2026-11-19)

Do this after the camera check (step 4), on finished materials. Measure with `templates/scripts/light_gate.py`
against 10 reference frames before and after each change. The engine changes (pbr.ts, Bridge.tsx, world.ts,
lights.ts, cast.ts, texture pass included) are all in `templates/engine` now (the old patch is archived).
world.ts, lights.ts and cast.ts in `templates/bridge/` and `templates/engine/` carry the sun and twin changes; the engine also has pbr.ts (ported 2026-11-24, look B, the default since that day; it needs `public/pbr`
and `public/nasa` linked in, see SKILL.md step 4).

## Rules
1. **One fixed sun per place.** Set `sunWorld: [x, y, z]` on the place's light preset. The old camera-relative
   `az`/`el` swung the sun with every cut, so shadows flipped between shots of the same place.
2. **Pick the sun with the scan, not by eye.** Render one still with inputProps `{"dbgScan": true}` and
   `--log=error --timeout=240000`. It logs `DBGSCAN` lines: for each candidate sun direction, the lit share of the
   ground around the cast and the lit share of the cast itself. Take a direction where both are high, with the
   elevation 25-40 degrees for long shadows. On the airfield the cast stood in wing and nacelle shadow until the
   scan picked `[0.91, 0.41, 0]`.
3. **Characters cast a full-figure shadow (shadow twin).** Cast cards face the camera, so their shadow was a sliver
   or nothing. Each Actor now has an invisible twin (same geometry, `colorWrite: false`, `DoubleSide`, the card's
   `customDepthMaterial`), turned to face the sun every frame. It writes only to the shadow map. DoubleSide matters:
   a FrontSide material renders only back faces into the shadow map, so a sun-facing card casts nothing.
   Swinging cards (`geo: "swing"`) keep their own shadow, and the twin hides.
   The twin's OWN material must carry the card texture and `alphaTest: 0.5` (and `bind()` must set its map): three r169's
   shadow map copies map/alphaTest from the object's material, not from `customDepthMaterial`, so without them every card
   casts a plain rectangle (fixed in `templates/bridge/cast.ts` and `templates/engine/src/videos/bank/cast.ts`, 2026-11-24).
4. **Weak scene light from the sky, strong reflection on metal.** A sky env at full strength washes out every
   shadow. Keep the place's `skyEnv` low (`i: 0.42` on the airfield) and give reflective materials their own gain
   through `applyEnv` (alu and chrome 2.4, paint 1.4 after the colour pass, metal 2.0). Three.js detail: `scene.environmentIntensity`
   only applies when `material.envMap` is null, so the gain needs the env assigned to each material.
5. **Blue shadows, warm sun.** Put the blue in the light's `shade` colour, not in the grade. Keep the grade's split
   tone small (`tintS` Cb at most about .04): a strong blue `tintS` lands hardest at black (black point turned navy,
   12,13,64) and cancels warm albedo to grey (see "Colour pass" below). `tintH` warms the highlights. The curve `ky` lifts the low mids, so shadows stay readable.
6. **Stage the cast in sunlight.** A shot whose cast stands in the plane's shadow cannot reach the bands, whatever
   the light. That is a camera and staging fix (step 4), not a light value.

## Bands (light_gate.py, reference frames)
| measure | reference band | meaning |
|---|---|---|
| Ymean | .42-.50 | overall brightness |
| p1 | .08-.15 | darkest 1 %: haze lift, never crushed |
| shB | < 0 (ref about -16) | shadows lean blue |
| litB | > 0 (ref about +3) | sunlit parts lean warm |
| contrast | about .68 | p95 - p5 |
| shadow | about .22 | share of the frame in shadow |
| glint | 1-2 % | small specular spots |
| vig | about .77 | corner / centre luma |

## Bands per place (bomber30 test, 19 Nov): measure each place against the reference's same kind of place
A whole-film median hides the places: the reference's interior is its BRIGHTEST place, with warm shadows, and its dusk
has violet shadows. Cut the reference by place (at its cuts or by eye), run light_gate.py on each group, and compare
day with day, interior with interior, dusk with dusk.
| reference place | Ymean | p1 | shadow b* | shadow a* | lit b* | contrast | shadow share | glint % | vig |
|---|---|---|---|---|---|---|---|---|---|
| day exterior | .466 | .08 | -16 | +7 | +3 | .70 | .24 | 1.5 | .73 |
| interior (lamp-lit hangar) | .527 | .07 | +10 | +6 | +16 | .71 | .21 | 1.3 | .67 |
| night / dusk exterior | .426 | .09 | -23 | +18 | +8 | .66 | .29 | .8 | .86 |
What moved our numbers (bomber30):
- Day brightness .364 -> .446 (14 frames) came from STAGING, not light: a low wide camera over sunlit concrete instead
  of shots under the wing (camera check, flow step 4).
- Interior .279 -> .444 (6 frames): lighter walls, ceiling and wainscot (the albedo, not the lamps), stronger lamp
  pools, a grade curve that lifts the mids. A heavier vignette then cost brightness (.408 on 14 frames): raise the
  exposure when you add one. Interior shadows lean warm, but keep them a little COOLER than the lit areas (ours went
  +14 shadow vs +12 lit, which reads wrong).
- Dusk shadows: tintS Cb up, Cr near 0 (Cr +.03 went magenta). The dusk `sunWorld` was set by hand, not by the
  scan (rule 2 not followed), and shadow share ran .44 vs .29. For a place backlit on purpose the scan's lit-share pick
  does not apply; scan for the CAST's lit share only, and let the lantern or rim carry the faces.
- A closed room needs a ceiling that casts no shadow (a separate mesh with castShadow false), or the night sky
  shows above the walls.
- Hard dark oil stains in a ground map read as holes at dusk; fade them out with a radial gradient.

## Measured, 10 frames each
| | Ymean | shB | litB | contrast | shadow | glint | clip | vig |
|---|---|---|---|---|---|---|---|---|
| reference | .466 | -15.9 | +2.8 | .678 | .216 | 1.64 | 1.2 | .77 |
| ours, light pass (v5) | .364 | -13.1 | -2.2 | .605 | .397 | 1.11 | .88 | .80 |

Shadow colour, vignette, glints and contrast came close. The frame is still too dark, and too much of it sits in
shadow (.40 vs .22), because our shots stand under the wing. That gap belongs to step 4: CB films low and wide
over sunlit ground, with the plane's shadow as one shape in the frame rather than the whole frame. Do not chase
Ymean with a brighter sun or more exposure: it clips the sunlit metal first.

## Colour pass: bright colour like Ricks Clips (bomber30, 19 Nov)
Measure with `templates/scripts/color_gate.py` (method from `references/reports/grade.md`), per place, against the
Ricks Clips bands below. Run light_gate and look_gate as well, since a colour fix moves brightness, glints and vignette too.
| Ricks Clips place | Y' p50 | p5 | p99 | HSV S p50 | lit C* p50 / p90 | colourfulness | dark zone a*/b* | black point | vig |
|---|---|---|---|---|---|---|---|---|---|
| day | .57 | .21 | .97 | .43 | 34 / 55 | 83 | +12 / -2 (warm rose) | 35,19,20 | .86 |
| interior | .45 | .12 | .94 | | ~ / 55 | | +15 / -2 | 23,12,20 | |
| golden / dusk | .52 | .18 | .91 | .45 | | | +19 / -6 (violet) | 48,16,22 | |
CB's bands (light-pass tables above) stay valid for CB's look; this table is for "bright like Ricks Clips".

Rules:
1. **Split the loss first.** Render 3-6 stills with inputProps `{"post":{"grade":false}}` and run color_gate on them. If chroma
   jumps without the grade, the grade owns the loss; if not, the albedo or the light does. On bomber30, day lit C* was
   17/51 without the grade and 10/29 with it: the grade was eating the colour.
2. **Grade: small tints, saturation up, lifted blacks.** Set `grade.sat` per zone on every place (registerLight inherits
   room's [1, 1.08, 1.05] when it is left out). Day ended at sat [1.1, 1.3, 1.25], dusk [1.1, 1.25, 1.2], office
   [1.05, 1.25, 1.15]. Lift the curve's first knots (ky[0] about .06-.09) so the darks sit coloured and lifted, never black.
   A registerLight without `strength` runs the grade at room's 0.6: set `strength: 1` and fit the curve to that.
3. **`look.sat` does nothing under the REAL look.** It feeds shade.ts uSat, which only the toon materials read. Colour on
   pbr materials comes from the albedo hex and the grade.
4. **Albedo by area, biggest first, in the per-hue Ricks Clips family** (grade.md): green #58af47, chartreuse #7cbb48,
   orange-sand #e3b684, sky #8fc4fa, red #e85648. On bomber30: grass #6f8c45 -> #5ea842, olive drab #5c6438 -> #67763a,
   concrete #cba684 -> #dbac74. Keep the film's one red accent where LOOK_BIBLE puts it, and update LOOK_BIBLE in the same pass.
5. **Vignette for Ricks Clips is light** (corner/centre about .86): grade vig about [0.3, 0.35], not CB's [0.45-0.6, 0.3].

Measured, bomber30 (0.5 s stills: day 15, office 26, dusk 15), before -> after:
| place | Y' p50 | HSV S | lit C* p50 / p90 | colourfulness | black point |
|---|---|---|---|---|---|
| day | .42 -> .52 | .22 -> .33 | 10/28 -> 18/39 | 41 -> 51 | 12,13,64 -> 31,22,46 |
| office | .38 -> .49 | .36 -> .37 | 15/45 -> 19/54 | 48 -> 62 | 15,3,22 -> 31,10,28 |
| dusk | .30 -> .45 | .37 -> .44 | 21/33 -> 21/40 | 52 -> 54 | 11,6,69 -> 40,19,45 |
Day repaint (round 2, same day): lit C* 18/39 -> 24/58, HSV S .33 -> .46, colourfulness 51 -> 65, Y' p50 .52 -> .49
(then .54 after rule 11).
S and C* p90 now meet Ricks Clips; C* p50 (24 vs 34) and p50 brightness (.49 vs .57) are still short.
6. **Map the grey before repainting.** `color_gate.py --map out.jpg frames...` paints lit pixels with C* < 15 magenta.
   On bomber30 the grey was not where it looked: the olive wing top mirroring a pale sky, the hazy horizon band, and
   concrete darkened by pebble dots, in that order.
7. **Ground: concrete only where the story stands.** One big slab put grey-tan under every day frame. Split it into the
   plane's pan and the taxi strip (scale each plane's UVs so the slab size stays the same) in one grass field, so the
   wide's foreground is green. Grass in the Ricks Clips family (#6cbc4a), with fine blades at 10 m tiles so it stays
   crisp at the lens.
8. **Painted metal mirrors the sky: keep the sky blue and the mirror modest.** Clearcoat 0.55 and an env gain of 1.8 turned
   the whole olive skin grey. Clearcoat 0.4 with gain 1.4 (pbr.ts, a project file) keeps the sheen. Saturate the sky's
   horizon stops and fog (#c4def6 / #c0dbf2, not #e2ecf6 haze).
9. **The env's ground colour tints everything that faces down.** A grass-green skyEnv `ground` gave the most chroma
   (24/58) but turned the aluminium wing underside yellow-green and the shadows neutral; a grey-blue ground kept the
   alu and blue shadows but chroma fell to 20/51. It is a choice per film: say which one you took.
10. **Painted props carry the hue families.** Fuel drums blue / green / yellow, quonset hangars painted green: small
   objects, but they sit at frame centre in close-ups. Keep the film's one red where LOOK_BIBLE puts it.
Costs seen: lifted blacks cut day shadow share to .07 (CB .24) and contrast to .51-.53; day glint fell to 3.2 % after the
clearcoat change (was 6 %).
Checked on real Ricks Clips frames (19 Nov): yt-dlp cannot list the Ricks Clips channel (no videos or shorts tab), so the
frames were cropped from the slides in mr miro's breakdown (WTqUoZt4k8g, Ricks Clips shown at about 200-460 px wide;
crop with a non-white mask). There are 4 distinct frames, all from early Shorts:
| Ricks Clips frame | Y' p50 | p99 | HSV S | lit C* p50 / p90 |
|---|---|---|---|---|
| street, day (2 frames) | .61-.69 | .97-.98 | .12 | 7 / 27-29 |
| split city, day + night | .58 | .98 | .27 | 20 / 42 |
| car interior, 3D | .37 | 1.00 | .45 | 30 / 66 |
Read: Ricks Clips is BRIGHT first (Y' p50 about .6, near-white tops) with pale, low-colour backgrounds; the colour sits on
a few objects (a purple character, a blue booth, a red car, yellow clothes). grade.md's 20-video medians (C* 34/55) carry
the later 3D Shorts. So close the brightness gap first, and spend saturation on objects, not on whole surfaces.
11. **After the colour pass, lift the day curve to p50 .55+** (bomber30 day: ky [0.08, 0.27, 0.55, 0.81, 0.945, 0.988, 1]
   gave p50 .54, p99 .93, C* 24/61, clip .45 %). Watch clip: sunlit metal hits it first.
12. **Do not let one hue own the frame.** Olive plane + green grass + green-tinted wing + green hangars made bomber30's day
   a single green; Ricks Clips frames hold 3-4 hue families (sky blue, white, one strong character colour, one prop
   colour). Check the hue spread, not just C*.

## Golden low sun (Pearl test, 2026-11-24, `~/Sites/freelance/youtube/pearl-test/NOTES.md`)
Reference: Segment Zero's golden-hour shots (`~/Social/reports/research/2026-11-24-xsw-style.md`). Faizal saw v4 and
v5 and asked for these to be kept.
1. **`term` below sin(sun elevation).** The preset's terminator default (0.2) is above sin(9 deg), so with a low sun
   every surface counted as shade and nothing cast a shadow. For a sun under ~12 deg use `term` about 0.03.
2. **Light the facades from the side-front, not from behind.** Backlit (sun in frame behind the row), the brick sat
   dark maroon. A side-front sun (`sunWorld [-0.82, 0.14, 0.55]` on a street along x) turns the brick orange-red, at
   the cost of the sun disc leaving the frame. Then lower `lit`: at [3.1, 2.05, 1.15] the brick clipped to cream;
   [2.15, 1.3, 0.72] gave orange-red.
3. **A hot sun in the sky env flares anything glossy.** With `skyEnv sunI 14`, a metal bar, clearcoat ice blobs (each
   reflected a sun dot, so the bed read as fairy lights) and a rounded ice rim at grazing angles all flared white.
   Raising the bloom threshold did nothing: these are reflections, not bloom. Fix the material: metalness 0.15,
   roughness 0.3+, envMapIntensity under 1, clearcoat 0.2 or none on anything the sun can graze.
4. **Warm where the sun hits, cool everywhere else.** v4 hit the reference's average warmth by warming the sky, the
   sky fill (`top`), the haze and the shade: 89 % orange pixels, 0 % cool shadows, and Faizal asked "why too much
   orange?". The reference gets its warmth from sunlit brick next to cool colours. So:
   - sky: warm horizon -> pale cream -> clear blue (`["#ffbe6a", "#ffcc8e", "#f6dcc0", "#9cc0e8", "#5a90d8"]`). Never
     pink-to-violet stops on top: they blend to lilac, which reads purple;
   - `shade` and `top` cool-neutral (`[0.76, 0.72, 0.82]`, `#7c98c8`), `lit` stays warm;
   - put counter-colours in the set: greens (trees, shrubs), a painted pale blue-grey house among the brick, white or
     blue frost.
   Measure with `templates/scripts/warm_cool.py` against the reference frames. v5: orange 21-27 %, cool shadows
   14-34 %. Its orange share sits under the reference's 57-76 % because that frame is sky, frost and fence where the
   reference is sunlit paving: judge the look, not the number alone.
5. **Open:** darks stayed deeper than the reference (5th percentile 11-15 % vs 23-28 %); lifting shade, lift and the
   grade toe did not move it (dark fence boards drive it). Saturation is still under (33-38 % vs 47-54 %).
