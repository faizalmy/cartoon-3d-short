"""Light gate (our own code; bands from the reference workflow notes). Frames at 540x960, caption band (rows 62-78 %) masked.
  Ymean     mean luma                          ref band .42-.50
  p1        darkest 1 % luma (haze lift)       ref band .08-.15
  shB/shA   mean b*/a* of shadow pixels (Y .06-.30): blue shadows read b* < 0
  litB      mean b* of lit pixels (Y > .6): warm sun reads b* > 0
  contrast  p95 - p5 luma (hard key vs fill)
  shadow    share of pixels in the shadow band (Y .06-.30): how much of the frame the key leaves dark
  glint     share of small bright spots (white top-hat > .12 on luma, area < 40 px): ref ~1-2 %
  clip      share of pixels with Y > .97
  vig       mean luma of 12 % corner boxes / centre box
Usage: python3 light_gate.py label img...
"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ni

def lab(c):
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    xyz = c @ np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]).T / np.array([0.95047, 1, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])

def m(path):
    rgb = np.asarray(Image.open(path).convert("RGB").resize((540, 960), Image.LANCZOS), np.float64) / 255
    Y = rgb @ np.array([0.2126, 0.7152, 0.0722]); k = np.ones(Y.shape, bool); k[595:749] = False
    a, b = lab(rgb); y = Y[k]
    sh = k & (Y > 0.06) & (Y < 0.30); lit = k & (Y > 0.6)
    th = Y - ni.grey_opening(Y, size=(7, 7)); spot = (th > 0.12) & k
    lb, n = ni.label(spot); sz = np.bincount(lb.ravel())[1:] if n else np.array([])
    small = np.isin(lb, np.nonzero(sz < 40)[0] + 1) if n else spot
    c = int(0.12 * 540); r = int(0.12 * 960)
    corners = np.mean([Y[:r, :c].mean(), Y[:r, -c:].mean(), Y[-r:, :c].mean(), Y[-r:, -c:].mean()])
    return dict(Ymean=y.mean(), p1=np.percentile(y, 1), shB=b[sh].mean() if sh.any() else np.nan, shA=a[sh].mean() if sh.any() else np.nan,
                litB=b[lit].mean() if lit.any() else np.nan, contrast=np.percentile(y, 95) - np.percentile(y, 5), shadow=sh.sum() / k.sum(),
                glint=100 * small.sum() / k.sum(), clip=100 * (y > 0.97).mean(), vig=corners / Y[360:600, 180:360].mean())

if __name__ == "__main__":
    rows = [m(p) for p in sys.argv[2:]]
    print(f"{sys.argv[1]:>6} " + "  ".join(f"{key} {np.nanmedian([r[key] for r in rows]):.3f}" for key in rows[0]))
