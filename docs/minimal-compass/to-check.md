# The least number of circles: points to check

The numbers are those of the red marks `[check n]` in `article.tex`. Remove the macro `\chk` when all are settled. The draft claims no novelty.

1. **Has a least number been published?** Searched again on 28 December 2026. No proof found in what could be read: Cheney 1953 (SMSG reprint, ERIC ED175691), Lemoine 1893 (p. 42: no criterion of the simplest), Hudson 1916 (p. 114), Adler 1906 (§§ 54–55), Kostovskii (Mir 1986; Problem 19 is the 6-circle centre), OEIS A383085/A383086, arXiv, zbMATH. Two computer claims: OEIS A383086 implies the doubling bound; the anonymous site matpic.com (essays 7–9, undated) claims by floating-point search 6 for the midpoint and 6 for the centre at a generic arc, 3 for the doubling, with the closing compass, rounding to seven decimals and a cut-off at twenty radii. Not the author's site (28 December 2026); cited in Section 1 as \cite{matpic}. Still unread (library): Becker, MT 57 (1964) 398–403, doi:10.5951/MT.57.6.0398 (first priority); Mills, MT 46 (1953) 344–345 (probably in doi:10.5951/MT.46.5.0341); Hallerberg, MT 52 (1959) 230–244, doi:10.5951/MT.52.4.0230; Quemper de Lanascol, Géométrie du compas (1925) (D. E. Smith's review, Bull. AMS 32 (1926) 396–397, read 28 December 2026: Mascheroni's problems plus constructions from the literature and many original ones, inversion in Livre III, a note on Cousinery's Géométrie élémentaire du compas (1851); nothing on numbers of circles or minimality); Lemoine, La Géométrographie (Scientia 18, 1902); Gardner, Mathematical Circus, ch. 17, pp. 216–231.
2. **Oldest sources.** Read on 28 December 2026 (open scans): Mascheroni 1797 and Carette's translation 1798, Adler 1906, Hudson 1916, Mohr in Bianconi's translation, Cheney 1953 in the SMSG reprint. Counts now in Section 9. Still open: (a) no 3-circle doubling older than Cheney 1953, who states it without a reference; (b) the 6-circle centre is Adler 1906, no. 159, 2nd method; Adler's paper "Zur Theorie der Mascheronischen Constructionen", Sitzungsberichte der Akademie Wien 99 (1890), may have it earlier and was not found open. Not read: Hutt (1880), Frischauf (1869), Steiner, Kostovskii.

Mohr's Propositions 4, 11 and 15 were read with their figures on 28 December 2026: 4 and 6 circles confirmed; the first midpoint of Prop. 15 takes 12 circles, not 7 before the last two.

## How the numbers were obtained

The four least numbers are proved in Lean, at the commit of lean-pool given by `\leancommit`. That commit is the merge of pull request 1721 into LeanPool/lean-pool (28 December 2026).

The hand proof for the midpoint, Cheney's square and the two special positions for the centre can be checked on the page. `figures.py` computes every point of the drawings and stops if a construction misses its target.

Section 8 is an enumeration in floating-point arithmetic, `count.py`. Points and radii are identified when they agree to seven decimals.

## Google Books leads (28 December 2026, snippets only, nothing read in full)

The Google Books reader was behind a bot check; these come from search snippets and must be read before any is cited.

- Zeitschrift für math. und naturw. Unterricht 41 (1910), p. 563 (full view, id AuPuAAAAMAAJ): a 6-circle midpoint (Hagge and others), referring to Lemoine, Géométrographie (Scientia 18, 1902), no. LXV, p. 77. Read on 28 December 2026 (Google Books, full view, p. 563): problem 280, posed by Sohnius; the solution, given as Mascheroni's, is our Figure 2 exactly: A(AB), B(AB) meet in C, D; C(CD) doubles AB in E on B(BA); E(EA) cuts A(AB) in G, H; H(HA) and G(HA) give the midpoint. Six closing circles, with the 3-circle doubling: oldest 3-circle doubling and 6-circle midpoint found. Now cited in the article as zmnu.
- Unterrichtsblätter für Math. und Naturw. 15 (1909), no. 2, pp. 27–30, "Die Napoleonsaufgabe": the centre with the compass alone, after Adler 1906.
- Gashkov and Chubarikov, Арифметика. Алгоритмы. Сложность вычислений, ch. 15 (pp. 122–128): complexity of compass-only constructions; a proved lower bound of order log_φ n for a segment of length n (problem 15.38), asymptotic only. Gashkov, talk in Discrete Analysis and Operations Research 2:1 (1995): same theme.
- Mathematics in school (Математика в школе) 1996: a problem on the least number of lines with the compass alone, solution in no. 1, p. 64.
- Mathesis 1957, Question 3442 (Deaux, Monseau): the centre of a circle through A, B, C in 8 arcs; says Napoleon's problem "requires at least 9 arcs", probably a count of Mascheroni's construction, not a proof.
- Crux Mathematicorum 1975 (6-circle centre, as Kostovskii pp. 40–42), 1983 (editor asks whether a bound was proved), 2004 (open question on the least number of arcs for the circumcircle).
- Gardner, Mathematical Circus, pp. 223, 230: a six-arc Napoleon solution, which his 1969 column says is Mascheroni's; Cheney sent him his article.
- Lanascol 1925: doubling only by the classical method (Problème II); p. 51 mentions "trois cercles" in a context too short to judge.
- Brandes (Halle dissertation 1908) and an unidentified paper at ICM Rome 1908: géométrographie is empirical, exact minima are future work.
- Not found: Adler 1890; text of Becker 1964 and Hallerberg 1959.

