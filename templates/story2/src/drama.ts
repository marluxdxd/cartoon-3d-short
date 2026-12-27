// Drama kit: the lighting, atmosphere and motion tricks measured on the reference channel's 30M+ Shorts.
//  - glossy PBR hero objects that reflect a studio environment (gold, brass, bronze, steel)
//  - volumetric light shafts (crossed additive planes) with dust motes drifting inside them
//  - smoke plumes, spark bursts, fireflies: deterministic sprite systems driven by t (renders are frame-exact)
//  - a sun flare (glow + ghosts along the sun -> screen-centre line) and a big moon with a halo
//  - easing helpers for snappy, bouncy animation (back-out, elastic, squash and stretch, bounce drops)
// Every sprite lives on the NOINK layer so the world ink pass never outlines light.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { NOINK } from "./ink";
import { ctex } from "./paint";

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- environment + glossy hero materials ----------------
let ENV: THREE.Texture | null = null;
/** a studio reflection map for MeshStandard hero objects (call once with the renderer; set scene.environment to it) */
export const studioEnv = (gl: THREE.WebGLRenderer) => {
  if (!ENV) { const pm = new THREE.PMREMGenerator(gl); ENV = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
  return ENV;
};
const METALS: Record<string, [string, number]> = { gold: ["#f2c040", 0.26], brass: ["#d8a838", 0.32], bronze: ["#b87a3a", 0.38], steel: ["#c8ccd4", 0.22], copper: ["#d87a4a", 0.3], silver: ["#e8ecf0", 0.18] };
/** glossy metal for the story's hero object: reflects the studio env, catches hard speculars from the sun */
export const heroMetal = (kind: keyof typeof METALS | string = "gold", rough?: number) => {
  const [c, r] = METALS[kind] ?? [kind, 0.3];
  return new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: rough ?? r, envMapIntensity: 1.25 });
};
/** glossy painted / lacquered / ceramic surface (still reflective, not metal) */
export const heroGloss = (color: string, rough = 0.22) => new THREE.MeshStandardMaterial({ color, metalness: 0.05, roughness: rough, envMapIntensity: 0.9 });
/** make a hot or lit surface glow (multiplies straight into the bloom) */
export const glowMat = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });

