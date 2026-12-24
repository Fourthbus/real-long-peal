/* ---------- The band ----------
   Turns rows into moments. Nobody rings like a clock: the pace drifts through a peal, every ringer
   is habitually a shade early or late, and every blow lands a little off its place. The tempo and the way
   the band listens to itself come from the recordings of Great St Mary's; before each handstroke there is
   a full beat's extra wait, as contest ringing has it. The same band always makes the same mistakes. */
const Band = (() => {
  const LEADIN = 8, GAP = 1;                                 // rows of rounds before "Go"; the handstroke wait, in beats
  const USUAL = { row: 2.36, spread: 16, habit: 5, sway: 10, band: 1 };
  const LIMITS = { row: [1.4, 3], spread: [0, 60], habit: [0, 10], sway: [0, 10] };

  // seconds a row: 2.36 was measured on ten bells here and 2.11 on eight; fewer bells ring a little quicker, but a heavy bell can only swing so fast
  const ROW = { 3: 1.75, 4: 1.8, 5: 1.87, 6: 1.95, 7: 2.03, 8: 2.11, 9: 2.24 }, rowFor = N => ROW[N] || USUAL.row;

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
    const N = peal.stage, w = { ...USUAL, ...wants }, total = peal.total, last = total + (total % 2 ? 5 : 4), rows = last + LEADIN;   // finishes at backstroke
    // pace: only ever a gradual drift, in long swells and shorter ones, never a jolt from one row to the next; a short touch gets shorter swells
    const swell = Math.min(420, Math.max(56, rows / 2.2));
    const pace = new Float32Array(rows), start = new Float64Array(rows + 1), beat = new Float32Array(rows);
    for (let k = 0; k < rows; k++) pace[k] = .65 * wave(k / swell, w.band * 4 + 1) + .35 * wave(k / swell / .45, w.band * 4 + 2);
    // over the whole peal the pace averages out to what was asked for, and at its most extreme just touches the limit
    let mean = 0; for (const v of pace) mean += v; mean /= rows; let top = 0; for (let k = 0; k < rows; k++) { pace[k] -= mean; top = Math.max(top, Math.abs(pace[k])); }
    const scale = w.sway / 100 / (top || 1); let t = 0;
    for (let k = 0; k < rows; k++) { pace[k] *= scale; beat[k] = w.row * 1000 * (1 + pace[k]) / (N + GAP / 2); start[k] = t; t += beat[k] * (N + (k % 2 ? GAP : 0)); }        // k is even at handstroke
    start[rows] = t; const zero = start[LEADIN]; for (let k = 0; k <= rows; k++) start[k] -= zero;              // time 0 is the moment the changes begin
    // each ringer's own habit: up to w.habit early or late, the band as a whole neither
    const habit = Array.from({ length: N + 1 }, (_, b) => b ? hash(w.band, b, 21, 1) * 2 - 1 : 0), m = habit.reduce((a, v) => a + v) / N; let far = 0;
    for (let b = 1; b <= N; b++) { habit[b] -= m; far = Math.max(far, Math.abs(habit[b])); } for (let b = 1; b <= N; b++) habit[b] *= w.habit / far;

    // rows are numbered from 1, the first change; 0 and below are the rounds before, and past the end are the rounds after
    const FIRST = 1 - LEADIN, slot = i => i - FIRST, hand = i => (i & 1) === 1;
    const rowAt = i => peal.rowAt(i <= 0 ? 0 : i >= total ? total : i);
    // Ringers listen. Each places a blow after the bell in front, so a wait is partly passed on down the row, and nobody
    // piles into the bell before or leaves a hole: in the recording the errors of neighbours went together (0.39), and
    // no more than one gap in a hundred was under two thirds of a beat or over 1.4. The same limits hold here.
    const off = new Float32Array(rows * N), LISTEN = .4, MINE = Math.sqrt(1 - LISTEN * LISTEN), tight = 1 / Math.max(1, w.spread / 30), sum = new Float64Array(N + 1); let z = 0, was = 0;
    for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST), least = (1 - Math.min(.7, .3 / tight)) * beat[k] - beat[k], most = .36 / tight * beat[k];
      for (let p = 0; p < N; p++) { const b = row[p]; z = LISTEN * z + MINE * bell(w.band * 131 + b, k + FIRST, 3, 11); let e = habit[b] + w.spread * z; if (k || p) e = Math.min(was + most, Math.max(was + least, e)); off[k * N + p] = was = e; sum[b] += e; } }
    for (let b = 1; b <= N; b++) sum[b] = sum[b] / rows - habit[b];                                           // what listening has added to each bell's average is taken back out
    for (let k = 0; k < rows; k++) { const row = rowAt(k + FIRST); for (let p = 0; p < N; p++) off[k * N + p] -= sum[row[p]]; }
    const late = (i, p) => off[slot(i) * N + p], error = (i, b) => late(i, rowAt(i).indexOf(b));                // milliseconds late
    const place = (i, p) => start[slot(i)] + p * beat[slot(i)];                                               // where the blow ought to be
    const strike = (i, p) => place(i, p) + late(i, p);                                                        // where it lands
    // marked as a contest judge might: up to two faults a row, for a gap a quarter of a beat out, or two at once for one nearly half out
    const mark = (from, to) => { let faults = 0, n = 0, q = 0, g = 0, m = 0; for (let i = Math.max(FIRST + 1, from); i <= Math.min(last, to); i++) { let f = 0; n++; for (let p = 0; p < N; p++) { const e = late(i, p), d = e - (p ? late(i, p - 1) : late(i - 1, N - 1)), u = Math.abs(d) / beat[slot(i)]; q += e * e; g += d * d; m++; f += u > .45 ? 2 : u > .25 ? 1 : 0; } faults += Math.min(2, f); } return { score: 100 * (1 - faults / (2 * n || 1)), place: Math.sqrt(q / (m || 1)), gap: Math.sqrt(g / (m || 1)), rows: n }; };
    const at = e => {                                                                                          // the row being rung, and how many blows into it
      if (e < start[0]) return { i: FIRST, blow: (e - start[0]) / beat[0] };
      let a = 0, z = rows; while (z - a > 1) { const k = (a + z) >> 1; start[k] <= e ? a = k : z = k; }
      return { i: a + FIRST, blow: (e - start[a]) / beat[a] };
    };
    return { ...w, ring: peal.ring, stage: N, FIRST, LAST: last, rowAt, hand, strike, place, error, late, mark, habit, at, pace: i => pace[slot(i)], begins: start[0], ends: start[slot(total)] + beat[slot(total)] * (N - 1), stands: start[rows] };
  };
  return { make, rowFor, USUAL, LIMITS, LEADIN };
})();
if (typeof module !== 'undefined') module.exports = Band;
