"""Makes the thirteen bells from real sound: the tenor of Great St Mary's, recorded on its own.

Two blows of the tenor stand clear at the end of the November recording. Each is cut into bands, one
round each of the bell's notes. For another bell every band, with its natural beating and roughness, is
moved to where that bell's own note lies, set to that note's own loudness and made to die at that bell's rate
(measured.json, from measure.py). Nothing has to be pulled out from under another bell.
The balance of low against high is then corrected by what the staircase and outside recordings share."""
import json, pathlib, numpy as np, scipy.signal as ss
from concurrent.futures import ThreadPoolExecutor
sr = 44100
DOVE = {1: 1771, 2: 1578, 3: 1476, 4: 1324, 5: 1175, 6: 1101, '6flat': 1047, 7: 989, 8: 880.5, 9: 785.5, 10: 737, 11: 661, 12: 587.5}
# overtones as multiples of the nominal: superquint, octave nominal, and the two above
UPPER = {1: (1.476, 1.995, 2.53, 3.10), 2: (1.473, 1.991, 2.53, 3.10), 3: (1.4785, 2.011, 2.566, 3.153), 4: (1.479, 2.020, 2.591, 3.195), 5: (1.4925, 2.048, 2.64, 3.265), 6: (1.496, 2.056, 2.666, 3.311),
         '6flat': (1.501, 2.080, 2.700, 3.361), 7: (1.502, 2.077, 2.705, 3.37), 8: (1.503, 2.075, 2.705, 3.367), 9: (1.507, 2.084, 2.72, 3.402), 10: (1.508, 2.098, 2.755, 3.455), 11: (1.507, 2.087, 2.735, 3.42), 12: (1.503, 2.076, 2.711, 3.39)}
NOTES = 16
def family(b):
    sq, a, c, d = UPPER[b]; d1, d2 = d - c, (d - c) - (c - a); out = [.25, .5, .596, .75, 1., sq, a, c, d]; r = d
    while len(out) < NOTES: d1 += max(d2, 0) * .55; r += d1; out.append(r)
    return np.array(out)
M = json.loads((pathlib.Path(__file__).parent / 'measured.json').read_text()) if (pathlib.Path(__file__).parent / 'measured.json').exists() else None
def life(b, j):                                   # seconds to fall 60 dB: the law fitted to the clean notes; the hum lasts longer
    return 5.3 * (DOVE[b] / 587.5) ** -.77 * (1.65 if j == 0 else 1.15 if j == 1 else 1.)

# ---- how loud each note is, by bell: a trend through the ring, leaning halfway to that bell's own figure
def levels():
    D = np.full((13, 13), np.nan); clash = np.zeros((13, 13), bool)
    for b in range(3, 13):
        for j, m in enumerate(M['bells'][str(b)]):
            if m['rise'] >= 6 and m['A'] > -90: D[b, j] = m['A']; clash[b, j] = m['clash']
        D[b] -= np.nanmean(D[b, [2, 4, 5, 6, 7, 8]])
    fit = {}; bs = np.arange(3, 13)
    for j in range(13):
        ok = [b for b in bs if not np.isnan(D[b, j])]
        if len(ok) < 4: continue
        sl = np.median([(D[b, j] - D[c, j]) / (b - c) for b in ok for c in ok if b > c]); sl = np.clip(sl, -1.2, 1.2) if j < 9 else np.clip(sl, 0, 3.); fit[j] = (sl, np.median([D[b, j] - sl * b for b in ok]))
    fit[3] = (0, fit[1][1] + 8 * fit[1][0] - 12.)                                    # the quint is faint: 12 dB under the prime
    O = {}; out = M['outside']                                                         # the 2 and the 6 flat, from outside
    good = lambda v: v['snr'] > 5 and not v['clash']
    for b in ('2', '6b'):
        for j in range(9):
            v = out[b][j]; o = [out[c][j]['dB'] - np.mean([out[c][k]['dB'] for k in (4, 6)]) for c in out if c != b and out[c][j]['snr'] > 5]
            if v['snr'] > 5 and len(o) > 2: O[b, j] = (v['dB'] - np.mean([out[b][k]['dB'] for k in (4, 6)]) - np.median(o)) * (.5 if good(v) else .25)
    L = {}
    for b in DOVE:
        pos = 6. if b == '6flat' else max(b, 2); row = []
        for j in range(NOTES):
            k = min(j, max(fit)); sl, a = fit[k]; v = a + sl * pos - 3. * (j - k)
            if isinstance(b, int) and b > 2 and j < 13 and not np.isnan(D[b, j]): v += np.clip(D[b, j] - v, -8, 8) * (.25 if clash[b, j] else .5)
            if j == 0: v = min(v, -5.)                                                  # outside, no hum is stronger than this
            v += np.clip(O.get(({2: '2', '6flat': '6b'}.get(b), j), 0), -4, 4); row.append(v)
        L[b] = np.array(row)
    return L

