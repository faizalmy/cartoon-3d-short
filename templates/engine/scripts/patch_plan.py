# Frames to re-render as clean PNG stills after a full render: frames 0-5, every crossfade window (start -8..+8),
# the flash, plus whatever scripts/tiled.py flags in the render. Hard cuts are not patched (no glitch seen there):
# look at them on a contact sheet instead.
# Usage: python3 scripts/patch_plan.py <video.mp4> <story.ts>  -> prints a comma list for bridge-stills.mjs
import json, re, subprocess, sys
vid, story = sys.argv[1:3]
s = open(story).read()
shots = [(int(i), int(a)) for i, a in re.findall(r"id: (\d+), a: (\d+), b: \d+", s)]
xf = {int(k): int(v) for k, v in re.findall(r"(\d+): (\d+)", re.search(r"XFADE: Record<number, number> = \{(.*?)\}", s).group(1))}
total = int(re.search(r"TOTAL = (\d+)", s).group(1)); flash = int(re.search(r"FLASH_AT = (\d+)", s).group(1))
fr = set(range(0, 6)) | set(range(flash - 2, flash + 6))
for i, a in shots:
    if i in xf: fr |= set(range(a - 8, a + 9))
bad = json.loads(subprocess.run([sys.executable, __file__.replace("patch_plan.py", "tiled.py"), vid, "14"], capture_output=True, text=True).stdout.splitlines()[0])
fr |= set(bad)
fr = sorted(f for f in fr if 0 <= f < total)
print(",".join(map(str, fr)))
print(len(fr), "stills; detector flagged", len(bad), bad, file=sys.stderr)
