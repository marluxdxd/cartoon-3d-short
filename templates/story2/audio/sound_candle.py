# Sound for "The Candle That Burned Forever": an original medieval-court score in D dorian (lute plucks, a recorder
# line, tabor + timpani, trumpet fanfares, music box and bells), comic stings for the laugh and the crown popping off,
# a hush when the flame vanishes, a ticking "timer" bed for the reveal and a triumphant reprise. Per-event SFX + a
# whoosh on every whip cut (and across the loop seam). Voice unchanged, music ducked under speech, -14 LUFS.
import json, numpy as np, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from dsp import SR, ns, rng, pan, place, fades, dbg, lp, hp, bp, modal, write_wav, read_wav, integrated, make_ir, convolve_st
import instruments as I

FPS = 30
TOTAL = 1862
DUR = TOTAL / FPS
N = ns(DUR)
R = rng(41)
m2f = I.m2f
WHIPS = [82, 146, 320, 359, 447, 548, 600, 640, 727, 794, 846, 930, 962, 1019, 1119, 1202, 1301, 1334, 1390, 1508, 1590, 1717]
FLASH = 192 / FPS
T_ASK, T_LAUGH, T_RULE, T_OUT, T_OFF, T_TYRANT = 2.72, 4.86, 6.9, 10.68, 11.42, 12.38
T_WAGONS, T_EXCEPT, T_GRIN, T_DEAL, T_HEAD, T_SMILE, T_Q, T_CROWNED = 14.9, 17.8, 18.28, 19.36, 20.0, 21.78, 24.24, 25.92
T_NOBODY, T_SHOULD, T_MONTH, T_ROLL, T_BURN, T_WEEK, T_MON2, T_HALF = 26.46, 27.7, 28.22, 29.08, 31.26, 32.08, 32.6, 33.18
T_CREEPY, T_NEVER, T_INCH, T_COCKY, T_GN, T_THEN, T_FEAST, T_VANISH = 34.04, 35.04, 36.24, 37.32, 38.76, 40.06, 42.72, 43.46
T_LAW, T_TOOK, T_NEVERB, T_TIMER, T_SHELL, T_INSIDE, T_CORE, T_YEAR = 44.48, 45.52, 46.34, 49.76, 51.18, 53.02, 54.38, 56.96
T_SWORD, T_ALL, T_WAX = 57.68, 59.88, 60.98

mus = np.zeros((2, N))
def note(x, t, g=1.0, p=0.0):
    if 0 <= t < DUR: place(mus, pan(x, p), t, g)
DOR = [50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74]  # D dorian from D3
def lute(m, vel=0.6, dur=1.0): return I.pluck(m2f(m), vel, R, dur, 0.55, 0.15)
def tabor(v=0.5): return I.snare(v, R, 0.18, 1.3, 0.4)
def stab(t, ms, g=0.35):
    for m in ms: note(I.brass(m2f(m), 0.28, 0.9, R, "stab"), t, g * 0.45)
def fanfare(t0, ms, q=0.16, g=0.3):
    for k, m in enumerate(ms): note(I.brass(m2f(m), q * (2.2 if k == len(ms) - 1 else 0.9), 0.85, R, "horn"), t0 + k * q, g, 0.1)
