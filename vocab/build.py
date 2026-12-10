# Rebuilds ../vocab-bank.js from the B1/B2/C1/C2 .txt files and checks them.
# Run: python3 vocab/build.py
import json,re,sys,glob,collections,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
existing=set()
out={};bad=[];allq=collections.Counter()
for f in sorted(glob.glob('*.txt')):
    lv=f[:-4];items=[]
    for n,l in enumerate(open(f).read().split('\n'),1):
        if not l.strip() or l.startswith('#'):continue
        p=l.split('|')
        if len(p)!=6: bad.append((f,n,'fields',len(p),l[:60]));continue
        c,t,q,a,d,e=p
        ds=[x.strip() for x in d.split(';') if x.strip()]
        if c not in 'CPIWV' or t not in '012': bad.append((f,n,'cat/tier',l[:60]))
        if len(ds)!=3: bad.append((f,n,'need 3 wrong',l[:60]))
        if a.strip().lower() in [x.lower() for x in ds]: bad.append((f,n,'answer in wrong',l[:60]))
        if len(set(x.lower() for x in ds))<len(ds): bad.append((f,n,'dup wrong',l[:60]))
        if q.strip().lower() in existing: bad.append((f,n,'already exists',q[:60]))
        allq[q.strip().lower()]+=1
        items.append([c,int(t),q.strip(),[a.strip()]+ds,e.strip()])
    out[lv]=items
for q,k in allq.items():
    if k>1: bad.append(('dup question',q[:70]))
for b in bad: print('BAD',b)
js="/* New exam vocabulary (collocations, phrasal verbs, idioms, word formation, vocabulary).\n   Made from the .txt files in /vocab with vocab/build.py – edit those, then rebuild.\n   [type, difficulty 0-2, question, [right, wrong, wrong, wrong], explanation] */\nconst VOCAB_BANK="+json.dumps(out,ensure_ascii=False,separators=(',',':'))+";\n"
open('../vocab-bank.js','w').write(js)
print({k:dict(collections.Counter(i[0] for i in v)) for k,v in out.items()})
