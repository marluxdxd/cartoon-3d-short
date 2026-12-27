// Timeline of "The Polite Pickpocket": 24 shots timed to voice/words.json (59.3 s).
// Places: the cobbled MARKET STREET (origin; townhouses either side, stalls, gas lamps, a red post box), the thief's
// DEN (-60 x: desk, wallets, wax blocks, a wall of copied keys), a BEDROOM (+60 x: emptied, a note on the pillow) and
// a LOCK close-up set (-120 x). Every cut is a whip pan except the white flash; every hold drifts, pushes or orbits.
export const FPS = 30;
export const TOTAL = 1780;
export const D0 = 0;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- places + people ----------------
export const ROW_Z = 10;                           // house centres at z = -10 (fronts at -6) and +10 (fronts at +6)
export const HOUSE_X = [-22.2, -14.8, -7.4, 0, 7.4, 14.8, 22.2];
export const POSTBOX: V3 = [4.2, 0, -4.9];
export const TABLE: V3 = [-9.6, 0, 3.6];           // café table where a victim opens his returned wallet
export const VICTIM_T: V3 = [-9.6, 0, 2.7];        // ... standing behind it
export const NEWSBOY: V3 = [-5.6, 0.42, 4.75];      // on a crate
export const POLICE: V3[] = [[10.3, 0, 4.1], [11.25, 0, 4.55]];
export const THIEF_S: V3 = [2.0, 0, 0.2];          // the thief tipping his hat
export const DOOR_X = 7.4;                         // the homeowner's door (left row, front at z -6)
export const DEN: V3 = [-60, 0, 0];
export const DESK: V3 = [-60, 0, -1.2];            // desk top y 0.85, x -61.2..-58.8, z -1.6..-0.8
export const THIEF_D: V3 = [-60.1, 0, -2.15];      // the thief behind his desk
export const KEYWALL_Z = -3.45;
export const ROOM: V3 = [60, 0, 0];
export const BED: V3 = [60, 0, -1.4];              // bed centre; mattress top 0.6, pillow at z -2.3
export const PILLOW: V3 = [60, 0.72, -2.25];
export const OWNER: V3 = [61.05, 0, -0.35];
export const LOCK: V3 = [-120, 1.0, 0];            // keyhole centre on a door face at z 0
export const DESK_TOP = 0.85;

// ---------------- events (s) ----------------
export const T_LIFT = 1.0, T_MAILED = 3.0, T_MANNERS = 5.62, T_COIN = 6.76, T_RING = 7.6, T_LETTER = 8.5, T_NOTE = 10.78;
export const T_NEWS = 12.6, T_CALLED = 14.32, T_POLICE = 16.24, T_ARREST = 17.68, T_NICE = 18.68, T_SOON = 19.52, T_BEGGING = 23.64;
export const T_50 = 25.26, T_100 = 25.82, T_200 = 26.46, T_NOBODY = 27.32, T_WHY = 28.96, T_THEN = 31.92, T_EMPTIED = 34.48, T_ONCE = 34.92;
export const T_SMASHED = 35.84, T_BROKEN = 37.0, T_LOCK = 38.44, T_OPENED = 38.74, T_PILLOW = 40.66, T_TOLD = 42.52, T_NEVER = 43.76;
export const T_COINS = 44.48, T_KEYS = 45.54, T_ADDRESS = 47.14, T_KEY = 48.04, T_PRESS = 48.48, T_WAX = 49.2, T_COPY = 49.82, T_POST = 50.46;
export const T_DINNER = 51.3, T_NOTHING = 52.0, T_LOCKS = 53.62, T_TWOH = 54.14, T_CLEANED = 55.34, T_STOLE = 57.38, T_DAY = 58.72;

