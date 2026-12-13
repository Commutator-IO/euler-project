#!/bin/sh
# Rebuilds the two facsimiles of docs/e683/article.tex from archives/E683.pdf
# (the Euler Archive scan, PDF page = printed page - 2). The PNGs are committed, so that CI can compile the note without fetching the scan.
set -e
cd "$(dirname "$0")/.."
D=docs/e683; T=$(mktemp -d)
for p in 3 11 12; do pdftoppm -r 200 -gray -png -f $p -l $p archives/E683.pdf $T/h; done
clean() { magick "$1" -colorspace gray -level 35%,80% -despeckle -morphology Open:1 Diamond:1 -fuzz 10% -trim +repage -bordercolor white -border 20 "$2"; }
magick $T/h-03.png -crop 1460x470+170+545 +repage -deskew 40% +repage $T/a.png
magick $T/h-11.png -crop 1530x170+105+1438 +repage -deskew 40% +repage $T/b1.png
magick $T/h-12.png -crop 1360x230+400+360 +repage -deskew 40% +repage -crop 1360x150+0+60 +repage $T/b2.png
clean $T/a.png $T/fa.png; clean $T/b1.png $T/fb1.png; clean $T/b2.png $T/fb2.png
h1=$(magick identify -format %h $T/fb1.png); h2=$(magick identify -format %h $T/fb2.png)
magick $T/fb1.png -crop x$((h1-45))+0+45 +repage $T/fb1.png
magick $T/fb2.png -crop x$((h2-30))+0+0 +repage $T/fb2.png
magick $T/fb1.png $T/fb2.png -background white -gravity west -append -colors 2 -depth 1 $T/b.png
magick $T/fa.png +repage -crop 1120x507+0+0 +repage -fill white -draw "rectangle 0,465 1120,507" \
  -draw "rectangle 0,0 18,507" -draw "rectangle 0,0 1120,28" -trim +repage -bordercolor white -border 20 \
  -colors 2 -depth 1 $D/fig-p5.png
magick $T/b.png +repage -crop 1165x366+0+0 +repage -fill white \
  -draw "rectangle 0,0 140,60" -draw "rectangle 1130,0 1165,175" -trim +repage -bordercolor white -border 20 \
  -colors 2 -depth 1 $D/fig-p13-14.png
rm -rf $T
