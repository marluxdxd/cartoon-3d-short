// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts, Expr } from "./toon";
import { FPS, SHOTS, V3, clamp01, smooth, POSTBOX, TABLE, VICTIM_T, NEWSBOY, POLICE, THIEF_S, DOOR_X, DESK, DESK_TOP, THIEF_D, KEYWALL_Z, OWNER, HOUSE_X, LADY_Z, thiefX, victimX, strollX, ladyX, T_LIFT, T_MAILED, T_MANNERS, T_COIN, T_RING, T_LETTER, T_NOTE, T_POLICE, T_ARREST, T_BEGGING, T_50, T_100, T_200, T_NOBODY, T_WHY, T_ONCE, T_PILLOW, T_TOLD, T_COINS, T_KEYS, T_KEY, T_COPY, T_POST, T_LOCKS, T_STOLE, T_DAY } from "./story";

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
let LNAME: "day" | "golden" | "night" | "moon" = "day";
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
const CONTACT: Record<"day" | "golden" | "night" | "moon", [number, number, number]> = { moon: [0.1, 0.12, 0.3], day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.15, 0.16, 0.3] };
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
const THIEF: Outfit = { jacket: "#2a3346", pants: "#1e2230", boots: "#1a1a1e", hat: "tophat", hair: "#2a1a14", moustache: "#2a1a14", skin: "#f2c7a4", collar: "#f8f4ec", tie: "#a8222a", vest: "#7a2a3a", build: "adult" };
const GENT: Outfit = { jacket: "#6a4a2a", pants: "#3a2a20", boots: "#2a2730", hat: "cap", cap: "#4a3a2a", hair: "#a8a4a0", beard: "#c8c4c0", moustache: "#c8c4c0", skin: "#f2c7a4", glasses: "#2a2730", collar: "#f4f1ea", build: "stout" };
const LADY = (k: number): Outfit => ({ jacket: ["#c86a9a", "#8a6ad8", "#2fa0a0"][k % 3], dress: ["#c86a9a", "#8a6ad8", "#2fa0a0"][k % 3], pants: "#2a2a34", boots: "#2a2730", hat: "bonnet", hair: ["#6a4020", "#d8c070", "#2a1a14"][k % 3], skin: ["#f5c9a0", "#ecd0b6", "#f2c7a4"][k % 3], collar: "#f8f4ec", scarf: k === 1 ? "#f2c230" : undefined });
const NEWSKID: Outfit = { jacket: "#8a6a3a", pants: "#3a3640", boots: "#2a2730", hat: "cap", cap: "#5a4a3a", hair: "#6a4020", skin: "#f5c9a0", scarf: "#c8323a", build: "kid" };
const BOBBY: Outfit = { jacket: "#1e2a4a", pants: "#1e2a4a", boots: "#1a1a1e", hat: "shako", buttons: "#d9dde0", belt: "#2a2730", skin: "#f2c7a4", moustache: "#5a3a20", build: "stout" };
const SLEEPER = (k: number): Outfit => ({ jacket: ["#f4efe4", "#e8d8f0", "#d8e8f4"][k % 3], pants: "#e8e2d4", boots: "#c8a888", hat: "nightcap", cap: ["#4a6ab8", "#b84a6a", "#4a9a6a"][k % 3], hair: "#6a4020", skin: ["#f2c7a4", "#d9a878", "#ecd0b6"][k % 3], moustache: k % 2 ? "#4a3020" : undefined, build: k % 3 === 0 ? "stout" : "adult" });
const TOWN = (k: number): Outfit => {
  const cols = ["#2fa0a0", "#8a2a4a", "#d8a030", "#2a3f8a", "#4a8a3a", "#7a3a8a", "#c8643a", "#3a7ab8", "#9a7a5a", "#5a6a7a"];
  const lady = k % 3 === 1, kid = k % 7 === 3;
  return { jacket: cols[k % 10], pants: ["#2a2a34", "#3a3020", "#2a3a2a"][k % 3], boots: "#2a2730", hat: lady ? "bonnet" : kid ? "cap" : ["tophat", "cap", "hair", "beanie", "bald"][k % 5], cap: ["#5a4a3a", "#3a4a6a", "#6a3a3a"][k % 3],
    hair: ["#2a1a14", "#6a4020", "#d8c070", "#1e1a18", "#a8a4a0"][k % 5], skin: ["#f2c7a4", "#d9a878", "#ecd0b6", "#c99067", "#f5c9a0"][k % 5], dress: lady ? cols[(k + 3) % 10] : undefined,
    collar: k % 2 ? "#f4f1ea" : undefined, scarf: k % 4 === 2 ? cols[(k + 5) % 10] : undefined, beard: !lady && k % 6 === 4 ? "#4a3020" : undefined, apron: k % 9 === 5 ? "#e8e2d4" : undefined, build: kid ? "kid" : k % 5 === 0 ? "stout" : "adult" };
};
const W = (i: number, o: Outfit, k: string): Who => ({ i, o, okey: k });
const WTH = W(1, THIEF, "thief"), WGE = W(2, GENT, "gent"), WNB = W(3, NEWSKID, "news");
const WL = (k: number) => W(10 + k, LADY(k), "lady" + k), WPO = (k: number) => W(20 + k, BOBBY, "bobby"), WSL = (k: number) => W(30 + k, SLEEPER(k), "sl" + (k % 3)), WT = (k: number) => W(100 + k, TOWN(k), "t" + (k % 30));

