"""Puts the page together: src/ in, one self-contained index.html out."""
import base64, gzip, html, json, pathlib, re, sys
import xml.etree.ElementTree as ET

here = pathlib.Path(__file__).parent
src = lambda name: (here / 'src' / name).read_text(encoding='utf8')

def face(family, name, style='normal', weight='400', local='', only=''):
    data = base64.b64encode((here / 'src/fonts' / name).read_bytes()).decode()
    return f"@font-face{{font-family:{family};font-style:{style};font-weight:{weight};font-display:swap;src:{local}url(data:font/woff2;base64,{data}) format('woff2'){only}}}\n"

# Headings leave their figures to Cabin, because Radley only has the old kind, where a 1 looks like a small capital I.
WORDS = ';unicode-range:U+0-2F,U+3A-FFFF'
fonts = face('Cabin', 'cabin.woff2', weight='400 700') + face('Cabin', 'cabin-italic.woff2', 'italic', '400 700')
# Feijoa is sold by Klim Type Foundry, so it isn't in this repository. Put a licensed web font at src/fonts/feijoa.woff2
# and it's used for the headings. Until then they use a copy installed on the reader's computer, or else Radley.
if (here / 'src/fonts/feijoa.woff2').exists():
    fonts += face('Feijoa', 'feijoa.woff2', only=WORDS)
else:
    fonts += face('Feijoa', 'radley.woff2', local="local('Feijoa Medium'),local('Feijoa-Medium'),local('Feijoa'),", only=WORDS)

# Every flags/*.svg goes into the page as a list of [colour, outline]. The page recolours them as the light changes,
# so a flag has to be made only of filled paths on a 100 by 60 sheet, with the pole on the left.
def flag(file):
    root, svg = ET.parse(file).getroot(), '{http://www.w3.org/2000/svg}'
    shapes = [e for e in root.iter() if isinstance(e.tag, str) and e.tag not in (svg + 'svg', svg + 'title')]
    if root.get('viewBox') != '0 0 100 60' or any(e.tag != svg + 'path' or set(e.keys()) != {'fill', 'd'} or not re.fullmatch('#[0-9a-f]{6}', e.get('fill')) for e in shapes):
        sys.exit(f'{file.name}: a flag needs viewBox="0 0 100 60" and nothing but paths, each with only a fill such as #c8202f and a d')
    return [[e.get('fill'), e.get('d')] for e in shapes]
flags = {f.stem: flag(f) for f in sorted((here / 'flags').glob('*.svg'))}
flown = set(re.findall(r"^    \['[^']+', '(\w+)'", src('flags.js'), re.M))
if flown - set(flags):
    sys.exit('flags.js flies a flag that is not in flags/: ' + ', '.join(sorted(flown - set(flags))))

page = src('page.html')
page = page.replace('/*FONTS*/', fonts.strip())
page = page.replace('<!--CODE-->', html.escape((here / 'check/prove.js').read_text().rstrip(), quote=False))
page = page.replace('<!--ECHO-->', src('echo.js').rstrip())
page = page.replace('<!--METHODS-->', base64.b64encode(gzip.compress((here / 'src/methods.txt').read_bytes(), 9, mtime=0)).decode())
page = page.replace('<!--MAXIMUS-->', src('maximus.txt').strip())
page = page.replace('<!--SCRIPTS-->', '\n'.join(src(n + '.js').rstrip() + '\n' for n in ('peal', 'library', 'find', 'extent', 'own', 'human', 'sky', 'board', 'flags', 'scene', 'sound', 'main')).rstrip())
page = page.replace('{/*FLAGS*/}', json.dumps(flags, separators=(',', ':')))
def write(name, page):
    (here / name).write_text(page, encoding='utf8')
    print(name, len(page.encode()) // 1024, 'KB')
write('index.html', page.replace('<!--BELLS-->', ''))
# python3 build.py whole also makes whole.html, with the bells inside it, to send to someone as a single file
if 'whole' in sys.argv:
    icon = 'data:image/svg+xml;base64,' + base64.b64encode((here / 'tower.svg').read_bytes()).decode()
    page = re.sub(r'<link rel="(?:apple-touch-)?icon"[^>]*>\n', '', page).replace('<meta name="theme-color"', f'<link rel="icon" href="{icon}">\n<meta name="theme-color"')
    write('whole.html', page.replace('<!--BELLS-->', ''.join(f'<script>{(here / "sounds" / (n + ".js")).read_text()}</script>\n' for n in ('belfry',))))
