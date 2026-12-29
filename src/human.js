/* ---------- The band ----------
   Turns rows into moments. Nobody rings like a clock: the pace drifts through a peal, every ringer
   is habitually a shade early or late, by one amount at handstroke and another at backstroke, and every blow lands a little off its place.
   How much of each comes from HawkEar's timings of real touches, from bands with no stars to bands with six. The same band always makes the same mistakes. */
const Band = (() => {
  const LEADIN = 8, GAP = 1;                                 // rows of rounds before "Go"; the handstroke gap, in beats: real touches run from three quarters of one to a little over one
  // The standards a ringer, or a whole band, can ring to, from learners to six stars. HawkEar's own touch lists give the stars, by the Contest model's error alone, whatever the number of bells;
  // below a star the standards have names instead. A ringer's error is two things added together, as it was in the real touches: everyone's ordinary scatter, and now and then
  // a mistake of half a blow to a whole one. How a band does is worked out from who's in it: its error is the root mean square of its ringers'. Good ringers can carry a learner to a star, but not many, because everyone rings to what they hear and one bell out of place unsettles the rest.
  // All the times in ms are for a peal at the usual speed for the bells, and shrink or grow with the gap between them, so at a quicker speed the same standard has to be closer
  // under: the band's error has to be less than this, in ms; the stars' limits lie between the nearest real touches either side of them, 94 in all, and each is about 1.17 times the next;
  // ms: the error of a ringer of this standard, all told; slip: how many blows in a hundred are mistakes; clash: the share of those that land right on the next bell;
  // habit: the most they average out at either stroke, in ms (at the top, steadier than the real ringers);
  // sway: how far a band of them drifts in speed over a long peal, flutter: how much it wavers within a lead, settle: how slow the first whole pull is, in per cent
  const LEVELS = [
    { stars: 0, name: 'Learner', under: Infinity, ms: 125, slip: 12, clash: .15, habit: 45, sway: 10, flutter: 1.8, settle: 8 },
    { stars: 0, name: 'Improver', under: 105, ms: 88, slip: 6, clash: .08, habit: 38, sway: 9, flutter: 1.5, settle: 7 },
    { stars: 0, name: 'Not quite a star', under: 75, ms: 62, slip: 3.5, clash: .03, habit: 32, sway: 8, flutter: 1.3, settle: 6 },
    { stars: 1, under: 51, ms: 48, slip: 1.3, clash: .02, habit: 30, sway: 7, flutter: 1.1, settle: 5 },
    { stars: 2, under: 43.6, ms: 40, slip: .8, clash: .02, habit: 29, sway: 6, flutter: 1, settle: 5 },
    { stars: 3, under: 37.2, ms: 34.5, slip: .6, clash: .02, habit: 27, sway: 5, flutter: .9, settle: 5 },
    { stars: 4, under: 31.8, ms: 29.6, slip: .35, clash: .02, habit: 24, sway: 3, flutter: .75, settle: 3.5 },
    { stars: 5, under: 27.4, ms: 25.4, slip: .2, clash: .02, habit: 19, sway: 1.8, flutter: .6, settle: 3 },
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

  // HawkEar's Contest model: where every blow ought to have been, given where they all were. It isn't published, but this gives HawkEar's own ideal times for touches on five, six, eight, ten and
  // twelve bells, to the last figure it prints. It's a Kalman filter. After each whole pull it knows three things: when the pull started, the beat, and the wait from the last backstroke to the next
  // handstroke. They foretell the next whole pull, all evenly spaced, and once that's been rung they move part of the way to what was heard. How far depends on how much the beat and the wait are
  // expected to change by themselves in a whole pull, a variance of LOOSE at first and STEADY after three pulls, where the ringers' own scatter is 1. The number of bells comes in only through the
  // number of blows, so the same rule does for any number. It looks back and never ahead, so a band that changes speed is marked down until the model has caught up
  const LOOSE = 1 / 3, STEADY = 1 / 300, moves = {}, movesFor = N => moves[N] ??= [LOOSE, STEADY].map(drift => {
    const M = 2 * N, n = M, s = M * (M - 1) / 2, ss = s * (2 * M - 1) / 3, det = n * ss - s * s; let P = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], G;
    for (let turn = 0; turn < 300; turn++) {
      const a = P[0][0] + ss / det, b = P[0][1] - s / det, c = P[1][1] + n / det, d = a * c - b * b;              // what's foretold and what's heard, weighed against each other
      G = P.map(r => { const u = (r[0] * c - r[1] * b) / d, v = (r[1] * a - r[0] * b) / d; return r.map((x, k) => x - u * P[0][k] - v * P[1][k]); });
      const on = G[0].map((x, k) => x + (M - 1) * G[1][k] + G[2][k]), F = [on, G[1], G[2]]; P = F.map(r => [r[0] + (M - 1) * r[1] + r[2], r[1], r[2]]); P = P.map((r, i) => r.map((x, k) => (x + P[k][i]) / 2)); P[1][1] += drift; P[2][2] += drift;       // kept symmetrical, or rounding runs away with it
    }
    return G;
  });
  // times are in the order the blows ought to come, whole pulls from a handstroke; back come each blow's error in ms, late or early, and the beat of each whole pull
  const contest = (times, N) => {
    const M = 2 * N, pulls = Math.floor(times.length / M), errors = new Float32Array(times.length), beats = new Float64Array(pulls), [fast, slow] = movesFor(N); let start = times[0], beat = (times[M - 1] - times[0]) / (M - 1), wait = 2 * beat;
    for (let w = 0; w < pulls; w++) {
      if (w) {
        start += (M - 1) * beat + wait; let e = 0, je = 0; for (let j = 0; j < M; j++) { const out = times[w * M + j] - start - j * beat; e += out; je += j * out; }
        const [a, b, c] = (w < 4 ? fast : slow).map(g => g[0] * e + g[1] * je); start += a; beat += b; wait += c;
      }
      beats[w] = beat; for (let j = 0; j < M; j++) errors[w * M + j] = times[w * M + j] - start - j * beat;
    }
    return { errors, beats };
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
    // What HawkEar would make of it: how late each blow is by the Contest model, starting from the rounds. Every figure the page gives comes from it
    let heard, beats; const times = new Float64Array(rows * N), hear = () => {
      for (let k = 0; k < rows; k++) for (let p = 0; p < N; p++) times[k * N + p] = start[k] + p * beat[k] + off[k * N + p];
      ({ errors: heard, beats } = contest(times, N));
    };
    const late = (i, p) => heard[slot(i) * N + p], error = (i, b) => late(i, rowAt(i).indexOf(b));                // milliseconds late
    const yours = (i, b, ms) => { const p = rowAt(i).indexOf(b); return late(i, p) + ms - off[slot(i) * N + p]; };       // and how late a blow of your own is, ms after its place, against the same rhythm
    // HawkEar's figures for some of the rows: the error (the root of the squares' sum over one less than the number of blows, in ms), the stars it earns, and faults in every hundred changes.
    // A fault is a blow more than a quarter of a beat from where it ought to be, by the average beat of the rows asked for. And how uneven the gaps and handstroke leads are. A clash is two bells within 20 ms
    // With you ringing a bell, your blows stand in for the ringer's you took over from: you is { bell, blows }, blows a Map from row to how late it was, and a blow you missed isn't counted
    const report = (from, to, you) => {
      const limit = (a => a.reduce((t, v) => t + v, 0) / a.length / 4)(beats.slice(slot(Math.min(last, Math.max(FIRST, from))) >> 1, (slot(Math.min(last, Math.max(FIRST, to))) >> 1) + 1));
      const mine = (i, p) => you && rowAt(i)[p] === you.bell ? (you.blows.get(i) ?? NaN) - late(i, p) : 0; let n = 0, blows = 0, between = 0, sq = 0, gaps = 0, leads = 0, pulls = 0, faults = 0, clashes = 0;
      for (let i = Math.max(FIRST + 1, from); i <= Math.min(last, to); i++) {
        let clash = false; n++;
        for (let p = 0; p < N; p++) {
          const own = mine(i, p), e = late(i, p) + own, back = p ? mine(i, p - 1) : mine(i - 1, N - 1), out = e - back - (p ? late(i, p - 1) : late(i - 1, N - 1)); if (e === e) { sq += e * e; blows++; if (Math.abs(e) > limit) faults++; } if (out !== out) continue;
          gaps += out * out; between++;
          if (!p && hand(i)) { leads += out * out; pulls++; } if (p && Math.abs(strike(i, p) + own - strike(i, p - 1) - back) < 20) clash = true;
        }
        if (clash) clashes++;
      }
      const ms = Math.sqrt(sq / Math.max(1, blows - 1)); return { rows: n, ms, level: levelOf(ms / quick), stars: LEVELS[levelOf(ms / quick)].stars, faults: 100 * faults / (n || 1), clashes, gap: Math.sqrt(gaps / (between || 1)), lead: Math.sqrt(leads / (pulls || 1)) };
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
  return { make, deal, crew, rowFor, contest, LEVELS, USUAL };
})();
if (typeof module !== 'undefined') module.exports = Band;
