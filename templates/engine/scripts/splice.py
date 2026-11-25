# Replace frames of a rendered video with PNG stills (out/final/patch/p_<frame>.png), streaming raw frames.
import glob, os, re, subprocess, sys
import numpy as np
from PIL import Image
src, dst, pdir = sys.argv[1:4]
W, H = 1440, 2560  # final size
patch = {int(re.search(r"p_(\d+)\.png", p).group(1)): p for p in glob.glob(os.path.join(pdir, "p_*.png"))}
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p", dst], stdin=subprocess.PIPE)
n = k = 0
while True:
    buf = dec.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    if n in patch: buf = np.asarray(Image.open(patch[n]).convert("RGB"), np.uint8).tobytes(); k += 1
    enc.stdin.write(buf); n += 1
enc.stdin.close(); enc.wait(); dec.wait()
print("frames", n, "patched", k)
