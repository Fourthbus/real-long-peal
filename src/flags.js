/* ---------- Flags ----------
   The pole on the tower is bare unless today is in DAYS. The first line that fits today wins, so the order settles
   what flies when two days meet. A line is a day and a flag, and the flag is the name of a file in flags/:
     ['23 April', 'george'],                    a day of every year
     ['12 May 2027', 'union'],                  one day only
     ['Easter', 'ely'], ['Easter + 39', 'ely'], Easter Day, and so many days after it, here Ascension Day
     ['second Sunday in November', 'union'],    also first, third, fourth or last, and any day of the week
     ['Sunday nearest 8 September', 'ely'],
     ['last day of February', 'rainbow'],
     ['25 December to 6 January', 'ely'],       from one day to another, both included
   Put 'half' at the end of a line to fly the flag at half-mast: ['12 May 2027', 'union', 'half'].
   The date is the one in Cambridge, and a flag only flies from dawn to dusk. To look at one on any day, put ?flag=ely at
   the end of the page's address, before any #; ?flag=none takes it down. */
const Flags = (() => {
  const DAYS = [
    // feasts of the Church, and the patronal festival
    ['25 December to 6 January', 'ely'],         // Christmas to the Epiphany
    ['Easter to Easter + 7', 'ely'],
    ['Easter + 39', 'ely'],                      // Ascension Day
    ['Easter + 49', 'ely'],                      // Pentecost
    ['Easter + 56', 'ely'],                      // Trinity Sunday
    ['Sunday nearest 8 September', 'ely'],       // the patronal festival
    ['1 November', 'ely'],                       // All Saints' Day
    // the beginning and end of LGBT+ History Month
    ['1 February', 'rainbow'],
    ['last day of February', 'rainbow'],
    // the nation. The King's official birthday changes every year: add it, with its year, once the Government gives the date
    ['second Sunday in November', 'union'],      // Remembrance Sunday
    ['11 November', 'union'],                    // Remembrance Day
    ['23 April', 'george'],                      // St George's Day
    ['second Monday in March', 'union'],         // Commonwealth Day
    ['9 April', 'union'],                        // the King's wedding anniversary
    ['6 May', 'union'],                          // Coronation Day
    ['21 June', 'union'],                        // the Prince of Wales's birthday
    ['17 July', 'union'],                        // the Queen's birthday
    ['8 September', 'union'],                    // the King's Accession
    ['14 November', 'union'],                    // the King's birthday
    // the University: its new year, and the days it gives degrees, which change every year
    ['1 October', 'university'],
    ['29 January 2027', 'university'],
    ['27 February 2027', 'university'],
    ['3 April 2027', 'university'],
    ['10 April 2027', 'university'],
    ['1 May 2027', 'university'],
    ['21 May 2027 to 22 May 2027', 'university'],
    ['30 June 2027 to 3 July 2027', 'university'],
    ['22 July 2027 to 24 July 2027', 'university']
  ];

  // the drawings in flags/, put here by build.py: for each flag, the paths in it as [colour, outline]
  const DESIGNS = {/*FLAGS*/};
  // a flag drawn flat, 100 wide and 60 high, with the pole on its left; tint turns a daylight colour into the present light
  const draw = (g, which, tint) => { for (const [colour, outline] of DESIGNS[which]) { g.fillStyle = tint(colour); g.fill(new Path2D(outline)); } };

  const DAY = 864e5, MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], NTH = ['first', 'second', 'third', 'fourth'];
  const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1); };
  const weekday = t => new Date(t).getUTCDay();
  // when a day falls in the year y, or NaN if it doesn't fall in that year
  const falls = (day, y) => {
    let m;
    if (m = day.match(/^Easter(?:\s*([+-])\s*(\d+))?$/)) return easter(y) + (m[1] === '-' ? -1 : 1) * (+m[2] || 0) * DAY;
    if (m = day.match(/^last day of (\w+)$/)) return Date.UTC(y, month(m[1], day) + 1, 0);
    if (m = day.match(/^(\w+) nearest (.+)$/)) { const t = falls(m[2], y), on = (WEEK.indexOf(m[1]) - weekday(t) + 7) % 7; return t + (on > 3 ? on - 7 : on) * DAY; }
    if (m = day.match(/^(first|second|third|fourth|last) (\w+day) in (\w+)$/)) {
      const w = WEEK.indexOf(m[2]), k = month(m[3], day); if (m[1] === 'last') { const end = Date.UTC(y, k + 1, 0); return end - (weekday(end) - w + 7) % 7 * DAY; }
      const start = Date.UTC(y, k, 1); return start + ((w - weekday(start) + 7) % 7 + 7 * NTH.indexOf(m[1])) * DAY;
    }
    if (m = day.match(/^(\d+) ([A-Z]\w+)(?: (\d{4}))?$/)) return m[3] && +m[3] !== y ? NaN : Date.UTC(y, month(m[2], day), +m[1]);
    throw new Error(`flags.js: can't read the day "${day}"`);
  };
  const month = (name, day) => { const k = MONTHS.indexOf(name); if (k < 0) throw new Error(`flags.js: no such month in "${day}"`); return k; };
  // whether the day, or the run of days, takes in today; a run can go over the end of the year
  const fits = (day, today) => {
    const y = new Date(today).getUTCFullYear(), [from, to = from] = day.split(' to '), a = falls(from, y), z = falls(to, y);
    return a <= z ? a <= today && today <= z : today >= a || today <= z;
  };
  const inCambridge = t => { const [d, m, y] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'numeric', year: 'numeric' }).format(t).split('/').map(Number); return Date.UTC(y, m - 1, d); };
  const on = (day, t) => fits(day, inCambridge(t));        // whether time t falls on a day, written as in DAYS
  // what flies at time t: { flag, half }, or null for a bare pole
  const flying = (t, days = DAYS) => {
    const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('flag'); if (asked) return DESIGNS[asked] ? { flag: asked, half: false } : null;
    const today = inCambridge(t), hit = days.find(([day]) => fits(day, today)); return hit ? { flag: hit[1], half: hit[2] === 'half' } : null;
  };
  return { DAYS, DESIGNS, draw, flying, on };
})();
if (typeof module !== 'undefined') module.exports = Flags;
