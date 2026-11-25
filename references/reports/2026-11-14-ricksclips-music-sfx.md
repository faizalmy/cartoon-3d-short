# Ricks Clips: music and SFX (measured 2026-11-14)

Private study of 10 Shorts (top 8 by views + 2 newest: VS1Z_Q-Klt8, 7xS87iActkU, 0m6G8pDtzNs, Mz72MuPgnGY, eQR3pgMiUF0,
PL-Yro2meY4, GM9UKnZ6JFw, QlDPMzGmYac, TRUkQ1wbV2E, e9NoHjAXYIY). Method: htdemucs split (voice vs drums/bass/other),
AST AudioSet tagger on the non-voice stems (2 s windows, and 1 s from every onset), loudness per stem, frames at
each SFX. Never reuse their audio; this is direction only.

## Mix
- Final mix -14 LUFS, voice stem about -17 dBFS RMS. Near-mono (L-R about 28 dB under mid).
- Music + SFX together sit about **20 dB under the voice** while he talks (median -16.6 to -20.6 per Short).
- **No ducking to speak of**: in pauses the bed is only 0-5 dB louder than under speech.

## Music
- Present **98-100 % of the time** in every Short. It never drops out (two 0.3 s gaps in 10 Shorts) and it is the
  bed: there are **no ambience beds** at all.
- Character: light, whimsical, playful "explainer" library music. Instruments the tagger hears: marimba/xylophone,
  glockenspiel, vibraphone, pizzicato and bowed strings, double bass, accordion, sometimes organ/Hammond.
- Tempo about 98-117 BPM (one at 129). Keys mostly D or E major-ish.
- Ends: often a swell of +7 to +8 dB over the last 3 s (outro). Stays level otherwise.

## SFX
- **Sparse**: median about 8 per minute (range 4-24). Many tags at onsets are just music phrases (accordion, violin).
- What they are: the **story object making its sound on its word**: bolt -> clink, "bell ringing" -> bell,
  "smashes" -> impact, "shot" -> thunk, slot machine "flashing" -> coins, money -> cash register, calendar page ->
  paper crunch/tear, door, zipper, whip, creak, slam, plop, tick. Plus an occasional comic accent (horn on a smash).
- They land **on the spoken word** of the thing, not on cuts (0 of 100 events sat on a picture cut) and not on
  every action. No whooshes on transitions, no UI-click carpets, no room tone.
- Level: inside the same -20 dB bed as the music; a hit pokes a few dB above the music, never near the voice.

## What this means for our films
> Superseded in part on 2026-11-24 (Faizal: "Sound every action"): a sound on every action, an ambience bed per place, music entering on a story moment. The levels, no ducking, outro swell and no cut whooshes still hold. Current rule: house-rules.md Sound; check: plan_lint 11 SOUND.

1. Music bed first, whole film, continuous, about 20 dB under the voice, swell at the end.
2. SFX are punctuation: 6-10 a minute, each a story object on its word. Cut ambiences and cut-whooshes.
3. Keep one level system: voice at -17 RMS, bed about -37 RMS, hits about -30 peak-ish; master -14 LUFS.
