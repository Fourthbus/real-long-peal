"""Packs the bells into the two files the page loads when someone rings, sounds/belfry.js and sounds/stairs.js.

belfry/ and stairs/ hold the two sets, as FLAC files named by bell, stroke and take: 01-hand1.flac, 01-back1.flac ... 12-back2.flac, and 6flat.
A bell can have any number of takes at each stroke, and the page picks among them.
To put in a better recording of a bell, replace its files (mono, 44,100 Hz, the clapper
striking at the very start, about as loud as the others), then run this. Needs ffmpeg and numpy."""
import base64, json, pathlib, subprocess, tempfile
import numpy as np

here = pathlib.Path(__file__).parent
SR, AHEAD = 44100, 4410                    # a click a tenth of a second in shows where the decoder has put the start
read = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32)

lead = np.zeros(SR // 2, np.float32)
lead[AHEAD:AHEAD + 40] = .9 * np.sin(np.arange(40) / 40 * np.pi)
for place in ('belfry', 'stairs'):
    parts, spots, at = [lead], [], len(lead)
    for n, b in enumerate([f'{n:02d}' for n in range(1, 13)] + ['6flat'], 1):
        for back, stroke in enumerate(('hand', 'back')):
            for f in sorted((here / place).glob(f'{b}-{stroke}*.flac')):
                y = read(f)
                spots.append([n, back, at, len(y)])
                parts += [y, np.zeros(2205, np.float32)]
                at += len(y) + 2205
    with tempfile.NamedTemporaryFile(suffix='.mp3') as t:         # a real file, because the encoder goes back to write how much silence it added
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', t.name], input=np.concatenate(parts).astype('<f4').tobytes(), check=True)
        mp3 = pathlib.Path(t.name).read_bytes()
    out = here.parent / 'sounds' / f'{place}.js'; out.parent.mkdir(exist_ok=True)
    out.write_text(f'(window.BELLS ||= {{}}).{place} = {json.dumps(dict(click=AHEAD, spots=spots, data=base64.b64encode(mp3).decode()))};\n')
    print(out.name, len(mp3) // 1024, 'KB of sound,', round(at / SR), 'seconds')