let ST: Stage = { places: [], fx: [] };
let SHOT = 1;
let CAM: CamInfo;
let HEROES: [number, number][] = [];
const front = (who: Who, p: V3, fo: FrontOpts, t: number, sc = 1, shadow = true, roll = 0) => {
  const pl = person(CAM, who, p[0], p[1], p[2], { side: false, mirror: false }, { blink: lidAt(t, who.i), ...fo }, {}, sc);
  if (roll) pl.roll = roll;
  ST.places.push(pl);
  if (shadow) blob(ST, p[0], p[1], p[2], sc);
  return pl;
};
const walker = (who: Who, x: number, z: number, dx: number, dz: number, dist: number, t: number, expr: Expr, sc = 1, fo: FrontOpts = {}) => {
  const v = viewOf(CAM, x, z, dx, dz), phase = (Math.floor(dist / 0.08) % 20) / 20, lid = lidAt(t, who.i);
  ST.places.push(person(CAM, who, x, 0, z, v, { mode: "stroll", phase, expr, blink: lid, ...fo }, { mode: "march", phase, stride: 0.75 * Math.max(0.3, v.fs), expr, blink: lid }, sc));
  blob(ST, x, 0, z, sc);
};
/** a hero walking toward/across the camera in the front view (keeps hand props visible) */
const strollF = (who: Who, x: number, z: number, dist: number, t: number, fo: FrontOpts, sc = 1) => front(who, [x, 0, z], { mode: "stroll", phase: (Math.floor(dist / 0.08) % 20) / 20, ...fo }, t, sc);
const fx = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  ST.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
const cyc = (t: number, i: number, list: Expr[], per = 0.42): Expr => list[Math.floor((t + hh(i, 11) * per * 3) / per) % list.length];
const sway = (t: number, i: number, a = 3) => a * Math.sin(t * 5.5 + i * 1.7);
const tri = (x: number) => { const u = ((x % 2) + 2) % 2; return u < 1 ? u : 2 - u; };
const triDir = (x: number) => (((x % 2) + 2) % 2 < 1 ? 1 : -1);
/** distance from (x, z) to the segment camera -> (hx, hz) on the ground */
const segD = (x: number, z: number, hx: number, hz: number) => { const ax = CAM.pos.x, az = CAM.pos.z, dx = hx - ax, dz = hz - az, L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return Math.hypot(x - (ax + dx * u), z - (az + dz * u)); };
/** keep extras off the heroes, out of the lens, and out of the sight line between the lens and every hero */
const near = (x: number, z: number, r = 0.95) => HEROES.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < r || segD(x, z, hx, hz) < 0.85) || Math.hypot(CAM.pos.x - x, CAM.pos.z - z) < 2.2;
// ---- effect drawings ----
const sweat = (p: Pen) => p.poly([[50, 0], [80, 60], [50, 100], [20, 60]], "#9fd4ff", 6);
const sparkle = (p: Pen) => p.poly([[50, 0], [62, 38], [100, 50], [62, 62], [50, 100], [38, 62], [0, 50], [38, 38]], "#fffbe0", 4);
const qmark = (p: Pen) => { p.ell(100, 100, 92, 92, "#fbfaf4", 8); p.arc(100, 78, 30, 30, 200, 470, 15, "#241726"); p.stroke([[100, 108], [100, 128]], 15, "#241726"); p.dot(100, 156, 10, "#241726"); };
const bang = (p: Pen) => { p.ell(100, 100, 92, 92, "#ffd23a", 8); p.stroke([[100, 45], [100, 122]], 18, "#241726"); p.dot(100, 155, 11, "#241726"); };
const laughLines = (p: Pen) => { for (const [a, l] of [[-0.5, 50], [0, 60], [0.5, 50]] as const) p.stroke([[100 + 60 * Math.sin(a), 100 - 60 * Math.cos(a)], [100 + (60 + l) * Math.sin(a), 100 - (60 + l) * Math.cos(a)]], 9, "#241726"); };
const walletFx = (p: Pen) => { p.poly([[14, 30], [86, 26], [88, 74], [12, 78]], "#6a3a22", 6); p.stroke([[20, 40], [80, 37]], 4, "#e8b23a"); p.ell(50, 52, 8, 8, "#e8b23a", 3); };
const envFx = (p: Pen) => { p.poly([[10, 25], [90, 25], [90, 75], [10, 75]], "#f4e8cc", 6); p.stroke([[10, 25], [50, 52], [90, 25]], 4); p.ell(50, 52, 7, 7, "#b8222a", 2); };
const paperFx = (p: Pen) => { p.poly([[10, 15], [90, 10], [92, 88], [8, 92]], "#f2efe6", 5); p.band([[18, 24], [82, 20]], "#241726", 7, 0); for (let i = 0; i < 5; i++) p.stroke([[18, 40 + i * 10], [82, 37 + i * 10]], 2.5, "#8a8478"); };
const pigeon = (flap: number) => (p: Pen) => { p.ell(50, 62, 26, 16, "#8a8ea0", 4); p.ell(72, 46, 11, 11, "#6a6e80", 4); p.poly([[82, 46], [94, 49], [82, 52]], "#e8a030", 2); p.dot(75, 44, 2.6); p.stroke([[44, 76], [42, 92]], 3, "#e8a030"); p.stroke([[56, 76], [58, 92]], 3, "#e8a030");
  p.poly(flap ? [[40, 56], [10, 20], [58, 50]] : [[36, 58], [14, 66], [58, 64]], "#a8acbc", 4); p.poly([[24, 62], [6, 58], [24, 70]], "#6a6e80", 3); };
