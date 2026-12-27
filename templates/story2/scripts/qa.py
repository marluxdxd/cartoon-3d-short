import glob, sys, numpy as np
from PIL import Image
sys.path.insert(0, '.')
fs = sorted(glob.glob(sys.argv[1] + '/*.png')); a = np.stack([np.asarray(Image.open(f).convert('L'), float) for f in fs])
cuts = set(int(x) for x in sys.argv[2].split(','))
n = len(a); d = np.abs(np.diff(a, axis=0)).mean(axis=(1, 2))
print('frames', n, 'black', [i for i in range(n) if a[i].mean() < 15], 'white', [i for i in range(n) if a[i].mean() > 240])
run = 0; fr = []
for i, x in enumerate(d):
    run = run + 1 if x < 0.12 else 0
    if run == 12: fr.append(i - 11)
print('frozen runs', fr)
# A-B-A flicker per 12x12 block: frame i differs from both neighbours, neighbours agree
B = 12; H, W = a.shape[1] // B, a.shape[2] // B
blk = a[:, :H * B, :W * B].reshape(n, H, B, W, B).mean(axis=(2, 4))
flick = []
for i in range(1, n - 1):
    if any(abs(i - c) <= 1 for c in cuts): continue
    d1 = np.abs(blk[i] - blk[i - 1]); d2 = np.abs(blk[i] - blk[i + 1]); d0 = np.abs(blk[i + 1] - blk[i - 1])
    m = (d1 > 18) & (d2 > 18) & (d0 < 6)
    if m.sum() >= 1: flick.append((i, int(m.sum())))
print('flicker frames', flick[:60], 'count', len(flick))
pops = [i + 1 for i in range(1, len(d) - 1) if d[i] > 22 and (i + 1) not in cuts and i not in cuts]
print('big jumps (non-cut)', pops)
