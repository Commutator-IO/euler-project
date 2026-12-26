import json,collections
from mpmath import *
mp.dps=26
R=json.load(open('series.json'))
B={'1':mpf(1),'pi':+pi,'pi^2':pi**2,'l2':log(2),'l3':log(3),'pi l2':pi*log(2),'pi/r3':pi/sqrt(3),'pi/r2':pi/sqrt(2),'r2':sqrt(2),'l(1+r2)/r2':log(1+sqrt(2))/sqrt(2),'G':+catalan,'z3':zeta(3),'l2^2':log(2)**2,'g':+euler,'pi^3':pi**3,'pi^4':pi**4,'e':e,'1/e':1/e,'1/pi':1/pi,'z5':zeta(5),'l5':log(5),'r5l':log((1+sqrt(5))/2)/sqrt(5),'pic':pi*coth(pi),'pi2l2':pi**2*log(2),'g14':gamma(.25)**2/sqrt(pi*2),'ig14':pi/(gamma(.25)**2/sqrt(pi*2)),'g14b':gamma(.25)**2/sqrt(pi),'ig':pi**1.5/gamma(.25)**2,'g13':gamma(mpf(1)/3)**3/pi,'pi/r5':pi/sqrt(5)}
def idn(v):
    v=mpf(v)
    with workdps(24):
        for r in ([k] for k in B): 
            q=pslq([v]+[B[k] for k in r],maxcoeff=5000,maxsteps=3000)
            if q and q[0]: return ' '.join(f'{mpf(-c)/q[0]}*{k}' if 0 else f'{-c}/{q[0]}*{k}' for c,k in zip(q[1:],r))
        ks=list(B)
        for k in ks[1:]:
            q=pslq([v,mpf(1),B[k]],maxcoeff=2000,maxsteps=3000)
            if q and q[0]: return f'{-q[1]}/{q[0]} + {-q[2]}/{q[0]}*{k}'
        for i,k in enumerate(ks[1:]):
            for j in ks[i+2:]:
                q=pslq([v,mpf(1),B[k],B[j]],maxcoeff=300,maxsteps=3000)
                if q and q[0]: return f'{-q[1]}/{q[0]} + {-q[2]}/{q[0]}*{k} + {-q[3]}/{q[0]}*{j}'
    return None
seen={}
for e,p,v in R:
    for x in v:
        if x[0]!='S' or 'j' in x[1]: continue
        k=nstr(mpf(x[1]),18)
        seen.setdefault(k,[]).append((e,p,x[2]))
if __name__=='__main__':
    closed={nstr(mpf(x[1]),18) for e,p,v in R for x in v if x[0]=='C' and 'j' not in x[1]}
    print(len(seen))
    for k,l in sorted(seen.items(),key=lambda z:-len({q[0] for q in z[1]})):
        i=idn(k) if len(k)>10 else k
        print(k,'|',i,'|','closed-on-page' if k in closed else 'OPEN','|',sorted({q[0]+':'+q[1] for q in l})[:9],l[0][2][:90])
