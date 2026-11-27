# Camera moves: pick by story beat (written 2026-11-19)

Source: the free V1.1 camera guide by AI with CB (`CINEMATOGRAPHY.md` and `agents/camera-director.md` in
`~/Social/reports/research/2026-11-18-ricksclips-skill-v1.1/unzipped/`, personal-use licence). This page is written in our
own words and mapped onto our engine. His V1.2 sells "27 camera moves". Section 1 (7) + section 2 (11) + section 3 (9)
below = 27, so this is probably the same list grown, but the paid file was not opened. His promo video shows them as one
numbered library, M00-M26 (`outside/skool-v1.2-promo_transcript.md`); our numbers 1-27 below play the same role. His numbers are his measurements of
Ricks Clips, not ours; they warn, they do not block.

Our tools (`templates/engine/src/videos/bank/kit.ts`, `story.ts`): `dolly(pos, look, k)` move along a line, `pushK` creep
plus punch, `zoom` fov change, `holdCam` / `holdShot` a resting shot, `glide` / `smooth` easing, `kicks` impact shakes,
`xfade` crossfade, `FLASH_AT`, `FOREGROUND` near props, `life()` orbit + one reframe per long shot, `dofAt` lens blur.

### Frame by subject and size: `frame()` (2026-11-27)

Say who is in the shot and how big, not where the camera stands. `frame(subjects, size, opts)` in `kit.ts` returns the
camera for a key, so it drops into any `s(f)`:

```ts
{ f: A + 15, dur: 13, s: (f) => frame([{ p: at("dave", f) }], "MS", { az: 30, el: 6, fov: 44 }) },
```

- **Subject:** `{ p, h, w }` = feet point, height in metres (1.75 standing adult, about 1.0 sitting on the floor), width.
  A prop is a subject too (a tree: `{ p: base, h: 8.5, w: 2 }`). Two or more subjects: all of them are fitted.
- **Size:** how much of the subject, from the top of the head down, and how much of the frame height it fills.

  | Size | Part framed | Fills | Frame height (1.75 m adult) | Use |
  |---|---|---|---|---|
  | ECU | 14 % (the eyes) | 80 % | 0.3 m | one look, one detail; crops the head on purpose |
  | CU | 29 % (the head) | 50 % | 1.0 m | a face reacting |
  | MCU | 45 % (chest up) | 60 % | 1.3 m | talking, most reactions |
  | MS | 62 % (hips up) | 70 % | 1.55 m | acting with the arms |
  | FS | all | 72 % | 2.4 m | whole-body acting, a fall, a walk |
  | WS | all | 36 % | 4.9 m | the subject in its place |
  | EWS | all | 15 % | 11.7 m | the place, the subject small |

  The numbers are ours, worked out for the 3.5-head build in 9:16 (a 0.5 m head just fits the width at CU). The box is
  also fitted to 90 % of the frame width, which decides wide subjects and groups. An ECU of one subject skips the width
  fit, so plan_lint 14 will fail it: list that shot as `"skip: ECU"` in `plan.json` "frame".
- **Options:** `az` degrees round the subject from in front (0 = camera on +z, + = toward +x), `el` degrees up (negative
  = a low camera looking up), `fov`, `sx` / `sy` place the subject on screen (-1..1 of the half frame; `sy: -0.35` sets it
  low to leave sky), `push` (1.1 = 10 % bigger), `roll`.
- **It follows.** Pass the subject's position at `f` and the camera rides with a walk, a fall or a throw. A typed
  `pos` / `look` key stays put while the character leaves the frame: that was the fault in the road remake.
- **Moves still come from the keys.** Two `frame()` keys with different size or `az` give the push, pull or arc between
  them; `dolly` and `pushK` are still right for a move along a line you choose.
- **Limits:** the subject is a box, not the pose. A lying or thrown body is wider than its `w`: give it a bigger `w` or a
  wider size. It does not know walls: plan_lint 8 PATH still checks the camera's path. The camera is held 0.12 m above
  the first subject's feet, so a low angle cannot go under the ground.
- **Self-check:** `templates/scripts/frame_test.ts` (run line in its header): every size at 3 angles fills its share
  within 0.05, each size stands further back than the one before, two subjects stay inside the width, `sx` lands where
  asked. 25 of 25 pass (2026-11-27).

