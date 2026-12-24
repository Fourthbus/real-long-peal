"""From the average of each bell's blows to the samples the page plays.

What every blow of a bell has in common comes out of avg.py. It is clean for the first second or so, then sinks into what is left of the other bells,
so from there each note is carried on at its own pitch and rate. That is only about half of a real blow: the rest differs every time, because the sound
also reaches the listener off walls and off a dozen moving bells. Here each take gets its own such part: the same sound again along forty paths that
slowly change length, as loud, band by band and moment by moment, as the varying part was measured to be."""
import numpy as np, scipy.signal as ss
from concurrent.futures import ThreadPoolExecutor
sr = 44100; NW, HOP = 4096, 256; WIN = np.hanning(NW + 1)[:-1]
def stft(x): p = np.pad(x, (NW, NW)); I = np.arange(0, len(p) - NW, HOP); return np.fft.rfft(np.lib.stride_tricks.sliding_window_view(p, NW)[I] * WIN, axis=1)
def istft(X, n):
    y = np.zeros(len(X) * HOP + NW); s = np.zeros_like(y)
    for i, f in enumerate(np.fft.irfft(X, NW, axis=1)): y[i * HOP:i * HOP + NW] += f * WIN; s[i * HOP:i * HOP + NW] += WIN ** 2
    return (y / np.maximum(s, 1e-3))[NW:NW + n]
OCT = np.array([100, 220, 450, 900, 1800, 3600, 7200, 16000.]); MID = np.sqrt(OCT[:-1] * OCT[1:])
FADE = np.array([10, 11.5, 14.5, 16, 17, 19, 22.])                        # how fast each octave dies late in a blow, in dB a second: the tenor's two solo blows and all the bells together agree
def carry(h, secs, quick=1.):
    """h starts at the clapper. Each narrow band is followed until it nears the noise, then goes on turning as it was, dying at the usual rate"""
    X = stft(h); t = (np.arange(len(X)) * HOP - NW / 2) / sr; P = abs(X) ** 2; Ps = ss.convolve(P, np.ones((5, 3)) / 15, 'same'); N = np.median(P[(t > 2.3) & (t < 3.0)], 0) / np.log(2); N = ss.convolve(N, np.ones(9) / 9, 'same')
    m = int(secs * sr / HOP) + NW // HOP + 2; fr = np.fft.rfftfreq(NW, 1 / sr); Y = np.zeros((m, X.shape[1]), complex); Y[:min(m, len(X))] = X[:m]; a = int(np.searchsorted(t, .06)); rate = np.interp(np.log(np.maximum(fr, 50)), np.log(MID), FADE) * quick
    for b in range(X.shape[1]):
        low = np.where(Ps[a:, b] < N[b] * 5)[0]; e = min(a + (low[0] if len(low) else 10 ** 6), int(np.searchsorted(t, 1.2)))
        if e - a < 8: Y[e:, b] *= np.exp(-np.arange(m - e) * HOP / sr / .05); continue                     # never clear of the noise: let it go
        s = max(a, e - 50); g = X[s:e, b]; w = np.angle(np.sum(g[1:] * np.conj(g[:-1]))); k = np.arange(1, m - e + 1); u = g[-1] / (abs(g[-1]) + 1e-30); lvl = np.sqrt(Ps[max(s, e - 25):e, b].mean() * 10 ** (-rate[b] * 12 * HOP / sr / 10))
        Y[e:, b] = lvl * u * np.exp(1j * w * k) * 10 ** (-rate[b] * k * HOP / sr / 20)
    return istft(Y, int(secs * sr))
LAGT = np.array([.006, .012, .023, .035, .046, .06, .08, .11, .15, .2, .27, .37, .49, .65, .9, 1.2, 1.6, 2.2, 3., 5., 8.])
def bands(ed): return [ss.butter(3, [max(a, 40), min(b, 20000)], 'band', fs=sr, output='sos') for a, b in zip(ed[:-1], ed[1:])]
def level(x, T, wide=.02):                                                 # power around each moment
    c = np.cumsum(np.r_[0, x ** 2]); i = np.clip(((T - wide / 2) * sr).astype(int), 0, len(x) - 2); j = np.clip(((T + wide / 2 + T * .15) * sr).astype(int), i + 1, len(x) - 1); return (c[j] - c[i]) / (j - i)
def paths(h, rnd, n=40, speed=.8):
    """the same sound along n ways round the belfry, each a little longer or shorter from moment to moment"""
    N = len(h); up = ss.resample_poly(h, 4, 1); y = np.zeros(N); t = np.arange(N) / sr
    for _ in range(n):
        d = rnd.exponential(.022) + .003; v = rnd.normal(0, speed) / 343; per = rnd.uniform(1.5, 3); ph = rnd.uniform(0, 6.28); delay = d + v * per / 6.28 * (np.sin(6.28 * t / per + ph) - np.sin(ph)); p = np.maximum(t - np.maximum(delay, .001), 0) * sr * 4; i = np.minimum(p.astype(int), len(up) - 2); y += rnd.normal() * np.exp(-d / .05) * (up[i] + (p - i) * (up[i + 1] - up[i])) * (t > delay)
    return y