// ---------------- movers ----------------
/** shot 1 / the end: the thief walks +x, the victim -x, they brush past each other at t0 (x 0) */
export const thiefX = (t: number, t0: number) => 1.3 * (t - t0);
export const victimX = (t: number, t0: number) => -1.25 * (t - t0);
/** shot 7: the thief strolling through the cheering market */
export const strollX = (t: number) => -5.5 + 1.0 * (t - 14.28);
/** shot 9: three rich ladies strolling -x with their purses wide open, the thief tiptoeing behind */
export const ladyX = (t: number, k: number) => 5.2 + 1.15 * k - 0.85 * (t - 19.52);
export const LADY_Z = [-1.2, -1.75, -1.15];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night" | "moon";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number; fog?: [number, number] };
const S = (id: number, a: number, b: number, light: Light = "day", az = 70, el = 50, fog?: [number, number]): ShotDef => ({ id, a, b, light, sunAz: az, sunEl: el, fog });
export const SHOTS: ShotDef[] = [
  S(1, 0, 62), S(2, 62, 141, "golden", 30, 12), S(3, 141, 199), S(4, 199, 303), S(5, 303, 376), S(6, 376, 428), S(7, 428, 487), S(8, 487, 586),
  S(9, 586, 758, "golden", 40, 14), S(10, 758, 817, "night"), S(11, 817, 869, "night"), S(12, 869, 958),
  S(13, 958, 1070, "moon", 150, 35, [1, 22]), S(14, 1070, 1135, "moon", 150, 35, [0.5, 16]), S(15, 1135, 1204, "moon", 120, 30), S(16, 1204, 1276, "night"),
  S(17, 1276, 1309, "night"), S(18, 1309, 1384, "night"), S(19, 1384, 1450, "night"), S(20, 1450, 1510, "night"),
  S(21, 1510, 1560, "golden", 4, 8), S(22, 1560, 1624, "golden", 40, 14), S(23, 1624, 1716, "night"), S(24, 1716, TOTAL),
];
export const placeOf = (id: number) => ([10, 11, 18, 19, 20, 23].includes(id) ? "den" : id === 16 || id === 17 ? "room" : id === 15 ? "lock" : "street");
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 141;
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
export const HEAD = 1.45;
const head = (p: V3, y = HEAD): V3 => [p[0], p[1] + y, p[2]];
const T = (f: number) => f / FPS;

