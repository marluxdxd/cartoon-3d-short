// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts, Expr, crownShape } from "./toon";
import { FPS, SHOTS, V3, clamp01, smooth, KING_S, KING_SEAT, SEAT_Y, DAIS_Y, OLD, OLD_LINE, EXEC, LINE_X, CORO, CORO_TOP, GIANT, GIANT_TOP, CART_H, cartZ, SERVANT, KING_F, OLD_SHOP, T_ASK, T_LAUGH, T_OUT, T_OFF, T_EXCEPT, T_HEAD, T_SMILE, T_Q, T_CROWNED, T_SHOULD, T_BURN, T_NEVER, T_INCH, T_GN, T_VANISH, T_TOOK, T_TIMER, FEAST_X } from "./story";
import { COURT } from "./crowd";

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
const OLDMAN: Outfit = { jacket: "#7a5a3a", pants: "#4a3a2a", boots: "#3a2a20", hat: "bald", hair: "#ecebe6", beard: "#f4f1ea", moustache: "#f4f1ea", skin: "#f2c7a4", apron: "#c8a878", build: "adult" };
const TYRANT = (crown: boolean, night = false): Outfit => ({ jacket: night ? "#e8e2f4" : "#6a2a8a", pants: "#3a1a40", boots: "#2a2730", hat: night ? "nightcap" : crown ? "crown" : "hair", cap: "#4a6ab8", hair: "#2a1a14", beard: "#2a1a14", moustache: "#2a1a14", skin: "#efc09a", sash: night ? undefined : "#e8b23a", collar: night ? undefined : "#f8f4ec", build: "stout" });
const OLDKING: Outfit = { jacket: "#2f5fb5", pants: "#2a2a40", boots: "#2a2730", hat: "bald", hair: "#ecebe6", beard: "#f4f1ea", moustache: "#f4f1ea", skin: "#f2c7a4", sash: "#e8b23a", collar: "#f8f4ec", build: "stout" };
const EXECUTIONER: Outfit = { jacket: "#2a2730", pants: "#2a2730", boots: "#1a1a1e", hat: "beanie", cap: "#1a1a1e", skin: "#d9a878", moustache: "#2a2420", build: "stout", belt: "#5a3a2a" };
const GUARD: Outfit = { jacket: "#a8222a", pants: "#2a2730", boots: "#2a2730", hat: "helmet", cap: "#b8bcc4", vest: "#8a8e98", skin: "#ecd0b6", moustache: "#2a2420" };
const SERVANT_O: Outfit = { jacket: "#3f8a4f", pants: "#2a3a2a", boots: "#2a2730", hat: "cap", cap: "#2f6a3a", hair: "#4a3020", skin: "#f2c7a4", collar: "#f4f1ea" };
const COURTIER = (k: number): Outfit => {
  const cols = ["#2fa0a0", "#8a2a4a", "#d8a030", "#2a3f8a", "#4a8a3a", "#7a3a8a", "#c8643a", "#3a7ab8"];
  const lady = k % 2 === 1;
  return { jacket: cols[k % 8], pants: "#2a2a34", boots: "#2a2730", hat: lady ? (k % 4 === 1 ? "long" : "bun") : ["hair", "cap", "bald", "hair"][k % 4], cap: ["#5a3a6a", "#2a4a6a"][k % 2],
    hair: ["#2a1a14", "#6a4020", "#d8c070", "#1e1a18", "#a8a4a0"][k % 5], skin: ["#f2c7a4", "#d9a878", "#ecd0b6", "#c99067", "#f5c9a0"][k % 5], dress: lady ? cols[k % 8] : undefined,
    collar: k % 3 === 0 ? "#f4f1ea" : undefined, beard: !lady && k % 3 === 2 ? "#4a3020" : undefined, sash: k % 4 === 0 ? "#e8b23a" : undefined };
};
const MAKER = (k: number): Outfit => ({ jacket: ["#8a6a4a", "#5a7a9a", "#7a4a5a", "#6a8a5a", "#9a7a3a"][k % 5], pants: "#3a3640", boots: "#2a2730", hat: "beanie", cap: ["#c8a060", "#8a4a3a", "#5a6a8a", "#6a8a4a", "#a8643a"][k % 5], skin: ["#f2c7a4", "#d9a878", "#ecd0b6", "#c99067"][k % 4], apron: "#d8c8a8", moustache: k % 2 ? "#3a2a20" : undefined, build: k % 3 === 0 ? "stout" : "adult" });
const W = (i: number, o: Outfit, k: string): Who => ({ i, o, okey: k });
const WO = W(1, OLDMAN, "old");
const WT = (crown = true, night = false) => W(2, TYRANT(crown, night), night ? "tyrN" : crown ? "tyrC" : "tyr");
const WOK = W(3, OLDKING, "oldk");
const WX = W(4, EXECUTIONER, "exec");
const WS = W(5, SERVANT_O, "serv");
const WC = (k: number) => W(20 + k, COURTIER(k), "c" + (k % 8));
const WM = (k: number) => W(60 + k, MAKER(k), "m" + (k % 5));
const WG = (k: number) => W(80 + k, GUARD, "guard");

