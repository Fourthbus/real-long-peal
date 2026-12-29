# Working on the page

## How the code fits together

`index.html` is built from `src/`, and uses no libraries.

| File | What it does |
|---|---|
| [`src/page.html`](page.html) | The page's markup, words and styles |
| [`src/peal.js`](peal.js) | Turns place notation and calls into rows; names calling positions; holds the published compositions and the sets of bells |
| [`src/library.js`](library.js) | Reads and searches the methods in [`src/methods.txt`](methods.txt) |
| [`src/find.js`](find.js) | Finds a true calling for a method with no published composition here, and builds peals out of extents |
| [`src/extent.js`](extent.js), [`src/maximus.txt`](maximus.txt) | Works out the extents on seven bells and more, and finds any row in them |
| [`src/own.js`](own.js) | Reads and writes callings by calling position, and proves them |
| [`src/human.js`](human.js) | Turns rows into times: peal speed, habits at each stroke, ringers listening to the bell in front, and the error HawkEar's Contest model would find |
| [`src/sound.js`](sound.js), [`src/echo.js`](echo.js) | Load the bells, schedule each blow live or work out five minutes ahead for music mode, and make the echo of each listening place |
| [`src/sky.js`](sky.js) | Works out where the sun, moon and stars are |
| [`src/scene.js`](scene.js), [`src/board.js`](board.js), [`src/flags.js`](flags.js) | Draw the tower, the bells, Cambridge, the gilt frames and the flag |
| [`src/main.js`](main.js) | Runs the page: choices, controls, charts and animation |
| [`sounds/`](../sounds) | The bells, in one file, loaded the first time it's needed |

## Building it

```
python3 build.py              # src/ into index.html
python3 build.py whole        # also whole.html, one large file with the bells inside
python3 bells/pack.py         # bells/ into sounds/ (needs ffmpeg and NumPy)
python3 tools/methods.py      # fetches the library of methods again
node tools/maximus.js         # writes src/maximus.txt again, after a change to the extent of Maximus
```

To see it, open `index.html` in a browser.

Five checks need Node:

```
node check/prove.js           # rings every published composition: length, truth, course ends, music
node check/own.js             # writes the published callings by calling position, reads them back and proves them
node check/extent.js          # rings every row of the extents of Plain Bob on seven to twelve bells; add a number of bells, then "all" for every method
node check/sets.js            # the sets of bells, the scales and every way of picking bells by hand
node check/library.js         # reads every method and rings a spread of the callings and extents found; add a number to try more, then a number of bells
node check/contest.js FILE.csv   # compares the page's Contest model with HawkEar's own, from the strike data and ideal times you can download with a touch
```

## Changing it

**Add a peal.** Copy an entry in [`src/peal.js`](peal.js). `calls` has one letter for each lead, or each six in Stedman: `p` plain, `b` bob, `s` single, `x` big bob. Run `node check/prove.js`, then rebuild.

**Replace a bell's sound.** Put mono 44,100 Hz FLAC files in [`bells/belfry/`](../bells/belfry), named by bell, stroke and take, such as `01-hand1.flac` and `01-back1.flac`. The clapper must strike at the very start. Then run `python3 bells/pack.py`. The stairs, the street, the fen and the hills are worked out from the same files as the page plays. [`bells/analysis`](../bells/analysis) has the scripts that made the present ones.

**Fly a flag.** The days are listed at the top of [`src/flags.js`](flags.js), and the pole is bare on any other day. The flag goes up at dawn and comes down at dusk by the sun in the picture, when it is six degrees below the horizon, so the pole is bare at night. Add a line such as `['25 December', 'ely'],` or `['Easter + 39', 'ely'],` and rebuild. When two lines fit the same day, the upper one flies. Degree days and the King's official birthday change every year, so add those with their year. Add `?flag=ely` to the page's address to see a flag on any day, and if it's dark, pick morning or afternoon light. The flag moves at eight pictures a second, and turns to a new random direction every twenty seconds. It keeps still for readers who have asked their computer for less motion.

**Add a flag.** Put an SVG in [`flags/`](../flags), drawn 100 wide and 60 high with the pole on the left, and made only of filled paths. Its file name is the name to use in `src/flags.js`.

| Flag | File | Flies on |
|---|---|---|
| Diocese of Ely | [`ely.svg`](../flags/ely.svg) | Christmas to Epiphany, Easter week, Ascension Day, Pentecost, Trinity Sunday, the patronal festival and All Saints' Day |
| Rainbow flag | [`rainbow.svg`](../flags/rainbow.svg) | 1 February and the last day of February |
| St George's cross | [`george.svg`](../flags/george.svg) | St George's Day |
| Union Flag | [`union.svg`](../flags/union.svg) | Remembrance, Commonwealth Day and royal days |
| University of Cambridge | [`university.svg`](../flags/university.svg) | 1 October and degree days |

**Change the sets of bells.** The sets, and the scales the page recognises when someone picks bells by hand, are listed in [`src/peal.js`](peal.js). `node tools/sets.js` draws the picture in the README from both lists, and `node check/sets.js` checks them. The sound's paths across the fen come from [`tools/fen.js`](../tools/fen.js).