// 1 the lift: tracking the thief as he brushes past a gentleman and palms his wallet
const lift = (t0: number) => (f: number) => { const t = T(f), x = thiefX(t, t0); return { pos: [x + 0.9, 1.55, 3.4] as V3, look: [x + 0.2, 1.3, -0.15] as V3, fov: 44, roll: 0.03 }; };
const S1 = lift(T_LIFT);
// 2 golden evening: the thief posts the wallet home (orbit round the post box)
const S2 = (f: number) => orbit(add(POSTBOX, [-0.5, 1.3, 0.3]), 3.3, 0.25, 0.55 + 0.006 * (f - 62), { fov: 42, roll: -0.03 });
// 3 "this thief had manners": push in as he tips his hat
const S3 = (f: number) => dolly(add(THIEF_S, [0.5, 1.5, 2.2]), head(THIEF_S, 1.5), pushK(f, 141, 0.005, 0.014, 25), { fov: 40, roll: 0.04 });
// 4 the returned wallet on the café table: coin, ring, love letter pop out
const S4 = (f: number) => { const a = -0.35 + 0.006 * (f - 199); return orbit(add(TABLE, [0, 0.86, 0]), 1.25, 0.42, a, { fov: 38, roll: 0.03 }); };
// 5 the tiny note: the gentleman reads it, baffled
const S5 = (f: number) => dolly(add(VICTIM_T, [-0.8, 1.55, 1.75]), add(VICTIM_T, [0.1, 1.4, 0]), pushK(f, 303, 0.005, 0.012, 25), { fov: 40, roll: -0.04 });
// 6 the newsboy on his crate, papers flying
const S6 = (f: number) => { const u = f - 376; return { pos: [-4.8 + 0.008 * u, 1.75, 2.35 - 0.004 * u] as V3, look: add(NEWSBOY, [0, 1.2, 0]), fov: 44, roll: 0.05 }; };
// 7 "the Polite Pickpocket": backing away in front of the thief as the market cheers him
const S7 = (f: number) => { const x = strollX(T(f)); return { pos: [x + 2.7, 1.65, 1.3] as V3, look: [x, 1.45, 0] as V3, fov: 44, roll: -0.03 }; };
// 8 the police laugh
const S8 = (f: number) => dolly([9.3, 1.6, 0.8], [10.8, 1.5, 4.3], pushK(f, 487, 0.004, 0.012, 30), { fov: 42, roll: 0.04 });
// 9 rich ladies with purses wide open, the thief tiptoeing behind (side tracking)
const S9 = (f: number) => { const x = ladyX(T(f), 1); return { pos: [x - 0.6, 1.5, 2.6] as V3, look: [x + 0.6, 1.15, -1.4] as V3, fov: 46, roll: 0.03 }; };
// 10 the pile of wallets grows (fifty, a hundred, two hundred)
const S10 = (f: number) => dolly(add(DESK, [0.95, 1.55, 1.75]), add(DESK, [-0.2, 0.95, -0.1]), pushK(f, 758, 0.004, 0.01, 25), { fov: 42, roll: -0.03 });
// 11 "nobody asked the obvious question": ominous push on the thief's grin
const S11 = (f: number) => dolly(add(THIEF_D, [0.75, 1.5, 1.6]), head(THIEF_D), pushK(f, 817, 0.007, 0.016, 30), { fov: 40, roll: 0.05 });
// 12 "why would a thief...?": the puzzled market (slow crane)
const S12 = (f: number) => { const u = f - 869; return { pos: [-2.4 + 0.012 * u, 2.7 - 0.004 * u, 3.3] as V3, look: [1.0, 1.35, -2.2] as V3, fov: 48, roll: -0.02 }; };
// 13 the foggy night: craning down the street of open doors
// moon reveal (drama kit): open on the moon over the rooftops, tilt + crane down onto the sleeping street
const S13 = (f: number) => { const u = glide((f - 958) / 112), v = glide(Math.min(1, Math.max(0, (f - 974) / 62))); return { pos: lerp3([-9, 4.2, 3.6], [-3.2, 2.4, 2.4], u), look: lerp3([1, 13, -12], [3.5, 1.5, -6.2], v), fov: 50, roll: 0.03 }; };
// 14 no smashed windows, no broken doors: glide along the facades
const S14 = (f: number) => { const u = f - 1070; return { pos: [5.6 + 0.03 * u, 1.75, -1.2] as V3, look: [8.4 + 0.03 * u, 1.25, -5.6] as V3, fov: 50, roll: -0.03 }; };
// 15 macro: the lock opens with its own key
const S15 = (f: number) => dolly(add(LOCK, [0.5, 0.12, 0.85]), add(LOCK, [0.0, -0.02, 0.06]), pushK(f, 1135, 0.004, 0.016, 20), { fov: 38, roll: 0.05 });
// 16 the emptied bedroom, the owner and the note on the pillow
const S16 = (f: number) => { const u = f - 1204; return { pos: [62.1 - 0.01 * u, 1.8, 2.65 - 0.006 * u] as V3, look: [60.6, 1.05, -1.1] as V3, fov: 48, roll: 0.03 }; };
// 17 "Told you to hold on tighter": the note, tight
const S17 = (f: number) => dolly(add(PILLOW, [0.32, 0.42, 0.62]), add(PILLOW, [0, 0.05, 0.05]), pushK(f, 1276, 0.006, 0.02, 14), { fov: 38, roll: -0.05 });
// 18 he never wanted the coins: the thief flicks coins away and holds up a key
const S18 = (f: number) => dolly(add(THIEF_D, [0.75, 1.55, 1.6]), head(THIEF_D, 1.3), pushK(f, 1309, 0.005, 0.014, 25), { fov: 42, roll: -0.04 });
// 19 the open wallet: an address card and a house key
const S19 = (f: number) => dolly(add(DESK, [0.35, DESK_TOP + 0.55, 0.75]), add(DESK, [0.15, DESK_TOP + 0.02, 0.05]), pushK(f, 1384, 0.005, 0.012, 25), { fov: 38, roll: 0.04 });
// 20 the key pressed into wax, then filed into a copy
const S20 = (f: number) => dolly(add(DESK, [-0.3, DESK_TOP + 0.26, 0.5]), add(DESK, [-0.45, DESK_TOP + 0.05, 0.05]), pushK(f, 1450, 0.004, 0.012, 20), { fov: 36, roll: -0.04 });
// 21 posting the wallet home before dinner (low angle at the post box)
const S21 = (f: number) => dolly(add(POSTBOX, [1.3, 0.75, 2.2]), add(POSTBOX, [-0.25, 1.35, 0]), pushK(f, 1510, 0.005, 0.012, 20), { fov: 44, roll: 0.04 });
// 22 nobody changed their locks: the homeowner locks up happily, the thief across the street tips his hat
const S22 = (f: number) => { const u = f - 1560; return { pos: [DOOR_X + 2.5 - 0.008 * u, 1.85, 3.4 - 0.01 * u] as V3, look: [DOOR_X + 0.75, 1.35, -5.2] as V3, fov: 36, roll: -0.03 }; };
// 23 two hundred keys: start on one key, pull back to the whole wall and the thief
const S23 = (f: number) => { const u = glide((f - 1624) / 90); return { pos: lerp3([-59.7, 1.75, KEYWALL_Z + 0.45], [-58.4, 1.75, 1.6], u), look: lerp3([-59.8, 1.72, KEYWALL_Z], [-60.1, 1.5, -2.6], u), fov: 40 + 8 * u, roll: 0.03 * u }; };
// 24 the next wallet: same lift as the hook (loops)
const S24 = lift(T_STOLE);

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 62, s: S2 }], 3: [{ f: 141, s: S3 }], 4: [{ f: 199, s: S4 }], 5: [{ f: 303, s: S5 }], 6: [{ f: 376, s: S6 }],
  7: [{ f: 428, s: S7 }], 8: [{ f: 487, s: S8 }], 9: [{ f: 586, s: S9 }], 10: [{ f: 758, s: S10 }], 11: [{ f: 817, s: S11 }], 12: [{ f: 869, s: S12 }],
  13: [{ f: 958, s: S13 }], 14: [{ f: 1070, s: S14 }], 15: [{ f: 1135, s: S15 }], 16: [{ f: 1204, s: S16 }], 17: [{ f: 1276, s: S17 }], 18: [{ f: 1309, s: S18 }],
  19: [{ f: 1384, s: S19 }], 20: [{ f: 1450, s: S20 }], 21: [{ f: 1510, s: S21 }], 22: [{ f: 1560, s: S22 }], 23: [{ f: 1624, s: S23 }], 24: [{ f: 1716, s: S24 }],
};

