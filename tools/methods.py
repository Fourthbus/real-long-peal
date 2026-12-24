"""Fetches the Central Council's library of methods and packs it for the page:   python3 tools/methods.py
The copy it reads is kept up to date by Ben White-Horne at github.com/kneasle/cc-method-lib. Every method on
three to twelve bells is written to src/methods.txt, a heading for each stage and class and then one method a line."""
import json, pathlib, urllib.request

FROM = 'https://raw.githubusercontent.com/kneasle/cc-method-lib/master/cccbr-methods.json'
CLASS = ['', 'Place', 'Bob', 'Treble Bob', 'Delight', 'Surprise', 'Treble Place', 'Alliance', '']   # principles and hybrids go without
out, n = [], 0
for g in sorted(json.load(urllib.request.urlopen(FROM))['groups'], key=lambda g: (g['s'], g['c'], bool(g.get('l')), bool(g.get('d')))):
    if not 3 <= g['s'] <= 12 or g.get('j'): continue
    name = CLASS[g['c']]
    if g.get('l') and name: name = 'Little ' + name
    if g.get('d'): name = ('Differential ' + name).strip()
    out.append(f"#{g['s']} {name}".rstrip())
    for m in sorted(g['m'], key=lambda m: m['n']):
        out.append('|'.join([m['n'], m['p']] + ([m['t']] if m.get('t') else []))); n += 1
(pathlib.Path(__file__).parent.parent / 'src/methods.txt').write_text('\n'.join(out) + '\n', encoding='utf8')
print(n, 'methods')
