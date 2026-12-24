"""Puts the page together: src/ in, one self-contained index.html out."""
import base64, gzip, html, pathlib, sys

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

page = src('page.html')
page = page.replace('/*FONTS*/', fonts.strip())
page = page.replace('<!--CODE-->', html.escape((here / 'check/prove.js').read_text().rstrip(), quote=False))
page = page.replace('<!--ECHO-->', src('echo.js').rstrip())
page = page.replace('<!--METHODS-->', base64.b64encode(gzip.compress((here / 'src/methods.txt').read_bytes(), 9, mtime=0)).decode())
page = page.replace('<!--SCRIPTS-->', '\n'.join(src(n + '.js').rstrip() + '\n' for n in ('peal', 'library', 'find', 'human', 'sky', 'board', 'flags', 'scene', 'sound', 'main')).rstrip())
def write(name, page):
    (here / name).write_text(page, encoding='utf8')
    print(name, len(page.encode()) // 1024, 'KB')
write('index.html', page.replace('<!--BELLS-->', ''))
# python3 build.py whole also makes whole.html, with the bells inside it, to send to someone as a single file
if 'whole' in sys.argv:
    write('whole.html', page.replace('<!--BELLS-->', ''.join(f'<script>{(here / "sounds" / (n + ".js")).read_text()}</script>\n' for n in ('belfry', 'stairs'))))
