# The least number of circles: points to check

The numbers are those of the red marks `[check n]` in `article.tex`. Remove the macro `\chk` when all are settled. The draft claims no novelty.

1. **Has a least number been published?** Searched again on 28 December 2026. No proof found in what could be read: Cheney 1953 (SMSG reprint, ERIC ED175691), Lemoine 1893 (p. 42: no criterion of the simplest), Hudson 1916 (p. 114), Adler 1906 (§§ 54–55), Kostovskii (Mir 1986; Problem 19 is the 6-circle centre), OEIS A383085/A383086, arXiv, zbMATH. Two computer claims: OEIS A383086 implies the doubling bound; the anonymous site matpic.com (essays 7–9, undated) claims by floating-point search 6 for the midpoint and 6 for the centre at a generic arc, 3 for the doubling, with the closing compass, rounding to seven decimals and a cut-off at twenty radii. Not the author's site (28 December 2026); cited in Section 1 as \cite{matpic}. Still unread (library): Becker, MT 57 (1964) 398–403, doi:10.5951/MT.57.6.0398 (first priority); Mills, MT 46 (1953) 344–345 (probably in doi:10.5951/MT.46.5.0341); Hallerberg, MT 52 (1959) 230–244, doi:10.5951/MT.52.4.0230; Quemper de Lanascol, Géométrie du compas (1925); Lemoine, La Géométrographie (Scientia 18, 1902); Gardner, Mathematical Circus, ch. 17, pp. 216–231.
2. **Oldest sources.** Read on 28 December 2026 (open scans): Mascheroni 1797 and Carette's translation 1798, Adler 1906, Hudson 1916, Mohr in Bianconi's translation, Cheney 1953 in the SMSG reprint. Counts now in Section 9. Still open: (a) no 3-circle doubling older than Cheney 1953, who states it without a reference; (b) the 6-circle centre is Adler 1906, no. 159, 2nd method; Adler's paper "Zur Theorie der Mascheronischen Constructionen", Sitzungsberichte der Akademie Wien 99 (1890), may have it earlier and was not found open. Not read: Hutt (1880), Frischauf (1869), Steiner, Kostovskii.

Mohr's Propositions 4, 11 and 15 were read with their figures on 28 December 2026: 4 and 6 circles confirmed; the first midpoint of Prop. 15 takes 12 circles, not 7 before the last two.

## How the numbers were obtained

The four least numbers are proved in Lean, at the commit of lean-pool given by `\leancommit`. That commit is on the branch of pull request 1721. When it is merged, make the links point to LeanPool/lean-pool.

The hand proof for the midpoint, Cheney's square and the two special positions for the centre can be checked on the page. `figures.py` computes every point of the drawings and stops if a construction misses its target.

Section 8 is an enumeration in floating-point arithmetic, `count.py`. Points and radii are identified when they agree to seven decimals.
