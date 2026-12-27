// Camera vocabulary measured from the dramatic-lighting reference channel (studied 2026-12-02, see the skill's
// references/DRAMA_NOTES.md). Every helper is a pure function of the frame number and returns the shot shape
// story.ts uses ({ pos, look, fov, roll }), so it drops straight into a CAMS key: `s: (f) => orbitPush(f, 199, ...)`.
// None of them ever stops: every move keeps a slow creep after it lands (the "never static" rule).
type V3 = [number, number, number];
export type CamShot = { pos: V3; look: V3; fov: number; roll: number; focus?: number };

const c01 = (x: number) => Math.min(1, Math.max(0, x));
/** smootherstep (same curve as story.ts glide) */
export const ease = (u: number) => { const x = c01(u); return x * x * x * (x * (6 * x - 15) + 10); };
/** ease in only (accelerating start, for whoosh-out moves) */
export const easeIn = (u: number) => { const x = c01(u); return x * x * x; };
/** ease out only (fast start, soft landing: rush-ins, arrivals) */
export const easeOut = (u: number) => 1 - (1 - c01(u)) ** 3;
const L = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const D = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const DEG = Math.PI / 180;

/** HERO ORBIT + PUSH. The reference's signature move: ~25 deg of orbit per 2 s around the hero object while the
 *  radius shrinks 10-20 %. a0 = start angle (rad, 0 = camera on +z of the centre), degPerSec ~ 10-14. */
export const orbitPush = (f: number, f0: number, c: V3, r0: number, r1: number, h: number, a0: number,
  { degPerSec = 12, dur = 60, fov = 40, roll = 0.03, fps = 30 } = {}): CamShot => {
  const t = (f - f0) / fps, k = ease((f - f0) / dur), r = r0 + (r1 - r0) * k + (r1 - r0) * 0.002 * Math.max(0, f - f0 - dur);
  const a = a0 + degPerSec * DEG * t;
  return { pos: [c[0] + r * Math.sin(a), c[1] + h, c[2] + r * Math.cos(a)], look: c, fov, roll, focus: r };
};

/** CRANE REVEAL. Start low and close behind a foreground occluder (a crowd's backs, a cart, a column; it should
 *  be blurred by DOF), then rise and pull back to show the crowd / town / machine. The look target rises
 *  slower than the camera, so the horizon drops through frame. */
export const craneReveal = (f: number, f0: number, dur: number, from: V3, to: V3, look0: V3, look1: V3,
  { fov0 = 38, fov1 = 46, roll = 0.02, lookLag = 0.8 } = {}): CamShot => {
  const k = ease((f - f0) / dur), kl = ease(((f - f0) / dur) * lookLag);
  const creep = 0.0015 * Math.max(0, f - f0 - dur);
  const pos = L(from, to, k + creep), look = L(look0, look1, kl);
  return { pos, look, fov: fov0 + (fov1 - fov0) * k, roll, focus: D(pos, look) };
};

/** TILT FOLLOW. A locked-off lens (tiny push) that tilts up to follow something rising (smoke column, a ball
 *  thrown up, a rocket), or down (a falling object) when y0 > y1. Lag the tilt slightly behind the object. */
export const tiltFollow = (f: number, f0: number, dur: number, pos: V3, target: V3, y0: number, y1: number,
  { fov = 42, roll = 0.02, push = 0.0012 } = {}): CamShot => {
  const k = ease((f - f0) / dur), y = y0 + (y1 - y0) * k;
  const look: V3 = [target[0], y, target[2]], s = 1 - push * Math.max(0, f - f0);
  return { pos: L(look, pos, s), look, fov, roll, focus: D(pos, look) };
};

/** GROUND TRACK. Lens ~0.25 m above the road, wide (fov 58-65), tracking alongside a walker / cart / rolling
 *  ball at x = xOf(f). Look slightly up so the subject towers; cobbles rush past in the foreground. */
export const groundTrack = (f: number, xOf: (f: number) => number, z: number, side: number,
  { h = 0.25, lead = 0.6, dist = 2.2, lookY = 0.9, fov = 62, roll = -0.02 } = {}): CamShot => {
  const x = xOf(f);
  return { pos: [x - lead * 0.5, h, z + side * dist], look: [x + lead, lookY, z], fov, roll, focus: dist };
};

