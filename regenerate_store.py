#!/usr/bin/env python3
"""Rebuild store.html (single-file distribution) from index.html + style.css + script.js.

Run from the repository root. commit-verified: reproduces committed store.html exactly
when sources are unchanged.
"""
import pathlib
import sys

root = pathlib.Path(sys.argv[0]).resolve().parent if len(sys.argv) < 2 else pathlib.Path(sys.argv[1])
idx = (root / 'index.html').read_text()
css = (root / 'style.css').read_text()
js = (root / 'script.js').read_text()

# Head: swap the stylesheet <link> for an inline <style> block.
head_link = '    <link rel="stylesheet" href="style.css">\n'
assert idx.count(head_link) == 1, 'stylesheet link not unique'
idx = idx.replace(head_link, '    <style>\n' + css + '\n</style>\n')

# Tail: swap the script <script src> tag for an inline <script> block.
script_tag = '<script src="script.js"></script>\n'
assert idx.count(script_tag) == 1, 'script tag not unique'
idx = idx.replace(script_tag, '<script>\n' + js + '\n</script>\n')

(root / 'store.html').write_text(idx)
print('store.html regenerated:', len(idx), 'chars')
