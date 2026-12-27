# Drama notes: lighting, camera and animation (studied 2026-12-02)

Source: a popular reference channel (cartoon card characters in glossy 3D worlds), studied privately in Chrome on
2026-12-02 at the user's request. As with every reference: never upload, copy shots or scripts, or name it in a video.
We take the **techniques** only. Code for all of it: `templates/story2/src/drama.ts` (lighting + fx + motion easing),
`templates/story2/src/camkit.ts` (camera moves), the `moon` preset in `lights.ts`, card rim light in
`cardshade.ts`/`shade.ts`, and the per-frame wiring in `world.ts` (search "drama kit"). Our test frames:
`references/drama_frames/`.

## 1. Lighting: what makes it look "dramatic"
Every frame has ONE strong motivated key and a contrasting fill colour, plus at least one glowing practical.

| Mood | Key | Shade / fill | Practicals and fx | Our tool |
|---|---|---|---|---|
| Warm interior (throne room, workshop, den) | candle / fire orange, from the side | deep violet-blue, very dark | candles, torches, hearth bloom hard; a cool moonbeam through a window with dust | `night` preset + `GodRays` + `Motes` |
| Moonlit night exterior | cool blue key from a BIG moon that sits in frame | saturated royal blue, indigo shadows | every window warm yellow, street lamps throwing light cones into haze | `moon` preset + `Moon` + lamp `GodRays` + `windowsLit` |
| Golden hour | low sun straight ahead (backlit, az 0-8, el 5-10) | purple-pink shade, peach haze | lens flare + ghosts, haze (fog near 8 m), rim light on the cards | `golden` preset + `Flare`, rimK 1.0 |
| Hard desert / noon | orange-lit faces | deep blue shadows, hard edges | heat haze, dust | `day` with high lit / low shade (add a preset) |
| Hot metal / forge | glowing orange-red metal (emissive > 1 so it blooms) | dark | sparks, smoke, heat shimmer | `glowMat`, `Sparks`, `Smoke` |
| Cathedral / hall | god rays through tall windows (stained glass tints them) | dark interior | motes in the shafts | `GodRays` (n 3, spread 1.6-2.4) + `Motes` |
| Inside a machine | radial ring of small lamps, top-down | black | glossy brass gears and balls | `heroMetal("brass")`, `topDown` |

**Hero objects are glossy PBR**, not toon: gold, brass, bronze and steel reflect a studio environment
(`studioEnv(gl)` = PMREM RoomEnvironment on `scene.environment`). Only the hero object gets this; the world stays
toon-shaded. That contrast is a big part of the look (`heroMetal(kind, rough)`, roughness 0.2-0.35).

**Card rim light**: the character cards get a rim in the key colour (warm by day / golden, blue under the moon),
`uRimCol` / `uRimK` per preset. Golden uses rimK 1.0, moon 0.9, night 0.75, day 0.35.

Tuning lessons from our stills:
- A visible moon must be IN FRAME: `shotMoon(id, s)` places it at NDC (-0.42, 0.72) of the shot's first SETTLED
  camera (s.a + 16, i.e. after the whip-in). If the shot has no sky, open it with `skyReveal` (hold on the moon,
  then tilt/crane down). Moon disc: crisp texture with faint maria, colour ~1.5 so bloom doesn't erase the maria,
  halo 4.5x the disc.
- A flare only appears when the sun is within the frame: golden shots need az <= ~8 deg in a 9:16 frame
  (az 30 is off-screen). Glow size 1.25 at 2 m; bigger washes the whole frame.
- Additive god rays need colours > 1 to read through the post chain (moonbeam (0.95, 1.15, 1.9), lamp cones
  (1.0, 0.66, 0.28)); they must be fog: false and depthWrite: false.
- Motes: radius ~0.025 and inside the shaft box only; near the lens they become white blobs.
- Golden haze: fog near 8, far 140, colour #f2a47a. Keep the post box / hero readable: check it is not washed pink.

## 2. Camera: the moves (all in `camkit.ts`)
Measured habits: the camera never stops; slow hero orbits ~25 deg per 2 s with a push; big reveals by crane;
very low and very high angles far more often than eye level; macro inserts with heavy DOF on the object.