// ---------------- textures ----------------
const shaftTex = () => ctex("dramaShaft", 64, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.6, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, "rgba(0,0,0,1)"); gx.addColorStop(0.3, "rgba(0,0,0,0)"); gx.addColorStop(0.7, "rgba(0,0,0,0)"); gx.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out"; g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
});
const softDot = () => ctex("dramaDot", 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
/** crisp moon disc: hard edge, faint grey-blue maria, a lighter limb */
const moonTex = () => ctex("dramaMoon", 256, 256, (g) => { g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.fillStyle = "#fffdf4"; g.fill(); g.save(); g.clip(); g.fillStyle = "rgba(150,165,200,0.28)"; for (const [x, y, rr] of [[96, 92, 34], [150, 120, 26], [118, 168, 22], [170, 76, 14], [78, 150, 12]]) { g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); } g.restore(); });
const ringTex = () => ctex("dramaRing", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 30, 64, 64, 62); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.75, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const puffTex = () => ctex("dramaPuff", 128, 128, (g, r) => { for (let k = 0; k < 6; k++) { const x = 40 + r() * 48, y = 40 + r() * 48, rad = 26 + r() * 22; const gr = g.createRadialGradient(x, y, 2, x, y, rad); gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
const add = (map: THREE.Texture, c: THREE.Color, op = 1) => new THREE.SpriteMaterial({ map, color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });

// ---------------- light shafts ----------------
/** volumetric shaft: `n` crossed additive planes from `from` toward `to`, widening by `spread` */
export class GodRays {
  g = new THREE.Group(); private mats: THREE.MeshBasicMaterial[] = []; private base: THREE.Color;
  constructor(parent: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, width: number, color: THREE.Color, n = 3, spread = 1.6) {
    this.base = color.clone();
    const len = from.distanceTo(to), dir = to.clone().sub(from).normalize();
    const geo = new THREE.PlaneGeometry(1, 1, 1, 1); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, x = p.getX(i); p.setXYZ(i, x * width * (1 + (spread - 1) * (1 - y)), -len * (1 - y), 0); }
    geo.computeBoundingSphere();
    for (let k = 0; k < n; k++) {
      const m = new THREE.MeshBasicMaterial({ map: shaftTex(), color: color.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      const mesh = new THREE.Mesh(geo, m); mesh.rotation.y = (k / n) * Math.PI; mesh.layers.set(NOINK); this.g.add(mesh); this.mats.push(m);
    }
    this.g.position.copy(from); this.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); parent.add(this.g);
  }
  /** k: 0..1 intensity, flicker adds a gentle breathing */
  set(k: number, t = 0, flicker = 0.08) { const f = k * (1 - flicker + flicker * Math.sin(t * 2.3)); for (const m of this.mats) m.color.copy(this.base).multiplyScalar(f); this.g.visible = k > 0.001; }
}

// ---------------- particles ----------------
/** dust motes drifting inside a box (best inside a light shaft) */
export class Motes {
  private s: THREE.Sprite[] = [];
  constructor(parent: THREE.Object3D, private c: THREE.Vector3, private size: THREE.Vector3, n = 40, color = new THREE.Color(1.6, 1.4, 1.0), private r = 0.025) {
    for (let k = 0; k < n; k++) { const sp = new THREE.Sprite(add(softDot(), color)); sp.layers.set(NOINK); parent.add(sp); this.s.push(sp); }
  }
  update(t: number, k = 1) {
    this.s.forEach((sp, i) => {
      const u = (t * (0.03 + 0.04 * hh(i, 1)) + hh(i, 2)) % 1;
      sp.position.set(this.c.x + (hh(i, 3) - 0.5) * this.size.x + 0.15 * Math.sin(t * 0.7 + i), this.c.y + (u - 0.5) * this.size.y, this.c.z + (hh(i, 4) - 0.5) * this.size.z + 0.12 * Math.cos(t * 0.5 + i * 2));
      const tw = 0.5 + 0.5 * Math.sin(t * (1.5 + hh(i, 5) * 3) + i);
      sp.scale.setScalar(this.r * (0.6 + 0.8 * hh(i, 6))); (sp.material as THREE.SpriteMaterial).opacity = k * Math.sin(Math.PI * u) * (0.35 + 0.65 * tw); sp.visible = k > 0.001;
    });
  }
}
/** a rising smoke plume: puffs expand, drift with the wind and fade (normal blending, tinted by `color`) */
export class Smoke {
  private s: THREE.Sprite[] = [];
  constructor(parent: THREE.Object3D, private o: THREE.Vector3, n = 18, color = new THREE.Color("#8a8494"), private rise = 6, private grow = 3.5, private wind = new THREE.Vector3(1.2, 0, 0)) {
    for (let k = 0; k < n; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color, transparent: true, depthWrite: false, fog: true })); sp.layers.set(NOINK); parent.add(sp); this.s.push(sp); }
  }
  update(t: number, k = 1, speed = 0.25) {
    this.s.forEach((sp, i) => {
      const u = (t * speed + i / this.s.length) % 1;
      sp.position.set(this.o.x + this.wind.x * u * u * 2 + 0.3 * Math.sin(t + i), this.o.y + this.rise * u, this.o.z + this.wind.z * u * u * 2);
      sp.scale.setScalar(0.4 + this.grow * u); (sp.material as THREE.SpriteMaterial).opacity = k * 0.85 * Math.min(1, u * 6) * (1 - u); (sp.material as THREE.SpriteMaterial).rotation = i + u * 1.5; sp.visible = k > 0.001;
    });
  }
}
/** a spark / debris burst from o at t0: ballistic, gravity, fade */
export class Sparks {
  private s: THREE.Sprite[] = [];
  constructor(parent: THREE.Object3D, private o: THREE.Vector3, n = 28, color = new THREE.Color(3.2, 1.8, 0.5), private speed = 3, private size = 0.05) {
    for (let k = 0; k < n; k++) { const sp = new THREE.Sprite(add(softDot(), color)); sp.layers.set(NOINK); parent.add(sp); this.s.push(sp); }
  }
  update(t: number, t0: number, life = 0.9) {
    const a = t - t0;
    this.s.forEach((sp, i) => {
      const th = hh(i, 1) * Math.PI * 2, ph = 0.3 + hh(i, 2) * 1.0, v = this.speed * (0.5 + hh(i, 3)), lt = life * (0.6 + 0.4 * hh(i, 4));
      const on = a >= 0 && a < lt; sp.visible = on; if (!on) return;
      sp.position.set(this.o.x + Math.cos(th) * Math.cos(ph) * v * a, this.o.y + Math.sin(ph) * v * a - 4.9 * a * a, this.o.z + Math.sin(th) * Math.cos(ph) * v * a);
      sp.scale.setScalar(this.size * (1 - a / lt)); (sp.material as THREE.SpriteMaterial).opacity = 1 - a / lt;
    });
  }
}
/** fireflies / floating embers wandering in a box (night magic) */
export class Fireflies extends Motes {
  constructor(parent: THREE.Object3D, c: THREE.Vector3, size: THREE.Vector3, n = 24) { super(parent, c, size, n, new THREE.Color(2.4, 2.2, 0.8), 0.06); }
}

