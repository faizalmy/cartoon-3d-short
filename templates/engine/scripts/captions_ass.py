#!/usr/bin/env python3
"""Burned-in captions: voice/words.json -> out/final/captions.ass (1440x2560).

Short phrases, one line each, the spoken word in butter yellow, black ink outline
to match the cartoon's line. Usage: captions_ass.py [top_y] [font_size]
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOP = int(sys.argv[1]) if len(sys.argv) > 1 else 1800      # top edge of the line, px
SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 124
MAX_CHARS, MAX_WORDS = 16, 4
TOTAL = 1765 / 30

words = json.loads((ROOT / "voice/words.json").read_text())

# phrases: break at sentence end, at a comma, or when the line would get too long
phrases, cur = [], []
for i, w in enumerate(words):
    cur.append(w)
    text = " ".join(x["w"] for x in cur)
    nxt = words[i + 1]["w"] if i + 1 < len(words) else ""
    if (w["w"][-1] in ".?!,:" or len(cur) >= MAX_WORDS
            or len(text) + 1 + len(nxt) > MAX_CHARS or not nxt):
        phrases.append(cur)
        cur = []

def ts(t):
    t = max(0.0, t)
    h, m = int(t // 3600), int(t % 3600 // 60)
    return f"{h}:{m:02d}:{t % 60:05.2f}"

WHITE, YELLOW = "&H00E6F6FF&", "&H0048CDFF&"   # ASS colours are BGR
head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 2560
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial Rounded MT Bold,{SIZE},{WHITE},{WHITE},&H00161210&,&H00000000&,0,0,0,0,100,100,1,0,1,8,0,8,60,60,{TOP},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
lines = []
for pi, ph in enumerate(phrases):
    nxt_start = phrases[pi + 1][0]["s"] if pi + 1 < len(phrases) else TOTAL
    for wi, w in enumerate(ph):
        start = (0.0 if pi == 0 else w["s"] - 0.03) if wi == 0 else w["s"]
        end = ph[wi + 1]["s"] if wi + 1 < len(ph) else min(w["e"] + 0.4, nxt_start - 0.03)
        if end <= start:
            continue
        text = " ".join(
            (f"{{\\c{YELLOW}}}{x['w']}{{\\c{WHITE}}}" if j == wi else x["w"])
            for j, x in enumerate(ph))
        pop = "{\\fscx92\\fscy92\\t(0,90,\\fscx100\\fscy100)}" if wi == 0 else ""
        lines.append(f"Dialogue: 0,{ts(start)},{ts(end)},Cap,,0,0,0,,{pop}{text}")

out = ROOT / "out/final/captions.ass"
out.write_text(head + "\n".join(lines) + "\n")
longest = max(phrases, key=lambda p: len(" ".join(x["w"] for x in p)))
assert all(len(p) <= MAX_WORDS for p in phrases)
print(len(phrases), "phrases,", len(lines), "events; longest:", " ".join(x["w"] for x in longest))
