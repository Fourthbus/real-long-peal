/* ---------- The echoes ----------
   Runs in a worker. The bells themselves are samples, taken from recordings of Great St Mary's;
   this only makes the places you can stand to hear them. */
function dice(seed) {                                                         // repeatable randomness
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* Places to stand. Each is an echo: the bell chamber's own walls, the houses across the lane, the stone of the staircase, the hills. */
function placeEcho(kind, sr) {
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
