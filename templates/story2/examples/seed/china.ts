// Procedural Chinese architecture + painted textures: curved hip roofs with upturned eaves, red-pillared halls,
// village houses (white plaster, dark timber, lattice windows), the palace gate, stone paving, lanterns, the porcelain
// pot, the iron cauldron. Everything goes into Batches built by world.ts.
import * as THREE from "three";
import { Batch, V, lam, boxGeo, quad } from "./build";
import { ctex, rep, jit } from "./paint";

const INKC = "rgba(36,23,38,0.85)";
export const tilesTex = (key: string, base: string) => rep(ctex(key, 256, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(x, 0, 6, 256); g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 14, 0, 6, 256); }
  for (let y = 0; y < 256; y += 32) { g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, y, 256, 3); }
  for (let i = 0; i < 600; i++) { g.fillStyle = jit(r, base, 0.12, 4, 0.1) + "55"; g.fillRect(r() * 256, r() * 256, 4, 4); }
}), 1, 1);
export const pavingTex = () => rep(ctex("paving", 512, 512, (g, r) => {
  const s = 128; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = jit(r, "#cfc6b4", 0.06, 4, 0.1); g.fillRect(x * s, y * s, s, s); }
  g.strokeStyle = "rgba(80,70,60,0.55)"; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = "rgba(90,80,70,0.1)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
}), 1, 1);
export const yardTex = () => rep(ctex("yard", 512, 512, (g, r) => {
  g.fillStyle = "#b8a27a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,95,60,0.25)" : "rgba(230,215,180,0.25)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(110,150,70,0.5)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 20, 6 + r() * 10, 0, 0, 7); g.fill(); }
}), 1, 1);
const plasterTex = (key: string, wall: string, timber: string) => ctex(key, 512, 384, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 1500; i++) { g.fillStyle = "rgba(120,100,80,0.07)"; g.fillRect(r() * 512, r() * 384, 4, 4); }
  g.fillStyle = timber; g.fillRect(0, 0, 512, 22); g.fillRect(0, 362, 512, 22); g.fillRect(0, 0, 22, 384); g.fillRect(490, 0, 22, 384); g.fillRect(245, 0, 22, 384);
  g.fillStyle = "#8a7a6a"; g.fillRect(0, 330, 512, 32); // stone base
  // lattice windows either side of the post
  for (const x0 of [60, 330]) {
    g.fillStyle = "#3a2a20"; g.fillRect(x0, 90, 120, 120); g.fillStyle = "#f2e6c8"; g.fillRect(x0 + 8, 98, 104, 104);
    g.strokeStyle = "#5a3b2a"; g.lineWidth = 6; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x0 + 8 + k * 21, 98); g.lineTo(x0 + 8 + k * 21, 202); g.moveTo(x0 + 8, 98 + k * 21); g.lineTo(x0 + 112, 98 + k * 21); g.stroke(); }
    g.strokeStyle = INKC; g.lineWidth = 3; g.strokeRect(x0, 90, 120, 120);
  }
});
const doorFrontTex = (key: string, wall: string, timber: string, door: string) => ctex(key, 512, 384, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 1500; i++) { g.fillStyle = "rgba(120,100,80,0.07)"; g.fillRect(r() * 512, r() * 384, 4, 4); }
  g.fillStyle = timber; g.fillRect(0, 0, 512, 22); g.fillRect(0, 0, 22, 384); g.fillRect(490, 0, 22, 384);
  g.fillStyle = "#8a7a6a"; g.fillRect(0, 330, 512, 54);
  g.fillStyle = "#3a2a20"; g.fillRect(186, 120, 140, 264); g.fillStyle = door; g.fillRect(194, 128, 60, 256); g.fillRect(258, 128, 60, 256);
  g.fillStyle = "#e8b23a"; g.beginPath(); g.arc(246, 260, 6, 0, 7); g.arc(266, 260, 6, 0, 7); g.fill();
  g.fillStyle = "#c8323a"; g.fillRect(150, 110, 26, 150); g.fillRect(336, 110, 26, 150); // red couplet strips (blank)
  for (const x0 of [40, 392]) { g.fillStyle = "#3a2a20"; g.fillRect(x0, 120, 80, 90); g.fillStyle = "#f2e6c8"; g.fillRect(x0 + 6, 126, 68, 78); g.strokeStyle = "#5a3b2a"; g.lineWidth = 5; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x0 + 6 + k * 17, 126); g.lineTo(x0 + 6 + k * 17, 204); g.moveTo(x0 + 6, 126 + k * 19.5); g.lineTo(x0 + 74, 126 + k * 19.5); g.stroke(); } }
});
const hallWallTex = () => ctex("hallWall", 512, 512, (g) => {
  g.fillStyle = "#b8322e"; g.fillRect(0, 0, 512, 512);
  for (const x0 of [16, 272]) { g.fillStyle = "#8a1f1f"; g.fillRect(x0, 40, 224, 440); g.fillStyle = "#e8b23a";
    for (let y = 60; y < 300; y += 24) for (let x = x0 + 16; x < x0 + 210; x += 24) { g.fillRect(x, y, 14, 4); g.fillRect(x + 5, y - 5, 4, 14); } }
  g.fillStyle = "#2f6f8a"; g.fillRect(0, 0, 512, 24); g.fillStyle = "#3f8a4f"; g.fillRect(0, 24, 512, 10);
});
const beamTex = () => ctex("beamPaint", 512, 64, (g) => {
  g.fillStyle = "#2f6f8a"; g.fillRect(0, 0, 512, 64); g.fillStyle = "#3f8a4f"; g.fillRect(0, 20, 512, 24);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "#e8b23a"; g.beginPath(); g.ellipse(x + 32, 32, 22, 12, 0, 0, 7); g.fill(); g.fillStyle = "#c8323a"; g.beginPath(); g.arc(x + 32, 32, 6, 0, 7); g.fill(); }
});
export const porcelainTex = () => ctex("porcelain", 512, 256, (g) => {
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#2f5fae"; g.lineWidth = 8; g.strokeRect(0, 20, 512, 0); g.beginPath(); g.moveTo(0, 30); g.lineTo(512, 30); g.moveTo(0, 226); g.lineTo(512, 226); g.stroke();
  g.lineWidth = 6;
  for (let x = 0; x < 512; x += 128) { // clouds + waves in cobalt
    g.beginPath(); for (let k = 0; k < 4; k++) g.arc(x + 30 + k * 18, 90, 14, Math.PI, 0); g.stroke();
    g.beginPath(); for (let t = 0; t <= 1; t += 0.05) g.lineTo(x + t * 128, 170 + 14 * Math.sin(t * Math.PI * 4)); g.stroke();
    g.fillStyle = "#2f5fae"; g.beginPath(); g.arc(x + 96, 120, 10, 0, 7); g.fill();
  }
});

