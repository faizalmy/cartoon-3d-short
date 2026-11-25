# Workflow video 22bcsjYrqQc (auto captions, 2026-11-18)

"How I Cracked the Rick's Clips Animation Code Made with Claude and Blender", AI with CB, 2026-11-12, 7:43, 6.2k views. Private study only.
It is a how-to about the same reference channel this skill's default look is measured from. The film it shows is the maker's
own imitation, so it is not a look source: take no colour, character or framing numbers from it.

## Their numbers (claimed, not measured by us)
- 0.4 hard cuts per 10 s ("less than one cut every 20 s"). Typical shot 17.5 s in the voice-over, 13.7 s on the slide.
  Sample "24", "25" or "two dozen" films depending on where you look. Agrees with ours: 1-2 hard cuts per film.
- Camera moving in 62.5 % of frames, slowly, wide lens sitting close to the characters. Agrees with ours (~65 %).
- Their failed film: first face at 14.5 s, camera at rest only 9 % of the time, only 6 of 19 sentences shown on screen.

## Lessons new to this skill
- **Checks on the plan before any render** ("about 42", zero fails before the film is made). The whole film is one plan
  file: camera, every action, every sound tied to narration words. Only three checks are named in the video:
  1. a face shows up early;
  2. every named thing is on screen when it is said;
  3. no body passes through a prop (their example: a table).
  The rest are behind a community sign-up; we have not seen them. We only check after render (`short_qa.py`,
  `cam_speed.mjs`). NOT BUILT: a `plan_lint` over story.ts + words.json is the to-do.
- **Script:** strange fact in line one, no intro, keeps climbing to one twist (same as ours).
- **Camera:** travel into the next moment, land, then say the important word while the camera is (nearly) still.
- **Light:** low sun, long shadows, blue shade, horizon haze, and the light changes when the story turns (same as the
  base workflow lesson).
- **Faces:** one feeling per line; the big meme face only at the peak.
- **Two stages (option, not adopted):** build and time the whole film in the browser (fast to change), then move it to
  Blender only for polish: real materials, sun with long shadows, light shafts, haze, glow, DOF, dust, sparks, smoke.
  Their 77 s film took ~4 h on a 6-year-old GPU. Adopting it would change this skill's render architecture.
- Agents in parallel at build time: a camera director, one set builder per place, a storyboard judge that checks every
  picture before it is used (close to our look-match loop).
- The description's 7 rule names: camera never stops, long slow glides, almost no cuts, soft colours, the world
  sparkles, snap into a pose then freeze, each shot says one thing. The video itself explains only the four parts above.

## Conflicts: measured 2026-11-18, our rules win
Counted at 30 fps in 7 reference shorts (`~/Social/reports/research/2026-11-18-aiwithcb-blender-method.md`):
- "Nobody blinks while talking": false. A narrated close-up showed 4 blinks in 2 s (2-3 f each) with pupil shifts and
  head sway; a two-shot showed 3 blinks in 2 s. Keep blinks every 0.5-2.3 s and the idle micro-moves.
- "Characters freeze once they land": mostly false; holds carry blinks, glances, prop and mouth moves. The true part:
  pose and expression swaps are 2-3 f snaps (often under a blink), and an intense held face can skip blinks for ~1 s.
- "Key word said while the camera is still": no full-frame freeze of 12+ f in 6 of 7 shorts; still-looking stretches
  are slow creeps. Keep "every hold creeps".
- Correction (2026-11-18): their written skill (`ricksclips-skill-v1.1.md` in this folder) is narrower than the video's
  wording and mostly agrees with us: blinks continue (skipped only on a character lip-syncing and in a punch hold), the
  body stops after the settle, the camera rests at a 0.6-1.8 px/f creep. Still in conflict: their "no idle sway, no
  overshoot" vs our idle micro-moves and `act()` overshoot. Not re-measured; ours stay until Faizal says otherwise.

## Transcript (auto captions, grouped by 30 s)

**[0:00]** This channel has 149 videos. One of them has 33 million views, another, 27 million, 17 million, 15 million. Flat cartoon characters in a 3D world telling one strange story in about a minute. Everybody wants to make videos like this with AI. Almost everybody fails. I failed, too. Then I spent one full week on it, pushed two of the biggest Claude accounts to their limit, and I cracked the code. This is my film. Claude wrote the code for every single frame. In this video, I'll show you exactly how I

**[0:30]** cracked it. And at the end, I'll give you the whole system for free. >> Wait, and she screams so loud that the whole carriage writes to the railway boss. So an inspector shows up, looks at the baboon, looks at the signalman, and goes, you've got a monkey running my The signalman just smiles and says, >> Open YouTube and you'll find plenty of copies. Most of them look like this, flat vector characters standing in an empty 3D room, no detail, no light, no

