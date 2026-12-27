"""Build and render ONE shot in Blender from a JSON spec (Blender 5.3, headless).

  B=/Applications/Blender.app/Contents/MacOS/Blender
  $B -b --factory-startup -P shot.py -- shot.json                # full shot -> PNG sequence
  $B -b --factory-startup -P shot.py -- shot.json --frame 45     # one still (look checks)
  $B -b --factory-startup -P shot.py -- shot.json --preview      # half res, low samples
  $B -b --factory-startup -P shot.py -- shot.json --save x.blend # also save the scene (open it in Blender to tweak)

Paths in the spec are relative to the spec file. "polyhaven:<id>" anywhere a texture/HDRI/model is
expected downloads it through polyhaven.py (cached in ~/polyhaven-cache). See SPEC.md for every field.
"""
import json, math, os, random, sys, time

import bpy
from mathutils import Euler, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import polyhaven  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SPEC_PATH = os.path.abspath(ARGS[0])
SPEC_DIR = os.path.dirname(SPEC_PATH)
S = json.load(open(SPEC_PATH))
FLAG = lambda n: n in ARGS
OPT = lambda n, d=None: ARGS[ARGS.index(n) + 1] if n in ARGS else d
THREE = S.get("coords", "blender") == "threejs"  # three.js Y-up -> Blender Z-up

scene = bpy.context.scene


# ---------- helpers ----------
def P(v):
    """Position from the spec -> Blender Vector."""
    x, y, z = v
    return Vector((x, -z, y)) if THREE else Vector((x, y, z))


def R(v):
    """Euler degrees from the spec -> Blender Euler (radians)."""
    rx, ry, rz = [math.radians(a) for a in v]
    return Euler((rx, -rz, ry)) if THREE else Euler((rx, ry, rz))


def path(p):
    return p if os.path.isabs(p) else os.path.join(SPEC_DIR, p)


def ph(ref, res="2k"):
    """'polyhaven:<id>' -> manifest dict, else None."""
    if isinstance(ref, str) and ref.startswith("polyhaven:"):
        return polyhaven.fetch(ref.split(":", 1)[1], res)
    return None


def new_coll(name, hide=False):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    if hide:
        bpy.context.view_layer.layer_collection.children[c.name].exclude = True
    return c


def link(obj, coll):
    for c in obj.users_collection:
        c.objects.unlink(obj)
    coll.objects.link(obj)


