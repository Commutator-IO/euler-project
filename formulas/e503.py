"""E503, p. 176: the columns of the time of descent, exactly.
The time is the complete elliptic integral K(cos a). With s = sin a, c = cos a, its classical expansion is
K = sum A_n^2 s^(2n) (log(4/s) - d_n), A_n = (2n-1)!!/(2n)!!, d_n = 2 sum_{j<=n} (1/(2j-1) - 1/(2j)).
Euler writes the same time as l cot(a/2) * sum A_n^2 s^(2n) + c * sum S_n s^(2n), and l cot(a/2) = log((1+c)/s)."""
from sympy import *
u,L=symbols('u L')            # u = s^2, L = log 2
N=5
c=sqrt(1-u)
A=lambda n: Rational(factorial2(2*n-1),factorial2(2*n)) if n else Integer(1)
d=lambda n: 2*sum(Rational(1,2*j-1)-Rational(1,2*j) for j in range(1,n+1))
lg=series(log((1+c)/2),u,0,N+1).removeO()      # log(1+c) = L + lg
num=sum(A(n)**2*u**n*(2*L-d(n)-L-lg) for n in range(N+1))
S=series(expand(num)*series(1/c,u,0,N+1).removeO(),u,0,N+1).removeO()
S=expand(S)
for n in range(N): print('S_%d ='%n,S.coeff(u,n),'=',N_(S.coeff(u,n).subs(L,log(2)),20) if 0 else S.coeff(u,n).subs(L,log(2)).evalf(20))
