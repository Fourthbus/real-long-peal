/* ---------- The ringing ----------
   A method is written as place notation: which places stay put in each change, while every other
   pair of neighbours swaps ("-" means they all swap, T is twelve). A composition is a list of calls,
   one letter for each lead: p for plain, b for a bob, s for a single, x for a big bob. From those
   two things every row of the peal is worked out here, and nothing else is stored. Covering bells ring
   last in every row. */
const Peal = (() => {
  const SIGN = '1234567890ET', name = b => SIGN[b - 1];             // how ringers write ten, eleven and twelve

  // written as the Central Council's library writes them: each part before or after the comma is read forwards, then back again
  const METHODS = {
    crosstwo:     { name: 'Cross Two',                     pn: '-' },
    bristol:      { name: 'Bristol Surprise Maximus',      pn: '-5T-14.5T-5T.36.14-7T.58.16-9T.70.18-18.9T-18-1T,1T' },
    cambridge:    { name: 'Cambridge Surprise Maximus',    pn: '-3T-14-125T-36-147T-58-169T-70-18-9T-10-ET,12' },
    yorkshire:    { name: 'Yorkshire Surprise Maximus',    pn: '-3T-14-5T-16-127T-38-149T-50-16-7T-18-ET,12' },
    lincolnshire: { name: 'Lincolnshire Surprise Maximus', pn: '-3T-14-5T-16-7T-18-9T-10-18-9T-70-ET,12' },
    zanussi:      { name: 'Zanussi Surprise Maximus',      pn: '-5T-14.5T-12.3T.14-12.5T.16-16.7T.58-18.9T-18-9T,1T' },
    julie:        { name: 'Julie McDonnell Alliance Maximus', pn: '-3T-14-12-3T.14-14.3T.14-14.3T.14-14.3T.14-ET,12' },
    plainbob:     { name: 'Plain Bob Maximus',             pn: '-1T-1T-1T-1T-1T-1T,12' },
    plaintriples: { name: 'Plain Bob Triples',             pn: '7.1.7.1.7.1.7,127' },
    stedman:      { name: 'Stedman Cinques',               pn: '3.1.E.3.1.3,1' },
    cambridgeroyal:   { name: 'Cambridge Surprise Royal', pn: '-30-14-1250-36-1470-58-16-70-18-90,12' },
    yorkshiremajor:   { name: 'Yorkshire Surprise Major', pn: '-38-14-58-16-12-38-14-78,12' },
    bristolmajor:     { name: 'Bristol Surprise Major',   pn: '-58-14.58-58.36.14-14.58-14-18,18' },
    kent:             { name: 'Kent Treble Bob Major',    pn: '34-34.18-12-18-12-18-12-18,18' },
    plainbobmajor:    { name: 'Plain Bob Major',          pn: '-18-18-18-18,12' },
    grandsiretriples: { name: 'Grandsire Triples',        pn: '3,1.7.1.7.1.7.1' },
    plainbobminor:    { name: 'Plain Bob Minor',          pn: '-16-16-16,12' }
  };

  /* Peals composed by other people and published by them; each keeps its composer's name and a link to
     where it is printed. The calls were written out from the printed courses, then rung through by
     check/prove.js: every course end, every row and the music counts agree with the source.
     To add one, copy an entry. "calls" has one letter a lead (or a six, in Stedman). */
  const COMPOSITIONS = [
    { id: 'bristol5088', method: 'bristol', length: 5088, by: 'David G Hull', claims: {fives: 4, sixes: 4, front: 286, back: 267},
      source: 'https://complib.org/composition/10352',
      heads: 'M W H', table: '64352 – . –|56342 . – .|24365 s s– .|64523 –s s .|35426 – . –|23456 . – .',
      note: '4 56s, 4 65s, 286 runs of four at the front and 267 at the back, and back rounds.',
      calls: 'ppbppppppppppbppppppppppbpppppppppspppsppppppbpppppppppbppppppspppspppppppppbppppppppppbppppppppppbppppppp' },
    { id: 'cambridge5042', method: 'cambridge', length: 5042, by: 'Roderick W Pipe', claims: {fives: 15, sixes: 18, front: 18, back: 191},
      source: 'https://complib.org/composition/12252',
      heads: 'M W H', table: '34256 . . 2|25346 . – –|64352 – – –|56342 . – .|43265 – – 3|62534 – – .|(32456) – s .',
      note: '15 56s, 18 65s, 18 runs of four at the front and 191 at the back.',
      calls: 'ppppppppppbppppppppppbpppppbppppbppppbbppppbpppppbpppppppppbbppppbppppppppppbppppppppppbppppbbpppppppppbs' },
    { id: 'yorkshire5042', method: 'yorkshire', length: 5042, by: 'Donald F Morrison', claims: {fives: 11, sixes: 12, front: 156, back: 207},
      source: 'https://complib.org/composition/17709',
      heads: 'M W H', table: '42356 . . –|54326 . – .|24365 s s ss|64325 . s .|53246 s – 2|52436 . – 2|(32456) . s .',
      note: '11 56s, 12 65s, 156 runs of four at the front and 207 at the back, and back rounds.',
      calls: 'ppppppppppbpppppbpppppppppssppppsppppppppppspppppspppppppppsbppppbppppppppppbpppppbppppbppppppppppbppppps' },
    { id: 'lincolnshire5040', method: 'lincolnshire', length: 5040, by: 'Frank T Blagrove', claims: {fives: 18, sixes: 18, front: 156, back: 191},
      source: 'https://complib.org/composition/10334',
      heads: 'B M W H', table: '52436 . . – .|52364 x . . –|32465 . – . 3|64523 . – – .|35426 . – . –|23456 . . – 3',
      note: '18 56s, 18 65s, 156 runs of four at the front and 191 at the back.',
      calls: 'pppppbpppppppxppbppppbpppppbppppppppppbppppppppppbppppbbpppppppppbpppppbpppppbppppbppppppppppbppppppppppb' },
    { id: 'zanussi5088', method: 'zanussi', length: 5088, by: 'John S Warboys', claims: {fives: 15, sixes: 10, front: 128, back: 289},
      source: 'https://complib.org/composition/54997',
      heads: 'M W H', table: '43526 . 2 –|25634 – – .|34562 – 2 2|32465 2 . –|64523 – – .|23456 – 2 2',
      note: '15 56s, 10 65s, 128 runs of four at the front and 289 at the back.',
      calls: 'ppppppppppbpbpppbpppbppppppppbpppppbppppppppbpbpppbpbpppbpbppppppppppbpppbppppppppbpppppbppppppppbpbpppbpb' },
    { id: 'julie5060', method: 'julie', length: 5060, by: 'James Motts', claims: {fives: 8, front: 31, back: 276},
      source: 'https://complib.org/composition/31513',
      heads: 'M W H', table: '64352 – . –|56342 . – .',
      note: 'Five times over. 8 56s, 31 runs of four at the front and 276 at the back.',
      calls: 'ppppbpppppbpppppbpppppppppbpppppbpppppbpppppppppbpppppbpppppbpppppppppbpppppbpppppbpppppppppbpppppbpppppbppppp' },
    { id: 'plainbob5016', method: 'plainbob', length: 5016, by: 'Samuel M Austin', claims: {fives: 22, front: 172, back: 172},
      source: 'https://complib.org/composition/26621',
      heads: 'W M H', table: '42635 – – .|56234 ––s––s – –|35264 – ––s––s .|23456 – – ––s––s',
      note: '22 56s, 172 runs of four at each end of the row, and back rounds.',
      calls: 'bppppppppbpbppppppppppbppppppppppsppppppppppbppppppppppbppppppppppsppppppppbbbppppppppbppppppppppbppppppppppsp' +
      'pppppppppbppppppppppbppppppppppspbppppppppbbppppppppppbppppppppppsppppppppppbppppppppppbpppppppppps' },
    { id: 'stedman5007', method: 'stedman', covers: 1, length: 5007, by: 'John Hyden', claims: {fives: 17, sixes: 18, front: 10},
      source: 'https://complib.org/composition/22789',
      heads: '2 6 13 15 19', table: '21436578E90 . . a . .|412365 . – . . s|213465 . – . . 2|314265 . – . . 2|413265 . – . . s|312465 . – . . 2|315264 . . . . –|3142568709E . . b . .|213456 . . A . .|21345678E90 – . s s .|2143658709E . . B . .',
      note: 'a = 1.5.7.8.10.11.s13.15.16 (20). b = 2.s5.6.s13.14.15. A is the five courses from 412365 to 312465; B is those and the three after them. 17 56s and 18 65s. The tenor covers.',
      calls: 'bpppbpbbpbbpspbbpppppppppbppppppppppppsppppppppbppppppppppppbpppppppppppppppppppppbppppppppbppppppppppppbppppp' +
      'ppppppppppppppppbppppppppbppppppppppppsppppppppbppppppppppppbpppppppppppppppppppppbpppppppppppppppppppppbppppb' +
      'ppsbppppppsbbppppppppppppbppppppppppppsppppppppbppppppppppppbpppppppppppppppppppppbppppppppbppppppppppppbppppp' +
      'ppppppppppppppppbppppppppbppppppppppppsppppppppbppppppppppppbpppppppppppppppppppppbppppbppppppppppspsppppppppp' +
      'pppbppppppppppppsppppppppbppppppppppppbpppppppppppppppppppppbppppppppbppppppppppppbpppppppppppppppppppppbppppp' +
      'pppbppppppppppppsppppppppbppppppppppppbpppppppppppppppppppppbpppppppppppppppppppppbppppbppsbppppppsbbppppppppp' +
      'pppbppppppppppppsppppppppbppppppppppppbpppppppppppppppppppppbppppppppbppppppppppppbpppppppppppppppppppppbppppp' +
      'pppbppppppppppppsppppppppbppppppppppppbpppppppppppppppppppppbppp' },
    { id: 'bristol25056', method: 'bristol', length: 25056, by: 'David G Hull', use: { b: '10', s: '10ET' }, claims: {fives: 22, sixes: 10},
      source: 'https://cccbr.org.uk/peal-performance/?id=517',
      heads: '2 3 4 5 7 9 11', table: '34256 . . . 3 . – .|65432 – . . – . . .|45362 – . . . . 2 .|453627T0E89 . . – . s . s|453627T8E90 . . . . – . .|453627T90E8 . . . . – . s|56342ET9078 – s . . . . .|563427890ET . s s 3 . . .|64352 – . . . . . .|24536 . . . (a) . . .|46325 – . . – . 2 .|63425 3 . . . . – .|53624 . . . – . . .|54326ET9078 . s s – . 2 .|64523 . . . – . . .|645237890ET . s s . . . 3|25463 – . . . . – .|53462 . . . 2 . – .|246583079 2 . . 2 – . .|354267890 . . . (b) . . .|43526 . . . . . 2 .|45236 2 . . . . – .|23456 2 . . . . 2 .',
      note: 'Tenths place calls. a = 1.8.15.22.29.36.39 (41). b = 2.6.7.14.21.28.35.42.47.49.56 (56). 22 56s, 10 65s and 44 7890ETs at the front. The longest peal yet on twelve: Alderney, 25 October 2017, in 16 hours 7 minutes.',
      calls: 'ppppbppppppppppbppppppppppbpppbpppbppbpppppppbppppppbppppppppppbpppppbppspppsppppppbppppppppppbpppspbspppppppp' +
      'ppssbppppppppppbppppppppppbpppppppbpppppppppbppppppbppppppbppppppbppppppbppppppbppbpppbppbpppbppppppppppbpppbp' +
      'pppppppppbppppppppppbppppppbppppppbppppppppssbpppbppppppppppbppppppbppppppppssppppppbppppppppppbppppppppppbpbp' +
      'pppppbppppppbppppppppppbpppbpppbppppppppppbppbppppppppppbpbpbpppbbppppppbppppppbppppppbppppppbppppppbppppbpbpp' +
      'ppppbppppppppbppppppppppbpppbppppppppppbppppppbpppbppppppppppbppppppbppppppppppbpp' },
    { id: 'cambridgeroyal5040', method: 'cambridgeroyal', length: 5040, by: 'Donald F Morrison', claims: {fives: 6, sixes: 6, front: 17, back: 217},
      source: 'https://complib.org/composition/16009',
      heads: 'M W H', table: '46352 – . s|53624 s s s|23465 – s .|64532 s – s|35246 – – .|64523 – s –|26543 . – .',
      note: 'In two parts: rung twice over. 6 56s, 6 65s, 17 runs of four at the front and 217 at the back.',
      calls: 'pppbppppspppsspppspppbspppppppsbpppspppbbpppppppbspppbppppbpppppppbppppspppsspppspppbspppppppsbpppspppbbpppp' +
      'pppbspppbppppbpppp' },
    { id: 'yorkshiremajor5056', method: 'yorkshiremajor', length: 5056, by: 'Jonathan H Potter', claims: {front: 52, back: 88},
      source: 'https://complib.org/composition/18778',
      heads: 'V B M W F I H', table: '42356 . . . . . . –|54326 . . . – . . .|4237568 . . – . . – 3|3462578 . – 3 . – . .|34256 . . 2 2 . . –|56342 . . 2 – . . .|45362 3 . . – . . .|25463 . . 2 . . . .|62534 . – . . . . 2|45236 . . – . . . –|2345678 . . . – . . –',
      note: '140 runs of four, 52 at the front and 88 at the back, and back rounds.',
      calls: 'ppppppbpppbpppppbppbppppbppppppbppppppbpbppppbppppppbppppppbpbpppbppppppbbppppppbppbppbppppppbbpppbppppppbpp' +
      'ppppbppbpppppbppppppbpppppbpbppppppbppbpppbpppbppb' },
    { id: 'bristolmajor5056', method: 'bristolmajor', length: 5056, by: 'Frederick Dench', claims: {front: 66, back: 64},
      source: 'https://complib.org/composition/85996',
      heads: 'M B H', table: '35426 – – .|35264 – 2 2|25634 – – –|53246 . – .|34256 – – .|53624 – 3 –|32546 . – .',
      note: 'In two parts: rung twice over. 130 runs of four, 66 at the front and 64 at the back, and tittums.',
      calls: 'pbppbppppbppbppppppbpppbbpbppbpppbpppbppppbppbppppbppbppppppbppppppbpppbpppbppppbppbppppbppbppppppbpppbbpbpp' +
      'bpppbpppbppppbppbppppbppbppppppbppppppbpppbpppbppp' },
    { id: 'kent15840', method: 'kent', length: 15840, by: 'Thomas Day', claims: {fives: 24, front: 92, back: 142},
      source: 'https://complib.org/composition/64478',
      label: 'Long length of 15,840, published', tag: 'published long length',
      heads: 'M I B F V W H', table: '23564 . . – . . . –|5273468 . . – – . . .|7263458 – . – . – . –|76324 . . . . . – 2|7562438 . – . . . – –|(2354768) . . . 2 . . .|3624578 . . – . – . .|64352 . . – . . . .|46532 . – . . – – 2|6752438 – – . . 2 . .|76425 . . – . . – 2|5437268 . . . – . . .|3467258 – . – . – . –|4275368 . – – . . – –|2563478 . – – . . . –|63542 . . 2 . . – .|4235678 . . 2 . . . .',
      note: 'In three parts: rung three times over. 234 runs of four, 92 at the front and 142 at the back. The course in brackets runs straight into the next one. First rung at Bethnal Green on 27 April 1868.',
      calls: 'pppbpppbpppbbppppppbppbpbppbppppppbpbbppbpppbpbppppbppbpbpbpppppbpppppbppbpbpbbpbpbppbbpppppbppbpbbppppbpppppp' +
      'bppbpbppbppbbppbpbppbbpppbpppbppppppbppbppppbppppppbppppppbpppbpppbbppppppbppbpbppbppppppbpbbppbpppbpbppppbppb' +
      'pbpbpppppbpppppbppbpbpbbpbpbppbbpppppbppbpbbppppbppppppbppbpbppbppbbppbpbppbbpppbpppbppppppbppbppppbppppppbppp' +
      'pppbpppbpppbbppppppbppbpbppbppppppbpbbppbpppbpbppppbppbpbpbpppppbpppppbppbpbpbbpbpbppbbpppppbppbpbbppppbpppppp' +
      'bppbpbppbppbbppbpbppbbpppbpppbppppppbppbppppbppppppbppp' },
    { id: 'plainbobmajor5056', method: 'plainbobmajor', length: 5056, by: 'John R Pritchard', claims: {front: 59, back: 59},
      source: 'https://complib.org/composition/14448',
      heads: 'W B H', table: '24536 – . 2|32546 – . 3|32465 – – 3|32654 – – 2[–]',
      note: 'In four parts, with a single for the bracketed bob in the second and the last. 59 runs of four at each end of the row, tittums and back rounds.',
      calls: 'bpppppbppppppbbpppppbppppppbppppppbbppbpppbppppppbppppppbbppbpppbppppppbppppppbbpppppbppppppbbpppppbppppppbp' +
      'pppppbbppbpppbppppppbppppppbbppbpppbppppppbppppppsbpppppbppppppbbpppppbppppppbppppppbbppbpppbppppppbppppppbb' +
      'ppbpppbppppppbppppppbbpppppbppppppbbpppppbppppppbppppppbbppbpppbppppppbppppppbbppbpppbppppppbpppppps' },
    { id: 'grandsiretriples5040', method: 'grandsiretriples', covers: 1, length: 5040, by: 'Edward Taylor', claims: {},
      source: 'https://complib.org/composition/10820',
      heads: '1 3', table: '347265 – –|472365 s –|725463 – –|253764 – –|354267 – s|457362 – s|572463 – –|723564 – –|234765 – –|435267 – s|543267 . B|524763 . A|423567 – [s]',
      note: 'The extent of Triples. A is the first four lines and B is the five after 354267. In six parts, with a bob for the bracketed single in the third and the last.',
      calls: 'bpbspbbpbbpbbpsbpsbpbbpbbpbbpsbpsbpbbpbbpbbpsbpbspbbpbbpbbpsbpbspbbpbbpbbpsbpsbpbbpbbpbbpsbpsbpbbpbbpbbpsbpb' +
      'spbbpbbpbbpsbpbspbbpbbpbbpsbpsbpbbpbbpbbpsbpsbpbbpbbpbbpsbpbspbbpbbpbbpbbpbspbbpbbpbbpsbpsbpbbpbbpbbpsbpsbpb' +
      'bpbbpbbpsbpbspbbpbbpbbpsbpbspbbpbbpbbpsbpsbpbbpbbpbbpsbpsbpbbpbbpbbpsbpbspbbpbbpbbpsbpbspbbpbbpbbpsbpsbpbbpb' +
      'bpbbpsbpsbpbbpbbpbbpsbpbspbbpbbpbbpb' },
    { id: 'plainbobtriples5040', method: 'plaintriples', covers: 1, length: 5040, by: 'David R Finch', claims: {},
      source: 'https://complib.org/composition/12958',
      heads: 'W M H', table: '526347 – –s 3|534267 s– –s 3|423567 s . [–]',
      note: 'The extent of Triples. In six parts, with a single for the bracketed bob in the third and the last.',
      calls: 'bpppbpppppsbpppppbpppppbspppppbpppbpppppsbpppppbpppppbsppppbbpppbpppppsbpppppbpppppbspppppbpppbpppppsbpppppb' +
      'pppppbsppppbbpppbpppppsbpppppbpppppbspppppbpppbpppppsbpppppbpppppbsppppsbpppbpppppsbpppppbpppppbspppppbpppbp' +
      'ppppsbpppppbpppppbsppppbbpppbpppppsbpppppbpppppbspppppbpppbpppppsbpppppbpppppbsppppbbpppbpppppsbpppppbpppppb' +
      'spppppbpppbpppppsbpppppbpppppbspppps' },
    { id: 'plainbobminor720', method: 'plainbobminor', length: 720, by: '', claims: {},
      source: 'https://complib.org/composition/11575',
      heads: 'W H', table: '42356 –s–s –',
      note: 'The extent of Minor, in three parts. The Composition Library doesn’t name a composer.',
      calls: 'bppppsppppbppppspppbbppppsppppbppppspppbbppppsppppbppppspppb' },
    { id: 'crosstwo1260', method: 'crosstwo', covers: 10, extents: 630, length: 1260, by: '', claims: {},
      source: 'https://bb.ringingworld.co.uk/view.php?id=1920774',
      label: 'Quarter peal of 1,260: 630 extents, as rung in 2025', tag: 'quarter peal',
      note: 'The extent on two bells is 2, so this is 630 extents. Six ringers rang it on twelve handbells on 31 December 2025, with ten covers.',
      calls: 'p'.repeat(1260) }
  ];

  /* The sets of bells that make music, for each number of bells: the real notes of Great St Mary's run
     A G F# E D C# B A G F# E D from the 1 down to the 12, and the 6 flat, kept as bell 13, is a C.
     A set that ends on the 12 is a back set and one that starts from the 1 a front set. Any other is the middle
     ten, eight or six, or the back or front of one. The first word is an id that shared links carry, so it stays
     as it is even where the name has changed. Major sets come first, then minor, then any other. */
  const RINGS = [
    ['all12', 'All twelve', '1 2 3 4 5 6 7 8 9 10 11 12', 'D major'],
    ['back11', 'Back eleven', '2 3 4 5 6 7 8 9 10 11 12', 'D major'],
    ['back10', 'Back ten', '3 4 5 6 7 8 9 10 11 12', 'D major'], ['mid10', 'Middle ten', '2 3 4 5 13 7 8 9 10 11', 'E minor'],
    ['back9', 'Back nine', '4 5 6 7 8 9 10 11 12', 'D major'], ['front9', 'Front nine', '1 2 3 4 5 13 7 8 9', 'G major'],
    ['back8', 'Back eight', '5 6 7 8 9 10 11 12', 'D major'], ['mid8', 'Middle eight', '2 3 4 5 13 7 8 9', 'G major'], ['mid10back8', 'Back eight of middle ten', '4 5 13 7 8 9 10 11', 'E minor'],
    ['back7', 'Back seven', '6 7 8 9 10 11 12', 'D major'], ['mid7', 'Back seven of middle eight', '3 4 5 13 7 8 9', 'G major'], ['front7', 'Front seven', '1 2 3 4 5 6 7', 'B minor'],
    ['back6', 'Back six', '7 8 9 10 11 12', 'D major'], ['light6', 'Middle six', '3 4 5 6 7 8', 'A major'], ['mid6', 'Back six of middle eight', '4 5 13 7 8 9', 'G major'], ['mid10back6', 'Back six of middle ten', '13 7 8 9 10 11', 'E minor'], ['front6', 'Front six', '1 2 3 4 5 13', 'C, with a sharp fourth'],
    ['back5', 'Back five', '8 9 10 11 12', 'D major'], ['front5', 'Front five', '1 2 3 4 5', 'D major'], ['mid5', 'Back five of middle eight', '5 13 7 8 9', 'G major'], ['light5', 'Back five of middle six', '4 5 6 7 8', 'A major'],
    ['back4', 'Back four', '9 10 11 12', 'D major'], ['mid4', 'Back four of middle eight', '13 7 8 9', 'G major'], ['front4', 'Front four of middle eight', '2 3 4 5', 'D major'], ['light4', 'Back four of middle six', '5 6 7 8', 'A major'],
    ['back3', 'Back three', '10 11 12', 'D major'], ['mid3', 'Back three of middle eight', '7 8 9', 'G major'], ['light3', 'Back three of middle six', '6 7 8', 'A major'], ['front3', 'Front three of middle six', '3 4 5', 'D major'],
    ['back2', 'Back two', '11 12', 'D major'], ['mid2', 'Back two of middle eight', '8 9', 'G major'], ['light2', 'Back two of middle six', '7 8', 'A major']
  ].map(([id, title, bells, key]) => ({ id, title, key, bells: bells.split(' ').map(Number) }));
  const ringsFor = n => RINGS.filter(r => r.bells.length === n), ringOf = (id, n) => ringsFor(n).find(r => r.id === id) || handPicked(id, n) || ringsFor(n)[0];

  /* Any other bells can be picked by hand. Such a set's id is its bells, as in 5.6b.7.10, so a link carries it like any other.
     They always ring down from the lightest to the heaviest, and if they turn out to be one of the sets above, that's what they're called. */
  const HANG = [1, 2, 3, 4, 5, 6, 13, 7, 8, 9, 10, 11, 12], PITCH = [, 9, 7, 6, 4, 2, 1, 11, 9, 7, 6, 4, 2, 0], NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], noteOf = b => NOTES[PITCH[b]];
  const idOf = bells => { const down = HANG.filter(b => bells.includes(b)), id = down.map(b => b === 13 ? '6b' : b).join('.'); return RINGS.find(r => r.bells.join() === down.join())?.id || id; };
  const handPicked = (id, n) => {
    const said = String(id).split('.').map(b => b === '6b' ? 13 : /^([1-9]|1[0-2])$/.test(b) ? +b : 0), bells = HANG.filter(b => said.includes(b)); if (said.length !== n || bells.length !== n) return null;
    return RINGS.find(r => r.bells.join() === bells.join()) || { id: idOf(bells), title: `Hand-picked ${['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n - 2]}`, key: keyOf(bells), scale: scaleOf(bells), bells, picked: true };
  };
  // the key of a set, taking its heaviest bell as the keynote; nothing if the bells don't settle on one
  const keyOf = bells => {
    const home = PITCH[bells.at(-1)], has = new Set(bells.map(b => (PITCH[b] - home + 12) % 12)), note = NOTES[home], major = has.has(4), minor = has.has(3);
    if (major === minor) return '';
    const odd = [], degrees = major ? [[5, 6, 'sharp fourth'], [11, 10, 'flat seventh'], [2, 1, 'flat second'], [9, 8, 'flat sixth']] : [[2, 1, 'flat second'], [7, 6, 'flat fifth'], [8, 9, 'sharp sixth'], [10, 11, 'sharp seventh']];
    for (const [usual, other, called] of degrees) if (has.has(other)) { if (has.has(usual)) return ''; odd.push(called); }
    return !odd.length ? `${note} ${major ? 'major' : 'minor'}` : bells.length < 5 || odd.length > 1 ? '' : `${note}${major ? '' : ' minor'}, with a ${odd[0]}`;
  };
  /* Scales of five notes or more that these bells can ring, for the picture in the README. They aren't among the sets to choose: people pick the bells
     themselves, and the page says what they've found. Each has its steps in semitones up from its heaviest bell, what it's called and where, and one place
     to find it. Where several countries have the scale no name comes before another: they go in alphabetical order of country. */
  const SCALES = [[                                         // the most common in each country. For ragas that means the ones Raga Junglism lists as famous or often performed
    ['0 2 4 7 9', 'Gong, China; Tizita major, Ethiopia; Bhupali, India', '7 8 10 11 12'],
    ['0 3 5 8 10', 'Jue, China; Shegaye, Ethiopia; Malkauns, India', '4 5 7 8 10'],
    ['0 2 5 7 10', 'Shang, China; Yematebela wofe, Ethiopia; Megh, India', '5 7 8 10 11'],
    ['0 3 5 7 10', 'Yu, China; Bati minor, Ethiopia; Dhani, India', '1 3 4 5 7'],
    ['0 2 5 7 9', 'Zhi, China; Durga, India; Yo, Japan', '3 4 5 7 8'],
    ['0 1 5 7 8', 'Ambassel, Ethiopia; Gunkali, India; In, Japan', '5 6 7 9 10'],
    ['0 4 5 7 11', 'Bati major, Ethiopia; Tilang, India; Ryukyu, Japan', '6 8 9 10 12'],
    ['0 2 3 7 8', 'Tizita minor, Ethiopia; Japaniya, India; Hirajoshi, Japan', '13 7 9 10 11'],
    ['0 1 5 7 10', 'Bairagi, India; Insen, Japan', '4 6 7 9 10'],
    ['0 2 3 5 9', 'Abhogi, India', '6 8 9 10 11'],
    ['0 1 3 7 8', 'Bhupali Todi, India', '5 6 8 9 10'],
    ['0 2 4 7 11', 'Hamsadhwani, India', '6 8 10 11 12'],
    ['0 4 6 9 11', 'Hindol, India', '3 4 6 7 9'],
    ['0 4 7 9 10', 'Kalavati, India', '13 7 8 10 12'],
    ['0 4 5 9 11', 'Kaushik Dhwani, India', '6 7 9 10 12'],
    ['0 2 3 7 9', 'Shivaranjani, India', '6 7 9 10 11'],
    ['0 1 5 6 10', 'Iwato, Japan', '4 13 7 9 10'],
    ['0 2 3 4 7 9', 'Lagan Gandhar, India; Major blues, United States', '3 4 6 13 7 8'],
    ['0 3 5 6 7 10', 'Shrutivardhini, India; Blues, United States', '4 6 13 7 8 10'],
    ['0 2 5 7 10 11', 'Brindabani Sarang, India', '6 13 8 9 11 12'],
    ['0 2 5 7 9 10', 'Gorakh Kalyan, India', '13 7 8 9 11 12'],
    ['0 2 4 7 9 10', 'Jansammohini, India', '13 7 8 10 11 12'],
    ['0 3 4 5 7 10', 'Jog, India', '2 4 5 6 13 8'],
    ['0 2 3 5 7 10', 'Nayaki Kanada, India', '5 7 8 9 10 11'],
    ['0 3 5 7 8 10', 'Pancham Malkauns, India', '5 13 7 8 9 11'],
    ['0 2 4 5 9 10', 'Rageshri, India', '13 7 9 10 11 12'],
    ['0 2 4 7 9 11', 'Shankara, India', '6 7 8 10 11 12'],
    ['0 2 4 5 7 9 11', 'Ajam, Arab world; Major, Europe; Bilaval, India', '6 7 8 9 10 11 12'],
    ['0 1 3 5 7 8 10', 'Kurd, Arab world; Phrygian, Europe; Bhairavi, India', '4 5 6 7 8 9 10'],
    ['0 2 3 5 7 8 10', 'Nahawand, Arab world; Natural minor, Europe; Asavari, India', '5 13 7 8 9 10 11'],
    ['0 2 3 5 7 9 10', 'Dorian, Europe; Kafi, India', '5 6 7 8 9 10 11'],
    ['0 2 4 6 7 9 11', 'Lydian, Europe; Kalyan, India', '3 4 5 6 7 8 9'],
    ['0 2 4 5 7 9 10', 'Mixolydian, Europe; Khamaj, India', '13 7 8 9 10 11 12'],
    ['0 2 5 6 7 9 11', 'Kedar, India', '3 4 5 6 13 8 9'],
    ['0 2 5 7 9 10 11', 'Surdasi Malhar, India', '6 13 7 8 9 11 12'],
    ['0 2 4 5 7 9 10 11', 'Dominant bebop, United States', '6 13 7 8 9 10 11 12']
  ], [                                                     // and the others
    ['0 2 4 9 11', 'Adbhut Kalyan, India', '6 7 10 11 12'],
    ['0 4 6 7 11', 'Amritavarshini, India', '3 5 6 7 9'],
    ['0 1 3 7 10', 'Bairagi Todi, India', '4 6 8 9 10'],
    ['0 3 7 9 10', 'Lilavati, India', '5 6 7 9 11'],
    ['0 3 6 7 10', 'Madhukauns, India', '4 6 13 8 10'],
    ['0 2 5 9 11', 'Rasaranjani, India', '6 7 9 11 12'],
    ['0 2 5 8 10', 'Sarangkauns, India', '5 13 8 10 11'],
    ['0 2 4 7 10', 'Shankh Dhwani, India', '13 8 10 11 12'],
    ['0 2 5 7 8', 'Shobhawari, India', '13 7 8 10 11'],
    ['0 3 5 9 10', 'Sundarkauns, India', '5 6 8 9 11'],
    ['0 4 5 6 9 11', 'Hindolita, India', '3 4 6 13 7 9'],
    ['0 3 4 5 9 10', 'Jogeshwari, India', '2 3 5 6 13 8'],
    ['0 4 5 9 10 11', 'Madhuradhwani, India', '6 13 7 9 10 12'],
    ['0 2 3 7 9 10', 'Manavi, India', '5 6 7 9 10 11'],
    ['0 1 3 6 8 10', 'Mangal Gujari, India', '4 5 13 8 9 10'],
    ['0 2 4 6 9 11', 'Maru, India', '3 4 6 7 8 9'],
    ['0 3 4 7 9 10', 'Milan Gandhar, India', '2 3 4 6 13 8'],
    ['0 1 3 7 8 10', 'Saheli Todi, India', '4 5 6 8 9 10'],
    ['0 1 3 5 6 8 10', 'Locrian, Europe; Meladalan, India', '4 5 13 7 8 9 10'],
    ['0 2 3 4 5 7 10', 'Anup, India', '2 4 5 6 13 7 8'],
    ['0 2 4 5 6 9 11', 'Deepavali, India', '3 4 6 13 7 8 9'],
    ['0 3 4 5 7 9 10', 'Jogeshwari Pancham, India', '2 3 4 5 6 13 8'],
    ['0 4 5 7 9 10 11', 'Khokar, India', '6 13 7 8 9 10 12'],
    ['0 2 3 4 5 7 9 10', 'Dorian bebop, United States', '2 3 4 5 6 13 7 8']
  ]].flatMap((part, k) => part.map(([steps, names, bells]) => ({ common: !k, steps, notes: steps.split(' ').length, names: names.split('; ').map(q => { const [name, place] = q.split(', '); return { name, place }; }), bells: bells.split(' ').map(Number) })));
  const stepsFrom = (home, bells) => [...new Set(bells.map(b => (PITCH[b] - PITCH[home] + 12) % 12))].sort((a, b) => a - b).join(' ');
  // the scale some bells make, and the bell it starts on. That's the heaviest if it can be; with notes added an octave down it may be one further up
  const scaleOf = bells => { for (const home of [...bells].reverse()) { const steps = stepsFrom(home, bells), s = SCALES.find(q => q.steps === steps); if (s) return { ...s, home }; } };
  const octavesOf = s => HANG.filter(b => !s.bells.includes(b) && s.bells.some(q => PITCH[q] === PITCH[b]));       // the bells with the same notes an octave up or down, for ringing a scale on more bells
  const STAGES = { 2: 'Two', 3: 'Singles', 4: 'Minimus', 5: 'Doubles', 6: 'Minor', 7: 'Triples', 8: 'Major', 9: 'Caters', 10: 'Royal', 11: 'Cinques', 12: 'Maximus' };
  const stageOf = name => +Object.keys(STAGES).find(n => name.endsWith(STAGES[n]));

  const parse = s => s.match(/-|[0-9ET]+/g);
  const swaps = (pn, S, N) => {                                           // for each place, where its bell comes from; covering bells stay put
    const fixed = pn === '-' ? '' : pn, q = [];
    for (let p = 0; p < N; p++) { if (p >= S - 1 || fixed.includes(SIGN[p])) q[p] = p; else { q[p] = p + 1; q[p + 1] = p; p++; } }
    return q;
  };
  const cache = {}, change = (pn, S, N) => cache[S + ':' + N + ':' + pn] ||= swaps(pn, S, N);
  const move = (row, pn, S) => { const q = change(pn, S, row.length); return q.map(p => row[p]); };
  const rounds = N => Array.from({ length: N }, (_, k) => k + 1);

  // everything worth knowing about a method, worked out from its name and place notation
  const known = {};
  const method = (name, pn) => known[name] ||= (() => {
    const stage = stageOf(name), lead = pn.split(',').flatMap((h, _, a) => { const t = parse(h); return a.length > 1 ? [...t, ...t.slice(0, -1).reverse()] : t; });
    const six = /^Stedman /.test(name) && stage % 2 === 1, last = SIGN[stage - 1], end = lead.at(-1);
    let row = rounds(stage), leads = 0; do { for (const c of lead) row = move(row, c, stage); leads++; } while (leads < 5000 && row.some((b, p) => b !== p + 1));   // how many leads bring it home
    row = rounds(stage); for (const c of lead) row = move(row, c, stage); const hunts = row.map((b, p) => b === p + 1 ? b : 0).filter(Boolean);
    let calls = {};                                                       // what's rung in place of the end of the lead
    if (six) calls = stage === 5 ? { s: ['345'] } : { b: [SIGN[stage - 3]], s: [SIGN.slice(stage - 3, stage)] };
    else if (hunts.join() === '1' && end[0] === '1') calls = stage % 2 ? { b: ['14' + last], s: [stage > 5 ? '1234' + last : '123'] } : { b: ['14'], s: stage > 4 ? ['1234'] : ['12'] };
    else if (hunts.join() === '1,2' && end[0] === '1' && lead.length > 3) calls = stage % 2 ? { b: ['3', '1'], s: ['3', '123'] } : { b: ['3' + last, '1' + last], s: ['3' + last, '123' + last] };
    if (hunts.length === 1 && end === '12' && calls.s?.[0] === '12') delete calls.s; if (stage === 5 && calls.b?.[0] === '145' && end === '145') delete calls.b;
    return { name, pn, stage, lead, leads, six, calls, hunts: hunts.length };
  })();
  const methodOf = c => typeof c.method === 'string' ? method(METHODS[c.method].name, METHODS[c.method].pn) : c.method;

  // the changes of a whole composition, in order, with the rows at which something was called
  const changes = c => {
    const m = methodOf(c), S = m.stage, out = [], marks = [];
    if (m.six) {                                                     // Stedman: sixes, turn about quick and slow
      const slow = ['3', '1', '3', '1', '3'], quick = ['1', '3', '1', '3', '1'], z = SIGN[S - 1];
      let left = c.length; const put = pn => { if (left-- > 0) out.push(pn); };
      put('3'); put('1');                                 // rounds is the fourth row of a quick six
      for (let k = 1; left > 0; k++) {
        const call = c.calls[k - 1] || 'p'; if (left > 0 && call !== 'p') marks.push({ row: out.length + 1, call });
        put(call === 'p' ? z : m.calls[call][0]); for (const pn of k & 1 ? slow : quick) put(pn);
      }
      return { out, marks, lead: 12, offset: 3 };
    }
    const size = m.lead.length, use = { x: ['18'], ...m.calls }; for (const k in c.use) use[k] = [c.use[k]];
    for (const call of c.calls) { const q = call === 'p' ? [] : use[call]; if (call !== 'p') marks.push({ row: out.length + size - q.length + 1, call }); out.push(...m.lead.slice(0, size - q.length), ...q); }
    if (c.length > out.length) out.push(...m.lead.slice(0, c.length - out.length));       // some peals come round part way through a lead
    return { out, marks, lead: size, offset: 0 };
  };

  // a composition is { method, calls, length, covers }; ring is the id of a set of bells, or left out for the first that fits
  const build = (c, ring) => {
    const m = methodOf(c), { out, marks, lead, offset } = changes(c), covers = c.covers || 0, S = m.stage, N = S + covers, n = out.length, rows = new Uint8Array((n + 1) * N);
    for (let p = 0; p < N; p++) rows[p] = p + 1;
    for (let i = 0; i < n; i++) { const q = change(out[i], S, N), a = i * N, b = a + N; for (let p = 0; p < N; p++) rows[b + p] = rows[a + q[p]]; }
    const called = new Map(marks.map(m => [m.row, m.call]));
    let found = null; const key = r => { let k = 0; for (const b of r) k = k * 13 + b; return k; };
    const rowAt = i => rows.subarray(i * N, i * N + N), set = ringOf(ring, N);
    return { ...c, by: c.by || '', source: c.source || '', total: n, changing: S, covers, stage: N, set, ring: set.bells, six: m.six, plain: m, methodName: m.name, rows, rowAt, marks, lead, offset, pn: out,
      tally: k => marks.filter(m => m.call === k).length, callAt: i => called.get(i), nextCall: i => marks.find(m => m.row > i)?.row ?? null, callsFrom: (k, many) => (c.calls + 'p'.repeat(many)).slice(k, k + many),
      indexOf: r => { if (!found) { found = new Map(); for (let i = n; i >= 0; i--) found.set(key(rowAt(i)), i); } return found.get(key(r)) ?? -1; } };
  };
  /* Where the call finds one bell, which is how conductors learn a calling: the name of a position is the place that bell is in
     when the call has been made. Home is the back, whatever the number of bells; Wrong is one place in from it on an even number and two on an
     odd one, and Middle the other way about. On five bells or fewer the four places are In, Out, Make (fourths) and Home. */
  const positionOf = (S, place, call) => {
    if (place === S) return ['H', 'Home']; if (S > 5) { if (place === (S % 2 ? S - 2 : S - 1)) return ['W', 'Wrong']; if (S > 6 && place === (S % 2 ? S - 1 : S - 2)) return ['M', 'Middle']; }
    if (place === 2) return S > 5 && call === 's' ? ['B', 'Before'] : ['I', 'In']; if (place === 3) return S > 6 && call !== 's' ? ['B', 'Before'] : call === 's' ? ['T', 'Thirds'] : ['O', 'Out'];
    return place === 4 ? S === 5 ? ['F', 'Make'] : ['F', 'Fourths'] : [name(place), `${name(place)}ths`];
  };
  // only where the treble hunts alone and the calls are made at the lead end does that way of naming them hold
  const positioned = m => !m.six && m.hunts === 1 && (m.calls.b || m.calls.s || [''])[0].startsWith('1');

  const course = (m, covers = 0) => ({ id: 'course', method: m, covers, calls: 'p'.repeat(m.six ? 2 * m.stage - 1 : m.leads), length: m.six ? 12 * m.stage : m.lead.length * m.leads });
  return { SIGN, STAGES, RINGS, HANG, ringsFor, ringOf, SCALES, scaleOf, octavesOf, idOf, keyOf, noteOf, name, method, methodOf, move, rounds, METHODS, COMPOSITIONS, build, course, positionOf, positioned };
})();
if (typeof module !== 'undefined') module.exports = Peal;
