# Hexagon form, calculation tricks article

- Title: Eighteen calculation tricks from Euler's papers
- Primary subject: math.HO; cross-list: math.NT, math.NA
- MSC: 01A50, 11-03, 40-03, 65-03
- Tags: Euler, numerical computation, acceleration of series, Euler-Maclaurin formula, computation of pi, divergent series, primality, pentagonal numbers, Pell's equation, continued fractions, logarithms
- Affiliation: Independent researcher; license: CC BY 4.0
- Tools: Claude Opus 5.6; Lean 4; Other: PARI/GP 2.15.4
- Version of 26 December 2026, with the Lean table (files at commit cd982f1) and with eighteen tricks; the version submitted on 24 December has twelve and no Lean table
- Declarations and confirmations: the author answers them at submission time

## Abstract

Euler computed by hand, and his papers are full of devices for doing less of it. We describe eighteen, each with the page where he uses it and a number he obtained with it: six decimals of $\zeta(2)$ from about fourteen terms, sixteen figures of $\pi$ by divisions that are mostly shifts of the decimal point, a value for the divergent series $1-1+2-6+24-\cdots$, ten logarithms to $25$ decimals from four series, the factor $641$ of $2^{32}+1$ after at most five divisions, the factors of $1000009$ after nineteen subtractions, the remainder of $7^{160}$ by $641$ after eight multiplications. All the numbers quoted were recomputed. Most are right to the last figure or nearly so. The recomputation also turned up some slips. The most curious concerns $\zeta(2)$ in E47: the correction terms Euler prints give fifteen decimals, and the value he prints is right to twenty.

## Provenance statement

The text of this article and the transcriptions it reads were written by Claude (Anthropic), mainly Claude Opus 5.6 used through Claude Code, under the author's direction. The author chose the subject and directed the work; the assistant chose the eighteen devices and the passages. The author has read and understood the whole article. The transcriptions are machine readings of the original printings and have not been checked in full against the scans by a human reader. The numbers in the article were recomputed by the assistant with short Python programs and PARI/GP, using exact fractions or at least sixty decimals; nothing has been refereed. Part of fifteen of the eighteen devices is proved in Lean, in the public repository EulerArchivesProofs, built on Mathlib; a table in the article says what, and what is not. The Lean files were written by the assistant. The assistant looked for earlier commentary on the slips it reports and credits what it found; the mark (e) means our own computation, not a claim of priority. The bibliography was checked by the assistant against publishers' records and the papers themselves where these are open; the work marked as not consulted was not read.
