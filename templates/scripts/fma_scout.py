"""Scout Free Music Archive for little-used CC0 / CC BY tracks (no NC / ND / SA).
Writes assets/music/fma_candidates.json sorted by plays (fewest first)."""
import re, json, html, sys, urllib.request, concurrent.futures as cf
from pathlib import Path
UA = {"User-Agent": "Mozilla/5.0"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read().decode("utf8", "replace")
TERMS = sys.argv[1:] or ["quirky", "funny", "comedy", "cartoon", "pizzicato", "ukulele", "whimsical", "playful",
                         "sneaky", "mischief", "bouncy", "cheerful", "silly", "goofy", "kitchen", "chase", "calm acoustic"]
tracks = {}
for t in TERMS:
    for pg in (1, 2, 3):
        try: s = get(f"https://freemusicarchive.org/search/?quicksearch={urllib.parse.quote(t)}&pageSize=20&page={pg}")
        except Exception: break
        for m in re.findall(r"data-track-info='([^']+)'", s):
            d = json.loads(html.unescape(m)); tracks.setdefault(d["url"], d | {"term": t})
num = lambda x: float(x[:-1]) * {"K": 1e3, "M": 1e6}[x[-1]] if x[-1] in "KM" else float(x)
def info(d):
    try: s = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", get(d["url"])))
    except Exception: return None
    lic = re.search(r"is licensed under an? (.+?) License", s); pl = re.search(r"Plays ([\d.]+[KM]?)", s)
    dur = re.search(r"\b(\d{1,2}:\d\d)\b", s); gen = re.findall(r"genre/([A-Za-z_-]+)/", get(d["url"]))
    return d | {"license": lic and lic.group(1), "plays": pl and num(pl.group(1)), "dur": dur and dur.group(1), "genres": sorted(set(gen))[:6]}
with cf.ThreadPoolExecutor(8) as ex: rows = [r for r in ex.map(info, tracks.values()) if r]
ok = lambda l: l and ("CC0" in l or re.fullmatch(r"Attribution [\d.]+ International|Attribution [\d.]+.*", l)) and not re.search(r"NonCommercial|NoDerivatives|ShareAlike", l)
rows = sorted([r for r in rows if ok(r["license"])], key=lambda r: r["plays"] or 0)
out = Path(__file__).resolve().parent.parent / "assets/music/fma_candidates.json"
out.write_text(json.dumps(rows, indent=1)); print(len(tracks), "found,", len(rows), "usable ->", out)
for r in rows: print(f'{int(r["plays"] or 0):>7} {r["dur"]} {r["artistName"][:22]:22} {r["title"][:40]:40} {r["license"][:22]:22} {r["term"]} {",".join(r["genres"])}')
