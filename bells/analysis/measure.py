"""Measures each bell's notes in the recordings and writes measured.json for forge.py.

From b.wav (rounds on the back ten): how loud each note is and how fast it dies, taken as the middle value over
every row, so that whatever the other bells are doing mostly cancels out. Needs b_strikes.npy, from trans.py.
From o.wav (outside, the light eight: 2 to 9 with the 6 flat): the pitch and loudness of each note, averaged over the clip."""
import json, numpy as np, scipy.signal as ss
from scipy.optimize import nnls
from concurrent.futures import ProcessPoolExecutor
from onset import sr, load
from dec import refine_onset
from forge import DOVE, UPPER, family
SHARP = 1.0027                                                       # the recordings run this much sharp of Dove's figures
def line(spec, f, tol, w=3.):
    q, S = spec; m = np.where(abs(q - f) < tol)[0]; f1 = q[m[S[m].argmax()]]; near = S[abs(q - f1) <= w].mean(); d = abs(q - f1); bg = np.percentile(S[(d > w + 3) & (d < w + 30)], 35)
    return float(f1), float(10 * np.log10(max(near - bg, 1e-20))), float(10 * np.log10(near / bg))
def spectrum(x, n=1 << 16):
    h = np.hanning(n); return np.fft.rfftfreq(n, 1 / sr), np.mean([np.abs(np.fft.rfft(x[i:i + n] * h)) ** 2 for i in range(0, len(x) - n + 1, n // 4)], 0) / (h ** 2).sum()
def clashes(b, f, bells, width, many): return any(abs(DOVE[c] * r * SHARP - f) < width for c in bells if c != b for r in family(c)[:many])
def bell(b):
    x = load('b'); x -= x.mean(); spec = spectrum(x[:152 * sr]); fs = sr / 20; tt = np.arange(int(2.1 * fs)) / fs; blows = refine_onset(x, np.load('b_strikes.npy')[:, b - 3]); rows = []
    for j, r in enumerate(family(b)[:13]):
        f = DOVE[b] * r * SHARP; f1 = line(spec, f, max(3, .0035 * f) if j < 9 else .008 * f)[0]
        z = ss.sosfiltfilt(ss.butter(4, 400, fs=sr, output='sos'), x * np.exp(-2j * np.pi * f1 * np.arange(len(x)) / sr))[::20]; e = np.abs(ss.sosfiltfilt(ss.butter(3, 7, fs=fs, output='sos'), z)) ** 2
        ix = (blows * fs).astype(int); ix = ix[(ix > 5) & (ix + len(tt) < 152 * fs)]; E = np.median([e[i:i + len(tt)] for i in ix], 0) / np.log(2)
        pre = np.median([e[i - int(.06 * fs):i - int(.02 * fs)].mean() for i in ix if i > 200]) / np.log(2); k = (tt > .08) & (tt < 1.6); w = 1 / (E[k] + E[k].max() * .02); best = None
        for T in np.geomspace(.5, 14, 60):
            X = np.stack([np.exp(-13.8156 * tt[k] / T), np.ones(k.sum())], 1); c, _ = nnls(X * w[:, None], E[k] * w); miss = np.mean((X @ c * w - E[k] * w) ** 2)
            if best is None or miss < best[0]: best = miss, T, c[0]
        rows.append(dict(f=f1, T=float(best[1]), A=float(10 * np.log10(best[2] + 1e-14)), rise=float(10 * np.log10(E[(tt > .03) & (tt < .12)].mean() / (pre + 1e-14))), clash=clashes(b, f, range(3, 13), 10, 13)))
    return rows
if __name__ == '__main__':
    out = {'outside': {}}
    with ProcessPoolExecutor(4) as pool: out['bells'] = dict(zip(map(str, range(3, 13)), pool.map(bell, range(3, 13))))
    spec = spectrum(load('o')); eight = [2, 3, 4, 5, '6flat', 7, 8, 9]
    for b in eight:
        out['outside'][{'6flat': '6b'}.get(b, str(b))] = [dict(zip(('f', 'dB', 'snr'), line(spec, DOVE[b] * r * SHARP, max(3, .004 * DOVE[b] * r))), clash=clashes(b, DOVE[b] * r * SHARP, eight, 9, 9)) for r in family(b)[:9]]
    json.dump(out, open('measured.json', 'w'), indent=0)
