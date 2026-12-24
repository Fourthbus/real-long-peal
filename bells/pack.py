"""Packs the bells into the one small file the page carries.

belfry/ and stairs/ hold the two sets, as FLAC files named by bell, stroke and take: 01-hand1.flac, 01-back1.flac ... 12-back2.flac, and 6flat.
A bell can have any number of takes at each stroke, and the page picks among them.
To put in a better recording of a bell, replace its files (mono, 44,100 Hz, the clapper
striking at the very start, about as loud as the others), then run this and ../build.py. Needs ffmpeg and numpy."""
import json, pathlib, subprocess, tempfile
import numpy as np

here = pathlib.Path(__file__).parent
SR, AHEAD = 44100, 4410                    # a click a tenth of a second in shows where the decoder has put the start
read = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32)

lead = np.zeros(SR // 2, np.float32)
lead[AHEAD:AHEAD + 40] = .9 * np.sin(np.arange(40) / 40 * np.pi)
parts, spots, at = [lead], [], len(lead)
for place in ('belfry', 'stairs'):
    for n, b in enumerate([f'{n:02d}' for n in range(1, 13)] + ['6flat'], 1):
        for back, stroke in enumerate(('hand', 'back')):
            for f in sorted((here / place).glob(f'{b}-{stroke}*.flac')):
                y = read(f)
                spots.append([place, n, back, at, len(y)])
                parts += [y, np.zeros(2205, np.float32)]
                at += len(y) + 2205
with tempfile.NamedTemporaryFile(suffix='.f32') as t:
    t.write(np.concatenate(parts).astype('<f4').tobytes()); t.flush()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', t.name, '-c:a', 'libmp3lame', '-b:a', '128k', str(here / 'bells.mp3')], check=True)
(here / 'bells.json').write_text(json.dumps({'rate': SR, 'click': AHEAD, 'spots': spots}))
print('bells.mp3', (here / 'bells.mp3').stat().st_size // 1024, 'KB', round(at / SR), 'seconds')
