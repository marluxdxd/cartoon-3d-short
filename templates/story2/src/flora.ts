// Detailed procedural plants + props: layered peonies, lotuses and chrysanthemums (curved, cupped petals with painted
// gradients and veins, stamens, curved stems, veined leaves), leaf clusters for the neighbour's bush, a bamboo fence,
// a carved wooden stand. Each flower is merged into one geometry with material groups and shared between instances.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex } from "./paint";
import { twoTone } from "./shade";

const petalTex = (key: string, base: string, tip: string, vein: string) => ctex(key, 128, 256, (g) => {
  const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, base); gr.addColorStop(0.75, tip); gr.addColorStop(1, tip);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = vein; g.lineWidth = 2; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(64, 250); g.quadraticCurveTo(64 + k * 10, 140, 64 + k * 18, 10); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.ellipse(52, 90, 16, 60, 0, 0, 7); g.fill();
});
const leafTex = () => ctex("leafVeins", 128, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "#3f8a3a"); gr.addColorStop(0.5, "#5fae4a"); gr.addColorStop(1, "#3f8a3a");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = "#2f6a2a"; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 256); g.lineTo(64, 0); g.stroke(); g.lineWidth = 2;
  for (let y = 30; y < 240; y += 28) { g.beginPath(); g.moveTo(64, y + 18); g.lineTo(20, y); g.moveTo(64, y + 18); g.lineTo(108, y); g.stroke(); }
});
const mat = (key: string, make: () => THREE.MeshLambertMaterialParameters) => { const m = twoTone(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...make() })); m.name = key; return m; };
const cache = new Map<string, THREE.Material>();
const M = (key: string, make: () => THREE.MeshLambertMaterialParameters) => { let m = cache.get(key); if (!m) { m = mat(key, make); cache.set(key, m); } return m; };

/** one petal: a rounded, cupped and slightly twisted blade (pointy for lotus, thin for chrysanthemum) */
const petalGeo = (w: number, h: number, cup: number, kind: "round" | "point" | "thin") => {
  const g = new THREE.PlaneGeometry(1, 1, 6, 8).translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const prof = kind === "round" ? Math.sin(Math.PI * Math.min(1, y * 1.05)) ** 0.6 * (0.55 + 0.45 * y) : kind === "point" ? Math.sin(Math.PI * y) ** 0.8 : 0.35 + 0.15 * Math.sin(Math.PI * y);
    const xx = x * prof * w, yy = y * h;
    p.setXYZ(i, xx, yy, -(cup * (xx * xx) / (w * w) * 1.6 * w + 0.35 * cup * yy * yy / h));
  }
  g.computeVertexNormals(); return g;
};
const leafGeo = (w: number, h: number) => {
  const g = new THREE.PlaneGeometry(1, 1, 4, 8).translate(0, 0.5, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), prof = Math.sin(Math.PI * y) ** 0.7; p.setXYZ(i, x * prof * w, y * h, 0.12 * h * y * y + 0.25 * Math.abs(x * prof) * w); }
  g.computeVertexNormals(); return g;
};
const put = (g: THREE.BufferGeometry, m: THREE.Matrix4) => g.clone().applyMatrix4(m);

