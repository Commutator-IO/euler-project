# Euler project

Transcriptions into LaTeX of Leonhard Euler's works, from the scans of their original printings
kept by the [Euler Archive](https://scholarlycommons.pacific.edu/euler-works/) (University of the
Pacific). Each work is cited by its Eneström number (E26).

- `transcripts/E026/E026.tex`: one file per work, the text as printed (Latin, French or German),
  the mathematics in TeX, with a short critical apparatus (`\ill`, `\uncertain`, `\supplied`,
  `\sic`, `\note`). The header of each file gives the source, the pass that read it and what was
  normalised.
- `preamble/euler.sty`: the macros.
- `INDEX.md`: the works transcribed.
- `docs/article/article.tex`: an account of the works transcribed and of their Lean proofs in
  [EulerArchivesProofs](https://github.com/Commutator-IO/EulerArchivesProofs): what each work
  states, how it is proved, and where Euler is wrong or the formal statement differs.
- `docs/e098/article.tex`: a draft note on E98 (1747), Corollaries 1–3 of Theorem 9, false for k = 4t⁴
  and right for every other k; not submitted.
- `docs/e445/article.tex`: a draft note on E445 (1773), Theorem VI, true exactly for the primes N ≥ 7;
  not submitted.
- `docs/e735/article.tex`: a draft note on E735 (1779, printed 1811), Euler's paradox: a broken line that
  beats the parabola, and only one of his two parabolas a minimum; not submitted.
- `docs/e522/article.tex`: a draft note on E522 (1782), E594 and E595 (1785): two continued fractions whose
  value Euler takes from integrals that satisfy the recurrence but are the wrong solution; not submitted.
- `docs/e683/article.tex`: a draft note on E683 (1777), Euler's continued-fraction method and the
  equation 2^n = x^2 + 7, set beside the Ramanujan–Nagell theorem.
- `formulas/`: a pilot collection of Euler's series and definite integrals, evaluated and compared between works.
- `scripts/fetch.sh <n>`: fetches the scan of E<n> into `archives/`, which is ignored: the scans
  are read for transcription and never committed.
- `scripts/transcribe_api.py`: transcribes the remaining works with the Claude API, in batches, under
  a spending cap checked at the worst case before anything is sent; `--help` explains it. Its
  output has had two machine readings and no check of the mathematics.
- `.claude/skills/transcribe-euler/`: the conventions, as a skill (`/transcribe-euler 26`).

Machine transcriptions (Claude), first pass, not yet checked against the scans by a reader.

```bash
cd transcripts/E026 && tectonic E026.tex
```

The transcriptions are dedicated to the public domain (CC0 1.0, `LICENSE`); Euler's texts are in
the public domain.
