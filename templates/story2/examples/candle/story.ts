// Timeline of "The Candle That Burned Forever": 26 shots timed to voice/words.json (62.0 s).
// Places: the castle THRONE HALL (origin: throne on a dais at the back, -z), the candle maker's WORKSHOP (+60 x) and the
// CUTAWAY void (-60 x: the giant candle sliced in half). Every cut is a whip pan (camera swings out of one shot and into
// the next, motion blur + whoosh) except the time-lapse jumps; every hold drifts, pushes or orbits: the camera never stops.
export const FPS = 30;
export const TOTAL = 1862;
export const D0 = 0;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- places + people ----------------
export const DAIS_Y = 0.6;                         // throne dais top; its front edge at z -8.2, two steps down to -7.6
export const THRONE: V3 = [0, DAIS_Y, -10.0];      // throne footprint centre (seat front at z -9.75, seat top y 1.1)
export const SEAT_Y = 1.1;
export const KING_SEAT: V3 = [0, DAIS_Y, -9.62];   // a king sitting: soles on the dais, card just in front of the seat
export const KING_S: V3 = [0.15, DAIS_Y, -8.75];   // the tyrant standing in front of his throne
export const OLD: V3 = [0.95, 0, -5.2];            // the old candle maker facing the throne
export const CORO: V3 = [1.75, DAIS_Y, -9.3];      // the coronation candle on its tall gold stand
export const CORO_TOP = DAIS_Y + 1.25 + 0.5;       // wick height (stand 1.25 + candle 0.5)
export const GIANT: V3 = [-2.5, 0, -7.2];          // where the giant candle stands (floor, left of the dais)
export const GIANT_H = 4.0, CART_H = 0.36, GIANT_TOP = CART_H + GIANT_H;
export const EXEC: V3 = [1.95, 0, -5.3];           // the executioner beside the old man
export const LINE_X = 3.3;                         // the wagons of wax queue along x = 3.3
export const OLD_LINE: V3 = [2.55, 0, -5.6];       // the old man at the head of the queue
export const HEAD_T: V3 = [0, 0, -5.9];
export const FEAST_X = 1.95;                      // feast: the long tables either side of the aisle            // feast: head table across the hall
export const KING_F: V3 = [0, 0, -6.65];           // feast: the tyrant behind the head table
export const SERVANT: V3 = [-1.35, 0, -6.6];       // measuring the candle
export const SHOP: V3 = [60, 0, 0];                // workshop origin
export const OLD_SHOP: V3 = [60.55, 0, -0.55];     // the old man at his bench
export const CUT: V3 = [-60, 0, 0];                // the cutaway candle

// ---------------- events (s) ----------------
export const T_ASK = 2.72, T_LAUGH = 4.86, T_RULE = 6.9, T_OUT = 10.68, T_OFF = 11.42, T_TYRANT = 12.38;
export const T_WAGONS = 14.9, T_EXCEPT = 17.8, T_GRIN = 18.28, T_DEAL = 19.36, T_HEAD = 20.0, T_SMILE = 21.78, T_Q = 24.24, T_CROWNED = 25.92;
export const T_NOBODY = 26.46, T_SHOULD = 27.7, T_MONTH = 28.22, T_ROLL = 29.08, T_BURN = 31.26, T_WEEK = 32.08, T_MON2 = 32.6, T_HALF = 33.18;
export const T_CREEPY = 34.04, T_NEVER = 35.04, T_INCH = 36.24, T_COCKY = 37.32, T_GN = 38.76, T_THEN = 40.06, T_FEAST = 42.72, T_VANISH = 43.46;
export const T_LAW = 44.48, T_TOOK = 45.52, T_NEVERB = 46.34, T_TIMER = 49.76, T_SHELL = 51.18, T_INSIDE = 53.02, T_CORE = 54.38, T_YEAR = 56.96;
export const T_SWORD = 57.68, T_ALL = 59.88, T_WAX = 60.98;
/** the giant candle being rolled up the hall: cart position along z */
export const cartZ = (t: number) => 7.5 + (GIANT[2] - 7.5) * smooth((t - 28.3) / 2.6);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
const S = (id: number, a: number, b: number, light: Light = "day", az = 70, el = 50): ShotDef => ({ id, a, b, light, sunAz: az, sunEl: el });
export const SHOTS: ShotDef[] = [
  S(1, 0, 82), S(2, 82, 146), S(3, 146, 192), S(4, 192, 320, "golden", 35, 14), S(5, 320, 359, "night"), S(6, 359, 447, "golden", 150, 30),
  S(7, 447, 548), S(8, 548, 600), S(9, 600, 640, "golden", 120, 25), S(10, 640, 727), S(11, 727, 794), S(12, 794, 846, "night"),
  S(13, 846, 930), S(14, 930, 962, "golden", 40, 20), S(15, 962, 981), S(16, 981, 1000, "night"), S(17, 1000, 1019, "golden", 30, 12),
  S(18, 1019, 1119, "night"), S(19, 1119, 1202, "night"), S(20, 1202, 1301, "golden", 60, 18), S(21, 1301, 1334, "night"), S(22, 1334, 1390, "night"),
  S(23, 1390, 1508, "golden", 40, 16), S(24, 1508, 1590, "night"), S(25, 1590, 1717, "night"), S(26, 1717, TOTAL),
];
export const placeOf = (id: number) => (id === 12 ? "shop" : id === 24 || id === 25 ? "cut" : "hall");
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 192;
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
/** head height of a standing adult card (scale 1) above its soles, and of a seated king */
export const HEAD_STAND = 1.45, HEAD_SIT = 1.36;
const head = (p: V3, y = HEAD_STAND): V3 => [p[0], p[1] + y, p[2]];