// ---------------- whip pans on every cut ----------------
export const WHIPS: number[] = SHOTS.slice(1).map((s) => s.a).filter((f) => f !== FLASH_AT);
const OUT = 5, IN = 7, SWING = 0.95;
export const whipAt = (f: number) => {
  // loop seam: swing out over the last 5 frames, swing in over the first 7 (same direction, so it reads as one whip)
  if (f >= TOTAL - OUT) { const u = (f - (TOTAL - OUT) + 1) / OUT; return SWING * u * u; }
  if (f < IN) { const u = f / IN; return -SWING * (1 - u) * (1 - u) * (1 - u * 0.3); }
  for (let i = 0; i < WHIPS.length; i++) {
    const c = WHIPS[i], dir = i % 2 ? 1 : -1;
    if (f >= c - OUT && f < c) { const u = (f - (c - OUT) + 1) / OUT; return dir * SWING * u * u; }
    if (f >= c && f < c + IN) { const u = (f - c) / IN; return -dir * SWING * (1 - u) * (1 - u) * (1 - u * 0.3); }
  }
  return 0;
};
/** css blur strength (px at 1080 wide) from the swing speed */
export const blurAt = (f: number) => Math.min(9, Math.abs(whipAt(f + 0.5) - whipAt(f - 0.5)) * 34);

