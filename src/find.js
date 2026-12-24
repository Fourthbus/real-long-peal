/* ---------- Finding something to ring ----------
   Most of the library's methods have no published composition here, so this looks for one: it tries callings of
   bobs and singles, a lead at a time, backing out whenever a row would come twice, until one comes round at a
   suitable length. The same method always gives the same calling. On eight bells and more the heavy
   ones, from the 7th back, are kept in their usual order, as composers mostly do. */
const Find = (() => {
  const key = r => String.fromCharCode(...r);
  const graph = m => {
    const S = m.stage, ids = new Map(), id = r => { const k = key(r); let v = ids.get(k); if (v === undefined) ids.set(k, v = ids.size); return v; }, nodes = [], index = new Map();
    const heavy = r => { let k = ''; for (let b = 7; b <= S; b++) k += r.indexOf(b) + ','; return k; }, usual = new Set();
    if (S >= 8 && !m.six) { let r = Peal.rounds(S); for (let k = 0; k < m.leads; k++) { usual.add(heavy(r)); for (const c of m.lead) r = Peal.move(r, c, S); } }
    const node = (row, odd) => { const k = (odd ? 's' : 'q') + key(row); let n = index.get(k); if (n === undefined) { n = nodes.length; index.set(k, n); nodes.push({ row, odd, ways: [] }); } return n; };
    const slow = ['3', '1', '3', '1', '3'], quick = ['1', '3', '1', '3', '1'], home = key(Peal.rounds(S)), size = m.lead.length;
    if (m.six) node(Peal.move(Peal.move(Peal.rounds(S), '3', S), '1', S), true); else node(Peal.rounds(S), false);
    const MOST = 30000;
    for (let n = 0; n < nodes.length && nodes.length < MOST; n++) {
      const { row, odd } = nodes[n];
      for (const call of ['p', ...Object.keys(m.calls)]) {
        const q = call === 'p' ? [] : m.calls[call], list = m.six ? [q[0] || Peal.SIGN[S - 1], ...(odd ? slow : quick)] : [...m.lead.slice(0, size - q.length), ...q];
        let r = row, home4 = false; const rows = []; for (const c of list) { r = Peal.move(r, c, S); if (home4) break; rows.push(id(r)); if (m.six && !odd && rows.length === 4 && key(r) === home) home4 = true; }
        if (new Set(rows).size < rows.length) continue;
        if (home4) { nodes[n].ways.push({ call, rows, to: -1 }); continue; }
        if (!m.six && key(r) === home) { nodes[n].ways.push({ call, rows, to: -1 }); continue; }
        if (usual.size && !usual.has(heavy(r))) continue;
        nodes[n].ways.push({ call, rows, to: node(r, m.six && !odd) });
      }
    }
    // how many rows it takes at least to get home from each node
    const far = new Float64Array(nodes.length).fill(Infinity), back = nodes.map(() => []); let edge = [];
    nodes.forEach((q, n) => q.ways.forEach(w => { if (w.to < 0) { if (w.rows.length < far[n]) far[n] = w.rows.length; edge.push(n); } else back[w.to].push([n, w.rows.length]); }));
    while (edge.length) { const next = []; for (const n of edge) for (const [p, l] of back[n]) if (far[n] + l < far[p]) { far[p] = far[n] + l; next.push(p); } edge = next; }
    return { nodes, far, count: ids.size, start: m.six ? 2 : 0 };
  };

  // the longest true calling found that's between least and most rows, as { calls, length }, or null. With first, it goes on from those calls
  const graphs = new Map();
  const search = (m, least, most, effort = 400000, first = '') => {
    if (!Object.keys(m.calls).length) return null;
    let G = graphs.get(m); if (!G) { G = graph(m); if (graphs.size > 6) graphs.clear(); graphs.set(m, G); }
    const { nodes, far, count, start } = G; if (!Number.isFinite(far[0])) return null;
    let seed = 7; const rnd = () => (seed = Math.imul(seed, 48271) % 2147483647 >>> 0 || 7) / 4294967296;
    let best = null, steps = 0, from = 0, begun = start; const used = new Uint8Array(count), rung = [];
    for (const c of first) { const w = nodes[from].ways.find(w => w.call === c); if (!w || w.to < 0 || w.rows.some(r => rung.includes(r))) return null; rung.push(...w.rows); begun += w.rows.length; from = w.to; } if (!Number.isFinite(far[from])) return null;
    for (let go = 0; steps < effort; go++) {
      used.fill(0); for (const r of rung) used[r] = 1; const stack = [], order = n => { const w = nodes[n].ways.map(q => [q.call === 'p' ? rnd() * .55 : q.call === 'b' ? rnd() * .8 + .1 : rnd() + .25, q]); return w.sort((a, b) => a[0] - b[0]).map(q => q[1]); };
      let len = begun, budget = Math.max(3000, effort / 12); stack.push({ ways: order(from), k: 0, took: null });
      while (stack.length && budget-- > 0) {
        steps++; const top = stack[stack.length - 1];
        if (top.took) { for (const r of top.took.rows) used[r] = 0; len -= top.took.rows.length; top.took = null; }
        if (top.k >= top.ways.length) { stack.pop(); continue; }
        const w = top.ways[top.k++], then = len + w.rows.length; if (then > most || w.to >= 0 && then + far[w.to] > most) continue;
        let ok = true; for (const r of w.rows) if (used[r]) { ok = false; break; } if (!ok) continue;
        if (w.to < 0) { if (then > (best ? best.length : 0)) best = { calls: first + stack.slice(0, -1).map(q => q.took.call).join('') + w.call, length: then }; if (then >= least) return best; continue; }
        for (const r of w.rows) used[r] = 1; len = then; top.took = w; stack.push({ ways: order(w.to), k: 0, took: null });
      }
    }
    return best && best.length >= Math.min(least, 60) ? best : null;
  };

  /* On six bells or fewer there aren't 5,000 different rows, so a peal is a number of extents, each with every row once, and every
     row comes equally often. Ringers like a calling that repeats itself and has bobs only, so those are looked for first. */
  const factorial = n => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; }, one = new Map();
  const extent = m => {
    if (one.has(m)) return one.get(m);
    const S = m.stage, all = factorial(S), size = m.lead.length, L = all / size, kinds = Object.keys(m.calls); let found = null;
    const rings = (calls, most) => { let r = Peal.rounds(S), n = 0; const seen = new Set(); for (const c of calls) { const q = c === 'p' ? [] : m.calls[c]; for (const pn of [...m.lead.slice(0, size - q.length), ...q]) { r = Peal.move(r, pn, S); const k = key(r); if (seen.has(k)) return 0; seen.add(k); n++; } } return n === most ? r : 0; };
    if (!m.six && S > 2 && L % 1 === 0) {
      const home = key(Peal.rounds(S)); if (m.leads === L && rings('p'.repeat(L), all)) found = 'p'.repeat(L);
      for (const use of [['b'], ['b', 's']]) if (!found && use.every(c => kinds.includes(c))) for (const parts of [6, 5, 4, 3, 2]) {
        const k = L / parts, base = use.length + 1; if (found || k % 1 || k > (base === 2 ? 11 : 10)) continue;
        for (let x = 1; x < base ** k && !found; x++) { let c = ''; for (let v = x, i = 0; i < k; i++, v = Math.floor(v / base)) c += ['p', ...use][v % base]; if (!rings(c, k * size)) continue; const r = rings(c.repeat(parts), all); if (r && key(r) === home) found = c.repeat(parts); }
      }
    }
    if (!found && S > 2) { const r = search(m, all, all); if (r?.length === all) found = r.calls; } one.set(m, found); return found;
  };
  // so many extents, one after another. Starting the same calling a lead later calls it from another bell, so they take turns
  const extents = (m, times) => {
    const all = factorial(m.stage);
    if (m.stage === 2) {                                   // two bells: ring plain leads, as long as both rows come equally often
      const plain = m.lead.length * m.leads, length = all * times, p = Peal.build({ method: m, calls: 'p'.repeat(m.leads), length: plain }); let back = 0; for (let i = 1; i <= plain; i++) back += p.rowAt(i)[0] === 1;
      return back * 2 === plain && length % plain === 0 ? { calls: 'p'.repeat(length / m.lead.length), length, extents: times, each: [] } : null;
    }
    const calls = extent(m); if (!calls) return null;
    const turns = m.six ? [calls] : [...new Set(Array.from(calls, (_, k) => calls.slice(k) + calls.slice(0, k)))];
    return { calls: Array.from({ length: times }, (_, k) => turns[k % turns.length]).join(''), length: all * times, extents: times, each: turns.slice(0, times) };
  };
  // the bell to call one calling from, and where it is at each call: a bell that's always in the same place is best, and then one at the back
  const callFrom = (m, calls) => {
    if (!Peal.positioned(m) || !/[bs]/.test(calls)) return null; let best = null;
    const p = Peal.build({ method: m, calls, length: calls.length * m.lead.length });
    for (let b = m.stage; b > 1; b--) { const at = p.marks.map(q => { const [k, long] = Peal.positionOf(m.stage, p.rowAt(q.row).indexOf(b) + 1, q.call); return { short: (q.call === 's' ? 's' : '') + k, long }; }), n = new Set(at.map(q => q.short)).size - .01 * at.filter(q => q.long === 'Home').length; if (!best || n < best.n - 1e-9) best = { n, bell: b, at }; }
    return best;
  };
  return { search, extents, callFrom };
})();
if (typeof module !== 'undefined') module.exports = Find;