| Move | Helper | When to use it |
|---|---|---|
| Hero orbit + push | `orbitPush(f, f0, c, r0, r1, h, a0, {degPerSec: 12})` | presenting the invention / object / treasure |
| Crane reveal | `craneReveal(f, f0, dur, from, to, look0, look1)` | from behind a blurred foreground (backs of a crowd, a cart) up to a huge crowd / city |
| Tilt follow | `tiltFollow(f, f0, dur, pos, target, y0, y1)` | smoke column rising, ball thrown up, something falling |
| Ground track | `groundTrack(f, xOf, z, side)` | lens 0.25 m above the road, fov ~62, walker / cart / rolling ball |
| Worm's eye | `wormsEye(f, f0, c, r, a0, top)` | kings, police, towers, machines towering over us |
| Top down | `topDown(f, f0, c, h0, h1, dur)` | tables, maps, beds, inside a machine (standing cards look flat: lay cards flat, see section 5) |
| Macro rack | `macroRack(f, f0, pos, look, near, far, fr0, fr1)` | tiny detail inserts; wire `focus` into dofAt |
| Sky reveal | `skyReveal(f, f0, hold, dur, pos0, pos1, sky, look1)` | open on the moon / sunset / smoke, tilt down onto the scene |
| Rush-in | `rushIn(f, f0, dur, pos0, look, endDist)` | punch words (ease-out ~10 f, then keep creeping) |
| Drift | `drift(f, f0, pos, dir, speed, look)` | lateral parallax past foreground columns / crowds |

Each returns `{ pos, look, fov, roll, focus? }`. `focus` is the distance to the subject: pass it to the DOF table so
foreground occluders blur. Tested in the pickpocket street (frames in `references/drama_frames/camkit_moves.jpg`):
top-down table, ground track, worm's eye on the police, crane over the crowd all read well.

## 3. Animation
- Objects land with physics: `bounceDrop(t, t0, h)` (drop + two bounces), then `squash(t, t0)` on impact.
- Pops and arrivals overshoot: `backOut`; springy settles: `elasticOut`.
- Nothing held is ever still: `idle(t, i, amp)` (sway + breathing) on held props, signs, lanterns.
- Smoke columns (`Smoke`: rising, growing, drifting puffs), sparks on metal contact (`Sparks` burst at t0),
  fireflies / dust (`Motes`, `Fireflies`).
- Props bend and wobble when stressed ("like a snake"): drive a bend uniform or per-segment rotation with
  `elasticOut`; never a stiff rotation.
- Crowds are big and always moving (cast.ts crowd lanes), with debris and particles in the air on big beats.

## 4. Blender
Not needed for the kit: everything is procedural three.js + Kenney CC0. Use Blender headless
(`/Applications/Blender.app/Contents/MacOS/Blender -b --python script.py`) only for a hero prop that needs real
modelling (an ornate machine, a dragon vessel): model, apply a Principled BSDF metal, export glTF to
`public/<name>/models/`, load with GLTFLoader and swap its materials for `heroMetal()` so it matches the env lighting.

## 5. Character motion (studied 2026-12-02, frame by frame)
Sources: "The Burglar Who Only Moved Furniture" and "How One Cart Stopped an Entire Army" (stepped at 1/30 s,
0.1-0.25 s and 0.6 s intervals; ~100 frames). Same cards as ours (bean head, stick limbs, flat 2D body in 3D),
but they ACT far more. Mapping to our code: `toon.ts` front/side/back bodies, `tilt` (whole body), `headTilt`,
`expr` schedules via `cyc()`, `seatH`, held `prop`s; cast.ts places the card.

**Principles**
1. **Animated on ones.** Every frame differs: limbs, body angle and position move continuously. No held poses,
   not even for listeners (they fidget). A pose change happens over 3-9 frames, never a pop of the whole body.
