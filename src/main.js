/* ---------- The page ----------
   Everything hangs off one number, the time. "Live" means the real time; otherwise you are
   visiting some other moment, and time runs on from there. */
{
  const $ = id => document.getElementById(id), E = Extent, say = n => n.toLocaleString('en-GB'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const keep = { get: (k, d) => { try { return localStorage.getItem('longpeal.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('longpeal.' + k, v); } catch { /* private window */ } } };

  /* --- time --- */
  let skew = Date.now() - performance.now();
  const resync = () => { const d = Date.now() - performance.now(); if (Math.abs(d - skew) > 40) skew = d; };
  const real = () => performance.now() + skew;
  const play = { live: true, from: 0, since: 0 };
  const time = () => play.live ? real() : play.from + real() - play.since;
  const visit = (t, quiet) => { play.live = false; play.from = Math.min(Math.max(t, E.START - 6000), E.END + 9000); play.since = real(); changed(quiet); };
  const goLive = () => { play.live = true; changed(); };
  const FINISH = E.strike(E.TOTAL, 11);
  const phase = t => t < E.START ? 'before' : t > FINISH + 1500 ? 'after' : 'ringing';

  const cache = new Map();
  const row = i => { let r = cache.get(i); if (!r) { if (cache.size > 900) cache.clear(); cache.set(i, r = E.rowAt(i)); } return r; };
  const spell = r => r.map(E.name).join(' ');

  const fDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fTime = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
  const fStrip = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const fShort = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), fHM = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });
  const clockOf = t => { const d = new Date(t), s = d.getMinutes() + d.getSeconds(); return s || d.getHours() % 12 ? fTime.format(t).replace(/^0:/, '12:') : d.getHours() ? 'noon' : 'midnight'; };
  const dayOf = t => fDay.format(t).replace(',', '');

  /* --- the picture --- */
  const hero = $('hero'), land = $('land'), works = $('works'), words = $('words');
  let size = null, lightKey = '', followed = +keep.get('follow', 12), holdHour = null;
  const layout = () => {
    const W = hero.clientWidth, view = innerHeight, wide = W >= 1000; let H, gy, s, cx, roof;
    hero.classList.toggle('wide', wide);
    if (wide) { H = Math.max(590, Math.min(940, view - $('strip').offsetHeight)); gy = H - 68; s = Math.min(1.12, (gy - 12) / 742); cx = Math.max(W * .57, 294 * s + 400); roof = 0; }
    else { roof = words.offsetTop + words.offsetHeight + 6; s = Math.min((W - 10) / 590, Math.max(420, view * .66) / 742, 1); H = Math.round(roof + 742 * s + 58); gy = H - 54; cx = W / 2; }
    hero.style.height = H + 'px';
    const dpr = Math.min(2, devicePixelRatio || 1);
    land.width = W * dpr; land.height = H * dpr; land.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    const x = Math.floor(cx - 232 * s), y = Math.floor(gy - 562 * s), w = Math.ceil(464 * s), h = Math.ceil(562 * s);        // the moving layer only covers the inside of the tower
    works.width = w * dpr; works.height = h * dpr; works.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; works.getContext('2d').setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
    size = { W, H, cx, gy, s, wide, roof: wide ? 0 : roof - 34, x, y }; Scene.size(size); lightKey = '';
  };
  const relight = t => {
    if (holdHour !== null) t = Math.floor(t / 864e5) * 864e5 + holdHour;                  // while dragging through years, keep the same hour of day
    const sun = Sky.sunAt(t), moon = Sky.moonAt(t), key = [Math.round(sun.alt * 5), Math.round(moon.az * 2), Math.floor(t / 6e4)].join();
    if (key === lightKey) return; lightKey = key;
    const light = Scene.lightAt(sun, moon, t), d = new Date(t); light.localHour = d.getHours() + d.getMinutes() / 60;
    const ground = Scene.land(land.getContext('2d'), t, light); $('stand').style.color = Scene.lum(ground) > .19 ? '#15173a' : '#fff';
    // letters go dark on a bright sky and light on a dark one
    const horizon = size.gy - 100, at = y => { const v = Math.min(1, Math.max(0, y / horizon)) ** 1.2 * 3, k = Math.min(2, Math.floor(v)); return Scene.mix(light.sky[k], light.sky[k + 1], v - k); };
    for (const el of words.querySelectorAll('[data-ink]')) {
      const y = words.offsetTop + el.offsetTop, h = el.offsetHeight, l = [at(y + h * .1), at(y + h * .9)].map(Scene.lum), white = Math.min(...l.map(v => 1.05 / (v + .05))), navy = Math.min(...l.map(v => (v + .05) / .0596));
      el.style.color = navy > white ? '#15173a' : '#fff'; el.style.setProperty('--halo', Scene.css(at(y + h / 2), .9));
    }
  };
  const blows = (b, i) => { const out = []; for (let k = Math.max(0, i - 2); k <= Math.min(E.TOTAL, Math.max(0, i) + 2); k++) out.push({ at: E.strike(k, row(k).indexOf(b)), hand: !(k & 1) }); return out; };
  const REST = .4, swingTongue = (q, t) => { const u = Math.min(1, Math.max(0, (t - q.at) / 260 + 1)); return (q.hand ? 1 : -1) * REST * (u * u * (3 - 2 * u) * 2 - 1); };
  const pose = t => {
    const turn = [], hot = [], tongue = [], i = Math.min(E.TOTAL, E.at(t).i);
    for (let b = 1; b <= 12; b++) {
      const q = blows(b, i); let last = null, next = q[0]; for (const x of q) { if (x.at <= t) last = x; else { next = x; break; } }
      hot.push(last ? Math.exp(-(t - last.at) / 190) : 0);
      if (still.matches) { turn.push(0); tongue.push(-REST); continue; }
      turn.push(Scene.angle(b, q, t));
      tongue.push(next && next.at > t && next.at - t < 260 ? swingTongue(next, t) : last ? (last.hand ? REST : -REST) : -REST);
    }
    return { turn, hot, tongue, follow: followed };
  };

  /* --- the row being rung, in figures --- */
  const figures = $('row'); figures.innerHTML = Array.from({ length: 12 }, () => '<li></li>').join('');
  const cells = [...figures.children]; let shownRow = null, shownBlow = -1;
  const showRow = t => {
    const ph = phase(t); let { i, blow } = E.at(t); if (ph === 'before') { i = 0; blow = -1; } if (i > E.TOTAL) { i = E.TOTAL; blow = 12; }
    const n = Math.min(11, Math.floor(blow));
    if (i !== shownRow) { const r = row(i); cells.forEach((c, p) => { c.textContent = E.name(r[p]); c.className = (r[p] === 1 ? 'treble ' : '') + (r[p] === followed ? 'mine ' : ''); }); shownRow = i; shownBlow = -1; }
    if (n !== shownBlow) { cells.forEach((c, p) => { c.classList.toggle('rung', p <= n); }); shownBlow = n; }
  };

  /* --- a page of rows --- */
  const sheet = $('sheet'), scroller = $('scroller'), cursor = $('cursor'); let P = null, inked = -1, touchedAt = 0, column = -1;
  const inkOf = name => getComputedStyle($('rows')).getPropertyValue(name).trim();
  const ruleSheet = () => {
    const full = scroller.clientWidth, col = full / 11 >= 102 ? full / 11 : 122, W = Math.round(col * 11), pitch = (col - 16) / 11.9, line = Math.max(16, Math.min(18, pitch * 2)), H = Math.round(line * 24 + 20), dpr = Math.min(2, devicePixelRatio || 1);
    sheet.width = W * dpr; sheet.height = H * dpr; sheet.style.width = W + 'px'; sheet.style.height = H + 'px';
    P = { g: sheet.getContext('2d'), col, pitch, line, W, H, dpr, font: Math.min(17, pitch * 1.72) + 'px Radley, Georgia, serif', c: { ink: inkOf('--ink'), red: inkOf('--red'), blue: inkOf('--line'), ghost: +inkOf('--ghost') } };
    cursor.style.width = col - 6 + 'px'; cursor.style.height = line + 'px'; inked = -1; column = -1; P.page = -1;
  };
  const spotOf = (r, p) => [Math.floor(r / 24) * P.col + 8 + (p + .5) * P.pitch, (r % 24) * P.line + 10 + P.line / 2];
  const stroke = (g, bell, base, a, z, colour, alpha, width) => {                          // the path of one bell from row a to row z of the page
    g.strokeStyle = colour; g.globalAlpha = alpha; g.lineWidth = width; g.lineJoin = 'round'; g.beginPath();
    for (let r = a; r <= z; r++) { const [x, y] = spotOf(r, row(base + r).indexOf(bell)); r === a || r % 24 === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke(); g.globalAlpha = 1;
  };
  const figure = (g, bell, r, p, alpha) => { const [x, y] = spotOf(r, p); g.globalAlpha = alpha; g.fillStyle = bell === 1 ? P.c.red : bell === followed ? P.c.blue : P.c.ink; g.fillText(E.name(bell), x, y); g.globalAlpha = 1; };
  const showSheet = t => {
    if (!P) return;
    const ph = phase(t); let { i, blow } = E.at(t); if (ph === 'before') { i = 0; blow = -1; } if (i >= E.TOTAL) { i = E.TOTAL - 1; blow = 12; }
    const page = Math.floor(i / E.PAGE), base = page * E.PAGE, upto = (i - base) * 12 + Math.min(11, Math.floor(blow)), g = P.g;
    g.font = P.font; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (page !== P.page || upto < inked || upto - inked > 60) {
      P.page = page; g.setTransform(P.dpr, 0, 0, P.dpr, 0, 0); g.clearRect(0, 0, P.W, P.H);
      const full = Math.floor((upto + 1) / 12);
      for (const [b, c] of [[1, P.c.red], [followed, P.c.blue]]) { stroke(g, b, base, 0, 263, c, .26, 1.4); if (full > 1) stroke(g, b, base, 0, full - 1, c, .95, 1.9); }
      for (let r = 0; r < 264; r++) { const R = row(base + r); for (let p = 0; p < 12; p++) figure(g, R[p], r, p, r * 12 + p <= upto ? 1 : P.c.ghost); }
      inked = upto; $('pageno').textContent = say(page + 1); $('prev').disabled = page === 0; $('next').disabled = page >= E.TOTAL / E.PAGE - 1;
    }
    for (let k = inked + 1; k <= upto; k++) {
      const r = Math.floor(k / 12), p = k % 12, b = row(base + r)[p];
      if ((b === 1 || b === followed) && r % 24) { g.globalCompositeOperation = 'destination-over'; stroke(g, b, base, r - 1, r, b === 1 ? P.c.red : P.c.blue, .95, 1.9); g.globalCompositeOperation = 'source-over'; }
      figure(g, b, r, p, 1);
    }
    inked = upto;
    const r = i - base, c = Math.floor(r / 24); cursor.style.transform = `translate(${c * P.col + 3}px, ${(r % 24) * P.line + 10}px)`; cursor.style.opacity = ph === 'ringing' ? 1 : 0;
    if (c !== column) { column = c; if (P.W > scroller.clientWidth + 2 && Date.now() - touchedAt > 15000) scroller.scrollTo({ left: Math.max(0, (c + .5) * P.col - scroller.clientWidth / 2), behavior: still.matches ? 'auto' : 'smooth' }); }
  };
  for (const ev of ['pointerdown', 'wheel', 'touchmove']) scroller.addEventListener(ev, () => { touchedAt = Date.now(); }, { passive: true });
  sheet.addEventListener('click', e => { const b = sheet.getBoundingClientRect(), r = Math.floor((e.clientX - b.left) / P.col) * 24 + Math.min(23, Math.max(0, Math.floor((e.clientY - b.top - 10) / P.line))); visit(E.strike(P.page * E.PAGE + r, 0) - 60); });

  /* --- the clock with ten hands --- */
  const LINES = ['I am home every minute.', 'I am home every eleven.', 'I am gone as long as a film.', 'I go out after supper and come home for lunch.', 'I go on Monday and I am back by Saturday.', 'I go at Christmas and come home in February.', 'I go at Christmas and come home for harvest.', 'I leave a baby and come home to a chatterbox.', 'I leave a toddler and come home to a teenager.', 'I go out once, and I come home once.'];
  const SPANS = ['1 minute', '11 minutes', '1 hour 50 minutes', '16½ hours', '5½ days', '38½ days', '231 days', '3 years 2 months', '12 years 8 months', '38 years'];
  const staves = $('staves');
  staves.innerHTML = LINES.map((line, k) => `<li><span class="bellno">${E.name(k + 1)}</span><div class="says"><p class="cast">${line}</p><p class="span">${SPANS[k]}</p></div><div class="stave"><svg aria-hidden="true"><path class="trips"/><path class="tripsdone"/><path class="to"/><path class="done"/><circle r="7"/></svg><input type="range" id="hand${k + 1}" min="0" max="1" step="any" aria-label="Bell ${k + 1}, a trip of ${SPANS[k]}"></div><p class="home"><span>Home</span> <b id="home${k + 1}"></b></p></li>`).join('');
  const hands = LINES.map((_, k) => { const li = staves.children[k], n = 12 - k; return { li, n, svg: li.querySelector('svg'), to: li.querySelector('.to'), done: li.querySelector('.done'), trips: li.querySelector('.trips'), past: li.querySelector('.tripsdone'), dot: li.querySelector('circle'), input: li.querySelector('input'), home: $('home' + (k + 1)), rows: E.HOME[k + 1], step: k ? 2 : 1, pts: [] }; });
  const ruleStaves = () => { for (const h of hands) { const W = h.svg.clientWidth, H = h.svg.clientHeight, m = 9; h.W = W; h.pts = []; for (let j = 0; j <= 2 * h.n; j++) { const q = j % (2 * h.n), p = q < h.n ? q : 2 * h.n - 1 - q; h.pts.push([m + j / (2 * h.n) * (W - 2 * m), H - m - 3 - p / (h.n - 1) * (H - 2 * m - 3)]); } h.to.setAttribute('d', 'M' + h.pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'));
    // underneath, each trip made by the bell before
    const k = hands.indexOf(h), n = k ? h.n : 24, w = (W - 2 * m) / n, up = k ? H * .4 : 7; h.hump = Array.from({ length: n }, (_, j) => { const a = m + j * w, f = v => v.toFixed(1); return k ? `M${f(a + 1)} ${H - 2}L${f(a + w * .46)} ${f(H - 2 - up)}H${f(a + w * .54)}L${f(a + w - 1)} ${H - 2}Z` : `M${f(a + 1.5)} ${H - 2}V${H - 2 - up}H${f(a + w - 1.5)}V${H - 2}Z`; }); h.trips.setAttribute('d', h.hump.join('')); h.count = -1;
  } };
  let dragging = null;
  const showHands = t => {
    const ph = phase(t), rows = ph === 'before' ? 0 : Math.min(E.TOTAL, (t - E.START) / E.ROW);
    hands.forEach((h, k) => {
      const base = Math.min(Math.floor(rows / h.rows), E.TOTAL / h.rows - 1) * h.rows, f = Math.min(1, (rows - base) / h.rows), v = f * 2 * h.n, j = Math.min(2 * h.n - 1, Math.floor(v)), [a, b] = [h.pts[j], h.pts[j + 1]], x = a[0] + (b[0] - a[0]) * (v - j), y = a[1] + (b[1] - a[1]) * (v - j);
      h.dot.setAttribute('cx', x.toFixed(1)); h.dot.setAttribute('cy', y.toFixed(1)); h.done.setAttribute('d', 'M' + h.pts.slice(0, j + 1).concat([[x, y]]).map(p => p.map(q => q.toFixed(1)).join(' ')).join('L'));
      const c = Math.floor(f * h.hump.length + 1e-6); if (c !== h.count) { h.count = c; h.past.setAttribute('d', h.hump.slice(0, c).join('')); }
      if (dragging !== k) h.input.value = f;
      const at = E.START + (base + h.rows) * E.ROW, left = at - t; h.home.textContent = left < 36e5 * 20 ? (left < 36e5 ? clockOf(at) : fHM.format(at)) : fShort.format(at);
    });
  };
  hands.forEach((h, k) => {
    const from = () => { const t = Math.max(E.START, Math.min(FINISH, time())); return Math.min(Math.floor((t - E.START) / E.ROW / h.rows + 1e-9), E.TOTAL / h.rows - 1) * h.rows; };
    let base = 0;
    h.input.addEventListener('pointerdown', () => { dragging = k; Sound.hold(true); base = from(); const t = time(); holdHour = k >= 4 ? ((t % 864e5) + 864e5) % 864e5 : null; });
    h.input.addEventListener('input', () => { if (dragging !== k) base = from(); visit(E.START + (base + Math.min(.9999999, +h.input.value) * h.rows) * E.ROW, dragging === k); });
    for (const ev of ['pointerup', 'pointercancel', 'change']) h.input.addEventListener(ev, () => { if (dragging === k) { dragging = null; holdHour = null; Sound.hold(false); changed(); } });
    h.input.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); visit(time() + d * h.rows / (2 * h.n) * h.step * E.ROW); } });
  });

  /* --- an order of your own --- */
  const picks = [], NAMED = { rounds: '1234567890ET', queens: '13579E24680T', kings: 'E9753124680T', tittums: '172839405E6T', back: 'TE0987654321' }, read = s => [...s].map(c => '1234567890ET'.indexOf(c) + 1);
  $('taps').innerHTML = Array.from({ length: 12 }, (_, k) => `<button type="button" data-bell="${k + 1}" aria-label="Bell ${k + 1}"><svg viewBox="0 0 60 64" aria-hidden="true"><circle class="tongue" cx="30" cy="57" r="5"/><path d="M25 3h10v4c7 1 9 6 10 14 1 13 4 20 12 28v6H3v-6c8-8 11-15 12-28 1-8 3-13 10-14z"/><path class="rim" d="M7.500 49.500h45"/></svg><b>${E.name(k + 1)}</b></button>`).join('');
  $('slots').innerHTML = Array.from({ length: 12 }, () => '<li></li>').join('');
  const taps = [...$('taps').children], slots = [...$('slots').children];
  const when = i => { const t = E.strike(i, 0); return { t, day: dayOf(t), at: clockOf(t) }; };
  let mine = null;
  const showPicks = () => {
    taps.forEach(b => { b.disabled = picks.includes(+b.dataset.bell); }); slots.forEach((s, k) => { s.textContent = picks[k] ? E.name(picks[k]) : ''; });
    $('undo').disabled = !picks.length; const done = picks.length === 12; $('answer').hidden = !done; $('ask').hidden = done;
    if (!done) { $('ask').textContent = picks.length ? `${12 - picks.length} to go.` : 'Tap the first bell.'; mine = null; return; }
    mine = E.indexOf(picks); const { t, day, at } = when(mine), past = real() > t, rounds = mine === 0;
    $('verb').textContent = rounds ? 'That’s rounds. It rings first, and once more to finish, on' : past ? 'Rung once, on' : 'Rings once, on'; $('day').textContent = rounds ? dayOf(E.END) : day; $('hour').textContent = rounds ? clockOf(E.END) : at;
    $('where').textContent = rounds ? '' : `Page ${say(Math.floor(mine / E.PAGE) + 1)}, change ${say(mine)}.`; keep.set('mine', picks.map(E.name).join(''));
  };
  const setPicks = r => { picks.splice(0, 12, ...r); showPicks(); };
  $('taps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; picks.push(+b.dataset.bell); Sound.ring(+b.dataset.bell); showPicks(); if (picks.length === 12) $('goto').focus({ preventScroll: true }); });
  $('undo').onclick = () => { picks.pop(); showPicks(); }; $('clear').onclick = () => setPicks([]);
  $('named').addEventListener('click', e => { const n = e.target.dataset.row; if (!n) return; let r = NAMED[n] && read(NAMED[n]); if (!r) { r = E.rowAt(0); for (let k = 11; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [r[k], r[j]] = [r[j], r[k]]; } } setPicks(r); });
  // the calendar and link buttons: inside Claude the page has to ask before it can hand over a file; anywhere else a browser just saves it
  const alone = self === top, ics = () => {
    const at = E.strike(mine || E.TOTAL, 0), z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Long Peal//EN', 'BEGIN:VEVENT', `UID:long-peal-${mine}`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(at)}`, `DTEND:${z(at + 6e4)}`, `SUMMARY:The bells ring ${spell(picks)}`, 'DESCRIPTION:Your order in The Long Peal\\, rung once in thirty-eight years.', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Your order rings in ten minutes', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  };
  const offer = save => { $('diary').hidden = false; $('diary').onclick = () => save('my-order.ics', ics()); };
  if (alone && !window.claude) offer((name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
  else window.claude?.use?.('downloads').then(d => { if (d) offer(async (filename, data) => { try { await d.save({ filename, data }); } catch { /* they said no */ } }); }).catch(() => {});
  if (alone && !window.claude) { const b = $('link'); b.hidden = false; b.onclick = async () => { const url = location.href.split('#')[0] + '#' + picks.map(E.name).join(''); try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } catch { b.textContent = url; } setTimeout(() => { b.textContent = 'Copy a link to it'; }, 2500); }; }
  const fromLink = () => { const s = location.hash.slice(1).toUpperCase(); if (!/^[0-9ET]{12}$/.test(s) || new Set(s).size !== 12) return; setPicks(read(s)); $('yours').scrollIntoView(); };      // the-page#13579E24680T opens on that order
  addEventListener('hashchange', fromLink);
  const toTop = () => hero.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
  $('goto').onclick = () => { if (mine === null) return; visit(E.strike(mine || E.TOTAL, 0) - 2 * E.ROW - 300); listen(true); toTop(); };

  /* --- or a moment --- */
  const pick = $('moment'), pad = n => String(n).padStart(2, '0'), local = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  pick.min = local(E.START); pick.max = local(E.END);
  const showMoment = () => { const t = new Date(pick.value).getTime(), ok = t >= E.START && t <= E.END; $('momentrow').textContent = ok ? spell(E.rowAt(E.at(t).i)) : ''; $('momentsay').textContent = ok ? 'is being rung at that moment.' : 'Pick a time between Christmas Day 2026 and Christmas Day 2064.'; $('momentgo').hidden = !ok; };
  pick.addEventListener('input', showMoment); $('momentgo').onclick = () => { visit(new Date(pick.value).getTime()); listen(true); toTop(); };

  /* --- small extents, drawn whole --- */
  const small = (N, i) => { let v = i; const d = []; for (let n = N; n >= 3; n--) { d[n] = v % (2 * n); v = 2 * Math.floor(v / (2 * n)); } let a = [N - 1, N]; for (let n = 3; n <= N; n++) { const b = new Array(n); b[E.hunt(n, d[n], 0)] = N + 1 - n; for (let p = 1; p < n; p++) b[E.hunt(n, d[n], p)] = a[p - 1]; a = b; } return a; };
  const weave = () => {
    for (const c of document.querySelectorAll('canvas[data-bells]')) {
      const N = +c.dataset.bells, W = c.clientWidth, H = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'); c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      let total = 1; for (let k = 2; k <= N; k++) total *= k; const m = 6, X = r => m + r / total * (W - 2 * m), Y = p => m + p / (N - 1) * (H - 2 * m), path = Array.from({ length: N + 1 }, () => []);
      for (let r = 0; r <= total; r++) small(N, r % total).forEach((b, p) => path[b].push([X(r), Y(p)]));
      const wide = Math.max(.9, Math.min(5, (W - 2 * m) / total * .3)), tone = ['', '#ff6a5c', '#ffd166', '#9fd3c7', '#c9b6ff', '#ffffff', '#ffffff'];
      for (let b = N; b >= 1; b--) { g.strokeStyle = tone[b]; g.globalAlpha = b === 1 ? 1 : b < 5 ? .85 : .5; g.lineWidth = b === 1 ? wide * 1.25 : wide; g.lineJoin = 'round'; g.beginPath(); path[b].forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
      if (N === 6) $('miles').textContent = say(Math.round((W - 2 * m) / total * .2645833e-6 * E.TOTAL / 1.609344));
    }
  };

  /* --- the words --- */
  const part = (n, w) => `${say(n)} ${w}${n === 1 ? '' : 's'}`;
  const countdown = ms => { let s = Math.max(0, Math.ceil(ms / 1000)); const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60; return [d && part(d, 'day'), (d || h) && part(h, 'hour'), (d || h || m) && part(m, 'minute'), part(s, 'second')].filter(Boolean).join(', '); };
  const abroad = new Date(E.START).getHours() ? ' in England' : '';
  let lastPhase = '';
  const tell = t => {
    const ph = phase(t), now = phase(real()), key = ph + now + play.live; let { i } = E.at(t); i = Math.max(0, Math.min(E.TOTAL, i));
    if (key !== lastPhase) {
      lastPhase = key;
      $('lede').textContent = { before: `Twelve bells will ring every order they can be rung in, once each, without stopping. They start at midnight${abroad} on Christmas Day, and finish at midnight on Christmas Day 2064.`, ringing: `Twelve bells are ringing every order they can be rung in, once each, without stopping. They started at midnight on Christmas Day 2026, and finish at midnight on Christmas Day 2064.`, after: 'Twelve bells rang every order they can be rung in, once each, without stopping. It took thirty-eight years.' }[now];
      $('back').hidden = play.live; $('listen').textContent = Sound.on ? 'Stop listening' : play.live && now === 'before' ? 'Hear how it will start' : now === 'after' && play.live ? 'Hear how it ended' : 'Listen';
      $('done').textContent = now === 'after' ? 'Came round, as arranged' : 'Not yet'; $('going').textContent = now === 'before' ? 'will be' : 'were';
    }
    $('wait').textContent = !play.live ? `You’ve gone to ${dayOf(t)}, ${clockOf(t)}.` : now === 'before' ? `They start in ${countdown(E.START - t)}.` : now === 'ringing' ? `${countdown(E.END - t).split(', ').slice(0, 2).filter(x => !/^0 /.test(x)).join(' and ')} still to ring.` : 'That’s all. Stand.';
    $('when').textContent = fStrip.format(t).replace(',', ''); $('hms').textContent = clockOf(t);
    $('change').textContent = ph === 'before' ? 'Look to' : ph === 'after' ? 'That’s all' : i === 0 ? 'Rounds' : `Change ${say(i)}`; $('of').textContent = ph === 'before' ? 'is the call before they start' : ph === 'after' ? 'is the call when it comes round' : `of ${say(E.TOTAL)}`;
  };

  /* --- controls --- */
  const heard = () => { lastPhase = ''; tell(time()); };
  const listen = want => {
    if (want && !Sound.on) { $('listen').textContent = Sound.ready ? 'Stop listening' : 'Tuning the bells…'; Sound.start(heard); } else if (!want && Sound.on) { Sound.stop(); heard(); }
  };
  $('listen').onclick = () => { if (Sound.on) return listen(false); if (play.live && phase(real()) === 'before') visit(E.START - 2600); if (play.live && phase(real()) === 'after') visit(E.END - 32 * E.ROW); listen(true); };
  $('back').onclick = goLive;
  $('jumps').addEventListener('click', e => { const j = e.target.dataset.jump; if (!j) return; if (j === 'now') goLive(); else visit({ start: E.START - 2600, half: E.START + (E.END - E.START) / 2 - 2 * E.ROW, end: E.END - 24 * E.ROW }[j]); toTop(); });
  $('prev').onclick = () => visit(E.strike(Math.max(0, P.page - 1) * E.PAGE, 0) - 60); $('next').onclick = () => visit(E.strike((P.page + 1) * E.PAGE, 0) - 60);
  const follow = b => { followed = b; keep.set('follow', b); for (const r of $('bells').querySelectorAll('input')) r.checked = +r.value === b; shownRow = null; if (P) P.page = -1; };
  $('bells').insertAdjacentHTML('beforeend', Array.from({ length: 11 }, (_, k) => `<label><input type="radio" name="follow" id="follow${k + 2}" value="${k + 2}"><span>${E.name(k + 2)}</span></label>`).join(''));
  $('bells').addEventListener('change', e => follow(+e.target.value)); follow(followed);
  for (const r of document.querySelectorAll('[name=stand]')) { r.checked = r.value === keep.get('stand', 'yard'); r.addEventListener('change', () => { keep.set('stand', r.value); Sound.stand(r.value); }); } Sound.stand(keep.get('stand', 'yard'));
  works.addEventListener('click', e => { const b = works.getBoundingClientRect(), x = (e.clientX - b.left + size.x - size.cx) / size.s, y = (e.clientY - b.top + size.y - size.gy) / size.s; let best = null, near = 1e9; Scene.BELLS.forEach((q, k) => { const d = Math.min(Math.hypot(q.x - x, q.y - y) - q.r, y > -200 && y < 0 ? Math.abs(q.x - x) - 4 : 1e9); if (d < near) { near = d; best = k + 1; } }); if (near < 8) { if (best > 1) follow(best); Sound.ring(best); } });

  /* --- keep it all moving --- */
  const seen = {}; const watch = new IntersectionObserver(es => es.forEach(e => { seen[e.target.id] = e.isIntersecting; }), { rootMargin: '80px' }); for (const id of ['hero', 'rows', 'clock']) watch.observe($(id));
  let slow = 0, fresh = true, drawn = 0;
  const changed = quiet => { inked = quiet ? inked : -1; shownRow = null; lastPhase = ''; slow = 0; if (!quiet) Sound.jumped(); };
  const frame = () => {
    requestAnimationFrame(frame); const beat = performance.now(); if (beat - drawn < 11) return; drawn = beat; const t = time();   // sixty times a second is plenty
    if (seen.hero) Scene.works(works.getContext('2d'), pose(t));
    if (seen.rows || seen.hero) showRow(t); if (seen.rows || fresh) showSheet(t); if (seen.clock || fresh) showHands(t); fresh = false;
    if (beat - slow > (dragging !== null ? 90 : 240)) { slow = beat; tell(t); if (seen.hero || dragging !== null) relight(t); }
  };
  const fit = () => { layout(); ruleSheet(); ruleStaves(); weave(); shownRow = null; slow = 0; fresh = true; };
  let lastW = 0; new ResizeObserver(() => { if (Math.abs(innerWidth - lastW) > 1 || size && size.wide) { lastW = innerWidth; fit(); } }).observe(document.body);
  new MutationObserver(() => { ruleSheet(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => ruleSheet());
  document.addEventListener('visibilitychange', () => { resync(); lightKey = ''; inked = -1; if (Sound.on && !document.hidden) Sound.context.resume(); }); setInterval(resync, 5000);
  Sound.clock(time); const saved = keep.get('mine', ''); if (/^[0-9ET]{12}$/.test(saved) && new Set(saved).size === 12) setPicks(read(saved)); else showPicks();
  pick.value = local(new Date(2027, 0, 1).getTime()); showMoment();
  const hot = window.claude?.hot, start = was => {                                         // pick up where you were if the page is replaced by a newer version
    if (Array.isArray(was?.picks)) setPicks(was.picks); if (was?.moment) { pick.value = was.moment; showMoment(); } if (was?.at) visit(was.at);
  };
  hot?.snapshot?.(() => ({ picks: [...picks], moment: pick.value, at: play.live ? null : time() }));
  tell(time()); fit(); requestAnimationFrame(frame); document.fonts?.ready.then(fit); hot?.ready ? hot.ready(start) : start(hot?.data ?? {}); fromLink();
  window.LongPeal = { visit, goLive, time, Extent: E };                                   // for the curious
}
