/* sets.js - checks the sets of bells, the scales, and every set that can be picked by hand.   node check/sets.js */
const Peal = require('../src/peal.js'), { RINGS, HANG, SCALES } = Peal; let bad = 0; const no = (...m) => { bad++; console.log('WRONG', ...m); };
for (const r of RINGS) {                                                                           // a set that's listed keeps its own name however it's asked for, and its key is the one the notes give
  if (Peal.idOf([...r.bells].reverse()) !== r.id || Peal.ringOf(r.bells.map(b => b === 13 ? '6b' : b).join('.'), r.bells.length) !== r) no(r.title);
  const key = Peal.keyOf(r.bells); if (key && key !== r.key) no(r.title, 'is said to be in', r.key, 'but sounds in', key);
}
for (const s of SCALES) { const all = HANG.filter(b => s.bells.includes(b) || Peal.octavesOf(s).includes(b)), up = all.filter(b => HANG.indexOf(b) <= HANG.indexOf(s.bells.at(-1))); if (Peal.scaleOf(up)?.steps !== s.steps || !Peal.scaleOf(all)) no(s.names[0].name, 'is lost with its octaves');
  if (Peal.scaleOf(s.bells)?.steps !== s.steps || HANG.filter(b => s.bells.includes(b)).join() !== s.bells.join()) no(s.names[0].name) }
for (const s of SCALES) if (s.names.some((q, k) => k && q.place <= s.names[k - 1].place)) no(s.names.map(q => q.place).join(), 'are out of order');
if (new Set(SCALES.map(s => s.steps)).size !== SCALES.length) no('two scales are the same');
let many = 0, named = 0; for (let k = 1; k < 1 << 13; k++) {
  const bells = HANG.filter((_, i) => k >> i & 1); if (bells.length < 2 || bells.length > 12) continue; many++;
  const id = Peal.idOf(bells), r = Peal.ringOf(id, bells.length); if (r.id !== id || r.bells.join() !== bells.join() || !r.title) no(id); if (r.scale) named++;
}
for (const id of ['', '1.1.2', '1.2.99', '1.2.x', '1.2', '01.2.3', '1.2.3.4']) if (Peal.ringOf(id, 3).id !== 'back3') no('a broken link', id);
console.log(`${RINGS.length} sets, ${SCALES.length} scales, ${many} ways of picking bells, ${named} of them a scale: ${bad ? bad + ' wrong' : 'all right'}`); process.exit(bad ? 1 : 0);
