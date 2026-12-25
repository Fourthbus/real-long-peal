/* prove.js - rings every composition through and checks it.   node check/prove.js
   For each: the length is as published, no row comes twice (or, in a set of
   extents, every row comes equally often), no bell moves more than one place,
   it starts and ends in rounds, and the course ends and music match what the composer's page says. */
const Peal = require('../src/peal.js');
const text = r => Array.from(r, Peal.name).join('');
const runs = new Set(); for (let i = 0; i < 9; i++) { const r = Peal.SIGN.slice(i, i + 4); runs.add(r); runs.add([...r].reverse().join('')); }
let bad = 0;
for (const c of Peal.COMPOSITIONS) {
  const p = Peal.build(c), N = p.stage, SIGN = Peal.SIGN.slice(0, N), seen = new Set(), n = { fives: 0, sixes: 0, front: 0, back: 0 }, wrong = [];
  for (let i = 1; i <= p.total; i++) {
    const row = p.rowAt(i), was = p.rowAt(i - 1), s = text(row); seen.add(s);
    if (new Set(row).size !== N) wrong.push('row ' + i + ' is not ' + N + ' different bells');
    for (let q = 0; q < N; q++) if (Math.abs(row.indexOf(was[q]) - q) > 1) wrong.push('jump at ' + i);
    n.fives += N > 7 && s.endsWith('56' + SIGN.slice(6)); n.sixes += N > 7 && s.endsWith('65' + SIGN.slice(6)); n.front += runs.has(s.slice(0, 4)); n.back += runs.has(s.slice(-4));
  }
  if (p.total !== c.length) wrong.push('length ' + p.total);
  const many = c.extents || 1, times = {}; for (let i = 1; i <= p.total; i++) { const s = text(p.rowAt(i)); times[s] = (times[s] || 0) + 1; }
  if (Object.values(times).some(t => t !== many)) wrong.push(many > 1 ? 'some rows come more often than others' : p.total - seen.size + ' rows repeated');
  if (text(p.rowAt(p.total)) !== SIGN) wrong.push('does not come round');
  if (many < 2 && [...Array(p.total - 1).keys()].some(i => text(p.rowAt(i + 1)) === SIGN)) wrong.push('comes round early');
  for (const k in c.claims) if (n[k] !== c.claims[k]) wrong.push(`${k}: ${n[k]}, published ${c.claims[k]}`);
  // the printed course ends turn up in order
  let at = 0; if (c.table) for (const line of c.table.split('|')) {
    if (line.startsWith('(')) continue;                    // one in brackets isn't reached
    const head = (p.six ? '' : '1') + line.split(' ')[0];
    let i = at + 1; while (i <= p.total && !text(p.rowAt(i)).startsWith(head)) i++;
    if (i > p.total) wrong.push('no course end ' + head); else at = i;
  }
  bad += wrong.length; console.log(`${wrong.length ? 'WRONG' : 'true '} ${String(c.length).padStart(5)} ${p.methodName}, ${c.by || 'composer not named'}: ${seen.size} different rows, ${p.marks.length} calls, 56s ${n.fives}, 65s ${n.sixes}, runs ${n.front} front ${n.back} back`, wrong.slice(0, 5).join('; '));
}
process.exit(bad ? 1 : 0);
