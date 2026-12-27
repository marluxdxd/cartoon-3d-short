// "The Polite Pickpocket" as one three.js scene: a busy cobbled MARKET STREET (origin; two rows of detailed townhouses,
// awnings, market stalls piled with produce, barrels, crates, carts, flower boxes, gas lamps, bunting, laundry lines,
// shop signs, a red post box, a café table, chimney smoke, pigeons), the thief's DEN (-60 x: desk, wallet piles, wax
// blocks, copied keys on a wall), the emptied BEDROOM (+60 x) and a LOCK close-up (-120 x). Kenney CC0 kits for stalls,
// carts, barrels, plants and food; everything else is built and painted here.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, quad, house } from "./build";
import { ctex, rep, cobbleHD, stoneHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { lathe } from "./china";
import { GodRays, Motes, Sparks, Flare, Moon, heroMetal } from "./drama";
import {
  FPS, SHOTS, ShotDef, camAt, smooth, HOUSE_X, POSTBOX, TABLE, NEWSBOY, DOOR_X, DESK, DESK_TOP, KEYWALL_Z, BED, PILLOW, LOCK, placeOf,
  T_COIN, T_RING, T_LETTER, T_50, T_100, T_200, T_EMPTIED, T_OPENED, T_PRESS, T_WAX, T_COPY, T_ADDRESS, T_LOCKS,
} from "./story";

export type Kit = Record<string, THREE.Object3D>;
const TOWN = ["stall", "stall-red", "stall-green", "stall-bench", "stall-stool", "cart", "cart-high", "lantern", "banner-red", "banner-green", "wheel", "tree", "tree-high-round", "hedge", "fountain-round"];
const NAT = ["pot_large", "pot_small", "flower_redA", "flower_yellowA", "flower_purpleB", "plant_bush", "plant_bushDetailed", "log_stack"];
const FOOD = ["barrel", "bag", "bowl", "bread", "cabbage", "carrot", "fish", "pumpkin-basic", "apple", "grapes", "cheese", "pie", "loaf-round", "pear", "orange", "cake", "mug", "eggplant", "leek", "onion", "radish", "mushroom"];
export const loadKit = async (): Promise<Kit> => {
  const L = new GLTFLoader(), kit: Kit = {};
  await Promise.all([...TOWN.map((n) => ["town", n]), ...NAT.map((n) => ["nat", n]), ...FOOD.map((n) => ["food", n])].map(async ([d, n]) => { try { kit[n] = (await L.loadAsync(staticFile(`pick/models/${d}/${n}.glb`))).scene; } catch { /* missing model: skipped */ } }));
  return kit;
};
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const RECOLOR: Record<string, string> = { grass: "#5f9a3c", leafsGreen: "#4f8f3a", woodBark: "#6a4a32", wood: "#8a5a3a", woodBarkDark: "#5a3a2a", woodDark: "#5a3a2a", woodInner: "#d8c098", stone: "#a8a49a", stoneDark: "#7f7c74", dirt: "#7a5a3a" };

// ---------------- painted textures ----------------
const woodTex = () => ctex("woodGrainP", 256, 256, (g, r) => { g.fillStyle = "#7a4a2a"; g.fillRect(0, 0, 256, 256); for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(${40 + r() * 30},${20 + r() * 10},10,0.35)`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * 256; g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + 6 * Math.sin(x * 0.05 + k)); g.stroke(); } });
const plankTex = () => ctex("planksP", 512, 512, (g, r) => { for (let i = 0; i < 8; i++) { const c = 110 + r() * 30; g.fillStyle = `rgb(${c},${c * 0.68},${c * 0.42})`; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(30,15,5,0.5)"; g.fillRect(0, i * 64, 512, 3); for (let k = 0; k < 6; k++) { g.strokeStyle = "rgba(60,30,10,0.25)"; g.lineWidth = 2; g.beginPath(); const y = i * 64 + 8 + r() * 48; g.moveTo(0, y); g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y); g.stroke(); } } });
const brickTex = () => ctex("denBrick", 512, 512, (g, r) => { g.fillStyle = "#4a3a34"; g.fillRect(0, 0, 512, 512); for (let row = 0; row < 16; row++) for (let i = 0; i < 9; i++) { const x = i * 64 + (row % 2) * 32 - 32, y = row * 32, c = 110 + r() * 40; g.fillStyle = `rgb(${c + 20},${c * 0.62},${c * 0.5})`; g.fillRect(x + 2, y + 2, 60, 28); } });
const paperTex = () => ctex("wallpaper", 256, 256, (g) => { g.fillStyle = "#6a8a7a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#7f9f8c"; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 14, 256); g.fillStyle = "#e8d8a0"; for (let y = 16; y < 256; y += 64) for (let x = 23; x < 256; x += 64) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } });
const awningTex = (k: number) => ctex("awning" + k, 256, 128, (g) => { const c = [["#c8323a", "#f4efe4"], ["#2f6fb5", "#f4efe4"], ["#2f8a4f", "#f2e6c8"], ["#e8a030", "#f4efe4"]][k % 4]; for (let x = 0; x < 256; x += 32) { g.fillStyle = c[(x / 32) % 2]; g.fillRect(x, 0, 32, 128); } g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 110, 256, 18); });
const signTex = (k: number) => ctex("shopSign" + k, 256, 128, (g) => { g.fillStyle = ["#2a3f6a", "#6a2a2a", "#2a5a3a", "#5a3a6a"][k % 4]; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#e8b23a"; g.lineWidth = 8; g.strokeRect(8, 8, 240, 112); g.fillStyle = "#f2c230";
  if (k % 4 === 0) { g.beginPath(); g.ellipse(128, 64, 40, 30, 0, 0, 7); g.fill(); g.fillStyle = "#2a3f6a"; g.fillRect(108, 54, 40, 20); }          // loaf
  else if (k % 4 === 1) { g.beginPath(); g.moveTo(90, 90); g.lineTo(128, 30); g.lineTo(166, 90); g.fill(); }                                    // hat
  else if (k % 4 === 2) { g.beginPath(); g.arc(128, 64, 34, 0, 7); g.fill(); g.fillStyle = "#2a5a3a"; g.beginPath(); g.arc(128, 64, 18, 0, 7); g.fill(); } // ring
  else { g.fillRect(100, 40, 56, 48); g.fillStyle = "#5a3a6a"; g.fillRect(112, 52, 32, 24); } });
const leatherTex = () => ctex("leather", 128, 128, (g, r) => { g.fillStyle = "#6a3a22"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 200; i++) { g.fillStyle = r() < 0.5 ? "rgba(30,15,5,0.15)" : "rgba(160,110,70,0.12)"; g.fillRect(r() * 128, r() * 128, 2, 2); } g.strokeStyle = "#e8c890"; g.setLineDash([6, 5]); g.lineWidth = 2; g.strokeRect(8, 8, 112, 112); });
const noteTex = () => ctex("noteCard", 256, 160, (g) => { g.fillStyle = "#fbfaf4"; g.fillRect(0, 0, 256, 160); g.strokeStyle = "#2a3a6a"; g.lineWidth = 6; g.lineCap = "round"; for (let i = 0; i < 3; i++) { g.beginPath(); for (let x = 30; x < 226; x += 4) { const y = 40 + i * 38 + 6 * Math.sin(x * 0.2 + i) * Math.sin(x * 0.05); x === 30 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } g.fillStyle = "#b8222a"; g.beginPath(); g.arc(214, 134, 8, 0, 7); g.fill(); });
const letterTex = () => ctex("loveLetter", 256, 160, (g) => { g.fillStyle = "#f8c8d8"; g.fillRect(0, 0, 256, 160); g.strokeStyle = "#c87898"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 90); g.lineTo(256, 0); g.stroke(); g.fillStyle = "#c8223a"; g.beginPath(); g.arc(118, 88, 14, 0, 7); g.arc(138, 88, 14, 0, 7); g.fill(); g.beginPath(); g.moveTo(104, 94); g.lineTo(128, 122); g.lineTo(152, 94); g.fill(); });
const waxBlockTex = (imprint: boolean) => ctex("waxBlock" + imprint, 256, 256, (g) => { g.fillStyle = "#c8452a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "rgba(255,200,170,0.25)"; g.fillRect(0, 0, 256, 30);
  if (imprint) { g.fillStyle = "#7a2010"; g.beginPath(); g.arc(80, 128, 34, 0, 7); g.fill(); g.fillStyle = "#c8452a"; g.beginPath(); g.arc(80, 128, 16, 0, 7); g.fill(); g.fillStyle = "#7a2010"; g.fillRect(110, 118, 110, 20); g.fillRect(180, 138, 14, 26); g.fillRect(204, 138, 12, 20); } });
const glowTex = () => ctex("glow", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const smokeTex = () => ctex("smokePuff", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(235,232,240,0.75)"); gr.addColorStop(1, "rgba(235,232,240,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });

// ---------------- flames ----------------
const FLAME_GEO = lathe([[0, 0], [0.38, 0.12], [0.5, 0.35], [0.4, 0.62], [0.18, 0.86], [0, 1.0]], 16);
const FL_OUT = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.45, 0.32), fog: false }), FL_IN = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 3.4, 1.7), fog: false });
type Flame = { g: THREE.Group; k: number; glow: THREE.Sprite };
const KEY_METAL = heroMetal("brass", 0.24);
/** a 3D key along +x: ring bow, shaft, bit with two teeth (length ~0.11 m) */
const keyGeo = (s = 1) => {
  const parts = [new THREE.TorusGeometry(0.018 * s, 0.006 * s, 6, 16).rotateX(Math.PI / 2), new THREE.CylinderGeometry(0.004 * s, 0.004 * s, 0.075 * s, 6).rotateZ(Math.PI / 2).translate(0.055 * s, 0, 0),
    new THREE.BoxGeometry(0.008 * s, 0.003 * s, 0.018 * s).translate(0.082 * s, 0, 0.01 * s), new THREE.BoxGeometry(0.006 * s, 0.003 * s, 0.012 * s).translate(0.07 * s, 0, 0.008 * s)];
  const b = new Batch(); const m = KEY_METAL; parts.forEach((p) => b.add(p, m));
  const g = new THREE.Group(); b.build(g); return g;
};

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
  private windowsLit: THREE.MeshBasicMaterial;
  private doors: THREE.Group[] = [];
  private smoke: { s: THREE.Sprite; x: number; y: number; z: number; k: number }[] = [];
  private laundry: THREE.Mesh[] = [];
  private tableItems: { o: THREE.Object3D; t: number }[] = [];
  private wallets!: THREE.InstancedMesh;
  private lockKey!: THREE.Group; private lockDoor!: THREE.Group;
  private flare!: Flare; private moon!: Moon; private denRay!: GodRays; private denMotes!: Motes; private lampRays: GodRays[] = []; private fileSparks!: Sparks; private lockSparks!: Sparks;
  private pressKey!: THREE.Group; private waxPlain!: THREE.Mesh; private waxPrint!: THREE.Mesh; private copyKey!: THREE.Group; private addrSet!: THREE.Group;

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
    this.windowsLit = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, 0.7), transparent: true, opacity: 0, depthWrite: false });
    const b = new Batch(), bn = new Batch();
    this.buildStreet(b);
    this.buildDen(b, bn);
    this.buildRoom(b, bn);
    this.buildLock(b);
    b.build(R); bn.build(R, false);
    // drama kit: flare, moon, a moonbeam through the den window with dust in it, lamp beams in the fog, sparks
    this.flare = new Flare(R); this.moon = new Moon(R);
    this.denRay = new GodRays(R, V(-63.4, 2.3, -0.4), V(-60.2, 0.4, -1.0), 1.0, new THREE.Color(0.95, 1.15, 1.9), 3, 2.4);
    this.denMotes = new Motes(R, V(-61.8, 1.4, -0.7), V(2.6, 1.8, 1.0), 46);
    for (const [x, s] of [[-18, 1], [-10.5, -1], [-2, -1], [6.8, 1], [12.5, -1], [21, 1]] as const) this.lampRays.push(new GodRays(R, V(x, 3.35, s * 4.85), V(x, 0.0, s * 4.85), 0.35, new THREE.Color(1.0, 0.66, 0.28), 3, 4.5));
    this.fileSparks = new Sparks(R, V(DESK[0] - 0.33, DESK_TOP + 0.03, DESK[2] + 0.13), 24, new THREE.Color(4.0, 2.6, 0.8), 1.6, 0.008);
    this.lockSparks = new Sparks(R, V(LOCK[0], LOCK[1] + 0.02, LOCK[2] + 0.06), 14, new THREE.Color(2.6, 2.0, 0.9), 0.8, 0.012);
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
  private flame(parent: THREE.Object3D, x: number, y: number, z: number, s: number, glow = 1): Flame {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const o = new THREE.Mesh(FLAME_GEO, FL_OUT); o.scale.set(s * 0.42, s, s * 0.42);
    const i = new THREE.Mesh(FLAME_GEO, FL_IN); i.scale.set(s * 0.22, s * 0.55, s * 0.22); i.position.y = s * 0.04;
    for (const m of [o, i]) { m.layers.set(NOINK); g.add(m); }
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(1.6, 0.85, 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    gl.position.y = s * 0.45; gl.scale.setScalar(s * 5 * glow); gl.layers.set(NOINK); g.add(gl); parent.add(g);
    const f: Flame = { g, k: this.flames.length, glow: gl }; this.flames.push(f); return f;
  }
  /** crate with plank faces and dark edges */
  private crate(b: Batch, x: number, y: number, z: number, s: number, yaw = 0) {
    const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1));
    b.add(boxGeo(V(-s / 2, 0, -s / 2), V(s / 2, s, s / 2)), lam("crateWood", () => ({ map: woodTex(), color: "#c8a070" })), m);
    for (const y2 of [0.02, s - 0.04]) b.add(boxGeo(V(-s / 2 - 0.01, y2, -s / 2 - 0.01), V(s / 2 + 0.01, y2 + 0.04, s / 2 + 0.01)), lam("crateEdge", () => ({ color: "#5a3a22" })), m);
  }
  /** a heap of produce on a tray (food kit) */
  private produce(b: Batch, x: number, y: number, z: number, w: number, d: number, kind: string, n: number, h: number) {
    b.add(boxGeo(V(x - w / 2, y, z - d / 2), V(x + w / 2, y + 0.06, z + d / 2)), lam("trayWood", () => ({ map: woodTex(), color: "#b08060" })));
    for (let k = 0; k < n; k++) { const u = hh(k, x + z), v2 = hh(k, x * 3 + z), lay = Math.floor(k / Math.max(1, n * 0.6)); this.put(b, kind, h, x - w / 2 + 0.1 + u * (w - 0.2), y + 0.06 + lay * h * 0.6, z - d / 2 + 0.08 + v2 * (d - 0.16), k * 1.7); }
  }

  // ---------------- the market street ----------------
  private buildStreet(b: Batch) {
    const R = this.root;
    // cobbles between the kerbs, flagstone pavements, kerb stones
    { const g = new THREE.PlaneGeometry(90, 9.2).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 22, uv.getY(i) * 2.3); b.add(g, lam("cobbles", () => ({ map: cobbleHD() }))); }
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(90, 1.4).rotateX(-Math.PI / 2).translate(0, 0, s * 5.3); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 0.7); b.add(g, lam("pavement", () => ({ map: stoneHD("copeHD") })));
      b.add(boxGeo(V(-45, 0, s * 4.6 - 0.09), V(45, 0.07, s * 4.6 + 0.09)), lam("kerb", () => ({ color: "#b8b0a2" })));
    }
    // the far ends of the street and the ground beyond
    { const g = new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2).translate(0, -0.03, 0); b.add(g, lam("groundFar", () => ({ color: "#8a8478" }))); }
    // two rows of townhouses (fronts on the pavements) + a second, taller row behind + a church spire
    HOUSE_X.forEach((x, k) => { house(b, x, -10, 0, 7, 8, [7, 8.4, 9.8, 8.4][k % 4], k); house(b, x + 3.7, 10, Math.PI, 7, 8, [8.4, 9.8, 7, 9.8][k % 4], k + 3); });
    for (let k = 0; k < 4; k++) { house(b, -29.6 - k * 7.4, -10, 0, 7, 8, 8.4, k + 5); house(b, 29.6 + k * 7.4, -10, 0, 7, 8, 9.8, k + 2); house(b, -26 - k * 7.4, 10, Math.PI, 7, 8, 7, k + 6); house(b, 33.3 + k * 7.4, 10, Math.PI, 7, 8, 8.4, k + 1); }
    for (let k = 0; k < 10; k++) { house(b, -40 + k * 9, -22, 0, 8, 8, 12 + 2 * (k % 3), k + 4); house(b, -36 + k * 9, 22, Math.PI, 8, 8, 13 + 2 * (k % 2), k + 2); }
    { const sp = lam("spire", () => ({ color: "#8a8fa0" })); b.add(boxGeo(V(-3, 0, -40), V(3, 18, -34)), lam("churchStone", () => ({ map: stoneHD("copeHD") }))); b.add(new THREE.ConeGeometry(3.4, 12, 4).rotateY(Math.PI / 4).translate(0, 24, -37), sp); b.add(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 24).rotateX(Math.PI / 2).translate(0, 14.5, -33.9), lam("clockFace", () => ({ color: "#f4efe4" }))); }
    // 3D front doors on the near row (lit doorway behind, swung open on the foggy night) + lit-window glow cards
    HOUSE_X.forEach((x) => {
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.15).translate(x, 1.08, -5.975), this.windowsLit); glow.layers.set(NOINK); R.add(glow);
      const dg = new THREE.Group(); dg.position.set(x - 0.6, 0.02, -5.94); const db = new Batch();
      db.add(boxGeo(V(0, 0, -0.03), V(1.2, 2.16, 0.03)), lam("doorP" + (x % 3), () => ({ map: woodTex(), color: ["#3f6a5a", "#7a2a2a", "#2f4a7a"][Math.abs(Math.round(x)) % 3] })));
      for (const y of [0.55, 1.45]) db.add(boxGeo(V(0.12, y - 0.32, 0.03), V(1.08, y + 0.32, 0.05)), lam("doorPanel", () => ({ color: "#2a2420" })));
      db.add(new THREE.SphereGeometry(0.045, 10, 8).translate(1.02, 1.05, 0.08), lam("brassKnob", () => ({ color: "#e0b040" })));
      db.build(dg); R.add(dg); this.doors.push(dg);
      for (const dx of [-2.2, 2.2]) for (const y of [4.0, 6.8]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.25).translate(x + dx, y, -5.97), this.windowsLit); w.layers.set(NOINK); R.add(w); }
    });
    // awnings over the shops, shop signs on brackets, flower boxes under the upper windows
    HOUSE_X.forEach((x, k) => {
      for (const [sz, ax] of [[-1, x], [1, x + 3.7]] as const) {
        const z0 = sz * 6, out = -sz;
        const g = new THREE.PlaneGeometry(4.2, 1.7).rotateX(-Math.PI / 2 + 0.45 * (sz < 0 ? -1 : 1)).translate(ax + (k % 2 ? 1.4 : -1.4), 2.75, z0 + out * 0.75);
        b.add(g, lam("awn" + ((k + (sz > 0 ? 2 : 0)) % 4), () => ({ map: awningTex(k + (sz > 0 ? 2 : 0)), side: THREE.DoubleSide })));
        b.add(new THREE.PlaneGeometry(4.2, 0.28).translate(ax + (k % 2 ? 1.4 : -1.4), 2.27, z0 + out * 1.5).rotateY(0), lam("awnFringe" + (k % 4), () => ({ map: awningTex(k), side: THREE.DoubleSide })));
        const sx = ax + (k % 2 ? -2.6 : 2.6);
        b.add(boxGeo(V(sx - 0.03, 3.4, z0 + out * 0.02), V(sx + 0.03, 3.46, z0 + out * 1.0)), lam("ironBracket", () => ({ color: "#2a2730" })));
        b.add(new THREE.BoxGeometry(0.04, 0.5, 0.85).translate(sx, 3.12, z0 + out * 0.58), lam("sign" + (k % 4), () => ({ map: signTex(k + (sz > 0 ? 1 : 0)) })));
        for (const dx of [-2.2, 2.2]) { b.add(boxGeo(V(ax + dx - 0.5, 3.15, z0 + out * 0.02), V(ax + dx + 0.5, 3.4, z0 + out * 0.3)), lam("flowerBox", () => ({ map: woodTex(), color: "#a87050" })));
          for (let j = 0; j < 4; j++) this.put(b, ["flower_redA", "flower_yellowA", "flower_purpleB", "flower_redA"][(j + k) % 4], 0.32, ax + dx - 0.36 + j * 0.24, 3.38, z0 + out * 0.16, j); }
      }
    });
    // market stalls on both pavements, piled with produce; barrels, crates, sacks
    const produce = ["apple", "cabbage", "orange", "carrot", "pear", "onion", "pumpkin-basic", "bread", "fish", "grapes", "cheese", "loaf-round"];
    [[-16.5, -1], [-12.2, 1], [-1.2, 1], [12.6, -1], [16.8, 1], [20.6, -1], [-20.2, -1]].forEach(([x, s], k) => {
      const z = s * 4.05, yaw = s < 0 ? 0 : Math.PI;
      this.put(b, ["stall-red", "stall-green"][k % 2], 2.6, x, 0, z, yaw);
      for (const dx of [-0.55, 0.55]) this.produce(b, x + dx, 0.92, z - s * 0.15, 0.85, 0.55, produce[(k * 2 + (dx > 0 ? 1 : 0)) % produce.length], 10, 0.14);
      this.put(b, "barrel", 0.7, x + 1.55, 0, z + s * 0.15, k); this.crate(b, x - 1.5, 0, z + s * 0.1, 0.5, k * 0.4); this.crate(b, x - 1.48, 0.5, z + s * 0.12, 0.38, k);
      this.put(b, "bag", 0.45, x - 1.0, 0, z - s * 0.45, k);
    });
    for (const [x, z] of [[-8.0, -4.95], [-0.8, 4.95], [6.0, 5.0], [9.2, -4.9], [24.5, 4.9], [-24.6, 4.95]] as const) { this.put(b, "barrel", 0.8, x, 0, z, x); this.put(b, "barrel", 0.8, x + 0.62, 0, z + 0.1, x + 1); this.crate(b, x + 0.3, 0, z - Math.sign(z) * 0.55, 0.45, x); }
    // carts parked by the kerb
    this.put(b, "cart", 1.2, 23.6, 0, 3.6, Math.PI / 2); this.put(b, "cart-high", 1.6, 18.4, 0, -3.7, -Math.PI / 2);
    // gas lamps (post, cross bar, glass lantern + flame), benches, a horse trough-ish fountain, trees in tubs
    for (const [x, s] of [[-18, 1], [-10.5, -1], [-2, -1], [6.8, 1], [12.5, -1], [21, 1], [-25, -1], [27, -1]] as const) {
      const z = s * 4.85, post = lam("lampPost", () => ({ color: "#26332e" }));
      b.add(new THREE.CylinderGeometry(0.06, 0.09, 3.3, 10).translate(x, 1.65, z), post); b.add(new THREE.CylinderGeometry(0.14, 0.18, 0.35, 10).translate(x, 0.17, z), post);
      b.add(new THREE.BoxGeometry(0.5, 0.04, 0.04).translate(x, 3.05, z), post);
      b.add(new THREE.CylinderGeometry(0.16, 0.12, 0.42, 6).translate(x, 3.5, z), lam("lampGlass", () => ({ color: "#f8e8b0" }))); b.add(new THREE.ConeGeometry(0.22, 0.2, 6).translate(x, 3.82, z), post);
      this.flame(R, x, 3.36, z, 0.16, 1.8);
    }
    for (const [x, z, yaw] of [[-14.2, 4.95, Math.PI], [2.2, -4.95, 0], [16.0, 4.95, Math.PI]] as const) this.put(b, "stall-bench", 0.5, x, 0, z, yaw + Math.PI / 2);
    this.put(b, "fountain-round", 0.5, -30, 0, 0, 0);
    for (const [x, z] of [[-11.2, -5.05], [3.0, 5.05], [13.6, 5.05], [-21.8, 5.0]] as const) { this.put(b, "pot_large", 0.6, x, 0, z, 0); this.put(b, "plant_bushDetailed", 1.0, x, 0.5, z, x); }
    // the red post box
    { const [px, , pz] = POSTBOX, red = lam("postRed", () => ({ color: "#c8202a" }));
      b.add(new THREE.CylinderGeometry(0.26, 0.28, 1.25, 20).translate(px, 0.62, pz), red); b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20).translate(px, 0.06, pz), lam("postBase", () => ({ color: "#2a2730" })));
      b.add(lathe([[0.3, 0], [0.3, 0.06], [0.24, 0.16], [0.1, 0.22], [0, 0.23]], 20).translate(px, 1.25, pz), red);
      b.add(boxGeo(V(px - 0.16, 1.02, pz + 0.255), V(px + 0.16, 1.07, pz + 0.29)), lam("slot", () => ({ color: "#1a1418" })));
      b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12).rotateX(Math.PI / 2).translate(px, 0.75, pz + 0.27), lam("brassKnob", () => ({ color: "#e0b040" }))); }
    // newsboy's crate + stacks of papers, the café table with two chairs and a striped umbrella
    { const [nx, ny, nz] = NEWSBOY; this.crate(b, nx, 0, nz, ny, 0.2); for (let k = 0; k < 3; k++) b.add(boxGeo(V(nx + 0.4, k * 0.06, nz - 0.2 + k * 0.01), V(nx + 0.8, k * 0.06 + 0.055, nz + 0.12 + k * 0.01)), lam("paperStack", () => ({ color: "#efebe0" }))); }
    { const [tx, , tz] = TABLE, iron = lam("iron", () => ({ color: "#26332e" }));
      b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24).translate(tx, 0.84, tz), lam("tableTop", () => ({ color: "#f2efe8" }))); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.82, 8).translate(tx, 0.41, tz), iron); b.add(new THREE.CylinderGeometry(0.22, 0.25, 0.04, 16).translate(tx, 0.02, tz), iron);
      for (const s of [-1, 1]) { const cx = tx + s * 0.72; b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16).translate(cx, 0.46, tz), iron); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6).translate(cx, 0.23, tz), iron); b.add(boxGeo(V(cx + s * 0.16, 0.46, tz - 0.18), V(cx + s * 0.2, 0.95, tz + 0.18)), iron); }
    }
    // bunting + laundry lines across the street (upper floors, above every camera)
    const cols = ["#d8322a", "#f0c040", "#3f8a4f", "#3f6fb5", "#e86ea0"];
    for (const [x0, y0, x1] of [[-20, 6.4, -9], [-6, 6.8, 6], [9, 6.3, 22]] as const) {
      const pts: THREE.Vector3[] = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(V(x0 + (x1 - x0) * u * 0.15, y0 - 0.6 * 4 * u * (1 - u), -6 + 12 * u)); }
      b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.012, 4, false), lam("rope", () => ({ color: "#3a2a22" })));
      for (let k = 1; k < 26; k++) { const u = k / 26, p = new THREE.CatmullRomCurve3(pts).getPoint(u); const g = new THREE.BufferGeometry().setFromPoints([V(p.x, p.y, p.z - 0.15), V(p.x, p.y, p.z + 0.15), V(p.x, p.y - 0.32, p.z)]); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); b.add(g, lam("pennant" + (k % 5), () => ({ color: cols[k % 5], side: THREE.DoubleSide }))); }
    }
    for (const x0 of [-13, 2.5, 16]) {
      const pts: THREE.Vector3[] = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(V(x0 + 0.6 * u, 8.0 - 0.5 * 4 * u * (1 - u), -6 + 12 * u)); }
      const curve = new THREE.CatmullRomCurve3(pts); b.add(new THREE.TubeGeometry(curve, 30, 0.01, 4, false), lam("rope", () => ({ color: "#3a2a22" })));
      for (let k = 1; k < 9; k++) { const p = curve.getPoint(k / 9), w = 0.35 + 0.25 * hh(k, x0); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.55 + 0.3 * hh(k + 3, x0)).translate(0, -0.3, 0), twoTone(new THREE.MeshLambertMaterial({ color: ["#f4efe4", "#8ab0d8", "#e8a0a8", "#f2d870", "#b8d8a8"][k % 5], side: THREE.DoubleSide }))); m.position.copy(p); m.rotation.y = Math.PI / 2; R.add(m); this.laundry.push(m); }
    }
    // chimney smoke puffs (camera-facing, drifting) above the near rows
    HOUSE_X.forEach((x, k) => { for (let j = 0; j < 3; j++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, depthWrite: false, fog: true })); s.layers.set(NOINK); R.add(s); this.smoke.push({ s, x: x + 1.5 * (k % 2 ? 1 : -1), y: 12.2 + (k % 3) * 1.4, z: -12.8, k: k * 3 + j }); } });
    // the café table items for the "nothing missing" insert: open wallet, coins, ring, love letter, the note
    const [tx, , tz] = TABLE, top = 0.86;
    const it = (o: THREE.Object3D, t: number) => { R.add(o); this.tableItems.push({ o, t }); };
    { const g = new THREE.Group(), wb = new Batch(), lth = lam("leather", () => ({ map: leatherTex() }));
      wb.add(boxGeo(V(-0.11, 0, -0.07), V(0.0, 0.02, 0.07)), lth, new THREE.Matrix4().makeRotationZ(0.08)); wb.add(boxGeo(V(0.0, 0, -0.07), V(0.11, 0.02, 0.07)), lth, new THREE.Matrix4().makeRotationZ(-0.08));
      wb.add(boxGeo(V(-0.09, 0.022, -0.05), V(-0.02, 0.026, 0.05)), lam("banknote", () => ({ color: "#a8c8a0" }))); wb.build(g); g.position.set(tx - 0.12, top, tz + 0.05); g.rotation.y = 0.3; it(g, 0); }
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.006, 16), heroMetal("gold", 0.22)); c.position.set(tx + 0.08 + 0.04 * Math.cos(k * 1.1), top + 0.004 + 0.006 * (k % 3), tz + 0.08 + 0.04 * Math.sin(k * 1.1)); it(c, T_COIN); }
    { const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 20), heroMetal("gold", 0.18)); ring.rotation.x = Math.PI / 2 - 0.5; const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.011), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.4, 2.2) })); gem.position.set(0, 0.012, 0.018); g.add(ring, gem); g.position.set(tx + 0.18, top + 0.02, tz - 0.06); it(g, T_RING); }
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.125).rotateX(-Math.PI / 2), twoTone(new THREE.MeshLambertMaterial({ map: letterTex(), side: THREE.DoubleSide }))); m.position.set(tx - 0.02, top + 0.03, tz - 0.12); m.rotation.y = -0.35; it(m, T_LETTER); }
  }

  // ---------------- the thief's den ----------------
  private buildDen(b: Batch, bn: Batch) {
    const [dx, , dz] = [-60, 0, 0], R = this.root, wood = lam("denWood", () => ({ map: woodTex() }));
    b.add(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2).translate(dx, 0, dz), lam("denFloor", () => ({ map: rep(plankTex(), 2, 2) })));
    const wall = (x0: number, z0: number, x1: number, z1: number) => bn.add(quad(V(x0, 0, z0), V(x1, 0, z1), V(x1, 3.3, z1), V(x0, 3.3, z0), Math.hypot(x1 - x0, z1 - z0) / 3.5, 1), lam("denBrickM", () => ({ map: rep(brickTex(), 2, 1.2) })));
    wall(dx - 3.5, dz - 3.5, dx + 3.5, dz - 3.5); wall(dx + 3.5, dz - 3.5, dx + 3.5, dz + 3.5); wall(dx + 3.5, dz + 3.5, dx - 3.5, dz + 3.5); wall(dx - 3.5, dz + 3.5, dx - 3.5, dz - 3.5);
    bn.add(new THREE.PlaneGeometry(7, 7).rotateX(Math.PI / 2).translate(dx, 3.3, dz), lam("denCeil", () => ({ map: rep(plankTex(), 3, 3), color: "#5a3a2a" })));
    for (let z = -3; z <= 3; z += 1.2) bn.add(boxGeo(V(dx - 3.5, 3.05, z - 0.1), V(dx + 3.5, 3.3, z + 0.1)), wood);
    // the desk + chair
    const [kx, , kz] = DESK;
    b.add(boxGeo(V(kx - 1.25, DESK_TOP - 0.06, kz - 0.45), V(kx + 1.25, DESK_TOP, kz + 0.45)), lam("deskTop", () => ({ map: woodTex(), color: "#a87050" })));
    for (const sx of [-1.15, 1.15]) b.add(boxGeo(V(kx + sx - 0.08, 0, kz - 0.4), V(kx + sx + 0.08, DESK_TOP - 0.06, kz + 0.4)), wood);
    b.add(boxGeo(V(kx - 1.15, DESK_TOP - 0.3, kz + 0.38), V(kx + 1.15, DESK_TOP - 0.06, kz + 0.42)), wood);
    // the wall of copied keys: a big board, 20 x 10 hooks, a key + paper tag on each
    const board = lam("keyBoard", () => ({ map: woodTex(), color: "#6a4a30" }));
    b.add(boxGeo(V(dx - 2.4, 0.7, KEYWALL_Z - 0.04), V(dx + 2.4, 3.0, KEYWALL_Z)), board);
    { const kg = keyGeo(1.6); const kb = new Batch(); const tagM = lam("keyTag", () => ({ color: "#efe6cc" })), hook = lam("iron", () => ({ color: "#26332e" }));
      for (let r = 0; r < 10; r++) for (let c = 0; c < 20; c++) {
        const x = dx - 2.2 + c * 0.23 + (r % 2 ? 0.06 : 0), y = 2.85 - r * 0.215, z = KEYWALL_Z + 0.02, rot = (hh(r * 20 + c, 5) - 0.5) * 0.3;
        kb.add(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 4).rotateX(Math.PI / 2).translate(x, y, z), hook);
        kg.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) kb.add(m.geometry, m.material as THREE.Material, new THREE.Matrix4().compose(V(x, y - 0.03, z + 0.03), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, -Math.PI / 2 + rot, "ZYX")), V(1, 1, 1))); });
        kb.add(new THREE.PlaneGeometry(0.06, 0.04).translate(x + 0.17 * Math.sin(rot) + 0.035, y - 0.15, z + 0.015), tagM);
      }
      kb.build(R); }
    // wallet piles (grow on "fifty / a hundred / two hundred"), candle, wax blocks, files, envelopes, coins
    this.wallets = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.03, 0.11), twoTone(new THREE.MeshLambertMaterial({ map: leatherTex() })), 90);
    for (let k = 0; k < 90; k++) { const pile = k % 3, lvl = Math.floor(k / 3); this.m4.compose(V(kx - 0.95 + pile * 0.22, DESK_TOP + 0.016 + lvl * 0.031, kz - 0.05 + 0.02 * Math.sin(k)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (hh(k, 2) - 0.5) * 0.5, 0)), V(1, 1, 1)); this.wallets.setMatrixAt(k, this.m4); }
    this.wallets.castShadow = true; R.add(this.wallets);
    b.add(lathe([[0, 0], [0.07, 0], [0.03, 0.02], [0.02, 0.05], [0.05, 0.06]], 12).translate(kx + 1.0, DESK_TOP, kz - 0.25), lam("brassKnob", () => ({ color: "#e0b040" })));
    b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10).translate(kx + 1.0, DESK_TOP + 0.14, kz - 0.25), lam("waxCandle", () => ({ color: "#f4ead2" })));
    this.flame(R, kx + 1.0, DESK_TOP + 0.225, kz - 0.25, 0.08, 1.6);
    for (let k = 0; k < 6; k++) b.add(new THREE.PlaneGeometry(0.16, 0.1).rotateX(-Math.PI / 2).rotateY(k * 0.3).translate(kx + 0.55 + 0.03 * k, DESK_TOP + 0.003 + 0.002 * k, kz + 0.2), lam("envelope", () => ({ color: "#f4e8cc", side: THREE.DoubleSide })));
    for (let k = 0; k < 9; k++) b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.005, 12).translate(kx + 0.3 + 0.08 * hh(k, 1), DESK_TOP + 0.003, kz - 0.25 + 0.1 * hh(k, 2)), lam("coinGold", () => ({ color: "#f0c040" })));
    b.add(boxGeo(V(kx + 0.05, DESK_TOP, kz + 0.25), V(kx + 0.35, DESK_TOP + 0.012, kz + 0.29)), lam("fileSteel", () => ({ color: "#9aa0a8" })));
    // the wax-press set on the desk front (shot 20) + the open wallet with address card and key (shot 19)
    const wx = kx - 0.45, wz = kz + 0.05;
    this.waxPlain = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.1).translate(wx, DESK_TOP + 0.025, wz), twoTone(new THREE.MeshLambertMaterial({ map: waxBlockTex(false) })));
    this.waxPrint = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.1).translate(wx, DESK_TOP + 0.025, wz), twoTone(new THREE.MeshLambertMaterial({ map: waxBlockTex(true) })));
    R.add(this.waxPlain, this.waxPrint);
    for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(0.12, 0.045, 0.085).translate(wx - 0.3 + k * 0.06, DESK_TOP + 0.022 + (k % 2) * 0.045, wz - 0.18), lam("waxStack", () => ({ map: waxBlockTex(k % 2 === 0) })));
    this.pressKey = keyGeo(1.4); R.add(this.pressKey);
    this.copyKey = keyGeo(1.4); R.add(this.copyKey);
    this.addrSet = new THREE.Group(); R.add(this.addrSet);
    { const ab = new Batch(), lth = lam("leather", () => ({ map: leatherTex() }));
      ab.add(boxGeo(V(-0.12, 0, -0.08), V(0.0, 0.02, 0.08)), lth); ab.add(boxGeo(V(0.0, 0, -0.08), V(0.12, 0.02, 0.08)), lth);
      ab.add(new THREE.PlaneGeometry(0.09, 0.06).rotateX(-Math.PI / 2).translate(-0.06, 0.022, 0), lam("addrCard", () => ({ map: noteTex() })));
      ab.build(this.addrSet); const k2 = keyGeo(1.2); k2.position.set(0.05, 0.03, 0.0); k2.rotation.y = 0.4; this.addrSet.add(k2); this.addrSet.position.set(kx + 0.15, DESK_TOP, kz + 0.05); }
    // window with the foggy moon, shelves, a hanging lantern, a coat rack with spare top hats
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0).rotateY(Math.PI / 2).translate(dx - 3.48, 1.9, dz - 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.3, 0.5) })); R.add(win);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24).rotateY(Math.PI / 2).translate(dx - 3.47, 2.1, dz - 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 2.0, 1.8) })); moon.layers.set(NOINK); R.add(moon);
    for (const z of [-0.95, -0.4, 0.15]) b.add(boxGeo(V(dx - 3.5, 1.4, z - 0.04), V(dx - 3.4, 2.4, z + 0.04)), wood);
    for (let row = 0; row < 2; row++) { b.add(boxGeo(V(dx + 2.6, 1.2 + row * 0.7, dz - 2.0), V(dx + 3.5, 1.24 + row * 0.7, dz + 1.0)), wood);
      for (let k = 0; k < 8; k++) this.put(b, k % 3 ? "pot_small" : "barrel", 0.28, dx + 3.1, 1.24 + row * 0.7, dz - 1.8 + k * 0.35, k); }
    b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8).translate(dx + 2.6, 0.9, dz + 2.4), wood);
    for (let k = 0; k < 3; k++) { const a = k * 2.1; b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 14).translate(dx + 2.6 + 0.18 * Math.cos(a), 1.62 + 0.1 * k, dz + 2.4 + 0.18 * Math.sin(a)), lam("topHat", () => ({ color: "#1e1a22" }))); }
    b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 8).translate(dx - 1.5, 2.55, dz + 0.8), lam("lanternTin", () => ({ color: "#2a2730" })));
    this.flame(R, dx - 1.5, 2.48, dz + 0.8, 0.1, 2.0);
  }

  // ---------------- the emptied bedroom ----------------
  private buildRoom(b: Batch, bn: Batch) {
    const [rx, , rz] = [60, 0, 0], R = this.root, wood = lam("roomWood", () => ({ map: woodTex(), color: "#a87858" }));
    b.add(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(rx, 0, rz), lam("roomFloor", () => ({ map: rep(plankTex(), 2, 2), color: "#c8a888" })));
    const wall = (x0: number, z0: number, x1: number, z1: number) => bn.add(quad(V(x0, 0, z0), V(x1, 0, z1), V(x1, 3.0, z1), V(x0, 3.0, z0), Math.hypot(x1 - x0, z1 - z0) / 1.2, 3.0 / 1.2), lam("wallpaperM", () => ({ map: paperTex() })));
    wall(rx - 3, rz - 3, rx + 3, rz - 3); wall(rx + 3, rz - 3, rx + 3, rz + 3); wall(rx + 3, rz + 3, rx - 3, rz + 3); wall(rx - 3, rz + 3, rx - 3, rz - 3);
    bn.add(new THREE.PlaneGeometry(6, 6).rotateX(Math.PI / 2).translate(rx, 3.0, rz), lam("roomCeil", () => ({ color: "#e8e0d0" })));
    // the bed: frame, mattress, rumpled blanket, pillow with the note on it
    const [bx, , bz] = BED;
    b.add(boxGeo(V(bx - 0.85, 0, bz - 1.2), V(bx + 0.85, 0.42, bz + 1.0)), wood); b.add(boxGeo(V(bx - 0.9, 0, bz - 1.28), V(bx + 0.9, 1.25, bz - 1.16)), wood);
    b.add(boxGeo(V(bx - 0.8, 0.42, bz - 1.15), V(bx + 0.8, 0.6, bz + 0.95)), lam("mattress", () => ({ color: "#f4efe4" })));
    b.add(boxGeo(V(bx - 0.82, 0.58, bz - 0.4), V(bx + 0.82, 0.66, bz + 0.98)), lam("blanket", () => ({ color: "#5a7ab8" })));
    b.add(new THREE.SphereGeometry(1, 16, 10).scale(0.42, 0.1, 0.2).translate(PILLOW[0], PILLOW[1] - 0.04, PILLOW[2]), lam("pillow", () => ({ color: "#fbfaf4" })));
    b.add(new THREE.PlaneGeometry(0.13, 0.08).rotateX(-Math.PI / 2 + 0.15).translate(PILLOW[0] + 0.02, PILLOW[1] + 0.065, PILLOW[2] + 0.04), lam("noteCardM", () => ({ map: noteTex() })));
    // the empty room: bare nightstand, open empty wardrobe, pale squares where paintings and a rug used to be
    b.add(boxGeo(V(bx + 1.1, 0, bz - 1.1), V(bx + 1.55, 0.6, bz - 0.7)), wood);
    b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10).translate(bx + 1.32, 0.67, bz - 0.9), lam("waxCandle", () => ({ color: "#f4ead2" }))); this.flame(R, bx + 1.32, 0.75, bz - 0.9, 0.08, 1.8);
    b.add(boxGeo(V(rx - 2.95, 0, rz - 1.2), V(rx - 2.4, 2.2, rz + 0.4)), wood); b.add(boxGeo(V(rx - 2.4, 0.05, rz - 1.15), V(rx - 2.38, 2.15, rz + 0.35)), lam("wardrobeIn", () => ({ color: "#3a2a20" })));
    for (const [z, rot] of [[rz - 1.15, -1.1], [rz + 0.35, 1.1]] as const) { const g = boxGeo(V(0, 0, -0.02), V(0.78, 2.1, 0.02)); g.rotateY(rot); g.translate(rx - 2.38, 0.05, z); b.add(g, wood); }
    b.add(new THREE.PlaneGeometry(0.8, 0.6).translate(rx + 0.9, 1.8, rz - 2.98), lam("ghostFrame", () => ({ color: "#86a696" }))); b.add(new THREE.PlaneGeometry(0.5, 0.7).translate(rx - 1.2, 1.9, rz - 2.98), lam("ghostFrame", () => ({ color: "#86a696" })));
    b.add(new THREE.PlaneGeometry(2.0, 1.4).rotateX(-Math.PI / 2).translate(rx - 0.5, 0.003, rz + 1.4), lam("ghostRug", () => ({ color: "#d8c0a0" })));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2).rotateY(-Math.PI / 2).translate(rx + 2.98, 1.7, rz - 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.4, 0.6) })); R.add(win);
    b.add(boxGeo(V(rx + 2.9, 1.05, rz - 1.15), V(rx + 3.0, 2.35, rz - 1.08)), wood); b.add(boxGeo(V(rx + 2.9, 1.05, rz - 0.12), V(rx + 3.0, 2.35, rz - 0.05)), wood);
  }

  // ---------------- the lock close-up ----------------
  private buildLock(b: Batch) {
    const [lx, ly, lz] = LOCK, R = this.root;
    b.add(new THREE.PlaneGeometry(6, 5).translate(lx, 1.5, lz - 0.6), lam("lockBack", () => ({ map: rep(brickTex(), 3, 2) })));
    this.lockDoor = new THREE.Group(); this.lockDoor.position.set(lx + 0.75, 0, lz - 0.05); R.add(this.lockDoor);
    const db = new Batch();
    db.add(boxGeo(V(-1.5, 0, -0.05), V(0, 2.4, 0.0)), lam("doorP0", () => ({ map: woodTex(), color: "#3f6a5a" })));
    for (const y of [0.6, 1.7]) db.add(boxGeo(V(-1.38, y - 0.4, 0.0), V(-0.12, y + 0.4, 0.015)), lam("doorPanel", () => ({ color: "#2a2420" })));
    db.add(boxGeo(V(-0.85, ly - 0.17, 0.0), V(-0.65, ly + 0.17, 0.02)), heroMetal("brass", 0.3));
    db.add(new THREE.CylinderGeometry(0.018, 0.018, 0.005, 12).rotateX(Math.PI / 2).translate(-0.75, ly + 0.02, 0.022), lam("keyhole", () => ({ color: "#140e0c" })));
    for (const [sx, sy] of [[-0.83, 0.15], [-0.67, 0.15], [-0.83, -0.15], [-0.67, -0.15]]) db.add(new THREE.SphereGeometry(0.009, 8, 6).translate(sx, ly + sy, 0.022), lam("screwDark", () => ({ color: "#5a3a10" })));
    for (const [x0, y0, x1, y1] of [[-0.84, ly + 0.16, -0.66, ly + 0.165], [-0.84, ly - 0.165, -0.66, ly - 0.16], [-0.845, ly - 0.16, -0.84, ly + 0.16], [-0.66, ly - 0.16, -0.655, ly + 0.16]]) db.add(boxGeo(V(x0, y0, 0.02), V(x1, y1, 0.024)), lam("screwDark", () => ({ color: "#5a3a10" })));
    db.add(boxGeo(V(-0.758, ly - 0.03, 0.02), V(-0.742, ly + 0.01, 0.025)), lam("keyhole", () => ({ color: "#140e0c" })));
    db.add(new THREE.SphereGeometry(0.05, 12, 10).translate(-0.75, ly - 0.32, 0.06), lam("brassKnob", () => ({ color: "#e0b040" })));
    db.build(this.lockDoor);
    this.lockKey = keyGeo(2.2); this.lockKey.rotation.order = "YXZ"; R.add(this.lockKey);
    this.flame(R, lx + 0.55, ly + 0.45, lz + 0.15, 0.12, 2.4);
  }

  // ---------------- per frame ----------------
  /** moon placed INSIDE the frame of the shot (frozen per shot, from the shot's FIRST camera): upper-left third, so it reads as a big disc in the sky */
  private moonCache = new Map<number, THREE.Vector3>();
  private shotMoon(id: number, s: ShotDef, nx = -0.42, ny = 0.72) {
    let v = this.moonCache.get(id); if (v) return v;
    const c = camAt(id, s.a + 16), pc = new THREE.PerspectiveCamera(c.fov, 9 / 16, 0.1, 1000);
    pc.position.set(...c.pos); pc.lookAt(...c.look); pc.updateMatrixWorld(); pc.updateProjectionMatrix();
    v = new THREE.Vector3(nx, ny, 0.5).unproject(pc).sub(pc.position).normalize(); this.moonCache.set(id, v); return v;
  }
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
    cam.fov = c.fov; cam.near = 0.03; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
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
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint); CHAR.uRimCol.value.set(...L.rimCol); CHAR.uRimK.value = L.rimK;
    const su = this.skyMat.uniforms; K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = s.fog ? s.fog[0] : L.fogNear; this.fog.far = s.fog ? s.fog[1] : L.fogFar; scene.fog = this.fog; scene.background = null;
    if (s.fog && s.light !== "moon") untone("#6a7498", this.fog.color);
    // flames flicker; lit windows by night / dusk; smoke drifts; laundry sways
    for (const fl of this.flames) { const k = fl.k, a = 1 + 0.13 * Math.sin(t * 17 + k * 2.1) + 0.07 * Math.sin(t * 29 + k), w = 1 + 0.08 * Math.sin(t * 23 + k * 1.3); fl.g.scale.set(w, a, w); fl.g.rotation.z = 0.06 * Math.sin(t * 11 + k); (fl.glow.material as THREE.SpriteMaterial).opacity = (s.light === "night" ? 1 : s.light === "golden" ? 0.75 : 0.35) * (0.85 + 0.15 * Math.sin(t * 13 + k)); }
    this.windowsLit.opacity = s.light === "night" || s.light === "moon" ? 1 : s.light === "golden" ? 0.55 : 0;
    for (const p of this.smoke) { const u = ((t * 0.18 + hh(p.k, 9)) % 1); p.s.position.set(p.x + 1.5 * u + 0.3 * Math.sin(t + p.k), p.y + 3.5 * u, p.z); p.s.scale.setScalar(0.8 + 2.2 * u); (p.s.material as THREE.SpriteMaterial).opacity = 0.7 * Math.sin(Math.PI * u) * (s.light === "night" ? 0.5 : 1); }
    this.laundry.forEach((m, k) => { m.rotation.x = 0.15 * Math.sin(t * 2.2 + k); });
    // doors: shut by day, flung open on the foggy night (13-14)
    const open = id === 13 || id === 14 ? 1.25 * smooth((t - (id === 13 ? T_EMPTIED - 1.5 : 0)) / 0.6) * (id === 14 ? 1 : 1) : 0;
    this.doors.forEach((d, k) => { d.rotation.y = -(id === 14 ? 1.25 : open) * (0.85 + 0.15 * hh(k, 4)); });
    // the café table: the returned wallet, then coin, ring and love letter pop in
    for (const it of this.tableItems) { const vis = id === 4 && t >= it.t; it.o.visible = vis; if (vis && it.t > 0) { const k = smooth((t - it.t) / 0.22); it.o.scale.setScalar(Math.max(0.01, k * (1 + 0.25 * Math.sin(Math.PI * k)))); } }
    // den: wallet piles grow, the key goes into the wax, the copy appears
    const nW = id === 10 ? (t < T_50 ? 9 : t < T_100 ? 30 : t < T_200 ? 54 : 84) : 84;
    this.wallets.count = place === "den" ? nW : 0;
    const [kx, , kz] = DESK, wx = kx - 0.45, wz = kz + 0.05;
    const pressing = id === 20, pk = smooth((t - T_PRESS) / 0.25) - smooth((t - T_WAX) / 0.25);
    this.waxPlain.visible = pressing && t < T_WAX; this.waxPrint.visible = pressing ? t >= T_WAX : place === "den";
    this.pressKey.visible = pressing; this.pressKey.position.set(wx - 0.07, DESK_TOP + 0.054 + 0.2 * (1 - pk), wz); this.pressKey.rotation.set(0, 0, 0);
    this.copyKey.visible = pressing && t > T_COPY; this.copyKey.position.set(wx + 0.12, DESK_TOP + 0.005, wz + 0.08); this.copyKey.scale.setScalar(Math.max(0.01, smooth((t - T_COPY) / 0.2)));
    this.addrSet.visible = id === 19; this.addrSet.scale.setScalar(id === 19 ? 1 + 0.08 * smooth((t - T_ADDRESS) / 0.3) : 1);
    // the lock: key slides in, turns on "opened", the door swings
    const kin = smooth((t - 37.9) / 0.35), turn = smooth((t - T_OPENED) / 0.25);
    this.lockKey.visible = id === 15;
    this.lockKey.position.set(LOCK[0] + 0.0, LOCK[1] + 0.02, LOCK[2] + 0.02 + 0.25 * (1 - kin)); this.lockKey.rotation.set(Math.PI / 2 + turn * Math.PI / 2, Math.PI / 2, 0);
    this.lockDoor.rotation.y = 0;
    void T_LOCKS; void DOOR_X; void TABLE; void NEWSBOY; void POSTBOX;

    // ---- drama kit ----
    this.flare.update(cam, sunDir, s.light === "golden" && place === "street" ? 1 : 0);
    this.moon.update(cam, this.shotMoon(id, s), s.light === "moon");
    this.denRay.set(place === "den" ? 1 : 0, t); this.denMotes.update(t, place === "den" ? 1 : 0);
    for (const r of this.lampRays) r.set(s.light === "moon" && place === "street" ? 1 : s.light === "golden" && place === "street" ? 0.35 : 0, t + r.g.position.x);
    this.fileSparks.update(t, id === 20 ? T_COPY : -99, 0.7);
    this.lockSparks.update(t, id === 15 ? T_OPENED + 0.18 : -99, 0.5);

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
    return focus;
  }
}