export type FlowerKind = "peony" | "lotus" | "mum";
export const FLOWER_COLS: [string, string][] = [["#c8203a", "#ff7a8a"], ["#8a3ab8", "#e0a8ff"], ["#e8a018", "#ffe27a"], ["#e85a8a", "#ffd0e0"], ["#f2f0f4", "#ffffff"], ["#e8601e", "#ffb070"]];
/** a whole plant (stem, leaves, layered bloom) as one mesh, bloom centre at (0, height, 0) */
export const makeFlowerGeo = (kind: FlowerKind, height: number, seed: number, bs = 1) => {
  const stems: THREE.BufferGeometry[] = [], leaves: THREE.BufferGeometry[] = [], petals: THREE.BufferGeometry[] = [], centres: THREE.BufferGeometry[] = [];
  const bend = 0.08 + 0.04 * Math.sin(seed);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(bend * 0.5, height * 0.4, 0.02), new THREE.Vector3(bend, height * 0.8, -0.01), new THREE.Vector3(bend * 0.8, height, 0)]);
  stems.push(new THREE.TubeGeometry(curve, 16, 0.016 * Math.sqrt(bs), 6, false));
  const sepal = new THREE.ConeGeometry(0.045 * bs, 0.08 * bs, 8).rotateX(Math.PI).translate(0, -0.03 * bs, 0);
  for (let k = 0; k < 4; k++) { const y = 0.15 + k * 0.17, a = k * 2.3 + seed; leaves.push(put(leafGeo(0.11 * Math.sqrt(bs), 0.3 * Math.sqrt(bs)), new THREE.Matrix4().compose(curve.getPoint(y), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, a, 0)), new THREE.Vector3(1, 1, 1)))); }
  const top = curve.getPoint(1); stems.push(sepal.translate(top.x, top.y, top.z));
  const layers = kind === "peony" ? [[11, 0.13, 0.17, 1.15, 0.5], [9, 0.11, 0.14, 0.75, 0.7], [7, 0.08, 0.11, 0.4, 0.9], [5, 0.06, 0.08, 0.15, 1.0]]
    : kind === "lotus" ? [[8, 0.09, 0.2, 1.0, 0.35], [8, 0.08, 0.18, 0.6, 0.45], [6, 0.06, 0.15, 0.3, 0.55]]
    : [[24, 0.035, 0.17, 1.35, 0.2], [20, 0.03, 0.14, 0.95, 0.3], [16, 0.025, 0.11, 0.55, 0.4], [12, 0.02, 0.08, 0.25, 0.5]];
  layers.forEach(([n, w, h, tilt, cup], li) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + li * 0.37 + seed * 0.1;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, a, 0, "YXZ"));
      petals.push(put(petalGeo(w * bs * (0.92 + 0.16 * Math.sin(k * 7.3 + seed)), h * bs * (0.92 + 0.16 * Math.cos(k * 5.1 + seed)), cup * (kind === "mum" ? 0.3 : 1), kind === "peony" ? "round" : kind === "lotus" ? "point" : "thin"), new THREE.Matrix4().compose(top, q, new THREE.Vector3(1, 1, 1))));
    }
  });
  centres.push(new THREE.SphereGeometry((kind === "lotus" ? 0.045 : 0.035) * bs, 12, 8).scale(1, 0.55, 1).translate(top.x, top.y + 0.02 * bs, top.z));
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, r = (0.03 + 0.012 * (k % 2)) * bs; centres.push(new THREE.SphereGeometry(0.008 * bs, 6, 4).translate(top.x + r * Math.cos(a), top.y + 0.05 * bs, top.z + r * Math.sin(a))); }
  const merged = mergeGeometries([mergeGeometries(stems), mergeGeometries(leaves), mergeGeometries(petals), mergeGeometries(centres)], true);
  return merged;
};
export const flowerMats = (ci: number) => {
  const [base, tip] = FLOWER_COLS[ci % FLOWER_COLS.length];
  return [M("stem", () => ({ color: "#4f8a3a" })), M("leaf", () => ({ map: leafTex() })), M("petal" + ci, () => ({ map: petalTex("pt" + ci, base, tip, "rgba(90,20,40,0.25)") })), M("centre", () => ({ color: "#f2c230" }))];
};
/** a dense leaf mass (for the giant bush) */
export const leafMassGeo = (n: number, rx: number, ry: number, seed: number, ls = 1) => {
  const list: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const u = Math.sin(k * 12.9898 + seed) * 43758.5453 % 1, v = Math.sin(k * 78.233 + seed) * 12345.678 % 1, a = Math.abs(u) * Math.PI * 2, e = Math.abs(v) * 2.5 - 1.15;
    const pos = new THREE.Vector3(rx * Math.cos(a) * Math.cos(e), ry * (0.5 + 0.5 * Math.sin(e)), rx * Math.sin(a) * Math.cos(e));
    list.push(put(leafGeo(0.14 * ls, 0.34 * ls), new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(1.2 - e, a + 1.57, 0.3 * u)), new THREE.Vector3(1, 1, 1))));
  }
  return mergeGeometries(list);
};
export const leafMat = () => M("leafMass", () => ({ map: leafTex() }));
/** bamboo fence along +z from z0 to z1 at x */
export const bambooFence = (x: number, z0: number, z1: number) => {
  const poles: THREE.BufferGeometry[] = [], ties: THREE.BufferGeometry[] = [];
  for (let z = z0; z <= z1 + 1e-3; z += 0.09) {
    const h = 0.72 + 0.06 * Math.sin(z * 37);
    poles.push(new THREE.CylinderGeometry(0.035, 0.038, h, 8).translate(x, h / 2, z));
    for (let y = 0.2; y < h; y += 0.24) poles.push(new THREE.TorusGeometry(0.037, 0.009, 4, 10).rotateX(Math.PI / 2).translate(x, y, z));
  }
  for (const y of [0.25, 0.58]) ties.push(new THREE.CylinderGeometry(0.03, 0.03, z1 - z0, 8).rotateX(Math.PI / 2).translate(x + 0.06, y, (z0 + z1) / 2));
  return { geo: mergeGeometries([mergeGeometries(poles), mergeGeometries(ties)], true), mats: [M("bamboo", () => ({ color: "#c8b060" })), M("bambooTie", () => ({ color: "#7a5a2a" }))] };
};
export const woodTex = () => ctex("woodGrain", 256, 256, (g, r) => {
  g.fillStyle = "#8a4a2a"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(${40 + r() * 30},${20 + r() * 10},10,0.35)`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * 256; g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + 6 * Math.sin(x * 0.05 + k)); g.stroke(); }
  g.fillStyle = "rgba(255,220,180,0.08)"; g.fillRect(0, 0, 256, 60);
});
/** carved lacquered stand for the porcelain pot (top at y = h) */
export const standGeo = (h: number) => {
  const top = new THREE.CylinderGeometry(0.34, 0.32, 0.06, 28).translate(0, h - 0.03, 0);
  const apron = new THREE.CylinderGeometry(0.31, 0.29, 0.1, 28, 1, true).translate(0, h - 0.11, 0);
  const legs: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0.26 * Math.cos(a), h - 0.1, 0.26 * Math.sin(a)), new THREE.Vector3(0.3 * Math.cos(a), h * 0.5, 0.3 * Math.sin(a)), new THREE.Vector3(0.36 * Math.cos(a), 0.03, 0.36 * Math.sin(a))]); legs.push(new THREE.TubeGeometry(c, 10, 0.03, 6, false)); legs.push(new THREE.SphereGeometry(0.04, 8, 6).translate(0.36 * Math.cos(a), 0.03, 0.36 * Math.sin(a))); }
  const ring = new THREE.TorusGeometry(0.29, 0.015, 6, 28).rotateX(Math.PI / 2).translate(0, h * 0.35, 0);
  return mergeGeometries([top, apron, ...legs, ring]);
};
export const standMat = () => M("standWood", () => ({ map: woodTex() }));
export const soilTex = () => ctex("soil", 128, 128, (g, r) => { g.fillStyle = "#4a3426"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? "rgba(30,20,12,0.5)" : "rgba(120,90,60,0.4)"; g.beginPath(); g.arc(r() * 128, r() * 128, 1 + r() * 2, 0, 7); g.fill(); } });
export const throneTex = () => ctex("throneDragon", 256, 256, (g) => {
  g.fillStyle = "#e0b040"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#a8702a"; g.lineWidth = 7; g.beginPath(); for (let t = 0; t <= 1; t += 0.01) { const x = 30 + 196 * t, y = 128 + 60 * Math.sin(t * Math.PI * 3); t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(40 + k * 36, 128 + 60 * Math.sin((k / 5) * Math.PI * 3), 9, 0, 7); g.stroke(); }
  g.fillStyle = "#c8323a"; g.beginPath(); g.arc(128, 60, 20, 0, 7); g.fill();
  g.strokeStyle = "#a8702a"; g.lineWidth = 4; for (const [x, y] of [[50, 40], [200, 210], [60, 215], [205, 45]]) { g.beginPath(); for (let k = 0; k < 3; k++) g.arc(x + k * 12, y, 8, Math.PI, 0); g.stroke(); }
});
