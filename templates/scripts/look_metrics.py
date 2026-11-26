#!/usr/bin/env python3
"""Look metrics for stills or frames: brightness, shadow floor, warm share, sharpness.
usage: python3 look_metrics.py <img> [<img> ...]   (render stills at scale 1: drafts measure soft)
Targets, look A (painted, reference Shorts channel 2026-11-13): mean >= 35 %, floor >= 18 %, warm ~50-65 %,
lapVar >= 700, edge >= 10 %, soft tiles <= 35 %.
Targets, look B (real 3D render world, references/look-values.md "World look B"): mean 30-50 %, floor 10-18 %, lapVar >= 1200 on wides
(>= 700 close-ups), edge >= 14 %, soft tiles <= 20 %. Reference measured 1200-2200 / 14-26 % / 1-20 %."""
import sys, numpy as np
from PIL import Image, ImageFilter

def metrics(path):
    im = Image.open(path).convert("RGB"); w, h = im.size; sc = 480 / min(w, h)
    im = im.resize((round(w * sc), round(h * sc)), Image.LANCZOS)
    a = np.asarray(im, float) / 255; px = a.reshape(-1, 3)
    mx = px.max(1); mn = px.min(1); d = mx - mn + 1e-9; sat = d / np.maximum(mx, 1e-9)
    hue = np.where(mx == px[:, 0], ((px[:, 1] - px[:, 2]) / d) % 6,
          np.where(mx == px[:, 1], (px[:, 2] - px[:, 0]) / d + 2, (px[:, 0] - px[:, 1]) / d + 4)) * 60
    col = (sat > 0.25) & (mx > 0.15)
    fam = np.bincount((((hue[col] + 15) % 360) // 30).astype(int), minlength=12) / max(col.sum(), 1)
    g8 = im.convert("L"); gl = np.asarray(g8, float)
    lap = np.asarray(g8.filter(ImageFilter.Kernel((3, 3), [0, 1, 0, 1, -4, 1, 0, 1, 0], 1, 128)), float) - 128
    gr = np.hypot(np.abs(np.diff(gl, axis=1))[:-1], np.abs(np.diff(gl, axis=0))[:, :-1]); H, W = gr.shape; t = 32
    tiles = np.array([gr[y:y + t, x:x + t].max() for y in range(0, H - t, t) for x in range(0, W - t, t)])
    return dict(mean=a.mean() * 100, floor=np.percentile(mx, 5) * 100, warm=fam[[0, 1, 2, 11]].sum() * 100,
                blue=fam[[6, 7, 8, 9]].sum() * 100, lapVar=lap.var(), edge=(gr > 25).mean() * 100, soft=(tiles < 20).mean() * 100)

if __name__ == "__main__":
    assert len(sys.argv) > 1, __doc__
    for p in sys.argv[1:]:
        m = metrics(p)
        print(f"{p}: mean {m['mean']:.0f}%  floor {m['floor']:.0f}%  warm {m['warm']:.0f}%  blue {m['blue']:.0f}%  "
              f"lapVar {m['lapVar']:.0f}  edge {m['edge']:.1f}%  soft {m['soft']:.0f}%")
