#!/bin/sh
# Rebuilds the facsimile of docs/e522/article.tex from archives/E522.pdf (the Euler Archive scan,
# PDF page = printed page - 2): p. 11, §§ 12-13. The PNG is committed, so that CI can compile the
# note without fetching the scan.
set -e
cd "$(dirname "$0")/.."
D=docs/e522; T=$(mktemp -d)
pdftoppm -r 200 -gray -png -f 9 -l 9 archives/E522.pdf $T/h
CROP=${CROP:-1050x900+110+310}
$(command -v magick || command -v convert) $T/h-*.png -crop $CROP +repage \
  -threshold 55% -fuzz 10% -trim +repage -bordercolor white -border 20 -depth 1 $D/fig-p11.png
rm -rf $T
