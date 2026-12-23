/* ---------- Sound ----------
   The bells are cast in a worker as soon as the page opens. Once you press Listen, every blow in
   the next second or two is booked with the audio clock, so the striking stays steady even if the
   page is busy. */
const Sound = (() => {
  let ctx = null, bus, out, epoch, booked = 0, timer = 0, on = false, held = false, where = 'yard', ready = false, want = [], getTime = () => 0;
  const cast = [], echoes = {}, buffers = [], halls = {}, RATE = 44100;
  const foundry = document.getElementById('foundry').textContent, KINDS = ['yard', 'room', 'valley'];
  const take = d => { if (d.kind) echoes[d.kind] = d.echo; else cast[d.bell] = d; if (d.bell === 1) { ready = true; want.splice(0).forEach(f => f()); } };
  const castHere = () => {                                 // no workers allowed: do it on the page, one bell at a time
    const el = document.createElement('script'); el.textContent = foundry; document.head.append(el);
    const jobs = [...KINDS.map(kind => () => take({ kind, echo: placeEcho(kind, RATE) })), ...Array.from({ length: 12 }, (_, k) => () => take({ bell: 12 - k, ...castBell(11 - k, RATE) }))];
    const next = () => { jobs.shift()?.(); if (jobs.length) setTimeout(next, 12); }; next();
  };
  try {
    const job = `;for (const kind of ${JSON.stringify(KINDS)}) { const echo = placeEcho(kind, ${RATE}); postMessage({ kind, echo }, echo.map(h => h.buffer)); } for (let k = 11; k >= 0; k--) { const { hand, back } = castBell(k, ${RATE}); postMessage({ bell: k + 1, hand, back }, [hand.buffer, back.buffer]); }`;
    const worker = new Worker(URL.createObjectURL(new Blob([foundry + job], { type: 'text/javascript' })));
    worker.onmessage = e => { take(e.data); if (ready) worker.terminate(); };
    worker.onerror = e => { e.preventDefault(); if (!ready) { worker.terminate(); castHere(); } };
  } catch { castHere(); }
  const whenReady = f => ready ? f() : want.push(f);

  const buffer = (channels, rate = RATE) => { const b = ctx.createBuffer(channels.length, channels[0].length, rate); channels.forEach((c, k) => b.copyToChannel(c, k)); return b; };
  // an echo has to be at the device's own rate, which is often 48,000 rather than 44,100
  const echoBuffer = kind => {
    const to = ctx.sampleRate; if (to === RATE) return buffer(echoes[kind]);
    return buffer(echoes[kind].map(h => {
      const n = Math.floor(h.length * to / RATE), o = new Float32Array(n); let e = 0;
      for (let i = 0; i < n; i++) { const p = i * RATE / to, j = Math.floor(p), v = h[j] + ((h[j + 1] ?? 0) - h[j]) * (p - j); o[i] = v; e += v * v; }
      e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) o[i] *= e; return o;
    }), to);
  };
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
  const node = (kind, set = {}) => { const n = ctx['create' + kind](); for (const k in set) n[k] instanceof AudioParam ? n[k].value = set[k] : n[k] = set[k]; return n; };

  // three places to stand
  const hall = kind => {
    const [dry, wet, level] = { yard: [.8, .55, .5], room: [.42, .8, .3], valley: [.12, 1, .115] }[kind];
    const enter = node('Gain'), leave = node('Gain', { gain: 0 }), echo = node('Convolver', { normalize: false, buffer: echoBuffer(kind) }), trim = node('Gain', { gain: level });
    let head = enter;
    if (kind === 'room') { const a = node('BiquadFilter', { type: 'lowpass', frequency: 1250, Q: .6 }), b = node('BiquadFilter', { type: 'peaking', frequency: 240, Q: .8, gain: 3.5 }); chain(enter, a, b); head = b; }
    if (kind === 'valley') { const a = node('BiquadFilter', { type: 'lowpass', frequency: 1900, Q: .5 }), b = node('BiquadFilter', { type: 'highpass', frequency: 170, Q: .5 }); chain(enter, a, b); head = b; }
    chain(head, node('Gain', { gain: dry }), trim); chain(head, echo, node('Gain', { gain: wet }), trim); trim.connect(leave);
    if (kind === 'valley') for (const [f, depth] of [[.13, .2], [.31, .13], [.07, .16]]) { const o = node('Oscillator', { frequency: f }), d = node('Gain', { gain: depth * level }); chain(o, d).start(); d.connect(trim.gain); }   // the wind carries it
    leave.connect(out); return { enter, leave };
  };
  const stand = kind => {
    where = kind; if (!ctx) return;
    halls[kind] ||= hall(kind);
    const t = ctx.currentTime;
    for (const k in halls) { const h = halls[k], here = k === kind; if (here) bus.connect(h.enter); h.leave.gain.cancelScheduledValues(t); h.leave.gain.setTargetAtTime(here ? 1 : 0, t, .25); if (!here) setTimeout(() => { if (where !== k) try { bus.disconnect(h.enter); } catch { /* already gone */ } }, 1500); }
  };

  const open = () => {
    if (ctx) return;
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' });
    out = node('Gain', { gain: .95 }); chain(out, node('DynamicsCompressor', { threshold: -11, knee: 10, ratio: 5, attack: .004, release: .22 }), ctx.destination);
    bus = node('Gain');
  };
  const fit = () => { if (!buffers.length) for (let b = 1; b <= 12; b++) buffers[b] = [buffer([cast[b].hand]), buffer([cast[b].back])], cast[b] = null; if (!halls[where]) stand(where); };

  // everything booked since the last jump goes through one gain, so a jump can hush it
  const fresh = () => {
    if (epoch) { const old = epoch; old.g.gain.setTargetAtTime(0, ctx.currentTime, .07); setTimeout(() => { old.src.forEach(s => { try { s.stop(); } catch { /* finished */ } }); old.g.disconnect(); }, 600); }
    const g = node('Gain'); g.connect(bus); epoch = { g, src: new Set(), pan: Array.from({ length: 13 }, (_, b) => { const p = node('StereoPanner', { pan: b ? ((b - 1) / 11 - .5) * 1.1 : 0 }); p.connect(g); return p; }) };
    booked = -Infinity;
  };
  const blow = (b, back, at, level = 1) => {
    const s = node('BufferSource', { buffer: buffers[b][back] }), g = node('Gain', { gain: level }), e = epoch;
    chain(s, g, e.pan[b]); s.start(at); e.src.add(s); s.onended = () => { e.src.delete(s); g.disconnect(); };
  };
  // no two blows by hand are quite alike; these always vary the same way, so everyone hears the same ringing
  const wobble = (i, b, k) => { const s = Math.sin(i * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
  // where the audio clock stands against the page's: averaged, because each single reading is a few milliseconds out
  let gap = null;
  const align = () => {
    const p = performance.now(), ts = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null;
    const g = ts && ts.contextTime > 0 && ts.performanceTime > 0 && Math.abs(p - ts.performanceTime) < 400 ? ts.performanceTime - ts.contextTime * 1000 : p - ctx.currentTime * 1000;
    gap = gap === null || Math.abs(g - gap) > 90 ? g : gap + (g - gap) * .06; return p;
  };
  const book = () => {
    if (!on || held || !ctx || ctx.state !== 'running') return;
    const perf = align(), now = getTime(), until = now + (document.hidden ? 4200 : 1400), from = Math.max(booked, now - 20), E = Extent;
    const a = Math.max(0, E.at(from).i), z = Math.min(E.TOTAL, E.at(until).i + 1);
    for (let i = a; i <= z; i++) { const row = E.rowAt(i); for (let p = 0; p < 12; p++) { const at = E.strike(i, p); if (at < from || at >= until) continue; const b = row[p], late = (wobble(i, b, 1) + wobble(i, b, 2) + wobble(i, b, 3) - 1.5) * 15; blow(b, i & 1, Math.max(ctx.currentTime, (perf + at + late - now - gap) / 1000), .88 + wobble(i, b, 4) * .24); } }
    booked = until;
  };

  return {
    clock: f => { getTime = f; },
    get on() { return on; }, get ready() { return ready; },
    start: then => { open(); ctx.resume(); whenReady(() => { fit(); fresh(); on = true; clearInterval(timer); timer = setInterval(book, 200); ctx.resume().then(book); then && then(); }); },
    stop: () => { on = false; clearInterval(timer); if (epoch) fresh(); },
    hold: h => { held = h; if (h && on && ctx) fresh(); },
    jumped: () => { if (on && ctx) { fresh(); book(); } },
    ring: b => { open(); ctx.resume(); whenReady(() => { fit(); if (!epoch) fresh(); blow(b, 0, ctx.currentTime + .01, 1); }); },
    stand, get where() { return where; }, get context() { return ctx; }
  };
})();