**[1:00]** camera. They look generic, and viewers feel it in the first second. And I'm not laughing at anyone because mine looked the same. For weeks, I tried to fix it by eye. This was an early one, flat walls, flat light, a camera that just stands there. So I adjusted everything, more color, more props, more effects. It got louder, but it didn't get better. This one even passed every look check I had. The colors were right, the detail was right, and it still didn't work. The first face showed up after 14 and a half seconds. The camera was at rest only 9%

**[1:30]** of the time. Only six of 19 sentences were actually shown on screen. That was the moment I understood the mistake. I was training the AI on what the videos look like, not on how they work. So I stopped asking Claude what it thinks and made it measure two dozen films, frame by frame, how far the picture moves between two frames, where every cut is, how bright it is, how saturated, how dark the shadows are, how often a character

**[2:00]** and the numbers were not what I expected. Less than one cut every 20 seconds. The typical shot runs 17 and a half seconds. The camera moves about two-thirds of the time, slowly, and the lens is wide, so the camera sits close to the characters. Then I tested the popular tips against these numbers. One tip said, make every character breathe, add bounce to every move, blink every few seconds. The measurements said the opposite. Characters freeze once they land, no bounce, and nobody blinks while talking. That's the whole secret. You

**[2:30]** can't copy an opinion, you can copy a The code comes down to four parts. Script, a strange fact in the very first line, no intro. The story keeps climbing to one twist. Camera, very few cuts. The camera travels into the next moment, then it lands, and the important word is said while it's still. Light, low sun, long shadows, blue in the shade, haze on the horizon, and the light changes when the story turns. Faces, one feeling per

**[3:00]** line. The big meme face only at the Knowing the code is not enough. Claude forgets, so I turned every number into a rule and every rule into a check. The whole film lives in one plan file. The camera, every action, every sound [music] tied to the words of the narration. Before anything is rendered, about 42 checks run on that plan. Does a face show up early? Is every named thing on screen when it's said? Does a body pass through a table? Only when it says

**[3:30]** zero fails does the film get made. And here's what the generic copy skip. The film is made in two stages. First, the whole scene is [music] built in the browser. Every place, every character, every camera move timed to the voice. It's fast, so you can change anything in minutes. Only when that works as a film does it go into Blender for the polish. Real materials, sunlight with long shadows, light shafts, haze and glow, depth of field, dust, sparks and smoke, and then the sound, effects and music mixed on every action. Flat vectors in

**[4:00]** an empty room become a world. That's the difference you can see. >> Out of her train window and sees a baboon running the railway and she screams so loud that the whole carriage writes to the railway boss. So an inspector shows up, looks at the baboon, looks at the signalman and goes, you've got a monkey running my trains? The signalman just smiles and says, send one. So the inspector sends train >> None of this was fast. It took one full week. Two top tier Claude accounts hit

**[4:30]** their limit. I threw away four character styles before one worked. I threw away whole films. One version was too robotic. In one the characters slid like chess pieces. In one I watched the finished film and said, ours is less cinematic. Every time we measured again, found the reason and wrote a new check. Every mistake became a check so the skill never makes it twice.

**[5:00]** And here's the important part. This is not a copy of anyone's channel. I didn't take his characters, his stories, or his shots. I took the film grammar, how the camera, the light, and the timing [music] work. The characters are my own, 150 of them drawn in code with meme faces and lip sync. And you can change all of it, your own characters, your own colors, your own voice. And it's not

**[5:30]** locked to one kind of story. I'm already using the same system for a survival story told from your point of view. A silent comedy series and a nature documentary set in an office. Same code, different channel. Using it is the easy part. Step one, you type a topic. Claude pitches three stories and you pick one. Step two, Claude writes the script, records the voice, and builds a storyboard of every scene. You look at it. If you don't like something you say it in plain words,

**[6:00]** then you confirm. Step three, you wait. Several agents work at the same time. One directs the camera, one builds each place, one judges every picture before it goes on. Then Blender adds the materials, the light and the air. Step four, you get the finished video with a title, a description and matching hashtags ready to upload. The whole thing takes a few hours and most of that is rendering. My 77 second film took about 4 hours on a 6 year old graphics card. It depends on the length and on your PC.

**[6:30]** No AI video generator, no cloud. Every frame is code rendered on my own PC. >> The right key, he doesn't even look up. And by the last train, the inspector is the one checking his notes. You see, every driver whistled a different number of times for every track, kind of like how you know your mom's knock from the mailman's. And Jack had learned every single one just by listening. So the inspector goes back to his office and writes the strangest letter the railway ever sent. Jack is hired, 20 cents a day and half a bottle of beer every week.

**[7:00]** >> This is not an app and there's no monthly fee. It's a skill for Claude. You own it, you can open it, change it and build your own on top. You need a PC with a good graphics card. The stronger the card, the more time [music] you save plus Blender, Claude code and a fish audio account for the voice. And I'm giving it away for free. Two steps, comment the word code under this video, then join my free community, Viral Shorts by CB. The link is in the description. The skill, the setup guide

**[7:30]** and a full example episode are waiting inside. See you there.

