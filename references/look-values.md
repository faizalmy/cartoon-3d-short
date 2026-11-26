# Look values and look targets

Numbers for the look. Read this before any light, colour, ink, lens or camera tuning, and give the targets to any
checker that scores a frame. "Final look values" are what the first film shipped with (look A, painted). "Look
targets" are measured from the reference: the look B block is the default, the rest is look A plus values shared by both.

Contents: final look values (light presets, albedos, ink, lens, post, characters, camera), look targets (world look B,
ink, colour, depth, camera, characters).

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
These are the bridge short's look values (`templates/bridge/`). Carry them into a new film built on `templates/engine/`: the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`; the bridge used a camera-relative sun frozen per shot. New outdoor places set `sunWorld`, see light-pass.md):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): the bridge short used cInf px at 1080: hook/river CU 15-16, close-ups 12-14,
  MS 10-12, park 7, golden sway 5, wides/aerials 0. New films (Faizal 2026-11-24): close-ups 5-6, MS 2, wides 0, on chosen beats only. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726 (the bridge cast; new films use the fixed crew: brown ink and blush, `crew.ts`), eyes .26 W apart, no blush,
  14 expressions (the engine kit has 40); adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from Ricks Clips; see references/reports/)
- **World look B (the default), Ricks Clips from 11-15, day frames, measured 2026-11-24 (`~/Social/reports/research/2026-11-24-ricksclips-latest.md`):**
  - No ink lines on the world; card ink unchanged.
  - Day median luma ~.52-.54, shadow floor p5 ~.16. Saturation S50 ~.23, lit chroma C50 ~14 / C90 ~46, colourfulness M ~51
    (`color_gate.py`). Darks near neutral (dark a* ~+3, shadow b* ~+2), not rose and not violet-blue.
  - Sharp: lapVar ~1250, edge ~14 %, soft tiles ~18 % (`look_metrics.py` look B targets: >= 1200 wides, >= 14 %, <= 20 %).
  - Night and dark scenes are common (day share per Short 6-82 %); light changes with the story.
- The ink and colour values below are look A (painted, the 10-30 study). Depth, camera and character values apply to both looks.
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF only on chosen beats, about 7 % of frames (Ricks Clips re-measure; the 10-30 study read about 1/3), cInf CU 5-6 px, MS 2 px at 1080, focus on the eyes. Establishing and wide shots stay sharp (Faizal 2026-11-24).
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No eye highlights. Faces at brightness ~.93. (Ricks Clips faces have no blush; our fixed crew has it, Faizal 2026-11-24.)
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.