def nodes(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    return nt, nt.nodes.new


def look_quat(pos, target, roll_deg=0.0):
    q = (target - pos).to_track_quat("-Z", "Y")
    return q @ Quaternion((0, 0, 1), math.radians(roll_deg))


# ---------- reset ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
W, H = S.get("res", [1080, 1920])
scale = 0.5 if FLAG("--preview") else 1.0
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, int(100 * scale)
r.fps = S.get("fps", 30)
f0, f1 = S.get("frames", [1, 60])
if OPT("--range"):  # e.g. --range 1:8 to time or re-render part of a shot
    f0, f1 = [int(x) for x in OPT("--range").split(":")]
scene.frame_start, scene.frame_end = f0, f1

# ---------- engine ----------
eng = S.get("engine", "eevee")
samples = S.get("samples", 24 if eng == "eevee" else 128)
if FLAG("--preview"):
    samples = max(8, samples // 4)
if eng == "cycles":
    r.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    scene.cycles.device = "GPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = S.get("bounces", 6)
else:
    r.engine = "BLENDER_EEVEE"
    e = scene.eevee
    e.taa_render_samples = samples
    e.use_raytracing = S.get("raytracing", False)  # on only for glossy hero-metal shots (~3x slower)
    e.use_shadows = True
mb = S.get("camera", {}).get("motion_blur", 0.5)
r.use_motion_blur = mb > 0
if mb > 0:
    r.motion_blur_shutter = mb
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = S.get("look", "AgX - Punchy")
scene.view_settings.exposure = S.get("exposure", 0.0)
r.film_transparent = False

# ---------- world (HDRI sky) ----------
wd = S.get("world", {})
world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
wn = world.node_tree
wn.nodes.clear()
out = wn.nodes.new("ShaderNodeOutputWorld")
bg = wn.nodes.new("ShaderNodeBackground")
bg.inputs["Strength"].default_value = wd.get("strength", 1.0)
m = ph(wd.get("hdri"), wd.get("res", "2k"))
if m or wd.get("hdri"):
    env = wn.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(m["hdr"] if m else path(wd["hdri"]))
    tc = wn.nodes.new("ShaderNodeTexCoord")
    mp = wn.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value[2] = math.radians(wd.get("rot", 0))
    wn.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    wn.links.new(mp.outputs["Vector"], env.inputs["Vector"])
    col = env.outputs["Color"]
    if wd.get("saturation", 1.0) != 1.0:  # push the sky toward the saturated cartoon look
        hs = wn.nodes.new("ShaderNodeHueSaturation")
        hs.inputs["Saturation"].default_value = wd["saturation"]
        wn.links.new(col, hs.inputs["Color"])
        col = hs.outputs["Color"]
    wn.links.new(col, bg.inputs["Color"])
else:
    bg.inputs["Color"].default_value = (*wd.get("color", [0.45, 0.65, 1.0]), 1)
wn.links.new(bg.outputs["Background"], out.inputs["Surface"])

# ---------- sun ----------
sd = S.get("sun")
if sd:
    ld = bpy.data.lights.new("Sun", "SUN")
    ld.energy = sd.get("power", 4.0)
    ld.color = sd.get("color", [1.0, 0.95, 0.88])
    ld.angle = math.radians(sd.get("angle", 2.0))  # bigger = softer shadows
    sun = bpy.data.objects.new("Sun", ld)
    scene.collection.objects.link(sun)
    az, el = math.radians(sd.get("az", 40)), math.radians(sd.get("el", 30))
    to_sun = Vector((math.cos(el) * math.sin(az), -math.cos(el) * math.cos(az), math.sin(el)))
    sun.rotation_mode = "QUATERNION"
    sun.rotation_quaternion = (-to_sun).to_track_quat("-Z", "Y")

for i, pl in enumerate(S.get("lights", [])):  # practical lights: lamps, braziers, windows
    ld = bpy.data.lights.new(f"L{i}", pl.get("type", "POINT"))
    ld.energy = pl.get("power", 200)
    ld.color = pl.get("color", [1.0, 0.6, 0.3])
    ld.shadow_soft_size = pl.get("radius", 0.2)
    o = bpy.data.objects.new(f"L{i}", ld)
    o.location = P(pl["loc"])
    scene.collection.objects.link(o)


# ---------- materials ----------
def pbr_from_texture(name, ref, tile=2.0, res="2k", tint=None):
    """Poly Haven texture set -> Principled material, tiled every `tile` metres (object-space)."""
    m = ph(ref, res)
    maps = m["maps"] if m else {k: path(v) for k, v in ref.items()}
    mat = bpy.data.materials.new(name)
    nt, N = nodes(mat)
    o = N("ShaderNodeOutputMaterial")
    b = N("ShaderNodeBsdfPrincipled")
    nt.links.new(b.outputs[0], o.inputs["Surface"])
    tc, mp = N("ShaderNodeTexCoord"), N("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1 / tile)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])

    def tex(key, colour):
        if key not in maps:
            return None
        t = N("ShaderNodeTexImage")
        t.image = bpy.data.images.load(maps[key])
        if not colour:
            t.image.colorspace_settings.name = "Non-Color"
        t.projection = "BOX"
        t.projection_blend = 0.2
        nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
        return t

    d = tex("diff", True)
    if d:
        c = d.outputs["Color"]
        if tint:
            mix = N("ShaderNodeMix")
            mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
            mix.inputs[0].default_value = 1.0
            nt.links.new(c, mix.inputs[6])
            mix.inputs[7].default_value = (*tint, 1)
            c = mix.outputs[2]
        nt.links.new(c, b.inputs["Base Color"])
    rg = tex("rough", False)
    if rg:
        nt.links.new(rg.outputs["Color"], b.inputs["Roughness"])
    nm = tex("nor_gl", False)
    if nm:
        n = N("ShaderNodeNormalMap")
        nt.links.new(nm.outputs["Color"], n.inputs["Color"])
        nt.links.new(n.outputs["Normal"], b.inputs["Normal"])
    return mat


HERO = {  # glossy hero-object presets (same idea as heroMetal() in drama.ts)
    "gold": ([1.0, 0.71, 0.29], 1, 0.18), "brass": ([0.89, 0.67, 0.36], 1, 0.25),
    "bronze": ([0.80, 0.50, 0.28], 1, 0.3), "copper": ([0.95, 0.55, 0.40], 1, 0.22),
    "steel": ([0.75, 0.76, 0.78], 1, 0.2), "iron": ([0.45, 0.45, 0.46], 1, 0.45),
    "pewter": ([0.62, 0.63, 0.64], 1, 0.3), "porcelain": ([0.95, 0.95, 0.93], 0, 0.08),
}


def hero_mat(kind):
    col, metal, rough = HERO[kind]
    mat = bpy.data.materials.new("hero_" + kind)
    nt, N = nodes(mat)
    b = N("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    nt.links.new(b.outputs[0], N("ShaderNodeOutputMaterial").inputs["Surface"])
    return mat


def card_mat(name, img_spec, flat):
    """Cartoon card: lit diffuse + `flat` emission so it stays bright and graphic, alpha cut-out."""
    mat = bpy.data.materials.new(name)
    nt, N = nodes(mat)
    t = N("ShaderNodeTexImage")
    t.interpolation = "Cubic"
    if isinstance(img_spec, dict):  # image sequence: poses / walk cycles / lip sync, one PNG per frame
        t.image = bpy.data.images.load(path(img_spec["path"]))
        t.image.source = "SEQUENCE"
        u = t.image_user
        u.frame_duration = img_spec["frames"]
        u.frame_start = img_spec.get("start", f0)
        u.use_auto_refresh = True
        u.use_cyclic = img_spec.get("cyclic", False)
    else:
        t.image = bpy.data.images.load(path(img_spec))
    t.image.alpha_mode = "STRAIGHT"
    dif = N("ShaderNodeBsdfDiffuse")
    em = N("ShaderNodeEmission")
    em.inputs["Strength"].default_value = flat
    add = N("ShaderNodeAddShader")
    tr = N("ShaderNodeBsdfTransparent")
    mix = N("ShaderNodeMixShader")
    o = N("ShaderNodeOutputMaterial")
    nt.links.new(t.outputs["Color"], dif.inputs["Color"])
    nt.links.new(t.outputs["Color"], em.inputs["Color"])
    nt.links.new(dif.outputs[0], add.inputs[0])
    nt.links.new(em.outputs[0], add.inputs[1])
    nt.links.new(t.outputs["Alpha"], mix.inputs["Fac"])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(add.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], o.inputs["Surface"])
    return mat, t.image


# ---------- ground ----------
WORLD = new_coll("World")
gd = S.get("ground")
if gd:
    sx, sy = gd.get("size", [200, 200])
    bpy.ops.mesh.primitive_plane_add(size=1)
    g = bpy.context.object
    g.name = "Ground"
    g.scale = (sx, sy, 1)
    bpy.ops.object.transform_apply(scale=True)
    if gd.get("relief", 0) > 0:  # rolling hills, flattened near the action area
        sub = g.modifiers.new("sub", "SUBSURF")
        sub.subdivision_type, sub.levels, sub.render_levels = "SIMPLE", 7, 7
        tex = bpy.data.textures.new("relief", "CLOUDS")
        tex.noise_scale = gd.get("relief_scale", 25)
        dm = g.modifiers.new("relief", "DISPLACE")
        dm.texture, dm.strength, dm.mid_level = tex, gd["relief"], 0.0
        vg = g.vertex_groups.new(name="far")
        bpy.ops.object.modifier_apply(modifier="sub")  # real vertices so the flat-centre weights below work
        flat_r = gd.get("flat_radius", 15)
        for v in g.data.vertices:
            d = Vector((v.co.x, v.co.y)).length
            vg.add([v.index], min(1.0, max(0.0, (d - flat_r) / flat_r)), "REPLACE")
        dm.vertex_group = "far"
    if gd.get("texture"):
        g.data.materials.append(pbr_from_texture("ground", gd["texture"], gd.get("tile", 3.0),
                                                 gd.get("res", "2k"), gd.get("tint")))
    link(g, WORLD)

# ---------- models (Poly Haven or local glTF/GLB), instanced so repeats are cheap ----------
LIB = new_coll("Library", hide=True)
_lib = {}


def library(src, res="1k", material=None):
    key = (src, res, material)
    if key in _lib:
        return _lib[key]
    m = ph(src, res)
    fp = m["gltf"] if m else path(src)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=fp)
    objs = [o for o in bpy.data.objects if o not in before]
    c = bpy.data.collections.new("lib_" + os.path.basename(src).replace(":", "_"))
    LIB.children.link(c)
    for o in objs:
        link(o, c)
        if material and o.type == "MESH":
            o.data.materials.clear()
            o.data.materials.append(hero_mat(material))
    _lib[key] = c
    return c


def instance(coll, loc, rot=(0, 0, 0), scl=1.0, parent_coll=WORLD):
    e = bpy.data.objects.new(coll.name + "_inst", None)
    e.instance_type, e.instance_collection = "COLLECTION", coll
    e.location, e.rotation_euler = loc, rot
    e.scale = (scl,) * 3 if not isinstance(scl, (list, tuple)) else scl
    parent_coll.objects.link(e)
    return e


for md in S.get("models", []):
    c = library(md["src"], md.get("res", "1k"), md.get("material"))
    instance(c, P(md.get("loc", [0, 0, 0])), R(md.get("rot", [0, 0, 0])), md.get("scale", 1.0))

for sc in S.get("scatter", []):  # fill wide shots: rocks, shrubs, fences, poles
    c = library(sc["src"], sc.get("res", "1k"))
    rnd = random.Random(sc.get("seed", 1))
    (x0, y0), (x1, y1) = sc["area"]
    keep_out = sc.get("keep_out", [])  # [[x,y,radius], ...] (spec coords) e.g. the rails / the path
    lo, hi = sc.get("scale", [0.7, 1.3])
    n = 0
    while n < sc.get("count", 30):
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        if any(math.hypot(x - kx, y - ky) < kr for kx, ky, kr in keep_out):
            continue
        pos = P([x, 0, y]) if THREE else Vector((x, y, 0))
        instance(c, pos, Euler((0, 0, rnd.uniform(0, 6.283))), rnd.uniform(lo, hi))
        n += 1

# ---------- cartoon cards ----------
CARDS = new_coll("Cards")
card_obj = {}
for cd in S.get("cards", []):
    name = cd["name"]
    mat, img = card_mat("card_" + name, cd.get("seq") or cd["img"], cd.get("flat", 0.55))
    w_px, h_px = img.size if img.size[0] else (600, 1000)
    hgt = cd.get("height", 1.7)
    wid = hgt * w_px / h_px
    # mesh: standing plane facing -Y, origin at the soles (bottom centre)
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-wid / 2, 0, 0), (wid / 2, 0, 0), (wid / 2, 0, hgt), (-wid / 2, 0, hgt)], [], [(0, 1, 2, 3)])
    me.uv_layers.new().data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
    me.materials.append(mat)
    card = bpy.data.objects.new(name, me)
    pivot = bpy.data.objects.new(name + "_pivot", None)  # billboards toward the camera, stays upright
    CARDS.objects.link(pivot)
    CARDS.objects.link(card)
    card.parent = pivot
    pivot.location = P(cd.get("loc", [0, 0, 0]))
    if not cd.get("shadow", True):
        card.visible_shadow = False
    card_obj[name] = (pivot, card, cd)

