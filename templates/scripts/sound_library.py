#!/usr/bin/env python3
"""The shared sound library: CC0 sound effects by tag and little-played CC BY / CC0 music by mood, reused across films.
Built 2026-11-24 from CB's V1.2 idea (a ready sound pack with credits). Lives outside any project:

  ~/Sites/freelance/youtube/_sound-library/      (override with SOUND_LIB=...)
    sfx/<tag>/<id>.mp3        Freesound CC0 (HQ preview mp3)
    music/<mood>/<title>.mp3  Free Music Archive, CC BY 4.0 or CC0 only, never Kevin MacLeod (too common)
    index.csv                 one row per file: kind, tag, id, title, author, licence, url, length, loudness, note
    CREDITS.txt               rebuilt from index.csv on every change; paste the music lines into a video description

  python3 sound_library.py import <project> ...        copy a project's fetched sfx and FMA music in
  python3 sound_library.py fetch [id ...]             fetch ids from Freesound into the library (all of FETCH if none)
  python3 sound_library.py music <mood> <candidates.json> <title> ...   stream FMA tracks found by fma_scout.py
  python3 sound_library.py credits                     rebuild CREDITS.txt (and fill missing loudness)

sfx_fetch.py looks here first: an id already in the library is copied into the project instead of searched again,
and every new download is added to the library.
"""
import csv, json, os, pathlib, re, shutil, subprocess, sys, time, urllib.request
import numpy as np
from sfx_fetch import BAN, Q, UA, search

LIB = pathlib.Path(os.environ.get("SOUND_LIB", pathlib.Path.home() / "Sites/freelance/youtube/_sound-library"))
INDEX = LIB / "index.csv"
COLS = ["file", "kind", "tag", "id", "title", "author", "license", "url", "dur_s", "rms_db", "peak100_db", "from", "note"]

TAGS = [  # first match wins
 ("ambience", r"^amb_|crickets|crowd_murmur|plane_cabin|fire_crackle|kids_playing"),
 ("whoosh", r"whoosh|swish"),
 ("footsteps", r"footsteps|steps|stairs|tiptoe"),
 ("crowd", r"crowd|laugh|cheer|applause"),
 ("water", r"water|splash|spray|drip|pour|bubble|sprinkler|slurp|ice_"),
 ("doors", r"door|drawer|vault|gate|knock|glass_bang"),
 ("animals", r"chicken|bird|dog_|cat_|duck|cow|tweet|seagull"),
 ("cartoon", r"boing|poof|pop|slide_whistle|trombone|squeak|zip|dizzy|honk"),
 ("money", r"coin|cash|money"),
 ("paper", r"paper|newspaper|cardboard|pen_|pin_|stamp|card_slap|leaf"),
 ("vehicles", r"car_|horn|bike|engine|brake|siren|mower|train"),
 ("food", r"bite|chew|coffee|sip|gulp|stomach|crunch|fizz|sizzle"),
 ("impacts", r"thud|slam|slap|bonk|punch|hit|crash|break|clank|sack|jackhammer|bucket"),
 ("ui-tech", r"ui_|notif|glitch|approved|declined|card_tap|keyboard|typing|phone|alarm|camera|relay|switch|power_|tape|static|radio|printer|clock|ding"),
]
tag_of = lambda i: next((t for t, rx in TAGS if re.search(rx, i)), "misc")

