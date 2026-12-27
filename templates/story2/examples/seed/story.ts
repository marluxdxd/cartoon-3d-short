// Timeline of "The Empty Pot" (the boiled-seed test): 22 shots timed to voice/words.json (57.7 s).
// Places: PALACE courtyard + hall (origin), the VILLAGE (+70 x: the boy's yard, the neighbour's yard, a market street),
// the palace KITCHEN (-60 x: the seeds being boiled). Every cut is a whip pan (camera swings out of one shot and into
// the next, with a short motion blur + whoosh); every hold drifts, pushes or orbits: the camera never stops.
export const FPS = 30;
export const TOTAL = 1735;
export const D0 = 0;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---------------- places + people ----------------
export const EMP1: V3 = [-0.55, 0, -2.65];       // emperor handing out seeds behind a small table
export const TABLE: V3 = [0, 0, -2.05];
export const KID1: V3 = [0.62, 0, -1.3];
export const THRONE: V3 = [0, 1.6, -8.7];         // throne on the hall terrace
export const EMP_T: V3 = [0, 1.85, -8.27];       // emperor sitting on it: soles on the dais, card just in front of the seat
export const EMP_A: V3 = [0, 1.6, -6.3];         // emperor at the top of the stairs (announcing)
export const E0: V3 = [-0.75, 1.6, -7.35];        // hook: emperor beside the throne, before the crane-out over the crowd
export const HANDS: V3 = [2.2, 1.02, 5.95];       // hook: a kid's cupped hands catching the seed (camera just behind)
export const T_TOSS = 1.85, T_CATCH = 3.72;
export const VIL: V3 = [70, 0, 0];
export const BOY: V3 = [66.1, 0, 1.45];
export const POT: V3 = [66.85, 0.52, 0.85];      // the fancy pot on its stool
export const FENCE_X = 70.6;
export const RIV_Y: V3 = [71.35, 0, 0.75];       // the neighbour leaning on the fence
export const DOOR: V3 = [74.4, 0, -3.95];        // the neighbour's front door (blocked by the bush)
export const BUSH: V3 = [74.4, 0, -2.75];
export const BOY_BACK: V3 = [1.45, 0, 13.3];     // the boy hiding at the very back of the courtyard
export const KIT: V3 = [-60, 0, 0];
export const CAULDRON: V3 = [-60, 0, -1.2];

// ---------------- events (s) ----------------
export const T_SEED = 0.55, T_RULE = 7.76, T_POT = 13.16, T_SOIL = 14.0, T_WATER = 15.36, T_TALK = 16.74;
export const T_MONTH = 18.24, T_THREE = 19.3, T_SIX = 20.74, T_BUSH = 24.02, T_SMIRK = 27.6, T_LOVELY = 28.3;
export const T_DAY = 29.4, T_PACKED = 30.98, T_HIDE = 34.04, T_MARCH = 39.46, T_STOP = 41.9, T_LAUGH = 44.26;
export const T_UNTIL = 45.4, T_BOILED = 47.76, T_SILENT = 49.68, T_LIE = 51.46, T_HONEST = 53.3, T_CROWN = 54.68, T_DEAD = 56.46;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
const S = (id: number, a: number, b: number, light: Light = "day", az = 70, el = 50): ShotDef => ({ id, a, b, light, sunAz: az, sunEl: el });
export const SHOTS: ShotDef[] = [
  S(1, 0, 103), S(2, 103, 130, "golden", 25, 14), S(3, 130, 233, "golden", 20, 12), S(4, 233, 338), S(5, 338, 394), S(6, 394, 458), S(7, 458, 492, "golden", 30, 10),
  S(8, 492, 542, "night"), S(9, 542, 579, "golden", 40, 14), S(10, 579, 621, "day", 70, 30), S(11, 621, 672), S(12, 672, 797), S(13, 797, 871),
  S(14, 871, 921), S(15, 921, 1012), S(16, 1012, 1173), S(17, 1173, 1254), S(18, 1254, 1303), S(19, 1303, 1362), S(20, 1362, 1398),
  S(21, 1398, 1469, "night"), S(22, 1469, 1585, "day", 90, 40), S(23, 1585, TOTAL, "golden", 30, 16),
];
export const placeOf = (id: number) => (id >= 5 && id <= 13 ? "village" : id === 21 ? "kitchen" : "palace");
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 130;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const orbit = (c: V3, r: number, h: number, a: number, rest: Partial<Cam> = {}): Shot => ({ pos: [c[0] + r * Math.sin(a), c[1] + h, c[2] + r * Math.cos(a)], look: c, ...rest });
const head = (p: V3, y = 1.55): V3 => [p[0], p[1] + y, p[2]];
// emperor's march down the aisle (also used by cast.ts)
export const empWalk = (t: number): V3 => { const u = smooth((t - 39.0) / 2.95); return [0.25 * u, 0, 0.6 + (12.15 - 0.6) * u]; };

