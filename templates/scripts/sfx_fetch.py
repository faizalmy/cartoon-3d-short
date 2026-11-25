#!/usr/bin/env python3
"""Fetch the film's sound effects from Freesound, CC0 only (no attribution needed, commercial use OK).

For each sound id: search freesound.org with the CC0 licence filter, most-downloaded first, keep the first result
whose title has no banned word and whose length fits the window, download its HQ preview mp3 (128 kbps) to
assets/sfx/raw/<id>.mp3 and log it in assets/sfx/SOURCES.csv. Re-running skips ids already downloaded.
An id already in the shared sound library (sound_library.py, beside this script) is copied from there instead,
and every new download is added to the library. Library-only ids (sound_library.FETCH) work here too.

  python3 scripts/sfx_fetch.py            # all
  python3 scripts/sfx_fetch.py ui_tap     # one (delete its mp3 first to re-pick; add --skip N to take a later hit)
"""
import csv, html, pathlib, re, shutil, sys, time, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "assets" / "sfx" / "raw"
LOG = ROOT / "assets" / "sfx" / "SOURCES.csv"
UA = {"User-Agent": "Mozilla/5.0"}
BAN = re.compile(r"music|song|loop ?kit|beat|voice|vocal|speech|talk|scream|asmr|remix|synth pad|drone music|melod", re.I)

# id: (query, min s, max s)
Q = {
 "ui_tap": ("phone screen tap", 0.05, 1.0), "ui_send": ("message sent swoosh", 0.2, 2.0),
 "ui_error": ("ui error", 0.1, 1.5), "notif_buzz": ("phone vibrate", 0.3, 3.0),
 "notif_ding": ("notification ding", 0.1, 2.0), "keyboard_type": ("phone keyboard typing", 1.0, 12.0),
 "typing_fast": ("computer keyboard typing fast", 2.0, 20.0), "card_tap": ("card reader beep", 0.1, 2.0),
 "declined_beep": ("error beep buzzer", 0.2, 2.0), "approved_chime": ("payment success", 0.2, 2.5),
 "coin_clink": ("coin drop table", 0.2, 3.0), "coin_slide": ("coin slide counter", 0.2, 3.0),
 "glass_bang": ("knocking on glass door", 0.5, 6.0), "door_rattle": ("door handle rattle locked", 0.5, 6.0),
 "drawer_slide": ("drawer open", 0.4, 4.0), "tape_spin": ("tape machine reel", 2.0, 30.0),
 "power_down": ("power down", 0.5, 5.0), "power_up": ("power up electric", 0.5, 5.0),
 "relay_click": ("relay click", 0.05, 1.0), "switch_click": ("light switch", 0.05, 1.0),
 "glitch": ("digital glitch", 0.2, 3.0), "whoosh_soft": ("soft whoosh", 0.3, 2.5),
 "whoosh_big": ("whoosh transition", 0.6, 4.0), "pin_push": ("push pin cork board", 0.1, 2.0),
 "paper_shuffle": ("paper rustle", 0.3, 4.0), "cardboard_box": ("cardboard box", 0.3, 4.0),
 "stomach_growl": ("stomach growl", 0.5, 5.0), "alarm_clock": ("phone alarm", 1.0, 15.0),
 "footsteps": ("footsteps street", 2.0, 20.0), "stairs_thump": ("bump thump", 0.1, 1.5),
 "fire_crackle": ("fire crackling", 5.0, 120.0), "siren_far": ("distant siren", 3.0, 40.0),
 "sizzle": ("grill sizzle", 3.0, 60.0), "bite_chew": ("eating bite", 0.3, 5.0),
 "pen_scribble": ("pen writing paper", 0.5, 8.0), "crane_clank": ("metal clank", 0.3, 4.0),
 "plane_cabin": ("airplane cabin ambience", 10.0, 180.0), "phone_ring": ("phone ringing", 1.0, 15.0),
 "crowd_murmur": ("crowd murmur indoor", 10.0, 180.0),
 "amb_room_night": ("room tone night quiet", 10.0, 180.0), "amb_fridge": ("fridge hum", 5.0, 120.0),
 "amb_servers": ("server room", 10.0, 180.0), "amb_kebab": ("restaurant kitchen ambience", 10.0, 180.0),
 "amb_street_night": ("city street night ambience", 10.0, 180.0), "amb_airport": ("airport terminal ambience", 10.0, 180.0),
 "amb_hospital": ("hospital ambience", 10.0, 180.0), "amb_port": ("harbour port ambience", 10.0, 180.0),
 "amb_office": ("office ambience", 10.0, 180.0), "amb_train": ("train interior", 10.0, 180.0),
 "amb_space": ("space ambience dark", 10.0, 180.0), "amb_vault": ("basement room tone", 10.0, 180.0),
 "amb_morning_birds": ("morning birds city", 10.0, 180.0),
 "ui_send": ('swoosh short', 0.2, 1.5),
 "coin_slide": ('coin slide', 0.2, 3.0),
 "glass_bang": ('knock glass', 0.3, 6.0),
 "pin_push": ('thumbtack', 0.05, 2.0),
 "card_slap": ('card on table', 0.05, 2.0),
 "notif_ding": ('notification bell', 0.1, 2.0),
 "card_tap": ('short beep', 0.05, 1.0),
 "siren_far": ('ambulance siren distant', 3.0, 60.0),
 "plane_cabin": ('airplane cabin', 10.0, 180.0),
 "amb_airport": ('airport terminal', 10.0, 180.0),
 "amb_train": ('subway train interior', 10.0, 180.0),
 "crane_clank": ('metal clang', 0.3, 4.0),
 "drawer_slide": ('drawer', 0.3, 3.0),
 "amb_street_night": ('city night ambience', 10.0, 180.0),
 "crane_clank": ('heavy metal impact', 0.3, 4.0),
 "drawer_slide": ('drawer opening', 0.3, 3.0),
 "card_slap": ('slap table', 0.05, 1.5),
}

