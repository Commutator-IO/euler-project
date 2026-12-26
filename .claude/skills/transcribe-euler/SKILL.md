---
name: transcribe-euler
description: Transcribes a work of Leonhard Euler, by its Eneström number, from the scan of its original printing (Euler Archive) into LaTeX — the Latin (or French, German) text as printed, the mathematics in TeX, with a light critical apparatus. Use when someone asks to transcribe, read or put into LaTeX an Euler work (« E26 », « Eneström 41 », a title from the Euler Archive), or to continue the transcriptions of euler-project.
---

# Transcribing a work of Euler

Euler's works are printed books and journal articles (1726–1862), so the reading is of type, not of
a hand: the difficulty is the 18th-century typography and the mathematics set with the means of the
time. Each work is cited by its **Eneström number** (E26), as the Euler Archive does.

## Source

    scripts/fetch.sh 26        # → archives/E026.pdf, the scan of the original printing

`archives/` is ignored: never commit, upload or serve a scan. Read page images, not a text layer:
`pdftoppm -r 150 -gray -png -f N -l N archives/E026.pdf <scratch>/p` and zoom to 300 dpi on
formulas, numbers and small type. The scans are 1-bit, 200 dpi; read numbers twice.

The metadata (title, journal, volume, pages, dates, Opera Omnia citation) comes from the Euler
Archive's page `https://scholarlycommons.pacific.edu/euler-works/<n>/`; copy it into the header.

## What is transcribed, and how

- **The text as printed**: spelling, abbreviations, capitals, punctuation and paragraphs kept
  (*diuisores*, *vnitatem*, *quicunque*, *et*), the Latin u/v and i/j as printed. Only these are
  normalised, and the header says so once: the long s (ſ → s), the ligatures æ œ kept as æ œ, the
  printer's `-+` and `--` set as `+` and `-`, a word broken across a line or a page joined. The
  catchword at the foot of a page and the running head (`)o( … 103`) are not transcribed; the page
  number is, as `\page{103}` where the page begins (`\page[2]{104}` gives the PDF page as well).
- **The title block** as a centred block in its own wording (`OBSERVATIONES DE THEOREMATE …`),
  with the printed line breaks dropped.
- **Mathematics in TeX**, `$…$` in running text, `\[…\]` or `\begin{align*}` for displays, as
  printed: `aa` stays `aa` (not `a^2`), Euler's `l` for the logarithm stays `l`, a product dot or
  its absence as printed. Numbers exactly as printed; a misprint is kept with `\sic{}` and put
  right in a `\note{}` only when certain (check the arithmetic).
- **Printer's dots and dashes in formulas**: the full stops between factors (`1. 2. 3.`, `p/1 . 2`)
  are set as `\cdot`, stray trailing stops dropped; a row of dashes standing for omitted terms is
  set as a short row of dashes in `\text{}`; a roman letter inside an italic statement as
  `\mathrm{}`. The drop-cap opening is kept as printed (`PLurima`, `NOtum`).
- **The apparatus inside math**: `\sic`, `\supplied` and `\uncertain` are text macros; inside a
  formula wrap them, `\text{\sic{$3^5$}}`.
- **Margin notes** of the printer (« Tabula VII. ») go in a `\note{}`; a plate bound between pages
  gets a `\figureplace{}` and no `\page`.
- **Misnumbered sections** (`§. 5` twice, no `§. 4`) are kept with `\sic{}` and a `\note{}`.
- **Section numbers** (`§. 1.`, `1.`, `Theorema`, `Demonstratio`, `Scholion`, `Problema`,
  `Solutio`, `Corollarium`) as printed, each beginning a paragraph, the label in the type of the
  page (`\textsc{Theorema}`).
- **Figures** (Tab. I, Fig. 2) by `\figureplace{Tab.~I, Fig.~2: …}` with a few words on what it
  shows; they are not redrawn.
- **The apparatus**: `\ill{}` for what cannot be read, `\uncertain{…}` for a doubtful reading,
  `\supplied{…}` for a letter the edition adds, `\sic{…}`, and `\note{…}` (a footnote, in English)
  for anything else the reader needs. Translate nothing: the transcription is of the original.

## The file

`transcripts/E026/E026.tex`, one file per work (a book in parts: `E015/part-NN.tex`):

```latex
% Transcription — Leonhard Euler, E26, « Observationes de theoremate quodam Fermatiano aliisque
% ad numeros primos spectantibus », Commentarii academiae scientiarum Petropolitanae 6 (1732/33,
% publ. 1738), pp. 103–107; Opera Omnia I.2, pp. 1–5.
% From the scan of the original printing: Euler Archive,
% https://scholarlycommons.pacific.edu/euler-works/26/ (archives/E026.pdf, 5 PDF pages).
% Pass: Opus 5.5 (claude-opus-5-5), <date> — first pass, unchecked against the scan by a human.
% Normalised: long s, the printer's -+ as +; otherwise as printed.
% <what the next reader should know: misprints, doubtful numbers, figures>
\documentclass[11pt,a4paper]{article}
\usepackage{../../preamble/euler}
\enestrom{26}
\worktitle{Observationes de theoremate quodam Fermatiano aliisque ad numeros primos spectantibus}
\source{Commentarii academiae scientiarum Petropolitanae 6 (1738)}
\pages{103}{107}
\begin{document}
…
\end{document}
```

Then `cd transcripts/E026 && tectonic E026.tex`: no error, no overfull line. Read the PDF beside
the scan. Add the work to `INDEX.md` (E-number, title, source, pages, pass, doubtful readings).

`% Revised:` lines record later passes (a reader's check, a correction), after the `Pass` line,
with the date and what changed; never a macro name inside a `% Revised` line.

## Second reading

Every new transcription gets a second, independent reading (method of Kokuno's Gauss edition,
https://github.com/KokunoYumeto/modern-latex-manuscripts/blob/main/editions/METHOD.md):

1. **A second reader of another kind** reads the same page images again without seeing the first
   text: a subagent on a smaller model (`model: "sonnet"`), about four pages at a time, with the
   rules above and the same macros. Its file stays in the scratchpad.
2. **Only the differences are looked at**: `scripts/compare_readings.py FIRST.tex SECOND.tex` lists
   them page by page. For each, look at an enlarged strip, then at the whole page, before changing
   a sign, a letter or a digit; a speck is easily taken for a sign. Do not assume the first is right.
3. **A difference that comes back** (a worn 0 read as 1) is checked at every place, not at a few.
4. **What both readers miss**: signs that lost a stroke in the print (`=` and `-`, `+` and `-`,
   primes, points over letters). Check the arithmetic and the sense of the formulas for these.
5. **Tables**: recompute sums, differences and known values by script; look at each cell that fails.
6. **Check the check** on a long work: plant a few errors in a copy and have a fresh reader find
   them, to know how much it catches.

Record it in a `% Revised:` line: second reader, number of differences, corrections made.

## Close

Tell the user the work, the pages read, the misprints found and the doubtful readings.
