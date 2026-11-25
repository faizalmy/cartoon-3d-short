#!/bin/bash
# Final render (SCALE=2 -> 3840x2160, CRF=20 by default; no voice) in 3 parallel queues of parts, then one joined file.
#   scripts/final_render.sh <tag>      -> out/final/<tag>/parts/<first-frame>.mp4 and out/final/<tag>.mp4
# Render it twice (A, B): frames where the two differ are mount glitches; patch them with stills (scripts/final_patch.py).
set -uo pipefail
cd "$(dirname "$0")/.."
source scripts/env.sh
tag=$1; scale=${SCALE:-2}; crf=${CRF:-20}; dir=out/final/$tag/parts; mkdir -p "$dir"
q() { for r in "$@"; do a=${r%-*}
  npx remotion render src/index.ts "${COMP:-Example}" "$dir/$(printf %05d $a).mp4" --frames=$r --props='{"voice":false}' \
    --scale=$scale --codec=h264 --crf=$crf --gl=angle --browser-executable="$CHROME" --concurrency=1 --log=error >> "$dir/log.txt" 2>&1 \
    || echo "FAIL $r" >> "$dir/log.txt"; echo "$r done $(date +%H:%M)" >> "$dir/log.txt"; done; }
# 18 parts of ~952 frames, 6 per queue
R=($(python3 -c "print(' '.join(f'{a}-{min(a+952,17140)-1}' for a in range(0,17140,952)))"))
q "${R[@]:0:6}" &
q "${R[@]:6:6}" &
q "${R[@]:12}" &
wait
grep FAIL "$dir/log.txt" && exit 1
# no joined copy (disk is tight): final_patch.py splice reads the parts through a concat list
