#!/bin/bash
# Join a Blender world pass and the three.js character passes (rendered on black and on white) into one clip.
# usage: bash scripts/hybrid_join.sh <blender frames dir> <chars on black dir> <chars on white dir> <first film frame> <out.mp4> [warm from clip frame]
# The matte is the difference of the two character passes: alpha = 1 - (white - black) / 240 (white renders as 240 through the tone map).
set -e; W=${6:-99999}
ffmpeg -loglevel error -y -framerate 30 -start_number 1 -i "$1/f_%04d.png" -framerate 30 -start_number "$4" -i "$2/element-%d.png" -framerate 30 -start_number "$4" -i "$3/element-%d.png" \
  -filter_complex "[2:v][1:v]blend=all_mode=subtract,format=gray,lutyuv=y='clip(val*255/240,0,255)',negate[a];[1:v]colorbalance=rm=0.10:bm=-0.12:rh=0.04:bh=-0.08:enable='gte(n,$W)'[c];[c][a]alphamerge[ch];[0:v][ch]overlay=alpha=premultiplied,format=yuv420p" \
  -c:v libx264 -crf 16 -movflags +faststart "$5"