# ---------- camera ----------
cd = S["camera"]
cam_data = bpy.data.cameras.new("Cam")
cam_data.sensor_fit, cam_data.sensor_height = "VERTICAL", 24.0
cam_data.clip_start, cam_data.clip_end = 0.05, 5000
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam.rotation_mode = "QUATERNION"
# BEZIER = eased glide (default), LINEAR = constant-speed push, CONSTANT = hold/jump. Set before keying
# (Blender 5 actions are layered, so editing fcurves afterwards is awkward).
bpy.context.preferences.edit.keyframe_new_interpolation_type = cd.get("interp", "BEZIER")
prev = None
for k in cd["keys"]:
    f = k["f"]
    pos, tgt = P(k["pos"]), P(k["look"])
    q = look_quat(pos, tgt, k.get("roll", 0))
    if prev is not None and prev.dot(q) < 0:
        q.negate()
    prev = q
    cam.location, cam.rotation_quaternion = pos, q
    cam_data.lens = 12.0 / math.tan(math.radians(k.get("fov", 40)) / 2)  # vertical fov like three.js
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_quaternion", frame=f)
    cam_data.keyframe_insert("lens", frame=f)

dof = cd.get("dof")
if dof:
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = dof.get("fstop", 2.8)
    if dof.get("focus_card") in card_obj:
        cam_data.dof.focus_object = card_obj[dof["focus_card"]][1]
    else:
        cam_data.dof.focus_distance = dof.get("dist", 5.0)

