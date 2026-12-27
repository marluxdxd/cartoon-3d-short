# Sound for "The Empty Pot": an original pentatonic score (guzheng-style plucks, a dizi-style flute line, woodblocks,
# temple drums, gongs), comic stings for the neighbour and the laughter, a hush for the twist and a gong-crowned finale.
# Per-event SFX + a whoosh on every whip cut. Voice unchanged, music ducked under speech, -14 LUFS.
import json, numpy as np, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from dsp import SR, ns, rng, pan, place, fades, dbg, lp, hp, bp, modal, write_wav, read_wav, integrated, make_ir, convolve_st
import instruments as I

FPS = 30
DUR = 1735 / FPS
N = ns(DUR)
R = rng(33)
m2f = I.m2f
WHIPS = [103, 233, 338, 394, 458, 492, 542, 579, 621, 672, 797, 871, 921, 1012, 1173, 1254, 1303, 1362, 1398, 1469, 1585]
T_SEED, T_RULE, T_POT, T_SOIL, T_WATER, T_TALK = 0.55, 7.76, 13.16, 14.0, 15.36, 16.74
T_MONTH, T_THREE, T_SIX, T_BUSH, T_SMIRK, T_LOVELY = 18.24, 19.3, 20.74, 24.02, 27.6, 28.3
T_DAY, T_PACKED, T_HIDE, T_MARCH, T_STOP, T_LAUGH = 29.4, 30.98, 34.04, 39.46, 41.9, 44.26
T_UNTIL, T_BOILED, T_SILENT, T_LIE, T_HONEST, T_CROWN, T_DEAD = 45.4, 47.76, 49.68, 51.46, 53.3, 54.68, 56.46
FLASH = 130 / FPS

mus = np.zeros((2, N))
def note(x, t, g=1.0, p=0.0):
    if 0 <= t < DUR: place(mus, pan(x, p), t, g)
PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86]  # D major pentatonic
def zheng(m, vel=0.6, dur=1.4): return I.pluck(m2f(m), vel, R, dur, 0.75, 0.12)
def gong(v=1.0, f=95.0, dur=4.5):
    x = modal(dur, [(f, 1, 1.6), (f * 1.48, .6, 1.1), (f * 2.03, .45, .8), (f * 2.74, .3, .5), (f * 3.9, .2, .3), (f * 5.2, .12, .2)], R, glide=-0.04, glide_tau=0.6)
    n = len(x); t = np.arange(n) / SR
    return fades((x + 0.25 * bp(R.standard_normal(n), 300, 3000) * np.exp(-t / 0.05)) * v, 0.002, 0.3)
