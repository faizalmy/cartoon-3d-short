# Directing the camera: decide before you move (written 2026-11-26)

`camera-moves.md` says which move fits a beat. This page comes first: it says what the shot is for, who the viewer
should watch, and how to hand the eye from one thing to the next. Read it at the shot-plan step, before picking moves.

Where it comes from: nine public video essays on film directing (listed at the end, links only) and one test shot of
our own. The rules are in our own words and mapped onto our engine. **Tested so far: one 8 s beat with two 3D toon
characters** (section "The test"; it used rules 1, 2, 4, 5, 6 and 10 and one cut for rule 7; rules 3, 8 and 9 are untested). Everything else is a starting rule: keep what a draft proves, drop what it does not.
A house rule wins over this page when they clash; the clashes are named below.

## The ten rules

Write the first three into `plan.json`; `plan_lint` check 13 reports the shots that have none.

| # | Rule | Build it with |
|---|---|---|
| 1 | **Intent first.** Every shot has one line: the one thing the viewer must get. If you cannot write it in one sentence, split the shot or drop it. | `"intent": { "<shot key>": "..." }` in plan.json |
| 2 | **A reason for every move.** Follow the action, turn the eye to the next thing, reveal, carry a feeling (push in = look at this, pull back = alone), share one character's view, or wander off to say "this no longer matters". No reason: a creeping hold. | `dolly`, `pushK`, `zoom`, `kicks`, `holdCam` |
| 3 | **One camera idea per film**, and one place where you break it on purpose (the twist). | `"camera_idea"` in plan.json; `camera-moves.md` section 3 lists nine |
| 4 | **Stage before you cut.** To change who the viewer watches inside a take, use the people first: bring that one nearer the lens, turn the others away, let only that one move (hands and eyes pull hardest), put them nearer the centre, have the others look at them. Then a small move that narrows the frame. | where the characters stand and turn; `pushK`; a second camera key |
| 5 | **A long take holds two or more framings**, joined by a character's move that the camera follows. The camera starts a few frames after the character, never before. | several `cams` keys in one shot (`dur` 18-40 f) |
| 6 | **A move has a start, a middle and an end.** It lands about 6 f before the beat or the word it serves. Two shots in a row do not move the same way. | `glide` (built into the keys); `ShotSpec.reframe` for the life layer's one reframe |
| 7 | **At a cut, think of the eye.** Put the next thing to look at where the eye already is. Cut on movement, or end still and cut into movement. Throw the eye across the frame only when the beat is chaos. | the first key of the next shot |
| 8 | **A gag has one angle.** Try two stills and keep the one where the eye goes face, thing, face. Stand back far enough to see the shape of the joke. | the stop-frame check, twice |
| 9 | **Use the frame edge.** A laugh can be something entering the frame, someone leaving it, or a pan, zoom or crane that shows what was hidden. What the camera cannot see, the characters cannot see either. | enter and exit paths, `zoom`, `dolly`, a sound on the frame |
| 10 | **Compose for the tall frame.** Two heads fit side by side only in a wide shot, so stack them on a diagonal: the near one low, the far one high and to one side. Move things up and down or near and far. An empty top is fine when the subject sits low and something will enter it. Never crop the eyes. | a camera above head height looking a little down; sets and props that are tall |

### Where a house rule wins
- Rule 2 says a camera may stand still. Ours never freezes: "still" means a creeping hold (`camera-moves.md`, the don'ts).
- Rule 4 turns characters away. A flat card may not turn more than 60 degrees from the lens (plan_lint 10 SAFE): use
  depth and size for cards, and turns only for 3D toon characters.
- Rule 7 is about cuts, and we cut rarely: never inside a place, under one cut per 25 s. It matters most at place changes.
- Rule 8 may ask for a wider frame than the face band allows. Tag that shot `skip: why` in the plan.
- The essays come from live action. One of them warns that tight face close-ups cramp in a tall frame; our round
  heads were measured on the reference and work, so "rest on the face" stays.

## The life layer is in the engine (since 2026-11-26)

`story.ts` now adds two things on top of every shot's keys, so a shot is never one held setup (house-rules.md "Life
layer" has the measurements behind it):
- a slow orbit about the look point across the whole shot, its direction flipping shot to shot;
- in a shot of 90 f or more, one 23 f reframe: a push in on wides, a small ease out on close-ups.

Per shot, in the `ShotSpec`:
- `arc: 0` turns the orbit off (a locked-off shot, a flat insert such as a phone screen, or a shot that orbits on its own keys).
  Any other number is the orbit's size in degrees.
- `reframe: <frame>` centres the reframe on a beat or a word. `reframe: false` turns it off. Use `false` when your own
  keys already reframe, as a directed take does.

Check it the way house-rules.md says: `cam_speed.mjs`, then stills at the first and last frame of every hand-framed
shot, because the orbit can push a character at the edge out of frame. plan_lint checks 8 PATH, 9 BODY and 10 SAFE
read the camera through `camAt`, so they see the orbit. On the template's own example (stills, 2026-11-26) the orbit
left the right-hand card touching the frame edge at the end of shot e2: frame a two-shot with room on both sides.

**plan_lint 14 FRAME (2026-11-27)** does that check on every frame instead of two stills. It also warns (never fails) when a head sits at the frame top with no headroom for most of a shot, or when a figure framed FS or wider has its feet below the frame. List who each shot is about in
`plan.json`:

```json
"frame": { "from": "scenes/<set>.ts", "subjects": { "road": ["dave"], "c3l": "skip: no one in it" },
           "height": { "dave": 1.75 }, "sit": { "dave": [[1504, 1611, 1.0]] } }
```

- The set file exports `at(key, f, dy)`, the character's world position at frame `f` raised by `dy` (the same export
  `cam_export.mjs` uses for the Blender foreground pass).
