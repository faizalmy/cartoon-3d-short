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
- **toon3d** (`bank/toon3d/`: `toon3d.ts`, `poses3d.ts`, `designs3d.ts`, `wardrobe3d.ts`, `face3d.ts`, `hair3d.ts`, `acting3d.ts`): real 3D models that read as 2D. They have flat fill, one hard shadow step, an inverted-hull ink line and drawn faces. Every joint is rigged, with FK angles, 2-bone IK to landmark targets, auto-grounding and 58 pose presets. There are also cycles (walk, run, idle, wave, talk, cheer, jump and more) and three one-shot moves with planted feet and per-part timing: a stumble and save, a fall to one knee and a faceplant. The engine is generic: a new look is a `Design` (body proportions, colours, head shape, face drawing, hair and hats). `film3d.ts` mounts one in a film set (layer, shadows). How-to: [`toon3d.md`](templates/engine/src/videos/bank/toon3d/toon3d.md).

| Same poses on the adult, stout and kid builds | Pose presets |
|---|---|
| ![designs](assets/designs.png) | ![poses](assets/poses.png) |

The default design is `ricksDesign`. It stands 3.5 heads tall and comes in four builds: adult, stout, slim and kid. It has a round deadpan head, a capsule torso with straight sides and a flat round-cornered bottom, and drawn ink-line limbs with dot hands. The plum outline is bold and smooth, runs under the chin, and is heavier on the shadow side (about 4 % of the head width on the lit side, 6 % on the dark side):

![ricks build](assets/ricks.png)

### Wardrobe
`wardrobe3d.ts` dresses that build. Clothes are flat drawings wrapped all round the body, so they hold from every angle and in every pose. Arms stay plain ink strokes: there are no cloth sleeves.

| Piece | What there is |
|---|---|
| Outfits | shirt, overalls, apron, coat, suit, hoodie, vest, hi-vis, dress; polka-dot and check prints |
| Marks | 19 small details, at most 5 per body: collar, buttons, belt, pocket, pen, tie, bow tie, badge, name tag, patch, zip, lanyard, logo, strings, stripes, hem, shoulder bag, tool belt, backpack |
| Hats | 16: cap, beanie, bowler, hard hat, chef, police, top hat, crown, bucket, sun hat, mortarboard, headband, party, beret, visor, cowboy |
| Hair | 9 styles (the back): short, side, bob, long, bun, ponytail, pigtails, buns, spiky. 10 cuts (the front): plain, sweep, part, fringe, curtains, crop, quiff, tousled, curly, tuft. Any style goes with any cut |
| Face and head | round or square glasses, shades, 5 moustaches (neat, handlebar, walrus, brush, curled), beard, goatee, chin patch, stubble, headset, earrings, a pencil in a bun, sunglasses pushed up |

A character is one small spec:

```ts
ricksDesign({ top: "#e8e2d4", outfit: { kind: "overalls", color: "#5a7d5a" }, hat: { kind: "sunhat", color: "#e6cf9a" }, detail: ["pocket"] })
```

Or take one of 16 role presets (builder, chef, doctor, office, boss, police, farmer, mechanic, student, waiter, scientist, teacher, tourist, courier, shopper, artist). The role fixes the clothes; the seed picks skin, hair and resting face, so two builders in one shot still differ:

```ts
ricksDesign(roleRicks("builder", 3))
```

Each preset from the front and the back:

![role presets](assets/roles.png)

A self-check runs without a browser. It checks the mark limit, that a seed always gives the same person, that no clothes line is drawn without a width, that the brows stay clear of every hat and that no hair cut covers the eyes:

```bash
cd templates/engine && node_modules/.bin/esbuild scripts/wardrobe_check.ts --bundle --platform=node --log-level=error | node
```

### Faces and hair
The face engine draws 60 named emotions from one blendable face state, with head FX (sweat, anger, "?", "!", sparkles, hearts, zzz):

![faces](assets/faces.png)

Faces act without any voice data (`acting3d.ts`): one-frame emotion swaps, blinks, eye moves, a mouth that keeps changing and a head that never stops. Each character can have its own resting face:

![resting faces](assets/temper.png)