let ST: Stage = { places: [], fx: [] };
let SHOT = 1;
let CAM: CamInfo;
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
const fx = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  ST.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
const cyc = (t: number, i: number, list: Expr[], per = 0.42): Expr => list[Math.floor((t + hh(i, 11) * per * 3) / per) % list.length];
const sway = (t: number, i: number, a = 3) => a * Math.sin(t * 5.5 + i * 1.7);
// ---- effect drawings (all quantised so canvases are reused) ----
const sweat = (p: Pen) => p.poly([[50, 0], [80, 60], [50, 100], [20, 60]], "#9fd4ff", 6);
const heart = (p: Pen) => { const pts: [number, number][] = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 2; pts.push([50 + 36 * Math.pow(Math.sin(a), 3), 52 - (30 * Math.cos(a) - 12 * Math.cos(2 * a) - 5 * Math.cos(3 * a) - 2 * Math.cos(4 * a))]); } p.poly(pts, "#ff6a8a", 6); };
const puff = (u: number) => (p: Pen) => { for (let k = 0; k < 4; k++) p.ell(100 + 30 * Math.sin(k * 2 + u * 4), 160 - u * 90 - k * 20, 40 - k * 5, 34 - k * 4, `rgba(200,195,205,${(0.6 * (1 - u)).toFixed(2)})`, 0); };
const sparkle = (p: Pen) => p.poly([[50, 0], [62, 38], [100, 50], [62, 62], [50, 100], [38, 62], [0, 50], [38, 38]], "#fffbe0", 4);
const spark = (p: Pen) => p.poly([[50, 0], [58, 42], [100, 50], [58, 58], [50, 100], [42, 58], [0, 50], [42, 42]], "#ffd060", 3);

const qmark = (p: Pen) => { p.ell(100, 100, 92, 92, "#fbfaf4", 8); p.arc(100, 78, 30, 30, 200, 470, 15, "#241726"); p.stroke([[100, 108], [100, 128]], 15, "#241726"); p.dot(100, 156, 10, "#241726"); };
const bang = (p: Pen) => { p.ell(100, 100, 92, 92, "#ffd23a", 8); p.stroke([[100, 45], [100, 122]], 18, "#241726"); p.dot(100, 155, 11, "#241726"); };
const crownFx = (p: Pen) => crownShape(p, (pts) => pts, 150, 150, 118, 120, 1.25, 7);
const laughLines = (p: Pen) => { for (const [a, l] of [[-0.5, 50], [0, 60], [0.5, 50]] as const) p.stroke([[100 + 60 * Math.sin(a), 100 - 60 * Math.cos(a)], [100 + (60 + l) * Math.sin(a), 100 - (60 + l) * Math.cos(a)]], 9, "#241726"); };
/** crown floating at a head (x, y = top of head) */
const crownAt = (x: number, y: number, z: number, w = 0.44, rot = 0) => fx("crown", 300, 200, crownFx, x, y + w * 0.2, z, w, w * 0.667, rot);
/** head top above the soles for our adult cards: standing stout 1.66 m, seated on a seat of height s: s + 1.03 m */
const HEADTOP_STAND = 1.66;
const headTopSit = (seat: number) => seat + 1.03;