## Google Books in the browser (28 December 2026, snippet view)

- Quemper de Lanascol, Géométrie du compas (Librairie scientifique A. Blanchard, 1925, 406 pp., preface by Raoul Bricard; id 6jpLAAAAMAAJ). Searched "minimum", "impossible", "trois arcs", "Napoléon". Preface p. xvii: the author says he constantly tried to reduce the number of auxiliary circles to its minimum — an aim, not a proof. p. 35: "un minimum de dix arcs" is a count of one construction. "Impossible" (pp. xiv, 146, 267) is never about a number of circles. p. 65, footnote: Lemoine, Géométrographie, p. 32 (Collection Scientia, Paris, Gauthier-Villars, 1902) — the reference for Lemoine 1902. No minimality proof seen; full text not available.
- Gardner, Mathematical Circus (MAA reprint, id 9E0FEAAAQBAJ). Searched "Mascheroni", "fewest", "six-arc", "Cheney". The chapter shows Fitch Cheney's simpler solution of Napoleon's problem (figure captions pp. 228, 230) and a six-arc solution; "fewest" occurs only outside the chapter (pp. 56, 136). No minimality claim seen.

## Becker 1964 (read 28 December 2026, JSTOR, pp. 398-403)

J. P. Becker, "On solutions of geometrical constructions utilizing the compasses alone", MT 57 (1964) 398-403. An expository proof of the Mohr-Mascheroni theorem by reflections in lines: line and circle (two cases, the second by the midpoint of an arc), two lines by three reflections and three circles. P. 401: proof of the arc-midpoint lemma (Mascheroni's construction, with Stewart's theorem, citing Davis) and the line-circle case through the centre. No count of circles, no minimality claim, no 3-circle doubling or 6-circle centre. History: Adler proved the theorem in 1890 by inversion; Mohr's book found in 1928. References: Courant-Robbins, Davis, Hlavaty 1957, Hudson, Kostovskii, Lanascol, Smogorzhevskii, Steiner. Cited in Section 1 and in the appendix remark.

## Further search (28 December 2026, two agents, public sources only)

- Styer, "Trisecting a line segment (with world record efficiency!)", MAA mathDL 2009, doi:10.4169/loci003342 (Crossref record read; the mathDL page returned 403). Author's pages at Villanova read (2001–2006): 7 circles needed and enough for the one-third point with the compass alone; six excluded by a Maple enumeration of all 4-circle constructions (14 up to symmetry) and a check that no fifth circle passes through ±1/3. Maple files not read; which compass (closing or keeping) is not stated. Now cited in Section 1 and in the 1/n remark.
- Crux Mathematicorum 31 (2005), no. 8, pp. 550–551, Problem 2986 (Woo; posed 30 (2004), no. 7, p. 431): circumcircle with compass alone; the editor gives 10 circles (Adler 1890 via Eves and Pedoe) and doubts a simple way to decide whether 10 is the least. Read in the CMS open backfile. Now cited in Section 1.
- Eureka (Crux) 2 (1976), no. 6, pp. 121–124, Problem 125: centre of a circle with compass alone, 9 circles; editor: six if PQ > r/2, after Kostovskii. Counts only.
- Crux 9 (1983): no lower-bound discussion found (Problem 757 is the rusty-compass midpoint).
- Alekhnovich, Kanel-Belov, Suleikin, Matematicheskoe Prosveshchenie ser. 3, 33 (2024) 155–181 (read): asymptotic bounds c1 ln n ≤ C(n) ≤ c2 ln n for multiplying a segment by n; no small exact values. Ben-Or (STOC 1983): asymptotic. Demaine–Luo, J. Inf. Process. 33 (2025): shortest constructions are APX-hard (abstract). EuclidNet (2023) calls a 9-step inscribed square "optimal" without proof; Baragar–Kontorovich (Math. Mag. 2020): "believe". Labelle (McGill): table of best-known counts.
- Matpic essay "The fewest moves to draw it" also claims trisection 7 and the far corners of a square on AB 7, by search.
- Not found: Mathesis 1957 Q. 3442; Lemoine 1902 (archive.org has only 1893); Hallerberg 1959 and Mills 1953 abstracts; Matematika v shkole 1996 no. 1. New lead not read: Hlavaty, Math. Teacher 50 (1957) 482–487.

## Citation pass before Hexagon (28 December 2026)

Corrected from the agent's reading: Hudson's "as short as any" runs over pp. 131–132; Lemoine's "no criterion" is on p. 41 of the 1893 scan (the 1902 Scientia no. 18 is a different, 87-page edition); Mascheroni's centre is no. 142 in 1797 but no. 143 in Carette; Crux solution pp. 550–552; Kostovskii's 1986 title is "with Compasses Only" (tr. J. Suslovich, from the 1984 Russian); Styer's page is in MAA Loci; Cheney MT 46 no. 3, doi:10.5951/MT.46.3.0152; Becker no. 6, October 1964. Not read: Cheney's table (image), the Zeitschrift p. 563 again, Lanascol, original MT scans.