The hair engine builds hair from one spec (a cap with a free hairline all round the head, raised shapes such as a quiff or curls, drawn strand lines, side curtains, a short, bob or long back, tails, buns, a braid and more). Hair comes down to brow level and lies flat on the head; the brows are drawn again on top of it, so they always show. Hanging pieces fall toward the ground as the head turns, nods or falls.

The nine styles from the front, three-quarter front, three-quarter back and behind, then the ten cuts:

![hair styles](assets/hair.png)

![hair cuts](assets/cuts.png)

A short motion loop is in `assets/loop.mp4`.

## Install
```bash
git clone https://github.com/faizalmy/cartoon-3d-short ~/.claude/skills/cartoon-3d-short
```
You also need Node 18+, Python 3, ffmpeg, and [Remotion](https://www.remotion.dev/) with `@remotion/three`. The engine template lists the exact versions in `templates/engine/package.json`.

To start a film, copy `templates/engine/` into a new folder, run `npm install`, and ask Claude for a short.

## Layout
`SKILL.md` is short on purpose: the rules, the choices and one line per pipeline step. Each reference file says at its top when to read it.

| Path | What it is | Read it |
|---|---|---|
| `SKILL.md` | The rules that always apply, the style choices, the pipeline in one line per step, and a table of where to read next | first |
| `references/pipeline.md` | Every pipeline step in full, the `plan_lint` checks, the final QA | before each step |
| `references/house-rules.md` | The card kit, acting and camera grammar, long form, look A and look B, world animation | before planning a film |
| `references/characters-3d.md` | The 3D character standard: sizes, look numbers and the decisions behind them | before any 3D character work |
| `references/look-values.md` | The shipped look values and the measured look targets | before tuning light, colour, ink or lens |
| `references/look-match-loop.md` | Matching a reference look with several agents | before a look-match pass |
| `references/gotchas.md` | Render and engine gotchas, and the readability traps | before the first render and before staging a shot |
| `references/sources.md` | Sources, study material and dated notes: the reasons behind the rules | when a rule's reason matters |
| `references/camera-moves.md`, `STYLE_BIBLE.md` | 27 camera moves; the script and visual formula | at the shot plan and the script |
| `references/workflow/` | Look flow, scene craft, light and texture passes | before look work |
| `references/reports/` | Measured reports: motion, depth, textures, characters, lighting, outlines, grade, sound | as the source of numbers |
| `references/remake.md` | Rebuilding one reference short shot for shot, as a private test | for a remake test |
| `references/outside/` | Notes on other makers' public workflows, read as data | background |
| `references/looks/`, `references/cast/` | Reference sheets for style study, and the crew sheets | style study; the crew |
| `templates/engine/` | The current engine: sets, cards, toon3d and its wardrobe, look B (`pbr.ts`), draft and QA scripts, the toon3d test sheets (`scripts/sheet.sh`, `scripts/toon3dsheet.ts`) and the 360 outline check (`scripts/spin_check.py`) | copy it to start a film |
| `templates/bridge/` | Source of the first film, *The Bridge That Fell for a Song* | for its look values |
| `templates/scripts/` | `plan_lint`, look, colour and light gates, fitting, and the sound pipeline | run from the project |
| `templates/remake/` | Tools for the remake test | for a remake test |
| `assets/` | Renders used in this README | |
| `assets/archive/` | Older README pictures, one dated folder per stage | to see how the look changed ([index](assets/archive/README.md)) |

Look B (the default world look) needs scanned textures, models and Earth maps that are not in this repo. Without them a film still renders, without the scans.

Some notes point to the author's local folders (`~/Social/...`, `~/Sites/...`). They are background reading only; the skill works without them.

## Notes
- Set `REMOTION_TMP` to a folder on a big drive. Every Remotion bundle copies `public/` into the temp folder.
- Story, characters and voice should be your own. Use the references for the look, not the content.

## Credits and licence
By Faizal. Includes the toon3d character engine, look B, plan_lint, the sound pipeline, the remake tools and the house rules.

Code and docs are MIT, see `LICENSE`. The reference frames in `references/looks/` are included for style study only. They belong to their creators and are not covered by the MIT licence.
