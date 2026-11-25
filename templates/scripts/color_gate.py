"""Colour gate (our own code, method from references/reports/grade.md). Frames at 540x960, caption rows 650-706 masked.
Ink = black top-hat > .12 and Y' < .30 (outlines are not colour; they are left out of the colour numbers).
  p5 / p50 / p99   luma Y' (Rec.709 on encoded values)          Ricks Clips day .21 / .57 / .97
  S50              HSV saturation median, non-ink                day ~.43
  C50 / C90        lit chroma C*ab p50 / p90 (L* 40-85, non-ink) day 34 / 55
  M                Hasler-Susstrunk colourfulness                day 83
  dkA / dkB        mean a*/b* of the dark zone (Y' < .30)         day +12 / -2 (warm rose, never black-grey)
  blk              mean RGB of the darkest 0.5 % non-ink          day 35,19,20
  (the day values above are look A, the 10-30 study. Look B, Ricks Clips from 11-15, day: p50 .54, S50 .23, C50 14, C90 46, M 51, dkA +3, dkB +2)
Usage: python3 color_gate.py label img...   (prints the median of each over the frames)
       python3 color_gate.py --map out.jpg img...  (magenta = lit pixels with C* < 15: the grey areas to repaint first)
"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ni

def lab(c):
    l = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    xyz = l @ np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]).T / np.array([0.95047, 1, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return 116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])

def m(path):
    rgb = np.asarray(Image.open(path).convert("RGB").resize((540, 960), Image.LANCZOS), np.float64) / 255
    Y = rgb @ np.array([0.2126, 0.7152, 0.0722])
    k = np.ones(Y.shape, bool); k[650:706] = False
    ink = ((ni.grey_closing(Y, size=(5, 5)) - Y) > 0.12) & (Y < 0.30)
    c = k & ~ink
    L, a, b = lab(rgb); C = np.hypot(a, b)
    mx, mn = rgb.max(-1), rgb.min(-1); S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    lit = c & (L > 40) & (L < 85)
    R, G, B = (rgb[..., i][k] * 255 for i in range(3)); rg, yb = R - G, 0.5 * (R + G) - B
    dk = k & (Y < 0.30)
    yc = Y[c]; idx = np.argsort(yc)[: max(1, int(0.005 * yc.size))]
    blk = rgb[c][idx].mean(0) * 255
    y = Y[k]
    return dict(p5=np.percentile(y, 5), p50=np.percentile(y, 50), p99=np.percentile(y, 99), S50=np.median(S[c]),
                C50=np.percentile(C[lit], 50) if lit.any() else np.nan, C90=np.percentile(C[lit], 90) if lit.any() else np.nan,
                M=np.hypot(rg.std(), yb.std()) + 0.3 * np.hypot(rg.mean(), yb.mean()),
                dkA=a[dk].mean() if dk.any() else np.nan, dkB=b[dk].mean() if dk.any() else np.nan, blk=blk)

def greymap(out, paths):
    tiles = []
    for p in paths:
        rgb = np.asarray(Image.open(p).convert("RGB").resize((540, 960), Image.LANCZOS), np.float64) / 255
        L, a, b = lab(rgb); lit = (L > 40) & (L < 85); grey = lit & (np.hypot(a, b) < 15)
        img = (rgb * 255 * 0.35).astype(np.uint8); img[grey] = [255, 0, 255]
        print(f"{p}  grey share of lit {grey.sum() / max(lit.sum(), 1):.2f}")
        tiles.append(Image.fromarray(img).resize((270, 480)))
    sheet = Image.new("RGB", (270 * len(tiles), 480)); [sheet.paste(t, (i * 270, 0)) for i, t in enumerate(tiles)]; sheet.save(out)

if __name__ == "__main__":
    if sys.argv[1] == "--map": greymap(sys.argv[2], sys.argv[3:]); sys.exit()
    rows = [m(p) for p in sys.argv[2:]]
    out = []
    for key in rows[0]:
        if key == "blk": out.append("blk " + ",".join(str(int(v)) for v in np.median([r[key] for r in rows], 0)))
        else: out.append(f"{key} {np.nanmedian([r[key] for r in rows]):.{0 if key in ('C50', 'C90', 'M', 'dkA', 'dkB') else 2}f}")
    print(f"{sys.argv[1]:>6} n{len(rows):<3} " + "  ".join(out))
