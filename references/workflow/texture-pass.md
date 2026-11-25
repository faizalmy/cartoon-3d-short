# Texture pass (REAL look): what made the bomber test read like CB (2026-11-19)

Why round 1 looked matte: every outdoor material reflected `RoomEnvironment` (a grey indoor studio) at
`RIG.env` 0.24, and paint and skins with a painted map fell into the matte "hasMap" class (roughness 0.62,
metal 0). CB's metal mirrors his blue sky, so ours could never match that while it reflected a grey room.

## Engine (already in `templates/engine`: pbr.ts, Bridge.tsx, world.ts)
- `skyEnv(light, { top, hor, ground, sun, cloud, i })` in pbr.ts. When an outdoor light preset registers one,
  the scene environment becomes a PMREM of that place's own sky: a gradient, procedural clouds, the sun as a hot
  glint at the shot's sun direction (`world.shotSun`) and a ground colour below. It is cached per shot.
  Indoor presets keep the room. Bridge sets `scene.environment` per frame from `envFor(gl, light, sun, id)`.
- Material classes come from key suffixes (realStd / surf):
  - `_paint`: painted metal (olive drab, car paint). Roughness .42, metal .3, as a MeshPhysicalMaterial with
    clearcoat .55 / .22, so the sky streak sits on top of the colour.
  - `_alu`: bare or silver aluminium skin. Roughness .3, metal .8, so it mirrors the sky.
  - Name keys accordingly (`fusT_paint`, `wingU_alu`). An unsuffixed key with a map stays matte.
- Env ground colour: a light blue-grey (`#a9bccf` on the airfield), not the real warm concrete. That keeps
  undersides bright sky-metal the way CB's are. It is a stylised choice and it beats being physically right.

## Painted maps (set code)
- `seam()`: a dark line plus a 1.5 px lit lip beside it, so the bump reads as an overlapped skin step.
- Rivets: round raised heads about 2 px, with a lit top (white .62) and a shadowed foot (.5), every 10-14 px
  along every seam. Faint 2 px dots vanish at phone size.
- Wear: paint chips showing bare alu along edges and seams; oil and exhaust streaks that run aft (vertical
  gradients); bright hairline scratches; soot behind exhausts.
- Ground: warm concrete base (`#cba684`), 700 pebbles with a shadowed foot and lit top, thin warm tar joints.
  Use the scan at det .3 and `r: 1.5`, so it stays matte and the painted colour wins.
- Tyres: a tread map (blocks across the crown plus dust), never a plain black torus.
- A deeper day sky (top `#2c69d0`) helps everything that reflects it.

## Measured (look_gate, 10 frames at 0.5 s steps, same method on both)
| | edge | empty % | lit C* p90 | luma |
|---|---|---|---|---|
| CB bomber | .170 | 9 | 41 | .47 |
| ours round 1 | .118 | 22 | 30 | .34 |
| ours texture pass | .128 | 21 | 38 | .39 |
Colour and brightness moved most of the way; edge and empty did not. What is left:
- Our close-ups fill the frame with big flat character faces. Keep the cast smaller in frame, as CB does.
- CB's fuselage carries roughly 2x our panel lines.
- CB adds light streaks and flares over the frame and specks in the air.
- His grade is brighter and warmer.
