"""Makes ../belfry from recordings of whole touches: python3 belfry.py <folder>

The folder holds NAME.wav (mono, 44,100 Hz) and NAME.csv for each touch: one line a blow, "bell,milliseconds", bells numbered from 1 to 12, the times within
about 30 ms and handstroke first. They should all be from one evening, because the bells change pitch a little with the weather. Fourteen hundred rows take about five minutes."""
import csv, pathlib, subprocess, sys, numpy as np, scipy.signal as ss
from scipy.optimize import nnls
import avg, fresh
DOVE = {1: 1771, 2: 1578, 3: 1476, 4: 1324, 5: 1175, 6: 1101, '6flat': 1047, 7: 989, 8: 880.5, 9: 785.5, 10: 737, 11: 661, 12: 587.5}        # each bell's nominal, in Hz
sr = 44100; db = lambda a: 10 * np.log10(np.asarray(a) + 1e-9)
def touches(folder):
    x, ev, at = [], [], 0
    for f in sorted(pathlib.Path(folder).glob('*.csv')):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f.with_suffix('.wav')), '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout; y = np.frombuffer(raw, np.float32); seen = {}
        for b, ms in ((int(r[0]), float(r[1])) for r in csv.reader(open(f)) if r and r[0].isdigit()): s = seen.get(b, 0); ev.append(((b, s % 2), at + int(ms * sr / 1000))); seen[b] = s + 1
        x += [y, np.zeros(4 * sr, np.float32)]; at += len(y) + 4 * sr
    return np.concatenate(x), ev
def onset(B, k):                                                       # where the clapper lands in the average, and how far it stands above what came before
    n = 66; e = np.cumsum(np.abs(ss.sosfiltfilt(ss.butter(3, [1500, 10000], 'band', fs=sr, output='sos'), np.r_[np.zeros(2000), B.H[k]])) ** 2); j = np.arange(2200, 3500 + B.pre); a, q = (e[j + 4 * n] - e[j]) / (4 * n), (e[j] - e[j - 6 * n]) / (6 * n); p = np.diff(e[100000:]); f = 2 * np.median(p) + 1e-12
    return int(j[np.argmax((a + f) / (q + f))]) - 2000
def learn(x, ev, rounds=5):
    B = avg.Blows(x, ev, L=int(3.1 * sr), pre=1400); B.begin()
    for i in range(rounds): print('left over', B.solve(4)[-1], 'dB', flush=True); B.again()
    B.solve(3)
    for k in B.keys: B.at[k] += onset(B, k) - B.pre + 440                    # some patterns settle a little late, and would lose the clapper
    B.H = {}; B.solve(6); return B
LAG = np.r_[-2, -1, 0, 1, 2, 3, 4, 6, 8, 11, 15, 20, 27, 36, 48, 64, 85]; MOMENTS = (LAG[:-1] + LAG[1:]) / 2 * 512 / sr
def power(sig, B, nf=1024, hop=512):
    """how strong each bell is, octave by octave and moment by moment, in the power of sig: least squares, never negative"""
    n = (len(sig) - nf) // hop; fr = np.fft.rfftfreq(nf, 1 / sr); M = np.array([(fr >= a) & (fr < b) for a, b in zip(fresh.OCT, fresh.OCT[1:])], np.float32).T; w = np.hanning(nf).astype(np.float32); W = np.lib.stride_tricks.sliding_window_view(sig, nf)[::hop][:n]
    Y = np.concatenate(list(avg.pool.map(lambda c: (np.abs(np.fft.rfft(W[c:c + 4096] * w, axis=1)) ** 2) @ M, range(0, n, 4096)))).astype(float); lag = np.r_[LAG, 113, 150, 200, 258]; m = len(lag) - 1; A = np.zeros((n, len(B.keys) * m + 1), np.float32); A[:, -1] = 1
    for q, k in enumerate(B.keys):
        i0 = np.round((B.at[k] - nf / 2) / hop).astype(int)
        for j in range(m):
            for d in range(lag[j], lag[j + 1]): i = i0 + d; u = (i >= 0) & (i < n); np.add.at(A[:, q * m + j], i[u], (B.amp[k][u] ** 2).astype(np.float32))
    on = Y.sum(1) > Y.sum(1).mean() * 1e-3; A, Y = A[on], Y[on]; G = A.T.astype(float) @ A; R = np.linalg.cholesky(G + 1e-6 * np.trace(G) / len(G) * np.eye(len(G))).T; Z = np.linalg.solve(R.T, A.T @ Y)
    V = np.array([nnls(R, Z[:, j])[0] for j in range(Y.shape[1])])[:, :-1].reshape(-1, len(B.keys), m).sum(1); return V[:, :len(MOMENTS)]