# ids the library fetches beyond sfx_fetch.Q: (query, min s, max s); gags first, then one bed per common place
FETCH = {
 "cork_pop": ("cork pop", 0.05, 2.0), "bubble_pop": ("bubble pop", 0.05, 1.5), "squeak_toy": ("squeaky toy", 0.1, 2.0),
 "cartoon_zip": ("cartoon zip", 0.1, 2.0), "bonk": ("bonk", 0.05, 1.5), "bike_honk": ("bicycle horn", 0.1, 2.0),
 "tiptoe": ("tiptoe footsteps", 0.5, 8.0), "gulp": ("gulp swallow", 0.2, 2.0), "crunch_bite": ("crunch apple bite", 0.2, 3.0),
 "fizz_can": ("soda can open", 0.3, 3.0), "punch_hit": ("punch impact", 0.05, 1.5), "wood_hit": ("wood hit", 0.05, 2.0),
 "metal_hit": ("metal hit", 0.1, 3.0), "glass_break": ("glass break", 0.3, 4.0), "crash_big": ("crash", 0.5, 5.0),
 "bucket_kick": ("metal bucket", 0.2, 3.0), "water_splash": ("splash", 0.3, 4.0), "water_spray": ("water spray hose", 1.0, 15.0),
 "sprinkler": ("sprinkler", 2.0, 30.0), "water_drip": ("water drip", 1.0, 15.0), "water_pour": ("pour water glass", 1.0, 10.0),
 "bubbles": ("bubbles underwater", 1.0, 15.0), "ice_crack": ("ice crack", 0.2, 5.0), "door_creak": ("door creak", 0.5, 5.0),
 "door_knock": ("knock door", 0.3, 4.0), "door_open_close": ("door open close", 0.5, 5.0), "gate_latch": ("gate latch", 0.2, 3.0),
 "dog_bark": ("dog bark", 0.2, 3.0), "cat_meow": ("cat meow", 0.2, 3.0), "duck_quack": ("duck quack", 0.2, 3.0),
 "cow_moo": ("cow moo", 0.5, 5.0), "seagull": ("seagull", 0.5, 8.0), "car_pass": ("car pass by", 2.0, 12.0),
 "engine_start": ("car engine start", 1.0, 10.0), "brakes_screech": ("car brakes screech", 0.5, 5.0),
 "bike_bell": ("bicycle bell", 0.1, 3.0), "lawn_mower": ("lawn mower", 3.0, 40.0), "applause": ("applause", 2.0, 20.0),
 "crowd_gasp": ("crowd gasp", 0.5, 5.0), "kids_playing": ("children playing", 5.0, 120.0), "whoosh_swish": ("swish", 0.1, 1.5),
 "coins_jingle": ("coins jingle", 0.5, 5.0), "clock_tick": ("clock ticking", 2.0, 30.0), "tv_static": ("tv static", 1.0, 10.0),
 "radio_tune": ("radio tuning", 1.0, 10.0), "printer": ("printer", 2.0, 20.0),
 "amb_suburb_day": ("suburb ambience birds", 10.0, 180.0), "amb_park": ("park ambience", 10.0, 180.0),
 "amb_rain": ("rain", 10.0, 180.0), "amb_wind": ("wind", 10.0, 180.0), "amb_beach": ("beach waves", 10.0, 180.0),
 "amb_forest": ("forest ambience", 10.0, 180.0), "amb_market": ("market ambience", 10.0, 180.0),
 "amb_classroom": ("classroom ambience", 10.0, 180.0), "amb_shop": ("supermarket ambience", 10.0, 180.0),
 "amb_kitchen_home": ("kitchen ambience", 10.0, 180.0), "amb_traffic_day": ("city traffic day", 10.0, 180.0),
 "amb_restaurant": ("restaurant ambience", 10.0, 180.0),
 # found on Freesound for a 2026-11-24 test (two exact queries found nothing: broaden the words, such as "timer click" or a plain hall bed)
 "paint_roller": ("paint roller", 1.0, 10.0), "wall_crack": ("concrete crack", 0.3, 6.0),
 "knitting": ("knitting needles", 1.0, 30.0), "truck_engine": ("truck engine idle", 2.0, 30.0),
}
ALLQ = {**Q, **FETCH}


def rows():
    rs = list(csv.DictReader(open(INDEX))) if INDEX.exists() else []
    for r in rs:  # some rows were written as "<id>.mp3" without their "<kind>/<tag>/" folder; read them where the file is
        if "/" not in r["file"] and (LIB / r["kind"] / r["tag"] / r["file"]).exists():
            r["file"] = f'{r["kind"]}/{r["tag"]}/{r["file"]}'
    return rs


