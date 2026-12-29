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
  let wants = { ...Band.USUAL }; try { Object.assign(wants, JSON.parse(keep.get('band', '{}'))); } catch { /* start afresh */ }
  if (!/^[0-8]{12}$/.test(wants.ringers)) wants = { ...Band.USUAL };
  let peal = null, band = null, N = 12; const usualRow = () => Band.rowFor(N, peal.ring[N - 1]);
  const spot = b => Scene.HANG.indexOf(peal.ring[b - 1]) + 1;                                     // where a bell hangs in the picture, the 6 flat between the 6 and the 7
  const scaleSay = () => { const s = peal.set.scale; if (!s) return ''; const names = s.names.map(q => `${q.name} in ${/^(Arab|United)/.test(q.place) ? 'the ' : ''}${q.place}`); return ` That’s ${s.notes === 8 ? 'an' : 'a'} ${COUNT[s.notes].toLowerCase()}-note scale on ${Peal.noteOf(peal.ring.at(-1))}, called ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}.`; };
  const onBells = () => peal.set.id === 'all12' ? 'all twelve' : `${peal.set.picked ? 'a' : 'the'} ${peal.set.title.toLowerCase()}`;
  const noun = () => peal.extent ? 'extent' : peal.total >= 5000 ? 'peal' : peal.total >= 1250 ? 'quarter peal' : 'touch', times = n => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; };
  const run = { on: false, from: 0, since: 0 }, PAUSE = 1500;                                     // a breath before the first blow
  const elapsed = () => run.on ? run.from + real() - run.since : run.from;                        // 0 is the moment the changes begin
  const opening = () => band.begins - PAUSE;
  const phase = e => e < band.begins ? 'before' : e < 0 ? 'rounds' : e <= band.ends + 200 ? 'changes' : e < band.stands ? 'after' : 'stood';
  const visit = (e, quiet) => { run.from = Math.min(Math.max(e, opening()), band.stands); run.since = real(); changed(quiet); };
  const rowNow = e => Math.min(Math.max(band.at(e).i, band.FIRST), band.LAST);

  const fTime = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
  const fDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), clockOf = t => fTime.format(t).replace(/^0:/, '12:') + (t - real() > 72e6 ? ` on ${fDay.format(t)}` : '');
  const span = ms => { if (ms < 57e3) { const n = Math.max(0, Math.round(ms / 1000)); return `${n} second${n === 1 ? '' : 's'}`; } const some = (n, w) => n ? `${say(n)} ${w}${n > 1 ? 's' : ''}` : ''; if (ms >= 1728e5) { const H = Math.round(ms / 36e5), d = Math.floor(H / 24), y = Math.floor(d / 365.25); return (y ? [some(y, 'year'), some(Math.floor(d - y * 365.25), 'day')] : [some(d, 'day'), some(H % 24, 'hour')]).filter(Boolean).join(' '); } const m = Math.max(0, Math.round(ms / 6e4)), h = Math.floor(m / 60), q = m % 60; return [h && `${h} hour${h > 1 ? 's' : ''}`, (q || !h) && `${q} minute${q === 1 ? '' : 's'}`].filter(Boolean).join(' '); };
  const stamp = ms => { const s = Math.max(0, Math.floor(ms / 1000)), p = n => String(n).padStart(2, '0'); if (s >= 172800) return `${say(Math.floor(s / 86400))} days ${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };

  /* --- music mode: you sit down and just listen. Nothing on the page moves, and the page only wakes when the sound does, every five minutes --- */
  let music = keep.get('music', '') === 'on', looping = 0, ticking = 0; const calm = () => still.matches || music;

  /* --- the picture --- */
  const hero = $('hero'), land = $('land'), works = $('works'), banner = $('flag'), words = $('words');
  let size = null, followed = +keep.get('follow', 12), lightKey = '', signs = [], daylight = keep.get('light', 'now'), stand = keep.get('place', 'belfry');
  const TALL = 742 + Scene.WALL;                              // from the ground to the top of the flagpole
  const TAGS = { belfry: [[-190, -318], [-190, -318]], stairs: [[290, -212], [272, -212]], outside: [[352, 30], [290, -58]] };       // where each place's name hangs: across and up, on a wide screen and on a narrow one
  const layout = () => {                                      // everything in the picture, for the place you're standing
    const W = hero.clientWidth, wide = W >= 1000, view = innerHeight - $('strip').offsetHeight, f = Math.round(Math.max(8, Math.min(16, W * .012))); let H, gy, s, cx, roof;
    hero.classList.toggle('wide', wide); words.style.top = f + (wide ? 0 : 16) + 'px';
    if (wide) { H = Math.max(620, words.offsetHeight + 2 * f + 144, Math.min(980, view)); gy = H - f - 64; s = Math.min(1.12, (gy - f - 8) / TALL); const left = f + W * .03, w = words.offsetWidth; words.style.left = left + 'px'; cx = Math.max(W * .57, left + w + 34 + 322 * s); words.style.top = Math.round(f + Math.max(24, (gy - 150 - f - words.offsetHeight) * .45)) + 'px'; roof = f; }
    else { words.style.left = ''; roof = words.offsetTop + words.offsetHeight; s = Math.min((W - 2 * f - 4) / 644, Math.max(420, innerHeight * .7) / TALL, 1); H = Math.round(roof + TALL * s + 22 + 106 + f); gy = H - f - 106; cx = W / 2; }
    const shot = Scene.spot(), afar = !shot[stand];                          // from the fen or the hills the tower is small, and stands on the horizon
    if (afar) { s *= wide ? .3 : .36; gy = Math.round(wide ? H * .6 : roof + (H - roof) * .52); }
    const tab = { x: (wide ? words.offsetLeft : Math.round((W - words.offsetWidth) / 2)), y: words.offsetTop, w: words.offsetWidth, h: words.offsetHeight };
    hero.style.height = H + 'px'; $('light').style.bottom = f + 1 + 'px';
    const dpr = Math.min(2, devicePixelRatio || 1); land.width = W * dpr; land.height = H * dpr; land.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    const x = Math.floor(cx - 232 * s), y = Math.floor(gy - (562 + Scene.WALL) * s), w = Math.ceil(464 * s), h = Math.ceil((562 + Scene.WALL) * s);                    // the moving layer only covers the inside of the tower
    works.width = w * dpr; works.height = h * dpr; works.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; works.getContext('2d').setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
    const fx = Math.floor(cx - 104 * s), fy = Math.floor(gy - TALL * s), fw = Math.ceil(208 * s), fh = Math.ceil(134 * s);                                                       // and the flag has a small one round its pole
    banner.width = fw * dpr; banner.height = fh * dpr; banner.style.cssText = `left:${fx}px;top:${fy}px;width:${fw}px;height:${fh}px`; banner.getContext('2d').setTransform(dpr, 0, 0, dpr, -fx * dpr, -fy * dpr);
    size = { W, H, cx, gy, s, wide, roof: wide ? roof : roof - 20, edge: f, x, y, tab, stand, sits: music }; Scene.size(size); Scene.label(signs); lightKey = '';
    hero.classList.toggle('afar', afar); for (const l of $('stand').querySelectorAll('label')) { const at = !afar && TAGS[l.control.value]?.[wide ? 0 : 1]; if (at) { l.style.setProperty('--x', Math.min(W - f - 6 - l.offsetWidth / 2, cx + at[0] * s) + 'px'); l.style.setProperty('--y', gy + at[1] * s + 'px'); } else l.removeAttribute('style'); }
  };
  // the light is the real one, for this minute in Cambridge, unless another time of day has been picked
  const momentOf = now => {
    if (daylight === 'now') return now;
    const noon = Math.floor(now / 864e5) * 864e5 + 432e5, find = (from, to, ok) => { for (let t = from; t < to; t += 3e5) if (ok(Sky.sunAt(t))) return t; return to; }, { W, cx, s, tab, wide, edge } = size, wall = 314 * s;
    if (daylight === 'morning') { const az = wide ? Scene.azimuthAt((tab.x + tab.w + cx - wall) / 2) : -62; return find(noon - 8 * 36e5, noon, q => q.alt > 3 && q.az > az); }           // when the sun stands in the gap beside the tower
    if (daylight === 'afternoon') { const az = wide ? Scene.azimuthAt((cx + wall + W - edge) / 2 - 20) : 50; let t = find(noon, noon + 9 * 36e5, q => q.az > az || q.alt < 5); return t; }
    const set = find(noon, noon + 11 * 36e5, q => q.alt < -2.5); if (daylight === 'dusk') return set;
    let best = set + 3 * 36e5, clear = 0;                                                         // some time in the night when the moon stands clear of the tower and the tablet, if there is one
    for (let t = set + 54e5; t < noon + 18 * 36e5 && Sky.sunAt(t).alt < -9; t += 6e5) { const q = Sky.moonAt(t), x = wide ? [(tab.x + tab.w + cx - wall) / 2, (cx + wall + W - edge) / 2].map(p => Math.abs(q.az - Scene.azimuthAt(p))) : [Math.abs(Math.abs(q.az) - 45)], v = q.alt > 8 ? q.lit * (2 - Math.min(...x) / 12) : 0; if (v > clear) { clear = v; best = t; } }
    return best;
  };
  const relight = () => {
    if (!size) return;                                                                            // nothing's laid out yet
    const now = real(), key = [daylight, Math.floor(now / 6e4)].join(); if (key === lightKey) return; lightKey = key;
    const t = momentOf(now), light = Scene.lightAt(Sky.sunAt(t), Sky.moonAt(t), t), g = land.getContext('2d');
    const ground = Scene.land(g, t, light); $('light').style.color = Scene.lum(ground) > .19 ? '#14180f' : '#f7dfa3';
    Board.frame(g, 0, 0, size.W, size.H, size.edge);
  };
  const blows = (b, i) => { const out = []; for (let k = Math.max(band.FIRST, i - 2); k <= Math.min(band.LAST, i + 2); k++) out.push({ at: band.strike(k, band.rowAt(k).indexOf(b)), hand: band.hand(k) }); return out; };
  // the bells swing full circle, mouth up to mouth up, and speak just after the bottom
  const REST = .4, swingTongue = (q, e) => { const u = Math.min(1, Math.max(0, (e - q.at) / 260 + 1)); return (q.hand ? 1 : -1) * REST * (u * u * (3 - 2 * u) * 2 - 1); };
  // A secret. Ringing the 15,840 of Kent Treble Bob Major, and nothing else, starts you off out on the fen, with no light showing in the bell chamber. Go up there and the light comes on. It adds a line to the history too
  let entered = -1e9, cameFrom = null; const grim = () => peal?.id === 'kent15840';
  const lamp = () => {                                                                           // it catches at the second try, and only then can you see who's there
    if (!grim()) return { dark: 0, found: 0 }; if (stand !== 'belfry') return { dark: 1, found: 0 }; const t = calm() ? 1e9 : performance.now() - entered;
    return { dark: t < 800 || t > 880 && t < 1050 ? 1 : t <= 880 ? .45 : Math.max(0, 1 - (t - 1050) / 650), found: Math.min(1, Math.max(0, (t - 1900) / 500)) };
  };
  const pose = e => {
    const turn = Array(13).fill(Math.PI), hot = Array(13).fill(0), tongue = Array(13).fill(0), idle = Array(13).fill(true), i = rowNow(e);       // a bell that isn't wanted hangs mouth down
    for (let b = 1; b <= N; b++) {
      const k = spot(b) - 1, q = blows(b, i); let last = null, next = null; for (const x of q) { if (x.at <= e) last = x; else { next = x; break; } }
      idle[k] = false; hot[k] = last && !music ? Math.exp(-(e - last.at) / 190) : 0; if (calm()) { turn[k] = 0; tongue[k] = -REST; continue; }
      turn[k] = Scene.angle(spot(b), q, e); tongue[k] = next && next.at - e < 260 ? swingTongue(next, e) : last && last.hand ? REST : -REST;
    }
    return { turn, hot, tongue, idle, follow: spot(followed), red: spot(1), ...lamp() };
  };

  /* --- ringing one bell yourself: it's left out of the band, and each pull is measured as HawkEar would hear it, like everyone else's --- */
  let own = 0; const pulls = new Map(), errorOf = (i, b) => b === own ? pulls.get(i) ?? NaN : band.error(i, b);
  const PLACES = ['the lead', '2nds', '3rds', '4ths', '5ths', '6ths', '7ths', '8ths', '9ths', '10ths', '11ths', '12ths'];
  const average = (b, s) => { if (b !== own) return band.mean[s][b]; let t = 0, n = 0; for (const [i, v] of pulls) if (band.hand(i) !== !!s) { t += v; n++; } return n ? t / n : NaN; };
  const deviation = (b, s) => { if (b !== own) return band.sd[s][b]; const mean = average(b, s); let t = 0, n = 0; for (const [i, v] of pulls) if (band.hand(i) !== !!s) { t += (v - mean) ** 2; n++; } return n > 1 ? Math.sqrt(t / n) : NaN; };
  const ropesight = e => {                                                                       // what your next blow is, and which bell to follow
    if (!own) return; let i = Math.max(band.FIRST, band.at(e).i - 1); while (i < band.LAST && (pulls.has(i) || band.place(i, placeOf(i, own)) < e - 250)) i++;
    const p = band.rowAt(i).indexOf(own), n = pulls.size;
    $('nextblow').textContent = `${band.hand(i) ? 'Handstroke' : 'Backstroke'} in ${PLACES[p]}${p ? `, following the ${name(band.rowAt(i)[p - 1])}` : ''}`;
    $('mysay').textContent = n ? `Your average is ${ms(average(own, 0))} ms at handstroke and ${ms(average(own, 1))} ms at backstroke, over ${n} blow${n > 1 ? 's' : ''}.` : 'Press the space bar, or the button, for each blow.';
  };
  const pull = when => {
    const e = elapsed() - Math.min(200, Math.max(0, performance.now() - when)), at = band.at(e).i; let best = null, far = Infinity;
    for (let i = Math.max(band.FIRST, at - 1); i <= Math.min(band.LAST, at + 1); i++) { const d = e - band.place(i, band.rowAt(i).indexOf(own)); if (Math.abs(d) < Math.abs(far)) { far = d; best = i; } }
    if (!run.on || best === null) { Sound.ring(peal.ring[own - 1]); return; }
    Sound.pull(peal.ring[own - 1], band.hand(best) ? 0 : 1); if (pulls.has(best)) return;
    const v = band.yours(best, own, far); pulls.set(best, v); $('lastblow').textContent = `${ms(v)} ms`; told = -1; struck = null; ropesight(elapsed());
  };
  const take = b => {                                                                            // take a rope, or with 0 hand it back
    own = b; pulls.clear(); Sound.mine(b); Sound.jumped(); $('own').hidden = !b; $('take').textContent = b ? `Hand the ${name(b)} back to the band` : `Ring the ${name(followed)} yourself`; $('lastblow').textContent = '–'; told = -1; struck = null; showRingers(); if (size) layout(); ropesight(elapsed());
  };
  $('take').onclick = () => { if (own) { take(0); return; } take(followed); $('take').blur(); if (!run.on || !Sound.on) listen(true); setTimeout(() => $('strip').scrollIntoView({ block: 'end', behavior: still.matches ? 'auto' : 'smooth' }), 120); };
  $('giveback').onclick = () => take(0);
  $('pull').addEventListener('pointerdown', ev => { ev.preventDefault(); pull(ev.timeStamp); });
  const typing = t => t.closest?.('input[type=search],textarea');
  addEventListener('keydown', ev => { if (!own || typing(ev.target)) return; if (ev.key === 'Escape') take(0); else if (ev.key === ' ') { ev.preventDefault(); if (!ev.repeat) pull(ev.timeStamp); } });
  addEventListener('keyup', ev => { if (own && ev.key === ' ' && !typing(ev.target)) ev.preventDefault(); });

  /* --- the roll of bells on the tablet --- */
  const ORD = n => n === 1 ? 'Treble' : n === N ? 'Tenor' : n + (n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'), roll = $('roll'); let told = -1, rollCells = [];
  const setRoll = () => { roll.style.setProperty('--n', N); roll.style.setProperty('--half', Math.ceil(N / 2)); roll.innerHTML = Array.from({ length: N }, (_, k) => `<li><b>${ORD(k + 1)}</b><i></i><i></i></li>`).join(''); rollCells = [...roll.children]; told = -1; };
  const ms = v => { v = Math.round(v); return Number.isFinite(v) ? `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}` : '–'; };          // plus is late, minus is early
  const showRoll = e => {
    const { i, blow } = band.at(e), ph = phase(e), live = ph !== 'before' && ph !== 'stood', key = live ? i * N + Math.floor(blow) : -2; if (key === told) return; told = key;
    rollCells.forEach((c, k) => { const b = k + 1; c.classList.toggle('treble', b === 1); c.classList.toggle('mine', b === followed);
      const at = live && i <= band.LAST ? band.rowAt(i).indexOf(b) <= blow ? i : i - 1 : -99;                        // the last row it has struck in, and the one before that, are one of each stroke
      for (const r of [at, at - 1]) { const cell = c.children[band.hand(r) ? 1 : 2]; cell.textContent = r < band.FIRST || Number.isNaN(errorOf(r, b)) ? '–' : ms(errorOf(r, b)) + 'ms'; cell.classList.toggle('rung', r === at && r >= band.FIRST); } });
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
        const call = peal.callAt(base + r + 1); if (call) { const [x, y] = spotOf(r, N + .1); g.fillStyle = P.c.red; g.fillText({ b: '–', s: 's', x: 'x' }[call], x, y); }
      }
      g.strokeStyle = P.c.ink; g.globalAlpha = .3; g.lineWidth = 1; g.beginPath();                  // a line under the end of each lead
      if (!peal.six && peal.lead > 2) for (let r = 0; r < count - 1; r++) if ((base + r + 1) % peal.lead === 0 && (r + 1) % DEEP) { const [x, y] = spotOf(r, 0); g.moveTo(x - P.pitch / 2, y + P.line / 2 + .5); g.lineTo(x + P.pitch * (N - .5), y + P.line / 2 + .5); }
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
  const EVER = { 8: ' Eight ringers rang the extent of Major at Loughborough in 1963, in 17 hours and 58 minutes.' };
  const curl = t => t.replace(/'/g, '’'), esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), bellName = b => b === 13 ? '6♭' : String(b), COUNT = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  const radio = (group, value, html, on, cls = '') => `<label class="${cls}"><input type="radio" name="${group}" value="${esc(String(value))}"${on ? ' checked' : ''}><span>${html}</span></label>`;
  const pick = { stage: 12, covers: 0, ring: 'all12', title: '', what: '' }; let shown = 40;
  const published = title => Peal.COMPOSITIONS.filter(c => Peal.METHODS[c.method].name === title);
  // compositions written here, one to a method: { text, bell, past }, where past is what Undo goes back to
  let written = {}; try { written = JSON.parse(keep.get('own', '{}')) || {}; } catch { /* start afresh */ }
  const methodNamed = title => Peal.method(title, Library.get(title).pn), ownOf = title => { const m = methodNamed(title), w = written[title] ||= { text: '', bell: m.stage }; w.past ||= []; if (!(w.bell > 1 && w.bell <= m.stage)) w.bell = m.stage; return w; };
  const proofs = new Map(), proofOf = title => {
    const w = ownOf(title), m = methodNamed(title), k = [title, w.bell, w.text].join('|'); if (proofs.has(k)) return proofs.get(k);
    const r = Own.read(m, w.bell, w.text), p = { ...r, ...Own.prove(m, r.calls || '', w.bell) }; if (r.bad || r.long) p.round = false; if (proofs.size > 40) proofs.clear(); proofs.set(k, p); return p;
  };
  const rungOwn = new Map(), ownPiece = title => {                                                   // what's written, once it comes round; until then, the last thing that did
    const m = methodNamed(title); if (!Own.canCall(m)) return []; const w = ownOf(title), p = proofOf(title); if (p.round) rungOwn.set(title, { calls: p.calls, length: p.length, bell: w.bell, sound: p });
    const c = rungOwn.get(title) || { ...Peal.course(m), bell: w.bell }, whose = published(title).find(q => q.length === c.length && q.calls === c.calls);
    return [{ ...c, method: m, id: '', what: 'own', own: true, by: whose?.by, source: whose?.source, label: w.text.trim() ? `Your own${p.round ? `, ${say(p.length)}` : ''}` : 'Write your own' }];
  };
  const pieces = (() => { const kept = new Map(); return (title, covers) => {                        // everything there is to ring in a method
    if (!kept.has(title)) {
      const lib = Library.get(title), m = Peal.method(title, lib.pn), all = times(m.stage), course = Peal.course(m), out = published(title).map(c => ({ ...c, what: c.id, label: c.label || `${say(c.length)}, published` }));
      const found = (what, least, most, effort) => { const r = Find.search(m, least, most, effort); if (r && r.length > course.length && !out.some(q => q.length === r.length)) out.push({ method: m, calls: r.calls, length: r.length, what, found: true, label: `${r.length === all ? `Extent of ${say(all)}` : r.length >= 5000 ? `Peal of ${say(r.length)}` : r.length >= 1250 ? `Quarter peal of ${say(r.length)}` : `Touch of ${say(r.length)}`}, worked out here` }); };
      const extents = (what, n, title) => { const r = Find.extents(m, n); if (r && !out.some(q => q.length === r.length)) out.push({ ...r, method: m, what, found: true, label: `${n > 1 ? `${title} of ${say(r.length)}: ${say(n)} extents` : `Extent of ${say(all)}`}, worked out here` }); return r; };
      if (m.stage < 7) { if (m.stage > 2 && !extents('all', 1)) found('all', all, all); const [quarter, full] = { 2: [630, 2520], 3: [210, 840], 4: [53, 210], 5: [11, 42], 6: [2, 7] }[m.stage]; extents('quarter', quarter, 'Quarter peal'); extents('peal', full, 'Peal'); } else { found('quarter', 1250, 1440); if (m.stage > 7) found('peal', 5000, 5400, 900000); const r = Extent.piece(m); if (r && !out.some(q => q.length === r.length)) out.push({ ...r, label: `Extent of ${say(all)}, worked out here` }); }
      const whole = Peal.build(course), rows = new Set(); for (let k = 1; k <= whole.total; k++) rows.add(whole.rowAt(k).join()); const twice = rows.size < whole.total;       // a few on small numbers of bells can't help repeating themselves
      out.push({ ...course, twice, what: 'course', label: `${course.length === all ? `Extent of ${say(all)}, a plain course` : `Plain course of ${say(course.length)}`}${twice ? ', false' : ''}` }); if (kept.size > 60) kept.clear(); kept.set(title, out);
    }
    return [...kept.get(title), ...ownPiece(title)].map(c => ({ ...c, covers }));
  }; })();
  const showMethods = () => {
    const found = Library.search(pick.stage, $('find').value), all = Library.of(pick.stage).length, list = found.slice(0, shown); if (!$('find').value && !list.some(m => m.title === pick.title)) list.unshift(Library.get(pick.title));
    $('methods-list').innerHTML = list.map(m => radio('method', m.title, `${esc(curl(m.title.replace(/ \S+$/, '')))}${published(m.title).length ? `<small>${published(m.title)[0].tag || 'published peal'}</small>` : ''}`, m.title === pick.title)).join('') || '<p>No method on this many bells has that name.</p>';
    $('found').textContent = $('find').value ? `${say(found.length)} of ${say(all)} ${Peal.STAGES[pick.stage]} methods` : `${say(all)} ${Peal.STAGES[pick.stage]} methods, the best known first`; $('more').hidden = found.length <= shown;
  };
  const showChoice = () => {
    const S = pick.stage, n = S + pick.covers;
    $('stages').innerHTML = '<legend>Stage</legend>' + Object.entries(Peal.STAGES).map(([k, t]) => radio('stage', k, `<b>${k}</b> ${t}`, +k === S)).join('');
    $('covers').innerHTML = '<legend>Cover bells</legend>' + COUNT.slice(0, 13 - S).map((t, k) => radio('covers', k, t, k === pick.covers)).join('');
    $('sets').innerHTML = `<legend>Which ${COUNT[n].toLowerCase()} bells</legend>` + Peal.ringsFor(n).map(r => radio('ring', r.id, `<b>${r.title}</b><small>${r.bells.map(bellName).join(' ')}</small><small>${r.key}</small>`, r.id === pick.ring)).join(''); chosen = [...peal.ring]; showChosen();
    $('what').innerHTML = `<legend>Length</legend>` + pieces(pick.title, pick.covers).map(c => radio('what', c.what, `${esc(c.label)}${c.own && !(ownOf(pick.title).text.trim() && proofOf(pick.title).round) ? '<small>call by call</small>' : `<small data-rows="${c.length}"></small>`}`, c.what === pick.what)).join('') + (pieces(pick.title, pick.covers).some(c => c.length === times(S) && !c.own) || !Library.get(`Plain Bob ${Peal.STAGES[S]}`) ? '' : `<p>${esc(curl(pick.title))} has no extent here. ${S > 6 ? 'From seven bells up, the page can work one out only for plain methods with seconds made at the lead end.' : ''} <button class="link" type="button" id="toextent">Ring the extent of ${Peal.STAGES[S]} in Plain Bob</button></p>`); showOwn();
  };
  /* Picking bells by hand: tap any of the thirteen in or out. As soon as there are as many as the stage and covers need, they ring.
     With more or fewer, the old bells ring on, and a button offers the same method, or Plain Bob, on however many there are. */
  const BELL = '<svg viewBox="0 0 60 64" aria-hidden="true"><circle class="tongue" cx="30" cy="57" r="5"/><path d="M25 3h10v4c7 1 9 6 10 14 1 13 4 20 12 28v6H3v-6c8-8 11-15 12-28 1-8 3-13 10-14z"/><path class="rim" d="M7.500 49.500h45"/></svg>';
  let chosen = []; $('handbells').innerHTML = Peal.HANG.map(b => `<button type="button" data-bell="${b}" aria-label="${b === 13 ? 'The 6 flat' : `The ${b}`}, ${Peal.noteOf(b)}">${BELL}<b>${bellName(b)}</b><small>${Peal.noteOf(b)}</small></button>`).join('');
  const suits = many => {                                                                         // what to ring on that many bells: as many covers as now, or one more if that keeps the method
    const family = pick.title.replace(/ \S+$/, ''), least = Math.min(pick.covers, many - 2), at = c => ({ stage: many - c, covers: c, title: `${family} ${Peal.STAGES[many - c]}` });
    return [least, least + 1].filter(c => many - c > 1).map(at).find(q => Library.get(q.title)) || (q => ({ ...q, title: Library.get(`Plain Bob ${Peal.STAGES[q.stage]}`)?.title || Library.of(q.stage)[0].title }))(at(least));
  };
  const showChosen = () => {
    const n = pick.stage + pick.covers, many = chosen.length, off = many - n, set = peal.set; for (const b of $('handbells').children) b.setAttribute('aria-pressed', chosen.includes(+b.dataset.bell));
    $('handsay').textContent = !off ? `${set.title}${set.scale || !set.key ? '' : `, in ${set.key}`}.${scaleSay()} Tap a bell to take it out, then tap another to put it in.` : many < 2 ? `${many ? 'One bell' : 'No bells'} chosen. Tap ${COUNT[n - many].toLowerCase()} more.` : `${COUNT[many] || 'Thirteen'} chosen. ${off < 0 ? `Tap ${COUNT[-off].toLowerCase()} more` : `Tap ${COUNT[off].toLowerCase()} to take ${off > 1 ? 'them' : 'it'} out`}${many > 12 ? '.' : ', or change the number of bells:'}`;
    const other = off && many > 1 && many < 13 ? suits(many) : null; $('handring').hidden = !other; if (other) $('handring').textContent = `Ring ${curl(other.title)} on these ${COUNT[many].toLowerCase()}${other.covers ? `, with ${other.covers > 1 ? `${COUNT[other.covers].toLowerCase()} covers` : 'the tenor covering'}` : ''}`;
  };
  // other bells for the same changes: it keeps its place, and rings on if it was ringing
  const swapBells = ring => {
    const { i, blow } = band.at(elapsed()), early = elapsed() < band.begins, ringing = run.on, heard = Sound.on; alter({ ring }); if (early) visit(opening()); else visit(band.place(Math.min(Math.max(i, band.FIRST), band.LAST), Math.min(blow, N + .5)));
    if (ringing) { go(); if (heard) listen(true); }
  };
  $('handbells').addEventListener('click', ev => {
    const b = +ev.target.closest('button')?.dataset.bell; if (!b) return; const into = !chosen.includes(b); chosen = into ? [...chosen, b] : chosen.filter(q => q !== b);
    if (chosen.length === pick.stage + pick.covers) swapBells(Peal.idOf(chosen)); else showChosen(); if (into && !(run.on && Sound.on)) Sound.ring(b);
  });
  $('handring').onclick = () => { const many = chosen.length; alter({ ...suits(many), ring: Peal.idOf(chosen) }); $('handbells').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
  // change part of the choice; whatever no longer fits is put right
  const alter = (change, e) => {
    const was = { ...pick }; Object.assign(pick, change); if (!Peal.STAGES[pick.stage]) pick.stage = 12;
    if (change.stage && change.covers === undefined) pick.covers = pick.stage === 2 ? 10 : pick.stage % 2; pick.covers = Math.min(12 - pick.stage, Math.max(0, pick.covers | 0));
    pick.ring = Peal.ringOf(pick.ring, pick.stage + pick.covers).id;
    if (!Library.get(pick.title) || Library.get(pick.title).stage !== pick.stage) pick.title = (Library.of(pick.stage).find(m => published(m.title).length) || Library.of(pick.stage)[0]).title;
    const P = pieces(pick.title, pick.covers); if (pick.title !== was.title && !change.what || !P.some(c => c.what === pick.what)) pick.what = (was.what === 'own' && P.find(c => c.own) || P.find(c => c.id && c.source) || P.find(c => c.what === was.what && c.what !== 'course') || P[0]).what;
    keep.set('choice', JSON.stringify(pick)); keep.set('chosen', real()); choose(P.find(c => c.what === pick.what), pick.ring, e); showChoice(); describe(); if (pick.stage !== was.stage || !$('methods-list').children.length) { shown = 40; $('find').value = ''; showMethods(); } else for (const r of $('methods-list').querySelectorAll('input')) r.checked = r.value === pick.title;
  };
  const choose = (c, ring, e) => {
    run.on = false; Sound.stop(); const old = peal && peal.stage, was = grim();
    const speed = old ? wants.row / usualRow() : wants.speed || 1; peal = (c.extent ? Extent : Peal).build(c, ring); N = peal.stage; wants.row = usualRow() * speed; band = Band.make(peal, wants); DEEP = peal.lead > 72 ? 48 : peal.lead * Math.max(1, Math.round(48 / peal.lead));
    N = peal.stage; if (old !== N) followed = N === 12 ? +keep.get('follow', 12) : peal.changing; else if (followed > N) followed = N; if (own) take(0); else $('take').textContent = `Ring the ${name(followed)} yourself`;
    setCells(); setBells(); setRoll(); signs = Scene.HANG.map((_, k) => { const b = peal.ring.findIndex((_, j) => spot(j + 1) === k + 1); return b < 0 ? '' : name(b + 1); }); run.from = e ?? opening();
    const unit = peal.six ? 'six' : 'lead', n = peal.marks.length, tally = peal.tally, on = onBells(), cell = (l, tag = 'td') => `<tr>${l.map(x => `<${tag}>${x === '.' ? '' : esc(String(x))}</${tag}>`).join('')}</tr>`;
    $('scoretitle').textContent = curl(peal.methodName); $('scorelength').textContent = `${say(peal.total)} changes`;
    const table = (head, lines) => `<table><thead>${cell(head, 'th')}</thead><tbody>${lines.map(l => cell(l)).join('')}</tbody></table>`, order = i => Array.from(peal.rowAt(i), name).slice(0, peal.changing).join('');
    const from = !Peal.positioned(peal.plain) || !n ? null : c.each ? Find.callFrom(peal.plain, c.each[0]) : { bell: c.bell || peal.changing, at: [] }, few = from && from.at.length < 5;       // a call is named by where one bell is
    if (c.table) $('courses').innerHTML = table([peal.six ? '2314567890E' : Array.from({ length: Math.min(peal.changing > 7 ? 5 : 6, peal.changing - 1) }, (_, k) => k + 2).join(''), ...c.heads.split(' ')], c.table.split('|').map(l => l.split(' ')));
    else if (from && c.extents > 1) $('courses').innerHTML = table(['Extents', 'Observation', 'Calling positions'], c.each.map((calls, k) => { const f = Find.callFrom(peal.plain, calls), T = c.each.length, more = c.extents - k - 1; return [`${k + 1}${more >= T ? `, ${k + 1 + T}` : ''}${more >= 2 * T ? ' …' : ''}`, `the ${name(f.bell)}`, few ? f.at.map(q => (q.short[0] === 's' ? 'single ' : '') + q.long).join(', ') : f.at.map(q => q.short).join(' ')]; }));
    else if (n) $('courses').innerHTML = (c.extent ? '<p>The first hundred calls</p>' : '') + table(['Change', 'Call', ...(from ? [`${name(from.bell)} at`] : []), 'Row'], peal.marks.map(m => [say(m.row), MARK[m.call], ...(from ? [Peal.positionOf(peal.changing, peal.rowAt(m.row).indexOf(from.bell) + 1, m.call)[1]] : []), order(m.row)]));
    else { const k = Math.min(peal.plain.leads, 60); $('courses').innerHTML = table(['Change', 'Row'], Array.from({ length: k }, (_, j) => [say((j + 1) * peal.lead), order(Math.min(peal.total, (j + 1) * peal.lead))])); }
    const parts = [['b', 'bob'], ['s', 'single'], ['x', 'big bob']].map(([k, w]) => [tally(k), w]).filter(q => q[0]).map(([k, w]) => `${say(k)} ${w}${k > 1 ? 's' : ''}`), COVER = peal.covers > 1 ? ` The ${COUNT[peal.covers].toLowerCase()} back bells cover.` : peal.covers ? ' The tenor covers.' : '', every = times(peal.changing);
    $('scoresay').textContent = `${c.by ? `Composed by ${c.by}. ` : ''}Rung on ${on}: ${peal.ring.map(bellName).join(', ')}. ${peal.set.scale ? scaleSay().trim() : peal.set.key ? `That’s in ${peal.set.key}.` : `The notes are ${peal.ring.map(Peal.noteOf).join(' ')}.`}${COVER} ${n ? `The conductor calls ${parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0]}.` : 'It’s a plain course, so there are no calls.'}`;
    $('scorenote').textContent = c.note || (c.own && n ? `Written out here${c.by ? '' : ', call by call'}. ${verdict(peal.plain, c.sound)}` : '') || (c.extents > 1 ? `The extent of ${Peal.STAGES[peal.changing]} is ${say(every)}, so this is ${say(c.extents)} extents, one after another, and every row comes ${say(c.extents)} times.${from ? ` ${c.each.length > 1 ? 'Each extent starts the calling a lead later than the one before, so it’s called from a different observation bell. ' : ''}${few ? 'At a call at Home the observation bell is at the back.' : 'The calling positions are H for Home, W for Wrong, F for fourths, T for thirds, I for In, O for Out and B for Before. An s marks a single.'}` : ''}` : c.extent ? `Every row on ${COUNT[peal.changing].toLowerCase()} bells, once each. This isn’t a published composition: the page joins all ${say(times(peal.changing - 1) / 2 / peal.plain.leads)} plain courses into one, with ${tally('b') ? tally('s') ? 'ordinary bobs and singles' : 'ordinary bobs' : 'ordinary singles'} at the lead end and no other changes. ${tally('b') ? 'The light bells are called about first, so the heavy ones keep their coursing order for as long as they can.' : ''}${EVER[peal.changing] || ''}` : c.found ? `This isn’t a published composition. The page tried callings of bobs and singles until it found a true one.${peal.total === times(peal.changing) ? ` It’s the extent of ${Peal.STAGES[peal.changing]}.` : ''}` : c.twice ? 'This plain course is false: some rows come more than once.' : ''); $('scorelink').hidden = !peal.source; $('edit').hidden = c.own || !n || peal.total > Own.MOST || !!c.use || /x/.test(peal.calls) || peal.calls.length > 1400 || !Own.canCall(peal.plain); $('scorelink').href = peal.source || '#'; $('scorelink').textContent = peal.source.includes('bb.ringing') ? 'See it on BellBoard' : peal.source.includes('cccbr') ? 'See it on the Central Council’s site' : 'See it in the Composition Library'; $('keyplain').textContent = `Plain ${unit}`; $('keybig').hidden = !tally('x'); $('keycalls').hidden = !n;
    $('pages').textContent = say(pages()); $('boardmethod').textContent = curl(peal.methodName); $('boardlength').textContent = `${say(peal.total)} changes on ${on}`;
    if (grim() && !was) { const at = stand; walk('fen', true); cameFrom = at; } else if (was && !grim() && cameFrom) walk(cameFrom, true); $('fenchurch').hidden = $('fenchurchsay').hidden = !grim(); caption(); describe(); if (size) { layout(); ruleSheet(); weave(); drawLeads(); showPicks(); } changed();
  };
  /* --- writing your own --- */
  const verdict = (m, p) => {
    const row = i => { const q = Peal.build({ method: m, calls: p.calls, length: p.upto }); return Array.from(q.rowAt(i), name).join(''); };
    if (!p.true) return `It’s false: ${say(p.over)} row${p.over > 1 ? 's come' : ' comes'} ${p.each ? 'more often than the rest' : 'more than once'}. The first is ${row(p.again[1])}, at change ${say(p.again[0])} and again at ${say(p.again[1])}.${p.early ? ` It also comes round early, at change ${say(p.early)}.` : ''}`;
    if (!p.round) return ''; const all = times(m.stage); return p.length === all ? `It’s true, and it’s the extent of ${Peal.STAGES[m.stage]}: every row comes once.` : p.length > all ? `It’s true: every row comes ${p.length % all ? `${say(p.each)} or ${say(p.each + 1)} times` : `${say(p.each)} times`}.` : 'It’s true: no row comes twice.';
  };
  const showOwn = typed => {
    const on = pick.what === 'own'; $('compose').hidden = !on; $('ringit').disabled = false; $('score').hidden = false; if (!on) return;
    const w = ownOf(pick.title), m = methodNamed(pick.title), p = proofOf(pick.title), L = Own.course(m), unit = m.six ? 'six' : 'lead', units = m.six ? 'sixes' : 'leads', placed = Peal.positioned(m), called = /[bs]/.test(p.calls || ''), both = m.calls.b && m.calls.s, stop = !!(p.bad || p.long);
    $('ringit').disabled = !p.round; $('score').hidden = !p.round;
    $('composesay').textContent = `Tap a ${unit} to call a ${m.calls.b ? 'bob' : 'single'} ${m.six ? 'there' : 'at the end of it'}${both ? ', again for a single' : ''}, and ${both ? 'a third time' : 'again'} to take it off. ${placed ? 'Each is marked with where the observation bell will be if you call it' : `They’re numbered through a course of ${L}`}. After your last call it’s plain ${units} until rounds.`;
    $('observe').hidden = !placed; $('observe').innerHTML = '<legend>Observation bell</legend>' + (placed ? Array.from({ length: m.stage - 1 }, (_, k) => radio('observe', k + 2, name(k + 2), k + 2 === w.bell)).join('') : '');
    $('blocks').style.setProperty('--per', L <= 12 || L > 24 ? Math.min(12, L) : Math.ceil(L / 2));
    $('blocks').innerHTML = p.leads.map((q, k) => { const long = `${unit[0].toUpperCase() + unit.slice(1)} ${say(k + 1)}: ${q.call === 'p' ? 'plain' : CALL[q.call].toLowerCase()}${placed ? `, ${q.name[1]}` : ''}`; return `<button type="button" tabindex="-1" data-k="${k}" class="${q.call}${p.wrong.has(k) ? ' wrong' : ''}" title="${long}" aria-label="${long}">${q.call === 's' ? '<i>s</i>' : ''}${q.name[0]}</button>`; }).join('');
    if (placed) { const names = new Map(); for (const call of Object.keys(m.calls)) for (let q = m.stage; q > 1; q--) { const [s, t] = Peal.positionOf(m.stage, q, call); if (isNaN(s)) names.set(s, t); } $('letters').textContent = [...names].map(([s, t]) => `${s} ${t}`).join(', ') + (m.stage > 7 ? '. A number is the place it’s in.' : '.'); } $('letters').hidden = !placed;
    if (!typed) $('calling').value = w.text;
    const [one, where, two, there] = !placed ? ['1', `the first ${unit}`, '8', 'the eighth'] : m.stage > 5 ? ['W', 'Wrong', 'H', 'Home'] : ['H', 'Home', 'H', 'Home'], ways = [m.calls.b && `${one} is a bob at ${where}`, m.calls.s && `s${two} is a single at ${there}`].filter(Boolean);
    $('calling').placeholder = [m.calls.b && one, m.calls.s && 's' + two].filter(Boolean).join(' '); $('callinghelp').textContent = `Or write it. ${ways.join(', ')}, and 3( … ) rings what’s in the brackets three times.`;
    const ends = !stop && !p.round && called && p.upto, last = ends ? (q => Array.from(q.rowAt(p.upto), name).join(''))(Peal.build({ method: m, calls: p.calls, length: p.upto })) : '';
    $('proof').className = stop || !p.true ? 'false' : ''; const head = p.long ? 'That’s too long.' : p.bad ? /^[()]$/.test(p.bad) ? 'A bracket is missing.' : `I can’t place “${p.bad}”.` : p.round ? `${say(p.length)} changes, and it comes round.` : `${say(p.upto)} changes so far.`;
    $('proof').innerHTML = `<b>${esc(head)}</b> ${esc(p.long ? 'The most there’s room for is about 10,000 changes.' : p.bad ? '' : !called ? `That’s the plain course. ${verdict(m, p)}` : p.round || !p.true ? verdict(m, p) : `It’s true so far, but plain ${units} from ${last} don’t come round. It needs more calls.`)}`;
    const again = !stop && !p.round && called && p.true && Own.repeat(m, w.bell, w.text); $('again').hidden = !again; if (again) { $('again').textContent = `Ring it ${['', '', 'twice', 'three times', 'four times', 'five times', 'six times', 'seven times', 'eight times', 'nine times', 'ten times', 'eleven times', 'twelve times'][again.parts]} over: ${say(again.length)}`; $('again').onclick = () => rewrite(again.text); }
    $('finish').disabled = stop || !p.true || called && p.round; $('takeback').disabled = !w.past.length; $('wipe').disabled = !w.text.trim();
  };
  let settle = 0, typedAt = 0; const rewrite = (text, { typed, bell, back } = {}) => {
    const w = ownOf(pick.title); if (text === w.text && (bell || w.bell) === w.bell) return; if (!back && !(typed && Date.now() - typedAt < 1500)) w.past.push([w.text, w.bell]); if (typed) typedAt = Date.now();
    w.text = text; if (bell) w.bell = bell; stored(); showOwn(typed); clearTimeout(settle);
    settle = setTimeout(() => { if (pick.what !== 'own') return; const p = proofOf(pick.title); if (p.round && (p.length !== peal.total || p.calls !== peal.calls || w.bell !== peal.bell)) { const box = $('calling'), here = document.activeElement === box && [box.value, box.selectionStart, box.selectionEnd]; alter({ what: 'own' }); if (here) { box.value = here[0]; box.focus({ preventScroll: true }); box.setSelectionRange(here[1], here[2]); } } }, typed ? 500 : 0);
  };
  const stored = () => keep.set('own', JSON.stringify(Object.fromEntries(Object.entries(written).filter(([, w]) => w.text.trim() || w.past?.length).slice(-60).map(([t, w]) => [t, { text: w.text, bell: w.bell, past: (w.past || []).slice(-20) }]))));
  $('blocks').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; const w = ownOf(pick.title), m = methodNamed(pick.title), p = proofOf(pick.title), k = +b.dataset.k, turn = ['p', ...['b', 's'].filter(c => m.calls[c])], calls = [...(p.calls || '').padEnd(k + 1, 'p')];
    calls[k] = turn[(turn.indexOf(calls[k]) + 1) % turn.length]; rewrite(Own.write(m, w.bell, calls.join('')));
  });
  $('calling').addEventListener('input', () => rewrite($('calling').value, { typed: true }));
  $('takeback').onclick = () => { const was = ownOf(pick.title).past.pop(); if (was) rewrite(was[0], { bell: was[1], back: true }); };
  $('wipe').onclick = () => rewrite('');
  $('finish').onclick = () => {
    const m = methodNamed(pick.title), title = pick.title; $('proof').innerHTML = '<b>Working it out…</b>'; $('finish').disabled = true;
    setTimeout(() => { if (pick.title !== title || pick.what !== 'own') return; const p = proofOf(title), r = Own.finish(m, p.calls || ''); if (r) rewrite(Own.write(m, ownOf(title).bell, r.calls)); else { showOwn(); $('proof').insertAdjacentText('beforeend', ' I couldn’t find a true way to finish from here. Taking off a call or two may help.'); } }, 40);
  };
  $('edit').onclick = () => { const w = ownOf(pick.title), text = Own.write(methodNamed(pick.title), w.bell, peal.calls); pick.what = 'own'; rewrite(text); alter({ what: 'own' }); $('compose').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); };
  $('choice').addEventListener('change', ev => { const { name: group, value } = ev.target; if (group === 'stage') alter({ stage: +value }); else if (group === 'covers') alter({ covers: +value }); else if (group === 'ring') swapBells(value); else if (group === 'method') alter({ title: value }); else if (group === 'what') alter({ what: value }); else if (group === 'observe') { const w = ownOf(pick.title), p = proofOf(pick.title); rewrite(p.bad || p.long ? w.text : Own.write(methodNamed(pick.title), +value, p.calls), { bell: +value }); } else return; const f = document.querySelector(`[name=${group}]:checked`); if (group !== 'method') f?.focus({ preventScroll: true }); });
  $('what').addEventListener('click', ev => { if (ev.target.id === 'toextent') { const title = `Plain Bob ${Peal.STAGES[pick.stage]}`; alter({ title, what: pieces(title, pick.covers).find(c => c.length === times(pick.stage) && !c.own).what }); $('what').querySelector(':checked')?.focus({ preventScroll: true }); } });
  $('find').addEventListener('input', () => { shown = 40; showMethods(); }); $('more').onclick = () => { shown += 120; showMethods(); };
  const leadCount = () => Math.ceil((peal.total - peal.offset) / (peal.six ? 6 : peal.lead)), leadSize = () => peal.six ? 6 : peal.lead, leadStart = k => k * leadSize() + (peal.six ? 2 : 0);
  let grid = null; const drawLeads = () => {
    const c = $('leads'), W = c.clientWidth, count = leadCount(), now = leadNow = Math.max(0, Math.floor((Math.max(0, rowNow(elapsed())) - leadStart(0)) / leadSize())), base = count > 3000 ? Math.min(Math.floor(now / 880), Math.ceil(count / 880) - 1) * 880 : 0, n = Math.min(count - base, count > 3000 ? 880 : count), per = n > 1500 ? 140 : n > 400 ? 44 : 22, cell = W / per, H = Math.ceil(n / per) * Math.min(cell, 34), dpr = Math.min(2, devicePixelRatio || 1), h = Math.min(cell, 34), g = c.getContext('2d');
    c.style.height = H + 'px'; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); grid = { per, cell, h, n, base }; $('leadsay').textContent = `${count > n ? `These are leads ${say(base + 1)} to ${say(base + n)} of ${say(count)}. ` : ''}Tap a block to go there.`;
    g.font = `${Math.min(20, h * .62)}px Cabin, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const calls = peal.callsFrom(base, n);
    for (let k = 0; k < n; k++) { const x = (k % per) * cell, y = Math.floor(k / per) * h, q = calls[k], done = base + k < now; g.globalAlpha = done || base + k === now ? 1 : q === 'p' ? .6 : .72; g.fillStyle = INKS[q]; if (q === 'p' && done) g.fillStyle = '#c9a868'; g.fillRect(x + 1, y + 1, cell - 2, h - 2); if (q !== 'p' && h > 13) { g.fillStyle = '#17183b'; g.fillText({ b: '–', s: 's', x: 'x' }[q], x + cell / 2, y + h / 2); } if (base + k === now && phase(elapsed()) === 'changes') { g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.strokeRect(x + 1.5, y + 1.5, cell - 3, h - 3); } }
    g.globalAlpha = 1;
  };
  let leadNow = -1; $('leads').addEventListener('click', ev => { const b = $('leads').getBoundingClientRect(), k = Math.floor((ev.clientY - b.top) / grid.h) * grid.per + Math.floor((ev.clientX - b.left) / grid.cell); if (k < grid.n) goRow(leadStart(grid.base + k) + 1); });

  /* --- the band --- */
  const MINUTES = 5040 / 60, FIVE = v => Math.round(v * MINUTES / 5) * 5;       // peal speed is how long 5,040 changes would take, whatever is being rung, to the nearest five minutes
  // A standard is said the same way for a ringer and for a band: by name below a star, and in stars from one up. HawkEar's figures say what was rung, marked out of six
  const count = n => COUNT[n] ?? String(n), starry = n => n ? `${count(n)} star${n > 1 ? 's' : ''}` : 'No stars', outOfSix = n => `<span role="img" aria-label="${starry(n)}">${'★'.repeat(n)}${'☆'.repeat(6 - n)}</span>`;
  const mark = l => l.stars ? '★'.repeat(l.stars) : l.name, standard = l => l.stars ? starry(l.stars) : l.name, about = v => v < 20 ? Math.round(v) : Math.round(v / 10) * 10;
  const ringers = () => [...wants.ringers].slice(0, N).map(l => Band.LEVELS[l]);
  const makeup = () => {                                                                          // who's in the band, in a sentence
    const all = ringers(), stars = Band.LEVELS[band.level].stars, strong = all.filter(l => l.stars).length, weak = N - strong, low = Math.min(...all.map(l => l.stars)), high = Math.max(...all.map(l => l.stars));
    if (all.every(l => l === all[0])) return all[0].stars ? `Everyone here is a ${count(all[0].stars).toLowerCase()}-star ringer.` : `Everyone here is ${['a learner', 'an improver', 'nearly up to a star'][Band.LEVELS.indexOf(all[0])]}.`;
    if (!strong) return 'Nobody here is up to a star yet.'; if (!weak) return `The ringers go from ${starry(low).toLowerCase()} to ${count(high).toLowerCase()}.`;
    return stars ? `${count(weak)} of the ${N} ringers ${weak > 1 ? 'aren’t' : 'isn’t'} up to a star, and the band still gets ${starry(stars).toLowerCase()}.` : `${count(strong)} of the ${N} ringers ${strong > 1 ? 'are' : 'is'} good enough for stars, but the band isn’t there yet.`;
  };
  const showRingers = () => {
    $('ringers').innerHTML = ringers().map((l, k) => k + 1 === own ? `<button type="button" disabled><b>${name(k + 1)}</b><span>You</span></button>` : `<button type="button" data-rope="${k}" aria-label="Bell ${k + 1}, ${standard(l).toLowerCase()}. Swap the ringer"><b>${name(k + 1)}</b><span>${mark(l)}</span></button>`).join('');
  };
  let whole = null; const describe = () => {
    whole = band.report(1, peal.total); const l = Band.LEVELS[band.level], most = Math.round(Math.max(...band.mean.flatMap(m => [...m].map(Math.abs)))), every = about(peal.total / whole.clashes), called = l.stars ? starry(l.stars) : ['Learners', 'Improvers', 'Not quite a star'][band.level];
    $('level').value = band.level; $('level').setAttribute('aria-valuetext', called); $('levelsay').textContent = l.stars ? mark(l) : called; $('levelsay').setAttribute('aria-label', called); showRingers();
    $('levelnote').textContent = `${makeup()} Blows are about ${Math.round(whole.ms)}\u00a0ms out, ${Math.round(whole.ms / band.beat * 100)}% of the gap between bells. ${!whole.clashes ? 'Nobody clashes' : every < 2 ? 'There’s a clash in most changes' : `There’s a clash every ${say(every)} changes or so`}, nobody averages more than ${most}\u00a0ms out at either stroke, and the speed stays within ${(band.drift * 100).toFixed(1)}%.`;
    $('pace').min = FIVE(usualRow() * .9); $('pace').max = FIVE(usualRow() * 1.15); $('pace').value = wants.row * MINUTES; $('pacesay').textContent = span(5040e3 * wants.row); $('pace').setAttribute('aria-valuetext', span(5040e3 * wants.row));
    $('pacenote').textContent = `The time 5,040 changes would take, whatever you’re ringing. At this speed these ${say(peal.total)} changes take ${span(band.ends)}.`;
    for (const s of document.querySelectorAll('[data-rows]')) s.textContent = span(s.dataset.rows * wants.row * 1000);
    $('pagesay').textContent = `The rows still to come are in pale figures, and each is inked in as it’s rung. A ${pages() > 1 ? 'page takes' : 'touch this short takes'} about ${Math.round(Math.min(pageSize(), peal.total) * wants.row / 60)} minutes. Tap any row to go to it.`;
  };
  const saveBand = () => keep.set('band', JSON.stringify({ ringers: wants.ringers, band: wants.band, speed: wants.row / usualRow() }));       // speed is kept against what's usual for the bells
  const reband = () => {                                                                          // same place in the peal, new band
    const { i, blow } = band.at(elapsed()), k = Math.min(Math.max(i, band.FIRST), band.LAST), early = elapsed() < band.begins; band = Band.make(peal, wants);
    saveBand(); describe(); visit(early ? opening() : band.place(k, Math.min(blow, N + .5)));
  };
  // The slider deals an ordinary band at the level you point to, and "Try another band" a mixed one at any level but this. Swapping a ringer leaves everyone else where they are
  const any = n => Math.floor(Math.random() * n), other = l => (l + 1 + any(Band.LEVELS.length - 1)) % Band.LEVELS.length;
  $('level').addEventListener('input', () => { wants.ringers = Band.deal(wants.band, N, +$('level').value); reband(); }); $('pace').addEventListener('input', () => { wants.row = $('pace').value / MINUTES; reband(); });
  $('newband').onclick = () => { wants.band = 1 + any(9999); wants.ringers = Band.deal(wants.band, N, other(band.level), true); reband(); }; $('usual').onclick = () => { wants = { ...Band.USUAL, row: usualRow() }; $('open').checked = true; reband(); };
  $('ringers').onclick = ev => { const b = ev.target.closest('[data-rope]'); if (!b) return; const k = +b.dataset.rope, who = [...wants.ringers.slice(0, N)]; who[k] = other(+who[k]); wants.ringers = Band.crew(who); reband(); $('ringers').children[k].focus({ preventScroll: true }); };
  let struck = null; const showStriking = e => {
    const i = Math.min(rowNow(e), band.LAST), key = [i, pulls.size, own, followed, wants.ringers, wants.band, wants.row, peal.total, peal.methodName, peal.set.id].join(); if (key === struck) return; struck = key;
    const c = $('striking'), W = c.clientWidth, H = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'); if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = H * dpr; } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const lately = band.report(i - 40, i - 1, own && { bell: own, blows: pulls }), figure = (what, r) => `<dt>${what}</dt><dd>${r.rows ? `${Math.round(r.ms)}\u00a0ms` : '–'}</dd><dd>${r.rows ? outOfSix(r.stars) : ''}</dd>`, faults = Math.round(whole.faults);
    $('marks').innerHTML = figure(`Whole ${noun()}`, whole) + figure(`Last ${lately.rows || 40} changes${own ? ', with you' : ''}`, lately);
    $('marksnote').textContent = `${say(faults)} fault${faults === 1 ? '' : 's'} in every hundred changes. Standard deviation ${Math.round(whole.gap)}\u00a0ms for the gaps and ${Math.round(whole.lead)}\u00a0ms for the handstroke leads.`;
    const left = 66, wide = (W - left) / N, X = b => left + (b - .5) * wide, most = Math.max(40, Math.ceil(band.ms * 3 / 20) * 20), GOLD = '#f0d79c', ink = b => b === 1 ? '#ff9079' : b === followed ? '#8fc6ff' : GOLD, font = (px, bold) => { g.font = `${bold ? '600 ' : ''}${px}px Cabin, system-ui, sans-serif`; }, small = Math.min(16, wide * .56);
    g.textBaseline = 'middle'; g.lineWidth = 1; font(18); g.textAlign = 'center'; for (let b = 1; b <= N; b++) { g.fillStyle = ink(b); g.fillText(name(b), X(b), 12); }          // the bells, once, over both strokes
    for (const s of [0, 1]) {                                                                     // handstrokes above, backstrokes below, late upwards in both
      const top = 34 + s * (H - 26) / 2, high = (H - 26) / 2 - 116, mid = top + 36 + high / 2, Y = v => mid - Math.max(-1, Math.min(1, v / most)) * high / 2;
      g.fillStyle = '#f5d68c'; g.globalAlpha = 1; g.textAlign = 'left'; font(18, true); g.fillText(s ? 'Backstroke' : 'Handstroke', 0, top + 6);
      g.textAlign = 'right'; g.strokeStyle = g.fillStyle = GOLD; font(15); for (const v of [most, most / 2, 0, -most / 2, -most]) { g.globalAlpha = v ? .2 : .75; g.beginPath(); g.moveTo(left, Y(v)); g.lineTo(W, Y(v)); g.stroke(); if (v % most === 0) { g.globalAlpha = .9; g.fillText(`${ms(v)} ms`, left - 8, Y(v)); } }
      const foot = top + high + 60; g.globalAlpha = .9; g.fillText('average', left - 8, foot); g.fillText('SD', left - 8, foot + 20); g.textAlign = 'center';
      for (let b = 1; b <= N; b++) {
        g.fillStyle = ink(b); for (let k = Math.max(band.FIRST, i - 40); k < i; k++) { const v = errorOf(k, b); if (band.hand(k) === !!s || Number.isNaN(v)) continue; g.globalAlpha = .25 + .65 * (1 - (i - k) / 41); const x = X(b) + ((k + 99) * 7 % 11 - 5) / 11 * wide * .56, y = Y(v), way = Math.sign(v) * 4; g.beginPath(); if (Math.abs(v) > most) { g.globalAlpha = 1; g.moveTo(x, y - way * 1.6); g.lineTo(x - 4.5, y + way * .5); g.lineTo(x + 4.5, y + way * .5); } else g.arc(x, y, 2.4, 0, 7); g.fill(); }        // a clash is off the scale: an arrow at the edge
        const v = average(b, s); g.globalAlpha = 1; if (!Number.isNaN(v)) g.fillRect(X(b) - wide * .36, Y(v) - 1.5, wide * .72, 3); font(small); g.fillText(ms(v), X(b), foot); const d = deviation(b, s); g.globalAlpha = .75; g.fillText(Number.isNaN(d) ? '–' : Math.round(d), X(b), foot + 20);
      }
    }
    g.globalAlpha = 1;
  };

  /* --- a row of your own --- */
  const picks = [], NAMED = n => { const o = Peal.rounds(n), odd = o.filter(b => b % 2), down = [...odd].reverse(), even = o.filter(b => b % 2 === 0), h = Math.ceil(n / 2); return { queens: [...odd, ...even], kings: [...down, ...even], tittums: o.slice(0, h).flatMap(b => b + h <= n ? [b, b + h] : [b]), back: Peal.rounds(n).reverse() }; };
  let taps = [], slots = [], mine = -1; const setBells = () => {
  $('taps').innerHTML = Array.from({ length: N }, (_, k) => `<button type="button" data-bell="${k + 1}" aria-label="Bell ${k + 1}">${BELL}<b>${name(k + 1)}</b></button>`).join('');
  $('slots').innerHTML = Array.from({ length: N }, () => '<li></li>').join('');
  for (const id of ['taps', 'slots']) { $(id).style.setProperty('--n', N); $(id).style.setProperty('--few', Math.min(6, N)); } taps = [...$('taps').children]; slots = [...$('slots').children]; picks.length = 0;
  $('tapsay').textContent = `Tap the bells in any order to look for that row in this ${noun()}.${N > 9 ? ` ${['', '', 'Bell ten is written 0', 'Bells ten and eleven are written 0 and E', 'Bells ten, eleven and twelve are written 0, E and T'][N - 8]}.` : ''}${peal.covers ? ` ${peal.covers > 1 ? `The back ${peal.covers} cover, so they come` : 'The tenor covers, so it comes'} last.` : ''}`;
  $('bells').querySelectorAll('label').forEach(l => l.remove()); $('bells').insertAdjacentHTML('beforeend', Array.from({ length: N }, (_, k) => `<label><input type="radio" name="follow" id="follow${k + 1}" value="${k + 1}"${k + 1 === followed ? ' checked' : ''}><span>${name(k + 1)}</span></label>`).join(''));
  };
  const showPicks = () => {
    taps.forEach(b => { b.disabled = picks.includes(+b.dataset.bell); }); slots.forEach((s, k) => { s.textContent = picks[k] ? name(picks[k]) : ''; });
    $('undo').disabled = !picks.length; const done = picks.length === N; $('answer').hidden = !done; $('ask').hidden = done;
    if (!done) { $('ask').textContent = picks.length ? `${N - picks.length} to go.` : 'Tap the first bell.'; mine = -1; return; }
    const rounds = picks.every((b, k) => b === k + 1); mine = rounds ? peal.total : peal.indexOf(picks); $('goto').hidden = mine < 0;
    const often = peal.extents > 1 ? say(peal.extents) : ''; $('verb').textContent = rounds ? often ? `That’s rounds. It comes up ${often} times, the last to finish.` : 'That’s rounds. It comes up once, to finish.' : mine < 0 ? `That row isn’t in this ${noun()}.` : often ? `Yes. It comes up ${often} times, first at` : 'Yes. It comes up once, at'; $('day').textContent = mine < 0 ? '' : `Change ${say(mine)}`;
    $('hour').textContent = ''; $('where').textContent = mine < 0 ? peal.covers && picks.some((b, k) => k >= peal.changing && b !== k + 1) ? 'The cover bells always ring in their own places at the back.' : `Only about one row in ${say(+(times(peal.changing) / peal.total).toPrecision(2))} is. Another composition might have it.` : `${span(band.place(mine, 0))} in, on page ${say(Math.floor(mine / pageSize()) + 1)}.`;
  };
  const setPicks = r => { picks.splice(0, N, ...r); showPicks(); };
  $('taps').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return; picks.push(+b.dataset.bell); Sound.ring(peal.ring[+b.dataset.bell - 1]); showPicks(); if (picks.length === N && mine >= 0) $('goto').focus({ preventScroll: true }); });
  $('undo').onclick = () => { picks.pop(); showPicks(); }; $('clear').onclick = () => setPicks([]);
  $('named').addEventListener('click', ev => { const n = ev.target.dataset.row; if (n) setPicks(NAMED(peal.changing)[n] ? [...NAMED(peal.changing)[n], ...Peal.rounds(N).slice(peal.changing)] : Array.from(peal.rowAt(1 + Math.floor(Math.random() * (peal.total - 1))))); });
  const toTop = () => hero.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
  $('ringit').onclick = () => { listen(true); toTop(); };
  $('goto').onclick = () => { if (mine < 0) return; goRow(mine - 2); listen(true); toTop(); };

  /* --- a link to this ringing: which peal, when its changes began, and which band --- */
  const link = () => `${location.href.split('#')[0]}#${new URLSearchParams({ ring: pick.ring, covers: pick.covers, method: pick.title, what: pick.what, ...((peal.found && !peal.extents || peal.own) && { calls: peal.calls, rows: peal.total }), ...(peal.own && { bell: peal.bell }), at: Math.round((run.on ? real() - elapsed() : real() + PAUSE + 6e4) / 100), ringers: wants.ringers.slice(0, N), band: [wants.row.toFixed(3), wants.band].join('_') })}`;
  $('share').onclick = async () => { const url = link(); $('sharesay').textContent = run.on ? 'Copied. It works until this comes round.' : 'Copied. The ringing in the link starts in a minute.'; try { await navigator.clipboard.writeText(url); } catch { $('sharesay').textContent = url; } };
  const fromLink = () => {
    const old = location.hash.match(/^#([a-z]+\d+)(?:@|$)/), was = old && Peal.COMPOSITIONS.find(c => c.id === old[1]); if (was) { const title = Peal.METHODS[was.method].name; alter({ stage: Library.get(title).stage, title, what: was.id }); return true; }   // links from before there was a choice of bells
    const q = new URLSearchParams(location.hash.slice(1)), title = q.get('method'), lib = title && Library.get(title); if (!lib) return false;
    const v = (q.get('band') || '').split('_').map(Number), covers = Math.max(0, +q.get('covers') | 0);
    if (q.get('what') === 'own') {                                                                // somebody else's: what was written here before is a step back with Undo
      const m = Peal.method(title, lib.pn), calls = q.get('calls') || '', w = ownOf(title), bell = +q.get('bell'); if (/^[pbs]{1,1400}$/.test(calls) && [...calls].every(c => c === 'p' || m.calls[c])) { if (bell > 1 && bell <= m.stage) w.bell = bell | 0; const text = Own.write(m, w.bell, calls); if (text !== w.text) { if (w.text.trim()) w.past.push([w.text, w.bell]); w.text = text; stored(); } }
    }
    alter({ stage: lib.stage, covers, ring: q.get('ring') || '', title, what: q.get('what') || '' });
    // band is the row's length and which band, and ringers who's on each rope. Older links have a level in the middle instead, from a scale of five, and the oldest how many ms out the band was: a band all of the nearest standard rings now
    const five = [.3, .2, .145, .09, .065], ms = v.length > 3 ? v[1] : five[v[1]] * Math.min(300, band.beat), who = q.get('ringers'), near = Band.LEVELS.reduce((a, l, k, all) => Math.abs(l.ms - ms) < Math.abs(all[a].ms - ms) ? k : a, 0);
    if (v.length > 1 && v[0] > 0) wants = { row: Math.min(usualRow() * 1.15, Math.max(usualRow() * .9, v[0])), ringers: v.length > 2 ? Band.crew([near]) : /^[0-8]{2,12}$/.test(who) ? Band.crew(who) : Band.USUAL.ringers, band: Math.min(9999, Math.max(1, Math.floor(v.length > 3 ? v[4] : v.at(-1)) || 1)) };
    const calls = pick.what === 'own' ? '' : q.get('calls'), rows = +q.get('rows'); if (calls && /^[pbs]{1,1400}$/.test(calls) && rows > 0 && rows <= 6000) { const m = Peal.method(title, lib.pn); if ([...calls].every(c => c === 'p' || m.calls[c])) choose({ method: m, calls, length: rows, covers: pick.covers, found: true, what: pick.what }, pick.ring); }
    else choose(pieces(pick.title, pick.covers).find(c => c.what === pick.what), pick.ring);
    const at = +q.get('at'); if (!(at > 0)) return true; const e = real() - at * 100; if (e >= band.stands) { run.from = opening(); changed(); return true; }
    run.on = true; run.from = Math.max(e, -36e5); run.since = real(); changed(); return true;
  };
  addEventListener('hashchange', () => { fromLink(); });

  /* --- the method, drawn --- */
  const explain = () => {
    const m = peal.plain, S = m.stage, T = peal.methodName, row = m.lead.length, whole = say(m.six ? 12 * S : row * m.leads), home = m.leads === 1 ? `The course is one lead of ${row} changes.` : `The plain course is ${say(m.leads)} leads, ${whole} changes.`, cover = peal.covers > 1 ? ` The ${COUNT[peal.covers].toLowerCase()} back bells cover.` : peal.covers ? ' The tenor covers.' : '';
    if (S === 2) return `Two bells can only cross or make places. ${/^Cross/.test(T) ? 'In Cross they cross at every change, and that’s the whole method.' : `${curl(T)} has ${row} changes in a lead.`}${cover}`;
    if (m.six) return `Stedman is a principle: every bell does the same work, and there’s no treble hunting through it. The front three plain hunt on three, right for one six and wrong for the next${S > 3 ? ', while the bells above them double dodge in pairs' : ''}. At each six one bell goes out to the back, quick or slow, and another comes in.${cover} ${`The plain course is ${2 * S} sixes, ${whole} changes.`}`;
    if (/^Plain Bob/.test(T)) return `The treble plain hunts from lead to lie and back, ${row} changes to the lead. The others plain hunt too, until the treble leads: then ${S > 3 ? 'seconds is made and the bells above dodge' : 'every bell makes a place'}.${cover} ${home}`;
    if (/^Grandsire/.test(T)) return `Grandsire has two bells in the hunt, the treble and one other, plain hunting one after the other. As the treble leaves the lead, thirds is made and the bells above dodge.${cover} ${home}`;
    const kind = (T.match(/(Treble Bob|Treble Place|Surprise|Delight|Alliance)/) || [])[1];
    if (/Little/.test(T)) return `In a Little method the treble doesn’t get to the back: it turns round part of the way out, for a lead of ${row} changes, and the inside bells work round it.${cover} ${home}`;
    if (kind === 'Alliance') return `In an Alliance method the treble dodges in some positions and hunts straight through the others, for a lead of ${row} changes.${cover} ${home}`;
    if (kind === 'Treble Place') return `In a Treble Place method the treble makes places on its way out and in, for a lead of ${row} changes.${cover} ${home}`;
    if (kind) return `The treble treble bob hunts, dodging in every position on its way out to the back and in again, for a lead of ${row} changes. ${{ Surprise: 'In a Surprise method an internal place is made every time it goes from one dodging position to the next.', Delight: 'In a Delight method internal places are made at some of the times it goes from one dodging position to the next, but not all.', 'Treble Bob': 'In a Treble Bob method no internal places are made as it goes from one dodging position to the next.' }[kind]}${cover} ${home}`;
    if (m.hunts) return `The treble is the hunt bell, with ${row} changes to a lead, and the inside bells work round it.${cover} ${home}`;
    return `This is a principle: there’s no hunt bell, and every bell does the same work in turn. A division is ${row} changes.${cover} ${home}`;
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
  let lastPhase = '', hailed = -1e9;                                                              // when somebody last spoke to the body in the belfry
  const near = i => { for (const d of [2, 1, 0, -1]) { const q = peal.callAt(i + d); if (q) return CALL[q]; } return ''; };   // called just before it happens
  const tell = e => {
    const ph = phase(e), key = [ph, run.on, music, Sound.on, Sound.ready, Sound.failed, peal.total, peal.methodName, peal.set.id, own].join(), i = rowNow(e);
    if (ph === 'stood' && run.on) { run.on = false; run.from = band.stands; Sound.stop(); lastPhase = ''; }
    if (key !== lastPhase) {
      lastPhase = key; const fresh = e <= band.begins;
      $('lede').textContent = `${say(peal.total)} changes of ${peal.methodName}, on ${onBells()} of the bells of a made-up church tower. Rung by ${own ? 'you and nobody else' : 'nobody'}.`;
      $('listen').textContent = run.on && Sound.on ? 'Stand' : run.on ? 'Listen' : ph === 'stood' ? 'Ring it again' : fresh ? `Ring this ${noun()}` : 'Carry on ringing'; $('back').hidden = fresh || ph === 'stood';
      const began = new Date(real() - (run.on || !fresh ? e : -PAUSE)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
      $('boardwhen').textContent = began; $('boardby').textContent = own ? 'Rung by you and nobody else' : 'Rung by nobody';
    }
    $('wait').textContent = grim() && performance.now() - hailed < 5000 ? 'No answer.' : Sound.failed ? 'The sound of the bells didn’t load, so this is silent. Press Listen to try again.' : music && run.on && ph !== 'stood' ? `You’ve sat down to listen, and the picture keeps still. ${e < band.begins - 2 * PAUSE ? `It starts at ${clockOf(real() + band.begins - e)}.` : `It comes round at ${clockOf(real() + band.ends - e)}.`}` : ph === 'before' ? (run.on && e < band.begins - 2 * PAUSE ? `It starts in ${stamp(band.begins - e)}.` : `It takes ${span(band.ends)}.`) : ph === 'stood' ? 'That’s all. Stand.' : run.on ? `It comes round at ${clockOf(real() + band.ends - e)}, in ${span(band.ends - e)}.` : `Stood ${span(Math.max(0, e))} in, with ${span(band.ends - e)} to go.`;
    $('when').textContent = stamp(e); $('hms').textContent = ph === 'changes' ? (v => `Peal speed ${Math.floor(v / 60)}h${String(v % 60).padStart(2, '0')}`)(Math.round(wants.row * (1 + band.pace(i)) * MINUTES)) : `into the ${noun()}`;
    const call = ph === 'changes' && run.on ? near(i) : ''; $('change').className = call ? 'call' : '';
    $('change').textContent = call ? call + '!' : ph === 'before' ? 'Look to' : ph === 'rounds' ? 'Rounds' : ph === 'changes' ? `Change ${say(Math.max(1, i))}` : 'That’s all'; $('of').textContent = ph === 'before' ? 'the treble calls first' : ph === 'rounds' ? 'until the call of “Go”' : ph === 'changes' ? `of ${say(peal.total)}` : 'the conductor calls at rounds';
  };

  /* --- controls --- */
  const heard = () => { lastPhase = ''; tell(elapsed()); };
  const go = () => { if (phase(run.from) === 'stood') run.from = opening(); if (!run.on) { run.on = true; run.since = real(); } changed(); };
  const piece = () => `${pick.title}|${pick.what}`, hold = () => { keep.set('at', elapsed()); keep.set('of', piece()); };       // how far in you are, and in what
  const listen = want => {
    if (want) { if (!run.on && Sound.ready) go(); if (!Sound.on) { if (!Sound.ready) $('listen').textContent = 'Fetching the bells…'; Sound.start(() => { if (!run.on) go(); heard(); }); } }
    else { run.from = elapsed(); run.on = false; Sound.stop(); hold(); changed(); }
  };
  for (const id of ['listen', 'ringit']) for (const how of ['pointerenter', 'focus']) $(id).addEventListener(how, Sound.warm, { once: true });      // a head start
  $('listen').onclick = () => listen(!(run.on && Sound.on)); $('back').onclick = () => visit(opening());
  $('other').onclick = () => $('peals').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
  $('jumps').addEventListener('click', ev => { const j = ev.target.dataset.jump; if (!j) return; const i = rowNow(elapsed()); if (j === 'start') visit(opening()); else goRow(j === 'half' ? Math.floor(peal.total / 2) : j === 'end' ? peal.total - leadSize() : (peal.nextCall(i + 5) ?? peal.nextCall(0) ?? 5) - 5); });
  $('prev').onclick = () => goRow(Math.max(0, P.page - 1) * pageSize() + 1); $('next').onclick = () => goRow((P.page + 1) * pageSize());
  const follow = b => { followed = b; if (own) take(b); else $('take').textContent = `Ring the ${name(b)} yourself`; if (N === 12) keep.set('follow', b); for (const r of $('bells').querySelectorAll('input')) r.checked = +r.value === b; shownRow = null; told = -1; struck = null; if (P) { P.page = -1; weave(); } };
  $('bells').addEventListener('change', ev => follow(+ev.target.value));
  // walk to another place: the picture and the sound go with you
  const STREET = land.getAttribute('aria-label'), AFAR = { fen: 'The church tower seen from far out on the fen, small on a dead flat horizon under a wide sky, with its bells still turning. A straight lode with swans on it runs from your feet to the town, between fields of black earth and winter wheat, and a wind pump stands to the right. You’re on the bank in a blue coat, beside your bicycle.', valley: 'The church tower seen from up in the hills, small in the bottom of a green valley, with its bells still turning and sheep on the slopes. You’re on the hillside in a blue coat, beside your bicycle.' };
  const caption = () => land.setAttribute('aria-label', (AFAR[stand] || STREET + (!grim() ? '' : stand === 'belfry' ? ' The light has come on in the bell chamber. Somebody is tied to a post in the right-hand corner, gagged and dead.' : ' There’s no light in the bell chamber.')) + (music ? ' You’ve sat down to listen, and nothing moves.' : ''));
  const walk = (to, led) => {                                                                     // led: you were taken there, so it isn't remembered as your own choice
    const was = hero.classList.contains('afar'); if (to === 'belfry' && stand !== to) entered = performance.now(); stand = to; cameFrom = null; if (!led) keep.set('place', to); Sound.stand(to); for (const r of $('stand').querySelectorAll('input')) r.checked = r.value === to; if (!size) return;
    layout(); relight(); caption(); repaint(); if (!calm() && (was || hero.classList.contains('afar'))) for (const c of [land, works, banner]) c.animate([{ opacity: 0 }, { opacity: 1 }], 600);
  };
  if (!$('stand').querySelector(`[value="${stand}"]`)) stand = 'belfry'; walk(stand); $('stand').addEventListener('change', ev => walk(ev.target.value));
  // open unless you ask for muffles
  const muffled = () => $('halfmuffled').checked; Sound.muffles(muffled); $('muffles').addEventListener('change', Sound.jumped);
  works.addEventListener('click', ev => {
    if (hero.classList.contains('afar')) return walk('outside');                                  // the tower in the distance is the way back
    const o = works.getBoundingClientRect(), x = (ev.clientX - o.left + size.x - size.cx) / size.s, y = (ev.clientY - o.top + size.y - size.gy) / size.s, him = Scene.BODY; if (lamp().found && Math.abs(x - him.x) < him.w && y < him.y && y > him.y - him.h) { hailed = performance.now(); tell(elapsed()); if (music) setTimeout(repaint, 5100); return; } let best = 0, near = 7;                    // a bell, or its rope
    Scene.BELLS.forEach((q, k) => { const d = Math.min(Math.hypot(q.x - x, q.y - y) - q.r, y > -200 && y < 0 ? Math.abs(q.x - x) - 4 : 1e9); if (d < near) { near = d; best = k + 1; } });
    if (!best) return; const b = peal.ring.findIndex((_, j) => spot(j + 1) === best) + 1; if (b) follow(b); Sound.ring(Scene.HANG[best - 1]);
  });
  for (const r of document.querySelectorAll('[name=light]')) { r.checked = r.value === daylight; r.addEventListener('change', () => { daylight = r.value; keep.set('light', daylight); relight(); repaint(); }); }
  // how loud: full unless it's been turned down. The slats of the little louvred window close as it goes
  const volume = () => { const v = +$('volume').value, called = v === 100 ? 'Full' : v ? `${v}%` : 'Off'; $('volumesay').textContent = called; $('volume').setAttribute('aria-valuetext', called); $('louvres').style.setProperty('--shut', 1 - v / 100); Sound.volume(v / 100); };
  $('volume').value = keep.get('volume', 100); volume(); $('volume').addEventListener('input', () => { volume(); keep.set('volume', $('volume').value); });
  const sit = yes => {
    if (!yes) setRight(Sound.at); music = yes; if (yes && own) take(0); Sound.music(yes); document.body.classList.toggle('music', yes); $('music').textContent = yes ? 'Leave music mode' : 'Music mode'; caption(); clearInterval(ticking); cancelAnimationFrame(looping); looping = 0;
    if (!yes) { ticking = setInterval(() => { resync(); if (run.on) { hold(); if (document.hidden) tell(elapsed()); } }, 5000); looping = requestAnimationFrame(frame); } if (size) fit();
  };
  $('music').onclick = () => { sit(!music); keep.set('music', music ? 'on' : ''); if (music && !(run.on && Sound.on)) listen(true); };
  // the sound says how far in it is, and the page's own clock is put right by it
  const setRight = e => { if (e !== null && run.on && Math.abs(e - elapsed()) < 1000) { run.from = e; run.since = real(); } };
  const woken = e => { resync(); setRight(e); if (e === null) run.from = band.stands; hold(); lastPhase = ''; tell(elapsed()); repaint(); };
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText($('code').textContent); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Select it below to copy'; } };

  /* --- keep it all moving --- */
  const seen = {}; const watch = new IntersectionObserver(es => es.forEach(e => { seen[e.target.id] = e.isIntersecting; repaint(); }), { rootMargin: '80px' }); for (const id of ['hero', 'rows', 'peals', 'people']) watch.observe($(id));
  let slow = 0, fresh = true, drawn = 0;
  function changed(quiet) { inked = quiet ? inked : -1; shownRow = null; told = -1; lastPhase = ''; slow = 0; struck = null; leadNow = -1; fresh = true; repaint(); if (!quiet) { pulls.clear(); Sound.jumped(); } }
  const paint = beat => {
    const e = elapsed();
    if (seen.hero) { relight(); Scene.flag(banner.getContext('2d'), real(), calm()); Scene.works(works.getContext('2d'), pose(e)); }
    if (!music) { if (seen.rows || seen.hero || fresh) { showRow(e); showRoll(e); } if (seen.rows || fresh) showSheet(e); } if (seen.people || fresh) showStriking(e);
    if ((seen.peals || fresh) && Math.max(0, Math.floor((Math.max(0, rowNow(e)) - leadStart(0)) / leadSize())) !== leadNow) drawLeads(); fresh = false;
    if (beat - slow > 200) { slow = beat; tell(e); } if (own) ropesight(e);
  };
  const frame = () => { looping = requestAnimationFrame(frame); const beat = performance.now(); if (beat - drawn < 11) return; drawn = beat; paint(beat); };       // sixty times a second is plenty
  // in music mode a picture is painted only when there's something new to show, and not until somebody's looking
  function repaint() { if (!music || looping || !size) return; looping = requestAnimationFrame(() => { looping = 0; slow = 0; paint(performance.now()); }); }
  const fit = () => { layout(); ruleSheet(); weave(); drawLeads(); shownRow = null; struck = null; slow = 0; fresh = true; repaint(); };
  addEventListener('pagehide', () => { if (run.on) hold(); });
  document.addEventListener('visibilitychange', () => { resync(); inked = -1; if (!document.hidden) { Sound.wake(); repaint(); } });
  Sound.clock(() => run.on ? elapsed() : null, () => band, woken);
  Extent.open($('maximus').textContent);
  Library.open().then(() => {
  $('count').textContent = say(Library.size);
  if (!fromLink()) {
    // 'pick' is what this page kept when it opened on Yorkshire, whether or not anyone had chosen it
    const OLD = 'Yorkshire Surprise Maximus', before = keep.get('choice', null), at = parseFloat(keep.get('at', 'NaN')); let was = {};
    try { was = JSON.parse(before ?? keep.get('pick', '{}')) || {}; } catch { /* nothing chosen yet */ } const moved = before === null && was.title === OLD; if (moved) was = {};
    // From New Year's Eve to 2 January it opens on the long length of Kent. A choice made before then waits until they're over; one made on the day stands
    const NEWYEAR = '31 December to 2 January', now = real(), chosen = +keep.get('chosen', 0), of = keep.get('of', null), turning = Flags.on(NEWYEAR, now) && !(now - chosen < 2592e5 && Flags.on(NEWYEAR, chosen));
    if (was.title && !turning) alter(was);
    else { alter(turning ? { stage: 8, covers: 0, ring: 'back8', title: 'Kent Treble Bob Major', what: 'kent15840' } : { stage: 12, covers: 0, title: 'Cambridge Surprise Maximus', what: 'cambridge5042' }); keep.set('choice', was.title ? JSON.stringify(was) : ''); keep.set('chosen', 0); }
    if (at > 0 && at < band.ends && !moved && (of === null ? !turning : of === piece())) run.from = at;
  }
  let lastW = 0; new ResizeObserver(() => { if (Math.abs(innerWidth - lastW) > 1) { lastW = innerWidth; fit(); } }).observe(document.body);
  let tall = 0; new ResizeObserver(() => { if (size && Math.abs(words.offsetHeight - tall) > 4) { tall = words.offsetHeight; layout(); slow = 0; repaint(); } }).observe(words);
  new MutationObserver(() => { ruleSheet(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => ruleSheet());
  showPicks(); tell(elapsed()); fit(); sit(music); document.fonts?.ready.then(fit);
  window.LongPeal = { visit, goRow, choose, alter, pick, elapsed, Library, Find, Peal, Band, Sound, get peal() { return peal; }, get band() { return band; } };     // for the curious
  });
}
