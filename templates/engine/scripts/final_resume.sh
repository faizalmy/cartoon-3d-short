#!/bin/bash
# Resume an interrupted final render: re-renders only the parts that are missing or unfinished (wrong frame count).
#   SCALE=2 CRF=20 scripts/final_resume.sh A
set -uo pipefail
cd "$(dirname "$0")/.."
source scripts/env.sh
tag=$1; scale=${SCALE:-2}; crf=${CRF:-20}; dir=out/final/$tag/parts; mkdir -p "$dir"
todo=()
for a in $(seq 0 952 17139); do
  b=$(( a + 951 < 17139 ? a + 951 : 17139 )); f="$dir/$(printf %05d $a).mp4"
  n=$(ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=nb_read_packets -of default=nw=1:nk=1 "$f" 2>/dev/null)
  [ "$n" = "$((b - a + 1))" ] || { rm -f "$f"; todo+=("$a-$b"); }
done
echo "to render: ${todo[*]:-none}"
q() { for r in "$@"; do a=${r%-*}
  npx remotion render src/index.ts "${COMP:-Example}" "$dir/$(printf %05d $a).mp4" --frames=$r --props='{"voice":false}' \
    --scale=$scale --codec=h264 --crf=$crf --gl=angle --browser-executable="$CHROME" --concurrency=1 --timeout=120000 --log=error >> "$dir/log.txt" 2>&1 \
    || echo "FAIL $r" >> "$dir/log.txt"; echo "$r done $(date +%H:%M)" >> "$dir/log.txt"; done; }
for k in 0 1 2; do q $(for i in "${!todo[@]}"; do [ $((i % 3)) = $k ] && echo "${todo[$i]}"; done) & done
wait
