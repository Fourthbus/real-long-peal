# The Real Long Peal

Choose the bells and the method, and hear it rung, blow by blow, by a band that sounds human, on the bells of Great St Mary's, Cambridge.

![A gilt-framed view of Great St Mary's, its tower cut open to show black and gold bells on wheels above an oak-panelled ringing chamber, with King's College Chapel and the Senate House to the right](preview.png)

- **Any number of bells from three to twelve.** Choose how many change places, how many cover, and which of the tower's bells to use. Only sets that make music are offered, with the 6 flat swapped in where the scale needs it.
- **23,655 methods,** all those on three to twelve bells in the Central Council's library, with a search.
- **Sixteen published compositions,** from an extent of Plain Bob Minor to the longest peal ever rung on twelve bells. For most other methods the page works out a peal, a quarter peal or a shorter touch itself.
- **Human ringing.** Blows land a little early or late, each ringer has habits, everyone listens to the bell in front, and the pace drifts. Every bit of that can be adjusted.
- **A peal board come to life.** The colours, gilt frame and black-and-gold bells come from the [1788 peal board](https://www.cl.cam.ac.uk/~fhk1/Bells/1788pealBoard.pdf) at Great St Mary's. Inside the frame, the tower of Great St Mary's is cut open and its bells swing full circle, pulled by ropes with maroon sallies. The 6 flat's is striped maroon and black, two parts to one. Peal the carrot, the mascot, is asleep on one of the chamber's old oak stools. The ropes of bells left out of the ringing are tied up.
- **Cambridge round it.** The church and the market are to the left, King's College Chapel and the Senate House to the right.
- **The real sky.** The sun, moon, brighter stars and seasons are worked out for Cambridge at this minute. You can also pick morning, afternoon, dusk or night.
- **Go anywhere** in the peal: tap a row, a lead or a call.
- **Ring with someone else.** The page works out every blow from the time the peal began, so a copied link plays the same ringing to everyone at the same moment. There is no server.

## Which bells

The bells sound A G F♯ E D C♯ B A G F♯ E D from the 1 to the 12, and the 6 flat is a C. These are the sets on offer, worked out from those notes:

| Bells | Sets |
|---:|---|
| 12 | all twelve (D major) |
| 11 | back eleven (D) |
| 10 | back ten (D), middle ten with the 6♭ (E minor) |
| 9 | back nine (D), front nine with the 6♭ (G) |
| 8 | back eight (D), middle eight with the 6♭ (G), back eight of the middle ten with the 6♭ (E minor) |
| 7 | back seven (D), middle seven with the 6♭ (G), front seven (B minor) |
| 6 | back six (D), middle six with the 6♭ (G), light six (A), back six of the middle ten with the 6♭ (E minor), front six with the 6♭ |
| 5 | back five (D), middle five with the 6♭ (G), light five (A), front five (D) |
| 4 | back four (D), middle four with the 6♭ (G), light four (A), front four (D) |
| 3 | back three (D), middle three (G), light three (A), front three (D) |

The front six can't make a true major scale with either bell. With the 6♭ it's C major but for one note, the 3, which is a semitone sharp.

## The methods

[`src/methods.txt`](src/methods.txt) is the Central Council's library, fetched and packed by [`tools/methods.py`](tools/methods.py). [`src/find.js`](src/find.js) looks for something to ring in a method that has no published composition here: it tries callings of bobs and singles, backing out whenever a row would come twice. The usual calls are used: fourths place bobs and 1234 singles, thirds place calls for Grandsire, and calls at the six ends in Stedman. Methods with other shapes, and Stedman Caters, only have a plain course. What it finds is true, but it isn't composed for its music.

`node check/library.js` reads every method and rings through a spread of what's found.

## The peals

| Changes | Method | Composer | Published at |
|---:|---|---|---|
| 5,088 | Bristol Surprise Maximus | David G Hull | [complib 10352](https://complib.org/composition/10352) |
| 5,042 | Cambridge Surprise Maximus | Roderick W Pipe | [complib 12252](https://complib.org/composition/12252) |
| 5,042 | Yorkshire Surprise Maximus | Donald F Morrison | [complib 17709](https://complib.org/composition/17709) |
| 5,040 | Lincolnshire Surprise Maximus | Frank T Blagrove | [complib 10334](https://complib.org/composition/10334) |
| 5,088 | Zanussi Surprise Maximus | John S Warboys | [complib 54997](https://complib.org/composition/54997) |
| 5,060 | Julie McDonnell Alliance Maximus | James Motts | [complib 31513](https://complib.org/composition/31513) |
| 5,016 | Plain Bob Maximus | Samuel M Austin | [complib 26621](https://complib.org/composition/26621) |
| 5,007 | Stedman Cinques | John Hyden | [complib 22789](https://complib.org/composition/22789) |
| 25,056 | Bristol Surprise Maximus | David G Hull | [Central Council](https://cccbr.org.uk/peal-performance/?id=517) |
| 5,040 | Cambridge Surprise Royal | Donald F Morrison | [complib 16009](https://complib.org/composition/16009) |
| 5,056 | Yorkshire Surprise Major | Jonathan H Potter | [complib 18778](https://complib.org/composition/18778) |
| 5,056 | Bristol Surprise Major | Frederick Dench | [complib 85996](https://complib.org/composition/85996) |
| 5,056 | Plain Bob Major | John R Pritchard | [complib 14448](https://complib.org/composition/14448) |
| 5,040 | Grandsire Triples | Edward Taylor | [complib 10820](https://complib.org/composition/10820) |
| 5,040 | Plain Bob Triples | David R Finch | [complib 12958](https://complib.org/composition/12958) |
| 720 | Plain Bob Minor | not named there | [complib 11575](https://complib.org/composition/11575) |

The compositions belong to their composers. Place notations are from the Composition Library.

`node check/prove.js` rings every one through. It checks that the length is right, no row is repeated, no bell moves more than one place, it starts and ends in rounds, and the course ends and music counts match the published page.

**To add a peal,** copy an entry in [`src/peal.js`](src/peal.js). `calls` has one letter for each lead: `p` plain, `b` bob, `s` single, `x` big bob. (In Stedman it's one for each six.) Then run the check and rebuild.

## The band

[`src/human.js`](src/human.js) turns rows into moments. The pace only ever drifts gradually, never row by row. The starting figures:

| | Starts at | Range | Measured on the recording |
|---|---:|---:|---:|
| How far blows stray (standard deviation) | 16 ms | 0 to 60 ms | 33 ms |
| Most that any bell is out on average | 5 ms | 0 to 10 ms | up to 29 ms |
| Most that a row's pace may differ from the average | 10% | 0 to 10% | -5% to +6% |
| Average time for a row, on ten or more | 2.36 s | 1.9 to 2.9 s | 2.36 s |
| Extra wait before each handstroke | 1 beat | | 0.75 of a beat |

On eight bells a row starts at 2.11 s, from a quarter peal here in January 2026. Other numbers of bells are guesses from those two.

**They listen.** In the recording, a bell that struck late tended to be followed by another late one, so gaps between bells stayed much more even than chance would make them: one in a hundred was under 0.66 of a beat, and none was under half. The band here works the same way. At 16 ms, one gap in a hundred is under 0.77 of a beat, and the smallest in the whole of the Yorkshire is 0.64. An earlier version made each blow err on its own, which could leave two bells almost on top of each other.

**The mark** beside the striking chart counts up to two faults a row and takes the share off 100, which is how [one twelve-bell judge](https://sdgr.org.uk/south-west-12-bell-competition/), Jack Pease, describes doing it. A gap is a fault when it's a quarter of a beat out, and two when it's 45% out. Those two limits are this project's own. It isn't Hawkear's sum, which I couldn't find published.

## The bells

Great St Mary's has twelve bells for ringing and a 6 flat, cast in 2009. The clock bells aren't used. Every bell is tuned to the nominal in [Dove's Guide](https://dove.cccbr.org.uk/detail.php?tbid=922). There are four places to hear them from:

- **Belfry** is close to the bells, with them all round you. These bells are rebuilt, not played back. At the end of a recording made on 30 November 2026 the tenor rings alone, and about 600 separate notes were measured in each of two of its blows, close pairs included, since those are what make a bell waver. Each bell gets that whole family, moved to its own pitch and spacing, with small differences of its own. What was left of the tenor's blow once its notes were taken out, the roughness of the metal, goes back in behind them.
- **Outside** is the same bells coming from one tower, softer at the top, with a light echo from the street. The hum dies away sooner here, so that the blows stand out about as clearly as they do in a recording from outside the tower.
- **Staircase** has a second set of bells, made by moving the tenor's recorded sound itself to each bell's pitch, loudness and decay, with a short stone echo. Its balance leans towards two recordings from the spiral staircase, without their boom below 250 Hz.
- **Across the fields** is the belfry's bells, dulled and distant.

The echoes are made by the page. What was measured and what was judged:

- **The belfry follows the November recording.** Played as rounds on the back ten, the built bells are within about 2 dB of it from 650 Hz to 5 kHz, and the tenor fades as it does when it rings alone: about 22 dB in its first two seconds. The front bells fade a little faster still. There is almost no added echo.
- **The weight is a judgement.** That recording is thin at the bottom, and its front bells sound light. In twelve recordings of other church bells the low notes are stronger and last longer. So below 650 Hz the bells are kept 3 to 9 dB fuller than the recording, and the front bells have a little extra body.
- **No recording has the 1.** Its spacing is worked out from its neighbours. The 2 and 6 flat were measured in the outside recording.
- **The clapper's click is the moment of the blow.** It sits at the start of every sample, within half a millisecond, and the band's striking was measured from the same click in the recordings.
- The "Weight of the bells" dial adds more bass if you want it.

[`bells/analysis`](bells/analysis) has the method and the figures.

**To use a recording of a bell instead,** replace its files in [`bells/belfry/`](bells/belfry) (the treble's are `01-hand1.flac`, `01-hand2.flac`, `01-back1.flac` and `01-back2.flac`; one of each stroke is enough), with the click at the very start, then run `python3 bells/pack.py`.

## Flying a flag

The flagpole is bare unless the day is listed at the top of [`src/flags.js`](src/flags.js). The list is empty for now. The Diocese of Ely's flag is ready to fly: add a line such as `['25 December', 'ely'],` or `['Easter', 'ely'],` and rebuild. To see it on any day, add `?flag=ely` to the page's address.

## Building it

`index.html` holds everything except the sound of the bells. That's in [`sounds/`](sounds), one file for the belfry and one for the staircase, and each is loaded the first time it's needed. To rebuild the page from `src/`, run `python3 build.py`. `python3 build.py whole` also makes `whole.html`, a single large file with the bells inside.

## Where it came from

This grew out of [The Long Peal](https://github.com/willh258-stack/the-long-peal), made by Claude, Anthropic's AI, over Christmas 2026, which rings every order of twelve bells over thirty-eight years. The landscape, the tower, the sky and the way the page finds its place from the clock come from there. This version was also written by Claude.

## Sources

**The design**

- Frank H. King, [*The 1788 Peal Board. The Restored Peal Board: Some Notes on its Construction and Conservation*](https://www.cl.cam.ac.uk/~fhk1/Bells/1788pealBoard.pdf), The University Church of Saint Mary the Great, Cambridge, February 2011. The gilt frame, the carved border of the panels, the trefoils, the black and gold lettering panel and the twelve graded bells follow the board it describes, and so does the 1788 entry in the page's timeline. King calls the board's ground light blue; it's sage green in a recent photograph, and here. Everything is redrawn in code, and nothing is copied from the photographs.

- A photograph of the ringing chamber, supplied by this repository's owner, for the panelling, the peal boards, the door, the carpet and the maroon sallies. It was only looked at: it isn't in the page or the repository.
- [Bell Ringer's Knot](https://knots3d.com/en/bell-ringers-knot), Knots 3D: number 1147 in *The Ashley Book of Knots*, the half sheepshank that keeps a rope off the floor when its bell isn't in use. The tied ropes are drawn from that and from photographs of the ropes at Great St Mary's.
- Historic England, [Church of St Mary the Great, list entry 1126084](https://historicengland.org.uk/listing/the-list/list-entry/1126084), for the four-stage tower with its polygonal corner turrets.
- Greater Cambridge Shared Planning, [*King's Parade / Senate House Hill*](https://www.greatercambridgeplanning.org/media/blfjfm4s/king-s-parade-senate-house-hill.pdf), for what stands round the church. The buildings are simplified, and moved closer together than they are.

- [Arms of the Diocese of Ely](https://www.heraldry-wiki.com/wiki/Diocese_of_Ely), Heraldry of the World: gules, three ducal coronets two and one or. The Flag Institute's [*Flags on Churches*](https://www.flaginstitute.org/wp/wp-content/uploads/2021/01/Flags-on-Churches.pdf), for the form of the flag: St George's cross with the diocese's arms in the corner by the pole, as the Earl Marshal laid down in 1938. The drawing is this project's own.

**The bells and the ringing**

- *Dove's Guide for Church Bell Ringers*, Central Council of Church Bell Ringers, [Cambridge, University Church of St Mary the Great](https://dove.cccbr.org.uk/detail.php?tbid=922), for the weights and the nominal frequency each bell is tuned to.
- Recordings made at Great St Mary's and supplied by this repository's owner: rounds on the back ten and the tenor alone, 30 November 2026, for the notes of the bells and the band's timing; two from the spiral staircase, of bells 3 to 8, for the balance of the staircase sound; one from outside the tower, of the light eight, for the notes of the 2 and 6 flat and as a check on the balance; and an October recording of bells 3 to 8, for comparison. The recordings themselves aren't in the repository.
- Karol J. Piczak, [ESC-50: Dataset for Environmental Sound Classification](https://github.com/karolpiczak/ESC-50), 2015, whose church bell clips, from [Freesound](https://freesound.org), were measured to learn how big bells are balanced and how long their low notes last. No sound from it is used here.
- Bill Hibbert, [Building a bell sound](https://www.hibberts.co.uk/building-a-bell-sound/) and [The musical sound quality of church bells](https://www.hibberts.co.uk/the-musical-sound-quality-of-church-bells/), for what each note adds to the sound of a bell.
- Jack Pease, quoted in [South West 12 Bell Competition](https://sdgr.org.uk/south-west-12-bell-competition/), Salisbury Diocesan Guild of Ringers, 18 October 2025, for marking up to two faults a row.
- BellBoard, [1,280 Cambridge Surprise Major at Great St Mary's](https://bb.ringingworld.co.uk/view.php?id=1985005), 17 January 2026, in 45 minutes on the lighter eight, for the pace on eight and for the middle eight with the 6 flat.

**The peals**

- Central Council of Church Bell Ringers, [Methods Library](https://cccbr.github.io/methods-library/index.html), for every method, read from the copy that Ben White-Horne keeps up to date at [kneasle/cc-method-lib](https://github.com/kneasle/cc-method-lib).
- [Composition Library](https://complib.org), for fifteen of the compositions and their place notations. Each is linked, with its composer, in [the table above](#the-peals).
- Central Council of Church Bell Ringers, peal records: [25,056 Bristol Surprise Maximus, Alderney, 25 October 2017](https://cccbr.org.uk/peal-performance/?id=517), composed by David G Hull, and [40,320 Plain Bob Major, Loughborough, 27 July 1963](https://cccbr.org.uk/peal-performance/?id=14), composed by C Kenneth Lewis.
- Composition Library, [Cambridge Surprise Maximus](https://complib.org/method/22683), for its first peal, at St Mary-le-Tower, Ipswich, on 15 August 1908.
- Fabian Stedman, [*Campanalogia: or The Art of Ringing Improved*](https://www.gutenberg.org/ebooks/73423) (London: W. Godbid, 1677), for the seventy-five years.

**Lettering**

- [Cabin](https://fonts.google.com/specimen/Cabin), by the Cabin Project Authors, under the [SIL Open Font License](OFL.txt).
- [Feijoa](https://klim.co.nz/fonts/feijoa/), from Klim Type Foundry, is meant for the headings. It's sold, so it isn't included. Put a licensed web font at `src/fonts/feijoa.woff2` and run `python3 build.py`. Until then headings use Feijoa if it's installed on the reader's computer, and otherwise Radley. Figures in headings are always set in Cabin.
- [Radley](https://fonts.google.com/specimen/Radley), by the Radley Project Authors, under the [SIL Open Font License](OFL.txt).

**Software**

- [NumPy](https://numpy.org), [SciPy](https://scipy.org) and [FFmpeg](https://ffmpeg.org), used to measure and build the bells. The page itself uses no libraries.
- Richard Roy and Thomas Kailath, [ESPRIT: Estimation of Signal Parameters via Rotational Invariance Techniques](https://dblp.org/rec/journals/tsp/RoyK89), 1989, the method used to find the tenor's notes.
