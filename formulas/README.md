# Euler's formulas in one collection: a pilot

The idea, suggested by Floris: put Euler's formulas in one collection, with every variable declared, and
let a computer look for relations between them. This pilot covers series of numbers and definite
integrals only.

## What is here

- `series.py` reads every display with « etc. » in `transcripts/`, guesses the general term when all its
  terms are numbers, and sums the series to 30 digits (`series.json`). `cmp.py` compares the sum with a
  closed value on the same line.
- `typed.py` holds 65 records entered by hand, nearly all definite integrals: work, page, variables with
  sample values, left side, and right side as printed (written in modern form). `run.py` evaluates both
  sides at 127 points (`typed.json`).
- `ident.py` and `match.py` look for a closed form of each value (PSLQ) and for equal or proportional
  values in different works (`match.json`).
- `e503.py`: the exact sums behind the result on E503.

To run it (Python with mpmath and sympy):

    python3 series.py series.json && python3 cmp.py && python3 run.py && python3 match.py && python3 e503.py

## What came out

- **E503, p. 176 (written 1776).** In the time of a pendulum that starts near the top, Euler finds two sums, log 2 and
  (3/4) log 2. The next would be too tedious, he says, and is quite likely a fraction times log 2. It
  is (41/64) log 2 − 1/128. This follows from the classical expansion of the elliptic integral, and the
  series summed directly agrees to 20 digits. The later sums have a rational part too, as far as
  computed (two more). The three sums are proved in Lean, and so is that the last one is not a
  fraction times log 2 ([E503Columns.lean](https://github.com/Commutator-IO/EulerArchivesProofs/blob/main/Euler/Analysis/E503Columns.lean)). We found no earlier remark on this in one web search, which is not a survey of
  the literature.
- **E475, p. 64, Theorem 3.** The value ½ arctan 2p/(1 − pp + qq) holds only when pp − qq < 1. The line
  before it, ½ arctan(p+q) + ½ arctan(p−q), is always right.
- **E393, p. 163.** Euler has three integrals that together make 1 − ½ log 2π and does not see how to
  prove it by calculation. The value is right; it is Binet's first formula for log Γ at 1.
- **E499, p. 8, and E660, p. 160.** The series 1 − 1/9 + 1/25 − …, which Euler says nobody has summed, is
  Catalan's constant. It stands in E352, p. 105, too. All this is well known.

## Limits

- Of 22,392 displayed pieces with « etc. », 2,865 have numbers only, and 464 could be summed. Where a
  closed value could be read on the line, 167 displays agree and 25 do not. Most of the 25 are errors of
  the reader program, not of Euler; they were not all examined.
- "Open" in `match.json` means only that the program read no closed value on that line. Euler often
  gives it further on.
- Most of the values that occur in several works are the familiar ones (π²/6, π/4, log 2).
- Series and integrals with a variable have to be entered by hand.
- E597, p. 270: the sum of 1 − 1/3⁵ + 1/5⁵ − … has a numerator read as a doubtful 1; it must be 5, as in
  the table above it. To be checked on the scan.