def wood(v=0.5, f=1100): return fades(modal(0.25, [(f, 1, .03), (f * 2.6, .4, .015)], R) * v, 0.0005, 0.02)
def drum(v=0.8, f=70): return I.timpani(f, v, R, 0.9)
def groove(t0, t1, bpm=112, vel=0.6, mel=True, drums=True, base=0):
    q = 60 / bpm; k = 0
    line = [5, 4, 3, 4, 5, 7, 6, 5, 3, 2, 3, 4, 2, 1, 0, 1]
    while t0 + k * q / 2 < t1 - 0.05:
        tq = t0 + k * q / 2
        if k % 4 == 0: note(zheng(PENTA[0] - 12 + base, vel, 1.2), tq, 0.45, -0.2)
        if k % 4 == 2: note(zheng(PENTA[3] - 12 + base, vel * 0.8, 1.0), tq, 0.35, -0.2)
        note(zheng(PENTA[[2, 3, 4, 3][k % 4]] + base, vel * 0.45, 0.6), tq, 0.18, 0.25)
        if drums:
            if k % 2 == 0: note(wood(vel * 0.6, 1100 if k % 4 else 850), tq, 0.4, 0.3)
            if k % 8 == 0: note(drum(vel, 68), tq, 0.45)
        if mel and k % 2 == 0:
            m = PENTA[line[(k // 2) % 16]] + 12 + base
            note(I.fife(m2f(m), q * 0.9, vel * 0.55, R), tq, 0.2, 0.05)
        k += 1
def trem(t0, d, m, vel=0.4):  # pipa-style tremolo
    k = 0
    while k * 0.055 < d: note(I.pluck(m2f(m), vel * (0.7 + 0.3 * np.sin(k)), R, 0.25, 0.8, 0.1), t0 + k * 0.055, 0.12, 0.2); k += 1
def stab(t, ms, g=0.35):
    for m in ms: note(I.brass(m2f(m), 0.28, 0.9, R, "stab"), t, g * 0.45)
def sadline(t0, ms, step=0.42, vel=0.45):
    for k, m in enumerate(ms): note(zheng(m, vel, 2.0), t0 + k * step, 0.3, 0.2 * np.sin(k))

# hook: bright groove, gong on the flash, groove on the rule
groove(0.0, FLASH - 0.05, 112, 0.62)
note(gong(0.9, 92), FLASH, 0.55)
groove(FLASH + 0.25, 13.1, 112, 0.6)
stab(T_RULE + 1.6, [62, 66, 69], 0.3)
# all in: faster, happier
groove(13.16, 18.2, 124, 0.66, base=2)
# nothing grows: sparse sad plucks per season
sadline(T_MONTH + 0.4, [74, 71, 69, 66])
sadline(T_THREE + 0.4, [71, 69, 66, 64])
sadline(T_SIX + 0.4, [69, 66, 64, 62, 59])
place(mus, I.pad([m2f(m) for m in [50, 57, 62, 64]], 3.0, 0.4, R), 20.9, 0.4)
# the neighbour's bush: comic bounce
stab(T_BUSH, [62, 66, 69, 74], 0.4); groove(T_BUSH + 0.35, T_DAY - 0.1, 132, 0.55, mel=False, base=5)
for k in range(5): note(I.glock(m2f([86, 83, 81, 83, 86][k]), 0.5, R, 0.8), T_LOVELY + k * 0.12, 0.2, 0.3)
# big day: festival drums + gong, pipa tremolo on "packed"
note(gong(1.0, 88), T_DAY, 0.6)
for k in range(12): note(drum(0.7 + 0.2 * (k % 4 == 0), 72 if k % 2 else 64), T_DAY + 0.3 + k * 0.27, 0.45)
groove(T_DAY + 0.3, T_HIDE - 0.1, 120, 0.65)
trem(T_PACKED, 1.4, 81, 0.45); trem(T_PACKED + 1.4, 1.2, 78, 0.4)
# hiding at the back: low creeping plucks
for k in range(int((T_MARCH - T_HIDE) / 0.36)): note(I.pluck(m2f([50, 50, 52, 50, 53, 50, 55, 53][k % 8]), 0.5, R, 0.3, 0.4), T_HIDE + k * 0.36, 0.45, 0.1 * np.sin(k))
place(mus, I.pad([m2f(m) for m in [50, 53, 57]], T_MARCH - T_HIDE, 0.35, R), T_HIDE, 0.3)
# the march: drum on each step, stops dead
for k in range(int((T_STOP - T_MARCH) / 0.4) + 1): note(drum(0.85, 60), T_MARCH + k * 0.4, 0.5); note(wood(0.4, 700), T_MARCH + k * 0.4 + 0.2, 0.3)
note(gong(0.7, 120, 2.5), T_STOP, 0.4)
# the laugh: comic stabs, then everything stops on "until"
stab(T_LAUGH, [62, 66, 69], 0.45); stab(T_LAUGH + 0.35, [64, 67, 71], 0.4)
groove(T_LAUGH + 0.5, T_UNTIL - 0.05, 140, 0.55, mel=False, base=7)
# boiled: a low drone; silent: nothing; lie: falling plucks
place(mus, I.pad([m2f(m) for m in [38, 45, 50]], T_SILENT - T_BOILED, 0.45, R, warm=500), T_BOILED, 0.5)
sadline(T_LIE + 0.1, [81, 78, 76, 74, 71, 69, 66, 62], 0.2, 0.4)
# honest kid -> crown: warm rise, gong, triumphant theme, soft last note that loops into the hook
place(mus, I.pad([m2f(m) for m in [50, 57, 62, 66, 69]], T_CROWN - T_HONEST + 0.5, 0.45, R), T_HONEST, 0.5)
for k in range(8): note(I.glock(m2f(PENTA[k]), 0.4, R, 1.2), T_HONEST + 0.1 + k * 0.16, 0.18, 0.2)
note(gong(1.0, 82, 5.0), T_CROWN, 0.65)
groove(T_CROWN + 0.15, DUR - 0.05, 112, 0.66)
trem(T_CROWN + 0.2, 1.4, 86, 0.4)
mus = convolve_st(mus, make_ir(1.4, 6)) * 0.35 + mus

# ---------------- SFX ----------------
sfx = np.zeros((2, N))
def S(x, t, g=1.0, p=0.0):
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
    env = np.sin(np.pi * u) ** 2.2
    return fades((lo * 0.8 + mid * (0.2 + 0.8 * u)) * env * v, 0.01, 0.05)
def chirp(v=0.25, f=4200):
    n = ns(0.09); t = np.arange(n) / SR; return fades(np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sign(np.sin(t * 2 * np.pi * 45))) * v, 0.002, 0.02)
def pop(v=0.4): return sweep(0.08, 400, 1400, v)
def bubble(v=0.3):
    f0 = 250 + 500 * R.random(); n = ns(0.06); t = np.arange(n) / SR
    return fades(np.sin(2 * np.pi * np.cumsum(f0 * (1 + 3 * t / 0.06)) / SR) * np.exp(-t / 0.025) * v, 0.001, 0.01)

# a whoosh on every whip cut (peak on the cut frame), alternating sides like the swing
for i, c in enumerate(WHIPS): S(whoosh(0.42, 0.5), c / FPS - 0.24, 0.55, 0.35 if i % 2 else -0.35)
S(whoosh(0.6, 0.45), FLASH - 0.35, 0.5)  # into the white flash
for c in [735, 1668]: S(whoosh(0.7, 0.3), c / FPS - 0.1, 0.35)  # glides
# hook: the emperor flings handfuls of seeds (little swishes), they patter onto the crowd, one lands in a kid's hands
T_TOSS, T_CATCH = 1.85, 3.72
S(whoosh(0.9, 0.35), 0.15, 0.5, 0.2)  # the slow crane back
for k in range(11): S(sweep(0.12, 2500, 900, 0.18), T_TOSS + k * 0.16, 1, 0.4 * np.sin(k * 1.3))
for k in range(22): S(tink(3000 + 900 * R.random(), 0.16), T_TOSS + 0.85 + k * 0.08 + 0.03 * R.random(), 1, R.random() - 0.5)
S(sweep(0.25, 1800, 700, 0.25), T_CATCH - 0.28, 1); S(knock(0.5, 900), T_CATCH, 1)
for k in range(5): S(tink(3600 + 350 * k, 0.32), T_CATCH + 0.04 + k * 0.07, 1, -0.2 + 0.1 * k)
# the rule: a scroll unroll + crowd gasp-like whoosh
S(noise(0.5, 1500, 6000, 0.05, 0.2, 0.35), T_RULE - 0.1, 1, 0.2)
# all in: pot clunk on the stand, soil pour, water pour + drips, hearts pop
S(knock(0.9, 380), T_POT, 1); S(tink(1700, 0.3), T_POT + 0.02, 1)
S(noise(0.9, 150, 1500, 0.08, 0.5, 0.7), T_SOIL, 1, 0.15)
S(noise(1.1, 600, 5000, 0.08, 0.6, 0.45) * (1 + 0.5 * np.sin(np.arange(ns(1.1)) / SR * 2 * np.pi * 17)), T_WATER, 1, -0.1)
for k in range(5): S(sweep(0.06, 900, 1800, 0.3), T_WATER + 1.0 + k * 0.17, 1, 0.2)
for k in range(4): S(pop(0.35), T_TALK + 0.2 + k * 0.28, 1, 0.3 * np.sin(k))
# months of nothing: leaf rustle, rain + thunder, snowy gust, a lonely cricket
S(noise(0.8, 2000, 8000, 0.1, 0.4, 0.3), T_MONTH + 0.1, 1, -0.3)
S(noise(1.2, 1500, 9000, 0.2, 0.7, 0.35), T_THREE + 0.1, 1, 0.2); S(noise(1.0, 40, 220, 0.01, 0.5, 1.0), T_THREE + 0.5, 1)
S(noise(1.4, 300, 1800, 0.4, 0.8, 0.45), T_SIX + 0.1, 1, -0.2)
for k in range(3): S(chirp(0.15), 22.3 + k * 0.5, 1, 0.4)
# the bush: a big boing + rustle; smirk slide; "lovely" sparkle
S(sweep(0.5, 120, 340, 0.6), T_BUSH, 1); S(noise(0.7, 1500, 7000, 0.02, 0.3, 0.4), T_BUSH + 0.05, 1, 0.2)
S(sweep(0.45, 500, 1400, 0.3), T_SMIRK, 1, 0.3)
for k in range(4): S(tink(4200 + 400 * k, 0.25), T_LOVELY + 0.05 + k * 0.08, 1, 0.3)
# big day: footsteps through the gate, blooms popping open on "packed"
for k in range(10): S(knock(0.3, 140 + 30 * (k % 3)), T_DAY + 0.1 + k * 0.15, 1, 0.4 * np.sin(k))
for k in range(14): S(pop(0.3), T_PACKED + k * 0.09, 1, 0.5 * np.sin(k * 1.7))
for k in range(8): S(tink(3600 + 200 * (k % 4), 0.2), T_PACKED + 0.6 + k * 0.13, 1, 0.4 * np.cos(k))
# hiding: a nervous gulp + a sweat drop plink
S(sweep(0.18, 600, 220, 0.45), T_HIDE + 0.5, 1); S(sweep(0.05, 2400, 1200, 0.3), T_HIDE + 1.5, 1, 0.3)
# the march: heavy steps, then a stop
for k in range(int((T_STOP - T_MARCH) / 0.4) + 1): S(knock(0.8, 85), T_MARCH + k * 0.4, 1, 0.15 * (-1) ** k)
S(knock(1.0, 70), T_STOP, 1); S(noise(0.3, 200, 2000, 0.002, 0.1, 0.4), T_STOP, 1)
# laughter burst: a cymbal swish + bright pops; "until": record-stop
S(I.cymbal(0.4, R, 1.2), T_LAUGH, 0.5)
for k in range(10): S(pop(0.25), T_LAUGH + 0.1 + k * 0.1, 1, 0.5 * np.sin(k * 2.1))
S(sweep(0.55, 900, 60, 0.55), T_UNTIL - 0.1, 1)
# boiled: bubbling cauldron + fire crackle across the kitchen shot
for k in range(60): S(bubble(0.3), 46.6 + 2.35 * R.random(), 1, 0.6 * (R.random() - 0.5))
for k in range(18): S(noise(0.03, 2000, 8000, 0.001, 0.01, 0.4), 46.6 + 2.35 * R.random(), 1, 0.4)
S(knock(0.9, 60), T_BOILED, 1)
# silence: one cricket
for k in range(2): S(chirp(0.18, 4600), T_SILENT + 0.4 + k * 0.22, 1, -0.4)
# the lie: flowers wilt (falling sweeps)
for k in range(6): S(sweep(0.4, 900 - 60 * k, 180, 0.3), T_LIE + 0.1 + k * 0.12, 1, 0.5 * np.sin(k * 1.3))
# honest -> crown: shimmer, gong hit, confetti crackle
for k in range(10): S(tink(3000 + 260 * k, 0.18), T_HONEST + 0.05 + k * 0.1, 1, 0.5 * np.sin(k))
S(knock(0.8, 60), T_CROWN, 1)
for k in range(30): S(noise(0.025, 3000, 9000, 0.001, 0.008, 0.35), T_CROWN + 0.1 + 1.8 * R.random(), 1, R.random() - 0.5)
# last line: a soft seed tick into the dirt (loops into the hook sparkles)
S(knock(0.5, 600), T_DEAD + 0.9, 1)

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
# the hush: music drops out between "until" and "lie"
hush = np.ones(N); hush[ns(T_UNTIL):ns(T_LIE)] = 0.35; hush[ns(T_SILENT):ns(T_LIE)] = 0.0
hush = np.convolve(hush, np.ones(ns(0.15)) / ns(0.15), "same")
music = mus * dbg(-8 * g) * dbg(3) * 0.5 * hush
sfx = np.tanh(sfx * 0.7)
sfx = sfx * min(1.0, 0.6 / max(1e-9, np.abs(sfx).max())) * (np.abs(v).max() / 0.6)
music = music * min(1.0, 0.9 * np.abs(v).max() / max(1e-9, np.abs(music).max()))
mix = v + music + sfx * dbg(-6)
mix *= dbg(-14 - integrated(mix))
mix = np.where(np.abs(mix) > 0.85, np.sign(mix) * (0.85 + 0.13 * np.tanh((np.abs(mix) - 0.85) / 0.13)), mix)
write_wav(sys.argv[3], mix, 16)
print("peak", round(float(np.abs(mix).max()), 3), "LUFS", round(float(integrated(mix)), 1))
