#!/usr/bin/env python3
# tools/bisect.py <before.html> <pairs.json> <state name> <scope selector>      (run from the repo root; step 2 helper, Dec 17, 2026)
# Finds which changed line makes tools/check-states-same.js report a difference in one state.
# pairs.json = [[old line, new line], ...]. Build it from `git diff -U0`, pairing the k-th removed line with the
# k-th added line INSIDE each @@ block (pairing across a multi-line block wrongly once blamed the wrong line).
import sys,subprocess,os,json
BEFORE,PAIRS,STATE,SCOPE=sys.argv[1:5]
before=open(BEFORE).read()
pairs=json.load(open(PAIRS))
def build(idx):
    s=before
    for k in idx:
        o,n=pairs[k]; assert s.count(o)==1,(k,o[:60]); s=s.replace(o,n)
    open('preview/bisect.html','w').write(s)
def differs(idx):
    build(idx)
    r=subprocess.run('ONLY=%s NODE_PATH=/opt/npm-tools/node_modules timeout 300 node tools/check-states-same.js %s preview/bisect.html "%s" 2>&1 | tail -1'%(STATE,BEFORE,SCOPE),shell=True,capture_output=True,text=True)
    return 'DIFFERENT' in r.stdout
cand=list(range(len(pairs))); print('pairs',len(pairs)); sys.stdout.flush()
assert differs(cand)
while len(cand)>1:
    half=cand[:len(cand)//2]
    if differs(half): cand=half
    else:
        rest=cand[len(cand)//2:]
        if differs(rest): cand=rest
        else: print('needs both halves together'); break
    print('narrowed to', cand); sys.stdout.flush()
for k in cand: print('CULPRIT', k, pairs[k][0].strip()[:200])
os.remove('preview/bisect.html')
