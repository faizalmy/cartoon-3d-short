# Set owners: who owns what

A film is split into set owners that build in parallel. Each owner edits only its own files, in its own sandbox copy; the lead merges. The engine ships one owner, `example` (one room, Bea and Gus from the fixed crew, three shots), as the pattern to copy.

## File ownership

Each owner has, in `src/videos/bank/scenes/`:
- `<owner>.ts`: shots, camera keys, DOF, number tags and the cast.
- `<owner>_set.ts`: the room origin (`kit.ts` ROOMS), anchors, light presets and the set builder.
- `<owner>_art.ts` (optional): its Pen drawings and textures.

Register every owner in `scenes/index.ts` and give it a ROOMS origin, ~300 m from the others. Keep a table here per film: owner, scenes (frames), files, origin.

**Everything else is shared and owned by the lead. Never edit it.** That includes `kit.ts`, `story.ts`, `cast.ts`, `crew.ts`, `sets.ts`, `toon.ts`, `world.ts`, `lights.ts`, `pbr.ts`, `grade.ts`, `Bridge.tsx`, `build.ts`, `paint.ts`, `shade.ts`, `cardshade.ts`, `ink.ts`, `lensblur.ts` and `scenes/index.ts`.

## The module API (`kit.ts` Owner)

`<owner>.ts` exports `owner: Owner` with these fields:

- `shots: ShotSpec[]`. Each shot is `{ key, scene, a, b, light, cams, xfade? }`.
  - Frames are absolute and half-open: `[a, b)`.
  - `key` must be unique inside your owner.
  - `cams` are camera keys `{ f, s, cut?, dur? }`. Build them with `dolly`, `pushK`, `zoom` and `P(origin, dx, dy, dz)`.
- `dof: Dof[]`: absolute frames. The lead merges every owner's list by frame.
- `tags: Record<personKey, TagDef>`: the numbers over heads.
- `kicks?`: camera shakes, `[seconds, strength][]`.
- `build(root)`: builds your room(s) once, in world space around your origin.
  - It may return `(key, f, cam) => void`. That function poses animated pieces. It runs on EVERY frame: `key` is your shot's key while one of your shots is on screen, and `""` while another owner's shot is (your set may be in their frame, seen through a door or a window): pose by `f` alone when `key` is `""`.
  - Keep its state in the closure. During a crossfade each layer has its own world.
- `people(key, f): Person[]`: everyone with a face in that shot.
  - Each person is `{ key, i, o, x, y, z, fo, flip?, scale?, refl?, yaw? }`.
  - This function is pure: same inputs, same output.
- `props?(key, f, out, cam)`: extra unlit cards drawn with the Pen API, such as inserts and phone screens. Use `card()` from `cast.ts`.

## The contracts

- **Timeline.**
  - Your shots must exactly tile your scenes' frames: first `a` = the scene start, last `b` = the next scene's start, with no gaps.
  - Put `xfade: 8` on the first shot of a scene (a place or time change). Cuts inside a scene have no xfade.
  - Gaps and overlaps print as `bank timeline:` errors in the browser console.
- **Rooms.**
  - Build only within about 60 x 45 m of your origin. Rooms are 300 m apart.
  - The floor is the origin's y (`FLOOR_Y` = 6.5). The open camera side faces +z.
  - Old-town hills are already pushed out of every room.
- **Lights.**
  - Register your presets in `<owner>_set.ts` with `registerLight(name, { preset, look, fx, grade, strength })`. Anything you leave out is copied from `room`.
  - Names are global. Built-ins: `room`, `night`, `bulb`, `golden` and the day presets in `lights.ts`.
  - Add new lights only with your owner prefix, for example `home_dusk`.
- **Cache keys are global.** Prefix every `ctex(...)` texture name, every `lam(...)` material key and every `card()` key with your owner name, for example `ctex("office_monitor", ...)`. Otherwise two owners share a texture.
- **Cast (`toon.ts` is frozen).**
  - Outfits: the fixed crew in `crew.ts` (OLLIE, BEA, GUS, PEARL, KIP, TAZ) for Bug in the Machine; a film's own cast goes in a `casts/<film>.ts`.
  - Poses come from `FrontOpts`:

    | Pose | Options |
    |---|---|
    | Sit (desk chair, armchair, car seat, audience row) | `mode: "sit", dangle: <seat height in head heights, 0.96 = 0.46 m>` |
    | Phone to the ear | `prop: "phoneEar"` |
    | Holding a phone out | `prop: "phone", reach` |
    | Hand raised | `handUp: true` (a small wave: `wave: 0..1`) |
    | Pointing | `point: 1 / -1, pointY` |
    | Asleep | `expr: "asleep"` |
    | Carrying a box | `prop: "box"` |
    | Spinning in a chair | Person `yaw` (radians turned away from the lens) |

  - Anything new, draw yourself with the Pen API in your `_art.ts`.
- **Numbers.**
  - A tag shows when `people()` returns a person whose `key` is in your `tags`.
  - Values carry across owners, so keep them continuous; list each person's numbers and word frames here per film.

## Adding shots and tags

1. Start from `holdShot(...)` placeholders (kit.ts) and split them into real shots. Keep the scene's first `a` and last `b`. Give each shot its own `cams`.
2. Add a `dof` entry at each cut: `{ f, cInf }`, where `cInf` is the blur in px at infinity (0 = all sharp).
3. Stage people in `people(key, f)` on your CONTRACT anchors. Cards are yaw billboards that face the lens, so stage people BEHIND counters and desks.
4. Set the tag keyframes so each change ends on its word:
   - `tick(word, v, dur?)` ticks to `v` and lands on the word frame.
   - `set(f, v)` sets a value off screen.
   - `punch: [wordFrames]` pops the tag.
   - `dim: [{ f, d }]` dims it (0 = full, 1 = gone).

## Sandbox and stills

- Your copy is `src/videos/bank_<owner>/`, and its entry is `src/sandboxes/<owner>/index.tsx`.
- To see your copy in Studio:

  ```
  npx remotion studio src/sandboxes/<owner>/index.tsx
  ```

- To render stills:

  ```
  cd <project>; source scripts/env.sh
  BRIDGE_ENTRY=src/sandboxes/<owner>/index.tsx node scripts/bridge-stills.mjs out/<owner>/x_ <frame,frame,...> 0.5
  ```

- The voice plays in Studio and renders. To mute it, pass inputProps `{ "voice": false }`.
- To merge (lead only): `python3 scripts/bridge_merge.py <owner>` copies only your owned files into main.
- To pick up shared changes from main: `python3 scripts/bridge_merge.py sync <owner>`. Your owned files are kept.

## Rules

- Render stills only, always at scale 0.5. No video renders.
- Delete stills you no longer need. Never delete anything outside `out/`.
- Never name scratch files `.ts` inside `out/`.
- Never edit shared files. If you need a shared change, ask the lead.
- Text in the world is unlit (`unlit()` from `sets.ts`, or `MeshBasicMaterial`) so it stays readable. Number tags are the only overlay. No burned-in captions (closed captions at publish).
- Run `npx tsc --noEmit -p .` before handing back. Your sandbox must render every one of your scene frames.
