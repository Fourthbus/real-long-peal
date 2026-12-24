/* ---------- Flags ----------
   The pole on the tower is bare unless today is in this list. To fly a flag, add a line:
     ['25 December', 'ely'],          a day of the year
     ['Easter', 'ely'],               Easter Day
     ['Easter + 39', 'ely'],          so many days after it, here Ascension Day
   The date is the one in Cambridge. To look at a flag on any day, put ?flag=ely at the end of the page's address,
   before any #; ?flag=none takes it down. */
const Flags = (() => {
  const DAYS = [
  ];

  // every flag is drawn flat, 100 wide and 60 high, with the pole on its left; tint turns a daylight colour into the present light
  const coronet = (g, x, y, w) => {                          // a ducal coronet: a band, and three strawberry leaves
    const u = w / 10, leaf = (cx, cy, r, from, to) => { for (const [dx, dy] of [[0, -1.05], [-1, 0], [1, 0]]) if (dx >= from && dx <= to) { g.moveTo(x + (cx + dx * r) * u + r * .78 * u, y + (cy + dy * r) * u); g.arc(x + (cx + dx * r) * u, y + (cy + dy * r) * u, r * .78 * u, 0, Math.PI * 2); } };
    g.beginPath(); g.rect(x - 4.2 * u, y + 2.2 * u, 8.4 * u, 1.9 * u); g.moveTo(x - 4.2 * u, y + 2.4 * u); g.lineTo(x - 5 * u, y - 1.6 * u); g.lineTo(x - 2.3 * u, y + .9 * u); g.lineTo(x - .7 * u, y - 1 * u); g.lineTo(x + .7 * u, y - 1 * u); g.lineTo(x + 2.3 * u, y + .9 * u); g.lineTo(x + 5 * u, y - 1.6 * u); g.lineTo(x + 4.2 * u, y + 2.4 * u); g.closePath();
    leaf(0, -1.7, 1.25, -1, 1); leaf(-4.7, -1.6, 1.05, 0, 1); leaf(4.7, -1.6, 1.05, -1, 0); g.fill();
  };
  const DESIGNS = {
    // the flag proper to a Church of England church: St George's cross with the arms of its diocese in the corner by the pole.
    // Ely's are gules, three ducal coronets two and one or: the arms given to St Etheldreda
    ely: (g, tint) => {
      g.fillStyle = tint('#fbf8ef'); g.fillRect(0, 0, 100, 60); g.fillStyle = tint('#c8202f'); g.fillRect(44, 0, 12, 60); g.fillRect(0, 24, 100, 12);
      const x = 22, y = 1.4, w = 19.5, h = 21.4; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2, y + h * .5); g.bezierCurveTo(x + w / 2, y + h * .76, x + w * .24, y + h * .92, x, y + h); g.bezierCurveTo(x - w * .24, y + h * .92, x - w / 2, y + h * .76, x - w / 2, y + h * .5); g.closePath(); g.fill();
      g.fillStyle = tint('#f4c13d'); coronet(g, x - 4.7, y + 5.6, 7.4); coronet(g, x + 4.7, y + 5.6, 7.4); coronet(g, x, y + 14.2, 7.4);
    },
    // plain Cambridge blue
    cambridge: (g, tint) => { g.fillStyle = tint('#a3c1ad'); g.fillRect(0, 0, 100, 60); }
  };

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1); };
  const falls = (day, y) => { const e = day.match(/^Easter(?:\s*([+-])\s*(\d+))?$/i); if (e) return easter(y) + (e[1] === '-' ? -1 : 1) * (+e[2] || 0) * 864e5; const [d, m] = day.split(' '); return Date.UTC(y, MONTHS.indexOf(m), +d); };
  // which flag flies at time t, if any
  const flying = (t, days = DAYS) => {
    const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('flag'); if (asked) return DESIGNS[asked] ? asked : null;
    const [d, m, y] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'numeric', year: 'numeric' }).format(t).split('/').map(Number), today = Date.UTC(y, m - 1, d);
    const hit = days.find(([day, which]) => DESIGNS[which] && falls(day, y) === today); return hit ? hit[1] : null;
  };
  return { DAYS, DESIGNS, flying };
})();
if (typeof module !== 'undefined') module.exports = Flags;