// the reference's opening: close on the emperor beside his throne, then one long crane back and up over the balustrade
// until the whole courtyard of kids (seen from behind) fills the frame, seeds arcing out over them
const S1 = (f: number) => {
  const u = glide((f - 14) / 86), uy = 1 - (1 - u) ** 1.8, P0 = add(E0, [0.6, 1.3, 2.3]), P1: V3 = [0.9, 7.4, 9.6];
  const k = 1 - 0.06 * smooth(f / 14);
  const pos: V3 = [P0[0] + (P1[0] - P0[0]) * u, P0[1] + (P1[1] - P0[1]) * uy, P0[2] + (P1[2] - P0[2]) * u];
  const L0 = add(E0, [0, 1.43, 0]), L1: V3 = [-0.2, 1.6, -4.2];
  const look: V3 = [L0[0] + (L1[0] - L0[0]) * u, L0[1] + (L1[1] - L0[1]) * u, L0[2] + (L1[2] - L0[2]) * u];
  const p2: V3 = [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k];
  return { pos: p2, look: [look[0], look[1] - 0.12 * (1 - u), look[2]] as V3, fov: 40 + 12 * u, roll: 0.03 - 0.05 * u };
};
// "a single seed": a kid's cupped hands in close-up, the courtyard a blur of colour behind
const S2 = (f: number) => dolly(add(HANDS, [0.1, 0.36, 0.86]), add(HANDS, [0, 0.02, 0]), pushK(f, 103, 0.004, 0.012, 20), { fov: 40, roll: -0.04 });
const S3 = (f: number) => dolly(add(EMP_T, [0.9, 1.15, 3.1]), head(EMP_T, 1.12), pushK(f, 130, 0.004, 0.01, 30), { fov: 38, roll: 0.03 });
const S4 = (f: number) => { const a = -0.55 + 0.004 * (f - 233); return { pos: [7.5 * Math.sin(a), 3.0, 6.2 + 7.5 * Math.cos(a)] as V3, look: add(EMP_A, [0, 1.1, 0]), fov: 46, roll: 0.03 }; };
const S5 = (f: number) => dolly(add(BOY, [1.6, 1.6, 3.6]), add(BOY, [0.35, 1.2, 0]), pushK(f, 338, 0.005, 0.012, 20), { fov: 42, roll: -0.04 });
const S6 = (f: number) => { const a = 0.45 + 0.01 * (f - 394); return orbit(add(POT, [-0.35, 0.45, 0.25]), 2.7 - 0.004 * (f - 394), 0.35, a, { fov: 40, roll: 0.03 }); };
const S7 = (f: number) => dolly(add(BOY, [-1.2, 1.4, 2.6]), add(BOY, [0.4, 1.0, -0.2]), pushK(f, 458, 0.006), { fov: 42, roll: 0.04 });
const S8 = (f: number) => dolly(add(POT, [0.4, 0.75, 2.2]), add(POT, [-0.35, 0.55, 0]), pushK(f, 492, 0.006, 0.012, 20), { fov: 40, roll: -0.04 });
const seasonOrbit = (f0: number, a0: number) => (f: number) => orbit(add(POT, [-0.3, 0.35, 0.2]), 2.5 - 0.006 * (f - f0), 0.45, a0 + 0.012 * (f - f0), { fov: 40, roll: 0.03 });
const S12a = (f: number) => { const u = f - 672; return { pos: [69.6 + 0.03 * u, 2.4, 7.2 - 0.01 * u] as V3, look: [73.6 + 0.01 * u, 1.6, -2.6] as V3, fov: 48, roll: 0.02 }; };
const S12b = (f: number) => dolly(add(BUSH, [1.6, 0.7, 5.2]), add(BUSH, [0, 2.0, 0]), pushK(f, 735, 0.004, 0.008, 25), { fov: 46, roll: -0.03 });
const S13 = (f: number) => { const u = f - 797; return { pos: [68.0 + 0.006 * u, 1.3, 2.7 - 0.008 * u] as V3, look: [RIV_Y[0] - 0.1, 1.05, RIV_Y[2]] as V3, fov: 42, roll: 0.03 }; };
const S14 = (f: number) => { const u = f - 871; return { pos: [-2.4 + 0.02 * u, 3.0 + 0.02 * u, 27.8 - 0.03 * u] as V3, look: [0.3, 0.9, 15.5] as V3, fov: 50, roll: -0.03 }; };
const S15 = (f: number) => { const u = f - 921; return { pos: [-7 + 0.04 * u, 6.2 + 0.03 * u, 14.6 - 0.02 * u] as V3, look: [0, 1.0, 6 - 0.01 * u] as V3, fov: 50, roll: 0.02 }; };
const S16 = (f: number) => dolly(add(BOY_BACK, [-0.6, 1.5, 2.6]), head(BOY_BACK, 1.15), pushK(f, 1012, 0.004, 0.01, 30), { fov: 40, roll: -0.04 });
const S17 = (f: number) => { const e = empWalk(f / FPS); return { pos: [e[0] - 0.35, 1.8, e[2] + 2.3] as V3, look: [e[0], 1.35, e[2]] as V3, fov: 46, roll: 0.03 }; };
const S18 = (f: number) => dolly([BOY_BACK[0] + 2.6, 1.55, BOY_BACK[2] + 1.6], [BOY_BACK[0] - 0.7, 1.3, BOY_BACK[2] - 0.6], pushK(f, 1254, 0.004, 0.012, 22), { fov: 42, roll: -0.04 });
const S19 = (f: number) => { const u = f - 1303; return { pos: [7.5 - 0.04 * u, 4.2, 16.5 - 0.02 * u] as V3, look: [-0.5, 1.0, 8.0] as V3, fov: 50, roll: 0.03 }; };
const S20 = (f: number) => dolly([BOY_BACK[0] - 1.4, 1.6, BOY_BACK[2] + 2.3], [0.3, 1.75, 12.15], pushK(f, 1362, 0.005, 0.012, 20), { fov: 40, roll: 0.04 });
const S21 = (f: number) => { const a = -0.4 + 0.01 * (f - 1398); return orbit(add(CAULDRON, [0, 1.15, 0]), 2.6 - 0.006 * (f - 1398), 1.15, a, { fov: 42, roll: -0.03 }); };
const S22 = (f: number) => { const u = f - 1469; return { pos: [-1.4 + 0.012 * u, 1.75, 16.6 - 0.02 * u] as V3, look: [0.6, 1.2, 9.5] as V3, fov: 46, roll: -0.02 }; };
const S23a = (f: number) => dolly([BOY_BACK[0] + 1.7, 1.55, BOY_BACK[2] + 2.4], [BOY_BACK[0] - 0.4, 1.5, BOY_BACK[2]], pushK(f, 1585, 0.004, 0.01, 25), { fov: 42, roll: 0.03 });
const S23b = (f: number) => dolly([BOY_BACK[0] + 0.3, 1.7, BOY_BACK[2] + 1.3], [BOY_BACK[0], 0.92, BOY_BACK[2] + 0.2], pushK(f, 1668, 0.006), { fov: 36, roll: -0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 103, s: S2 }], 3: [{ f: 130, s: S3 }], 4: [{ f: 233, s: S4 }], 5: [{ f: 338, s: S5 }], 6: [{ f: 394, s: S6 }],
  7: [{ f: 458, s: S7 }], 8: [{ f: 492, s: S8 }], 9: [{ f: 542, s: seasonOrbit(542, 0.4) }], 10: [{ f: 579, s: seasonOrbit(579, 1.6) }], 11: [{ f: 621, s: seasonOrbit(621, -0.9) }],
  12: [{ f: 672, s: S12a }, { f: 735, dur: 30, s: S12b }], 13: [{ f: 797, s: S13 }], 14: [{ f: 871, s: S14 }], 15: [{ f: 921, s: S15 }],
  16: [{ f: 1012, s: S16 }], 17: [{ f: 1173, s: S17 }], 18: [{ f: 1254, s: S18 }], 19: [{ f: 1303, s: S19 }], 20: [{ f: 1362, s: S20 }],
  21: [{ f: 1398, s: S21 }], 22: [{ f: 1469, s: S22 }], 23: [{ f: 1585, s: S23a }, { f: 1668, dur: 30, s: S23b }],
};

