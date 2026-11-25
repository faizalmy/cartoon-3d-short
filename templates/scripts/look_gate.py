"""Our own density measure, written from the definitions in CB's DENSITY_RULES / detail_density docstring (not his code).
edge  = share of pixels whose Sobel luma gradient magnitude > 0.08, at 540x960, rows 62-78 % masked (caption band)
empty = share of 6x10 grid cells whose edge share < 0.02 (same mask)
thirds = how many vertical thirds carry edge share >= 0.03
chroma = C* p90 of pixels with L* > 40 (lit chroma), CIELAB from sRGB
Usage: python3 look_gate.py label img...   prints per-image numbers and the median
"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage

def lab(rgb):
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return 116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])

def metrics(path):
    im = np.asarray(Image.open(path).convert("RGB").resize((540, 960), Image.LANCZOS), dtype=np.float64)
    y = (0.299 * im[..., 0] + 0.587 * im[..., 1] + 0.114 * im[..., 2]) / 255.0
    g = np.hypot(ndimage.sobel(y, 1), ndimage.sobel(y, 0)) / 4.0
    e = g > 0.08
    mask = np.ones_like(e, bool); mask[int(960 * .62):int(960 * .78)] = False
    edge = e[mask].mean()
    cells = []
    for r in range(10):
        for c in range(6):
            sl = (slice(r * 96, (r + 1) * 96), slice(c * 90, (c + 1) * 90))
            m = mask[sl]
            if m.mean() < 0.5: continue
            cells.append(e[sl][m].mean() < 0.02)
    thirds = sum(e[i * 320:(i + 1) * 320][mask[i * 320:(i + 1) * 320]].mean() >= 0.03 for i in range(3))
    L, a, b = lab(im); C = np.hypot(a, b)
    return dict(edge=edge, empty=100 * np.mean(cells), thirds=thirds, chroma=np.percentile(C[L > 40], 90), luma=y.mean())

if __name__ == "__main__":
    lab_, rows = sys.argv[1], [metrics(p) for p in sys.argv[2:]]
    for p, r in zip(sys.argv[2:], rows):
        print(f"{p.split('/')[-1]:>14}  edge {r['edge']:.3f}  empty {r['empty']:5.1f} %  thirds {r['thirds']}  C*p90 {r['chroma']:5.1f}  luma {r['luma']:.2f}")
    k = rows[0].keys()
    print(f"{lab_:>14}  MEDIAN " + "  ".join(f"{x} {np.median([r[x] for r in rows]):.3f}" for x in k))
