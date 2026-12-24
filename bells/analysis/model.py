"""The belfry bells, built note by note from what was measured. Needs only tenor.json and measured.json.

modes.py found every note, and every close companion that makes a note waver, in the two blows the tenor rang alone.
Here each bell gets that whole family, about 600 notes, moved to its own pitch and spacing (forge.py's figures), with
its own small differences so no two bells share a texture. Two things follow what recordings of other big church bells
have in common rather than the November recording, which was thin at the bottom: how the sound is spread from low to
high, and how long the low notes hold. The clapper lands on the first sample of every blow."""
import json, pathlib, numpy as np, scipy.signal as ss
from concurrent.futures import ProcessPoolExecutor
from forge import DOVE, family, loud
sr = 44100; HERE = pathlib.Path(__file__).parent
CENTRES = np.array([212, 424, 849, 1697, 3394, 6788])                # octave bands, 150 Hz to 9.6 kHz
HOLD = np.array([4.5, 3.8, 3.5, 3.1, 2.8, 2.1])                         # seconds for a big bell's notes there to fall 60 dB
# hum, prime, tierce, quint, nominal, superquint, octave nominal and the two above: their loudness in dB against the nominal
LEVEL = np.array([-8., -5., -6., -15., 0., 0., -1., -3., -6.])
BODY = np.array([3.0, 2.0, 1.0, 0, 0, -0.5, -0.5, -0.5, -0.5])                 # and by how much more for each octave a bell is above the tenor, so the front bells have weight
ROUGH = .45                                                            # its size beside the notes, about what it was in the recording
def soft(f): return -2.3 * max(np.log2(f / 2000), 0)                    # the top falls away on every bell alike, or the small ones turn shrill
def tone(f, T, A, n):                                                  # one note dying away, by its recurrence: exact and quick
    r = np.exp(-6.9078 / T / sr); w = 2 * np.pi * f / sr; m = min(n, int(1.15 * T * sr) + 50); x = np.zeros(m); x[0] = 1
    return ss.lfilter([A.real, -r * (A.real * np.cos(w) + A.imag * np.sin(w))], [1, -2 * r * np.cos(w), r * r], x)
def notes(b, stroke, take):
    J = json.loads((HERE / 'tenor.json').read_text()); own = np.random.default_rng([77, 60 if b == '6flat' else b * 10]); blow = np.random.default_rng([78, 60 if b == '6flat' else b * 10, stroke, take])
    N, up = DOVE[b], DOVE[b] / 587.5; a, z = family(12), family(b); src = np.r_[0, a, a[-1] * 3] * J['nominal']; dst = np.r_[0, z, z[-1] * 3] * N; out = []
    lean = {k: own.normal(0, 2.2, 60) for k in (0, 1)}; phase = own.uniform(0, 2 * np.pi, (2, 60)) * (b != 12); which = own.integers(0, 2, 60)
    for s in (0, 1):
        for f, T, re, im in J['blows'][s]:
            k = int(np.abs(src[1:-1] - f).argmin()); near = abs(src[1 + k] / f - 1) < .02; g = k if near else 20 + int(np.log2(f / 90) * 5.5)
            if (which[g] + stroke + take) % 2 != s: continue
            c = src[1 + k] if near else f; F = float(np.interp(c, src, dst)) + (f - c) * up ** .5
            if b != 12: F += own.normal(0, .25) if near else F * own.normal(0, .006)
            if F > 11000 or F < 60: continue
            hold = np.exp(np.interp(np.log(F), np.log(CENTRES), np.log(HOLD))) * up ** -.12; mid = J['life'][min(range(len(J['life'])), key=lambda i: abs(J['life'][i][0] - f))][1]
            T2 = float(np.clip(T / mid, .12, 1.15)) * hold                # a companion that died sooner than the rest still does
            A = (re + 1j * im) * 10 ** ((lean[stroke][g] * (b != 12) + blow.normal(0, .8)) / 20) * np.exp(1j * (phase[stroke][g] + blow.normal(0, .5)))
            out.append((F, T2, A, k if near and k < 9 else -1))
    return out
def strike(b, rnd):                                                    # the clapper: a tick, the clang of the lip and a short thud through the frame
    n = int(.6 * sr); t = np.arange(n) / sr; up = DOVE[b] / 587.5; y = np.zeros(n); own = np.random.default_rng([79, 60 if b == '6flat' else b * 10])
    for f in own.uniform(1900 * up ** .3, 8200, 150): y += own.normal() * (f / 3000) ** -.9 * np.exp(-6.9 * t / (.22 * (3000 / f) ** .8)) * np.sin(2 * np.pi * f * t)
    y /= np.sqrt((y[:int(.03 * sr)] ** 2).mean()); m = int(.0011 * sr); tick = np.zeros(n); tick[:m] = np.sin(np.pi * np.arange(m) / m) * rnd.uniform(.95, 1.05); tick = ss.sosfilt(ss.butter(2, 900, 'high', fs=sr, output='sos'), tick)
    thud = sum(g * np.exp(-6.9 * t / T) * np.sin(2 * np.pi * f * t) for f, T, g in ((92, .16, 1.), (141, .12, .7), (203, .1, .5))); return y, tick, thud
