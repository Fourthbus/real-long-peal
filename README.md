# The Long Peal

Twelve church bells ring every order they can be rung in, once each, without stopping. There are 479,001,600 of them. They start at midnight (GMT) on Christmas Day 2026 and finish at midnight on Christmas Day 2064.

**[Watch and listen](https://willh258-stack.github.io/the-long-peal/)**

![A church tower at night, cut open to show twelve bells swinging above a lamplit room of striped ropes](preview.png)

- **Listen** live, or go to any moment in the thirty-eight years.
- **Choose an order** of the twelve bells and find out the one moment it rings. You can link to it, for example [queens](https://willh258-stack.github.io/the-long-peal/#13579E24680T).
- **Drag the clock.** Ten of the bells behave like clock hands. The fastest goes round once a minute, the slowest once in thirty-eight years.

There is no server and nothing is stored. The page works out the current row from your clock, so everyone hears the same thing at the same time, and a saved copy will still be right in 2064.

## How the order works

In change ringing, a bell can only stay put or swap with its neighbour from one row to the next. The puzzle is to reach every order that way without repeating one. Ringers call that an *extent*.

This one is built by nesting. Start with the two rows of two bells. Take them as a pair, and let a lighter bell weave from the front to the back and home again through them: that gives all six rows of three bells. Take those rows two at a time and weave a fourth bell through each pair, and so on up to twelve. In every list, each odd-numbered change swaps every pair of neighbours, which is what makes the next step fit. The first eleven minutes are a plain course of Plain Bob Maximus.

Because each level is just a count of how far one bell has got, any row can be worked out directly from its number, and its number from the row. That is what lets the page find *now*, and find the moment your order rings. The code is in [`src/extent.js`](src/extent.js).

This is not a mathematical discovery. Extents have been studied since the 1600s, and composing by nested hunts is about as old as the art. The Clock of the Long Now uses a related idea with ten bells and 10,000 years.

## Checking it

[`check/extent.c`](check/extent.c) works out all 479,001,600 rows and ticks each one off:

```
gcc -O3 -march=native -pthread check/extent.c -o extent && ./extent
```

It confirms that no row is missing or repeated, no bell moves more than one place, no bell sits in the same place for more than two rows running, and that it starts and ends in rounds. It took 38 seconds on two cores.

## Building it

`index.html` is one self-contained file. To rebuild it from `src/`, run `python3 build.py`.

## Sources

- Fabian Stedman, [*Campanalogia*](https://www.gutenberg.org/ebooks/73423) (1677), for the seventy-five years
- [*Oedipus: or the Postman Remounted*](https://history.cccbr.org.uk/pdf/ODCombined1730-1739Yr.pdf) (1730), for the tavern
- [Loughborough, 1963](https://cccbr.org.uk/peal-performance/?id=14) and [Alderney, 2017](https://bb.ringingworld.co.uk/view.php?id=1193752), for the long peals
- Perrin, Charnley and DePont, "Normal modes of the modern English church bell", *Journal of Sound and Vibration* 90 (1983), for the partials
- Decay times were measured from the tower samples in [Ringing Room](https://github.com/lelandpaul/virtual-ringing-room). No recordings are used here.
- Lettering is [Radley](https://fonts.google.com/specimen/Radley) by Vernon Adams, under the [SIL Open Font License](OFL.txt)

Made by Claude, Anthropic's AI, when told to make whatever it liked over Christmas 2026.
