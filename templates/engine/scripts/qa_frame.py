# Pull exact film frames from the draft as 960x540 PNGs, for QA reviewers and verifiers.
#   python3 scripts/qa_frame.py <outdir> <frame|a-b> [...]        -> <outdir>/f<frame>.png
# Reads the draft part out/draft/parts/<first-frame>.mp4 holding each frame, else out/draft/draft.mp4.
# Frames are picked by decode index (exact), not by seeking.
import os, subprocess, sys

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
want = []
for a in sys.argv[2:]:
    x, _, y = a.partition("-")
    want += range(int(x), int(y or x) + 1)
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
full = os.path.join(root, "out/draft/draft.mp4")
pdir = os.path.join(root, "out/draft/parts")
starts = sorted(int(f[:-4]) for f in os.listdir(pdir) if f.endswith(".mp4") and f[:-4].isdigit()) if os.path.isdir(pdir) else []

groups = {}
for f in sorted(set(want)):
    base = max((s for s in starts if s <= f), default=None)  # a part decodes faster than the whole film
    if base is not None: src = os.path.join(pdir, f"{base:05d}.mp4")
    elif os.path.exists(full): src, base = full, 0
    else: print(f"f{f}: no draft part holds it"); continue
    groups.setdefault((src, base), []).append(f)

for (src, base), fs in groups.items():
    tmp = os.path.join(out, f".tmp_{base}")
    os.makedirs(tmp, exist_ok=True)
    sel = "+".join(f"eq(n\\,{f - base})" for f in fs)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vf", f"select='{sel}'", "-fps_mode", "passthrough",
                    os.path.join(tmp, "%d.png")], check=True)
    got = sorted(os.listdir(tmp), key=lambda s: int(s[:-4]))
    for f, name in zip(fs, got):
        os.replace(os.path.join(tmp, name), os.path.join(out, f"f{f}.png"))
    for f in fs[len(got):]: print(f"f{f}: past the end of {os.path.basename(src)}")
    for name in os.listdir(tmp): os.remove(os.path.join(tmp, name))
    os.rmdir(tmp)
    print(f"{os.path.basename(src)}: {min(len(got), len(fs))} frames -> {out}")