/** WORM'S EYE. Lens on the ground looking up at a hero (a king, a tower, a machine), slow orbit, wide lens. */
export const wormsEye = (f: number, f0: number, c: V3, r: number, a0: number, top: number,
  { degPerSec = 6, fov = 56, roll = 0.04, fps = 30 } = {}): CamShot => {
  const a = a0 + degPerSec * DEG * ((f - f0) / fps), rr = r * (1 - 0.0008 * (f - f0));
  return { pos: [c[0] + rr * Math.sin(a), c[1] + 0.12, c[2] + rr * Math.cos(a)], look: [c[0], c[1] + top, c[2]], fov, roll, focus: rr };
};

/** TOP DOWN. Straight down onto a table / map / the inside of a machine, slowly rotating and sinking.
 *  (A tiny horizontal offset in pos defines the screen "up" so lookAt never degenerates; spinning that
 *  offset rotates the frame.) */
export const topDown = (f: number, f0: number, c: V3, h0: number, h1: number, dur: number,
  { spinDegPerSec = 5, a0 = 0, fov = 44, fps = 30 } = {}): CamShot => {
  const k = ease((f - f0) / dur), h = h0 + (h1 - h0) * k, a = a0 + spinDegPerSec * DEG * ((f - f0) / fps);
  return { pos: [c[0] + 0.001 * Math.sin(a), c[1] + h, c[2] + 0.001 * Math.cos(a)], look: c, fov, roll: 0, focus: h };
};

/** MACRO RACK FOCUS. A slow push on a tiny detail with very shallow DOF; focus racks from `near` to `far`
 *  (or back) between fr0 and fr1. Wire `focus` into dofAt (story.ts) for the frames of this shot. */
export const macroRack = (f: number, f0: number, pos: V3, look: V3, near: number, far: number, fr0: number, fr1: number,
  { fov = 30, roll = 0.02, push = 0.002 } = {}): CamShot => {
  const s = 1 - push * Math.max(0, f - f0), k = ease((f - fr0) / Math.max(1, fr1 - fr0));
  return { pos: L(look, pos, s), look, fov, roll, focus: near + (far - near) * k };
};

/** SKY REVEAL (moon / sun / god-ray opener). Hold on the sky (moon, sunset, smoke) for `hold` frames, then tilt +
 *  crane down onto the scene over `dur`. Place the moon with the drama kit's shotMoon (frozen from the shot's
 *  first SETTLED camera, i.e. after any whip-in) so it sits upper-left in the held frame. */
export const skyReveal = (f: number, f0: number, hold: number, dur: number, pos0: V3, pos1: V3, sky: V3, look1: V3,
  { fov = 50, roll = 0.03 } = {}): CamShot => {
  const kp = ease((f - f0) / (hold + dur)), kl = ease((f - f0 - hold) / dur);
  return { pos: L(pos0, pos1, kp), look: L(sky, look1, kl), fov, roll };
};

/** RUSH-IN. Fast push to an extreme close-up on a punch word (ease-out, ~8-12 f), then keep creeping. */
export const rushIn = (f: number, f0: number, dur: number, pos0: V3, look: V3, endDist: number,
  { fov = 38, roll = 0.04 } = {}): CamShot => {
  const d0 = D(pos0, look), d = d0 + (endDist - d0) * easeOut((f - f0) / dur) - 0.003 * Math.max(0, f - f0 - dur);
  const s = Math.max(0.05, d / d0);
  return { pos: L(look, pos0, s), look, fov, roll, focus: d };
};

/** DRIFT. Lateral slide past a foreground column / crowd / prop while panning to keep the subject (parallax). */
export const drift = (f: number, f0: number, pos: V3, dir: V3, speed: number, look: V3,
  { fov = 40, roll = 0.02 } = {}): CamShot => {
  const u = f - f0;
  return { pos: [pos[0] + dir[0] * speed * u, pos[1] + dir[1] * speed * u, pos[2] + dir[2] * speed * u], look, fov, roll, focus: D(pos, look) };
};
