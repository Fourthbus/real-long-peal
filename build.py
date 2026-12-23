"""Puts the page together: src/ in, one self-contained index.html out."""
import base64, html, pathlib

here = pathlib.Path(__file__).parent
src = lambda name: (here / 'src' / name).read_text(encoding='utf8')

fonts = ''
for style, name in (('normal', 'radley.woff2'), ('italic', 'radley-italic.woff2')):
    data = base64.b64encode((here / 'src/fonts' / name).read_bytes()).decode()
    fonts += f"@font-face{{font-family:Radley;font-style:{style};font-display:swap;src:url(data:font/woff2;base64,{data}) format('woff2')}}\n"

page = src('page.html')
page = page.replace('/*FONTS*/', fonts.strip())
page = page.replace('<!--CODE-->', html.escape((here / 'check/extent.c').read_text().rstrip(), quote=False))
page = page.replace('<!--FOUNDRY-->', src('foundry.js').rstrip())
page = page.replace('<!--SCRIPTS-->', '\n'.join(src(n + '.js').rstrip() + '\n' for n in ('extent', 'sky', 'scene', 'sound', 'main')).rstrip())
(here / 'index.html').write_text(page, encoding='utf8')
print('index.html', len(page.encode()) // 1024, 'KB')
