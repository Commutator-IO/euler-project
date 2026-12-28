# Review of « The least number of circles in four constructions with the compass alone » (draft of 28 December 2026)

Working draft by Claude Opus 5.5 (claude-opus-5-5) for the author, 28 December 2026, under the peer-review skill (author request, local only). Not a journal review.

## What was checked

- The lattice lemma (§4): the ten points recomputed, case by case.
- The doubling (§3): DE² = 3, and E and F found by the third circle.
- The arithmetic of the square (§6) and of the special positions for the centre (§5): BD = 2, AE² = 2, BG² = 3, |B| = 625, AB ≈ 1.789 r, and the 100° arc.
- `figures.py`: it runs, every construction reaches its target, and it leaves `figures.tex` unchanged.
- `count.py midpoint`: 2, 4, 10, 52 points, no circle through M among the first four, 12 sets of six circles, none for 1/3 to 1/6. This matches Table 1 and the Remark.
- Lean, fork at 0aa43b175c: the four `isLeast_*` theorems and `six_le_of_constructibleIn_part` exist, with no `sorry` and no `native_decide`. `isLeast_center` has exactly the hypothesis ½r < AB < 2r. Pull request 1721 is open.
- Compilation: no error, no overfull box, 8 pages.

## Major comments

1. **§6, « Four are not enough ».** The argument is complete, but its order hides the logic.
   - Each vertex found at the last step lies on the fourth circle, and that circle meets the given one in at most two points.
   - So, after three circles, A and at least one more vertex must already be known.
   - The computation shows that this vertex can only be the opposite one, G.
   - The two vertices still missing then have to lie on the fourth circle together, and no circle that can be drawn goes through both.

   Requested: rewrite the paragraph in this order. As written, the reason it gives (two points at most) comes after the conclusion it is needed for.

2. **§5, lower bound for the centre.** It rests on a single position. That is enough for the statement as given, since a five-circle construction valid on the whole range would also work there. Requested: say this in one sentence after the position is given, so that the reader does not take the bound to hold for every position.

## Minor comments

3. **§5, range.** AB is a chord, so AB ≤ 2r always. « For AB ≥ 2r » means only the case of a diameter: write « If AB = 2r (A and B opposite) ».
4. **Table 2.** The centre row has an empty cell under « older counts ». Write « — » or « not counted ».
5. **§2.** The claim that the numbers are the same for both compasses depends on each upper bound being drawn with circles through known points. This holds for Cheney's square, but not for the five-circle square checked in Lean (opening carried) or for the four-circle special position. Requested: say that the closing-compass upper bound for the square is Cheney's construction.
6. **Before submission:**
   - remove the red `\chk` marks;
   - change the Lean links from the fork to LeanPool once pull request 1721 is merged (`to-check.md` already says so).

## Rating

**13/20 (★★, as on the Built page).**

- **For:**
  - the statements are exact and fully proved in Lean;
  - the lattice argument for the midpoint is short and pleasant;
  - the paper answers a question that Cheney left open in 1953.
- **Against:**
  - the bounds for the doubling and the square are small;
  - the bound for the centre holds for one position and is computational;
  - novelty is not yet established (check 1);
  - the history rests on what was read (check 2).

The rating can go up once checks 1 and 2 are settled.
