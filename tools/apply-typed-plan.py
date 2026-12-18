#!/usr/bin/env python3
# tools/apply-typed-plan.py <tagged.html> <plan.json> <out page.html>   (step 2 helper, Dec 17, 2026)
# Removes the planned typed-in settings from the tagged copy, strips the data-sx numbers and writes the page.
# ALWAYS follow with tools/check-states-same.js, tools/check-styles-same.js and tools/check-look-same.js:
# single-setting verdicts can be wrong together (two settings holding each other up; a piece seen only outside the scope).
import json, re, sys
tagged, planf, out = sys.argv[1:4]
plan = json.load(open(planf)); s = open(tagged).read(); removed = 0
for sx, decls in plan.items():
    m = re.search(r'data-sx="%s"[^>]*?style="([^"]*)"' % sx, s); assert m, sx
    parts = m.group(1).split(';')
    for d in set(decls):
        cnt = sum(1 for x in parts if x.strip() == d); assert cnt >= 1, (sx, d)
        parts = [x for x in parts if x.strip() != d]; removed += cnt
    s = s[:m.start(1)] + ';'.join(parts) + s[m.end(1):]
s = re.sub(r' data-sx="\d+"', '', s).replace(' style=""', '').replace(' style=";"', '')
open(out, 'w').write(s); print('removed', removed)
