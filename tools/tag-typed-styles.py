#!/usr/bin/env python3
# tools/tag-typed-styles.py <page.html> <start text> <end text> <out.html>
# Gives every element with a typed-in style between the two texts a number (data-sx="N"), so results from
# tools/find-unused-styles.js can be tied back to the exact element in the page source. Run find-unused-styles on <out.html>.
import re, sys
page, start, end, out = sys.argv[1:5]
s = open(page).read()
a = s.index(start); b = s.index(end, a); b = s.rindex('<', 0, b)
n = [0]
def tag(m):
    n[0] += 1
    return m.group(1) + ' data-sx="%d"' % n[0] + m.group(2)
blk = re.sub(r'(<[a-zA-Z][^<>]*?)(\s+style=")', tag, s[a:b])
open(out, 'w').write(s[:a] + blk + s[b:])
print('tagged', n[0])
