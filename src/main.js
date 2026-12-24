/* ---------- The page ----------
   Everything hangs off one number: how long ago the peal began. While it's ringing that comes from
   the clock; while it's stood, the place is held. */
{
  const $ = id => document.getElementById(id), say = n => n.toLocaleString('en-GB'), still = matchMedia('(prefers-reduced-motion: reduce)'), name = Peal.name;
  const keep = { get: (k, d) => { try { return localStorage.getItem('reallongpeal.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('reallongpeal.' + k, v); } catch { /* private window */ } } };
  const spell = r => Array.from(r, name).join(' ');

  /* --- the peal, the band and the time --- */
  let skew = Date.now() - performance.now();
  const resync = () => { const d = Date.now() - performance.now(); if (Math.abs(d - skew) > 40) skew = d; };
  const real = () => performance.now() + skew;
  let wants = { ...Band.USUAL }; try { Object.assign(wants, JSON.parse(keep.get('band4', '{}'))); } catch { /* start afresh */ }
  let peal = null, band = null, N = 12;
  const spot = b => Scene.HANG.indexOf(peal.ring[b - 1]) + 1;                                     // where a bell hangs in the picture, the 6 flat between the 6 and the 7
  const onBells = () => N === 12 ? 'all twelve' : `the ${peal.set.title.toLowerCase()}`;
  const noun = () => peal.total >= 5000 ? 'peal' : peal.total >= 1250 ? 'quarter peal' : 'touch', times = n => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; };
  const run = { on: false, from: 0, since: 0 }, PAUSE = 1500;                                     // a breath before the first blow
  const elapsed = () => run.on ? run.from + real() - run.since : run.from;                        // 0 is the moment the changes begin
  const opening = () => band.begins - PAUSE;
  const phase = e => e < band.begins ? 'before' : e < 0 ? 'rounds' : e <= band.ends + 200 ? 'changes' : e < band.stands ? 'after' : 'stood';
  const visit = (e, quiet) => { run.from = Math.min(Math.max(e, opening()), band.stands); run.since = real(); changed(quiet); };
  const rowNow = e => Math.min(Math.max(band.at(e).i, band.FIRST), band.LAST);

  const fTime = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
  const clockOf = t => fTime.format(t).replace(/^0:/, '12:');
  const span = ms => { if (ms < 57e3) { const n = Math.max(0, Math.round(ms / 1000)); return `${n} second${n === 1 ? '' : 's'}`; } const m = Math.max(0, Math.round(ms / 6e4)), h = Math.floor(m / 60), q = m % 60; return [h && `${h} hour${h > 1 ? 's' : ''}`, (q || !h) && `${q} minute${q === 1 ? '' : 's'}`].filter(Boolean).join(' '); };
  const stamp = ms => { const s = Math.max(0, Math.floor(ms / 1000)), p = n => String(n).padStart(2, '0'); return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };

  /* --- the picture --- */
  const hero = $('hero'), land = $('land'), works = $('works'), words = $('words');
  let size = null, followed = +keep.get('follow', 12), lightKey = '', signs = [], daylight = keep.get('light', 'now');
  const TALL = 742 + Scene.WALL;                              // from the ground to the top of the flagpole
  const layout = () => {
    const W = hero.clientWidth, wide = W >= 1000, view = innerHeight - $('strip').offsetHeight, f = Math.round(Math.max(8, Math.min(16, W * .012))); let H, gy, s, cx, roof;
    hero.classList.toggle('wide', wide); words.style.top = f + (wide ? 0 : 16) + 'px';
    if (wide) { H = Math.max(620, words.offsetHeight + 2 * f + 144, Math.min(980, view)); gy = H - f - 64; s = Math.min(1.12, (gy - f - 8) / TALL); const left = f + W * .03, w = words.offsetWidth; words.style.left = left + 'px'; cx = Math.max(W * .57, left + w + 34 + 300 * s); words.style.top = Math.round(f + Math.max(24, (gy - 150 - f - words.offsetHeight) * .45)) + 'px'; roof = f; }
    else { words.style.left = ''; roof = words.offsetTop + words.offsetHeight; s = Math.min((W - 2 * f - 4) / 592, Math.max(420, innerHeight * .7) / TALL, 1); H = Math.round(roof + TALL * s + 22 + 58 + f); gy = H - f - 58; cx = W / 2; }
    const tab = { x: (wide ? words.offsetLeft : Math.round((W - words.offsetWidth) / 2)), y: words.offsetTop, w: words.offsetWidth, h: words.offsetHeight };
    hero.style.height = H + 'px'; $('light').style.bottom = f + 1 + 'px';
    const dpr = Math.min(2, devicePixelRatio || 1); land.width = W * dpr; land.height = H * dpr; land.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    const x = Math.floor(cx - 232 * s), y = Math.floor(gy - (562 + Scene.WALL) * s), w = Math.ceil(464 * s), h = Math.ceil((562 + Scene.WALL) * s);                    // the moving layer only covers the inside of the tower
    works.width = w * dpr; works.height = h * dpr; works.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; works.getContext('2d').setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
    size = { W, H, cx, gy, s, wide, roof: wide ? roof : roof - 20, edge: f, x, y, tab }; Scene.size(size); Scene.label(signs); lightKey = '';
  };
  // the light is the real one, for this minute in Cambridge, unless another time of day has been picked
  const momentOf = now => {
    if (daylight === 'now') return now;
    const noon = Math.floor(now / 864e5) * 864e5 + 432e5, find = (from, to, ok) => { for (let t = from; t < to; t += 3e5) if (ok(Sky.sunAt(t))) return t; return to; }, { W, cx, s, tab, wide, edge } = size, wall = 292 * s;
    if (daylight === 'morning') { const az = wide ? Scene.azimuthAt((tab.x + tab.w + cx - wall) / 2) : -62; return find(noon - 8 * 36e5, noon, q => q.alt > 3 && q.az > az); }           // when the sun stands in the gap beside the tower
    if (daylight === 'afternoon') { const az = wide ? Scene.azimuthAt((cx + wall + W - edge) / 2 - 20) : 50; let t = find(noon, noon + 9 * 36e5, q => q.az > az || q.alt < 5); return t; }
    const set = find(noon, noon + 11 * 36e5, q => q.alt < -2.5); if (daylight === 'dusk') return set;
    let best = set + 3 * 36e5, clear = 0;                                                         // some time in the night when the moon stands clear of the tower and the tablet, if there is one
    for (let t = set + 54e5; t < noon + 18 * 36e5 && Sky.sunAt(t).alt < -9; t += 6e5) { const q = Sky.moonAt(t), x = wide ? [(tab.x + tab.w + cx - wall) / 2, (cx + wall + W - edge) / 2].map(p => Math.abs(q.az - Scene.azimuthAt(p))) : [Math.abs(Math.abs(q.az) - 45)], v = q.alt > 8 ? q.lit * (2 - Math.min(...x) / 12) : 0; if (v > clear) { clear = v; best = t; } }
    return best;
  };
  const relight = () => {
    const now = real(), key = [daylight, Math.floor(now / 6e4)].join(); if (key === lightKey) return; lightKey = key;
    const t = momentOf(now), light = Scene.lightAt(Sky.sunAt(t), Sky.moonAt(t), t), g = land.getContext('2d');
    const ground = Scene.land(g, t, light); $('light').style.color = Scene.lum(ground) > .19 ? '#14180f' : '#f7dfa3';
    Board.frame(g, 0, 0, size.W, size.H, size.edge);
  };
  const blows = (b, i) => { const out = []; for (let k = Math.max(band.FIRST, i - 2); k <= Math.min(band.LAST, i + 2); k++) out.push({ at: band.strike(k, band.rowAt(k).indexOf(b)), hand: band.hand(k) }); return out; };
  // the bells swing full circle, mouth up to mouth up, and speak just after the bottom
  const REST = .4, swingTongue = (q, e) => { const u = Math.min(1, Math.max(0, (e - q.at) / 260 + 1)); return (q.hand ? 1 : -1) * REST * (u * u * (3 - 2 * u) * 2 - 1); };
  const pose = e => {
    const turn = Array(13).fill(Math.PI), hot = Array(13).fill(0), tongue = Array(13).fill(0), idle = Array(13).fill(true), i = rowNow(e);       // a bell that isn't wanted hangs mouth down
    for (let b = 1; b <= N; b++) {
      const k = spot(b) - 1, q = blows(b, i); let last = null, next = null; for (const x of q) { if (x.at <= e) last = x; else { next = x; break; } }
      idle[k] = false; hot[k] = last ? Math.exp(-(e - last.at) / 190) : 0; if (still.matches) { turn[k] = 0; tongue[k] = -REST; continue; }
      turn[k] = Scene.angle(spot(b), q, e); tongue[k] = next && next.at - e < 260 ? swingTongue(next, e) : last && last.hand ? REST : -REST;
    }
    return { turn, hot, tongue, idle, follow: spot(followed), red: spot(1) };
  };

  /* --- the roll of bells on the tablet --- */
  const ORD = n => n === 1 ? 'Treble' : n === N ? 'Tenor' : n + (n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'), roll = $('roll'); let told = -1, rollCells = [];
  const setRoll = () => { roll.style.setProperty('--n', N); roll.style.setProperty('--half', Math.ceil(N / 2)); roll.innerHTML = Array.from({ length: N }, (_, k) => `<li><b>${ORD(k + 1)}</b><i></i></li>`).join(''); rollCells = [...roll.children]; told = -1; };
  const showRoll = e => {
    const { i, blow } = band.at(e), ph = phase(e), live = ph !== 'before' && ph !== 'stood', key = live ? i * N + Math.floor(blow) : -2; if (key === told) return; told = key;
    rollCells.forEach((c, k) => { const b = k + 1; c.classList.toggle('treble', b === 1); c.classList.toggle('mine', b === followed); if (!live || i > band.LAST) { c.lastChild.textContent = '–'; c.classList.remove('rung'); return; }
      const p = band.rowAt(i).indexOf(b), now = p <= blow, at = now || i <= band.FIRST ? i : i - 1, v = Math.round(band.error(at, b)); c.classList.toggle('rung', now); c.lastChild.textContent = `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}ms`; });
  };

  /* --- the row being rung, in figures --- */
  const figures = $('row'); let cells = []; const setCells = () => { figures.innerHTML = Array.from({ length: N }, () => '<li></li>').join(''); figures.style.gridTemplateColumns = `repeat(${N},1fr)`; cells = [...figures.children]; shownRow = null; };
  let shownRow = null, shownBlow = -1;
  const showRow = e => {
    const ph = phase(e); let { i, blow } = band.at(e); if (ph === 'before') { i = band.FIRST; blow = -1; } if (i > band.LAST) { i = band.LAST; blow = N; }
    const n = Math.min(N - 1, Math.floor(blow));
    if (i !== shownRow) { const r = band.rowAt(i); cells.forEach((c, p) => { c.textContent = name(r[p]); c.className = (r[p] === 1 ? 'treble ' : '') + (r[p] === followed ? 'mine ' : ''); }); shownRow = i; shownBlow = -2; }
    if (n !== shownBlow) { cells.forEach((c, p) => { c.classList.toggle('rung', p <= n); }); shownBlow = n; }
  };

  /* --- a page of rows --- */
  const COLS = 6, sheet = $('sheet'), scroller = $('scroller'), cursor = $('cursor'); let P = null, inked = -1, touchedAt = 0, column = -1, DEEP = 48;
  const inkOf = n => getComputedStyle($('rows')).getPropertyValue(n).trim(), pageSize = () => DEEP * COLS, pages = () => Math.ceil((peal.total + 1) / pageSize());
  const ruleSheet = () => {
    const full = scroller.clientWidth, col = Math.max(128, full / COLS), W = Math.round(col * COLS), pitch = Math.min(17, (col - 26) / 11.9), line = 17, H = line * DEEP + 20, dpr = Math.min(2, devicePixelRatio || 1);
    sheet.width = W * dpr; sheet.height = H * dpr; sheet.style.width = W + 'px'; sheet.style.height = H + 'px';
    P = { g: sheet.getContext('2d'), col, pitch, line, W, H, dpr, font: Math.min(17, pitch * 1.72) + 'px Cabin, system-ui, sans-serif', c: { ink: inkOf('--ink'), red: inkOf('--red'), blue: inkOf('--line'), ghost: +inkOf('--ghost') } };
    cursor.style.width = pitch * N + 6 + 'px'; cursor.style.height = line + 'px'; inked = -1; column = -1; P.page = -1;
  };
  const spotOf = (r, p) => [Math.floor(r / DEEP) * P.col + 6 + (p + .5) * P.pitch, (r % DEEP) * P.line + 10 + P.line / 2];
  const placeOf = (i, b) => peal.rowAt(i).indexOf(b);
  const stroke = (g, b, base, a, z, colour, alpha, width) => {                                    // the path of one bell from row a to row z of the page
    g.strokeStyle = colour; g.globalAlpha = alpha; g.lineWidth = width; g.lineJoin = 'round'; g.beginPath();
    for (let r = a; r <= z; r++) { const [x, y] = spotOf(r, placeOf(base + r, b)); r === a || r % DEEP === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke(); g.globalAlpha = 1;
  };
  const figure = (g, b, r, p, alpha) => { const [x, y] = spotOf(r, p); g.globalAlpha = alpha; g.fillStyle = b === 1 ? P.c.red : b === followed ? P.c.blue : P.c.ink; g.fillText(name(b), x, y); g.globalAlpha = 1; };
  const showSheet = e => {
    if (!P) return;
    let { i, blow } = band.at(e); if (i < 0 || phase(e) === 'before') { i = 0; blow = -1; } if (i > peal.total) { i = peal.total; blow = N; }
    const page = Math.floor(i / pageSize()), base = page * pageSize(), upto = (i - base) * N + Math.min(N - 1, Math.floor(blow)), g = P.g, count = Math.min(pageSize(), peal.total + 1 - base);
    g.font = P.font; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (page !== P.page || upto < inked || upto - inked > 60) {
      P.page = page; g.setTransform(P.dpr, 0, 0, P.dpr, 0, 0); g.clearRect(0, 0, P.W, P.H);
      const full = Math.floor((upto + 1) / N);
      for (const [b, c] of [[1, P.c.red], [followed, P.c.blue]]) { stroke(g, b, base, 0, count - 1, c, .26, 1.4); if (full > 1) stroke(g, b, base, 0, full - 1, c, .95, 1.9); }
      for (let r = 0; r < count; r++) {
        const R = peal.rowAt(base + r); for (let p = 0; p < N; p++) figure(g, R[p], r, p, r * N + p <= upto ? 1 : P.c.ghost);
        const call = peal.called.get(base + r + 1); if (call) { const [x, y] = spotOf(r, N + .1); g.fillStyle = P.c.red; g.fillText({ b: '–', s: 's', x: 'x' }[call], x, y); }
      }
      g.strokeStyle = P.c.ink; g.globalAlpha = .3; g.lineWidth = 1; g.beginPath();                  // a line under the end of each lead
      if (!peal.six) for (let r = 0; r < count - 1; r++) if ((base + r + 1) % peal.lead === 0 && (r + 1) % DEEP) { const [x, y] = spotOf(r, 0); g.moveTo(x - P.pitch / 2, y + P.line / 2 + .5); g.lineTo(x + P.pitch * (N - .5), y + P.line / 2 + .5); }
      g.stroke(); g.globalAlpha = 1;
      inked = upto; $('pageno').textContent = say(page + 1); $('prev').disabled = page === 0; $('next').disabled = page >= pages() - 1;
    }
    for (let k = inked + 1; k <= upto; k++) {
      const r = Math.floor(k / N), p = k % N, b = peal.rowAt(base + r)[p];
      if ((b === 1 || b === followed) && r % DEEP) { g.globalCompositeOperation = 'destination-over'; stroke(g, b, base, r - 1, r, b === 1 ? P.c.red : P.c.blue, .95, 1.9); g.globalCompositeOperation = 'source-over'; }
      figure(g, b, r, p, 1);
    }
    inked = upto;
    const r = i - base, c = Math.floor(r / DEEP); cursor.style.transform = `translate(${c * P.col + 3}px, ${(r % DEEP) * P.line + 10}px)`; cursor.style.opacity = phase(e) === 'changes' ? 1 : 0;
    if (c !== column) { column = c; if (P.W > scroller.clientWidth + 2 && Date.now() - touchedAt > 15000) scroller.scrollTo({ left: Math.max(0, (c + .5) * P.col - scroller.clientWidth / 2), behavior: still.matches ? 'auto' : 'smooth' }); }
  };
  for (const ev of ['pointerdown', 'wheel', 'touchmove']) scroller.addEventListener(ev, () => { touchedAt = Date.now(); }, { passive: true });
  const goRow = i => visit(band.place(Math.min(Math.max(i, band.FIRST), peal.total), 0) - 90);
  sheet.addEventListener('click', ev => { const b = sheet.getBoundingClientRect(), r = Math.floor((ev.clientX - b.left) / P.col) * DEEP + Math.min(DEEP - 1, Math.max(0, Math.floor((ev.clientY - b.top - 10) / P.line))); goRow(P.page * pageSize() + r); });

  /* --- choosing what to ring: how many bells change, how many cover, which bells, which method, how much of it --- */
  const CALL = { b: 'Bob', s: 'Single', x: 'Big bob' }, INKS = { p: '#7d6540', b: '#f5c04a', s: '#ff9079', x: '#9fe0c8' }, MARK = { p: '', b: '–', s: 's', x: 'x' };
  const curl = t => t.replace(/'/g, '’'), esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), bellName = b => b === 13 ? '6♭' : String(b), COVERS = ['None', 'One', 'Two', 'Three'];
  const radio = (group, value, html, on, cls = '') => `<label class="${cls}"><input type="radio" name="${group}" value="${esc(String(value))}"${on ? ' checked' : ''}><span>${html}</span></label>`;
  const pick = { stage: 12, covers: 0, ring: 'all12', title: '', what: '' }; let shown = 40;
  const published = title => Peal.COMPOSITIONS.filter(c => Peal.METHODS[c.method].name === title);
  const pieces = (() => { const kept = new Map(); return (title, covers) => {                        // everything there is to ring in a method
    if (!kept.has(title)) {
      const lib = Library.get(title), m = Peal.method(title, lib.pn), all = times(m.stage), course = Peal.course(m), out = published(title).map(c => ({ ...c, what: c.id, label: `${say(c.length)}${c.by ? ` by ${c.by}` : ', published'}` }));
      const found = (what, least, most, effort) => { const r = Find.search(m, least, most, effort); if (r && r.length > course.length && !out.some(q => q.length === r.length)) out.push({ method: m, calls: r.calls, length: r.length, what, found: true, label: `${r.length === all ? `All ${say(all)}` : r.length >= 5000 ? `Peal of ${say(r.length)}` : r.length >= 1250 ? `Quarter peal of ${say(r.length)}` : `Touch of ${say(r.length)}`}, worked out here` }); };
      if (m.stage < 7) found('all', all, all); else { found('quarter', 1250, 1440); if (m.stage > 7) found('peal', 5000, 5400, 900000); }
      const whole = Peal.build(course), rows = new Set(); for (let k = 1; k <= whole.total; k++) rows.add(whole.rowAt(k).join()); const twice = rows.size < whole.total;       // a few on small numbers of bells can't help repeating themselves
      out.push({ ...course, twice, what: 'course', label: `${course.length === all ? `All ${say(all)}, a plain course` : `Plain course of ${say(course.length)}`}${twice ? ', with repeats' : ''}` }); if (kept.size > 60) kept.clear(); kept.set(title, out);
    }
    return kept.get(title).map(c => ({ ...c, covers }));
  }; })();
  const showMethods = () => {
    const found = Library.search(pick.stage, $('find').value), all = Library.of(pick.stage).length, list = found.slice(0, shown); if (!$('find').value && !list.some(m => m.title === pick.title)) list.unshift(Library.get(pick.title));
    $('methods-list').innerHTML = list.map(m => radio('method', m.title, `${esc(curl(m.title.replace(/ \S+$/, '')))}${published(m.title).length ? '<small>published peal</small>' : ''}`, m.title === pick.title)).join('') || '<p>No method on this many bells has that name.</p>';
    $('found').textContent = $('find').value ? `${say(found.length)} of ${say(all)} ${Peal.STAGES[pick.stage]} methods` : `${say(all)} ${Peal.STAGES[pick.stage]} methods, the best known first`; $('more').hidden = found.length <= shown;
  };
  const showChoice = () => {
    const S = pick.stage, n = S + pick.covers;
    $('stages').innerHTML = '<legend>How many bells change places</legend>' + Object.entries(Peal.STAGES).map(([k, t]) => radio('stage', k, `<b>${k}</b> ${t}`, +k === S)).join('');
    $('covers').innerHTML = '<legend>Covering bells, which ring last in every row</legend>' + COVERS.map((t, k) => S + k > 12 ? '' : radio('covers', k, t, k === pick.covers)).join('');
    $('sets').innerHTML = `<legend>Which ${['', '', '', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n]} bells</legend>` + Peal.ringsFor(n).map(r => radio('ring', r.id, `<b>${r.title}</b><small>${r.bells.map(bellName).join(' ')}</small><small>${r.key}</small>`, r.id === pick.ring)).join('');
    $('what').innerHTML = `<legend>How much ${esc(curl(pick.title))}</legend>` + pieces(pick.title, pick.covers).map(c => radio('what', c.what, `${esc(c.label)}<small data-rows="${c.length}"></small>`, c.what === pick.what)).join('');
  };
  // change part of the choice; whatever no longer fits is put right
  const alter = (change, e) => {
    const was = { ...pick }; Object.assign(pick, change); if (!Peal.STAGES[pick.stage]) pick.stage = 12;
    if (change.stage && change.covers === undefined) pick.covers = pick.stage % 2; pick.covers = Math.min(3, 12 - pick.stage, Math.max(0, pick.covers | 0));
    pick.ring = Peal.ringOf(pick.ring, pick.stage + pick.covers).id;
    if (!Library.get(pick.title) || Library.get(pick.title).stage !== pick.stage) pick.title = (Library.of(pick.stage).find(m => published(m.title).length) || Library.of(pick.stage)[0]).title;
    const P = pieces(pick.title, pick.covers); if (pick.title !== was.title && !change.what || !P.some(c => c.what === pick.what)) pick.what = (P.find(c => c.id && c.source) || P.find(c => c.what === was.what && c.what !== 'course') || P[0]).what;
    keep.set('pick', JSON.stringify(pick)); choose(P.find(c => c.what === pick.what), pick.ring, e); showChoice(); describe(); if (pick.stage !== was.stage || !$('methods-list').children.length) { shown = 40; $('find').value = ''; showMethods(); } else for (const r of $('methods-list').querySelectorAll('input')) r.checked = r.value === pick.title;
  };
  const choose = (c, ring, e) => {
    run.on = false; Sound.stop(); const old = peal && peal.stage;
    peal = Peal.build(c, ring); if (old !== peal.stage) wants.row *= Band.rowFor(peal.stage) / Band.rowFor(old || 12); band = Band.make(peal, wants); DEEP = peal.lead > 72 ? 48 : peal.lead * Math.max(1, Math.round(48 / peal.lead));
    N = peal.stage; if (old !== N) followed = N === 12 ? +keep.get('follow', 12) : peal.changing; else if (followed > N) followed = N;
    setCells(); setBells(); setRoll(); signs = Scene.HANG.map((_, k) => { const b = peal.ring.findIndex((_, j) => spot(j + 1) === k + 1); return b < 0 ? '' : name(b + 1); }); run.from = e ?? opening();
    const unit = peal.six ? 'six' : 'lead', n = peal.marks.length, tally = k => peal.marks.filter(m => m.call === k).length, on = onBells(), cell = (l, tag = 'td') => `<tr>${l.map(x => `<${tag}>${x === '.' ? '' : esc(String(x))}</${tag}>`).join('')}</tr>`;
    $('scoretitle').textContent = curl(peal.methodName); $('scorelength').textContent = `${say(peal.total)} changes`;
    const table = (head, lines) => `<table><thead>${cell(head, 'th')}</thead><tbody>${lines.map(l => cell(l)).join('')}</tbody></table>`, order = i => Array.from(peal.rowAt(i), name).slice(0, peal.changing).join('');
    if (c.table) $('courses').innerHTML = table([peal.six ? '2314567890E' : Array.from({ length: Math.min(peal.changing > 7 ? 5 : 6, peal.changing - 1) }, (_, k) => k + 2).join(''), ...c.heads.split(' ')], c.table.split('|').map(l => l.split(' ')));
    else if (n) $('courses').innerHTML = table(['Change', 'Call', 'Row'], peal.marks.map(m => [say(m.row), MARK[m.call], order(m.row)]));
    else { const k = Math.min(peal.plain.leads, 60); $('courses').innerHTML = table(['Change', 'Row'], Array.from({ length: k }, (_, j) => [say((j + 1) * peal.lead), order(Math.min(peal.total, (j + 1) * peal.lead))])); }
    const parts = [['b', 'bob'], ['s', 'single'], ['x', 'big bob']].map(([k, w]) => [tally(k), w]).filter(q => q[0]).map(([k, w]) => `${say(k)} ${w}${k > 1 ? 's' : ''}`), COVER = ['', ' One more bell covers, ringing last in every row.', ' Two more bells cover, ringing last in every row.', ' Three more bells cover, ringing last in every row.'][peal.covers];
    $('scoresay').textContent = `${c.by ? `Composed by ${c.by}. ` : ''}Rung on ${on}: ${peal.ring.map(bellName).join(', ')}. That’s in ${peal.set.key}.${COVER} ${n ? `The conductor makes ${n > 1 ? `${n} calls: ` : 'one call, '}${parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0]}.` : 'Nobody calls anything: the method is left to come home by itself.'}`;
    $('scorenote').textContent = c.note || (c.found ? `This isn’t a published composition. The page found it by trying callings of bobs and singles until one came round with no row rung twice.${peal.total === times(peal.changing) ? ` It has all ${say(peal.total)} orders of ${peal.changing} bells, once each.` : ''}` : c.twice ? 'Some rows come more than once in this one. That isn’t true ringing, but the method can’t get home without it.' : ''); $('scorelink').hidden = !peal.source; $('scorelink').href = peal.source || '#'; $('scorelink').textContent = peal.source.includes('cccbr') ? 'See it on the Central Council’s site' : 'See it in the Composition Library'; $('keyplain').textContent = `Plain ${unit}`; $('keybig').hidden = !tally('x'); $('keycalls').hidden = !n;
    $('pages').textContent = say(pages()); $('boardmethod').textContent = curl(peal.methodName); $('boardlength').textContent = `${say(peal.total)} changes on ${on}`; $('boardby').textContent = c.by ? `Composed by ${c.by}` : c.found ? 'Worked out by this page' : c.source ? 'From the Composition Library' : 'A plain course, with no calls';
    describe(); if (size) { layout(); ruleSheet(); weave(); drawLeads(); showPicks(); } changed();
  };
  $('choice').addEventListener('change', ev => { const { name: group, value } = ev.target; if (group === 'stage') alter({ stage: +value }); else if (group === 'covers') alter({ covers: +value }); else if (group === 'ring') alter({ ring: value }); else if (group === 'method') alter({ title: value }); else if (group === 'what') alter({ what: value }); else return; const f = document.querySelector(`[name=${group}]:checked`); if (group !== 'method') f?.focus({ preventScroll: true }); });
  $('find').addEventListener('input', () => { shown = 40; showMethods(); }); $('more').onclick = () => { shown += 120; showMethods(); };
  const leadCount = () => Math.ceil((peal.total - peal.offset) / (peal.six ? 6 : peal.lead)), leadSize = () => peal.six ? 6 : peal.lead, leadStart = k => k * leadSize() + (peal.six ? 2 : 0);
  let grid = null; const drawLeads = () => {
    const c = $('leads'), W = c.clientWidth, n = leadCount(), per = n > 400 ? 44 : 22, cell = W / per, H = Math.ceil(n / per) * Math.min(cell, 34), dpr = Math.min(2, devicePixelRatio || 1), h = Math.min(cell, 34), g = c.getContext('2d');
    c.style.height = H + 'px'; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); grid = { per, cell, h, n }; const now = leadNow = Math.max(0, Math.floor((Math.max(0, rowNow(elapsed())) - leadStart(0)) / leadSize()));
    g.font = `${Math.min(20, h * .62)}px Cabin, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const calls = peal.calls.padEnd(n, 'p');
    for (let k = 0; k < n; k++) { const x = (k % per) * cell, y = Math.floor(k / per) * h, q = calls[k], done = k < now; g.globalAlpha = done || k === now ? 1 : q === 'p' ? .6 : .72; g.fillStyle = INKS[q]; if (q === 'p' && done) g.fillStyle = '#c9a868'; g.fillRect(x + 1, y + 1, cell - 2, h - 2); if (q !== 'p' && h > 13) { g.fillStyle = '#17183b'; g.fillText({ b: '–', s: 's', x: 'x' }[q], x + cell / 2, y + h / 2); } if (k === now && phase(elapsed()) === 'changes') { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.strokeRect(x + 1.5, y + 1.5, cell - 3, h - 3); } }
    g.globalAlpha = 1;
  };
  let leadNow = -1; $('leads').addEventListener('click', ev => { const b = $('leads').getBoundingClientRect(), k = Math.floor((ev.clientY - b.top) / grid.h) * grid.per + Math.floor((ev.clientX - b.left) / grid.cell); if (k < grid.n) goRow(leadStart(k) + 1); });

  /* --- the band --- */
  const DIALS = [['spread', v => `${v} thousandths of a second`], ['habit', v => v ? `up to ${v} thousandths of a second` : 'not at all'], ['sway', v => v ? `up to ${v}%` : 'not at all'], ['pace', () => `${span(band.ends)}`]], KEY = { pace: 'row' };
  const describe = () => {
    $('pace').min = (Band.rowFor(N) * .8).toFixed(2); $('pace').max = (Band.rowFor(N) * 1.23).toFixed(2);
    for (const [id, f] of DIALS) { const v = wants[KEY[id] || id]; $(id).value = v; $(id + 'say').textContent = f(v); $(id).setAttribute('aria-valuetext', f(v)); }
    $('pacenote').textContent = `How long all of it takes, at ${(wants.row).toFixed(2)} seconds a row. ${N > 9 ? `In my recording from Great St Mary’s, on ten bells, it was ${Band.USUAL.row}.` : N === 8 ? 'Great St Mary’s own band took 2.11 on eight in January 2026.' : `I start ${N} bells at ${Band.rowFor(N)}, a guess from how fast this band rang eight and ten.`}`;
    for (const s of document.querySelectorAll('[data-rows]')) s.textContent = span(s.dataset.rows * wants.row * 1000);
    $('pagesay').textContent = `Every row is worked out already, so you can see the ones still waiting, in pale figures. Each is inked in as it’s rung. A ${pages() > 1 ? 'page takes' : 'touch this short takes'} about ${Math.round(Math.min(pageSize(), peal.total) * wants.row / 60)} minutes. Tap any row to go to it.`;
  };
  const saveBand = () => keep.set('band4', JSON.stringify({ ...wants, row: wants.row * Band.rowFor(12) / Band.rowFor(N) }));       // kept as if for twelve
  const reband = () => {                                                                          // same place in the peal, new band
    const { i, blow } = band.at(elapsed()), k = Math.min(Math.max(i, band.FIRST), band.LAST), early = elapsed() < band.begins; band = Band.make(peal, wants);
    saveBand(); describe(); visit(early ? opening() : band.place(k, Math.min(blow, N + .5)));
  };
  for (const [id] of DIALS) $(id).addEventListener('input', () => { wants[KEY[id] || id] = +$(id).value; reband(); });
  $('newband').onclick = () => { wants.band = 1 + Math.floor(Math.random() * 9999); reband(); }; $('usual').onclick = () => { wants = { ...Band.USUAL, row: Band.rowFor(N) }; reband(); };
  const weigh = v => { $('weight').value = v; $('weightsay').textContent = v > 0 ? `${v} decibels heavier` : v < 0 ? `${-v} decibels lighter` : 'as they are'; Sound.weigh(v); };
  $('weight').addEventListener('input', () => { weigh(+$('weight').value); keep.set('weight3', $('weight').value); }); weigh(+keep.get('weight3', 0));
  let struck = null; const showStriking = e => {
    const i = Math.min(rowNow(e), band.LAST), key = [i, wants.spread, wants.habit, wants.band, wants.sway, wants.row, peal.total, peal.methodName, peal.set.id].join(); if (key === struck) return; struck = key;
    const c = $('striking'), W = c.clientWidth, H = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'); if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = H * dpr; } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const top = 14, foot = H - 34, mid = (top + foot) / 2, left = 46, most = Math.max(40, Math.ceil(wants.spread * 3 / 20) * 20), Y = v => mid + v / most * (foot - top) / 2, wide = (W - left - 6) / N, X = b => left + (b - .5) * wide;
    g.font = '16px Cabin, system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'right'; g.strokeStyle = '#f0d79c'; g.fillStyle = '#f0d79c'; g.lineWidth = 1;
    for (const v of [-most, -most / 2, 0, most / 2, most]) { g.globalAlpha = v ? .22 : .8; g.beginPath(); g.moveTo(left, Y(v)); g.lineTo(W, Y(v)); g.stroke(); g.globalAlpha = .86; g.fillText(v ? Math.abs(v) : 'right', left - 8, Y(v)); }
    const lately = band.mark(i - 40, i - 1), whole = band.mark(1, peal.total); $('marks').textContent = `${i > band.FIRST + 1 ? `Last ${lately.rows} rows: ${Math.round(lately.score)} out of 100. ` : ''}Whole peal: ${Math.round(whole.score)}. Each blow is ${Math.round(whole.place)} ms from its place, and each gap ${Math.round(whole.gap)} ms from even.`;
    g.textAlign = 'center';
    for (let b = 1; b <= N; b++) {
      g.fillStyle = b === 1 ? '#ff9079' : b === followed ? '#8fc6ff' : '#f0d79c';
      for (let k = Math.max(band.FIRST, i - 40); k < i; k++) { g.globalAlpha = .25 + .65 * (1 - (i - k) / 41); g.beginPath(); g.arc(X(b) + ((k * 7) % 11 - 5) / 11 * wide * .6, Y(band.error(k, b)), 2.4, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.fillRect(X(b) - wide * .38, Y(band.habit[b]) - 1.5, wide * .76, 3); g.font = '18px Cabin, system-ui, sans-serif'; g.fillText(name(b), X(b), H - 13);
    }
  };

  /* --- a row of your own --- */
  const picks = [], NAMED = n => { const o = Peal.rounds(n), odd = o.filter(b => b % 2), down = [...odd].reverse(), even = o.filter(b => b % 2 === 0), h = Math.ceil(n / 2); return { queens: [...odd, ...even], kings: [...down, ...even], tittums: o.slice(0, h).flatMap(b => b + h <= n ? [b, b + h] : [b]), back: Peal.rounds(n).reverse() }; };
  let taps = [], slots = [], mine = -1; const setBells = () => {
  $('taps').innerHTML = Array.from({ length: N }, (_, k) => `<button type="button" data-bell="${k + 1}" aria-label="Bell ${k + 1}"><svg viewBox="0 0 60 64" aria-hidden="true"><circle class="tongue" cx="30" cy="57" r="5"/><path d="M25 3h10v4c7 1 9 6 10 14 1 13 4 20 12 28v6H3v-6c8-8 11-15 12-28 1-8 3-13 10-14z"/><path class="rim" d="M7.500 49.500h45"/></svg><b>${name(k + 1)}</b></button>`).join('');
  $('slots').innerHTML = Array.from({ length: N }, () => '<li></li>').join('');
  for (const id of ['taps', 'slots']) { $(id).style.setProperty('--n', N); $(id).style.setProperty('--few', Math.min(6, N)); } taps = [...$('taps').children]; slots = [...$('slots').children]; picks.length = 0;
  $('tapsay').textContent = `Tap all ${N} bells, once each, to find a row in this ${noun()}.${N > 9 ? ` ${['', '', 'Bell ten is written 0', 'Bells ten and eleven are written 0 and E', 'Bells ten, eleven and twelve are written 0, E and T'][N - 8]}.` : ''}${peal.covers ? ` ${peal.covers > 1 ? `The last ${peal.covers} bells cover, so they come` : `Bell ${name(N)} covers, so it comes`} last.` : ''}`;
  $('bells').querySelectorAll('label').forEach(l => l.remove()); $('bells').insertAdjacentHTML('beforeend', Array.from({ length: N - 1 }, (_, k) => `<label><input type="radio" name="follow" id="follow${k + 2}" value="${k + 2}"${k + 2 === followed ? ' checked' : ''}><span>${name(k + 2)}</span></label>`).join(''));
  };
  const showPicks = () => {
    taps.forEach(b => { b.disabled = picks.includes(+b.dataset.bell); }); slots.forEach((s, k) => { s.textContent = picks[k] ? name(picks[k]) : ''; });
    $('undo').disabled = !picks.length; const done = picks.length === N; $('answer').hidden = !done; $('ask').hidden = done;
    if (!done) { $('ask').textContent = picks.length ? `${N - picks.length} to go.` : 'Tap the first bell.'; mine = -1; return; }
    const rounds = picks.every((b, k) => b === k + 1); mine = rounds ? peal.total : peal.indexOf(picks); $('goto').hidden = mine < 0;
    $('verb').textContent = rounds ? 'That’s rounds. It comes up once, to finish.' : mine < 0 ? `That row isn’t in this ${noun()}.` : 'Yes. It comes up once, at'; $('day').textContent = mine < 0 ? '' : `Change ${say(mine)}`;
    $('hour').textContent = ''; $('where').textContent = mine < 0 ? peal.covers && picks.some((b, k) => k >= peal.changing && b !== k + 1) ? 'A covering bell never leaves its place at the back.' : `Only about one row in ${say(+(times(peal.changing) / peal.total).toPrecision(2))} is. Another composition might have it.` : `${span(band.place(mine, 0))} in, on page ${say(Math.floor(mine / pageSize()) + 1)}.`;
  };
  const setPicks = r => { picks.splice(0, N, ...r); showPicks(); };
  $('taps').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return; picks.push(+b.dataset.bell); Sound.ring(peal.ring[+b.dataset.bell - 1]); showPicks(); if (picks.length === N && mine >= 0) $('goto').focus({ preventScroll: true }); });
  $('undo').onclick = () => { picks.pop(); showPicks(); }; $('clear').onclick = () => setPicks([]);
  $('named').addEventListener('click', ev => { const n = ev.target.dataset.row; if (n) setPicks(NAMED(peal.changing)[n] ? [...NAMED(peal.changing)[n], ...Peal.rounds(N).slice(peal.changing)] : Array.from(peal.rowAt(1 + Math.floor(Math.random() * (peal.total - 1))))); });
  const toTop = () => hero.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
  $('ringit').onclick = () => { listen(true); toTop(); };
  $('goto').onclick = () => { if (mine < 0) return; goRow(mine - 2); listen(true); toTop(); };

  /* --- a link to this ringing: which peal, when its changes began, and which band --- */
  const link = () => `${location.href.split('#')[0]}#${new URLSearchParams({ ring: pick.ring, covers: pick.covers, method: pick.title, what: pick.what, ...(peal.found && { calls: peal.calls, rows: peal.total }), at: Math.round((run.on ? real() - elapsed() : real() + PAUSE + 6e4) / 100), band: [wants.row.toFixed(3), wants.spread, wants.habit, wants.sway, wants.band].join('_') })}`;
  $('share').onclick = async () => { const url = link(); $('sharesay').textContent = run.on ? 'Copied. It works until this comes round.' : 'Copied. The ringing in the link starts in a minute.'; try { await navigator.clipboard.writeText(url); } catch { $('sharesay').textContent = url; } };
  const fromLink = () => {
    const old = location.hash.match(/^#([a-z]+\d+)(?:@|$)/), was = old && Peal.COMPOSITIONS.find(c => c.id === old[1]); if (was) { const title = Peal.METHODS[was.method].name; alter({ stage: Library.get(title).stage, title, what: was.id }); return true; }   // links from before there was a choice of bells
    const q = new URLSearchParams(location.hash.slice(1)), title = q.get('method'), lib = title && Library.get(title); if (!lib) return false;
    const v = (q.get('band') || '').split('_').map(Number), fit = (x, [a, z], d) => Number.isFinite(x) && x !== 0 ? Math.min(z, Math.max(a, x)) : x === 0 ? Math.max(a, 0) : d, U = Band.USUAL, L = Band.LIMITS, covers = Math.min(3, Math.max(0, +q.get('covers') | 0));
    alter({ stage: lib.stage, covers, ring: q.get('ring') || '', title, what: q.get('what') || '' });
    if (v.length === 5) { wants = { row: fit(v[0], L.row, Band.rowFor(N)), spread: fit(v[1], L.spread, U.spread), habit: fit(v[2], L.habit, U.habit), sway: fit(v[3], L.sway, U.sway), band: Math.min(9999, Math.max(1, Math.floor(v[4]) || 1)) }; }
    const calls = q.get('calls'), rows = +q.get('rows'); if (calls && /^[pbs]{1,1400}$/.test(calls) && rows > 0 && rows <= 6000) { const m = Peal.method(title, lib.pn); if ([...calls].every(c => c === 'p' || m.calls[c])) choose({ method: m, calls, length: rows, covers, found: true, what: pick.what }, pick.ring); }
    else choose(pieces(pick.title, covers).find(c => c.what === pick.what), pick.ring);
    const at = +q.get('at'); if (!(at > 0)) return true; const e = real() - at * 100; if (e >= band.stands) { run.from = opening(); changed(); return true; }
    run.on = true; run.from = Math.max(e, -36e5); run.since = real(); changed(); return true;
  };
  addEventListener('hashchange', () => { fromLink(); });

  /* --- the method, drawn --- */
  const explain = () => {
    const m = peal.plain, S = m.stage, T = peal.methodName, row = m.lead.length, whole = say(m.six ? 12 * S : row * m.leads), home = m.leads === 1 ? `After ${row} rows everyone is back where they started.` : `After ${say(m.leads)} of those leads, or ${whole} rows, everyone is back where they started.`, cover = peal.covers ? ` The ${peal.covers > 1 ? `heaviest ${peal.covers} bells ring` : 'heaviest bell rings'} last in every row and never ${peal.covers > 1 ? 'move' : 'moves'}.` : '';
    if (m.six) return `Stedman is different: no bell has a path to itself. The front three ring all six of their orders, then one goes out to the back and another comes in${S > 3 ? ', while the rest dodge in pairs' : ''}.${cover} After ${2 * S} sixes, or ${whole} rows, they’re all home.`;
    if (/^Plain Bob/.test(T)) return `Plain Bob is the oldest and simplest of these. The lightest bell walks straight out to the back and home again in ${row} rows. So do all the others, except for a sidestep each time the lightest bell leads.${cover} After ${m.leads} leads, or ${whole} rows, they’re all home.`;
    if (/^Grandsire/.test(T)) return `In Grandsire two bells, the lightest and one other, walk straight out to the back and home again in ${row} rows, one just behind the other. The rest do the same but for a sidestep as those two lead.${cover} ${home}`;
    const kind = (T.match(/(Treble Bob|Treble Place|Surprise|Delight|Alliance)/) || [])[1];
    if (/Little/.test(T)) return `In a Little method the lightest bell only goes part of the way to the back before it turns for home, ${row} rows in all, and the others work around it.${cover} ${home}`;
    if (kind === 'Alliance') return `In an Alliance method the lightest bell zigzags for some of its way to the back and home, and walks straight through the rest. This one takes ${row} rows to a lead.${cover} ${home}`;
    if (kind === 'Treble Place') return `In a Treble Place method the lightest bell goes out to the back and home by a path of its own, stopping on the way, ${row} rows in all, and the others work around it.${cover} ${home}`;
    if (kind) return `In a ${kind} method the lightest bell zigzags its way to the back of the row and home again, ${row} rows in all, and the others work around it.${cover} ${home}`;
    if (m.hunts) return `The lightest bell keeps to one simple path, ${row} rows out and home, and the others work around it.${cover} ${home}`;
    return `This is a principle: no bell has a special path, and they all do the same work in turn. It repeats every ${row} rows.${cover} ${home}`;
  };
  const weave = () => {
    const six = peal.six, m = peal.plain, full = six ? 12 * m.stage : m.lead.length * m.leads, whole = Math.min(full, 700);
    $('methodhead').textContent = `How ${curl(peal.methodName.replace(/ \S+$/, ''))} goes`; $('methodsay').textContent = explain(); $('leadname').textContent = six ? 'Two sixes' : 'One lead'; $('leadsize').textContent = `${peal.lead} rows`; $('coursesize').textContent = `${whole < full ? `${say(whole)} of its ${say(full)}` : say(full)} rows`;
    const plain = Peal.build({ method: m, covers: peal.covers, calls: 'p'.repeat(six ? 2 * m.stage + 1 : m.leads), length: full + (six ? 3 : 0) }), from = six ? 3 : 0;
    for (const c of document.querySelectorAll('canvas[data-weave]')) {
      const W = c.clientWidth, H = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'), rows = c.dataset.weave === 'lead' ? peal.lead : whole, one = c.dataset.weave === 'lead'; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const m = 7, X = r => m + r / rows * (W - 2 * m), Y = p => m + p / (N - 1) * (H - 2 * m), order = Array.from({ length: N }, (_, k) => N - k).filter(b => b !== 1 && b !== followed).concat(followed, 1);
      for (const b of one ? order : [followed, 1]) { g.strokeStyle = b === 1 ? '#ff9079' : b === followed ? '#8fc6ff' : '#f0d79c'; g.globalAlpha = b === 1 || b === followed ? 1 : .34; g.lineWidth = one ? (b === 1 || b === followed ? 3 : 1.6) : 1.7; g.lineJoin = 'round'; g.beginPath(); for (let r = 0; r <= rows; r++) { const x = X(r), y = Y(plain.rowAt(r + from).indexOf(b)); r ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
      g.globalAlpha = 1;
    }
  };

  /* --- the words --- */
  let lastPhase = '';
  const near = i => { for (const d of [2, 1, 0, -1]) if (peal.called.has(i + d)) return CALL[peal.called.get(i + d)]; return ''; };   // called just before it happens
  const tell = e => {
    const ph = phase(e), key = [ph, run.on, Sound.on, Sound.ready, Sound.failed, peal.total, peal.methodName, peal.set.id].join(), i = rowNow(e);
    if (ph === 'stood' && run.on) { run.on = false; run.from = band.stands; Sound.stop(); lastPhase = ''; }
    if (key !== lastPhase) {
      lastPhase = key; const fresh = e <= band.begins;
      $('lede').textContent = `${say(peal.total)} changes of ${peal.methodName}${peal.by ? `, composed by ${peal.by}` : ''}, on ${onBells()} of the bells of Great St Mary’s, Cambridge.`;
      $('listen').textContent = run.on && Sound.on ? 'Stand' : run.on ? 'Listen' : ph === 'stood' ? 'Ring it again' : fresh ? `Ring this ${noun()}` : 'Carry on ringing'; $('back').hidden = fresh || ph === 'stood';
      const began = new Date(real() - (run.on || !fresh ? e : -PAUSE)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
      $('boardwhen').innerHTML = `Great St Mary’s, Cambridge<br>${began}`;
    }
    $('wait').textContent = Sound.failed ? 'The sound of the bells didn’t load, so this is silent. Press Listen to try again.' : ph === 'before' ? (run.on && e < band.begins - 2 * PAUSE ? `It starts in ${stamp(band.begins - e)}.` : `It takes ${span(band.ends)}.`) : ph === 'stood' ? 'That’s all. Stand.' : run.on ? `It comes round at ${clockOf(real() + band.ends - e)}, in ${span(band.ends - e)}.` : `Stood ${span(Math.max(0, e))} in, with ${span(band.ends - e)} to go.`;
    $('when').textContent = stamp(e); $('hms').textContent = ph === 'changes' ? (v => v ? `Pace ${v > 0 ? '+' : '−'}${Math.abs(v)}%` : 'Average pace')(-Math.round(100 * band.pace(i))) : `into the ${noun()}`;
    const call = ph === 'changes' && run.on ? near(i) : ''; $('change').className = call ? 'call' : '';
    $('change').textContent = call ? call + '!' : ph === 'before' ? 'Look to' : ph === 'rounds' ? 'Rounds' : ph === 'changes' ? `Change ${say(Math.max(1, i))}` : 'That’s all'; $('of').textContent = ph === 'before' ? 'is the call before they start' : ph === 'rounds' ? 'until the call of “Go”' : ph === 'changes' ? `of ${say(peal.total)}` : 'is the call when it comes round';
  };

  /* --- controls --- */
  const heard = () => { lastPhase = ''; tell(elapsed()); };
  const go = () => { if (phase(run.from) === 'stood') run.from = opening(); if (!run.on) { run.on = true; run.since = real(); } changed(); };
  const listen = want => {
    if (want) { if (!run.on && Sound.ready) go(); if (!Sound.on) { if (!Sound.ready) $('listen').textContent = 'Fetching the bells…'; Sound.start(() => { if (!run.on) go(); heard(); }); } }
    else { run.from = elapsed(); run.on = false; Sound.stop(); keep.set('at', run.from); changed(); }
  };
  for (const id of ['listen', 'ringit']) for (const how of ['pointerenter', 'focus']) $(id).addEventListener(how, Sound.warm, { once: true });      // a head start
  $('listen').onclick = () => listen(!(run.on && Sound.on)); $('back').onclick = () => visit(opening());
  $('other').onclick = () => $('peals').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
  $('jumps').addEventListener('click', ev => { const j = ev.target.dataset.jump; if (!j) return; const i = rowNow(elapsed()); if (j === 'start') visit(opening()); else goRow(j === 'half' ? Math.floor(peal.total / 2) : j === 'end' ? peal.total - Math.round(60 / wants.row) : ((peal.marks.find(m => m.row > i + 5) || peal.marks[0] || { row: 5 }).row - 5)); });
  $('prev').onclick = () => goRow(Math.max(0, P.page - 1) * pageSize() + 1); $('next').onclick = () => goRow((P.page + 1) * pageSize());
  const follow = b => { followed = b; if (N === 12) keep.set('follow', b); for (const r of $('bells').querySelectorAll('input')) r.checked = +r.value === b; shownRow = null; told = -1; struck = null; if (P) { P.page = -1; weave(); } };
  $('bells').addEventListener('change', ev => follow(+ev.target.value));
  for (const r of document.querySelectorAll('[name=stand]')) { r.checked = r.value === keep.get('place', 'belfry'); r.addEventListener('change', () => { keep.set('place', r.value); Sound.stand(r.value); }); } Sound.stand(keep.get('place', 'belfry'));
  works.addEventListener('click', ev => {
    const o = works.getBoundingClientRect(), x = (ev.clientX - o.left + size.x - size.cx) / size.s, y = (ev.clientY - o.top + size.y - size.gy) / size.s; let best = 0, near = 7;                    // a bell, or its rope
    Scene.BELLS.forEach((q, k) => { const d = Math.min(Math.hypot(q.x - x, q.y - y) - q.r, y > -200 && y < 0 ? Math.abs(q.x - x) - 4 : 1e9); if (d < near) { near = d; best = k + 1; } });
    if (!best) return; const b = peal.ring.findIndex((_, j) => spot(j + 1) === best) + 1; if (b > 1) follow(b); Sound.ring(Scene.HANG[best - 1]);
  });
  for (const r of document.querySelectorAll('[name=light]')) { r.checked = r.value === daylight; r.addEventListener('change', () => { daylight = r.value; keep.set('light', daylight); relight(); }); }
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText($('code').textContent); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Select it below to copy'; } };

  /* --- keep it all moving --- */
  const seen = {}; const watch = new IntersectionObserver(es => es.forEach(e => { seen[e.target.id] = e.isIntersecting; }), { rootMargin: '80px' }); for (const id of ['hero', 'rows', 'peals', 'people']) watch.observe($(id));
  let slow = 0, fresh = true, drawn = 0;
  function changed(quiet) { inked = quiet ? inked : -1; shownRow = null; told = -1; lastPhase = ''; slow = 0; struck = null; leadNow = -1; fresh = true; if (!quiet) Sound.jumped(); }
  const frame = () => {
    requestAnimationFrame(frame); const beat = performance.now(); if (beat - drawn < 11) return; drawn = beat; const e = elapsed();   // sixty times a second is plenty
    if (seen.hero) { relight(); Scene.works(works.getContext('2d'), pose(e)); }
    if (seen.rows || seen.hero || fresh) { showRow(e); showRoll(e); } if (seen.rows || fresh) showSheet(e); if (seen.people || fresh) showStriking(e);
    if ((seen.peals || fresh) && Math.max(0, Math.floor((Math.max(0, rowNow(e)) - leadStart(0)) / leadSize())) !== leadNow) drawLeads(); fresh = false;
    if (beat - slow > 200) { slow = beat; tell(e); }
  };
  const fit = () => { layout(); ruleSheet(); weave(); drawLeads(); shownRow = null; struck = null; slow = 0; fresh = true; };
  setInterval(() => { resync(); if (run.on) { keep.set('at', elapsed()); if (document.hidden) tell(elapsed()); } }, 5000);
  document.addEventListener('visibilitychange', () => { resync(); inked = -1; if (Sound.on && !document.hidden) Sound.context.resume(); });
  Sound.clock(() => run.on ? elapsed() : null, () => band);
  Library.open().then(() => {
  $('count').textContent = say(Library.size);
  if (!fromLink()) { const at = parseFloat(keep.get('at', 'NaN')); let was = {}; try { was = JSON.parse(keep.get('pick', '{}')) || {}; } catch { /* start afresh */ } alter(was.title ? was : { stage: 12, covers: 0, title: 'Yorkshire Surprise Maximus', what: 'yorkshire5042' }); if (at > 0 && at < band.ends) run.from = at; }
  let lastW = 0; new ResizeObserver(() => { if (Math.abs(innerWidth - lastW) > 1) { lastW = innerWidth; fit(); } }).observe(document.body);
  let tall = 0; new ResizeObserver(() => { if (size && Math.abs(words.offsetHeight - tall) > 4) { tall = words.offsetHeight; layout(); slow = 0; } }).observe(words);
  new MutationObserver(() => { ruleSheet(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => ruleSheet());
  showPicks(); tell(elapsed()); fit(); requestAnimationFrame(frame); document.fonts?.ready.then(fit);
  window.LongPeal = { visit, goRow, choose, alter, pick, elapsed, Library, Find, Peal, Band, get peal() { return peal; }, get band() { return band; } };     // for the curious
  });
}
