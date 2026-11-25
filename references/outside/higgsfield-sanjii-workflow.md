# Higgsfield workflow: "How to Make Viral Animated Shorts in Claude" (@sanjii)

Source: https://higgsfield.ai/@sanjii/blogs/how-to-make-viral-animated-shorts-in-claude-full-workflow (2026-11-11, read 2026-11-15).
Style target: the @ricksclips3000 Shorts (the same reference channel this skill studies). Private study, never copy its characters or scripts.
Paraphrased notes, not the article text.
Video version: https://www.youtube.com/watch?v=quTKGJQnZLg (Sanji Nai-Chien, 14:39, 2026-11-11), transcript in `quTKGJQnZLg_transcript.md`. It says the same as the post. The only extras: the stills check is phrased as "a quick three-frame snapshot first, then the full render", and word timings are taken from the voice waveform. The story beats (German dub, 12 agents, camera in a house wall, the $67 and $97 rival courses, 5,000 references) closely follow an earlier workflow video, so treat it as a retelling of that plus the Higgsfield asset route.

## The idea in one line
Claude writes the script, builds the 3D world in code and renders it. Higgsfield (an image, 3D, voice and music generator) makes every designed asset.
Our skill draws everything in code instead (toon.ts cards, painted Canvas2D textures, Kenney/poly.pizza props). This guide is the "generate the assets" route.

## Steps
1. **Set up once.** Add a custom Claude connector named Higgsfield at `mcp.higgsfield.ai/mcp`, log in, and upload their skill file `ricksclips-short-style.skill`. We have NOT downloaded it.
   - A Higgsfield-type MCP is already connected here (tools `generate_image`, `generate_video`, `generate_audio`, `create_voice`). It spends credits: ask before any generation.
2. **Measure the style, never describe it.** All 20 reference Shorts at 30 fps, ~32,000 frames, 549 sheets, turned into numbers: light angles, shadow colour values, camera drift speed, cut timing. Their four-rule summary:
   - Characters are flat 2D cutouts, lit by real scene light, casting real ground shadows.
   - Bold dark comic outline on every object and character.
   - Warm sun against deep navy shadows. Never pure black.
   - Almost no hard cuts. The camera keeps gliding to the next point of interest.
3. **Script formula.** A paradox in line 1, then 2-3 escalating details, then the "You see..." pivot into the explanation, then a twist in the last second before the loop. About 4 words/s, no pauses.
   - First list topics the channel has already done, pick an uncovered one (suggest 5, choose the best), then fact-check every claim.
4. **Character, three asks.**
   - Main character as a flat comic cutout in the channel's proportions. Lesson: realistic anatomy failed (head 40 % too small, legs bent backwards). The style uses a head-to-torso ratio near 1:2, head almost as big as the torso.
   - Emotion sheet: one head, six faces (happy, nervous, shocked, shouting, confused, neutral), backgrounds removed.
   - Puppet: slice the cutout into head, body, arms and legs layers and rig it in code. Code adds micro-moves: breathing, small shoulder bobs, eye twitches.
5. **World in three layers.**
   - Textures: hand-painted comic textures for wood planks, stone walls, roof shingles, dirt paths.
   - Hero props: one generated 3D model per big prop (their example: a windmill and a horse cart), placed by Claude in the scene.
   - Background: the sky and distance are ONE flat painted 2D image behind the scene with a soft blur. No geometry.
   - Small props (crates, barrels) are 3D primitives written in code, not generated.
6. **Voice, music, timing.** Cloned voice: energetic, fast, punchy. Music: a minimal pizzicato strings bed under the voice. Then word timings for every word, and every action syncs to them.
   - Lock the audio language to English (US). YouTube once served a German dub of a reference video.
7. **Build the scene in code.** 1080x1920 at 30 fps. One shot per beat, each starting on a spoken phrase. Warm golden sun on the hook, deep blue from "You see...". Camera eases in and out over ~0.8 s (~24 f), dolly-smooth, almost no hard cuts. Their captions: 1-2 words, swapped on each word.
   - **Stop-frame check before every full render:** three stills per shot. Their first render lost 20 minutes to a camera inside a house wall (30 s of grey brick).
8. **What broke.**
   - Floating characters: a dark soft contact shadow (ambient-occlusion look) right under the boots pins them to the ground.
   - 12 sub-agents edited the same scene file at once, overwrote each other's coordinates and half the buildings vanished. Split the FILES, not only the jobs (one agent owns lighting, one camera, one assets).
   - Compare a test frame with the original by numbers (contrast, shadow depth), not by eye.
9. **One script = one Short.** The characters, textures and props become a permanent library made once. Later videos only need a new script: reuse the set, place the character, change the camera path, render. Their claim: under 10 minutes per Short, 2-3 a day.

## Their claims (not checked)
- @ricksclips3000: over 200 M views in 30 days, single Shorts at 20 M, 14 M and 8 M in one week.
- Shorts RPM $0.12-0.32 per 1,000 views, so 200 M views ≈ $24k-64k (they use $0.20 = $40k).

## Already in this skill
Measure at 30 fps; the script formula and "You see"; topic dupe check and fact check; original-language audio; ~23 f glides and few cuts; light turning blue on the explanation; no pure black, violet/blue shadows; ink outlines; painted textures; check stills before rendering; contact shadow under the feet; agents own files (Look-match loop).

## New here (options, not house rules)
- **Generated-asset route** for characters, textures, hero props and the background image, instead of drawing them in code.
- **Cutout puppet**: a generated character sliced into layers and rigged in code, with an emotion sheet of 6 faces. Our toon.ts cards are drawn in code and already have 40 expressions.
- **Proportion check**: head close to torso size (about 1:2). Measure before a new character goes in a scene.
- **Idle micro-moves**: breathing, shoulder bob, eye twitch on top of blinks and sway.
- **Flat blurred background plate** for the sky and distance, a cheap alternative to the sky shader plus far geometry.
- **Small props as code primitives**; generate or download only hero props.
- **Three stills per shot** as the fixed stop-frame rule before any full render.
- **Asset library per channel**, reused across videos so each new Short is script, camera path, render.

## Where it conflicts with our rules (our rules win)
- Burned-in captions: ours are YouTube closed captions (SRT) only.
- Cloned paid voice up front: ours is picture first on a free scratch voice, paid voice last after a yes.
- Generated music: ours is little-played free tracks (FMA CC BY/CC0); SFX from CC0 Freesound.
- Any Higgsfield generation spends credits: ask first.
