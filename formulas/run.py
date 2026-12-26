import json,time
from typed import *
mp.dps=30
out=[];t0=time.time();bad=[]
for q in R:
    if q['left'] is None: out.append([q['id'],q['work'],q['page'],{},None,None,q['note']]);continue
    for v in q['dom']:
        l=re_=q['left'](**v); g=q['right'](**v) if q['right'] else None
        out.append([q['id'],q['work'],q['page'],{k:nstr(x,6) for k,x in v.items()},nstr(mpf(l.real),24),nstr(g,24) if g is not None else None,q['note']])
        if g is not None and abs(l-g)>mpf(10)**-12*(1+abs(g)): bad.append((q['id'],q['page'],{k:nstr(x,4) for k,x in v.items()},nstr(l,16),nstr(g,16)))
json.dump(out,open('typed.json','w'));print(len(R),len(out),round(time.time()-t0,1))
for b in bad: print(b)
