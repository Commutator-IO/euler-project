import re,glob,json,sys
from fractions import Fraction as F
from math import prod
from mpmath import mp,mpf,nsum,inf,hyper,pi,log,sqrt,nstr,polyroots,zeta
mp.dps=30
class Bad(Exception): pass
def tok(s):
    s=re.sub(r'\\(?:text|textit|mathrm|mbox|emph)\{\s*\\?(?:etc|ec)\.?\s*(?:\\?&?c\.?)?[^}]*\}',' ETC ',s)
    s=re.sub(r'\\(?:etc|ETC)\b\.?|\betc\.?|\\&\s*c\.?|\\text\{\\&c\.?\}',' ETC ',s)
    s=re.sub(r'\\note\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}','',s)
    for _ in range(3): s=re.sub(r'\\(?:text|sic|mathrm|supplied|mathbin|mathop|textit|uncertain)\{([^{}]*)\}',r'\1',s)
    s=s.replace('$','')
    s=re.sub(r'\\(?:left|right|,|;|:|!|quad|qquad|displaystyle|allowbreak|hfill|big|Big|bigl|bigr|Bigl|Bigr|nolimits|hskip[^ ]*|\s)','' if False else ' ',s)
    s=re.sub(r'\\(?:dfrac|tfrac|cfrac)',r'\\frac',s); s=s.replace('{,}','.').replace('&',' ')
    t=[]
    for m in re.finditer(r'ETC|\\[a-zA-Z]+|\d+|\s+|.',s):
        if not m[0].isspace(): t.append(m[0])
    return t
class P:
    def __init__(s,t): s.t=t;s.i=0
    def pk(s): return s.t[s.i] if s.i<len(s.t) else None
    def nx(s): s.i+=1; return s.t[s.i-1]
    def arg(s):
        if s.pk()=='{':
            s.nx(); v=s.expr(); 
            if s.nx()!='}': raise Bad
            return v
        x=s.pk()
        if x and x.isdigit(): 
            s.nx()
            if len(x)>1: s.i-=1; s.t[s.i]=x[1:]; x=x[0]
            return ([int(x)],[1],mpf(1))
        if x=='\\pi': s.nx(); return ([1],[1],+pi)
        raise Bad
    # value = (numlist, denlist, irrational mpf)
    def atom(s):
        x=s.pk()
        if x is None: raise Bad
        if x.isdigit():
            s.nx(); r=([int(x)],[1],mpf(1))
        elif x in('(','['):
            s.nx(); v=s.expr()
            if s.nx() not in(')',']'): raise Bad
            r=v
        elif x=='{': r=s.arg()
        elif x=='\\frac':
            s.nx(); a=s.arg(); b=s.arg(); r=(a[0]+b[1],a[1]+b[0],a[2]/b[2])
        elif x=='\\pi': s.nx(); r=([1],[1],+pi)
        elif x in('l','\\log','\\ln','\\l'):
            s.nx()
            if s.pk()=='.': s.nx()
            a=s.atom(); r=([1],[1],log(val(a)))
        elif x in('\\sqrt','\\surd','\\rt'):
            s.nx(); a=s.arg() if s.pk()=='{' else s.atom(); r=([1],[1],sqrt(val(a)))
        else: raise Bad
        if s.pk()=='^':
            s.nx(); e=s.arg(); e=val(e)
            if e!=int(e) or not 0<=e<200: raise Bad
            e=int(e); r=(r[0]*e or [1],r[1]*e or [1],r[2]**e)
        return r
    def term(s):
        n,d,v=[],[],mpf(1); got=False
        while True:
            x=s.pk()
            if x in(None,'+','-','=',')',']','}','ETC'): break
            if x in('\\cdot','.','\\times'): 
                s.nx(); continue
            if x==',' and s.i>=len(s.t)-1: s.nx(); continue
            if x==':' : raise Bad
            a=s.atom(); n+=a[0];d+=a[1];v*=a[2];got=True
        if not got: raise Bad
        return ([k for k in n if k!=1] or [1],[k for k in d if k!=1] or [1],v)
    def terms(s):
        out=[];sg=1
        while True:
            x=s.pk()
            if x in(None,'=',')',']','}'): return out
            if x in('+','-'): sg=1 if x=='+' else -1; s.nx(); 
            if s.pk() in(None,',',';','.'): return out
            if s.pk()=='ETC': s.nx(); out.append((sg,'ETC')); 
            else: out.append((sg,s.term()))
            sg=1
    def expr(s):
        T=s.terms()
        if any(t[1]=='ETC' for t in T): raise Bad
        if len(T)==1 and T[0][0]==1: return T[0][1]
        return ([1],[1],sum(a*val(b) for a,b in T))