def save(rs):
    LIB.mkdir(parents=True, exist_ok=True)
    rs.sort(key=lambda r: (r["kind"], r["tag"], r["id"]))
    with open(INDEX, "w", newline="") as fh:
        w = csv.DictWriter(fh, COLS); w.writeheader(); w.writerows(rs)
    credits(rs)


def loud(path):
    """whole-file RMS and loudest-100 ms RMS, dBFS (mono 48 kHz)"""
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "48000", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, np.float32).astype(np.float64)
    w = 4800
    c = np.concatenate([[0.0], np.cumsum(x ** 2)])  # running sum: a 100 ms window over a 3-minute bed in one pass
    p = np.sqrt(((c[w:] - c[:-w]) / w).max()) if len(x) > w else np.sqrt(np.mean(x ** 2))
    return f"{20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12):.1f}", f"{20 * np.log10(p + 1e-12):.1f}", f"{len(x) / 48000:.1f}"


PLACE = re.compile(r"\s*\b" + "isra" + "el" + r"\b", re.I)  # spelled in pieces so the word itself is not in this file
assert PLACE.sub("", "Street - " + "Isra" + "el suburbs") == "Street - suburbs"

def add(rs, src, kind, tag, id_, meta):
    """copy src into the library unless that source url is already there; returns the row"""
    for r in rs:
        if r["url"] == meta["url"]: return r
    if any(r["kind"] == kind and r["id"] == id_ for r in rs): id_ += "_b"  # same id, a different recording
    meta = meta | {"title": PLACE.sub("", meta["title"])}  # Faizal's banned place word never lands in a file on this Mac
    dest = LIB / ("sfx" if kind == "sfx" else "music") / tag / (f"{id_}.mp3" if kind == "sfx" else f"{meta['title']}.mp3")
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dest)
    rms, pk, dur = loud(dest)
    r = {"file": str(dest.relative_to(LIB)), "kind": kind, "tag": tag, "id": id_, "dur_s": dur, "rms_db": rms, "peak100_db": pk, **meta}
    rs.append({c: r.get(c, "") for c in COLS})
    print(f"  + {r['file']}  {r['title'][:50]}")
    return rs[-1]


def get(id_):
    """the library row for a sound id, or None (used by sfx_fetch.py)"""
    return next((r for r in rows() if r["kind"] == "sfx" and r["id"] == id_), None)


def put(path, meta, project=""):
    """add a freshly fetched project sound to the library (used by sfx_fetch.py)"""
    rs = rows(); add(rs, path, "sfx", tag_of(meta["id"]), meta["id"], {**meta, "from": project}); save(rs)


MOODS = {  # existing FMA tracks, sorted by ear from their titles and one listen in the films they scored
 "sneaky": ["Just Snooping Around", "On The Prowl", "Mischief Maker", "Squirrelling"],
 "upbeat": ["Busy Bees", "Playful Upbeat Times", "Toys On the Run", "On the Loose", "Rickety Roadster", "Crazy Town", "Spring Trip"],
 "quirky": ["Quirky Moments", "Plucky Comedy", "Lucky Go Lightly", "Day to Day", "Thought Bubbles"],
 "calm": ["Acoustic Music", "Cloud Nine", "Morning Routine"],
}
mood_of = lambda t: next((m for m, ts in MOODS.items() if t in ts), "misc")
okLic = lambda l: l and ("CC0" in l or l.startswith("Attribution")) and not re.search(r"NonCommercial|NoDerivatives|ShareAlike", l)


def music_meta(c, mood, note=""):
    return {"title": c["title"], "author": c["artistName"], "license": c["license"], "url": c["url"], "tag": mood,
            "note": note or f"FMA plays {int(c.get('plays') or 0)} when picked"}


