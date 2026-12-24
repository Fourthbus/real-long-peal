# How the bells were made

These scripts turn recordings of whole touches into the samples in `../belfry`. They need NumPy, SciPy, ffmpeg and a C compiler, and the recordings, which aren't in this repository.

`python3 belfry.py <folder>` does it all. The folder holds a WAV file and a list of when each bell struck, for every touch.

1. `avg.py` finds what all the blows of one bell at one stroke have in common. The bells ring in changing orders, so when a bell's blows are lined up to a quarter of a sample and averaged, that bell adds up and the others cancel. It works out all the bells together, takes the others away from each blow, lines the blows up again, and repeats. `blows.c` does the heavy adding.
2. `belfry.py` measures how strong each bell is, octave by octave and moment by moment, in the recording and in what is left when the averages are taken out. What is left is the part of a blow that is different every time: about half of it.
3. `fresh.py` first evens out what the microphone's one spot did. Each note of each bell, from hum to superquint, is brought most of the way to where the twelve bells together say it should be, and above that each bell's spectrum is brought towards a smooth curve. No bell loses a note.
4. It then makes three takes of each bell at each stroke. Each is the average, carried on past the point where it sinks into the noise, plus a varying part of its own at the measured strength.

The 6 flat is the 7 moved up a semitone. `weight` in `belfry.py` adds 4 dB below about 330 Hz.

## Striking

`trans.py` finds every blow in a recording of rounds on the back ten, `b.wav`, and `human.py` measures how the band was striking. Both work from the click of the clapper. `onset.py` and `dec.py` hold shared parts.
