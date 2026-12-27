"""Poly Haven downloader (all assets are CC0: no credit needed, safe for monetised videos).

Usage (stdlib only, runs under `uv run --no-project python` OR Blender's bundled python):
  python polyhaven.py search hdris  [--cat skies] [--q "sunset clear"]
  python polyhaven.py search textures --cat rock --q sandstone
  python polyhaven.py search models --q barrel
  python polyhaven.py get <asset_id> [--res 2k]      -> prints the manifest JSON (local file paths)

Library use (shot.py does this):  from polyhaven import fetch; m = fetch("red_sandstone_wall", "2k")
  HDRI    -> {"type":"hdri", "hdr": "/abs/path.hdr"}
  texture -> {"type":"texture", "maps": {"diff","nor_gl","rough","disp","ao","arm","metal"...: path}}
  model   -> {"type":"model", "gltf": "/abs/path.gltf"}

Cache: $POLYHAVEN_CACHE or ~/polyhaven-cache/<type>/<id>/<res>/  (re-runs are free; md5-checked).
"""
import hashlib, json, os, sys, urllib.parse, urllib.request

API = "https://api.polyhaven.com"
UA = {"User-Agent": "cartoon-short-pipeline/1.0"}  # Poly Haven asks for a UA; keep it generic
CACHE = os.path.expanduser(os.environ.get("POLYHAVEN_CACHE", "~/polyhaven-cache"))
TYPES = {0: "hdri", 1: "texture", 2: "model"}
# texture map keys in the API -> short names we use
MAPS = {"Diffuse": "diff", "nor_gl": "nor_gl", "Rough": "rough", "Displacement": "disp",
        "AO": "ao", "arm": "arm", "Metal": "metal", "Bump": "bump", "Mask": "mask"}


def _get(path):
    with urllib.request.urlopen(urllib.request.Request(API + path, headers=UA), timeout=60) as r:
        return json.load(r)


def _download(url, dest, md5=None):
    if os.path.exists(dest) and (md5 is None or _md5(dest) == md5):
        return dest
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    tmp = dest + ".part"
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r, open(tmp, "wb") as f:
        while True:
            b = r.read(1 << 20)
            if not b:
                break
            f.write(b)
    if md5 and _md5(tmp) != md5:
        os.remove(tmp)
        raise RuntimeError(f"md5 mismatch for {url}")
    os.replace(tmp, dest)
    return dest


def _md5(p):
    h = hashlib.md5()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def _pick_res(d, res):
    """Use the requested res if offered, else the nearest smaller one, else the smallest."""
    order = ["1k", "2k", "4k", "8k", "16k"]
    if res in d:
        return res
    have = [r for r in order if r in d]
    smaller = [r for r in have if order.index(r) < order.index(res)]
    return (smaller or have)[-1 if smaller else 0]


def search(type_, cat=None, q=None):
    path = f"/assets?t={type_}" + (f"&c={urllib.parse.quote(cat)}" if cat else "")
    assets = _get(path)
    words = (q or "").lower().split()
    out = []
    for aid, a in assets.items():
        hay = " ".join([aid, a.get("name", ""), *a.get("tags", []), *a.get("categories", [])]).lower()
        if all(w in hay for w in words):
            out.append((a.get("download_count", 0), aid, a.get("name", "")))
    return [(aid, name) for _, aid, name in sorted(out, reverse=True)]


def fetch(asset_id, res="2k"):
    base_dir = None
    info = _get(f"/info/{asset_id}")
    kind = TYPES[info["type"]]
    files = _get(f"/files/{asset_id}")
    man = {"id": asset_id, "type": kind, "name": info.get("name"), "license": "CC0"}

    if kind == "hdri":
        r = _pick_res(files["hdri"], res)
        f = files["hdri"][r]["hdr"]
        base_dir = os.path.join(CACHE, "hdri", asset_id, r)
        man["res"] = r
        man["hdr"] = _download(f["url"], os.path.join(base_dir, os.path.basename(f["url"])), f["md5"])

    elif kind == "texture":
        man["maps"] = {}
        r = _pick_res(files["Diffuse"], res)
        base_dir = os.path.join(CACHE, "texture", asset_id, r)
        man["res"] = r
        for key, short in MAPS.items():
            if key not in files:
                continue
            rr = _pick_res(files[key], r)
            fmt = "jpg" if "jpg" in files[key][rr] else next(iter(files[key][rr]))
            f = files[key][rr][fmt]
            man["maps"][short] = _download(f["url"], os.path.join(base_dir, os.path.basename(f["url"])), f["md5"])

    else:  # model
        r = _pick_res(files["gltf"], res)
        g = files["gltf"][r]["gltf"]
        base_dir = os.path.join(CACHE, "model", asset_id, r)
        man["res"] = r
        man["gltf"] = _download(g["url"], os.path.join(base_dir, os.path.basename(g["url"])), g["md5"])
        for rel, f in g.get("include", {}).items():
            _download(f["url"], os.path.join(base_dir, rel), f["md5"])

    with open(os.path.join(base_dir, "manifest.json"), "w") as fh:
        json.dump(man, fh, indent=1)
    return man


def _cli(argv):
    if len(argv) < 2 or argv[0] not in ("search", "get"):
        print(__doc__)
        return 1
    opts = {argv[i][2:]: argv[i + 1] for i in range(2, len(argv) - 1) if argv[i].startswith("--")}
    if argv[0] == "search":
        for aid, name in search(argv[1], opts.get("cat"), opts.get("q"))[:40]:
            print(f"{aid:40s} {name}")
    else:
        print(json.dumps(fetch(argv[1], opts.get("res", "2k")), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(_cli(sys.argv[1:]))
