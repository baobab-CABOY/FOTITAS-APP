#!/usr/bin/env python3
"""Checks docs/STORE-PAGE.md: Apple's length limits, and no search word used twice in one language."""
import pathlib, re, sys
text = (pathlib.Path(__file__).resolve().parent.parent / 'docs/STORE-PAGE.md').read_text(encoding='utf-8')
bad = 0
words = {'EN': [], 'FR': []}
for field in ('Name', 'Subtitle', 'Keywords', 'Promotional text'):
    row = re.search(r'^\| %s \| (.+?) \| (.+?) \| (\d+) \|$' % field, text, re.M)
    if not row:
        sys.exit('FAIL row missing: ' + field)
    for lang, value in zip(('EN', 'FR'), row.groups()):
        ok = len(value) <= int(row[3]); bad += not ok
        print('ok  ' if ok else 'FAIL', lang, field, len(value), '/', row[3])
        if field != 'Promotional text':
            words[lang] += re.findall(r'\w+', value.lower())
for lang, w in words.items():
    twice = sorted({x for x in w if w.count(x) > 1}); bad += bool(twice)
    print('FAIL' if twice else 'ok  ', lang, 'words used twice:', ', '.join(twice) or 'none')
for lang, block in zip(('EN', 'FR'), re.findall(r'### Description, \w+\n\n((?:>.*\n)+)', text)):
    n = len(re.sub(r'^> ?', '', block, flags=re.M).strip()); bad += n > 4000
    print('ok  ' if n <= 4000 else 'FAIL', lang, 'description', n, '/ 4000')
sys.exit(1 if bad else 0)
