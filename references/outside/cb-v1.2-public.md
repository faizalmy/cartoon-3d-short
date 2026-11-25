# "Ricks Clips Animation Skill V1.2" by AI with CB: what is public (read 2026-11-19)

Nothing here comes from the paid files. Sources, all free to read:
- the V1.2 sales post in his free Skool group (feature list, read through Faizal's membership);
- the 1:14 promo video inside that post (captions and sampled frames, `skool-v1.2-promo_transcript.md`; not downloadable,
  signed Mux stream);
- five YouTube how-tos, transcripts in this folder: `4mn2g6k9yCw` (V1.2 how it's made), `McqEeafO0P0` (40 min vs 4 h),
  `3lUbbT8pWuY` (token cut), `SUwjrFwmYbE` (full workflow), `uC8sYkMPl7I` (a finished film);
- `ricksclips-skill-v1.1.md` (the free V1.1, read 2026-11-18).
His numbers are his claims. We have not measured them, and his measuring code is unknown.

## What V1.2 adds over V1.1 (from the post)
Sound pack (611 CC0 SFX, 14 mood music tracks), a one-command mix with loudness checks, Standard/Premium/Ultra budget
tiers, "lean way" (camera locked first, each part built in one go, ~25-30 % fewer tokens), 27 named camera moves picked
by story beat plus a list of camera don'ts, camera-safe characters, depth in every shot, a visible source for every light,
one hero colour, no dark corners, a measured detail gate, a creative director (one acted gag per beat, one signature shot
per film), five checks before the build (reference pack, prop list, look card, hook first, checks after every scene),
body and size checks, one starter prompt. 17 helper agents. Next in his roadmap: a full-body pose rig.

## Already in our skill
- Plan before render: `plan_lint.mjs` checks 1-3 and 7 (since 2026-11-18), now check 4 too (below).
- Measure the reference, never judge by eye: `references/reports/`, look-match loop.
- (Not yet: the one gate, rough whole film plus the hook moving approved once, is still only an idea from V1.1.)
- Agents split by owned files; fresh Opus verifier; every mistake becomes a rule (SKILL.md Gotchas and Readability traps, or house-rules).
- A detail measure: Laplacian variance targets in World look B. His "edge density" is defined in the free V1.1
  (`DENSITY_RULES.md`): share of pixels with Sobel luma gradient > 0.08 at 540x960, caption band masked. Our own
  re-implementation: `templates/scripts/look_gate.py` (his scripts were not run).
- Blender as the polish option (World look B, `22bcsjYrqQc` notes). He rented RunPod RTX 4090s, 8 Blender copies each,
  4 s a frame, ~$1.50 a film. Renting costs money: ask Faizal first.
- Builder self-check sheets (a frame every 0.25 s, feet, eyes, phone size): our every-6th-frame deep audit is the same.

## Adopted 2026-11-19 (rules now in house-rules "V1.2 lessons")
Story with a hero and a mocker; rewrite instead of cutting audio; a creative pass for gags and one signature shot;
hook-first gate; hardest effect built alone first; one hero colour plus limb contrast; body/size fit; a visible light
source and no dark corners; one flowing take per place with fly-through place changes; camera on whoever speaks;
ambience per place and a music entrance on a story moment; lean agent rules (slice of the rules per agent, fresh agent
per fix once an agent has run long, numbers before pictures, camera locked first).

## Built 2026-11-19
- `plan_lint.mjs` check 4 FACE (a report, like check 3): a face by 1.5 s when the plan range starts at the film's first
  shot, and never more than 6 s without one. Needs `"faces": [...]` in plan.json (skips without it). First test,
  data-centers scene 3 with a guessed faces list (dave, truthseeker): by the tags, no face for 215 f (f 2829-3044, the
  fridge/phone/spinner stretch). Not checked on a still; the shows tags list named things, not every visible character.

- `references/camera-moves.md` (2026-11-19): the camera move book from his free V1.1 camera guide, rewritten for our
  engine. Probably the base of his paid "27 camera moves" (7 + 11 + 9 = 27 in the free guide).

## Not built (to-do, in order of value)
1. Hero-colour checker: pixels near the hero's red hue belong to the hero card only (a mask per card from the render).
2. ~~Nothing through a body (V1.1 check 8)~~ built 2026-11-24 as plan_lint 9 BODY, which also casts rays from the lens to
   catch a body seen through fence gaps (Gus in the Pearl test v3) and a face blocked by the set.
3. ~~Camera-safe check~~ built 2026-11-24 as plan_lint 10 SAFE (card over 60 deg to the lens).
   Also 2026-11-24: views from the camera angle (front, 3/4, profile) via Person `heading` / `faceTo` and `viewFor()` in
   cast.ts (house-rules, Characters). Back view not built.
4. Head size and centre bands (V1.1 check 5), pose changes per 10 s (check 6).
5. Token report per agent. His numbers: 97 % of tokens were re-reading; one agent alone burned 184 M over 13 h, which a
   fresh agent per fix cut to 32 M; 1.66 B tokens over 22.7 h fell to 716 M in under 9 h.

## Free stand-ins for his paid extras
- Sound pack: build our own from CC0 libraries (Kenney audio packs, freesound with the CC0 filter) plus the ElevenLabs
  sounds we already own. Keep a `CREDITS.txt` for anything that asks for a credit line.
- Budget tiers: decide per film which gates run at max (Opus max verifier) and which at Medium.

## Conflicts (ours stay until Faizal says otherwise)
- Burned-in one- or two-word captions with a key-word highlight: ours go on as YouTube closed captions.
- A tone tag on every clause: our rule is one steady tone.
- Fish Audio voice: we use ElevenLabs.
- After the settle the body is "still": we keep idle micro-moves and `act()` overshoot.
- His camera peak of 40-53 px/f (resolution not given) is looser than our ≤25 px/f at 720p: keep ours.

## Measured 2026-11-19 with look_gate.py (first 10 s, 6 frames each)
| Film | edge | empty cells | luma | lit C* p90 |
|---|---|---|---|---|
| CB "The Planes That Never Came Back" | 0.169 | 8 % | 0.47 | 41 |
| CB "The Surgery That Did Nothing" | 0.181 | 4 % | 0.37 | 41 |
| Our test10 (old skill) | 0.171 | 14 % | 0.65 | 47 |
Edge share does not separate us: our world ink adds edges. What does: empty cells (his ≤ 14.6 % by day), a darker and less
saturated picture, framing (his heads 0.25-0.45 of frame width, packed three-shots; ours tiny in wides), and the world.

## His world rules (free V1.1 `DENSITY_RULES.md`), not yet in our skill
- No ink on the world in his locked look: ink only on the character cards. Real materials, metal glints, wear on edges.
- Per place: 30+ prop kinds, 600+ objects in big/medium/small clusters; 3 details only this place and time would have
  plus 1-2 humour touches; 2+ moving things per shot (smoke, flags, dust, birds).
- Hero object first, alone, at model detail (his airfield plane ~38k triangles: rivets, struts, panel lines).
- Gates per still: edge ≥ 0.14, regions ≥ 702, empty cells ≤ 14.6 % (day), lit C* p90 24.7-72.1, detail in all 3 thirds,
  haze lifting the far band. Grass from 1.2 m out; haze from ~9 m; f/5.6 not f/2.8.

## 10 s test vs CB, round 1 (2026-11-19): NOT the same
Project `~/Sites/freelance/youtube/bomber10-short` (clone of test10 engine, skill toon.ts, REAL look, new airfield set,
hero bomber built first, one take, plan_lint pass). Sheet: `out/b10/compare_sbs.jpg` (CB top, ours bottom, 1 frame/s).
| First 10 s | edge | empty cells | luma | lit C* p90 |
|---|---|---|---|---|
| CB bomber | 0.169 | 8 % | 0.47 | 41 |
| Ours round 1 | 0.123 | 21 % | 0.35 | 30 |
What matched: one take in one place, low camera under the wing, chalk-ringed holes, a face from frame 0, no world ink,
hero/mocker cast, an engine-and-wheel set. What did not, and where his free V1.1 covers it:
1. Light and finish (biggest): his frames are bright, saturated, blue-violet shade with hot sunlit sheen, glints on every
   rivet, light streaks and halation; ours is dim and grey. Covered by `agents/lighting-director.md` (key/fill/rim, one
   palette, light source per place) and `agents/look-finisher.md` "feature-film finish" (halation, anamorphic streak on
   the brightest lights, round-bokeh DOF never on characters, fine grain, soft bloom). Not in our skill.
2. Detail density: edge 0.123 vs 0.169, empty cells 21 % vs 8 %. Large flat olive panels (nacelles, fuselage) carry no
   detail; his engine shows cylinders, cowl rings, mud and rivet lines that catch light. `DENSITY_RULES.md` + `props-hero.md`
   "detail number, close-up".
3. Characters: his have three costume layers, five named details each, a signature piece, job tools in hand (the chief's
   chalk on a long pole), a darker shade side on clothes and hats. Ours are plain. `character-artist.md` "costume method".
4. Camera: his angles are extreme (ground-up, dutch, towering engine, face at the lens bottom); ours sit near eye level,
   and one glide passed under a nacelle (a pale band across 2-3 s). `camera-moves.md` has the rules; the stations ignored them.
5. Acting: his characters act with props every beat (pointing a pencil, swinging the pole); ours swap faces and raise an
   arm. `animator.md` (not read yet).
6. Tool gaps found: plan_lint checks 1-2 cannot judge a one-take film (shows is per shot; needs per-frame-range tags);
   our motion measure (phase correlation at 180 px) reads slow pushes as zero, not usable yet.

## 10 s test vs CB, round 2 (textures)
The engine cause was the grey room reflections and the matte class for mapped paint. Fixed with skyEnv, `_paint`/`_alu`
classes and richer metal maps (texture-pass.md). C* went 30 -> 38 (CB 41) and luma .34 -> .39 (.47). Edge .118 -> .128
(.170) and empty 22 -> 21 % (9 %) are still short, mainly from big flat faces in the close-ups and half his panel-line
density. Next: smaller cast in frame, denser fuselage panels, light streaks.

## Round 3: stopped, and the flow found (look-flow.md)
The bomber test checked against each flow step:
| step | done? | gap |
|---|---|---|
| 0 reference board + LOOK_BIBLE | no | only whole-frame side-by-sides; no per-beat board, no look page |
| 1 hero alone, part count, crop gate | no | tyre edge 26 % of ref (no sidewall tread, plain hub); engine has no cylinders, wiring or chrome ring; wing 148 % (grid too busy, panels too uniform) |
| 2 materials per surface | partly | classes + sky env done; no roughness maps per part, no bevels, no MATERIALS.md |
| 3 set | mostly | density is fine; no STORY.md |
| 4 camera check | no | round 3 moved the cameras without a reference frame: the mechanic covered the shot |
| 5 light step | no | no hard long shadows of the cast like the reference; subject not brighter than the background |
| 6 post | partly | motes added; no streaks or halation check |
| 7 separate checker | no | builder judged its own frames |
Round 3's grid doubling and camera move were reverted (motes, stencils and access plates kept).

## Look-flow step 1 on the bomber (hero alone, inputProps { hero: 1..4 } close-ups in air.ts)
Built from the reference parts list (copied to templates/PROPS_example.md; the project was deleted 2026-11-24):
- tyre: tread blocks, sidewall grooves, yellow hub cap, bolt ring, hex nut, valve
- strut: chrome oleo, torque links, brake hose
- engine: open chrome cowl, 9 finned cylinders, pushrods, plug leads, orange harness, crankcase
- wing: varied panels, single bright rivet rows, inset plates
- skins: per-panel tone patchwork
Bugs the close-ups exposed, invisible in whole frames:
- each fuselage ring strip mapped the whole texture, so seams, windows and the star repeated 12x around the body (341 % edge)
- the top half was mirrored (backwards stencils)
Crop gate vs reference, edge / regions:
| part | edge | regions |
|---|---|---|
| engine | 162 % | 135 % |
| wing | 87 % | 76 % |
| fuselage | 163 % | 66 % |
| tyre | 54 % | 148 % |
The tyre's low edge number comes from a mismatched crop: his tyre crop holds a lantern. Lesson: pick reference crops that hold only the same object.
Whole film (look_gate, 10 frames): edge .128 -> .135 (ref .170), empty 21 -> 19 % (9 %). The frame-level gap is now
staging and light (flow steps 4-5): his low wide angles under the wing with small figures, long hard cast shadows,
sun streaks; our close-ups are filled by flat faces.

## Light pass (flow step 5, 19 Nov)
Rules and tools: light-pass.md. Fixed sun per place, chosen by a scan; a shadow twin per character card; a weak sky env plus strong reflection on metal; a split-tone grade.
light_gate, ours v5 / reference: Ymean .364/.466, shB -13.1/-15.9, litB -2.2/+2.8, contrast .605/.678,
shadow share .397/.216, glint 1.11/1.64, vig .80/.77. What is left is staging (step 4): our shots stand under the wing.