# ---- the balance: how the November microphone differs from the other two places, in decibels
BALANCE = [(30, 4), (90, 9), (250, 9), (300, 9), (350, 8), (420, 7), (520, 5), (700, 1.5), (900, 0), (1300, -1.5), (1800, -3), (2200, -6.5), (2700, -9.5), (3500, -11), (5000, -12), (8000, -13), (20000, -15)]
def balance(y, amount=1.):
    n = 1 << int(np.ceil(np.log2(len(y) + sr))); f = np.fft.rfftfreq(n, 1 / sr); p = np.array(BALANCE)
    H = np.interp(np.log(np.maximum(f, 20)), np.log(p[:, 0]), p[:, 1]) * amount * np.log(10) / 20
    c = np.fft.irfft(H, n); c[1:n // 2] *= 2; c[n // 2 + 1:] = 0                   # minimum phase: nothing sounds before the blow
    return np.fft.irfft(np.fft.rfft(y, n) * np.exp(np.fft.rfft(c)), n)[:len(y)]

def contact_time(x, t):                           # where the clapper lands: the steepest rise in the top of the sound
    a = int(t * sr) - int(.03 * sr); z = ss.sosfiltfilt(ss.butter(3, [1200, 7000], 'band', fs=sr, output='sos'), x[a:a + int(.08 * sr)]) ** 2
    e = 10 * np.log10(np.convolve(z, np.ones(66) / 66, 'same') + z.max() * 1e-4); return a + 88 + int(np.argmax(e[176:] - e[:-176]))
def solos(x, at=(159.611, 161.897), length=1.9):
    out = []
    for t in at: i = contact_time(x, t) - 60; y = x[i - 44:i - 44 + int(length * sr)].copy(); y[:44] *= np.linspace(0, 1, 44) ** 2; out.append(y)
    return out
def bands(y):                                     # {note: (its pitch, the sound round it as a complex wave)}
    n = 1 << 18; Y = np.fft.fft(y, n); f = np.fft.fftfreq(n, 1 / sr); fam = family(12) * 588.5; q = np.fft.rfftfreq(n, 1 / sr)
    s = y[int(.12 * sr):int(1.7 * sr)]; S = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)); F = []
    for j, g in enumerate(fam): k = np.where(abs(q - g) < (max(3, .004 * g) if j < 9 else .015 * g))[0]; F.append(q[k[S[k].argmax()]])
    e = np.r_[90, np.sqrt(np.array(F[1:]) * np.array(F[:-1])), 13000]; out = []
    for j in range(NOTES):
        w = lambda c, wd: .5 + .5 * np.sin(np.clip((f - c) / wd, -1, 1) * np.pi / 2)     # neighbours add up to one
        a, z = e[j], e[j + 1]; m = w(a, a * .06) * (1 - w(z, z * .06)); out.append((F[j], np.fft.ifft(2 * Y * m * (f > 0))[:len(y)]))
    return out
