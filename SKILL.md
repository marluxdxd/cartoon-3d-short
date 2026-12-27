---
name: cartoon-3d-short
description: Make a ~55-70 s vertical cartoon story short in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, synthesized SFX + march-style music), rendered in Blender (Eevee) with Poly Haven CC0 skies, textures and models, edited and captioned in Remotion (three.js is the fallback). Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill". Also use when the user asks for dramatic lighting, moonlit nights, god rays, glossy hero props, or reference-style camera moves and animation (drama kit).
---

# Cartoon 3D story short (Blender + Poly Haven + Remotion; three.js fallback)

Proven example: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound: `~/bridge-short/`.
- Style research: `references/`.

The style reference is a channel studied privately (`references/`: STYLE_BIBLE.md, reports/*.md, frames/).
A second reference (a 44 s biology-paradox short, studied 2026-11-20) adds engagement, camera and metaphor-world techniques: `references/ENGAGEMENT_NOTES.md`. The same rules apply to it.

**READ FIRST: `references/VIRAL_PLAYBOOK.md`** (measured 2026-11-26 from the reference channel's 35M and 31M Shorts vs
its 333K flop). It sets the length, shot count, story engine, camera-move vocabulary, lighting-by-beat, character
emotion signs, caption style, title templates and a pre-build checklist. **Where it disagrees with an older rule in
this file, the playbook wins.**
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

User rules that apply:
- No labels or signs inside the 3D picture. Captions (subtitles) ARE wanted on Shorts: see "Shorts formula" below.
- English only.
- Voice: one steady tone.
- Jokes are researched real facts.
- Standard mix: music +3 dB, SFX -6 dB, voice unchanged.
- Final export 2K vertical: 1440x2560, `--scale 1.3333`.
- **No Opus verifier agents** (user rule, 2026-11-26, to save usage). Check stills, sheets and QA output yourself in
  the main session; never spawn a separate verifier/audit agent unless the user asks for one.
- Save after every step.
- "Just do it" once the script is approved.

## Drama kit: dramatic lighting, camera moves, animation (added 2026-12-02)
Learned from a second private reference channel (glossy 3D worlds, cartoon cards). Full measurements, tables and
tuning lessons: `references/DRAMA_NOTES.md`; our test frames: `references/drama_frames/`. Code ships in
`templates/story2/src/`: `drama.ts`, `camkit.ts`, the `moon` light preset, card rim light, and the per-frame wiring in
`world.ts` (search "drama kit"). Use it on EVERY new build unless the user asks for a flat look.
- **One strong motivated key + a contrasting fill + a glowing practical in every shot.** Pick the mood per shot:
  warm candle interior (`night`), royal-blue moonlit exterior (`moon`), backlit golden hour (`golden`, az <= 8 so the
  `Flare` is in frame), hot metal (`glowMat` + `Sparks` + `Smoke`), god-ray halls (`GodRays` + `Motes`).
- **Hero object = glossy PBR** (`heroMetal("gold"|"brass"|"bronze"|"steel"|...)`, reflecting `studioEnv(gl)` set
  on `scene.environment` in the Scene component); the world and the cards stay toon. Only hero objects get this.
- **Moon nights**: the moon must be in frame. `shotMoon` pins it upper-left of the shot's first settled camera
  (s.a + 16); open moon sequences with `skyReveal` (hold on the moon ~16 f, then tilt + crane down). Windows lit warm,
  lamp `GodRays` cones on.
- **Card rim light** in the key colour (`rimCol`/`rimK` per preset): golden 1.0, moon 0.9, night 0.75, day 0.35.
- **Camera** (`camkit.ts`, each returns `{pos, look, fov, roll, focus}` for a CAMS key): `orbitPush` (hero orbit
  ~12 deg/s with a push), `craneReveal` (from behind blurred backs up to the crowd), `tiltFollow` (smoke / falling
  things), `groundTrack` (lens 0.25 m, fov 62), `wormsEye`, `topDown` (standing cards look flat from above: lay the cards flat on the bed / table / cart instead),
  `macroRack` (wire `focus` into dofAt), `skyReveal`, `rushIn` (punch words), `drift` (parallax). Aim for low and
  high angles more often than eye level; the camera never stops.
- **Animation**: `bounceDrop` + `squash` for anything that lands, `backOut` pops, `elasticOut` settles, `idle` on
  everything held or hanging, `Smoke` columns, `Sparks` on metal contact, `Motes`/`Fireflies` in light shafts.
- **Tuning traps**: additive rays need colours > 1, fog: false; motes r ~0.025 and only inside the shaft (near the lens
  they become white blobs); flare glow ~1.25 at 2 m (bigger washes the frame pink); moon disc colour ~1.5 so the bloom
  keeps the maria; golden haze fog 8 → 140 m must not wash the hero object out.
- **Character acting** (frame-by-frame study, `DRAMA_NOTES.md` section 5): animate on ones (every frame moves,
  listeners fidget); whole-body tilts are the main acting tool (push 60-70 deg, peek ±60, sit -25, laugh back 10-15),
  eased over 6-9 f and pivoted at the feet; the head tilts 10-25 deg on its own toward the listener; faces switch
  instantly on beats and per word for the speaker (lip sync by vowel); a new gesture every ~0.6 s (chin, cross,
  scratch, point, palm); snappy front/3-4/back view turns while stepping; jumps ~9 f with mid-air wobble and a crouch
  landing; lying cards rotated 90 deg under 3D blankets; held props swing with the arm; pets and crowds react.
- **Blender** now renders the 3D world by default: see "Blender + Poly Haven renderer" below. To use one Blender
  prop inside a three.js build instead, export glTF and swap its materials for `heroMetal()` (`DRAMA_NOTES.md` section 4).

## Blender + Poly Haven renderer (user rule, 2026-12-03: "use blender ... and use polyhaven")
**Default for every new build.** Blender renders each shot (world, sky, props, cards, camera, DOF, motion blur) as a
PNG sequence. Remotion stays the editor: captions (`Subs.tsx`/`Captions.tsx`), cuts, flashes, whooshes, grade and the
audio mux. three.js is the fallback only if the user asks for it or Blender is unavailable.
Why: real bounce light, soft sun shadows (cards cast them), HDRI skies, photoscanned rocks/props and real lens blur.
That is the gap between our three.js frames and the reference look.

Code: `templates/blender/` (tested 2026-12-03 on Blender 5.3, Apple M1):
- `polyhaven.py`: search and download Poly Haven HDRIs, textures and models (all **CC0**: no credit, safe to monetise).
  `uv run --no-project python polyhaven.py search models --q rock` / `... get <id> --res 2k`. Cache: `~/polyhaven-cache`.
- `shot.py`: builds and renders one shot from a JSON spec. Every field is in `SPEC.md`. Example: `example/desert.json`
  (its render: `example/test_still_f30.png`; quality vs fast settings: `example/test_quality_vs_fast.jpg`).
  `B=/Applications/Blender.app/Contents/MacOS/Blender; $B -b --factory-startup -P shot.py -- shot.json [--frame N | --range a:b | --preview | --save x.blend]`

How a build works with it:
1. **Script, voice, words.json, shot plan**: unchanged (sections below). The shot plan still lives in `story.ts`;
   write one `shots/<id>.json` per shot as well, using story frame numbers for `frames` and `camera.keys[].f`.
   With `"coords": "threejs"` the CAMS positions can be copied as they are (Y-up).
2. **Assets**: pick from Poly Haven by place. Search, then look at the asset's page thumbnail before using it:
   - sky: `hdris --cat skies` (pure-sky HDRIs keep the horizon clean; `night`/`sunset` for the drama moods);
   - ground: `textures --cat terrain` / `--q sand|grass|cobble|dirt` (avoid `*_wall` textures on the ground: they tile as bricks);
   - rocks / trees / props: `models --q rock|boulder|tree|barrel|crate|lantern|chair`;
   - Kenney models still work through `models[].src` as local `.glb`.
   Drama kit lighting maps onto: `sun.az/el/color/power`, `world.rot` + HDRI choice, `lights[]` for practicals,
   `models[].material` for glossy hero objects (gold/brass/bronze/steel ...).
3. **Cards**: shot.py takes characters as transparent PNGs (`img`) or one PNG per frame (`seq`) for walk cycles,
   gestures, face swaps and lip sync. The billboard turns to the camera and stays upright; `keys[].tilt` is the body
   lean pivoted at the feet (the main acting tool from the drama kit). **Not built yet:** a card exporter that renders
   `toon.ts`/`cast.ts` cards to PNG sequences. On the first Blender build, add a Remotion composition that draws one
   character's card canvas per frame on a transparent background and render it with
   `--image-format png --transparent` (or `canvas.toDataURL` from a sandbox page). Then save that tool into this folder.
4. **Look checks**: `--frame N --preview` stills (~70 s each including load), side by side with reference frames via
   `scripts/sbs_sheet.py`. Fix one thing per pass.
5. **Render**: `--range` per shot, in the background (Bash `run_in_background`). Defaults are the fast settings:
   Eevee 24 samples, ray tracing off, **~3.6 s/frame at 1080x1920, ~2 h for a 65 s short on the M1**.
   Set `"raytracing": true` (or `"samples": 64`) only on glossy hero close-ups (~10 s/frame). `"engine": "cycles"` is for single hero stills.
6. **Into Remotion**: per shot, `ffmpeg -framerate 30 -i out/<id>/%04d.png -c:v prores_ks -profile:v 3 out/<id>.mov`
   (or keep the PNGs), then place each with `<OffthreadVideo>` / `<Img>` sequences at its story frame in a
   `<Name>Blender.tsx` composition with the captions and flashes on top. Grade (extra saturation, vignette)
   goes in Remotion or as ffmpeg `eq=saturation=1.1`. Final render and QA are unchanged (step 10).

Lessons from the first test (desert canyon, 2026-12-03):
- Photoscanned cliffs are huge. Put them 50-100 m back at scale 5-7, or they fill the frame as a rock wall.
- HDRI `saturation` ~1.35 and `look` "AgX - Punchy" give the cartoon-blue sky; card `flat` ~0.8 keeps faces near white.
- DOF `fstop` 1.2 focused on the speaking card gives the reference's heavy background blur.
- Freestyle ink is OFF by default: it is drawn after DOF, so it stays sharp on blurred rock and breaks into dashes on
  photoscans. Use it only on clean hero props or low-poly sets.
- Keep scatter `keep_out` round the action (≥7 m for boulders) or rocks block the low camera.
- `python3` is the Xcode stub: run `polyhaven.py` with `uv run --no-project python`, or Blender's own python
  (`/Applications/Blender.app/Contents/Resources/5.3/python/bin/python3.13`).
- Blender 5 actions are layered (`action.fcurves` is gone). shot.py sets the interpolation through
  `preferences.edit.keyframe_new_interpolation_type` before keying.

## Latest recipe: reference-remake story Shorts (Empty Pot / Candle / Pickpocket, Nov 30 - Dec 2 2026)
**This section is the newest; where it disagrees with anything below, it wins.** Three finished builds:
"The Empty Pot" (seed), "The Candle That Burned Forever" (one bucket of wax), "The Polite Pickpocket" (wallets
returned, keys copied in wax). Code template: `templates/story2/` (the pickpocket build: `src/`, `scripts/`, `tools/`,
`audio/`) + `templates/story2/examples/{candle,seed}/` (story/world/cast of the other two: palace, throne hall, cutaway,
detailed procedural flowers in `flora.ts`, crowd from behind in `crowd.ts`).

**How the user runs these**
- They paste a YouTube Short and say "make script ... follow the reference, focus on hook". Watch it in Chrome
  (claude-in-chrome): seek to 0, mute, play, collect `.ytp-caption-segment` text every 120 ms into `window.__caps`,
  poll in ≤40 s chunks (CDP times out at 45 s), then de-duplicate the rolling captions into the full script. Grab
  zoomed screenshots of the first 5 s when the opening shot matters ("use the same shot as the reference").
- Script = the reference's story, OUR wording and jokes, ~200-225 words (≈58-62 s after prep). Hook = the reference's
  opening line rewritten to start "He ..." (near word-for-word when they say "same hook"); "You see," right after the
  hook; ridicule line early (they asked: "...so the whole court laughed" joined with a connective, no full stop); a
  "nobody thought twice / nobody asked the obvious question" curiosity line before the turn; a "He was never X. He was
  Y." reveal; the last line ends on the hook's words so it loops. Swap every reference-specific joke for our own and say
  which ones were swapped. "Make it more engaging" = shorter punchier lines, an explicit open question, counted
  escalation ("A week. A month. Half a year."), a callback joke, stakes in 4 words.
- Build request wording they reuse: "keep the visuals highly engaging, captions that aren't full caps and occasionally
  highlight key words, lots of sfx, find a model pack suitable and keep everything high detail, camera fluid and never
  stops with fluid cuts and camera whooshes, use the reference when u need, fix all collisions, disappearing props and
  flickering". Later: "detail the 3D stuff, don't leave them blank", "really focus on busy streets, fluid animation
  and lots of props", "make sure to fix all bugs". They also ask to keep the Mac awake until the video is sent, for
  progress ("hows it going") and for a sheet of frames mid-build.

**Voice**: ElevenLabs **"Dan - Friendly, Relaxed & Real"**, Eleven v4 (not Jack John any more). The editor often holds
another of the user's drafts: read it with JS (`[contenteditable=true]` innerText) and save it to
`saved_elevenlabs_draft_<topic>.txt` in the workspace BEFORE replacing it; switch the voice in Settings > Voice (search
"Dan - Friendly, Relaxed", hover the row, click "Use"). cmd+a, type, Generate, pause playback, download Generation 1.
`tools/prep.py raw.mp3 voice.wav` (pause trim + atempo 1.15), `tools/align.py x voice/words.json` (faster-whisper,
reads voice/v48.wav). Hand-fix words.json: digits to words ("200" -> "two hundred", split into two timed words), "the"
heard for "a", hyphenated words split by whisper ("mid" "-feast"), capitalised names. Write `words.ts` from it.

**Captions** (`Subs.tsx`): sentence case (never full caps), 2-3 words per group, Inter 800 white with a dark stroke,
`KEY` set of ~15-20 exact tokens (with their punctuation, e.g. "wax," "keys.") in yellow; pop on entry.

**Project setup**: copy the previous project folder (package.json, remotion.config.ts, tsconfig, `node_modules` symlink
to `../rice/node_modules`, scripts/tools/audio, public/<name>/models, public/fonts) and rename the composition files
(`X.tsx`, `XScene.tsx`, `X_FRAMES`, Root.tsx, the id in `scripts/stills.mjs`). Rewrite `story.ts`, `world.ts`, the
"our cast" section of `cast.ts` and `audio/sound.py` per story; keep ink/lens/grade/shade/toon/paint/build.

**story.ts pattern**: place constants (one per character mark and prop), `T_*` event times from words.json, movers as
pure functions of t (`thiefX(t, t0)`, `cartZ(t)`, `ladyX(t, k)`), `SHOTS` (~24-26 shots, light per shot, optional
per-shot `fog: [near, far]`), one camera function per shot (dolly + pushK, orbit, lerp3 cranes, tracking that follows a
mover), `WHIPS` = every shot start except the flash and time-lapse jumps, `whipAt` with a **loop seam** (swing out over
the last 5 frames, in over the first 7, same direction), `KICKS` on punch words, a DOF entry per shot. Time-lapse =
consecutive shots sharing ONE continuous camera function but different light presets (no whip on those cuts).

**World building that worked**
- Interiors: walls and ceilings in a no-shadow Batch (`bn.build(R, false)`) so the key light still lights the room;
  windows as emissive stained-glass planes; additive light-shaft planes per window coloured per light preset.
- Detail kit: candles via a lathe profile + capsule drips; flames = two nested lathe teardrops (MeshBasic HDR) + an
  additive glow sprite, flickered per frame by sin(t); chandeliers, sconces, braziers, banners (painted canvas
  textures with an emblem, never text), shields, carved stands, crates with edge bands, produce trays filled with
  Kenney food models, gas lamps with real flames, awnings, shop signs with icons, flower boxes, bunting, laundry
  lines, chimney smoke sprites, pigeons (fx cards), a wall of 200 instanced keys with tags, wallet piles as an
  InstancedMesh whose `count` grows on cue.
- European townhouses: `house(b, x, z, yaw, w, d, h, si)` from build.ts (detailed facades, sills, cornices, chimneys);
  add 3D door slabs on the near row (hinged groups) with a lit-doorway plane 2 cm in front of the facade for "doors flung
  open"; lit-window cards (MeshBasic, opacity by light).
- Detailed flowers (`flora.ts`): layered cupped petals with gradient+vein canvas textures, stamens, curved tube stems,
  veined leaves, merged with material groups and cached per (kind, size, variant).
- Cutaways: half-lathe shell (CylinderGeometry thetaLength π), two cut-face quads, a ghost of the removed half
  (MeshBasic, opacity 0.12), a glowing core scaled down over time, stars + a sun/moon circling to show time passing.
- Kenney nature colours are teal: `RECOLOR` map by material name in `toLam`.
- **Check every Kenney model's real proportions before scaling by height** (`scripts/bbox.cjs <glbs>` prints w/h/d
  ratios): Kenney "stall" is a 0.37-high counter (d/h 2.7) and became a 7 m slab that swallowed the camera; carts are
  2.5x their height long; "fountain-round" is 7x wider than high. Use stall-red/stall-green (ratio 0.81).

**Characters that worked** (toon.ts additions, all in `templates/story2/src/toon.ts`)
- `back: true` (seen from behind: hair over the head, ears, no face/buttons) for crowds facing a stage, OTS shots.
- Seated pose like a person on a sofa: `mode: "sit", seatH` (hip height in design units) draws thighs toward the
  viewer, knees apart, hands clasped between the knees, shins straight down. For a seated king set the card's
  **`yaw = 0`** (a billboard yawing toward the camera swung half the card into the throne) and put the card ~10 cm in
  front of the seat front; hips at seat-top height. The user rejected two earlier attempts (clipping, "not sitting").
- Hats: `crown` (also `crownShape()` for a crown fx card that can pop off / be lifted), `nightcap`, plus existing
  `tophat`, `bonnet`, `shako` (police), `cap`, `beanie`, `bald`.
- Hold props drawn on the card: bucket/pot (3D prop placed at the hands instead), axe, goblet, torch, purse (open, a
  wallet poking out), paper (newspaper), letter, note, key, wallet.
- Crowds: one walker per lane (no two walkers ever share a lane), shoppers at stalls, chatting groups on pavements,
  kids at scale 0.82. Extras are skipped when within 2.2 m of the lens, within ~0.95 m of a hero, or within 0.85 m of
  the **line between the lens and any hero** (`segD`), so nobody walks across the action. Heroes per shot go in
  `HEROES`.

**Glitches found this round (and the fixes)**
- A passer-by filling the frame in front of the hero -> the sight-line rule above.
- Courtier blocks/overlaps the hero -> skip radius around heroes; the court laid out close to the carpet because the
  vertical frame only sees ~±15° horizontally (people placed wide are simply never in shot).
- Time-lapse extras "zipping" with `% 1` wrap-around popped -> static extras per sub-shot instead.
- A prop that sinks fully inside another for a few frames reads as "disappearing" -> stop it on the surface.
- Fast tracking past close props reads as strobing -> slower dolly, camera 2+ m from the row.
- A cart/candle path must not cross guards/braziers (placed people collided with burners) -> check footprints.
- Stray `chrome-headless-shell` processes from killed renders made later stills hang: `pkill -f chrome-headless-shell`
  before every render/stills run.
- `python3` is an Xcode stub on this Mac (opens an install dialog): use `uv run --with ... python`, or node.

**QA + partial re-renders**
- `scripts/qa_all.py out/qa <cut frames>` on 72x128 frames (all flicker frames, not just the first 60); list flags not
  within -6..+8 of a whip/flash, then look at those frames as a strip from the PNGs (exact frames; `-ss` seeks on
  the mp4 are not frame-exact) before calling them fine.
- The user prefers re-rendering only the changed shots: `npx remotion render ... --frames=a-b --muted`, re-encode
  every piece with `npx remotion ffmpeg -c:v libx264 -crf 16 -pix_fmt yuv420p -r 30` (`-ss <start/30 - 0.5/30>` +
  `-frames:v n` to cut the old file; trim/setpts filters are not in Remotion's ffmpeg), concat demuxer `-c copy`, mux
  `public/<name>/mix.wav`, then diff every frame against the old render to prove only the intended frames changed.
- Keep the previous final as `_v1`, `_v2`... and copy each delivered final to `~/Downloads`.

**Sound** (`templates/story2/audio/sound_*.py`, run with `uv run --with numpy --with scipy python audio/sound.py
voice/voice.wav voice/words.json public/<name>/mix.wav`): a genre score per story (pentatonic zheng/dizi for China,
lute/recorder/fanfares for a castle, pizzicato caper for the thief), event SFX on every T_* (coins, paper, creaks, lock
clicks, gulps, pops for laughter/cheers, crackles for flames), whooshes at every WHIPS frame plus the loop seam, a hush
(music ×0.15) on the big silent beat, -14 LUFS. The script takes ~10 min when CPU is busy; run it in the background.

**Keep-awake + delivery**: `caffeinate -dims -t 36000` in the background plus `request_keep_awake(session_idle)` when
they ask; SendUserFile the final, give a one-line title idea. Posting to YouTube: the browser file-upload tool is
capped at 10 MB, so an 80 MB final cannot be attached by Claude; the user posts manually (give title + description to
paste). Do not try local-server tricks into the page (Chrome's local-network prompt is the user's to answer).

## Shorts formula (learned on the coins / 99-cent / QWERTY / treadmill / Mona Lisa Shorts, Nov 2026)
Proven projects: `src/videos/{coins,prices,keyboard,treadmill,monalisa}/` of the Remotion project; sound in `tools/mix_*.py`.
Coins and 99-cent did best; QWERTY underperformed (abstract hook, explainer, 46 s, two stories glued, hiss in the middle).

**Script** (write it, get approval, then build; the user approves with "Yes, build it")
- **60-66 s, 155-175 words** (both 30M+ reference hits run ~65 s at ~2.6 words/s once voiced; the 34 s flop
  failed). One story, one rivalry, one punchline last line. Run the playbook's §7 checklist before asking for approval.
- Pick facts most people don't already know. Say "legend says" / "the most popular theory" for disputed facts.
- **"He" formula (user rule, Nov 2026; measured from the user's reference "sealed steam engine" Short). EVERY script follows it.**
  It overrides the bridge beat list in Pipeline step 2 and any other hook rule. Never copy the reference's wording or story.
  1. **Hook = first word "He".** One past-tense sentence, 8-14 words: he does something strange to his OWN key object, told
     flat and deadpan, often ending on "just ..." (shape: "He sawed holes in his own brand-new railroad."). No name, no
     job title, no number, no question. The viewer must not yet know who he is or why. It may end on a short spoken
     warning or claim from him ("...and told the king: if this ever moves, run.").
  1b. **Ridicule by 6 s:** one line where the powerful audience laughs at or rages at him (the whole court bursts out
     laughing / the boss turns purple). The viewer picks his side here.
  2. **"You see," comes right after the ridicule, not at the end:** it opens the context sentence(s): the race / contest,
     where, and the prize. Present tense from here on.
  3. **Who he is + what his odd thing does,** in kid words and one picture ("He's the youngest X around, and whenever Y,
     his Z pops up and ..."). This is where the mechanism is shown, so the ending never needs an explanation.
  4. **Doubt:** the boss/rival mocks him with a simile from the story's own world ("turns red as a [prop]") plus one short
     quote; he refuses to change.
  5. **The foil:** the rival does the exact OPPOSITE with the same object (seals it, chains it, hides it). The rival wins
     early and loudly; the hero's choice makes a silly sight or sound; the public gives him a mocking nickname; everyone
     bets against him.
  6. **Turn:** a 3-5 word punch line, "Then come the [big test]."
  7. **Clue meter:** the hero's prop escalates in counted steps (once a minute -> won't sit still). Second joke from the boss.
  8. **"Meanwhile,"** cut to the rival's danger gauge (needle, crack, creak), personified ("like it's holding its breath").
  9. **Climax in the most public place** (the whole town/capital watching), told as a cross-cut pair: his prop does its
     small safe thing / their gauge hits the end. Then a countdown: "One X pops, then another, and ...".
  10. **Last line = the rival's own boast turned into their doom,** with a simile ("the fastest train in the country goes
      off like a cannon"), OR a scale reveal that proves the hero right ("the biggest X ever was right underneath
      them"). It must be the biggest image in the video. No moral, no CTA, no "You see" explanation after it: the
      image is the explanation, and the video ends on the last word.
  - **Two mocking quotes in direct speech** (beat 4 and beat 7), the second crueller and about his object, plus a
    mocking nickname in beat 5. Time jumps are spoken as scene headers ("One night," "The next morning,").
  - When the hero is exiled or humiliated rather than out-raced, beat 9 can be **"The next morning,"** + the doubters'
    ruin, and the mechanism is shown INSIDE the object right after (top-down / cut-away), before the scale reveal.
  - **Kill-list** (what the flops did): question hook to "you", "how does X work" with no hero, metaphor world as the
    whole video, no real event, under 50 s, two stories glued, meme format.
  - Style: present tense after the hook; no names, no years ("back then"); conversational narrator ("like crazy",
    "something weird happens"); similes always taken from the story's world; every sentence is a picture; links
    "Then," / "Meanwhile," / "and" only where real.
  - Shot plan: the hook shows the strange act on frame 1; the clue meter and the danger gauge each get their own insert
    shots so the viewer can track both; the climax cross-cuts between the two props.
  - **Every picture-word gets its own framing** (one new framing per ~4-6 spoken words, 26-32 shots per 65 s); pick
    each shot's move from the playbook's §2 table (orbit = show the object, crane-up wide = scale, low angle = the
    doubter, ground-level track = speed, straight-down = danger, through bars = exclusion, pull-back at sunset =
    loneliness, inside/cut-away = mechanism).
  - **Light per beat** (playbook §3): confident = warm interior/bright day, humiliation = sunset, clue fires = royal-blue
    night, reveal = morning, mechanism = inside-machine / cut-away. At least 4 light states.
  - **Make the invisible force visible** in colour (heat glow, vibration rings, pressure gauge) before the narrator names it.
- The last line runs straight into the first (loop) where it can.
- When the user hands over a reference Short on the same topic: study its style, keep our wording; flag beats that copy it.
  If they ask to match its intro, recreate that intro shot closely (set, action, framing, timing).

**Voice**: ElevenLabs "Jack John - Conversational and Upbeat" (Eleven v4) in the user's Chrome
(elevenlabs.io/app/speech-synthesis/text-to-speech: close the upgrade popup, cmd+a the editor, type, Generate, download
Generation 1 from its row's Download button). Then `tools/prep_*.py` (shrink pauses > 0.22 s to 0.1 s, atempo **1.15**;
1.25 was "too fast"), `tools/hyp_dump_*.py` + `tools/align_*.py` (faster-whisper word times), hand-fix numbers ("$4" etc.).
If the voice is re-timed after the picture is built, warp composition frames onto the authored timeline word by word
(`src/videos/treadmill/warp.json` + `warp()` in Treadmill.tsx) and warp the SFX times the same way.

**Picture**
- Hero hue for the story's object only; the hero object is the most detailed, glossiest thing in frame. A metaphor
  world only as a 3-6 s insert inside the mechanism beat, never the whole video. Faces change constantly
  (expression schedules + restless cycles + blinks); every character in a close-up stands still, only the face moves.
- **Emotion signs** on every reaction: face goes purple/red + steam puffs (rage), sweat drop (nerves), white speed
  lines (shock), whole crowd laughing in sync (ridicule), ring eyes (fear). Crowd reactions as witness shots.
- Camera: whip-pans between places (rotate the look ~1.15 rad over 9 f, switch place at peak blur, ease out 13 f);
  glides 16-30 f for reframes; hard cuts for big jumps and for new picture-words. **One new framing every 1.5-3 s
  (26-32 per 65 s)**, and fewer than 2 % of frames may be near-still (measured on the 30M+ hits).
- Loop: the last segment evaluates the frame-0 shot at t = f - TOTAL (camera AND character positions), so the last
  frame flows into frame 0. Verify: |last - first| ≈ a normal frame-to-frame change.
- Captions: **always on, one word at a time** (two only when a word is ≤3 letters), Montserrat 900, white with a thick
  black outline (~11 % of the font size), centred, baseline at ~69 % of frame height, plain swap on each word's start
  frame, timed from words.json. Use `~/.claude/skills/palace-ink-3d-short/code/Captions.tsx` (already built to this
  spec). The old `Subs.tsx` style (2-3 words, yellow key words, pop) is retired.

**Glitch rules (each one was caught by the user)**
- Motion blur: never smear across a hard cut (blurFor returns zero when the camera jumps > 0.6 in one place); keep it
  light (k 0.45, clamp 0.09) or glides turn to mush.
- Walk cycles: phase from whole steps only (`(floor(walk) % 20) / 20`); ~0.05 rounding caused visible jitter.
- No coplanar surfaces (a glow plane on a box top flickered); nothing may fall through geometry (check every prop path).
- Looping fx cards (falling pages etc.) must scale in/out, not pop. Bodies in "march/stroll" slide sideways in ECUs.
- Before delivery, scan every frame: extract 72x128 frames, diff consecutive ones, look at runs > 12 and isolated pops,
  and the loop seam. Then a sheet of ~20 frames by eye.
- **Viral pace check** (same diff, sampled at 5 fps on 36x64 frames, mean abs RGB diff 0-255): near-still (< 4) must be
  < 2 % of samples, fast (≥ 28) 30-45 %. Count framings: 26-32 for a 65 s short.

**Sound**: per-event SFX, music ducked ~10 dB under the voice, camera whooshes few and ~14 dB under the other SFX.
No noise beds (a filtered-noise crowd murmur read as "static"); dense click trains also read as static.

**Deliver**: SendUserFile the mp4, keep the previous version as `_v1`, offer a title + description. Titles follow the
playbook §6 templates ("Why [X] [odd fact]", "How [small thing] [beat something huge]", "The [noun] That/Who [verb]",
"This [thing] [did something odd]"): 4-8 words, no emoji, hint at the payoff without giving it away.

## Pipeline
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script.** For every new short use the **"He" formula** in "Shorts formula" above (hook starts with "He"). The bridge
   beat list below is kept only as history (~3.7 words/s, 55-70 s). Beat formula from the bridge short:
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
   - Chain the beats with "but": each one contradicts the last, so the curiosity gap keeps reopening.
   - Before the explanation, add a reframe line: "He wasn't [what it looks like]. He was [the clever version]." Then "You see,".
   - For explanations of body, chemistry or other invisible processes, use a **metaphor world** (only as a 3-6 s insert inside the mechanism beat, never the whole video: the 333K flop did that): the organ or system becomes a place with jobs (factory, queue, bouncer), and substances become tiny characters with faces (smiling = harmless, angry + skull = toxic). See `references/ENGAGEMENT_NOTES.md`.
   - Bookend: the last shot goes back to the opening location with the character's state visibly changed (a prop gag), so the loop back to frame 1 is clean.
3. **Voice.** Record or generate `voice.wav`, then make its word timings `words.json` (any speech-to-text with word times).
   - Put them in the project folder, e.g. `~/bridge-short/voice/`.
   - Hand-fix the word timings. Everything is timed to words.json.
4. **Shot plan** in `story.ts`: copy `templates/bridge/` (the final bridge source, same as `src/videos/bridge/` of your Remotion project) to `src/videos/<name>/`, register a new composition next to `BridgeShort` in `src/Root.tsx`, and rename it.
   - `SHOTS`: id, a/b frames, light day/golden, crowd mode, `tau` story time.
   - `XFADE`: crossfades at place/time changes.
   - `FLASH_AT`: a white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
   - **Shot size follows the word type** (from the second reference, `references/ENGAGEMENT_NOTES.md`):
     - Fast push to an extreme close-up on emotional or punch words.
     - Wide or medium on setups and facts.
     - **Reveal framing:** keep the punchline prop out of frame until its word, then land on it.
     - **Witness shots:** reacting characters big in the foreground, the subject small behind them.
     - **Travel between places by camera move** (a whip through a window, door or tube, with the `XFADE` hidden at peak blur) rather than by a hard cut.
   - Give the story's key substance or object **one hero hue** used nowhere else, so the eye can follow it through every place.
   - When the explanation moves into a metaphor world, switch the palette: the real world is muted and clinical, the metaphor world is fully saturated.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters.**
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library.
   - `cast.ts`: camera-facing billboards, crowds, effect cards, blinks, walk cycles. All billboards go on the `NOINK` layer.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`~/bridge-short/audio/`: timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py).
   - Event table → synthesized SFX plus an original score ducked under the voice.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md.
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
9. **Look checks.** Run `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5`.
   - Set `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `python scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Look at them yourself (1-3 images) and write a short verdict + fix list; no verifier agent.
10. **Final render.**
    - `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333`
    - Mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets.
    - Fix anything it finds, then check the QA frame sheets yourself (no separate audit agent).
11. **Deliver.** SendUserFile the final mp4, update memory, write notes.

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
Start every new short from `templates/bridge/` (copy to `src/videos/<name>/`): the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps and new picture-words (26-32 framings per 65 s), smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from the reference; see references/reports/)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No blush or eye highlights. Faces at brightness ~.93.
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (how the bridge look was reached; reuse for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** yourself in the main session (no Opus verifier agent, user rule 2026-11-26): side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- **Tools on this Mac (set up 2026-11-26):** Python + numpy/scipy/Pillow/faster-whisper live in
  `~/.local/share/shorts-venv`, with a FULL ffmpeg (has ebur128/silencedetect) linked as its `bin/ffmpeg`. Start every
  shell command that runs pipeline scripts with `export PATH="$HOME/.local/share/shorts-venv/bin:$HOME/.local/bin:$PATH"`.
  Plain `python3` is Apple's install stub, and `~/.local/bin/ffmpeg` is Remotion's stripped build (no ebur128, fps, select).
- **Blender 5.3** is at `/Applications/Blender.app` (installed 2026-11-26). Drive it headless:
  `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P script.py -- <args>`. Engine id is
  `BLENDER_EEVEE` in 5.3; Freestyle ink needs a lineset AND `linesets[0].linestyle = bpy.data.linestyles.new(...)`
  when empty. A 540x960 Eevee still with Freestyle takes ~8 s on this M1 8 GB.
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` (~1.3 GB) into `the temp folder\remotion-webpack-bundle-*` and never deletes it. 60+ GB filled the system drive during the bridge passes and a render died with ENOSPC. Always render with `export TEMP='<big drive>/remotion-tmp' TMP='<big drive>/remotion-tmp'` (bridge-stills.mjs sets it itself) and ask the user before deleting old bundle folders in the shared the temp folder (auto mode blocks the sweep). <big drive>/remotion-tmp fills too (~500 folders / 110 GB after the 4 bridge rounds): when a project is finished and nothing is rendering, delete its `remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders there.
- In JS strings write `"<big drive>/remotion-tmp"`, never `"<big drive>\remotion-tmp"` (`\r` becomes a carriage return).
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders run ~4 fps (≈10 min for 67 s). Stills at 0.5 take 3-8 s each after a ~40 s bundle.
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
