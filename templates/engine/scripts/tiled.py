# Find "tiled" mount-glitch frames in a render: the top of the picture repeats lower down in the same frame.
# Usage: python3 scripts/tiled.py <video.mp4> [threshold=10]   -> prints the bad frame numbers as a JSON list
# Each frame is read at 90x160 grey; a frame is bad when some vertical shift of 40-120 rows makes it match itself
# (mean abs difference under the threshold). Clean frames score 20+; tiled ones under 10.
import json, subprocess, sys
import numpy as np
vid, thr = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 10
W, H = 90, 160
_wh = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", vid], capture_output=True, text=True).stdout.strip().split(",")
if int(_wh[0]) > int(_wh[1]): W, H = 160, 90  # landscape: same test on a 160x90 frame
SH = range(int(H * 0.25), int(H * 0.75) + 1, 2)  # vertical shifts to test (40-120 of 160 rows = 25-75 % of the height)
p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], stdout=subprocess.PIPE)
bad, scores, n = [], [], 0
while True:
    buf = p.stdout.read(W * H)
    if len(buf) < W * H: break
    a = np.frombuffer(buf, np.uint8).astype(np.float32).reshape(H, W)
    s = min(float(np.abs(a[: H - k] - a[k:]).mean()) for k in SH)
    scores.append(s)
    if s < thr: bad.append(n)
    n += 1
print(json.dumps(bad))
print("frames", n, "bad", len(bad), "lowest clean score", round(min(x for x in scores if x >= thr), 1), file=sys.stderr)
