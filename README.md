# cartoon-3d-short — a free Claude skill

The free Claude skill from the WoozyClipz video about making Rick's Clips-style cartoon shorts.

It makes 55-70 s vertical story shorts: flat 2D cartoon characters in a colourful 3D world, with ink outlines, dramatic lighting, glossy hero objects, cameras that never stop moving, voice narration, captions, sound effects and music. Everything renders on your own computer, with no AI video generator.

## Credit
This skill started from a free, MIT-licensed skill by **Mr omi** (see `LICENSE`). On top of it we added:
- **The story engine** (`references/VIRAL_PLAYBOOK.md`): the beats that hits use and flops skip, measured on a top channel's biggest Shorts against one of its flops.
- **The drama kit** (`references/DRAMA_NOTES.md`, `templates/story2/src/drama.ts`): one motivated key light, opposite-colour shadows, glowing practicals, glossy hero props and a camera-move kit.
- **The Blender pipeline** (`templates/blender/`): Eevee renders with free CC0 skies, textures and models from Poly Haven.
- **Fixes from building it**: sight lines so nobody walks in front of the hero, measuring props before scaling, seated characters that don't clip into thrones, and frame-by-frame flicker checks.

The private study material (reference frames, contact sheets and measurement reports) is not included.

## What you need
- [Claude Code](https://claude.com/claude-code)
- [Blender](https://www.blender.org/) 4.x (free)
- Node, Python 3 and ffmpeg
- An [ElevenLabs](https://elevenlabs.io/) account for the voice

## Install
1. Copy the `cartoon-3d-short` folder into `~/.claude/skills/`.
2. In Claude Code, say: *"Use the cartoon short skill and make a short about …"*, or ask it for ten true stories nobody has made a short about.
3. You can also ask Claude to set up Blender, Node and ffmpeg for you.

## Tips
- The story matters more than the look. Pick something true: a person with a strange idea, people laughing at them, a warning nobody hears, and the moment they're proven right.
- Keep your laptop plugged in and awake while it renders (about two hours per short on an M1 MacBook).
