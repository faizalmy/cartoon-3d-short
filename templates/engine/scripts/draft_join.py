# Join draft parts rendered by range (out/draft/parts/<first-frame>.mp4, from scripts/draft.sh) into one draft with
# the scratch voice. Checks that the parts tile 0..TOTAL with no gap or overlap before joining (no re-encode).
#   python3 scripts/draft_join.py [parts_dir=out/draft/parts] [out=out/draft/draft.mp4] [total=17140] [audio=public/voice.wav]
# Final: python3 scripts/draft_join.py out/final/Q/parts out/final/film_2k.mp4 <total frames> audio/out/mix.wav
import os, subprocess, sys

parts = sys.argv[1] if len(sys.argv) > 1 else "out/draft/parts"
out = sys.argv[2] if len(sys.argv) > 2 else "out/draft/draft.mp4"
total = int(sys.argv[3]) if len(sys.argv) > 3 else 17140
audio = sys.argv[4] if len(sys.argv) > 4 else "public/voice.wav"

def frames(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                        "stream=nb_read_packets", "-of", "default=nw=1:nk=1", p], capture_output=True, text=True, check=True)
    return int(r.stdout.split()[0])

files = sorted((int(f[:-4]), f) for f in os.listdir(parts) if f.endswith(".mp4") and f[:-4].isdigit())
at, bad, count = 0, [], {}
for a, f in files:
    n = count[f] = frames(os.path.join(parts, f))
    if a != at: bad.append(f"{'gap' if a > at else 'overlap'} at {at}: next part starts {a}")
    print(f"{f}: {a}-{a + n - 1} ({n} frames)")
    at = a + n
if at != total: bad.append(f"parts end at {at}, film is {total}")
if bad: sys.exit("not joined:\n  " + "\n  ".join(bad))

lst = os.path.join(parts, "list.txt")
with open(lst, "w") as fh:
    # exact video length per part: without it concat offsets each part by its (longer) silent audio track and the
    # picture drifts ~0.5 s late against the voice by the end
    fh.writelines(f"file '{os.path.abspath(os.path.join(parts, f))}'\nduration {count[f] / 30:.6f}\n" for _, f in files)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", audio,
                "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", out], check=True)
n = frames(out)
assert n == total, f"joined file has {n} frames, expected {total}"
print(f"{out}: {n} frames, {audio} muxed")
