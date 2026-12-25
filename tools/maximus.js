/* maximus.js - writes src/maximus.txt, every 4,096th lead head in the extent of Plain Bob Maximus.   node tools/maximus.js
   It rings all 19,958,400 leads, a few seconds' work, and stops if they don't come round at the last one and not before. */
const fs = require('fs'), path = require('path');
global.Peal = require('../src/peal.js'); const Extent = require('../src/extent.js');
const { name, pn } = Peal.METHODS.plainbob, m = Peal.method(name, pn), { rank } = Extent.numbers(12), row = Uint8Array.from(Peal.rounds(12)), LEADS = 19958400; let text = '', early = 0;
Extent.walk(Extent.shape(m), Extent.twelve, row, LEADS, (k, head) => { if (k && head[1] === 2 && !rank(head)) early++; if (k % Extent.BLOCK === 0) text += Extent.pack(rank(head)); });
if (early || rank(row)) { console.error('It doesn’t come round where it should'); process.exit(1); }
fs.writeFileSync(path.join(__dirname, '../src/maximus.txt'), text + '\n'); console.log(`${text.length / 5} lead heads`);
