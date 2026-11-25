# fit each line of a new take (raw.wav + words_raw.json) onto the locked line spans of liam/words.json, so picture,
# kicks and sound cues stay put: pitch-safe atempo per line, word times mapped linearly inside the line
# usage (from the voice folder): copy the locked take to old/ (voice.wav, words.json), put the new take in raw.wav +
# words_raw.json, set CUES to the picture-locked hit times (seconds) from story.ts, run. Writes voice.wav + words.json.
import json, re, subprocess, wave, numpy as np
OLD = "old"
SR, PRE, POST = 48000, 0.04, 0.10
txt = open("../SCRIPT.md").read().split("## Script")[1].split("## Shot")[0]
n = [len(re.sub(r"^\d+\.\s*", "", l).split()) for l in txt.splitlines() if re.match(r"^\d+\.", l.strip())]
G, L = json.load(open("words_raw.json")), json.load(open(f"{OLD}/words.json"))
assert len(G) == len(L) == sum(n)
# picture-locked hits (story.ts GAVEL / TWICE / POP): split their line so the cue word starts exactly where it did
CUES = [837 / 30, 1513 / 30, 1701 / 30]  # stink short values; replace per project
cut = {0} | {min(range(len(L)), key=lambda i: abs(L[i]["s"] - t)) for t in CUES}
b = 0
for c in n: cut.add(b); b += c
cut = sorted(cut) + [len(L)]
n = [b - a for a, b in zip(cut, cut[1:])]
rd = lambda p: np.frombuffer((f := wave.open(p)).readframes(f.getnframes()), np.int16).astype(np.float32)
x, total = rd("raw.wav"), len(rd(f"{OLD}/voice.wav"))
out, W, i = np.zeros(total + SR), [], 0
for c in n:
    gs, ge, ls, le = G[i]["s"], G[i + c - 1]["e"], L[i]["s"], L[i + c - 1]["e"]
    r = (le - ls) / (ge - gs)
    # edges stop at the middle of the gap to the neighbouring word, so a split inside a phrase never repeats audio
    a = max(gs - PRE, (G[i - 1]["e"] + gs) / 2 if i else 0)
    z = min(ge + POST, (ge + G[i + c]["s"]) / 2 if i + c < len(G) else ge + POST)
    seg = x[max(0, int(a * SR)):int(z * SR)]
    y = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", f"atempo={1 / r:.5f}",
        "-f", "s16le", "-"], input=seg.astype(np.int16).tobytes(), capture_output=True).stdout, np.int16).astype(np.float32)
    at = max(0, int((ls - (gs - a) * r) * SR)); out[at:at + len(y)] += y[:len(out) - at]
    for k in G[i:i + c]: W.append({"w": k["w"], "s": round(ls + (k["s"] - gs) * r, 3), "e": round(ls + (k["e"] - gs) * r, 3)})
    i += c
out = out[:total]
with wave.open("voice.wav", "w") as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(np.clip(out, -32768, 32767).astype(np.int16).tobytes())
json.dump(W, open("words.json", "w"), indent=0)
print("dur", round(total / SR, 2), "max word drift vs liam", round(max(abs(a["s"] - b["s"]) for a, b in zip(W, L)), 2))