# billboard: pivots turn toward the camera around Z only
for name, (pivot, card, c) in card_obj.items():
    if c.get("billboard", True):
        con = pivot.constraints.new("LOCKED_TRACK")
        con.target, con.track_axis, con.lock_axis = cam, "TRACK_NEGATIVE_Y", "LOCK_Z"
    for k in c.get("keys", []):  # {"f", "loc", "tilt" (deg, body lean pivoting at the feet), "scale"}
        if "loc" in k:
            pivot.location = P(k["loc"])
            pivot.keyframe_insert("location", frame=k["f"])
        if "tilt" in k:
            card.rotation_euler = (0, math.radians(k["tilt"]), 0)
            card.keyframe_insert("rotation_euler", frame=k["f"])
        if "scale" in k:
            s = k["scale"]
            card.scale = (s, 1, s) if not isinstance(s, list) else (s[0], 1, s[1])  # [x,z] squash/stretch
            card.keyframe_insert("scale", frame=k["f"])

# ---------- ink outlines (Freestyle), never on cards. OFF by default: lines are drawn after DOF
# (stay sharp on blurred background) and break into dashes on photoscans. Use on clean hero props / low-poly sets.
ink = S.get("ink")
if ink:
    r.use_freestyle = True
    r.line_thickness_mode = "ABSOLUTE"
    r.line_thickness = ink.get("thickness", 1.6) * scale * (H / 1920)
    fs = bpy.context.view_layer.freestyle_settings
    ls = fs.linesets[0] if fs.linesets else fs.linesets.new("ink")
    ls.select_by_collection, ls.collection, ls.collection_negation = True, CARDS, "EXCLUSIVE"
    ls.select_silhouette = ls.select_border = True
    ls.select_crease = ink.get("crease", False)  # photoscans: crease lines turn to noise
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new("ink")
    ls.linestyle.color = ink.get("color", [0.08, 0.05, 0.07])
    ls.linestyle.alpha = ink.get("alpha", 0.9)

# ---------- output ----------
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGB"
out_dir = path(S.get("out", "out/" + os.path.splitext(os.path.basename(SPEC_PATH))[0]))
os.makedirs(out_dir, exist_ok=True)
if OPT("--save"):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OPT("--save")))
t0 = time.time()
if OPT("--frame"):
    scene.frame_set(int(OPT("--frame")))
    r.filepath = os.path.join(out_dir, f"still_{int(OPT('--frame')):04d}.png")
    bpy.ops.render.render(write_still=True)
    print("WROTE", r.filepath)
else:
    r.filepath = os.path.join(out_dir, "")
    bpy.ops.render.render(animation=True)
    print("WROTE", out_dir, f"{f1 - f0 + 1} frames")
print(f"RENDER_SECONDS {time.time() - t0:.1f}")
