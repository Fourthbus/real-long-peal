/* ---------- The library of methods ----------
   Every method on two to twelve bells in the Central Council's library, packed into the page by
   tools/methods.py and build.py. It's unpacked when the page opens. */
const Library = (() => {
  // the ones ringers learn first or meet most, at the head of each list
  const KNOWN = {
    2: 'Cross|Original',
    3: 'Original|Oxford Treble Place|Stedman|Erin',
    4: 'Plain Bob|Reverse Canterbury Place|Double Bob|Double Canterbury Place|St Nicholas Bob|Single Court Place|Kent Treble Bob|Original',
    5: "Plain Bob|Grandsire|Stedman|St Simon's Bob|St Martin's Bob|Reverse Canterbury Pleasure Place|All Saints Place|St Nicholas Bob|Winchendon Place|April Day Place",
    6: 'Plain Bob|Cambridge Surprise|Kent Treble Bob|Oxford Treble Bob|Double Court Bob|Double Oxford Bob|Single Oxford Bob|St Clement\'s College Bob|Beverley Surprise|Surfleet Surprise|Norwich Surprise|London Surprise|Grandsire',
    7: "Grandsire|Stedman|Plain Bob|St Simon's Bob|St Martin's Bob|Single Oxford Bob|Double Oxford Bob|Erin|Scientific",
    8: 'Plain Bob|Yorkshire Surprise|Cambridge Surprise|Bristol Surprise|Superlative Surprise|Lincolnshire Surprise|Rutland Surprise|London Surprise|Pudsey Surprise|Kent Treble Bob|Double Norwich Court Bob|Little Bob|Grandsire',
    9: "Grandsire|Stedman|Plain Bob|St Simon's Bob|St Martin's Bob|Double Norwich Court Bob|Erin",
    10: 'Plain Bob|Cambridge Surprise|Yorkshire Surprise|Lincolnshire Surprise|Bristol Surprise|London No. 3 Surprise|Kent Treble Bob|Little Bob|Grandsire',
    11: "Stedman|Grandsire|Plain Bob|St Simon's Bob|Double Norwich Court Bob|Erin",
    12: 'Cambridge Surprise|Yorkshire Surprise|Bristol Surprise|Lincolnshire Surprise|Zanussi Surprise|Julie McDonnell Alliance|Plain Bob|Superlative Surprise|Pudsey Surprise|Orion Surprise|Kent Treble Bob|Little Bob'
  };
  const byStage = {}, byName = new Map(), plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.-]/g, '');
  const add = (stage, title, pn) => { if (byName.has(title)) return; const m = { title, pn, stage, find: plain(title) }; (byStage[stage] ||= []).push(m); byName.set(title, m); };
  const read = text => { let stage, kind; for (const line of text.split('\n')) if (line[0] === '#') { const [, n, k] = line.match(/^#(\d+) ?(.*)$/); stage = +n; kind = k; } else if (line) { const [n, pn, t] = line.split('|'); add(stage, t || [n, kind, Peal.STAGES[stage]].filter(Boolean).join(' '), pn); } };
  const finish = () => {
    for (const k in Peal.METHODS) { const { name, pn } = Peal.METHODS[k]; add(Peal.method(name, pn).stage, name, pn); }
    for (const n in byStage) { const first = KNOWN[n].split('|').map(t => `${t} ${Peal.STAGES[n]}`), rank = m => { const k = first.indexOf(m.title); return k < 0 ? 99 : k; }; byStage[n].sort((a, b) => rank(a) - rank(b) || (a.title < b.title ? -1 : 1)); byStage[n].known = byStage[n].filter(m => rank(m) < 99).length; }
  };
  const open = async () => {
    try { const raw = Uint8Array.from(atob(document.getElementById('methods').textContent.trim()), c => c.charCodeAt(0)); read(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); } catch { /* an old browser: the few written into the page will have to do */ }
    finish();
  };
  const search = (stage, words) => {
    const all = byStage[stage] || [], w = plain(words).split(/\s+/).filter(Boolean); if (!w.length) return all;
    const score = m => (m.find.startsWith(w.join(' ')) ? 0 : m.find.startsWith(w[0]) ? 1 : 2);
    return all.filter(m => w.every(x => m.find.includes(x))).map((m, k) => [score(m), k, m]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2]);
  };
  return { open, read, finish, search, get: t => byName.get(t), of: n => byStage[n] || [], get size() { return byName.size; } };
})();
if (typeof module !== 'undefined') module.exports = Library;
