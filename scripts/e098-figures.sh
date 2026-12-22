#!/bin/sh
# Rebuilds the facsimile of docs/e098/article.tex from archives/E098.pdf (the Euler Archive scan,
# PDF page = printed page - 124): p. 143, Theorem 9 and its Corollaries 1 and 2. The PNG is
# committed, so that CI can compile the note without fetching the scan.
set -e
cd "$(dirname "$0")/.."
D=docs/e098; T=$(mktemp -d)
pdftoppm -r 200 -gray -png -f 19 -l 19 archives/E098.pdf $T/h
CROP=${CROP:-985x1330+280+290}
$(command -v magick || command -v convert) $T/h-19.png -crop $CROP +repage \
  -threshold 55% -fuzz 10% -trim +repage -bordercolor white -border 20 -depth 1 $D/fig-p143.png
rm -rf $T
