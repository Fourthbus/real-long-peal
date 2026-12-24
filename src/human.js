/* ---------- The band ----------
   Turns rows into moments. Nobody rings like a clock: the pace drifts through a peal, every ringer
   is habitually a shade early or late, by one amount at handstroke and another at backstroke, and every blow lands a little off its place. The tempo and the way
   the band listens to itself come from the recordings of Great St Mary's; before each handstroke there is
   a full beat's extra wait, as contest ringing has it. The same band always makes the same mistakes. */
const Band = (() => {
  const LEADIN = 8, GAP = 1;                                 // rows of rounds before "Go"; the handstroke wait, in beats
  // How well a band strikes, as ringers would say it. Ears and hands work in proportion to the gap between one bell and the next, so error is
  // the standard deviation of all the blows as a share of that gap. Even the best struggle to get within a tenth of it and a fifth isn't bad (Association
  // of Ringing Teachers); on twelve that's 19 ms, and the aim is 10 to 15 (John Harrison). The band recorded at Great St Mary's came to 15%.
  // habit: the most any ringer averages out at either stroke, in ms, and how far handstroke leads vary; clash: the share of the error that comes from
  // whole-blow mistakes; sway: how far the speed drifts, in per cent
  const LEVELS = [
    { name: 'Learners', error: .3, habit: 16, clash: .22, sway: 10 },
    { name: 'Sunday service band', error: .2, habit: 9, clash: .16, sway: 7 },
    { name: 'Quarter peal band', error: .145, habit: 6, clash: .11, sway: 5 },
    { name: 'Peal band', error: .09, habit: 3, clash: .07, sway: 3.5 },
    { name: 'Striking competition band', error: .065, habit: 1.5, clash: .015, sway: 2 }];
  const USUAL = { level: 3, band: 1 }, WIDEST = 300;         // a gap wider than this, on very few bells, doesn't make anyone less accurate

  // seconds a row: 2.36 was measured on ten bells here and 2.11 on eight; fewer bells ring a little quicker, and so do lighter ones, but a heavy bell can only swing so fast
  const ROW = { 2: 1.7, 3: 1.75, 4: 1.8, 5: 1.87, 6: 1.95, 7: 2.03, 8: 2.11, 9: 2.24 }, rowFor = (N, tenor = 12) => (ROW[N] || 2.36) * (1 - .012 * (12 - (tenor === 13 ? 6.5 : tenor)));

  const hash = (a, b, c, d) => {                                     // an even number from 0 to 1, the same every time for the same question
    let h = 0x9E3779B9; for (const v of [a, b, c, d]) { h ^= v; h = Math.imul(h ^ h >>> 16, 0x85EBCA6B); h = Math.imul(h ^ h >>> 13, 0xC2B2AE35); h = (h ^ h >>> 16) + 0x6D2B79F5 | 0; }
    return (h >>> 0) / 4294967296;
  };
  const bell = (a, b, c, d) => {                                     // the same, but falling in the usual bell-shaped curve, and never wilder than 2.6 spreads out
    for (let k = 0; ; k++) { const z = Math.sqrt(-2 * Math.log(1 - hash(a, b, c, d + 2 * k))) * Math.cos(2 * Math.PI * hash(a, b, c, d + 2 * k + 1)); if (Math.abs(z) <= 2.6) return z; }
  };
  const wave = (x, seed) => {                                        // a smooth wander between -1 and 1
    const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10), v = k => hash(seed, k, 5, 3) * 2 - 1;
    return v(i) + (v(i + 1) - v(i)) * u;
  };

  const make = (peal, wants = {}) => {
    const N = peal.stage, given = { row: rowFor(N, peal.ring[N - 1]), ...USUAL, ...wants }, L = LEVELS[given.level], gap = given.row * 1000 / (N + GAP / 2), w = { ...given, ...L, spread: L.error * Math.min(WIDEST, gap) }, total = peal.total, last = total + (total % 2 ? 5 : 4), rows = last + LEADIN;   // finishes at backstroke
    // pace: only ever a gradual drift, in long swells and shorter ones, never a jolt from one row to the next; a short touch gets shorter swells
    const swell = Math.min(420, Math.max(56, rows / 2.2));
    const pace = new Float32Array(rows), start = new Float64Array(rows + 1), beat = new Float32Array(rows);
    for (let k = 0; k < rows; k++) pace[k] = .65 * wave(k / swell, w.band * 4 + 1) + .35 * wave(k / swell / .45, w.band * 4 + 2);
    // over the whole peal the pace averages out to what was asked for, and at its most extreme just touches the limit
    let mean = 0; for (const v of pace) mean += v; mean /= rows; let top = 0; for (let k = 0; k < rows; k++) { pace[k] -= mean; top = Math.max(top, Math.abs(pace[k])); }
    const scale = w.sway / 100 / (top || 1); let t = 0;
    for (let k = 0; k < rows; k++) { pace[k] *= scale; beat[k] = w.row * 1000 * (1 + pace[k]) / (N + GAP / 2); start[k] = t; t += beat[k] * (N + (k % 2 ? GAP : 0)); }        // k is even at handstroke
    start[rows] = t; const zero = start[LEADIN]; for (let k = 0; k <= rows; k++) start[k] -= zero;              // time 0 is the moment the changes begin
    // each ringer's own habits, one for handstrokes (0) and one for backstrokes (1): up to w.habit early or late, the band as a whole neither.
    // Nobody is as steady at one stroke as at the other either, so each has a spread for each
    const habit = [0, 1].map(s => { const h = Array.from({ length: N + 1 }, (_, b) => b ? hash(w.band, b, 21 + s, 1) * 2 - 1 : 0), m = h.reduce((a, v) => a + v) / N; return h.map((v, b) => b ? v - m : 0); }), far = Math.max(...habit.flat().map(Math.abs));
    for (const h of habit) for (let b = 1; b <= N; b++) h[b] *= w.habit / far;
    const loose = [0, 1].map(s => Array.from({ length: N + 1 }, (_, b) => .75 + hash(w.band, b, 31 + s, 1) * .5)), even = Math.sqrt(loose.flatMap(l => l.slice(1)).reduce((a, v) => a + v * v, 0) / (2 * N)); for (const l of loose) for (let b = 1; b <= N; b++) l[b] /= even;

    // rows are numbered from 1, the first change; 0 and below are the rounds before, and past the end are the rounds after
    const FIRST = 1 - LEADIN, slot = i => i - FIRST, hand = i => (i & 1) === 1;
    const rowAt = i => peal.rowAt(i <= 0 ? 0 : i >= total ? total : i);
    // Ringers listen. Each places a blow after the bell in front, so a wait is partly passed on down the row, and nobody
    // piles into the bell before or leaves a hole: in the recording the errors of neighbours went together (0.39), and
    // no more than one gap in a hundred was under two thirds of a beat or over 1.4. The same limits hold here.
    const off = new Float32Array(rows * N), LISTEN = .4, MINE = Math.sqrt(1 - LISTEN * LISTEN), tight = 1 / Math.max(1, w.spread / 30), sum = [new Float64Array(N + 1), new Float64Array(N + 1)]; let z = 0, was = 0;
    for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST), least = (1 - Math.min(.7, .3 / tight)) * beat[k] - beat[k], most = .36 / tight * beat[k];
      for (let p = 0; p < N; p++) { const b = row[p]; z = LISTEN * z + MINE * bell(w.band * 131 + b, k + FIRST, 3, 11); let e = habit[k & 1][b] + w.spread * loose[k & 1][b] * z; if (k || p) e = Math.min(was + most, Math.max(was + least, e)); off[k * N + p] = was = e; sum[k & 1][b] += e; } }
    for (const s of [0, 1]) for (let b = 1; b <= N; b++) sum[s][b] = sum[s][b] / (rows / 2) - habit[s][b];      // what listening has added to each bell's average is taken back out; there are as many handstrokes as backstrokes
    for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST); for (let p = 0; p < N; p++) off[k * N + p] -= sum[k & 1][row[p]]; }
    // w.spread is the standard deviation of all the blows together, so what follows has to fit inside it: the habits, the handstroke leads and the clashes
    // take their share, and the ordinary scatter is scaled to the rest
    const lead = Float64Array.from({ length: rows }, (_, k) => k % 2 ? 0 : w.habit * bell(w.band * 131, k + FIRST, 7, 5)), follow = p => Math.exp(-2.5 * p / N); mood = Float32Array.from({ length: rows }, (_, k) => 1 + .3 * wave(k / 90, w.band * 4 + 3)); let scatter = 0, fixed = 0;      // every band has good patches and ragged ones
    for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST); for (let p = 0; p < N; p++) { const h = habit[k & 1][row[p]]; off[k * N + p] = h + (off[k * N + p] - h) * mood[k]; scatter += (off[k * N + p] - h) ** 2; fixed += h * h + (lead[k] * follow(p)) ** 2; } }
    const fitted = Math.sqrt(Math.max(0, w.spread ** 2 * (1 - w.clash) * rows * N - fixed) / (scatter || 1));
    // handstroke leads aren't all alike: some are too wide and some are cut in, and the rest of the row follows, settling back as it goes
    for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST); for (let p = 0; p < N; p++) { const h = habit[k & 1][row[p]]; off[k * N + p] = h + (off[k * N + p] - h) * fitted + lead[k] * follow(p); } }
    // the far end of the same error: now and then a bell is a whole blow out and strikes with its neighbour, one time in four with three bells together.
    // Its next blow is a little out the same way while its ringer puts it right
    for (let k = LEADIN; k < rows - 6; k++) if (hash(w.band, k, 41, 2) < w.clash * N / 1.28 * (w.spread / beat[k]) ** 2) {
      const p = 1 + Math.floor(hash(w.band, k, 42, 2) * (N - 1)), three = N > 2 && p < N - 1 && hash(w.band, k, 43, 2) < .25, out = three || hash(w.band, k, 44, 2) < .5 ? [[p - 1, 1]] : [[p, -1]]; if (three) out.push([p + 1, -1]);
      const row = rowAt(k + FIRST), next = rowAt(k + 1 + FIRST);
      for (const [q, way] of out) { const to = q + way; off[k * N + q] = off[k * N + to] + way * beat[k] + 7 * bell(w.band, k, q, 45); off[(k + 1) * N + next.indexOf(row[q])] += way * beat[k] * .16; }
    }
    // each bell's average error and its standard deviation at each stroke, over the whole touch, clashes and all
    const avg = [new Float64Array(N + 1), new Float64Array(N + 1)], sd = [new Float64Array(N + 1), new Float64Array(N + 1)], blows = [0, 0];
    for (let k = LEADIN; k < LEADIN + total; k++) { const row = rowAt(k + FIRST), s = k & 1; blows[s]++; for (let p = 0; p < N; p++) { const e = off[k * N + p]; avg[s][row[p]] += e; sd[s][row[p]] += e * e; } }
    for (const s of [0, 1]) for (let b = 1; b <= N; b++) { avg[s][b] /= blows[s] || 1; sd[s][b] = Math.sqrt(Math.max(0, sd[s][b] / (blows[s] || 1) - avg[s][b] ** 2)); }
    const late = (i, p) => off[slot(i) * N + p], error = (i, b) => late(i, rowAt(i).indexOf(b));                // milliseconds late
    const place = (i, p) => start[slot(i)] + p * beat[slot(i)];                                               // where the blow ought to be
    const strike = (i, p) => place(i, p) + late(i, p);                                                        // where it lands
    // marked as a contest judge might: up to two faults a row, for a gap a quarter of a beat out, or two at once for one nearly half out
    const mark = (from, to) => { let faults = 0, n = 0, q = 0, g = 0, m = 0, lead = 0, pulls = 0; for (let i = Math.max(FIRST + 1, from); i <= Math.min(last, to); i++) { let f = 0; n++; if (hand(i)) { lead += (late(i, 0) - late(i - 1, N - 1)) ** 2; pulls++; } for (let p = 0; p < N; p++) { const e = late(i, p), d = e - (p ? late(i, p - 1) : late(i - 1, N - 1)), u = Math.abs(d) / beat[slot(i)]; q += e * e; g += d * d; m++; f += u > .45 ? 2 : u > .25 ? 1 : 0; } faults += Math.min(2, f); } return { score: 100 * (1 - faults / (2 * n || 1)), place: Math.sqrt(q / (m || 1)), gap: Math.sqrt(g / (m || 1)), lead: Math.sqrt(lead / (pulls || 1)), rows: n }; };
    const at = e => {                                                                                          // the row being rung, and how many blows into it
      if (e < start[0]) return { i: FIRST, blow: (e - start[0]) / beat[0] };
      let a = 0, z = rows; while (z - a > 1) { const k = (a + z) >> 1; start[k] <= e ? a = k : z = k; }
      return { i: a + FIRST, blow: (e - start[a]) / beat[a] };
    };
    return { ...w, beat: gap, ring: peal.ring, stage: N, FIRST, LAST: last, rowAt, hand, strike, place, error, late, mark, mean: avg, sd, at, pace: i => pace[slot(i)], begins: start[0], ends: start[slot(total)] + beat[slot(total)] * (N - 1), stands: start[rows] };
  };
  return { make, rowFor, LEVELS, USUAL, LEADIN };
})();
if (typeof module !== 'undefined') module.exports = Band;
