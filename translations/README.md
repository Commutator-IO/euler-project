# English translations in modern notation

One file per file of `transcripts/`, same folder and same name: `translations/E026/E026.tex`
translates `transcripts/E026/E026.tex`. The site shows it beside the scan ("English").

**Rules**

- Translate from our transcription of the original, never from a published translation, and do not
  consult one. Every sentence is translated; nothing is summarised, added or left out.
- Plain, exact mathematical English. Keep Euler's first person, his order and his paragraphs;
  long Latin periods may be cut into shorter sentences.
- Same macros and preamble as the transcription (`\enestrom`, `\worktitle` in English, `\source`,
  `\pages`), in the same order, then `\translation` before `\begin{document}`. **Every `\page[..]{..}` mark is kept**, once, at the same place in
  the text, so that the page turns with the scan. Section numbers and `\figureplace` are kept
  (a figure's letters are not changed).
- **Notation is modernised, the mathematics is not**: `aa` → `a^2`; `l x` → `\ln x`; `1.2.3…n` →
  `n!` when it is one, else `1 \cdot 2 \cdot 3`; `sin. A. x` → `\arcsin x`; `cos. x` → `\cos x`;
  `∫ X dx` with « ab x = 0 ad x = 1 » → `\int_0^1 X\,dx`; `ddy` → `d^2y`, `\left(\frac{ddu}{dt^2}\right)`
  for a partial derivative → `\frac{\partial^2 u}{\partial t^2}`; Euler's π, i, e where he uses a
  letter or a phrase for them (say so in a note); decimal comma → point; `etc.` → `\cdots`;
  proportions `a:b = c:d` may stay. Sums stay written out as Euler writes them: a `\sum` goes in a
  note, if it helps. Letters of the variables are kept, unless they clash with the modern meaning.
- The corrected text is translated: a misprint marked `\sic` in the transcription is put right.
  An error of Euler's in the mathematics is translated as it stands, with a note.
- `\note{…}`: keep the notes on the content (errors, corrections of substance, history), in short;
  drop those on spelling and type. Add one only where a reader of today would be stopped.
- No `\sic`, `\uncertain`, `\supplied`, unless the sense really depends on it.
- Header comment: the work, « English translation in modern notation from transcripts/…, model,
  date, not checked by a person », then the changes of notation made in this work.
