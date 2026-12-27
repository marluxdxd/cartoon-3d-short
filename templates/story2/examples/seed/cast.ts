// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts, Expr, SKIN } from "./toon";
import { FPS, SHOTS, V3, clamp01, smooth, EMP_T, EMP_A, BOY, POT, RIV_Y, DOOR, BUSH, FENCE_X, BOY_BACK, CAULDRON, empWalk, E0, HANDS, T_TOSS, T_CATCH, T_POT, T_SOIL, T_STOP, T_LAUGH, T_UNTIL, T_SILENT, T_LIE, T_CROWN, T_PACKED } from "./story";
import { KIDS, RIVAL_COURT, gateWalkers, HOOK_CROWD } from "./crowd";

import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" | "night" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
// eslint-disable-next-line
export const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];

const lidAt = (t: number, i: number, swaps: number[] = []): number => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden" | "night", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.15, 0.16, 0.3] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};


// ---------------- our cast ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
const EMPEROR: Outfit = { jacket: "#f2c230", dress: "#e8b23a", pants: "#7a2a2a", boots: "#2a2730", hat: "mian", hair: "#d8d4ce", beard: "#f4f1ea", moustache: "#f4f1ea", skin: "#f2c7a4", build: "stout" };
const BOYO = (crowned: boolean): Outfit => ({ jacket: "#3f6fb5", pants: "#2a3a5a", boots: "#2a2730", hat: crowned ? "mian" : "bun", hair: "#1e1a18", skin: "#f5c9a0", build: "kid", collar: "#f4f1ea" });
const RIVAL: Outfit = { jacket: "#e8844a", pants: "#7a2a2a", boots: "#2a2730", hat: "spiky", hair: "#1e1a18", skin: "#ecd0b6", build: "kid", collar: "#f2e6c8" };
const KIDO: Outfit[] = [
  { jacket: "#c8323a", pants: "#3a2a20", boots: "#2a2730", hat: "bun", hair: "#1e1a18", skin: "#f5c9a0", build: "kid" },
  { jacket: "#3f8a4f", pants: "#2a3a2a", boots: "#2a2730", hat: "long", hair: "#1e1a18", skin: "#ecd0b6", build: "kid", dress: "#3f8a4f" },
  { jacket: "#8a5aa8", pants: "#3a2a40", boots: "#2a2730", hat: "spiky", hair: "#2a2420", skin: "#f2c7a4", build: "kid" },
  { jacket: "#e89ab8", pants: "#5a2a3a", boots: "#2a2730", hat: "bun", hair: "#1e1a18", skin: SKIN, build: "kid", dress: "#e89ab8" },
  { jacket: "#2fb0a0", pants: "#1f4a50", boots: "#2a2730", hat: "hair", hair: "#1e1a18", skin: "#c99067", build: "kid" },
  { jacket: "#f2c230", pants: "#7a5a2a", boots: "#2a2730", hat: "bun", hair: "#3a2a20", skin: "#f5c9a0", build: "kid", collar: "#f4f1ea" },
  { jacket: "#3a5a9a", pants: "#2a2a40", boots: "#2a2730", hat: "long", hair: "#2a2420", skin: "#ecd0b6", build: "kid", dress: "#3a5a9a" },
  { jacket: "#b8643f", pants: "#4a2a20", boots: "#2a2730", hat: "spiky", hair: "#1e1a18", skin: "#d9a878", build: "kid" },
];
const GUARD: Outfit = { jacket: "#c8323a", pants: "#2a2730", boots: "#2a2730", hat: "helmet", cap: "#c8a040", vest: "#3a3640", skin: "#ecd0b6", moustache: "#2a2420" };
const VILLAGER = (k: number): Outfit => ({ jacket: ["#8a6a4a", "#5a7a9a", "#7a4a5a", "#6a8a5a"][k % 4], pants: "#3a3640", boots: "#2a2730", hat: ["bun", "cap", "hair", "beanie"][k % 4], hair: "#2a2420", cap: ["#c8a060", "#c8a060", "#8a6a4a", "#5a6a8a"][k % 4], skin: ["#f2c7a4", "#d9a878", "#ecd0b6", "#c99067"][k % 4], beard: k % 3 === 0 ? "#3a2a20" : undefined, dress: k % 2 ? ["#5a7a9a", "#7a4a5a"][k % 2] : undefined });
const COOK: Outfit = { jacket: "#f4f1ea", pants: "#3a3640", boots: "#2a2730", hat: "beanie", cap: "#f4f1ea", apron: "#e8e2d4", skin: "#d9a878", moustache: "#2a2420", build: "stout" };
const W = (i: number, o: Outfit, k: string): Who => ({ i, o, okey: k });
const WB = (crowned = false) => W(1, BOYO(crowned), crowned ? "boyC" : "boy");
const WE = W(2, EMPEROR, "emp"), WR = W(3, RIVAL, "riv");
const WK = (k: number) => W(10 + k, KIDO[k % 8], "k" + (k % 8));

