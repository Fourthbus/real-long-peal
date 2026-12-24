# How the bells were made

These are the working scripts, kept so the job can be done again when there are better recordings. They need numpy, scipy and ffmpeg, and some need the recordings, which aren't in this repository, decoded as mono 44,100 Hz WAV files: `b.wav` (rounds on the back ten, then the tenor and 11th alone) and `o.wav` (the light eight, from outside).

`trans.py` finds every blow in `b.wav`, and `human.py` measures how the band was striking. Both work from the click of the clapper. `onset.py` and `dec.py` hold shared parts.

## The belfry and outside

1. `modes.py` finds every note in the tenor's two solo blows: its pitch, its loudness, how long it lasts. It writes `tenor.json`, and `rest.npz`, what is left of each blow when its notes are taken out.
2. `model.py` builds the bells from `tenor.json` and writes `../belfry`. It needs no recording. `LEVEL`, `BODY` and `HOLD` at the top set the balance, the extra body of the front bells and how long the notes last.

## The staircase

1. `measure.py` measures how loud each bell's notes are and how fast they die, and writes `measured.json`.
2. `forge.py` moves the tenor's sound to each bell's measurements and writes `../stairs`. For the page, each file was then trimmed to start at the click.

## Earlier versions

Two versions cut each bell out of the recorded rounds. The bells overlap there, so every cut carried traces of its neighbours and sounded processed. An earlier one built each bell from a few steady tones and sounded like struck steel. The difference now is the number of notes, their wavering, and how they fade.
