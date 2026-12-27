# Independent first-order (in masses and in e) computation of Saturn's longitude perturbation
# by Jupiter on a fixed Kepler ellipse, Saturn on a circle; linearised Hill-type equations.
import math, cmath
m=0.40253; e0=0.048219; mu=1/1067; SEC=180*3600/math.pi
f=m**(-2/3); n=m   # units: GM_sun=1, a_J=1, n_J=1
def kepler(Mp,e):
    E=Mp
    for _ in range(50): E=E-(E-e*math.sin(E)-Mp)/(1-e*math.cos(E))
    r=1-e*math.cos(E); v=2*math.atan2(math.sqrt(1+e)*math.sin(E/2),math.sqrt(1-e)*math.cos(E/2))
    return r,v
def force(w,M,e):
    # w: mean elongation zeta-eta ; M: Jupiter mean anomaly from aphelion
    r,v=kepler(M+math.pi,e); th=w+(v-(M+math.pi))   # true longitude rel. to Saturn
    Jx,Jy=r*math.cos(th),r*math.sin(th); dx,dy=Jx-f,Jy; d3=(dx*dx+dy*dy)**1.5; r3=r**3
    return mu*(dx/d3-Jx/r3), mu*(dy/d3-Jy/r3)   # radial, transverse on Saturn at (f,0)
N=96; eps=1e-4
def coef(F,k,l):
    s=0
    for i in range(N):
        for j in range(N):
            w=2*math.pi*i/N; M=2*math.pi*j/N
            s+=F[i][j]*cmath.exp(-1j*(k*w+l*M))
    return s/N/N
grid=lambda e:[[force(2*math.pi*i/N,2*math.pi*j/N,e) for j in range(N)] for i in range(N)]
G0=grid(0); Gp=grid(eps); Gm=grid(-eps)
R0=[[g[0] for g in row] for row in G0]; T0=[[g[1] for g in row] for row in G0]
R1=[[(Gp[i][j][0]-Gm[i][j][0])/(2*eps) for j in range(N)] for i in range(N)]
T1=[[(Gp[i][j][1]-Gm[i][j][1])/(2*eps) for j in range(N)] for i in range(N)]
def solve(R,T,k,l):
    nu=k*(1-m)+l; Rh=coef(R,k,l)/f; Th=coef(T,k,l)/f
    # (-nu^2-3n^2) rho - 2 n i nu psi = Rh ; 2 n i nu rho - nu^2 psi = Th
    a11=-nu*nu-3*n*n; a12=-2j*n*nu; a21=2j*n*nu; a22=-nu*nu
    det=a11*a22-a12*a21
    rho=(Rh*a22-a12*Th)/det; psi=(a11*Th-a21*Rh)/det
    return rho,psi
def real_parts(k,l,R,T):
    # field = c e^{i(.)} + conj  -> rho = 2Re(c) cos + ..., psi = -2Im(c) sin + 2Re(c) cos
    rho,psi=solve(R,T,k,l)
    return 2*rho.real, -2*rho.imag, 2*psi.real, -2*psi.imag  # rho_cos, rho_sin, psi_cos, psi_sin
for (k,l,R,T,tag) in [(1,0,R0,T0,'w'),(2,0,R0,T0,'2w'),(3,0,R0,T0,'3w'),(2,1,R1,T1,'2w+p'),(2,-1,R1,T1,'2w-p'),(1,1,R1,T1,'w+p'),(0,1,R1,T1,'p')]:
    rc,rs,pc,ps=real_parts(k,l,R,T)
    print(tag,'r cos coef (z/f)',rc*(e0 if R is R1 else 1),' longitude sin coef (sec)',ps*SEC*(e0 if R is R1 else 1),' [cos parts',rs,pc,']')
# conversion to Euler's variables: omega_true = omega_mean - 2e sin p (aphelion convention)
_,_,_,ps2=real_parts(2,0,R0,T0); _,_,_,psm=real_parts(2,-1,R1,T1)
# a2 sin(2w_m) with w_m = w_t + 2e sin p  -> -2 a2 e sin(2w_t - p) extra
print('sin(2w-p) in Euler variables, sec:', (psm-2*ps2)*e0*SEC)
_,_,_,psp=real_parts(2,1,R1,T1)
print('sin(2w+p) in Euler variables, sec:', (psp+2*ps2)*e0*SEC)
