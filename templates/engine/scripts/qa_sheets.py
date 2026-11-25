# Contact sheets for QA reviewers, from a rendered film (or one draft part) and out/qa/timeline.json (scripts/export_timeline.mjs).
#   python3 scripts/qa_sheets.py <video.mp4> out/qa/timeline.json <outdir> [step=6] [offset=0] [seams=a,b,...]
# seams: keep only the transition rows that cross one of these frames (where separately rendered draft parts meet).
# offset = the film frame of the video's first frame (a draft part out/draft/parts/<first-frame>.mp4); only scenes and
# transition windows the video fully covers get sheets. Writes, streaming the video once (low memory):
#   scene_<NN>_<k>.jpg          every <step>-th frame of each scene, 8 x 5 tiles of 320x180, frame number + shot key burned in
#   trans_<offset>_<k>.jpg      every frame around each crossfade (start-8 .. end+4) and each hard cut (-3 .. +3), one row each
#   index_<offset>.json         which sheet covers which frames
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

vid, tlp, out = sys.argv[1], sys.argv[2], sys.argv[3]
step = int(sys.argv[4]) if len(sys.argv) > 4 else 6
off = int(sys.argv[5]) if len(sys.argv) > 5 else 0
tl = json.load(open(tlp))
os.makedirs(out, exist_ok=True)
shots = tl["shots"]
shot_at = lambda f: next((s for s in shots if s["a"] <= f < s["b"]), shots[-1])
W, H = 320, 180

# scene frame lists
scenes = {}
for s in shots:
    scenes.setdefault(s["scene"], []).append(s)
scene_frames = {sc: [f for f in range(min(x["a"] for x in ss), max(x["b"] for x in ss)) if (f - min(x["a"] for x in ss)) % step == 0]
                for sc, ss in scenes.items()}
scene_span = {sc: (min(x["a"] for x in ss), max(x["b"] for x in ss)) for sc, ss in scenes.items()}
# transition windows: crossfades INTO a shot (x frames centred on a) and hard cuts (shot starts without xfade + cam cuts)
rows = []
for s in shots:
    if s["xfade"]:
        h = s["xfade"] // 2
        rows.append(("xfade", s["key"], list(range(s["a"] - h - 8, s["a"] + h + 5))))
    elif s["a"] > 0:
        rows.append(("cut", s["key"], list(range(s["a"] - 3, s["a"] + 4))))
    for c in s["cuts"]:
        if c != s["a"]:
            rows.append(("camcut", s["key"], list(range(c - 3, c + 4))))
need = set(f for fs in scene_frames.values() for f in fs) | set(f for _, _, fs in rows for f in fs)

frames = {}
p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"scale={W}:{H}:flags=area", "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
n = 0
while True:
    buf = p.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    if off + n in need: frames[off + n] = np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy()
    n += 1
end = off + n  # film frames covered: [off, end)
scene_frames = {sc: fs for sc, fs in scene_frames.items() if scene_span[sc][0] >= off and scene_span[sc][1] <= end}
rows = [r for r in rows if r[2][0] >= off and r[2][-1] < end]
if len(sys.argv) > 6:  # seams=a,b,...: keep only the transition rows whose window crosses one of these frames
    seams = [int(x) for x in sys.argv[6].split(",")]
    rows = [r for r in rows if any(r[2][0] < s <= r[2][-1] for s in seams)]

def tile(fs, cols, path, label=None):
    rws = (len(fs) + cols - 1) // cols
    S = Image.new("RGB", (W * cols, H * rws + (16 if label else 0)), "black"); d = ImageDraw.Draw(S)
    y0 = 16 if label else 0
    if label: d.text((4, 2), label, fill="white")
    for j, f in enumerate(fs):
        x, y = (j % cols) * W, y0 + (j // cols) * H
        if f in frames: S.paste(Image.fromarray(frames[f]), (x, y))
        tag = f"{f} {shot_at(f)['key']}"
        d.rectangle([x, y, x + 8 + 6 * len(tag), y + 12], fill="black"); d.text((x + 2, y + 1), tag, fill="yellow")
    S.save(path, quality=82)

index = {"video": vid, "offset": off, "frames_in_video": n, "covers": [off, end], "scenes": {}, "transitions": []}
for sc, fs in sorted(scene_frames.items()):
    for k in range(0, len(fs), 40):
        path = os.path.join(out, f"scene_{sc:02d}_{k // 40}.jpg")
        tile(fs[k:k + 40], 8, path)
        index["scenes"].setdefault(str(sc), []).append({"sheet": os.path.basename(path), "first": fs[k], "last": fs[min(k + 39, len(fs) - 1)]})
for k in range(0, len(rows), 6):
    chunk = rows[k:k + 6]
    cols = max(len(fs) for _, _, fs in chunk)
    S = Image.new("RGB", (W * cols, (H + 16) * len(chunk)), "black"); d = ImageDraw.Draw(S)
    for r, (kind, key, fs) in enumerate(chunk):
        y = r * (H + 16)
        d.text((4, y + 2), f"{kind} into {key}: frames {fs[0]}-{fs[-1]}", fill="white")
        for j, f in enumerate(fs):
            if f in frames: S.paste(Image.fromarray(frames[f]), (j * W, y + 16))
            d.rectangle([j * W, y + 16, j * W + 40, y + 28], fill="black"); d.text((j * W + 2, y + 17), str(f), fill="yellow")
    path = os.path.join(out, f"trans_{off:05d}_{k // 6:03d}.jpg")
    S.save(path, quality=82)
    index["transitions"].append({"sheet": os.path.basename(path), "rows": [{"kind": a, "into": b, "frames": [fs[0], fs[-1]]} for a, b, fs in chunk]})
json.dump(index, open(os.path.join(out, f"index_{off:05d}.json"), "w"), indent=1)
print(f"{vid}: film frames {off}-{end - 1}; scenes {sorted(scene_frames)}; {sum(len(v) for v in index['scenes'].values())} scene sheets, {len(index['transitions'])} transition sheets -> {out}")