// 1 hook: over the old man's shoulder up at the tyrant pointing down from his dais
const S1 = (f: number) => { const u = glide(f / 90); return { pos: [1.95 - 0.5 * u, 1.55 + 0.15 * u, -1.9 - 0.9 * u] as V3, look: [0.25, 2.05, -8.9] as V3, fov: 44 - 4 * u, roll: 0.03 }; };
// 2 "one bucket of wax": push in on the old man lifting his little bucket
const S2 = (f: number) => dolly(add(OLD, [-0.55, 1.35, 2.0]), add(OLD, [0.05, 1.22, 0]), pushK(f, 82, 0.004, 0.012, 22), { fov: 40, roll: -0.04 });
// 3 the whole court laughs: a wide sideways crab across the hall
const S3 = (f: number) => { const u = f - 146; return { pos: [-3.4 + 0.04 * u, 2.6, 2.4 - 0.01 * u] as V3, look: [0.6, 1.4, -6.2] as V3, fov: 50, roll: 0.02 }; };
// 4 the law: start on the coronation flame, pull back to reveal the old king crowned beside it
const S4 = (f: number) => {
  const u = glide((f - 196) / 110), wick: V3 = [CORO[0], CORO_TOP + 0.05, CORO[2]];
  const P0 = add(wick, [0.28, 0.05, 0.62]), P1: V3 = [2.9, 2.35, -5.6], L1: V3 = [0.6, 1.85, -9.4];
  return { pos: lerp3(P0, P1, u), look: lerp3(wick, L1, u), fov: 38 + 6 * u, roll: 0.03 };
};
// 5 lights out, crown off: tight two-shot of the snuffed candle and the old king
const S5 = (f: number) => dolly([1.45, 2.0, -6.7], [0.5, 1.8, -9.45], pushK(f, 320, 0.006, 0.02, 14), { fov: 42, roll: -0.04 });
// 6 the new tyrant on the throne, low angle, slow push
const S6 = (f: number) => dolly([0.95, 1.25, -6.85], add(KING_SEAT, [0, HEAD_SIT - 0.1, 0]), pushK(f, 359, 0.005, 0.01, 30), { fov: 42, roll: 0.05 });
// 7 tracking down the queue of wagons, landing on the old man and his bucket
const S7 = (f: number) => { const u = glide((f - 447) / 98), z = 5.6 + (-2.7 - 5.6) * u; return { pos: [-0.05 + 0.3 * u, 1.8 - 0.15 * u, z] as V3, look: [LINE_X - 0.6 * u, 1.25, z - 2.7 - 0.3 * u] as V3, fov: 46, roll: -0.03 }; };
// 8 the king grins
const S8 = (f: number) => dolly([1.05, 2.15, -6.0], head(KING_S), pushK(f, 548, 0.005, 0.014, 20), { fov: 40, roll: 0.04 });
// 9 "so does your head": the executioner's axe looms, the old man gulps
const S9 = (f: number) => { const u = f - 600; return { pos: [1.2 + 0.006 * u, 1.5, -1.3 - 0.01 * u] as V3, look: [1.45, 1.65, -5.3] as V3, fov: 46, roll: -0.05 }; };
// 10 the old man smiles and asks
const S10 = (f: number) => dolly(add(OLD, [0.75, 1.45, 1.7]), add(OLD, [0, HEAD_STAND - 0.05, 0]), pushK(f, 640, 0.004, 0.01, 30), { fov: 40, roll: -0.03 });
// 11 "what minute exactly?": the king and court puzzled
const S11 = (f: number) => { const u = f - 727; return { pos: [-1.7 + 0.012 * u, 1.85, -4.3 - 0.008 * u] as V3, look: [0.1, 1.85, -8.75] as V3, fov: 46, roll: 0.03 }; };
// 12 the workshop at night: ominous push on the old man measuring his thin stick of wax
const S12 = (f: number) => dolly(add(OLD_SHOP, [-1.3, 1.75, 2.9]), add(OLD_SHOP, [0.15, 1.25, 0.3]), pushK(f, 794, 0.006, 0.016, 30), { fov: 40, roll: -0.05 });
// 13 the giant candle rolls up the hall (low tracking shot beside the cart)
const S13 = (f: number) => { const z = cartZ(f / FPS); return { pos: [0.15, 0.85, z + 3.6] as V3, look: [GIANT[0], 2.4, z - 0.4] as V3, fov: 50, roll: 0.03 }; };
// 14 "and it burned": the wick catches
const S14 = (f: number) => dolly([GIANT[0] + 1.25, GIANT_TOP + 0.25, GIANT[2] + 1.7], [GIANT[0], GIANT_TOP + 0.12, GIANT[2]], pushK(f, 930, 0.006, 0.02, 14), { fov: 40, roll: -0.04 });
// 15-17 time-lapse: one continuous orbit around the candle while day, night and dusk flash past
const TL = (f: number) => orbit([GIANT[0], 2.2, GIANT[2]], 5.2, 0.4, 0.95 + 0.012 * (f - 962), { fov: 48, roll: 0.02 });
// 18 the creepy part: the servant's gold rod against the candle, same mark every time
const S18 = (f: number) => dolly([GIANT[0] + 3.0, 1.5, GIANT[2] + 4.3], [GIANT[0] + 0.5, 2.5, GIANT[2]], pushK(f, 1019, 0.004, 0.012, 30), { fov: 52, roll: 0.05 });
// 19 the cocky king wishes it good night
const S19 = (f: number) => { const u = f - 1119; return { pos: [0.7 - 0.008 * u, 2.0, -3.3 - 0.006 * u] as V3, look: [-1.95, 1.95, -6.9] as V3, fov: 46, roll: -0.03 }; };
// 20 the feast: dolly up the aisle between the tables to the king raising his goblet
const S20 = (f: number) => { const u = glide((f - 1202) / 99); return { pos: [0.4, 2.3 - 0.3 * u, 5.0 - 6.2 * u] as V3, look: [0.0, 1.55, -6.6] as V3, fov: 48 - 6 * u, roll: 0.02 }; };
// 21 the flame vanishes
const S21 = (f: number) => dolly([GIANT[0] + 1.15, GIANT_TOP + 0.35, GIANT[2] + 1.6], [GIANT[0], GIANT_TOP, GIANT[2]], pushK(f, 1301, 0.006, 0.022, 14), { fov: 40, roll: 0.04 });
// 22 the guards take the crown
const S22 = (f: number) => dolly([0.5, 2.0, -2.7], add(KING_F, [0, HEAD_STAND + 0.05, 0]), pushK(f, 1334, 0.005, 0.016, 20), { fov: 42, roll: -0.04 });
// 23 the reveal: the old man was building a timer (hourglass up on "timer")
const S23 = (f: number) => { const u = f - 1390; return { pos: [OLD[0] + 1.3 - 0.006 * u, 1.6, OLD[2] + 2.3 - 0.007 * u] as V3, look: add(OLD, [0, 1.3, 0]), fov: 42, roll: 0.03 }; };
// 24-25 the cutaway: orbit the sliced candle, then dive toward the burning core
const S24 = (f: number) => orbit([CUT[0], 2.55, CUT[2]], 6.2 - 0.006 * (f - 1508), 0.9, -1.15 + 0.006 * (f - 1508), { fov: 46, roll: 0.03 });
const S25 = (f: number) => { const u = glide((f - 1590) / 127); return orbit([CUT[0], 2.3 - 1.0 * u, CUT[2]], 4.2 - 0.9 * u, 0.6 - 0.2 * u, -0.6 - 0.3 * u, { fov: 44, roll: -0.03 }); };
// 26 the end: the old man grins with his bucket, the dethroned tyrant sulking on the dais steps behind him; the
// final whip pan out matches the whip pan in on frame 0, so the loop reads as one more cut
const S26 = (f: number) => dolly(add(OLD, [1.6, 1.55, 2.7]), add(OLD, [-0.6, 1.2, -1.1]), pushK(f, 1717, 0.002, 0.006, 30), { fov: 44, roll: 0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1 }], 2: [{ f: 82, s: S2 }], 3: [{ f: 146, s: S3 }], 4: [{ f: 192, s: S4 }], 5: [{ f: 320, s: S5 }], 6: [{ f: 359, s: S6 }],
  7: [{ f: 447, s: S7 }], 8: [{ f: 548, s: S8 }], 9: [{ f: 600, s: S9 }], 10: [{ f: 640, s: S10 }], 11: [{ f: 727, s: S11 }], 12: [{ f: 794, s: S12 }],
  13: [{ f: 846, s: S13 }], 14: [{ f: 930, s: S14 }], 15: [{ f: 962, s: TL }], 16: [{ f: 981, s: TL }], 17: [{ f: 1000, s: TL }],
  18: [{ f: 1019, s: S18 }], 19: [{ f: 1119, s: S19 }], 20: [{ f: 1202, s: S20 }], 21: [{ f: 1301, s: S21 }], 22: [{ f: 1334, s: S22 }],
  23: [{ f: 1390, s: S23 }], 24: [{ f: 1508, s: S24 }], 25: [{ f: 1590, s: S25 }], 26: [{ f: 1717, s: S26 }],
};