def search(q, page=1):
    url = "https://freesound.org/search/?" + urllib.parse.urlencode(
        {"q": q, "f": 'license:"Creative Commons 0"', "s": "Downloads (most first)", "page": page})
    h = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode()
    for m in re.finditer(r'data-sound-id="(\d+)"\s+data-username="([^"]+)".*?data-mp3="([^"]+)".*?data-title="([^"]*)"\s+'
                         r'data-duration="([\d.]+)"', h, re.S):
        yield {"sid": m[1], "user": m[2], "mp3": m[3].replace("-lq.mp3", "-hq.mp3"), "title": html.unescape(m[4]), "dur": float(m[5])}

def main():
    skip = int(sys.argv[sys.argv.index("--skip") + 1]) if "--skip" in sys.argv else 0
    want = [a for a in sys.argv[1:] if not a.startswith("--") and not a.isdigit()] or list(Q)
    rows = {r["id"]: r for r in csv.DictReader(open(LOG))} if LOG.exists() else {}
    RAW.mkdir(parents=True, exist_ok=True)
    try: import sound_library as L  # the shared library: reuse what an earlier film fetched, add what this one fetches
    except ImportError: L = None
    for k in want:
        out = RAW / f"{k}.mp3"
        if out.exists(): continue
        hit = L and skip == 0 and L.get(k)
        if hit:
            shutil.copyfile(L.LIB / hit["file"], out)
            rows[k] = {"id": k, "file": out.name, "title": hit["title"], "author": hit["author"], "dur_s": hit["dur_s"],
                       "license": hit["license"], "url": hit["url"]}
            print(f"{k:18s} from the library  {hit['title'][:60]}"); continue
        q, lo, hi = (L.ALLQ if L else Q)[k]
        hits = [r for r in search(q) if lo <= r["dur"] <= hi and not BAN.search(r["title"])]
        if len(hits) <= skip: print(f"{k}: NO HIT for '{q}'"); continue
        r = hits[skip]
        out.write_bytes(urllib.request.urlopen(urllib.request.Request(r["mp3"], headers=UA), timeout=60).read())
        rows[k] = {"id": k, "file": out.name, "title": r["title"], "author": r["user"], "dur_s": r["dur"], "license": "CC0",
                   "url": f"https://freesound.org/people/{r['user']}/sounds/{r['sid']}/"}
        print(f"{k:18s} {r['dur']:6.1f}s  {r['title'][:60]}  ({r['user']})")
        if L: L.put(out, rows[k], ROOT.name)
        time.sleep(1.0)  # be polite to freesound
    with open(LOG, "w", newline="") as fh:
        w = csv.DictWriter(fh, ["id", "file", "title", "author", "dur_s", "license", "url"]); w.writeheader()
        for k in sorted(rows): w.writerow(rows[k])

if __name__ == "__main__":
    main()
