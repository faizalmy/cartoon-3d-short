# Per-scene QA briefs for reviewers: the SHOTLIST beat, the narration with word frames, every shot with who is on
# screen and their numbers, and every number keyframe in the scene. From out/qa/timeline.json (export_timeline.mjs),
# voice/words.json and SHOTLIST.md.
#   python3 scripts/qa_briefs.py [outdir=out/qa/briefs]      -> <outdir>/scene_<NN>.md
import json, os, re, sys

FPS = 30
out = sys.argv[1] if len(sys.argv) > 1 else "out/qa/briefs"
os.makedirs(out, exist_ok=True)
tl = json.load(open("out/qa/timeline.json"))
words = json.load(open("voice/words.json"))
for w in words:
    w["f"], w["fe"] = round(w["s"] * FPS), round(w["e"] * FPS)
rows = {}
for line in open("SHOTLIST.md"):
    m = re.match(r"\| (\d+) \| ([\d-]+) \| ([^|]+) \| (.+) \|\s*$", line)
    if m: rows[int(m[1])] = (m[2], m[3].strip(), m[4].strip())

money = lambda v: "-" if v is None else (f"-${abs(v):,.0f}" if v < 0 else f"${v:,.0f}")
def val(p):  # a person's tag at one moment: "$1,700" or "$1,700 (dim .5)"
    if not p: return "no tag"
    return money(p["v"]) + (f" (dim {p['dim']})" if p["dim"] else "")

scenes = {}
for s in tl["shots"]:
    scenes.setdefault(s["scene"], []).append(s)
for sc, ss in sorted(scenes.items()):
    a, b = min(s["a"] for s in ss), max(s["b"] for s in ss)
    owners = sorted({s["owner"] for s in ss})
    L = [f"# Scene {sc}: film frames {a}-{b - 1} ({(b - a) / FPS:.1f} s), owner(s): {', '.join(owners)}", ""]
    if sc in rows:
        r = rows[sc]
        L += [f"SHOTLIST ({r[0]}, {r[1]}): {r[2]}", ""]
    L += ["Owner files (src/videos/bank/scenes/): " + ", ".join(f"{o}.ts, {o}_set.ts, {o}_art.ts" for o in owners), ""]

    # narration, grouped into phrases (new phrase after . ? ! or a gap over 0.4 s)
    ws = [w for w in words if a <= w["f"] < b]
    L += ["## Narration (frame = word start; scratch voice, timing is the guide the picture was built to)"]
    phrase = []
    for i, w in enumerate(ws):
        phrase.append(w)
        nxt = ws[i + 1] if i + 1 < len(ws) else None
        if not nxt or re.search(r"[.?!]\W*$", w["w"]) or nxt["s"] - w["e"] > 0.4:
            L.append(f"- f{phrase[0]['f']}-{phrase[-1]['fe']}: " + " ".join(x["w"] for x in phrase))
            phrase = []
    L += ["", "Word frames: " + " ".join(f"{w['w']}@{w['f']}" for w in ws), ""]

    L += ["## Shots (people on screen at the shot's start / middle / end, with their tag)"]
    for s in sorted(ss, key=lambda s: s["a"]):
        head = f"- {s['key']} ({s['owner']}): {s['a']}-{s['b'] - 1} ({(s['b'] - s['a']) / FPS:.1f} s), light {s['light']}"
        if s["xfade"]: head += f", {s['xfade']} f crossfade in"
        if [c for c in s["cuts"] if c != s["a"]]: head += f", camera cuts at {[c for c in s['cuts'] if c != s['a']]}"
        L.append(head)
        for p in s["people"]:
            vals = [val(p["start"]), val(p["mid"]), val(p["end"])]
            L.append(f"  - {p['key']}: " + (vals[0] if len(set(vals)) == 1 else " / ".join(vals)))
    L.append("")

    L += ["## Number keyframes in this scene (tick lands on `lands`; punch = pop; dim 0 full, 1 gone)"]
    for t in tl["tags"]:
        if t["owner"] not in owners: continue
        ks = [k for k in t["keys"] if a - 30 <= k["lands"] < b]
        pu = [f for f in t["punch"] if a <= f < b]
        dm = [d for d in t["dim"] if a <= d["f"] < b]
        if not (ks or pu or dm): continue
        bits = [f"{money(k['v'])} from {k['from']}, lands {k['lands']}" for k in ks]
        if pu: bits.append(f"punch at {pu}")
        if dm: bits.append("dim " + ", ".join(f"{d['d']} at {d['f']}" for d in dm))
        L.append(f"- {t['person']} ({t['owner']}): " + "; ".join(bits))
    open(os.path.join(out, f"scene_{sc:02d}.md"), "w").write("\n".join(L) + "\n")
print(f"{len(scenes)} scene briefs -> {out}")