// ---------------- sun flare + moon ----------------
const V = new THREE.Vector3(), V2 = new THREE.Vector3();
/** lens flare: a hot glow at the sun + 5 ghosts along the sun -> screen-centre line; fades when the sun leaves frame */
export class Flare {
  private glow: THREE.Sprite; private ghosts: THREE.Sprite[] = []; private ring: THREE.Sprite;
  constructor(parent: THREE.Object3D, color = new THREE.Color(2.4, 1.6, 0.9)) {
    this.glow = new THREE.Sprite(add(softDot(), color)); this.ring = new THREE.Sprite(add(ringTex(), color.clone().multiplyScalar(0.35)));
    for (const sp of [this.glow, this.ring]) { sp.layers.set(NOINK); sp.renderOrder = 10; parent.add(sp); (sp.material as THREE.SpriteMaterial).depthTest = false; }
    for (let k = 0; k < 5; k++) { const sp = new THREE.Sprite(add(softDot(), new THREE.Color().setHSL(0.08 + 0.1 * k, 0.7, 0.5).multiplyScalar(0.35))); sp.layers.set(NOINK); sp.renderOrder = 10; (sp.material as THREE.SpriteMaterial).depthTest = false; parent.add(sp); this.ghosts.push(sp); }
  }
  update(cam: THREE.PerspectiveCamera, sunDir: THREE.Vector3, k = 1) {
    V.copy(cam.position).addScaledVector(sunDir, 100).project(cam);
    const on = k > 0 && V.z < 1 && Math.abs(V.x) < 1.4 && Math.abs(V.y) < 1.4, fade = on ? k * Math.max(0, 1 - Math.max(Math.abs(V.x), Math.abs(V.y)) / 1.4) : 0;
    const place = (sp: THREE.Sprite, nx: number, ny: number, s: number, op: number) => { V2.set(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(2).add(cam.position); sp.position.copy(V2); sp.scale.setScalar(s); (sp.material as THREE.SpriteMaterial).opacity = op; sp.visible = op > 0.01; };
    place(this.glow, V.x, V.y, 1.25, fade); place(this.ring, V.x, V.y, 1.1, fade * 0.8);
    this.ghosts.forEach((sp, i) => { const f = [-0.35, -0.7, 0.3, -1.1, 0.6][i]; place(sp, V.x * f, V.y * f, [0.12, 0.2, 0.08, 0.3, 0.06][i], fade * 0.9); });
  }
}
/** a big moon disc with a soft halo, far along `dir` from the camera */
export class Moon {
  private disc: THREE.Sprite; private halo: THREE.Sprite;
  constructor(parent: THREE.Object3D) {
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), color: new THREE.Color(1.5, 1.55, 1.65), fog: false, depthWrite: false, transparent: true }));
    this.halo = new THREE.Sprite(add(softDot(), new THREE.Color(0.35, 0.5, 1.0)));
    for (const sp of [this.disc, this.halo]) { sp.layers.set(NOINK); sp.frustumCulled = false; parent.add(sp); }
  }
  update(cam: THREE.Camera, dir: THREE.Vector3, on: boolean, size = 36) {
    this.disc.visible = this.halo.visible = on; if (!on) return;
    this.disc.position.copy(cam.position).addScaledVector(dir, 600); this.halo.position.copy(this.disc.position);
    this.disc.scale.setScalar(size); this.halo.scale.setScalar(size * 4.5);
  }
}

// ---------------- motion ----------------
const c1 = 1.70158, c3 = c1 + 1;
/** overshoot then settle (props landing, characters popping in, camera arrivals) */
export const backOut = (u: number) => { const x = Math.min(1, Math.max(0, u)); return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
/** springy settle (impacts, a hat bouncing back) */
export const elasticOut = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x === 0 ? 0 : x === 1 ? 1 : 2 ** (-10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1; };
/** squash-and-stretch scale [sx, sy] after an impact at t0 (volume kept) */
export const squash = (t: number, t0: number, amt = 0.25, dur = 0.45): [number, number] => { const a = t - t0; if (a < 0 || a > dur) return [1, 1]; const s = 1 - amt * Math.exp(-a * 9) * Math.cos(a * 30); return [1 / Math.sqrt(s), s]; };
/** height of an object dropped from h at t0 that bounces twice and settles */
export const bounceDrop = (t: number, t0: number, h: number) => { const a = t - t0; if (a <= 0) return h; const T1 = Math.sqrt((2 * h) / 9.8); if (a < T1) return h - 4.9 * a * a; let v = 9.8 * T1 * 0.45, b = a - T1; for (let k = 0; k < 2; k++) { const T = (2 * v) / 9.8; if (b < T) return v * b - 4.9 * b * b; b -= T; v *= 0.45; } return 0; };
/** idle life for anything held or hanging: gentle sway + breathing */
export const idle = (t: number, i = 0, amp = 1) => ({ rot: 0.04 * amp * Math.sin(t * 1.7 + i), y: 0.012 * amp * Math.sin(t * 2.3 + i * 1.3), s: 1 + 0.01 * amp * Math.sin(t * 2.3 + i * 1.3) });
