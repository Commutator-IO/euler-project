#!/bin/sh
# Rebuilds the facsimile of docs/e445/article.tex from archives/E445.pdf (the Euler Archive scan,
# PDF page = printed page - 47): p. 64, the scholion on Lagrange and the start of Theorem VI. The
# PNG is committed, so that CI can compile the note without fetching the scan.
set -e
cd "$(dirname "$0")/.."
D=docs/e445; T=$(mktemp -d)
pdftoppm -r 200 -gray -png -f 17 -l 17 archives/E445.pdf $T/h
CROP=${CROP:-1000x800+655+925}
$(command -v magick || command -v convert) $T/h-17.png -crop $CROP +repage \
  -threshold 50% -bordercolor white -border 20 -depth 1 $D/fig-p64.png
rm -rf $T
