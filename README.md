# cartoon-3d-short

A Claude Code skill that makes 55-70 s vertical cartoon story shorts: 2D-looking characters in a colourful 3D world, with ink outlines, lens blur, gliding cameras, narration, music and a sound on every action. Everything renders with three.js inside Remotion on your own machine. No AI video generator.

![Turntable of the 3D toon characters](assets/turn.png)

## What it does
Say *"Use the cartoon short skill and make a short about ..."* in Claude Code. Claude follows `SKILL.md`:

1. Topic and facts, with sources.
2. Script (about 3.7 words a second).
3. Scratch voice and word times.
4. Shot plan in `story.ts`, checked by `plan_lint` before anything renders.
5. World, characters, post, sound.
6. Stills, a draft, the final 2K render and a QA pass.

## Characters
Two character systems ship with it.

- **Flat ink cards** (`toon.ts`, `cast.ts`): camera-facing cards with bean heads, 40 expressions, and front, 3/4 and side views.
- **toon3d** (`bank/toon3d/`: `toon3d.ts`, `poses3d.ts`, `designs3d.ts`): real 3D models that read as 2D. They have flat fill, one hard shadow step, an inverted-hull ink line and drawn faces. Every joint is rigged, with FK angles, 2-bone IK to landmark targets, auto-grounding and about 63 pose presets. There are also cycles: walk, run, idle, wave, talk, cheer, jump and more. The engine is generic: a new look is a `Design` (body proportions, colours, head shape, face drawing, hair and hats). How-to: [`toon3d.md`](templates/engine/src/videos/bank/toon3d/toon3d.md).

| Same poses on the adult, stout and kid builds | Pose presets |
|---|---|
| ![designs](assets/designs.png) | ![poses](assets/poses.png) |

The default design is `ricksDesign`. It stands 3.5 heads tall. It has a round deadpan head with a bold smooth outline that runs under the chin, a capsule torso with a flat round-cornered bottom, drawn ink-line limbs with dot hands, and plum ink that is heavier on the shadow side:

![ricks build](assets/ricks.png)

The wardrobe (`wardrobe3d.ts`) dresses that build: 9 outfits, 16 hats, 9 hairstyles, glasses and beards, carried bags, and 16 role presets (`roleRicks("builder", seed)`), each shown here from the front and the back:

![role presets](assets/roles.png)

The face engine draws 60 named emotions from one blendable face state, with head FX (sweat, anger, "?", "!", sparkles, hearts, zzz):

![faces](assets/faces.png)

Faces act without any voice data (`acting3d.ts`): one-frame emotion swaps, blinks, eye moves, a mouth that keeps changing and a head that never stops. Each character can have its own resting face:

![resting faces](assets/temper.png)

The hair engine builds hair from one spec (a cap with bang points, side curtains, a short, bob or long back, tails, buns, a braid and more). Hanging pieces fall toward the ground as the head turns, nods or falls.

Two earlier chibi designs are parked in `bank/toon3d/parked/` and are not in use.

A short motion loop is in `assets/loop.mp4`.

## Install
```bash
git clone https://github.com/faizalmy/cartoon-3d-short ~/.claude/skills/cartoon-3d-short
```
You also need Node 18+, Python 3, ffmpeg, and [Remotion](https://www.remotion.dev/) with `@remotion/three`. The engine template lists the exact versions in `templates/engine/package.json`.

To start a film, copy `templates/engine/` into a new folder, run `npm install`, and ask Claude for a short.

## Layout
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: pipeline, rules, fixes and the final look values |
| `references/house-rules.md` | Rules added on top of the original: gates, look B, world animation, sound |
| `references/camera-moves.md`, `STYLE_BIBLE.md` | 27 camera moves; the script and visual formula |
| `references/workflow/` | Look flow, scene craft, light and texture passes |
| `references/reports/` | Measured reports: motion, depth, textures, characters, lighting, outlines, grade, sound |
| `references/remake.md` | Rebuilding one reference short shot for shot, as a private test |
| `references/outside/` | Notes on other makers' public workflows, read as data |
| `references/looks/`, `references/cast/` | Reference sheets for style study, and the crew sheets |
| `templates/engine/` | The current engine: sets, cards, toon3d, look B (`pbr.ts`), draft and QA scripts |
| `templates/bridge/` | Source of the first film, *The Bridge That Fell for a Song* |
| `templates/scripts/` | `plan_lint`, look, colour and light gates, fitting, and the sound pipeline |
| `templates/remake/` | Tools for the remake test |
| `assets/` | Renders used in this README |

Some notes point to the author's local folders (`~/Social/...`, `~/Sites/...`). They are background reading only; the skill works without them.

## Notes
- Set `REMOTION_TMP` to a folder on a big drive. Every Remotion bundle copies `public/` into the temp folder.
- Story, characters and voice should be your own. Use the references for the look, not the content.

## Credits and licence
By Faizal. Includes the toon3d character engine, look B, plan_lint, the sound pipeline, the remake tools and the house rules.

Code and docs are MIT, see `LICENSE`. The reference frames in `references/looks/` are included for style study only. They belong to their creators and are not covered by the MIT licence.