def val(a): return mpf(prod(a[0]))/prod(a[1])*a[2]
def polyfit(q,spare=1):
    # exact polynomial through q with >=spare redundant points
    d=[list(map(F,q))]
    while len(d[-1])>spare:
        if all(x==0 for x in d[-1]):
            deg=len(d)-2
            row=[x[0] for x in d]
            def f(n,row=row):
                r=mpf(0);b=mpf(1)
                for k,c in enumerate(row):
                    r+=b*c.numerator/c.denominator; b=b*(n-k)/(k+1)
                return r
            return f,deg
        d.append([b-a for a,b in zip(d[-1],d[-1][1:])])
    return None
def guess(ts):
    """ts: list of (sign,(n,d,v)) -> value, description"""
    k=len(ts)
    if k<4: return None
    if len({nstr(t[1][2],15) for t in ts})>1: return None
    irr=ts[0][1][2]; sg=[t[0] for t in ts]
    best=None
    for per in(1,2,3,4):
        if all(sg[i]==sg[i%per] for i in range(k)) and k>=per+2: pat=sg[:per];break
    else: return None
    N=[prod(t[1][0]) for t in ts];D=[prod(t[1][1]) for t in ts]
    for g in [1]+list(range(2,30)):
        for h in [1]+list(range(2,120)) if g==1 else [1]:
            for off in (0,):
                n2=[F(x,g**i) for i,x in enumerate(N)];d2=[F(x,h**i) for i,x in enumerate(D)]
                a=polyfit(n2);b=polyfit(d2)
                if a and b:
                    return ('poly',pat,irr,a[0],b[0],F(g,h),a[1],b[1])
    # products: ratio of successive terms, factor by factor
    from collections import Counter
    rn=[];rd=[]
    for i in range(k-1):
        a=Counter(ts[i+1][1][0]+ts[i][1][1]); b=Counter(ts[i+1][1][1]+ts[i][1][0])
        a.pop(1,0);b.pop(1,0)
        c=a&b; rn.append(sorted((a-c).elements()));rd.append(sorted((b-c).elements()))
    def ap(L,lo):
        m=max(len(x) for x in L); L=[[1]*(m-len(x))+x for x in L]
        L=L[lo:]
        if len(L)<3: return None
        out=[]
        for c in zip(*L):
            d=c[1]-c[0]
            if any(y-x!=d for x,y in zip(c,c[1:])): return None
            out.append((c[0],d))
        return out
    for lo in(0,1):
        a=ap(rn,lo);b=ap(rd,lo)
        if a is not None and b is not None and per<=2 and len(a)+len(b)<=12:
            s=1 if per==1 else -1
            return ('hyp',lo,s,a,b,ts)
    return None
