# The look flow: the order to follow, never tuning the whole frame by eye

Taken from the reference creator's free V1.1 workflow (WORKFLOW.md, agents/props-hero, 3d-designer, set-builder,
lighting-director, look-finisher, storyboard-judge). Written in our own words and mapped to our tools.
Lesson (bomber test, 19 Nov): three rounds of whole-frame tweaks moved the numbers a little, and round 3 made the
frame worse. Doubling the panel lines raised edge density past the reference while the look got further away.
Follow the steps in order. Each gate passes before the next step starts.

## 0. Before any building
- **Reference board:** 2-4 reference frames per beat, with one line each on what to take (staging, framing,
  material, light). Never the shot itself.
- **LOOK_BIBLE.md** per film: the palette, one cool base plus one loud accent, the lights per place, the lens, and
  the chosen reference frames. No department invents a look outside it.
- **Places and colour script:** one hero set rebuilt in place by default, more places only when the story needs them (Faizal 2026-11-24); 2-4 kinds of light per film. The light or weather turns when the
  story turns, with one small frame per beat. Rules: scene-craft.md.

- **Copy check:** list the reference's devices for this topic (props, in-world facts, signature shots) and strike every
  match from the plan, including ones carried over from our own earlier tests. Details: scene-craft.md.
  If the reference has already filmed this topic, also strike its opening shot, ending beat and light, beat order, cast
  silhouettes (glasses + suit + hat, moustache + uniform) and its key phrases. Run the blind mute test (scene-craft.md)
  on the first stills, before the polish passes.

## 1. Hero object first, alone (props-hero)
- Build the story's hero object before the set exists, from real parts, with a parts list in `props/PROPS.md`
  (part, material, finish).
- Count the parts. If the reference object shows ten things and ours shows three, it is not done. Example from the
  bomber: tyre = sidewall tread + hub + bolts + valve + coloured hub cap; engine = cowl ring + cylinders + wiring +
  exhaust + cowl flaps.
- **Gate (crop_gate.py):** crop the object filling the frame, next to the same kind of object cropped from a
  reference frame at the same size. Edge, regions and fine regions must each reach at least 90 % of the reference.
  A number far ABOVE the reference is also a fail (busy grid, noise): it means lines are faking detail.
  Also name five specific details per object, and do the phone check (360 px wide).

## 2. Materials per surface (3d-designer checklist), still on the hero alone
For every surface the camera sees:
- base colour from LOOK_BIBLE
- roughness varies across the surface (never one value)
- edge wear and dirt in corners
- bevels so edges catch highlights
- bump or normal at close-up
- metal truly metallic, with a clearcoat where shiny
- glass and wet surfaces reflect
- painted words as decals
- texture scale fits the object

Record each object's materials in `look/<place>_MATERIALS.md`. In our engine that means the REAL classes
(`_paint`, `_alu`, steel), `skyEnv` outdoors, painted maps plus bump, and scans through `surface()`
(texture-pass.md). The look comes from the material RESPONSE (smooth reflective gradients, varied panel sizes,
fine seams), not from line count.

## 3. Set build (set-builder)
- 30+ prop kinds and 600+ objects, in big, medium and small clusters.
- Write a story list first (`sets/<place>_STORY.md`): action props, evidence, gags.
- Detail at three scales: one big iconic set piece, mid-size story props, tiny life.
- Same gate as step 1 on each main prop.

## 4. Camera check, BEFORE adding more detail (camera-director)
- Check the lens, height and angle against the reference frame of the same shot kind.
- The camera stands at the character's height. The down-angle to a character's chest is at most 10°.
- The subject is big and unblocked, the hero object is not covered, faces sit above the caption band when the film burns in caption words.
- Phone check at 360 px: one clear focal point.
- Re-render every station after any set edit: a moved prop can swallow a camera. Dress inside the frames, not the floor plan.
- Run plan_lint after every camera or set change: check 8 PATH fails when a glide flies through the set.
- Per shot: a framing foreground layer, look room, no tangents, a shot-size and angle ladder across the film
  (wide, top-down, worm's-eye, POV, macro insert, face close-up at the peak). Details: scene-craft.md.

## 5. Light as its own step (lighting-director)
- One visible key light with hard long shadows.
- Contact shadows at feet and props.
- The subject is brighter than the background.
- Light is finished here in the coded frame. Later steps keep it.

## 6. Post and finish (look-finisher)
- Grade, bloom, lens, and two particle layers.
- Colour pass with color_gate.py per place (light-pass.md "Colour pass"): test with the grade off first, then fix the
  grade (small tints, sat per zone, lifted blacks) and the biggest albedo areas.
- The characters stay on their own sharp layer: no texture, never blurred.

## 7. Separate checker (storyboard-judge)
A different agent from the builder compares every 0.5 s frame with the reference and the LOOK_BIBLE frames. It sees
numbers first (look_gate.py, crop_gate.py), then pictures, and writes one fix list. The builder fixes everything on
the list, then the checker runs again. Only then does the user see it.

## Working rules that keep it from turning into a grind
- Numbers before pictures. At most 4 pictures per check round, one sheet at most 1,600 px wide.
- One build or fix round per helper run. Write `STATE.md` (60 lines max) for the next one.
- Never fix a measured gap with a global tweak (more lines, more contrast). Find which object and which step owns
  it, and fix it there.
