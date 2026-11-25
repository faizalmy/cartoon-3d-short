# The fixed crew (Bug in the Machine, 2026-11-24)

Six recurring characters as flat bean cards in the crew card look (house-rules.md "Crew card look"; LostClips-like). Faizal picked this after trying
cute, anime and Ghibli versions; do not offer those again unless he asks.

- Code: `templates/engine/src/videos/bank/crew.ts` (OLLIE, BEA, GUS, PEARL, KIP, TAZ and `CREW`). Every outfit
  has `fable: true`.
- Look: dark brown ink #2f1f08, a small outlined nose circle, soft cheek blush, and a cream #fff2d9 sticker
  ring around the whole card.
- The ring: `stickerize()` in toon.ts. `cast.ts` applies it on its own to any `fable` outfit through `ringed()`,
  so put a crew member in a scene like any other Person.
- Sheets: `crew_sheet.png` (front, walk, 3/4; drawn before 2026-11-24, when the 3/4 slide went from 7u to 13u and the side
  view took the dress colour) and `crew_emotions.png` (18 faces each, on attic brown so the
  ring reads).

| Who | Role | Silhouette | Signature |
|---|---|---|---|
| OLLIE | the lead | short, flame quiff | ring eyes, orange hoodie |
| BEA | the expert | afro with a pencil | red square specs, teal jumpsuit |
| GUS | the boss | wide head, stout | comb-over, bulb nose, maroon suit, gold tie |
| PEARL | the elder | lilac beehive | cat-eye specs, pearls, plum dress |
| KIP | the kid | small, ginger mop | ears, freckles, blue tee, shorts |
| TAZ | the worker | tallest, beanie with a pom | beard, olive vest |

## Emotions
Use the `expr` names from `FACE` in toon.ts. The sheet shows the 18 that cover a top Ricks Clips Short
("Why Perfect Railroads Don't Work", 31M views):
- neutral, smile_closed (content), grin, laugh, delighted (thrilled);
- smug, suspicious, curious, stern, furious;
- furious + `fume: 1` (purple, steam), yell + `fume: 0.8`;
- shock, stunned, alarmed + `sweat`, nervous + `sweat`, sad, deadpan + `sweat` (fed up).

`yell` and `alarmed` were added for this cast. About 30 more faces exist in `FACE`.

**Limit:** brows carry most of the anger and suspicion. Bea's and Pearl's glasses and Taz's beanie hide their
brows, so stern, smug and furious look alike on them. For those three, act anger with fume, the mouth and the body.
