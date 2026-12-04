#!/usr/bin/env python3
"""Rebuild store.html (single-file distribution) and soulcity-store.zip from index.html + style.css + script.js."""
import pathlib
import zipfile

root = pathlib.Path(__file__).resolve().parent
idx = (root / 'index.html').read_text()
css = (root / 'style.css').read_text()
js = (root / 'script.js').read_text()

link = '    <link rel="stylesheet" href="style.css">\n'
script = '<script src="script.js"></script>\n'
assert idx.count(link) == 1 and idx.count(script) == 1
bundle = idx.replace(link, '    <style>\n' + css + '\n</style>\n').replace(script, '<script>\n' + js + '\n</script>\n')
(root / 'store.html').write_text(bundle)

with zipfile.ZipFile(root / 'soulcity-store.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for name in ('index.html', 'style.css', 'script.js', 'store.html'):
        z.write(root / name, f'minecraft-store/{name}')
print('store.html + soulcity-store.zip regenerated')
