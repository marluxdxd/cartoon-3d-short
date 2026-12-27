# shot.json reference (templates/blender/shot.py)

One JSON file = one shot (matches one `SHOTS` entry in story.ts). Paths are relative to the JSON file.
Anywhere an asset is expected, `"polyhaven:<id>"` downloads it (CC0, cached in `~/polyhaven-cache`).
Find ids with `uv run --no-project python polyhaven.py search hdris|textures|models [--cat c] [--q words]`.

| field | default | meaning |
|---|---|---|
| `res` | `[1080,1920]` | render size. Render 1080x1920 and let Remotion scale to 2K (`--scale 1.3333`) |
| `fps`, `frames` | `30`, `[1,60]` | frame range of this shot (use story frame numbers so voice timing lines up) |
| `coords` | `"blender"` | `"threejs"` = positions written Y-up like story.ts `CAMS` ([x,y,z] -> Blender [x,-z,y]) |
| `engine` | `"eevee"` | `"cycles"` = Metal GPU path tracing, best light, ~5-10x slower |
| `samples` | eevee 24, cycles 128 | `--preview` divides by 4 |
| `raytracing` | `false` | Eevee ray-traced reflections. Turn on for shots where a glossy hero object fills the frame |
| `look`, `exposure` | `"AgX - Punchy"`, `0` | colour management (AgX). Punchy = saturated cartoon look |
| `world.hdri` | – | `polyhaven:<id>` sky. `strength`, `rot` (deg, turns the sky/sun position), `saturation` (1.3-1.4 = cartoon-blue sky), `res` |
| `world.color` | blue | flat sky when no HDRI |
| `sun` | none | `az`, `el` (deg), `power` (~4-5 day, 1.5 golden), `color`, `angle` (deg; bigger = softer shadow) |
| `lights[]` | – | practicals: `{type: POINT/SPOT/AREA, loc, power (W), color, radius}` for lamps, braziers, windows |
| `ground` | none | `size [x,y]` m, `texture` (polyhaven id), `tile` (m per repeat), `tint` rgb multiply, `relief` (hill height m), `relief_scale`, `flat_radius` (flat area round the action) |
| `models[]` | – | `{src: polyhaven:<id> or path.glb/.gltf, loc, rot (deg), scale, res, material}`. `material` = hero preset: gold, brass, bronze, copper, steel, iron, pewter, porcelain |
| `scatter[]` | – | fill wide shots: `{src, count, area [[x0,y0],[x1,y1]], scale [lo,hi], seed, keep_out [[x,y,r],...]}` (instanced, cheap) |
| `cards[]` | – | `{name, img: png | seq: {path, frames, start, cyclic}, height (m), loc, flat (0-1 emission, 0.8 = bright cartoon), billboard (true), shadow (true), keys: [{f, loc, tilt (deg, lean pivoting at the feet), scale (n or [x,z] squash)}]}` |
| `camera.keys[]` | required | `{f, pos, look, fov (vertical deg, like three.js), roll (deg)}`; eased between keys |
| `camera.interp` | `"BEZIER"` | `LINEAR` for constant-speed pushes, `CONSTANT` for holds |
| `camera.dof` | none | `{focus_card: name | dist: m, fstop}`. 1.2 = heavy cartoon blur on MCUs, 4+ for wides |
| `camera.motion_blur` | `0.5` | shutter in frames, 0 = off |
| `ink` | off | Freestyle lines `{thickness, color, alpha, crease}`. Cards never get ink. Only for clean hero props / low-poly sets: lines are drawn after DOF (stay sharp on blurred backgrounds) and turn into dashes on photoscans |
| `out` | `out/<json name>` | folder for `0001.png ...` |

CLI flags: `--frame N` (one still), `--range a:b`, `--preview`, `--save scene.blend` (open it in Blender to tweak by hand).

Measured on the Apple M1 (desert example, 1080x1920, 2 cliffs + 70 scattered props, DOF + motion blur):
- Eevee 24 samples, raytracing off: **~3.6 s/frame** (a 65 s short = ~2 h). Looks almost the same as 64 samples.
- Eevee 64 samples, raytracing on: ~10 s/frame (~5.5 h per short). Use per shot, not for the whole video.
- Each run spends ~10-20 s loading assets and compiling shaders before frame 1.
