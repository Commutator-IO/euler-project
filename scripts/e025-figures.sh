#!/bin/sh
# Rebuilds the facsimile of docs/e025/article.tex from archives/E025.pdf
# (the Euler Archive scan, PDF page = printed page - 67): p. 80, from the end of the three-factor
# formula to the end of the four-factor formula. The PNG is committed, so that CI can compile the
# note without fetching the scan.
set -e
cd "$(dirname "$0")/.."
D=docs/e025; T=$(mktemp -d)
pdftoppm -r 200 -gray -png -f 13 -l 13 archives/E025.pdf $T/h
magick $T/h-13.png -crop 975x750+600+322 +repage -deskew 40% +repage \
  -colorspace gray -level 35%,80% -despeckle -morphology Open:1 Diamond:1 -fuzz 10% -trim +repage \
  -bordercolor white -border 20 -colors 2 -depth 1 $D/fig-p80.png
rm -rf $T