def vary(h, ratio, ed, rnd):
    """ratio[band, moment]: the varying part's power over the steady part's"""
    v = paths(h, rnd); y = np.zeros_like(h)
    for j, sos in enumerate(bands(ed)):
        a, b = ss.sosfiltfilt(sos, h), ss.sosfiltfilt(sos, v); g = np.sqrt(ratio[j] * (level(a, LAGT) + 1e-14) / (level(b, LAGT) + 1e-14)); y += b * np.interp(np.arange(len(h)) / sr, np.r_[0, LAGT], np.r_[g[0] * .5, g])
    return y
def settle(y, shape, moments, quick=1.):
    """from a quarter of a second on, each octave falls as measured. shape[octave, moment]: dB, all the bells together"""
    T = np.r_[np.arange(.3, 1, .1), np.arange(1.2, 8, .4)]; T = T[T < len(y) / sr - .3]; out = np.zeros_like(y); t = np.arange(len(y)) / sr
    for j, sos in enumerate(bands(OCT)):
        b = ss.sosfiltfilt(sos, y); L = lambda tt: 10 * np.log10(level(b, np.asarray(tt), .12) + 1e-16); ref = np.mean(L(np.array([.12, .17, .22]))); want = np.interp(T, moments, shape[j]) - np.interp(.17, moments, shape[j]); late = T > moments[-1]
        want[late] = shape[j][-1] - np.interp(.17, moments, shape[j]) - FADE[j] * (T[late] - moments[-1]); g = np.clip(want * quick - (L(T) - ref), -14, 14); g = np.convolve(np.r_[g[0], g, g[-1]], [.25, .5, .25], 'valid'); out += b * 10 ** (np.interp(t, np.r_[0, .24, T], np.r_[0, 0, g]) / 20)
    return out

NOTES = np.array([.25, .5, .6, .75, 1, 1.5])                              # hum, prime, tierce, quint, nominal, superquint, against the nominal
def level_of(h, f, wide=.03):
    n = int(.8 * sr); y = h[900:900 + n]; y = y * np.hanning(len(y)); P = np.abs(np.fft.rfft(y, 1 << 17)) ** 2; fr = np.fft.rfftfreq(1 << 17, 1 / sr); m = np.where(abs(fr / f - 1) < wide)[0]; i = m[P[m].argmax()]; return 10 * np.log10(P[abs(fr - fr[i]) < 4].sum() + 1e-20), fr[i]
def least(gain, n=8192):                                                   # a filter with this gain (dB, at each rfft bin) that rings on after a sound and never before it
    c = np.fft.irfft(gain / 8.686); w = np.zeros(n); w[0] = w[n // 2] = 1; w[1:n // 2] = 2; return np.fft.irfft(np.exp(np.fft.rfft(c * w)), n)
def even(H, nominal, much=.85):
    """One microphone in one spot makes some notes of some bells far too weak or too strong. H[bell, stroke]: each note is brought most of the way
    to where the twelve bells together say it should be, and above those notes each bell's spectrum is brought to a smooth curve. Returns the new H and what was done"""
    L = {k: [level_of(h, nominal[k[0]] * r) for r in NOTES] for k, h in H.items()}; x = lambda b: np.log2(nominal[b] / 1000); out, did = {}, {}
    rel = {k: np.array([v[0] for v in L[k]]) - np.mean([L[(k[0], s)][4][0] for s in (0, 1)]) for k in H}; keys = list(H); X = np.array([x(k[0]) for k in keys]); fit = [np.polyfit(X, [rel[k][j] for k in keys], 1) for j in range(len(NOTES))]
    edge = 60 * 2 ** (np.arange(0, 49) / 6); mid = np.sqrt(edge[:-1] * edge[1:]); fr = np.fft.rfftfreq(8192, 1 / sr); g3 = np.exp(-.5 * (np.arange(-3, 4) / 1.) ** 2); g3 /= g3.sum()
    for k, h in H.items():
        f0 = nominal[k[0]]; pts = []
        for j in range(len(NOTES)):
            g = float(np.clip(much * (np.polyval(fit[j], x(k[0])) - rel[k][j]), -12, 12)); f = L[k][j][1]; pts += [(f * .965, g), (f * 1.035, g)]
        P = np.abs(np.fft.rfft(h[600:600 + 22050] * np.hanning(22050))) ** 2; F = np.fft.rfftfreq(22050, 1 / sr); up = [m for m in range(len(mid)) if f0 * 1.62 < mid[m] < 14500]; v = np.array([10 * np.log10(P[(F >= edge[m]) & (F < edge[m + 1])].mean() + 1e-20) for m in up]); u = np.log2(mid[up]); want = np.polyval(np.polyfit(u, v, 3), u)
        pts += list(zip(mid[up], np.clip(much * (want - v), -10, 10))); f, g = np.array(sorted(pts)).T; q = np.log2(np.maximum(fr, 30)); fine = np.linspace(np.log2(30), np.log2(22050), 600); G = np.interp(fine, np.log2(f), g); G = np.convolve(np.pad(G, 5, 'edge'), np.hanning(13)[1:-1] / np.hanning(13)[1:-1].sum(), 'valid')
        gain = np.interp(q, fine, G); out[k] = ss.fftconvolve(h, least(gain))[:len(h)]; did[k] = (np.array(rel[k]), np.round(v - want, 1))
    return out, did
