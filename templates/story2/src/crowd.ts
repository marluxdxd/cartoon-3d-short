// The court: lords and ladies standing in two blocks either side of the carpet (three loose columns each), clear of
// the dais, braziers and side tables. Shots skip the members that would stand in the giant candle's path
// (x -3.4..-1.6) or the wagon queue (x > 0) when those are in the hall.
export type Courtier = { x: number; z: number };
export const COURT: Courtier[] = (() => {
  const out: Courtier[] = [];
  for (let r = 0; r < 8; r++) for (const s of [-1, 1]) for (let c = 0; c < 3; c++) {
    const x = s * (1.95 + c * 0.82 + (r % 2 ? 0.28 : 0)), z = -4.1 + r * 1.45 + (c % 2 ? 0.5 : 0) + 0.12 * Math.sin(r * 3 + c);
    out.push({ x, z });
  }
  return out;
})();
