"""Structure checklist of a remake, measured on a finished draft against the reference video (see references/remake.md).
Usage: python3 check.py OURS.mp4 --ref REF.mp4 --segs ref/segments.json --words ref/words.json --beats ref/beats.md
                        [--inner 700:flight,1100:dissolve,...] [--ref-caps ref/caption_ocr.json] [--cap-groups g.json] [--num 2:two]
Needs score.py's OURS.mp4.score.json. Writes OURS.mp4.check.json, .beats.jpg and .strips.jpg.
 1 length within 2 f.
 2 transitions, detected the same way in both videos; a transition the detector cannot find in the reference itself
   is marked "eye" and judged from .strips.jpg (ours over reference, a-10..a+10 every 2 f):
     cut      a one-frame spike: frame difference > 3x the median of the 15 f on each side and > 2x both neighbours, within +-3 f
     dissolve centroid of frames whose blend residual |g(i) - (g(i-6)+g(i+6))/2| / |g(i+6)-g(i-6)| < 0.30, within +-8 f
     flight   the share of saturated pink/magenta cells on a 9x16 grid crossing 0.45, within +-25 f
   pass = found in ours, same type, within 3 f of the reference. Segment starts and inner transitions are reported apart.
 3 segment dE <= 15 (from score.json).
 4 captions (--cap-groups): each caption group is located in both videos by caption_ocr.py (first frame within 8 f of its
   word where the text reads as it, difflib >= 0.8); share found in ours, share within 1 f of the reference; centre height
   within 0.02.
 5 narration: whisper (mlx large-v3-turbo) on OURS' own audio track, word starts within 3 f of --words.
 6 story beats: .beats.jpg, ours | reference at each beats.md frame, for the eye.
 7 look: per segment, median of color_gate.py p50 and S50 over every 10th frame, within 0.08."""
import argparse, colorsys, difflib, importlib.util, json, os, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("ours"); ap.add_argument("--ref", required=True); ap.add_argument("--segs", required=True)
ap.add_argument("--words", required=True); ap.add_argument("--beats"); ap.add_argument("--inner", default="")
ap.add_argument("--ref-caps"); ap.add_argument("--cap-groups", help="[[text, word frame], ...] of every caption")
ap.add_argument("--num", default="", help='spoken numbers as whisper may write them, e.g. "2:two,15:fifteen"'); ap.add_argument("--skip", default="", help="comma list of items to skip, e.g. 5")
A_ = ap.parse_args()
skip = set(A_.skip.split(","))
SEG = json.load(open(A_.segs))["segments"]


def frames(path, w, h, step=1):
    sel = f"select=not(mod(n\\,{step}))," if step > 1 else ""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps=30,{sel}scale={w}:{h}:flags=area", "-vsync", "0", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


grey = lambda a: (a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114).astype(np.float32)
RA, RB = frames(A_.ref, 90, 160), frames(A_.ours, 90, 160)
CA, CB = frames(A_.ref, 9, 16), frames(A_.ours, 9, 16)
n = min(len(RA), len(RB))
out = {"1_length": {"ref": len(RA), "ours": len(RB), "pass": abs(len(RA) - len(RB)) <= 2}}


# ---- 2 transitions
def series(R, C):
    G = grey(R); h = 6
    d1 = np.r_[0, np.abs(G[1:] - G[:-1]).mean((1, 2))]
    r = np.full(len(G), 9.0)
    for i in range(h, len(G) - h):
        D = np.abs(G[i + h] - G[i - h]).mean()
        if D > 3: r[i] = np.abs(G[i] - 0.5 * (G[i - h] + G[i + h])).mean() / D
    c = C.astype(np.float32) / 255; mx, mn = c.max(-1), c.min(-1)
    S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    H = np.vectorize(lambda a, b, d: colorsys.rgb_to_hsv(a, b, d)[0] * 360)(c[..., 0], c[..., 1], c[..., 2])
    P = (((H > 290) | (H < 10)) & (S > .25) & (mx > .35)).mean((1, 2))
    return d1, r, P


