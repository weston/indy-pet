"""Run this after every change, before you commit: python3 build.py

1. Puts a version code on the game.css and game.js links in index.html, so that
   a phone never uses old saved copies of them with a new page.
2. Rebuilds dist/IndyPet.html, the one-file copy of the game.
"""
import base64
import hashlib
import re
from pathlib import Path

root = Path(__file__).parent


def data_uri(path):
    file = root / path
    mime = {'.svg': 'image/svg+xml', '.mp3': 'audio/mpeg'}[file.suffix]
    return f'data:{mime};base64,' + base64.b64encode(file.read_bytes()).decode()


def swap(pattern, replacement, text):
    text, count = re.subn(pattern, replacement, text)
    assert count, f'Not found: {pattern}'
    return text


html = (root / 'index.html').read_text()
css = (root / 'game.css').read_text()
js = (root / 'game.js').read_text()

for name, text in (('game.css', css), ('game.js', js)):
    code = hashlib.sha256(text.encode()).hexdigest()[:8]
    html = swap(rf'"{re.escape(name)}(\?v=\w+)?"', f'"{name}?v={code}"', html)
(root / 'index.html').write_text(html)

css = swap(r'url\((artwork/[\w-]+\.svg)\)', lambda m: f'url({data_uri(m[1])})', css)
js = swap(r"'(audio/[\w-]+\.mp3)'", lambda m: f"'{data_uri(m[1])}'", js)
html = swap(r'(src|href)="(artwork/[\w-]+\.svg)"', lambda m: f'{m[1]}="{data_uri(m[2])}"', html)
html = swap(r'<link rel="stylesheet" href="game\.css[^"]*">', lambda m: f'<style>\n{css}</style>', html)
html = swap(r' *<script defer src="game\.js[^"]*"></script>\n', '', html)
html = html.replace('</body>', f'<script>\n{js}</script>\n</body>')
(root / 'dist/IndyPet.html').write_text(html)