def rms(y): return 10 * np.log10((y[int(.03 * sr):int(.5 * sr)] ** 2).mean() + 1e-16)
def bell(job):
    b, stroke, take = job; rnd = np.random.default_rng([80, stroke, take]); secs = float(np.interp(DOVE[b], [587.5, 1771], [7.5, 5.5])); n = int(secs * sr); P = notes(b, stroke, take); top = max(abs(p[2]) for p in P)
    own = np.random.default_rng([81, 60 if b == '6flat' else b * 10]).normal(0, 1.2, 9); fam = family(b)[:9] * DOVE[b]; main = np.zeros((9, n)); rest = []
    for f, T, A, k in P:
        if abs(A) * min(T, 1) ** .5 < top * 10 ** (-62 / 20): continue
        y = tone(f, T, A, n)
        if k >= 0: main[k, :len(y)] += y
        else: rest.append((f, y))
    up = np.log2(DOVE[b] / 587.5); gain = np.array([LEVEL[k] + BODY[k] * up + own[k] * (k != 4) + soft(fam[k]) - rms(main[k]) for k in range(9)]); y = (main * 10 ** (gain / 20)[:, None]).sum(0); even = gain.copy(); even[3] = (gain[2] + gain[4]) / 2; usual = np.convolve(np.r_[even[0], even, even[-1]], [.25, .5, .25], 'valid')
    for f, u in rest: y[:len(u)] += u * 10 ** ((np.interp(np.log(f), np.log(fam), usual) + (soft(f) - soft(fam[-1]) if f > fam[-1] else 0) - 1.5) / 20)    # everything between goes with its neighbours
    r = np.load(HERE / 'rest.npz')['ab'[(stroke + take) % 2]] / 131068.; r = ss.resample(r, int(len(r) / (2 ** (.6 * up) * rnd.uniform(.97, 1.03)))); r = ss.sosfilt(ss.butter(2, 350, 'high', fs=sr, output='sos'), r)
    r *= np.exp(-6.9078 * np.arange(len(r)) / sr * .12 * up) * np.minimum(1, np.arange(len(r))[::-1] / (.5 * sr)); hi = ss.butter(2, [900, 9000], 'band', fs=sr, output='sos')
    r *= .12 + .88 * np.clip((np.arange(len(r)) / sr - .02) / .04, 0, 1)            # its first moments would double the clapper
    r *= ROUGH * np.sqrt((ss.sosfilt(hi, y)[int(.03 * sr):int(.3 * sr)] ** 2).mean() / (ss.sosfilt(hi, r)[int(.03 * sr):int(.3 * sr)] ** 2).mean()); y[:len(r)] += r     # what was left of the tenor's blow when its notes were taken out: the roughness of real bronze
    y /= np.sqrt((y[int(.03 * sr):int(.3 * sr)] ** 2).mean())
    clang, tick, thud = strike(b, rnd); m = len(clang); y[:m] += 0.1 * clang + 0.8 * tick + .35 * thud
    e = int(1.6 * sr); y[-e:] *= .5 + .5 * np.cos(np.pi * np.arange(e) / e); return y
def ring(takes=2):
    jobs = [(b, s, v) for b in DOVE for s in (0, 1) for v in range(takes)]
    with ProcessPoolExecutor(4) as pool: out = dict(zip(jobs, pool.map(bell, jobs)))
    for b in DOVE:
        ks = [k for k in jobs if k[0] == b]; g = 10 ** ((1. * -np.log2(DOVE[b] / 587.5) - np.mean([loud(out[k]) for k in ks])) / 20)
        for k in ks: out[k] *= g
    pk = max(abs(y).max() for y in out.values()); return {k: (y / pk * .92).astype(np.float32) for k, y in out.items()}
if __name__ == '__main__':
    import subprocess
    here = HERE.resolve().parent / 'belfry'; here.mkdir(exist_ok=True)
    for (b, s, v), y in ring().items():
        name = f"{b if b == '6flat' else format(b, '02d')}-{('hand', 'back')[s]}{v + 1}.flac"
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-i', '-', '-sample_fmt', 's16', str(here / name)], input=y.tobytes(), check=True)