def find(sr, a, kind, rising=None):
    d1, r, P = sr
    if kind == "cut":
        for i in range(a - 3, a + 4):  # a fast move right after a cut lifts a centred median: compare with each side apart
            if d1[i] > 3 * max(np.median(d1[i - 15:i]), np.median(d1[i + 1:i + 16])) and d1[i] > 2 * max(d1[i - 1], d1[i + 1]): return i
    if kind == "dissolve":
        w = np.arange(a - 8, a + 9); hit = w[r[w] < 0.30]
        if len(hit): return int(round(hit.mean()))
    if kind == "flight":
        for i in range(a - 25, a + 26):
            if (P[i - 1] < .45 <= P[i]) if rising else (P[i - 1] >= .45 > P[i]): return i
    return None


sA, sB = series(RA[:n], CA[:n]), series(RB[:n], CB[:n])
T = [(g["a"], g["in"], "segment") for g in SEG[1:]]
T += [(int(f), k, "inner") for f, k in (x.split(":")[:2] for x in A_.inner.split(",") if x)]
rows = []
for a, kind, grp in sorted(T):
    rising = sA[2][a + 25] > sA[2][a - 25] if kind == "flight" else None  # direction over the whole search window
    fa, fb = find(sA, a, kind, rising), find(sB, a, kind, rising)
    row = {"f": a, "type": kind, "group": grp, "ref_at": fa, "ours_at": fb}
    if fa is None: row["result"] = "eye"
    else: row["result"] = "pass" if fb is not None and abs(fb - fa) <= 3 else "fail"
    rows.append(row)
out["2_transitions"] = {g: {k: sum(r["result"] == k and r["group"] == g for r in rows) for k in ("pass", "fail", "eye")}
                        for g in ("segment", "inner")}
out["2_transitions"]["rows"] = rows
SA, SB = frames(A_.ref, 72, 128), frames(A_.ours, 72, 128)
strip = Image.new("RGB", (72 * 11, 128 * 2 * len(rows) + 14 * len(rows)), "black"); dr = ImageDraw.Draw(strip)
for j, r in enumerate(rows):
    y = j * (256 + 14); dr.text((2, y), f"{r['f']} {r['type']} ({r['result']}) top: ours, bottom: reference", fill="white")
    for k, f in enumerate(range(r["f"] - 10, r["f"] + 11, 2)):
        if f < len(SB): strip.paste(Image.fromarray(SB[f]), (k * 72, y + 14))
        strip.paste(Image.fromarray(SA[f]), (k * 72, y + 14 + 128))
strip.save(A_.ours + ".strips.jpg", quality=85)

# ---- 3 colour per segment
sc = json.load(open(A_.ours + ".score.json"))
s3 = [{"id": g["id"], "dE": g["dE"], "pass": g["dE"] is not None and g["dE"] <= 15} for g in sc["segments"]]
out["3_segment_dE"] = {"passed": sum(r["pass"] for r in s3), "of": len(s3), "rows": s3}

# ---- 4 captions
if "4" not in skip and A_.cap_groups:
    tmp = tempfile.mkdtemp()
    if not A_.ref_caps or not os.path.exists(A_.ref_caps):
        A_.ref_caps = A_.ref_caps or os.path.join(tmp, "ref_caps.json")
        subprocess.run([sys.executable, str(HERE / "caption_ocr.py"), A_.ref, A_.ref_caps], check=True)
    oc = os.path.join(tmp, "ours_caps.json")
    subprocess.run([sys.executable, str(HERE / "caption_ocr.py"), A_.ours, oc], check=True)
    cr, co = json.load(open(A_.ref_caps)), json.load(open(oc))
    norm = lambda t: re.sub(r"[^a-z0-9 ]", "", t.lower()).strip()

    def seen(caps, text, f0):  # first frame within 8 f of f0 where the caption reads as this group (OCR noise on bright frames is ignored)
        hit = [f for f, t in caps["groups"] if abs(f - f0) <= 8 and difflib.SequenceMatcher(None, norm(t), norm(text)).ratio() >= .8]
        return min(hit) if hit else None
    G = json.load(open(A_.cap_groups))
    pairs = [(seen(cr, t, f), seen(co, t, f)) for t, f in G]
    pairs = [(fr, fo) for fr, fo in pairs if fr is not None]
    found = np.mean([fo is not None for fr, fo in pairs]); timed = np.mean([fo is not None and abs(fo - fr) <= 1 for fr, fo in pairs])
    dy = abs((co["centre_y"] or 0) - (cr["centre_y"] or 0))
    out["4_captions"] = {"groups_read_in_ref": len(pairs), "of": len(G), "found_in_ours": round(float(found), 3),
                         "within_1f": round(float(timed), 3), "centre_y_ref": cr["centre_y"], "centre_y_ours": co["centre_y"],
                         "pass": bool(found >= .95 and timed >= .95 and dy <= .02)}

