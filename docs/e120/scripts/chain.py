import math
from mpmath import mp, quad, cos, pi, mpf
m=0.40253; lam=1.83429; h=16.72585; e=0.048219; n=1/1067
A,B,C,D=3.21789,4.70357,3.07731,1.92413
P,Q,R,S,T=13.21601,23.79051,18.94939,13.82941,9.96700
Pv,Qv,Rv,Sv=-5.9133,-12.2555,-10.6902,-8.7228
g=2*lam/(1+lam**2); print('g',g,'h',lam*(1+lam*lam)**1.5)
mp.dps=20
fc=lambda s,k:(2 if k else 1)/(2*pi)*quad(lambda w:(1-g*cos(w))**(-s)*cos(k*w),[0,2*pi])
print('A..E',[float(fc(1.5,k)) for k in range(5)]); print('P..T',[float(fc(2.5,k)) for k in range(5)])
print('Pv..Sv',3*g/(2*lam)*P-0.75*g*Q, 3*g/(2*lam)*Q-1.5*g*P-0.75*g*R, 3*g/(2*lam)*R-0.75*g*Q-0.75*g*S, 3*g/(2*lam)*S-0.75*g*R-0.75*g*T)
rA=(2*A-C)/(2*h)-1/lam; rB=(B-D)/(2*h); rP=(Pv-Rv/2-2*A+C)/h-1/lam; rQ=(Qv/2-Sv/2-B+D)/h
Ap=rA/(1-m); Bp=rB/(2*(1-m)); Pp=rP/2-(1+m)*rA/(2*(1-m)); Qp=rQ/2-(1+m)*rB/(2*(1-m))
Cp=(lam*C-B/2-D/2)/h; Mp=(lam*A+lam*Pv-Qv/2)/h; Mpc=(B/2+lam*Pv-Qv/2)/h
Qpp=(lam*Qv-Pv-Rv/2+A+C/2)/(2*h)+1/lam; Rp=(lam*Rv-Qv/2-Sv/2+B/2+D/2)/(2*h)
Bpp=(lam*B-A-C/2)/h+1/lam
print("rA rB rP rQ",rA,rB,rP,rQ); print("P' Q'(roman)",Pp,Qp); print("M' printed-formula, corrected",Mp,Mpc,"M''",-Mp/(1-m*m),-Mpc/(1-m*m))
print("Q' R'",Qpp,Rp,"C'",Cp)
C2=(2*m*Bp+Cp)/(4*(1-m)**2-m**2); CC=(2*m*C2+Bp)/(1-m); print("C'' romC''",C2,CC)
den=(1-2*m)**2-m**2; num=2*(3-4*m)*C2-2*m/(1-2*m)*Qp-Rp; Rm=num/den; print('den',den,'num',num,'romR\'\'',Rm)
Rpp=(2*(5-4*m)*C2-2*m/(3-2*m)*Qp-Rp)/((3-2*m)**2-m**2); print("R''",Rpp)
xm=lambda rho:-(1/(1-2*m))*(CC+2*m*rho-Qp/(1-2*m))*e
for rho in (Rm,-Rm,12.63013): print('rho',rho,'coef',xm(rho),'sec n=1/1067',xm(rho)*n*206264.806,'n=.000939',xm(rho)*0.000939*206264.806)
print('printed -1.25258 ->',-1.25258*n*206264.806, -1.25258*0.000939*206264.806)
