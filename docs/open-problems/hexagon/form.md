# Hexagon form, open problems article

<<<<<<< Updated upstream
Version of 26 December 2026: 846 works searched, 37 problems; Lean files at commit 98a7944. The version submitted on Hexagon is the earlier one (834 works, 35 problems).
=======
Version of 27 December 2026 (v3): 846 works searched, 37 problems; Lean files at commit 5ab0ef9. The v2 on Hexagon has 834 works and 35 problems.
>>>>>>> Stashed changes

- Title: The open problems and conjectures in Euler's works, and what became of them
- Primary subject: math.HO; cross-list: math.NT, math.CA
- MSC: 01A50, 11-03, 11D25, 11P05, 51-03
- Tags: Euler, open problems, conjectures, idoneal numbers, figurate numbers, concordant forms, sums of powers, congruent numbers, orthogonal Latin squares, zeta function
- Affiliation: Independent researcher; license: CC BY 4.0
- Tools: Claude Opus 5.6; Lean 4; Other: PARI, PARI/GP 2.15.4
- Declarations and the three confirmations: the author answers them at submission time

## Abstract

Euler often says in print that he cannot prove something, that a method is wanting, or that he leaves a question to others. We searched the transcriptions of 846 of his works for such places and list thirty-seven of them, with the page where each is asked and what has become of it. Most are settled, a good many by Euler himself or by Gauss. Ten of the statements he believed were wrong in whole or in part, among them the solution of equations by radicals, the impossibility of three biquadrates with a biquadrate for sum, the general case of the thirty-six officers, and four less familiar ones: a criterion for primes of the form $b^2-\alpha a^2$ (E279), a rule of Béguelin's for sums of figurate numbers which Euler says he had noted thirty years earlier (E558), a remark on knight's tours (E309), and a conjecture in his notebooks that every odd prime or its double is what is now called a congruent number (E806), which fails first at $73$. Eleven questions are still open in whole or in part, and five more, among them the completeness of the list of $65$ idoneal numbers and the nature of the values of zeta at odd integers, hang on machine-checked proofs announced at the end of 2026. One of the open ones, that five tetrahedral numbers suffice for every number, is contained in the rule of E558 and is usually credited to Pollock, around 1850. We also compare with modern results two tables Euler gives for problems he could not solve. His list of the $N\le100$ for which $A^2+B^2$ and $A^2+NB^2$ are both squares (E702) omits 47, 83 and 93 and wrongly includes 64 and 81. For twenty-one of the problems something is proved in Lean, most often a counterexample or a finite part; the failure of the conjecture at $73$ is among them.

## Provenance statement

The text of this article, the transcriptions it reads, and the Lean files it cites were written by Claude (Anthropic), mainly Claude Opus 5.6 used through Claude Code, under the author's direction. The author chose the subject and directed the work. The transcriptions of 846 works were searched by phrase for places where Euler marks a gap, and the passages found were read in context by the assistant. The author compared 17 passages, from E242, E256, E283, E449, E477, E557 and E822, with the scans of the original printings; the assistant compared nearly all the other quotations with the scans, and no human has checked those. The computations (ranks of elliptic curves, searches for representations, the search for relations between the double sums of Problem 25) were done with PARI/GP through its Python interface and with short Python programs, and none has been refereed. The search in Problem 25 suggests that no relation exists and proves nothing. The Lean files (EulerArchivesProofs, built on Mathlib) prove only what the last column of the summary table says. The bibliography was looked up by the assistant in publishers' or library records; many older works and several paywalled papers were seen only through records, reviews or abstracts, and works marked as not consulted were not read. The 2026 Lean proofs of the generalised Riemann hypothesis and of the weak Birch and Swinnerton-Dyer conjecture, and OpenAI's Lean proofs on the odd zeta values and the multiple zeta values of weight 8, on which five problems depend, are not ours and have not been refereed.