const KICKS: [number, number][] = [[T_LIFT, 0.4], [T_NOTE, 0.3], [T_NICE, 0.4], [T_200, 0.4], [T_ONCE, 0.6], [T_OPENED, 0.5], [T_TOLD, 0.7], [T_KEYS, 0.5], [T_PRESS + 0.36, 0.4], [T_STOLE + 0.05, 0.4]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c0 = run(CAMS[id], f), w = whipAt(f), a = kickAt(f / FPS);
  let c = c0;
  if (w) { const dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2], cs = Math.cos(w), sn = Math.sin(w); c = { ...c, look: [c.pos[0] + dx * cs - dz * sn, c.look[1], c.pos[2] + dx * sn + dz * cs], roll: c.roll + w * 0.08 }; }
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 9, focus: (f) => [thiefX(T(f), T_LIFT) + 0.2, 1.3, -0.1] }, { f: 62, cInf: 9, focus: () => add(POSTBOX, [-0.5, 1.3, 0.3]) },
  { f: 141, cInf: 12, focus: () => head(THIEF_S) }, { f: 199, cInf: 15, focus: () => add(TABLE, [0, 0.86, 0]) }, { f: 303, cInf: 12, focus: () => head(VICTIM_T) },
  { f: 376, cInf: 9, focus: () => add(NEWSBOY, [0, 1.5, 0]) }, { f: 428, cInf: 8, focus: (f) => [strollX(T(f)), 1.5, 0] }, { f: 487, cInf: 10, focus: () => [10.8, 1.55, 4.3] },
  { f: 586, cInf: 8, focus: (f) => [ladyX(T(f), 1), 1.2, -1.7] }, { f: 758, cInf: 12, focus: () => add(DESK, [-0.2, 0.95, -0.1]) }, { f: 817, cInf: 13, focus: () => head(THIEF_D) },
  { f: 869, cInf: 3 }, { f: 958, cInf: 2 }, { f: 1070, cInf: 6, focus: (f) => [4.6 + 0.035 * (f - 1070), 1.55, -6.0] }, { f: 1135, cInf: 16, focus: () => LOCK },
  { f: 1204, cInf: 9, focus: () => [60.6, 1.0, -1.6] }, { f: 1276, cInf: 16, focus: () => PILLOW }, { f: 1309, cInf: 12, focus: () => head(THIEF_D, 1.3) },
  { f: 1384, cInf: 16, focus: () => add(DESK, [0.15, DESK_TOP, 0.05]) }, { f: 1450, cInf: 16, focus: () => add(DESK, [-0.45, DESK_TOP, 0.05]) },
  { f: 1510, cInf: 10, focus: () => add(POSTBOX, [-0.25, 1.35, 0]) }, { f: 1560, cInf: 7, focus: () => [DOOR_X, 1.4, -5.4] },
  { f: 1624, cInf: 14, focus: () => [-59.8, 1.72, KEYWALL_Z] }, { f: 1650, dur: 50, cInf: 6, focus: () => [-60.1, 1.5, -2.4] }, { f: 1716, cInf: 9, focus: (f) => [thiefX(T(f), T_STOLE) + 0.2, 1.3, -0.1] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
