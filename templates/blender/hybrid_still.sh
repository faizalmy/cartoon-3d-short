#!/bin/bash
# One composite still per frame, without a full render: Blender world + foreground + the two character passes.
# usage: [R0=<first film frame of the Blender part>] bash scripts/hybrid_still.sh <frames counted from R0, e.g. 300,316,345> [blender script]
# Copy into the project's scripts/. Needs cam_export.mjs, bridge-stills.mjs and a set file that exports at("lead", f, dy).   -> out/st/<frame>.jpg and out/st/sheet.jpg
set -e; source scripts/env.sh >/dev/null 2>&1 || true; L=$1; PY=${2:-blender/remake.py}; B=/Applications/Blender.app/Contents/MacOS/Blender; R0=${R0:-1470}; mkdir -p out/st
END=$(grep -o "TOTAL = [0-9]*" src/videos/bank/story.ts | grep -o "[0-9]*")
CHR=lead CHR_FROM=scenes/example_set.ts node scripts/cam_export.mjs $R0 $END example blender/cam_remake.json >/dev/null
BF=$(echo $L | tr ',' '\n' | awk '{printf "%s%d", (NR>1?",":""), $1+1}'); AF=$(echo $L | tr ',' '\n' | awk -v r=$R0 '{printf "%s%d", (NR>1?",":""), $1+r}')
OUT=$PWD/out/st_bg FRAMES=$BF $B -b --factory-startup --python-exit-code 1 -P $PY >/dev/null 2>out/st/blender.err || { tail -5 out/st/blender.err; exit 1; }
FG=1 OUT=$PWD/out/st_fg FRAMES=$BF $B -b --factory-startup --python-exit-code 1 -P $PY >/dev/null 2>&1
P='{"world":"none","matte":"#MM","voice":false,"post":{"dpr":0.5,"ao":false,"ink":false,"lens":false,"bloom":false,"grade":false,"crisp":false}}'
for m in 000000 ffffff; do FMT=png PROPS="${P/MM/$m}" node scripts/bridge-stills.mjs out/st_c${m}_ $AF 0.5 >/dev/null; done
for l in $(echo $L | tr ',' ' '); do b=$(printf "%04d" $((l+1))); a=$((l+R0))
  ffmpeg -loglevel error -y -i out/st_bg/s_$b.png -i out/st_c000000_$a.png -i out/st_cffffff_$a.png -i out/st_fg/s_$b.png -filter_complex "[2:v][1:v]blend=all_mode=subtract,format=gray,lutyuv=y='clip(val*255/240,0,255)',negate[a];[1:v][a]alphamerge[ch];[0:v][ch]overlay=alpha=premultiplied[t];[t][3:v]overlay" -frames:v 1 out/st/$l.jpg; done
n=$(echo $L | tr ',' '\n' | wc -l | tr -d ' '); ffmpeg -loglevel error -y $(for l in $(echo $L | tr ',' ' '); do echo -n "-i out/st/$l.jpg "; done) -filter_complex "hstack=inputs=$n,scale=iw*0.5:-1" -frames:v 1 out/st/sheet.jpg 2>/dev/null || cp out/st/$L.jpg out/st/sheet.jpg
echo "sheet out/st/sheet.jpg ($L)"
