# Engagement notes: second reference short (biology explainer, studied 2026-11-20)
Private study only. Same style family as STYLE_BIBLE.md: flat 2D cartoon cards in a 3D toon world.
A 44 s medical-paradox story (a poisoning cured by something that sounds absurd). About 800k views, 1.8 % like rate.
Never copy its story, characters, metaphors or shots. Take the techniques below, not the content.

## Measured
- 720x1280, 30 fps, 44 s. **Zero hard cuts**: scene detection at a 0.3 threshold found nothing. The whole video is one continuous camera.
- Voice: 154 words in 44 s, about **3.5 words/s**, with **no gap > 0.25 s** anywhere. Light music bed under the whole thing.
- Voice starts on frame 1, and the first frame already shows the action (the man drinking the bright green liquid).

## Camera techniques
1. **Never still.** Every shot pushes in, drifts or orbits. The talking shots creep in too.
2. **Shot size follows the word type.**
   - Extreme close-up on emotional or punch words ("lethal", "drunk", "biology", "straight").
   - Wide or medium shots on setups and facts ("rushed to the ER", "the nurses were horrified").
   - The ECU is a fast push from the medium shot, not a cut.
3. **Travel by blur, not by cut.** The garage-to-hospital change is one fast swish across the floor and out of the window, blurred enough that the jump is hidden. ER-to-body and back work the same way with whip-pans. (Our pipeline: a fast smootherstep glide through a doorway, window or tube, plus motion blur and an `XFADE` hidden at peak speed.)
4. **Reveal framing.** The camera pans to the IV stand and lands on the bag just as the word arrives: the bag is a labelled vodka bottle. Hold the punchline prop out of frame until its word.
5. **Witness shot.** Over-the-shoulder framing with two reacting characters big in the foreground (shocked faces) and the subject small behind. The viewer's reaction is acted out for them.
6. **Tracking shots inside the metaphor world.** Slow lateral drift along the conveyor belt, then a whip back to reality. A low tracking shot past the key object ("untouched") on the resolution word.
7. **Bookend wide.** The last shot pulls back to the opening location in a wide shot, with the character's state changed (sunglasses, a bottle beside the bed, the doctor grinning). It's loop-friendly, and the jump back to frame 1 feels natural.

## Story and visual techniques
- **A "but" chain.** Each beat contradicts the last one: dying → *but* the doctor gives alcohol → nurses horrified → *but* "he wasn't crazy, he was hacking biology" → the substance isn't toxic → *but* the body makes it toxic → punchline. Every "but" reopens a curiosity gap.
- **Reframe line before the pivot:** "He wasn't [what it looks like]. He was [clever version]." Then "You see," and the mechanism.
- **The explanation happens in a metaphor world.** The body organ becomes a place with jobs: a factory, a conveyor belt, a VIP line with a bouncer, velvet rope and a "PRIORITY" sign, and tunnels in the background. Abstract ranking or chemistry becomes a social scene everyone understands.
- **Substances as characters.** Each molecule or droplet is a tiny cartoon with a face: the harmless one smiles, the toxic product has angry eyes and a skull icon, and the "VIP" one is waved through. Good vs. bad is readable on mute.
- **Colour-world switch.** Real world = pale, clinical, low-saturation mint and white. Metaphor world = fully saturated red and orange. The colour change alone says "we're inside now".
- **One hero hue.** The poison is a neon green that appears nowhere else, so the eye tracks it through every location (bottle, mouth, droplets, kidney).
- **Prop gags as state.** The changes are shown with small props: a green sick face, a heart over his cap when drunk-happy, a "DAY 1" calendar for the time skip, sunglasses for the hangover.
- **Readable without sound.** Every sentence has its own literal picture, so the story works with the volume off.
- **Captions:** 2-3 words, centred, white with the key word in yellow. Superseded 2026-11-26: captions are ON for every Short, one word at a time, white with a black outline at ~69 % height (see VIRAL_PLAYBOOK.md §5).

## Ending formula
The punchline line ("…by giving him a massive hangover") is a callback that turns the scary premise into a joke. It plays over the bookend wide shot, and the video ends on the last word.
