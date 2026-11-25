# Mount-glitch patching for the final render (see the cartoon-3d-short skill, Gotchas > Mount glitches).
#   python3 scripts/final_patch.py diff A.mp4 B.mp4 out/final/bad.txt     frames where the two renders differ (mean abs
#                                                                          diff > 10 at 160x90) -> one frame per line
#   (A/B may be .txt concat lists of parts)
#   python3 scripts/final_patch.py splice A.mp4 out/final/patch out.mp4   replace frames with out/final/patch/p_<frame>.png
# Stills for the bad frames: FMT=png node scripts/bridge-stills.mjs out/final/patch/p_ <frames> 1
import glob, os, re, subprocess, sys
import numpy as np
from PIL import Image

def inp(path):  # a .txt is a concat list of parts (no joined copy on disk)
    return (["-f", "concat", "-safe", "0"] if path.endswith(".txt") else []) + ["-i", path]

def frames(path, w, h):
    p = subprocess.Popen(["ffmpeg", "-v", "error", *inp(path), "-vf", f"scale={w}:{h}:flags=area", "-fps_mode", "passthrough",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    while len(buf := p.stdout.read(w * h * 3)) == w * h * 3:
        yield buf
    p.wait()

mode = sys.argv[1]
if mode == "diff":
    a, b, out = sys.argv[2:5]
    bad = []
    for n, (x, y) in enumerate(zip(frames(a, 160, 90), frames(b, 160, 90))):
        d = np.abs(np.frombuffer(x, np.uint8).astype(np.int16) - np.frombuffer(y, np.uint8)).mean()
        if d > 10: bad.append((n, round(float(d), 1)))
    open(out, "w").write("".join(f"{n}\n" for n, _ in bad))
    print(f"{len(bad)} frames differ:", bad[:40])
elif mode == "splice":
    src, pdir, dst = sys.argv[2:5]
    W, H = map(int, subprocess.run(["ffprobe", "-v", "error", *inp(src)[:-2], "-select_streams", "v:0", "-show_entries",
        "stream=width,height", "-of", "csv=p=0", src], capture_output=True, text=True).stdout.split(",")[:2])
    patch = {int(re.search(r"p_(\d+)\.png", p).group(1)): p for p in glob.glob(os.path.join(pdir, "p_*.png"))}
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30",
                            "-i", "-", "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", dst],
                           stdin=subprocess.PIPE)
    n = k = 0
    for buf in frames(src, W, H):
        if n in patch:
            buf = np.asarray(Image.open(patch[n]).convert("RGB").resize((W, H)), np.uint8).tobytes(); k += 1
        enc.stdin.write(buf); n += 1
    enc.stdin.close(); enc.wait()
    print(f"frames {n}, patched {k}")
