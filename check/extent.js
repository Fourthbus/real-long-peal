/* extent.js - proves the extents.   node check/extent.js [on how many bells] [all]
   Rings the extent of Plain Bob on seven to twelve bells through and ticks off every row: all of them, once each, no bell moving more than one
   place, only the method's own changes, bobs and singles, and rounds at the end. On twelve that's 479,001,600 rows. With "all" it does the same for
   every method on that many bells that the page offers an extent of; on ten and eleven it shows for each of those that the leads come round once, at the last. */
const fs = require('fs'), path = require('path'), os = require('os'), { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
global.Peal = require('../src/peal.js'); const Extent = require('../src/extent.js'), Library = require('../src/library.js');
const read = name => fs.readFileSync(path.join(__dirname, '../src', name), 'utf8'); Extent.open(read('maximus.txt'));
const factorial = n => n < 2 ? 1 : n * factorial(n - 1);

// ticks off the rows of the leads from one to another
const tick = (m, from, to, seen) => {
  const S = m.stage, size = 2 * S, p = Extent.build({ method: m }), worth = Array.from({ length: S }, (_, i) => factorial(S - 1 - i)), wrong = []; let was = p.rowAt(from * size), again = 0, bobs = 0, singles = 0;
  const allowed = { p: m.lead.at(-1), b: m.calls.b[0], s: m.calls.s?.[0] };
  for (let k = from; k < to; k++) {
    const call = p.callsFrom(k, 1); if (call === 'b') bobs++; else if (call === 's') singles++;
    for (let j = 1; j <= size; j++) {
      const row = p.rowAt(k * size + j); let v = 0, used = 0;
      for (let i = 0; i < S; i++) { const b = row[i] - 1; let less = b, q = used & (1 << b) - 1; for (; q; q &= q - 1) less--; v += less * worth[i]; used |= 1 << b; }
      if (Atomics.or(seen, v >> 3, 1 << (v & 7)) >> (v & 7) & 1) again++;
      const pn = j < size ? m.lead[j - 1] : allowed[call]; for (let i = 0; i < S; i++) { const stays = pn !== '-' && pn.includes(Peal.SIGN[i]); if (stays !== (row[i] === was[i])) { wrong.push(`change ${k * size + j}`); break; } if (!stays && row[i] !== was[i - 1] && row[i] !== was[i + 1]) { wrong.push(`jump at ${k * size + j}`); break; } }
      was = row;
    }
  }
  return { again, bobs, singles, wrong: wrong.slice(0, 5) };
};

if (!isMainThread) { const { name, pn, from, to, seen } = workerData; parentPort.postMessage(tick(Peal.method(name, pn), from, to, seen)); } else (async () => {
  Library.read(read('methods.txt')); Library.finish(); let bad = 0;
  const only = +process.argv[2], every = process.argv[3] === 'all';
  for (let S = only || 7; S <= (only || 12); S++) {
    const all = factorial(S), leads = all / 2 / S, could = Library.of(S).map(l => Peal.method(l.title, l.pn)).filter(m => Extent.piece(m)), list = every && S < 10 ? could : could.filter(m => m.name.startsWith('Plain Bob '));
    for (const m of list) {
      const seen = new Uint8Array(new SharedArrayBuffer(Math.ceil(all / 8))), hands = S < 10 ? 1 : Math.min(8, os.cpus().length), cut = k => Math.round(leads * k / hands);
      const parts = hands === 1 ? [tick(m, 0, leads, seen)] : await Promise.all(Array.from({ length: hands }, (_, k) => new Promise((yes, no) => new Worker(__filename, { workerData: { name: m.name, pn: m.pn, from: cut(k), to: cut(k + 1), seen } }).on('message', yes).on('error', no))));
      let count = 0; for (const b of seen) for (let q = b; q; q &= q - 1) count++; const sum = k => parts.reduce((a, q) => a + q[k], 0), wrong = parts.flatMap(q => q.wrong), p = Extent.build({ method: m });
      if (p.total !== all || count !== all || sum('again')) wrong.push(`${count} different rows of ${all}, ${sum('again')} repeated`); if ([...p.rowAt(p.total)].some((b, k) => b !== k + 1)) wrong.push('does not come round'); if (p.tally('b') !== sum('bobs') || p.tally('s') !== sum('singles')) wrong.push('calls miscounted');
      for (const i of [1, 2, 2 * S - 1, 2 * S, all >> 1, all - 1, ...Array.from({ length: 200 }, (_, k) => 1 + Math.floor(all * ((k * .6180339887) % 1)) % (all - 1))]) if (p.indexOf(p.rowAt(i)) !== i) { wrong.push(`row ${i} not found again`); break; }
      if (wrong.length) bad++; if (wrong.length || list.length < 5) console.log(wrong.length ? 'WRONG' : 'true ', m.name, count.toLocaleString('en-GB'), 'rows,', sum('bobs').toLocaleString('en-GB'), 'bobs,', sum('singles').toLocaleString('en-GB'), 'singles', wrong.slice(0, 5).join('; '));
    }
    if (every && S > 9) for (const m of could) if (!Extent.plan(m)) { bad++; console.log('WRONG', m.name, 'does not join up'); }
    console.log(`${Peal.STAGES[S]}: ${could.length} of ${Library.of(S).length} methods have an extent here${every ? ', every one checked' : ''}.`);
  }
  process.exit(bad ? 1 : 0);
})();
