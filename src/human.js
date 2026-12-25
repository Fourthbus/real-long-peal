/* ---------- The band ----------
   Turns rows into moments. Nobody rings like a clock: the pace drifts through a peal, every ringer
   is habitually a shade early or late, by one amount at handstroke and another at backstroke, and every blow lands a little off its place.
   How much of each comes from HawkEar's timings of real touches, from bands with no stars to bands with six. The same band always makes the same mistakes. */
const Band = (() => {
  const LEADIN = 8, GAP = 1;                                 // rows of rounds before "Go"; the handstroke gap, in beats: real touches run from three quarters of one to a little over one
  // The standards a ringer, or a whole band, can ring to, from learners to six stars. HawkEar's own touch lists give the stars, by milliseconds alone, whatever the number of bells;
  // below a star the standards have names instead. A ringer's error is two things added together, as it was in the real touches: everyone's ordinary scatter, and now and then
  // a mistake of half a blow to a whole one. How a band does is worked out from who's in it: its error is the root mean square of its ringers'. Good ringers can carry a learner to a star, but not many, because everyone rings to what they hear and one bell out of place unsettles the rest.
  // All the times in ms are for a peal at the usual speed for the bells, and shrink or grow with the gap between them, so at a quicker speed the same standard has to be closer
  // under: the band's error has to be less than this, in ms; the stars' limits were read off real touches either side of them;
  // ms: the error of a ringer of this standard, all told; slip: how many blows in a hundred are mistakes; clash: the share of those that land right on the next bell;
  // habit: the most they average out at either stroke, in ms (at the top, steadier than the real ringers);
  // sway: how far a band of them drifts in speed over a long peal, flutter: how much it wavers within a lead, settle: how slow the first whole pull is, in per cent
  const LEVELS = [
    { stars: 0, name: 'Learner', under: Infinity, ms: 125, slip: 12, clash: .15, habit: 45, sway: 10, flutter: 1.8, settle: 8 },
    { stars: 0, name: 'Improver', under: 105, ms: 88, slip: 6, clash: .08, habit: 38, sway: 9, flutter: 1.5, settle: 7 },
    { stars: 0, name: 'Not quite a star', under: 75, ms: 62, slip: 3.5, clash: .03, habit: 32, sway: 8, flutter: 1.3, settle: 6 },
    { stars: 1, under: 52, ms: 48, slip: 1.3, clash: .02, habit: 28, sway: 7, flutter: 1.1, settle: 5 },
    { stars: 2, under: 43.3, ms: 40, slip: .8, clash: .02, habit: 26, sway: 6, flutter: 1, settle: 5 },
    { stars: 3, under: 37.2, ms: 34.5, slip: .6, clash: .02, habit: 22, sway: 5, flutter: .9, settle: 5 },
    { stars: 4, under: 31.8, ms: 29.6, slip: .35, clash: .02, habit: 18, sway: 3, flutter: .75, settle: 3.5 },
    { stars: 5, under: 27.4, ms: 25.4, slip: .2, clash: .02, habit: 12, sway: 1.8, flutter: .6, settle: 3 },
    { stars: 6, under: 23.4, ms: 10, slip: .04, clash: .02, habit: 1.5, sway: 1, flutter: .3, settle: 2 }];
  const levelOf = ms => LEVELS.findLastIndex(l => ms < l.under), ROPES = 12;
  // Who's on each rope is written as one figure a rope, treble first: the ringer's place in LEVELS. Fewer figures than ropes start again from the first
  const crew = who => Array.from({ length: ROPES }, (_, k) => who[k % who.length]).join(''), USUAL = { band: 1, ringers: crew('8') };
  // Each ringer's error in this company, in ms: their own, and for anyone steadier than the band as a whole, seven tenths of the difference added on.
  // In the real touches the worst ringer was seldom more than half as far out again as the band, and one who was twice as far out left nobody ringing well
  const DRAG = .7, mean = a => a.reduce((t, v) => t + v, 0) / a.length, amid = who => { const own = who.map(l => LEVELS[l].ms ** 2), all = mean(own); return own.map(v => Math.sqrt(v + DRAG * Math.max(0, all - v))); };
  const together = who => Math.sqrt(mean(amid(who).map(v => v * v)));

  // seconds a row: 2.36 was measured on ten bells here and 2.11 on eight; fewer bells ring a little quicker, and so do lighter ones, but a heavy bell can only swing so fast
  const ROW = { 2: 1.7, 3: 1.75, 4: 1.8, 5: 1.87, 6: 1.95, 7: 2.03, 8: 2.11, 9: 2.24 }, rowFor = (N, tenor = 12) => (ROW[N] || 2.36) * (1 - .012 * (12 - (tenor === 13 ? 6.5 : tenor)));

  const hash = (a, b, c, d) => {                                     // an even number from 0 to 1, the same every time for the same question
    let h = 0x9E3779B9; for (const v of [a, b, c, d]) { h ^= v; h = Math.imul(h ^ h >>> 16, 0x85EBCA6B); h = Math.imul(h ^ h >>> 13, 0xC2B2AE35); h = (h ^ h >>> 16) + 0x6D2B79F5 | 0; }
    return (h >>> 0) / 4294967296;
  };
  const bell = (a, b, c, d) => {                                     // the same, but falling in the usual bell-shaped curve, and never wilder than 3.6 spreads out
    for (let k = 0; ; k++) { const z = Math.sqrt(-2 * Math.log(1 - hash(a, b, c, d + 2 * k))) * Math.cos(2 * Math.PI * hash(a, b, c, d + 2 * k + 1)); if (Math.abs(z) <= 3.6) return z; }
  };
  const wave = (x, seed) => {                                        // a smooth wander between -1 and 1
    const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10), v = k => hash(seed, k, 5, 3) * 2 - 1;
    return v(i) + (v(i + 1) - v(i)) * u;
  };

  // A band for so many bells that comes out at the level asked for. An ordinary band's ringers are all much of a muchness, as real ones are; a mixed one may have anybody in it, or the best ringers with learners:
  // draw a ringer for every rope, then keep swapping one for another whenever it brings the band nearer. The same seed and level give the same band
  const deal = (seed, bells, level, mixed) => {
    const aim = LEVELS[level].ms, top = LEVELS.length - 1, kind = hash(seed, level, 71, 4), far = who => Math.abs(Math.log(together(who) / aim));
    const draw = n => { const v = hash(seed, n, 72, 4), near = Math.min(top, Math.max(0, level - 1 + Math.floor(v * 3))); return !mixed || kind < .2 ? near : kind < .55 ? Math.floor(v * (top + 1)) : v < .5 ? Math.floor(v * 4) : top - Math.floor((v - .5) * 4); };
    let who = Array.from({ length: bells }, (_, b) => draw(b));
    for (let n = bells; n < bells * 40 && far(who) > .02; n++) { const next = [...who]; next[Math.floor(hash(seed, n, 73, 4) * bells)] = draw(n); if (far(next) < far(who)) who = next; }
    return crew(levelOf(together(who)) === level && far(who) < .05 ? who : [level]);
  };

  // part is for one piece of something very long, and says how many rows come before it. Its habits are the same band's, but its scatter is its own, and it lasts exactly its share of the time
  const ringOut = (peal, wants = {}, part = null) => {
    const shift = part ? part.from : 0, N = peal.stage, usual = rowFor(N, peal.ring[N - 1]), given = { row: usual, ...USUAL, ...wants }, who = [...given.ringers].slice(0, N).map(Number), R = [, ...who.map(l => LEVELS[l])], quick = given.row / usual, err = [, ...amid(who).map(v => v * quick)], gap = given.row * 1000 / (N + GAP / 2), total = peal.total, last = total + (total % 2 ? 5 : 4), rows = last + LEADIN;   // finishes at backstroke
    // R[b] is the ringer on bell b. The striking is the ringers' own, the speed is everybody's between them
    const ms = together(who) * quick, all = k => who.reduce((a, l) => a + LEVELS[l][k], 0) / N, w = { ...given, ms, sway: all('sway'), flutter: all('flutter'), settle: all('settle') };
    // pace: a gradual drift in long swells and shorter ones, never a jolt from one row to the next; a short touch gets shorter swells and hasn't time to drift as far.
    // On top of it the speed wavers a little from one lead to the next, and the first few rounds are slow, as they were in every touch measured
    const swell = Math.min(420, Math.max(56, rows / 2.2));
    const pace = new Float32Array(rows), start = new Float64Array(rows + 1), beat = new Float32Array(rows);
    for (let k = 0; k < rows; k++) pace[k] = .65 * wave((k + shift) / swell, w.band * 4 + 1) + .35 * wave((k + shift) / swell / .45, w.band * 4 + 2);
    const middle = () => pace.reduce((a, v) => a + v, 0) / rows; let mid = middle(), drift = 0; const top = pace.reduce((a, v) => Math.max(a, Math.abs(v - mid)), 0);
    const scale = w.sway / 100 * Math.min(1, Math.sqrt(rows / 2000)) / (top || 1); let t = 0;
    for (let k = 0; k < rows; k++) pace[k] = (pace[k] - mid) * scale + w.flutter / 100 * wave((k + shift) / 25, w.band * 4 + 5) + (shift ? 0 : w.settle / 100 * Math.exp(-k / 3.5));
    mid = middle(); for (let k = 0; k < rows; k++) { pace[k] -= mid; if (k >= LEADIN) drift = Math.max(drift, Math.abs(pace[k])); }       // over the whole peal it averages out to what was asked for
    for (let k = 0; k < rows; k++) { beat[k] = w.row * 1000 * (1 + pace[k]) / (N + GAP / 2); start[k] = t; t += beat[k] * (N + (k % 2 ? GAP : 0)); }        // k is even at handstroke
    if (part) { const f = total * w.row * 1000 / (start[LEADIN + total] - start[LEADIN]); t *= f; for (let k = 0; k < rows; k++) { beat[k] *= f; start[k] *= f; } }
    start[rows] = t; const zero = start[LEADIN]; for (let k = 0; k <= rows; k++) start[k] -= zero;              // time 0 is the moment the changes begin
    // each ringer's own habits, one for handstrokes (0) and one for backstrokes (1): as far early or late as their standard allows, the band as a whole neither.
    // Nobody is as steady at one stroke as at the other either, so each has a spread for each. Someone late at one stroke is likely to be late at the other
    const habit = [0, 1].map(s => { const h = Array.from({ length: N + 1 }, (_, b) => b ? hash(w.band, b, 21 + s, 1) + hash(w.band, b, 23, 1) - 1 : 0), m = h.reduce((a, v) => a + v) / N; return h.map((v, b) => b ? v - m : 0); }), far = Math.max(...habit.flat().map(Math.abs));
    for (const h of habit) { let m = 0; for (let b = 1; b <= N; b++) m += (h[b] *= R[b].habit * quick / far) / N; for (let b = 1; b <= N; b++) h[b] -= m; }
    const loose = [0, 1].map(s => Array.from({ length: N + 1 }, (_, b) => .75 + hash(w.band, b, 31 + s, 1) * .5)), even = Math.sqrt(loose.flatMap(l => l.slice(1)).reduce((a, v) => a + v * v, 0) / (2 * N)); for (const l of loose) for (let b = 1; b <= N; b++) l[b] *= err[b] / even;      // now in ms

    // rows are numbered from 1, the first change; 0 and below are the rounds before, and past the end are the rounds after
    const FIRST = 1 - LEADIN, slot = i => i - FIRST, hand = i => (i & 1) === 1;
    const rowAt = i => peal.rowAt(i <= 0 ? 0 : i >= total ? total : i);
    // Ringers listen. Each places a blow after the bell in front, so a wait is partly passed on down the row and the errors of neighbours go together,
    // and nobody strikes before the bell in front. A ringer who is late tends to stay late for a few rows, more at the same stroke than at the other
    const off = new Float32Array(rows * N), LISTEN = .5, MINE = Math.sqrt(1 - LISTEN * LISTEN), STAY = .35, sum = [new Float64Array(N + 1), new Float64Array(N + 1)]; let z = 0, was = 0;
    const stay = Array.from({ length: rows }, (_, k) => Float32Array.from({ length: N + 1 }, (_, b) => b && (1.7 * wave((k + shift) / 9, w.band * 53 + b * 3) + 1.1 * wave((k + shift) / 9, w.band * 53 + b * 3 + 1 + (k & 1)))));
    for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST), least = -(.55 + ms / 250) * beat[k], most = beat[k];
      for (let p = 0; p < N; p++) { const b = row[p]; z = LISTEN * z + MINE * bell(w.band * 131 + b, k + shift + FIRST, 3, 11); let e = habit[k & 1][b] + loose[k & 1][b] * (Math.sqrt(1 - STAY) * z + Math.sqrt(STAY) * stay[k][b]); if (k || p) e = Math.min(was + most, Math.max(was + least, e)); off[k * N + p] = was = e; sum[k & 1][b] += e; } }
    for (const s of [0, 1]) for (let b = 1; b <= N; b++) sum[s][b] = sum[s][b] / (rows / 2) - habit[s][b];      // what listening has added to each bell's average is taken back out; there are as many handstrokes as backstrokes
    for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST); for (let p = 0; p < N; p++) off[k * N + p] -= sum[k & 1][row[p]]; }
    // every band has good patches and ragged ones; handstroke leads aren't all alike either: some are too wide and some are cut in, by whoever is leading, and the rest of the row follows, settling back as it goes
    const lead = Float64Array.from({ length: rows }, (_, k) => k % 2 ? 0 : .15 * err[rowAt(k + FIRST)[0]] * bell(w.band * 131, k + shift + FIRST, 7, 5)), follow = p => Math.exp(-2.5 * p / N), plain = off.slice();
    for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST), mood = 1 + .3 * wave((k + shift) / 90, w.band * 4 + 3); for (let p = 0; p < N; p++) plain[k * N + p] = (plain[k * N + p] - habit[k & 1][row[p]]) * mood; }
    // mistakes fall anywhere, early or late. Some land right on the next bell, and a ringer who's prone to it makes it three bells together. The ringer's next blow is a little out the same way while it's put right
    const slips = []; for (let k = 2; k < rows; k++) for (let p = 0; p < N; p++) if (hash(w.band, (k + shift) * 16 + p, 41, 2) < R[rowAt(k + FIRST)[p]].slip / 100) {
      const way = p < 1 || p < N - 1 && hash(w.band, (k + shift) * 16 + p, 44, 2) < .5 ? 1 : -1, on = hash(w.band, (k + shift) * 16 + p, 46, 2) < R[rowAt(k + FIRST)[p]].clash; slips.push([k, p, on ? p + way : -1, way, .45 + .55 * hash(w.band, (k + shift) * 16 + p, 47, 2)]);
      if (on && p + 2 * way >= 0 && p + 2 * way < N && hash(w.band, (k + shift) * 16 + p, 43, 2) < R[rowAt(k + FIRST)[p + 2 * way]].clash) slips.push([k, p + 2 * way, p + way, -way, 0]);
    }
    const ringAt = size => {
      for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST); for (let p = 0; p < N; p++) off[k * N + p] = habit[k & 1][row[p]] + plain[k * N + p] * size + lead[k] * follow(p); }
      for (const [k, q, to, way, size] of slips) {
        off[k * N + q] = to < 0 ? off[k * N + q] + way * size * Math.min(300, beat[k]) : off[k * N + to] + way * beat[k] + 7 * bell(w.band, k + shift, q, 45);
        if (k + 1 < rows) off[(k + 1) * N + rowAt(k + 1 + FIRST).indexOf(rowAt(k + FIRST)[q])] += way * beat[k] * .16;
      }
    };
    const place = (i, p) => start[slot(i)] + p * beat[slot(i)];                                               // where the blow ought to be
    const strike = (i, p) => place(i, p) + off[slot(i) * N + p];                                              // where it lands
    // What HawkEar would make of it. Its Contest model isn't published, but a steady rhythm refitted at every row to the three rows either side, nearer rows counting for more,
    // comes within one part in fifty of its figure on the real touches. heard is what's left over: how late each blow is against that rhythm. Every figure the page gives comes from it
    const heard = new Float32Array(rows * N), hear = () => {
      const P = N * (N - 1) / 2, PP = P * (2 * N - 1) / 3, sums = Array.from({ length: rows }, (_, k) => { let y = 0, py = 0; for (let p = 0; p < N; p++) { const v = p * beat[k] + off[k * N + p]; y += v; py += p * v; } return [y, py]; });
      for (let k = 0; k < rows; k++) {
        let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, u = 0, v = 0, x = 0;                                     // the sums for a least-squares fit of a start, a beat and a handstroke gap
        for (let s = Math.max(0, k - 3); s <= Math.min(rows - 1, k + 3); s++) {
          const g = 1 - Math.abs(s - k) / 4, q = (s - k) * N, h = (s >> 1) - (k >> 1), [y0, py] = sums[s], t0 = start[s] - start[k], y = y0 + N * t0, m = N * q + P;      // k is even at handstroke, and the gap comes before it
          a += g * N; b += g * m; c += g * h * N; d += g * (N * q * q + 2 * q * P + PP); e += g * h * m; f += g * h * h * N; u += g * y; v += g * (q * y + py + P * t0); x += g * h * y;
        }
        const A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, D = a * A + b * B + c * C, from = (A * u + B * v + C * x) / D, by = (B * u + (a * f - c * c) * v + (b * c - a * e) * x) / D;
        for (let p = 0; p < N; p++) heard[k * N + p] = p * beat[k] + off[k * N + p] - from - by * p;
      }
    };
    const late = (i, p) => heard[slot(i) * N + p], error = (i, b) => late(i, rowAt(i).indexOf(b));                // milliseconds late
    const yours = (i, b, ms) => { const p = rowAt(i).indexOf(b); return late(i, p) + ms - off[slot(i) * N + p]; };       // and how late a blow of your own is, ms after its place, against the same rhythm
    // HawkEar's figures for some of the rows: the error (a root mean square, in ms), the stars it earns, faults in every hundred changes, and how uneven the gaps and handstroke leads are.
    // A fault is a gap more than a third of a beat out: on forty real touches that comes closest to HawkEar's own count, usually within a sixth of it. A clash is two bells within 20 ms
    // With you ringing a bell, your blows stand in for the ringer's you took over from: you is { bell, blows }, blows a Map from row to how late it was, and a blow you missed isn't counted
    const report = (from, to, you) => {
      const mine = (i, p) => you && rowAt(i)[p] === you.bell ? (you.blows.get(i) ?? NaN) - late(i, p) : 0; let n = 0, blows = 0, between = 0, sq = 0, gaps = 0, leads = 0, pulls = 0, faults = 0, clashes = 0;
      for (let i = Math.max(FIRST + 1, from); i <= Math.min(last, to); i++) {
        let clash = false; n++;
        for (let p = 0; p < N; p++) {
          const own = mine(i, p), e = late(i, p) + own, back = p ? mine(i, p - 1) : mine(i - 1, N - 1), out = e - back - (p ? late(i, p - 1) : late(i - 1, N - 1)); if (e === e) { sq += e * e; blows++; } if (out !== out) continue;
          gaps += out * out; between++; if (Math.abs(out) > .34 * beat[slot(i)]) faults++;
          if (!p && hand(i)) { leads += out * out; pulls++; } if (p && Math.abs(strike(i, p) + own - strike(i, p - 1) - back) < 20) clash = true;
        }
        if (clash) clashes++;
      }
      const ms = Math.sqrt(sq / (blows || 1)); return { rows: n, ms, level: levelOf(ms / quick), stars: LEVELS[levelOf(ms / quick)].stars, faults: 100 * faults / (n || 1), clashes, gap: Math.sqrt(gaps / (between || 1)), lead: Math.sqrt(leads / (pulls || 1)) };
    };
    // the scatter is sized so that HawkEar would hear the band at its level: try none, try some, and work out how much
    const tryAt = size => { ringAt(size); hear(); return report(1, total).ms ** 2; }, none = tryAt(0), some = tryAt(1); tryAt(Math.min(2, Math.sqrt(Math.max(.01, ms ** 2 - none) / Math.max(1, some - none))));       // a touch of a few changes is too short to go by, so never more than twice what's asked
    const { level } = report(1, total);
    // each bell's average error and its standard deviation at each stroke, over the whole touch, clashes and all
    const mean = [0, 1].map(() => new Float64Array(N + 1)), sd = [0, 1].map(() => new Float64Array(N + 1)), blows = [0, 0];
    for (let i = 1; i <= total; i++) { const row = rowAt(i), s = hand(i) ? 0 : 1; blows[s]++; for (let p = 0; p < N; p++) { const e = late(i, p); mean[s][row[p]] += e; sd[s][row[p]] += e * e; } }
    for (const s of [0, 1]) for (let b = 1; b <= N; b++) { mean[s][b] /= blows[s] || 1; sd[s][b] = Math.sqrt(Math.max(0, sd[s][b] / (blows[s] || 1) - mean[s][b] ** 2)); }
    const at = e => {                                                                                          // the row being rung, and how many blows into it
      if (e < start[0]) return { i: FIRST, blow: (e - start[0]) / beat[0] };
      let a = 0, z = rows; while (z - a > 1) { const k = (a + z) >> 1; start[k] <= e ? a = k : z = k; }
      return { i: a + FIRST, blow: (e - start[a]) / beat[a] };
    };
    return { ...w, level, drift, beat: gap, ring: peal.ring, stage: N, FIRST, LAST: last, rowAt, hand, strike, place, error, yours, report, mean, sd, at, pace: i => pace[slot(i)], begins: start[0], ends: start[slot(total)] + beat[slot(total)] * (N - 1), stands: start[rows] };
  };

  /* Something too long to work out in one go, such as the extent of Royal, is rung 5,040 changes at a time. Each piece is worked out when it's wanted, by itself, and lasts exactly its share
     of the time, so where any blow falls can be found without the rest. The figures for the whole are taken from the first piece */
  const LONG = 60000, PIECE = 5040, make = (peal, wants) => peal.total > LONG ? inPieces(peal, wants) : ringOut(peal, wants);
  const inPieces = (peal, wants) => {
    const { total } = peal, count = Math.ceil(total / PIECE), kept = new Map();
    const get = j => { if (!kept.has(j)) { if (kept.size > 7) for (const k of kept.keys()) if (k && k < count - 1) { kept.delete(k); break; } const from = j * PIECE, n = Math.min(PIECE, total - from); kept.set(j, ringOut({ ...peal, total: n, rowAt: i => peal.rowAt(from + i) }, wants, { from })); } return kept.get(j); };
    const first = get(0), end = get(count - 1), last = (count - 1) * PIECE, share = PIECE * first.row * 1000, LAST = last + end.LAST;
    const which = i => Math.min(count - 1, Math.max(0, Math.floor((i - 1) / PIECE))), ask = what => (i, ...rest) => { const j = which(i); return get(j)[what](i - j * PIECE, ...rest); }, timed = what => (i, p) => { const j = which(i); return j * share + get(j)[what](i - j * PIECE, p); };
    const report = (from, to, you) => {                               // up to the last of the rows asked for, within its piece
      if (to - from >= PIECE) { const r = first.report(1, PIECE); return { ...r, rows: to - from + 1, clashes: r.clashes * (to - from + 1) / PIECE }; }
      const j = which(to), at = j * PIECE; return get(j).report(j ? Math.max(1, from - at) : from, to - at, you && { bell: you.bell, blows: { get: i => you.blows.get(i + at) } });
    };
    const at = e => { const j = Math.min(count - 1, Math.max(0, Math.floor(e / share))), q = get(j).at(e - j * share); return { i: q.i + j * PIECE, blow: q.blow }; };
    return { ...first, LAST, rowAt: i => peal.rowAt(i <= 0 ? 0 : i >= total ? total : i), strike: timed('strike'), place: timed('place'), error: ask('error'), yours: ask('yours'), pace: ask('pace'), report, at, ends: last / PIECE * share + end.ends, stands: last / PIECE * share + end.stands };
  };
  return { make, deal, crew, rowFor, LEVELS, USUAL };
})();
if (typeof module !== 'undefined') module.exports = Band;
