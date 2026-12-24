/* ---------- The peal board ----------
   Colours and ornament after the board in the ringing room of Great St Mary's that records 6,600 changes of Bob
   Maximus on 21 January 1788: gilt frames, a green ground sown with trefoils, and black-and-gold bells. They're
   drawn flat and plain here, in the same manner as the landscape. */
const Board = (() => {
  const TAU = Math.PI * 2, GILT = '#cf9a3f', PALE = '#f2d489';
  const trefoil = (g, x, y, r) => { for (const a of [-Math.PI / 2, Math.PI * .86, Math.PI * .14]) { g.moveTo(x + Math.cos(a) * r + r * .72, y + Math.sin(a) * r); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .72, 0, TAU); } g.moveTo(x - r * .2, y + r * .3); g.lineTo(x + r * .2, y + r * .3); g.lineTo(x + r * .42, y + r * 2.1); g.lineTo(x - r * .42, y + r * 2.1); };
  // a mitred gilt frame, t thick: lit on the top and left, shaded on the right and bottom, with a pale line inside
  const frame = (g, x, y, w, h, t) => {
    const side = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill(); }, X = x + w, Y = y + h;
    side('#dcab50', [[x, y], [X, y], [X - t, y + t], [x + t, y + t]]); side(GILT, [[x, y], [x + t, y + t], [x + t, Y - t], [x, Y]]); side('#b98232', [[X, y], [X, Y], [X - t, Y - t], [X - t, y + t]]); side('#a9742a', [[x, Y], [x + t, Y - t], [X - t, Y - t], [X, Y]]);
    const q = t * .16; g.strokeStyle = PALE; g.lineWidth = q; g.strokeRect(x + t - q * 2, y + t - q * 2, w - 2 * t + q * 4, h - 2 * t + q * 4);
  };

  /* --- a bell: one unit tall, hung by its crown at the origin, mouth down --- */
  const half = v => v < .17 ? .20 + v * .35 : v < .3 ? .26 + (v - .17) * .62 : v < .72 ? .34 + (v - .3) * .16 : .407 + Math.pow((v - .72) / .28, 1.75) * .155;      // half its width, by depth
  const shape = new Path2D(); for (let k = 0; k <= 20; k++) { const v = .1 + .875 * k / 20; shape[k ? 'lineTo' : 'moveTo'](-half(v), v); } for (let k = 20; k >= 0; k--) { const v = .1 + .875 * k / 20; shape.lineTo(half(v), v); } shape.closePath();
  const bands = new Path2D(); for (const [y, h] of [[0, .27], [.5, .05], [.85, .2]]) bands.rect(-.6, y, 1.2, h);
  // turned: how far round the bell has swung, so that the light always falls from the upper left
  const bell = (g, turned, hot) => {
    g.save(); g.clip(shape); g.fillStyle = '#1b2c36'; g.fillRect(-.6, 0, 1.2, 1.1); g.fillStyle = '#e0ab48'; g.fill(bands);
    const a = Math.atan2(-.65, -.76) - turned, x = Math.cos(a), y = Math.sin(a); g.fillStyle = 'rgba(8,12,16,.3)'; g.beginPath(); g.arc(-x * .62, .55 - y * .62, .56, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,240,195,.26)'; g.beginPath(); g.arc(x * .66, .55 + y * .66, .48, 0, TAU); g.fill();
    if (hot > .02) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,190,80,${.6 * hot})`; g.fillRect(-.6, 0, 1.2, 1.1); }
    g.restore();
  };
  return { GILT, PALE, trefoil, frame, bell };
})();
