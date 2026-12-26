import json,itertools,time
from mpmath import *
from ident import idn,R as SR,B
mp.dps=26
V=[]
for i,w,p,v,l,g,n in json.load(open('typed.json')):
    if l: V.append((w,p,i+(' '+','.join(f'{k}={x}' for k,x in v.items()) if v else ''),mpf(l),bool(g)))
for e,p,v in SR:
    C=any(x[0]=='C' for x in v)
    for x in v:
        if x[0]=='S' and 'j' not in x[1] and len(x[1])>12: V.append((e,p,x[2][:110],mpf(x[1]),C))
# distinct values
D={}
for a in V: D.setdefault(nstr(abs(a[3]),17),[]).append(a)
K=list(D);print(len(V),'values',len(K),'distinct')
t=time.time();N={}
for k in K:
    v=D[k][0][3]; N[k]=idn(abs(v)) if abs(v)>1e-6 else '0'
print('identified',sum(x is not None for x in N.values()),round(time.time()-t))
json.dump({k:[N[k],[(a[0],a[1],a[2],a[4]) for a in D[k]]] for k in K},open('match.json','w'))
# unidentified: relations between values of different works
un=[k for k in K if N[k] is None]
print('unidentified',len(un))
for a,b in itertools.combinations(un,2):
    x,y=D[a][0][3],D[b][0][3]
    if {q[0] for q in D[a]}=={q[0] for q in D[b]}=={D[a][0][0]}: pass
    q=pslq([x,y],maxcoeff=200,maxsteps=500) or pslq([x,y,mpf(1)],maxcoeff=60,maxsteps=1000)
    if q and q[0] and q[1]: print(q,D[a][0][:3],D[b][0][:3])
print('--- unidentified list')
for k in un: print(k,[(a[0],a[1],a[2][:70]) for a in D[k][:3]])
