"""Quick per-still match (same measure as score.py): SSIM on 90x160 grey and CIE76 dE on a 9x16 Lab grid.
Usage: python3 score_stills.py out/<dir>/x_ --ref REF.mp4 [--sheet]
Scores every x_<frame>.jpg|png against that frame of the reference, writes the reference frame beside it as
x_<frame>.ref.jpg, and with --sheet an ours|reference sheet x_sbs.jpg (4 pairs a row). Read dE and the sheet first:
SSIM at 90x160 rewards flat areas, so a set full of correct-but-offset detail scores below a blank placeholder wall."""
import glob, os, re, subprocess, sys
import numpy as np
from PIL import Image
from skimage.metrics import structural_similarity as ssim
from skimage.color import rgb2lab

prefix, REF = sys.argv[1], sys.argv[sys.argv.index("--ref") + 1]


def ref_frame(f, out):
    if not os.path.exists(out):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", REF, "-vf", f"select=eq(n\\,{f}),scale=540:960", "-frames:v", "1", out])
    return Image.open(out).convert("RGB")


def score(a, b):
    g = lambda im: np.asarray(im.convert("L").resize((90, 160), Image.BOX), np.float32)
    s = ssim(g(a), g(b), data_range=255, gaussian_weights=True, sigma=1.5)
    la, lb = (rgb2lab(np.asarray(x.resize((9, 16), Image.BOX)) / 255.0) for x in (a, b))
    return s, float(np.sqrt(((la - lb) ** 2).sum(-1)).mean())


rows = []
for p in sorted(glob.glob(prefix + "*"), key=lambda p: int(m[1]) if (m := re.search(r"_(\d+)\.(jpg|png)$", p)) else -1):
    m = re.search(r"_(\d+)\.(jpg|png)$", p)
    if not m or ".ref." in p:
        continue
    f = int(m.group(1))
    ours = Image.open(p).convert("RGB").resize((540, 960), Image.LANCZOS)
    ref = ref_frame(f, f"{prefix}{f}.ref.jpg")
    s, de = score(ours, ref); rows.append((f, s, de, ours, ref))
    print(f"frame {f:5d}  ssim {s:.3f}  dE {de:5.1f}")
if rows:
    print(f"mean     ssim {np.mean([r[1] for r in rows]):.3f}  dE {np.mean([r[2] for r in rows]):5.1f}")
if "--sheet" in sys.argv and rows:
    W, H = 270, 480
    sheet = Image.new("RGB", (W * 2 * min(4, len(rows)), H * ((len(rows) + 3) // 4)), "black")
    for i, (f, s, de, o, r) in enumerate(rows):
        x, y = (i % 4) * 2 * W, (i // 4) * H
        sheet.paste(o.resize((W, H)), (x, y)); sheet.paste(r.resize((W, H)), (x + W, y))
    sheet.save(prefix + "sbs.jpg", quality=88); print("sheet", prefix + "sbs.jpg")
