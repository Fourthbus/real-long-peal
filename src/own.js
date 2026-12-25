/* ---------- Writing your own ----------
   A composition is written the way ringers write it: a list of the places the observation bell is in when each call is
   made. "W sH" is a bob at Wrong and a single at Home, with as many plain leads before each as it takes to get there.
   "3(W H)" rings the part in brackets three times, "2H" is H twice, and "p" is one plain lead more than there'd otherwise
   be. After the last call it's plain leads until rounds. Where a method has no calling positions, as in Stedman and
   Grandsire, a call is the number of its six or lead in the course instead: "1 5 s13". */
const Own = (() => {
  const MOST = 10100, UNITS = 1400;                       // about two peals, and as many leads as a link will hold
  const key = r => { let k = 0; for (const b of r) k = k * 13 + b; return k; }, factorial = n => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; };
  const canCall = m => Object.keys(m.calls).length > 0;
  const course = m => m.six ? 2 * m.stage : m.leads;                                        // how many leads, or sixes, bring a plain course round
  const slow = ['3', '1', '3', '1', '3'], quick = ['1', '3', '1', '3', '1'];
  const unit = (m, k, call) => {                                                            // the changes of one lead or six
    const q = call === 'p' ? [] : m.calls[call]; if (m.six) return [q[0] || Peal.SIGN[m.stage - 1], ...(k % 2 ? quick : slow)];
    return [...m.lead.slice(0, m.lead.length - q.length), ...q];
  };
  const start = m => m.six ? ['3', '1'] : [], ring = (m, row, list) => { for (const pn of list) row = Peal.move(row, pn, m.stage); return row; };
  const first = m => ring(m, Peal.rounds(m.stage), start(m));
  // what a call at lead k is called, given the row that lead starts from
  const nameAt = (m, bell, row, k, call) => Peal.positioned(m) ? Peal.positionOf(m.stage, ring(m, row, unit(m, k, call)).indexOf(bell) + 1, call) : [String(k % course(m) + 1), `${m.six ? 'six' : 'lead'} ${k % course(m) + 1}`];

  // the words into one letter a lead, or { bad } with what couldn't be read
  const read = (m, bell, text) => {
    const words = text.match(/\d+\s*\(|[()]|[^\s,.;()]+/g) || [], out = [[]], many = [];
    for (const w of words) {
      if (/\($/.test(w)) { many.push(Math.max(1, parseInt(w) || 1)); out.push([]); if (many.length > 6) return { bad: '(' }; }
      else if (w === ')') { if (!many.length) return { bad: ')' }; const part = out.pop(), n = many.pop(); if (part.length * n > UNITS) return { long: true }; for (let k = 0; k < n; k++) out.at(-1).push(...part); }
      else { const W = w.toUpperCase().replace('V', '5'), q = W.match(/^(\d*)(S?)([A-RT-Z])$/) || W.match(/^()(S?)(\d+)$/); if (!q || +q[1] > UNITS) return { bad: w }; for (let k = 0; k < (+q[1] || 1); k++) out.at(-1).push([q[2] ? 's' : 'b', q[3], w]); }
      if (out.at(-1).length > UNITS) return { long: true };
    }
    if (many.length) return { bad: '(' };
    let calls = '', row = first(m); const on = call => { row = ring(m, row, unit(m, calls.length, call)); calls += call; };
    for (const [call, where, w] of out[0]) {
      if (where === 'P' && call === 'b') { on('p'); continue; } if (!m.calls[call]) return { bad: w, calls };
      let left = course(m) + 1; while (left && nameAt(m, bell, row, calls.length, call)[0] !== where) { on('p'); left--; } if (!left) return { bad: w, calls }; on(call);
      if (calls.length > UNITS || calls.length * unit(m, 0, 'p').length > MOST) return { long: true };
    }
    return { calls };
  };
  // and one letter a lead back into words
  const write = (m, bell, calls) => {
    const out = [], end = calls.replace(/p+$/, ''); let row = first(m), k = 0;
    while (k < end.length) {
      const next = k + end.slice(k).search(/[^p]/), call = end[next]; let r = row, names = []; for (let j = k; j <= next; j++) { names.push(nameAt(m, bell, r, j, call)[0]); r = ring(m, r, unit(m, j, end[j])); }
      const want = names.at(-1), late = names.slice(0, -1).lastIndexOf(want) + 1; for (let j = 0; j < late; j++) out.push('p'); out.push((call === 's' ? 's' : '') + want); row = r; k = next + 1;
    }
    return out.join(' ');
  };

  /* Rings it through, with plain leads after the last call until rounds or for a course. A row may come once in anything up to an
     extent; in anything longer, every row has to come as often as every other, give or take one. */
  const prove = (m, calls, bell = m.stage) => {
    const written = calls.replace(/p+$/, ''), L = course(m), home = key(Peal.rounds(m.stage)), at = new Map(), leads = [], begun = [], begin = start(m);
    let row = Peal.rounds(m.stage), n = 0, length = 0, early = 0, end = begin.length;
    const put = pn => { row = Peal.move(row, pn, m.stage); n++; const q = key(row), was = at.get(q); was ? was.push(n) : at.set(q, [n]); return q === home; };
    for (const pn of begin) put(pn);
    for (let k = 0; !length && k <= written.length + L && n < MOST; k++) {
      const call = written[k] || 'p', list = unit(m, k, call), last = k === written.length - 1; begun.push(n);
      leads.push({ call, name: nameAt(m, bell, row, k, call === 'p' ? m.calls.b ? 'b' : 's' : call) });
      for (let j = 0; j < list.length; j++) if (put(list[j])) { if (k >= written.length || last && j === list.length - 1) { length = n; break; } early ||= n; }
      if (last) end = n;
    }
    const upto = length || end, times = [...at.values()].map(q => q.filter(i => i <= upto)).filter(q => q.length), least = times.length < factorial(m.stage) ? 0 : Math.min(...times.map(q => q.length)), over = times.filter(q => q.length > least + 1);
    const again = over.reduce((a, q) => !a || q[least + 1] < a[1] ? [q[0], q[least + 1]] : a, null), wrong = new Set(); for (const q of over) for (const i of q.slice(least + 1)) { let k = begun.findIndex(s => s >= i); wrong.add(k < 0 ? begun.length - 1 : Math.max(0, k - 1)); }
    const whole = begun.length - (n - begun.at(-1) < unit(m, 0, 'p').length ? 1 : 0);      // rounds can come part way through a lead
    if (!length) leads.length = Math.min(leads.length, Math.ceil((written.length + 1) / L) * L);
    return { round: length > 0, length, upto, calls: length ? written.padEnd(whole, 'p') : written, true: !over.length, over: over.length, again, each: least, early, leads, wrong };
  };

  // the fewest times round that bring a part home and leave it true
  const repeat = (m, bell, text) => {
    for (let n = 2; n <= 12; n++) { const again = `${n}(${text.trim()})`, r = read(m, bell, again); if (r.bad || r.long) return null; const p = prove(m, r.calls, bell); if (p.true && p.round) return { text: again, parts: n, length: p.length }; if (!p.true && m.stage > 6) return null; }
    return null;
  };
  // the page's own ending to what's been written, true all through
  const finish = (m, calls) => {
    const S = m.stage, all = factorial(S), written = calls.replace(/p+$/, ''), n = written.length * (m.six ? 6 : m.lead.length); if (S < 7) return Find.search(m, all, all, 400000, written);
    return n < 1250 && Find.search(m, 1250, 1500, 400000, written) || Find.search(m, 5000, 5500, 600000, written);
  };
  return { MOST, canCall, course, read, write, prove, repeat, finish };
})();
if (typeof module !== 'undefined') module.exports = Own;
