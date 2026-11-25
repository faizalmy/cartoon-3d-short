# YouTube caption file (.srt) from the narration word timings.
#   python3 scripts/make_srt.py [words=voice/words.json] [out=voice/captions.srt]
# Cues: at most 2 lines of 42 characters and 6 s, broken at sentence ends, then commas/colons, then long pauses.
# The words come from the voice take, so re-run this after the final voice is fitted to the picture.
import json, sys

src = sys.argv[1] if len(sys.argv) > 1 else "voice/words.json"
out = sys.argv[2] if len(sys.argv) > 2 else "voice/captions.srt"
words = json.load(open(src))
MAXC, MAXL, MAXT = 42, 2, 6.0

def ts(t):
    ms = round(t * 1000)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"

def lines(ws):  # greedy wrap into lines of MAXC characters
    L = [""]
    for w in ws:
        if L[-1] and len(L[-1]) + 1 + len(w["w"]) > MAXC: L.append("")
        L[-1] = (L[-1] + " " + w["w"]).strip()
    return L

cues, cur = [], []
for i, w in enumerate(words):
    if cur and (len(lines(cur + [w])) > MAXL or w["e"] - cur[0]["s"] > MAXT):
        # back up to the last comma/colon in the cue if it is not too early
        cut = max((j for j, x in enumerate(cur) if x["w"][-1] in ",;:"), default=-1)
        if cut >= len(cur) // 2:
            cues.append(cur[:cut + 1]); cur = cur[cut + 1:]
        else:
            cues.append(cur); cur = []
    cur.append(w)
    nxt = words[i + 1] if i + 1 < len(words) else None
    if w["w"].rstrip('"”)').endswith((".", "?", "!")) or (nxt and nxt["s"] - w["e"] > 0.7):
        cues.append(cur); cur = []
if cur: cues.append(cur)

with open(out, "w") as fh:
    for k, c in enumerate(cues, 1):
        end = c[-1]["e"]
        nxt = cues[k][0]["s"] if k < len(cues) else end + 1
        end = min(max(end, c[0]["s"] + 1.0), nxt - 0.04)  # each cue on screen >= 1 s unless the next one starts
        fh.write(f"{k}\n{ts(c[0]['s'])} --> {ts(end)}\n" + "\n".join(lines(c)) + "\n\n")
n = sum(len(c) for c in cues)
assert n == len(words), (n, len(words))
print(f"{out}: {len(cues)} cues, {n} words")
