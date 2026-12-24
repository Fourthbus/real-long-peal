/* ---------- The sky ----------
   Sun, moon and the brighter stars, worked out for Cambridge, 52.2 degrees north and close to the Greenwich meridian,
   looking south. Good to a fraction of a degree, for any moment this century. */
const Sky = (() => {
  const D = Math.PI / 180, LAT = 52.2 * D, J2000 = Date.UTC(2000, 0, 1, 12);
  const sin = d => Math.sin(d * D), cos = d => Math.cos(d * D);
  const days = t => (t - J2000) / 864e5;
  const equ = (lam, bet, d) => {                          // ecliptic to equatorial, in degrees
    const e = 23.439 - 3.6e-7 * d;
    const x = cos(bet) * cos(lam), y = cos(e) * cos(bet) * sin(lam) - sin(e) * sin(bet), z = sin(e) * cos(bet) * sin(lam) + cos(e) * sin(bet);
    return { ra: Math.atan2(y, x) / D, dec: Math.asin(z) / D };
  };
  const sunLon = d => { const g = 357.529 + .98560028 * d; return 280.459 + .98564736 * d + 1.915 * sin(g) + .02 * sin(2 * g); };
  const sun = t => { const d = days(t); return equ(sunLon(d), 0, d); };
  const moon = t => {
    const d = days(t), T = d / 36525;
    const lam = 218.32 + 481267.881 * T + 6.29 * sin(135 + 477198.87 * T) - 1.27 * sin(259.3 - 413335.36 * T) + .66 * sin(235.7 + 890534.22 * T)
      + .21 * sin(269.9 + 954397.74 * T) - .19 * sin(357.5 + 35999.05 * T) - .11 * sin(186.5 + 966404.03 * T);
    const bet = 5.13 * sin(93.3 + 483202.02 * T) + .28 * sin(228.2 + 960400.89 * T) - .28 * sin(318.3 + 6003.15 * T) - .17 * sin(217.6 - 407332.21 * T);
    const m = equ(lam, bet, d), s = sun(t), dl = lam - sunLon(d);
    const cosE = cos(bet) * cos(dl);                      // elongation from the sun
    m.lit = (1 - cosE) / 2; m.waxing = sin(dl) > 0; m.age = (((dl % 360) + 360) % 360) / 360;
    m.limb = Math.atan2(cos(s.dec) * sin(s.ra - m.ra), sin(s.dec) * cos(m.dec) - cos(s.dec) * sin(m.dec) * cos(s.ra - m.ra));
    return m;
  };
  const lst = t => 280.46061837 + 360.98564736629 * days(t);
  const look = (o, t) => {                                // altitude, and azimuth measured from south (west positive)
    const H = (lst(t) - o.ra) * D, dec = o.dec * D;
    const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(dec) * Math.cos(LAT));
    const q = Math.atan2(Math.sin(H), Math.tan(LAT) * Math.cos(dec) - Math.sin(dec) * Math.cos(H));
    return { alt: alt / D, az: az / D, q };
  };
  // right ascension (hours), declination, magnitude
  const STARS = [5.919,7.41,.5,5.242,-8.2,.1,5.419,6.35,1.6,5.533,-.3,2.2,5.604,-1.2,1.7,5.679,-1.94,1.8,5.796,-9.67,2.1,5.585,9.93,3.5,
    6.752,-16.72,-1.4,6.378,-17.96,2,6.977,-28.97,1.5,7.14,-26.39,1.8,7.402,-29.3,2.4,7.655,5.22,.4,7.453,8.29,2.9,7.577,31.89,1.6,7.755,28.03,1.1,6.629,16.4,1.9,6.383,22.51,2.9,6.732,25.13,3,
    4.599,16.51,.9,5.438,28.61,1.7,3.791,24.11,2.9,3.819,24.05,3.6,3.748,24.11,3.7,3.763,24.37,3.9,3.772,23.95,4.2,4.33,15.63,3.7,4.382,17.54,3.8,4.477,19.18,3.5,4.478,15.87,3.4,5.627,21.14,3,
    5.278,46,.1,5.992,44.95,1.9,5.995,37.21,2.6,4.95,33.17,2.7,3.405,49.86,1.8,3.136,40.96,2.1,2.12,23.46,2,1.911,20.81,2.6,.14,29.09,2.1,23.063,28.08,2.4,23.079,15.21,2.5,.221,15.18,2.8,21.736,9.88,2.4,1.162,35.62,2.1,2.065,42.33,2.1,
    .726,-17.99,2,3.038,4.09,2.5,10.14,11.97,1.4,11.818,14.57,2.1,10.333,19.84,2,11.235,20.52,2.6,11.237,15.43,3.3,9.764,23.77,3,10.278,23.42,3.4,10.122,16.76,3.5,9.46,-8.66,2,
    13.42,-11.16,1,12.694,-1.45,2.7,13.036,10.96,2.8,14.261,19.18,0,14.75,27.07,2.4,15.578,26.71,2.2,12.263,-17.54,2.6,12.573,-23.4,2.6,12.498,-16.52,2.9,12.169,-22.62,3,14.848,-16.04,2.7,15.283,-9.38,2.6,
    16.49,-26.43,1,16.006,-22.62,2.3,16.091,-19.81,2.6,15.981,-26.11,2.9,16.353,-25.59,2.9,16.598,-28.22,2.8,17.582,12.56,2.1,17.173,-15.72,2.4,17.724,4.57,2.8,18.403,-34.38,1.8,18.921,-26.3,2,19.044,-29.88,2.6,18.35,-29.83,2.7,18.466,-25.42,2.8,
    19.846,8.87,.8,19.771,10.61,2.7,18.616,38.78,0,18.982,32.69,3.2,18.835,33.36,3.5,20.69,45.28,1.3,20.37,40.26,2.2,19.512,27.96,3.1,20.77,33.97,2.5,19.75,45.13,2.9,21.784,-16.13,2.8,20.35,-14.78,3.1,21.526,-5.57,2.9,22.096,-.32,2.9,22.961,-29.62,1.2];
  const stars = t => { const out = []; for (let k = 0; k < STARS.length; k += 3) { const p = look({ ra: STARS[k] * 15, dec: STARS[k + 1] }, t); if (p.alt > 0 && Math.abs(p.az) < 100) out.push([p.az, p.alt, STARS[k + 2]]); } return out; };
  const sunAt = t => look(sun(t), t), moonAt = t => { const m = moon(t), p = look(m, t); p.alt -= .95 * Math.cos(p.alt * D); return Object.assign(p, { lit: m.lit, waxing: m.waxing, age: m.age, limb: m.limb }); };
  return { sunAt, moonAt, stars };
})();