let ST: Stage = { places: [], fx: [] };
let SHOT = 1;
let CAM: CamInfo;
const front = (who: Who, p: V3, fo: FrontOpts, t: number, sc = 1, shadow = true, roll = 0) => {
  const pl = person(CAM, who, p[0], p[1], p[2], { side: false, mirror: false }, { blink: lidAt(t, who.i), ...fo }, {}, sc);
  if (roll) pl.roll = roll;
  ST.places.push(pl);
  if (shadow) blob(ST, p[0], p[1], p[2], sc);
};
const walker = (who: Who, x: number, z: number, dx: number, dz: number, dist: number, t: number, expr: Expr, sc = 1, fo: FrontOpts = {}) => {
  const v = viewOf(CAM, x, z, dx, dz), phase = (Math.floor(dist / 0.08) % 20) / 20, lid = lidAt(t, who.i);
  ST.places.push(person(CAM, who, x, 0, z, v, { mode: "stroll", phase, expr, blink: lid, ...fo }, { mode: "march", phase, stride: 0.75 * Math.max(0.3, v.fs), expr, blink: lid }, sc));
  blob(ST, x, 0, z, sc);
};
const fx = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  ST.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
const cyc = (t: number, i: number, list: Expr[], per = 0.42): Expr => list[Math.floor((t + hh(i, 11) * per * 3) / per) % list.length];
const sway = (t: number, i: number, a = 3) => a * Math.sin(t * 5.5 + i * 1.7);
const tri = (x: number) => { const u = ((x % 2) + 2) % 2; return u < 1 ? u : 2 - u; };
const triDir = (x: number) => (((x % 2) + 2) % 2 < 1 ? 1 : -1);
// ---- effect drawings (all quantised so canvases are reused) ----
const sweat = (p: Pen) => p.poly([[50, 0], [80, 60], [50, 100], [20, 60]], "#9fd4ff", 6);
const leaf = (c: string) => (p: Pen) => { p.poly([[50, 0], [85, 40], [50, 100], [15, 40]], c, 6); p.stroke([[50, 10], [50, 90]], 4, "#6a3a1a"); };
const flake = (p: Pen) => { for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; p.stroke([[50 - 40 * Math.cos(a), 50 - 40 * Math.sin(a)], [50 + 40 * Math.cos(a), 50 + 40 * Math.sin(a)]], 8, "#f4f8ff"); } };
const petal = (p: Pen) => p.ell(50, 50, 30, 18, "#ffb8d0", 5);
const drop = (p: Pen) => p.poly([[50, 0], [78, 60], [50, 100], [22, 60]], "#7fc4ff", 5);
const clod = (p: Pen) => p.poly([[15, 30], [70, 10], [92, 60], [40, 92], [8, 70]], "#5a3b26", 6);
const heart = (p: Pen) => { const pts: [number, number][] = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 2; pts.push([50 + 36 * Math.pow(Math.sin(a), 3), 52 - (30 * Math.cos(a) - 12 * Math.cos(2 * a) - 5 * Math.cos(3 * a) - 2 * Math.cos(4 * a))]); } p.poly(pts, "#ff6a8a", 6); };
const bubbleDots = (p: Pen) => { p.ell(150, 90, 130, 80, "#fbfaf4", 8); p.poly([[70, 150], [60, 195], [110, 160]], "#fbfaf4", 8); for (let k = 0; k < 3; k++) p.ell(100 + k * 50, 90, 14, 14, "#241726", 0); };
const steam = (u: number) => (p: Pen) => { for (let k = 0; k < 4; k++) p.ell(100 + 40 * Math.sin(k * 2 + u * 4), 160 - u * 90 - k * 18, 46 - k * 6, 38 - k * 5, `rgba(240,240,245,${(0.55 * (1 - u)).toFixed(2)})`, 0); };
const bub = (p: Pen) => p.ell(50, 50, 40, 40, "rgba(230,240,220,0.9)", 6);
const confetti = (c: string) => (p: Pen) => p.poly([[10, 30], [90, 20], [92, 70], [12, 80]], c, 4);
const seedFx = (p: Pen) => { p.poly([[50, 4], [80, 40], [74, 78], [50, 96], [26, 78], [20, 40]], "#d89a3a", 6); p.ell(42, 38, 9, 16, "#fff1c0", 0); };
const handsFx = (p: Pen) => {
  const sk = "#f5c9a0", rb = "#3f8a4f";
  for (const s2 of [-1, 1]) {
    const X = (x: number) => 300 + s2 * (x - 300);
    p.poly([[X(10), 600], [X(205), 600], [X(272), 346], [X(168), 300]], rb, 8);
    p.poly([[X(176), 312], [X(266), 348], [X(258), 376], [X(166), 338]], "#e8b23a", 5);
  }
  p.poly([[138, 246], [300, 262], [462, 246], [446, 318], [384, 368], [300, 384], [216, 368], [154, 318]], sk, 8);
  for (let k = 0; k < 4; k++) for (const s2 of [-1, 1]) p.ell(300 + s2 * (135 - k * 34), 240 + (k === 0 ? 8 : 0) - k * 2, 18, 24, sk, 6);
  p.stroke([[300, 270], [300, 372]], 5);
  p.arc(300, 300, 110, 36, 20, 160, 4, "rgba(150,80,60,0.45)");
};
const sparkle = (p: Pen) => p.poly([[50, 0], [62, 38], [100, 50], [62, 62], [50, 100], [38, 62], [0, 50], [38, 38]], "#fffbe0", 4);
const tear = (p: Pen) => p.poly([[50, 0], [80, 60], [50, 100], [20, 60]], "#7fc4ff", 5);
const zap = (p: Pen) => { for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.stroke([[100 + 40 * Math.cos(a), 100 + 40 * Math.sin(a)], [100 + 90 * Math.cos(a), 100 + 90 * Math.sin(a)]], 8, "#fff3b0"); } };
const fall = (t: number, n: number, draw: (p: Pen) => void, key: string, cx: number, cz: number, spread: number, top: number, size: number, speed = 0.4) => {
  for (let k = 0; k < n; k++) { const u = (t * speed + hh(k, 31)) % 1, x = cx + (hh(k, 32) - 0.5) * spread + 0.3 * Math.sin(t * 2 + k), z = cz + (hh(k, 33) - 0.5) * spread; fx(key, 100, 100, draw, x, top * (1 - u) + 0.05, z, size, size, t * 3 + k); }
};

