import json
from mpmath import mpf
R=json.load(open('series.json'));ok=bad=no=0
def r(x): return float(x) if 'j' not in x else 0
for e,p,v in R:
    C=[x for x in v if x[0]in'SC']
    if len(C)>1:
        a=[r(x[1]) for x in C]
        if max(a)-min(a)<1e-13*max(1,abs(a[0])): ok+=1
        else: bad+=1; print('DIFF',e,p,[(x[0],x[1][:12],x[2][:100]) for x in C])
    else: no+=1
print(ok,bad,no)
