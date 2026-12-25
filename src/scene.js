/* ---------- The picture ----------
   Two layers. "land" is the sky, Cambridge and the tower of Great St Mary's cut open; it is repainted when the
   light changes. "works" is everything that moves: bells, wheels, ropes. Measurements are in
   units of a tower 600 wide standing on y = 0, scaled to fit. The colours are the 1788 board's: sage and
   verdigris, black, and gold leaf. */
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
    [-18, '#081219', '#0e2029', '#1a3740', '#3a5750'],
    [-11, '#0c1b25', '#183440', '#3d5a58', '#8a8a66'],
    [-5,  '#1b3d49', '#4b6b68', '#a08a62', '#e0a455'],
    [-.5, '#3d6a6d', '#86a08c', '#dcbf84', '#f7c45c'],
    [5,   '#5a8884', '#93ae98', '#cfd2a4', '#f8dc94'],
    [14,  '#5d8f8b', '#8fb09c', '#bccba5', '#f0e3b4'],
    [60,  '#5a908f', '#8bb1a1', '#b7caa8', '#ece4bb']
  ].map(([a, ...c]) => [a, c.map(hex)]);
  const skyAt = alt => {
    let k = 0; while (k < SKIES.length - 2 && alt > SKIES[k + 1][0]) k++;
    const [a, A] = SKIES[k], [b, B] = SKIES[k + 1], t = clamp((alt - a) / (b - a));
    return A.map((c, j) => mix(c, B[j], t));
  };
  const ramp = (stops, v) => { const p = clamp(v) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(p)); return mix(stops[k], stops[k + 1], p - k); };

  let W = 0, H = 0, cx = 0, gy = 0, s = 1, wide = true, roof = 0, edge = 0, stand = 'belfry', sits = false, L = null;
  const size = o => { ({ W, H, cx, gy, s, wide, roof, edge, stand, sits } = o); };        // roof: how high the sun may climb, clear of the words; edge: the frame's width; stand: where you're listening from; sits: whether you've sat down there

  // everything about the light at one moment
  const lightAt = (sun, moon, when) => {
    const night = 1 - ease(-9, 3, sun.alt), dusk = ease(-9, -2, sun.alt) * (1 - ease(2, 12, sun.alt));
    const moonlight = ease(-2, 25, moon.alt) * moon.lit * night;
    const year = new Date(when), doy = (when - Date.UTC(year.getUTCFullYear(), 0, 1)) / 864e5;
    const sky = skyAt(sun.alt).map((c, j) => mix(c, hex(['#12303a', '#1d4650', '#38605f', '#728a78'][j]), moonlight * .75));
    // paint a daylight colour as it would look now
    const tint = (c, flat = 0) => {
      if (typeof c === 'string') c = hex(c); c = mix(c, hex('#c9a95c'), .2 * (1 - flat));          // everything sits under the same old varnish
      const g = (c[0] * .3 + c[1] * .55 + c[2] * .15) / 255;
      const n = mix(mix(hex('#060f14'), hex(moonlight > .3 ? '#a3bdae' : '#75938a'), Math.pow(g, 1.25) * lerp(.8, 1, moonlight)), c, .1);
      return mix(mix(c, n, night * (1 - flat)), hex('#ff9a5c'), dusk * .16 * (1 - flat));
    };
    return { sun, moon, night, dusk, moonlight, doy, sky, tint };
  };

  /* --- seasons --- */
  const around = (d, keys) => {                            // colours keyed to days of the year, wrapping round
    let k = keys.length - 1; for (let j = 0; j < keys.length; j++) if (d >= keys[j][0]) k = j;
    if (d < keys[0][0]) k = keys.length - 1;
    const a = keys[k], b = keys[(k + 1) % keys.length], span = (b[0] - a[0] + 365.25) % 365.25 || 365.25;
    return mix(hex(a[1]), hex(b[1]), clamp(((d - a[0] + 365.25) % 365.25) / span));
  };
  const GRASS = [[15, '#a9c4a4'], [70, '#8fbf6a'], [125, '#7cc04f'], [190, '#86b04c'], [260, '#7fa650'], [320, '#8cae78'], [350, '#a6c2a2']];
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
    const leaf = leafiness(L.doy), bark = L.tint('#5e4c34');
    g.strokeStyle = css(bark); g.lineCap = 'round'; branch(g, x, y, -Math.PI / 2 + (rand(seed) - .5) * .12, h * .3, h * .05, 5, seed);
    if (leaf > .02) {
      const c = around(L.doy, LEAF), R = h * .24 * Math.sqrt(leaf), tones = [[mix(c, hex('#1a3350'), .42), .035, .03, 1.04, 11], [c, -.012, -.012, .92, 10], [mix(c, hex('#fff2a8'), .22), -.075, -.085, .5, 6]];
      for (const [f, dx, dy, m, n] of tones) { g.fillStyle = css(L.tint(f)); g.beginPath(); for (let k = 0; k < n; k++) { const a = k / n * TAU + seed, far = .5 + rand(seed + k) * .5, px = x + (Math.cos(a) * .24 * far * m + dx) * h, py = y - h * .66 + (Math.sin(a) * .19 * far * m + dy) * h, r = R * m * (.55 + rand(seed + k * 2 + 5) * .3); g.moveTo(px + r, py); g.arc(px, py, r, 0, TAU); } g.fill(); }
    }
  };

  // where in the picture something in the sky goes: due south behind the tower, drawing in toward the edges so nothing is lost behind the frame
  const place = (hy, reach) => (az, alt) => { const far = Math.max(60, (az < 0 ? cx : W - cx) - edge - 34), u = Math.abs(az) / 90 * reach * (wide ? 1.36 : 1.06); return [cx + Math.sign(az) * far * Math.tanh(u / far), hy + 14 - Math.sign(alt) * Math.pow(Math.abs(alt) / 70, .42) * (hy - roof - 44)]; };
  const azimuthAt = x => { const far = Math.max(60, (x < cx ? cx : W - cx) - edge - 34), reach = Math.max(W / 2, 330) * (wide ? 1.36 : 1.06); return Math.sign(x - cx) * Math.atanh(Math.min(.97, Math.abs(x - cx) / far)) * far / reach * 90; };

  /* --- the sky --- */
  const heavens = (g, t, hy) => {
    const { sky, sun, moon, night } = L, spot = place(hy, Math.max(W / 2, 330));
    // sky in flat bands, closing up toward the horizon
    const N = 11; for (let k = 0; k < N; k++) { const a = Math.pow(k / N, .82), b = Math.pow((k + 1) / N, .82); box(g, 0, Math.floor(a * (hy + 40)), W, Math.ceil((b - a) * (hy + 40)) + 1, css(ramp(sky, (k + .15) / (N - .7)))); }
    // sown with trefoils, like the board's green ground
    { const gap = Math.max(19, Math.min(31, W / 42)), nx = Math.round((W - 2 * edge) / gap), dx = (W - 2 * edge) / nx; g.fillStyle = css(mix(hex('#3e5c46'), hex('#7f9a80'), night), lerp(.16, .12, night)); g.beginPath(); for (let i = 0; i < nx; i++) for (let j = 0; edge + (j + .5) * dx < hy + 20; j++) Board.trefoil(g, edge + (i + .5) * dx, edge + (j + .5) * dx, gap * .08); g.fill(); }
    if (night > .15) for (const [az, alt, mag] of Sky.stars(t)) {
      const [x, y] = spot(az, alt), r = Math.max(1.1, 3 - mag * .5), a = clamp((night - .15) * 1.4) * clamp(1.25 - mag * .15) * (1 - L.moonlight * .2) * clamp(alt / 6);
      g.fillStyle = css([255, 231, 170], a); g.beginPath(); if (mag < 1.3) { const q = r * 2.1; for (let k = 0; k < 8; k++) { const d = k % 2 ? r * .62 : q, th = k / 8 * TAU; g.lineTo(x + Math.cos(th) * d, y + Math.sin(th) * d); } } else g.arc(x, y, r, 0, TAU); g.fill();
    }
    const disc = wide ? 25 : 18;
    if (sun.alt > -6) { const [x, y] = spot(sun.az, sun.alt); const c = mix(hex('#f0923c'), hex('#f8dc8c'), ease(-1, 16, sun.alt)); for (const [r, a] of [[7.5, .1], [4.4, .14], [2.5, .2]]) { g.fillStyle = css(c, a); g.beginPath(); g.arc(x, y, disc * r, 0, TAU); g.fill(); } g.fillStyle = css(c); g.beginPath(); g.arc(x, y, disc, 0, TAU); g.fill(); }
    if (moon.alt > -4) {
      const [x, y] = spot(moon.az, moon.alt), seen = lerp(.55, 1, night), pale = mix(sky[1], [255, 247, 220], seen);
      if (night > .2) for (const [r, a] of [[6.2, .05], [3.8, .07], [2.2, .1]]) { g.fillStyle = css([255, 240, 200], a * moon.lit * night); g.beginPath(); g.arc(x, y, disc * r, 0, TAU); g.fill(); }
      g.save(); g.translate(x, y); g.rotate(-(moon.limb - moon.q));          // bright edge toward the sun
      if (night > .4) { g.fillStyle = css(mix(sky[1], [110, 140, 135], .35)); g.beginPath(); g.arc(0, 0, disc, 0, TAU); g.fill(); }
      g.fillStyle = css(pale); g.beginPath(); g.arc(0, 0, disc, Math.PI, 0); g.ellipse(0, 0, disc, disc * Math.abs(1 - 2 * moon.lit), 0, 0, Math.PI, moon.lit < .5); g.fill();
      if (night > .3) { g.save(); g.beginPath(); g.arc(0, 0, disc * .98, 0, TAU); g.clip(); g.rotate(moon.limb - moon.q); g.fillStyle = css(mix(pale, [170, 160, 120], .36), moon.lit); for (const [u, v, r] of [[-.28, -.3, .3], [.2, -.32, .22], [.42, .02, .2], [-.42, .16, .26], [-.05, .5, .13]]) { g.beginPath(); g.arc(u * disc, v * disc, r * disc, 0, TAU); g.fill(); } g.restore(); }
      g.restore();
    }
    // clouds: long flat ones, drifting with the date
    const cloud = mix(sky[2], night > .5 ? hex('#87a097') : [255, 255, 255], lerp(.62, .22, night)), hours = t / 36e5;
    for (let k = 0; k < 5; k++) {
      const day = Math.floor(hours / 31 + k * .37); if (rand(day * 7.3 + k) < .45) continue;
      const w = (120 + rand(k + day) * 190) * (wide ? 1 : .6), x = ((hours * (9 + k * 3) + rand(k * 5.1 + day) * 4000) % (W + 2 * w)) - w, y = hy * (.18 + rand(k * 2.2 + day * 1.3) * .5);
      g.fillStyle = css(cloud, .85); g.beginPath(); for (const [dx, dy, r] of [[0, 0, 1], [.24, -.055, .6], [-.2, .05, .7]]) g.roundRect(x + dx * w - w * r / 2, y + dy * w, w * r, w * .06, w * .03); g.fill();
    }
  };

  /* --- the whole view, from the street, or from a long way off --- */
  const land = (g, t, light) => {
    L = light; if (stand in AFAR) return AFAR[stand](g, t);
    const { tint, sky } = L, hy = gy - (wide ? 128 : 74) * Math.min(1, s * 1.05); heavens(g, t, hy);
    // Cambridge is flat: a line of trees and roofs, the backs' meadows, and then the middle of town
    const grass = around(L.doy, GRASS), dim = around(L.doy, [[15, '#5c5468'], [120, '#46703e'], [250, '#4d6b3c'], [330, '#5f5362']]);
    hill(g, hy + 14, 1.3, 7, 120, css(mix(tint(dim), sky[3], .6)), gy); hill(g, hy + 28, 4.2, 9, 70, css(mix(tint(dim), sky[3], .4)), gy);
    box(g, 0, hy + 44, W, H - hy - 44, css(mix(tint(grass), sky[3], .12)));
    const at = (x, y, f) => { g.save(); g.translate(x, y); g.scale(s, s); f(g); g.restore(); }, right = cx + 304 * s, left = cx - 262 * s;
    at(right + 14 * s, hy + 62, chapel); if (wide) { tree(g, right + 330 * s, hy + 74, 250 * s, 8.3); at(Math.min(right + 172 * s, W - edge - 260 * s), gy - 26, senate); }
    at(left - 560 * s, hy + 70, market);
    // the paving round the church, its railings, and what's left leaning on them
    const stone = tint('#c9bd9c'), near = mix(stone, tint('#7c745f'), .3); hill(g, gy - 20, 5.5, 0, 260, css(stone), H); box(g, 0, gy + 18, W, H, css(near));
    g.strokeStyle = css(mix(stone, near, .8)); g.lineWidth = 1; g.beginPath(); for (let x = -400; x < W + 400; x += 46) { g.moveTo(cx + (x - cx) * .92, gy - 20); g.lineTo(cx + (x - cx) * 1.12, gy + 18); } g.moveTo(0, gy - 4); g.lineTo(W, gy - 4); g.stroke();
    g.fillStyle = css(mix(near, tint('#5d5748'), .35)); for (let j = 0; gy + 21 + j * 10 < H; j++) for (let x = (j % 2) * 9; x < W; x += 18) { g.beginPath(); g.roundRect(x + 1.5, gy + 21 + j * 10, 15, 7.5, 3); g.fill(); }
    at(left, gy + 3, nave); if (wide) { at(left - 330 * s, gy + 12, stalls); at(right + 60 * s, gy + 12, bicycle); at(right + 216 * s, gy + 14, lamp); }
    g.save(); g.translate(cx, gy); g.scale(s, s); tower(g, t); if (SPOTS[stand]) { const [x, y, z] = SPOTS[stand](); g.translate(x, y); g.scale(z, z); you(g); } g.restore();
    return near;
  };

  /* --- where you can stand --- */
  // up among the bells, on the turret stair, or in the street: across, up, and how big you look there
  const SPOTS = { belfry: () => [-177, -(ROOM + FLOOR) + 1, .95], stairs: () => [287, -243, .8], outside: () => wide ? [348, 14, 1.15] : [268, 30, 1.15] };
  const woolly = g => { g.fillStyle = css(L.tint('#e8b64c', .55)); g.beginPath(); g.arc(0, -43.200, 5.900, Math.PI, 0); g.lineTo(5.900, -40.500); g.lineTo(-5.900, -40.500); g.fill(); g.beginPath(); g.arc(0, -50, 2.200, 0, TAU); g.fill(); };
  // among the bells: a yellow safety helmet, with red ear defenders on arms from its brim
  const helmet = g => {
    const shell = css(L.tint('#f7c81e', .7)), rib = css(L.tint('#cf9a12', .6)), cup = css(L.tint('#c8322b', .6)), pad = css(L.tint('#23262b', .4));
    for (const d of [-1, 1]) {
      g.fillStyle = pad; g.beginPath(); g.roundRect(d * 5.9 - 1.3, -45, 2.6, 7.4, 1.2); g.fill(); g.fillStyle = cup; g.beginPath(); g.roundRect(d * 8 - 1.7, -45.6, 3.4, 8.6, 1.6); g.fill();
      g.strokeStyle = pad; g.lineWidth = 1; g.beginPath(); g.moveTo(d * 8.2, -45); g.lineTo(d * 7.4, -48.4); g.stroke();
    }
    g.fillStyle = shell; g.beginPath(); g.moveTo(-7.2, -45.4); g.bezierCurveTo(-7.4, -55, 7.4, -55, 7.2, -45.4); g.fill(); g.fillStyle = rib; g.beginPath(); g.roundRect(-8.4, -46.6, 16.8, 2, 1); g.fill();
    g.strokeStyle = rib; g.lineWidth = .8; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(d * 1.5, -52.4); g.lineTo(d * 1.7, -46.6); } g.stroke();
  };
  // you, from behind, wrapped up against the cold: a blue coat, as your line is blue
  const you = g => {
    const coat = css(L.tint('#3f7fb5', .55)), fold = css(L.tint('#2b5c88', .55)), boot = css(L.tint('#2a2220')), scarf = css(L.tint('#a32c5c', .55));
    g.fillStyle = 'rgba(12,18,24,.3)'; g.beginPath(); g.ellipse(0, 0, 13, 2.6, 0, 0, TAU); g.fill();
    g.save(); if (sits) {                                    // in music mode: cross-legged, with a flask of tea
      for (const d of [-1, 1]) { g.fillStyle = boot; g.beginPath(); g.ellipse(d * 9.5, -3.4, 6.5, 3.4, d * .22, 0, TAU); g.fill(); }
      box(g, 18, -13, 5.4, 13, css(L.tint('#a32c5c', .55))); box(g, 18, -9.4, 5.4, 1.4, css(L.tint('#e8b64c', .55))); box(g, 18.7, -16.4, 4, 3.4, css(L.tint('#d8d5c8', .5))); g.translate(0, 10);
    } else { box(g, -5.5, -13, 4.4, 13, boot); box(g, 1.1, -13, 4.4, 13, boot); }
    poly(g, [[-6.500, -36], [6.500, -36], [10, -10], [-10, -10]], coat); poly(g, [[-.6, -30], [.6, -30], [2.200, -10], [-2.200, -10]], fold);
    poly(g, [[-6.500, -36], [-10.500, -20], [-7.500, -19], [-4, -33]], fold); poly(g, [[6.500, -36], [10.500, -20], [7.500, -19], [4, -33]], fold);
    g.fillStyle = css(L.tint('#d9a47c', .4)); g.beginPath(); g.arc(0, -42, 5.4, 0, TAU); g.fill();
    (stand === 'belfry' ? helmet : woolly)(g);
    g.fillStyle = scarf; g.beginPath(); g.roundRect(-6.200, -38.500, 12.400, 4.600, 2); g.fill(); poly(g, [[1.500, -35], [5, -35], [6, -24], [2.500, -24]], scarf); g.restore();
  };

  /* --- the tower from a long way off --- */
  // Each view ends in a grass track along the bottom of the picture, where you've got off your bicycle
  const track = (g, ground) => {
    const top = H - edge - (wide ? 62 : 128), at = (x, y, z, f) => { g.save(); g.translate(x, y); g.scale(z, z); f(g); g.restore(); }, x = wide ? Math.min(cx + W * .13, W - edge - 440) : W * .62;
    g.beginPath(); g.moveTo(0, H); for (let q = 0; q <= W + 12; q += 12) g.lineTo(q, top + Math.sin(q / 90) * 3 + Math.sin(q / 37) * 1.5); g.lineTo(W + 12, H); g.fillStyle = css(ground); g.fill();
    g.strokeStyle = css(mix(ground, L.tint('#f3e2b4'), .22)); g.lineWidth = 1.4; g.beginPath(); for (let k = 0; k < W / 9; k++) { const q = rand(k * 1.9) * W, y = top + 6 + rand(k * 3.3) * (H - top); g.moveTo(q, y); g.lineTo(q - 2, y - 6); g.moveTo(q + 2, y); g.lineTo(q + 4, y - 5); } g.stroke();
    at(x + 34, top + 21, 1.15, bicycle); at(x, top + 20, wide ? 1.7 : 1.5, you); return ground;
  };
  // the edge of the town, round the foot of the tower: roofs, with a light in some of the windows
  const roofs = (g, y, many) => {
    for (const d of [-1, 1]) { let x = 300 * s; for (let k = 0; k < many; k++) { const q = rand(k * 4.7 + d), w = (54 + q * 60) * s, h = (46 + rand(k * 2.9 + d) * 60) * s * (1 - k / many * .55), X = cx + d * (x + w / 2), c = mix(L.tint(k % 2 ? '#b98f6e' : '#cdbb95'), L.sky[3], .3); box(g, X - w / 2, y - h, w + .5, h + 3, css(c)); poly(g, [[X - w / 2 - 1, y - h], [X - w / 4, y - h - 26 * s], [X + w / 4, y - h - 26 * s], [X + w / 2 + 1, y - h]], css(mix(snow('#6b5145'), L.sky[3], .3))); if (lit() && q > .35) box(g, X - 1.5, y - h * .6, 3, 3.5, css(GLOW)); x += w * (1 + (q > .7) * .5); } }
  };
  const mill = g => {                                       // one of the wooden pumps that kept the fens dry
    const wood = css(L.tint('#3a3530')), pale = css(L.tint('#efe6cc')); poly(g, [[-15, 0], [-9, -52], [9, -52], [15, 0]], wood); poly(g, [[-10, -52], [-7, -62], [7, -62], [10, -52]], pale); box(g, -3, -14, 6, 14, pale);
    g.save(); g.translate(0, -56); g.rotate(.42); for (let k = 0; k < 4; k++) { g.rotate(TAU / 4); box(g, -1, -44, 2, 44, pale); g.strokeStyle = pale; g.lineWidth = .8; g.beginPath(); for (let j = 0; j < 7; j++) { g.moveTo(1, -42 + j * 5); g.lineTo(8, -42 + j * 5); } g.moveTo(8, -42); g.lineTo(8, -12); g.stroke(); } g.restore();
  };
  const reeds = (g, x, y, w, tall, seed) => {
    const c = around(L.doy, [[15, '#b99a5e'], [110, '#a9a05a'], [160, '#7f9a4c'], [250, '#94964e'], [310, '#c0a060']]);
    for (let k = 0; k < w / 3; k++) { const q = x + rand(seed + k) * w, h = tall * (.55 + rand(seed + k * 2.3) * .45), lean = (rand(seed + k * 1.7) - .3) * h * .22; g.strokeStyle = css(mix(L.tint(c), L.tint('#4c4a2c'), rand(seed + k * 5.1) * .5)); g.lineWidth = 1.5; g.beginPath(); g.moveTo(q, y); g.quadraticCurveTo(q + lean * .3, y - h * .6, q + lean, y - h); g.stroke(); if (k % 3 === 0) { g.fillStyle = css(L.tint('#6a4a2c')); g.beginPath(); g.ellipse(q + lean * .9, y - h * .95, 1.8, 6.500, lean / h, 0, TAU); g.fill(); } }
  };
  const swan = g => { const white = css(L.tint('#fbf6e6')); g.fillStyle = white; g.beginPath(); g.ellipse(0, -4, 11, 5, 0, 0, TAU); g.fill(); poly(g, [[-9, -6], [-15, -11], [-6, -8]], white); g.strokeStyle = white; g.lineWidth = 2.4; g.beginPath(); g.moveTo(8, -5); g.bezierCurveTo(15, -9, 5, -15, 11, -20); g.stroke(); box(g, 11, -21.500, 5, 2.200, css(L.tint('#d9772f'))); };
  const AFAR = {
    // the fen: black earth, winter wheat and stubble as flat as a table, and a lode running dead straight to the town
    fen: (g, t) => {
      const { tint, sky } = L, deep = H - gy, vx = cx - 4; heavens(g, t, gy - 4);
      hill(g, gy - 3, 2.6, 2.200, 80, css(mix(tint('#4d6350'), sky[3], .5)), gy + 4);
      g.save(); g.translate(cx, gy); g.scale(s, s); tower(g, t); g.restore(); roofs(g, gy + 1, wide ? 9 : 5);
      const fields = crops(L.doy), rows = [0, .035, .085, .16, .28, .47, .72, 1]; box(g, 0, gy + 1, W, deep, css(tint(fields[0])));
      for (let j = 0; j < rows.length - 1; j++) for (let k = -9; k < 9; k++) { const a = rows[j] * deep + 1, b = rows[j + 1] * deep + 1.5, o = (j % 3) * .33, w = W * .42, X = (q, y) => vx + (q + o) * w * (.16 + y / deep), far = .3 * (1 - rows[j]); poly(g, [[X(k, a), gy + a], [X(k + 1, a), gy + a], [X(k + 1, b), gy + b], [X(k, b), gy + b]], css(mix(tint(fields[Math.floor(rand(j * 5.3 + k * 2.9) * fields.length)]), sky[3], far))); }
      // the lode, holding the sky upside down, between its banks
      const lx = cx - W * (wide ? .05 : .12), run = (l, r, c) => poly(g, [[vx - 1, gy + 1], [vx + 1, gy + 1], [lx + r, H], [lx + l, H]], c), half = W * (wide ? .13 : .24), bank = tint(around(L.doy, GRASS));
      run(-half * 1.42, half * 1.42, css(mix(bank, tint('#4f5f38'), .35))); run(-half * 1.12, half * 1.12, css(mix(bank, tint('#26301f'), .5)));
      for (let k = 0; k < 9; k++) { const a = Math.pow(k / 9, 1.7), b = Math.pow((k + 1) / 9, 1.7), X = (d, q) => lerp(vx, lx + d * half, q); poly(g, [[X(-1, a), gy + 1 + a * deep], [X(1, a), gy + 1 + a * deep], [X(1, b), gy + 2 + b * deep], [X(-1, b), gy + 2 + b * deep]], css(mix(ramp(sky, 1 - (k + .4) / 11), hex('#1c3136'), .2))); }
      const shine = L.night > .5 ? css([255, 240, 200], .5 * L.moonlight + .12) : css(sky[3], .6); g.fillStyle = shine; for (let k = 0; k < 16; k++) { const u = Math.pow((k + 1) / 17, 1.5), w = half * u * (.2 + rand(k) * .5), x = lerp(vx, lx, u) + (rand(k * 3.1) - .5) * half * u; g.fillRect(x - w / 2, gy + u * deep, w, 1 + u * 1.6); }
      const at = (x, y, z, f) => { g.save(); g.translate(x, y); g.scale(z, z); f(g); g.restore(); }; at(cx + W * (wide ? .27 : .33), gy + deep * .11, wide ? .85 : .55, mill);
      for (let k = 0; k < (wide ? 3 : 2); k++) { const u = .1 + k * .08; tree(g, lerp(vx, lx + half * 1.7, u) + W * .05 * (k + 1), gy + u * deep, 34 + k * 14, 3.1 + k); }
      at(lerp(vx, lx, .42) + half * .1, gy + deep * .42, .8, swan); at(lerp(vx, lx, .5) - half * .2, gy + deep * .5, 1, swan);
      const foot = H - edge - (wide ? 54 : 120); reeds(g, lx - half * 1.5, foot, half * .62, deep * .3, 5); reeds(g, lx + half * .86, foot, half * .5, deep * .24, 9);
      return track(g, mix(bank, tint('#57562f'), .35));
    },
    // the hills: the town in the bottom of a valley, with the sound coming back off every side of it
    valley: (g, t) => {
      const { tint, sky } = L, u = wide ? 1 : .62, grass = around(L.doy, GRASS), far = (y, seed, amp, len, c, haze, to) => hill(g, gy + y * u, seed, amp * u, len, css(mix(tint(c), sky[3], haze)), to); heavens(g, t, gy - 60 * u);
      far(-118, 1.9, 34, 105, '#6c7f86', .5, gy); far(-74, 4.4, 28, 130, '#5f7a68', .36, gy); far(-30, 7.7, 16, 150, '#5c7f52', .24, H);
      box(g, 0, gy - 4, W, H - gy, css(mix(tint(grass), sky[3], .12))); g.save(); g.translate(cx, gy); g.scale(s, s); tower(g, t); g.restore(); roofs(g, gy + 1, wide ? 5 : 3);
      const slope = (d, y, reach, c) => { g.beginPath(); g.moveTo(cx + d * reach, gy + y); g.bezierCurveTo(cx + d * reach * 1.7, gy + y - 6, d < 0 ? W * .1 : W * .9, gy - 34 * u, d < 0 ? 0 : W, gy - 62 * u); g.lineTo(d < 0 ? 0 : W, H); g.lineTo(cx + d * reach, H); g.fillStyle = css(c); g.fill(); }, near = mix(tint(grass), tint('#5b7a3a'), .25);
      slope(-1, 4, 330 * s, mix(near, sky[3], .1)); slope(1, 4, 330 * s, mix(near, sky[3], .06)); box(g, 0, gy + 10, W, H, css(near));
      for (let k = 0; k < (wide ? 12 : 6); k++) { const d = k % 2 ? 1 : -1, x = cx + d * (360 * s + rand(k * 3.3) * W * .34), y = gy + 14 + rand(k * 1.9) * (H - gy) * .28; if (x > 0 && x < W) tree(g, x, y, 26 + (y - gy) * .7, k * 2.1 + 1); }
      g.strokeStyle = css(mix(near, tint('#2c3a20'), .6)); g.lineWidth = 4; g.beginPath(); for (const [a, b] of [[.05, .3], [.34, .52], [.98, .62]]) { g.moveTo(W * a, gy + (H - gy) * .56); g.quadraticCurveTo(W * (a + b) / 2, gy + (H - gy) * .4, W * b, gy + (H - gy) * .16); } g.stroke();
      const wool = css(tint('#f3ead2')), face = css(tint('#2b2622')); for (let k = 0; k < 9; k++) { const x = W * (.36 + rand(k * 7.7) * .6), y = gy + (H - gy) * (.3 + rand(k * 2.2) * .24), z = .5 + (y - gy) / (H - gy); g.fillStyle = face; g.fillRect(x - 4 * z, y - 2, 1.5, 5 * z); g.fillRect(x + 3 * z, y - 2, 1.5, 5 * z); g.fillStyle = wool; g.beginPath(); g.ellipse(x, y - 3 * z, 8 * z, 5 * z, 0, 0, TAU); g.fill(); g.fillStyle = face; g.beginPath(); g.ellipse(x + 8 * z, y - 5 * z, 3 * z, 2.200 * z, .4, 0, TAU); g.fill(); }
      return track(g, mix(near, tint('#57562f'), .3));
    }
  };
  // what's in the fields round the fens, month by month
  const crops = d => d < 60 || d > 300 ? ['#3f3731', '#7d9a58', '#4a4037', '#b59c66', '#6f8c50'] : d < 150 ? ['#7fa04e', '#4a4037', '#92b257', '#d8c65a', '#6f9448'] : d < 235 ? ['#d9b758', '#8fae55', '#cfa94c', '#6f9448', '#e2c878'] : ['#c2a562', '#4a4037', '#8fa257', '#b59552', '#5a4c3e'];

  /* --- what stands round Great St Mary's, looking south: the church itself and the market to the left, King's and the Senate House to the right --- */
  const lit = () => L.night > .45, snow = c => mix(L.tint(c), L.tint('#ffffff'), L.doy < 45 || L.doy > 335 ? .2 : 0), GLOW = [255, 200, 104];
  const battlement = (g, x0, x1, y, m, h, fill) => { const n = Math.max(1, Math.round((x1 - x0 - m) / (2 * m))), gap = (x1 - x0 - m) / n; g.fillStyle = fill; for (let k = 0; k <= n; k++) g.fillRect(x0 + k * gap, y - h, m, h + 1); };
  // a Perpendicular window: a flat pointed arch, its lights and a bar across; coloured glass after dark
  const window4 = (g, x, y, w, h, lights, frame) => {
    arch(g, x, y, w, h); g.fillStyle = lit() ? css(GLOW) : css(L.tint('#2c4046')); g.fill(); g.save(); arch(g, x, y, w, h); g.clip();
    if (lit()) for (let k = 0; k < lights * 5; k++) { g.fillStyle = css([[214, 66, 60], [66, 104, 190], [250, 220, 150], [92, 150, 110]][Math.floor(rand(x * 1.3 + k) * 4)], .42); g.fillRect(x + (k % lights) * w / lights, y + Math.floor(k / lights) * h / 5, w / lights, h / 5 - 1.5); }
    g.strokeStyle = frame; g.lineWidth = Math.max(1.4, w * .045); g.beginPath(); for (let k = 1; k < lights; k++) { g.moveTo(x + w * k / lights, y); g.lineTo(x + w * k / lights, y + h); } g.moveTo(x, y + h * .56); g.lineTo(x + w, y + h * .56); g.moveTo(x, y + h * .3); g.lineTo(x + w, y + h * .3); g.stroke(); g.restore();
  };
  // an eight-sided turret, of which you see three sides
  const turret = (g, x, w, top, foot, light, mid, dark) => { box(g, x - w / 2, top, w * .29, foot - top, light); box(g, x - w * .21, top, w * .42, foot - top, mid); box(g, x + w * .21, top, w * .29, foot - top, dark); };

  const nave = g => {                                       // the church, running east from the tower
    const wall = css(L.tint('#d8c9a2')), shade = css(L.tint('#a0916c')), pale = css(L.tint('#efe3c2')), roof = css(snow('#6c6f5c'));
    box(g, -470, -286, 480, 100, wall); battlement(g, -470, 6, -286, 13, 11, wall); box(g, -470, -284, 480, 4, shade);                                                   // clerestory
    for (let k = 0; k < 5; k++) window4(g, -74 - k * 92, -268, 56, 62, 3, wall);
    poly(g, [[-474, -186], [10, -186], [10, -198], [-462, -198]], roof); box(g, -474, -182, 484, 186, wall); battlement(g, -474, 6, -180, 13, 11, wall); box(g, -474, -178, 484, 4, pale); box(g, -474, -20, 484, 24, shade);
    for (let k = 0; k < 5; k++) { window4(g, -78 - k * 92, -158, 64, 116, 4, wall); }
    for (let k = 0; k <= 5; k++) { const x = -14 - k * 92 + 5; box(g, x - 7, -166, 13, 170, pale); box(g, x + 6, -166, 4, 170, shade); poly(g, [[x - 7, -190], [x - .5, -214], [x + 6, -190], [x + 6, -166], [x - 7, -166]], wall); }
  };
  const chapel = g => {                                     // King's College Chapel: the east end, and the north side running away from it
    const haze = c => mix(L.tint(c), L.sky[3], .16), wall = css(haze('#e3d5ad')), pale = css(haze('#f2e8c9')), shade = css(haze('#a99a76')), lead = css(haze('#7f8474'));
    const y = -236, run = 330;
    poly(g, [[150, y + 6], [150 + run, y + 40], [150 + run, 0], [150, 0]], css(haze('#c5b68f')));
    for (let k = 0; k < 11; k++) { const u = k / 11, x = 158 + run * (1 - Math.pow(1 - u, 1.35)) * .98, v = lerp(1, .8, x / 480), w = 21 * lerp(1, .5, u), h = 158 * v; window4(g, x, y + 36 + 26 * u, w, h, 2, shade); box(g, x + w + 1, y + 12 + 32 * u, 5, 230 - 32 * u, wall); poly(g, [[x + w - .5, y + 14 + 32 * u], [x + w + 3.5, y - 24 + 40 * u], [x + w + 7.5, y + 14 + 32 * u]], pale); }
    poly(g, [[150, -58], [150 + run, -44], [150 + run, 0], [150, 0]], wall);                       // the low side chapels
    box(g, 0, y + 8, 150, -y - 8, wall); poly(g, [[14, y + 10], [75, y - 24], [136, y + 10]], wall); g.strokeStyle = pale; g.lineWidth = 3; g.beginPath(); g.moveTo(14, y + 9); g.lineTo(75, y - 25); g.lineTo(136, y + 9); g.stroke();
    window4(g, 33, y + 28, 84, 156, 5, pale); box(g, 14, -34, 122, 5, shade);
    for (const x of [6, 144]) {                                    // the great corner turrets, with their pierced tops and little domes
      turret(g, x, 27, y - 58, 0, pale, wall, shade); for (const q of [y - 58, y - 20, y + 30, y + 110]) box(g, x - 15, q, 30, 3.5, pale); g.fillStyle = lead; for (let k = 0; k < 3; k++) for (const d of [-8, 0, 8]) g.fillRect(x + d - 1.3, y - 50 + k * 9, 2.6, 5);
      g.fillStyle = wall; g.beginPath(); g.moveTo(x - 11, y - 58); g.bezierCurveTo(x - 13, y - 80, x - 3, y - 82, x, y - 104); g.bezierCurveTo(x + 3, y - 82, x + 13, y - 80, x + 11, y - 58); g.fill(); for (const d of [-12, 12]) poly(g, [[x + d - 2.5, y - 58], [x + d, y - 76], [x + d + 2.5, y - 58]], pale);
    }
  };
  const senate = g => {                                     // the Senate House: James Gibbs's white stone, half columns and a balustrade, behind its lawn
    const wall = css(L.tint('#ece3cc')), pale = css(L.tint('#fbf5e4')), shade = css(L.tint('#b3a98f')), pane = lit() ? css(GLOW) : css(L.tint('#34494f')), w = 430;
    box(g, 0, -146, w, 146, wall); box(g, -7, -152, w + 14, 8, pale); box(g, -4, -144, w + 8, 3, shade); box(g, 0, -134, w, 2, shade);
    box(g, 0, -170, w, 4, pale); g.fillStyle = shade; for (let x = 3; x < w - 3; x += 8) g.fillRect(x, -166, 3, 14); g.fillStyle = pale; for (let k = 0; k <= 9; k++) { const x = k * (w - 14) / 9; g.fillRect(x, -172, 14, 22); g.beginPath(); g.moveTo(x + 3, -172); g.quadraticCurveTo(x - 1, -186, x + 7, -194); g.quadraticCurveTo(x + 15, -186, x + 11, -172); g.fill(); }
    for (let k = 0; k < 9; k++) {
      const x = 14 + k * (w - 14) / 9, m = x + 16, mid = k === 4;
      g.fillStyle = pane; g.beginPath(); g.moveTo(m - 9, -84); g.arc(m, -108, 9, Math.PI, 0); g.lineTo(m + 9, -84); g.fill(); if (mid) box(g, m - 10, -62, 20, 62, css(L.tint('#4a3426'))); else box(g, m - 9, -62, 18, 40, pane);
      poly(g, k % 2 ? [[m - 13, -65], [m, -73], [m + 13, -65]] : [[m - 13, -65], [m - 13, -69], [m + 13, -69], [m + 13, -65]], pale); g.strokeStyle = pale; g.lineWidth = 1.2; g.beginPath(); g.moveTo(m, mid ? -117 : -22); g.lineTo(m, -62); g.moveTo(m, -84); g.lineTo(m, -117); g.stroke();
    }
    for (let k = 0; k <= 9; k++) { const x = k * (w - 14) / 9; box(g, x + 2, -132, 10, 130, pale); box(g, x + 9, -132, 3, 130, shade); box(g, x, -140, 14, 9, pale); box(g, x, -7, 14, 7, pale); }
    box(g, -60, 0, w + 160, 14, css(L.tint(around(L.doy, GRASS))));                          // its lawn and its railings
    g.fillStyle = css(L.tint('#23282a')); g.fillRect(-60, -9, w + 160, 1.6); g.fillRect(-60, 9, w + 160, 1.6); for (let x = -58; x < w + 100; x += 7) g.fillRect(x, -15, 1.3, 28); for (let x = -58; x < w + 100; x += 84) { g.fillRect(x - 1, -18, 3.4, 32); g.beginPath(); g.arc(x + .7, -20, 3, 0, TAU); g.fill(); }
  };
  const market = g => {                                     // the far side of Market Hill: a row of tall old fronts
    let x = -150; for (let k = 0; x < 640; k++) {
      const w = 62 + rand(k * 3.1) * 34, h = 118 + rand(k * 1.7 + 2) * 46, c = mix(L.tint(['#d9b48c', '#e8dcc0', '#b9765a', '#d6cba9', '#c99a6c'][k % 5]), L.sky[3], .18), roof = css(mix(snow('#7a5a48'), L.sky[3], .18));
      if (k % 3 === 1) { poly(g, [[x, -h], [x + w / 2, -h - 38], [x + w, -h]], css(c)); poly(g, [[x - 3, -h], [x + w / 2, -h - 44], [x + w / 2, -h - 36], [x + 4, -h]], roof); poly(g, [[x + w + 3, -h], [x + w / 2, -h - 44], [x + w / 2, -h - 36], [x + w - 4, -h]], roof); } else { poly(g, [[x, -h], [x + 7, -h - 27], [x + w - 7, -h - 27], [x + w, -h]], roof); box(g, x + w * .7, -h - 42, 10, 26, roof); }
      box(g, x, -h, w + .5, h, css(c)); const pane = mix(c, L.tint('#26363a'), .72); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) box(g, x + w * (.14 + i * .28), -h + 14 + j * 34, w * .15, 20, css(lit() && rand(x + i * 3 + j) > .5 ? GLOW : pane)); x += w;
    }
  };
  const stalls = g => {                                     // market stalls under striped awnings
    for (let k = 0; k < 9; k++) {
      const x = -k * 92, y = (k % 2) * 7, c = L.tint(['#a93a34', '#2f6f73', '#c98a2c', '#4a6d45'][k % 4]), white = L.tint('#f4ead0');
      box(g, x - 70, y - 26, 72, 24, css(L.tint('#7a5638'))); if (lit()) box(g, x - 72, y - 50, 76, 24, css(GLOW, .5)); for (let i = 0; i < 9; i++) { g.fillStyle = css(L.tint(['#c7432f', '#e0a030', '#6b8f3c', '#d9772f'][Math.floor(rand(k * 9 + i) * 4)])); g.beginPath(); g.arc(x - 64 + i * 7.6, y - 27, 4, Math.PI, 0); g.fill(); }
      for (const q of [-76, 4]) box(g, x + q, y - 58, 3, 58, css(L.tint('#4c4438')));
      for (let i = 0; i < 8; i++) { const a = x - 82 + i * 11.6, b = x - 72 + i * 9.1; g.fillStyle = css(i % 2 ? white : c); g.beginPath(); g.moveTo(b, y - 76); g.lineTo(b + 9.1, y - 76); g.lineTo(a + 11.6, y - 52); g.arc(a + 5.8, y - 52, 5.8, 0, Math.PI); g.fill(); }
    }
  };
  const bicycle = g => {
    g.strokeStyle = css(L.tint('#1f2628')); g.lineWidth = 2; for (const x of [0, 44]) { g.beginPath(); g.arc(x, -14, 14, 0, TAU); g.stroke(); } g.lineWidth = 2.6; g.strokeStyle = css(L.tint('#2f6f73')); g.beginPath(); g.moveTo(0, -14); g.lineTo(14, -34); g.lineTo(36, -36); g.lineTo(20, -13); g.lineTo(14, -34); g.moveTo(20, -13); g.lineTo(0, -14); g.moveTo(44, -14); g.lineTo(35, -44); g.stroke();
    g.strokeStyle = css(L.tint('#1f2628')); g.beginPath(); g.moveTo(28, -46); g.quadraticCurveTo(36, -47, 38, -41); g.moveTo(8, -40); g.lineTo(19, -40); g.stroke(); box(g, 38, -46, 17, 11, css(L.tint('#a9793f')));
  };
  const lamp = g => {                                       // one of the tall Richardson Candles that light the middle of Cambridge
    if (L.night > .3) for (const [r, a] of [[46, .1], [28, .16]]) { g.fillStyle = css(GLOW, a * L.night); g.beginPath(); g.ellipse(0, -186, r * .7, r * 1.5, 0, 0, TAU); g.fill(); }
    box(g, -2.5, -166, 5, 166, css(L.tint('#3b4447'))); box(g, -5, -24, 10, 24, css(L.tint('#3b4447'))); box(g, -5, -206, 10, 42, css(L.night > .3 ? [255, 236, 190] : L.tint('#eef0e4'))); box(g, -7, -210, 14, 5, css(L.tint('#3b4447')));
  };

  /* --- the tower, cut open --- */
  const WALL = 112;                  // a piece of the outer wall left standing between the bells and the ringers, with the clock on it
  const ROOM = 214, BEAM = 14, FLOOR = BEAM + WALL, TIER = 107, LOFT = TIER * 3 + 8, IN = 230, OUT = 254;   // chamber height, floor, one row of bells, belfry height, half widths
  const HANG = [1, 2, 3, 4, 5, 6, 13, 7, 8, 9, 10, 11, 12], MANY = HANG.length;                                                        // the bells from left to right; 13 is the 6 flat, whose rope falls close beside the 6's
  const BELLS = HANG.map((_, k) => { const u = k / (MANY - 1), tier = k % 3, near = .6, along = (k - (k > 5 ? 1 - near : 0)) / (MANY - 2 + near); return { x: lerp(-193, 183, along), y: -(ROOM + FLOOR) - TIER * (2.5 - tier) - 1, r: lerp(31, 45.5, Math.pow(u, .85)), tier }; });

  let signs = []; const label = names => { signs = names; };          // what each rope is called; empty for a bell that isn't being rung
  const tower = (g, t) => {
    const stone = L.tint('#dccda6'), dim = L.tint('#94845f'), top = -(ROOM + FLOOR + LOFT);
    // Great St Mary's steps in at each string course on its way up, and ends in an eight-sided turret at each corner
    const pale = L.tint('#f1e6c4'), T = OUT + 21, TW = 46, IN2 = T - TW / 2, slit = css(mix(dim, L.tint('#2a2a24'), .45)), STEP = 10;
    const levels = [13, -14, -ROOM + 4, -(ROOM + FLOOR) - 6, top + LOFT * .36], cap = top - 74;       // the ground, the plinth, the chamber ceiling, the bell-chamber floor, and halfway up the bells
    for (const d of [-1, 1]) {
      const light = css(d < 0 ? pale : stone), mid = css(d < 0 ? stone : mix(stone, dim, .35)), dark = css(d < 0 ? mix(stone, dim, .55) : dim), ledge = css(d < 0 ? pale : mix(pale, stone, .5)), far = n => TW / 2 + STEP * n;
      for (let n = 0; n < levels.length; n++) {
        const more = levels.length - 1 - n, y = levels[n], up = n + 1 < levels.length ? levels[n + 1] : cap, w = TW + STEP * more, x = d * (IN2 + w / 2); turret(g, x, w, up, y, light, mid, dark);
        if (!more) continue;
        const a = d * T + d * far(more), z = d * T + d * far(more - 1), i = d * IN2;                   // a sloping ledge throws the rain off, over a moulding
        poly(g, [[i, up], [a, up], [z, up - 13], [i, up - 5]], ledge); box(g, Math.min(i, a + d * 3), up, w + 3, 5, ledge); box(g, Math.min(i, a), up + 5, w, 3, css(dim));
      }
      for (const y of [-140, -ROOM - 86, top + 158, top + 42]) { g.fillStyle = slit; g.beginPath(); g.roundRect(d * T - 3, y, 6, 28, [3, 3, 0, 0]); g.fill(); }        // slits that light the stair
      // the turret's head stands out a little, with a panel in each side
      const W2 = TW + 10, x = d * T; poly(g, [[x - TW / 2, cap + 8], [x + TW / 2, cap + 8], [x + W2 / 2, cap], [x - W2 / 2, cap]], css(dim)); turret(g, x, W2, top - 108, cap, light, mid, dark); box(g, x - W2 / 2 - 1, cap - 4, W2 + 2, 4, ledge);
      g.fillStyle = slit; for (const [q, w] of [[-W2 * .355, 6], [0, 11], [W2 * .355, 6]]) { g.beginPath(); g.roundRect(x + q - w / 2, top - 101, w, 20, [w / 2, w / 2, 0, 0]); g.fill(); }
      box(g, x - W2 / 2 - 1, top - 110, W2 + 2, 4, ledge); battlement(g, x - W2 / 2, x + W2 / 2, top - 109, 11, 14, mid);
    }
    // a piece of the turret is cut away too, to show the stair winding up it
    { const x = 268, y = -308, w = 38, h = 68, step = L.tint('#b8a783'), dusky = mix(hex('#5a4a34'), L.tint('#5a4a34'), .3); g.save(); arch(g, x - 3, y - 4, w + 6, h + 4); g.fillStyle = Board.GILT; g.fill(); arch(g, x, y, w, h); g.clip(); box(g, x, y, w, h, css(dusky)); g.fillStyle = css([255, 210, 120], .2 + L.night * .25); g.beginPath(); g.arc(x + 10, y + 16, 26, 0, TAU); g.fill();
      for (let k = 0; k < 6; k++) { box(g, x + k * 7 - 1, y + h - 5 - k * 9, w, 9.500, css(mix(step, dusky, .1 + k * .13))); box(g, x + k * 7 - 1, y + h - 5 - k * 9, w, 1.6, css(mix(step, hex('#fff2cc'), .3))); } g.restore(); }
    // inside
    const loft = mix(hex('#8ca487'), L.tint('#8ca487'), .3), deep = mix(loft, hex('#33493a'), .38), wall = mix(hex('#f3e6c2'), L.tint('#f3e2b4'), .2);
    box(g, -IN, top, IN * 2, LOFT, css(loft)); box(g, -IN, -ROOM, IN * 2, ROOM, css(wall));
    g.fillStyle = css(mix(loft, hex('#3e5c46'), .3)); g.beginPath(); for (let i = 0; i < 20; i++) for (let j = 0; j < 14; j++) Board.trefoil(g, -IN + (i + .5) * 23, top + (j + .5) * 23.5, 1.9); g.fill();
    // louvred windows in the bell chamber, with the sky between the slats
    for (const x of [-152, 34]) {
      const w = 118, y0 = top + 26, h = LOFT - 62; g.save(); arch(g, x, y0, w, h); g.clip(); g.fillStyle = css(mix(loft, L.sky[2], .6)); g.fillRect(x, y0, w, h);
      g.fillStyle = css(deep); for (let y = y0 + 4; y < y0 + h; y += 17) g.fillRect(x, y, w, 9); g.fillStyle = css(mix(loft, deep, .4)); g.fillRect(x + w / 2 - 6, y0, 12, h); g.restore();
    }
    // the oak frame
    const oak = css(mix(hex('#7a4d22'), L.tint('#7a4d22'), .25)), oak2 = css(mix(hex('#4a2c12'), L.tint('#4a2c12'), .25));
    for (let k = 0; k < 3; k++) { const y = BELLS[k].y; box(g, -IN, y + 5, IN * 2, 7, oak2); box(g, -IN, y - 5, IN * 2, 10, oak); }
    for (const { x, y } of BELLS) for (const d of [-1, 1]) poly(g, [[x - 3, y], [x + 3, y], [x + d * 15 + 3.5, y + 53], [x + d * 15 - 3.5, y + 53]], oak2);
    // the floor between, with a hole for each rope
    box(g, -IN, -(ROOM + BEAM), IN * 2, BEAM, oak); box(g, -IN, -ROOM - 5, IN * 2, 5, oak2); box(g, -IN, -(ROOM + FLOOR), IN * 2, WALL, css(mix(deep, hex('#1c2a24'), .35)));
    // the ringing chamber
    g.save(); g.beginPath(); g.rect(-IN, -ROOM, IN * 2, ROOM); g.clip();
    const glow = .22 + L.night * .5; for (const [r, a] of [[250, .16], [165, .2], [92, .28]]) { g.fillStyle = css([255, 210, 120], a * glow); g.beginPath(); g.arc(0, -ROOM + 30, r, 0, TAU); g.fill(); }
    g.restore();
    chamber(g);
    // the cut faces of the masonry, gilded as a picture frame, on a gilt sill
    Board.frame(g, -OUT, top - 24, OUT * 2, 42 - top, OUT - IN);
    g.fillStyle = Board.PALE; g.fillRect(-OUT - 7, top - 32, OUT * 2 + 14, 10); g.fillStyle = Board.PALE; g.fillRect(-OUT - 10, 11, OUT * 2 + 20, 9);
    if (L.night > .02 || L.dusk > .02) { g.fillStyle = `rgba(6,15,20,${.26 * L.night})`; g.fillRect(-OUT, top - 24, OUT * 2, 24); for (const d of [-OUT, IN]) g.fillRect(d, top, OUT - IN, 18 - top); }
    // the parapet between the turrets, and the flagpole
    box(g, -OUT, top - 37, OUT * 2, 13, css(pale)); battlement(g, -OUT + 2, OUT - 2, top - 37, 30, 24, css(stone)); box(g, -OUT, top - 26, OUT * 2, 2.5, css(dim)); pole(g, 0, top - 37);
    ashlar(g, stone, dim, pale); clock(g, 0, -(ROOM + BEAM) - 51, 96, t);
    for (const { x } of BELLS) box(g, x - 5, -ROOM - 5, 10, 8, css(hex('#33203a')));
    if (s > .68) { g.fillStyle = '#f7dfa3'; g.font = Math.max(13, 11.5 / s).toFixed(1) + 'px Cabin, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; BELLS.forEach(({ x }, k) => g.fillText(signs[k] || '', x + 12, -ROOM - BEAM / 2 - 1)); }
  };
  // Great St Mary's clock, measured off a photograph: a blue square edged in gold, leaf scrolls in its corners, a blue ring of gold numerals
  // and, over the bare stone inside it, twelve gold rays, straight and wavy by turns. It tells the time in Cambridge for the light the picture is in
  const SUNRAY = new Path2D('M-2.2 -3L-.3 -35.5L.3 -35.5L2.2 -3Z'), WAVYRAY = new Path2D('M-2.6 -3C-4.8 -9 .6 -13 -2 -19C-3.6 -24 .8 -27 -.3 -35.5L.3 -35.5C2.6 -28 -1 -24 1.4 -18C3.4 -12 -.4 -9 2.6 -3Z');
  const VINE = new Path2D('M46 46C41 44 39 41 36.5 36.5M41 42C46 38 41 33 45.5 26M42 41C38 46 33 41 26 45.5'), VINELEAF = new Path2D('M0 -3.4C2.6 -1.8 2.6 1.2 0 2.6C-2.6 1.2 -2.6 -1.8 0 -3.4Z');
  const HOURHAND = new Path2D('M-1.8 8L-1.5 -21C-5.6 -22 -4.6 -27 0 -35.5C4.6 -27 5.6 -22 1.5 -21L1.8 8Z'), MINUTEHAND = new Path2D('M-.9 17L-1.6 0L-1.2 -30L0 -47L1.2 -30L1.6 0L.9 17Z M2.5 18.5A2.5 2.5 0 1 1 -2.5 18.5A2.5 2.5 0 1 1 2.5 18.5Z');
  const clock = (g, x, y, size, t) => {
    const own = (c, k = .4) => css(mix(hex(c), L.tint(c), k)), blue = own('#2453a6'), gold = own('#e8b64c'), light = own('#ffdc85'), dark = 'rgba(24,20,16,.62)';
    g.save(); g.translate(x, y); g.scale(size / 102, size / 102); g.lineCap = g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = own('#8a5a12'); g.font = '700 11px Cabin, sans-serif'; [...'1679'].forEach((d, k) => g.fillText(d, [-40, -14, 12, 39][k], -53.5));
    g.fillStyle = 'rgba(30,26,20,.28)'; g.fillRect(-49.5, -49, 103, 103); g.fillStyle = gold; g.fillRect(-51, -51, 102, 102); g.fillStyle = blue; g.fillRect(-48.8, -48.8, 97.6, 97.6);
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.save(); g.scale(a, b); g.strokeStyle = gold; g.lineWidth = 1.1; g.stroke(VINE); g.fillStyle = light; for (const [u, v, r] of [[45.5, 27, 0], [27, 45.5, 1.57], [42, 35, .8], [35, 42, .8], [44.5, 44.5, 2.36]]) { g.save(); g.translate(u, v); g.rotate(r); g.fill(VINELEAF); g.restore(); } g.restore(); }
    g.beginPath(); g.arc(0, 0, 49.3, 0, TAU); g.fillStyle = gold; g.fill(); g.beginPath(); g.arc(0, 0, 47.5, 0, TAU); g.fillStyle = blue; g.fill(); g.beginPath(); g.arc(0, 0, 37, 0, TAU); g.fillStyle = gold; g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, 35.3, 0, TAU); g.clip(); g.fillStyle = css(L.tint('#a48d68')); g.fillRect(-36, -36, 72, 72); g.fillStyle = css(L.tint('#8d7653')); g.fillRect(-36, -13, 40, 13); g.fillRect(2, 13, 36, 13); g.fillStyle = css(L.tint('#77613f')); for (let k = -2; k < 3; k++) g.fillRect(-36, k * 13, 72, .6); g.restore();
    g.fillStyle = light; g.strokeStyle = light; g.lineWidth = .45; g.font = '10.5px Feijoa, Georgia, serif';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, k) => { g.save(); g.rotate(k * TAU / 12); g.translate(0, -38.7); if (n.length > 3) g.scale(.86, 1); g.fillText(n, 0, 0); g.strokeText(n, 0, 0); g.restore(); g.save(); g.rotate((k + .5) * TAU / 12); g.translate(0, -42.2); g.rotate(TAU / 8); g.fillRect(-.9, -.9, 1.8, 1.8); g.restore(); });
    for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * TAU / 12); g.fillStyle = gold; g.fill(k % 2 ? WAVYRAY : SUNRAY); g.restore(); }
    const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: 'numeric', minute: 'numeric' }).format(t).split(':').map(Number);
    for (const [a, hand] of [[(h % 12 + m / 60) * TAU / 12, HOURHAND], [m * TAU / 60, MINUTEHAND]]) { g.save(); g.rotate(a); g.strokeStyle = dark; g.lineWidth = 1.3; g.stroke(hand); g.fillStyle = light; g.fill(hand); g.restore(); }
    g.fillStyle = gold; g.strokeStyle = dark; g.lineWidth = .9; g.beginPath(); g.arc(0, 0, 3.6, 0, TAU); g.fill(); g.stroke(); g.fillStyle = light; g.fillRect(-1.2, -1.2, 2.4, 2.4); g.restore();
  };
  // what's left of the wall: whole behind the clock, and broken off stone by stone towards its edges
  const COURSE = 14, STONES = []; for (let j = 0; j < WALL / COURSE; j++) for (let x = -OUT - (j % 2) * 19; x < OUT; ) { const w = 30 + rand(j * 31 + x) * 18, a = Math.max(-OUT, x), z = Math.min(OUT, x + w), edge = Math.min(j, WALL / COURSE - 1 - j); STONES.push({ a, z, j, there: a <= 58 && z >= -58 || edge > 1 || z === OUT || a === -OUT || rand(j * 7.3 + x * 1.7) > (edge ? .3 : .72) }); x += w; }
  for (const q of STONES) if (q.there && (q.j === 0 || q.j === WALL / COURSE - 1)) { const n = q.j ? q.j - 1 : 1; if (!STONES.some(o => o.j === n && o.there && o.a < q.z - 8 && o.z > q.a + 8)) q.there = false; }
  const wallTop = x => { let y = -(ROOM + BEAM); for (const q of STONES) if (q.there && x >= q.a - 1 && x <= q.z + 1) y = Math.min(y, -(ROOM + BEAM) - (q.j + 1) * COURSE); return y; };
  const ashlar = (g, stone, dim, pale) => {
    g.fillStyle = '#5a4a2a'; for (const { x } of BELLS) g.fillRect(x - .75, -(ROOM + BEAM) - COURSE * 2, 1.5, COURSE * 2);
    for (const { a, z, j, there } of STONES) if (there) { const y = -(ROOM + BEAM) - (j + 1) * COURSE; box(g, a + 1.5, y + 3, z - a, COURSE, 'rgba(20,26,24,.28)'); }
    for (const { a, z, j, there } of STONES) if (there) { const y = -(ROOM + BEAM) - (j + 1) * COURSE; box(g, a, y, z - a, COURSE, css(mix(dim, stone, .55))); box(g, a, y, z - a - .9, COURSE - .9, css(mix(stone, rand(a + j) > .5 ? pale : dim, rand(a * 3 + j) * .22))); }
  };
  const pole = (g, x, y) => { box(g, x - 2, y - 128, 4, 128, css(L.tint('#f0ead8'))); g.fillStyle = Board.GILT; g.beginPath(); g.arc(x, y - 130, 4.5, 0, TAU); g.fill(); MAST = y; };
  /* On special days there's a flag on the pole: see flags.js. It goes up at dawn and comes down at dusk, when the sun in
     the picture is six degrees below the horizon, and the pole is bare at night. It moves like stop-motion, eight pictures a second, on a canvas of
     its own. The wind goes round to a new quarter, picked at random, every twenty seconds, and the flag swings after it. */
  const DAWN = -6, STEP = 125, GUST = 20000, SWING = 2200; let MAST = 0, flat = null;
  const wind = n => ({ from: (rand(n % 9973) > .5 ? 0 : Math.PI) + (rand(n % 9973 + .37) - .5) * 1.8, sag: 1 + rand(n % 9973 + .71) * 9 });
  const flag = (g, now, still) => {                         // with still, it's one picture that holds all day
    const up = L.sun.alt > DAWN ? Flags.flying(now) : null, step = still ? Math.floor(now / 864e5) * 691200 : Math.floor(now / STEP), key = up ? [up.flag, up.half, step].join() : 'none';
    if (flat && flat.key === key && flat.light === L) return;
    if (up && !(flat?.of === up.flag && flat.light === L)) {
      const K = 6, sheet = document.createElement('canvas'), f = sheet.getContext('2d'); sheet.width = 100 * K; sheet.height = 60 * K; f.scale(K, K);
      Flags.draw(f, up.flag, c => css(mix(hex(c), L.tint(c), .5))); flat = { of: up.flag, sheet, K };
    }
    flat = { ...flat, key, light: L }; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); if (!up) return;
    const t = step * STEP, n = Math.floor(t / GUST), was = wind(n - 1), is = wind(n), q = still ? 1 : Math.min(1, t % GUST / SWING), ease = q * q * (3 - 2 * q);
    const across = Math.cos(lerp(was.from, is.from, ease)), way = across < 0 ? -1 : 1, wide = 94 * Math.max(.05, Math.abs(across)), sag = lerp(was.sag, is.sag, ease) + (1 - Math.abs(across)) * 9;
    const hand = (rand(step % 9973) - .5) * .35, phase = step * .52 + hand, wave = u => Math.sin(u * 6.4 - phase) * 4.2 * Math.min(1, u * 2.5) + sag * u * u, { sheet, K } = flat;   // nobody puts a puppet back in quite the same place
    // drawn a column of the screen's own dots at a time, so that no seams show
    g.save(); g.translate(cx, gy); g.scale(s, s); g.translate(way * 2, MAST - (up.half ? 85 : 122)); const m = g.getTransform(), z = m.a, dots = Math.max(1, Math.round(wide * z)); g.setTransform(way, 0, 0, 1, Math.round(m.e), m.f);
    for (let k = 0; k < dots; k++) { const u = k / dots, d = wave(u), slope = wave(u + .01) - d; g.drawImage(sheet, u * 100 * K, 0, 100 * K / dots, 60 * K, k, d * z, 1, 60 * z); g.fillStyle = slope > 0 ? `rgba(20,24,40,${Math.min(.24, slope * .6)})` : `rgba(255,255,255,${Math.min(.2, -slope * .4)})`; g.fillRect(k, d * z, 1, 60 * z); }
    g.restore();
  };
  /* The ringing chamber, after a photograph: cream plaster over dark linenfold oak, and the peal boards.
     The board in the middle is a small, simplified version of the 1788 one. */
  const chamber = g => {
    const dark = css(hex('#38241a')), oak = css(hex('#543726')), rib = css(hex('#452c1e')), edge2 = css(hex('#79543a')), RAIL = -128;
    box(g, -IN, RAIL, IN * 2, -RAIL, oak);
    for (let x = -IN + 5; x < IN; x += 46) for (const [y, h] of [[RAIL + 13, 48], [RAIL + 67, 50]]) { box(g, x, y, 40, h, rib); g.fillStyle = edge2; for (let k = 0; k < 5; k++) { g.globalAlpha = .55; g.fillRect(x + 5 + k * 7.2, y + 4, 1.6, h - 8); } g.globalAlpha = 1; box(g, x, y + h, 40, 1.5, edge2); }
    box(g, -IN, RAIL - 5, IN * 2, 4, edge2); box(g, -IN, RAIL - 1, IN * 2, 7, dark); box(g, -IN, RAIL - 8, IN * 2, 3, dark);
    // the door
    box(g, 147, -118, 66, 118, dark); box(g, 151, -114, 58, 114, css(hex('#7a4c30'))); g.fillStyle = css(hex('#5e3822')); for (let k = 1; k < 4; k++) g.fillRect(151 + k * 14.5, -114, 1.5, 114); box(g, 172, -98, 17, 30, css(hex('#c9d3c0'))); g.fillStyle = '#d9a441'; g.beginPath(); g.arc(157, -56, 2.6, 0, TAU); g.fill();
    // black boards lettered in gold, and framed papers
    board(g, -128, -204, 66, 92); board(g, 62, -204, 66, 92); board(g, 146, -204, 76, 70); roundBoard(g, -186, -160, 36, 44); paper(g, -48 - 14 - 78, -104, 26, 32); paper(g, 66, -104, 27, 33); paper(g, 103, -104, 22, 27);
    peal1788(g, -50, -207, 100, 134);
    // a maroon carpet, and a bench along the wall
    box(g, -IN, -9, IN * 2, 9, css(hex('#561c2a'))); box(g, -IN, -10, IN * 2, 2, css(hex('#74303f'))); box(g, -86, -36, 196, 6, css(hex('#6e4429'))); for (const x of [-80, 9, 98]) box(g, x, -30, 6, 21, dark);
    furniture(g);
  };
  const peal1788 = (g, x, y, w, h) => {
    Board.frame(g, x, y, w, h, 6.5); const X = x + 6.5, Y = y + 6.5, iw = w - 13, ih = h - 13; box(g, X, Y, iw, ih, css(hex('#8ca487')));
    g.fillStyle = css(hex('#5f7c60')); g.beginPath(); for (let i = 0; i < 9; i++) for (let j = 0; j < 13; j++) Board.trefoil(g, X + 4 + i * (iw - 8) / 8, Y + 4 + j * (ih - 8) / 12, 1); g.fill();
    const m = x + w / 2, tw = 48; box(g, m - tw / 2 - 2, Y, tw + 4, 80, Board.GILT); box(g, m - tw / 2, Y, tw, 78, css(hex('#14191a')));                     // the tablet: BOB MAXIMUS, and the band's names
    g.fillStyle = Board.PALE; [[30, 2], [38, 1.3], [34, 1.3], [40, 3.2], [36, 1.3], [26, 1.3], [38, 2.4]].forEach(([q, t], k) => g.fillRect(m - q / 2, Y + 5 + k * 5.6, q, t)); for (let k = 0; k < 6; k++) { g.fillRect(m - 21, Y + 47 + k * 4.8, 18, 1.4); g.fillRect(m + 3, Y + 47 + k * 4.8, 18, 1.4); }
    // the old tower, painted below
    const ty = Y + 84, th = ih - 84; box(g, m - 17, ty, 34, th, Board.GILT); box(g, m - 15.5, ty + 1.5, 31, th - 1.5, css(hex('#1b2a3a'))); g.fillStyle = css(hex('#9aa08c')); g.fillRect(m - 8, ty + 9, 16, th - 9); for (const d of [-9, 6]) g.fillRect(m + d, ty + 5, 3.4, th - 5); g.fillStyle = css(hex('#1b2a3a')); g.fillRect(m - 3.6, ty + 13, 2.8, 8); g.fillRect(m + 1, ty + 13, 2.8, 8); g.fillRect(m - 3, ty + 25, 6, th - 25);
    for (let k = 0; k < 6; k++) for (const d of [-1, 1]) { const r = 5 + k * .8; g.save(); g.translate(m + d * (iw / 2 - 9.4), Y + 9 + k * 20.5); g.scale(r * 1.55, r * 1.55); g.translate(0, .45); Board.bell(g, 0, 0); g.restore(); }
  };
  const lines = (g, x, y, w, h, n) => { g.fillStyle = css(hex('#d8a83e')); g.fillRect(x + w * .18, y + 9, w * .64, 4); for (let k = 0; k < n; k++) { const q = (.55 + rand(x + k) * .22) * w; g.fillRect(x + (w - q) / 2, y + 19 + k * (h - 30) / n, q, 1.6); } };
  const board = (g, x, y, w, h) => { box(g, x - 3, y - 3, w + 6, h + 6, css(hex('#b98a35'))); box(g, x - 1.5, y - 1.5, w + 3, h + 3, css(hex('#2a1c14'))); box(g, x, y, w, h, css(hex('#14171a'))); g.strokeStyle = css(hex('#d8a83e')); g.lineWidth = 1.2; g.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7); g.beginPath(); for (const [a, b, c] of [[x + 3.5, y + h - 3.5, 1], [x + w - 3.5, y + h - 3.5, -1]]) { g.moveTo(a, b - 15); g.quadraticCurveTo(a + c * 3, b - 3, a + c * 15, b); g.moveTo(a + c * 9, b - 8); g.arc(a + c * 6, b - 8, 3, 0, TAU); } g.stroke(); lines(g, x, y, w, h, Math.floor(h / 9)); };
  const roundBoard = (g, x, y, rx, ry) => { for (const [d, c] of [[3, '#b98a35'], [0, '#14171a']]) { g.fillStyle = css(hex(c)); g.beginPath(); g.ellipse(x, y, rx + d, ry + d, 0, 0, TAU); g.fill(); } g.save(); g.beginPath(); g.ellipse(x, y, rx - 5, ry - 6, 0, 0, TAU); g.clip(); lines(g, x - rx + 4, y - ry + 4, rx * 2 - 8, ry * 2 - 2, 8); g.restore(); };
  const paper = (g, x, y, w, h) => { box(g, x - 2.5, y - 2.5, w + 5, h + 5, css(hex('#8a6038'))); box(g, x, y, w, h, css(hex('#e9e4d0'))); g.fillStyle = css(hex('#9aa39a')); for (let k = 0; k < 7; k++) g.fillRect(x + w * .2, y + 5 + k * (h - 9) / 7, w * .6, .9); };
  // one of the ringing chamber's old joint stools, a little lighter than the real ones so that they show against the panels: a carved rail, turned legs and a stretcher all round
  const stool = (g, x) => {
    const wood = css(hex('#70492f')), deep = css(hex('#291a14')), lit = css(hex('#94683f')), mid = css(hex('#835838'));
    const leg = (a, foot, c, shine) => { g.fillStyle = c; g.fillRect(a - 2.6, -34, 5.2, 13); g.fillRect(a - 2.6, foot - 9, 5.2, 5.5); g.beginPath(); for (const [y, rx, ry] of [[-20.2, 2.7, 1.1], [-17, 2.1, 2.4], [-13.4, 2.9, 1.9]]) g.ellipse(a, y + foot + 4, rx, ry, 0, 0, TAU); g.ellipse(a, foot - 1.8, 2.6, 2, 0, 0, TAU); g.fill(); if (shine) { g.fillStyle = lit; g.fillRect(a - 1.7, -21, .9, foot + 13); g.fillRect(a - 1.7, foot - 8, .9, 3.6); } };
    g.save(); g.translate(x, -5); g.scale(.84, .84); g.fillStyle = 'rgba(16,20,40,.35)'; g.beginPath(); g.ellipse(1, -3, 26, 3, 0, 0, TAU); g.fill();
    for (const a of [-13, 13]) leg(a, -6, deep); box(g, -13, -12.5, 26, 2.4, deep);
    for (const a of [-18, 18]) leg(a, -2, wood, true); box(g, -18, -9.6, 36, 3.2, wood); box(g, -15.4, -9.6, 30.8, .9, lit);
    box(g, -20, -36, 40, 11, wood); g.strokeStyle = deep; g.lineWidth = 1.1; g.beginPath(); for (let k = 0; k < 5; k++) { const a = -14 + k * 7; g.moveTo(a - 3, -26.6); g.arc(a, -26.6, 3, Math.PI, TAU); g.moveTo(a, -26.6); g.lineTo(a, -28.4); } g.stroke(); box(g, -20, -25.6, 40, .9, mid);
    box(g, -23, -39.5, 46, 4.2, mid); box(g, -23, -39.5, 46, 1.3, lit); box(g, -21.5, -35.3, 43, 1, deep); g.restore();
  };
  // Peal the carrot, the band's mascot, after a crocheted one: a soft toy asleep on a stool in the corner, behind the ropes
  const mascot = (g, x) => {
    const skin = css(hex('#b25f38')), shade = css(hex('#94492f')), ink = css(hex('#321a13')), leaf = css(hex('#66805a')), dim = css(hex('#4f6547'));
    stool(g, x); g.save(); g.translate(x, -38.2); g.lineCap = 'round';
    // the greenery: a few thin stems, each with small leaflets along it, flopping over the edge of the stool
    for (const [c, stems] of [[dim, [[19, -9, 27, -14, 31, -7], [19, -7, 25, -6, 26.5, 7]]], [leaf, [[19, -8.500, 28, -10, 30, 2], [19, -7, 22.500, -4, 21.800, 5]]]]) for (const [ax, ay, bx, by, cx2, cy2] of stems) {
      g.strokeStyle = g.fillStyle = c; g.lineWidth = 1.1; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(bx, by, cx2, cy2); g.stroke(); g.beginPath();
      for (const u of [.42, .62, .82, 1]) { const v = 1 - u, x = v * v * ax + 2 * v * u * bx + u * u * cx2, y = v * v * ay + 2 * v * u * by + u * u * cy2, a = Math.atan2(v * (by - ay) + u * (cy2 - by), v * (bx - ax) + u * (cx2 - bx)); for (const d of u === 1 ? [0] : [-.95, .95]) { const q = a + d, r = u === 1 ? 1.900 : 1.700; g.moveTo(x, y); g.ellipse(x + Math.cos(q) * r, y + Math.sin(q) * r, r, .85, q, 0, TAU); } } g.fill();
    }
    const body = new Path2D('M-21 -1.200C-13 -7 -4 -14.500 8 -15C16 -15.300 20.500 -12 20.500 -7C20.500 -2 17 0 11 0L-17 0Q-20.500 0 -21 -1.200Z');
    g.fillStyle = skin; g.fill(body); g.save(); g.clip(body); g.fillStyle = shade; g.fill(new Path2D('M-22 0Q0 -6 13 -3.500Q18 -3 21 -7L21 2L-22 2Z')); g.fillRect(-9, -9.500, 1.1, 4.500); g.fillRect(-3.500, -13, 1.1, 4.500); g.restore();
    g.strokeStyle = shade; g.lineWidth = 2.4; g.stroke(new Path2D('M5 -4.500Q3.500 -.5 4 4.800M5 -13.200Q2.500 -11.500 -.5 -11'));               // the arms, just below the smile: one hangs over the edge
    g.strokeStyle = ink; g.lineWidth = .95; g.stroke(new Path2D('M10.300 -11Q8 -8.200 10.300 -5.400')); g.fillStyle = ink; for (const y of [-10.9, -5.5]) { g.beginPath(); g.arc(13.6, y, 1.15, 0, TAU); g.fill(); }       // two dots for eyes, and a smile
    g.restore();
  };
  const furniture = g => {
    const oak = css(hex('#b57a45')), dark = css(hex('#7a4b33'));
    mascot(g, -187); stool(g, -132);
    // the tenor is rung standing on a box
    box(g, 158, -14, 50, 14, oak); box(g, 158, -14, 50, 3.5, dark);
  };

  /* --- what moves --- */
  const OMEGA = b => lerp(4.3, 3.5, (b - 1) / (MANY - 1)), LATE = .2;           // how fast each bell falls; how long after the bottom it speaks
  // angle turned by a bell since it was last mouth up at handstroke: 0 to 2pi and back again
  const angle = (b, blows, t) => {
    let k = 0; while (k < blows.length - 1 && t > (blows[k].at + blows[k + 1].at) / 2 - LATE * 1000) k++;
    const w = OMEGA(b), a = 4 * Math.atan(Math.exp(w * ((t - blows[k].at) / 1000 + LATE)));
    return blows[k].hand ? a : TAU - a;
  };
  /* Whoever was in the bell chamber when they rang the 15,840 of Kent Treble Bob Major: tied to a post in the corner with an old bell rope, gagged, and dead.
     It's dark up there, and nobody sees him until they've gone up and the light has come on */
  const BODY = { x: 211, y: -(ROOM + FLOOR), w: 18, h: 52 };
  const body = g => {
    const c = h => css(L.tint(h, .8)), coat = c('#7d5a44'), fold = c('#5c3f30'), trousers = c('#3f4a5c'), boot = c('#231d1b'), cloth = c('#e6dcc4'), hemp = c('#c9ab74');
    g.save(); g.translate(BODY.x, BODY.y); for (const [r, a] of [[70, .1], [46, .14], [26, .16]]) { g.save(); g.beginPath(); g.rect(-IN - BODY.x, -120, 2 * IN, 120); g.clip(); g.fillStyle = css(GLOW, a); g.beginPath(); g.arc(0, -26, r, 0, TAU); g.fill(); g.restore(); }
    box(g, -5, -49, 10, 49, c('#4a2c12')); g.scale(1.28, 1.28);
    g.fillStyle = 'rgba(12,18,24,.3)'; g.beginPath(); g.ellipse(0, -.5, 14, 2.2, 0, 0, TAU); g.fill();
    g.strokeStyle = hemp; g.lineWidth = 1.3; g.stroke(new Path2D('M6 -10C12 -9 9 -2 13 -1.5')); g.strokeStyle = c('#8d4a5c'); g.lineWidth = 2.8; g.stroke(new Path2D('M10 -1.7L16 -1.5'));        // the loose end, with what's left of its sally
    for (const d of [-1, 1]) poly(g, [[d * 6.5, -27], [d * 10.5, -17], [d * 8, -11], [d * 4, -13]], fold);
    poly(g, [[-6.8, -28], [6.8, -28], [8, -8], [-8, -8]], coat); poly(g, [[-2.2, -28], [2.2, -28], [0, -21]], cloth);
    for (const d of [-1, 1]) { poly(g, [[d * .6, -11], [d * 7.5, -12], [d * 9.2, -7], [d * 7.6, -1], [d * 2.4, -1]], trousers); g.fillStyle = boot; g.beginPath(); g.ellipse(d * 5.6, -2, 3.2, 2.6, 0, 0, TAU); g.fill(); }
    g.strokeStyle = hemp; g.lineWidth = 1.5; g.beginPath(); for (const [y, q] of [[-20.5, 8.8], [-13.5, 9.4]]) { g.moveTo(-q, y + .8); g.quadraticCurveTo(0, y + 1.9, q, y - .8); } g.moveTo(-7.5, -4.6); g.lineTo(7.5, -5.4); g.stroke();
    // the head has dropped forward on to the chest
    g.translate(-1.4, -30.5); g.rotate(-.3); g.fillStyle = c('#dcc3ac'); g.beginPath(); g.arc(0, 0, 5.4, 0, TAU); g.fill(); g.fillStyle = c('#3a2a20'); g.beginPath(); g.arc(0, -.4, 5.7, Math.PI, 0); g.quadraticCurveTo(0, -2.2, -5.7, -.4); g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, 5.5, 0, TAU); g.clip(); box(g, -6, 2, 12, 2.3, cloth); g.restore();
    g.strokeStyle = boot; g.lineWidth = .7; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(d * 2.2 - 1.1, .6); g.lineTo(d * 2.2 + 1.1, .6); } g.stroke(); g.restore();
  };
  const works = (g, st) => {                                 // st: { turn, hot, tongue, idle: one for each bell from left to right; follow, red: which places to mark; dark: how dark it is behind the bells, and found: how plainly the body shows, both from 0 to 1 }
    g.save(); g.translate(cx, gy); g.scale(s, s); g.clearRect(-240, -570 - WALL, 480, 575 + WALL);
    if (st.dark) box(g, -IN, -(ROOM + FLOOR + LOFT), IN * 2, LOFT, `rgba(7,14,18,${.86 * st.dark})`);          // only what's behind the bells: they keep their colours
    if (st.found) { g.globalAlpha = st.found; body(g); g.globalAlpha = 1; }
    for (let tier = 0; tier < 3; tier++) { for (let k = tier; k < MANY; k += 3) ropeAbove(g, k); for (let k = tier; k < MANY; k += 3) bell(g, k, st); }
    for (const idle of [true, false]) for (let k = 0; k < MANY; k++) if (st.idle[k] === idle) sally(g, k, st);
    g.restore();
  };
  const GARTER = .75;                                        // where on the wheel the rope is tied
  const ropeAbove = (g, k) => { const { x, y, r } = BELLS[k]; g.strokeStyle = '#5a4a2a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + r); g.lineTo(x, wallTop(x)); g.stroke(); };
  const bell = (g, k, st) => {
    const { x, y, r } = BELLS[k], turn = st.turn[k], hot = st.hot[k], u = r * 1.08, rot = Math.PI + turn;
    const rim = st.red === k + 1 ? '#e0523f' : st.follow === k + 1 ? '#5fa8ea' : '#edc878';
    g.save(); g.translate(x, y); if (st.idle[k]) g.globalAlpha = .38;
    g.rotate(rot);
    g.strokeStyle = rim; g.lineWidth = r * .045; g.beginPath(); for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI + .26; g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); } g.stroke(); g.lineWidth = r * .08; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    g.strokeStyle = '#4a2c12'; g.lineWidth = r * .1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * .82); g.stroke();                                   // stay
    g.save(); g.translate(0, u * .16); g.rotate(st.tongue[k]); g.fillStyle = '#c98f35'; g.beginPath(); g.rect(-u * .025, 0, u * .05, u * .86); g.fill(); g.beginPath(); g.arc(0, u * .72, u * .085, 0, TAU); g.fill(); g.restore();
    g.save(); g.scale(u * .87, u * .87); Board.bell(g, rot, hot); g.restore();
    g.fillStyle = '#4a2c12'; g.beginPath(); g.roundRect(-u * .22, -u * .1, u * .44, u * .2, u * .05); g.fill(); g.fillStyle = '#d9a441'; g.beginPath(); g.arc(0, 0, u * .055, 0, TAU); g.fill();
    g.restore();
  };
  // A rope that isn't wanted is tied up clear of the floor, the way they do it at Great St Mary's: the slack is gathered into
  // long loops and pushed through a hitch in the rope, which leaves an eye above the knot. In the books it's the bell ringer's knot.
  const tied = (g, x, end) => {
    const y = end + 25, loops = new Path2D(`M${x} ${end - 2}L${x} ${y - 4}M${x - 1} ${y}C${x - 9} ${y - 9} ${x - 5} ${y - 17} ${x + .5} ${y - 17}C${x + 6} ${y - 17} ${x + 9} ${y - 9} ${x + 1} ${y}M${x - 1} ${y}C${x - 9} ${y + 10} ${x - 9} ${y + 31} ${x - 3.5} ${y + 31}C${x + 1} ${y + 31} ${x + 1} ${y + 14} ${x} ${y}M${x + 1} ${y}C${x + 8} ${y + 9} ${x + 7} ${y + 25} ${x + 3.5} ${y + 25}C${x + 1} ${y + 25} ${x + 1.5} ${y + 12} ${x} ${y}`);
    g.lineWidth = 2; g.stroke(loops); g.lineWidth = 3; g.beginPath(); g.moveTo(x - 3.6, y - 1.8); g.lineTo(x + 3.6, y + .2); g.moveTo(x - 3.2, y + 2); g.lineTo(x + 3.2, y + 3.6); g.stroke(); g.lineWidth = 2.4;
    g.strokeStyle = '#8f7547'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 3.6, y + .5); g.lineTo(x + 3.6, y + 2.1); g.stroke();
  };
  const sally = (g, k, st) => {
    const { x } = BELLS[k], pull = Math.abs(st.turn[k] - GARTER) - GARTER, y = -112 - pull / (TAU - 2 * GARTER) * 78;
    const rope = '#c9ab74'; g.strokeStyle = rope; g.lineWidth = 2.4; g.lineCap = 'butt';
    g.save(); g.beginPath(); g.rect(-IN, -ROOM + 3, IN * 2, ROOM); g.clip();
    g.beginPath(); g.moveTo(x, -ROOM); g.lineTo(x, y); g.stroke();
    const end = y + 52;
    if (st.idle[k]) tied(g, x, end); else { const foot = Math.min(-7, end + 58); g.beginPath(); g.moveTo(x, end - 2); g.lineTo(x, foot - 8); g.bezierCurveTo(x, foot + 4, x + 9, foot + 4, x + 9, foot - 8); g.lineTo(x + 7, Math.max(end + 14, foot - 40)); g.stroke(); }
    const w = 11, h = 56; g.beginPath(); g.moveTo(x - 1.5, y - 4); g.quadraticCurveTo(x - w / 2, y - 2, x - w / 2, y + 7); g.lineTo(x - w / 2, y + h - 9); g.quadraticCurveTo(x - w / 2, y + h - 1, x - 1.5, y + h); g.lineTo(x + 1.5, y + h); g.quadraticCurveTo(x + w / 2, y + h - 1, x + w / 2, y + h - 9); g.lineTo(x + w / 2, y + 7); g.quadraticCurveTo(x + w / 2, y - 2, x + 1.5, y - 4); g.closePath(); g.save(); g.clip();
    // Great St Mary's sallies are maroon; the 6 flat's is striped maroon, maroon, black in equal thirds
    g.fillStyle = '#8f2350'; g.fillRect(x - w, y - 6, w * 2, h + 8); if (HANG[k] === 13) for (let q = -1; q < 4; q++) poly(g, [[x - w, y + 14 + q * 15], [x + w, y + 6 + q * 15], [x + w, y + 11 + q * 15], [x - w, y + 19 + q * 15]], '#120d12');
    g.fillStyle = 'rgba(255,190,215,.3)'; g.fillRect(x - w * .34, y - 6, w * .2, h + 8); g.fillStyle = 'rgba(40,8,30,.3)'; g.fillRect(x + w * .2, y - 6, w, h + 8); g.restore();
    g.restore();
  };
  return { size, spot: () => Object.fromEntries(Object.entries(SPOTS).map(([k, f]) => [k, f()])), label, azimuthAt, lightAt, land, flag, works, angle, WALL, BELLS, HANG, BODY, lum };
})();
