#!/usr/bin/env python3
"""Music bed + SFX + voice -> out/audio/{music.wav, sfx.wav, mix.wav}

Built to the Ricks Clips measurements (skill report 2026-11-14-ricksclips-music-sfx.md):
- Music: assets/music/plan.json, one track per stretch of scenes, starting at the scene start from the voice timeline
  (so it follows a re-cut), 1.5 s equal-power crossfades, looped if short. It sits MUSIC_UNDER dB under the voice's
  speaking level, no ducking, and swells OUTRO_DB over the last 3 s.
- SFX: out/audio/cues.json [{f, id, gain_db, dur?}]; soft whooshes are dropped (DROP, no whooshes on cuts).
  Ambience beds (id amb_*, with dur) loop under each place at AMB_UNDER dB under the voice ("Sound every action",
  2026-11-24; the old rule dropped them). One-shots
  start at their attack, are capped at 2.5 s and matched on their loudest 100 ms to HIT_UNDER dB under the voice
  (+ gain_db + 10, so gain -6 is 4 dB louder than -14 is 4 dB quieter); short object loops (dur set) likewise.
- Mix loudness-normalised to -14 LUFS, true peak -1 dB (ffmpeg loudnorm, two pass, linear).

  python3 scripts/sfx_mix.py [cues=out/audio/cues.json] [voice=public/voice.wav]
"""
import json, pathlib, subprocess, sys, numpy as np, soundfile as sf
ROOT = pathlib.Path(__file__).resolve().parent.parent
SR, FPS = 48000, 30
MUSIC_UNDER, HIT_UNDER, AMB_UNDER, HIT_MAX, XF, OUTRO_DB = 20.0, 14.0, 26.0, 2.5, 1.5, 6.0
DROP = lambda i: i == "whoosh_soft"
cues_p = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "out/audio/cues.json")
voice_p = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "public/voice.wav")
OUT = ROOT / "out/audio"; OUT.mkdir(parents=True, exist_ok=True)
db = lambda x: 10 ** (x / 20)
rms = lambda x: np.sqrt(np.mean(x ** 2)) + 1e-12

def decode(path):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32).astype(np.float64)

def fade(x, fin, fout):
    a, b = min(len(x), int(fin * SR)), min(len(x), int(fout * SR))
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b)
    return x

def loop(x, n, xf=1.0):
    """loop x to n samples with equal-power crossfades"""
    k = min(int(xf * SR), len(x) // 3)
    out = x[:n].copy()
    while len(out) < n:
        w = np.linspace(0, np.pi / 2, k)
        out = np.concatenate([out[:len(out) - k], out[len(out) - k:] * np.cos(w) + x[:k] * np.sin(w), x[k:]])
    return out[:n]

voice, sr = sf.read(voice_p)
assert sr == SR and voice.ndim == 1
N = len(voice)
hop = SR // 10
blocks = np.array([rms(voice[i:i + hop]) for i in range(0, N - hop, hop)])
v_talk = 20 * np.log10(rms(blocks[blocks > blocks.max() * db(-30)]))  # the voice's speaking level, dBFS RMS
print(f"voice speaking level {v_talk:.1f} dBFS")

# ---------------------------------------------------------------- music
plan = json.load(open(ROOT / "assets/music/plan.json"))
import re  # plan "from" = a cut key in cuts.ts (follows a re-cut)
CUTS_TS = ROOT / "src/videos/bank/scenes/cuts.ts"  # the owners engine has no cuts.ts: music plan "from" may be a frame number
CUTA = {k: int(a) for k, a in re.findall(r"(L\d+): \{ a: (\d+)", CUTS_TS.read_text())} if CUTS_TS.exists() else {}
start_f = lambda s: int(s) if str(s).isdigit() else CUTA[s]
music = np.zeros(N)
secs = [(start_f(p["from"]), p) for p in plan]
for k, (f0, p) in enumerate(secs):
    a = int(f0 / FPS * SR) - (int(XF * SR / 2) if k else 0)
    b = N if k == len(secs) - 1 else int(secs[k + 1][0] / FPS * SR) + int(XF * SR / 2)
    x = decode(ROOT / "assets/music/raw" / p["file"])[int(p.get("offset", 0) * SR):]
    x = loop(x, b - a, 2.0)
    x *= db(v_talk - MUSIC_UNDER + p.get("gain_db", 0)) / rms(x)
    w = np.linspace(0, np.pi / 2, int(XF * SR))
    if k: x[:len(w)] *= np.sin(w)
    if k < len(secs) - 1: x[-len(w):] *= np.cos(w)
    music[a:b] += x
n3 = 3 * SR
music[-n3:] *= db(np.linspace(0, OUTRO_DB, n3))  # outro swell
music = fade(music, 0.0, 1.0)

# ---------------------------------------------------------------- sfx
sfx = np.zeros(N)
cues = [c for c in json.load(open(cues_p)) if not DROP(c["id"])]
cache = {}
for c in cues:
    if c["id"] not in cache: cache[c["id"]] = decode(ROOT / "assets/sfx/raw" / f"{c['id']}.mp3")
    x = cache[c["id"]].copy()
    i = int(round(c["f"] / FPS * SR))
    if i >= N: continue
    if "dur" in c:  # an object loop (typing, pen, tape, footsteps, sizzle)
        amb = c["id"].startswith("amb_")
        x = fade(loop(x, int(c["dur"] / FPS * SR), 2.0 if amb else 1.0), 0.6 if amb else 0.1, 0.8 if amb else 0.3)
        if amb:  # a bed sits by its RMS, not its loudest moment, and skips the one-shot level rule below
            x *= db(v_talk - AMB_UNDER + c.get("gain_db", 0)) / rms(x)
            j = min(N, i + len(x)); sfx[i:j] += x[: j - i]; continue
        loud = rms(x)
    else:  # one-shot: start at its attack (10 ms pre-roll) so it lands on the cue frame
        a = np.abs(x); x = x[max(0, int(np.argmax(a > 0.1 * a.max())) - SR // 100):][: int(HIT_MAX * SR)]
        w = SR // 10
        loud = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, "valid").max()) if len(x) > w else rms(x)
        x = fade(x, 0.003, 0.15)
    x *= db(v_talk - HIT_UNDER + c.get("gain_db", -10) + 10) / loud
    pk = np.abs(x).max()
    if pk > db(-10): x *= db(-10) / pk  # clicky files: keep transients under -10 dBFS
    j = min(N, i + len(x)); sfx[i:j] += x[: j - i]

sf.write(OUT / "music.wav", music.astype(np.float32), SR)
sf.write(OUT / "sfx.wav", sfx.astype(np.float32), SR)
raw = OUT / "mix_raw.wav"; sf.write(raw, (voice + music + sfx).astype(np.float32), SR)
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json",
                    "-f", "null", "-"], capture_output=True, text=True).stderr
js = json.loads(m[m.rfind("{"): m.rfind("}") + 1])
af = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}"
      f":measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", af, "-ar", str(SR), "-ac", "2", str(OUT / "mix.wav")], check=True)
print(f"{len(secs)} music sections, {len(cues)} sfx cues kept; input {js['input_i']} LUFS -> -14; {N / SR:.1f} s -> {OUT / 'mix.wav'}")
