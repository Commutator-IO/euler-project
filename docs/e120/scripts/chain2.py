from mpmath import mp, quad, cos, pi
mp.dps=20
m=0.40253; e=0.048219; n=1/1067
lam=m**(-2/3); h=lam*(1+lam*lam)**1.5; g=2*lam/(1+lam**2)
fc=lambda s,k:float((2 if k else 1)/(2*pi)*quad(lambda w:(1-g*cos(w))**(-s)*cos(k*w),[0,2*pi]))
A,B,C,D,E=[fc(1.5,k) for k in range(5)]; P,Q,R,S,T=[fc(2.5,k) for k in range(5)]
Pv=3*g/(2*lam)*P-0.75*g*Q; Qv=3*g/(2*lam)*Q-1.5*g*P-0.75*g*R; Rv=3*g/(2*lam)*R-0.75*g*Q-0.75*g*S; Sv=3*g/(2*lam)*S-0.75*g*R-0.75*g*T
rB=(B-D)/(2*h); rQ=(Qv/2-Sv/2-B+D)/h; Bp=rB/(2*(1-m)); Qp=rQ/2-(1+m)*rB/(2*(1-m))
Cp=(lam*C-B/2-D/2)/h; Rp=(lam*Rv-Qv/2-Sv/2+B/2+D/2)/(2*h)
C2=(2*m*Bp+Cp)/(4*(1-m)**2-m**2); CC=(2*m*C2+Bp)/(1-m)
Rm=(2*(3-4*m)*C2-2*m/(1-2*m)*Qp-Rp)/((1-2*m)**2-m**2)
x=-(1/(1-2*m))*(CC+2*m*Rm-Qp/(1-2*m))*e
print('lam',lam,'Rm',Rm,'sec',x*n*206264.806, 'sin2w sec',-CC/2*n*206264.806)
