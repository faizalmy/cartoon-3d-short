"""Read burned-in captions off a vertical video: when each caption changes, what it says, and how high it sits.
Usage: python3 caption_ocr.py VIDEO OUT.json [band_y band_h]     (band in 1080x1920 pixels, default 1275 150)
Method (white heavy text with a dark outline): pixels > 235 in the band are text; a caption change is a frame whose text
mask differs from the previous one by > 35 % (and > 400 px). Each caption is read once, 1 frame after its change, by
tesseract on the white-text-near-dark mask. Any video size works: it is scaled to 1080x1920 first."""
import json, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import minimum_filter

video, out = sys.argv[1], sys.argv[2]
by, bh = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1275, 150)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"fps=30,scale=1080:1920,crop=1000:{bh}:40:{by},format=gray",
                      "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(-1, bh, 1000)
m = a > 235
ch = [0]
for i in range(1, len(m)):
    x = np.logical_xor(m[i], m[i - 1]).sum()
    if x > 0.35 * max(m[i].sum(), m[i - 1].sum(), 1) and x > 400:
        ch.append(i)
groups, rows = [], np.where(m.any(2))
tmp = tempfile.mktemp(suffix=".png")
for f in ch:
    g = a[min(f + 1, len(a) - 1)]
    txt = (g > 225) & (minimum_filter(g, size=11) < 45)
    if txt.sum() < 50:
        continue
    Image.fromarray(np.where(txt, 0, 255).astype(np.uint8)).resize((500, bh // 2)).save(tmp)
    t = subprocess.run(["tesseract", tmp, "-", "--psm", "7", "-l", "eng"], capture_output=True, text=True).stdout.strip()
    groups.append([f, t])
ys = [by + np.mean(np.where(mm.any(1))[0]) for mm in m[::15] if mm.sum() > 200]
res = {"frames": len(a), "changes": ch, "groups": groups, "centre_y": round(float(np.median(ys)) / 1920, 4) if ys else None}
json.dump(res, open(out, "w"), indent=0)
print(f"{len(ch)} changes, {len(groups)} captions read, centre at {res['centre_y']} of the height")
