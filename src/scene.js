/* ---------- The picture ----------
   Two layers. "land" is the sky, the country and the tower cut open; it is repainted when the
   light changes. "works" is everything that moves: bells, wheels, ropes. Measurements are in
   units of a tower 600 wide standing on y = 0, scaled to fit. */
const Scene = (() => {
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
  const mix = (a, b, t) => a.map((v, k) => lerp(v, b[k], t));
  const css = (c, a = 1) => `rgba(${c.map(v => Math.round(clamp(v, 0, 255))).join(',')},${a})`;
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const rand = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  /* --- light --- */
  // sun's height, then the sky from the top down to the horizon
  const SKIES = [
    [-18, '#0d1440', '#152158', '#223474', '#38508f'],
    [-11, '#121c50', '#22327a', '#4a5597', '#8a7fae'],
    [-5,  '#22397f', '#4f62a8', '#a88bb6', '#ee9a86'],
    [-.5, '#3f67ac', '#8fa3cf', '#eebaa6', '#ffcb6b'],
    [5,   '#4f8fc6', '#92c2dd', '#dbe4d6', '#ffe2a0'],
    [14,  '#4a9bd0', '#86c6e2', '#bfe2ea', '#eef3df'],
    [60,  '#3b93d2', '#79bfe6', '#b4deee', '#e6f3ec']
  ].map(([a, ...c]) => [a, c.map(hex)]);
  const skyAt = alt => {
    let k = 0; while (k < SKIES.length - 2 && alt > SKIES[k + 1][0]) k++;
    const [a, A] = SKIES[k], [b, B] = SKIES[k + 1], t = clamp((alt - a) / (b - a));
    return A.map((c, j) => mix(c, B[j], t));
  };
  const ramp = (stops, v) => { const p = clamp(v) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(p)); return mix(stops[k], stops[k + 1], p - k); };

  let W = 0, H = 0, cx = 0, gy = 0, s = 1, wide = true, roof = 0, L = null;
  const size = o => { ({ W, H, cx, gy, s, wide, roof } = o); };        // roof: how high the sun may climb, clear of the words

  // everything about the light at one moment
  const lightAt = (sun, moon, when) => {
    const night = 1 - ease(-9, 3, sun.alt), dusk = ease(-9, -2, sun.alt) * (1 - ease(2, 12, sun.alt));
    const moonlight = ease(-2, 25, moon.alt) * moon.lit * night;
    const year = new Date(when), doy = (when - Date.UTC(year.getUTCFullYear(), 0, 1)) / 864e5;
    const sky = skyAt(sun.alt).map((c, j) => mix(c, hex(['#1a2a6c', '#26418a', '#3a5da0', '#5f83b8'][j]), moonlight * .75));
    // paint a daylight colour as it would look now
    const tint = (c, flat = 0) => {
      if (typeof c === 'string') c = hex(c);
      const g = (c[0] * .3 + c[1] * .55 + c[2] * .15) / 255;
      const n = mix(mix(hex('#070c2a'), hex(moonlight > .3 ? '#8fb0dc' : '#6d86bd'), Math.pow(g, 1.25) * lerp(.8, 1, moonlight)), c, .1);
      return mix(mix(c, n, night * (1 - flat)), hex('#ff9a5c'), dusk * .16 * (1 - flat));
    };
    return { sun, moon, night, dusk, moonlight, doy, sky, tint, hour: year.getUTCHours() + year.getUTCMinutes() / 60 };
  };

  /* --- seasons --- */
  const around = (d, keys) => {                            // colours keyed to days of the year, wrapping round
    let k = keys.length - 1; for (let j = 0; j < keys.length; j++) if (d >= keys[j][0]) k = j;
    if (d < keys[0][0]) k = keys.length - 1;
    const a = keys[k], b = keys[(k + 1) % keys.length], span = (b[0] - a[0] + 365.25) % 365.25 || 365.25;
    return mix(hex(a[1]), hex(b[1]), clamp(((d - a[0] + 365.25) % 365.25) / span));
  };
  const GRASS = [[15, '#a9c4a4'], [70, '#8fbf6a'], [125, '#7cc04f'], [190, '#86b04c'], [260, '#7fa650'], [320, '#8cae78'], [350, '#a6c2a2']];
  const CORN  = [[15, '#a58a74'], [75, '#9aa86a'], [130, '#6fae4c'], [185, '#d9b84e'], [225, '#efc65a'], [250, '#d8b777'], [285, '#8f6a50'], [345, '#a28872']];
  const PASTURE = [[15, '#c3d2b4'], [80, '#a4c86e'], [140, '#97cb58'], [200, '#b4c25e'], [280, '#9ab25c'], [345, '#bfcfb0']];
  const LEAF  = [[95, '#b7cf5a'], [135, '#5da046'], [200, '#3b7a41'], [262, '#6f8a3c'], [292, '#d08a2f'], [318, '#a8552a']];
  const leafiness = d => ease(96, 134, d) * (1 - ease(296, 326, d));

  /* --- pieces --- */
  const poly = (g, pts, fill) => { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); };
  const box = (g, x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
  const ridge = (x, seed, amp, len) => Math.sin(x / len + seed) * amp + Math.sin(x / len * 2.3 + seed * 1.7) * amp * .45 + Math.sin(x / len * .43 + seed * 3.1) * amp * .8;
  const hill = (g, base, seed, amp, len, fill, to) => { g.beginPath(); g.moveTo(0, to); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, base + ridge(x - cx, seed, amp, len)); g.lineTo(W + 8, to); g.closePath(); g.fillStyle = fill; g.fill(); };
  const arch = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w * .62); g.quadraticCurveTo(x + w * .04, y + w * .16, x + w / 2, y); g.quadraticCurveTo(x + w * .96, y + w * .16, x + w, y + w * .62); g.lineTo(x + w, y + h); g.closePath(); };

  const branch = (g, x, y, a, len, w, depth, seed) => {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a - .15) * len * .55, y + Math.sin(a - .15) * len * .55, x2, y2); g.stroke();
    if (!depth) return;
    const n = depth > 3 ? 3 : 2;
    for (let k = 0; k < n; k++) { const r = rand(seed + k * 3.7 + depth), spread = n === 3 ? (k - 1) * .62 : (k - .5) * .85; branch(g, x2, y2, a + spread + (r - .5) * .38, len * (.68 + r * .16), w * .62, depth - 1, seed * 1.31 + k + 1); }
  };
  const tree = (g, x, y, h, seed) => {
    const leaf = leafiness(L.doy), bark = L.tint('#6b5a58');
    g.strokeStyle = css(bark); g.lineCap = 'round'; branch(g, x, y, -Math.PI / 2 + (rand(seed) - .5) * .12, h * .3, h * .05, 5, seed);
    if (leaf > .02) {
      const c = around(L.doy, LEAF), R = h * .24 * Math.sqrt(leaf), tones = [[mix(c, hex('#1a3350'), .42), .035, .03, 1.04, 11], [c, -.012, -.012, .92, 10], [mix(c, hex('#fff2a8'), .22), -.075, -.085, .5, 6]];
      for (const [f, dx, dy, m, n] of tones) { g.fillStyle = css(L.tint(f)); g.beginPath(); for (let k = 0; k < n; k++) { const a = k / n * TAU + seed, far = .5 + rand(seed + k) * .5, px = x + (Math.cos(a) * .24 * far * m + dx) * h, py = y - h * .66 + (Math.sin(a) * .19 * far * m + dy) * h, r = R * m * (.55 + rand(seed + k * 2 + 5) * .3); g.moveTo(px + r, py); g.arc(px, py, r, 0, TAU); } g.fill(); }
    }
  };

  const cottage = (g, x, y, w, seed) => {
    const h = w * .42, rf = w * .4, wall = L.tint(['#f0dcc0', '#e6b9a0', '#f3ead8', '#d9c3a8'][Math.floor(rand(seed) * 4)]), side = mix(wall, L.tint('#5a4a86'), .45);
    const roof = L.tint(rand(seed + 3) > .5 ? '#7a5566' : '#c46a4a'), end = w * .3, frost = L.doy < 45 || L.doy > 335 ? .28 : 0;
    box(g, x, y - h, w - end, h, css(wall)); poly(g, [[x + w - end, y], [x + w - end, y - h], [x + w - end / 2, y - h - rf], [x + w, y - h], [x + w, y]], css(side));
    poly(g, [[x - w * .03, y - h], [x + end * .5, y - h - rf], [x + w - end / 2, y - h - rf], [x + w - end, y - h]], css(mix(roof, L.tint('#ffffff'), frost)));
    box(g, x + w * .28, y - h - rf - w * .16, w * .09, w * .22, css(side));
    const awake = L.night > .45 && (rand(seed + 5) > .55 || (L.hour > 16 && L.hour < 23) || (L.hour > 5.5 && L.hour < 9)), glow = awake ? [255, 205, 110] : mix(wall, L.tint('#33406e'), .75);
    for (const k of [.12, .42]) box(g, x + w * k, y - h * .68, w * .13, h * .3, css(glow));
    if (awake || L.sun.alt < 12) { g.strokeStyle = css(mix(L.sky[2], [255, 255, 255], .25), .7); g.lineWidth = w * .05; g.beginPath(); let px = x + w * .325, py = y - h - rf - w * .18; g.moveTo(px, py); for (let k = 1; k < 7; k++) g.lineTo(px + Math.sin(k * .9 + seed) * w * .05 * k * .5 + k * w * .05, py - k * w * .13); g.stroke(); }
  };

  /* --- the whole view --- */
  const land = (g, t, light) => {
    L = light;
    const { tint, sky, sun, moon, night } = L, hy = gy - (wide ? 128 : 74) * Math.min(1, s * 1.05), reach = Math.max(W / 2, 330);
    const spot = (az, alt) => [cx + az / 90 * reach * (wide ? 1.36 : 1.06), hy + 14 - alt / 70 * (hy - roof - 26)];
    // sky in flat bands, closing up toward the horizon
    const N = 11; for (let k = 0; k < N; k++) { const a = Math.pow(k / N, .82), b = Math.pow((k + 1) / N, .82); box(g, 0, Math.floor(a * (hy + 40)), W, Math.ceil((b - a) * (hy + 40)) + 1, css(ramp(sky, (k + .15) / (N - .7)))); }
    if (night > .15) for (const [az, alt, mag] of Sky.stars(t)) {
      const [x, y] = spot(az, alt), r = Math.max(.9, 2.6 - mag * .45), a = clamp((night - .15) * 1.4) * clamp(1.25 - mag * .15) * (1 - L.moonlight * .2) * clamp(alt / 6);
      g.fillStyle = css([255, 250, 232], a); g.beginPath(); if (mag < 1.3) { const q = r * 2.1; for (let k = 0; k < 8; k++) { const d = k % 2 ? r * .62 : q, th = k / 8 * TAU; g.lineTo(x + Math.cos(th) * d, y + Math.sin(th) * d); } } else g.arc(x, y, r, 0, TAU); g.fill();
    }
    const disc = wide ? 25 : 18;
    if (sun.alt > -6) { const [x, y] = spot(sun.az, sun.alt); const c = mix(hex('#ff8a4a'), hex('#fff3b8'), ease(-1, 16, sun.alt)); for (const [r, a] of [[7.5, .1], [4.4, .14], [2.5, .2]]) { g.fillStyle = css(c, a); g.beginPath(); g.arc(x, y, disc * r, 0, TAU); g.fill(); } g.fillStyle = css(c); g.beginPath(); g.arc(x, y, disc, 0, TAU); g.fill(); }
    if (moon.alt > -4) {
      const [x, y] = spot(moon.az, moon.alt), seen = lerp(.55, 1, night), pale = mix(sky[1], [255, 247, 220], seen);
      if (night > .2) for (const [r, a] of [[6.2, .05], [3.8, .07], [2.2, .1]]) { g.fillStyle = css([215, 225, 255], a * moon.lit * night); g.beginPath(); g.arc(x, y, disc * r, 0, TAU); g.fill(); }
      g.save(); g.translate(x, y); g.rotate(-(moon.limb - moon.q));          // bright edge toward the sun
      if (night > .4) { g.fillStyle = css(mix(sky[1], [120, 140, 190], .35)); g.beginPath(); g.arc(0, 0, disc, 0, TAU); g.fill(); }
      g.fillStyle = css(pale); g.beginPath(); g.arc(0, 0, disc, Math.PI, 0); g.ellipse(0, 0, disc, disc * Math.abs(1 - 2 * moon.lit), 0, 0, Math.PI, moon.lit < .5); g.fill();
      if (night > .3) { g.save(); g.beginPath(); g.arc(0, 0, disc * .98, 0, TAU); g.clip(); g.rotate(moon.limb - moon.q); g.fillStyle = css(mix(pale, [150, 160, 195], .32), moon.lit); for (const [u, v, r] of [[-.28, -.3, .3], [.2, -.32, .22], [.42, .02, .2], [-.42, .16, .26], [-.05, .5, .13]]) { g.beginPath(); g.arc(u * disc, v * disc, r * disc, 0, TAU); g.fill(); } g.restore(); }
      g.restore();
    }
    // clouds: long flat ones, drifting with the date
    const cloud = mix(sky[2], night > .5 ? hex('#7f98cf') : [255, 255, 255], lerp(.62, .22, night)), hours = t / 36e5;
    for (let k = 0; k < 5; k++) {
      const day = Math.floor(hours / 31 + k * .37); if (rand(day * 7.3 + k) < .45) continue;
      const w = (120 + rand(k + day) * 190) * (wide ? 1 : .6), x = ((hours * (9 + k * 3) + rand(k * 5.1 + day) * 4000) % (W + 2 * w)) - w, y = hy * (.18 + rand(k * 2.2 + day * 1.3) * .5);
      g.fillStyle = css(cloud, .85); g.beginPath(); for (const [dx, dy, r] of [[0, 0, 1], [.24, -.055, .6], [-.2, .05, .7]]) g.roundRect(x + dx * w - w * r / 2, y + dy * w, w * r, w * .06, w * .03); g.fill();
    }
    const far = c => css(mix(tint(c), sky[3], .5)), mid = c => css(mix(tint(c), sky[3], .2));
    hill(g, hy - 8, 1.3, 15, 210, css(mix(tint('#7c86b8'), sky[3], .58)), gy);
    hill(g, hy + 16, 4.2, 12, 150, css(mix(tint('#6f8fa0'), sky[3], .34)), gy);
    // fields
    const grass = around(L.doy, GRASS), corn = around(L.doy, CORN), past = around(L.doy, PASTURE), hedge = mix(around(L.doy, [[15, '#5c5468'], [120, '#46703e'], [250, '#4d6b3c'], [330, '#5f5362']]), hex('#2a3a5c'), .2);
    const top = x => hy + 40 + ridge(x - cx, 2.2, 8, 190), low = x => gy + 6 + ridge(x - cx, 5.5, 5, 260);
    hill(g, hy + 40, 2.2, 8, 190, css(tint(past)), H);
    const rows = 3, cut = [0, .24, .56, 1];
    for (let r = 0; r < rows; r++) {
      const wide0 = (wide ? 170 : 110) * (.8 + r * .55), n = Math.ceil(W / wide0) + 3;
      for (let k = -1; k < n; k++) {
        const x0 = k * wide0 + rand(r * 9 + 2) * wide0 - (r * 60) % wide0, x1 = x0 + wide0, slant = (cx - (x0 + x1) / 2) * -.12;
        const yA = x => lerp(top(x), low(x), cut[r]), yB = x => lerp(top(x), low(x), cut[r + 1]);
        const c = [grass, corn, past, corn, grass, past][Math.floor(rand(k * 3.3 + r * 7.7 + 1) * 6)];
        g.beginPath(); g.moveTo(x0, yA(x0)); for (let q = 0; q <= 6; q++) g.lineTo(lerp(x0, x1, q / 6), yA(lerp(x0, x1, q / 6))); for (let q = 6; q >= 0; q--) { const xx = lerp(x0, x1, q / 6) + slant; g.lineTo(xx, yB(xx)); } g.closePath();
        g.fillStyle = css(mix(tint(c), sky[3], .16 - r * .06)); g.fill();
        g.strokeStyle = css(mix(mix(tint(hedge), tint(c), .2 + night * .4), sky[3], .14 - r * .05)); g.lineWidth = 2 + r * 1.1; g.beginPath(); for (let q = 0; q <= 6; q++) { const xx = lerp(x0, x1, q / 6); q ? g.lineTo(xx, yA(xx)) : g.moveTo(xx, yA(xx)); } g.stroke();
        g.beginPath(); g.moveTo(x0, yA(x0)); g.lineTo(x0 + slant, yB(x0 + slant)); g.stroke();
        if (rand(k + r * 4.4) > .45) tree(g, x0 + wide0 * .1, yA(x0) + 3, (26 + rand(k * 1.7 + r) * 16) * (1 + r * .35), k * 3 + r * 11 + 5);
      }
    }
    if (wide) {
      const vy = lerp(hy + 40, gy, .5); for (const [u, w, k] of [[.035, 66, 1], [.09, 52, 2], [.15, 74, 3], [.225, 56, 4]]) if (u * W + w < cx - 310 * s) cottage(g, u * W, vy + ridge(u * W - cx, 2.2, 6, 190) + (k % 2) * 12, w, k * 2.7);
      nave(g);
    }
    // churchyard
    hill(g, gy + 1, 5.5, 3, 260, css(tint(mix(grass, hex('#ffffff'), .08))), H); const near = tint(mix(grass, hex('#28506a'), .3)); hill(g, gy + 25, 1.1, 3, 230, css(near), H);
    if (wide) { yew(g, cx - 366 * s, gy + 12, 150 * s); stones(g, [[-470, 9], [-428, 22], [-560, 20], [-622, 7], [-700, 19], [338, 24], [402, 11]]); tree(g, Math.min(W - 40, cx + 560 * s), gy + 20, 340 * s, 8.3); }
    g.save(); g.translate(cx, gy); g.scale(s, s); tower(g, t); g.restore();
    return near;
  };

  const yew = (g, x, y, h) => {
    const spire = (x, h, w) => { g.beginPath(); g.moveTo(x, y - h); g.bezierCurveTo(x + w * .5, y - h * .86, x + w * .62, y - h * .3, x + w * .42, y - h * .03); g.quadraticCurveTo(x, y + h * .03, x - w * .42, y - h * .03); g.bezierCurveTo(x - w * .62, y - h * .3, x - w * .5, y - h * .86, x, y - h); g.closePath(); };
    for (const [dx, k] of [[.27, .78], [-.25, .72], [0, 1]]) { const px = x + dx * h, ph = h * k, w = h * .44; spire(px, ph, w); g.fillStyle = css(L.tint('#1c3a46')); g.fill(); g.save(); spire(px, ph, w); g.clip(); g.translate(-w * .2, h * .03); spire(px, ph, w); g.fillStyle = css(L.tint('#336354')); g.fill(); g.restore(); }
  };
  const stones = (g, at) => { for (const [dx, dy] of at) { const x = cx + dx * s, y = gy + dy, w = 17 + rand(dx) * 8, h = 25 + rand(dx + 2) * 13, tilt = (rand(dx + 4) - .5) * .2; g.save(); g.translate(x, y); g.rotate(tilt); for (const [c, o] of [['#6d6a86', 3], ['#b9b4bd', 0]]) { g.fillStyle = css(L.tint(c)); g.beginPath(); g.roundRect(-w / 2 + o, -h, w, h + 5, [w * .45, w * .45, 0, 0]); g.fill(); } g.restore(); } };

  const nave = g => {
    g.save(); g.translate(cx, gy + 3); g.scale(s, s);
    const wall = css(L.tint('#cbbcae')), shade = css(L.tint('#8b7f9c')), frost = L.doy < 45 || L.doy > 335 ? .2 : 0, roof = css(mix(L.tint('#6b6484'), L.tint('#ffffff'), frost)), lit = L.night > .45;
    g.translate(-44, 0); box(g, 298, -168, 422, 168, wall); poly(g, [[298, -168], [298, -262], [700, -262], [728, -168]], roof); box(g, 298, -172, 432, 7, shade);
    box(g, 720, -132, 190, 132, wall); poly(g, [[716, -132], [716, -204], [884, -204], [918, -132]], roof); box(g, 716, -136, 202, 6, shade);
    for (const x of [414, 520, 626]) { box(g, x - 11, -150, 14, 150, shade); }
    for (const [x, w, y, h] of [[344, 48, -138, 96], [450, 48, -138, 96], [556, 48, -138, 96], [656, 46, -138, 96], [768, 40, -108, 78], [838, 40, -108, 78]]) {
      arch(g, x, y, w, h); g.fillStyle = lit ? css([255, 196, 96]) : css(L.tint('#3c4a7a')); g.fill();
      if (lit) { g.save(); arch(g, x, y, w, h); g.clip(); for (let k = 0; k < 12; k++) { g.fillStyle = css([[214, 66, 60], [66, 104, 190], [250, 220, 150], [92, 150, 110]][Math.floor(rand(x + k) * 4)], .5); g.fillRect(x + (k % 3) * w / 3, y + Math.floor(k / 3) * h / 4, w / 3 - 2, h / 4 - 3); } g.restore(); }
      g.strokeStyle = wall; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w / 2, y + 6); g.lineTo(x + w / 2, y + h); g.stroke();
    }
    g.restore();
  };

  /* --- the tower, cut open --- */
  const ROOM = 214, FLOOR = 14, TIER = 107, LOFT = TIER * 3 + 8, IN = 230, OUT = 254;   // chamber height, floor, one row of bells, belfry height, half widths
  const BELL = b => { const u = (b - 1) / 11, tier = (b - 1) % 3; return { x: lerp(-190, 176, u), y: -(ROOM + FLOOR) - TIER * (2.5 - tier) - 1, r: lerp(34, 50, Math.pow(u, .85)), tier }; };
  const BELLS = Array.from({ length: 12 }, (_, k) => BELL(k + 1));

  const tower = (g, t) => {
    const stone = L.tint('#d6c6b2'), dim = L.tint('#8f84a0'), red = hex('#c02c3a'), cut = css(mix(red, L.tint(red), .3)), top = -(ROOM + FLOOR + LOFT);
    // buttresses stepping up the outside
    for (const d of [-1, 1]) {
      poly(g, [[d * OUT, 4], [d * (OUT + 40), 4], [d * (OUT + 40), -138], [d * (OUT + 27), -162], [d * (OUT + 27), -318], [d * (OUT + 14), -342], [d * (OUT + 14), -486], [d * OUT, -508]], css(d < 0 ? stone : dim));
      poly(g, [[d * OUT, -138], [d * (OUT + 40), -138], [d * (OUT + 27), -162], [d * OUT, -162]], css(d < 0 ? L.tint('#f1e6d6') : L.tint('#a99fb6')));
      poly(g, [[d * OUT, -318], [d * (OUT + 27), -318], [d * (OUT + 14), -342], [d * OUT, -342]], css(d < 0 ? L.tint('#f1e6d6') : L.tint('#a99fb6')));
    }
    // inside
    const loft = mix(hex('#43335f'), L.tint('#8f7a94'), .34), deep = mix(loft, hex('#1e1638'), .5), wall = mix(hex('#fce9c4'), L.tint('#f6f1e8'), .22);
    box(g, -IN, top, IN * 2, LOFT, css(loft)); box(g, -IN, -ROOM, IN * 2, ROOM, css(wall));
    // louvred windows in the bell chamber, with the sky between the slats
    for (const x of [-152, 34]) {
      const w = 118, y0 = top + 26, h = LOFT - 62; g.save(); arch(g, x, y0, w, h); g.clip(); g.fillStyle = css(mix(loft, L.sky[2], .8)); g.fillRect(x, y0, w, h);
      g.fillStyle = css(deep); for (let y = y0 + 4; y < y0 + h; y += 17) g.fillRect(x, y, w, 9); g.fillStyle = css(mix(loft, deep, .4)); g.fillRect(x + w / 2 - 6, y0, 12, h); g.restore();
    }
    // the oak frame
    const oak = css(mix(hex('#8f5c3a'), L.tint('#8f5c3a'), .25)), oak2 = css(mix(hex('#5c3a38'), L.tint('#5c3a38'), .25));
    for (let k = 0; k < 3; k++) { const y = BELLS[k].y; box(g, -IN, y + 5, IN * 2, 7, oak2); box(g, -IN, y - 5, IN * 2, 10, oak); }
    for (const { x, y } of BELLS) for (const d of [-1, 1]) poly(g, [[x - 3, y], [x + 3, y], [x + d * 15 + 3.5, y + 53], [x + d * 15 - 3.5, y + 53]], oak2);
    // the floor between, with a hole for each rope
    box(g, -IN, -(ROOM + FLOOR), IN * 2, FLOOR, oak); box(g, -IN, -ROOM - 5, IN * 2, 5, oak2);
    // the ringing chamber
    g.save(); g.beginPath(); g.rect(-IN, -ROOM, IN * 2, ROOM); g.clip();
    const glow = .22 + L.night * .5; for (const [r, a] of [[250, .16], [165, .2], [92, .28]]) { g.fillStyle = css([255, 210, 120], a * glow); g.beginPath(); g.arc(0, -ROOM + 30, r, 0, TAU); g.fill(); }
    g.restore();
    const paint = css(mix(hex('#2b6c6c'), L.tint('#2b6c6c'), .18)), paint2 = css(mix(hex('#225659'), L.tint('#225659'), .18));
    box(g, -IN, -62, IN * 2, 62, paint); for (let x = -IN + 8; x < IN - 20; x += 38) box(g, x, -52, 30, 40, paint2);
    box(g, -IN, -66, IN * 2, 5, css(mix(hex('#fff3d6'), L.tint('#fff3d6'), .2))); box(g, -IN, -6, IN * 2, 6, oak2);
    board(g, -196, -188, 70, 86); board(g, 126, -188, 70, 86); clock(g, 0, -150, 26); furniture(g);
    // the cut faces of the masonry, in red, as the old draughtsmen did it
    g.fillStyle = cut; g.beginPath();
    g.rect(-OUT, top - 12, OUT - IN, 12 - top + 13); g.rect(IN, top - 12, OUT - IN, 12 - top + 13); g.rect(-OUT, top - 12, OUT * 2, 13); g.rect(-OUT - 7, top - 25, OUT * 2 + 14, 14);
    g.rect(-OUT - 12, 5, OUT - IN + 24, 13); g.rect(IN - 12, 5, OUT - IN + 24, 13); g.fill();
    // parapet and pinnacles
    const P = OUT + 7, n = 6, m = 50, gap = (P * 2 - m) / (n - 1); box(g, -P, top - 37, P * 2, 13, css(stone));
    for (let k = 0; k < n; k++) { box(g, -P + k * gap, top - 60, m, 24, css(stone)); box(g, -P + k * gap + m - 9, top - 60, 9, 24, css(dim)); }
    for (const d of [-1, 1]) { const x = d * (OUT - 9); poly(g, [[x - 13, top - 60], [x - 13, top - 96], [x, top - 142], [x, top - 60]], css(stone)); poly(g, [[x + 13, top - 60], [x + 13, top - 96], [x, top - 142], [x, top - 60]], css(dim)); box(g, x - 16, top - 99, 32, 5, css(stone)); }
    vane(g, 0, top - 60, t);
    for (const { x } of BELLS) box(g, x - 5, -ROOM - 5, 10, 8, css(hex('#33203a')));
    if (s > .8) { g.fillStyle = '#ffe9bd'; g.font = '13px Radley, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; BELLS.forEach(({ x }, k) => g.fillText('1234567890ET'[k], x + 12, -ROOM - FLOOR / 2 - 1)); }
  };
  const vane = (g, x, y, t) => {
    const gold = css(mix(hex('#f1b93c'), L.tint('#f1b93c'), .3)), turn = Math.cos(t / 36e5 * .7 + Math.sin(t / 9e6)) > 0 ? 1 : -1;
    g.strokeStyle = css(L.tint('#4b4560')); g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 70); g.stroke();
    g.save(); g.translate(x, y - 74); g.scale(turn, 1); g.fillStyle = gold; g.beginPath();                // a weathercock
    g.moveTo(-26, -4); g.quadraticCurveTo(-34, -30, -20, -34); g.quadraticCurveTo(-24, -20, -10, -16); g.quadraticCurveTo(2, -14, 7, -28); g.lineTo(5, -36); g.lineTo(10, -33); g.lineTo(12, -39); g.lineTo(15, -33); g.lineTo(19, -34); g.lineTo(19, -28); g.lineTo(26, -24); g.lineTo(19, -22); g.quadraticCurveTo(18, 0, 2, 4); g.lineTo(-10, 4); g.quadraticCurveTo(-20, 2, -26, -4); g.fill(); g.restore();
    g.strokeStyle = gold; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 20, y - 50); g.lineTo(x + 20, y - 50); g.stroke();
  };
  const board = (g, x, y, w, h) => { box(g, x - 3, y - 3, w + 6, h + 6, css(hex('#6b4432'))); box(g, x, y, w, h, css(hex('#1d1a26'))); g.fillStyle = css(hex('#d8a83e')); g.fillRect(x + w * .22, y + 9, w * .56, 5); for (let k = 0; k < 9; k++) { const q = (.62 + rand(x + k) * .22) * w; g.fillRect(x + (w - q) / 2, y + 22 + k * 7, q, 1.8); } };
  const clock = (g, x, y, r) => {
    g.fillStyle = css(hex('#3a2a44')); g.beginPath(); g.arc(x, y, r + 4, 0, TAU); g.fill(); g.fillStyle = css(hex('#fffaf0')); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = css(hex('#3a2a44')); g.lineWidth = 2; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(x + Math.sin(a) * r * .8, y - Math.cos(a) * r * .8); g.lineTo(x + Math.sin(a) * r * .93, y - Math.cos(a) * r * .93); g.stroke(); }
    const hand = (a, l, w) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); }; const h = L.localHour; hand(h / 12 * TAU, r * .5, 4); hand((h % 1) * TAU, r * .74, 2.6);
  };
  const furniture = g => {
    const oak = css(hex('#b57a45')), dark = css(hex('#7a4b33'));
    box(g, -214, -34, 112, 7, oak); box(g, -207, -27, 7, 27, dark); box(g, -116, -27, 7, 27, dark);
    // a cat, asleep: it has heard worse
    const fur = css(hex('#e8893a')), pale = css(hex('#ffd9a0')), line = css(hex('#8a3f22'));
    g.fillStyle = fur; g.beginPath(); g.moveTo(-196, -34); g.bezierCurveTo(-204, -58, -176, -66, -158, -60); g.bezierCurveTo(-136, -56, -134, -40, -140, -34); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(-187, -44, 13, 10.5, -.15, 0, TAU); g.fill(); poly(g, [[-198, -49], [-198, -61], [-190, -53]], fur); poly(g, [[-186, -54], [-179, -61], [-177, -49]], fur);
    g.strokeStyle = pale; g.lineWidth = 6.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-141, -40); g.quadraticCurveTo(-150, -34, -172, -37); g.stroke();
    g.strokeStyle = line; g.lineWidth = 1.5; for (const x of [-193, -184]) { g.beginPath(); g.arc(x, -46, 2.6, .2, Math.PI - .2); g.stroke(); } for (const x of [-166, -158, -150]) { g.beginPath(); g.moveTo(x, -61); g.lineTo(x + 2, -53); g.stroke(); }
    // the tenor is rung standing on a box
    box(g, 150, -15, 56, 15, oak); box(g, 150, -15, 56, 4, dark);
  };

  /* --- what moves --- */
  const OMEGA = b => lerp(4.3, 3.5, (b - 1) / 11), LATE = .2;           // how fast each bell falls; how long after the bottom it speaks
  // angle turned by a bell since it was last mouth up at handstroke: 0 to 2pi and back again
  const angle = (b, blows, t) => {
    let k = 0; while (k < blows.length - 1 && t > (blows[k].at + blows[k + 1].at) / 2 - LATE * 1000) k++;
    const w = OMEGA(b), a = 4 * Math.atan(Math.exp(w * ((t - blows[k].at) / 1000 + LATE)));
    return blows[k].hand ? a : TAU - a;
  };
  const works = (g, st) => {                                 // st: { turn[12], hot[12], tongue[12], follow }
    g.save(); g.translate(cx, gy); g.scale(s, s); g.clearRect(-240, -570, 480, 575);
for (let tier = 0; tier < 3; tier++) { for (let k = tier; k < 12; k += 3) ropeAbove(g, k); for (let k = tier; k < 12; k += 3) bell(g, k, st); }
    for (let k = 0; k < 12; k++) sally(g, k, st);
    g.restore();
  };
  const GARTER = .75;                                        // where on the wheel the rope is tied
  const ropeAbove = (g, k) => { const { x, y, r } = BELLS[k]; g.strokeStyle = '#ecd9ad'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y + r); g.lineTo(x, -ROOM - 2); g.stroke(); };
  const bell = (g, k, st) => {
    const { x, y, r } = BELLS[k], turn = st.turn[k], hot = st.hot[k];
    g.save(); g.translate(x, y); g.rotate(Math.PI + turn);
    g.strokeStyle = k === 0 ? '#ff6a62' : st.follow === k + 1 ? '#7fb0ff' : '#e2bd84'; g.lineWidth = r * .075; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    g.lineWidth = r * .045; g.beginPath(); for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI + .26; g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); } g.stroke();
    g.strokeStyle = '#8a5a3a'; g.lineWidth = r * .1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * .82); g.stroke();                                   // stay
    const u = r * 1.08, tongue = st.tongue[k];
    g.save(); g.translate(0, u * .16); g.rotate(tongue); g.strokeStyle = '#2d2438'; g.lineWidth = u * .055; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, u * .82); g.stroke(); g.fillStyle = '#2d2438'; g.beginPath(); g.arc(0, u * .7, u * .085, 0, TAU); g.fill(); g.restore();
    const shape = () => { g.beginPath(); g.moveTo(-u * .15, u * .06); g.lineTo(u * .15, u * .06); g.bezierCurveTo(u * .27, u * .08, u * .27, u * .2, u * .275, u * .34); g.bezierCurveTo(u * .29, u * .56, u * .35, u * .66, u * .475, u * .8); g.lineTo(u * .47, u * .86); g.lineTo(-u * .47, u * .86); g.lineTo(-u * .475, u * .8); g.bezierCurveTo(-u * .35, u * .66, -u * .29, u * .56, -u * .275, u * .34); g.bezierCurveTo(-u * .27, u * .2, -u * .27, u * .08, -u * .15, u * .06); g.closePath(); };
    const base = mix(hex('#b9762f'), hex('#ffd98a'), hot), dark = mix(hex('#7d4636'), hex('#e59a45'), hot), pale = mix(hex('#e6ad58'), hex('#fff6d6'), hot);
    shape(); g.fillStyle = css(base); g.fill(); g.save(); shape(); g.clip();
    // light always falls from the upper left, whichever way up the bell is
    g.rotate(-(Math.PI + turn)); const lx = -.76, ly = -.65;
    const mx = -Math.sin(Math.PI + turn) * u * .5, my = Math.cos(Math.PI + turn) * u * .5;
    g.fillStyle = css(dark); g.beginPath(); g.arc(mx - lx * u * .62, my - ly * u * .62, u * .5, 0, TAU); g.fill();
    g.fillStyle = css(pale); g.beginPath(); g.arc(mx + lx * u * .66, my + ly * u * .66, u * .42, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = css(mix(hex('#6d3b33'), hex('#c8742e'), hot)); g.lineWidth = u * .028; for (const v of [.7, .74]) { g.beginPath(); g.moveTo(-u * (.29 + (v - .56) * .75), u * v); g.lineTo(u * (.29 + (v - .56) * .75), u * v); g.stroke(); }
    g.fillStyle = '#6b4432'; g.beginPath(); g.roundRect(-u * .22, -u * .1, u * .44, u * .2, u * .05); g.fill(); g.fillStyle = '#2d2438'; g.beginPath(); g.arc(0, 0, u * .05, 0, TAU); g.fill();
    g.restore();
  };
  const sally = (g, k, st) => {
    const { x } = BELLS[k], pull = Math.abs(st.turn[k] - GARTER) - GARTER, y = -112 - pull / (TAU - 2 * GARTER) * 78;
    const rope = '#c9ab74'; g.strokeStyle = rope; g.lineWidth = 2.4; g.lineCap = 'butt';
    g.save(); g.beginPath(); g.rect(-IN, -ROOM + 3, IN * 2, ROOM); g.clip();
    g.beginPath(); g.moveTo(x, -ROOM); g.lineTo(x, y); g.stroke();
    const end = y + 52, foot = Math.min(-7, end + 58); g.beginPath(); g.moveTo(x, end - 2); g.lineTo(x, foot - 8); g.bezierCurveTo(x, foot + 4, x + 9, foot + 4, x + 9, foot - 8); g.lineTo(x + 7, Math.max(end + 14, foot - 40)); g.stroke();
    const w = 11, h = 56; g.beginPath(); g.moveTo(x - 1.5, y - 4); g.quadraticCurveTo(x - w / 2, y - 2, x - w / 2, y + 7); g.lineTo(x - w / 2, y + h - 9); g.quadraticCurveTo(x - w / 2, y + h - 1, x - 1.5, y + h); g.lineTo(x + 1.5, y + h); g.quadraticCurveTo(x + w / 2, y + h - 1, x + w / 2, y + h - 9); g.lineTo(x + w / 2, y + 7); g.quadraticCurveTo(x + w / 2, y - 2, x + 1.5, y - 4); g.closePath(); g.save(); g.clip();
    const C = ['#d8323f', '#fffaf0', '#2c55b4']; for (let q = -1; q < 9; q++) { const yy = y - 4 + q * 7.4; poly(g, [[x - w, yy + 5], [x + w, yy - 3], [x + w, yy + 5], [x - w, yy + 13]], C[(q + 3) % 3]); }
    g.fillStyle = 'rgba(40,20,60,.18)'; g.fillRect(x + w * .16, y - 6, w, h + 8); g.restore();
        g.restore();
  };
  return { size, lightAt, land, works, angle, BELLS, LATE, lum, css, mix, hex, clamp, lerp, ease };
})();
