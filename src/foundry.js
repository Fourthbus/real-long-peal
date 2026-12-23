/* ---------- The bell foundry ----------
   Runs in a worker. Each bell is built from its partials: how high, how loud, how long each
   one rings. The proportions follow real English tower bells: the normal modes published by
   Perrin, Charnley and DePont (1983), and decay times I measured from the tower samples in the
   open-source simulator Ringing Room. Upper partials crowd together in smaller bells, as they
   do in life. Every bell is rendered twice, once for
   each direction of swing, because a turning bell shifts its own pitch slightly as it goes. */
const NOTES = [19, 17, 16, 14, 12, 11, 9, 7, 5, 4, 2, 0];                    // semitones above the tenor
const JUST  = [3, 8/3, 5/2, 9/4, 2, 15/8, 5/3, 3/2, 4/3, 5/4, 9/8, 1];       // the same, as pure ratios
const TENOR = 293.66;                                                         // strikes D

function dice(seed) {                                                         // repeatable randomness
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function castBell(k, sr) {                                                    // k = 0 treble .. 11 tenor
  const stretch = Math.pow(2, NOTES[k] * 1.15 / 1200);
  const nominal = TENOR * JUST[k] * stretch * 2;
  const u = Math.log(nominal / (TENOR * 2)) / Math.log(3);                    // 0 tenor .. 1 treble
  const mix = (tenor, treble) => tenor + (treble - tenor) * u;
  const ring = Math.pow(nominal / (TENOR * 2), -0.6);                         // small bells die sooner
  const rnd = dice(1677 + k * 7919);
  // ratio to nominal, loudness at the strike (dB), seconds to fall 60 dB (tenor), beat between the pair (Hz)
  const P = [
    [0.25,  mix(-20, -15), 11.0, 0.05], [0.5,  mix(-14.5, -9), 6.2, 0.22],    // hum, prime
    [mix(.5925, .5915), mix(-10, -6.5), 8.0, 0.3], [mix(.75, .756), -20, 4.4, 0.7],   // tierce, quint
    [1, 0, 3.3, 0.35], [1, -13, 8.0, 0.5],                                    // nominal, quick and slow
    [1.19, -26, 3.4, 0.8], [1.257, -24, 3.2, 0.9], [1.331, -22, 3.2, 0.6], [1.664, -25, 2.8, 1.1],
    [mix(1.511, 1.487), -1.5, 3.4, 0.5], [mix(1.511, 1.487), -13, 6.0, 0.7]   // superquint, quick and slow
  ];
  // the rest of the rim family, climbing a little faster each time
  const big = [2.097, 2.753, 3.455, 4.20, 4.98, 5.78, 6.60], small = [2.027, 2.606, 3.214, 3.888, 4.59, 5.31, 6.05];
  for (let m = 0; m < 16; m++) {
    const r = m < 7 ? mix(big[m], small[m]) : mix(6.60 + .84 * (m - 6), 6.05 + .75 * (m - 6));
    P.push([r, -3.5 - 1.9 * m - .02 * m * m, 3.9 * Math.pow(.91, m) * mix(1, .84), .8 + m * .28]);
  }
  for (let r = 1.85; r < 7; r += 0.42 + rnd() * .3) P.push([r + rnd() * .1, -25 - rnd() * 7 - r, 1.1 + rnd() * .8, 2.5]);   // the clang

  const len = Math.floor(sr * Math.min(7.5, 1.9 + 5.6 * ring)), s = new Float64Array(len);
  for (const [ratio, dB, t60, beat] of P) {
    const f = nominal * ratio * (1 + (rnd() - .5) * .0012);
    if (f > sr * .45) continue;
    const loud = Math.pow(10, (dB + (ratio > .8 ? (rnd() - .5) * 5 : (rnd() - .5) * 2)) / 20);
    const T = t60 * ring * (.9 + rnd() * .2), split = beat * (.4 + rnd() * .9) * (nominal > 1200 ? 1.3 : 1);
    const bias = .5 + rnd() * .3;                                             // which of the pair the clapper favours
    for (const [side, share] of [[-1, bias], [1, 1 - bias]]) {
      const w = 2 * Math.PI * (f + side * split / 2) / sr, decay = Math.pow(10, -3 / (T * (side < 0 ? 1 : .93) * sr));
      const c1 = 2 * decay * Math.cos(w), c2 = decay * decay, amp = loud * share;
      const stop = Math.min(len, Math.floor(Math.log(1e-5 / amp) / Math.log(decay)));
      let y1 = 0, y2 = -amp * Math.sin(w) / decay;                            // a decaying sine, by recursion
      for (let n = 0; n < stop; n++) { s[n] += y1; const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; }
    }
  }
  // the clapper itself: a few milliseconds of iron on bronze
  const lo = Math.exp(-2 * Math.PI * mix(900, 1500) / sr), hi = Math.exp(-2 * Math.PI * mix(3800, 6500) / sr);
  let a = 0, b = 0;
  for (let n = 0; n < sr * .05; n++) {
    const x = (rnd() * 2 - 1) * Math.exp(-n / (sr * mix(.0065, .0042)));
    a = a * hi + x * (1 - hi); b = b * lo + a * (1 - lo);
    s[n] += (a - b) * 1.9;
  }
  const soften = Math.floor(sr * .0011), fade = Math.floor(sr * .9);
  for (let n = 0; n < soften; n++) s[n] *= .5 - .5 * Math.cos(Math.PI * n / soften);
  for (let n = 0; n < fade; n++) s[len - 1 - n] *= .5 - .5 * Math.cos(Math.PI * n / fade);

  // swing it: after the blow the mouth carries on up and over, moving toward or away from you
  const omega = mix(3.5, 4.3), arm = mix(.82, .5), late = .2, gain = .2 * Math.pow(10, mix(1.2, -1.2) / 20);
  const swing = dir => {
    const out = new Float32Array(len); let lp = 0;
    const dull = dir > 0 ? .05 : .18;                                         // one stroke faces you, one faces away
    const x0 = Math.sin(4 * Math.atan(Math.exp(omega * late)) - Math.PI);
    for (let n = 0; n < len; n++) {
      const t = n / sr, turn = 4 * Math.atan(Math.exp(omega * (t + late))) - Math.PI;
      const delay = dir * arm * .75 * (x0 - Math.sin(turn)) / 340 * sr;
      const p = n - delay - 2;
      const i = Math.floor(p), g = p - i;
      const v = i < 1 || i + 2 >= len ? 0 : s[i] + g * (.5 * (s[i + 1] - s[i - 1]) + g * (s[i - 1] - 2.5 * s[i] + 2 * s[i + 1] - .5 * s[i + 2] + g * (1.5 * (s[i] - s[i + 1]) + .5 * (s[i + 2] - s[i - 1]))));
      lp = lp * dull + v * (1 - dull);
      out[n] = lp * gain * (dir > 0 ? 1.04 : .96);
    }
    return out;
  };
  return { hand: swing(1), back: swing(-1) };
}

/* Three places to stand. Each is an echo: the bell chamber, the houses across the lane, the hills. */
function placeEcho(kind, sr) {
  const S = {
    yard:   { len: 1.7, t60: 1.15, late: .5,  bright: 4200, taps: [[.009, .5], [.017, .42], [.026, .36], [.037, .3], [.121, .2], [.187, .13], [.312, .08]] },
    room:   { len: 1.0, t60: .62,  late: .8,  bright: 2100, taps: [[.006, .6], [.011, .5], [.019, .4], [.027, .33], [.041, .2]] },
    valley: { len: 3.4, t60: 2.6,  late: 1.1, bright: 1500, taps: [[.03, .3], [.09, .3], [.41, .22], [.78, .16], [1.24, .1]] }
  }[kind], n = Math.floor(sr * S.len), out = [];
  for (let c = 0; c < 2; c++) {
    const rnd = dice(1730 + c * 17 + kind.length), h = new Float32Array(n); let lp = 0, dc = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, k = Math.exp(-2 * Math.PI * S.bright * (.35 + .65 * Math.exp(-t * 2.2)) / sr);
      const grow = 1 - Math.exp(-t / .02);
      lp = lp * k + (rnd() * 2 - 1) * (1 - k); dc = dc * .995 + lp * .005;
      h[i] = (lp - dc) * grow * Math.pow(10, -3 * t / S.t60) * S.late;
    }
    for (const [at, g] of S.taps) { const i = Math.floor(sr * at * (1 + (rnd() - .5) * .16)); for (let j = 0; j < 40 && i + j < n; j++) h[i + j] += g * (rnd() * 2 - 1) * Math.exp(-j / 9); }
    let e = 0; for (const v of h) e += v * v; const norm = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) h[i] *= norm;
    out.push(h);
  }
  return out;
}
