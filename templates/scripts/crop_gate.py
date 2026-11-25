"""Hero-object close-up gate (our own code; definitions from the reference workflow notes).
Each crop is one object filling the frame. Crops are resized to 400 px wide, then measured:
  edge     share of pixels with Sobel luma gradient > 0.08
  regions  connected flat-colour regions >= 30 px after quantising to 32 colours (visible parts and shapes)
  fine     regions of 30-600 px (small parts: rivets, bolts, plates)
Usage: python3 crop_gate.py ref.png:x0,y0,x1,y1 ours.png:x0,y0,x1,y1 [label]
       python3 crop_gate.py --pairs pairs.txt   (lines: label ref.png x0 y0 x1 y1 ours.png x0 y0 x1 y1)
Pass = every ours number >= 90 % of the reference crop's. Writes <label>_ref.png / _ours.png beside the pairs file.
"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage

def crop(path, box):
    im = Image.open(path).convert("RGB").crop(box)
    return im.resize((400, max(1, round(400 * im.height / im.width))), Image.LANCZOS)

def measure(im):
    a = np.asarray(im, dtype=np.float64)
    y = (0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]) / 255
    edge = (np.hypot(ndimage.sobel(y, 1), ndimage.sobel(y, 0)) / 4 > 0.08).mean()
    q = np.asarray(im.quantize(32, method=Image.Quantize.MEDIANCUT))
    reg = fine = 0
    for c in np.unique(q):
        lab, n = ndimage.label(q == c)
        if n == 0: continue
        sz = np.bincount(lab.ravel())[1:]
        reg += int((sz >= 30).sum()); fine += int(((sz >= 30) & (sz <= 600)).sum())
    return dict(edge=edge, regions=reg, fine=fine)

def pair(label, ref, rb, ours, ob, out):
    r, o = crop(ref, rb), crop(ours, ob)
    r.save(os.path.join(out, f"{label}_ref.png")); o.save(os.path.join(out, f"{label}_ours.png"))
    mr, mo = measure(r), measure(o)
    ok = all(mo[k] >= 0.9 * mr[k] for k in mr)
    print(f"{label:>10}  " + "  ".join(f"{k} {mo[k]:.3f}/{mr[k]:.3f} ({100 * mo[k] / max(mr[k], 1e-9):.0f}%)" if k == "edge" else f"{k} {mo[k]}/{mr[k]} ({100 * mo[k] / max(mr[k], 1):.0f}%)" for k in mr) + ("  PASS" if ok else "  FAIL"))
    return ok

if __name__ == "__main__":
    if sys.argv[1] == "--pairs":
        out = os.path.dirname(os.path.abspath(sys.argv[2]))
        for ln in open(sys.argv[2]):
            p = ln.split()
            if len(p) == 11: pair(p[0], p[1], tuple(map(int, p[2:6])), p[6], tuple(map(int, p[7:11])), out)
    else:
        (rp, rb), (op, ob) = [s.rsplit(":", 1) for s in sys.argv[1:3]]
        pair(sys.argv[3] if len(sys.argv) > 3 else "obj", rp, tuple(map(int, rb.split(","))), op, tuple(map(int, ob.split(","))), ".")
