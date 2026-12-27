// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightName = "day" | "golden" | "night" | "moon";
export type LightPreset = {
  /** rim light on the character cards (sun-facing silhouette edge): colour + strength (0 = off) */
  rimCol: C3; rimK: number;
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export const LIGHTS: Record<LightName, LightPreset> = {
  night: { // candle-lit castle at night: warm key from the flames, deep violet-blue shade, moonlit windows
    rimCol: [1.0, 0.62, 0.25], rimK: 0.75,
    az: 50, el: 40,
    lit: [1.62, 1.1, 0.66], shade: [0.2, 0.18, 0.36], lift: [0.04, 0.03, 0.09], lambert: 0.35, sideK: 0.82, term: 0.12,
    charTint: [1.0, 0.84, 0.68], charShade: 0.86, charGrad: 0.1, bodyGrad: 0.24, sideTint: [0.8, 0.78, 0.98],
    blob: [0.62, 0.6, 0.72], actorShadow: false,
    top: "#0b1230", hor: "#24345e", skyCurve: [0.0, 0.5, 0.6], fog: "#1a1430", fogNear: 40, fogFar: 300, sunDisc: "#000000",
    sunCol: "#ffd8a8", sunI: 2.4, sky: "#a8b0e0", ground: "#5a4a5a", hemiI: 0.5,
    bias: -0.00025, normalBias: 0.015,
  },
  moon: { // royal-blue moonlit exterior: cool key from a big moon, deep indigo shade, warm lamps do the rest
    rimCol: [0.55, 0.75, 1.3], rimK: 0.9,
    az: 150, el: 35,
    lit: [0.62, 0.78, 1.35], shade: [0.12, 0.14, 0.34], lift: [0.03, 0.04, 0.12], lambert: 0.4, sideK: 0.8, term: 0.15,
    charTint: [0.78, 0.86, 1.08], charShade: 0.8, charGrad: 0.12, bodyGrad: 0.28, sideTint: [0.65, 0.72, 1.0],
    blob: [0.5, 0.55, 0.8], actorShadow: false,
    top: "#0a1440", hor: "#2a4a9a", skyCurve: [0.0, 0.5, 0.6], fog: "#1c2c66", fogNear: 20, fogFar: 160, sunDisc: "#000000",
    sunCol: "#a8c4ff", sunI: 2.2, sky: "#8aa8ff", ground: "#3a3a6a", hemiI: 0.45,
    bias: -0.00025, normalBias: 0.015,
  },
  day: {
    rimCol: [1.0, 0.95, 0.82], rimK: 0.35,
    az: 75, el: 48,
    lit: [1.62, 1.48, 1.28], shade: [0.36, 0.36, 0.56], lift: [0.05, 0.06, 0.12], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    rimCol: [0.95, 0.52, 0.16], rimK: 1.0,
    az: 6, el: 7,
    lit: [1.6, 0.82, 0.4], shade: [0.4, 0.26, 0.44], lift: [0.09, 0.05, 0.1], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#f2a47a", fogNear: 8, fogFar: 140, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightName, WorldLook> = {
  moon: {
    sky: { c: ["#3a5ab8", "#2a48a0", "#1c3484", "#122466", "#0a1440"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a8e", mid: "#1a3070", far: "#2a4a9a", crest: "#6a8ae8", trough: "#0e1a48", glint: "#e8f0ff", shade: [0.4, 0.46, 0.8] },
    cloud: { lit: "#8aa0e0", mid: "#5a70c0", shade: "#2a3a80" },
    bounce: [0.0, 0.0, 0.04],
    sat: 1.12,
  },
  night: {
    sky: { c: ["#2a3a66", "#1f2d58", "#172248", "#111a3a", "#0a1028"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#1a3060", far: "#24345e", crest: "#4a6aa8", trough: "#0e1a38", glint: "#c8d8ff", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#6a7aa8", mid: "#4a5888", shade: "#2a3460" },
    bounce: [0.0, 0.0, 0.02],
    sat: 1.05,
  },
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
};
