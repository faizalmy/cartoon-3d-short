"""Find the transitions in a reference Short: hard cuts, dissolves and candidate fast flights, then strips to confirm by eye.
Usage: python3 transitions.py REF.mp4 OUT_PREFIX     -> OUT_PREFIX.json (candidates) and OUT_PREFIX_strips.jpg
Scene-change thresholds (ffmpeg scene > 0.3) find only a few of a reference Short's transitions: most are 8-12 f
dissolves and fast camera flights. Method: the long-range difference D(i) = |g(i+10) - g(i-10)| finds every place the
picture changes a lot over 20 f; at each peak, a one-frame spike in the frame difference marks a cut, and a low blend
residual |g(i) - (g(i-6) + g(i+6)) / 2| / |g(i+6) - g(i-6)| (< 0.30 near the peak) marks a dissolve. Anything else is a
fast camera move or a flight: read the strips (a-10..a+10 every 2 f) and write the truth by hand into segments.json.
On the calibration Short (16 transitions): a candidate within 8 f for 14, the cut and 8 dissolves typed right; its two
continuous flights (the camera carried from one place into the next) showed up only by eye."""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

ref, out = sys.argv[1], sys.argv[2]


def frames(w, h):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", ref, "-vf", f"fps=30,scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


A = frames(90, 160); G = (A[..., 0] * .299 + A[..., 1] * .587 + A[..., 2] * .114).astype(np.float32); N = len(G)
D = np.zeros(N); d1 = np.r_[0, np.abs(G[1:] - G[:-1]).mean((1, 2))]; r = np.full(N, 9.0)
for i in range(10, N - 10): D[i] = np.abs(G[i + 10] - G[i - 10]).mean()
for i in range(6, N - 6):
    dd = np.abs(G[i + 6] - G[i - 6]).mean()
    if dd > 3: r[i] = np.abs(G[i] - 0.5 * (G[i - 6] + G[i + 6])).mean() / dd
cuts = [i for i in range(16, N - 16) if d1[i] > 10 and d1[i] > 3 * max(np.median(d1[i - 15:i]), np.median(d1[i + 1:i + 16]))
        and d1[i] > 2 * max(d1[i - 1], d1[i + 1])]
low = (r < 0.30) & (D > np.median(D))
runs, i = [], 0
while i < N:  # dissolves: runs of >= 3 blend frames
    if low[i]:
        j = i
        while j + 1 < N and low[j + 1]: j += 1
        if j - i >= 2: runs.append(int(round((i + j) / 2)))
        i = j + 1
    else: i += 1
rows = [{"f": c, "kind": "cut", "D": round(float(D[c]), 1)} for c in cuts] + [{"f": c, "kind": "dissolve", "D": round(float(D[c]), 1)} for c in runs]
thr = np.median(D) + 0.5 * D.std()
for p in range(12, N - 12):  # the rest of the big changes: fast moves or flights, judged by eye
    if D[p] >= thr and D[p] == D[p - 12:p + 13].max() and all(abs(p - x["f"]) > 8 for x in rows):
        rows.append({"f": p, "kind": "motion or flight", "D": round(float(D[p]), 1)})
rows.sort(key=lambda x: x["f"])
json.dump(rows, open(out + ".json", "w"), indent=0)
for x in rows: print(x)
S = frames(72, 128)
im = Image.new("RGB", (72 * 11, (128 + 14) * len(rows)), "black"); dr = ImageDraw.Draw(im)
for j, x in enumerate(rows):
    y = j * 142; dr.text((2, y), f"{x['f']} {x['kind']}", fill="white")
    for k, f in enumerate(range(x["f"] - 10, x["f"] + 11, 2)):
        if 0 <= f < N: im.paste(Image.fromarray(S[f]), (k * 72, y + 14))
im.save(out + "_strips.jpg", quality=85)
print(len(rows), "candidates ->", out + ".json", out + "_strips.jpg")