// ---------------- background life ----------------
const guards = (t: number) => { for (const [x, z] of [[-5.7, -4.7], [5.7, -4.7], [-3.0, 16.0], [3.0, 16.0]] as const) front(W(60 + Math.round(x * 3 + z), GUARD, "guard"), [x, 0, z], { mode: "stand", expr: cyc(t, 60 + x, ["stern", "neutral", "stern"], 0.8), fold: true }, t); };
const court = (t: number, mood: (k: number) => FrontOpts, pots: boolean) => KIDS.forEach((k) => front(k.rival ? WR : WK(k.i), [k.x, 0, k.z], { mode: "stand", ...(pots ? { prop: ["hold", "pot"] as ["hold", "pot"] } : {}), ...mood(k.i) }, t, 0.82));
const villagers = (t: number) => {
  for (let k = 0; k < 12; k++) { // one walker per lane, so nobody walks through anybody
    const span = 26, u = ((0.75 + 0.25 * hh(k, 42)) * t) / span + hh(k, 41) * 2, x = 57 + tri(u) * span, d = triDir(u), z = 6.1 + k * 0.2;
    walker(W(80 + k, VILLAGER(k), "vil" + k), x, z, d, 0, x * d, t, cyc(t, 80 + k, ["smile", "neutral", "whistle", "grin"], 0.6));
  }
  for (let k = 0; k < 4; k++) front(W(90 + k, VILLAGER(k + 2), "vil" + (k + 2)), [58 + k * 6, 0, 9.25], { mode: "stand", expr: cyc(t, 90 + k, ["grin", "smile", "laugh"], 0.6), wave: 0.4 + 0.4 * Math.sin(t * 4 + k) }, t);
};