// ---------------- background life ----------------
const court = (t: number, mood: (k: number) => FrontOpts, skip: (x: number, z: number) => boolean = () => false) => {
  for (let k = 0; k < COURT.length; k++) { const c = COURT[k]; if (skip(c.x, c.z) || Math.hypot(CAM.pos.x - c.x, CAM.pos.z - c.z) < 2.3 || (SHOT >= 13 && c.x > -3.45 && c.x < -1.5) || ((SHOT <= 11 || SHOT >= 23) && Math.hypot(c.x - OLD[0], c.z - OLD[2]) < 1.6) || (SHOT === 9 && Math.hypot(c.x - EXEC[0], c.z - EXEC[2]) < 1.6)) continue; front(WC(k), [c.x, 0, c.z], { mode: "stand", ...mood(k) }, t); }
};
const guards = (t: number, at: [number, number][] = [[-5.1, -6.4], [5.1, -6.4]]) => at.forEach(([x, z], k) => front(WG(k), [x, 0, z], { mode: "stand", expr: cyc(t, 80 + k, ["stern", "neutral", "stern"], 0.8), fold: true }, t));
const laughing = (k: number, t: number): FrontOpts => ({ expr: cyc(t, 300 + k, ["laugh", "grin", "laugh", "lick"], 0.3), tilt: sway(t * 1.6, k, 7), wave: k % 3 === 0 ? 0.6 + 0.4 * Math.sin(t * 9 + k) : undefined });
const shocked = (k: number, t: number): FrontOpts => ({ expr: cyc(t, 300 + k, ["shock", "dazed", "shock", "nervous"], 0.4), tilt: sway(t, k, 3) });
const chatty = (k: number, t: number): FrontOpts => ({ expr: cyc(t, 300 + k, ["smile", "neutral", "grin", "whistle", "smile_closed"], 0.55), tilt: sway(t * 0.6, k, 2) });
const seatedKing = (who: Who, t: number, fo: FrontOpts) => { const pl = front(who, KING_SEAT, { mode: "sit", seatH: (SEAT_Y - DAIS_Y) / SU, ...fo }, t, 1, false); pl.yaw = 0; return pl; };

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  ST = { places: [], fx: [] }; CAM = cam; SHOT = id;
  findSun(cam, SUN);
  LNAME = SHOTS[id - 1].light;
  const kingTop: V3 = [KING_S[0], KING_S[1] + HEADTOP_STAND, KING_S[2]];

  switch (id) {
    case 1: case 2: case 3: {
      // the tyrant on his dais, the old man and his bucket below, the court around; everyone laughs on "laughed"
      const laugh = t > T_LAUGH - 0.1;
      front(WT(), KING_S, { mode: "stand", expr: laugh ? cyc(t, 2, ["laugh", "grin", "laugh"], 0.3) : id === 2 ? cyc(t, 2, ["shock", "dazed"], 0.5) : cyc(t, 2, ["stern", "grin", "stern"], 0.5), prop: laugh ? null : "point", tilt: laugh ? sway(t * 1.4, 2, 6) : 0 }, t);
      if (id === 1) front(WO, OLD, { mode: "stand", back: true, tilt: 0 }, t);
      else front(WO, OLD, { mode: "stand", expr: id === 2 ? cyc(t, 1, ["smile", "smile_closed", "grin", "smile"], 0.5) : cyc(t, 1, ["smile_closed", "smile"], 0.6), prop: ["hold", "bucket"] }, t);
      court(t, (k) => (laugh ? laughing(k, t) : chatty(k, t)));
      guards(t);
      if (laugh) for (let k = 0; k < 10; k++) { const c = COURT[(k * 5) % COURT.length], u = ((t - T_LAUGH) * 1.8 + k * 0.13) % 1; fx("ll", 200, 200, laughLines, c.x, 1.95 + 0.1 * u, c.z, 0.35 * Math.sin(Math.PI * u), 0.35 * Math.sin(Math.PI * u)); }
      if (id === 2 && t > T_ASK + 0.9) for (let k = 0; k < 4; k++) { const u = ((t - T_ASK) * 1.4 + k / 4) % 1; fx("sp", 100, 100, sparkle, OLD[0] + 0.05 + 0.18 * Math.cos(k * 1.6), 0.95 + 0.25 * u, OLD[2] + 0.35, 0.06 * Math.sin(Math.PI * u), 0.06 * Math.sin(Math.PI * u), u * 3); }
      break;
    }
    case 4: case 5: {
      // the law: the old king crowned beside his coronation candle; lights out -> the crown pops off
      const off = id === 5 && t > T_OFF - 0.02;
      seatedKing(WOK, t, { expr: off ? cyc(t, 3, ["shock", "pained"], 0.25) : id === 5 && t > T_OUT ? "nervous" : cyc(t, 3, ["smile", "smile_closed", "grin"], 0.6), tilt: off ? -4 : 0 });
      const top = KING_SEAT[1] + headTopSit((SEAT_Y - DAIS_Y)) ;
      if (!off) crownAt(KING_SEAT[0], top - 0.02, KING_SEAT[2] + 0.02, 0.42);
      else { const u = t - T_OFF, x = KING_SEAT[0] + 0.9 * u, y = top + 1.6 * u - 2.6 * u * u; crownAt(x, Math.max(DAIS_Y + 0.02, y), KING_SEAT[2] + 0.25, 0.42, -u * 7); }
      if (id === 4) court(t, (k) => ({ expr: cyc(t, 300 + k, ["smile", "grin", "smile_closed"], 0.6), wave: k % 2 ? 0.5 + 0.4 * Math.sin(t * 7 + k) : undefined }), (x) => x > 0 && x < 3);
      if (id === 5 && t > T_OUT) for (let k = 0; k < 3; k++) { const u = Math.min(0.99, ((t - T_OUT) * 0.9 + k * 0.18) % 1); fx(`pf${Math.round(u * 12)}`, 200, 200, puff(Math.round(u * 12) / 12), CORO[0] + 0.05 * k, CORO_TOP + 0.15 + 0.6 * u, CORO[2], 0.45, 0.45, 0, true); }
      if (id === 5 && t > T_OFF) fx("bang", 200, 200, bang, KING_SEAT[0] - 0.5, top + 0.25, KING_SEAT[2] + 0.2, 0.3, 0.3);
      if (id === 4) for (let k = 0; k < 6; k++) { const u = (t * 0.7 + k / 6) % 1; fx("sp", 100, 100, sparkle, CORO[0] + 0.3 * Math.cos(k * 1.1), CORO_TOP + 0.1 + 0.5 * u, CORO[2] + 0.3 * Math.sin(k * 1.1), 0.05 * Math.sin(Math.PI * u), 0.05 * Math.sin(Math.PI * u), u * 3); }
      break;
    }
    case 6: {
      seatedKing(WT(), t, { expr: cyc(t, 2, ["stern", "lick", "stern", "grin"], 0.5), tilt: sway(t * 0.4, 2, 2) });
      guards(t);
      break;
    }
    case 7: {
      // the queue: candle makers beside their wagons of wax, begging; the old man at the head with one bucket
      for (let k = 0; k < 5; k++) { const z = -3.6 + k * 2.45; front(WM(k), [LINE_X - 1.0, 0, z + 0.25], { mode: "stand", expr: cyc(t, 60 + k, ["pained", "grin", "nervous", "smile"], 0.4), prop: "reach", tilt: sway(t, k, 4) }, t); }
      front(WO, OLD_LINE, { mode: "stand", expr: t > T_EXCEPT - 0.2 ? cyc(t, 1, ["smile_closed", "smile"], 0.6) : "neutral", prop: ["hold", "bucket"] }, t);
      court(t, (k) => chatty(k, t), (x) => x > 0 && x < 4.4);
      if (t > T_EXCEPT) for (let k = 0; k < 4; k++) { const u = ((t - T_EXCEPT) * 1.6 + k / 4) % 1; fx("sp", 100, 100, sparkle, OLD_LINE[0] + 0.2 * Math.cos(k * 1.6), 0.9 + 0.3 * u, OLD_LINE[2] + 0.35, 0.06 * Math.sin(Math.PI * u), 0.06 * Math.sin(Math.PI * u), u * 3); }
      break;
    }
    case 8: case 9: case 10: case 11: {
      const q = id === 11;
      front(WT(), KING_S, { mode: "stand", expr: id === 8 ? cyc(t, 2, ["grin", "lick", "grin"], 0.4) : q ? cyc(t, 2, ["dazed", "neutral", "dazed"], 0.45) : "grin", prop: id === 9 ? "point" : null, tilt: q ? -6 : sway(t, 2, 2), headTilt: q ? 10 : 0 }, t);
      front(WO, OLD, { mode: "stand", expr: id === 9 ? cyc(t, 1, ["nervous", "pained", "nervous"], 0.3) : id === 10 ? (t > T_SMILE - 0.1 ? cyc(t, 1, ["smile", "smile_closed", "grin"], 0.5) : "neutral") : cyc(t, 1, ["smile_closed", "smile"], 0.6), prop: ["hold", "bucket"], tilt: id === 9 ? 3 * Math.sin(t * 20) : 0 }, t);
      if (id === 9) {
        front(WX, EXEC, { mode: "stand", expr: cyc(t, 4, ["grin", "stern", "lick"], 0.4), prop: ["hold", "axe"] }, t);
        for (let k = 0; k < 3; k++) { const u = ((t - T_HEAD) * 1.2 + k / 3) % 1; fx("sw", 100, 100, sweat, OLD[0] + 0.25 + 0.06 * k, OLD[1] + 1.55 - 0.35 * u, OLD[2] + 0.2, 0.06, 0.08); }
        if (t > T_HEAD) { const u = Math.min(1, (t - T_HEAD) * 3); fx("sp", 100, 100, sparkle, EXEC[0] + 0.4, 2.45, EXEC[2] + 0.2, 0.22 * Math.sin(Math.PI * u), 0.22 * Math.sin(Math.PI * u), u * 4); }
      }
      if (id === 10 && t > T_SMILE + 0.7) { const u = Math.min(1, (t - T_SMILE - 0.7) * 4); fx("q", 200, 200, qmark, OLD[0] + 0.3, OLD[1] + 2.0, OLD[2] + 0.1, 0.36 * u, 0.36 * u); }
      if (q) for (let k = 0; k < 5; k++) { const c = COURT[(k * 7 + 3) % COURT.length], u = Math.min(1, (t - T_Q - 0.2 - k * 0.15) * 4); if (u > 0) fx("q", 200, 200, qmark, c.x, 2.1, c.z, 0.3 * u, 0.3 * u); }
      if (q && t > T_CROWNED) { const u = Math.min(1, (t - T_CROWNED) * 4); fx("q", 200, 200, qmark, kingTop[0] + 0.35, kingTop[1] + 0.35, kingTop[2], 0.38 * u, 0.38 * u); }
      court(t, (k) => (q ? { expr: cyc(t, 300 + k, ["dazed", "neutral", "nervous"], 0.5), tilt: sway(t * 0.5, k, 4) } : id === 9 ? shocked(k, t) : chatty(k, t)));
      guards(t);
      break;
    }
    case 12: {
      // the workshop at night: a sly smile over the thin stick of wax
      front(WO, OLD_SHOP, { mode: "stand", expr: t > T_SHOULD - 0.1 ? cyc(t, 1, ["lick", "grin", "smile_closed"], 0.4) : "smile_closed", prop: "reach" }, t);
      for (let k = 0; k < 5; k++) { const u = (t * 0.5 + k / 5) % 1; fx("sp", 100, 100, spark, OLD_SHOP[0] - 0.05 + 0.5 * (hh(k, 3) - 0.5), 1.0 + 0.5 * u, OLD_SHOP[2] + 0.9, 0.04 * Math.sin(Math.PI * u), 0.04 * Math.sin(Math.PI * u), u * 3); }
      break;
    }
    case 13: case 14: case 15: case 16: case 17: case 18: case 19: {
      const z = id === 13 ? cartZ(t) : GIANT[2];
      if (id === 13) {
        const zz = z + 1.05, dist = 7.5 - z;
        walker(WO, GIANT[0] + 0.05, zz, 0, -1, dist, t, cyc(t, 1, ["grin", "smile_closed", "grin"], 0.5), 1, { prop: "reach" });
        court(t, (k) => shocked(k, t));
        for (let k = 0; k < 6; k++) { const u = (t * 1.3 + k / 6) % 1; fx("sp", 100, 100, sparkle, GIANT[0] + 0.5 * Math.cos(k), CART_H + 0.6 + 3.2 * hh(k, 9), z + 0.5 * Math.sin(k), 0.08 * Math.sin(Math.PI * u), 0.08 * Math.sin(Math.PI * u), u * 3); }
      }
      if (id === 14) for (let k = 0; k < 10; k++) { const u = Math.min(1, (t - T_BURN) * 2.4 + hh(k, 7) * 0.2); if (u > 0 && u < 1) fx("spk", 100, 100, spark, GIANT[0] + 0.5 * u * Math.cos(k * 0.63), GIANT_TOP + 0.15 + 0.4 * u * Math.sin(k * 0.63 + 0.4), GIANT[2] + 0.2, 0.07 * (1 - u), 0.07 * (1 - u), k); }
      if (id >= 15 && id <= 17) {
        // time-lapse: people zip past and swap places between the light jumps
        const seg = id - 15;
        court(t, (k) => chatty(k + seg * 5, t), (x, z) => (Math.round(Math.abs(x) * 7 + z * 3) + seg) % 3 !== 0);
        guards(t);
      }
      if (id === 18) {
        front(WS, SERVANT, { mode: "stand", expr: t > T_NEVER ? cyc(t, 5, ["shock", "dazed", "nervous"], 0.35) : "neutral", prop: "reach", tilt: t > T_INCH ? 4 * Math.sin(t * 18) : 0 }, t);
        if (t > T_NEVER) for (let k = 0; k < 3; k++) { const u = ((t - T_NEVER) * 1.2 + k / 3) % 1; fx("sw", 100, 100, sweat, SERVANT[0] + 0.25, 1.45 - 0.3 * u, SERVANT[2] + 0.15, 0.06, 0.08); }
        if (t > T_INCH) { const u = Math.min(1, (t - T_INCH) * 4); fx("bang", 200, 200, bang, SERVANT[0] + 0.1, 2.1, SERVANT[2] + 0.1, 0.32 * u, 0.32 * u); }
        const u = Math.min(1, Math.max(0, (t - T_NEVER + 0.2) * 3)); if (u > 0) fx("sp", 100, 100, sparkle, GIANT[0] + 0.8, GIANT_TOP, GIANT[2] + 0.15, 0.12 * Math.sin(Math.PI * u), 0.12 * Math.sin(Math.PI * u), u * 3);
      }
      if (id === 19) {
        front(WT(false, true), [GIANT[0] + 0.95, 0, GIANT[2] + 0.95], { mode: "stand", expr: cyc(t, 2, ["smile_closed", "grin", "lick", "smile_closed"], 0.5), prop: "reach", tilt: -5 + sway(t * 0.6, 2, 3) }, t);
        if (t > T_GN - 0.2) for (let k = 0; k < 4; k++) { const u = ((t - T_GN) * 0.9 + k / 4) % 1; fx("ht", 100, 100, heart, GIANT[0] + 0.55 + 0.2 * Math.sin(k * 2 + t * 3), 1.9 + 1.2 * u, GIANT[2] + 0.75, 0.13 * Math.sin(Math.PI * u), 0.13 * Math.sin(Math.PI * u)); }
      }
      break;
    }
    case 20: case 21: case 22: {
      // the feast: the tyrant raising his goblet behind the head table, the court at the long tables
      const gone = id >= 21 && t > T_VANISH - 0.05, took = id === 22 && t > T_TOOK - 0.15;
      front(WT(false), KING_F, { mode: "stand", expr: !gone ? cyc(t, 2, ["laugh", "grin", "lick"], 0.4) : took ? cyc(t, 2, ["shock", "pained", "shock"], 0.25) : "shock", prop: gone ? null : ["hold", "goblet"], tilt: gone ? 0 : sway(t, 2, 4) }, t, 1, false);
      const top = KING_F[1] + HEADTOP_STAND;
      if (!took) crownAt(KING_F[0], top - 0.02, KING_F[2] + 0.02, 0.4);
      else { const u = smooth((t - T_TOOK + 0.15) / 0.6); crownAt(KING_F[0], top - 0.02 + 0.7 * u, KING_F[2] + 0.02, 0.4); }
      if (id === 22) { for (const s of [-1, 1]) front(WG(s > 0 ? 1 : 0), [KING_F[0] + s * 0.8, 0, KING_F[2] - 0.05], { mode: "stand", expr: "stern", prop: "reach", ...(s < 0 ? { } : {}) }, t, 1, false); }
      for (const s of [-1, 1]) for (let k = 0; k < 13; k++) for (const d of [-1, 1]) {
        const z = -4.15 + k * 0.85 + (d > 0 ? 0.3 : 0), x = s * FEAST_X + d * 0.78, i = (k * 4 + (s > 0 ? 2 : 0) + (d > 0 ? 1 : 0)) % 40;
        if (Math.hypot(CAM.pos.x - x, CAM.pos.z - z) < 1.5) continue;
        const pl = front(WC(i), [x, 0, z], { mode: "sit", seatH: 0.48 / SU, expr: gone ? cyc(t, 300 + i, ["shock", "dazed", "nervous"], 0.35) : cyc(t, 300 + i, ["laugh", "grin", "lick", "smile"], 0.4), wave: !gone && i % 4 === 0 ? 0.5 + 0.4 * Math.sin(t * 6 + i) : undefined }, t, 1, false);
        void pl;
      }
      if (id === 21 && t > T_VANISH) for (let k = 0; k < 3; k++) { const u = Math.min(0.99, ((t - T_VANISH) * 0.8 + k * 0.2) % 1); fx(`pf${Math.round(u * 12)}`, 200, 200, puff(Math.round(u * 12) / 12), GIANT[0] + 0.06 * k, GIANT_TOP + 0.2 + 0.7 * u, GIANT[2], 0.6, 0.6, 0, true); }
      if (id === 22 && t > T_TOOK) { const u = Math.min(1, (t - T_TOOK) * 4); fx("bang", 200, 200, bang, KING_F[0] - 0.45, top + 0.2, KING_F[2] + 0.1, 0.3 * u, 0.3 * u); }
      break;
    }
    case 23: {
      front(WO, OLD, { mode: "stand", expr: t > T_TIMER - 0.2 ? cyc(t, 1, ["grin", "lick", "smile"], 0.4) : cyc(t, 1, ["smile_closed", "smile"], 0.6), prop: ["hold", "pot"] }, t);
      court(t, (k) => ({ expr: cyc(t, 300 + k, ["dazed", "shock", "nervous"], 0.5), tilt: sway(t * 0.5, k, 3) }));
      if (t > T_TIMER) for (let k = 0; k < 6; k++) { const u = ((t - T_TIMER) * 1.4 + k / 6) % 1; fx("sp", 100, 100, sparkle, OLD[0] + 0.3 * Math.cos(k * 1.05), 0.95 + 0.4 * u, OLD[2] + 0.3 + 0.1 * Math.sin(k), 0.07 * Math.sin(Math.PI * u), 0.07 * Math.sin(Math.PI * u), u * 3); }
      break;
    }
    case 26: {
      front(WO, OLD, { mode: "stand", expr: cyc(t, 1, ["grin", "smile_closed", "lick", "smile"], 0.55), prop: ["hold", "bucket"], tilt: sway(t * 0.5, 1, 3) }, t);
      const pl = front(WT(false), [-0.9, 0, -7.42], { mode: "sit", seatH: 0.4 / SU, expr: cyc(t, 2, ["pained", "dazed", "pained"], 0.6), headTilt: -8 }, t, 1, false); pl.yaw = 0;
      court(t, (k) => ({ expr: cyc(t, 300 + k, ["laugh", "grin", "smile"], 0.45), wave: k % 2 ? 0.6 + 0.4 * Math.sin(t * 8 + k) : undefined }));
      guards(t);
      break;
    }
  }
  return ST;
};
void SHOT; void clamp01;
export { FPS };
