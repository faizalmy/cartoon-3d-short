"""Picture match of a rebuild against its reference video, frame by frame.
Usage:
  python3 score.py OURS.mp4 --ref REF.mp4 [--segs segments.json] [--out report.json]
  python3 score.py --calibrate --ref REF.mp4 --other ANOTHER_SHORT.mp4 [--out calibration.json]
Picture: per-frame SSIM on 90x160 grey (gaussian window); colour: mean CIE76 delta-E on a 9x16 grid of Lab cell means.
Both videos are read at 30 fps from frame 0; the shorter length is scored and the length gap reported.
segments.json: {"segments": [{"id", "a", "b", "in", "xin", "place"}, ...]} (frames, b exclusive) for per-segment numbers.
Calibrate first: the reference against itself 1/2/5 frames late, re-encoded at crf 35/45, and against another Short
(the floor). A camera that never stops puts "1 frame late" near 0.84 SSIM, so a pixel 99 % is out of reach by construction;
report where the rebuild lands between the floor and the 1-frame-late control, never a redefined number."""
import json, subprocess, sys, tempfile
import numpy as np
from skimage.metrics import structural_similarity as ssim
from skimage.color import rgb2lab


def arg(k, d=None):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d


def frames(path, w, h):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps=30,scale={w}:{h}:flags=area", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


def grey(a):
    return (a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114).astype(np.float32)


def load(path):
    return grey(frames(path, 90, 160)), frames(path, 9, 16)


def compare(Ag, Bg, Ar, Br):
    n = min(len(Ag), len(Bg), len(Ar), len(Br))
    s = np.array([ssim(Ag[i], Bg[i], data_range=255, gaussian_weights=True, sigma=1.5) for i in range(n)])
    la, lb = rgb2lab(Ar[:n] / 255.0), rgb2lab(Br[:n] / 255.0)
    return s, np.sqrt(((la - lb) ** 2).sum(-1)).mean(axis=(1, 2))


def report(s, de, nA, nB, segs):
    rows = []
    for g in segs:
        a, b = g["a"], min(g["b"], len(s))
        rows.append({**g, "ssim": round(float(s[a:b].mean()), 3) if a < b else None, "dE": round(float(de[a:b].mean()), 1) if a < b else None})
    return {"frames_ref": nA, "frames_ours": nB, "length_gap_f": nB - nA, "ssim_mean": round(float(s.mean()), 4),
            "ssim_p10": round(float(np.percentile(s, 10)), 3), "dE_mean": round(float(de.mean()), 2),
            "frames_ssim_ge_0.99": round(float((s >= .99).mean()), 4), "segments": rows}


ref = arg("--ref")
assert ref, "--ref REF.mp4 is required"
if "--calibrate" in sys.argv:
    g, grid = load(ref); out = {}
    for k in (1, 2, 5):
        s, de = compare(g[k:], g[:-k], grid[k:], grid[:-k]); out[f"ref vs itself {k} f late"] = (round(float(s.mean()), 4), round(float(de.mean()), 2))
    for crf in (35, 45):
        tmp = tempfile.mktemp(suffix=".mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ref, "-an", "-c:v", "libx264", "-crf", str(crf), tmp])
        g2, gr2 = load(tmp); s, de = compare(g, g2, grid, gr2); out[f"ref vs x264 crf {crf}"] = (round(float(s.mean()), 4), round(float(de.mean()), 2))
    if arg("--other"):
        g3, gr3 = load(arg("--other")); s, de = compare(g, g3, grid, gr3); out["ref vs another Short (floor)"] = (round(float(s.mean()), 4), round(float(de.mean()), 2))
    for k, v in out.items():
        print(f"{k:40s} ssim {v[0]:.4f}  dE {v[1]:.2f}")
    json.dump(out, open(arg("--out", "calibration.json"), "w"), indent=1)
    sys.exit()

ours = sys.argv[1]
segs = json.load(open(arg("--segs")))["segments"] if arg("--segs") else []
Ag, Ar = load(ref); Bg, Br = load(ours)
s, de = compare(Ag, Bg, Ar, Br)
r = report(s, de, len(Ag), len(Bg), segs)
np.save(ours + ".ssim.npy", s)
json.dump(r, open(arg("--out", ours + ".score.json"), "w"), indent=1)
print(json.dumps({k: v for k, v in r.items() if k != "segments"}, indent=1))
for g in r["segments"]:
    print(f'{g["id"]:4s} {g["a"]:5d}-{g["b"]:5d} {g.get("place", ""):28s} ssim {g["ssim"]}  dE {g["dE"]}')