2. **Whole-body tilt is the main acting tool**, far bigger than our 1-7 deg walk lean:
   - pushing furniture: body ~60-70 deg toward the object, head leading, arms short and bent onto it, one leg
     bent, the other stretched back; gritted-teeth strain face; small 2-3 deg shove pulses while it moves.
   - peeking under / around something: body tips ~60 deg sideways from the feet toward the target, suspicious
     squint, then snaps back upright (~6 f).
   - sitting down: body tilts ~25 deg back as the hips drop (~6 f), lands on the seat, legs straight to the floor,
     a little settle bounce; face changes to content on landing.
   - laughing: lean back 10-15 deg, eyes closed, mouth open, hand on belly, small fast bounce.
3. **Head moves independently** of the body: head tilts of 10-25 deg toward whoever they're listening to,
   leaning a head on a partner's shoulder, quick look-arounds. Listeners tilt; speakers nod.
4. **Faces switch instantly on beats** (between two frames): smug → wide-eyed surprise mid-jump → smug again on
   landing. Expression changes every 0.5-1.5 s, timed to the narration words. Sweat drops, "!" and "?" on beats.
5. **Talking = mouth shapes per word.** The speaking character's mouth changes on every word (open O, flat,
   closed, grin); listeners' mouths stay shut. Small nod on stressed words.
6. **Gesture changes every ~0.6 s** while standing and talking: hand to chin, arms crossed, scratching the head,
   pointing, a raised palm, holding a mug, phone to ear. Never two identical gestures in a row.
7. **Views turn snappily**: front ↔ 3/4 side (face features slide to one side of the head, body drawn in profile)
   ↔ back view (no face, backpack / belt visible) swap within 1-3 frames as the character turns to walk away.
   Walking into depth is shown from the back; sneaking is 3/4 side with hands raised at chest height on tiptoe.
8. **Jumps are fast**: ~9 frames from push-off to landing. Push-off: lean forward, arms up. Air: body rotates
   ±15-20 deg (wobble), legs splayed with bent knees, arms flung out, surprise face. Landing: knees bend (crouch
   2-3 f), rebound upright, one arm raised, smug face.
9. **Lying down**: the card is rotated 90 deg (prone on a cart roof with the head raised and talking, or supine in
   bed seen top-down) with a 3D blanket over the lower body; hiding = the blanket rises to the eyes. So top-down
   shots CAN show characters if the card lies flat on the surface (correction to the camkit note).
10. **Props follow the hand** with weight: a bat swings up over the shoulder and back down to rest on the floor;
    a mug tips and pours a stream; a drill crank turns with the arm cycling; a sticker is slapped on with a step
    and a reach. Slippers / shoes are separate 3D props on the feet that swing when seated.
11. **Secondary characters react**: a pet's eyes close smugly, crowd heads turn toward the action, a partner
    looks over, sweat-drops on the worried one.
12. **Crowds and armies**: rows advancing with a head bob per step, banners swaying, each face different
    (grins, teeth, scowls); in the close shot the front row's faces cycle expressions out of phase.
13. **Characters ride moving things**: a seated card stays seated on a couch that slides across the room
    (time-lapse), and furniture moves in inch-steps with a ruler insert.

**How to do it in our code** (cast.ts per-frame posing; easing from drama.ts):
- Big leans: drive `tilt` with `backOut` / `ease` over 6-9 f to the action angle (60-70 push, ±60 peek, -25 sit),
  plus `idle()` breathing on top; pivot at the feet (`rotAbout` hip/sole) so the soles stay planted.
- Head: `headTilt` 10-25 toward the listener target, eased over ~5 f, re-aimed every 1-2 s.
- Expressions: schedule `expr` by word time (words.json), not by a fixed cycle, for the speaker; listeners use
  `cyc()` with 0.6-1.2 s periods and different phases.
- Lip sync: for the speaking character pick a mouth expr per word from the word's first vowel (a/o → open,
  e/i → grin, m/b/p → closed), switching on the word's start frame; closed between sentences.
- Gestures: a per-character list of held props/arm poses (`prop`: "point", "chin", "cross", "wave", ...) chosen per
  0.6 s slot from a seeded hash, blended over 4 f.
- Jumps: `bounceDrop`-style arc for y, `squash` on landing, body roll `±18 * sin` during flight, `expr` "shock"
  in the air.
- Turns: switch the card's view (front / side / back) on a whip or while the body is mid-step, never in a hold.
- Lying: rotate the card mesh 90 deg about its local x; add a blanket box over the hips.
