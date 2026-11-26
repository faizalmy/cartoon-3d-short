#!/usr/bin/env python3
"""360 outline and gap check for toon3d characters (2026-11-26).

Renders ?p=spin of the test sheet twice per character (ink hulls pure green; every part one flat colour) at 24 yaws x 3
camera heights and measures every edge:
  bare   an edge of a part with no ink line beside it (outer silhouette, or where one part crosses another)
  thin   an edge whose ink line is under 45 % of the character's usual width
  gap    a thin sliver of background inside the figure (two parts that should meet but do not)
Parts filled with the line colour (ink limbs, hands, shoes) carry no outline on purpose and are skipped.

usage (from the engine folder; needs numpy, scipy, pillow):
  python3 scripts/spin_check.py out/spin builds hair cuts hatcuts hats outfits roles faces    # every piece
  python3 scripts/spin_check.py out/spin hats:2,5 hair:0                         # picked rows of a set
Writes <out>/<set>-<i>-<name>.json, a marked picture of the worst cells (<...>.png: red = bare, yellow = thin, blue = gap)
and prints one line per character. Standing pose only. It finds candidates: look at the picture before calling one a fault.
"""
import json, os, re, subprocess, sys, tempfile, threading
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

K, COLS, ROWS, PITCH = 1.5, 12, 6, [-12, 6, 32]
CW, CH = int(360 * K), int(560 * K)
HERE = os.path.dirname(os.path.abspath(__file__)); ENG = os.path.dirname(HERE)
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
SETN = {"builds": 4, "hair": 9, "cuts": 10, "hatcuts": 5, "hats": 16, "outfits": 11, "roles": 16, "faces": 18}


def chrome(query, shot):
    url = f"file://{ENG}/out/toon3d/index.html?p=spin&{query}"
    a = [CHROME, "--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--allow-file-access-from-files",
         f"--user-data-dir={tempfile.gettempdir()}/toon3d-spin-chrome-{threading.get_ident()}", "--virtual-time-budget=60000"]
    a += [f"--window-size={CW * COLS},{CH * ROWS}", f"--screenshot={shot}", "--dump-dom", url]
    for _ in range(2):  # a busy machine can stall one headless Chrome: try once more before giving up on the character
        try: return subprocess.run(a, capture_output=True, text=True, timeout=600).stdout
        except subprocess.TimeoutExpired: pass
    return ""


def analyse(G, I, parts):
    """G, I: one cell of the green-ink pass and the part pass (uint8 RGB). parts: [(name, is_ink)] by part index."""
    key = np.array([255, 0, 255]); Gi, Ii = G.astype(int), I.astype(int)
    fig = np.abs(Ii - key).sum(2) > 40                                   # the fill silhouette (no hulls)
    green = (Gi[..., 1] > 150) & (Gi[..., 0] < 110) & (Gi[..., 2] < 110)
    q = np.rint((Ii - 40) / 50).astype(int); ok = (np.abs(Ii - (q * 50 + 40)).max(2) <= 8) & (q.min(2) >= 0) & (q.max(2) <= 4) & fig
    lab = np.where(ok, q[..., 0] + 5 * q[..., 1] + 25 * q[..., 2], -1); lab[lab >= len(parts)] = -1
    lab[ndi.minimum_filter(lab, 3) != ndi.maximum_filter(lab, 3)] = -1   # drop the blended edge pixels: a blend of two part colours can land on a third
    ink = np.array([p[1] for p in parts] + [False])
    green |= ndi.binary_dilation(ink[lab] & (lab >= 0), iterations=2)     # a part filled with the line colour is a line too (limbs, the hair's edge ribbon)
    gd = ndi.distance_transform_edt(green)                               # half-width of the ink at its ridge
    width = ndi.maximum_filter(gd, size=17)                              # ... as seen from an edge pixel
    far = ndi.distance_transform_edt(~green)                             # distance to the nearest ink
    edges = []                                                           # (mask of edge pixels of part a against b, a, b); b = -2 is the background
    S = 5
    for dy, dx in [(-S, 0), (S, 0), (0, -S), (0, S)]:
        nb = np.roll(lab, (dy, dx), (0, 1)); nfig = np.roll(fig, (dy, dx), (0, 1))
        edges.append(((lab >= 0) & ~nfig, None))
        edges.append(((lab >= 0) & (nb >= 0) & (nb != lab), nb))
    outer = np.zeros(lab.shape, bool); inner = np.zeros(lab.shape, bool); other = np.full(lab.shape, -1)
    for m, nb in edges:
        if nb is None: outer |= m
        else: inner |= m; other = np.where(m, nb, other)
    outer &= ~ink[lab]; inner &= ~(ink[lab] | ink[other])               # an ink-filled part is its own line
    edge = outer | inner
    usual = np.median(width[outer]) if outer.sum() > 50 else 0
    bare = edge & (far > 5.5); thin = edge & ~bare & (width < 0.45 * usual) if usual else np.zeros_like(edge)
    F = np.abs(Gi - key).sum(2) > 80
    gap = ndi.binary_closing(np.pad(F, 8), structure=ndi.generate_binary_structure(2, 1), iterations=4)[8:-8, 8:-8] & ~F
    lb, n = ndi.label(gap); sz = ndi.sum(gap, lb, range(1, n + 1)) if n else []
    near = ndi.maximum_filter(np.where((lab >= 0) & ~ink[lab], 1, 0), size=13)   # a fill that is not ink within 6 px
    gap = np.isin(lb, [i + 1 for i, s in enumerate(sz) if s >= 8]) & ndi.binary_dilation(gap & (near > 0), iterations=40, mask=gap)  # a slit between two ink limbs is by design
    who = {}
    for kind, m in (("bare", bare), ("thin", thin)):
        for a, b in zip(lab[m], np.where(outer[m], -2, other[m])):
            k2 = f"{kind} {parts[a][0]} | {'background' if b == -2 else parts[b][0]}"; who[k2] = who.get(k2, 0) + 1
    return bare, thin, gap, who, float(usual)