## 1. Pick the move by what the scene is doing (7)
| # | The scene | The move | Build it with |
|---|---|---|---|
| 1 | Talk, a reaction, a joke on a face | rest on the face, slow push; 1-2 s hops between faces | `holdCam` + `pushK` (0.15-0.35 %/f, 0.6 on the punch word) |
| 2 | Something travels (cart, walker, letter, ball) | ONE move rides with it for 3-7 s and lands on a face or the noun; no rest in the middle | `dolly` keyed to the mover's path, `glide` in and out |
| 3 | A place is introduced | start on a detail, rise or pull back until the place towers over the character | `dolly` up and back, fov steady |
| 4 | A mechanism is explained | follow the force through the machine in one move (hand → lever → rod → signal) | chained `dolly` keys with `via` look points, no rest |
| 5 | Time passes | a dissolve, or the light changes inside the shot; never a flat title card | `xfade` 14-30 f, or a light preset blend |
| 6 | A big thing arrives | low and close, the thing rises over the lens, the character small at the bottom | low `pos`, look up, slow push |
| 7 | The payoff | very close right after a wide, or the object comes to the lens | cut or fast `dolly` in; object path toward the lens |

## 2. Action beats: anything that flies, falls, races or crashes (11)
Scan the script at the shot-plan step for every such beat. A beat that is heard but not seen gets a kick and a flash on
its word, not a move. If a place has nothing moving, give it one motivated mover (a bird, a cart, a door) to catch.
| # | Action | Camera |
|---|---|---|
| 8 | Vehicle (car, cart, train, boat) | low chase beside the wheels (1-2 m up), swing 60-120° round to the front on the overtaking word, then catch it at a bend as it passes the lens low |
| 9 | Flying (bird, plane, thrown thing) | chase; let it leave, the camera runs on and catches the top of the arc against the brightest thing in the sky; it passes over or under the lens; follow-away on a longer lens |
| 10 | Running (person, animal) | side chase at hip height with lead room; when it stops, the camera carries on 6-10 f and settles back |
| 11 | Jump, fall, throw, launch | catch from low at take-off, crane with the arc, top of the arc on the punch word, follow down, kick + dust on landing |
| 12 | Crash, impact, explosion | slow push toward the impact point, contact 0-3 f before the word, 7 f kick sized by the hit, flash ≤2 f, then crane out 20-30 % on the aftermath |
| 13 | Two characters clash | orbit the midpoint 90-180° over the exchange, 4-8° roll on each hit, push in on the deciding blow |
| 14 | Pursuit | chase the hunter, aimed a little toward the prey, then hand off to a catch of the prey as it passes the lens |
| 15 | Crowd, army, flood | the crowd holds still and the camera moves: crane or truck over it, one fast mover through the foreground |
| 16 | Big reveal (ship, building, machine) | crane low → high with a push; the thing fills ≥ 2/3 of the frame height at the end |
| 17 | Small object (coin, lever, button, pour) | an insert INSIDE the take: push in on a long lens (fov ~15-25), then glide back out; never a cut to a separate insert |
| 18 | POV (cart seat, cockpit, window) | camera fixed to the vehicle, the world rolls with it; overlays only with a story reason |
Hand-offs between moves inside one take blend over 14-30 f (`glide`), never a cut.

## 3. One camera idea for the whole film (9 families, pick one)
Before any keys: write five candidates from different families, score each 1-5 (fits this story's mechanism, unseen in
the reference, tells the twist better, loops cleanly, buildable), take the top one, keep the runner-up. Rough in its
hardest shot first; if it breaks a don't, switch to the runner-up once. Write it as `camera_idea` in plan.json:
name, why (one sentence tied to the story), signature (the one move people will remember).
| # | Family | The idea |
|---|---|---|
| 19 | The mechanism is the path | the camera moves the way the story's thing works (a pendulum, a rolling coin, a burning fuse) |
| 20 | The object's journey | ride with one object from the first hand to the last; people come and go around it |
| 21 | The scale ladder | macro on the tiny cause, each beat one step wider, last frame the whole consequence (or reversed) |
| 22 | The watcher | one fixed vantage all film (a window, a statue); only pushes and pans, one move breaks the rule at the twist |
| 23 | The mirror loop | the second half retraces the first half's path with everything changed; last frame = first frame |
| 24 | The vertical story | 9:16 is tall: cellar to roof, sea bed to mast; the camera only climbs, the payoff is at the top |
| 25 | Through the thing | every place change passes through the story object (keyhole, bullet hole, window): a hidden cut each time |
| 26 | The handoff | the camera follows whoever holds the power; when power changes hands, the camera changes master in one move |
| 27 | Shadow first | each new character arrives as a shadow or reflection before the camera finds them |
Three hero moments get a camera event on their punch word (a reveal, a catch, an impact, a rise, a pass through): the
hook, the turn ("You see"), the payoff. Everything between them stays quiet so they read as events.

