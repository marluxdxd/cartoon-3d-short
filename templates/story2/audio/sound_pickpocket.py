# Sound for "The Polite Pickpocket": an original sneaky caper score (pizzicato walking bass, plucked strings, a
# woodwind melody, brushes, music box), comic stings for the cheers and the laughing police, a dark foggy-night turn
# with creaking doors, ticking for the reveal and a jaunty reprise. Per-event SFX + a whoosh on every whip cut and
# across the loop seam. Voice unchanged, music ducked under speech, -14 LUFS.
import json, numpy as np, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from dsp import SR, ns, rng, pan, place, fades, dbg, lp, hp, bp, modal, write_wav, read_wav, integrated, make_ir, convolve_st
import instruments as I

FPS = 30
TOTAL = 1780
DUR = TOTAL / FPS
N = ns(DUR)
R = rng(57)
m2f = I.m2f
WHIPS = [62, 199, 303, 376, 428, 487, 586, 758, 817, 869, 958, 1070, 1135, 1204, 1276, 1309, 1384, 1450, 1510, 1560, 1624, 1716]
FLASH = 141 / FPS
T_LIFT, T_MAILED, T_MANNERS, T_COIN, T_RING, T_LETTER, T_NOTE = 1.0, 3.0, 5.62, 6.76, 7.6, 8.5, 10.78
T_NEWS, T_CALLED, T_POLICE, T_ARREST, T_NICE, T_SOON, T_BEGGING = 12.6, 14.32, 16.24, 17.68, 18.68, 19.52, 23.64
T_50, T_100, T_200, T_NOBODY, T_WHY, T_THEN, T_EMPTIED, T_ONCE = 25.26, 25.82, 26.46, 27.32, 28.96, 31.92, 34.48, 34.92
T_SMASHED, T_BROKEN, T_OPENED, T_PILLOW, T_TOLD, T_NEVER = 35.84, 37.0, 38.74, 40.66, 42.52, 43.76
T_COINS, T_KEYS, T_ADDRESS, T_KEY, T_PRESS, T_WAX, T_COPY, T_POST = 44.48, 45.54, 47.14, 48.04, 48.48, 49.2, 49.82, 50.46
T_NOTHING, T_LOCKS, T_TWOH, T_CLEANED, T_STOLE, T_DAY = 52.0, 53.62, 54.14, 55.34, 57.38, 58.72

mus = np.zeros((2, N))
def note(x, t, g=1.0, p=0.0):
    if 0 <= t < DUR: place(mus, pan(x, p), t, g)