def run(job):
    st, i, out = job
    tmp = f"{out}/{st}-{i:02d}"; im = []
    for m in (1, 2):
        f = f"{tmp}.m{m}.png"; keep = os.environ.get("SPIN_KEEP")  # SPIN_KEEP=1 keeps the two renders and reuses them (to re-measure without re-rendering)
        t = open(f + ".txt").read() if keep and os.path.exists(f + ".txt") else chrome(f"set={st}&i={i}&m={m}&k={K}", f); title = re.search(r"<title>([^<]*)", t)
        if not title or not os.path.exists(f): return f"{st}:{i} pass {m} failed (no title or no screenshot)"
        im.append(np.asarray(Image.open(f).convert("RGB")))
        if keep: open(f + ".txt", "w").write(title.group(0))
        else: os.remove(f)
    name, *raw = title.group(1).split("|"); parts = [(f"{n}:{r.split('=')[1]}", ":ink:" in r) for n, r in enumerate(raw)]
    stem = f"{tmp}-{re.sub('[^a-z0-9]+', '-', name.lower())}"
    cells, tot = [], {}
    for n in range(72):
        r, c = n // 12, n % 12; sl = np.s_[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW]
        bare, thin, gap, who, usual = analyse(im[0][sl], im[1][sl], parts)
        for k2, v in who.items(): tot[k2] = tot.get(k2, 0) + v
        cells.append(dict(yaw=(n % 24) * 15, pitch=PITCH[n // 24], bare=int(bare.sum()), thin=int(thin.sum()), gap=int(gap.sum()), usual=round(usual, 1), who=who, n=n, marks=(bare, thin, gap)))
    worst = sorted(cells, key=lambda c: -(c["bare"] + c["gap"] + 0.3 * c["thin"]))[:8]
    sheet = Image.new("RGB", (CW * 8, CH))
    for j, c in enumerate(worst):
        r, cc = c["n"] // 12, c["n"] % 12; a = im[0][r * CH:(r + 1) * CH, cc * CW:(cc + 1) * CW].copy()
        for m, col in zip(c["marks"], [(255, 0, 0), (255, 230, 0), (0, 90, 255)]): a[ndi.binary_dilation(m, iterations=2)] = col
        sheet.paste(Image.fromarray(a), (j * CW, 0))
    sheet.save(f"{stem}.png")
    for c in cells: del c["marks"], c["n"]
    json.dump(dict(name=name, set=st, i=i, parts=[p[0] for p in parts], total=tot, cells=cells, worst=[(c["yaw"], c["pitch"]) for c in worst]), open(f"{stem}.json", "w"), indent=1)
    s = lambda k2: sum(c[k2] for c in cells)
    top = ", ".join(f"{k2} {v}" for k2, v in sorted(tot.items(), key=lambda x: -x[1])[:4])
    return f"{st}:{i:02d} {name:22s} bare {s('bare'):6d} thin {s('thin'):6d} gap {s('gap'):6d} line {np.median([c['usual'] for c in cells]):.1f} px | {top}"


if __name__ == "__main__":
    if len(sys.argv) < 3: sys.exit(__doc__)
    out = os.path.abspath(sys.argv[1]); os.makedirs(out, exist_ok=True); os.makedirs(f"{ENG}/out/toon3d", exist_ok=True)
    open(f"{ENG}/out/toon3d/index.html", "w").write('<html><body style="margin:0"><script src="sheet.js"></script></body></html>')
    subprocess.run([f"{ENG}/node_modules/.bin/esbuild", f"{HERE}/toon3dsheet.ts", "--bundle", "--format=iife", f"--outfile={ENG}/out/toon3d/sheet.js", "--log-level=error"], check=True)
    jobs = []
    for a in sys.argv[2:]:
        st, _, pick = a.partition(":")
        for i in ([int(x) for x in pick.split(",")] if pick else range(SETN[st])): jobs.append((st, i, out))
    # 4 at a time, one Chrome profile per worker thread
    with ThreadPoolExecutor(4) as ex:
        for line in ex.map(run, jobs): print(line, flush=True)
