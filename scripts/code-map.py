#!/usr/bin/env python3
"""Write docs/CODE-MAP.md: a cheap map of the page code (files, sizes, top-level functions).
The code is in legacy/NNx-name.js (old, only shrinks) and src/ (new; every mod has its folder src/mods/<id>/),
css/app.css and i18n/data.js; index.html keeps the markup.
Run: python3 scripts/code-map.py   (refresh after big changes; chores agent can run it)."""
import re, datetime, os
page = open('index.html', encoding='utf-8').read()
out = [f"# FOTITAS code map (generated {datetime.date.today()}, `scripts/code-map.py`)\n",
       "Read this instead of the code. Line numbers move; names do not. Find a name: `grep -rn 'function NAME' legacy src | cut -c1-200`.\n",
       f"`index.html` (markup only since task 1.7): {len(page)//1024} KB, {page.count(chr(10))+1} lines.\n",
       "| File (load order) | id | KB | Lines | Top-level functions |", "|---|---|---|---|---|"]
css = open('css/app.css', encoding='utf-8').read()
out.append(f"| `css/app.css` | – | {len(css)//1024} | {css.count(chr(10))+1} | – |")
for m in re.finditer(r'<script([^>]*)></script>', page):
    attrs = m.group(1)
    src = re.search(r'src="([^"?]+)', attrs).group(1)
    sid = re.search(r'id="([^"]+)"', attrs); sid = sid.group(1) if sid else '–'
    body = open(src, encoding='utf-8').read() if os.path.exists(src) else ''
    if not re.match(r'(legacy|src)/', src):
        out.append(f"| `{src}` | {sid} | {len(body)//1024} | {body.count(chr(10))+1} | (data / vendor) |"); continue
    names = re.findall(r'^\s{0,2}(?:async\s+)?function\s+(\w+)|^\s{0,2}(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:function|\([^)]*\)\s*=>|\w+\s*=>)', body, re.M)
    names = [a or b for a, b in names]
    out.append(f"| `{src}` | {sid} | {len(body)//1024} | {body.count(chr(10))+1} | {len(names)}: {', '.join(names)} |")
open('docs/CODE-MAP.md', 'w').write('\n'.join(out) + '\n')
print('docs/CODE-MAP.md', sum(len(x) for x in out)//1024, 'KB')
