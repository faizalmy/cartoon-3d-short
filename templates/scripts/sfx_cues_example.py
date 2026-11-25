#!/usr/bin/env python3
"""Example SFX cue script (from the Mo short) -> out/audio/cues.json. Copy it as scripts/sfx_cues_<film>.py.
House rule "Sound every action" (2026-11-24): a cue on every action (gag, hit, pop, spray, door, landing), one
amb_<place> bed per place as a looped cue (loop frames set, gain about 0, the mixer puts it AMB_UNDER dB under the voice),
no cut whooshes. plan_lint check 11 SOUND checks the cues against plan.json "sound". A cue names (word, near frame): the nearest whisper occurrence of that word
in cuts.ts WORDS, so it follows a re-cut. Frames are word onsets (WORDS already lead by 0 f; the picture acts 2 f early).

  python3 scripts/sfx_cues_<film>.py
"""
import json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
t = open(ROOT / "src/videos/bank/scenes/cuts.ts").read()
words = [(w, f) for blk in re.findall(r"L\d+: (\[\[.*?\]\]),?\n", t[t.index("WORDS"):]) for w, f in json.loads(blk)]
# (word, near frame, sfx id, gain dB, frame offset, loop frames or None)
CUES = [
 ("chicken", 240, "chicken_cluck", -8, 0, None),
 ("review", 380, "camera_shutter", -8, 0, None),
 ("covered", 500, "paper_slap", -8, 0, None),
 ("quiet", 670, "crickets", -14, 0, 50),
 ("chickens", 880, "chicken_cluck", -10, 0, None),
 ("picks", 965, "leaf_rustle", -10, 0, None),
 ("ate", 1050, "slurp", -6, 0, None),
 ("hooked", 1110, "boing", -6, 0, None),
 ("viral", 1200, "notif_ding", -6, 0, None),
 ("thousands", 1250, "crowd_rush", -12, 0, 70),
 ("gone", 1380, "poof", -6, 0, None),
 ("frozen", 1440, "ice_clink", -8, 0, None),
 ("like", 1500, "table_slam", -4, 0, None),
 ("collapsed", 1680, "body_thud", -4, 2, None),
 ("collapsed", 1680, "dizzy_tweet", -14, 22, 45),
 ("pave", 1960, "jackhammer", -12, 0, 40),
 ("parking", 2050, "car_horn", -10, 0, None),
 ("discount", 2400, "cash_register", -6, 0, None),
 ("discount", 2560, "crowd_cheer", -10, 0, None),
 ("plastered", 3260, "paper_slap", -6, 0, None),
 ("died", 3380, "slide_whistle_down", -8, 0, None),
 ("enjoying", 3640, "bird_chirp", -12, 0, None),
]
out = []
for w, near, sid, g, off, dur in CUES:
    hits = [f for x, f in words if x == w]
    assert hits, f"word not found: {w}"
    f = min(hits, key=lambda h: abs(h - near))
    assert abs(f - near) < 90, f"{w} near {near} found at {f}"
    c = {"f": f + off, "id": sid, "gain_db": g, "word": w}
    if dur: c["dur"] = dur
    out.append(c)
(ROOT / "out/audio").mkdir(parents=True, exist_ok=True)
json.dump(out, open(ROOT / "out/audio/cues.json", "w"), indent=0)
for c in out: print(c["f"], c["id"], c["word"])
print(len(out), "cues")