def weight(y, f0=330, dB=4.):                                               # a low shelf: the owner's ear wanted more weight than the microphone gave
    A = 10 ** (dB / 40); w = 2 * np.pi * f0 / sr; q = 2 * np.sqrt(A) * np.sin(w) / 2 ** .5; c = np.cos(w)
    return ss.lfilter([A * (A + 1 - (A - 1) * c + q), 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - q)], [A + 1 + (A - 1) * c + q, -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - q], y)
def bells(B, takes=3, secs=4.3):
    every, varying = power(B.x, B), power(B.r, B); shape = db(every); share = np.maximum.accumulate(np.clip([np.interp(fresh.LAGT, MOMENTS, v / (a + 1e-9), right=.65) for v, a in zip(varying, every)], 0, .67), axis=1); ratio = share / (1 - share); ratio[:, 0] *= .5
    H, _ = fresh.even({k: B.H[k][max(onset(B, k) - 14, 0):].astype(float) for k in B.keys}, DOVE)      # no note lost or booming because of where the microphone was
    def one(job):
        b, s, take = job; quick = .83 * (DOVE[b] / DOVE[12]) ** .3; k = (7 if b == '6flat' else b, s); h = H[k]; rnd = np.random.default_rng([60 if b == '6flat' else b, s, take])
        if b == '6flat': r = DOVE['6flat'] / DOVE[7]; up = ss.resample_poly(h, 4, 1); h = np.interp(np.arange(int(len(h) / r)) * r * 4, np.arange(len(up)), up)      # too few blows of its own: it is the 7, a semitone higher
        h = fresh.carry(h, secs + 1.2, quick); y = weight(fresh.settle(h + fresh.vary(h, ratio, fresh.OCT, rnd), shape, MOMENTS, quick)); y[:22] *= np.linspace(0, 1, 22); y = y[:int(secs * sr)]; e = int(1.2 * sr); y[-e:] *= .5 + .5 * np.cos(np.pi * np.arange(e) / e); return job, y
    out = dict(avg.pool.map(one, [(b, s, t) for b in DOVE for s in (0, 1) for t in range(takes)])); loud = {b: np.mean([db((y[1323:22050] ** 2).mean()) for k, y in out.items() if k[0] == b]) for b in DOVE}; x = {b: np.log2(DOVE[b]) for b in DOVE}; fit = np.polyfit([x[b] for b in range(1, 13)], [loud[b] for b in range(1, 13)], 1)
    out = {k: y * 10 ** (.8 * (np.polyval(fit, x[k[0]]) - loud[k[0]]) / 20) for k, y in out.items()}; g = .83 / max(abs(y).max() for y in out.values()); return {k: (y * g).astype('<f4') for k, y in out.items()}
if __name__ == '__main__':
    to = avg.HERE.parent / 'belfry'
    for (b, s, t), y in bells(learn(*touches(sys.argv[1]))).items():
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-i', '-', '-sample_fmt', 's16', str(to / f"{b if b == '6flat' else format(b, '02d')}-{('hand', 'back')[s]}{t + 1}.flac")], input=y.tobytes(), check=True)
