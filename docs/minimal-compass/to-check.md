# The least number of circles: points to check

The numbers are those of the red marks `[check n]` in `article.tex`. Remove the macro `\chk` when all are settled. The draft claims no novelty.

1. **Has a least number been published?** The searches of 28 December 2026 (web, arXiv, Consensus, OEIS) found none for these four problems, nor for the other cases of Cheney's table. Not consulted, and to be read: Lemoine, *Géométrographie* (1902); Quemper de Lanascol, *Géométrie du compas* (1925); Kostovskii, *Geometrical Constructions Using Compasses Only*; Gardner, "Mascheroni constructions", in *Mathematical Circus*; the articles that followed Cheney's in *The Mathematics Teacher* (Mills 1953, Hallerberg 1959, Becker 1964). Games such as Euclidea count moves, but with a straightedge; Kaseorg (2014) proves one such lower bound by enumeration (Euclid the Game, level 13).
2. **Oldest sources.** Mascheroni 1797 himself was not read: his counts for the square come from Cheney, and his constructions of the midpoint and of the centre were not counted. Who first doubled a segment in three circles? Who first gave the centre in six?

Also: read Mohr's Propositions 4, 11 and 15 with his figures, since our counts were made on the text of the translation.

## How the numbers were obtained

The four least numbers are proved in Lean, at the commit of lean-pool given by `\leancommit`. That commit is on the branch `mycaule/mohr-mascheroni-lattice` of the fork, which adds `Lattice.lean` to the files of pull request 1721. When all is merged, make the links point to LeanPool/lean-pool and correct the sentence of Section 7 on the pull request.

The hand proof for the midpoint, Cheney's square and the two special positions for the centre can be checked on the page. `figures.py` computes every point of the drawings and stops if a construction misses its target.

Section 8 is an enumeration in floating-point arithmetic, `count.py`. Points and radii are identified when they agree to seven decimals.
