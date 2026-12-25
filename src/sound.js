/* ---------- Sound ----------
   The bells come from recordings made at Great St Mary's (see bells/), packed in one file
   that isn't fetched until it's wanted. The band can be rung in two ways, and both sound the same.
   Live, every blow in the next second or two is booked with the audio clock, so the striking stays exactly as the band
   rang it even if the page is busy. In music mode five minutes are worked out at once and then simply played, which leaves
   the computer nothing else to do until the next five are due. */
const Sound = (() => {
  let on = false, music = false, asked = 0, loud = 1, where = 'belfry', wish = 'belfry', failed = false, getTime = () => 0, getBand = () => null, woken = () => {}, mine = 0, muffled = () => false;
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

  // an echo has to be at the rate it's played at, which is often 48,000 rather than 44,100
  const fitted = {}, echoAt = (ctx, kind) => fitted[`${kind} ${ctx.sampleRate}`] ||= (() => {
    const to = ctx.sampleRate, channels = to === RATE ? echoes[kind] : echoes[kind].map(h => {
      const n = Math.floor(h.length * to / RATE), o = new Float32Array(n); let e = 0;
      for (let i = 0; i < n; i++) { const p = i * RATE / to, j = Math.floor(p), v = h[j] + ((h[j + 1] ?? 0) - h[j]) * (p - j); o[i] = v; e += v * v; }
      e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) o[i] *= e; return o;
    }), b = ctx.createBuffer(channels.length, channels[0].length, to); channels.forEach((c, k) => b.copyToChannel(c, k)); return b;
  })();
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
  // no two blows are quite as hard as each other; these always vary the same way
  const wobble = (i, b, k) => { const s = Math.sin(i * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
  // every blow the band strikes between two moments of the peal, in ms: which bell, which stroke, when, how hard and which of its recordings
  const blows = (R, from, until, strike) => {
    const a = Math.max(R.FIRST, R.at(from).i - 1), z = Math.min(R.LAST, R.at(until).i + 1);           // a row either side, for blows that stray
    for (let i = a; i <= z; i++) { const row = R.rowAt(i); for (let p = 0; p < row.length; p++) { const at = R.strike(i, p); if (row[p] === mine || at < from || at >= until) continue; const b = R.ring[row[p] - 1]; strike(b, R.hand(i) ? 0 : 1, at, .84 + wobble(i, b, 4) * .32, wobble(i, b, 9)); } }
  };

  const pick = (takes, u) => takes[Math.floor(u * takes.length)], panOf = b => b ? (((b === 13 ? 5.5 : b) - 1) / 11 - .5) * 1.1 : 0;        // which recording; and where each bell is from left to right

  // Everything between a blow and your ears, in whichever audio context it's wanted. began is how far into the peal, in seconds, the context's own clock starts, so the wind doesn't jump from one to the next
  const desk = (ctx, began, ears) => {
    const node = (kind, set = {}) => { const n = ctx['create' + kind](); for (const k in set) n[k] instanceof AudioParam ? n[k].value = set[k] : n[k] = set[k]; return n; };
    const out = node('Gain', { gain: .95 }), bus = node('Gain'), knocks = node('Gain'); chain(out, node('DynamicsCompressor', { threshold: -7, knee: 8, ratio: 3, attack: .012, release: .3 }), ears);

    // places to stand. In the belfry the bells are close and all round you, almost dry, as they are in the recordings, which were all made there. The
    // other places are worked out from that: the stairs take off the top, as measured in a recording made on them. Outside they come from one tower, softer in the top, and the street answers.
    const hall = kind => {
      const [dry, wet, level] = { belfry: [.95, .05, .73], outside: [.9, .12, 1.12], stairs: [.8, .34, .78], valley: [.12, 1, .09], fen: [0, .62, .14] }[kind];
      const enter = node('Gain'), leave = node('Gain'), echo = node('Convolver', { normalize: false, buffer: echoAt(ctx, kind) }), trim = node('Gain', { gain: level }), wetness = node('Gain', { gain: wet });
      const sway = (to, ...waves) => { for (const [f, depth] of waves) { const o = node('Oscillator', { frequency: f }), d = node('Gain', { gain: depth }), turn = 2 * Math.PI * f * began; o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, Math.sin(turn)]), new Float32Array([0, Math.cos(turn)]), { disableNormalization: true })); chain(o, d).start(); d.connect(to); } };      // the wind carries it
      let head = enter, into = trim;
      if (kind === 'outside') { const a = node('BiquadFilter', { type: 'highshelf', frequency: 2000, gain: -10 }), l = node('BiquadFilter', { type: 'lowshelf', frequency: 420, gain: 0 }), m = node('Gain', { channelCount: 1, channelCountMode: 'explicit' }); chain(enter, m, l, a); head = a; }
      if (kind === 'stairs') { const a = node('BiquadFilter', { type: 'highshelf', frequency: 800, gain: -16 }), b = node('BiquadFilter', { type: 'highshelf', frequency: 3200, gain: -12 }), c = node('BiquadFilter', { type: 'lowshelf', frequency: 320, gain: 4 }); chain(enter, a, b, c); head = c; }
      if (kind === 'valley') { const a = node('BiquadFilter', { type: 'lowpass', frequency: 1900, Q: .5 }), b = node('BiquadFilter', { type: 'highpass', frequency: 170, Q: .5 }); chain(enter, a, b); head = b; }
      // The tower is one point far across the fen, and the paths the sound takes are its echo (see echo.js). It drifts between two states of the air, and the top comes and goes most
      if (kind === 'fen') {
        const a = node('BiquadFilter', { type: 'highpass', frequency: 200, Q: .5, channelCount: 1, channelCountMode: 'explicit' }), top = node('BiquadFilter', { type: 'highshelf', frequency: 900, gain: 3 }), other = node('Convolver', { normalize: false, buffer: echoAt(ctx, 'breeze') }), breeze = node('Gain', { gain: wet });
        chain(enter, a, other, breeze, top, trim); head = a; into = top; sway(wetness.gain, [.061, .3]); sway(breeze.gain, [.061, -.3]); sway(top.gain, [.23, 2.4], [.137, 2]); sway(trim.gain, [.097, .22 * level], [.19, .12 * level]);
      }
      if (kind === 'valley') sway(trim.gain, [.13, .2 * level], [.31, .13 * level], [.07, .16 * level]);
      chain(head, node('Gain', { gain: dry }), into); chain(head, echo, wetness, into); trim.connect(leave);
      // on the stairs each blow also comes through the stone as a knock: the first few hundredths of a second of the clapper landing, on their own
      let knock; if (kind === 'stairs') { knock = node('Gain'); const low = node('BiquadFilter', { type: 'lowpass', frequency: 750, Q: .6 }); chain(knock, node('BiquadFilter', { type: 'bandpass', frequency: 430, Q: 1.2 }), low, node('Gain', { gain: KNOCK[0] }), trim); chain(low, node('Gain', { gain: KNOCK[0] * .35 }), echo); chain(knock, node('BiquadFilter', { type: 'highpass', frequency: 1800, Q: .5 }), node('BiquadFilter', { type: 'lowpass', frequency: 5500, Q: .5 }), node('Gain', { gain: KNOCK[1] }), trim); }
      leave.connect(out); return { enter, leave, knock };
    };
    // the blows go through a lane, so that a jump can hush everything booked before it
    const lane = () => { const g = node('Gain'), k = node('Gain'); g.connect(bus); k.connect(knocks); return { g, k, src: new Set(), pan: Array.from({ length: 14 }, (_, b) => { const p = node('StereoPanner', { pan: panOf(b) }); p.connect(g); return p; }) }; };
    const blow = (e, where, b, back, at, level = 1, take = 0) => {
      const s = node('BufferSource', { buffer: pick(sets[setOf(where)][b][back], take) }), g = node('Gain', { gain: level * LOUD });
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
    return { bus, knocks, hall, lane, blow };
  };

  const context = (latencyHint, sampleRate) => {                                                         // a context that plays, with the volume as its last word
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint, ...(sampleRate && { sampleRate }) }), ears = ctx.createGain(); ears.gain.value = loud ** 2; ears.connect(ctx.destination); return { ctx, ears };
  };
  // where an audio clock stands against the page's: averaged if it's to be steady, because each single reading is a few milliseconds out
  const clockOf = (ctx, steady) => { let gap = null; return {
    read: () => {
      const p = performance.now(), ts = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null;
      const g = ts && ts.contextTime > 0 && ts.performanceTime > 0 && Math.abs(p - ts.performanceTime) < 400 ? ts.performanceTime - ts.contextTime * 1000 : p - ctx.currentTime * 1000;
      gap = !steady || gap === null || Math.abs(g - gap) > 90 ? g : gap + (g - gap) * .06; return (p - gap) / 1000;
    } };
  };

  /* --- live: a second or two at a time --- */
  const Live = (() => {
    let ctx = null, ears, board, clock, lane = null, booked = 0, timer = 0, resting = 0, ringing = false; const halls = {};
    const open = () => { if (!ctx) { ({ ctx, ears } = context('balanced')); board = desk(ctx, 0, ears); clock = clockOf(ctx, true); } clearTimeout(resting); return ctx.resume(); };
    const rest = () => { clearTimeout(resting); resting = setTimeout(() => { if (!ringing) ctx.suspend(); }, 8000); };       // once the last bell has died away there's nothing to keep it awake for
    const stand = () => {
      if (!ctx) return; const kind = where, t = ctx.currentTime; if (!halls[kind]) { halls[kind] = board.hall(kind); halls[kind].leave.gain.value = 0; }
      for (const k in halls) { const h = halls[k], here = k === kind; if (here) { board.bus.connect(h.enter); if (h.knock) board.knocks.connect(h.knock); } h.leave.gain.cancelScheduledValues(t); h.leave.gain.setTargetAtTime(here ? 1 : 0, t, .25); if (!here) setTimeout(() => { if (where !== k) try { board.bus.disconnect(h.enter); } catch { /* already gone */ } }, 1500); }
    };
    const fresh = () => {
      if (lane) { const old = lane; for (const g of [old.g, old.k]) g.gain.setTargetAtTime(0, ctx.currentTime, .07); setTimeout(() => { old.src.forEach(s => { try { s.stop(); } catch { /* finished */ } }); old.g.disconnect(); old.k.disconnect(); }, 600); }
      lane = board.lane(); booked = -Infinity;
    };
    const book = () => {
      if (!ringing || ctx.state !== 'running') return;
      const heard = clock.read(), now = getTime(), R = getBand(); if (now === null || !R) return;
      const until = now + (document.hidden ? 4200 : 1400);
      blows(R, Math.max(booked, now - 20), until, (b, back, at, level, take) => board.blow(lane, where, b, back, Math.max(ctx.currentTime, heard + (at - now) / 1000), level, take)); booked = until;
    };
    return {
      get ringing() { return ringing; }, get ears() { return ears; }, open, stand,
      start: () => { const awake = open(); stand(); fresh(); ringing = true; clearInterval(timer); timer = setInterval(book, 200); return awake.then(book); },
      stop: () => { if (!ringing) return; ringing = false; clearInterval(timer); fresh(); rest(); },
      jumped: () => { if (ringing) { fresh(); book(); } },
      pull: (b, back) => { if (ringing) board.blow(lane, where, b, back, ctx.currentTime, 1, Math.random()); },
      ring: b => { open(); stand(); if (!lane) fresh(); board.blow(lane, where, b, 0, ctx.currentTime + .01, 1); if (!ringing) rest(); },
      wake: () => { if (ringing) ctx.resume(); }
    };
  })();

  /* --- ahead: five minutes at a time, for music mode ---
     A bell always sounds the same from the same place, only harder or softer, so each recording is taken there once, and after that a blow is only a matter of adding its numbers in.
     The echo then goes over the lot, as fast as the computer can manage, and the result is played as one long recording. It's made in three lengths. Each is begun a few seconds early,
     unheard, so that the bells and the echo are already going when it takes over from the one before, and the join can't be heard. The first is short, so that you aren't kept waiting */
  const Ahead = (() => {
    const HAND = 300, LENGTH = 100, SHORT = 20, SPARE = 75, EARLY = 8, JOIN = .05, LAST = 5;      // seconds: how much is made at each waking, in what lengths, the first of them, how much is left when it wakes again, the unheard start, the crossfade, and how long the last blow may ring on
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, finish = off => new Promise((yes, no) => { off.oncomplete = e => yes(e.renderedBuffer); off.startRendering()?.catch?.(no); });
    let ctx = null, ears, clock, zero = 0, end = 0, turn = 0, timer = 0, ringing = false, playing = [], worked = 0, wakings = 0;      // zero: when on the audio clock the changes began; end: how far into the peal, in seconds, there's something to play
    const heard = () => clock.read() - zero, breath = (({ port1, port2 }) => () => new Promise(f => { port1.onmessage = f; port2.postMessage(0); }))(new MessageChannel());       // a moment for the page to answer a tap: a timer would be held up in a tab that's out of sight
    // each of a bell's recordings as it sounds from here: [stroke][take], with the clapper's knock beside it on the stairs
    let taken = {}, takenFor = ''; const from = b => {
      const key = [where, muffled()].join(); if (key !== takenFor) { taken = {}; takenFor = key; }
      return taken[b] ||= (async () => {
        const set = sets[setOf(where)][b]; if (where === 'belfry' && !muffled()) return set.map(takes => takes.map(t => ({ bell: t.getChannelData(0) })));       // just as it was recorded
        const n = set[0][0].length, count = set[0].length, off = new Off(2, n * 2 * count, RATE), both = off.createChannelMerger(2), bell = off.createGain(), knock = off.createGain(); bell.connect(both, 0, 0); knock.connect(both, 0, 1); both.connect(off.destination);
        const board = desk(off, 0, off.destination), lane = { k: knock, pan: Array(14).fill(bell), src: new Set() }; for (const back of [0, 1]) for (let k = 0; k < count; k++) board.blow(lane, where, b, back, (back * count + k) * n / RATE, 1, k / count);
        const all = await finish(off), part = (c, j, long) => all.getChannelData(c).subarray(j * n, j * n + long), kind = where; return [0, 1].map(back => Array.from({ length: count }, (_, k) => ({ bell: part(0, back * count + k, n), knock: kind === 'stairs' && part(1, back * count + k, RATE * .2) })));
      })();
    };
    const workOut = async (start, long) => {
      const mark = turn, first = start - EARLY, size = Math.ceil((EARLY + long + JOIN) * RATE), off = new Off(2, size, RATE), R = getBand(), ready = {}; for (const b of R.ring) ready[b] = from(b); for (const b in ready) ready[b] = await ready[b]; if (mark !== turn) return null;
      const board = desk(off, first, off.destination), hall = board.hall(where), mix = () => off.createBuffer(2, size, RATE), rung = mix(), knocked = hall.knock && mix(), todo = [];
      blows(R, first * 1000, (start + long + JOIN) * 1000, (b, back, at, level, take) => todo.push([b, back, Math.max(0, Math.round((at / 1000 - first) * RATE)), level, take]));
      const add = (into, what, at, level, b) => {
        const turn = (panOf(b) + 1) * Math.PI / 4, l = into.getChannelData(0).subarray(at), r = into.getChannelData(1).subarray(at), n = Math.min(what.length, l.length), vl = level * Math.cos(turn), vr = level * Math.sin(turn);
        for (let i = 0; i < n; i++) { const v = what[i]; l[i] += v * vl; r[i] += v * vr; }
      };
      const plain = where === 'belfry' && !muffled() ? LOUD : 1;                                  // elsewhere that's already in it
      for (let k = 0; k < todo.length; k++) { const [b, back, at, level, take] = todo[k], q = pick(ready[b][back], take); add(rung, q.bell, at, level * plain, b); if (knocked) add(knocked, q.knock, at, level * Math.SQRT2, 0); if (k % 16 === 15) { await breath(); if (mark !== turn) return null; } }
      for (const [sound, to] of [[rung, hall.enter], [knocked, hall.knock]]) if (sound) { const s = off.createBufferSource(); s.buffer = sound; s.connect(to); s.start(); }
      return finish(off);
    };
    const fade = (q, at, long) => { q.last = false; q.g.gain.cancelScheduledValues(at); q.g.gain.setValueAtTime(1, at); q.g.gain.linearRampToValueAtTime(0, at + long); try { q.s.stop(at + long); } catch { /* finished */ } };
    const hush = () => { for (const q of playing) fade(q, ctx.currentTime, .25); };
    const play = (sound, start, long, last) => {
      const at = Math.max(ctx.currentTime + .03, zero + start), s = ctx.createBufferSource(), g = ctx.createGain(), q = { s, g, last }, until = Math.max(at + JOIN, zero + start + long);
      s.buffer = sound; chain(s, g, ears); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + JOIN); g.gain.setValueAtTime(1, until); g.gain.linearRampToValueAtTime(0, until + JOIN);
      s.start(at, EARLY + at - zero - start); playing.push(q); s.onended = () => { g.disconnect(); playing = playing.filter(p => p !== q); if (ringing && q.last) woken(null); };
    };
    const work = async first => {
      const mark = turn, enough = end + (first ? SHORT : 0) + HAND, stands = getBand().stands / 1000 + LAST, t = performance.now(); wakings++;
      while (end < Math.min(enough, stands)) {
        const start = end, long = Math.min(stands - start, first ? SHORT : LENGTH), sound = await workOut(start, long); if (mark !== turn) return;
        if (first) { zero = clock.read() - getTime() / 1000; hush(); Live.stop(); first = false; }
        play(sound, start, long, start + long >= stands); end = start + long;
      }
      worked = performance.now() - t; plan();
    };
    const plan = () => { clearTimeout(timer); timer = setTimeout(wake, Math.max(0, end - heard() - SPARE) * 1000); };
    // The page's clock and the sound card's never quite agree, so at each waking the page is set by the sound. If they're far apart the computer has been asleep, and the band has gone on without you
    const together = () => { const e = heard() * 1000, now = getTime(); if (now === null) return false; if (Math.abs(e - now) > 1000) { restart(); return false; } woken(e); return ringing; };
    const wake = () => { if (!ringing || !together() || end >= getBand().stands / 1000 + LAST) return; if (end - heard() > SPARE + 2) plan(); else work(); };
    const restart = (wait = 0) => { turn++; clearTimeout(timer); timer = setTimeout(() => { const now = getTime(); if (!ringing || now === null) return; end = now / 1000; work(true); }, wait); };      // what's playing goes on until there's something to take over
    return {
      get ringing() { return ringing; }, get ears() { return ears; },
      open: () => { if (!ctx) { ({ ctx, ears } = context('playback', RATE)); clock = clockOf(ctx); } return ctx.resume(); },
      start() { ringing = true; this.open().then(() => restart()); },
      stop: () => { if (!ringing) return; ringing = false; turn++; clearTimeout(timer); hush(); setTimeout(() => { if (!ringing) ctx.suspend(); }, 600); },
      jumped: () => { if (ringing) { hush(); restart(150); } }, stand: () => { if (ringing) restart(); },
      wake: () => { if (ringing) ctx.resume().then(() => { if (ringing && playing.length) together(); }); },
      get at() { return ringing && playing.length ? heard() * 1000 : null; }, get state() { return { end, worked, wakings, pieces: playing.length }; }
    };
  })();

  const way = () => music ? Ahead : Live;
  const stand = kind => { wish = kind; if (!isReady()) { where = kind; return; } where = kind; Live.stand(); Ahead.stand(); };
  let rung = 0;                                            // if bells are tapped while they're still loading, only the last one sounds

  return {
    clock: (f, g, h) => { getTime = f; getBand = g; woken = h; },       // the time, the band, and what to do when music mode wakes: it's given how far in the sound is, or null when it's all been played
    get on() { return on; }, get ready() { return isReady(); }, get failed() { return failed; },
    start: then => { way().open(); const turn = ++asked; whenReady(no => { if (turn !== asked) return; if (no) { then && then(); return; } on = true; way().start(); then && then(); }); },
    stop: () => { asked++; on = false; Live.stop(); Ahead.stop(); },
    jumped: () => { if (on) way().jumped(); },
    music: yes => { if (music === yes) return; music = yes; if (!on) return; if (yes) { Ahead.open(); Ahead.start(); } else Live.start().then(() => Ahead.stop()); },      // the old way rings on until the new one is ready
    volume: v => { loud = v; for (const { ears } of [Live, Ahead]) ears?.gain.setTargetAtTime(v ** 2, ears.context.currentTime, .02); },       // squared, because that's nearer to how loud it seems
    warm: () => { load(setOf(wish)).catch(() => {}); },
    mine: b => { mine = b; },                               // the bell you're ringing yourself is left out
    muffles: f => { muffled = f; },
    pull: Live.pull,
    ring: b => { Live.open(); const turn = ++rung; whenReady(no => { if (no || turn !== rung) return; Live.ring(b); }); },
    stand, wake: () => { if (on) way().wake(); }, get at() { return on && music ? Ahead.at : null; }, get state() { return Ahead.state; }
  };
})();
