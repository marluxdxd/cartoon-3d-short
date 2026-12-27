// Shared layout of the courtyard crowd (cast.ts draws the kids, world.ts gives them their pots and flowers).
// Rows either side of a 3 m aisle (x = 0), front row near the hall stairs, the boy behind the last row.
import { BOY_BACK } from "./story";

export type Kid = { i: number; x: number; z: number; flower: number; rival?: boolean };
export const KIDS: Kid[] = (() => {
  const out: Kid[] = [];
  let i = 0;
  for (let r = 0; r < 8; r++) for (const s of [-1, 1]) for (let c = 0; c < 5; c++) {
    const x = s * (1.55 + c * 1.18) + (r % 2 ? 0.25 : -0.1), z = 1.6 + r * 1.35 + ((c + r) % 2) * 0.18;
    out.push({ i: i++, x, z, flower: (r * 3 + c * 2 + (s > 0 ? 1 : 0)) % 6, rival: r === 2 && s < 0 && c === 0 });
  }
  return out;
})();
export const RIVAL_COURT = KIDS.find((k) => k.rival)!;
export const BOY_SPOT = BOY_BACK;
/** the queue for seeds in the hook: from the table out through the gate */
export const QUEUE = Array.from({ length: 44 }, (_, k) => ({ i: 200 + k, x: 0.35 * Math.sin(k * 1.3) + (k % 2 ? 0.15 : -0.1), z: -0.4 + k * 1.05 }));
/** kids streaming in through the gate on "the big day came" (shot 14): walking -z in 6 lanes, no wrap-around */
export const gateWalkers = (t: number) => Array.from({ length: 36 }, (_, k) => {
  const row = Math.floor(k / 6);
  return { k, x: -1.5 + (k % 6) * 0.6 + (row % 2 ? 0.3 : 0) - 0.15, z: 25.6 - row * 1.55 - (t - 29.0) * 2.0 + 0.25 * Math.sin(k * 2.7) };
});
/** the hook's packed courtyard (shot 1-2): 15 rows x 19 kids facing the hall, seen from behind */
export const HOOK_CROWD = (() => {
  const out: { i: number; x: number; z: number }[] = [];
  let i = 0;
  for (let r = 0; r < 15; r++) for (let c = 0; c < 19; c++) { out.push({ i, x: -7.65 + c * 0.85 + (r % 2 ? 0.42 : 0) + 0.12 * Math.sin(i * 3.1), z: -1.15 + r * 0.86 + 0.1 * Math.cos(i * 1.7) }); i++; }
  return out;
})();
