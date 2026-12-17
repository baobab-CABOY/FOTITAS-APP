#!/usr/bin/env python3
"""Write docs/CODE-MAP.md: a cheap map of index.html (blocks, sizes, top-level functions).
Run: python3 scripts/code-map.py   (refresh after big changes; chores agent can run it)."""
import re, datetime
src = open('index.html', encoding='utf-8').read()
def line(i): return src.count('\n', 0, i) + 1
out = [f"# FOTITAS code map (generated {datetime.date.today()}, `scripts/code-map.py`)\n",
       "Read this instead of `index.html`. Line numbers move; names do not.\n",
       f"`index.html`: {len(src)//1024} KB, {src.count(chr(10))+1} lines.\n",
       "| Block | Line | KB | Top-level functions |", "|---|---|---|---|"]
css = sum(len(m) for m in re.findall(r'<style[^>]*>(.*?)</style>', src, re.S))
out.append(f"| CSS (`<style>`) | – | {css//1024} | – |")
for m in re.finditer(r'<script([^>]*)>(.*?)</script>', src, re.S):
    attrs, body = m.group(1), m.group(2)
    if 'src=' in attrs or not body.strip(): continue
    bid = re.search(r'id="([^"]+)"', attrs); bid = bid.group(1) if bid else '(main)' if len(body) > 300000 else '(unnamed)'
    if 'application/json' in attrs:
        out.append(f"| `{bid}` (JSON data) | {line(m.start())} | {len(body)//1024} | – |"); continue
    names = re.findall(r'^\s{0,2}(?:async\s+)?function\s+(\w+)|^\s{0,2}(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:function|\([^)]*\)\s*=>|\w+\s*=>)', body, re.M)
    names = [a or b for a, b in names]
    out.append(f"| `{bid}` | {line(m.start())} | {len(body)//1024} | {len(names)}: {', '.join(names)} |")
open('docs/CODE-MAP.md', 'w').write('\n'.join(out) + '\n')
print('docs/CODE-MAP.md', sum(len(x) for x in out)//1024, 'KB')