## 4. Don'ts
- Never a frozen frame: a rest is a slow creep (our "every hold creeps"); the camera is level while it rests.
- Never a named thing off screen or behind something when its word is said (plan_lint checks 1-3).
- Never cut inside a place. Cut only on a jump in place or time, and hide it: a foreground wipe, a pass through the story
  object, a flash on an impact. Aim for under one cut per 25 s.
- Never zoom to reframe: move the camera. Long lenses only for object inserts.
- Never look down on a character card by more than ~10°: our cards are flat and read squashed from above. The camera comes
  down to the character (chest to eye height for talk, low looking up for power). Top-down only with no character in frame;
  a shot that starts high cranes down before the character enters. Cards turn about the vertical axis only, never tipped.
- Never a sideways crosser in 9:16: a left-right mover leaves the tall frame in ~0.5 s. Stage depth and height: toward and
  away from the lens, up and down. Fast things pass above or below the lens.
- Never swing the view more than 120° in one move; lay places along the direction of travel so the camera never turns back.
- Never let the camera pass through geometry (the sight-line culler and stop-frame stills catch it).
- Never roll at rest: roll 4-6° only inside a travel and back to zero on landing; impact kicks flip sign every frame and die
  in 7 f.
- Never cross the line between two people talking: keep the camera on one side.
- Never a device without a story trigger. "The reference did it" is not a trigger.
- Never stage a character behind furniture; beside it.

## 5. The reference numbers (his measurement of 24 reference Shorts, 720x1280, 30 fps; bands, not laws)
| Measure | Value | Ours today |
|---|---|---|
| Hard cuts per 10 s | 0.4 (0-2.5) | 1-2 per film: same |
| Frames moving (≥ 2 px/f) | 67.5 % (42-94) | ~65 %: same |
| Frames held (< 0.3 px/f) | 9.4 % | creep on every hold: same idea |
| Speed p90 | 23.3 px/f (10-34) | peak ≤ 25 px/f at 720p: same |
| Tracking (subject still, world streams) | 28 % (15-62) | not measured; worth adding to cam_speed |
| Every shot changes scale | ≥ 10 % (long shots ~+100 %) | not measured |
| Shot entry / landing speed | enters moving ~4.5 px/f, lands ~1.4 | glides start and end at zero: he enters moving |
| Rests per 10 s | ~2.2-4.5 (talk films ~4, travel films ~2.5) | not measured |
| Longest travel | 3-7 s | glides 18-40 f: shorter than his |
| Move attack / release | 6-12 f / 7-15 f | glides ~10 f in / 10 f out: same |
| Quiet zoom | active 62-88 % of frames, 85-95 % of it push-in, 0.19-0.98 %/f | creep 0.15-0.35 %/f, 0.6 on punches: same range |
His later notes (2026-11-12) push further: moving ~100 % of the time, ~69 % push in and ~12 % pull back, shot joins by the
move itself or a 6-14 f blend. Treat that as one maker's taste, not a measurement.

## Where this differs from our rules (ours stay until Faizal says otherwise)
- His 24 mm lens (~73° tall) close to the characters: our shots mostly run fov 34-46 (median ~40, wides up to 58-80). Try it on one shot before changing the
  default; a wide lens close up distorts the sets, not the flat cards.
- His caption-band rule (no head at 58-76 % of the height) only matters with burned-in captions, which we do not use.
- His travels enter moving; ours ease from zero. Entering moving hides cuts better; try it at hidden cuts first.