// ---------------- whip pans on every cut ----------------
/** time-lapse jumps are hard light cuts on one continuous camera move (no whip) */
export const TIMELAPSE = [981, 1000];
export const WHIPS: number[] = SHOTS.slice(1).map((s) => s.a).filter((f) => f !== FLASH_AT && !TIMELAPSE.includes(f));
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

const KICKS: [number, number][] = [[T_LAUGH, 0.4], [T_OFF, 0.5], [T_HEAD, 0.7], [T_BURN, 0.5], [T_INCH, 0.5], [T_VANISH, 0.7], [T_TOOK, 0.6], [T_TIMER, 0.5], [T_YEAR, 0.6]];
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
const GT: V3 = [GIANT[0], GIANT_TOP, GIANT[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: () => head(KING_S) }, { f: 82, cInf: 13, focus: () => add(OLD, [0, 1.25, 0]) }, { f: 146, cInf: 3 },
  { f: 192, cInf: 16, focus: () => [CORO[0], CORO_TOP, CORO[2]] }, { f: 230, dur: 60, cInf: 7, focus: () => [0.6, 1.9, -9.4] },
  { f: 320, cInf: 10, focus: () => [1.2, 2.0, -9.4] }, { f: 359, cInf: 12, focus: () => add(KING_SEAT, [0, HEAD_SIT, 0]) },
  { f: 447, cInf: 6, focus: (f) => [LINE_X - 0.8, 1.4, 5.6 + (-2.7 - 5.6) * glide((f - 447) / 98) - 2.4] },
  { f: 548, cInf: 12, focus: () => head(KING_S) }, { f: 600, cInf: 8, focus: () => [1.6, 1.6, -5.8] }, { f: 640, cInf: 13, focus: () => head(OLD) },
  { f: 727, cInf: 8, focus: () => head(KING_S) }, { f: 794, cInf: 13, focus: () => add(OLD_SHOP, [0.1, 1.15, -0.2]) },
  { f: 846, cInf: 6, focus: (f) => [GIANT[0], 2.0, cartZ(f / FPS)] }, { f: 930, cInf: 15, focus: () => GT }, { f: 962, cInf: 4, focus: () => [GIANT[0], 2.2, GIANT[2]] },
  { f: 1019, cInf: 12, focus: () => add(GT, [0.35, -0.3, 0]) }, { f: 1119, cInf: 10, focus: () => [-1.4, 1.6, -6.9] },
  { f: 1202, cInf: 6, focus: () => head(KING_F) }, { f: 1301, cInf: 15, focus: () => GT }, { f: 1334, cInf: 12, focus: () => head(KING_F) },
  { f: 1390, cInf: 12, focus: () => add(OLD, [0, 1.35, 0]) }, { f: 1508, cInf: 3, focus: () => [CUT[0], 2.1, CUT[2]] }, { f: 1590, cInf: 9, focus: () => [CUT[0], 2.0, CUT[2]] },
  { f: 1717, cInf: 11, focus: () => add(OLD, [0, 1.3, 0]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
