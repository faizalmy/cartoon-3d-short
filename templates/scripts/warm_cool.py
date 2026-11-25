#!/usr/bin/env python3
"""warm_cool: is a golden-hour frame warm in the right places, or just orange all over? (Pearl test, 2026-11-24)

Per image: orange share (saturated pixels with hue in the red-orange band), cool-shadow share (dark pixels where
blue > red), mean value and mean saturation, on a 180x320 downscale.
Reference golden frames (Segment Zero xsw_2Xz0bIQ s41/s45/s55): orange 57-76 %, cool shadows 10-21 %,
value 74-82, saturation 47-54. Pearl v4 failed at orange 89 %, cool shadows 0 %.

  python3 warm_cool.py ours_*.jpg --ref ref_*.jpg
"""
import colorsys
import sys

from PIL import Image


def stats(path):
    px = list(Image.open(path).convert("RGB").resize((180, 320)).getdata())
    n, orange, dark, cool, val, sat = len(px), 0, 0, 0, 0.0, 0.0
    for r, g, b in px:
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        val += v
        sat += s
        if s > 0.25 and (h < 0.11 or h > 0.97):
            orange += 1
        if v < 0.45:
            dark += 1
            cool += b > r
    return 100 * orange / n, 100 * cool / max(1, dark), 100 * val / n, 100 * sat / n


def main(argv):
    if not argv:
        sys.exit(__doc__)
    group = "ours"
    print(f"{'':6} {'file':32} orange  cool-shadows  value  sat")
    for a in argv:
        if a == "--ref":
            group = "ref"
            continue
        o, c, v, s = stats(a)
        print(f"{group:6} {a.split('/')[-1][:32]:32} {o:5.0f} % {c:8.0f} %   {v:5.0f} {s:5.0f}")


if __name__ == "__main__":
    main(sys.argv[1:])
