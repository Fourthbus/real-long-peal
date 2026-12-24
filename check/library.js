/* library.js - checks the library of methods, and the callings the page works out.   node check/library.js
   Every method: the notation reads, it's on the bells its name says, and it comes home. Then, for a spread of methods
   on each number of bells, every calling found is rung through: right length, back in rounds, no row twice. */
const fs = require('fs'), path = require('path');
global.Peal = require('../src/peal.js'); const Library = require('../src/library.js'), Find = require('../src/find.js');
Library.read(fs.readFileSync(path.join(__dirname, '../src/methods.txt'), 'utf8')); Library.finish();
const AIM = { 3: [[6, 6]], 4: [[24, 24]], 5: [[120, 120]], 6: [[720, 720]], 7: [[1250, 1440]] }, EVERY = +process.argv[2] || 60;
let bad = 0; const wrong = t => { bad++; console.log('WRONG', t); };
for (let n = 3; n <= 12; n++) {
  let tried = 0, got = 0, short = 0;
  Library.of(n).forEach((lib, k) => {
    const m = Peal.method(lib.title, lib.pn); if (m.stage !== n || m.leads >= 5000) wrong(lib.title);
    if (k % Math.max(1, Math.floor(Library.of(n).length / EVERY))) return;
    for (const [least, most] of AIM[n] || [[1250, 1440], [5000, 5400]]) {
      tried++; const r = Find.search(m, least, most, least > 2000 ? 900000 : 400000); if (!r) continue; r.length < least ? short++ : got++;
      const p = Peal.build({ method: m, calls: r.calls, length: r.length, covers: n < 12 ? 1 : 0 }), seen = new Set(); for (let i = 1; i <= p.total; i++) seen.add(p.rowAt(i).join());
      if (p.total !== r.length || seen.size !== p.total || p.rowAt(p.total).some((b, q) => b !== q + 1)) wrong(`${lib.title} ${r.length} ${r.calls}`);
    }
  });
  console.log(`${Peal.STAGES[n]}: ${Library.of(n).length} methods read. Of ${tried} searches, ${got} found the full length and ${short} something shorter, all true.`);
}
process.exit(bad ? 1 : 0);
