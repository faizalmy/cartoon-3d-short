"""ours|ref gridded pairs: python3 grid.py <prefix> <out.jpg> f1 f2 ... (10% grid lines)"""
import sys
from PIL import Image, ImageDraw
pre, out, fs = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3:]]
W, H = 360, 640
sh = Image.new("RGB", (W * 2 * len(fs), H), "black")
for i, f in enumerate(fs):
    for j, p in enumerate([f"{pre}{f}.jpg", f"{pre}{f}.ref.jpg"]):
        im = Image.open(p).convert("RGB").resize((W, H)); d = ImageDraw.Draw(im)
        for k in range(1, 10):
            d.line([(0, k * H / 10), (W, k * H / 10)], fill=(255, 255, 0) if k == 5 else (120, 120, 0))
            d.line([(k * W / 10, 0), (k * W / 10, H)], fill=(0, 255, 255) if k == 5 else (0, 120, 120))
        d.rectangle([0, 0, 70, 18], fill="black"); d.text((3, 3), f"{f} {'ref' if j else 'ours'}", fill="white")
        sh.paste(im, ((2 * i + j) * W, 0))
sh.save(out, quality=86)
