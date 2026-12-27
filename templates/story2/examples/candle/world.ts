// "The Candle That Burned Forever" as one three.js scene: the castle THRONE HALL (origin; stone walls, stained-glass
// windows with light shafts, columns, banners, shields, chandeliers, sconces, braziers, a gold throne on a dais, the
// coronation candle, the giant candle on its cart, the wagons of wax, the feast tables), the candle maker's WORKSHOP
// (+60 x) and the CUTAWAY void (-60 x: the giant candle sliced open, its thin core burning down). Kenney CC0 kits for
// carts, barrels and food; everything else is built and painted here.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, quad } from "./build";
import { ctex, rep, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { lathe } from "./china";
import {
  FPS, SHOTS, ShotDef, camAt, smooth, clamp01, DAIS_Y, THRONE, SEAT_Y, CORO, CORO_TOP, GIANT, GIANT_H, CART_H, GIANT_TOP, LINE_X, OLD, OLD_LINE,
  HEAD_T, FEAST_X, SERVANT, SHOP, OLD_SHOP, CUT, cartZ, T_OUT, T_BURN, T_VANISH, T_INSIDE, T_YEAR, T_TIMER, T_WEEK, placeOf, V3,
} from "./story";

export type Kit = Record<string, THREE.Object3D>;
const TOWN = ["cart", "cart-high", "banner-red", "banner-green", "lantern", "stall-bench"];
const NAT = ["log_stack", "pot_large", "pot_small"];
const FOOD = ["barrel", "bag", "bowl", "bread", "cabbage", "carrot", "fish", "pumpkin-basic", "apple", "grapes", "cheese", "pie", "meat-cooked", "meat-ribs", "loaf-round", "pear", "orange", "cake", "mug", "plate-dinner", "pot-stew"];
export const loadKit = async (): Promise<Kit> => {
  const L = new GLTFLoader(), kit: Kit = {};
  await Promise.all([...TOWN.map((n) => ["town", n]), ...NAT.map((n) => ["nat", n]), ...FOOD.map((n) => ["food", n])].map(async ([d, n]) => { kit[n] = (await L.loadAsync(staticFile(`candle/models/${d}/${n}.glb`))).scene; }));
  return kit;
};
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const RECOLOR: Record<string, string> = { grass: "#5f9a3c", leafsGreen: "#4f8f3a", woodBark: "#6a4a32", wood: "#8a5a3a", woodBarkDark: "#5a3a2a", woodDark: "#5a3a2a", woodInner: "#d8c098", stone: "#a8a49a", stoneDark: "#7f7c74", dirt: "#7a5a3a" };

// ---------------- painted textures ----------------
const flagstoneTex = () => ctex("flagstones", 1024, 1024, (g, r) => {
  g.fillStyle = "#4a4440"; g.fillRect(0, 0, 1024, 1024);
  for (let row = 0; row < 8; row++) { let x = row % 2 ? -64 : 0; while (x < 1024) { const w = 110 + r() * 90, c = 150 + r() * 30;
    g.fillStyle = `rgb(${c},${c - 8},${c - 18})`; g.fillRect(x + 4, row * 128 + 4, w - 8, 120);
    g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x + 4, row * 128 + 4, w - 8, 10);
    for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(60,50,45,${0.06 + r() * 0.08})`; g.beginPath(); g.arc(x + r() * w, row * 128 + r() * 128, 6 + r() * 18, 0, 7); g.fill(); }
    x += w; } }
});
const wallTex = () => ctex("castleWall", 1024, 1024, (g, r) => {
  g.fillStyle = "#5a5048"; g.fillRect(0, 0, 1024, 1024);
  for (let row = 0; row < 16; row++) { let x = row % 2 ? -48 : 0; while (x < 1024) { const w = 80 + r() * 70, c = 168 + r() * 26;
    g.fillStyle = `rgb(${c},${c - 10},${c - 24})`; g.fillRect(x + 3, row * 64 + 3, w - 6, 58);
    g.fillStyle = "rgba(255,240,220,0.1)"; g.fillRect(x + 3, row * 64 + 3, w - 6, 6);
    g.fillStyle = "rgba(40,30,25,0.12)"; g.fillRect(x + 3, row * 64 + 52, w - 6, 9);
    x += w; } }
  for (let i = 0; i < 14; i++) { const x = r() * 1024, y = r() * 1024, rad = 40 + r() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, "rgba(60,45,35,0.14)"); gr.addColorStop(1, "rgba(60,45,35,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); }
});
const carpetTex = () => ctex("carpetRunC", 128, 256, (g) => {
  g.fillStyle = "#a8222a"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#e8b23a"; g.fillRect(0, 0, 12, 256); g.fillRect(116, 0, 12, 256);
  g.fillStyle = "#7a1620"; g.fillRect(14, 0, 4, 256); g.fillRect(110, 0, 4, 256);
  g.strokeStyle = "#e8b23a"; g.lineWidth = 3; for (let y = 32; y < 256; y += 64) { g.beginPath(); g.moveTo(64, y - 20); g.lineTo(84, y); g.lineTo(64, y + 20); g.lineTo(44, y); g.closePath(); g.stroke(); g.beginPath(); g.arc(64, y, 5, 0, 7); g.stroke(); }
});
const bannerTex = (key: string, base: string) => ctex("banner" + key, 256, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 512); g.fillStyle = "#e8b23a"; g.fillRect(0, 0, 256, 18); g.fillRect(0, 0, 14, 512); g.fillRect(242, 0, 14, 512);
  // a gold crown over a candle
  g.fillStyle = "#f2c230"; g.beginPath(); g.moveTo(78, 190); g.lineTo(88, 130); g.lineTo(108, 165); g.lineTo(128, 115); g.lineTo(148, 165); g.lineTo(168, 130); g.lineTo(178, 190); g.closePath(); g.fill();
  g.fillRect(84, 190, 88, 18); g.fillStyle = "#f4ead0"; g.fillRect(112, 250, 32, 150); g.fillStyle = "#f2c230"; g.beginPath(); g.ellipse(128, 232, 12, 20, 0, 0, 7); g.fill();
  g.fillStyle = "#e8b23a"; g.beginPath(); g.moveTo(0, 470); g.lineTo(128, 512); g.lineTo(256, 470); g.lineTo(256, 512); g.lineTo(0, 512); g.fill();
});
const glassTex = () => ctex("stainedGlass", 256, 512, (g, r) => {
  const cols = ["#3f6fd8", "#d8323a", "#f2c230", "#2f9a5a", "#8a4ad8", "#5ab8f0"];
  for (let y = 0; y < 512; y += 32) for (let x = 0; x < 256; x += 32) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y, 32, 32); }
  g.strokeStyle = "#1a1418"; g.lineWidth = 5; for (let y = 0; y <= 512; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } for (let x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  g.lineWidth = 9; g.beginPath(); g.arc(128, 150, 70, 0, 7); g.stroke(); g.fillStyle = "rgba(255,240,190,0.55)"; g.beginPath(); g.arc(128, 150, 66, 0, 7); g.fill();
});
const shieldTex = (k: number) => ctex("shield" + k, 256, 256, (g) => {
  const [a, b] = [["#2f5fb5", "#f2c230"], ["#a8222a", "#f4ead0"], ["#2f8a4f", "#f2c230"]][k % 3];
  g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.fillRect(108, 0, 40, 256); g.fillRect(0, 108, 256, 40);
  g.strokeStyle = "#e8b23a"; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke();
});
const woodTex = () => ctex("woodGrainC", 256, 256, (g, r) => {
  g.fillStyle = "#7a4a2a"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(${40 + r() * 30},${20 + r() * 10},10,0.35)`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * 256; g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + 6 * Math.sin(x * 0.05 + k)); g.stroke(); }
});
const plankTex = () => ctex("shopPlanks", 512, 512, (g, r) => {
  for (let i = 0; i < 8; i++) { const c = 110 + r() * 30; g.fillStyle = `rgb(${c},${c * 0.68},${c * 0.42})`; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(30,15,5,0.5)"; g.fillRect(0, i * 64, 512, 3);
    for (let k = 0; k < 6; k++) { g.strokeStyle = "rgba(60,30,10,0.25)"; g.lineWidth = 2; g.beginPath(); const y = i * 64 + 8 + r() * 48; g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y); g.stroke(); } }
});
const brickTex = () => ctex("shopBrick", 512, 512, (g, r) => {
  g.fillStyle = "#5a4034"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let i = 0; i < 9; i++) { const x = i * 64 + (row % 2) * 32 - 32, y = row * 32; const c = 120 + r() * 40; g.fillStyle = `rgb(${c + 30},${c * 0.6},${c * 0.45})`; g.fillRect(x + 2, y + 2, 60, 28); }
});
const waxTex = () => ctex("waxDrips", 256, 512, (g, r) => {
  g.fillStyle = "#f4ead2"; g.fillRect(0, 0, 256, 512);
  for (let k = 0; k < 18; k++) { const x = r() * 256, l = 40 + r() * 160; g.fillStyle = "rgba(255,250,235,0.7)"; g.fillRect(x, 0, 10 + r() * 10, l); g.beginPath(); g.arc(x + 9, l, 10, 0, 7); g.fill(); }
  for (let y = 0; y < 512; y += 6) { g.fillStyle = `rgba(200,180,140,${0.03 + r() * 0.04})`; g.fillRect(0, y, 256, 2); }
});
const staveTex = () => ctex("bucketStaves", 256, 128, (g, r) => {
  for (let i = 0; i < 16; i++) { const c = 130 + r() * 30; g.fillStyle = `rgb(${c},${c * 0.66},${c * 0.4})`; g.fillRect(i * 16, 0, 16, 128); g.fillStyle = "rgba(40,20,5,0.6)"; g.fillRect(i * 16, 0, 2, 128); }
});
const rulerTex = () => ctex("ruler", 512, 64, (g) => { g.fillStyle = "#e8c070"; g.fillRect(0, 0, 512, 64); g.fillStyle = "#3a2a1a"; for (let k = 0; k <= 64; k++) g.fillRect(k * 8, 0, 2, k % 8 ? 16 : 34); });
const glowTex = () => ctex("glow", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const shaftTex = () => ctex("lightShaft", 64, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, "rgba(0,0,0,1)"); gx.addColorStop(0.2, "rgba(0,0,0,0)"); gx.addColorStop(0.8, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = gx; g.fillRect(0, 0, 64, 256); });