/** curved Chinese hip roof over [x0,x1] x [z0,z1] at eave height y0, ridge height y1, upturned corners */
export const roof = (b: Batch, cx: number, cz: number, w: number, d: number, y0: number, y1: number, mat: THREE.Material, over = 0.9, curl = 0.7) => {
  const hw = w / 2 + over, hd = d / 2 + over, ridge = Math.max(0, (w - d) / (2 * hw)) * 0.9;
  const NU = 28, NV = 18, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const u = (i / NU) * 2 - 1, v = (j / NV) * 2 - 1;
    const su = Math.max(0, (Math.abs(u) - ridge) / (1 - ridge)), s = Math.max(Math.abs(v), su);
    const y = y0 + (y1 - y0) * Math.pow(1 - s, 1.7) + curl * Math.pow(Math.max(0, Math.abs(u) - 0.75) / 0.25, 2) * Math.pow(Math.max(0, Math.abs(v) - 0.6) / 0.4, 2) + 0.18 * curl * Math.pow(s, 6);
    pos.push(cx + u * hw, y, cz + v * hd); uv.push((u * hw) / 0.9, (v * hd) / 0.9);
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b2 = a + 1, c = a + NU + 1, d2 = c + 1; idx.push(a, c, b2, b2, c, d2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  b.add(g, mat);
  // ridge + ridge-end flourishes
  const rl = Math.max(0.4, ridge * hw * 2);
  b.add(new THREE.CylinderGeometry(0.16, 0.16, rl, 10).rotateZ(Math.PI / 2).translate(cx, y1 + 0.12, cz), lam("ridge" + (mat as THREE.MeshLambertMaterial).color?.getHexString(), () => ({ color: "#3a3640" })));
  for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.22, 0.6, 8).rotateZ(s * 0.5).translate(cx + s * rl / 2, y1 + 0.42, cz), lam("ridgeEnd", () => ({ color: "#3a3640" })));
};
/** red-pillared hall on a base at y, facing +z */
export const hall = (b: Batch, cx: number, cz: number, w: number, d: number, y: number, h: number, roofMat: THREE.Material) => {
  const red = lam("pillarRed", () => ({ color: "#b8322e" })), wallM = lam("hallWallM", () => ({ map: hallWallTex() })), beam = lam("beamM", () => ({ map: beamTex() }));
  const zf = cz + d / 2, zb = cz - d / 2;
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.round(w / 2.2)) { b.add(new THREE.CylinderGeometry(0.22, 0.25, h, 14).translate(cx + x, y + h / 2, zf), red); b.add(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 14).translate(cx + x, y + 0.1, zf), lam("plinth", () => ({ color: "#d8d2c4" }))); }
  b.add(quad(V(cx - w / 2, y, zb + 0.8), V(cx + w / 2, y, zb + 0.8), V(cx + w / 2, y + h, zb + 0.8), V(cx - w / 2, y + h, zb + 0.8)), wallM);
  for (const s of [-1, 1]) b.add(boxGeo(V(cx + s * w / 2 - 0.15, y, zb), V(cx + s * w / 2 + 0.15, y + h, zf)), red);
  b.add(boxGeo(V(cx - w / 2 - 0.3, y + h - 0.55, zf - 0.2), V(cx + w / 2 + 0.3, y + h, zf + 0.2)), beam);
  b.add(boxGeo(V(cx - w / 2 - 0.4, y + h, zb - 0.4), V(cx + w / 2 + 0.4, y + h + 0.35, zf + 0.4)), lam("bracket", () => ({ color: "#2f6f8a" })));
  roof(b, cx, cz, w, d, y + h + 0.3, y + h + 0.3 + d * 0.42, roofMat, 1.3, 0.9);
};
/** village house facing +z (local), white plaster, dark timber, grey tile roof */
export const house = (b: Batch, cx: number, cz: number, w: number, d: number, h: number, yaw: number, si: number) => {
  const walls = ["#efe7d6", "#e6d8bf", "#f2ead8"][si % 3], timber = ["#3a2a20", "#4a3020", "#2f2420"][si % 3], door = ["#7a2a2a", "#2f5b46", "#5a3b2a"][si % 3];
  const g = new Batch();
  const front = lam(`hf${si % 3}`, () => ({ map: doorFrontTex(`hfT${si % 3}`, walls, timber, door) })), side = lam(`hs${si % 3}`, () => ({ map: plasterTex(`hsT${si % 3}`, walls, timber) }));
  g.add(quad(V(-w / 2, 0, d / 2), V(w / 2, 0, d / 2), V(w / 2, h, d / 2), V(-w / 2, h, d / 2)), front);
  g.add(quad(V(w / 2, 0, -d / 2), V(-w / 2, 0, -d / 2), V(-w / 2, h, -d / 2), V(w / 2, h, -d / 2)), side);
  g.add(quad(V(-w / 2, 0, -d / 2), V(-w / 2, 0, d / 2), V(-w / 2, h, d / 2), V(-w / 2, h, -d / 2)), side);
  g.add(quad(V(w / 2, 0, d / 2), V(w / 2, 0, -d / 2), V(w / 2, h, -d / 2), V(w / 2, h, d / 2)), side);
  roof(g, 0, 0, w, d, h, h + d * 0.4, lam("roofGrey", () => ({ map: tilesTex("tilesGrey", "#4f5560"), side: THREE.DoubleSide })), 0.7, 0.45);
  const m = new THREE.Matrix4().compose(V(cx, 0, cz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1));
  // merge into the caller's batch with the placement
  (g as unknown as { g: Map<THREE.Material, THREE.BufferGeometry[]> }).g.forEach((list, mat) => list.forEach((geo) => b.add(geo, mat, m)));
};
/** lantern (red silk + gold caps); returns the glow position */
export const lantern = (b: Batch, x: number, y: number, z: number, s = 1) => {
  b.add(new THREE.SphereGeometry(0.28 * s, 16, 12).scale(1, 1.15, 1).translate(x, y, z), lam("lanternRed", () => ({ color: "#d8322a" })));
  for (const dy of [-0.33, 0.33]) b.add(new THREE.CylinderGeometry(0.14 * s, 0.14 * s, 0.07 * s, 12).translate(x, y + dy * s, z), lam("lanternGold", () => ({ color: "#e8b23a" })));
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3 * s, 6).translate(x, y - 0.5 * s, z), lam("tassel", () => ({ color: "#e8b23a" })));
};
/** lathe-turned vessel */
export const lathe = (profile: [number, number][], seg = 32) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const POT_PROFILE: [number, number][] = [[0.0, 0], [0.16, 0], [0.19, 0.03], [0.24, 0.14], [0.26, 0.24], [0.24, 0.33], [0.19, 0.38], [0.2, 0.41], [0.23, 0.42]];
export const CLAY_PROFILE: [number, number][] = [[0.0, 0], [0.11, 0], [0.14, 0.05], [0.17, 0.2], [0.19, 0.22], [0.19, 0.25]];
export { V };
