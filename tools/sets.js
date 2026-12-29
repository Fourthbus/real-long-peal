/* sets.js - draws sets-of-bells.svg, the picture of the sets, and of the scales to pick by hand, in the README.   node tools/sets.js
   It reads the sets from src/peal.js, so run it again whenever they change. */
const fs = require('fs'), path = require('path'), { RINGS, HANG, SCALES, noteOf, octavesOf } = require('../src/peal.js');
const ORDER = HANG;                                         // the 6 flat, bell 13, hangs between the 6 and the 7
const INK = '#2b2118', SOFT = '#6d6354', LINE = '#b9ac90', PAPER = '#f6f0e1', BAND = '#ece3cd';
const COLOUR = { D: '#7d1f2b', G: '#a8741a', A: '#2f6b5e' }, OTHER = '#5b6076', SCALE = '#74406f', PALE = '#c9aebf';
const family = t => t.match(/ of (middle \w+)$/)?.[1] || (/^Middle/.test(t) ? t.toLowerCase() : t.split(' ')[0].toLowerCase());
const GROUPS = [['all', ''], ['back', 'Back: ends on the 12'], ['front', 'Front: starts from the 1'], ['middle ten', ''], ['middle eight', ''], ['middle six', '']];
const W = 940, ROW = 27, HEAD = 34, LEFT = 300, STEP = 38, KEY = LEFT + STEP * 13 + 4;
const colour = key => (/^[DGA] major$/.test(key) ? COLOUR[key[0]] : OTHER);
const text = (x, y, s, more = '') => `<text x="${x}" y="${y}" ${more}>${s}</text>`;
// a bell seen from the side, h high, standing with its middle on (x, y); heavier bells are drawn bigger
const bell = (x, y, h, fill) => { const n = v => +(v * h).toFixed(1); return `<path transform="translate(${x} ${y})" fill="${fill}" d="M${n(-.5)} ${n(.36)}C${n(-.34)} ${n(.2)} ${n(-.36)} ${n(-.44)} 0 ${n(-.46)}C${n(.36)} ${n(-.44)} ${n(.34)} ${n(.2)} ${n(.5)} ${n(.36)}ZM${n(-.12)} ${n(.4)}a${n(.12)} ${n(.12)} 0 0 0 ${n(.24)} 0Z"/>`; };
let y = 62, out = '';
for (const [id, title] of GROUPS) {
  const sets = RINGS.filter(r => family(r.title) === id).sort((a, b) => b.bells.length - a.bells.length), whole = id.startsWith('middle');
  if (whole) y += 12; if (title) { y += HEAD; out += text(24, y - 11, title, `font-weight="700" fill="${INK}"`); }
  const top = y; let last = top;
  sets.forEach((r, k) => {
    const c = y + ROW / 2, part = whole && k > 0, x = id === 'all' || whole && !part ? 24 : 42;
    if (k % 2 === 0) out += `<rect x="12" y="${y}" width="${W - 24}" height="${ROW}" fill="${BAND}"/>`;
    if (x === 42) { out += `<path d="M30 ${c}h8" stroke="${LINE}" stroke-width="1.5"/>`; last = c; }
    out += text(x, c + 5, r.title, `fill="${INK}"${x === 24 ? ' font-weight="700"' : ''}`);
    ORDER.forEach((b, i) => { const at = LEFT + STEP * i + STEP / 2; out += r.bells.includes(b) ? bell(at, c, 13 + i * .75, colour(r.key)) : `<circle cx="${at}" cy="${c}" r="1.6" fill="${LINE}"/>`; });
    out += text(KEY, c + 5, r.key.replace('C, with a sharp fourth', 'C, sharp 4th'), `fill="${colour(r.key)}" font-size="13"`); y += ROW;
  });
  if (last > top) out += `<path d="M30 ${whole ? top + ROW - 5 : top}V${last}" stroke="${LINE}" stroke-width="1.5"/>`;
}
// scales from round the world, for picking by hand. Every name has a line of its own, all alike; the notes on the right go from the lightest bell down
y += 12 + HEAD; out += text(24, y - 11, 'Pick your own: scales from round the world', `font-weight="700" fill="${INK}"`) + bell(32, y + 7, 18, SCALE) + text(48, y + 12, 'the scale', `fill="${INK}"`) + bell(136, y + 7, 18, PALE) + text(152, y + 12, 'the same notes an octave higher or lower, to ring it on more bells', `fill="${INK}"`); y += 14;
for (const [common, heading] of [[true, 'The most common of each country'], [false, 'Other scales']]) {
  y += 12 + HEAD; out += text(24, y - 11, heading, `font-weight="700" fill="${INK}"`);
  for (const [n, title] of [[5, 'Five notes'], [6, 'Six notes'], [7, 'Seven notes'], [8, 'Eight notes']]) {
    const some = SCALES.filter(s => s.common === common && s.notes === n); if (!some.length) continue; y += HEAD - 6; out += text(24, y - 9, title, `font-weight="700" fill="${SCALE}"`);
    some.forEach((s, k) => {
      const high = ROW + 20 * (s.names.length - 1), c = y + high / 2, more = octavesOf(s);
      if (k % 2 === 0) out += `<rect x="12" y="${y}" width="${W - 24}" height="${high}" fill="${BAND}"/>`;
      s.names.forEach((q, i) => { out += text(24, y + ROW / 2 + 5 + 20 * i, `${q.place}: ${q.name}`, `fill="${INK}"`); });
      ORDER.forEach((b, i) => { const at = LEFT + STEP * i + STEP / 2; out += s.bells.includes(b) || more.includes(b) ? bell(at, c, 13 + i * .75, s.bells.includes(b) ? SCALE : PALE) : `<circle cx="${at}" cy="${c}" r="1.6" fill="${LINE}"/>`; });
      out += text(KEY, c + 5, s.bells.map(noteOf).join(' '), `fill="${SCALE}" font-size="13"`); y += high;
    });
  }
}
const H = y + 18, heads = ORDER.map((b, i) => text(LEFT + STEP * i + STEP / 2, 42, b === 13 ? '6♭' : b, `text-anchor="middle" font-weight="700" fill="${INK}"`)).join('') + text(24, 42, 'Set', `font-weight="700" fill="${INK}"`) + text(KEY, 42, 'Key', `font-weight="700" fill="${INK}"`);
fs.writeFileSync(path.join(__dirname, '../sets-of-bells.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Cabin, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-size="15"><title>The sets of bells and what they are called, and scales from round the world to pick by hand</title><rect width="${W}" height="${H}" rx="8" fill="${PAPER}"/>${heads}<path d="M12 54H${W - 12}" stroke="${INK}" stroke-width="1.5"/>${out}</svg>\n`);
console.log(`sets-of-bells.svg: ${RINGS.length} sets`);