// ---------------- whip pans on every cut ----------------
/** cut frames between shots; the camera swings out (5 f) and in (6 f) around its own position */
export const WHIPS: number[] = SHOTS.slice(1).map((s) => s.a).filter((f) => f !== FLASH_AT);
const OUT = 5, IN = 7, SWING = 0.95;
export const whipAt = (f: number) => {
  for (let i = 0; i < WHIPS.length; i++) {
    const c = WHIPS[i], dir = i % 2 ? 1 : -1;
    if (f >= c - OUT && f < c) { const u = (f - (c - OUT) + 1) / OUT; return dir * SWING * u * u; }
    if (f >= c && f < c + IN) { const u = (f - c) / IN; return -dir * SWING * (1 - u) * (1 - u) * (1 - u * 0.3); }
  }
  return 0;
};
/** css blur strength (px at 1080 wide) from the swing speed */
export const blurAt = (f: number) => Math.min(9, Math.abs(whipAt(f + 0.5) - whipAt(f - 0.5)) * 34);

const KICKS: [number, number][] = [[T_CATCH, 0.3], [T_LOVELY, 0.4], [T_STOP, 0.6], [T_LAUGH, 0.5], [T_BOILED, 0.8], [T_CROWN, 0.6]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c0 = run(CAMS[id], f), w = whipAt(f), a = kickAt(f / FPS);
  let c = c0;
  if (w) { // swing the look target around the camera (yaw)
    const dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2], cs = Math.cos(w), sn = Math.sin(w);
    c = { ...c, look: [c.pos[0] + dx * cs - dz * sn, c.look[1], c.pos[2] + dx * sn + dz * cs], roll: c.roll + w * 0.08 };
  }
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 13, focus: () => add(E0, [0, 1.43, 0]) }, { f: 22, dur: 60, cInf: 2, focus: () => add(E0, [0, 1.43, 0]) }, { f: 103, cInf: 16, focus: () => HANDS }, { f: 130, cInf: 12, focus: () => head(EMP_T, 1.22) }, { f: 233, cInf: 4 },
  { f: 338, cInf: 10, focus: () => head(BOY, 1.2) }, { f: 394, cInf: 14, focus: () => POT }, { f: 458, cInf: 8 }, { f: 492, cInf: 10, focus: () => POT },
  { f: 542, cInf: 14, focus: () => POT }, { f: 672, cInf: 3 }, { f: 735, dur: 25, cInf: 8 }, { f: 797, cInf: 10, focus: () => [FENCE_X, 1.4, 0.9] },
  { f: 871, cInf: 0 }, { f: 1012, cInf: 12, focus: () => head(BOY_BACK, 1.15) }, { f: 1173, cInf: 6, focus: (f) => head(empWalk(f / FPS), 1.6) },
  { f: 1254, cInf: 10, focus: () => [BOY_BACK[0] - 0.4, 1.4, BOY_BACK[2] - 0.4] }, { f: 1303, cInf: 2 }, { f: 1362, cInf: 10, focus: () => [0.3, 1.75, 12.15] },
  { f: 1398, cInf: 10, focus: () => add(CAULDRON, [0, 1.0, 0]) }, { f: 1469, cInf: 4 }, { f: 1585, cInf: 10, focus: () => head(BOY_BACK, 1.2) }, { f: 1668, cInf: 14, focus: () => add(BOY_BACK, [0.45, 0.9, 0.25]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
