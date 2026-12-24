/* ---------- The echoes ----------
   Runs in a worker. The bells themselves are samples made from recordings; this only makes the places
   you can stand to hear them. */
function dice(seed) {                                                         // repeatable randomness
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* Across the fen there's nothing for the sound to come back from, so there's no echo. But on a still, clear night the air is
   coldest at the ground, and sound that sets off upward bends back down. So each blow comes by six paths, two kilometres long,
   within a fortieth of a second (tools/fen.js finds them). Every path loses its high notes to the air, by ISO 9613-1, and some of
   the rest wherever it touches the wet ground, by Delany and Bazley's formula. */
const PATHS = [[0, 9.3, 0], [1.54, 9.3, 1], [22.28, 7.5, 1], [23.52, 7.4, 2], [24.53, 5.4, 1], [25.41, 5.3, 2]];        // ms after the first, degrees to the ground, times it touches the ground
const AIR = { fen: 1788, breeze: 1677 };                                      // the air never holds still: two states of it, and the page drifts between them
const airLoss = (f, km, celsius, humid) => {                                  // dB
  const T = celsius + 273.15, q = T / 293.15, h = humid * 10 ** (4.6151 - 6.8346 * (273.16 / T) ** 1.261);
  const O = 24 + 40400 * h * (.02 + h) / (.391 + h), N = q ** -.5 * (9 + 280 * h * Math.exp(-4.17 * (q ** (-1 / 3) - 1)));
  return 8686 * km * f * f * (1.84e-11 * Math.sqrt(q) + q ** -2.5 * (.01275 * Math.exp(-2239.1 / T) / (O + f * f / O) + .1068 * Math.exp(-3352 / T) / (N + f * f / N)));
};
function acrossTheFen(sr, seed) {
  const n = Math.floor(sr * .09), rnd = dice(seed), bell = () => rnd() + rnd() + rnd() + rnd() - 2, WET = 4e5, STEP = 9;      // how hard the ground is to blow through: wet grass on peat
  const paths = PATHS.flatMap(([ms, deg, touches]) => { const late = 3 + ms + (ms && bell() * 1.6), loud = 1 + bell() * .35; return Array.from({ length: 6 }, () => ({ at: (late + bell() * .16) / 1000, sin: Math.sin(deg * Math.PI / 180), touches, loud: loud / 6 })); });
  return [0, 1].map(() => {
    const h = new Float32Array(n), ear = paths.map(p => p.at + bell() * 6e-5);
    for (let f = STEP * 8; f < 6000; f += STEP) {
      const x = 1.2 * f / WET, zr = 1 + .0571 * x ** -.754, zi = .087 * x ** -.732, far = 10 ** (-airLoss(f, 2, 4, 90) / 20) / (1 + (140 / f) ** 4); let re = 0, im = 0;
      paths.forEach((p, k) => {
        const a = zr * p.sin, b = zi * p.sin, d = (a + 1) ** 2 + b * b, gr = (a * a + b * b - 1) / d, gi = 2 * b / d; let u = p.loud, v = 0;     // what the ground gives back
        for (let q = 0; q < p.touches; q++) [u, v] = [u * gr - v * gi, u * gi + v * gr];
        const w = -2 * Math.PI * f * ear[k], c = Math.cos(w), e = Math.sin(w); re += u * c - v * e; im += u * e + v * c;
      });
      const w = 2 * Math.PI * f / sr, cw = Math.cos(w), sw = Math.sin(w); let c = far, e = 0;
      for (let i = 0; i < n; i++) { h[i] += re * c - im * e; [c, e] = [c * cw - e * sw, c * sw + e * cw]; }
    }
    for (let i = 0; i < 400; i++) h[n - 1 - i] *= i / 400;
    let e = 0; for (const v of h) e += v * v; const norm = 1 / Math.sqrt(e); return h.map(v => v * norm);
  });
}

/* Places to stand. Each is an echo: the bell chamber's own walls, the houses across the lane, the stone of the staircase, the hills. */
function placeEcho(kind, sr) {
  if (kind in AIR) return acrossTheFen(sr, AIR[kind]);
  const S = {
    belfry: { len: .8, t60: .55, late: .6, bright: 3800, swell: .005, taps: [[.0035, .5], [.0062, .45], [.0091, .4], [.0137, .34], [.0191, .28], [.0276, .2]] },
    outside: { len: 1.4, t60: .9, late: .5, bright: 2600, swell: .03, taps: [[.052, .34], [.094, .42], [.131, .28], [.208, .24], [.327, .12]] },
    stairs: { len: 1.0, t60: .62,  late: .8,  bright: 2100, taps: [[.006, .6], [.011, .5], [.019, .4], [.027, .33], [.041, .2]] },
    valley: { len: 3.4, t60: 2.6,  late: 1.1, bright: 1500, taps: [[.03, .3], [.09, .3], [.41, .22], [.78, .16], [1.24, .1]] }
  }[kind], n = Math.floor(sr * S.len), out = [];
  for (let c = 0; c < 2; c++) {
    const rnd = dice(1730 + c * 17 + kind.length), h = new Float32Array(n); let lp = 0, dc = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, k = Math.exp(-2 * Math.PI * S.bright * (.35 + .65 * Math.exp(-t * 2.2)) / sr);
      const grow = 1 - Math.exp(-t / (S.swell || .02));
      lp = lp * k + (rnd() * 2 - 1) * (1 - k); dc = dc * .995 + lp * .005;
      h[i] = (lp - dc) * grow * Math.pow(10, -3 * t / S.t60) * S.late;
    }
    for (const [at, g] of S.taps) { const i = Math.floor(sr * at * (1 + (rnd() - .5) * .16)); for (let j = 0; j < 40 && i + j < n; j++) h[i + j] += g * (rnd() * 2 - 1) * Math.exp(-j / 9); }
    let e = 0; for (const v of h) e += v * v; const norm = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) h[i] *= norm;
    out.push(h);
  }
  return out;
}
