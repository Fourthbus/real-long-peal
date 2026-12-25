/* ---------- The extent ----------
   Every row there is, once each, on seven bells or more, called with nothing but the method's own bobs and singles. It works for
   plain methods: the treble plain hunts, and the lead is the same backwards. Then two leads share a row only if one is
   the other backwards, so an extent is every lead once, in one direction or the other. All the plain courses together have every lead.
   What's left is to join them into one round block:
   - Where three courses have a lead end that a bob would turn into each other's lead heads, calling all three bobs joins the three (a Q-set).
     Two singles join two courses the same way, one of them being rung backwards.
   - Joining goes on until there's one round block, trying the light bells first, so the heavy ones keep their coursing order for as long as they can.
   On eleven bells or fewer the calls are worked out here when the extent is chosen. On twelve there are 19,958,400 leads, so each call is decided
   from the row alone, and src/maximus.txt has every 4,096th lead head, so that any row can be found without ringing all those before it. check/extent.js proves them all. */
const Extent = (() => {
  const factorial = n => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; }, BLOCK = 4096;
  const TWELVE = 'Plain Bob Maximus';                              // the only one there's a table for
  // plain methods with 2nds made at the lead end, and a bob or a single in its place
  const can = m => {
    const S = m.stage, L = m.lead; if (S < 7 || m.six || m.hunts !== 1 || L.length !== 2 * S || S === 12 && m.name !== TWELVE) return false;
    if (!m.calls.b || ![...Object.values(m.calls)].every(q => q.length === 1 && q[0][0] === '1') || L.at(-1) !== (S % 2 ? '12' + Peal.SIGN[S - 1] : '12')) return false;
    if (L.some((pn, i) => i < 2 * S - 1 && pn !== L[2 * S - 2 - i])) return false;
    let row = Peal.rounds(S); for (let i = 0; i < 2 * S; i++) { if (row[i < S ? i : 2 * S - 1 - i] !== 1) return false; row = Peal.move(row, L[i], S); }
    return true;
  };
  const shape = m => {                                             // the lead and the calls, as places to take each bell from
    const S = m.stage, start = Array.from({ length: S }, (_, p) => p), within = [start]; for (const pn of m.lead.slice(0, -1)) within.push(Peal.move(within.at(-1), pn, S));
    return { S, within: within.map(w => Uint8Array.from(w)), end: within.at(-1), turn: { p: Peal.move(start, m.lead.at(-1), S), b: Peal.move(start, m.calls.b[0], S), ...(m.calls.s && { s: Peal.move(start, m.calls.s[0], S) }) } };
  };

  /* Twelve: singles only. Read the coursing order round, taking every other bell, and start from the tenor: a single swaps two neighbours in it.
     The plain course of rounds has them in the order of HOME. From any other course there's one single to call towards it, the one that puts right the lightest
     pair out of order, so the courses make a tree with rounds at the root, and those singles join them all. */
  const HALF = [1, 5, 9, 10, 6, 2, 3, 7, 11, 8, 4], HOME = [12, 8, 4, 3, 7, 11, 10, 6, 2, 5, 9], RANK = []; HOME.forEach((b, k) => { RANK[b] = k; });
  const q = new Uint8Array(11), pair = (a, b) => a > b ? a * 16 + b : b * 16 + a;
  const twelve = end => {
    const x = end[2], y = end[3], swapped = pair(x, y); if (x === 12 || y === 12 || swapped === pair(11, 10)) return 'p';
    let s = 0, e = 0, t = 0; while (end[HALF[s]] !== 12) s++; for (let k = 0; k < 11; k++) { const b = q[k] = end[HALF[(s + k) % 11]]; if (b === 11) e = k; else if (b === 10) t = k; }
    if (e > t) for (let i = 1, j = 10; i < j; i++, j--) { const v = q[i]; q[i] = q[j]; q[j] = v; }          // either way round is the same course: read it with the 11 before the 10
    let k = 1; while (q[k] !== x && q[k] !== y) k++; if (RANK[q[k]] < RANK[q[k + 1]]) { const v = q[k]; q[k] = q[k + 1]; q[k + 1] = v; }          // of the two courses, the one further from rounds
    let first = 999; for (k = 1; k < 10; k++) if (RANK[q[k]] > RANK[q[k + 1]]) { const v = pair(q[k], q[k + 1]); if (v < first) first = v; }
    return first === swapped ? 's' : 'p';
  };

  // Each row with the treble leading has a number, so that a list can be kept for all of them
  const BITS = Uint8Array.from({ length: 1024 }, (_, v) => { let n = 0; for (; v; v &= v - 1) n++; return n; });
  const numbers = S => {
    const n = S - 1, size = Array.from({ length: n }, (_, k) => factorial(n - 1 - k));
    const rank = r => { let v = 0, seen = 0; for (let i = 1; i < S; i++) { const b = r[i] - 2, bit = 1 << b; v += (b - BITS[seen & bit - 1]) * size[i - 1]; seen |= bit; } return v; };
    const unrank = (v, r) => { let seen = 0; r[0] = 1; for (let i = 1; i < S; i++) { let d = Math.floor(v / size[i - 1]), b = 0; v -= d * size[i - 1]; for (; seen >> b & 1 || d--; b++); seen |= 1 << b; r[i] = b + 2; } return r; };
    return { all: factorial(n), size, rank, unrank };
  };

  // Eleven or fewer: the calls for every lead end, by joining courses
  const join = ({ S, end, turn }) => {
    const { all, size, rank, unrank } = numbers(S), blank = () => new Uint8Array(S).fill(1);
    const go = (from, by, to) => { for (let i = 1; i < S; i++) to[i] = from[by[i]]; };
    // which course each lead head and lead end is in, and which courses have been joined
    const course = new Int32Array(all).fill(-1), r = blank(), t = blank(); let blocks = 0;
    for (let v = 0; v < all; v++) if (course[v] < 0) { let k = v; unrank(v, r); do { course[k] = blocks; go(r, end, t); course[rank(t)] = blocks; go(t, turn.p, r); k = rank(r); } while (k !== v); blocks++; }
    const boss = Int32Array.from({ length: blocks }, (_, c) => c), top = c => { while (boss[c] !== c) c = boss[c] = boss[boss[c]]; return c; };
    const call = new Uint8Array(all), set = new Int32Array(6), tops = [0, 0, 0];
    const tryAt = (v, code, by, many) => {                          // all the lead ends that have to be called together, and the same rung backwards: three for bobs and two for singles, if that brings them home
      if (call[v]) return; unrank(v, r);
      for (let k = 0; k < many; k++) { const a = set[2 * k] = k ? rank(r) : v; go(r, turn.p, t); const b = set[2 * k + 1] = rank(t); if (call[a] || call[b]) return; const c = tops[k] = top(course[a]); if (k && c === tops[0] || k > 1 && c === tops[1]) return; go(t, by, r); }
      if (rank(r) !== v) return;
      for (let k = 0; k < many; k++) { call[set[2 * k]] = call[set[2 * k + 1]] = code; if (k) { boss[tops[k]] = tops[0]; blocks--; } }
    };
    // a call moves the bells in 2nds, 3rds and 4ths. Go through every row those could be the front of, by the heaviest of the three
    const front = [1, 1, 1, 1].concat(Array(S - 4)), each = (a, b, c, f) => { front[1] = a; front[2] = b; front[3] = c; for (let x = 2, i = 4; x <= S; x++) if (x !== a && x !== b && x !== c) front[i++] = x; const v = rank(front); for (let k = 0; k < size[2] && blocks > 1; k++) f(v + k); };
    for (let h = 4; h <= S; h++) for (let a = 2; a < h; a++) for (let b = 2; b < h; b++) if (a !== b) each(h, a, b, v => tryAt(v, 1, turn.b, 3));
    if (turn.s) for (let h = 4; h <= S; h++) for (let a = 2; a <= h; a++) for (let b = 2; b <= h; b++) for (let c = 2; c < b; c++) if (a !== b && a !== c && Math.max(a, b) === h) each(a, b, c, v => tryAt(v, 2, turn.s, 2));
    return { call: r => 'pbs'[call[rank(r)]], blocks };
  };
  // Everything about a method's extent: the row at each lead head, a block of leads at a time, and the call at the end of each lead
  let heads12 = ''; const open = text => { heads12 = text.trim(); }, FIGURES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', WIDE = 5;
  const pack = v => { let t = ''; for (let k = 0; k < WIDE; k++) { t = FIGURES[v % 64] + t; v = Math.floor(v / 64); } return t; }, unpack = k => [...heads12.slice(k * WIDE, k * WIDE + WIDE)].reduce((v, c) => v * 64 + FIGURES.indexOf(c), 0);
  const walk = (m, call, row, many, each) => {                      // rings leads from a lead head, and leaves row at the lead head it gets to
    const { S, end, turn } = m, at = new Uint8Array(S);
    for (let k = 0; k < many; k++) { for (let i = 0; i < S; i++) at[i] = row[end[i]]; const c = call(at); if (each(k, row, c) === false) return; const t = turn[c]; for (let i = 0; i < S; i++) row[i] = at[t[i]]; }
  };
  let last = null; const plan = m => {
    if (last?.m === m) return last; const how = shape(m), S = m.stage, { rank, unrank } = numbers(S), leads = factorial(S - 1) / 2, count = Math.ceil(leads / BLOCK), starts = new Uint32Array(count), tally = { p: 0, b: 0, s: 0 }; let call = twelve;
    if (S === 12) { for (let k = 0; k < count; k++) starts[k] = unpack(k); tally.s = 2 * (leads / 11 - 1); tally.p = leads - tally.s; }          // every course but one is joined on by two singles
    else {
      const j = join(how), row = Uint8Array.from(Peal.rounds(S)); let early = false; if (j.blocks > 1) return null; call = j.call;
      walk(how, call, row, leads, (k, head, c) => { if (k % BLOCK === 0) starts[k / BLOCK] = rank(head); if (k && !rank(head)) early = true; tally[c]++; }); if (early || rank(row)) return null;
    }
    const found = new Map(); starts.forEach((v, k) => found.set(v, k)); const kept = new Map();
    const block = b => {
      if (!kept.has(b)) { const heads = new Uint8Array(BLOCK * S), calls = new Array(BLOCK); walk(how, call, unrank(starts[b], new Uint8Array(S)), Math.min(BLOCK, leads - b * BLOCK), (k, head, c) => { heads.set(head, k * S); calls[k] = c; }); if (kept.size > 5) kept.delete(kept.keys().next().value); kept.set(b, { heads, calls }); }
      return kept.get(b);
    };
    const rowAt = i => { const k = Math.floor(i / (2 * S)) % leads, { heads } = block(Math.floor(k / BLOCK)), by = how.within[i % (2 * S)], from = k % BLOCK * S; return by.map(p => heads[from + p]); };
    const callOf = k => block(Math.floor(k / BLOCK)).calls[k % BLOCK];
    // Where a row comes. It's in one of two leads, each the other backwards, and only one of those is rung. Going on from both, it's the one that meets the next lead head on the list
    const indexOf = row => {
      const p = row.indexOf(1), tries = [p, 2 * S - 1 - p].map(j => { const head = new Uint8Array(S); how.within[j].forEach((from, i) => { head[from] = row[i]; }); return { j, head }; });
      for (const { j, head } of tries) { let at = -1; walk(how, call, head, BLOCK + 1, (k, r) => { const b = found.get(rank(r)); if (b === undefined) return true; at = (b * BLOCK - k + leads) % leads; return false; }); if (at >= 0) return at * 2 * S + j; }
      return -1;
    };
    return last = { m, leads, tally, rowAt, callOf, indexOf };
  };

  // the extent in the same form as Peal.build gives any other piece, but with each row worked out when it's asked for
  const build = (c, ring) => {
    const m = c.method, S = m.stage, covers = c.covers || 0, N = S + covers, x = plan(m), size = 2 * S, total = x.leads * size, set = Peal.ringOf(ring, N), back = Peal.rounds(N).slice(S), marks = [];
    const callAt = i => { if (i < size || i % size > 0) return undefined; const q = x.callOf(i / size - 1); return q === 'p' ? undefined : q; };
    const nextCall = i => { for (let k = Math.floor(i / size); k < x.leads; k++) if ((k + 1) * size > i && x.callOf(k) !== 'p') return (k + 1) * size; return null; };
    for (let i = 0; marks.length < 100 && (i = nextCall(i)); ) marks.push({ row: i, call: callAt(i) });
    return { ...c, by: '', source: '', total, changing: S, covers, stage: N, set, ring: set.bells, six: false, plain: m, methodName: m.name, lead: size, offset: 0, marks, callAt, nextCall, tally: k => x.tally[k] || 0,
      rowAt: covers ? i => { const r = new Uint8Array(N); r.set(x.rowAt(i)); r.set(back, S); return r; } : x.rowAt, callsFrom: (k, n) => Array.from({ length: Math.min(n, x.leads - k) }, (_, j) => x.callOf(k + j)).join(''),
      indexOf: r => back.some((b, k) => r[S + k] !== b) ? -1 : (i => i === 0 ? total : i)(x.indexOf([...r].slice(0, S))) };
  };
  const piece = m => can(m) && (m.stage > 7 || plan(m)) ? { method: m, extent: true, what: 'extent', length: factorial(m.stage) } : null;          // on seven a few methods can't be joined up; on eight to eleven every one can, as check/extent.js shows
  return { piece, build, open, plan, can, shape, walk, twelve, numbers, pack, BLOCK };
})();
if (typeof module !== 'undefined') module.exports = Extent;
