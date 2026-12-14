import pathlib, re

html = pathlib.Path(r'c:\가비지\index.html').read_text(encoding='utf-8')
match = re.search(r'<script type="text/babel" data-presets="react">(.*?)</script>', html, re.DOTALL)
if match:
    code = match.group(1)
    pathlib.Path(r'c:\가비지\extracted.js').write_text(code, encoding='utf-8')
    print('Length:', len(code))
else:
    print('Not found')
