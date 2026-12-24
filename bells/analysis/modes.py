"""Finds every note in the two blows the tenor rang alone, and writes tenor.json for model.py. Needs b.wav.

The sound is cut into bands 120 Hz wide. In each, ESPRIT (Roy and Kailath, 1989) finds the pitch and rate of decay of up to
18 notes at once, close pairs included, and least squares gives how loud each was as the clapper landed. A note that dies is
kept and noise that doesn't is dropped, so the bells come out clean, and they ring on past the end of the recording."""
import json, pathlib, numpy as np, scipy.signal as ss
from onset import sr, load
from forge import contact_time
def esprit(x, K):
    L = len(x) // 3; H = np.lib.stride_tricks.sliding_window_view(x, L).T; U = np.linalg.eigh(H @ H.conj().T)[1][:, -K:]
    return np.linalg.eigvals(np.linalg.lstsq(U[:-1], U[1:], rcond=None)[0])
def notes(y, low=90, high=9500, wide=120., rate=300.):
    out = []; t = np.arange(len(y)) / sr; D = int(sr / rate); fs = sr / D; h = ss.firwin(12 * D + 1, 125, fs=sr)
    for a in np.arange(low, high, wide):
        c = a + wide / 2; z = ss.fftconvolve(y * np.exp(-2j * np.pi * c * t), h, 'same')[::D]; s = int(.02 * fs); z = z[s:-6]
        p = esprit(z, 14 if a < 2500 else 18); d, f = np.log(np.abs(p)) * fs, np.angle(p) / (2 * np.pi) * fs; ok = (d < -.25) & (d > -60) & (np.abs(f) < wide / 2 + 8); d, f = d[ok], f[ok]
        if not len(d): continue
        u = (np.arange(len(z)) + s) / fs; A = np.linalg.lstsq(np.exp(np.outer(u, d + 2j * np.pi * f)), z, rcond=1e-3)[0]
        out += [(float(c + q), float(-6.9078 / r), float(2 * v.real), float(2 * v.imag)) for q, r, v in zip(f, d, A) if abs(q) <= wide / 2 and abs(v) * np.exp(.02 * r) > 1e-5]
    return out                                                         # pitch, seconds to fall 60 dB, and its size as a complex number
if __name__ == '__main__':
    x = load('b').astype(float); x -= x.mean(); blows = [notes(x[(a := contact_time(x, t)):a + int(1.9 * sr)]) for t in (159.611, 161.897)]
    q = np.array([(f, T, np.hypot(a, b)) for m in blows for f, T, a, b in m]); life = []
    for c in np.geomspace(140, 9000, 14):                             # how long the notes in each region last, as a middle value
        k = q[(q[:, 0] > c / 1.25) & (q[:, 0] < c * 1.25)]; k = k[np.argsort(k[:, 1])]; w = np.cumsum(k[:, 2] ** 2 * np.minimum(k[:, 1], 1)); life.append((float(c), float(k[np.searchsorted(w, w[-1] / 2), 1])))
    rest = []
    for t, m in zip((159.611, 161.897), blows):                       # the blow less its notes
        y = x[(a := contact_time(x, t)):a + int(1.9 * sr)].copy(); u = np.arange(len(y)) / sr
        for f, T, re, im in m: y -= np.real((re + 1j * im) * np.exp((-6.9078 / T + 2j * np.pi * f) * u))
        rest.append(np.round(y * 131068).clip(-32767, 32767).astype(np.int16))
    np.savez_compressed(pathlib.Path(__file__).parent / 'rest.npz', a=rest[0], b=rest[1])
    (pathlib.Path(__file__).parent / 'tenor.json').write_text(json.dumps(dict(nominal=588.8, life=life, blows=blows)))
