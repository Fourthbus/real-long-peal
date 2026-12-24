/* library.js - checks the library of methods, and the callings the page works out.   node check/library.js [how many to try] [on how many bells]
   Every method: the notation reads, it's on the bells its name says, and it comes home. Then, for a spread of methods
   on each number of bells, every calling found is rung through: right length, back in rounds, no row twice. */
const fs = require('fs'), path = require('path');
global.Peal = require('../src/peal.js'); const Library = require('../src/library.js'), Find = require('../src/find.js');
Library.read(fs.readFileSync(path.join(__dirname, '../src/methods.txt'), 'utf8')); Library.finish();
const AIM = { 2: [], 3: [[6, 6]], 4: [[24, 24]], 5: [[120, 120]], 6: [[720, 720]], 7: [[1250, 1440]] }, EVERY = +process.argv[2] || 60;
let bad = 0; const wrong = t => { if (bad++ < 20) console.log('WRONG', t); };
for (let n = +process.argv[3] || 2; n <= (+process.argv[3] || 12); n++) {
  let tried = 0, got = 0, short = 0, many = 0; const all = [1, 1, 2, 6, 24, 120, 720][n], times = all && Math.ceil(5000 / all / 7) * 7;
  Library.of(n).forEach((lib, k) => {
    const m = Peal.method(lib.title, lib.pn); if (m.stage !== n || m.leads >= 5000) wrong(lib.title);
    if (k % Math.max(1, Math.floor(Library.of(n).length / EVERY))) return;
    if (all) { const c = Find.extents(m, times); if (c) {        // a peal of whole extents: every row the same number of times, and home at the end of each
      const p = Peal.build({ method: m, covers: 12 - n, ...c }), count = new Map(); for (let i = 1; i <= p.total; i++) { const r = p.rowAt(i).join(); count.set(r, (count.get(r) || 0) + 1); } many++;
      if (p.total !== all * times || count.size !== all || [...count.values()].some(v => v !== times)) wrong(`${lib.title} ${times} extents`);
      if (n > 2) for (let t = 0; t < times; t++) { const seen = new Set(); for (let i = 1; i <= all; i++) seen.add(p.rowAt(t * all + i).join()); if (seen.size !== all || p.rowAt((t + 1) * all).some((b, q) => b !== q + 1)) wrong(`${lib.title}, extent ${t + 1}`); }
    } }
    for (const [least, most] of AIM[n] || [[1250, 1440], [5000, 5400]]) {
      tried++; const r = Find.search(m, least, most, least > 2000 ? 900000 : 400000); if (!r) continue; r.length < least ? short++ : got++;
      const p = Peal.build({ method: m, calls: r.calls, length: r.length, covers: n < 12 ? 1 : 0 }), seen = new Set(); for (let i = 1; i <= p.total; i++) seen.add(p.rowAt(i).join());
      if (p.total !== r.length || seen.size !== p.total || p.rowAt(p.total).some((b, q) => b !== q + 1)) wrong(`${lib.title} ${r.length} ${r.calls}`);
    }
  });
  console.log(`${Peal.STAGES[n]}: ${Library.of(n).length} methods read. Of ${tried} searches, ${got} found the full length and ${short} something shorter, all true.${all ? ` ${many} have a peal of ${times} extents (${all * times}).` : ''}`);
}
process.exit(bad ? 1 : 0);
