/* ---------- Sound ----------
   The bells come from recordings made at Great St Mary's (see bells/), packed in one file
   that isn't fetched until it's wanted. Once you press Listen, every
   blow in the next second or two is booked with the audio clock, so the striking stays exactly as the band rang it
   even if the page is busy. */
const Sound = (() => {
  let ctx = null, bus, knocks, out, epoch, booked = 0, timer = 0, on = false, asked = 0, where = 'belfry', wish = 'belfry', failed = false, getTime = () => 0, getBand = () => null, mine = 0, muffled = () => false;
  const LOUD = 1.25;                                       // the samples are kept near full scale; this is their place in the mix
  const KNOCK = [3.4, .07];                                // the clapper's knock on the stairs, low and high, set to stand out as it does in the staircase recordings
  const echoes = {}, sets = {}, halls = {}, RATE = 44100, KINDS = ['belfry', 'outside', 'stairs', 'valley', 'fen', 'breeze'];
  const echoCode = document.getElementById('echo').textContent, setOf = () => 'belfry';          // every place is worked out from the bells as recorded in the belfry
  let echoed; const echoing = new Promise(f => { echoed = f; }), check = () => { if (KINDS.every(k => echoes[k])) echoed(); };
  const echoHere = () => { const el = document.createElement('script'); el.textContent = echoCode; document.head.append(el); for (const kind of KINDS) echoes[kind] = placeEcho(kind, RATE); check(); };   // no workers allowed
  try {
    const job = `;for (const kind of ${JSON.stringify(KINDS)}) { const echo = placeEcho(kind, ${RATE}); postMessage({ kind, echo }, echo.map(h => h.buffer)); }`;
    const worker = new Worker(URL.createObjectURL(new Blob([echoCode + job], { type: 'text/javascript' })));
    worker.onmessage = e => { echoes[e.data.kind] = e.data.echo; check(); };
    worker.onerror = e => { e.preventDefault(); worker.terminate(); echoHere(); };
  } catch { echoHere(); }
  // A set of bells is a script, because a page opened straight from a folder may load a script but may not fetch a file. It puts its pack in BELLS.
  const packs = window.BELLS ||= {}, fetchPack = name => packs[name] ? Promise.resolve() : new Promise((yes, no) => { const el = document.createElement('script'); el.src = `sounds/${name}.js`; el.onload = yes; el.onerror = no; document.head.append(el); });
  // unpack the bells: a click near the start of the file shows exactly where this browser's decoder has put things
  const unpack = async name => {
    await fetchPack(name); const pack = packs[name], raw = Uint8Array.from(atob(pack.data), c => c.charCodeAt(0)).buffer;
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, desk = new Off(1, 1, RATE);
    const all = (await new Promise((yes, no) => { const p = desk.decodeAudioData(raw, yes, no); p?.then?.(yes, no); })).getChannelData(0);
    let top = 0; for (let i = 0; i < RATE * .4; i++) top = Math.max(top, Math.abs(all[i]));
    let a = 0; while (Math.abs(all[a]) < top / 2) a++; let z = a; while (Math.abs(all[z]) >= top / 2) z++;
    const slip = Math.round((a + z) / 2) - (pack.click + 20), set = [];
    pack.spots.forEach(([bell, back, at, n]) => {
      const b = desk.createBuffer(1, n, RATE), d = b.getChannelData(0); d.set(all.subarray(at + slip, at + slip + n)); for (let i = 0; i < 300; i++) d[n - 1 - i] *= i / 300;
      (set[bell] ||= [[], []])[back].push(b);                                              // a few different blows for each stroke of each bell
    });
    await echoing; sets[name] = set; delete packs[name];
  };
  const loads = {}, load = name => loads[name] ||= unpack(name).then(() => { failed = false; }, e => { delete loads[name]; failed = true; throw e; });      // a set that wouldn't load can be asked for again
  const isReady = () => !!sets[setOf(wish)];
  const whenReady = f => { if (isReady()) { where = wish; f(); } else { const kind = wish; load(setOf(kind)).then(() => kind === wish ? (where = kind, f()) : whenReady(f), () => f(true)); } };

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

  // places to stand. In the belfry the bells are close and all round you, almost dry, as they are in the recordings, which were all made there. The
  // other places are worked out from that: the stairs take off the top, as measured in a recording made on them. Outside they come from one tower, softer in the top, and the street answers.
  const hall = kind => {
    const [dry, wet, level] = { belfry: [.95, .05, .73], outside: [.9, .12, 1.12], stairs: [.8, .34, .78], valley: [.12, 1, .09], fen: [0, .62, .14] }[kind];
    const enter = node('Gain'), leave = node('Gain', { gain: 0 }), echo = node('Convolver', { normalize: false, buffer: echoBuffer(kind) }), trim = node('Gain', { gain: level }), wetness = node('Gain', { gain: wet });
    const sway = (to, ...waves) => { for (const [f, depth] of waves) { const o = node('Oscillator', { frequency: f }), d = node('Gain', { gain: depth }); chain(o, d).start(); d.connect(to); } };      // the wind carries it
    let head = enter, into = trim;
    if (kind === 'outside') { const a = node('BiquadFilter', { type: 'highshelf', frequency: 2000, gain: -10 }), l = node('BiquadFilter', { type: 'lowshelf', frequency: 420, gain: 0 }), m = node('Gain', { channelCount: 1, channelCountMode: 'explicit' }); chain(enter, m, l, a); head = a; }
    if (kind === 'stairs') { const a = node('BiquadFilter', { type: 'highshelf', frequency: 800, gain: -16 }), b = node('BiquadFilter', { type: 'highshelf', frequency: 3200, gain: -12 }), c = node('BiquadFilter', { type: 'lowshelf', frequency: 320, gain: 4 }); chain(enter, a, b, c); head = c; }
    if (kind === 'valley') { const a = node('BiquadFilter', { type: 'lowpass', frequency: 1900, Q: .5 }), b = node('BiquadFilter', { type: 'highpass', frequency: 170, Q: .5 }); chain(enter, a, b); head = b; }
    // The tower is one point far across the fen, and the paths the sound takes are its echo (see echo.js). It drifts between two states of the air, and the top comes and goes most
    if (kind === 'fen') {
      const a = node('BiquadFilter', { type: 'highpass', frequency: 200, Q: .5, channelCount: 1, channelCountMode: 'explicit' }), top = node('BiquadFilter', { type: 'highshelf', frequency: 900, gain: 3 }), other = node('Convolver', { normalize: false, buffer: echoBuffer('breeze') }), breeze = node('Gain', { gain: wet });
      chain(enter, a, other, breeze, top, trim); head = a; into = top; sway(wetness.gain, [.061, .3]); sway(breeze.gain, [.061, -.3]); sway(top.gain, [.23, 2.4], [.137, 2]); sway(trim.gain, [.097, .22 * level], [.19, .12 * level]);
    }
    if (kind === 'valley') sway(trim.gain, [.13, .2 * level], [.31, .13 * level], [.07, .16 * level]);
    chain(head, node('Gain', { gain: dry }), into); chain(head, echo, wetness, into); trim.connect(leave);
    // on the stairs each blow also comes through the stone as a knock: the first few hundredths of a second of the clapper landing, on their own
    let knock; if (kind === 'stairs') { knock = node('Gain'); const low = node('BiquadFilter', { type: 'lowpass', frequency: 750, Q: .6 }); chain(knock, node('BiquadFilter', { type: 'bandpass', frequency: 430, Q: 1.2 }), low, node('Gain', { gain: KNOCK[0] }), trim); chain(low, node('Gain', { gain: KNOCK[0] * .35 }), echo); chain(knock, node('BiquadFilter', { type: 'highpass', frequency: 1800, Q: .5 }), node('BiquadFilter', { type: 'lowpass', frequency: 5500, Q: .5 }), node('Gain', { gain: KNOCK[1] }), trim); }
    leave.connect(out); return { enter, leave, knock };
  };
  const stand = kind => {
    wish = kind; if (!ctx) { where = kind; return; }
    if (!isReady()) { load(setOf(kind)).then(() => { if (wish === kind) stand(kind); }, () => {}); return; }      // stay where we are until the other bells arrive
    where = kind;
    halls[kind] ||= hall(kind);
    const t = ctx.currentTime;
    for (const k in halls) { const h = halls[k], here = k === kind; if (here) { bus.connect(h.enter); if (h.knock) knocks.connect(h.knock); } h.leave.gain.cancelScheduledValues(t); h.leave.gain.setTargetAtTime(here ? 1 : 0, t, .25); if (!here) setTimeout(() => { if (where !== k) try { bus.disconnect(h.enter); } catch { /* already gone */ } }, 1500); }
  };

  let rung = 0;                                            // if bells are tapped while they're still loading, only the last one sounds

  const open = () => {
    if (ctx) return;
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' });
    out = node('Gain', { gain: .95 }); chain(out, node('DynamicsCompressor', { threshold: -7, knee: 8, ratio: 3, attack: .012, release: .3 }), ctx.destination);
    bus = node('Gain'); knocks = node('Gain');
  };
  const fit = () => { if (!halls[where]) stand(where); };

  // everything booked since the last jump goes through one gain, so a jump can hush it
  const fresh = () => {
    if (epoch) { const old = epoch; for (const g of [old.g, old.k]) g.gain.setTargetAtTime(0, ctx.currentTime, .07); setTimeout(() => { old.src.forEach(s => { try { s.stop(); } catch { /* finished */ } }); old.g.disconnect(); old.k.disconnect(); }, 600); }
    const g = node('Gain'), k = node('Gain'); g.connect(bus); k.connect(knocks); epoch = { g, k, src: new Set(), pan: Array.from({ length: 14 }, (_, b) => { const p = node('StereoPanner', { pan: b ? (((b === 13 ? 5.5 : b) - 1) / 11 - .5) * 1.1 : 0 }); p.connect(g); return p; }) };
    booked = -Infinity;
  };
  const pick = (takes, u) => takes[Math.floor(u * takes.length)];
  const blow = (b, back, at, level = 1, take = 0) => {
    const s = node('BufferSource', { buffer: pick(sets[setOf(where)][b][back], take) }), g = node('Gain', { gain: level * LOUD }), e = epoch;
    // half-muffled: a leather pad on one side of the clapper, so the backstroke comes as a dull echo of the handstroke
    let last = g; if (back && muffled()) { last = node('BiquadFilter', { type: 'lowpass', frequency: 620, Q: .4 }); g.connect(last); level *= .5; g.gain.value = level * LOUD; }
    // away from the tower you hear the bell and not the clapper landing on it: each blow swells in over a few hundredths of a second, its top last, and the hum is soon lost
    if (where !== 'belfry' && where !== 'stairs') {
      const soft = node('BiquadFilter', { type: 'lowpass', frequency: 1000, Q: .5 }), full = level * LOUD; last.connect(soft); last = soft; soft.frequency.setValueAtTime(1000, at + .02); soft.frequency.setTargetAtTime(7000, at + .02, .06);
      g.gain.setValueAtTime(0, at); g.gain.setTargetAtTime(full, at, .005); g.gain.setTargetAtTime(full * .4, at + .25, .8);
    }
    let k; if (where === 'stairs' && !(back && muffled())) { k = node('Gain', { gain: 0 }); k.gain.setValueAtTime(level * LOUD, at); k.gain.setTargetAtTime(0, at + .012, .009); chain(s, k, e.k); }
    s.connect(g); last.connect(e.pan[b]); s.start(at); e.src.add(s); s.onended = () => { e.src.delete(s); last.disconnect(); k?.disconnect(); };
  };
  // no two blows are quite as hard as each other; these always vary the same way
  const wobble = (i, b, k) => { const s = Math.sin(i * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
  // where the audio clock stands against the page's: averaged, because each single reading is a few milliseconds out
  let gap = null;
  const align = () => {
    const p = performance.now(), ts = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null;
    const g = ts && ts.contextTime > 0 && ts.performanceTime > 0 && Math.abs(p - ts.performanceTime) < 400 ? ts.performanceTime - ts.contextTime * 1000 : p - ctx.currentTime * 1000;
    gap = gap === null || Math.abs(g - gap) > 90 ? g : gap + (g - gap) * .06; return p;
  };
  const book = () => {
    if (!on || !ctx || ctx.state !== 'running') return;
    const perf = align(), now = getTime(), R = getBand(); if (now === null || !R) return;
    const until = now + (document.hidden ? 4200 : 1400), from = Math.max(booked, now - 20);
    const a = Math.max(R.FIRST, R.at(from).i - 1), z = Math.min(R.LAST, R.at(until).i + 1);           // a row either side, for blows that stray
    for (let i = a; i <= z; i++) { const row = R.rowAt(i); for (let p = 0; p < row.length; p++) { const at = R.strike(i, p); if (row[p] === mine || at < from || at >= until) continue; const b = R.ring[row[p] - 1]; blow(b, R.hand(i) ? 0 : 1, Math.max(ctx.currentTime, (perf + at - now - gap) / 1000), .84 + wobble(i, b, 4) * .32, wobble(i, b, 9)); } }
    booked = until;
  };

  return {
    clock: (f, g) => { getTime = f; getBand = g; },
    get on() { return on; }, get ready() { return isReady(); }, get failed() { return failed; },
    start: then => { open(); ctx.resume(); const turn = ++asked; whenReady(no => { if (turn !== asked) return; if (no) { then && then(); return; } fit(); fresh(); on = true; clearInterval(timer); timer = setInterval(book, 200); ctx.resume().then(book); then && then(); }); },
    stop: () => { asked++; on = false; clearInterval(timer); if (epoch) fresh(); },
    jumped: () => { if (on && ctx) { fresh(); book(); } },
    warm: () => { load(setOf(wish)).catch(() => {}); },
    mine: b => { mine = b; },                               // the bell you're ringing yourself is left out
    muffles: f => { muffled = f; },
    pull: (b, back) => { if (on && epoch) blow(b, back, ctx.currentTime, 1, Math.random()); },
    ring: b => { open(); ctx.resume(); const turn = ++rung; whenReady(no => { if (no || turn !== rung) return; fit(); if (!epoch) fresh(); blow(b, 0, ctx.currentTime + .01, 1); }); },
    stand, get context() { return ctx; }
  };
})();
