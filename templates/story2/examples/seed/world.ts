// "The Empty Pot" as one three.js scene: the imperial palace (courtyard, marble terrace, red-pillared hall with a golden
// roof, throne, gate, side corridors, lanterns, banners, incense burner), the village (+70 x: two yards and a fence,
// the porcelain pot, the neighbour's door-blocking bush, a market street, bamboo, mountains) and the palace kitchen
// (-60 x: the cauldron of boiling seeds). CC0 Kenney Fantasy Town + Nature kits; the Chinese buildings are built here.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam } from "./build";
import { ctex, cloudHD, grassHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, ShotDef, camAt, smooth, clamp01, TABLE, THRONE, VIL, POT, FENCE_X, BUSH, DOOR, KIT, CAULDRON, BOY_BACK, T_LIE, T_PACKED, T_BUSH } from "./story";
import { KIDS, gateWalkers } from "./crowd";
import { makeFlowerGeo, flowerMats, FLOWER_COLS, FlowerKind, leafMassGeo, leafMat, bambooFence, standGeo, standMat, soilTex, woodTex } from "./flora";
import { tilesTex, pavingTex, yardTex, porcelainTex, roof, hall, house, lantern, lathe, POT_PROFILE, CLAY_PROFILE } from "./china";
const carvedTex = () => ctex("dragonRamp", 256, 512, (g) => {
  g.fillStyle = "#e4dccb"; g.fillRect(0, 0, 256, 512); g.strokeStyle = "#a89c84"; g.lineWidth = 6; g.strokeRect(10, 10, 236, 492);
  g.lineWidth = 9; g.beginPath(); for (let t = 0; t <= 1; t += 0.01) { const y = 40 + 430 * t, x = 128 + 70 * Math.sin(t * Math.PI * 4); t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.lineWidth = 4; for (let k = 0; k < 14; k++) { const t = k / 13, y = 40 + 430 * t, x = 128 + 70 * Math.sin(t * Math.PI * 4); g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = "#b8ac94"; g.beginPath(); g.arc(128, 40, 24, 0, 7); g.fill();
  g.strokeStyle = "#b8ac94"; g.lineWidth = 4; for (const [x, y] of [[40, 120], [210, 240], [44, 360], [206, 450], [60, 470], [200, 90]]) { g.beginPath(); for (let k = 0; k < 3; k++) g.arc(x + k * 14 - 14, y, 9, Math.PI, 0); g.stroke(); }
});
const carpetTex = () => ctex("carpetRun", 128, 256, (g) => {
  g.fillStyle = "#b02a2a"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#e8b23a"; g.fillRect(0, 0, 12, 256); g.fillRect(116, 0, 12, 256);
  g.strokeStyle = "#e8b23a"; g.lineWidth = 3; for (let y = 24; y < 256; y += 48) { g.beginPath(); g.arc(64, y, 16, 0, 7); g.stroke(); g.beginPath(); g.arc(64, y, 6, 0, 7); g.stroke(); }
});

export type Kit = Record<string, THREE.Object3D>;
const TOWN = ["stall", "stall-red", "stall-green", "stall-bench", "stall-stool", "cart", "cart-high", "lantern", "banner-red", "banner-green", "fence", "fence-gate", "wheel", "rock-large", "rock-small", "tree", "tree-high-round", "tree-crooked", "hedge", "hedge-large", "poles-horizontal"];
const FOOD = ["barrel", "cabbage", "carrot", "fish", "pumpkin-basic", "eggplant", "leek", "onion", "mushroom", "bag", "bowl", "dim-sum", "pot-stew", "cutting-board", "cooking-knife-chopping", "radish", "rice-ball", "bread"];
const NAT = ["flower_redA", "flower_redB", "flower_redC", "flower_purpleA", "flower_purpleB", "flower_purpleC", "flower_yellowA", "flower_yellowB", "flower_yellowC", "plant_bushLarge", "plant_bushDetailed", "plant_bush", "pot_large", "pot_small", "crops_bambooStageB", "tree_oak", "tree_default", "tree_detailed", "stone_largeA", "rock_largeA", "grass_large", "log_stack"];
export const loadKit = async (): Promise<Kit> => {
  const L = new GLTFLoader(), kit: Kit = {};
  await Promise.all([...TOWN.map((n) => ["town", n]), ...NAT.map((n) => ["nat", n]), ...FOOD.map((n) => ["food", n])].map(async ([d, n]) => { kit[n] = (await L.loadAsync(staticFile(`seed/models/${d}/${n}.glb`))).scene; }));
  return kit;
};
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const discTex = () => ctex("sunDisc", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const glowTex = () => ctex("glow", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const floorQ = (x0: number, x1: number, z0: number, z1: number, y: number, tile: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, -p.getZ(i) / tile); return g;
};
// Kenney nature-kit colours are teal/candy: map them to painterly greens, browns and greys by material name
const RECOLOR: Record<string, string> = { grass: "#5f9a3c", leafsGreen: "#4f8f3a", woodBark: "#6a4a32", wood: "#8a5a3a", woodBarkDark: "#5a3a2a", woodDark: "#5a3a2a", woodInner: "#d8c098", stone: "#a8a49a", stoneDark: "#7f7c74", dirt: "#7a5a3a" };
const KINDS: FlowerKind[] = ["peony", "lotus", "mum"];
const flowerGeoCache = new Map<string, THREE.BufferGeometry>();
const flowerGeo = (kind: FlowerKind, h: number, v: number, bs: number) => { const key = kind + h + v + bs; let g = flowerGeoCache.get(key); if (!g) { g = makeFlowerGeo(kind, h, v * 1.7 + 0.4, bs); flowerGeoCache.set(key, g); } return g; };
const brickTex = () => ctex("stoveBricks", 256, 128, (g, r) => { g.fillStyle = "#4a2c22"; g.fillRect(0, 0, 256, 128); for (let y = 0; y < 128; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < 256; x += 32) { g.fillStyle = `hsl(${12 + r() * 10},${40 + r() * 15}%,${30 + r() * 10}%)`; g.fillRect(x + 1, y + 1, 30, 14); } });
const ironTex = () => ctex("ironHammer", 256, 128, (g, r) => { g.fillStyle = "#34353c"; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.25)" : "rgba(160,160,180,0.12)"; g.beginPath(); g.arc(r() * 256, r() * 128, 2 + r() * 5, 0, 7); g.fill(); } g.fillStyle = "rgba(140,70,30,0.35)"; for (let i = 0; i < 30; i++) g.fillRect(r() * 256, 100 + r() * 28, 3 + r() * 8, 2); });
const clayTex = (k: number) => ctex("clayBand" + k, 128, 256, (g, r) => {
  g.fillStyle = ["#b8643f", "#a8553a", "#c87a4a"][k]; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 300; i++) { g.fillStyle = r() < 0.5 ? "rgba(60,20,10,0.12)" : "rgba(255,220,180,0.1)"; g.fillRect(r() * 128, r() * 256, 2, 2); }
  g.fillStyle = "#3a2a22"; g.fillRect(0, 150, 128, 10); g.fillRect(0, 196, 128, 6);
  g.fillStyle = "#f0e0c0"; for (let x = 4; x < 128; x += 16) { g.beginPath(); g.moveTo(x, 168); g.lineTo(x + 6, 184); g.lineTo(x + 12, 168); g.fill(); }
});
type Held = { g: THREE.Group; bloom: THREE.Group; glow: THREE.Sprite; glowC: THREE.Color };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "night", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private kit: Kit;
  private lamOf = new Map<string, THREE.Material>();
  private held: Held[] = [];
  private boyPotV!: THREE.Group; private boyPotC!: THREE.Group;
  private seedsBowl!: THREE.InstancedMesh; private seedsBoil!: THREE.InstancedMesh;
  private glows: { s: THREE.Sprite; k: number }[] = [];
  private flames: THREE.Mesh[] = [];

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
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)) };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3, d = 600;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], transparent: true, depthWrite: false, fog: false }));
      const w = 150 + (i % 4) * 35; m.position.set(Math.cos(a) * d, 85 + (i % 4) * 32, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    const b = new Batch();
    this.buildPalace(b);
    this.buildVillage(b);
    this.buildKitchen(b);
    b.build(R);
    // the kids' held pots + giant flowers (placed each frame next to the kid, on the camera side)
    for (let k = 0; k < KIDS.length; k++) this.held.push(this.makeHeld(k));
    this.boyPotV = this.makePorcelain(); this.boyPotV.position.set(...POT); R.add(this.boyPotV);
    this.boyPotC = this.makePorcelain(); this.boyPotC.scale.setScalar(0.66); R.add(this.boyPotC);
  }

  // ---------------- helpers ----------------
  private toLam(m: THREE.Material, tint?: Record<string, string>) {
    const key = m.uuid + JSON.stringify(tint ?? {});
    let l = this.lamOf.get(key);
    if (!l) { const s = m as THREE.MeshStandardMaterial, t = tint?.[m.name] ?? tint?.["*"]; const rc = RECOLOR[m.name]; l = twoTone(new THREE.MeshLambertMaterial({ map: s.map ?? null, color: t ? new THREE.Color(t) : rc ? new THREE.Color(rc) : s.color?.clone() ?? new THREE.Color("#ffffff") })); this.lamOf.set(key, l); }
    return l;
  }
  private obj(name: string, h: number, tint?: Record<string, string>) {
    const o = this.kit[name]; if (!o) return new THREE.Group();
    const box = new THREE.Box3().setFromObject(o), s = h / Math.max(0.01, box.max.y - box.min.y), c = o.clone(true);
    c.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.material = this.toLam(Array.isArray(m.material) ? m.material[0] : m.material, tint); m.castShadow = true; m.receiveShadow = true; } });
    const g = new THREE.Group(); c.scale.setScalar(s); c.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s); g.add(c); return g;
  }
  /** static Kenney model merged into the batch */
  private put(b: Batch, name: string, h: number, x: number, y: number, z: number, yaw = 0, tint?: Record<string, string>) {
    const g = this.obj(name, h, tint); g.position.set(x, y, z); g.rotation.y = yaw; g.updateMatrixWorld(true);
    g.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) b.add(m.geometry, m.material as THREE.Material, m.matrixWorld.clone()); });
  }
  private makePorcelain() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(lathe(POT_PROFILE, 40), twoTone(new THREE.MeshLambertMaterial({ map: porcelainTex(), side: THREE.DoubleSide })));
    const dirt = new THREE.Mesh(new THREE.CircleGeometry(0.205, 32).rotateX(-Math.PI / 2).translate(0, 0.38, 0), lam("soilM", () => ({ map: soilTex() })));
    body.castShadow = true; g.add(body, dirt); return g;
  }
  private makeHeld(k: number): Held {
    const g = new THREE.Group();
    const clay = new THREE.Mesh(lathe(CLAY_PROFILE, 24), lam("clay" + (k % 3), () => ({ map: clayTex(k % 3), side: THREE.DoubleSide }))); clay.castShadow = true; g.add(clay);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20).rotateX(-Math.PI / 2).translate(0, 0.2, 0), lam("soilM", () => ({ map: soilTex() }))); g.add(soil);
    const bloom = new THREE.Group(); bloom.position.y = 0.2; g.add(bloom);
    const ci = KIDS[k].flower, kind = KINDS[(ci + k) % 3], col = FLOWER_COLS[ci][1];
    const stems: [number, number, number, number][] = [[0.95, 1.75, 0, 0], [0.78, 1.4, 0.1, 2.1], [0.62, 1.2, -0.09, 4.2]];
    stems.forEach(([h, bs, dx, yaw], j) => {
      const m = new THREE.Mesh(flowerGeo(j === 1 ? KINDS[(ci + k + 1) % 3] : kind, h, (k + j) % 3, bs), flowerMats(j === 2 ? (ci + 3) % 6 : ci));
      m.position.set(dx, 0, j ? 0.04 : 0); m.rotation.set(j ? 0.18 * (j === 1 ? 1 : -1) : 0, yaw, 0); m.castShadow = true; bloom.add(m);
    });
    const bush = new THREE.Mesh(leafMassGeo(40, 0.2, 0.3, k % 4, 0.62), leafMat()); bush.position.y = -0.04; bush.castShadow = true; bloom.add(bush);
    const glowC = new THREE.Color(col).multiplyScalar(1.6);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: glowC.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.y = 1.35; glow.scale.setScalar(0.9); glow.layers.set(NOINK); g.add(glow);
    g.visible = false; this.root.add(g);
    return { g, bloom, glow, glowC };
  }

  // ---------------- palace ----------------
  private buildPalace(b: Batch) {
    const R = this.root;
    b.add(floorQ(-60, 60, -60, 70, -0.02, 6), lam("grassFar", () => ({ map: grassHD() })));
    b.add(floorQ(-16, 16, -14, 24, 0, 2.6), lam("pavingM", () => ({ map: pavingTex() })));
    const marble = lam("marble", () => ({ color: "#ece6da" })), gold = lam("roofGoldM", () => ({ map: tilesTex("tilesGold", "#e8b23a"), side: THREE.DoubleSide }));
    // terrace + balustrade + stairs
    b.add(boxGeo(V(-11, 0, -14), V(11, 1.6, -6)), marble);
    for (let x = -11; x <= 11.01; x += 0.9) if (Math.abs(x) > 2.8) b.add(new THREE.BoxGeometry(0.12, 0.6, 0.12).translate(x, 1.9, -6.05), marble);
    for (const s of [-1, 1]) b.add(boxGeo(V(s > 0 ? 2.8 : -11, 2.1, -6.12), V(s > 0 ? 11 : -2.8, 2.18, -5.98)), marble);
    for (let k = 0; k < 8; k++) b.add(boxGeo(V(-2.7, 0, -6 + k * 0.32), V(2.7, 1.6 - k * 0.2, -6 + (k + 1) * 0.32)), marble);
    // the carved dragon ramp between the stairs: a solid wedge with a carved slab laid on its slope
    { const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 1.58), new THREE.Vector2(2.5, 0)]);
      b.add(new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.9, 0, -6), marble);
      const th = Math.atan2(1.62, 2.6), L = Math.hypot(1.62, 2.6);
      b.add(new THREE.PlaneGeometry(1.7, L).rotateX(-Math.PI / 2 + th).translate(0, 0.81 + 0.015, -4.7), lam("rampCarving", () => ({ map: carvedTex(), side: THREE.DoubleSide })));
      for (const sx of [-0.92, 0.92]) b.add(new THREE.BoxGeometry(0.1, 0.12, L).rotateX(th).translate(sx, 0.86, -4.7), marble); }
    // red carpet from the stairs to the throne
    b.add(boxGeo(V(-1.0, 1.6, -8.3), V(1.0, 1.63, -6.02)), lam("carpetRun", () => ({ map: carpetTex() })));
    // stone lions guarding the stairs
    for (const sx of [-3.35, 3.35]) this.lion(b, sx, -3.0, sx > 0 ? -0.3 : 0.3);
    // bannered flag poles along the balustrade
    for (const sx of [-10.2, -7.4, -4.6, 4.6, 7.4, 10.2]) this.flagPole(b, sx, 1.6, -6.45, Math.abs(sx) % 2 > 1 ? "#d8322a" : "#f0c040");
    // strings of lanterns across the courtyard
    for (const z of [2.4, 5.8, 9.0]) this.lanternString(b, -13.8, 13.8, z, 4.5, 0.75, 13);
    // the city beyond the walls: halls, pagodas, trees
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 5; k++) house(b, sx * 21.5, -8 + k * 6.6, 6, 4.6, 4.2 + (k % 2) * 0.9, -sx * Math.PI / 2, k + (sx > 0 ? 1 : 0));
      this.pagoda(b, sx * 11, -20, 5, 6.5);
      for (let k = 0; k < 4; k++) this.put(b, "tree_oak", 6 + hh(k, sx) * 2, sx * (18 + 1.2 * (k % 2)), 0, -12 + k * 9.5, k);
      for (let k = 0; k < 2; k++) house(b, sx * (7.5 + k * 6.5), 23.5, 5.6, 4, 3.4 + 0.5 * k, Math.PI, k + 2);
    }
    this.pagoda(b, 0, -26, 7, 8);
    for (let k = 0; k < 6; k++) house(b, -15 + k * 6, -21 - (k % 2) * 2, 6, 4.4, 4.5, 0, k);
    // the great hall
    hall(b, 0, -10.5, 15, 5.2, 1.6, 4.6, gold);
    // throne + dais
    b.add(boxGeo(V(-1.4, 1.6, THRONE[2] - 0.9), V(1.4, 1.85, THRONE[2] + 0.9)), lam("carpetRed", () => ({ color: "#a82a2a" })));
    const throneM = lam("throneGold", () => ({ color: "#f0c040" }));
    b.add(boxGeo(V(-0.6, 1.85, THRONE[2] - 0.35), V(0.6, 2.3, THRONE[2] + 0.3)), throneM);
    b.add(boxGeo(V(-0.65, 2.3, THRONE[2] - 0.45), V(0.65, 3.6, THRONE[2] - 0.3)), throneM);
    for (const s of [-1, 1]) b.add(boxGeo(V(s * 0.6 - 0.08, 2.3, THRONE[2] - 0.35), V(s * 0.6 + 0.08, 2.75, THRONE[2] + 0.3)), throneM);
    b.add(new THREE.TorusGeometry(0.35, 0.06, 8, 24).translate(0, 3.25, THRONE[2] - 0.28), lam("throneRed", () => ({ color: "#c8323a" })));
    b.add(boxGeo(V(-0.5, 2.3, THRONE[2] - 0.3), V(0.5, 2.38, THRONE[2] + 0.28)), lam("throneCushion", () => ({ color: "#c8323a" }))); // red seat cushion
    // side corridors with red columns + grey roofs, the gate
    const red = lam("pillarRed", () => ({ color: "#b8322e" })), grey = lam("roofGreyP", () => ({ map: tilesTex("tilesGreyP", "#5a606c"), side: THREE.DoubleSide }));
    for (const s of [-1, 1]) {
      for (let z = -4; z <= 20; z += 2.4) b.add(new THREE.CylinderGeometry(0.16, 0.18, 3.2, 12).translate(s * 14.2, 1.6, z), red);
      b.add(boxGeo(V(s * 15.8 - 0.2, 0, -5), V(s * 15.8 + 0.2, 3.2, 21)), lam("corridorWall", () => ({ color: "#c8423a" })));
      roof(b, s * 15, 8, 2.4, 26, 3.2, 4.3, grey, 0.6, 0.3);
    }
    // gate building at z = 17..19 with a central opening (x -2..2)
    b.add(boxGeo(V(-12, 0, 17), V(-2.2, 5, 19)), lam("gateRed", () => ({ color: "#b8322e" }))); b.add(boxGeo(V(2.2, 0, 17), V(12, 5, 19)), lam("gateRed", () => ({ color: "#b8322e" })));
    b.add(boxGeo(V(-2.2, 4.0, 17), V(2.2, 5, 19)), lam("gateRed", () => ({ color: "#b8322e" })));
    // the two gate leaves, swung open flat against the passage walls, gold studs facing the aisle
    for (const s of [-1, 1]) {
      b.add(boxGeo(V(s > 0 ? 2.05 : -2.2, 0.02, 15.1), V(s > 0 ? 2.2 : -2.05, 3.95, 17)), lam("gateDoor", () => ({ map: woodTex(), color: "#c84a3a" })));
      for (let z = 15.4; z < 16.9; z += 0.36) for (let y = 0.5; y < 3.8; y += 0.42) b.add(new THREE.SphereGeometry(0.045, 8, 6).translate(s * 2.03, y, z), lam("studs", () => ({ color: "#e8b23a" })));
      b.add(new THREE.TorusGeometry(0.13, 0.025, 6, 16).rotateY(Math.PI / 2).translate(s * 2.0, 1.9, 15.35), lam("studs", () => ({ color: "#e8b23a" })));
    }
    roof(b, 0, 18, 24, 2.6, 5, 6.6, gold, 0.8, 0.6);
    // incense burner (bronze tripod), lanterns along the corridors, banners, trees, flower beds
    const bronze = lam("bronze", () => ({ color: "#8a6a3a" }));
    for (const bx of [-4.4, 4.4]) {
      b.add(lathe([[0, 0.7], [0.5, 0.72], [0.62, 1.0], [0.55, 1.3], [0.4, 1.35]], 24).translate(bx, 0, -4.2), bronze);
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; b.add(new THREE.CylinderGeometry(0.06, 0.04, 0.75, 8).translate(bx + 0.38 * Math.cos(a), 0.37, -4.2 + 0.38 * Math.sin(a)), bronze); }
      b.add(new THREE.TorusGeometry(0.6, 0.04, 6, 24).rotateX(Math.PI / 2).translate(bx, 1.0, -4.2), bronze);
      for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.12, 0.03, 6, 12).translate(bx + s * 0.58, 1.38, -4.2), bronze);
    }
    for (const s of [-1, 1]) for (let z = -2; z <= 20; z += 4.8) { lantern(b, s * 13.9, 2.7, z); this.addGlow(s * 13.9, 2.7, z, 0.9); }
    for (const x of [-7.5, -3, 3, 7.5]) { lantern(b, x, 5.4, -7.6, 1.2); this.addGlow(x, 5.4, -7.6, 1.2); }
    for (const [x, z] of [[-12.5, -4.5], [12.5, -4.5], [-12.5, 15.5], [12.5, 15.5]]) this.put(b, "tree-high-round", 5.5, x, 0, z, hh(x, z) * 6);
    for (const s of [-1, 1]) this.put(b, "banner-red", 3.2, s * 3.6, 1.6, -7.2, 0);
    // the seed table for the hook
    b.add(boxGeo(V(TABLE[0] - 0.6, 0.72, TABLE[2] - 0.3), V(TABLE[0] + 0.6, 0.78, TABLE[2] + 0.3)), lam("tableRed", () => ({ color: "#8a2a2a" })));
    for (const dx of [-0.55, 0.55]) for (const dz of [-0.25, 0.25]) b.add(new THREE.BoxGeometry(0.06, 0.72, 0.06).translate(TABLE[0] + dx, 0.36, TABLE[2] + dz), lam("tableRed", () => ({ color: "#8a2a2a" })));
    b.add(lathe([[0, 0], [0.18, 0], [0.24, 0.1], [0.26, 0.14]], 24).translate(TABLE[0] - 0.15, 0.78, TABLE[2]), lam("bowlGold", () => ({ color: "#e8b23a", side: THREE.DoubleSide })));
    this.seedsBowl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.7, 1.4), lam("seedM", () => ({ color: "#d89a3a" })), 40);
    for (let k = 0; k < 40; k++) { const a = hh(k, 1) * 6.28, r = 0.18 * Math.sqrt(hh(k, 2)); this.m4.compose(V(TABLE[0] - 0.15 + r * Math.cos(a), 0.88 + 0.02 * hh(k, 3), TABLE[2] + r * Math.sin(a)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0)), V(1, 1, 1)); this.seedsBowl.setMatrixAt(k, this.m4); }
    R.add(this.seedsBowl);
  }
  private lion(b: Batch, x: number, z: number, yaw: number) {
    const st = lam("lionStone", () => ({ color: "#bdb6a8" })), m = new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1));
    const parts = [boxGeo(V(-0.45, 0, -0.4), V(0.45, 0.55, 0.4)), boxGeo(V(-0.5, 0.55, -0.45), V(0.5, 0.62, 0.45)),
      new THREE.SphereGeometry(1, 16, 12).scale(0.32, 0.4, 0.38).translate(0, 1.0, -0.05), new THREE.SphereGeometry(0.27, 16, 12).translate(0, 1.5, 0.12),
      new THREE.TorusGeometry(0.24, 0.1, 8, 18).translate(0, 1.5, 0.06), new THREE.SphereGeometry(0.15, 12, 8).translate(0.2, 0.76, 0.3),
      new THREE.CylinderGeometry(0.08, 0.09, 0.4, 8).translate(-0.15, 0.82, 0.22), new THREE.CylinderGeometry(0.08, 0.09, 0.4, 8).translate(0.15, 0.82, 0.22)];
    for (const g of parts) b.add(g, st, m);
    for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.05, 8, 6).translate(s * 0.1, 1.56, 0.36), lam("lionEye", () => ({ color: "#2a2020" })), m);
  }
  private flagPole(b: Batch, x: number, y: number, z: number, col: string) {
    b.add(new THREE.CylinderGeometry(0.05, 0.06, 4.2, 8).translate(x, y + 2.1, z), lam("poleRed", () => ({ color: "#8a2a24" })));
    b.add(new THREE.SphereGeometry(0.1, 10, 8).translate(x, y + 4.25, z), lam("lanternGold", () => ({ color: "#e8b23a" })));
    const g = new THREE.PlaneGeometry(1.3, 0.8, 8, 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 0.65) / 1.3; p.setXYZ(i, p.getX(i), p.getY(i) * (1 - 0.65 * u), 0.12 * Math.sin(u * 5) * u); }
    g.computeVertexNormals(); b.add(g.translate(x + 0.68, y + 3.65, z), lam("flag" + col, () => ({ color: col, side: THREE.DoubleSide })));
  }
  private lanternString(b: Batch, x0: number, x1: number, z: number, y: number, sag: number, n: number) {
    const pts: THREE.Vector3[] = []; for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push(V(x0 + (x1 - x0) * u, y - sag * 4 * u * (1 - u), z)); }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.018, 5, false), lam("rope", () => ({ color: "#3a2a22" })));
    for (let k = 1; k <= n; k++) { const u = k / (n + 1), lx = x0 + (x1 - x0) * u, ly = y - sag * 4 * u * (1 - u) - 0.32; lantern(b, lx, ly, z, 0.45); this.addGlow(lx, ly, z, 0.38); }
  }
  /** a tiered pagoda: red storeys under curled grey roofs, a gold finial */
  private pagoda(b: Batch, x: number, z: number, tiers: number, w0: number) {
    const red = lam("pagodaRed", () => ({ color: "#a8302a" })), tile = lam("roofGreyP", () => ({ map: tilesTex("tilesGreyP", "#5a606c"), side: THREE.DoubleSide }));
    let y = 0;
    b.add(boxGeo(V(x - w0 / 2 - 0.6, 0, z - w0 / 2 - 0.6), V(x + w0 / 2 + 0.6, 0.8, z + w0 / 2 + 0.6)), lam("marble", () => ({ color: "#ece6da" }))); y = 0.8;
    for (let k = 0; k < tiers; k++) {
      const w = w0 * (1 - k * 0.11), h = k ? 1.8 : 2.8;
      b.add(boxGeo(V(x - w / 2 * 0.78, y, z - w / 2 * 0.78), V(x + w / 2 * 0.78, y + h, z + w / 2 * 0.78)), red);
      roof(b, x, z, w, w, y + h, y + h + w * 0.22, tile, 0.9, 0.7);
      y += h + w * 0.12;
    }
    b.add(new THREE.CylinderGeometry(0.06, 0.12, 2.2, 8).translate(x, y + 1.0, z), lam("lanternGold", () => ({ color: "#e8b23a" })));
    for (let k = 0; k < 4; k++) b.add(new THREE.SphereGeometry(0.2 - k * 0.03, 10, 8).translate(x, y + 0.4 + k * 0.45, z), lam("lanternGold", () => ({ color: "#e8b23a" })));
  }
  private addGlow(x: number, y: number, z: number, s: number) {
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(1.6, 0.55, 0.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.position.set(x, y, z); g.scale.setScalar(1.2 * s); g.layers.set(NOINK); this.root.add(g); this.glows.push({ s: g, k: x + z });
  }

  // ---------------- village ----------------
  private buildVillage(b: Batch) {
    const [vx] = VIL;
    b.add(floorQ(vx - 20, vx + 20, -10, 5, 0.01, 3), lam("yardM", () => ({ map: yardTex() })));
    b.add(floorQ(vx - 30, vx + 30, 5, 12, 0.012, 2.6), lam("streetM", () => ({ map: pavingTex() })));
    house(b, vx - 4.4, -6.3, 6.4, 4.2, 3.0, 0, 0); house(b, DOOR[0], -6.0, 6.2, 4.2, 3.1, 0, 1);
    house(b, vx - 13, -6.5, 6, 4, 3.0, 0, 2); house(b, vx + 13, -6.5, 6, 4, 3.2, 0, 0);
    for (let k = 0; k < 6; k++) house(b, vx - 15 + k * 6.2, 15.5, 5.6, 4, 2.9 + (k % 2) * 0.4, Math.PI, k + 1);
    // the fence between the yards (Kenney fence, tinted bamboo-brown), low walls round the yards
    { const fz = bambooFence(FENCE_X, -4.2, 3.6); const fm = new THREE.Mesh(fz.geo, fz.mats); fm.castShadow = true; fm.receiveShadow = true; this.root.add(fm); }
    // the boy's yard: stool + watering can spot, a wood pile, bamboo
    b.add(standGeo(POT[1]).translate(POT[0], 0, POT[2]), standMat());
    this.put(b, "log_stack", 0.6, vx - 7.6, 0, -3.2, 0.4);
    for (let k = 0; k < 5; k++) this.put(b, "crops_bambooStageB", 2.8 + hh(k, 1), vx - 8.2 + k * 0.35, 0, -1.6 + (k % 2) * 0.4, k);
    // the neighbour's door-blocking flower bush (in a big planter)
    this.buildBush(b);
    // market street: stalls, carts, lanterns on poles, banners, trees
    const stalls = ["stall-red", "stall-green", "stall", "stall-red", "stall-green"];
    stalls.forEach((n, k) => this.put(b, n, 2.6, vx - 12 + k * 6, 0, 11.2, Math.PI));
    this.put(b, "cart", 1.3, vx + 4.5, 0, 9.5, 0.6); this.put(b, "cart-high", 1.6, vx - 6.5, 0, 9.8, -0.4);
    // produce baskets, barrels and sacks in front of every stall
    const FOODS = ["cabbage", "carrot", "fish", "pumpkin-basic", "eggplant", "leek", "onion", "radish", "mushroom", "bread"];
    stalls.forEach((_, k) => {
      const sx = vx - 12 + k * 6;
      for (const dx of [-0.75, 0.55]) {
        const bx = sx + dx, bz = 10.05;
        b.add(lathe([[0, 0], [0.3, 0], [0.38, 0.22], [0.4, 0.26]], 18).translate(bx, 0, bz), lam("wicker", () => ({ map: woodTex(), color: "#c89a5a", side: THREE.DoubleSide })));
        const fd = FOODS[(k * 2 + (dx > 0 ? 1 : 0)) % FOODS.length];
        for (let j = 0; j < 4; j++) this.put(b, fd, 0.16, bx - 0.12 + 0.24 * (j % 2), 0.16 + 0.05 * (j >> 1), bz - 0.1 + 0.18 * (j >> 1), j * 1.3);
      }
      this.put(b, "barrel", 0.75, sx + 1.35, 0, 10.4, k); this.put(b, "bag", 0.5, sx - 1.45, 0, 10.3, k * 2);
    });
    // bunting between the lantern poles
    for (let k = 0; k < 5; k++) { const x0 = vx - 15 + k * 6; this.bunting(b, x0, x0 + 6, 5.6, 4.2, 0.3, k); }
    for (let k = 0; k < 3; k++) this.bunting(b, vx - 13 + k * 9, vx - 13 + k * 9, 5.6, 4.0, 0.45, k + 5, 14.8);
    for (let k = 0; k < 6; k++) { const x = vx - 15 + k * 6; b.add(new THREE.CylinderGeometry(0.06, 0.06, 4.3, 8).translate(x, 2.15, 5.6), lam("polewood", () => ({ color: "#5a3b2a" }))); lantern(b, x + 0.35, 2.9, 5.6, 0.8); this.addGlow(x + 0.35, 2.9, 5.6, 0.7); }
    for (const [x, z] of [[vx - 10, 2.5], [vx + 10.5, 2.0], [vx + 17, -2], [vx - 17, -1]]) this.put(b, "tree_oak", 5.2, x, 0, z, hh(x, z) * 6);
    for (let k = 0; k < 4; k++) this.put(b, "rock-large", 0.7, vx - 18 + k * 12, 0, 4.4, k);
    // mountains in the mist
    for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(40 + hh(k, 1) * 30, 50 + hh(k, 2) * 40, 7), lam("mount" + (k % 3), () => ({ color: ["#6f8a9a", "#7f98a8", "#8aa4b0"][k % 3] }))); m.position.set(vx - 160 + k * 40, 20, -140 - hh(k, 3) * 60); this.root.add(m); }
  }

  /** the neighbour's monster bush: glazed planter, a dense dome of veined leaves round a dark core, ~40 big blooms */
  private buildBush(b: Batch) {
    const [bx, , bz] = BUSH, rx = 1.55, ry = 2.5, y0 = 0.62;
    b.add(lathe([[0, 0], [0.75, 0], [0.9, 0.12], [1.05, 0.45], [1.12, 0.6], [1.18, 0.64], [1.1, 0.66]], 40).translate(bx, 0, bz), lam("planterClay", () => ({ map: clayTex(1), side: THREE.DoubleSide })));
    b.add(new THREE.CircleGeometry(1.08, 32).rotateX(-Math.PI / 2).translate(bx, 0.6, bz), lam("soilM", () => ({ map: soilTex() })));
    b.add(new THREE.SphereGeometry(1, 24, 16).scale(rx * 0.9, ry * 0.46, rx * 0.75).translate(bx, y0 + ry * 0.5, bz), lam("bushCore", () => ({ color: "#2f5a2a" })));
    for (let s = 0; s < 3; s++) b.add(leafMassGeo(520, rx * (1 - s * 0.08), ry * (1 - s * 0.05), 3 + s * 11).scale(1, 1, 0.82).translate(bx, y0 - 0.15, bz), leafMat());
    for (let k = 0; k < 42; k++) {
      const a = -0.3 + hh(k, 21) * (Math.PI + 0.6), e = -0.15 + hh(k, 22) * 1.25;
      const n = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e) * 0.82).normalize();
      const p = V(bx + rx * 0.88 * Math.cos(a) * Math.cos(e), y0 + ry * (0.45 + 0.45 * Math.sin(e)), bz + rx * 0.72 * Math.sin(a) * Math.cos(e));
      const m = new THREE.Mesh(flowerGeo(KINDS[k % 3], 0.35, k % 3, 1.5 + 0.5 * hh(k, 23)), flowerMats(k % 6));
      m.position.copy(p).addScaledVector(n, -0.3); m.quaternion.setFromUnitVectors(V(0, 1, 0), n); m.castShadow = true; this.root.add(m);
    }
  }

  /** a rope of little coloured pennants; along x (z0 fixed) or, with z1, from (x0, z0) to (x1, z1) */
  private bunting(b: Batch, x0: number, x1: number, z0: number, y: number, sag: number, seed: number, z1 = z0) {
    const pts: THREE.Vector3[] = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(V(x0 + (x1 - x0) * u, y - sag * 4 * u * (1 - u), z0 + (z1 - z0) * u)); }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.012, 4, false), lam("rope", () => ({ color: "#3a2a22" })));
    const cols = ["#d8322a", "#f0c040", "#3f8a4f", "#3f6fb5", "#e86ea0"], L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.45), dx = (x1 - x0) / L, dz = (z1 - z0) / L;
    for (let k = 1; k < n; k++) { const u = k / n, px = x0 + (x1 - x0) * u, pz = z0 + (z1 - z0) * u, py = y - sag * 4 * u * (1 - u);
      const g = new THREE.BufferGeometry().setFromPoints([V(px - dx * 0.14, py, pz - dz * 0.14), V(px + dx * 0.14, py, pz + dz * 0.14), V(px, py - 0.3, pz)]); g.computeVertexNormals();
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
      b.add(g, lam("pennant" + ((k + seed) % 5), () => ({ color: cols[(k + seed) % 5], side: THREE.DoubleSide }))); }
  }

  // ---------------- kitchen (boiled seeds) ----------------
  private buildKitchen(b: Batch) {
    const [kx, , kz] = KIT;
    b.add(floorQ(kx - 6, kx + 6, kz - 5, kz + 6, 0, 1.8), lam("kitStone", () => ({ map: pavingTex() })));
    const brick = lam("kitWall", () => ({ color: "#8a5a3c", side: THREE.DoubleSide }));
    b.add(boxGeo(V(kx - 6, 0, kz - 5.2), V(kx + 6, 4, kz - 5)), brick); b.add(boxGeo(V(kx - 6.2, 0, kz - 5), V(kx - 6, 4, kz + 6)), brick); b.add(boxGeo(V(kx + 6, 0, kz - 5), V(kx + 6.2, 4, kz + 6)), brick);
    const ceil = new Batch(); ceil.add(floorQ(kx - 6.2, kx + 6.2, kz - 5.2, kz + 6, 4, 2), lam("kitCeil", () => ({ color: "#5a3b2a", side: THREE.DoubleSide }))); ceil.build(this.root, false);
    // the stove + iron cauldron
    const [cx, , cz] = CAULDRON;
    b.add(new THREE.CylinderGeometry(1.0, 1.1, 0.7, 28).translate(cx, 0.35, cz), lam("stoveBrick", () => ({ map: brickTex() })));
    b.add(new THREE.TorusGeometry(1.02, 0.05, 6, 28).rotateX(Math.PI / 2).translate(cx, 0.7, cz), lam("stoveCap", () => ({ color: "#5a3a2a" })));
    b.add(boxGeo(V(cx - 0.32, 0.05, cz + 0.9), V(cx + 0.32, 0.5, cz + 1.12)), lam("firebox", () => ({ color: "#1a1010" })));
    b.add(lathe([[0, 0], [0.5, 0], [0.75, 0.2], [0.82, 0.5], [0.78, 0.75], [0.84, 0.78]], 40).translate(cx, 0.7, cz), lam("iron", () => ({ map: ironTex(), side: THREE.DoubleSide })));
    for (const y of [0.95, 1.25]) b.add(new THREE.TorusGeometry(0.815, 0.022, 6, 40).rotateX(Math.PI / 2).translate(cx, y, cz), lam("ironBand", () => ({ color: "#4a4a50" })));
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; b.add(new THREE.SphereGeometry(0.025, 6, 4).translate(cx + 0.83 * Math.cos(a), 1.1, cz + 0.83 * Math.sin(a)), lam("ironBand", () => ({ color: "#4a4a50" }))); }
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.16, 0.035, 8, 18).translate(cx + s * 0.9, 1.25, cz), lam("ironBand", () => ({ color: "#4a4a50" })));
    for (let k = 0; k < 7; k++) b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8).rotateZ(Math.PI / 2).rotateY(k * 0.9).translate(cx + 0.4 * Math.cos(k), 0.08, cz + 1.25 + 0.15 * Math.sin(k * 2)), lam("firewood", () => ({ map: woodTex() })));
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.76, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.62, 0.45) })); water.position.set(cx, 1.38, cz); water.layers.set(NOINK); this.root.add(water);
    this.seedsBoil = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 0.7, 1.4), lam("seedM", () => ({ color: "#d89a3a" })), 26); this.seedsBoil.frustumCulled = false; this.root.add(this.seedsBoil);
    for (let k = 0; k < 6; k++) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8).translate(0, 0.25, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.2, 0.2) })); fl.position.set(cx + 0.7 * Math.cos(k), 0.1, cz + 0.7 * Math.sin(k) + 0.0); fl.layers.set(NOINK); this.root.add(fl); this.flames.push(fl); }
    this.addGlow(cx, 0.6, cz + 0.9, 1.6);
    // shelves of jars, barrels, hanging lanterns, a basket of seed sacks
    for (let k = 0; k < 6; k++) this.put(b, "pot_small", 0.4, kx - 4.6 + k * 0.6, 1.6, kz - 4.7, k);
    b.add(boxGeo(V(kx - 5, 1.55, kz - 5), V(kx - 1, 1.6, kz - 4.4)), lam("shelf", () => ({ color: "#6b4a30" })));
    for (let k = 0; k < 3; k++) { lantern(b, kx - 3 + k * 3, 3.2, kz - 1, 0.9); this.addGlow(kx - 3 + k * 3, 3.2, kz - 1, 0.9); }
    this.put(b, "log_stack", 0.7, kx + 3.5, 0, kz - 3.8, 0.5);
    // prep table loaded with food, sacks of seed and barrels along the walls, more jars on a second shelf
    const tx = cx - 2.5, tz = cz - 0.2;
    b.add(boxGeo(V(tx - 0.85, 0.8, tz - 0.42), V(tx + 0.85, 0.88, tz + 0.42)), lam("tableWood", () => ({ map: woodTex() })));
    for (const ddx of [-0.78, 0.78]) for (const ddz of [-0.36, 0.36]) b.add(new THREE.BoxGeometry(0.07, 0.8, 0.07).translate(tx + ddx, 0.4, tz + ddz), lam("tableWood", () => ({ map: woodTex() })));
    this.put(b, "cutting-board", 0.05, tx - 0.3, 0.88, tz, 0.2); this.put(b, "cooking-knife-chopping", 0.05, tx - 0.3, 0.93, tz + 0.05, 0.5);
    this.put(b, "cabbage", 0.25, tx + 0.35, 0.88, tz - 0.15, 0); this.put(b, "fish", 0.12, tx - 0.25, 0.93, tz - 0.02, 1.0);
    this.put(b, "leek", 0.1, tx + 0.6, 0.88, tz + 0.2, 0.6); this.put(b, "bowl", 0.12, tx + 0.1, 0.88, tz + 0.25, 0); this.put(b, "dim-sum", 0.14, tx + 0.65, 0.88, tz - 0.2, 0);
    this.put(b, "carrot", 0.08, tx - 0.65, 0.88, tz + 0.25, 1.2); this.put(b, "onion", 0.1, tx - 0.6, 0.88, tz - 0.25, 0);
    for (let k = 0; k < 4; k++) this.put(b, "bag", 0.6, kx + 4.6, 0, kz - 2.6 + k * 0.75, k);
    for (let k = 0; k < 3; k++) this.put(b, "barrel", 0.85, kx - 5.2, 0, kz - 2.5 + k * 1.0, k);
    b.add(boxGeo(V(kx + 1, 2.25, kz - 5), V(kx + 5, 2.3, kz - 4.4)), lam("shelf", () => ({ color: "#6b4a30" })));
    for (let k = 0; k < 6; k++) this.put(b, k % 2 ? "pot-stew" : "pot_small", 0.36, kx + 1.4 + k * 0.6, 2.3, kz - 4.7, k);
    for (let k = 0; k < 6; k++) this.put(b, k % 3 ? "pot_small" : "bowl", 0.3, kx + 1.4 + k * 0.6, 1.6, kz - 4.7, k);
    b.add(boxGeo(V(kx + 1, 1.55, kz - 5), V(kx + 5, 1.6, kz - 4.4)), lam("shelf", () => ({ color: "#6b4a30" })));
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
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 8, 10, 60);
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
    this.sunDisc.visible = s.light === "golden";
    if (this.sunDisc.visible) { this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900); this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.8))); }
    for (let i = 0; i < this.clouds.length; i++) { const m = this.clouds[i]; m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4]; }
    // lantern glows breathe; brighter at night
    for (const g of this.glows) (g.s.material as THREE.SpriteMaterial).opacity = (s.light === "night" ? 1 : 0.55) * (0.85 + 0.15 * Math.sin(t * 6 + g.k));
    this.flames.forEach((fl, k) => fl.scale.set(1, 1 + 0.25 * Math.sin(t * 17 + k * 2), 1));

    // ---- props ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0), toCam = V(0, 0, 0);
    // courtyard pots + flowers for the big day (shots 15..23); they wilt on "every single flower was a lie"
    const bigDay = id >= 15 && id !== 21, gate = id === 14 ? gateWalkers(t) : null;
    const wilt = smooth((t - T_LIE + 0.15) / 0.7);
    this.held.forEach((hd, k) => {
      const kid = KIDS[k];
      const gw = gate && k < gate.length ? gate[k] : null;
      hd.g.visible = bigDay || !!gw;
      if (!hd.g.visible) return;
      const kx = gw ? gw.x : kid.x, kz = gw ? gw.z : kid.z, off = gw ? -0.08 : 0.16;
      toCam.set(cam.position.x - kx, 0, cam.position.z - kz).normalize();
      const sc = 0.82, rx = right.x, rz = right.z, rl = Math.hypot(rx, rz) || 1;
      hd.g.position.set(kx + (rx / rl) * 0.3 * sc + toCam.x * off, 0.55, kz + (rz / rl) * 0.3 * sc + toCam.z * off);
      hd.g.rotation.y = hh(k, 7) * 6;
      const grow = (id === 15 ? smooth((t - T_PACKED + 0.6 - (k % 7) * 0.05) / 0.5) : 1) * (gw ? 0.8 : 1);
      hd.bloom.scale.set(grow, grow * (1 - 0.35 * wilt), grow); hd.bloom.rotation.x = 0.9 * wilt * (k % 2 ? 1 : -1); hd.bloom.rotation.z = 0.5 * wilt * (k % 3 ? 1 : -1);
      hd.glow.visible = wilt < 0.95; (hd.glow.material as THREE.SpriteMaterial).color.copy(hd.glowC).multiplyScalar((1 - wilt) * (0.85 + 0.15 * Math.sin(t * 5 + k)));
      hd.glow.scale.setScalar(0.9 * grow * (gw ? 0.55 : 1));
    });
    // the boy's porcelain pot: on its stool in the village, in his arms in the courtyard
    this.boyPotV.visible = id >= 5 && id <= 13;
    this.boyPotC.visible = bigDay;
    if (bigDay) { toCam.set(cam.position.x - BOY_BACK[0], 0, cam.position.z - BOY_BACK[2]).normalize(); this.boyPotC.position.set(BOY_BACK[0] + toCam.x * 0.22, 0.4, BOY_BACK[2] + toCam.z * 0.22); }
    // seeds in the bowl (hook), seeds tumbling in the boiling cauldron (kitchen)
    this.seedsBowl.visible = id <= 2;
    this.seedsBoil.visible = id === 21;
    if (id === 21) {
      for (let k = 0; k < 26; k++) { const a = hh(k, 1) * 6.28 + t * (0.8 + hh(k, 2)), r = 0.6 * Math.sqrt(hh(k, 3)); this.m4.compose(V(CAULDRON[0] + r * Math.cos(a), 1.4 + 0.04 * Math.sin(t * 9 + k), CAULDRON[2] + r * Math.sin(a)), new THREE.Quaternion().setFromEuler(new THREE.Euler(t * 3 + k, a, 0)), V(1, 1, 1)); this.seedsBoil.setMatrixAt(k, this.m4); }
      this.seedsBoil.instanceMatrix.needsUpdate = true;
    }

    // ---- cast + effects ----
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
    void clamp01; void T_BUSH; void FENCE_X;
    return focus;
  }
}