- **FAIL:** the head is partly outside the frame (CROP) or the lens is under 0.5 m from it (CAMFACE), for 3 frames or
  more in a row. **WARN:** the head is under 2 % of the frame height for most of the shot; a shot has no subjects listed.
- `sit` gives the head height for a frame range when the character is not standing (sitting, crouched, lying).
- First run, on the road remake: it found the head cut by the left edge on 5 frames of a camera change that two earlier
  looks at the clip had missed. The fix was two `frame()` keys (camera-moves.md "Frame by subject and size").
- On the engine template's own example it found the e2 fault described above by itself (right-hand card cut for 59
  frames). The template example is left as it is; a new film lists its subjects and fixes what the check finds.
- An ECU crops the head on purpose: list that shot as `"skip: ECU"`.
- A subject entering or leaving passes (fully out on one side of the run, whole on the other, 12 frames or fewer) and is
  listed as a note; a shot that opens or ends on a cut head fails; a subject never in frame is a WARN. All three seen
  in the 20 s remake test. Not yet forced in a test: CAMFACE (the lens in a face).
- **It cannot see** a wall, a prop, another character or the Blender world in front of the subject, feet cut by the
  frame, or a pose that moves the head (a deep bend, a throw): `at` gives the feet point only. Stills still cover those.

## The test (2026-11-26)

One beat, 8 s, two 3D toon characters, the same acting three times: a builder brags, an officer behind him notices and
walks up, the builder feels it. Intent line: "the officer has noticed, the builder has not."

| Version | Camera | What it shows |
|---|---|---|
| A0 | a single on each face, two hops, engine as it was (no life layer) | three clean singles; the two are never seen together, so the joke is told by the cut |
| A1 | the same, with the life layer | the same, with the set sliding behind the faces |
| B | one take with both in every framing: an opening push (0.3 % a frame), three framings, two moves that each start after an actor moves, then one cut on the frame his face changes, to the big face | the viewer sees the officer notice while the builder still grins, then gets the big face for the punch |

How it read:
- The singles (A0, A1) show a face bigger and punchier, but the joke is told only by the cuts.
- The one take shows what is between the two people, which is the intent line. Without the closing cut its last face was small.
- The best version in this test joined them: stage the notice in one take, then cut once for the punch. **This
  clashes with the house rule "never cut inside a place".** Not settled (asked 2026-11-26): until Faizal says
  otherwise the house rule wins, and the punch is a fast push in, not a cut.
- A0 against A1 is a small difference: the orbit is felt more than seen.
- Camera speed (`cam_speed.mjs`, px/f at 720): A1 median 4.7 to 7.4; B median 0.7, p90 5, and 418 only at the cut.
  A pure push reads as 0 on this metric, so judge a push by eye.

What the test taught, beyond the rules:
- **A hat hides the face from above.** From about 22 degrees down a hard hat covered the builder's whole face; at
  about 12 degrees the face read well. With a hat on, keep the camera close to level.
- **Work the positions out before rendering.** The first staging hid the officer behind the builder's hat in every
  framing. Projecting both heads into the 540 x 960 frame by hand (centre and radius, hat included) fixed it in one pass.
- **The first frame after a cut must not be a blink.** The cut first landed 2 f early, on closed eyes. Cut on the
  frame the face changes, and look at the frame run across every cut.
- **A slow push needs to be seen.** At 0.12 % a frame the first 3 s read as a still; 0.3 % reads as a move.
- **Strong lens blur does not work on 3D toon characters yet.** With `cInf` 14 and the focus on a character, that
  character came out soft; at `cInf` 5 it is fine. It looks as if the blur takes the depth of the wall behind the
  character. Not solved: keep `cInf` at 5 or under on 3D characters and do not plan a rack focus between them.

Judged by eye on stills and frame runs, by the maker only. No viewer has compared the versions.

## Sources

Links only. The lessons were taken from the videos' own words and rewritten; nothing is quoted.

- [Memories of Murder (2003) - Ensemble Staging](https://www.youtube.com/watch?v=v4seDVfgwOg), Every Frame a Painting: rule 4
- [The Spielberg Oner](https://www.youtube.com/watch?v=8q4X2vDRfRk), Every Frame a Painting: rule 5
- [Where Do You Put the Camera?](https://www.youtube.com/watch?v=wa1O3nqW5hQ), Every Frame a Painting: rules 1 and 3
- [6 Factors that Motivate Camera Movement](https://www.youtube.com/watch?v=eECgr_IN4d4), Shawn Dolinski: rule 2
- [Akira Kurosawa - Composing Movement](https://www.youtube.com/watch?v=doaQC-S8de8), Every Frame a Painting: rules 6 and 7
- [Directing Camera Movement, Ep4](https://www.youtube.com/watch?v=GbnYBmqBbKA), StudioBinder: rules 1 and 7
- [Buster Keaton - The Art of the Gag](https://www.youtube.com/watch?v=UWEjxkkB8Xs), Every Frame a Painting: rules 8 and 9
- [Edgar Wright - How to Do Visual Comedy](https://www.youtube.com/watch?v=3FOzD4Sfgag), Every Frame a Painting: rule 9
- [Damien Chazelle's Vertical Cinema Shot Breakdown](https://www.youtube.com/watch?v=-ZUSCZN6Fz4), Thomas Flight: rule 10