# ---- 5 narration on our own audio track
if "5" not in skip:
    tmp = tempfile.mkdtemp(); wav = os.path.join(tmp, "ours16k.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", A_.ours, "-vn", "-ac", "1", "-ar", "16000", wav], check=True)
    subprocess.run(["mlx_whisper", wav, "--model", "mlx-community/whisper-large-v3-turbo", "--language", "en", "--word-timestamps", "True",
                    "--output-format", "json", "--output-dir", tmp, "--verbose", "False"], check=True, capture_output=True)
    NUM = dict(x.split(":") for x in A_.num.split(",") if x)
    nw = lambda w: (lambda x: NUM.get(x, x))(re.sub(r"[^a-z0-9]", "", w.lower()))
    R = json.load(open(A_.words)); d = json.load(open(os.path.join(tmp, "ours16k.json")))
    O = [{"w": w["word"].strip(), "s": w["start"]} for s in d["segments"] for w in s["words"]]
    sm = difflib.SequenceMatcher(a=[nw(w["w"]) for w in R], b=[nw(w["w"]) for w in O], autojunk=False)
    pairs = [(R[a + k], O[b + k]) for a, b, size in sm.get_matching_blocks() for k in range(size)]
    ok = sum(abs(r["s"] - o["s"]) * 30 <= 3 for r, o in pairs)
    out["5_narration"] = {"matched": len(pairs), "of": len(R), "within_3f": round(ok / len(R), 3), "pass": ok / len(R) >= .95}

# ---- 6 beat sheet
if A_.beats:
    beats = [(int(m[0]), m[1], m[2]) for m in re.findall(r"^\| (\d+) \| ([^|]+?) \| ([^|]+?) \|$", open(A_.beats).read(), re.M)]
    BA, BB = frames(A_.ref, 180, 320), frames(A_.ours, 180, 320)
    W, H = 180, 320
    sheet = Image.new("RGB", (W * 2 * 6, (H + 20) * ((len(beats) + 5) // 6)), "black"); d = ImageDraw.Draw(sheet)
    for i, (f, word, thing) in enumerate(beats):
        x, y = (i % 6) * 2 * W, (i // 6) * (H + 20)
        if f < len(BB): sheet.paste(Image.fromarray(BB[f]), (x, y))
        sheet.paste(Image.fromarray(BA[f]), (x + W, y))
        d.text((x + 4, y + H + 3), f"{f} {word}: {thing}"[:58], fill="white")
    sheet.save(A_.ours + ".beats.jpg", quality=85)
    out["6_beats"] = {"sheet": A_.ours + ".beats.jpg", "of": len(beats)}

# ---- 7 look, with the skill's own colour gate
sp = importlib.util.spec_from_file_location("cg", HERE.parent / "scripts/color_gate.py")  # the skill's colour gate
cg = importlib.util.module_from_spec(sp); sp.loader.exec_module(cg)
LA, LB = frames(A_.ref, 540, 960, 10), frames(A_.ours, 540, 960, 10)  # every 10th frame: LA[k] is frame 10k
tmpj = tempfile.mktemp(suffix=".png")


def gate(img):
    Image.fromarray(img).save(tmpj); m = cg.m(tmpj); return m["p50"], m["S50"]


s7 = []
for g in SEG:
    fr = range((g["a"] + 9) // 10, (min(g["b"], n) + 9) // 10)
    a_, b_ = np.array([gate(LA[k]) for k in fr]), np.array([gate(LB[k]) for k in fr])
    dl, ds = float(np.median(b_[:, 0]) - np.median(a_[:, 0])), float(np.median(b_[:, 1]) - np.median(a_[:, 1]))
    s7.append({"id": g["id"], "dp50": round(dl, 3), "dS50": round(ds, 3), "pass": abs(dl) <= .08 and abs(ds) <= .08})
out["7_look"] = {"passed": sum(r["pass"] for r in s7), "of": len(s7), "rows": s7}

json.dump(out, open(A_.ours + ".check.json", "w"), indent=1, default=lambda o: o.item() if hasattr(o, "item") else str(o))
for k, v in out.items():
    print(k, {kk: vv for kk, vv in v.items() if kk != "rows"} if isinstance(v, dict) else v)
for r in rows: print("  transition", r)
for r in s7: print("  look", r)
