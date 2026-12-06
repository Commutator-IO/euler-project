#!/bin/sh
# Fetch the scan of the original printing of Euler's work E<n> into archives/E<nnn>.pdf.
#   scripts/fetch.sh 26
# The Euler Archive (University of the Pacific, scholarlycommons.pacific.edu/euler-works/) puts its
# downloads behind a browser check; the same scans are served by the archive's earlier host,
# eulerarchive.maa.org, which this script uses. archives/ is ignored and never committed.
set -eu
n=$(printf '%03d' "$1")
mkdir -p archives
curl -sfL -o "archives/E$n.pdf" "http://eulerarchive.maa.org/docs/originals/E$n.pdf"
pdfinfo "archives/E$n.pdf" | grep Pages