def level(z, f):                                  # loudness of the note itself at the blow, from a straight line through its decay
    t = np.arange(len(z)) / sr; d = ss.sosfiltfilt(ss.butter(3, 7, fs=sr // 20, output='sos'), (z * np.exp(-2j * np.pi * f * t))[::20]); e = 20 * np.log10(np.abs(d) + 1e-9); u = t[::20]; k = (u > .1) & (u < 1.6)
    s, a = np.polyfit(u[k], e[k], 1); s = np.clip(s, -40, -6); return np.median(e[k] - s * u[k]), -60 / s
def carry(z, f, T, n):                            # past the end of the recording the note goes on alone, at its own rate
    t = np.arange(n) / sr; a, b = len(z) - int(.62 * sr), len(z) - int(.12 * sr); hw = np.hanning(b - a); k = np.arange(a, b)[::16] / sr
    fs = f + np.linspace(-1.5, 1.5, 61); q = ss.sosfiltfilt(ss.butter(3, 200, fs=sr, output='sos'), z[a:b] * np.exp(-2j * np.pi * f * np.arange(a, b) / sr))[::16] * hw[::16]
    p = np.exp(-2j * np.pi * np.outer(fs - f, k)) @ q; i = np.abs(p).argmax(); c = p[i] / hw[::16].sum()
    tail = c * np.exp(2j * np.pi * fs[i] * t - 6.9078 * (t - (a + b) / 2 / sr) / T); x = np.clip((t - a / sr) / ((b - a) / sr), 0, 1); x = .5 - .5 * np.cos(np.pi * x)
    out = np.zeros(n, complex); m = min(n, len(z)); out[:m] = z[:m]; return out * np.sqrt(1 - x) * (t < b / sr) + tail * np.sqrt(x)
def pitch(b, j):
    r = family(b)[j]
    if isinstance(b, int) and b > 2 and j < 9:
        m = M['bells'][str(b)]; nom = m[4]['f']; 
        if m[j]['rise'] >= 8 and not m[j]['clash'] and abs(m[j]['f'] / nom / r - 1) < .006: r = m[j]['f'] / nom
    if b in (2, '6flat') and j in (2, 5, 6, 7, 8): 
        o = M['outside']['2' if b == 2 else '6b']; q = o[j]['f'] / o[4]['f']
        if o[j]['snr'] > 5 and abs(q / r - 1) < .008: r = q
    return r * DOVE[b]
def make(b, S, stroke, take, L, seconds, bal=1.):
    rnd = np.random.default_rng([stroke, take, 1000 + (0 if b == '6flat' else b)]); n = int(seconds * sr); t = np.arange(n) / sr; y = np.zeros(n); up = DOVE[b] / 587.5
    for j in range(NOTES):
        F, z = S[(stroke + (take and j % 2)) % 2][j]; f = pitch(b, j) if b != 12 else F * 587.5 / S[0][4][0]
        if f > 14000: continue
        a, T = level(z, F); want = L[b][j]; own = life(b, j); u = np.arange(len(z)) / sr
        g = 10 ** ((want - a if b != 12 else 0) / 20) * 10 ** (rnd.normal(0, .6) / 20)
        if b != 12: z = z * np.exp(np.clip(-6.9078 * u * (1 / own - 1 / max(T, own * .6)), -60, 12))
        y += g * np.real(carry(z * np.exp(2j * np.pi * (f - F) * u), f, own, n))
    return y, up
def bell(b, raw, S, stroke, take, L, bal=1.):
    seconds = {1: 3.8, 2: 4.1, '6flat': 5.6}.get(b) or float(np.interp(b, [3, 12], [4.4, 7.5])); y, up = make(b, S, stroke, take, L, seconds)
    if b != 12:                                   # the clapper's knock scales with the bell, so it comes from the tenor played faster
        r = raw[(stroke + take) % 2][:int(.12 * sr * up)]; k = ss.resample(r, int(len(r) / up)); h = ss.butter(3, min(2.2 * DOVE[b], 5000), 'high', fs=sr, output='sos'); k = ss.sosfilt(h, k); q = ss.sosfilt(h, y[:len(k)]); m = int(.030 * sr)
        ref = ss.sosfilt(h, raw[0][:len(k)]); peaky = np.exp(-np.arange(len(k)) / sr / .012)
        y[:len(k)] += .8 * k * peaky * np.sqrt((q[int(.02 * sr):int(.08 * sr)] ** 2).mean() / ((k[int(.02 * sr):int(.08 * sr)] ** 2).mean() + 1e-12))
    y = strike(balance(y, bal)); y[:44] *= np.linspace(0, 1, 44) ** 2; e = int(1.2 * sr); y[-e:] *= .5 + .5 * np.cos(np.pi * np.arange(e) / e); return y
def strike(y):                                    # the first touch of the clapper, equally clear on every bell, with the bloom of the bell behind it
    sos = ss.butter(3, [1000, 7000], 'band', fs=sr, output='sos'); m = int(.12 * sr); h = ss.sosfiltfilt(sos, np.r_[np.zeros(3000), y[:m + 3000]])[3000:3000 + m]; t = np.arange(m) / sr; shape = np.exp(-(np.maximum(t - .002, 0) / .006) ** 2)
    first, bloom = (h[60:300] ** 2).mean(), (h[int(.02 * sr):int(.07 * sr)] ** 2).mean(); g = float(np.clip(np.sqrt(bloom * 1.1 / first), 1, 6)) - 1
    y = y.copy(); y[:m] += g * h * shape; return y
def loud(y):
    f = np.fft.rfftfreq(1 << 16, 1 / sr); S = np.abs(np.fft.rfft(y[:int(.8 * sr)], 1 << 16)) ** 2; a = (f ** 4 * 12194 ** 2) / ((f ** 2 + 20.6 ** 2) * np.sqrt((f ** 2 + 107.7 ** 2) * (f ** 2 + 737.9 ** 2)) * (f ** 2 + 12194 ** 2) + 1e-9); return 10 * np.log10((S * a ** 2).sum())
def ring(x, bal=1.):
    raw = solos(x); S = [bands(r) for r in raw]; L = levels()
    jobs = [(b, s, v) for b in DOVE for s in (0, 1) for v in (0, 1)]
    with ThreadPoolExecutor(4) as pool: out = dict(zip(jobs, pool.map(lambda k: bell(k[0], raw, S, k[1], k[2], L, bal), jobs)))
    for b in DOVE:                                # an even ring, the tenor a little the loudest
        g = 10 ** ((1.5 - 3 * np.log(DOVE[b] / 587.5) / np.log(3) - np.mean([loud(out[b, s, v]) for s in (0, 1) for v in (0, 1)])) / 20)
        for s in (0, 1):
            for v in (0, 1): out[b, s, v] = out[b, s, v] * g
    pk = max(abs(y).max() for y in out.values()); return {k: (y / pk * .92).astype(np.float32) for k, y in out.items()}
if __name__ == '__main__':
    import subprocess
    from onset import load
    here = pathlib.Path(__file__).resolve().parent.parent / 'stairs'; here.mkdir(exist_ok=True); x = load('b')
    for (b, s, v), y in ring(x - x.mean()).items():
        name = f"{b if b == '6flat' else format(b, '02d')}-{('hand', 'back')[s]}{v + 1}.flac"
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-i', '-', '-sample_fmt', 's16', str(here / name)], input=y.tobytes(), check=True)
