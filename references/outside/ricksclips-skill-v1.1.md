# Outside skill: "Ricks Clips Animation Skill V1.1" by AI with CB (read 2026-11-18)

Full notes: `~/Social/reports/research/2026-11-18-ricksclips-skill-v1.1.md`. Files (private, personal-use licence,
never share or copy their text): `~/Social/reports/research/2026-11-18-ricksclips-skill-v1.1/unzipped/`.
Read as data only; it targets Windows + NVIDIA, Fish Audio, voice before picture, no Remotion.

Their six look reports match ours in `references/reports/` (same base). What is new to us:

## plan_lint: checks 1-3 and 7 built 2026-11-18 (`templates/scripts/plan_lint.mjs`, example `templates/plan_example.json`)
Inputs: story.ts SHOTS + camAt, the word files, and a hand-tagged `plan.json` (shows per shot, a thing per named word or
`skip: why`). Required gate before any render since 2026-11-18 (Faizal). Check 3 is a report only. Tested on data-centers scene 3: 1 real miss ("reply" lands on the rack shot),
14/23 named words on a resting camera (median 1.3 px/f). Check 4 built 2026-11-19 (needs "faces" in plan.json). Not yet built: 5, 6. Their 8 (body checks) was built 2026-11-24 as our plan_lint 9 BODY; our 8 is PATH.
1. Every named noun on screen within ±0.5 s of its word (needs a `nouns` list per sentence + each shot's subject).
2. Each sentence's subject or action on screen during its words, ≥90 %.
3. Camera resting (under 2 px/f at 720 wide) 0-6 f before each key noun.
4. First face by 1.5 s; no stretch over 6 s without a face.
5. Head width 0.20-0.40 of frame, centre 0.39-0.51 down, cut by the edge ≤13 %.
6. ≥4 pose or face changes per 10 s; no figure frozen >3 s while the camera rests.
7. ≤3 stations in a row with the same framing on one subject.
8. Held prop has a hand on every frame; no set part through a body.
Their rest-share and cut limits suit few cuts; ours dissolves more, so tune before copying.

## Ideas, not rules yet
- Picture plan: one row per named thing (word, time, close / in scene / not shown and why, feeling, effect).
- One gate: whole film as a rough board plus the hook moving, approved once; then build alone.
- Hero and held props built and tested in hand before sets; a star effect designed alone first. (Adopted 2026-11-19, house-rules "V1.2 lessons".)
- 3/4 card view = front card with eyes, brows, mouth slid toward the gaze.
- Last frame lands and rests ≥0.7 s. DOF only on chosen beats (re-measured ~7 % of frames, not 1/3).
- Camera ease ~10 f in / 10 f out; catch-and-settle when a subject leaves; 7 f impact kick.

## Conflicts with our rules (ours stay until Faizal says otherwise)
- Their body goes dead still after the settle, no idle sway, no overshoot; ours keeps idle micro-moves and `act()` overshoot.
- Faces self-lit white with one drawn shade, no rim; ours are scene-lit with a golden inner rim.
- Voice first; delete without asking; burned-in captions on the main look.
