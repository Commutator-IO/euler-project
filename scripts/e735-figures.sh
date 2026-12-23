#!/bin/sh
# Rebuilds the facsimile of docs/e735/article.tex from archives/E735.pdf (the Euler Archive scan,
# PDF page = printed page - 15): p. 24, §§ 14-15. The PNG is committed, so that CI can compile the
# note without fetching the scan.
set -e
cd "$(dirname "$0")/.."
D=docs/e735; T=$(mktemp -d)
pdftoppm -r 200 -gray -png -f 9 -l 9 archives/E735.pdf $T/h
CROP=${CROP:-1130x1200+440+375}
$(command -v magick || command -v convert) $T/h-*.png -crop $CROP +repage \
  -threshold 55% -fuzz 10% -trim +repage -bordercolor white -border 20 -depth 1 $D/fig-p24.png
rm -rf $T
