/* ---------- The order of ringing ----------
   E(n) is a circular list of all n! rows on n bells in which every other change swaps
   every pair of neighbours. To get E(n) from E(n-1), take the rows of E(n-1) two at a
   time and let one more, lighter bell hunt out to the back and home again through each
   pair. Start from two bells and nest ten hunts, and you have every row on twelve.
   Nothing is stored: any row can be worked out from its number, and its number from the row. */
const Extent = (() => {
  const N = 12, TOTAL = 479001600;                       // 12!
  const START = Date.UTC(2026, 11, 25), END = Date.UTC(2064, 11, 25);
  const ROW = (END - START) / TOTAL;                     // 2503.6 ms for twelve bells
  const BEAT = ROW * 2 / 25;                             // 24 blows and one beat's rest every two rows
  const PAGE = 264;                                      // rows in a plain course

  // where the bell in place p is after j changes of plain hunt on n bells
  const hunt = (n, j, p) => {
    const q = ((p & 1 ? 2 * n - 1 - p : p) + j) % (2 * n);
    return q < n ? q : 2 * n - 1 - q;
  };

  // how far each hunt has got at row i: digits[n] is the step (0..2n-1) of the hunt on n bells
  const digits = i => {
    const d = []; let v = i;
    for (let n = N; n >= 3; n--) { d[n] = v % (2 * n); v = 2 * Math.floor(v / (2 * n)); }
    return d;
  };

  const rowAt = i => {
    i = ((i % TOTAL) + TOTAL) % TOTAL;
    const d = digits(i);
    let a = [N - 1, N];                                  // the two heaviest bells
    for (let n = 3; n <= N; n++) {
      const b = new Array(n);
      b[hunt(n, d[n], 0)] = N + 1 - n;                   // the next lightest, hunting
      for (let p = 1; p < n; p++) b[hunt(n, d[n], p)] = a[p - 1];
      a = b;
    }
    return a;
  };

  const indexOf = row => {
    let a = row.slice(); const at = [];
    for (let n = N; n >= 3; n--) {
      const p = at[n] = a.indexOf(N + 1 - n), b = new Array(n - 1);
      for (let q = 1; q < n; q++) b[q - 1] = a[hunt(n, p, q)];
      a = b;
    }
    let m = a[0] === N ? 1 : 0;
    for (let n = 3; n <= N; n++) m = Math.floor(m / 2) * 2 * n + (m % 2 ? 2 * n - 1 - at[n] : at[n]);
    return m;
  };

  // the instant the bell in place p (0..11) of row i strikes
  const strike = (i, p) => START + Math.floor(i / 2) * 2 * ROW + ((i & 1) * N + p) * BEAT;

  // which row is being rung at time t, and how far through it (in blows; may run past 11 into the rest)
  const at = t => {
    const pull = Math.floor((t - START) / (2 * ROW)), b = (t - START - pull * 2 * ROW) / BEAT;
    return b < N ? { i: pull * 2, blow: b } : { i: pull * 2 + 1, blow: b - N };
  };

  // every n rows, bells 1..k are all home together: HOME[k] is that number of rows
  const HOME = [1];
  for (let k = 1, r = 2 * N; k <= 10; k++) { HOME[k] = r; r *= N - k; }

  const name = b => b < 10 ? String(b) : '0ET'[b - 10];  // how ringers write ten, eleven and twelve
  return { N, TOTAL, START, END, ROW, BEAT, PAGE, HOME, hunt, digits, rowAt, indexOf, strike, at, name };
})();
