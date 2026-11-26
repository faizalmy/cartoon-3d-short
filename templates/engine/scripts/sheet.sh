#!/bin/sh
# toon3d test sheet: build the sheet page and screenshot it with headless Chrome (SwiftShader, so it needs no GPU).
# usage: scripts/sheet.sh "<page>[&options]" <W,H> <out.png> [<cols>x<rows>@<fps>]
#   scripts/sheet.sh ricks 4320,1680 out/toon3d/ricks.png
#   scripts/sheet.sh "walk&b=kid" 2880,2240 out/toon3d/walk_kid.png
#   scripts/sheet.sh "walk&v=0" 2880,3360 out/toon3d/walk_side.png 8x6@30   # a frame grid: also writes walk_side.mp4
# Pages and their window sizes are listed in src/videos/bank/toon3d/toon3d.md.
set -e
[ $# -ge 3 ] || { sed -n 2,7p "$0"; exit 2; }
mkdir -p "$(dirname "$3")"
OUT="$(cd "$(dirname "$3")" && pwd)/$(basename "$3")"
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
mkdir -p out/toon3d
echo '<html><body style="margin:0"><script src="sheet.js"></script></body></html>' > out/toon3d/index.html
node_modules/.bin/esbuild scripts/toon3dsheet.ts --bundle --format=iife --outfile=out/toon3d/sheet.js --log-level=error
rm -f "$OUT"
"$CHROME" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --allow-file-access-from-files \
  --user-data-dir="${TMPDIR:-/tmp}/toon3d-sheet-chrome" --window-size="$2" --virtual-time-budget=60000 \
  --screenshot="$OUT" "file://$PWD/out/toon3d/index.html?p=$1" >/dev/null 2>&1 || true
[ -s "$OUT" ] || { echo "sheet.sh: no screenshot written for ?p=$1" >&2; exit 1; }
echo "$OUT"
if [ -n "$4" ]; then # slice a frame grid into a clip
  GRID="${4%@*}"; FPS="${4#*@}"; N=$(( ${GRID%x*} * ${GRID#*x} ))
  ffmpeg -loglevel error -y -i "$OUT" -vf "untile=$GRID,setpts=N/$FPS/TB" -r "$FPS" -frames:v "$N" -pix_fmt yuv420p "${OUT%.png}.mp4"
  echo "${OUT%.png}.mp4"
fi
