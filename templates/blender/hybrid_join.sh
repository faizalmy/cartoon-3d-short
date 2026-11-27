#!/bin/bash
# Join a Blender world pass and the three.js character passes (rendered on black and on white) into one clip.
# usage: [FG=<blender foreground frames dir>] [WHITE=240] bash scripts/hybrid_join.sh <blender frames dir> <chars on black dir> <chars on white dir> <first film frame> <out.mp4> [warm from clip frame]
# The matte is the difference of the two character passes: alpha = 1 - (white - black) / WHITE.
# WHITE is what the white backdrop renders as through the tone map (240 here): measure it on one frame, do not assume 255.
# FG is the foreground pass (transparent RGBA, only what is nearer than the character): it goes on top of the character.
# NIGHT="<from> <to>" (clip frames): the characters are not lit by Blender, so dim and cool them while the world is dark (three steps in over 20 frames).
set -e; W=${6:-99999}; WH=${WHITE:-240}; N=null
if [ -n "$NIGHT" ]; then set -- "$@" $NIGHT; a=${@: -2:1}; b=${@: -1}; N="colorchannelmixer=rr=0.85:gg=0.86:bb=0.92:enable='between(n,$a,$((a+9)))',colorchannelmixer=rr=0.66:gg=0.7:bb=0.82:enable='between(n,$((a+10)),$((a+19)))',colorchannelmixer=rr=0.5:gg=0.56:bb=0.74:enable='between(n,$((a+20)),$b)'"; fi
IN=(-framerate 30 -start_number 1 -i "$1/f_%04d.png" -framerate 30 -start_number "$4" -i "$2/element-%d.png" -framerate 30 -start_number "$4" -i "$3/element-%d.png")
F="[2:v][1:v]blend=all_mode=subtract,format=gray,lutyuv=y='clip(val*255/$WH,0,255)',negate[a];[1:v]colorbalance=rm=0.10:bm=-0.12:rh=0.04:bh=-0.08:enable='gte(n,$W)'[c];[c]$N[cn];[cn][a]alphamerge[ch];[0:v][ch]overlay=alpha=premultiplied"
if [ -n "$FG" ]; then IN+=(-framerate 30 -start_number 1 -i "$FG/f_%04d.png"); F="$F[t];[t][3:v]overlay"; fi
ffmpeg -loglevel error -y "${IN[@]}" -filter_complex "$F,format=yuv420p" -c:v libx264 -crf 16 -movflags +faststart "$5"