def cmd_import(projects):
    rs = rows()
    for p in map(pathlib.Path, projects):
        print(p.name)
        src = p / "assets/sfx/SOURCES.csv"
        for s in (csv.DictReader(open(src)) if src.exists() else []):
            f = p / "assets/sfx/raw" / s["file"]
            if f.exists():
                add(rs, f, "sfx", tag_of(s["id"]), s["id"], {k: s[k] for k in ("title", "author", "license", "url")} | {"from": p.name})
        cj = p / "assets/music/fma_candidates.json"
        cands = {c["title"]: c for c in json.load(open(cj))} if cj.exists() else {}
        for d in ("assets/music/fma", "assets/music/raw"):
            for f in sorted((p / d).glob("*.mp3")) if (p / d).exists() else []:
                c = cands.get(f.stem)
                if not c or "MacLeod" in c["artistName"] or not okLic(c["license"]): continue  # unknown source or too common
                m = music_meta(c, mood_of(f.stem)); add(rs, f, "music", m.pop("tag"), f.stem, m | {"from": p.name})
    save(rs)


def cmd_fetch(ids):
    rs, tmp = rows(), LIB / ".tmp.mp3"
    for k in ids or list(FETCH):
        if any(r["kind"] == "sfx" and r["id"] == k for r in rs): continue
        q, lo, hi = ALLQ[k]
        try:
            hit = next((r for r in search(q) if lo <= r["dur"] <= hi and not BAN.search(r["title"])), None)
            if not hit: print(f"  {k}: NO HIT for '{q}'"); continue
            tmp.write_bytes(urllib.request.urlopen(urllib.request.Request(hit["mp3"], headers=UA), timeout=60).read())
        except OSError as e:  # a timeout on one sound skips it; re-running fetches only what is missing
            print(f"  {k}: network error ({e}), skipped"); time.sleep(5); continue
        url = f"https://freesound.org/people/{hit['user']}/sounds/{hit['sid']}/"
        add(rs, tmp, "sfx", tag_of(k), k, {"title": hit["title"], "author": hit["user"], "license": "CC0", "url": url, "from": "library fetch"})
        save(rs); time.sleep(1.0)  # saved per sound so an interrupted run keeps what it got; be polite to freesound
    tmp.unlink(missing_ok=True); save(rs)


def cmd_music(mood, cand_json, titles):
    rs, tmp = rows(), LIB / ".tmp.mp3"
    cands = {c["title"]: c for c in json.load(open(cand_json))}
    for t in titles:
        c = cands[t]
        assert okLic(c["license"]) and "MacLeod" not in c["artistName"], f"{t}: licence {c['license']} / {c['artistName']}"
        stream = f"https://freemusicarchive.org/track/{c['handle']}/stream/"  # the download link needs a login, the stream does not
        tmp.write_bytes(urllib.request.urlopen(urllib.request.Request(stream, headers=UA), timeout=120).read())
        m = music_meta(c, mood, f"FMA plays {int(c.get('plays') or 0)}, term '{c.get('term')}'; not yet used in a film")
        add(rs, tmp, "music", m.pop("tag"), t, m | {"from": "fma_scout"})
    tmp.unlink(missing_ok=True); save(rs)


def credits(rs=None):
    rs = rs if rs is not None else rows()
    music = [r for r in rs if r["kind"] == "music"]
    lines = ["Sound library credits (rebuilt from index.csv; do not edit by hand)", "",
             "MUSIC (needs credit in the video description when used; paste the track's line)", ""]
    for r in music:
        lic = "CC0" if "CC0" in r["license"] else "Creative Commons Attribution 4.0: https://creativecommons.org/licenses/by/4.0/"
        lines.append(f'"{r["title"]}" by {r["author"]}, licensed under {lic}  {r["url"]}  [{r["tag"]}]')
    lines += ["", "SOUND EFFECTS (Freesound, CC0: no credit needed; listed for the record)", ""]
    lines += [f'{r["file"]}: "{r["title"]}" by {r["author"]}, {r["license"]}  {r["url"]}' for r in rs if r["kind"] == "sfx"]
    (LIB / "CREDITS.txt").write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    {"import": lambda: cmd_import(a[1:]), "fetch": lambda: cmd_fetch(a[1:]),
     "music": lambda: cmd_music(a[1], a[2], a[3:]), "credits": lambda: credits()}[a[0]]()
