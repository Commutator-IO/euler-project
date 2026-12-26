# The site

Vite, React and Tailwind; one static page per folder, no router. The text of the works comes from `../transcripts/`.

```
npm ci
npm run render    # transcripts/ → public/t and public/d (not versioned)
npm run dev
```

`data/` is versioned: the catalogue of the Euler Archive (titles, dates, subjects), where each scan is, the findings, the passages to compare with the scan first (`review.json`), the articles, and the declarations of [EulerArchivesProofs](https://github.com/Commutator-IO/EulerArchivesProofs) (`npm run lean` reads them again from a checkout beside this one).

No scan is stored or copied. The reader shows those of the Internet Archive and of the Bayerische Staatsbibliothek from their servers. The Euler Archive serves over http only, so its scans need `relay/server.mjs` (address in the repository variable `SCAN_RELAY`); without it, the reader links to them.