const coinFx = (p: Pen) => { p.ell(50, 50, 40, 40, "#f2c230", 6); p.ell(50, 50, 26, 26, null, 3); };
const heartLine = (p: Pen) => p.stroke([[20, 60], [40, 40], [60, 60], [80, 40]], 8, "#ffd23a");

// ---------------- background life: a busy street ----------------
/** one walker per lane (|z| <= 2.8) bouncing along x, so nobody walks through anybody; heroes and the lens are kept clear */
const crowd = (t: number, n = 46, night = false) => {
  if (night) return;
  for (let k = 0; k < n; k++) {
    const z = -2.8 + (k * 5.6) / (n - 1), span = k % 3 ? 12 : 30, sp = 0.85 + 0.45 * hh(k, 42), u = (sp * t) / span + hh(k, 41) * 2, x = -span / 2 + tri(u) * span, d = triDir(u);
    if (near(x, z)) continue;
    const kid = TOWN(k).build === "kid";
    walker(WT(k), x, z, d, 0, x * d, t, cyc(t, 100 + k, ["smile", "neutral", "whistle", "grin", "smile_closed"], 0.6), kid ? 0.82 : 1);
  }
};
/** shoppers at the stalls, idle chatter on the pavements */
const shoppers = (t: number) => {
  [[-16.5, -3.3], [-15.7, -3.25], [-12.2, 3.3], [-3.6, 3.25], [-2.9, 3.3], [12.6, -3.3], [16.8, 3.3], [20.6, -3.3], [-20.2, -3.3], [5.4, 5.25], [-7.4, -5.2], [14.0, 5.2]].forEach(([x, z], k) => {
    if (near(x, z)) return;
    front(WT(40 + k), [x, 0, z], { mode: "stand", expr: cyc(t, 140 + k, ["smile", "grin", "neutral", "lick"], 0.7), prop: k % 3 === 0 ? "reach" : null, tilt: sway(t * 0.5, k, 3) }, t);
  });
};
const pigeons = (t: number) => {
  for (let k = 0; k < 8; k++) { const x = -12 + k * 3.4 + 0.5 * Math.sin(k), z = (k % 2 ? 1 : -1) * (1.2 + 1.3 * hh(k, 8)); if (Math.hypot(CAM.pos.x - x, CAM.pos.z - z) < 1.4) continue;
    const peck = Math.floor(t * 3 + k) % 4 === 0; fx("pg" + (peck ? 1 : 0), 100, 100, pigeon(0), x + 0.05 * Math.sin(t * 2 + k), 0.12 + (peck ? -0.02 : 0), z, 0.22, 0.22, peck ? -0.3 : 0); }
};
/** chatting groups along both pavements */
const loiter = (t: number) => { for (let k = 0; k < 16; k++) { const x = -13 + k * 1.75 + 0.3 * Math.sin(k * 3), z = (k % 2 ? 1 : -1) * (3.55 + 0.25 * hh(k, 6)); if (near(x, z, 0.8)) continue; front(WT(200 + k), [x, 0, z], { mode: "stand", expr: cyc(t, 220 + k, ["smile", "grin", "laugh", "neutral", "lick"], 0.65), tilt: sway(t * 0.6, k, 3), wave: k % 5 === 0 ? 0.5 + 0.3 * Math.sin(t * 5 + k) : undefined, prop: k % 4 === 1 ? "reach" : null }, t, TOWN(200 + k).build === "kid" ? 0.82 : 1); } };
const dayStreet = (t: number) => { crowd(t); shoppers(t); loiter(t); pigeons(t); };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  ST = { places: [], fx: [] }; CAM = cam; SHOT = id; HEROES = [];
  findSun(cam, SUN);
  LNAME = SHOTS[id - 1].light;

  switch (id) {
    case 1: case 24: {
      // the lift: thief and gentleman brush past; the wallet hops from his coat to the thief's glove
      const t0 = id === 1 ? T_LIFT : T_STOLE, tx = thiefX(t, t0), vx = victimX(t, t0), got = t > t0 + 0.12;
      HEROES = [[tx, -0.6], [vx, 0.5]];
      strollF(WTH, tx, -0.6, tx + 10, t, { expr: got ? cyc(t, 1, ["smile_closed", "lick", "grin"], 0.35) : "smile", prop: got ? ["hold", "wallet"] : null, tilt: got ? -4 : 0 });
      strollF(WGE, vx, 0.5, 10 - vx, t, { expr: cyc(t, 2, ["whistle", "smile", "neutral"], 0.6) });
      const u = (t - t0 + 0.1) / 0.3;
      if (u > 0 && u < 1) fx("wal", 100, 100, walletFx, vx + (tx - vx) * u, 1.0 + 0.25 * Math.sin(Math.PI * u), 0.5 - 1.1 * u, 0.14, 0.14, u * 6);
      if (t > t0 && t < t0 + 0.6) { const k = (t - t0) / 0.6; fx("sp", 100, 100, sparkle, tx + 0.2, 1.1 + 0.3 * k, -0.4, 0.1 * Math.sin(Math.PI * k), 0.1 * Math.sin(Math.PI * k), k * 3); }
      dayStreet(t);
      break;
    }
    case 2: case 21: {
      // posting the wallet home at the red post box
      const p: V3 = [POSTBOX[0] - 0.55, 0, POSTBOX[2] + 0.5], tm = id === 2 ? T_MAILED : T_POST;
      HEROES = [[p[0], p[2]]];
      front(WTH, p, { mode: "stand", expr: cyc(t, 1, ["smile_closed", "smile", "lick"], 0.5), prop: t < tm ? ["hold", "letter"] : "reach", tilt: -3 }, t);
      const u = (t - tm) / 0.35; if (u > 0 && u < 1) fx("env", 100, 100, envFx, p[0] + (POSTBOX[0] - p[0]) * u, 1.25 - 0.2 * u, p[2] + (POSTBOX[2] + 0.3 - p[2]) * u, 0.18 * (1 - 0.5 * u), 0.18 * (1 - 0.5 * u), -0.3 * u);
      if (t > tm + 0.3 && t < tm + 1.0) { const k = (t - tm - 0.3) / 0.7; fx("sp", 100, 100, sparkle, POSTBOX[0] + 0.15, 1.15 + 0.2 * k, POSTBOX[2] + 0.3, 0.1 * Math.sin(Math.PI * k), 0.1 * Math.sin(Math.PI * k), k * 3); }
      dayStreet(t);
      break;
    }
    case 3: {
      HEROES = [[THIEF_S[0], THIEF_S[2]]];
      front(WTH, THIEF_S, { mode: "stand", expr: t > T_MANNERS - 0.3 ? cyc(t, 1, ["smile_closed", "grin", "smile"], 0.45) : "smile", wave: t > 4.9 ? 0.95 : undefined, tilt: -4 + sway(t * 0.5, 1, 2) }, t);
      for (let k = 0; k < 4; k++) { const u = ((t - 4.9) * 1.2 + k / 4) % 1; if (t > 4.9) fx("sp", 100, 100, sparkle, THIEF_S[0] + 0.35 * Math.cos(k * 1.7), 1.6 + 0.4 * u, THIEF_S[2] + 0.2, 0.07 * Math.sin(Math.PI * u), 0.07 * Math.sin(Math.PI * u), u * 3); }
      dayStreet(t);
      break;
    }
    case 4: case 5: {
      // the gentleman gets his wallet back with everything in it, plus a tiny note
      HEROES = [[VICTIM_T[0], VICTIM_T[2]]];
      front(WGE, VICTIM_T, { mode: "stand", expr: id === 4 ? cyc(t, 2, ["shock", "dazed", "smile"], 0.5) : t < T_NOTE + 0.4 ? "dazed" : cyc(t, 2, ["dazed", "nervous", "smile"], 0.45), prop: id === 5 ? ["hold", "note"] : "reach", headTilt: id === 5 ? 8 : 0 }, t);
      if (id === 4) for (const [tt, dx] of [[T_COIN, 0.1], [T_RING, 0.18], [T_LETTER, -0.02]] as const) { const k = (t - tt) / 0.5; if (k > 0 && k < 1) for (let j = 0; j < 3; j++) fx("sp", 100, 100, sparkle, TABLE[0] + dx + 0.06 * Math.cos(j * 2.1), 0.95 + 0.12 * k, TABLE[2] + 0.06 * Math.sin(j * 2.1), 0.05 * Math.sin(Math.PI * k), 0.05 * Math.sin(Math.PI * k), k * 3 + j); }
      if (id === 5 && t > T_NOTE + 0.5) { const k = Math.min(1, (t - T_NOTE - 0.5) * 4); fx("q", 200, 200, qmark, VICTIM_T[0] + 0.35, 2.05, VICTIM_T[2], 0.32 * k, 0.32 * k); }
      dayStreet(t);
      break;
    }
    case 6: {
      // the newsboy on his crate, papers flying, a crowd grabbing copies
      HEROES = [[NEWSBOY[0], NEWSBOY[2]]];
      front(WNB, NEWSBOY, { mode: "stand", expr: cyc(t, 3, ["laugh", "grin", "shock", "laugh"], 0.3), prop: ["hold", "paper"], tilt: sway(t * 1.5, 3, 7), wave: undefined }, t, 0.82);
      for (let k = 0; k < 4; k++) { const x = NEWSBOY[0] + 0.9 + 0.55 * k, z = 4.1 - 0.25 * (k % 2); if (!near(x, z, 0.5)) front(WT(60 + k), [x, 0, z], { mode: "stand", expr: cyc(t, 160 + k, ["shock", "grin", "laugh"], 0.4), prop: k % 2 ? ["hold", "paper"] : "reach" }, t); }
      for (let k = 0; k < 7; k++) { const u = (t * 0.9 + k / 7) % 1; fx("ppr", 100, 100, paperFx, NEWSBOY[0] + 0.3 + 1.8 * u * Math.cos(k), 2.2 + 1.4 * Math.sin(Math.PI * u) - 0.6 * u, NEWSBOY[2] - 0.5 - 1.2 * u, 0.3 * Math.min(1, u * 6, (1 - u) * 6), 0.3 * Math.min(1, u * 6, (1 - u) * 6), u * 8 + k); }
      dayStreet(t);
      break;
    }
    case 7: {
      // the Polite Pickpocket strolls; the market waves and cheers
      const x = strollX(t); HEROES = [[x, 0]];
      strollF(WTH, x, 0, x + 10, t, { expr: cyc(t, 1, ["smile_closed", "grin", "smile"], 0.5), wave: 0.85 + 0.1 * Math.sin(t * 6) });
      for (let k = 0; k < 10; k++) { const fxp = -8 + k * 1.6, fz = (k % 2 ? 1 : -1) * (2.3 + 0.3 * hh(k, 2)); if (!near(fxp, fz, 0.9)) front(WT(70 + k), [fxp, 0, fz], { mode: "stand", expr: cyc(t, 170 + k, ["laugh", "grin", "smile", "lick"], 0.35), wave: k % 2 ? 0.6 + 0.4 * Math.sin(t * 9 + k) : undefined, tilt: sway(t * 1.4, k, 5) }, t); }
      shoppers(t); pigeons(t);
      for (let k = 0; k < 5; k++) { const u = (t * 1.1 + k / 5) % 1; fx("hl", 100, 100, heartLine, x - 1.5 + k * 0.8, 2.3 + 0.4 * u, 1.0, 0.18 * Math.sin(Math.PI * u), 0.12 * Math.sin(Math.PI * u)); }
      break;
    }
    case 8: {
      // two constables in stitches
      HEROES = POLICE.map((p) => [p[0], p[2]] as [number, number]);
      POLICE.forEach((p, k) => front(WPO(k), p, { mode: "stand", expr: t > T_POLICE + 0.3 ? cyc(t, 20 + k, ["laugh", "grin", "laugh", "lick"], 0.28) : "grin", tilt: t > T_POLICE + 0.3 ? sway(t * 1.8, k, 8) : 0, prop: k === 0 && t > T_ARREST ? "point" : null }, t));
      if (t > T_POLICE + 0.3) for (let k = 0; k < 4; k++) { const p = POLICE[k % 2], u = ((t - T_POLICE) * 1.8 + k * 0.25) % 1; fx("ll", 200, 200, laughLines, p[0], 2.15 + 0.1 * u, p[2] - 0.1, 0.32 * Math.sin(Math.PI * u), 0.32 * Math.sin(Math.PI * u)); }
      dayStreet(t);
      break;
    }
    case 9: {
      // rich ladies parading open purses; the thief tiptoeing behind with a grin
      const lx = [0, 1, 2].map((k) => ladyX(t, k));
      HEROES = lx.map((x, k) => [x, LADY_Z[k]] as [number, number]);
      lx.forEach((x, k) => strollF(WL(k), x, LADY_Z[k], 20 - x, t, { expr: cyc(t, 10 + k, ["smile_closed", "lick", "smile", "grin"], 0.55), prop: ["hold", "purse"], tilt: -3 }));
      const thx = lx[2] + 1.45; HEROES.push([thx, -0.75]);
      strollF(WTH, thx, -0.75, 20 - thx, t, { expr: cyc(t, 1, ["lick", "grin", "smile_closed"], 0.4), prop: "reach", tilt: 8 + 2 * Math.sin(t * 6) });
      for (let k = 0; k < 3; k++) { const u = ((t - T_BEGGING) * 1.3 + k / 3) % 1; if (t > T_BEGGING) fx("cn", 100, 100, coinFx, lx[k] + 0.25, 1.25 + 0.3 * u, LADY_Z[k] + 0.1, 0.06 * Math.sin(Math.PI * u), 0.06 * Math.sin(Math.PI * u), u * 6); }
      dayStreet(t);
      break;
    }
    case 10: case 11: case 18: case 23: {
      // the den
      const fo: FrontOpts = id === 10 ? { expr: cyc(t, 1, ["grin", "lick", "smile_closed"], 0.35), prop: "reach" }
        : id === 11 ? { expr: t > T_NOBODY + 0.4 ? cyc(t, 1, ["lick", "grin", "smile_closed"], 0.5) : "smile_closed", headTilt: -6 }
        : id === 18 ? { expr: t > T_KEYS - 0.2 ? cyc(t, 1, ["grin", "lick", "grin"], 0.35) : "smile_closed", prop: t > T_KEYS - 0.3 ? ["hold", "key"] : "reach" }
        : { expr: cyc(t, 1, ["grin", "smile_closed", "lick"], 0.5), wave: t > T_DAY - 1.2 ? 0.9 : undefined };
      front(WTH, THIEF_D, { mode: "stand", ...fo }, t, 1, false);
      if (id === 10) for (const tt of [T_50, T_100, T_200]) { const k = (t - tt) / 0.5; if (k > 0 && k < 1) for (let j = 0; j < 4; j++) fx("sp", 100, 100, sparkle, DESK[0] - 0.75 + 0.12 * j, DESK_TOP + 0.35 + 0.3 * k, DESK[2] + 0.1, 0.06 * Math.sin(Math.PI * k), 0.06 * Math.sin(Math.PI * k), k * 3 + j); }
      if (id === 18) {
        for (let k = 0; k < 6; k++) { const u = (t - T_COINS + 0.3 - k * 0.05) / 0.7; if (u > 0 && u < 1) fx("cn", 100, 100, coinFx, THIEF_D[0] + 0.4 + 0.9 * u * (0.6 + 0.1 * k), 1.2 + 0.5 * u - 1.6 * u * u, THIEF_D[2] + 0.4 + 0.2 * k * u, 0.07, 0.07, u * 9 + k); }
        if (t > T_KEYS) { const u = Math.min(1, (t - T_KEYS) * 3); fx("sp", 100, 100, sparkle, THIEF_D[0] + 0.3, 1.35, THIEF_D[2] + 0.25, 0.2 * Math.sin(Math.PI * u), 0.2 * Math.sin(Math.PI * u), u * 3); }
      }
      if (id === 23) for (let k = 0; k < 8; k++) { const u = (t * 0.8 + k / 8) % 1; fx("sp", 100, 100, sparkle, -62 + 4 * hh(k, 3), 1.0 + 1.9 * hh(k, 4), KEYWALL_Z + 0.08, 0.06 * Math.sin(Math.PI * u), 0.06 * Math.sin(Math.PI * u), u * 3); }
      break;
    }
    case 19: case 20: {
      if (id === 20 && t > T_COPY) for (let k = 0; k < 6; k++) { const u = ((t - T_COPY) * 2.2 + k / 6) % 1; fx("spk", 100, 100, sparkle, DESK[0] - 0.33 + 0.12 * u * Math.cos(k), DESK_TOP + 0.04 + 0.12 * u, DESK[2] + 0.13, 0.025 * (1 - u), 0.025 * (1 - u), k); }
      if (id === 19 && t > T_KEY) { const u = Math.min(1, (t - T_KEY) * 3); fx("sp", 100, 100, sparkle, DESK[0] + 0.22, DESK_TOP + 0.08, DESK[2] + 0.06, 0.06 * Math.sin(Math.PI * u), 0.06 * Math.sin(Math.PI * u), u * 3); }
      break;
    }
    case 12: {
      // the puzzled market: everyone stops and wonders
      const spots: V3[] = [[-1.8, 0, -1.6], [-0.6, 0, -2.4], [0.8, 0, -1.2], [2.2, 0, -2.2], [3.4, 0, -0.9], [1.4, 0, 0.6], [-1.2, 0, 0.4], [4.6, 0, -2.6], [-3.2, 0, -2.6]];
      HEROES = spots.map((p) => [p[0], p[2]] as [number, number]);
      spots.forEach((p, k) => { front(WT(80 + k), p, { mode: "stand", expr: cyc(t, 180 + k, ["dazed", "neutral", "nervous", "dazed"], 0.6), tilt: -5 + sway(t * 0.4, k, 3), headTilt: 8 * (k % 2 ? 1 : -1) }, t); const u = Math.min(1, (t - T_WHY - 0.15 * k) * 4); if (u > 0) fx("q", 200, 200, qmark, p[0] + 0.25, 2.05, p[2], 0.28 * u, 0.28 * u); });
      crowd(t); pigeons(t);
      break;
    }
    case 13: case 14: {
      // the foggy night: every door open, the neighbours out in their nightclothes
      HOUSE_X.forEach((x, k) => { if (k < 1 || k > 6) return; const p: V3 = [x + 0.95, 0, -5.15]; if (Math.hypot(CAM.pos.x - p[0], CAM.pos.z - p[2]) < 1.6) return; front(WSL(k), p, { mode: "stand", expr: cyc(t, 30 + k, ["shock", "pained", "shock", "nervous"], 0.35), tilt: sway(t, k, 4), prop: k % 2 ? "reach" : null }, t); if (t > T_ONCE) { const u = Math.min(1, (t - T_ONCE - 0.1 * k) * 4); if (u > 0) fx("bang", 200, 200, bang, p[0] + 0.3, 2.1, p[2], 0.28 * u, 0.28 * u); } });
      if (id === 14) { const px = 8.6; front(WPO(0), [px, 0, -4.6], { mode: "stand", expr: cyc(t, 20, ["dazed", "neutral", "dazed"], 0.6), headTilt: 10, prop: "point" }, t); fx("q", 200, 200, qmark, px + 0.3, 2.15, -4.6, 0.3, 0.3); }
      break;
    }
    case 16: case 17: {
      front(WSL(4), OWNER, { mode: "stand", expr: id === 17 || t > T_PILLOW ? cyc(t, 34, ["shock", "pained", "shock"], 0.3) : "dazed", tilt: id === 17 ? 3 * Math.sin(t * 20) : sway(t, 4, 3), wave: t > T_PILLOW + 0.3 ? 0.9 : undefined }, t, 1, false);
      if (id === 17) for (let k = 0; k < 3; k++) { const u = ((t - T_TOLD) * 1.4 + k / 3) % 1; fx("sw", 100, 100, sweat, OWNER[0] + 0.3, 1.6 - 0.3 * u, OWNER[2] + 0.2, 0.06, 0.08); }
      break;
    }
    case 22: {
      // nothing missing, so nobody changed their locks: a homeowner locks up with a smile; the thief tips his hat
      const hp: V3 = [DOOR_X + 0.8, 0, -5.2], tp: V3 = [DOOR_X + 1.75, 0, 1.6];
      HEROES = [[hp[0], hp[2]], [tp[0], tp[2]]];
      front(W(96, { ...TOWN(96), hat: "cap", jacket: "#3a7ab8", apron: undefined }, "owner22"), hp, { mode: "stand", expr: cyc(t, 195, ["smile", "smile_closed", "whistle"], 0.6), prop: ["hold", "key"] }, t);
      front(WTH, tp, { mode: "stand", back: true, wave: t > T_LOCKS - 0.6 ? 0.95 : undefined }, t);
      dayStreet(t);
      break;
    }
  }
  return ST;
};
void SHOT; void clamp01; void smooth;
export { FPS };