// ---------------- shots ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  ST = { places: [], fx: [] }; CAM = cam; SHOT = id;
  findSun(cam, SUN);
  LNAME = SHOTS[id - 1].light;

  switch (id) {
    case 1: case 2: {
      // the emperor beside his throne: a sly think, then flinging seeds out over the crowd
      const tossing = t >= T_TOSS - 0.15;
      front(WE, E0, { mode: "stand", expr: tossing ? cyc(t, 2, ["grin", "laugh", "smile"], 0.4) : cyc(t, 2, ["stern", "smile_closed", "stern", "lick"], 0.45), headTilt: tossing ? 0 : 7,
        wave: tossing ? Math.round((0.6 + 0.4 * Math.sin(t * 11)) * 6) / 6 : undefined, prop: null, tilt: tossing ? sway(t, 2, 4) : -3 }, t);
      // a packed courtyard of kids seen from behind; some throw their arms up as the seeds arrive
      for (const k of HOOK_CROWD) {
        if (id === 2 && Math.abs(k.x - HANDS[0]) < 0.95 && k.z > HANDS[2] - 1.1 && k.z < HANDS[2] + 1.6) continue;
        const up = t > T_TOSS + 0.5 && k.i % 3 === 0;
        front(WK(k.i), [k.x, 0, k.z], { mode: "stand", back: true, wave: up ? Math.round((0.6 + 0.4 * Math.sin(t * 9 + k.i)) * 4) / 4 : undefined }, t, 0.8 + 0.08 * hh(k.i, 5));
      }
      // seeds arcing from the emperor's hands into the crowd, a sparkle where each lands
      const S0: V3 = [E0[0] + 0.25, E0[1] + 1.3, E0[2] + 0.35];
      for (let j = 0; j < 44; j++) {
        const t0 = T_TOSS + j * 0.04, dur = 0.8 + 0.25 * hh(j, 61), u = (t - t0) / dur, k = HOOK_CROWD[(j * 47 + 11) % HOOK_CROWD.length];
        if (u < 0 || u > 1.25) continue;
        if (u <= 1) { const x = S0[0] + (k.x - S0[0]) * u, z = S0[2] + (k.z - S0[2]) * u, y = S0[1] + (1.05 - S0[1]) * u + 2.6 * 4 * u * (1 - u), sz = 0.3 * Math.min(1, u * 8);
          fx("seedf", 100, 100, seedFx, x, y, z, sz * 0.8, sz, t * 9 + j); }
        else { const a = (u - 1) / 0.25; fx("sp", 100, 100, sparkle, k.x, 1.15 + 0.2 * a, k.z, 0.32 * Math.sin(Math.PI * a), 0.32 * Math.sin(Math.PI * a), a * 3); }
      }
      if (id === 2) {
        fx("hands", 600, 600, handsFx, HANDS[0], HANDS[1], HANDS[2], 0.62, 0.62);
        const fallU = smooth((t - (T_CATCH - 0.28)) / 0.28), sy = HANDS[1] + 0.07 + 0.45 * (1 - fallU);
        fx("seedf", 100, 100, seedFx, HANDS[0], sy, HANDS[2] + 0.03, 0.055, 0.07, t < T_CATCH ? t * 6 : 0.4);
        if (t > T_CATCH) for (let k = 0; k < 5; k++) { const a = ((t - T_CATCH) * 1.6 + k / 5) % 1, ang = k * 1.26; fx("sp", 100, 100, sparkle, HANDS[0] + 0.09 * Math.cos(ang), HANDS[1] + 0.09 + 0.06 * Math.sin(ang) + 0.05 * a, HANDS[2] + 0.05, 0.05 * Math.sin(Math.PI * a), 0.05 * Math.sin(Math.PI * a), a * 3); }
        for (let k = 0; k < 14; k++) { const a = ((t - 3.3) * 0.7 + hh(k, 71)) % 1, sz = 0.16 * Math.sin(Math.PI * a); fx("seedf", 100, 100, seedFx, HANDS[0] - 3 + 6 * hh(k, 72), 4.2 - 3.6 * a, HANDS[2] - 1.5 - 5 * hh(k, 73), sz * 0.8, sz, t * 5 + k); }
      }
      guards(t);
      break;
    }
    case 3: {
      front(WE, EMP_T, { mode: "sit", seatH: (2.38 - EMP_T[1]) / SU, expr: cyc(t, 2, ["neutral", "nervous", "pained", "neutral"], 0.55), tilt: -3 + sway(t * 0.5, 2, 2) }, t, 1, false);
      ST.places[ST.places.length - 1].yaw = 0; // squarely on the seat: the card faces straight out of the throne, never swings into it
      if (t > 5.4) { const u = ((t - 5.4) * 0.6) % 1; fx("tear", 100, 100, tear, EMP_T[0] + 0.17, EMP_T[1] + 1.25 - 0.3 * u, EMP_T[2] + 0.12, 0.05, 0.06); }
      guards(t);
      break;
    }
    case 4: {
      front(WE, EMP_A, { mode: "stand", expr: cyc(t, 2, ["grin", "stern", "smile", "laugh"], 0.4), prop: t > 9.2 ? "point" : null, wave: t < 9.2 ? 0.6 + 0.4 * Math.sin(t * 9) : undefined, tilt: sway(t, 2, 3) }, t);
      court(t, (k) => ({ expr: cyc(t, 300 + k, ["shock", "grin", "laugh", "smile"], 0.4), wave: k % 3 === 0 ? 0.6 + 0.4 * Math.sin(t * 9 + k) : undefined }), false);
      guards(t);
      break;
    }
    case 5: case 6: case 7: case 8: case 9: case 10: case 11: {
      const boyAt: V3 = id === 7 ? [POT[0] - 0.75, 0, POT[2] + 0.4] : id === 8 ? [POT[0] - 0.6, 0, POT[2] + 0.35] : id >= 9 ? [POT[0] - 0.8, 0, POT[2] + 0.5] : BOY;
      const ex: Expr[] = id === 5 ? ["grin", "laugh", "stern", "grin"] : id === 6 ? ["grin", "smile", "lick"] : id === 7 ? ["smile", "whistle", "grin"] : id === 8 ? ["smile_closed", "whistle", "smile"] : id === 9 ? ["nervous", "neutral", "shock"] : id === 10 ? ["pained", "nervous", "pained"] : ["dazed", "pained", "nervous", "dazed"];
      front(WB(), boyAt, { mode: "stand", expr: cyc(t, 1, ex, 0.4), prop: id === 7 ? ["hold", "water"] : id === 5 ? "point" : null, wave: id === 5 ? 0.7 + 0.3 * Math.sin(t * 10) : undefined, tilt: id === 10 ? 4 * Math.sin(t * 40) : id === 11 ? 8 : sway(t, 1, 2) }, t, 0.82);
      if (id === 6 && t > T_POT - 0.1 && t < T_SOIL) for (let k = 0; k < 6; k++) { const u = (t * 1.5 + k / 6) % 1; fx("sp", 100, 100, sparkle, POT[0] - 0.25 + k * 0.1, POT[1] + 0.25 + 0.4 * u, POT[2] + 0.25, 0.05, 0.05, u * 4); }
      if (id === 6 && t > T_SOIL - 0.1) for (let k = 0; k < 10; k++) { const u = ((t - T_SOIL) * 1.6 + k / 10) % 1; fx("clod", 100, 100, clod, POT[0] + (hh(k, 1) - 0.5) * 0.25, POT[1] + 1.2 - 0.85 * u, POT[2] + (hh(k, 2) - 0.5) * 0.2, 0.05, 0.05, u * 6 + k); }
      if (id === 7) for (let k = 0; k < 6; k++) { const u = (t * 2 + k / 6) % 1; fx("drop", 100, 100, drop, POT[0] - 0.2 + 0.06 * k, POT[1] + 0.95 - 0.55 * u, POT[2] + 0.05, 0.04, 0.05); }
      if (id === 8) { fx("dots", 300, 200, bubbleDots, boyAt[0] - 0.2, 2.25, boyAt[2], 0.42, 0.28); for (let k = 0; k < 3; k++) { const u = (t * 0.7 + k / 3) % 1; fx("heart", 100, 100, heart, POT[0] - 0.1 + 0.12 * k, POT[1] + 0.5 + 0.5 * u, POT[2] + 0.1, 0.07 * (1 - 0.4 * u), 0.07 * (1 - 0.4 * u)); } }
      if (id === 9) fall(t, 18, leaf("#e8843a"), "leafO", POT[0], POT[2], 3.5, 3.2, 0.09, 0.35);
      if (id === 10) fall(t, 26, flake, "flake", POT[0], POT[2], 3.5, 3.0, 0.06, 0.3);
      if (id === 11) fall(t, 18, petal, "petal", POT[0], POT[2], 3.5, 3.0, 0.06, 0.3);
      if (id >= 9) fx(`sw${Math.round(((t * 1.4) % 1) * 10)}`, 100, 100, sweat, boyAt[0] + 0.2, 1.55 - 0.25 * ((t * 1.4) % 1), boyAt[2] + 0.1, 0.05, 0.06);
      front(WR, [73.2, 0, 0.6], { mode: "stand", expr: cyc(t, 3, ["grin", "laugh", "smile"], 0.5) }, t, 0.82);
      if (id === 5) villagers(t);
      break;
    }
    case 12: case 13: {
      if (id === 12) {
        front(WR, [BUSH[0] - 1.9, 0, BUSH[2] + 1.9], { mode: "stand", expr: cyc(t, 3, ["grin", "laugh", "lick", "grin"], 0.35), wave: 0.6 + 0.4 * Math.sin(t * 8), tilt: sway(t, 3, 4) }, t, 0.82);
        front(W(95, VILLAGER(1), "vil1"), [DOOR[0] + 2.1, 0, DOOR[2] + 0.35], { mode: "stand", expr: cyc(t, 95, ["shock", "pained", "nervous"], 0.35), prop: "reach", tilt: 6 * Math.sin(t * 9) }, t); // a parent stuck by the bush
        for (let k = 0; k < 6; k++) { const u = (t * 1.2 + k / 6) % 1; fx("sp", 100, 100, sparkle, BUSH[0] - 1.2 + 0.45 * k, 2.4 + 0.6 * u, BUSH[2] + 0.9, 0.07, 0.07, u * 4); }
      } else {
        front(WR, RIV_Y, { mode: "stand", expr: t < 27.4 ? "grin" : cyc(t, 3, ["smile", "lick", "grin", "smile"], 0.3), prop: "reach", look: -0.8, tilt: -10 }, t, 0.82);
        front(WB(), [FENCE_X - 0.95, 0, 1.05], { mode: "stand", expr: cyc(t, 1, ["pained", "nervous", "dazed"], 0.45), look: 0.8, tilt: 6 }, t, 0.82);
      }
      villagers(t);
      break;
    }
    case 14: {
      for (const { k, x, z } of gateWalkers(t)) { walker(WK(k + 20), x, z, 0, -1, 30 - z, t, cyc(t, 400 + k, ["grin", "laugh", "smile", "shock"], 0.4), 0.82); }
      guards(t);
      break;
    }
    case 15: case 16: case 17: case 18: case 19: case 20: case 22: case 23: {
      const laughing = id === 19 || (id === 20 && t < T_UNTIL + 0.3), silent = id === 22, proud = id <= 18;
      const mood = (k: number): FrontOpts => laughing ? { expr: cyc(t, 300 + k, ["laugh", "grin", "laugh"], 0.3), tilt: sway(t * 1.6, k, 6) }
        : silent ? { expr: t < T_LIE ? "shock" : cyc(t, 300 + k, ["pained", "nervous", "shock"], 0.5), blink: t < T_SILENT + 0.6 ? 0 : undefined }
        : id === 23 ? { expr: cyc(t, 300 + k, ["laugh", "grin", "shock", "smile"], 0.35), tilt: t > T_CROWN ? 14 : 0, wave: k % 3 === 0 && t > T_CROWN ? 0.7 + 0.3 * Math.sin(t * 10 + k) : undefined }
        : proud ? { expr: cyc(t, 300 + k, ["grin", "smile", "lick", "smile_closed"], 0.5), look: id === 17 ? 0.6 : 0 } : { expr: "neutral" };
      court(t, mood, true);
      // the boy at the back
      const crowned = id === 23 && t > T_CROWN;
      const boyEx: Expr[] = id === 16 ? ["nervous", "pained", "nervous", "dazed"] : id === 18 ? ["shock", "nervous", "shock"] : id === 19 || id === 20 ? ["pained", "nervous"] : id === 22 ? ["shock", "nervous"] : crowned ? ["laugh", "grin", "shock", "laugh"] : ["nervous", "pained"];
      front(WB(crowned), BOY_BACK, { mode: "stand", expr: cyc(t, 1, boyEx, 0.4), prop: ["hold", "pot"], tilt: id === 16 ? 6 : 0, headTilt: id === 16 ? 10 : 0 }, t, 0.82);
      if (id === 16 || id === 18) fx(`sw${Math.round(((t * 1.5) % 1) * 10)}`, 100, 100, sweat, BOY_BACK[0] + 0.2, 1.6 - 0.25 * ((t * 1.5) % 1), BOY_BACK[2] + 0.12, 0.05, 0.06);
      // the emperor: on the terrace, marching, stopped at the boy
      if (id <= 16) front(WE, EMP_A, { mode: "stand", expr: cyc(t, 2, ["stern", "neutral", "stern"], 0.6), fold: true }, t);
      else if (id === 17) { const e = empWalk(t); walker(WE, e[0], e[2], 0, 1, e[2] * 2, t, cyc(t, 2, ["stern", "neutral"], 0.5)); }
      else {
        const e = empWalk(t), bow = id === 23 && t > T_CROWN ? smooth((t - T_CROWN) / 0.6) : 0;
        front(WE, e, { mode: "stand", expr: id === 18 ? cyc(t, 2, ["stern", "neutral"], 0.5) : id === 19 ? "stern" : id === 20 ? cyc(t, 2, ["stern", "grin"], 0.4) : id === 22 ? "stern" : cyc(t, 2, ["smile", "grin", "smile_closed"], 0.45),
          prop: id === 20 ? "point" : null, wave: id === 19 && t > 44.7 ? 0.95 : undefined, tilt: 9 * bow }, t);
      }
      if (id === 19) front(WR, [RIVAL_COURT.x, 0, RIVAL_COURT.z], { mode: "stand", expr: cyc(t, 3, ["laugh", "lick", "laugh"], 0.3), prop: "point", tilt: sway(t * 2, 3, 6) }, t, 0.82);
      if (id === 23 && t > T_CROWN) {
        for (let k = 0; k < 40; k++) { const u = ((t - T_CROWN) * 0.45 + hh(k, 51)) % 1, c = ["#e8443a", "#f2c230", "#3f8ad0", "#3f8a4f", "#e86ea0"][k % 5]; fx("cf" + (k % 5), 100, 100, confetti(c), BOY_BACK[0] - 3 + hh(k, 52) * 6, 4.2 * (1 - u) + 0.1, BOY_BACK[2] - 2 + hh(k, 53) * 3.5, 0.08, 0.08, t * 6 + k); }
        const u = (t - T_CROWN) / 0.4; if (u > 0 && u < 1) fx(`zap${Math.round(u * 8)}`, 200, 200, zap, BOY_BACK[0], 2.05, BOY_BACK[2] + 0.1, 0.9 * (0.6 + 0.4 * u), 0.9 * (0.6 + 0.4 * u));
      }
      guards(t);
      void T_STOP; void T_LAUGH; void T_PACKED;
      break;
    }
    case 21: {
      front(W(70, COOK, "cook"), [CAULDRON[0] + 1.15, 0, CAULDRON[2] + 0.5], { mode: "stand", expr: cyc(t, 70, ["grin", "lick", "laugh", "grin"], 0.35), prop: "reach", tilt: sway(t * 2, 70, 4) }, t);
      for (let k = 0; k < 4; k++) { const u = ((t * 0.6 + k / 4) % 1); fx(`st${Math.round(u * 12)}`, 200, 200, steam(Math.round(u * 12) / 12), CAULDRON[0] - 0.3 + k * 0.2, 1.7 + 0.9 * u, CAULDRON[2], 0.7, 0.7, 0, true); }
      for (let k = 0; k < 8; k++) { const u = (t * 2.2 + k / 8) % 1; fx("bub", 100, 100, bub, CAULDRON[0] + (hh(k, 61) - 0.5) * 1.1, 1.42 + 0.06 * u, CAULDRON[2] + (hh(k, 62) - 0.5) * 1.1, 0.06 * (0.5 + u), 0.06 * (0.5 + u)); }
      break;
    }
  }
  return ST;
};
void SHOT; void clamp01;
export { FPS };