def dance(t0, t1, bpm=120, vel=0.6, mel=True, base=0):
    q = 60 / bpm; k = 0
    line = [7, 9, 10, 9, 7, 4, 5, 7, 9, 11, 10, 9, 7, 6, 7, 4]
    while t0 + k * q / 2 < t1 - 0.05:
        tq = t0 + k * q / 2
        if k % 4 == 0: note(lute(DOR[0] - 12 + base, vel, 1.0), tq, 0.45, -0.2)
        if k % 4 == 2: note(lute(DOR[4] - 12 + base, vel * 0.8, 0.9), tq, 0.35, -0.2)
        note(lute(DOR[[2, 4, 7, 4][k % 4]] + base, vel * 0.45, 0.5), tq, 0.18, 0.25)
        if k % 2 == 0: note(tabor(vel * 0.55), tq, 0.35, 0.3)
        if k % 8 == 4: note(I.timpani(m2f(38 + base), vel * 0.7, R, 0.6), tq, 0.35)
        if mel and k % 2 == 0: note(I.fife(m2f(DOR[line[(k // 2) % 16]] + 12 + base), q * 0.9, vel * 0.5, R), tq, 0.2, 0.05)
        k += 1
def musicbox(t0, ms, step=0.24, g=0.22):
    for k, m in enumerate(ms): note(I.musicbox(m2f(m), 0.5, R, 1.2), t0 + k * step, g, 0.25 * np.sin(k))
def tick_bed(t0, t1, q=0.5, g=0.25):
    k = 0
    while t0 + k * q < t1: note(I.pluck(m2f(86 if k % 2 else 81), 0.35, R, 0.08, 0.9, 0.05), t0 + k * q, g, 0.3 * (-1) ** k); k += 1

# hook: a jaunty court dance; comic stabs on the laugh
dance(0.0, T_LAUGH, 122, 0.6)
stab(T_LAUGH, [62, 66, 69], 0.45); stab(T_LAUGH + 0.32, [64, 67, 71], 0.4); stab(T_LAUGH + 0.64, [62, 66, 69, 74], 0.4)
note(I.cymbal(0.5, R, 1.4), T_LAUGH, 0.3)
# "You see": coronation fanfare + bells
fanfare(FLASH, [62, 62, 66, 69, 74], 0.15, 0.32); fanfare(FLASH + 0.02, [57, 57, 62, 66, 69], 0.15, 0.22)
for k in range(10): note(I.glock(m2f([86, 81, 78, 74, 78, 81, 86, 90, 86, 81][k]), 0.45, R, 1.2), T_RULE + 0.3 + k * 0.33, 0.2, 0.3 * np.sin(k))
place(mus, I.pad([m2f(m) for m in [50, 57, 62, 66]], T_OUT - T_RULE, 0.45, R), T_RULE, 0.45)
# the tyrant: low brass ostinato + timpani
for k in range(12): note(I.brass(m2f([38, 38, 41, 38, 43, 41, 38, 36][k % 8]), 0.22, 0.8, R, "tuba"), T_TYRANT - 0.3 + k * 0.24, 0.5, -0.1)
for k in range(4): note(I.timpani(m2f(38), 0.8, R, 0.9), T_TYRANT - 0.3 + k * 0.72, 0.45)
# the queue: busy bustle
dance(T_WAGONS - 0.1, T_GRIN, 132, 0.55, mel=True, base=2)
# the deal: a sting on "so does your head"
note(I.timpani(m2f(36), 1.0, R, 1.5), T_HEAD, 0.6); stab(T_HEAD, [50, 53, 56], 0.5)
# the question: a curious music box
musicbox(T_SMILE, [74, 77, 81, 79, 76, 74, 72, 76, 79, 81, 84, 81], 0.24)
for k in range(4): note(I.pluck(m2f([62, 65, 69, 72][k]), 0.4, R, 0.6, 0.4), T_CROWNED + k * 0.12, 0.3)
# "They should have": ominous drone + bell
place(mus, I.pad([m2f(m) for m in [38, 45, 50, 51]], 1.9, 0.5, R, warm=500), T_NOBODY, 0.5)
note(I.vibes(m2f(62), 0.7, R, 2.5), T_SHOULD, 0.35); note(I.vibes(m2f(63), 0.5, R, 2.5), T_SHOULD + 0.02, 0.2)
# the giant candle rolls in: processional (drums + brass), the wick catches
for k in range(12): note(I.timpani(m2f(41 if k % 4 == 0 else 38), 0.75, R, 0.5), T_MONTH + k * 0.25, 0.35)
fanfare(T_ROLL + 0.3, [62, 66, 69, 74, 69, 74, 78], 0.2, 0.3)
note(I.cymbal(0.6, R, 2.0), T_BURN, 0.35)
# time-lapse: fast arpeggios + a bell on each step
for k in range(16): note(I.pluck(m2f(DOR[(k * 3) % 10] + 12), 0.45, R, 0.3, 0.8), T_WEEK + k * 0.118, 0.25, 0.4 * np.sin(k))
for t0 in [T_WEEK, T_MON2, T_HALF]: note(I.glock(m2f(86), 0.6, R, 1.5), t0, 0.3)
# the creepy part: detuned music box over a heartbeat
for k in range(9): note(I.musicbox(m2f([74, 73, 69, 68, 65, 64, 69, 68, 62][k]), 0.45, R, 1.5), T_CREEPY + k * 0.36, 0.22, 0.2)
for k in range(6): note(I.timpani(m2f(33), 0.6, R, 0.4), T_CREEPY + k * 0.55, 0.4); note(I.timpani(m2f(33), 0.45, R, 0.4), T_CREEPY + k * 0.55 + 0.18, 0.3)
# good night: a little lullaby
musicbox(T_COCKY, [74, 78, 81, 78, 74, 71, 74, 78, 76, 74, 69], 0.26, 0.2)
# the feast: a lively dance, cut dead when the flame vanishes
dance(T_THEN, T_VANISH - 0.02, 138, 0.62, base=0)
# the guards take the crown: drum hits + low brass
for k in range(3): note(I.timpani(m2f(36), 0.9, R, 1.0), T_LAW + k * 0.4, 0.5)
note(I.brass(m2f(38), 1.2, 0.85, R, "tuba"), T_TOOK, 0.5); stab(T_TOOK, [50, 53, 57], 0.4)
# the reveal: a rising pad, ticking, a bell on "timer"
place(mus, I.pad([m2f(m) for m in [50, 57, 62, 64, 69]], T_SHELL - T_NEVERB, 0.45, R), T_NEVERB, 0.45)
tick_bed(T_NEVERB, DUR - 5.0, 0.5, 0.22)
note(I.vibes(m2f(86), 0.8, R, 2.5), T_TIMER, 0.35); note(I.glock(m2f(93), 0.6, R, 1.5), T_TIMER, 0.25)
# the cutaway: harp-like arpeggios, a bell when the core runs out
for k in range(26): note(I.pluck(m2f(DOR[(k * 2) % 12] + 12), 0.4, R, 0.9, 0.7), T_SHELL - 0.6 + k * 0.23, 0.2, 0.35 * np.sin(k * 0.7))
note(I.vibes(m2f(74), 0.8, R, 3.0), T_YEAR, 0.4); note(I.vibes(m2f(69), 0.6, R, 3.0), T_YEAR + 0.01, 0.25)
# the end: a triumphant reprise of the court dance
fanfare(T_SWORD, [62, 66, 69, 74], 0.14, 0.3)
dance(T_SWORD + 0.6, DUR - 0.1, 122, 0.64)
note(I.cymbal(0.5, R, 1.6), T_WAX, 0.25)
mus = convolve_st(mus, make_ir(1.6, 6)) * 0.4 + mus

# ---------------- SFX ----------------
sfx = np.zeros((2, N))
def S(x, t, g=1.0, p=0.0):
    if t < 0: x = x[:, ns(-t):] if x.ndim == 2 else x[ns(-t):]; t = 0
    if 0 <= t < DUR: place(sfx, pan(x, p), t, g)
def noise(d, lo, hi, att, dec, v=1.0):
    n = ns(d); x = bp(R.standard_normal(n), lo, hi); t = np.arange(n) / SR
    return fades(x * np.minimum(1, t / att) * np.exp(-t / dec) * v, 0.001, 0.05)
def knock(v=1.0, f=180): return fades(modal(0.35, [(f, 1, .05), (f * 2.3, .5, .03), (f * 4.1, .3, .015)], R) * v, 0.0005, 0.03)
def tink(f, v=1.0): return modal(0.5, [(f, 1, .12), (f * 2.76, .5, .06), (f * 5.4, .25, .03)], R) * v
def sweep(d, f0, f1, v=0.4):
    n = ns(d); t = np.arange(n) / SR; f = f0 * (f1 / f0) ** (t / d)
    return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * v * np.sin(np.pi * t / d), 0.005, 0.03)
def whoosh(d=0.4, v=0.5):
    n = ns(d); t = np.arange(n) / SR; u = t / d
    x = R.standard_normal(n); lo = lp(x, 900); mid = bp(x, 700, 3500)
    return fades((lo * 0.8 + mid * (0.2 + 0.8 * u)) * np.sin(np.pi * u) ** 2.2 * v, 0.01, 0.05)
def pop(v=0.4): return sweep(0.08, 400, 1400, v)
def fire(d=0.8, v=0.5):  # ignition: a breathy whump + a few crackles
    x = noise(d, 150, 2500, 0.03, d * 0.4, v)
    for k in range(6): i = ns(0.05 + k * d / 8); c = noise(0.02, 2000, 8000, 0.001, 0.006, v * 0.6); x[i:i + len(c)] += c[: len(x) - i]
    return x
def kiss(v=0.4): return fades(noise(0.08, 1500, 6000, 0.002, 0.02, v) + sweep(0.08, 1800, 900, v * 0.5), 0.001, 0.02)

# whooshes on every whip cut (peak on the cut frame), plus the loop seam (end + start)
for i, c in enumerate(WHIPS): S(whoosh(0.42, 0.5), c / FPS - 0.24, 0.55, 0.35 if i % 2 else -0.35)
S(whoosh(0.42, 0.5), DUR - 0.24, 0.55, 0.35); S(whoosh(0.42, 0.5)[ns(0.24):], 0.0, 0.55, 0.35)
S(whoosh(0.6, 0.45), FLASH - 0.35, 0.5)
# hook: the king's pointing gesture, the bucket handle clinks, the court laughs (pops + claps)
S(knock(0.5, 900), 0.5, 1, 0.2); S(tink(2400, 0.35), T_ASK + 0.3, 1, -0.1); S(knock(0.4, 600), T_ASK + 0.32, 1)
for k in range(16): S(pop(0.28), T_LAUGH + 0.05 + k * 0.08 + 0.03 * R.random(), 1, 0.6 * np.sin(k * 2.1))
for k in range(12): S(noise(0.05, 1200, 6000, 0.001, 0.015, 0.4), T_LAUGH + 0.1 + k * 0.11, 1, 0.5 * np.cos(k))
# the coronation candle: a soft flame bed of crackles, snuffed on "lights out", the crown pops off and clatters
for k in range(10): S(noise(0.02, 2500, 8000, 0.001, 0.005, 0.2), T_RULE + 0.2 + k * 0.33, 1, 0.3)
S(noise(0.35, 300, 3000, 0.005, 0.12, 0.6), T_OUT, 1); S(sweep(0.3, 600, 150, 0.35), T_OUT + 0.02, 1)
S(sweep(0.35, 300, 1400, 0.45), T_OFF, 1, 0.2); S(knock(0.6, 1300), T_OFF + 0.55, 1, 0.3); S(tink(2100, 0.35), T_OFF + 0.56, 1, 0.3); S(knock(0.4, 1100), T_OFF + 0.75, 1, 0.3)
# the tyrant: braziers crackle
for k in range(14): S(noise(0.025, 2500, 9000, 0.001, 0.006, 0.25), T_TYRANT - 0.2 + k * 0.2 + 0.05 * R.random(), 1, 0.6 * np.sin(k))
# the queue: wagon wheels creak, wax blocks thunk, "except him" ding
for k in range(10): S(knock(0.35, 220 + 40 * (k % 3)), T_WAGONS + k * 0.3, 1, 0.3)
S(tink(3200, 0.45), T_EXCEPT, 1)
# the deal: the axe glints and the old man gulps
S(tink(4200, 0.4), T_HEAD + 0.05, 1, 0.3); S(sweep(0.35, 2400, 4800, 0.2), T_HEAD + 0.05, 1, 0.3); S(sweep(0.2, 600, 200, 0.45), T_HEAD + 0.6, 1)
# the question: a curious "hm?" pop on the question mark, a puzzled boing over the court
S(pop(0.4), T_SMILE + 0.7, 1)
for k in range(5): S(pop(0.22), T_Q + 0.2 + k * 0.15, 1, 0.5 * np.sin(k))
S(sweep(0.3, 200, 600, 0.35), T_CROWNED, 1)
# the workshop: a bubbling wax pot + the ruler tapping
for k in range(20): S(sweep(0.05, 250 + 300 * R.random(), 700, 0.18), T_NOBODY + 0.1 * k, 1, -0.4)
for k in range(3): S(knock(0.3, 1700), T_NOBODY + 0.4 + k * 0.4, 1, 0.2)
# the roll-in: heavy wheel rumbles (knock trains), gasps; the wick catches with a whump
for k in range(18): S(knock(0.5, 90 + 20 * (k % 2)), T_MONTH + 0.1 + k * 0.15, 1, -0.2)
S(fire(0.9, 0.6), T_BURN - 0.05, 1); S(sweep(0.4, 300, 1200, 0.3), T_BURN - 0.1, 1)
# time-lapse: a clock-hand whir on each jump
for t0 in [T_WEEK, T_MON2, T_HALF]: S(sweep(0.18, 1500, 3500, 0.2), t0 - 0.05, 1, 0.3); S(whoosh(0.3, 0.3), t0 - 0.15, 0.4)
# the creepy part: the rod taps the candle, a sting on "not one inch"
for k in range(3): S(knock(0.5, 1500), T_NEVER - 0.3 + k * 0.35, 1, 0.3)
S(tink(2600, 0.4), T_INCH, 1); S(sweep(0.4, 900, 300, 0.3), T_INCH + 0.1, 1)
# good night: pats + a kiss + hearts popping
for k in range(3): S(knock(0.3, 420), T_COCKY + 0.5 + k * 0.3, 1, -0.2)
S(kiss(0.45), T_GN + 0.4, 1)
for k in range(4): S(pop(0.22), T_GN + 0.6 + k * 0.25, 1, 0.3 * np.sin(k))
# the feast: clinks and chatter-pops, then the flame dies (a gasp of air + smoke hiss)
for k in range(14): S(tink(2800 + 600 * R.random(), 0.25), T_THEN + 0.2 + k * 0.22, 1, 0.6 * (R.random() - 0.5))
S(noise(0.6, 200, 2000, 0.01, 0.25, 0.7), T_VANISH, 1); S(sweep(0.5, 500, 80, 0.45), T_VANISH, 1); S(noise(1.0, 3000, 9000, 0.1, 0.4, 0.2), T_VANISH + 0.2, 1)
# the crown is taken: armour clanks, a lift whoosh
for k in range(4): S(knock(0.4, 1900 + 200 * k), T_LAW + 0.15 + k * 0.18, 1, 0.4 * (-1) ** k)
S(sweep(0.4, 400, 1600, 0.35), T_TOOK, 1)
# the reveal: the hourglass is set down with a bright ding
S(knock(0.4, 800), T_TIMER - 0.1, 1); S(tink(3600, 0.45), T_TIMER, 1)
# the cutaway: the core crackles as it burns down, and goes out with a puff on "year"
for k in range(30): S(noise(0.02, 2500, 8000, 0.001, 0.005, 0.22), T_INSIDE + 0.13 * k, 1, 0.4 * np.sin(k))
S(noise(0.4, 300, 3000, 0.005, 0.12, 0.55), T_YEAR, 1); S(sweep(0.3, 600, 150, 0.35), T_YEAR + 0.02, 1)
# the end: the bucket handle clinks, cheers (pops)
S(tink(2400, 0.35), T_SWORD + 0.5, 1); S(knock(0.4, 600), T_SWORD + 0.52, 1)
for k in range(10): S(pop(0.24), T_ALL + 0.2 + k * 0.12, 1, 0.5 * np.sin(k * 1.7))

# ---------------- mix ----------------
voice, sr = read_wav(sys.argv[1]); assert sr == SR
v = np.zeros((2, N)); vv = voice[0] if voice.shape[0] == 1 else voice.mean(0); v[:, : min(N, len(vv))] = vv[:N]
words = json.load(open(sys.argv[2]))
spans = []
for w in words:
    if spans and w["s"] - spans[-1][1] < 0.3: spans[-1][1] = w["e"]
    else: spans.append([w["s"], w["e"]])
g = np.zeros(N)
for a, b in spans: g[max(0, ns(a - 0.08)): ns(b + 0.12)] = 1
k = ns(0.2); g = np.convolve(g, np.ones(k) / k, "same")
# the hush: the music drops right out when the flame vanishes, back in on "by law"
hush = np.ones(N); hush[ns(T_VANISH):ns(T_LAW - 0.1)] = 0.15
hush = np.convolve(hush, np.ones(ns(0.12)) / ns(0.12), "same")
music = mus * dbg(-8 * g) * dbg(3) * 0.5 * hush
sfx = np.tanh(sfx * 0.7)
sfx = sfx * min(1.0, 0.6 / max(1e-9, np.abs(sfx).max())) * (np.abs(v).max() / 0.6)
music = music * min(1.0, 0.9 * np.abs(v).max() / max(1e-9, np.abs(music).max()))
mix = v + music + sfx * dbg(-6)
mix *= dbg(-14 - integrated(mix))
mix = np.where(np.abs(mix) > 0.85, np.sign(mix) * (0.85 + 0.13 * np.tanh((np.abs(mix) - 0.85) / 0.13)), mix)
write_wav(sys.argv[3], mix, 16)
print("peak", round(float(np.abs(mix).max()), 3), "LUFS", round(float(integrated(mix)), 1))
