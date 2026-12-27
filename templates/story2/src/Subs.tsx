// Shorts captions: 2-3 words at a time, heavy white type with a thick dark outline, key words yellow, pop on entry.
import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { WORDS } from "./words";

const KEY = new Set(["wallet", "missing.", "manners.", "untouched", "tighter.", "wild.", "Pickpocket.", "nice?", "open,", "robbed.", "hundred.", "question.", "foggy", "emptied.", "key.", "pillow,", "keys.", "wax,", "locks.", "day."]);
type Group = { s: number; e: number; words: { w: string; s: number }[] };
const groups: Group[] = [];
{
  let cur: Group | null = null;
  for (const w of WORDS) {
    const brk = !cur || cur.words.length >= 3 || /[.,!?]$/.test(cur.words[cur.words.length - 1].w) || w.s - cur.e > 0.35;
    if (brk) { cur = { s: w.s, e: w.e, words: [] }; groups.push(cur); }
    cur!.words.push({ w: w.w, s: w.s }); cur!.e = w.e;
  }
  groups.forEach((g, i) => { g.e = i + 1 < groups.length ? groups[i + 1].s : g.e + 0.4; });
}
const font = new FontFace("CapFont", `url(${staticFile("fonts/Inter-800.woff2")})`);
if (typeof document !== "undefined") { font.load().then((f) => document.fonts.add(f)).catch(() => {}); }

export const Subs: React.FC = () => {
  const f = useCurrentFrame(), { fps, height } = useVideoConfig(), t = f / fps;
  const g = groups.find((x) => t >= x.s - 0.03 && t < x.e);
  if (!g) return null;
  const age = (t - g.s) * fps, pop = age < 5 ? 0.82 + 0.26 * Math.sin((Math.min(age, 5) / 5) * Math.PI * 0.75) : 1;
  const k = height / 1920;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1290 * k }}>
      <div style={{ transform: `scale(${pop})`, fontFamily: "CapFont, Inter, sans-serif", fontWeight: 800, fontSize: 96 * k, lineHeight: 1.05,
        textAlign: "center", maxWidth: 940 * k, letterSpacing: -0.5 * k }}>
        {g.words.map((w, i) => {
          const on = t >= w.s - 0.03, key = KEY.has(w.w);
          return <span key={i} style={{ color: key ? "#ffd23a" : "#ffffff", opacity: on ? 1 : 0, WebkitTextStroke: `${14 * k}px #15101a`, paintOrder: "stroke fill",
            textShadow: `0 ${7 * k}px 0 #15101a`, marginRight: 22 * k, display: "inline-block" }}>{w.w.replace(/[,.]$/, "")}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};
