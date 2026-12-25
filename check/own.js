// writes every published calling out in calling positions, reads it back, and proves it again with src/own.js
global.Peal = require('../src/peal.js'); global.Find = require('../src/find.js'); const Own = require('../src/own.js');
let bad = 0; const say = (ok, ...w) => { if (!ok) bad++; console.log(ok, ...w); };
for (const c of Peal.COMPOSITIONS) {
  const m = Peal.methodOf(c); if (!Own.canCall(m) || c.use || /x/.test(c.calls) || c.length > Own.MOST) continue;
  const text = Own.write(m, m.stage, c.calls), back = Own.read(m, m.stage, text), p = Own.prove(m, back.calls || '');
  const rung = p.round && Peal.build({ method: m, calls: p.calls, length: p.length });
  say(back.calls === c.calls.replace(/p+$/, '') && p.round && p.true && p.length === c.length && rung.total === c.length && rung.rowAt(c.length).every((b, k) => b === k + 1), String(c.length).padStart(6), m.name, text.slice(0, 60));
}
const plain = (name, pn) => Peal.method(name, pn), minor = plain('Plain Bob Minor', '-16-16-16,12'), doubles = plain('Plain Bob Doubles', '5.1.5.1.5,125'), major = plain('Plain Bob Major', '-18-18-18-18,12'), triples = plain('Grandsire Triples', '3,1.7.1.7.1.7.1');
for (const [m, bell, text, round, truth, length] of [[minor, 6, '', true, true, 60], [minor, 6, 'W', false, true, 0], [minor, 6, '3(W sW H)', null, null, null], [minor, 6, 'W H W H W H', null, null, null], [doubles, 5, '3(H)', true, true, 120], [doubles, 5, 'H', false, true, 0], [major, 8, '3(H)', true, true, 336], [major, 8, '3(W H)', null, null, null], [triples, 7, '1 3', null, null, null], [major, 8, '6(H)', true, false, 672]]) {
  const r = Own.read(m, bell, text), p = Own.prove(m, r.calls, bell); say(round === null || p.round === round && p.true === truth && p.length === length, m.name, `"${text}"`, p.round, p.true, p.length, 'early', p.early, 'over', p.over, String(p.again), [...p.wrong].length, p.calls);
}
for (const t of ['Q', '3(W', 'W)', 'H x', '999(W)', '99(99(H))']) { const r = Own.read(major, 8, t); say(!!(r.bad || r.long), t, JSON.stringify(r)); }
for (const [m, text] of [[major, 'W'], [major, 'W H'], [minor, 'W'], [doubles, 'H'], [triples, '1'], [minor, 'sW']]) { const r = Own.repeat(m, m.stage, text); console.log('repeat', m.name, text, JSON.stringify(r)); const t0 = Date.now(), c = Own.read(m, m.stage, text).calls, f = Own.finish(m, c), p = f && Own.prove(m, f.calls); say(!f || p.round && p.true && p.length === f.length && f.calls.startsWith(c), 'finish', f && f.length, Date.now() - t0 + ' ms'); }
process.exitCode = bad ? 1 : 0;
