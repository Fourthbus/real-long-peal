"""The real sound of each bell, by averaging every blow of it.

Each touch comes with roughly when every bell struck. The bells ring in ever-changing orders and nobody's timing is perfect,
so when all the blows of one bell are lined up to a fraction of a sample and averaged, that bell adds up and every other one cancels.
Then what has been learnt of the others is taken away first, the blows are lined up again, and so on round."""
import ctypes, pathlib, subprocess, numpy as np, scipy.signal as ss
from numpy.fft import rfft, irfft
from concurrent.futures import ThreadPoolExecutor
HERE = pathlib.Path(__file__).resolve().parent
if not (HERE / 'blows.so').exists(): subprocess.run(['cc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', str(HERE / 'blows.c'), '-o', str(HERE / 'blows.so')], check=True)
sr = 44100; Q = 4; PAD = int(.03 * sr); LEN = int(.35 * sr); NF = 1 << 15
band = ss.butter(3, [500, 6000], 'band', fs=sr, output='sos'); win = np.exp(-np.arange(LEN) / sr / .12).astype(np.float32); win[:40] *= np.linspace(0, 1, 40, dtype=np.float32)
C = ctypes.CDLL(str(HERE / 'blows.so')); L_ = ctypes.c_long; PF = ctypes.POINTER(ctypes.c_float); PL = ctypes.POINTER(L_); PI = ctypes.POINTER(ctypes.c_int); P = lambda a: a.ctypes.data_as(PF)
C.put.argtypes = [PF, L_, L_, PF, L_, PL, PI, PF, L_]; C.take.argtypes = [PF, L_, PF, L_, PL, PI, PF, L_]
pool = ThreadPoolExecutor(4)
def lags(S, tpl):                                                       # where each stretch best fits the pattern, to part of a sample, and how well
    c = irfft(rfft(S, NF, axis=1) * np.conj(rfft(tpl, NF)), NF, axis=1)[:, :2 * PAD]; i = np.clip(c.argmax(1), 1, 2 * PAD - 2); r = np.arange(len(S)); a, b, d = c[r, i - 1], c[r, i], c[r, i + 1]
    f = .5 * (a - d) / (a - 2 * b + d - 1e-20); q = b / np.sqrt((S ** 2).sum(1) * (tpl ** 2).sum() + 1e-20); return i + np.clip(f, -.5, .5), q, b / (tpl * tpl).sum()
def first(X, at):                                                       # a pattern to begin with: the blow most like the others, then the average
    S = np.array([X[i - PAD:i + LEN + PAD] for i in at]); pick = np.random.default_rng(0).choice(len(S), min(48, len(S)), replace=False); P = S[pick]
    j = int(np.argmax([np.median(lags(P, P[j][PAD:PAD + LEN] * win)[1]) for j in range(len(P))])); tpl = P[j][PAD:PAD + LEN] * win
    for it in range(8):
        l, q, _ = lags(S, tpl); keep = q > np.percentile(q, 60 if it < 3 else 25); n = np.round(l).astype(int); tpl = np.mean([S[i][n[i]:n[i] + LEN] for i in np.where(keep)[0]], 0) * win
    return tpl
def finer(h):                                                           # the same sound begun 0, 1/4, 1/2 and 3/4 of a sample later
    n = len(h) + 64; F = rfft(h, n); w = np.arange(len(F)) / n; return [irfft(F * np.exp(-2j * np.pi * w * k / Q), n)[:len(h)].astype(np.float32) for k in range(Q)]
