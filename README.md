# The Real Long Peal

**[Open the page: fourthbus.github.io/real-long-peal](https://fourthbus.github.io/real-long-peal/)**

A web page that rings church bells. Choose the bells and a method, and it works out every row and rings it, blow by blow, on the twelve bells and 6 flat of a made-up church tower. The tower and its band are fictional; the sounds, the look and the methods come from the real things listed under Sources.

[![Cambridge Surprise Maximus on 28 February: a church tower flying the rainbow flag, cut open, with bells on wheels above the ringing chamber and the church clock between them](cambridge-28-february.png)](https://fourthbus.github.io/real-long-peal/)

## What it does

- Rings any of the 23,665 methods on two to twelve bells in the Central Council's library, with any number of covering bells up to twelve in all.
- Has eighteen published compositions, from 720 Plain Bob Minor to 25,056 Bristol Surprise Maximus. For most other methods it works out a true peal, quarter peal or touch.
- Rings peals on six bells or fewer as whole extents, so that every row comes equally often: 5,040 Plain Bob Doubles is 42 extents.
- Lets you write your own composition for any method that takes bobs or singles. Tap the leads to place calls, or type them by calling position: `W sH`, or `3(W H)` to ring a part three times. The page proves it as you write, outlines false leads, and can finish one that you've begun. You can also start by changing a published composition.
- Names each call by where the conductor's bell is, such as Home or Wrong.
- Rings like a band of people. Every bell has its own ringer, from learners to the best, and the stars, on the scale HawkEar uses, come from how they all ring together. One control asks for a band of a given standard, from learners, who get no stars, to six stars; “Try another band” deals one at random, and tapping a ringer swaps them for somebody else. One poor ringer unsettles the rest. At a quicker peal speed the same standard strikes closer, in milliseconds. A ringer's standard sets how accurate each blow is, how quick or slow each ringer is at handstroke and backstroke, how even the handstroke leads and the speed are, and how often bells clash. The other sets the peal speed. Peal speed is the time 5,040 changes would take. The Strikeometer shows how late (+) or early (−) each bell struck, in milliseconds, at handstroke and at backstroke.
- Lets you ring one of the bells yourself. Press the space bar, or the button, for each blow. The page tells you your place and which bell to follow, and measures your striking.
- Rings open, or half-muffled if you choose.
- Lets you walk round the picture to listen: up in the belfry, on the turret stair, in the street, or by the signpost out across the fen and up in the hills. The view changes with you, and you wear a safety helmet and ear defenders in the belfry. Across the fen there's no echo. The sound bends back down through still, cold air, along paths worked out in [`tools/fen.js`](tools/fen.js), and loses its high notes on the way.
- Opens on Cambridge Surprise Maximus, or on whatever you chose last. From 31 December to 2 January, by the date in Cambridge, it opens on the 15,840 of Kent Treble Bob Major instead, unless you've chosen something else since the 31st.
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
| [`src/own.js`](src/own.js) | Reads and writes callings by calling position, and proves them |
| [`src/human.js`](src/human.js) | Turns rows into times: peal speed, habits at each stroke, ringers listening to the bell in front, and the error HawkEar would hear |
| [`src/sound.js`](src/sound.js), [`src/echo.js`](src/echo.js) | Load the bells, schedule each blow, and make the echo of each listening place |
| [`src/sky.js`](src/sky.js) | Works out where the sun, moon and stars are |
| [`src/scene.js`](src/scene.js), [`src/board.js`](src/board.js), [`src/flags.js`](src/flags.js) | Draw the tower, the bells, Cambridge, the gilt frames and the flag |
| [`src/main.js`](src/main.js) | Runs the page: choices, controls, charts and animation |
| [`sounds/`](sounds) | The bells, in one file, loaded the first time it's needed |

## Building it

```
python3 build.py              # src/ into index.html
python3 build.py whole        # also whole.html, one large file with the bells inside
python3 bells/pack.py         # bells/ into sounds/ (needs ffmpeg and NumPy)
python3 tools/methods.py      # fetches the library of methods again
```

To see it, open `index.html` in a browser.

Three checks need Node:

```
node check/prove.js           # rings every published composition: length, truth, course ends, music
node check/own.js             # writes the published callings by calling position, reads them back and proves them
node check/library.js         # reads every method and rings a spread of the callings and extents found; add a number to try more, then a number of bells
```

## Putting it online

The page is served by the SRCF. The repository is cloned into the home folder there, and only the files that the page uses are copied into `public_html`. On `shell.srcf.net`, once:

```sh
git clone --depth 1 https://github.com/Fourthbus/real-long-peal ~/real-long-peal
mkdir -p -m 755 ~/public_html/real-long-peal
printf 'AuthType None\nRequire all granted\n' > ~/public_html/real-long-peal/.htaccess   # open to everyone, even where the rest of the site asks for a login
chmod 644 ~/public_html/real-long-peal/.htaccess
```

Then, the first time and after each change to `main`:

```sh
cd ~/real-long-peal && git pull --ff-only
rsync -av --delete --chmod=D755,F644 index.html sounds *.png tower.svg ~/public_html/real-long-peal/
```

GitHub Pages serves `main` too. There, a line at the top of `src/page.html` sends visitors on to the SRCF with the rest of their link, so links to the old address keep their ringing.

## Changing it

**Add a peal.** Copy an entry in [`src/peal.js`](src/peal.js). `calls` has one letter for each lead, or each six in Stedman: `p` plain, `b` bob, `s` single, `x` big bob. Run `node check/prove.js`, then rebuild.

**Replace a bell's sound.** Put mono 44,100 Hz FLAC files in [`bells/belfry/`](bells/belfry), named by bell, stroke and take, such as `01-hand1.flac` and `01-back1.flac`. The clapper must strike at the very start. Then run `python3 bells/pack.py`. The stairs, the street, the fen and the hills are worked out from the same files as the page plays. [`bells/analysis`](bells/analysis) has the scripts that made the present ones.

**Fly a flag.** The days are listed at the top of [`src/flags.js`](src/flags.js), and the pole is bare on any other day. The flag goes up at dawn and comes down at dusk by the sun in the picture, when it is six degrees below the horizon, so the pole is bare at night. Add a line such as `['25 December', 'ely'],` or `['Easter + 39', 'ely'],` and rebuild. When two lines fit the same day, the upper one flies. Degree days and the King's official birthday change every year, so add those with their year. Add `?flag=ely` to the page's address to see a flag on any day, and if it's dark, pick morning or afternoon light. The flag moves at eight pictures a second, and turns to a new random direction every twenty seconds. It keeps still for readers who have asked their computer for less motion.

**Add a flag.** Put an SVG in [`flags/`](flags), drawn 100 wide and 60 high with the pole on the left, and made only of filled paths. Its file name is the name to use in `src/flags.js`.

| Flag | File | Flies on |
|---|---|---|
| Diocese of Ely | [`ely.svg`](flags/ely.svg) | Christmas to Epiphany, Easter week, Ascension Day, Pentecost, Trinity Sunday, the patronal festival and All Saints' Day |
| Rainbow flag | [`rainbow.svg`](flags/rainbow.svg) | 1 February and the last day of February |
| St George's cross | [`george.svg`](flags/george.svg) | St George's Day |
| Union Flag | [`union.svg`](flags/union.svg) | Remembrance, Commonwealth Day and royal days |
| University of Cambridge | [`university.svg`](flags/university.svg) | 1 October and degree days |

## Sets of bells

The bells sound A G F♯ E D C♯ B A G F♯ E D from the 1 to the 12, and the 6 flat is a C. A set that ends on the 12 is a back set, and one that starts from the 1 is a front set. The rest are the middle ten, eight and six, and the back or front of each.

![The sets of bells: which bells are in each, what it is called and its key](sets-of-bells.svg)

[`tools/sets.js`](tools/sets.js) draws the picture from the list in [`src/peal.js`](src/peal.js).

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
| 15,840 | Kent Treble Bob Major | Thomas Day | [complib 64478](https://complib.org/composition/64478) |
| 5,056 | Plain Bob Major | John R Pritchard | [complib 14448](https://complib.org/composition/14448) |
| 5,040 | Grandsire Triples | Edward Taylor | [complib 10820](https://complib.org/composition/10820) |
| 5,040 | Plain Bob Triples | David R Finch | [complib 12958](https://complib.org/composition/12958) |
| 720 | Plain Bob Minor | not named there | [complib 11575](https://complib.org/composition/11575) |
| 1,260 | Cross Two | none needed | [BellBoard 1920774](https://bb.ringingworld.co.uk/view.php?id=1920774) |

## Sources

- Frank H. King, [*The 1788 Peal Board. The Restored Peal Board: Some Notes on its Construction and Conservation*](https://www.cl.cam.ac.uk/~fhk1/Bells/1788pealBoard.pdf), The University Church of Saint Mary the Great, Cambridge, February 2011: the colours, gilt frame, trefoils and bells.
- [The Long Peal](https://github.com/willh258-stack/the-long-peal), the project this one grew from.
- Central Council of Church Bell Ringers, [Methods Library](https://cccbr.github.io/methods-library/index.html), read from [kneasle/cc-method-lib](https://github.com/kneasle/cc-method-lib).
- [Composition Library](https://complib.org): sixteen of the compositions, and [Cambridge Surprise Maximus](https://complib.org/method/22683) for its first peal. Its [help on calling positions](https://help.complib.org/compositions/calling_positions/) gives the rules for naming calls.
- Central Council of Church Bell Ringers, [Framework for Method Ringing](https://framework.cccbr.org.uk/edition2/fundamentals.html): what makes a touch true, and how rows may repeat in one longer than an extent.
- BellBoard, [1,260 Cross Two at Saffron Walden](https://bb.ringingworld.co.uk/view.php?id=1920774), Cambridge University Guild, 31 December 2025.
- Central Council peal records: [25,056 Bristol Surprise Maximus](https://cccbr.org.uk/peal-performance/?id=517) and [40,320 Plain Bob Major](https://cccbr.org.uk/peal-performance/?id=14).
- Ancient Society of College Youths, [Landmarks in History](https://www.ascy.org.uk/his_landmarks.htm): the 15,840 of Kent Treble Bob Major in 1868.
- Dorothy L. Sayers, [*The Nine Tailors*](https://en.wikipedia.org/wiki/The_Nine_Tailors), Gollancz, 1934: nine hours of Kent Treble Bob Major to see in the New Year, and what was in the bell chamber.
- Fabian Stedman, [*Campanalogia*](https://www.gutenberg.org/ebooks/73423), 1677.
- *Dove's Guide*, [Cambridge, S Mary the Great](https://dove.cccbr.org.uk/detail.php?tbid=922): the bells' weights and notes.
- BellBoard, [1,280 Cambridge Surprise Major at Great St Mary's](https://bb.ringingworld.co.uk/view.php?id=1985005): the pace on eight bells.
- ANZAB, [Special occasions](https://anzab.org.au/info/specialOccasions.php): when bells are rung half-muffled.
- John Harrison, [Glossary of ringing terms](https://jaharrison.me.uk/Ringing/Glossary/H.html): the words used on the page, and which stroke is muffled.
- Association of Ringing Teachers, [Accuracy statistics](https://ringingteachers.org/simulator-resources/simulator-software/accuracy-statistics): what counts as accurate striking, as a share of the gap between bells.
- John Harrison, [12 bell striking](https://jaharrison.me.uk/New/Articles/Striking12.pdf): the accuracy to aim for on twelve bells.
- Abel, [Controlling Abel's striking](https://www.abelsim.co.uk/doc/strkctrl.htm): modelling error as a share of the gap, and ringers who follow the bell in front.
- Central Council, [How fast should we go?](https://cccbr.org.uk/wp-content/uploads/2016/02/200409.pdf), The Ringing World, 3 September 2004: how far ringing speed varies.
- HawkEar's touch lists for [Market Weighton](https://weightonringing.uk/hawkear/) and the [Society of Royal Cumberland Youths](https://hawkear.srcy.org.uk/index.html): the timings of real touches, which set how each number of stars rings. HawkEar doesn't say where one star ends and the next begins, so the boundaries in `src/human.js` are estimates, read off the touches either side.
- ISO 9613-1, [Attenuation of sound during propagation outdoors](https://www.iso.org/standard/17426.html): how much of each note the air takes on the way across the fen.
- T. F. W. Embleton, [Review of outdoor sound propagation](https://www.ioa.org.uk/system/files/publications/TFW%20EMBLETON%20REVIEW%20OF%20OUTDOOR%20SOUND%20PROPAGATION%20-%20THE%20SOUND%20FIELD%20MICROMETEOROLOGY%20AND%20TOPOGRAPHY.pdf), Institute of Acoustics: how still night air and flat ground carry sound. The ground's own effect uses M. E. Delany and E. N. Bazley's formula, *Applied Acoustics* 3, 1970.
- Knots 3D, [Bell Ringer's Knot](https://knots3d.com/en/bell-ringers-knot): how the unused ropes are tied.
- Historic England, [Church of St Mary the Great](https://historicengland.org.uk/listing/the-list/list-entry/1126084), and Greater Cambridge Shared Planning, [*King's Parade / Senate House Hill*](https://www.greatercambridgeplanning.org/media/blfjfm4s/king-s-parade-senate-house-hill.pdf): the tower and the buildings round it.
- Wikimedia Commons, [Great Saint Mary's Church (Cambridge)](https://commons.wikimedia.org/wiki/File:Great_Saint_Mary%27s_Church_%28Cambridge%29.jpg): how the tower steps in on its way up.
- [Arms of the Diocese of Ely](https://www.heraldry-wiki.com/wiki/Diocese_of_Ely), Heraldry of the World, and the Flag Institute's [*Flags on Churches*](https://www.flaginstitute.org/wp/wp-content/uploads/2021/01/Flags-on-Churches.pdf): the diocese's flag, and the feasts it flies on.
- Great St Mary's, [Flying the Flag](https://www.greatstmarys.org/post/flying-the-flag): the rainbow flag on the tower. The church's [sermons](https://www.greatstmarys.org/sermons) give the Sunday of its patronal festival.
- Department for Culture, Media and Sport, [Designated days for Union Flag flying](https://www.gov.uk/guidance/designated-days-for-union-flag-flying).
- University of Cambridge, [Flying of flags from the Old Schools](https://www.admin.cam.ac.uk/reporter/2025-26/weekly/6817/6817-public.pdf), [degree ceremony dates](https://www.cambridgestudents.cam.ac.uk/graduation/degree-ceremonies/degree-ceremony-dates) and [coat of arms](https://www.cam.ac.uk/about-the-university/history/the-coat-of-arms); Flags of the World, [Cambridge University](https://crwflags.com/FoTW/FLAGS/gb_cambu.html): its flag on this church.
- [Cabin](https://fonts.google.com/specimen/Cabin) and [Radley](https://fonts.google.com/specimen/Radley), under the [SIL Open Font License](OFL.txt).
