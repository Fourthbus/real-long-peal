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

  // the longest true calling found that's between least and most rows, as { calls, length }, or null
  const graphs = new Map();
  const search = (m, least, most, effort = 400000) => {
    if (!Object.keys(m.calls).length) return null;
    let G = graphs.get(m); if (!G) { G = graph(m); if (graphs.size > 6) graphs.clear(); graphs.set(m, G); }
    const { nodes, far, count, start } = G; if (!Number.isFinite(far[0])) return null;
    let seed = 7; const rnd = () => (seed = Math.imul(seed, 48271) % 2147483647 >>> 0 || 7) / 4294967296;
    let best = null, steps = 0; const used = new Uint8Array(count);
    for (let go = 0; steps < effort; go++) {
      used.fill(0); const stack = [], order = n => { const w = nodes[n].ways.map(q => [q.call === 'p' ? rnd() * .55 : q.call === 'b' ? rnd() * .8 + .1 : rnd() + .25, q]); return w.sort((a, b) => a[0] - b[0]).map(q => q[1]); };
      let len = start, budget = Math.max(3000, effort / 12); stack.push({ ways: order(0), k: 0, took: null });
      while (stack.length && budget-- > 0) {
        steps++; const top = stack[stack.length - 1];
        if (top.took) { for (const r of top.took.rows) used[r] = 0; len -= top.took.rows.length; top.took = null; }
        if (top.k >= top.ways.length) { stack.pop(); continue; }
        const w = top.ways[top.k++], then = len + w.rows.length; if (then > most || w.to >= 0 && then + far[w.to] > most) continue;
        let ok = true; for (const r of w.rows) if (used[r]) { ok = false; break; } if (!ok) continue;
        if (w.to < 0) { if (then > (best ? best.length : 0)) best = { calls: stack.slice(0, -1).map(q => q.took.call).join('') + w.call, length: then }; if (then >= least) return best; continue; }
        for (const r of w.rows) used[r] = 1; len = then; top.took = w; stack.push({ ways: order(w.to), k: 0, took: null });
      }
    }
    return best && best.length >= Math.min(least, 60) ? best : null;
  };
  return { search };
})();
if (typeof module !== 'undefined') module.exports = Find;