class Blows:
    """x: the recordings end to end; ev: (key, sample) for every blow. H: the average sound of each key, starting PRE samples before the reference moment"""
    def __init__(s, x, ev, L=int(3. * sr), pre=220):
        s.x = x; s.X = ss.sosfiltfilt(band, x).astype(np.float32); s.keys = sorted({k for k, _ in ev}, key=str); s.L, s.pre = L, pre; ok = [(k, i) for k, i in ev if i > 2 * PAD + pre and i + LEN + 2 * PAD < len(x)]
        s.at = {k: np.array([i for q, i in ok if q == k], float) for k in s.keys}; s.amp = {k: np.ones(len(s.at[k])) for k in s.keys}; s.q = {k: np.zeros(len(s.at[k])) for k in s.keys}; s.H = {}; s.r = x
    def begin(s, tpl=None):                                             # tpl: patterns from elsewhere, or none
        def one(k): return k, (tpl[k] if tpl else first(s.X, np.round(s.at[k]).astype(int)))
        s.T = dict(pool.map(one, s.keys)); s.place(s.X, .0)
    def place(s, X, _=0, own=None):
        def one(k):
            at = np.round(s.at[k]).astype(int); S = np.array([X[i - PAD:i + LEN + PAD] for i in at])
            if own is not None: S = S + own[k]
            l, q, a = lags(S, s.T[k]); return k, at + l - PAD, q, a
        for k, at, q, a in pool.map(one, s.keys): s.at[k], s.q[k], s.amp[k] = np.clip(at, PAD + s.pre + 1, len(s.x) - LEN - PAD - 2), q, a
        for k in s.keys: m = np.median(s.amp[k][s.q[k] > np.percentile(s.q[k], 30)]); s.amp[k] = np.clip(s.amp[k] / m, 0, 2.5); s.ok = {k: s.q[k] > max(.12, .45 * np.median(s.q[k])) for k in s.keys}
    def where(s, k):
        p = np.floor(s.at[k] * Q + .5).astype(np.int64); a = np.where(s.ok[k], s.amp[k], 0).astype(np.float32); return p // Q - s.pre, (p % Q).astype(np.int32), a
    def model(s, H=None, keys=None):                                    # every blow, put back where it was
        H = H or s.H; keys = keys or s.keys; N = len(s.x); y = np.zeros(N, np.float32); W = {k: s.where(k) for k in keys}; F = dict(zip(keys, pool.map(lambda k: np.concatenate(finer(H[k])), keys)))
        def part(j):
            for k in keys: n, u, a = W[k]; C.put(P(y), j * N // 4, (j + 1) * N // 4, P(F[k]), s.L, n.ctypes.data_as(ctypes.POINTER(ctypes.c_long)), u.ctypes.data_as(ctypes.POINTER(ctypes.c_int)), P(a), len(n))
        list(pool.map(part, range(4))); return y
    def back(s, r):                                                     # the other way about: what each bell's blows have in common in r
        def one(k):
            n, u, a = s.where(k); g = np.zeros((Q, s.L), np.float32); C.take(P(r), len(r), P(g), s.L, n.ctypes.data_as(ctypes.POINTER(ctypes.c_long)), u.ctypes.data_as(ctypes.POINTER(ctypes.c_int)), P(a), len(n)); m = np.zeros(s.L); M = s.L + 64
            w = np.arange(M // 2 + 1) / M
            for v in range(Q): m += irfft(rfft(g[v], M) * np.exp(2j * np.pi * w * v / Q), M)[:s.L]
            return m.astype(np.float32)
        return dict(zip(s.keys, pool.map(one, s.keys)))
    def solve(s, n=8, lam=.0):                                          # least squares by conjugate gradients: the bells' sounds that together best make the recording
        w = {k: float((s.where(k)[2] ** 2).sum()) + 1e-9 for k in s.keys}; dot = lambda A, B: sum(float(np.dot(A[k].astype(np.float64), B[k])) for k in s.keys)
        if not s.H: s.H = {k: np.zeros(s.L, np.float32) for k in s.keys}
        s.r = s.x - s.model(); g = s.back(s.r); g = {k: g[k] - np.float32(lam * w[k]) * s.H[k] for k in s.keys}; z = {k: g[k] / np.float32(w[k]) for k in s.keys}; p = z; rz = dot(g, z); out = []
        for _ in range(n):
            y = s.model(p); al = rz / (float(np.dot(y.astype(np.float64), y)) + lam * sum(w[k] * float((p[k] ** 2).sum()) for k in s.keys)); s.H = {k: s.H[k] + np.float32(al) * p[k] for k in s.keys}; s.r = s.r - np.float32(al) * y; out.append(round(s.left(), 2))
            g = s.back(s.r); g = {k: g[k] - np.float32(lam * w[k]) * s.H[k] for k in s.keys}; z = {k: g[k] / np.float32(w[k]) for k in s.keys}; q = dot(g, z); p = {k: z[k] + np.float32(q / rz) * p[k] for k in s.keys}; rz = q
        return out
    def refit(s): s.r = s.x - s.model()
    def patterns(s):
        out = {}
        for k in s.keys: h = ss.sosfiltfilt(band, np.r_[np.zeros(2000), s.H[k][:LEN + s.pre + 3000]])[2000 + s.pre:2000 + s.pre + LEN]; out[k] = (h * win).astype(np.float32)
        return out
    def again(s):                                                       # line up once more, each blow with all the other bells taken away
        s.T = s.patterns(); R = ss.sosfiltfilt(band, s.r).astype(np.float32); own = {}
        for k in s.keys:
            h = ss.sosfiltfilt(band, np.r_[np.zeros(3000), s.H[k][:LEN + PAD + s.pre + 3000]])[3000 + s.pre - PAD:3000 + s.pre + LEN + PAD] if s.pre >= PAD else np.r_[np.zeros(PAD - s.pre), ss.sosfiltfilt(band, np.r_[np.zeros(3000), s.H[k][:LEN + PAD + s.pre + 3000]])[3000:3000 + s.pre + LEN + PAD]]
            own[k] = np.array([a * ok * np.interp(np.arange(len(h)) - (i - np.round(i)), np.arange(len(h)), h) for i, a, ok in zip(s.at[k], s.amp[k], s.ok[k])], np.float32)
        s.place(R, own=own)
    def left(s, lo=None): return 10 * np.log10(float(np.mean(s.r[sr * 5:-sr * 5] ** 2)) / float(np.mean(s.x[sr * 5:-sr * 5] ** 2)))