// ---------------- flames ----------------
const FLAME_GEO = lathe([[0, 0], [0.38, 0.12], [0.5, 0.35], [0.4, 0.62], [0.18, 0.86], [0, 1.0]], 16);
const flameMat = (k: number) => new THREE.MeshBasicMaterial({ color: k ? new THREE.Color(4.2, 3.4, 1.7) : new THREE.Color(3.4, 1.45, 0.32), fog: false });
const FL_OUT = flameMat(0), FL_IN = flameMat(1);
type Flame = { g: THREE.Group; s: number; k: number; base: THREE.Vector3; glow: THREE.Sprite; gs: number };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunCache = new Map<number, THREE.Vector3>();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private kit: Kit;
  private lamOf = new Map<string, THREE.Material>();
  private flames: Flame[] = [];
  private shafts: THREE.Mesh[] = [];
  private windows: THREE.MeshBasicMaterial;
  // toggled / moving props
  private coro!: THREE.Group; private coroFlame!: Flame;
  private giant!: THREE.Group; private giantFlame!: Flame;
  private wagons = new THREE.Group(); private feast = new THREE.Group();
  private bucket!: THREE.Group; private hourglass!: THREE.Group; private rod!: THREE.Group;
  private cutCore!: THREE.Mesh; private cutFlame!: Flame; private sunMoon: THREE.Sprite[] = [];
  private shopGlass!: THREE.Group;

  constructor(kit: Kit) {
    this.kit = kit;
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.windows = new THREE.MeshBasicMaterial({ map: glassTex(), color: new THREE.Color(1.5, 1.45, 1.4) });
    const b = new Batch(), bn = new Batch(); // bn: walls/ceiling that must not shadow the interior
    this.buildHall(b, bn);
    this.buildShop(b, bn);
    this.buildCut();
    b.build(R); bn.build(R, false);
    this.bucket = this.makeBucket(); R.add(this.bucket);
    this.hourglass = this.makeHourglass(); R.add(this.hourglass);
  }

  // ---------------- helpers ----------------
  private toLam(m: THREE.Material) {
    let l = this.lamOf.get(m.uuid);
    if (!l) { const s = m as THREE.MeshStandardMaterial, rc = RECOLOR[m.name]; l = twoTone(new THREE.MeshLambertMaterial({ map: s.map ?? null, color: rc ? new THREE.Color(rc) : s.color?.clone() ?? new THREE.Color("#ffffff") })); this.lamOf.set(m.uuid, l); }
    return l;
  }
  private obj(name: string, h: number) {
    const o = this.kit[name]; if (!o) return new THREE.Group();
    const box = new THREE.Box3().setFromObject(o), s = h / Math.max(0.01, box.max.y - box.min.y), c = o.clone(true);
    c.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.material = this.toLam(Array.isArray(m.material) ? m.material[0] : m.material); m.castShadow = true; m.receiveShadow = true; } });
    const g = new THREE.Group(); c.scale.setScalar(s); c.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s); g.add(c); return g;
  }
  private put(b: Batch, name: string, h: number, x: number, y: number, z: number, yaw = 0) {
    const g = this.obj(name, h); g.position.set(x, y, z); g.rotation.y = yaw; g.updateMatrixWorld(true);
    g.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) b.add(m.geometry, m.material as THREE.Material, m.matrixWorld.clone()); });
  }
  /** a flame + glow at a wick; s = flame height (m) */
  private flame(parent: THREE.Object3D, x: number, y: number, z: number, s: number, glow = 1): Flame {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const o = new THREE.Mesh(FLAME_GEO, FL_OUT); o.scale.set(s * 0.42, s, s * 0.42);
    const i = new THREE.Mesh(FLAME_GEO, FL_IN); i.scale.set(s * 0.22, s * 0.55, s * 0.22); i.position.y = s * 0.04;
    for (const m of [o, i]) { m.layers.set(NOINK); g.add(m); }
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(1.6, 0.85, 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    gl.position.y = s * 0.45; gl.scale.setScalar(s * 5 * glow); gl.layers.set(NOINK); g.add(gl);
    parent.add(g);
    const f: Flame = { g, s, k: this.flames.length, base: new THREE.Vector3(x, y, z), glow: gl, gs: s * 5 * glow };
    this.flames.push(f); return f;
  }
  private candleGeo(r: number, h: number, drips = 6) {
    const prof: [number, number][] = [[0, 0], [r * 1.05, 0], [r, 0.02], [r, h * 0.96], [r * 0.92, h], [r * 0.55, h * 0.985], [0, h * 0.97]];
    const g = lathe(prof, 24);
    const parts: THREE.BufferGeometry[] = [g];
    for (let k = 0; k < drips; k++) { const a = (k / drips) * Math.PI * 2 + 0.3, l = h * (0.12 + 0.2 * hh(k, r * 10)); parts.push(new THREE.CapsuleGeometry(r * 0.12, l, 4, 8).translate(r * 0.97 * Math.cos(a), h - l / 2 - r * 0.05, r * 0.97 * Math.sin(a))); }
    return parts;
  }

  // ---------------- the throne hall ----------------
  private buildHall(b: Batch, bn: Batch) {
    const R = this.root;
    const stoneM = lam("hallWall", () => ({ map: rep(wallTex(), 1, 1) })), floorM = lam("hallFloor", () => ({ map: flagstoneTex() }));
    const gold = lam("goldC", () => ({ color: "#e8b23a" })), darkWood = lam("darkWoodC", () => ({ map: woodTex(), color: "#8a6a5a" })), marble = lam("marbleC", () => ({ color: "#e8e0d2" }));
    const red = lam("velvetRed", () => ({ color: "#a8222a" }));
    // floor, walls, ceiling
    { const g = new THREE.PlaneGeometry(15.2, 26, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, 1); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 15.2 / 3, uv.getY(i) * 26 / 3); b.add(g, floorM); }
    const wall = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0); bn.add(quad(V(x0, 0, z0), V(x1, 0, z1), V(x1, 8.2, z1), V(x0, 8.2, z0), L / 4, 8.2 / 4), stoneM); };
    wall(-7.6, -12, 7.6, -12); wall(7.6, -12, 7.6, 14); wall(7.6, 14, -7.6, 14); wall(-7.6, 14, -7.6, -12);
    bn.add(new THREE.PlaneGeometry(15.2, 26).rotateX(Math.PI / 2).translate(0, 8.2, 1), lam("ceilWood", () => ({ map: rep(plankTex(), 4, 6), color: "#6a4a3a" })));
    for (let z = -11; z <= 13; z += 2.2) bn.add(boxGeo(V(-7.6, 7.7, z - 0.18), V(7.6, 8.2, z + 0.18)), darkWood);
    // wainscot + skirting along the side walls
    for (const s of [-1, 1]) { b.add(boxGeo(V(s > 0 ? 7.45 : -7.6, 0, -12), V(s > 0 ? 7.6 : -7.45, 1.3, 14)), darkWood); b.add(boxGeo(V(s > 0 ? 7.38 : -7.6, 1.28, -12), V(s > 0 ? 7.6 : -7.38, 1.38, 14)), gold); }
    // columns with capitals + bases, banners between, stained-glass windows with light shafts, shields, sconces
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k++) {
        const z = -10.2 + k * 3.2, x = s * 6.7;
        b.add(new THREE.CylinderGeometry(0.3, 0.34, 7.0, 16).translate(x, 3.6, z), lam("columnStone", () => ({ map: rep(wallTex(), 0.5, 2), color: "#c8b8a4" })));
        b.add(boxGeo(V(x - 0.48, 0, z - 0.48), V(x + 0.48, 0.32, z + 0.48)), marble); b.add(boxGeo(V(x - 0.45, 7.1, z - 0.45), V(x + 0.45, 7.45, z + 0.45)), marble);
        b.add(new THREE.TorusGeometry(0.33, 0.05, 6, 20).rotateX(Math.PI / 2).translate(x, 0.45, z), gold); b.add(new THREE.TorusGeometry(0.31, 0.05, 6, 20).rotateX(Math.PI / 2).translate(x, 6.95, z), gold);
        // sconce on the column (facing the hall)
        b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6).rotateZ(Math.PI / 2).translate(x - s * 0.5, 2.85, z), lam("iron", () => ({ color: "#2f3036" })));
        b.add(lathe([[0, 0], [0.09, 0.02], [0.12, 0.12]], 12).translate(x - s * 0.7, 2.85, z), lam("iron", () => ({ color: "#2f3036" })));
        b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10).translate(x - s * 0.7, 3.0, z), lam("waxM", () => ({ map: waxTex() })));
        this.flame(R, x - s * 0.7, 3.11, z, 0.13);
        if (k < 7) {
          const zm = z + 1.6;
          // window (stained glass, emissive) with a stone frame and a light shaft into the hall
          const wg = new THREE.PlaneGeometry(1.3, 3.2).rotateY(-s * Math.PI / 2).translate(s * 7.58, 4.6, zm);
          const wm = new THREE.Mesh(wg, this.windows); R.add(wm);
          b.add(boxGeo(V(s * 7.48 - 0.06, 2.92, zm - 0.78), V(s * 7.6, 3.02, zm + 0.78)), marble); b.add(boxGeo(V(s * 7.48 - 0.06, 6.2, zm - 0.78), V(s * 7.6, 6.3, zm + 0.78)), marble);
          for (const dz of [-0.72, 0.72]) b.add(boxGeo(V(s * 7.48 - 0.06, 2.92, zm + dz - 0.06), V(s * 7.6, 6.3, zm + dz + 0.06)), marble);
          const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 8.5).translate(0, -4.25, 0), new THREE.MeshBasicMaterial({ map: shaftTex(), color: new THREE.Color(0.2, 0.18, 0.14), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
          sh.position.set(s * 7.4, 6.0, zm); sh.rotation.set(0, -s * Math.PI / 2, 0); sh.rotateX(-0.75); sh.layers.set(NOINK); R.add(sh); this.shafts.push(sh);
          // shield under the window
          b.add(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24).rotateZ(Math.PI / 2).translate(s * 7.42, 2.05, zm), lam("shield" + (k % 3), () => ({ map: shieldTex(k) })));
          for (const d of [-1, 1]) b.add(new THREE.BoxGeometry(0.05, 0.05, 1.05).rotateX(d * 0.75).translate(s * 7.38, 2.05, zm), lam("swordSteel", () => ({ color: "#c9ccd2" })));
        }
      }
      // long banners on the back wall either side of the throne
      for (const bx of [3.3, 5.4]) bn.add(new THREE.PlaneGeometry(1.2, 4.4).translate(s * bx, 4.6, -11.93), lam("bannerRedC", () => ({ map: bannerTex("R", "#a8222a"), side: THREE.DoubleSide })));
    }
    // the great tapestry + rose window behind the throne
    bn.add(new THREE.PlaneGeometry(3.4, 5.4).translate(0, 4.4, -11.92), lam("bannerBlueC", () => ({ map: bannerTex("B", "#2a3f8a"), side: THREE.DoubleSide })));
    const rose = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32).translate(0, 7.25, -11.9), this.windows); R.add(rose);
    b.add(new THREE.TorusGeometry(1.02, 0.09, 8, 40).translate(0, 7.25, -11.88), marble);
    // front doors
    b.add(boxGeo(V(-1.6, 0, 13.85), V(1.6, 4.2, 13.95)), darkWood); b.add(boxGeo(V(-1.8, 4.2, 13.8), V(1.8, 4.5, 14)), marble);
    for (const dx of [-0.6, 0.6]) b.add(new THREE.TorusGeometry(0.16, 0.03, 6, 16).translate(dx, 1.8, 13.82), gold);
    // carpet up the middle (a thin box: its underside sits on the floor, hidden)
    b.add(boxGeo(V(-1.15, 0, -7.6), V(1.15, 0.018, 13.6)), lam("carpetRun", () => ({ map: rep(carpetTex(), 1, 10) })));
    // the dais: top + two steps, carpeted top, gold trim
    b.add(boxGeo(V(-3.4, 0, -12), V(3.4, DAIS_Y, -8.2)), marble);
    b.add(boxGeo(V(-3.4, 0, -8.2), V(3.4, 0.4, -7.9)), marble); b.add(boxGeo(V(-3.4, 0, -7.9), V(3.4, 0.2, -7.6)), marble);
    for (const [y, z] of [[DAIS_Y, -8.2], [0.4, -7.9], [0.2, -7.6]] as const) b.add(boxGeo(V(-3.42, y - 0.04, z - 0.02), V(3.42, y + 0.005, z + 0.02)), gold);
    b.add(boxGeo(V(-1.9, DAIS_Y, -11.6), V(1.9, DAIS_Y + 0.015, -8.3)), red);
    // the throne: gold frame, red velvet back + cushion, lion-ball armrests, crest
    const [tx, , tz] = THRONE, y0 = DAIS_Y;
    b.add(boxGeo(V(tx - 0.66, y0, tz - 0.4), V(tx + 0.66, SEAT_Y - 0.03, tz + 0.25)), gold);
    b.add(boxGeo(V(tx - 0.56, SEAT_Y - 0.03, tz - 0.35), V(tx + 0.56, SEAT_Y, tz + 0.22)), red);
    b.add(boxGeo(V(tx - 0.76, y0, tz - 0.42), V(tx + 0.76, y0 + 2.65, tz - 0.24)), gold);
    b.add(boxGeo(V(tx - 0.56, SEAT_Y + 0.1, tz - 0.245), V(tx + 0.56, y0 + 2.4, tz - 0.225)), red);
    for (const s of [-1, 1]) { b.add(boxGeo(V(tx + s * 0.66 - 0.09, SEAT_Y - 0.03, tz - 0.4), V(tx + s * 0.66 + 0.09, SEAT_Y + 0.38, tz + 0.25)), gold); b.add(new THREE.SphereGeometry(0.12, 14, 10).translate(tx + s * 0.66, SEAT_Y + 0.44, tz + 0.22), gold); b.add(new THREE.SphereGeometry(0.1, 12, 8).translate(tx + s * 0.76, y0 + 2.72, tz - 0.33), gold); }
    b.add(new THREE.TorusGeometry(0.32, 0.07, 8, 28).translate(tx, y0 + 2.88, tz - 0.33), gold); b.add(new THREE.SphereGeometry(0.12, 14, 10).translate(tx, y0 + 2.88, tz - 0.33), red);
    // braziers either side of the dais
    for (const s of [-1, 1]) {
      const bx = s * 3.95, bz = -7.0, bronze = lam("bronzeC", () => ({ color: "#8a6a3a" }));
      b.add(lathe([[0, 0.85], [0.42, 0.88], [0.5, 1.1], [0.46, 1.18]], 20).translate(bx, 0, bz), bronze);
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; b.add(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 6).translate(bx + 0.3 * Math.cos(a), 0.45, bz + 0.3 * Math.sin(a)), bronze); }
      for (let k = 0; k < 5; k++) this.flame(R, bx + 0.22 * Math.cos(k * 1.3), 1.05, bz + 0.22 * Math.sin(k * 1.3), 0.38 + 0.12 * (k % 2), 0.8);
    }
    // chandeliers
    for (const z of [-3.2, 3.6, 10.0]) {
      const iron = lam("iron", () => ({ color: "#2f3036" }));
      b.add(new THREE.TorusGeometry(1.15, 0.05, 8, 40).rotateX(Math.PI / 2).translate(0, 5.5, z), iron); b.add(new THREE.TorusGeometry(0.6, 0.04, 8, 28).rotateX(Math.PI / 2).translate(0, 5.25, z), iron);
      b.add(new THREE.CylinderGeometry(0.02, 0.02, 2.7, 6).translate(0, 6.85, z), iron);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; b.add(new THREE.CylinderGeometry(0.015, 0.015, 1.35, 4).rotateZ(Math.PI / 2 - 0.9).rotateY(a).translate(0.55 * Math.cos(a), 6.05, z - 0.55 * Math.sin(a)), iron); }
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, x = 1.15 * Math.cos(a), zz = z + 1.15 * Math.sin(a);
        b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10).translate(x, 5.66, zz), lam("waxM", () => ({ map: waxTex() }))); this.flame(R, x, 5.78, zz, 0.12, 0.9); }
    }
    // side tables with candelabras + barrels and banners by the door
    for (const s of [-1, 1]) for (const z of [-5.0, 2.4, 8.8]) {
      const x = s * 7.0;
      b.add(boxGeo(V(x - 0.3, 0.8, z - 0.7), V(x + 0.3, 0.86, z + 0.7)), darkWood);
      for (const dz of [-0.6, 0.6]) b.add(boxGeo(V(x - 0.25, 0, z + dz - 0.04), V(x + 0.25, 0.8, z + dz + 0.04)), darkWood);
      b.add(lathe([[0, 0], [0.1, 0], [0.04, 0.05], [0.03, 0.35], [0.06, 0.38]], 12).translate(x, 0.86, z), gold);
      for (const dz of [-0.18, 0, 0.18]) { b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8).translate(x, 1.34, z + dz), lam("waxM", () => ({ map: waxTex() }))); this.flame(R, x, 1.45, z + dz, 0.09, 0.7); }
      b.add(new THREE.BoxGeometry(0.02, 0.02, 0.4).translate(x, 1.24, z), gold);
    }
    // the coronation candle on its gold stand (shots 4-5)
    this.coro = new THREE.Group(); R.add(this.coro);
    { const cb = new Batch(); const [cx, cy, cz] = CORO;
      cb.add(lathe([[0, 0], [0.28, 0], [0.3, 0.06], [0.12, 0.14], [0.06, 0.3], [0.05, 1.0], [0.09, 1.06], [0.16, 1.2], [0.17, 1.25]], 20).translate(cx, cy, cz), gold);
      for (const p of this.candleGeo(0.075, 0.5, 5)) cb.add(p.translate(cx, cy + 1.25, cz), lam("waxM", () => ({ map: waxTex() })));
      cb.add(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 4).translate(cx, CORO_TOP + 0.01, cz), lam("wick", () => ({ color: "#1a1410" })));
      cb.build(this.coro); }
    this.coroFlame = this.flame(this.coro, CORO[0], CORO_TOP + 0.02, CORO[2], 0.16, 1.3);
    // the giant candle on its cart
    this.giant = new THREE.Group(); R.add(this.giant);
    { const gb = new Batch();
      gb.add(boxGeo(V(-0.6, 0.14, -0.6), V(0.6, CART_H, 0.6)), darkWood); gb.add(boxGeo(V(-0.62, CART_H - 0.04, -0.62), V(0.62, CART_H, 0.62)), gold);
      for (const sx of [-0.55, 0.55]) for (const sz of [-0.45, 0.45]) { gb.add(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 16).rotateZ(Math.PI / 2).translate(sx, 0.15, sz), darkWood); gb.add(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 8).rotateZ(Math.PI / 2).translate(sx, 0.15, sz), gold); }
      gb.add(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6).rotateZ(Math.PI / 2).translate(0, 0.15, -0.45), lam("iron", () => ({ color: "#2f3036" }))); gb.add(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6).rotateZ(Math.PI / 2).translate(0, 0.15, 0.45), lam("iron", () => ({ color: "#2f3036" })));
      gb.add(boxGeo(V(-0.06, CART_H, 0.6), V(0.06, CART_H + 0.9, 0.66)), darkWood); gb.add(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8).rotateZ(Math.PI / 2).translate(0, CART_H + 0.9, 0.66), darkWood);
      const parts = this.candleGeo(0.44, GIANT_H, 11);
      gb.add(parts[0].translate(0, CART_H, 0), lam("waxGiant", () => ({ map: rep(waxTex(), 3, 2), color: "#ffe6b0" })));
      for (const p of parts.slice(1)) gb.add(p.translate(0, CART_H, 0), lam("waxGiant", () => ({ map: rep(waxTex(), 3, 2), color: "#ffe6b0" })));
      for (const y of [1.3, 2.4, 3.3]) gb.add(new THREE.TorusGeometry(0.452, 0.03, 6, 32).rotateX(Math.PI / 2).translate(0, CART_H + y, 0), red);
      gb.add(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20).rotateX(Math.PI / 2).translate(0, CART_H + 1.85, 0.45), red); gb.add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16).rotateX(Math.PI / 2).translate(0, CART_H + 1.85, 0.47), gold);
      gb.add(new THREE.TorusGeometry(0.45, 0.025, 6, 32).rotateX(Math.PI / 2).translate(0, CART_H + 0.25, 0), gold); gb.add(new THREE.TorusGeometry(0.45, 0.025, 6, 32).rotateX(Math.PI / 2).translate(0, CART_H + 0.4, 0), gold);
      gb.add(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 4).translate(0, GIANT_TOP + 0.02, 0), lam("wick", () => ({ color: "#1a1410" })));
      gb.build(this.giant); }
    this.giantFlame = this.flame(this.giant, 0, GIANT_TOP + 0.04, 0, 0.42, 1.6);
    // the gold measuring rod + mark ring (shot 18)
    this.rod = new THREE.Group(); R.add(this.rod);
    { const rb = new Batch(); rb.add(new THREE.CylinderGeometry(0.025, 0.025, GIANT_TOP + 0.4, 8).translate(0, (GIANT_TOP + 0.4) / 2, 0), gold);
      for (let k = 1; k < 9; k++) rb.add(new THREE.CylinderGeometry(0.033, 0.033, 0.02, 8).translate(0, k * 0.5, 0), lam("rodMark", () => ({ color: "#7a1a20" })));
      rb.add(new THREE.BoxGeometry(0.3, 0.04, 0.04).translate(0.15, GIANT_TOP, 0), lam("rodMark", () => ({ color: "#7a1a20" }))); rb.build(this.rod); }
    // the wagons of wax queue (shot 7)
    R.add(this.wagons);
    { const wb = new Batch(), waxBlock = lam("waxBlocks", () => ({ map: waxTex(), color: "#fff4dc" }));
      const wood = lam("wagonWood", () => ({ map: woodTex(), color: "#b08060" })), iron = lam("iron", () => ({ color: "#2f3036" }));
      for (let k = 0; k < 5; k++) { const z = -3.6 + k * 2.45, x = LINE_X;
        // a little hand wagon: plank bed, low side boards, four spoked wheels, a pull handle, piled high with wax blocks
        wb.add(boxGeo(V(x - 0.5, 0.48, z - 0.85), V(x + 0.5, 0.56, z + 0.85)), wood);
        for (const s of [-1, 1]) { wb.add(boxGeo(V(x + s * 0.5 - 0.03, 0.56, z - 0.85), V(x + s * 0.5 + 0.03, 0.78, z + 0.85)), wood); wb.add(boxGeo(V(x - 0.5, 0.56, z + s * 0.85 - 0.03), V(x + 0.5, 0.78, z + s * 0.85 + 0.03)), wood); }
        for (const sx of [-0.56, 0.56]) for (const sz of [-0.55, 0.55]) { const wx = x + sx, wz = z + sz;
          wb.add(new THREE.TorusGeometry(0.27, 0.035, 6, 20).rotateY(Math.PI / 2).translate(wx, 0.3, wz), wood);
          for (let j = 0; j < 4; j++) wb.add(new THREE.BoxGeometry(0.03, 0.52, 0.03).rotateX((j * Math.PI) / 4).translate(wx, 0.3, wz), wood);
          wb.add(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10).rotateZ(Math.PI / 2).translate(wx, 0.3, wz), iron); }
        for (const sz of [-0.55, 0.55]) wb.add(new THREE.CylinderGeometry(0.025, 0.025, 1.12, 6).rotateZ(Math.PI / 2).translate(x, 0.3, z + sz), iron);
        wb.add(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 6).rotateX(Math.PI / 2 - 0.5).translate(x, 0.62, z - 1.25), wood);
        for (let j = 0; j < 14; j++) { const bx = x - 0.3 + (j % 3) * 0.3, bz = z - 0.6 + (Math.floor(j / 3) % 4) * 0.4, by = 0.56 + (j >= 12 ? 0.3 : 0) + 0.002 * j; if (j >= 12 && (j % 3 === 2)) continue; wb.add(boxGeo(V(bx - 0.13, by, bz - 0.17), V(bx + 0.13, by + 0.27, bz + 0.17)), waxBlock); }
        for (let j = 0; j < 4; j++) wb.add(boxGeo(V(x - 0.25 + (j % 2) * 0.32, 1.13, z - 0.4 + Math.floor(j / 2) * 0.5), V(x - 0.01 + (j % 2) * 0.32, 1.38, z - 0.08 + Math.floor(j / 2) * 0.5)), waxBlock);
      }
      wb.build(this.wagons); }
    // the feast (shots 20-22)
    R.add(this.feast);
    { const fb = new Batch(), cloth = lam("tablecloth", () => ({ color: "#f4efe4" }));
      const table = (x0: number, z0: number, x1: number, z1: number) => { fb.add(boxGeo(V(x0, 0.78, z0), V(x1, 0.84, z1)), darkWood); fb.add(boxGeo(V(x0 - 0.04, 0.6, z0 - 0.04), V(x1 + 0.04, 0.845, z1 + 0.04)), cloth);
        for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) fb.add(boxGeo(V(x - 0.05, 0, z - 0.05), V(x + 0.05, 0.6, z + 0.05)), darkWood); };
      table(-2.2, HEAD_T[2] - 0.35, 2.2, HEAD_T[2] + 0.35);
      for (const s of [-1, 1]) table(s * FEAST_X - 0.45, -4.6, s * FEAST_X + 0.45, 7.0);
      const foods = ["bread", "pie", "meat-cooked", "grapes", "cheese", "apple", "meat-ribs", "loaf-round", "pear", "fish", "cake", "pumpkin-basic"];
      let n = 0;
      const dish = (x: number, z: number) => { const f = foods[n++ % foods.length]; this.put(fb, "plate-dinner", 0.03, x, 0.845, z, 0); this.put(fb, f, f === "cake" || f === "pumpkin-basic" ? 0.2 : 0.13, x, 0.87, z, n * 1.3); };
      for (let x = -1.8; x <= 1.81; x += 0.6) dish(x, HEAD_T[2] + 0.05);
      for (const s of [-1, 1]) for (let z = -4.2; z < 6.8; z += 0.75) { dish(s * FEAST_X + (n % 2 ? 0.18 : -0.18), z); if (n % 3 === 0) this.put(fb, "mug", 0.12, s * FEAST_X, 0.845, z + 0.35, 0); }
      for (const [x, z] of [[-1.2, HEAD_T[2]], [1.2, HEAD_T[2]], [-FEAST_X, -1], [FEAST_X, -1], [-FEAST_X, 3.4], [FEAST_X, 3.4]] as const) {
        fb.add(lathe([[0, 0], [0.1, 0], [0.04, 0.05], [0.03, 0.3], [0.06, 0.33]], 12).translate(x, 0.845, z), gold);
        for (const dz of [-0.12, 0.12]) { fb.add(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8).translate(x, 1.27, z + dz), lam("waxM", () => ({ map: waxTex() }))); this.flame(this.feast, x, 1.37, z + dz, 0.09, 0.7); }
        fb.add(new THREE.BoxGeometry(0.02, 0.02, 0.3).translate(x, 1.17, z), gold);
      }
      for (const s of [-1, 1]) for (const d of [-1, 1]) fb.add(boxGeo(V(s * FEAST_X + d * 0.75 - 0.15, 0.42, -4.6), V(s * FEAST_X + d * 0.75 + 0.15, 0.48, 7.0)), darkWood);
      fb.build(this.feast); }
  }

  // ---------------- the workshop ----------------
  private buildShop(b: Batch, bn: Batch) {
    const [sx, , sz] = SHOP, R = this.root;
    const brickM = lam("shopBrickM", () => ({ map: rep(brickTex(), 2, 1.2) })), wood = lam("shopWood", () => ({ map: woodTex() })), wax = lam("waxM", () => ({ map: waxTex() }));
    { const g = new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2).translate(sx, 0, sz); b.add(g, lam("shopFloor", () => ({ map: rep(plankTex(), 2, 2) }))); }
    const wall = (x0: number, z0: number, x1: number, z1: number) => bn.add(quad(V(x0, 0, z0), V(x1, 0, z1), V(x1, 3.6, z1), V(x0, 3.6, z0), Math.hypot(x1 - x0, z1 - z0) / 3.5, 1), brickM);
    wall(sx - 3.5, sz - 3.5, sx + 3.5, sz - 3.5); wall(sx + 3.5, sz - 3.5, sx + 3.5, sz + 3.5); wall(sx + 3.5, sz + 3.5, sx - 3.5, sz + 3.5); wall(sx - 3.5, sz + 3.5, sx - 3.5, sz - 3.5);
    bn.add(new THREE.PlaneGeometry(7, 7).rotateX(Math.PI / 2).translate(sx, 3.6, sz), lam("ceilWood", () => ({ map: rep(plankTex(), 4, 6), color: "#6a4a3a" })));
    for (let z = -3; z <= 3; z += 1.2) bn.add(boxGeo(V(sx - 3.5, 3.3, sz + z - 0.1), V(sx + 3.5, 3.6, sz + z + 0.1)), wood);
    // window with the moon
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.1).rotateY(Math.PI / 2).translate(sx - 3.48, 2.0, sz - 0.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.16, 0.38) })); R.add(win);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24).rotateY(Math.PI / 2).translate(sx - 3.47, 2.25, sz - 1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 1.9) })); moon.layers.set(NOINK); R.add(moon);
    for (const dz of [-0.62, 0, 0.62]) b.add(boxGeo(V(sx - 3.5, 1.42, sz - 0.8 + dz - 0.04), V(sx - 3.4, 2.58, sz - 0.8 + dz + 0.04)), wood);
    for (const y of [1.42, 2.0, 2.56]) b.add(boxGeo(V(sx - 3.5, y - 0.04, sz - 1.42), V(sx - 3.4, y + 0.04, sz - 0.18)), wood);
    // shelves of finished candles along the back wall
    for (let row = 0; row < 3; row++) {
      const y = 0.9 + row * 0.75; b.add(boxGeo(V(sx - 2.8, y - 0.04, sz - 3.5), V(sx + 2.8, y, sz - 3.1)), wood);
      for (let k = 0; k < 18; k++) { const h = 0.18 + 0.22 * hh(k, row), x = sx - 2.6 + k * 0.3, z = sz - 3.3 + 0.08 * (k % 2), r = 0.04 + 0.02 * hh(k, row + 5);
        b.add(new THREE.CylinderGeometry(r, r, h, 10).translate(x, y + h / 2, z), lam("waxCol" + (k % 4), () => ({ map: waxTex(), color: ["#fff4dc", "#f2c8a0", "#e8a8a8", "#f4e0a0"][k % 4] }))); }
    }
    // racks of dipped candles hanging in pairs from the beams
    for (let k = 0; k < 14; k++) { const x = sx + 0.6 + (k % 7) * 0.38, z = sz + 1.0 + Math.floor(k / 7) * 0.8;
      b.add(new THREE.CylinderGeometry(0.005, 0.005, 1.1, 4).translate(x, 2.75, z), lam("wick", () => ({ color: "#1a1410" })));
      for (const d of [-0.06, 0.06]) b.add(new THREE.CylinderGeometry(0.022, 0.016, 0.5, 8).translate(x + d, 1.95, z), wax); }
    b.add(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8).rotateZ(Math.PI / 2).translate(sx + 1.8, 3.3, sz + 1.0), wood); b.add(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8).rotateZ(Math.PI / 2).translate(sx + 1.8, 3.3, sz + 1.8), wood);
    // the wax pot over a fire
    const px = sx - 2.4, pz = sz - 2.2;
    b.add(new THREE.CylinderGeometry(0.62, 0.7, 0.4, 18).translate(px, 0.2, pz), brickM);
    b.add(lathe([[0, 0], [0.32, 0], [0.45, 0.15], [0.48, 0.42], [0.5, 0.45]], 24).translate(px, 0.4, pz), lam("iron", () => ({ color: "#2f3036", side: THREE.DoubleSide })));
    b.add(new THREE.CircleGeometry(0.46, 24).rotateX(-Math.PI / 2).translate(px, 0.78, pz), lam("meltedWax", () => ({ color: "#f8e8c0" })));
    for (let k = 0; k < 5; k++) this.flame(R, px + 0.45 * Math.cos(k * 1.25), 0.38, pz + 0.45 * Math.sin(k * 1.25), 0.22, 0.6);
    this.put(b, "log_stack", 0.45, px + 1.2, 0, pz - 0.3, 0.6);
    this.put(b, "pot_large", 0.8, sx + 2.8, 0, sz - 2.6, 0); this.put(b, "pot_large", 0.7, sx + 2.9, 0, sz - 1.6, 1); this.put(b, "bag", 0.5, sx - 2.9, 0, sz + 2.6, 0.4);
    // the bench: thin wax stick, ruler, moulds, candles burning
    const [ox, , oz] = OLD_SHOP, bz = oz + 0.95;
    b.add(boxGeo(V(ox - 1.1, 0.86, bz - 0.4), V(ox + 1.1, 0.92, bz + 0.4)), wood);
    for (const dx of [-1.0, 1.0]) for (const dz of [-0.32, 0.32]) b.add(boxGeo(V(ox + dx - 0.05, 0, bz + dz - 0.05), V(ox + dx + 0.05, 0.86, bz + dz + 0.05)), wood);
    b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 10).rotateZ(Math.PI / 2).translate(ox - 0.05, 0.95, bz - 0.05), wax);
    b.add(boxGeo(V(ox - 0.7, 0.92, bz + 0.1), V(ox + 0.6, 0.935, bz + 0.2)), lam("rulerM", () => ({ map: rulerTex() })));
    for (let k = 0; k < 4; k++) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12).translate(ox + 0.65 + k * 0.12, 0.99, bz - 0.22), lam("tin", () => ({ color: "#9aa0a8" })));
    for (const [dx, h] of [[-0.95, 0.26], [0.95, 0.2]] as const) { b.add(new THREE.CylinderGeometry(0.04, 0.04, h, 10).translate(ox + dx, 0.92 + h / 2, bz - 0.2), wax); this.flame(R, ox + dx, 0.92 + h + 0.01, bz - 0.2, 0.1, 1.1); }
    this.shopGlass = new THREE.Group(); R.add(this.shopGlass);
  }

  // ---------------- the cutaway ----------------
  private buildCut() {
    const [cx, , cz] = CUT, R = this.root, g = new THREE.Group(); g.position.set(cx, 0.3, cz); R.add(g);
    const H = GIANT_H, ro = 0.85, ri = 0.5, rc = 0.11; // drawn fatter than the real candle so the inside reads
    const shellM = twoTone(new THREE.MeshLambertMaterial({ map: rep(waxTex(), 2, 2), side: THREE.DoubleSide })), cutM = twoTone(new THREE.MeshLambertMaterial({ color: "#f8e6c4" }));
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(ro, ro, H, 40, 1, true, 0, Math.PI), shellM); outer.position.y = H / 2;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(ri, ri, H, 40, 1, true, 0, Math.PI), twoTone(new THREE.MeshLambertMaterial({ color: "#5a4030", side: THREE.DoubleSide }))); inner.position.y = H / 2;
    const top = new THREE.Mesh(new THREE.RingGeometry(ri, ro, 40, 1, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), cutM); top.position.y = H; top.rotation.y = 0;
    const bot = new THREE.Mesh(new THREE.CircleGeometry(ro, 40, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), cutM);
    // the two cut faces (shell walls seen in section) — the half lies at +x (theta 0..pi in CylinderGeometry)
    const face = (s: number) => new THREE.Mesh(quad(V(0, 0, s * ri), V(0, 0, s * ro), V(0, H, s * ro), V(0, H, s * ri)), cutM);
    for (const m of [outer, inner, top, bot, face(1), face(-1)]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
    const ghost = new THREE.Mesh(new THREE.CylinderGeometry(ro, ro, H, 40, 1, true, Math.PI, Math.PI).translate(0, H / 2, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.85, 0.6), transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide })); ghost.layers.set(NOINK); g.add(ghost);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(ro, 0.025, 6, 48).rotateX(Math.PI / 2).translate(0, H, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.1, 0.7) })); rim.layers.set(NOINK); g.add(rim);
    for (const y of [0.9, 2.0, 3.1]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(ro + 0.01, ro + 0.01, 0.08, 40, 1, true, 0, Math.PI).translate(0, y, 0), twoTone(new THREE.MeshLambertMaterial({ color: "#a8222a", side: THREE.DoubleSide }))); g.add(band); }
    // the hidden core: a thin bright stick down the middle, shrinking as it burns
    this.cutCore = new THREE.Mesh(new THREE.CylinderGeometry(rc, rc, 1, 16).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.05, 0.45) }));
    this.cutCore.scale.y = H; g.add(this.cutCore);
    this.cutFlame = this.flame(g, 0, H, 0, 0.32, 1.4);
    // stand + stars + a sun and a moon circling (time passing)
    const st = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.35, 0.3, 40).translate(0, -0.15, 0), twoTone(new THREE.MeshLambertMaterial({ color: "#3a2a5a" }))); st.receiveShadow = true; g.add(st);
    const starG = new THREE.BufferGeometry(), pts: number[] = [];
    for (let k = 0; k < 900; k++) { const a = hh(k, 81) * Math.PI * 2, e = (hh(k, 82) - 0.2) * 1.4, d = 60; pts.push(cx + d * Math.cos(a) * Math.cos(e), 2 + d * Math.sin(e), cz + d * Math.sin(a) * Math.cos(e)); }
    starG.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: new THREE.Color(1.6, 1.6, 1.8), size: 0.22, sizeAttenuation: true, fog: false })); stars.layers.set(NOINK); R.add(stars);
    for (const c of [new THREE.Color(3.2, 2.4, 0.9), new THREE.Color(1.6, 1.7, 2.0)]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.layers.set(NOINK); sp.visible = false; R.add(sp); this.sunMoon.push(sp); }
  }

  // ---------------- small props ----------------
  private makeBucket() {
    const g = new THREE.Group(), bb = new Batch();
    bb.add(lathe([[0, 0], [0.13, 0], [0.16, 0.26], [0.165, 0.27]], 20), lam("bucketWood", () => ({ map: staveTex(), side: THREE.DoubleSide })));
    for (const y of [0.05, 0.21]) bb.add(new THREE.TorusGeometry(0.135 + y * 0.12, 0.012, 6, 24).rotateX(Math.PI / 2).translate(0, y, 0), lam("iron", () => ({ color: "#2f3036" })));
    bb.add(new THREE.CircleGeometry(0.15, 20).rotateX(-Math.PI / 2).translate(0, 0.22, 0), lam("meltedWax", () => ({ color: "#f8e8c0" })));
    bb.add(new THREE.TorusGeometry(0.16, 0.008, 6, 20, Math.PI).translate(0, 0.27, 0), lam("iron", () => ({ color: "#2f3036" })));
    bb.build(g); g.visible = false; return g;
  }
  private makeHourglass() {
    const g = new THREE.Group(), bb = new Batch(), gold = lam("goldC", () => ({ color: "#e8b23a" }));
    for (const y of [0, 0.36]) bb.add(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16).translate(0, y + 0.015, 0), gold);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; bb.add(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6).translate(0.09 * Math.cos(a), 0.195, 0.09 * Math.sin(a)), gold); }
    bb.add(lathe([[0, 0.03], [0.075, 0.03], [0.07, 0.12], [0.012, 0.195], [0.07, 0.27], [0.075, 0.36], [0, 0.36]], 16), lam("glassC", () => ({ color: "#cfe8f0" })));
    bb.add(lathe([[0, 0.03], [0.07, 0.03], [0.06, 0.1], [0.02, 0.16], [0, 0.16]], 16).translate(0, 0.001, 0), lam("sand", () => ({ color: "#e8b860" })));
    bb.build(g); g.visible = false; return g;
  }

  // ---------------- per frame ----------------
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id); if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    v = new THREE.Vector3((fx * Math.cos(az) - fz * Math.sin(az)) * Math.cos(el), Math.sin(el), (fz * Math.cos(az) + fx * Math.sin(az)) * Math.cos(el)).normalize();
    this.sunCache.set(id, v); return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], place = placeOf(id);
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 8, 10, 40);
    this.sun.position.copy(focus).addScaledVector(sunDir, 160); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 340; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat * 1.06;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms; K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; scene.fog = this.fog; scene.background = null;
    // windows + light shafts follow the time of day
    const winK = s.light === "day" ? 1.5 : s.light === "golden" ? 1.3 : 0.55;
    this.windows.color.setRGB(winK * (s.light === "night" ? 0.55 : 1.05), winK * (s.light === "night" ? 0.65 : 0.95), winK * (s.light === "night" ? 1.1 : s.light === "golden" ? 0.7 : 0.9));
    for (const sh of this.shafts) { const m = sh.material as THREE.MeshBasicMaterial; m.color.setRGB(...(s.light === "day" ? [0.2, 0.18, 0.14] : s.light === "golden" ? [0.26, 0.15, 0.06] : [0.05, 0.07, 0.13]) as [number, number, number]); }
    // flames flicker (deterministic)
    for (const fl of this.flames) { const k = fl.k, a = 1 + 0.13 * Math.sin(t * 17 + k * 2.1) + 0.07 * Math.sin(t * 29 + k), w = 1 + 0.08 * Math.sin(t * 23 + k * 1.3);
      fl.g.scale.set(w, a, w); fl.g.rotation.z = 0.06 * Math.sin(t * 11 + k); (fl.glow.material as THREE.SpriteMaterial).opacity = (s.light === "night" ? 1 : 0.6) * (0.85 + 0.15 * Math.sin(t * 13 + k)); }

    // ---- props ----
    const hall = place === "hall";
    this.coro.visible = id === 4 || id === 5;
    this.coroFlame.g.visible = !(id === 5 && t > T_OUT + 0.12);
    if (id === 5) { const k = 1 - smooth((t - T_OUT) / 0.15); this.coroFlame.g.scale.multiplyScalar(Math.max(0.01, k)); }
    this.giant.visible = hall && id >= 13;
    if (this.giant.visible) this.giant.position.set(GIANT[0], 0, id === 13 ? cartZ(t) : GIANT[2]);
    const lit = id >= 14 && t >= T_BURN - 0.05 && t < T_VANISH + 0.4;
    this.giantFlame.g.visible = lit;
    if (id === 14) { const k = smooth((t - T_BURN + 0.05) / 0.3); this.giantFlame.g.scale.multiplyScalar(Math.max(0.01, k * (1 + 0.6 * Math.exp(-(t - T_BURN) * 6)))); }
    if (id === 21) { const k = smooth((t - T_VANISH) / 0.35); this.giantFlame.g.position.y = GIANT_TOP + 0.04 - 0.55 * k; this.giantFlame.g.scale.multiplyScalar(Math.max(0.01, 1 - k)); } else this.giantFlame.g.position.y = GIANT_TOP + 0.04;
    this.rod.visible = id === 18; this.rod.position.set(GIANT[0] + 0.62, 0, GIANT[2] + 0.12);
    this.wagons.visible = id === 7;
    this.feast.visible = id >= 20 && id <= 22;
    // the bucket: on the floor in the hook, in his hands when he shows it, swinging at the end
    const toCam = V(cam.position.x, 0, cam.position.z);
    const held = (p: V3, y: number, d = 0.24) => { toCam.set(cam.position.x - p[0], 0, cam.position.z - p[2]).normalize(); return V(p[0] + toCam.x * d, y, p[2] + toCam.z * d); };
    this.bucket.visible = [1, 2, 7, 9, 10, 26].includes(id);
    if (id === 1) this.bucket.position.set(OLD[0] + 0.42, 0, OLD[2] + 0.1);
    else if (id === 7) this.bucket.position.copy(held(OLD_LINE, 0.62));
    else if (this.bucket.visible) this.bucket.position.copy(held(OLD, id === 2 || id === 26 ? 0.62 + 0.03 * Math.sin(t * 6) : 0.62));
    this.hourglass.visible = id === 12 || (id === 23 && t > T_TIMER - 0.35);
    if (id === 12) this.hourglass.position.set(OLD_SHOP[0] + 0.55, 0.92, OLD_SHOP[2] + 0.85);
    if (id === 23) { const p = held(OLD, 0.62 + 0.18 * smooth((t - T_TIMER + 0.35) / 0.3)); this.hourglass.position.copy(p); this.hourglass.scale.setScalar(1.15); } else this.hourglass.scale.setScalar(1);
    // the cutaway: core burns down from "inside" to "year"; a sun and moon race round the candle
    if (place === "cut") {
      const k = id === 25 ? smooth((t - T_INSIDE - 0.5) / (T_YEAR - T_INSIDE - 0.5)) : 0;
      this.cutCore.scale.y = Math.max(0.001, GIANT_H * (1 - k));
      const out = id === 25 && t > T_YEAR;
      this.cutFlame.g.position.y = GIANT_H * (1 - k) + 0.02; this.cutFlame.g.visible = !out;
      if (out) this.cutFlame.g.scale.setScalar(0.01);
      const ph = id === 25 ? (t - T_INSIDE) * 2.6 : (t - 50.3) * 0.5;
      this.sunMoon.forEach((sp, i) => { const a = ph + i * Math.PI; sp.visible = true; sp.position.set(CUT[0] + 7 * Math.cos(a), 2.4 + 4.5 * Math.sin(a), CUT[2] - 7); sp.scale.setScalar(i ? 2.2 : 3.2); });
    } else this.sunMoon.forEach((sp) => (sp.visible = false));
    void clamp01; void T_WEEK; void SERVANT;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0; const usedA: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++); const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw); a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2); a.mesh.castShadow = L.actorShadow; usedA.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0; const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++); e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); e2.use(!!p.soft);
      e2.mesh.visible = true; e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0); else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1); fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of usedA) a.bind();
    for (const e3 of fused) e3.bind();
    void cloudHD; void SEAT_Y; void THRONE; void CORO_TOP; void OLD_SHOP; void CART_H;
    return focus;
  }
}
