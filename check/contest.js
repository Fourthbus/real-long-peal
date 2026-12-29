// Checks the Contest model in src/human.js against HawkEar's own: node check/contest.js FILE.csv ...
// The file is the strike data and ideal times that HawkEar offers as a CSV with each touch. It prints six figures, so times past 100 seconds are only good to half a millisecond.
const fs = require('fs'), Band = require('../src/human.js');
for (const file of process.argv.slice(2)) {
  const blows = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(',').map(Number)).filter(b => b.length > 5), N = Math.max(...blows.map(b => b[0])), whole = blows.length - blows.length % (2 * N);
  const times = Float64Array.from(blows.slice(0, whole), b => b[1]), { errors } = Band.contest(times, N), rms = of => Math.sqrt(of.reduce((t, v) => t + v * v, 0) / (whole - 1));
  const worst = blows.slice(0, whole).reduce((m, b, j) => Math.max(m, Math.abs(b[1] - errors[j] - b[2]) - (b[2] < 1e5 ? .06 : .51)), 0);
  console.log(worst < .05, `${N} bells, ${whole / N} rows: error ${rms([...errors]).toFixed(2)} ms, HawkEar ${rms(blows.slice(0, whole).map(b => b[1] - b[2])).toFixed(2)} ms`);
}
