"""Fit a voice take onto another take's word timing, word by word (pitch-safe atempo per piece).
Usage: python3 fit_words.py --target words.json --take take.wav --take-words take_whisper.json --frames N --out voice.wav
  words.json        the timing to hit: [{"w", "s", "e"}, ...] in seconds (e.g. whisper on the reference)
  take_whisper.json mlx_whisper --word-timestamps output of take.wav
Words are matched by text in order; each piece runs from one matched word start to the next and is stretched onto the
target gap. Fitting per line (fit.py) put 29 % of words within 3 frames on a remake; per word, 97.5 %.
Check after: whisper the result and compare word starts (check.py item 5 does it on the finished draft)."""
import argparse, difflib, json, re, subprocess
import numpy as np, soundfile as sf

ap = argparse.ArgumentParser()
for k in ("--target", "--take", "--take-words", "--out"): ap.add_argument(k, required=True)
ap.add_argument("--frames", type=int, required=True); ap.add_argument("--fps", type=int, default=30)
a = ap.parse_args()
n = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
R = json.load(open(a.target))
d = json.load(open(a.take_words)); O = [{"w": w["word"].strip(), "s": w["start"], "e": w["end"]} for s in d["segments"] for w in s["words"]]
sm = difflib.SequenceMatcher(a=[n(w["w"]) for w in R], b=[n(w["w"]) for w in O], autojunk=False)
M = {i + k: j + k for i, j, size in sm.get_matching_blocks() for k in range(size)}
print("matched", len(M), "of", len(R))
y, SR = sf.read(a.take); y = (y.mean(1) if y.ndim > 1 else y).astype(np.float32)
idx = sorted(M)
out = np.zeros(int(a.frames / a.fps * SR), np.float32)


def stretch(seg, r):
    f = []
    while r > 2.0: f.append("atempo=2.0"); r /= 2
    while r < 0.5: f.append("atempo=0.5"); r /= 0.5
    f.append(f"atempo={r:.5f}")
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", ",".join(f),
                                         "-f", "f32le", "-"], input=seg.tobytes(), capture_output=True).stdout, np.float32)


for k, i in enumerate(idx):
    j = M[i]
    a_syn = O[j]["s"]; b_syn = O[M[idx[k + 1]]]["s"] if k + 1 < len(idx) else O[j]["e"] + 0.15
    a_ref = R[i]["s"]; b_ref = R[idx[k + 1]]["s"] if k + 1 < len(idx) else R[i]["e"] + 0.15
    seg = y[int(a_syn * SR):int(b_syn * SR)]
    if len(seg) < 64 or b_ref - a_ref < 0.02:
        continue
    z = stretch(seg, (b_syn - a_syn) / (b_ref - a_ref))
    s = int(a_ref * SR); L = min(len(z), int((b_ref - a_ref) * SR) + 240, len(out) - s)
    fade = np.ones(L, np.float32); m = min(120, L // 4)
    if m: fade[:m] = np.linspace(0, 1, m); fade[-m:] = np.linspace(1, 0, m)
    out[s:s + L] += z[:L] * fade
tmp = a.out + ".tmp.wav"
sf.write(tmp, out, SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-ar", "48000", a.out], check=True)
subprocess.run(["rm", "-f", tmp])
