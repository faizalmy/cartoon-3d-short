#!/bin/bash
# Draft render (960x540, half-size WebGL buffer, scratch voice on) of the whole film or a frame range.
#   scripts/draft.sh out/draft/draft.mp4 [first-last]
# The bundle goes to REMOTION_TMP and is removed by Remotion's own cleanup; check the disk before a full run.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/env.sh
out=${1:-out/draft/draft.mp4}; mkdir -p "$(dirname "$out")"
range=${2:+--frames=$2}
npx remotion render src/index.ts "${COMP:-Example}" "$out" $range --scale=0.5 --props='{"post":{"dpr":0.5}}' \
  --codec=h264 --crf=23 --gl=angle --browser-executable="$CHROME" --concurrency=1 --log=error
