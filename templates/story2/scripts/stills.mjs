// node scripts/stills.mjs out/prefix 10,200,400 [scale]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [prefix, frames, scale = "0.5", extra = "{}"] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), webpackOverride: (c) => c });
const inputProps = JSON.parse(extra);
const comp = await selectComposition({ serveUrl, id: "PickShort", inputProps });
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition: comp, serveUrl, frame: f, output: `${prefix}${String(f).padStart(4, "0")}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale), inputProps, chromiumOptions: { gl: process.env.GL ?? "angle" }, timeoutInMilliseconds: 180000, onBrowserLog: (l) => { if (!l.text.includes("Clock") && !l.text.includes("GPU stall")) console.log("[browser]", l.type, l.text.slice(0, 300)); } });
  console.log("frame", f, Date.now() - t0, "ms");
}
