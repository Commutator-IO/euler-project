# Draft answers for HSM Stack Exchange

Each block between the rules can be pasted as it stands (Markdown and MathJax).

---

## 1. Where did Euler derive the wave equation in 3d?

https://hsm.stackexchange.com/questions/11076/where-did-euler-derive-the-wave-equation-in-3d

He derives it twice, in nearly the same words: in a letter to Lagrange dated 1 January 1760, and in a Berlin memoir written at about the same time but printed later.

**1. The letter to Lagrange**, *Recherches sur la propagation des ébranlemens dans un milieu élastique* ([E268](https://scholarlycommons.pacific.edu/euler-works/268/)), Mélanges de philosophie et de mathématique de la société royale de Turin 2 (1760–61), pp. 1–10. This is the earliest printed version I have found. Euler linearises the equations of motion of the air for small displacements $p, q, r$ along $X, Y, Z$. On p. 7 he puts, in modern notation,
$$u = \frac{\partial p}{\partial X}+\frac{\partial q}{\partial Y}+\frac{\partial r}{\partial Z}$$
and concludes
$$\frac{1}{2gh}\left(\frac{ddu}{dt^2}\right)=\left(\frac{ddu}{dX^2}\right)+\left(\frac{ddu}{dY^2}\right)+\left(\frac{ddu}{dZ^2}\right).$$
The parentheses are his notation for partial derivatives, $2gh$ plays the part of our $c^2$, and $u$ is what we would call the divergence of the displacement. He then gives plane-wave solutions and, from p. 8, turns to waves spreading from a centre.

**2. The Berlin memoir**, *Supplément aux recherches sur la propagation du son* ([E306](https://scholarlycommons.pacific.edu/euler-works/306/)), Mémoires de l'académie des sciences de Berlin 15, the volume for 1759, published in 1766, pp. 210–240. The same equation is in §42, p. 236, with $v$ for $u$. It is the second of three papers on sound. The third, *Continuation des recherches sur la propagation du son* ([E307](https://scholarlycommons.pacific.edu/euler-works/307/)), p. 241 onwards, takes up spherical waves: on p. 243 the radial displacement $u$ at distance $V$ from the centre satisfies
$$\frac{1}{2gh}\left(\frac{ddu}{dt^2}\right)=-\frac{2u}{VV}+\frac{2}{V}\left(\frac{du}{dV}\right)+\left(\frac{ddu}{dV^2}\right),$$
and he solves it with arbitrary functions of $V\pm t\sqrt{2gh}$.

**When he found it.** The letters to Lagrange ([E822](https://scholarlycommons.pacific.edu/euler-works/822/), Opera postuma 1, 1862, pp. 559–561) narrow the date. On 27 October 1759 Euler says he has the fundamental equations in two dimensions only. The next letter, of 1 January 1760, opens by saying that he has since succeeded with all three dimensions.

This does not settle the question of priority with Lagrange, who was working on the same problem at the time, as a comment on the question points out. In the same opening Euler says he does not doubt that Lagrange has got there too, and more happily.

---

## 2. How did Euler stumble on this proof?

https://hsm.stackexchange.com/questions/6751/how-did-euler-stumble-on-this-proof

Your first possibility, trial division, is the one Euler describes, but he had cut down the list of primes to try. He tells the story twice, and the two versions differ.

**1. The announcement, [E26](https://scholarlycommons.pacific.edu/euler-works/26/)** (Comm. Petrop. 6, 1738, p. 104). He gives no method. He says he noticed the divisor "his diebus longe alia agens", in these days, while doing something quite different, and that anyone who tries it will see it at once.

**2. The explanation, [E134](https://scholarlycommons.pacific.edu/euler-works/134/)** (Novi Comm. 1, 1750, p. 33, §32). He has just proved (§29) that every divisor of $a^{2^m}+b^{2^m}$ has the form $2^{m+1}n+1$; $a$ and $b$ are meant to be coprime. For $2^{32}+1$ this leaves only the primes $64n+1$, which he calls an enormous saving:

> Huc igitur inquisitione reducta mox deprehendi ponendo $n=10$ numerum primum 641 esse diuisorem numeri $2^{32}+1$

that is, "with the search reduced to this, I soon found, putting $n=10$, that the prime 641 is a divisor of $2^{32}+1$".

It really is short. The primes of the form $64n+1$ up to that point are 193, 257, 449, 577 and 641, so he needed at most five divisions.

I did not find the argument from $641=5^4+2^4=5\cdot2^7+1$ in either paper. It looks like a later verification that is neat once 641 is known, but I have not traced who first gave it.

On the question in the comments of which came first: E26 already states Fermat's little theorem, but without a proof. The result on divisors $2^{m+1}n+1$ is proved only in the later paper, so E134 may describe the search more tidily than it happened.

---

## 3. How did Euler obtain this formula from a paper/work in 1748?

https://hsm.stackexchange.com/questions/12801/how-did-euler-obtain-this-formula-from-a-paper-work-in-1748

I have not found the 1748 source your book refers to, but Euler gives the whole derivation in *Subsidium calculi sinuum* ([E246](https://scholarlycommons.pacific.edu/euler-works/246/)), Novi Commentarii 5 (1760), §§49–53, pp. 200–204.

**The formula.** Put $u=\cos\varphi+\sqrt{-1}\sin\varphi$ and $v=\cos\varphi-\sqrt{-1}\sin\varphi$, so that $uv=1$ and $u^k+v^k=2\cos k\varphi$. Sum the geometric series
$$u+au^2+a^2u^3+\cdots=\frac{u}{1-au},\qquad v+av^2+a^2v^3+\cdots=\frac{v}{1-av}.$$
Half the sum of the two is the cosine series, and their difference divided by $2\sqrt{-1}$ is the sine series (§51, p. 202):
$$\cos\varphi+a\cos2\varphi+a^2\cos3\varphi+\cdots=\frac{\cos\varphi-a}{1+a^2-2a\cos\varphi},$$
$$\sin\varphi+a\sin2\varphi+a^2\sin3\varphi+\cdots=\frac{\sin\varphi}{1+a^2-2a\cos\varphi}.$$
Multiply the first by $a$ and add 1, and you have the cosine formula in your book, with $a=r$. The second multiplied by $a$ is the sine formula.

**The series for $x/2$.** Euler sets $a=-1$ in the first formula (p. 202):
$$\cos\varphi-\cos2\varphi+\cos3\varphi-\cdots=\tfrac12,$$
then multiplies by $d\varphi$ and integrates term by term (p. 204):
$$\sin\varphi-\tfrac12\sin2\varphi+\tfrac13\sin3\varphi-\cdots=\frac{\varphi}{2}.$$
No constant is needed, he says, because both sides vanish at $\varphi=0$. Integrating once more he gets $\cos\varphi-\frac14\cos2\varphi+\frac19\cos3\varphi-\cdots=\alpha-\frac{\varphi^2}4$. Putting $\varphi=0$ gives the constant, $\alpha=1-\frac14+\frac19-\cdots=\frac{\pi^2}{12}$, a sum he already knew.

**Convergence.** You are right that the series with $a=\pm1$ diverge, and in these paragraphs Euler does not discuss the point. The argument can be repaired: for $|a|<1$ everything converges and may be integrated term by term, and then one lets $a\to-1$ (Abel's theorem). In modern terms, $\frac12$ is the Abel sum of the divergent series. The final formula holds for $-\pi<\varphi<\pi$, a restriction he does not state there.

---

## 4. On the Euler line

https://hsm.stackexchange.com/questions/13028/on-the-euler-line

A partial answer, on what Euler himself wrote. The source is *Solutio facilis problematum quorundam geometricorum difficillimorum* ([E325](https://scholarlycommons.pacific.edu/euler-works/325/)), Novi Commentarii 11 (1767), from p. 103.

The line is a by-product there. The problem is to reconstruct a triangle from the positions of some of its special points. He takes four of them: $E$, where the altitudes meet; $F$, the centre of gravity; $G$, the centre of the inscribed circle; $H$, the centre of the circumscribed circle. He computes the squares of the six distances between them in terms of the sides, lists them in §18 (p. 114), and remarks that it is evident from the list that
$$EH=\tfrac32\,EF,\qquad FH=\tfrac12\,EF,$$
so that $H$ lies on the line $EF$ produced beyond $F$. That is the collinearity of orthocentre, centroid and circumcentre, together with the ratio $2:1$.

Two details may be useful:

* The proof is purely algebraic: $EF+FH=EH$ is read off from the formulas for the distances. There is no synthetic argument.
* He does not name the orthocentre. It is "the intersection of the three perpendiculars dropped from the angles to the opposite sides", which fits the late date for the word mentioned in the comments. In §1 he lists these four as the points usually considered in geometry.

I have not found in this passage any claim by Euler to be the first, nor any mention of a predecessor. It does not tell us whether someone had noticed the line earlier.

---

## 5. Euler's complex potential (E227)

https://hsm.stackexchange.com/questions/14011

Your expectation is right, and the puzzle is one of notation: Euler's $\Phi$ and $\psi$ are not the velocity potential and the stream function. The colon is his sign for applying a function, so $\Phi{:}(x+y\sqrt{-1})$ is our $\Phi(x+iy)$.

The passage is in §§70–74 of *Continuation des recherches sur la théorie du mouvement des fluides* ([E227](https://scholarlycommons.pacific.edu/euler-works/227/)), Mémoires de l'académie des sciences de Berlin 11 (1757), pp. 356–358.

**What he does in §70.** He wants both $u\,dx+v\,dy$ and $u\,dy-v\,dx$ to be exact. By a method he credits to d'Alembert, he adds $\sqrt{-1}$ times the second to the first, and gets
$$\left(u+\frac{v}{\sqrt{-1}}\right)(dx+dy\sqrt{-1}),$$
which is your $(u-iv)(dx+i\,dy)$. For this to be integrable, he says, $u+\frac{v}{\sqrt{-1}}$ may be any function of $x+y\sqrt{-1}$.

**What $\Phi$ and $\psi$ are.** In §71 he writes that arbitrary function with the help of two others. In modern notation, with $z=x+iy$,
$$u-iv=\Phi(z)-i\,\psi(z).$$
In §72 he expands $\Phi$ and $\psi$ in power series whose coefficients are, tacitly, real. So $\Phi$ and $\psi$ only separate the real and imaginary parts of the coefficients. They describe the complex *velocity*, which is why no derivative appears.

(A warning if you check this: the two equations that open §71 have an extra factor $\frac12$ on the right. The values of $u$ and $v$ on p. 357 and the series in §72 agree with the formula above, without that factor.)

**Where the potential is.** If you call the velocity potential $\varphi$ and the stream function $\chi$, your formula reads
$$(u-iv)(dx+i\,dy)=d\varphi+i\,d\chi,\qquad \varphi+i\chi=\int(\Phi-i\psi)\,dz .$$
Euler has the left-hand side in §70, but in these paragraphs he does not integrate it as a whole or give the integral a name. In §73 he integrates only $u\,dy-v\,dx=0$, to find the paths of the particles:
$$O=As\sin\omega+\tfrac12Bs^2\sin2\omega+\cdots-\mathfrak A s\cos\omega-\tfrac12\mathfrak B s^2\cos2\omega-\cdots,$$
where $x=s\cos\omega$, $y=s\sin\omega$, and $O$ is constant along each path. This is the stream function, the imaginary part of the integral above.

In §74 he adds that logarithms of $x\pm y\sqrt{-1}$ allow further terms $\alpha\log s$ and $\beta\omega$ in $O$. In modern terms these are a vortex and a source at the origin. That is probably what is meant by the claim you came across: the [Euler Archive's summary](https://scholarlycommons.pacific.edu/euler-works/227/), based on Truesdell's introduction to *Opera Omnia* II.12, says that the complex potential for the source, sink or vortex first appears in this work. I have not read Truesdell's introduction itself.
