// Finds the paths by which sound reaches you across two kilometres of flat fen on a still, clear night: `node tools/fen.js`.
// The air is coldest at the ground, so sound travels faster the higher it goes, and what sets off upward curves back down.
// With the speed rising steadily, each path is made of arcs of circles. Its angle at the ground stays the same at every touch,
// so there's one angle to find for each pattern of touches. The results are PATHS in src/echo.js.
const FAR = 2000, BELLS = 28, EAR = 1.6, SPEED = 334, RISE = .05;             // metres, metres, metres, metres a second at the ground, and how much faster for each metre up
const bent = (angle, height) => Math.acos(Math.min(1, Math.cos(angle) * (1 + RISE * height / SPEED)));       // the angle once it's this high
const along = (angle, height, over) => SPEED / (RISE * Math.cos(angle)) * (Math.sin(angle) + over * Math.sin(bent(angle, height)));       // from the ground to this height, on the way up (over = -1) or down the far side (1)
const time = (angle, height, over) => (Math.asinh(Math.tan(angle)) + over * Math.asinh(Math.tan(bent(angle, height)))) / RISE;
const hop = angle => 2 * SPEED / RISE * Math.tan(angle), hopTime = angle => 2 * Math.asinh(Math.tan(angle)) / RISE;
const found = [], lowest = Math.acos(1 / (1 + RISE * BELLS / SPEED)) + 1e-9;
for (let touches = 0; touches < 4; touches++) for (const ear of touches ? [-1, 1] : [-1]) for (const bells of [-1, 1]) {
  const way = (part, step) => a => touches ? part(a, EAR, ear) + part(a, BELLS, bells) + (touches - 1) * step(a) : part(a, BELLS, bells) - part(a, EAR, -1), short = a => way(along, hop)(a) - FAR;
  for (let a = lowest; a < .5; a += .0005) {
    if (short(a) * short(a + .0005) > 0) continue;
    let lo = a, hi = a + .0005; for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if (short(mid) * short(lo) <= 0) hi = mid; else lo = mid; }
    found.push({ ms: way(time, hopTime)(lo) * 1000, degrees: lo * 180 / Math.PI, touches, metresUp: (SPEED / Math.cos(lo) - SPEED) / RISE });
  }
}
found.sort((p, q) => p.ms - q.ms); const first = found[0].ms;
console.table(found.map(p => ({ 'ms after the first': +(p.ms - first).toFixed(2), 'degrees to the ground': +p.degrees.toFixed(1), 'touches the ground': p.touches, 'highest point, m': Math.round(p.metresUp) })));