def total(g):
    if g[0]=='hyp':
        _,lo,s,a,b,ts=g; z=mpf(s);A=[];B=[]
        for c,d in a:
            if d: A.append(mpf(c)/d); z*=d
            else: z*=c
        for c,d in b:
            if d: B.append(mpf(c)/d); z/=d
            else: z/=c
        head=sum((mpf(x)*val(y) for x,y in ts[:lo]),mpf(0))
        if len(A)>len(B)+1 or (len(A)+1>len(B)+1 and abs(z)>1): return None
        if len(A)==len(B) and abs(z)==1:
            ex=sum(B)-sum(A)
            if z==1 and ex<=1: return None
            if z==-1 and ex<=0: return None
        if len(A)>len(B): return None
        return head+ts[lo][0]*val(ts[lo][1])*hyper(A+[1],B,z)
    _,pat,irr,a,b,q,da,db=g; q=mpf(q.numerator)/q.denominator; p=len(pat)
    if abs(q)==1:
        s=sum(pat)
        if s!=0 and db-da<2: return None
        if s==0 and p>2 and db-da<1: return None
        if p>2 or db-da<1 and p==2:
            if db-da<1: return None
    if p==1: return irr*nsum(lambda n:a(n)/b(n)*q**n,[0,inf])*pat[0]
    if p==2 and sum(pat)==0: return irr*pat[0]*nsum(lambda n:(-1)**int(n)*a(n)/b(n)*q**n,[0,inf])
    return irr*nsum(lambda m:sum(pat[j]*a(p*m+j)/b(p*m+j)*q**(p*m+j) for j in range(p)),[0,inf])
if __name__=='__main__':
    R=[];st=dict(hyp=0,disp=0,parsed=0,guessed=0,summed=0)
    for f in sorted(glob.glob('../transcripts/E*/*.tex')):
        e=f.split('/')[-2]; t=open(f,errors='ignore').read()
        if '\\begin{document}' not in t: continue
        t=t.split('\\begin{document}',1)[1]
        for m in re.finditer(r'\\\[(.*?)\\\]|\$([^$]{20,400})\$|\\begin\{(align\*?|gather\*?)\}(.*?)\\end\{\3\}',t,re.S):
            x=m[1] or m[2] or m[4]
            if not re.search(r'etc|\\&\s*c',x): continue
            for y in re.split(r'\\\\|;|\\text\{\s*(?:et|seu|and|ergo|atque|hincque|ideoque)\s*\}',x):
                if not re.search(r'etc|\\&\s*c',y): continue
                st['disp']+=1
                tk=tok(y);sides=[[]]
                for w in tk:
                    if w=='=': sides.append([])
                    else: sides[-1].append(w)
                vals=[]
                for sd in sides:
                    while sd and sd[-1] in(',','.',';'): sd=sd[:-1]
                    if not sd: continue
                    try:
                        p=P(list(sd));T=p.terms()
                        if p.pk() is not None and p.pk() not in(',','.',';'): raise Bad
                    except (Bad,ZeroDivisionError,IndexError,ValueError,OverflowError): 
                        vals.append(('?',''.join(sd)));continue
                    if any(q[1]=='ETC' for q in T):
                        T=[q for q in T if q[1]!='ETC']; st['parsed']+=1
                        out=None
                        for skip in(0,1,2):
                            g=guess(T[skip:])
                            if g:
                                st['guessed']+=1;st['hyp']+=g[0]=='hyp'
                                try:
                                    v=total(g)
                                    if v is not None: out=sum((mpf(a)*val(b) for a,b in T[:skip]),mpf(0))+v
                                except Exception as ex: pass
                                break
                        if out is not None: st['summed']+=1; vals.append(('S',out,''.join(sd)))
                        else: vals.append(('s',''.join(sd)))
                    elif T:
                        try: vals.append(('C',sum((mpf(a)*val(b) for a,b in T),mpf(0)),''.join(sd)))
                        except Exception: vals.append(('?',''.join(sd)))
                if any(v[0]=='S' for v in vals):
                    pg=re.findall(r'\\page(?:\[[^\]]*\])?\{([^}]*)\}',t[:m.start()])
                    R.append([e,pg[-1] if pg else '',[[v[0]]+([nstr(v[1],28)] if v[0] in'SC' else [])+[v[-1]] for v in vals]])
    print(st,len(R)); json.dump(R,open(sys.argv[1],'w'))
