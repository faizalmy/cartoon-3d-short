"""Fit one grade per shot from a draft against the reference: tone power, saturation, and a tint (Cb, Cr).
Usage: python3 grade_fit.py DRAFT.mp4 --ref REF.mp4 --shots shots.json --out src/videos/bank/scenes/grade_fit_data.ts [--dry]
(grade_fit.ts beside this file applies it: copy it into scenes/ and call applyGradeFit(OWNERS) in scenes/index.ts)
shots.json: {"<shot key>": [a, b], ...}. The fit is simulated on the draft's own frames with the grade shader's maths
(grade.ts: power on each channel = power on the tone curve's output, saturation around Rec.709 luma, a BT.709 Cb/Cr offset):
per shot it minimises the mean colour dE on the 9x16 Lab grid while the look (color_gate.py's p50 and S50, the measure
check.py item 7 uses: 540x960, every 10th frame, caption rows out, ink lines out of S50) stays within 0.05 of the reference.
An earlier hold on an unmasked look read every shot within 0.05 while the checklist's measure put single shots up to 0.09
off on p50 and 0.24 off on S50 (first run, 2026-11-25, dry run on draft 3). The result composes onto the current fit read back from --out (powers and saturations multiply, tints add).
Frames within 6 of a shot edge are skipped (crossfades); every 3rd frame of the rest is used (every frame for short shots).
A scene-level grade: one set of 4 numbers per shot, never a per-frame colour match."""
import argparse, json, os, re, subprocess
import numpy as np
from scipy import ndimage as ni
from scipy.optimize import minimize
from skimage.color import rgb2lab

ap = argparse.ArgumentParser()
ap.add_argument("draft"); ap.add_argument("--ref", required=True); ap.add_argument("--shots", required=True)
ap.add_argument("--out", required=True); ap.add_argument("--dry", action="store_true")
a = ap.parse_args()
W709 = np.array([0.2126, 0.7152, 0.0722]); E_CB = np.array([0.0, -0.18733, 1.8556]); E_CR = np.array([1.5748, -0.46813, 0.0])


def frames(path, w=90, h=160, step=1):  # the same ffmpeg read as check.py
    sel = f"select=not(mod(n\\,{step}))," if step > 1 else ""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps=30,{sel}scale={w}:{h}:flags=area", "-vsync", "0", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


def grade(c, p, s, cb, cr):
    c = np.power(np.clip(c, 0, 1), p)
    y = (c @ W709)[..., None]
    return np.clip(y + s * (c - y) + cb * E_CB + cr * E_CR, 0, 1)


K = np.ones((960, 540), bool); K[650:706] = False  # color_gate's caption rows
rng = np.random.default_rng(0)
sat = lambda c: np.median(np.where(c.max(-1) > 0, (c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), 1e-6), 0))


def gate_px(img):  # color_gate.m's pixel sets for one 540x960 frame: k (all but captions) for p50, k minus ink for S50
    rgb = img.astype(np.float32) / 255; Y = rgb @ W709
    ink = ((ni.grey_closing(Y, size=(5, 5)) - Y) > 0.12) & (Y < 0.30)
    return rgb[K], rgb[K & ~ink]


def look(px, x=None):  # median over frames of p50 and S50, optionally graded; ours uses 4000-px samples, the ink mask is the ungraded one
    out = [(np.percentile((grade(k, *x) if x else k) @ W709, 50), sat(grade(c, *x) if x else c)) for k, c in px]
    return (float(np.median([o[0] for o in out])), float(np.median([o[1] for o in out]))) if out else (None, None)


def grid_lab(c):
    n = c.shape[0]
    return rgb2lab(c.reshape(n, 16, 10, 9, 10, 3).mean((2, 4)))


A, B = (frames(p).astype(np.float32) / 255 for p in (a.ref, a.draft))
LA, LB = frames(a.ref, 540, 960, 10), frames(a.draft, 540, 960, 10)  # LA[k] is frame 10k
old = {}
if os.path.exists(a.out):
    for k, v in re.findall(r'(\w+): \[([^\]]+)\]', open(a.out).read()):
        x = [float(t) for t in v.split(",")]; old[k] = x + [0.0] * (4 - len(x))
fit = {}
for k, (s0, s1) in json.load(open(a.shots)).items():
    lo, hi = s0 + 6, min(s1 - 6, len(A), len(B))
    idx = list(range(lo, hi, 3 if hi - lo > 30 else 1))
    if len(idx) < 3:
        continue
    ra, rb = A[idx], B[idx]
    la = grid_lab(ra)
    dE = lambda c: float(np.sqrt(((grid_lab(c) - la) ** 2).sum(-1)).mean())
    kf = range((lo + 9) // 10, (hi + 9) // 10)  # every 10th frame inside the shot, as check.py samples
    pa, sa = look([gate_px(LA[k]) for k in kf if k < len(LA)])
    pxb = [tuple(p[rng.choice(len(p), min(4000, len(p)), replace=False)] for p in gate_px(LB[k])) for k in kf if k < len(LB)]

    lim = lambda x: [min(max(x[0], .5), 2.0), min(max(x[1], .4), 2.0), min(max(x[2], -.08), .08), min(max(x[3], -.08), .08)]

    def cost(x):
        x = lim(x); g = grade(rb, *x)
        if pa is None: return dE(g)
        p, s = look(pxb, x)
        return dE(g) + 60 * max(0, abs(p - pa) - .05) + 60 * max(0, abs(s - sa) - .05)
    r = minimize(cost, [1, 1, 0, 0], method="Nelder-Mead", options={"xatol": 1e-3, "fatol": 1e-3, "maxiter": 400})
    x = lim(r.x)
    g = grade(rb, *x); (p, s), (p0, s0) = look(pxb, x), look(pxb)
    o = old.get(k, [1, 1, 0, 0])
    fit[k] = [round(float(o[0] * x[0]), 3), round(float(o[1] * x[1]), 3), round(float(o[2] + x[2]), 4), round(float(o[3] + x[3]), 4)]
    lk = f"p50 {p0:.3f}->{p:.3f} (ref {pa:.3f}) S50 {s0:.3f}->{s:.3f} (ref {sa:.3f})" if pa is not None else "no look frame"
    print(f"{k:5s} dE {dE(rb):5.1f} -> {dE(g):5.1f} | {lk} | step {np.round(x, 3).tolist()} fit {fit[k]}")
for k, v in old.items():
    fit.setdefault(k, v)
if not a.dry:
    body = ",\n  ".join(f"{k}: [{', '.join(str(t) for t in v)}]" for k, v in fit.items())
    open(a.out, "w").write("// written by grade_fit.py: shot key -> [tone power, saturation multiplier, tint Cb, tint Cr]\n"
                           f"export const FIT: Record<string, number[]> = {{\n  {body},\n}};\n")
    print("->", a.out)
