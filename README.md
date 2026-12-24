# The Real Long Peal

**[Open the page: fourthbus.github.io/real-long-peal](https://fourthbus.github.io/real-long-peal/)**

A web page that rings church bells. Choose the bells and a method, and it works out every row and rings it, blow by blow, on the twelve bells and 6 flat of Great St Mary's, Cambridge.

[![Cambridge Surprise Maximus at Great St Mary's: the tower cut open, with bells on wheels above the ringing chamber and the church clock between them](preview.png)](https://fourthbus.github.io/real-long-peal/)

## What it does

- Rings any of the 23,665 methods on two to twelve bells in the Central Council's library, with any number of covering bells up to twelve in all.
- Has seventeen published compositions, from 720 Plain Bob Minor to 25,056 Bristol Surprise Maximus. For most other methods it works out a true peal, quarter peal or touch.
- Rings peals on six bells or fewer as whole extents, so that every row comes equally often: 5,040 Plain Bob Doubles is 42 extents.
- Names each call by where the conductor's bell is, such as Home or Wrong.
- Rings like a band of people. How far blows stray, each ringer's habits at handstroke and backstroke, uneven handstroke leads, clashes and the peal speed can all be adjusted, and all of them count in the averages and standard deviations. Peal speed is the time 5,040 changes would take. The Strikeometer shows how late (+) or early (−) each bell struck, in milliseconds, at handstroke and at backstroke.
- Lets you ring one of the bells yourself. Press the space bar, or the button, for each blow. The page tells you your place and which bell to follow, and measures your striking.
- Rings open or half-muffled. On New Year's Eve the muffles are on until midnight.
- Plays the bells as heard from the belfry, the staircase, outside or across the fields.
- Shows each bell swinging full circle, with its rope, under the sun, moon and stars as they are over Cambridge. The clock on the tower tells Cambridge time.
- Draws the rows page by page, and goes to any row, lead or call you tap.
- Makes a link that plays the same ringing to someone else at the same moment. There is no server: every blow is worked out from the time the ringing began.

## How the code fits together

`index.html` is built from `src/`, and uses no libraries.

| File | What it does |
|---|---|
| [`src/page.html`](src/page.html) | The page's markup, words and styles |
| [`src/peal.js`](src/peal.js) | Turns place notation and calls into rows; names calling positions; holds the published compositions and the sets of bells |
| [`src/library.js`](src/library.js) | Reads and searches the methods in [`src/methods.txt`](src/methods.txt) |
| [`src/find.js`](src/find.js) | Finds a true calling for a method with no published composition here, and builds peals out of extents |
| [`src/human.js`](src/human.js) | Turns rows into times: peal speed, habits at each stroke, and ringers listening to the bell in front |
| [`src/sound.js`](src/sound.js), [`src/echo.js`](src/echo.js) | Load the bells, schedule each blow, and make the echo of each listening place |
| [`src/sky.js`](src/sky.js) | Works out where the sun, moon and stars are |
| [`src/scene.js`](src/scene.js), [`src/board.js`](src/board.js), [`src/flags.js`](src/flags.js) | Draw the tower, the bells, Cambridge, the gilt frames and the flag |
| [`src/main.js`](src/main.js) | Runs the page: choices, controls, charts and animation |
| [`sounds/`](sounds) | The bells, in two files, each loaded the first time it's needed |

## Building it

```
python3 build.py              # src/ into index.html
python3 build.py whole        # also whole.html, one large file with the bells inside
python3 bells/pack.py         # bells/ into sounds/ (needs ffmpeg and NumPy)
python3 tools/methods.py      # fetches the library of methods again
```

To see it, open `index.html` in a browser.

Two checks need Node:

```
node check/prove.js           # rings every published composition: length, truth, course ends, music
node check/library.js         # reads every method and rings a spread of the callings and extents found; add a number to try more, then a number of bells
```

## Changing it

**Add a peal.** Copy an entry in [`src/peal.js`](src/peal.js). `calls` has one letter for each lead, or each six in Stedman: `p` plain, `b` bob, `s` single, `x` big bob. Run `node check/prove.js`, then rebuild.

**Replace a bell's sound.** Put mono 44,100 Hz FLAC files in [`bells/belfry/`](bells/belfry), named by bell, stroke and take, such as `01-hand1.flac` and `01-back1.flac`. The clapper must strike at the very start. Then run `python3 bells/pack.py`. [`bells/analysis`](bells/analysis) has the scripts that made the present ones.

**Fly a flag.** The pole is bare unless the day is listed at the top of [`src/flags.js`](src/flags.js). Add a line such as `['25 December', 'ely'],` or `['Easter', 'ely'],` and rebuild. Add `?flag=ely` to the page's address to see the Diocese of Ely's flag on any day.

## Sets of bells

The bells sound A G F♯ E D C♯ B A G F♯ E D from the 1 to the 12, and the 6 flat is a C.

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
| 2 | back two (D), middle two (G), light two (A) |

## Published compositions

The compositions belong to their composers.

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
| 1,260 | Cross Two | none needed | [BellBoard 1920774](https://bb.ringingworld.co.uk/view.php?id=1920774) |

## Sources

- Frank H. King, [*The 1788 Peal Board. The Restored Peal Board: Some Notes on its Construction and Conservation*](https://www.cl.cam.ac.uk/~fhk1/Bells/1788pealBoard.pdf), The University Church of Saint Mary the Great, Cambridge, February 2011: the colours, gilt frame, trefoils and bells.
- [The Long Peal](https://github.com/willh258-stack/the-long-peal), the project this one grew from.
- Central Council of Church Bell Ringers, [Methods Library](https://cccbr.github.io/methods-library/index.html), read from [kneasle/cc-method-lib](https://github.com/kneasle/cc-method-lib).
- [Composition Library](https://complib.org): fifteen of the compositions, and [Cambridge Surprise Maximus](https://complib.org/method/22683) for its first peal. Its [help on calling positions](https://help.complib.org/compositions/calling_positions/) gives the rules for naming calls.
- Central Council of Church Bell Ringers, [Framework for Method Ringing](https://framework.cccbr.org.uk/edition2/fundamentals.html): what makes a touch true, and how rows may repeat in one longer than an extent.
- BellBoard, [1,260 Cross Two at Saffron Walden](https://bb.ringingworld.co.uk/view.php?id=1920774), Cambridge University Guild, 31 December 2025.
- Central Council peal records: [25,056 Bristol Surprise Maximus](https://cccbr.org.uk/peal-performance/?id=517) and [40,320 Plain Bob Major](https://cccbr.org.uk/peal-performance/?id=14).
- Fabian Stedman, [*Campanalogia*](https://www.gutenberg.org/ebooks/73423), 1677.
- *Dove's Guide*, [Cambridge, S Mary the Great](https://dove.cccbr.org.uk/detail.php?tbid=922): the bells' weights and notes.
- BellBoard, [1,280 Cambridge Surprise Major at Great St Mary's](https://bb.ringingworld.co.uk/view.php?id=1985005): the pace on eight bells.
- ANZAB, [Special occasions](https://anzab.org.au/info/specialOccasions.php): ringing half-muffled on New Year's Eve, and taking the muffles off for midnight.
- John Harrison, [Glossary of ringing terms](https://jaharrison.me.uk/Ringing/Glossary/H.html): the words used on the page, and which stroke is muffled.
- [South West 12 Bell Competition](https://sdgr.org.uk/south-west-12-bell-competition/), Salisbury Diocesan Guild of Ringers: how a judge marks striking.
- Bill Hibbert, [Building a bell sound](https://www.hibberts.co.uk/building-a-bell-sound/) and [The musical sound quality of church bells](https://www.hibberts.co.uk/the-musical-sound-quality-of-church-bells/).
- Karol J. Piczak, [ESC-50](https://github.com/karolpiczak/ESC-50): church bell clips measured for balance. None of its sounds are used.
- Richard Roy and Thomas Kailath, [ESPRIT](https://dblp.org/rec/journals/tsp/RoyK89), 1989: the method that finds the notes in a bell's sound.
- Knots 3D, [Bell Ringer's Knot](https://knots3d.com/en/bell-ringers-knot): how the unused ropes are tied.
- Historic England, [Church of St Mary the Great](https://historicengland.org.uk/listing/the-list/list-entry/1126084), and Greater Cambridge Shared Planning, [*King's Parade / Senate House Hill*](https://www.greatercambridgeplanning.org/media/blfjfm4s/king-s-parade-senate-house-hill.pdf): the tower and the buildings round it.
- Wikimedia Commons, [Great Saint Mary's Church (Cambridge)](https://commons.wikimedia.org/wiki/File:Great_Saint_Mary%27s_Church_%28Cambridge%29.jpg): how the tower steps in on its way up.
- [Arms of the Diocese of Ely](https://www.heraldry-wiki.com/wiki/Diocese_of_Ely), Heraldry of the World, and the Flag Institute's [*Flags on Churches*](https://www.flaginstitute.org/wp/wp-content/uploads/2021/01/Flags-on-Churches.pdf).
- [Cabin](https://fonts.google.com/specimen/Cabin) and [Radley](https://fonts.google.com/specimen/Radley), under the [SIL Open Font License](OFL.txt).