SCALE = [50, 52, 53, 55, 57, 58, 61, 62, 64, 65, 67, 69, 70, 73, 74]  # D harmonic minor-ish, sneaky
def pizz(m, vel=0.55, dur=0.35): return I.pluck(m2f(m), vel, R, dur, 0.4, 0.2)
def caper(t0, t1, bpm=116, vel=0.6, mel=True, base=0):
    q = 60 / bpm; k = 0
    bass = [38, 45, 41, 45, 38, 45, 40, 44]
    line = [7, 8, 9, 8, 7, 4, 5, 7, 9, 11, 9, 8, 7, 6, 7, 4]
    while t0 + k * q / 2 < t1 - 0.05:
        tq = t0 + k * q / 2
        if k % 2 == 0: note(pizz(bass[(k // 2) % 8] + base, vel, 0.4), tq, 0.5, -0.15)
        if k % 4 == 2: note(I.brush(vel * 0.5, R, 0.2), tq, 0.3, 0.2)
        if k % 2 == 1: note(pizz(SCALE[[4, 7, 9, 7][(k // 2) % 4]] + base, vel * 0.5, 0.25), tq, 0.2, 0.3)
        if mel and k % 2 == 0 and (k // 2) % 8 not in (3, 7): note(I.fife(m2f(SCALE[line[(k // 2) % 16]] + 12 + base), q * 0.75, vel * 0.42, R), tq, 0.18, 0.05)
        k += 1
def stab(t, ms, g=0.35):
    for m in ms: note(I.brass(m2f(m), 0.28, 0.9, R, "stab"), t, g * 0.45)
def musicbox(t0, ms, step=0.24, g=0.22):
    for k, m in enumerate(ms): note(I.musicbox(m2f(m), 0.5, R, 1.2), t0 + k * step, g, 0.25 * np.sin(k))
def ticks(t0, t1, q=0.5, g=0.22):
    k = 0
    while t0 + k * q < t1: note(I.pluck(m2f(86 if k % 2 else 81), 0.35, R, 0.08, 0.9, 0.05), t0 + k * q, g, 0.3 * (-1) ** k); k += 1

# the hook + the polite thief: a sneaky caper
caper(0.0, T_NEWS - 0.1, 116, 0.6)
note(I.glock(m2f(86), 0.6, R, 1.4), T_MANNERS, 0.25)
# the newspapers go wild: brighter, faster, a fanfare stab
stab(T_NEWS, [62, 66, 69], 0.4); stab(T_CALLED, [64, 67, 71, 76], 0.4)
caper(T_NEWS + 0.15, T_POLICE - 0.05, 132, 0.62, base=2)
# the police laugh: comic stabs, a boing on "being nice?"
stab(T_POLICE + 0.3, [62, 65, 69], 0.42); stab(T_POLICE + 0.62, [64, 67, 71], 0.38)
note(I.cymbal(0.4, R, 1.2), T_NICE, 0.25)
# rich ladies parading: a swaggering, tiptoeing version
caper(T_SOON - 0.05, T_50 - 0.05, 104, 0.58, base=-2)
# fifty, a hundred, two hundred: rising bell hits
for k, t0 in enumerate([T_50, T_100, T_200]): note(I.glock(m2f(81 + 4 * k), 0.6, R, 1.2), t0, 0.3); note(I.timpani(m2f(38 + 3 * k), 0.7, R, 0.6), t0, 0.35)
# "nobody asked the obvious question": ominous drone + a low bell
place(mus, I.pad([m2f(m) for m in [38, 45, 50, 51]], T_THEN - T_NOBODY, 0.5, R, warm=500), T_NOBODY, 0.5)
note(I.vibes(m2f(62), 0.7, R, 2.5), T_NOBODY + 0.1, 0.3); note(I.vibes(m2f(63), 0.5, R, 2.5), T_NOBODY + 0.12, 0.2)
musicbox(T_WHY, [74, 73, 70, 69, 66, 65, 70, 69], 0.3, 0.2)
# the foggy night: dark pad, slow heartbeat drum, a crash on "all at once"
place(mus, I.pad([m2f(m) for m in [38, 44, 50, 53]], T_NEVER - T_THEN, 0.45, R, warm=600), T_THEN, 0.45)
for k in range(10): note(I.timpani(m2f(33), 0.6, R, 0.4), T_THEN + k * 0.6, 0.35); note(I.timpani(m2f(33), 0.45, R, 0.4), T_THEN + k * 0.6 + 0.2, 0.25)
note(I.cymbal(0.7, R, 2.0), T_ONCE, 0.35); stab(T_ONCE, [50, 53, 56], 0.5)
stab(T_TOLD, [50, 53, 56, 59], 0.5); note(I.timpani(m2f(36), 1.0, R, 1.4), T_TOLD, 0.55)
# the reveal: ticking bed, a bell on "keys", plucks for the wax trick
ticks(T_NEVER, T_TWOH - 0.2, 0.5, 0.22)
note(I.vibes(m2f(86), 0.8, R, 2.5), T_KEYS, 0.35); note(I.glock(m2f(93), 0.6, R, 1.5), T_KEYS, 0.25)
for k in range(12): note(pizz(SCALE[(k * 3) % 12] + 12, 0.45, 0.3), T_ADDRESS + k * 0.42, 0.2, 0.3 * np.sin(k))
# two hundred homes: a sting, then the jaunty caper returns to loop
stab(T_TWOH, [62, 65, 69, 74], 0.45); note(I.cymbal(0.5, R, 1.5), T_TWOH, 0.3)
caper(T_TWOH + 0.4, DUR - 0.05, 116, 0.62)
mus = convolve_st(mus, make_ir(1.3, 6)) * 0.35 + mus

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
    return fades((lo * 0.8 + mid * (0.2 + 0.8 * u)) * np.sin(np.pi * u) ** 2.2 * v, 0.01, 0.05)
def pop(v=0.4): return sweep(0.08, 400, 1400, v)
def jingle(t0, n=5, v=0.3, f0=3200):
    for k in range(n): S(tink(f0 + 700 * R.random(), v), t0 + k * 0.045 + 0.02 * R.random(), 1, 0.4 * (R.random() - 0.5))
def paper(v=0.35, d=0.25): return noise(d, 1500, 7000, 0.01, d * 0.4, v)
def creak(v=0.35):
    n = ns(0.7); t = np.arange(n) / SR; f = 180 + 120 * np.sin(t * 9) + 60 * t
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 38 * t)))
    return fades(bp(x, 200, 2500) * v * np.sin(np.pi * t / 0.7), 0.01, 0.05)
def click(v=0.5): return fades(knock(v, 2600)[: ns(0.06)] + knock(v * 0.7, 1400)[: ns(0.06)], 0.0005, 0.01)
def coo(v=0.2):
    n = ns(0.35); t = np.arange(n) / SR; f = 300 + 40 * np.sin(t * 20)
    return fades(np.sin(2 * np.pi * np.cumsum(f) / SR) * v * np.sin(np.pi * t / 0.35) ** 2, 0.01, 0.03)

for i, c in enumerate(WHIPS): S(whoosh(0.42, 0.5), c / FPS - 0.24, 0.55, 0.35 if i % 2 else -0.35)
S(whoosh(0.42, 0.5), DUR - 0.24, 0.55, 0.35); S(whoosh(0.42, 0.5)[ns(0.24):], 0.0, 0.55, 0.35)
S(whoosh(0.6, 0.45), FLASH - 0.35, 0.5)
# the lift (hook + end): a deft swish, a coin jingle, a pop
for t0 in [T_LIFT, T_STOLE]: S(sweep(0.18, 1800, 600, 0.3), t0 - 0.05, 1); jingle(t0 + 0.05, 4, 0.22); S(pop(0.3), t0 + 0.2, 1)
# street life: pigeons cooing, a shop bell, a cart clatter (day scenes only)
for t0 in [0.6, 5.2, 9.3, 13.4, 20.4, 23.1, 29.6, 52.8, 56.2]: S(coo(0.16), t0, 1, 0.5 * np.sin(t0))
for t0 in [2.2, 11.6, 21.6, 53.4]: S(tink(2400, 0.22), t0, 1, -0.4); S(tink(3020, 0.18), t0 + 0.12, 1, -0.4)
# posting: envelope slides in, the box clunks
for t0 in [T_MAILED, T_POST]: S(paper(0.3, 0.2), t0, 1); S(knock(0.5, 420), t0 + 0.32, 1)
S(tink(4200, 0.3), T_MANNERS, 1, 0.2)
# the returned wallet: coin clinks, ring ting, letter flutter, the note unfolded
jingle(T_COIN, 4, 0.3); S(tink(3600, 0.45), T_RING, 1); S(paper(0.3, 0.3), T_LETTER, 1); S(pop(0.25), T_LETTER + 0.1, 1); S(paper(0.35, 0.35), T_NOTE - 0.1, 1)
# newspapers: flapping pages, cheers (pops), a whistle
for k in range(10): S(paper(0.25, 0.15), T_NEWS + k * 0.18, 1, 0.5 * np.sin(k))
for k in range(12): S(pop(0.22), T_CALLED + 0.1 * k + 0.05 * R.random(), 1, 0.5 * np.sin(k * 2.1))
S(sweep(0.4, 1400, 2800, 0.25), T_CALLED + 0.3, 1, 0.3)
# the police: laughter pops, a boing on "being nice?"
for k in range(14): S(pop(0.25), T_POLICE + 0.35 + k * 0.09, 1, 0.5 * np.sin(k * 1.7))
S(sweep(0.4, 160, 520, 0.4), T_NICE, 1)
# open purses: coin jingles as the ladies sway
for k in range(4): jingle(T_SOON + 0.8 + k * 1.1, 3, 0.18)
jingle(T_BEGGING, 6, 0.22)
# the pile of wallets: thuds + a till-bell ding each time
for t0 in [T_50, T_100, T_200]: S(knock(0.6, 140), t0, 1); S(tink(3400, 0.35), t0 + 0.05, 1)
for k in range(5): S(pop(0.2), T_WHY + 0.2 + k * 0.15, 1, 0.5 * np.sin(k))
# the foggy night: an owl, doors creaking open, a hit on "all at once"
S(sweep(0.35, 420, 380, 0.25), T_THEN + 0.2, 1, -0.4); S(sweep(0.5, 400, 330, 0.25), T_THEN + 0.65, 1, -0.4)
for k in range(5): S(creak(0.3), T_EMPTIED - 1.2 + k * 0.32, 1, 0.6 * np.sin(k * 1.4))
S(knock(1.0, 70), T_ONCE, 1)
S(tink(3000, 0.25), T_SMASHED + 0.2, 1, 0.3); S(knock(0.5, 300), T_BROKEN + 0.1, 1); S(knock(0.45, 300), T_BROKEN + 0.3, 1)
# the lock: key scrapes in, turns, clicks open, the door creaks
S(noise(0.35, 2500, 7000, 0.02, 0.15, 0.3), 37.9, 1); S(click(0.6), T_OPENED + 0.2, 1); S(creak(0.3), T_OPENED + 0.4, 1)
# the pillow note + the sting
S(paper(0.25, 0.2), T_PILLOW, 1)
# never wanted the coins: coins tossed and rolling; wanted the keys: a key jingle + ding
for k in range(6): S(tink(2800 + 400 * k, 0.22), T_COINS + 0.05 + k * 0.07, 1, 0.5 * np.sin(k)); S(knock(0.2, 1800), T_COINS + 0.45 + k * 0.05, 1)
jingle(T_KEYS - 0.05, 6, 0.28, 3600)
# the wax trick: wallet snaps open, squish into wax, the file rasps
S(knock(0.4, 700), T_ADDRESS - 0.2, 1); S(noise(0.25, 200, 1500, 0.02, 0.1, 0.5), T_PRESS + 0.2, 1)
for k in range(6): S(noise(0.07, 2500, 9000, 0.005, 0.03, 0.35), T_COPY + k * 0.11, 1, 0.2)
# nobody changed their locks: a happy lock click; two hundred homes: a big key-jingle shimmer
S(click(0.6), T_LOCKS, 1, -0.2)
for k in range(24): S(tink(3000 + 1600 * R.random(), 0.15), T_TWOH + 0.02 * k + 0.02 * R.random(), 1, R.random() - 0.5)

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
music = mus * dbg(-8 * g) * dbg(3) * 0.5
sfx = np.tanh(sfx * 0.7)
sfx = sfx * min(1.0, 0.6 / max(1e-9, np.abs(sfx).max())) * (np.abs(v).max() / 0.6)
music = music * min(1.0, 0.9 * np.abs(v).max() / max(1e-9, np.abs(music).max()))
mix = v + music + sfx * dbg(-6)
mix *= dbg(-14 - integrated(mix))
mix = np.where(np.abs(mix) > 0.85, np.sign(mix) * (0.85 + 0.13 * np.tanh((np.abs(mix) - 0.85) / 0.13)), mix)
write_wav(sys.argv[3], mix, 16)
print("peak", round(float(np.abs(mix).max()), 3), "LUFS", round(float(integrated(mix)), 1))
